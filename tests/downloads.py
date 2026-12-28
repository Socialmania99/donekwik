"""Run against the static site. Uses synthetic local media and intercepted responses only."""
import base64, io, os, sys, json, zipfile, re, tempfile, subprocess
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
base=sys.argv[1]
root=Path(__file__).resolve().parent
media=(root.parent/'assets'/'sample.webm').read_bytes()
captions=(root.parent/'assets'/'sample.vtt').read_bytes()
tmp=tempfile.TemporaryDirectory()
td=Path(tmp.name)
def ff(*args):
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(root.parent/'assets'/'sample.webm'),*args],check=True,cwd=td)
ff('-c:v','libx264','-g','24','-c:a','aac','-f','hls','-hls_time','1','-hls_segment_type','fmp4','vod.m3u8')
ff('-c:v','libx264','-g','24','-c:a','aac','-f','hls','-hls_time','1','-hls_flags','single_file','range.m3u8')
ff('-c:v','libx264','-c:a','aac','video.mp4')
ff('-frames:v','1','poster.jpg')
with zipfile.ZipFile(td/'account.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    z.writestr('videos/my clip.webm',media)
    z.writestr('captions/en.vtt',captions)
    z.writestr('private/account.html','<a href="https://media.example/private.mp4">link</a>')
with zipfile.ZipFile(td/'empty.zip','w') as z:z.writestr('data/info.txt','test')
def check_media(data,kind='video',ext='webm'):
    dst=td/('out.'+ext)
    dst.write_bytes(data)
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(dst)]))
    assert any(s['codec_type']==kind for s in info['streams'])
    return float(info['format'].get('duration','0'))
def handler(route):
    url=route.request.url
    name=url.split('/')[-1]
    if name=='denied.mp4':
        route.abort('accessdenied')
        return
    headers={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'Content-Range, Content-Disposition'}
    status=200
    if name=='movie': data=media;mime='video/webm';headers['Content-Disposition']="attachment; filename*=UTF-8''Demo%20clip.webm"
    elif name=='wrong.mp4':data=b'denied';mime='video/mp4'
    elif name=='login.webm':data=b'<html><h1>Sign in required</h1></html>';mime='application/octet-stream'
    elif name=='object':data=(td/'video.mp4').read_bytes();mime='application/octet-stream'
    elif name=='master.m3u8':
        data=b'#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=300000,RESOLUTION=640x360\nvod.m3u8\n';mime='application/vnd.apple.mpegurl'
    elif name=='live.m3u8':
        data=b'#EXTM3U\n#EXTINF:3,\npart.ts';mime='application/vnd.apple.mpegurl'
    elif name=='encrypted.m3u8':
        data=b'#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="key.txt"\n#EXTINF:3,\npart.ts\n#EXT-X-ENDLIST';mime='application/vnd.apple.mpegurl'
    elif name=='article':
        mime='text/html';data=b'<video><source src="movie" type="video/webm"><track src="sample.vtt" srclang="en"></video><script>throw Error("never run")</script>'
    elif name=='empty':
        mime='text/html';data=b'<p>Sign in</p>'
    elif name=='sample.vtt':mime='text/vtt';data=captions
    elif name=='item':
        mime='application/json';data=b'{"files":[{"name":"video.mp4"},{"name":"private.mp4","private":"true"}]}'
    elif name=='maxresdefault.jpg':
        status=404;data=b'';mime='text/plain'
    elif name=='sddefault.jpg':mime='image/jpeg';data=(td/'poster.jpg').read_bytes()
    elif name.startswith('api.php?'):
        mime='application/json';data=b'{"query":{"pages":{"42":{"imageinfo":[{"url":"https://media.example/video.mp4"}]}}}}'
    elif (td/name).is_file():
        data=(td/name).read_bytes()
        mime={'m3u8':'application/vnd.apple.mpegurl','ts':'video/mp2t','m4s':'video/mp4','mp4':'video/mp4'}[name.split('.')[-1]]
        if 'range' in route.request.headers:
            begin,end=map(int,route.request.headers['range'].removeprefix('bytes=').split('-'))
            status=206;headers['Content-Range']=f'bytes {begin}-{end}/{len(data)}';data=data[begin:end+1]
    else:status=404;data=b'missing';mime='text/plain'
    route.fulfill(status=status,content_type=mime,body=data,headers=headers)
checks=[]
def test(title,fn):
    try:fn();checks.append((title,'PASS'));print('PASS',title,flush=True)
    except Exception as e:checks.append((title,'FAIL'));print('FAIL',title,repr(e)[:260],flush=True)
def verify(v,detail=''):
    if not v:raise AssertionError(detail)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--autoplay-policy=no-user-gesture-required'])
    p=b.new_page(service_workers='block',accept_downloads=True);p.set_default_timeout(5500)
    errors=[];urls=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda req:urls.append(req.url))
    p.route(re.compile(r'^https://(media.example|archive.org|commons.wikimedia.org|i.ytimg.com)/'),handler)
    p.goto(base)
    def run(mode='video',src='movie',fields=None,choice=False,error=None,consent=True):
        p.evaluate("k=>showDl(k,'')",mode)
        if src=='sample':p.click('#demo')
        elif src in ('account.zip','empty.zip'):p.set_input_files('#dlocal',td/src)
        elif src=='upload':p.set_input_files('#dlocal',root.parent/'assets'/'sample.webm')
        else:p.fill('#du',src if '://' in src else 'https://media.example/'+src)
        for name,val in (fields or {}).items():
            field=p.locator('#dopt [name="'+name+'"]')
            if field.evaluate('e=>e.tagName')=='SELECT':
                if val=='webm':field.select_option(index=1)
                else:field.select_option(val)
            else:field.fill(val)
        p.locator('#dok').set_checked(consent)
        p.click('#dgo')
        p.wait_for_function("()=>!document.querySelector('#dgo').disabled",timeout=14000)
        if choice:
            verify(p.locator('#dchoices option').count()==1,p.inner_text('#dst'))
            p.click('#dchoices button')
            p.wait_for_function("()=>!document.querySelector('#dgo').disabled")
        msg=p.inner_text('#dst')
        if error:
            verify(error.lower() in msg.lower() and not p.locator('#dresults .media-output').count(),msg)
            return
        verify('Ready' in msg,msg)
        with p.expect_download() as event:p.get_by_role('button',name='Save',exact=True).click()
        dl=event.value
        return dl.suggested_filename, Path(dl.path()).read_bytes()
    test('Consent required',lambda:verify(run(consent=False,error='permission') is None))
    test('Same-origin demo video',lambda:verify(run(src='sample')[1]==media))
    test('Direct WebM, byte for byte and filename',lambda:verify(run()==('Demo clip.webm',media)))
    test('Direct MP4, byte for byte',lambda:verify(run(src='video.mp4')[1]==(td/'video.mp4').read_bytes()))
    test('MP4 file with no extension or type',lambda:verify(run(src='object')==('object.mp4',(td/'video.mp4').read_bytes())))
    def disk():
        # Exercise the real streaming writer via a private browser file handle.
        p.evaluate("""async()=>{const root=await navigator.storage.getDirectory();window.fileForTest=await root.getFileHandle('output.webm',{create:true});window.showSaveFilePicker=async()=>fileForTest;}""")
        p.evaluate("showDl('video','')")
        p.fill('#du','https://media.example/movie');p.check('#dok');p.click('#dstream')
        p.wait_for_function("()=>!document.querySelector('#dgo').disabled")
        verify('Saved' in p.inner_text('#dst'),p.inner_text('#dst'))
        verify(bytes(p.evaluate('async()=>Array.from(new Uint8Array(await (await fileForTest.getFile()).arrayBuffer()))'))==media)
        p.fill('#du','https://media.example/wrong.mp4');p.click('#dstream')
        p.wait_for_function("()=>!document.querySelector('#dgo').disabled")
        verify('valid media' in p.inner_text('#dst'))
        verify(p.evaluate("async()=>(await fileForTest.getFile()).size")==len(media))
    test('Stream original to disk and abort invalid replacement',disk)
    test('Local video upload and rename',lambda:verify(run(src='upload',fields={'name':'Final'})==('Final.webm',media)))
    test('Choose one exported video from ZIP',lambda:verify(run(src='account.zip',choice=True)==('my clip.webm',media)))
    test('Choose exported captions from ZIP',lambda:verify(run('subs','account.zip',choice=True)==('en.vtt',captions)))
    test('ZIP without matching video',lambda:run(src='empty.zip',error='no matching media'))
    test('Never load private ZIP references',lambda:verify(not any('private.mp4' in u for u in urls)))
    test('Video clip with resize and mute',lambda:verify(.45<check_media(run(src='sample',fields={'fmt':'webm','s':'0.2','e':'1.2','h':'240','mute':'1'})[1])<1.9))
    test('Extract MP3 at 128 kbps',lambda:verify(check_media(run('audio','movie',{'br':'128'})[1],'audio','mp3')>2.6))
    test('WAV clip from upload',lambda:verify(.85<check_media(run('audio','upload',{'fmt':'wav','e':'1'})[1],'audio','wav')<1.2))
    test('Frame to PNG',lambda:verify(Image.open(io.BytesIO(run('thumb','movie',{'fmt':'image/png','w':'320','at':'1'})[1])).size==(320,180)))
    test('YouTube poster with lower-resolution fallback',lambda:verify(run('thumb','https://youtu.be/abcdefghijk')[1][:2]==b'\xff\xd8'))
    test('Video source in an HTML page',lambda:verify(run(src='article',choice=True)[1]==media))
    test('Subtitle track discovery and conversion',lambda:verify(b'00:00:01,000' in run('subs','article',{'fmt':'srt','sh':'1'},choice=True)[1]))
    test('Subtitle demo',lambda:verify(run('subs','sample')[1]==captions))
    test('Direct file with ZIP export',lambda:verify(zipfile.ZipFile(io.BytesIO(run('file','movie',{'fmt':'zip'})[1])).read('Demo clip.webm')==media))
    test('Archive.org item selection',lambda:verify(run(src='https://archive.org/details/item',choice=True)[1]==(td/'video.mp4').read_bytes()))
    test('Wikimedia Commons file selection',lambda:verify(run(src='https://commons.wikimedia.org/wiki/File:Video.mp4',choice=True)[1]==(td/'video.mp4').read_bytes()))
    test('HLS master and fragmented MP4',lambda:verify(check_media(run(src='master.m3u8',choice=True)[1],ext='mp4')>2.6))
    test('HLS byte ranges and TS output',lambda:verify(check_media(run(src='range.m3u8')[1],ext='ts')>2.6))
    for link,why in [('denied.mp4','cannot read'),('wrong.mp4','valid media'),('login.webm','valid media'),('missing','404'),('empty','no downloadable'),('encrypted.m3u8','encrypted'),('live.m3u8','on-demand'),('https://youtu.be/abcdefghijk','exported'),('https://www.netflix.com/title/1','protected'),('ftp://test.example/movie.mp4','HTTPS')]:
        test('Clear fallback for '+link,lambda:run(src=link,error=why))
    def cancel():
        p.evaluate("showDl('video','')");p.click('#demo');p.locator('#dopt select[name=fmt]').select_option(index=1)
        p.check('#dok');p.click('#dgo');p.click('#dcancel');p.wait_for_timeout(300)
        verify('Cancelled' in p.inner_text('#dst') and not p.locator('#dresults .media-output').count())
    test('Cancellation discards incomplete result',cancel)
    test('No backend requests or protected key requests',lambda:verify(not any('/api/ytdl' in u or '/api/dl' in u or u.endswith('key.txt') for u in urls)))
    test('No uncaught browser errors',lambda:verify(not errors,errors))
    b.close()
passed=sum(r=='PASS' for n,r in checks)
summary=f'{passed} passed, {len(checks)-passed} failed'
print(summary)
(root/'downloads-report.md').write_text('# DoneKwik v1.0.0 browser downloads\n\n'+summary+'. Chromium tests use a synthetic clip, local files and simulated provider responses. No live third-party service is certified.\n\n| Result | Check |\n|---|---|\n'+''.join(f'| {r} | {n} |\n' for n,r in checks))
sys.exit(int(passed!=len(checks)))

