"""Offline integration with real yt-dlp and FFmpeg. Only generated, local media."""
import sys, os, tempfile, json, threading, subprocess, functools
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'desktop'))
import DoneKwik as dk
passed=[]
def check(title,test):
    assert test,title
    print('PASS',title,flush=True);passed.append(title)
def tracks(path):
    return {x['codec_type'] for x in json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))['streams']}
def ff(*args):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(here.parent/'assets/sample.webm'),*args],cwd=source,check=True)
class Local(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/restricted') and self.path!='/restricted.bin?access=fixture':
            self.send_error(403);return
        if self.path=='/login.mp4':
            self.send_response(200);self.send_header('Content-type','text/html');self.end_headers();self.wfile.write(b'<html>Login</html>');return
        try:super().do_GET()
        except (BrokenPipeError, ConnectionResetError):pass
    def log_message(self,*args): pass
with tempfile.TemporaryDirectory() as temp:
    source=Path(temp)/'src';source.mkdir();out=Path(temp)/'saved'
    (source/'restricted.bin').write_bytes(bytes(range(256))*3000)
    ff('-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','clip.mp4')
    ff('-c:v','libx264','-g','24','-c:a','aac','-f','hls','-hls_time','1','-hls_playlist_type','vod','video.m3u8')
    ff('-c:v','libx264','-g','24','-c:a','aac','-f','dash','-seg_duration','1','split.mpd')
    (source/'post.html').write_text('<html><head><title>My sample</title></head><body><video controls src="clip.mp4"></video></body></html>')
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(source)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(server.server_port)+'/'
    for i,invalid in enumerate([base,'https://user:pass@example.org/','file:///input','https://127.0.0.1/run','https://www.netflix.com/title/1']):
        try:dk.checked(invalid);raise AssertionError('unsafe input')
        except ValueError:check('Rejected disallowed input '+str(i+1),True)
    original=dk.checked
    dk.checked=lambda s:s if s.startswith(base) else original(s)
    engine=dk.Engine(lambda s:print(s[:200],flush=True))
    def run(path,*args,**kwargs):return engine.run(base+path,out,*args,**kwargs)
    check('Signed direct file matches exactly',run('restricted.bin?access=fixture','Direct file')[0].read_bytes()==(source/'restricted.bin').read_bytes())
    try:run('restricted.bin','Direct file');raise AssertionError('saved a denied file')
    except HTTPError as e:check('Private file denial is respected',e.code==403)
    try:run('login.mp4','Direct file');raise AssertionError('saved login page')
    except ValueError:check('No login HTML saved as video',not (out/'login.mp4').exists())
    available=run('split.mpd',probe=True)
    check('Find separate audio and video formats',len(available)>=2)
    selection=next(s for s in available.values() if '+ba/' in s)
    merged=run('split.mpd',selection=selection)[0]
    check('Selected DASH video and audio merged by FFmpeg',tracks(merged)=={'video','audio'})
    check('Direct video from a readable HTML page',tracks(run('post.html')[0])=={'audio','video'})
    check('Finite HLS with audio',tracks(run('video.m3u8','Up to 720p')[0])=={'audio','video'})
    for ext in ['MP3','WAV','M4A']:
        audio=run('clip.mp4','Audio '+ext)[0]
        check('FFmpeg '+ext,audio.suffix=='.'+ext.lower() and tracks(audio)=={'audio'})
    check('MP4 preference yields playable output',tracks(run('clip.mp4','MP4 if available')[0])=={'audio','video'})
    # Reproduce a machine where only yt-dlp is available. Hide PATH from
    # the child process too, so yt-dlp can't silently use the system FFmpeg.
    binary=dk.engine()
    with patch.dict(os.environ,{'PATH':''}),patch.object(dk.tools,'find',side_effect=lambda name: binary if name=='yt-dlp' else None):
        no_tools=run('clip.mp4')[0]
        low=run('clip.mp4','Up to 720p')[0]
        mp4=run('clip.mp4','MP4 if available')[0]
        explicit=run('clip.mp4',selection=next(iter(run('clip.mp4',probe=True).values())))[0]
        check('No video-only option offered without FFmpeg',all('+ba/' not in s for s in run('split.mpd',probe=True).values()))
        for fmt in ('Audio MP3','Captions SRT'):
            try:run('clip.mp4',fmt);raise AssertionError(fmt+' should require FFmpeg')
            except RuntimeError as e:check(fmt+' explains how to repair tools','Repair tools' in str(e))
        try:run('split.mpd');raise AssertionError('Saved a video without audio')
        except RuntimeError as e:check('Separate tracks require repair when FFmpeg is absent','Repair tools' in str(e))
    for mode,item in [('Automatic',no_tools),('720p',low),('MP4',mp4),('Manual',explicit)]:
        check(mode+' downloads with yt-dlp alone and retains sound',tracks(item)=={'video','audio'})
    previous=(out/'restricted.bin').read_bytes()
    try:run('restricted.bin?access=fixture','Direct file');raise AssertionError('overwrite')
    except FileExistsError:check('Does not overwrite existing files',(out/'restricted.bin').read_bytes()==previous)
    engine.cancel()
    try:run('clip.mp4');raise AssertionError('not cancelled')
    except InterruptedError:check('Cancel prevents a queued download',True)
    server.shutdown()
version=subprocess.check_output(dk.engine()+['--version'],text=True).strip()
(here/'desktop-report.md').write_text('# DoneKwik v1.0.0 desktop engine\n\n'+str(len(passed))+' checks passed using yt-dlp '+version+' and FFmpeg. The fixture is served only on loopback during this test. A temporary test override allows its exact origin. Third-party sites, desktop UI and Windows installation are outside this test.\n\n'+'\n'.join('- PASS · '+x for x in passed)+'\n')
print(len(passed),'passed')

