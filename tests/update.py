"""Run against two static builds in a private temp folder. First argument is the previous docs/ directory."""
from pathlib import Path
import functools, os, shutil, sys, threading, tempfile
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
report=[]
def ok(title,test):
    assert test,title
    print('PASS',title);report.append(title)
with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    public=Path(temp)/'donekwik'
    shutil.copytree(Path(sys.argv[1]),public)
    srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=temp))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(srv.server_port)+'/donekwik/'
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'))
    ctx=b.new_context();p=ctx.new_page();errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    p.reload()
    ok('Installed previous release and warmed its script cache',p.locator('.tool').count() in (113,114) and p.evaluate('!!navigator.serviceWorker.controller'))
    old_cache=p.evaluate('caches.keys()')
    p.click('.tool .star >> nth=0')
    old=p.evaluate('localStorage.getItem("dk-fav")')
    shutil.copytree(root.parent/'docs',public,dirs_exist_ok=True)
    p.goto(url+'index.html#download-any')
    ok('First visit after upgrade opens Universal without a second reload',p.is_visible('#ulinks') and p.evaluate("CARDS.length===114"))
    ok('Saved favorites survive upgrade',old and old==p.evaluate('localStorage.getItem("dk-fav")'))
    p.evaluate("navigator.serviceWorker.ready.then(s=>s.update()).then(()=>true)")
    p.wait_for_function("async old=>(await caches.keys()).some(k=>k.includes('universal.')&&!old.includes(k))",arg=old_cache)
    p.wait_for_function("async()=>!!(await caches.match(document.querySelector('script[src*=\"player.js\"]').src))")
    ctx.set_offline(True);p.reload()
    ok('Offline cache contains upgraded scripts',p.is_visible('#ugo'))
    p.click('#uexample');p.check('#uok');p.click('#ugo')
    p.wait_for_function("()=>document.querySelector('#ucancel').hidden")
    ok('All three universal demo files available offline',p.locator('.u-done').count()==3)
    p.evaluate("showDl('video','https://youtu.be/abcdefghijk')")
    ok('Player options available after offline upgrade',p.is_visible('#desktop-app'))
    ok('No uncaught errors during upgrade',not errors)
    b.close();srv.shutdown()
(root/'update-report.md').write_text('# DoneKwik v1.0.0 returning visitor checks\n\nUpgrade from the previous browser-only release in a Chromium profile with its old service worker still installed.\n\n'+''.join('- PASS · '+t+'\n' for t in report))
