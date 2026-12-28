"""Offline player regression. Simulated display source, real MediaRecorder, downloads and ffprobe.
No request for third-party media. An argument logger stands in for desktop tools.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json, subprocess, sys, tempfile, re, zipfile
root=Path(__file__).resolve().parent
passed=[]
def check(name,cond):
    assert cond,name
    print('PASS',name,flush=True);passed.append(name)
video='AbCd1F-g_2H'
share='https://youtu.be/'+video+'?si=example&list=ignored'
url='https://www.youtube.com/watch?v='+video
site=sys.argv[1].rstrip('/')+'/'
with tempfile.TemporaryDirectory() as folder,sync_playwright() as pw:
    temp=Path(folder)
    br=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream=display-media-type=browser'])
    context=br.new_context(accept_downloads=True,service_workers='block')
    a=context.new_page();a.set_default_timeout(5200)
    errors=[];external=[]
    a.on('pageerror',lambda e:errors.append(str(e)))
    def intercept(route):
        if route.request.url.startswith(site):route.continue_()
        else:external.append(route.request.url);route.abort()
    a.route(re.compile('^https?://'),intercept)
    a.goto(site+'#download-video')
    a.fill('#du',share)
    def cmd():return a.text_content('.dk-advanced > pre')
    def tab(name):a.click('#dtabs [data-mode='+name+']')
    def act(name):a.click('[data-way='+name+']')
    def download(selector):
        with a.expect_download() as dl:a.click(selector)
        r=dl.value;p=temp/r.suggested_filename;r.save_as(p);return p
    check('Share link replaces invalid Get video and preserves only its ID',not a.is_visible('#dgo') and url in cmd() and 'ignored' not in cmd() and 'example' not in cmd())
    check('Upload and public thumbnail actions',a.locator('#dsite a').last.get_attribute('href')=='https://studio.youtube.com/video/'+video+'/edit' and 'Get thumbnail' in a.inner_text('#dsite'))
    a.click('#desktop-app')
    check('Consent required to use the launcher','permission' in a.inner_text('#dst'))
    a.check('#dok')
    for path in ['watch?v='+video+'&list=discard','shorts/'+video,'live/'+video,'embed/'+video,'v/'+video]:
        a.fill('#du','https://www.youtube.com/'+path)
        check('YouTube '+path.split('?')[0].split('/')[0],url in cmd() and 'discard' not in cmd())
    a.fill('#du',share)
    for value in ['https://www.youtube.com.evil.example/watch?v='+video,'https://youtube.com/watch?v=evil','https://youtube.com/channel/'+video,'https://fake:password@youtu.be/'+video,'https://youtu.be/'+video+'%22%26x','https://vimeo.com/12345/extra','http://youtu.be/'+video,'https://x.com/test/status/1234%26evil']:
        check('Rejected invalid link '+str(len(passed)+1),not a.evaluate('s=>!!DKSources.publicPost(s)',value))
    a.select_option('#player-os','win');a.select_option('#player-fmt','720')
    with zipfile.ZipFile(download('#desktop-app')) as package:
        check('Desktop ZIP contains the real engine and launcher',all(package.read(name)==(root.parent/'desktop'/name).read_bytes() for name in ('DoneKwik.py','ToolSetup.py','Start-Windows.cmd','Setup-Windows.cmd','README.md')))
        check('Job includes only the public post and output options',json.loads(package.read('links.json'))=={'links':[url],'preset':'Up to 720p','language':'en'})
    a.click('.dk-advanced > summary')
    win=download('.player-pane .act .ghost')
    check('Windows launcher has a quality cap, checks tools and requests confirmation',win.suffix=='.cmd' and cmd() in win.read_text() and 'height<=?720' in cmd() and 'where /q' in win.read_text() and 'choice /m' in win.read_text())
    a.select_option('#player-os','linux')
    shell=download('.player-pane .act .ghost')
    for tool in ['yt-dlp','ffmpeg','deno','ffprobe']:
        path=temp/tool;path.write_text('#!/bin/sh\nprintf "%s\\n" "$@" > "$HOME/args"\n');path.chmod(0o700)
    subprocess.run(['sh',shell],env={'HOME':str(temp),'PATH':str(temp)+':/usr/bin:/bin'},check=True)
    args=(temp/'args').read_text().splitlines()
    check('Shell passes exactly one canonical URL and fixed options to argument logger',args[-2:]==['--',url] and '--no-playlist' in args and args.count(url)==1 and 'bv*[height<=?720]+ba/b[height<=?720]' in args and (temp/'Downloads/DoneKwik').is_dir())
    tab('audio');a.select_option('#player-fmt','wav')
    check('Audio command changes formats','--audio-format wav' in cmd() and url in cmd())
    tab('subs');a.select_option('#player-lang','mr');a.select_option('#player-fmt','srt')
    check('Caption command skips video and supports Marathi SRT','--skip-download' in cmd() and 'mr(-orig)?' in cmd() and '--convert-subs srt' in cmd())
    act('export')
    check('Caption editor opens the selected video',a.locator('.player-pane a').get_attribute('href').endswith('/'+video+'/translations'))
    tab('thumb');check('Thumbnail controls replace desktop tools',not a.is_visible('#player-tools') and a.is_visible('#dgo') and not a.is_visible('#dopt [name=at]'))
    tab('file');check('Direct file recognizes a player link',url in cmd() and not a.is_visible('#dstream'))
    tab('any');a.fill('#ulinks',share);a.check('#uok');a.click('#ugo')
    check('Universal single link routes to video options',url in cmd() and a.is_checked('#dok'))
    for link in ['https://www.instagram.com/reel/Example123/','https://www.tiktok.com/@demo/video/1234567890123456789','https://www.facebook.com/watch/?v=12345678','https://x.com/demo/status/123456789','https://vimeo.com/123456','https://www.reddit.com/r/demo/comments/abcdef/title','https://www.dailymotion.com/video/x123456']:
        a.fill('#du',link+('&' if '?' in link else '?')+'redirect=ignored')
        check('Public post options for '+link.split('/')[2],link.rstrip('/') .replace('/watch/?','/watch?') in cmd() and 'ignored' not in cmd())
    a.goto(site+'#download-video?youtube='+video)
    a.wait_for_function("()=>document.querySelector('#du').value.includes('watch?v=')")
    check('Companion deep link opens the identified video',a.input_value('#du')==url)
    a.set_viewport_size({'width':360,'height':812})
    for mode in ['video','subs','audio']:
        tab(mode)
        a.click('.dk-advanced > summary');a.click('.dk-steps summary')
        check('Mobile layout for '+mode,a.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    a.set_viewport_size({'width':1200,'height':900})
    a.check('#dok')
    for mode in ['video','audio']:
        tab(mode);act('record');a.click('.player-pane .btn:visible')
        a.wait_for_function("()=>document.querySelector('#dst').textContent.includes('Recording with tab audio')")
        a.wait_for_timeout(900);a.get_by_role('button',name='Pause',exact=True).click()
        check('Pause '+mode,a.is_visible('text=Resume') and a.is_disabled('#du'))
        a.get_by_role('button',name='Resume',exact=True).click()
        a.wait_for_timeout(1100);a.get_by_role('button',name='Stop & preview',exact=True).click()
        saved=download('#dresults .btn')
        info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(saved)]))
        kinds={t['codec_type'] for t in info['streams']}
        check('Saved '+mode+' recording contains expected streams',kinds==({'audio','video'} if mode=='video' else {'audio'}) and a.is_enabled('#du'))
    tab('video');act('record');a.click('.player-pane .btn:visible')
    a.wait_for_function("()=>document.querySelector('#dst').textContent.includes('Recording with')")
    a.get_by_role('button',name='Discard',exact=True).click()
    check('Discard releases controls without a partial output',a.is_enabled('#du') and not a.locator('#dresults .btn').count())
    a.fill('#du','https://media.example/file.mp4')
    check('Direct media controls return after changing the URL',a.is_visible('#dopt') and a.is_visible('#dgo') and not a.is_visible('#player-tools'))
    a.goto(site+'#home');a.fill('#gs',share);a.press('#gs','Enter')
    check('Home search opens the right video options',url in cmd())
    a.click('#dmain .dk-helpers summary')
    with zipfile.ZipFile(download('#dmain .dk-helpers button >> nth=1')) as package:
        check('Browser companion ZIP is complete and free of input URLs',all(package.read(p.name)==p.read_bytes() for p in (root.parent/'companion').iterdir() if p.is_file()) and 'links.json' not in package.namelist())
    tab('any');a.fill('#ulinks',share+'\nhttps://vimeo.com/123456?foo=discard')
    a.click('#udesktop')
    with zipfile.ZipFile(download('#uapp')) as pkg:
        check('Universal package excludes input by default','links.json' not in pkg.namelist())
    a.check('#uok');a.check('#uinclude');a.select_option('#uformat','Audio MP3')
    with zipfile.ZipFile(download('#uapp')) as pkg:
        check('Opt-in two-link desktop batch and preset',json.loads(pkg.read('links.json'))=={'links':[url,'https://vimeo.com/123456'],'preset':'Audio MP3'})
    a.fill('#ulinks','https://example.com/private.pdf?example=1');a.click('#udesktop')
    check('Editing a batch resets consent to include URLs',not a.is_checked('#uinclude') and a.input_value('#uformat')=='Direct file')
    check('No automatic contact with external providers',not external)
    check('No uncaught page errors',not errors)
    br.close()
(root/'player-report.md').write_text('# DoneKwik v1.0.0 player links\n\n'+str(len(passed))+' checks passed. Chromium used a simulated tab source with actual WebM encoding and file saves. ffprobe inspected the streams. The local shell test used an argument logger. Windows launcher contents were inspected. No live provider download, real desktop installation or private account was tested.\n\n'+'\n'.join('- PASS · '+name for name in passed)+'\n')
print(len(passed),'passed',flush=True)
