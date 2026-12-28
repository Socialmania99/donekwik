"""DoneKwik v1.0.0. User-initiated local downloads. No server or browser session access."""
import ToolSetup as tools
import ipaddress
import json
import os
import queue
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse as url
import urllib.request as http
from pathlib import Path

VERSION = 'v1.0.0'
PRESETS = ('Best video + audio', 'MP4 if available', 'Up to 1080p', 'Up to 720p', 'Up to 480p',
           'Audio MP3', 'Audio WAV', 'Audio M4A', 'Captions SRT', 'Captions VTT', 'Thumbnail', 'Direct file')
BLOCKED = ('netflix.com','disneyplus.com','primevideo.com','hotstar.com','hulu.com',
           'max.com','tv.apple.com','spotify.com','music.apple.com')
FLAGS = getattr(subprocess, 'CREATE_NO_WINDOW', 0)


def checked(raw):
    raw = raw.strip()
    parsed = url.urlsplit(raw)
    host = parsed.hostname or ''
    if (parsed.scheme != 'https' or not host or parsed.username is not None or
            parsed.password is not None or any(c.isspace() or ord(c)<32 for c in raw) or
            '\\' in raw or host.endswith(('.local', '.internal')) or host.rstrip('.') == 'localhost'):
        raise ValueError('Enter an HTTPS link without embedded credentials.')
    try:
        ip = ipaddress.ip_address(host.strip('.'))
    except ValueError:
        ip = None
    if ip and not ip.is_global:
        raise ValueError('Use an Internet file address.')
    if any(host.rstrip('.') == h or host.rstrip('.').endswith('.'+h) for h in BLOCKED):
        raise ValueError('Protected service. Use the official download or export control.')
    return raw


class Redirects(http.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return super().redirect_request(req, fp, code, msg, headers, checked(newurl))


def public_name(name):
    name = re.sub(r'[\x00-\x1f/\\:*?"<>|\u202a-\u202e\u2066-\u2069]', '_', name).strip('. ')[:160]
    if not name or name.upper().split('.')[0] in {'CON','NUL','AUX','PRN',*(f'COM{i}' for i in range(10)),*(f'LPT{i}' for i in range(10))}:
        name = 'download-' + (name or 'file')
    return name


def engine():
    command = tools.find('yt-dlp')
    if not command:
        raise RuntimeError('Choose Repair tools to install yt-dlp or follow README.md.')
    return command


def sources(info, merge=True):
    if info.get('_type') in {'playlist','multi_video'}:
        entries = info.get('entries') or []
        if not entries:
            raise ValueError('No accessible video found.')
        info = entries[0]
    if info.get('is_live') or info.get('has_drm'):
        raise ValueError('Live or protected playback is unsupported.')
    result = {}
    for f in info.get('formats', []):
        key = str(f.get('format_id',''))
        if f.get('has_drm') or not re.fullmatch(r'[A-Za-z0-9_-]{1,80}',key):
            continue
        v, a = f.get('vcodec') != 'none', f.get('acodec') != 'none'
        if (not v and not a) or (v and not a and not merge):
            continue
        size = f.get('filesize') or f.get('filesize_approx')
        desc = [key, str(f.get('ext') or ''), str(f.get('resolution') or f.get('format_note') or '')]
        if f.get('fps'):
            desc.append(str(f['fps'])+' fps')
        if f.get('tbr'):
            desc.append(str(round(f['tbr']))+' kb/s')
        desc.append('video + audio' if v and a else 'video · add audio if available' if v else 'audio only')
        if size: desc.append('~%.1f MiB' % (size/1048576))
        result['  ·  '.join(x for x in desc if x)] = key+'+ba/'+key if v and not a else key
    return result


def options(preset, lang, selection=None, merge=True):
    if selection:
        if not re.fullmatch(r'[\w-]+(?:\+ba/[\w-]+)?',selection,re.ASCII):
            raise ValueError('Invalid format selection.')
        if not merge:
            if '+' in selection:
                raise RuntimeError('This track needs FFmpeg. Choose Repair tools and retry.')
            return ['-f',selection,'--fixup','never']
        return ['-f',selection,'--merge-output-format','mp4/mkv']
    if preset not in PRESETS or preset=='Direct file':
        raise ValueError('Invalid media option.')
    if not merge and (preset.startswith('Audio ') or preset=='Captions SRT'):
        raise RuntimeError('This conversion requires FFmpeg and ffprobe. Choose Repair tools and retry.')
    if preset.startswith('Audio '):
        kind=preset.split()[1].lower()
        return ['-x','--audio-format',kind]+(['--audio-quality','192K'] if kind=='mp3' else [])
    if preset.startswith('Captions '):
        if not re.fullmatch(r'[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})?',lang):
            raise ValueError('Enter a caption language such as en, hi or mr.')
        return ['--skip-download','--write-subs','--write-auto-subs','--sub-langs',lang+'(-orig)?',
                '--sub-format','vtt/best']+(['--convert-subs','srt'] if preset.endswith('SRT') else [])
    if preset=='Thumbnail':
        return ['--skip-download','--write-thumbnail']
    if not merge:
        combined = 'b[ext=mp4]/b' if preset.startswith('MP4') else 'b'
        if preset.startswith('Up to'):
            combined = f'b[height<=?{preset.split()[-1][:-1]}]'
        return ['-f',combined,'--fixup','never']
    args=['--merge-output-format','mp4/mkv']
    if preset.startswith('Up to'):
        limit=preset.split()[-1][:-1]
        args.extend(['-f',f'bv*[height<=?{limit}]+ba/b[height<=?{limit}]'])
    if preset.startswith('MP4'):
        args.extend(['-f','bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b'])
    return args


class Engine:
    def __init__(self, log):
        self.log=log
        self.stopped=threading.Event()
        self.process=None

    def cancel(self):
        self.stopped.set()
        p=self.process
        if p and p.poll() is None:
            try:
                if os.name=='nt':
                    subprocess.run(['taskkill','/T','/F','/PID',str(p.pid)],capture_output=True,creationflags=FLAGS)
                else:
                    import signal
                    os.killpg(p.pid,signal.SIGTERM)
            except OSError:
                pass

    def check(self):
        if self.stopped.is_set():
            raise InterruptedError('Cancelled.')

    def direct(self, raw, dest):
        self.check()
        request=http.Request(checked(raw),headers={'User-Agent':'DoneKwik/1.0.0','Accept-Encoding':'identity'})
        with http.build_opener(Redirects()).open(request,timeout=25) as resp:
            if resp.status != 200:
                raise ValueError('No complete file. HTTP '+str(resp.status))
            name=public_name(resp.headers.get_filename() or url.unquote(url.urlsplit(resp.geturl()).path.split('/')[-1]))
            if resp.headers.get_content_type() in ('text/html','application/xhtml+xml') and not name.endswith(('.htm','.html')):
                raise ValueError('The link opened a web page. Try Find formats or the signed-in browser option.')
            total=int(resp.headers.get('Content-Length','-1'))
            path=dest/name
            if path.exists():
                raise FileExistsError('File already exists. Change folders or rename it first.')
            count=0
            try:
                with path.open('xb') as out:
                    last=0
                    while True:
                        self.check()
                        part=resp.read(256*1024)
                        if not part: break
                        out.write(part);count+=len(part)
                        if time.monotonic()-last>0.3:
                            last=time.monotonic()
                            self.log('Received %.1f MiB'%(count/1048576)+(f' of {total/1048576:.1f} MiB' if total>0 else ''))
                    if total>=0 and count!=total:
                        raise ValueError('Incomplete transfer. Please retry.')
            except FileExistsError:
                raise
            except BaseException:
                if 'out' in locals(): path.unlink(missing_ok=True)
                raise
            return path

    def run(self, raw, dest, preset=PRESETS[0], lang='en', selection=None, probe=False):
        self.check()
        raw=checked(raw)
        dest=Path(dest).expanduser().resolve()
        if not probe:
            dest.mkdir(exist_ok=True,parents=True)
            if preset=='Direct file' and not selection:
                return [self.direct(raw,dest)]
        args=engine()+['--ignore-config','--no-playlist','--playlist-end','1','--no-cache-dir','--no-overwrites',
                       '--no-remote-components','--no-colors','--windows-filenames','--restrict-filenames','--newline',
                       '--match-filters','!is_live','--socket-timeout','25','--retries','2','--fragment-retries','2',
                       '--abort-on-unavailable-fragments','--no-mtime']
        ffmpeg, ffprobe, deno = (tools.find(n) for n in ('ffmpeg','ffprobe','deno'))
        merge = bool(ffmpeg and ffprobe)
        env = os.environ.copy()
        if merge:
            dirs = list(dict.fromkeys(str(Path(cmd[0]).parent) for cmd in (ffmpeg,ffprobe)))
            if len(dirs)==1:
                args+=['--ffmpeg-location',dirs[0]]
            env['PATH']=os.pathsep.join(dirs+[env.get('PATH','')])
        if deno:
            args+=['--js-runtimes','deno:'+deno[0]]
        elif any((url.urlsplit(raw).hostname or '').endswith(h) for h in ('youtube.com','youtu.be','youtube-nocookie.com')):
            self.log('Deno is missing. Choose Repair tools for full YouTube support.')
        if probe:
            args+=['--dump-single-json','--skip-download']
        else:
            args+=options(preset,lang,selection,merge)
            if not merge and not selection and preset in PRESETS[:5]:
                self.log('FFmpeg or ffprobe missing. Trying a single file with audio and video. Use Repair tools for separate tracks.')
            args+=['-o','%(title).100B [%(id).60B].%(ext)s']
        # A fresh work directory prevents leftovers from being reported as a download.
        with tempfile.TemporaryDirectory(prefix='.donekwik-',dir=None if probe else dest) as tmp:
            self.process=subprocess.Popen(args+['--',raw],cwd=tmp,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,
                 stdin=subprocess.DEVNULL,text=True,encoding='utf-8',errors='replace',creationflags=FLAGS,
                 start_new_session=os.name!='nt')
            if self.stopped.is_set(): self.cancel()
            info=None;error=''
            for line in self.process.stdout:
                if self.stopped.is_set(): continue
                if probe and line.lstrip().startswith('{'):
                    info=json.loads(line);continue
                text=re.sub(r'https?://\S+','[link]',line.strip())[:400]
                if text.startswith('ERROR:'):error=text
                if text:self.log(text)
            code=self.process.wait();self.process=None
            self.check()
            if code:
                if not merge and 'format is not available' in error.lower():
                    raise RuntimeError('This quality is unavailable as a single file. Choose Repair tools, then Find formats.')
                raise RuntimeError(error or 'Source unavailable. Review the messages above.')
            if probe:
                if not info:raise ValueError('No accessible video metadata found.')
                result=sources(info,merge)
                if not merge:
                    self.log('Separate video tracks require FFmpeg. Choose Repair tools to enable them.')
                return result
            outputs=[]
            for file in Path(tmp).iterdir():
                if file.is_symlink() or not file.is_file() or file.suffix in ('.part','.ytdl','.temp') or not file.stat().st_size:
                    continue
                output=dest/public_name(file.name)
                for i in range(1,10001):
                    try:
                        with output.open('xb') as out:
                            try:
                                with file.open('rb') as src: shutil.copyfileobj(src,out,1024*1024)
                            except BaseException:
                                out.close();output.unlink(missing_ok=True);raise
                        break
                    except FileExistsError:
                        output=dest/(public_name(file.stem)+'-'+str(i)+file.suffix)
                else: raise FileExistsError('Too many duplicate files.')
                outputs.append(output)
            if not outputs: raise ValueError('No file produced. Check the requested format or caption language.')
            return outputs



def main():
    import tkinter as tk
    from tkinter import ttk, filedialog, messagebox
    window=tk.Tk()
    window.title('DoneKwik '+VERSION+'   ·   Universal downloader')
    window.geometry('820x705');window.minsize(650,590)
    window.columnconfigure(0,weight=1);window.rowconfigure(0,weight=1)
    panel=ttk.Frame(window,padding=22);panel.grid(sticky='nsew')
    panel.columnconfigure(0,weight=1);panel.rowconfigure(12,weight=1)
    def label(text,n):
        ttk.Label(panel,text=text).grid(row=n,column=0,sticky='w',pady=(9,5))
    ttk.Label(panel,text='DoneKwik   /   Universal downloader',font=('Segoe UI',18,'bold'),foreground='#634cd1').grid(row=0,column=0,sticky='w')
    label('HTTPS links   ·   One video or file per line, up to 25. Use one link to find its formats.',1)
    links=tk.Text(panel,height=4,font=('Segoe UI',10),wrap='none',padx=8,pady=6,undo=True)
    links.grid(row=2,column=0,sticky='ew')
    settings=ttk.Frame(panel);settings.grid(row=3,column=0,sticky='ew',pady=10)
    settings.columnconfigure(0,weight=1)
    preset=tk.StringVar(value=PRESETS[0]);lang=tk.StringVar(value='en')
    ttk.Label(settings,text='Output').grid(row=0,column=0,sticky='w')
    outputs=ttk.Combobox(settings,textvariable=preset,values=PRESETS,state='readonly')
    outputs.grid(row=1,column=0,sticky='ew',padx=(0,12))
    ttk.Label(settings,text='Caption language').grid(row=0,column=1,sticky='w')
    ttk.Entry(settings,textvariable=lang,width=18).grid(row=1,column=1,sticky='ew')
    formats={};default='Automatic · use the output above'
    selected=tk.StringVar(value=default)
    chooser=ttk.Combobox(panel,state='readonly',values=[default],textvariable=selected)
    chooser.grid(row=4,column=0,sticky='ew')
    location=tk.StringVar(value=str(Path.home()/'Downloads'/'DoneKwik'))
    label('Save to',5)
    folder=ttk.Frame(panel);folder.grid(row=6,column=0,sticky='ew')
    folder.columnconfigure(0,weight=1)
    ttk.Entry(folder,textvariable=location).grid(row=0,column=0,sticky='ew')
    def choose():
        dest=filedialog.askdirectory(parent=window)
        if dest:location.set(dest)
    ttk.Button(folder,text='Browse…',command=choose).grid(row=0,column=1,padx=(6,0))
    def open_folder():
        target=Path(location.get()).expanduser().resolve()
        if not target.is_dir():
            messagebox.showinfo('DoneKwik','Save a file or choose an existing folder first.');return
        if os.name=='nt': os.startfile(str(target))
        else: subprocess.Popen(['open' if sys.platform=='darwin' else 'xdg-open',str(target)])
    ttk.Button(folder,text='Open folder',command=open_folder).grid(row=0,column=2,padx=(6,0))
    consent=tk.BooleanVar()
    ttk.Checkbutton(panel,variable=consent,text='I have permission to download these files.').grid(row=7,column=0,sticky='w',pady=12)
    buttons=ttk.Frame(panel);buttons.grid(row=8,column=0,sticky='ew')
    queue_ui=queue.Queue();status=tk.StringVar(value='Ready')
    current=None;closing=False
    def forget(*args):
        formats.clear();selected.set(default);chooser.configure(values=[default])
    def edited(event):
        if links.edit_modified():
            forget();links.edit_modified(False)
    links.bind('<<Modified>>',edited)
    outputs.bind('<<ComboboxSelected>>',lambda e:selected.set(default))
    def post(message):
        queue_ui.put(('line',message))
    def busy(message):
        nonlocal current
        current=Engine(post)
        status.set(message)
        for button in (inspect,download,fix):button.configure(state='disabled')
        stop.configure(state='normal');links.configure(state='disabled');bar.start(12)
        return current
    def repair():
        if current:return
        forget()
        job=busy('Checking the installed tools…')
        def check_versions():
            try:
                packages=tools.inspect_tools(post)
                job.check()
                if not packages:
                    queue_ui.put(('done','All four tools are ready. Choose Find formats or Download.'))
                elif tools.can_install():
                    queue_ui.put(('confirm',packages))
                else:
                    queue_ui.put(('done','See README.md to install the missing tools on this system.'))
            except Exception as exc:
                queue_ui.put(('done',str(exc)))
        threading.Thread(target=check_versions,daemon=True).start()
    def confirm(packages):
        job=current
        size=sum(p.size for p in packages)/1048576
        summary='\n'.join('• '+p.title for p in packages)
        prompt=(f'Download and verify these Windows tools from GitHub Releases ({size:.1f} MiB)?\n\n'
                f'{summary}\n\nInstall for your account in\n{tools.local_dir()}\n\n'
                'Your system PATH will stay unchanged. No video link will be sent during repair.')
        if job.stopped.is_set() or not messagebox.askyesno('DoneKwik · Repair tools',prompt,parent=window):
            queue_ui.put(('done','Repair cancelled. Direct files and available combined videos still work.'))
            return
        status.set('Installing tools… See Activity for progress.')
        def worker():
            try:
                failed=tools.repair(packages,post,job.check)
                job.check()
                pending=tools.inspect_tools(post)
                if pending or failed:
                    summary='Some tools still need attention. See Activity and README.md, then retry Repair tools.'
                else:
                    summary='All four tools are ready. Choose Find formats or Download.'
            except Exception as exc:
                summary=str(exc)
            queue_ui.put(('done',summary))
        threading.Thread(target=worker,daemon=True).start()
    def start(probe):
        nonlocal current
        if current:return
        urls=list(dict.fromkeys(line.strip() for line in links.get('1.0','end').splitlines() if line.strip()))
        if not consent.get():
            status.set('Confirm permission before contacting the source.');return
        if not 1<=len(urls)<=25 or (probe and len(urls)!=1):
            status.set('Find formats needs one link. Download accepts 1 to 25.');return
        if not location.get().strip():
            status.set('Choose a download folder.');return
        job=busy('Reading the source…' if probe else 'Downloading…')
        opt,language,folder_path=preset.get(),lang.get().strip(),location.get()
        chosen=formats.get(selected.get()) if len(urls)==1 else None
        def worker():
            success=0;failed=0
            for i,raw in enumerate(urls):
                if job.stopped.is_set():break
                try:
                    post(f'[{i+1}/{len(urls)}] {url.urlsplit(raw).hostname or "Invalid address"}')
                    result=job.run(raw,folder_path,opt,language,chosen,probe)
                    if probe:
                        queue_ui.put(('formats',result));success=len(result)
                    else:
                        for item in result:post('Saved   '+str(item))
                        success+=len(result)
                except InterruptedError:break
                except Exception as exc:
                    post('Could not finish   '+re.sub(r'https?://\S+','[link]',str(exc))[:440]);failed+=1
            summary=f'{success} formats found. Select one above or use Automatic.' if probe else f'{success} files saved.'
            if failed: summary+=f'  {failed} failed. Check the log below.'
            queue_ui.put(('done','Cancelled.' if job.stopped.is_set() else summary))
        threading.Thread(target=worker,daemon=True).start()
    def cancel():
        if current:current.cancel();status.set('Cancelling…')
    inspect=ttk.Button(buttons,text='Find formats',command=lambda:start(True));inspect.pack(side='left')
    download=ttk.Button(buttons,text='Download',command=lambda:start(False));download.pack(side='left',padx=8)
    stop=ttk.Button(buttons,text='Cancel',command=cancel,state='disabled');stop.pack(side='left')
    fix=ttk.Button(buttons,text='Repair tools',command=repair);fix.pack(side='left',padx=8)
    def clear():
        if current:return
        links.delete('1.0','end');consent.set(False);forget();status.set('Ready')
        log.configure(state='normal');log.delete('1.0','end');log.configure(state='disabled')
    ttk.Button(buttons,text='Clear',command=clear).pack(side='right')
    bar=ttk.Progressbar(panel,mode='indeterminate');bar.grid(row=9,column=0,sticky='ew',pady=(12,4))
    ttk.Label(panel,textvariable=status,wraplength=590).grid(row=10,column=0,sticky='w',pady=4)
    ttk.Label(panel,text='Activity',font=('Segoe UI',10,'bold')).grid(row=11,column=0,sticky='w')
    log=tk.Text(panel,state='disabled',height=6,font=('Consolas',10),wrap='word',bg='#18182c',fg='#edecff',padx=10,pady=8)
    log.grid(row=12,column=0,sticky='nsew',pady=(5,7))
    ttk.Label(panel,wraplength=605,text='Use Direct file for documents, archives and authorized file links. For sign-in-only files, use the browser companion. Protected playback is unsupported.').grid(row=13,column=0,sticky='w')
    def poll():
        nonlocal current
        for _ in range(150):
            try:key,value=queue_ui.get_nowait()
            except queue.Empty:break
            if key=='line':
                log.configure(state='normal');log.insert('end',value+'\n');log.see('end')
                if int(log.index('end').split('.')[0])>900:log.delete('1.0','201.0')
                log.configure(state='disabled')
            elif key=='formats':
                forget();formats.update(value);chooser.configure(values=[default,*formats.keys()])
            elif key=='confirm':
                confirm(value)
            elif key=='done':
                fix.configure(state='normal')
                current=None;bar.stop();status.set(value)
                links.configure(state='normal');inspect.configure(state='normal');download.configure(state='normal');stop.configure(state='disabled')
        if closing and not current:window.destroy()
        else:window.after(100,poll)
    def close():
        nonlocal closing
        if current and not messagebox.askyesno('DoneKwik','Cancel this transfer and close?'):return
        closing=True;cancel()
    try:
        job=json.loads(Path(__file__).with_name('links.json').read_text(encoding='utf-8'))
        if isinstance(job.get('links'),list) and all(isinstance(x,str) for x in job['links']):
            links.insert('1.0','\n'.join(job['links'][:25])[:60000])
        if job.get('preset') in PRESETS:preset.set(job['preset'])
        if re.fullmatch('[a-z]{2,3}',str(job.get('language',''))):lang.set(job['language'])
    except (OSError,ValueError,AttributeError):pass
    window.protocol('WM_DELETE_WINDOW',close)
    post('DoneKwik '+VERSION+' · Local mode')
    missing=[]
    for name,command in tools.discover().items():
        if not command:missing.append(name)
        post(name+('   detected' if command else '   missing · choose Repair tools'))
    if missing:
        status.set('Missing '+', '.join(missing)+'. Choose Repair tools for full video support.')
    if '--setup' in sys.argv[1:]:window.after(250,repair)
    links.focus_set();poll();window.mainloop()


if __name__=='__main__': main()
