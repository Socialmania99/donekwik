"""Public-link routing, browser downloads and a real two-origin HTTP fixture for CORS."""
import os, sys, io, json, re, zipfile, threading, tempfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
sample=(ROOT.parent/'assets'/'sample.webm').read_bytes()
site=sys.argv[1].rstrip('/')+'/'
report=[]
def check(label,ok,detail=''):
    report.append((label,bool(ok)))
    print('PASS' if ok else 'FAIL',label,'' if ok else str(detail)[:200],flush=True)
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        if 'allow' in self.path:self.send_header('Access-Control-Allow-Origin','*')
        self.send_header('Content-Type','application/octet-stream')
        self.end_headers();self.wfile.write(b'Local public test file')
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
other='http://127.0.0.1:'+str(server.server_port)
def responses(route):
    file=route.request.url.split('/')[-1]
    headers={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'Content-Disposition, Content-Range'}
    status=200;mime='application/octet-stream';data=b'a\0data'
    if file=='zipper':headers['Content-Disposition']='attachment; filename="duplicate.dat"'
    if file=='blank':data=b''
    if file=='denied':route.abort();return
    if file=='missing':status=404
    if file=='pdf':data=b'%PDF-1.7\nfile\n'
    if file=='partial':status=206;headers['Content-Range']='bytes 0-5/55'
    if file=='article':
        mime='text/html'
        data=b'<a download href="/duplicate.dat">Data file</a><video src="demo.webm"></video><script>throw Error("never run")</script>'
    if file=='wrong.mp4':mime='video/mp4';data=b'Access denied'
    if file=='demo.webm':mime='video/webm';data=sample
    if file=='sheet':mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    if file=='missing':data=b'missing'
    if file=='big':headers['Content-Length']=str(600*1024**2)
    route.fulfill(body=data,status=status,content_type=mime,headers=headers)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'))
    a=b.new_page(accept_downloads=True,service_workers='block')
    a.set_default_timeout(4200)
    errors=[];requests=[]
    a.on('pageerror',lambda err:errors.append(str(err)))
    a.on('request',lambda req:requests.append(req.url))
    a.route('https://storage.example/**',responses)
    a.goto(site)
    def finished():
        a.wait_for_function("()=>document.querySelector('#ucancel').hidden")
    def run():
        a.check('#uok');a.click('#ugo');finished()
        return a.inner_text('#ustatus')
    def load(*args):
        a.fill('#ulinks','\n'.join(p if p.startswith(('ftp:','https:','http:')) else 'https://storage.example/'+p for p in args))
    def save(selector):
        with a.expect_download() as r:a.locator(selector).first.click()
        return r.value.suggested_filename,Path(r.value.path()).read_bytes()
    def archive():return zipfile.ZipFile(io.BytesIO(save('#uzip')[1]))
    a.fill('#gs','https://storage.example/pdf');a.press('#gs','Enter')
    check('Any link on home opens Universal with the original input',a.is_visible('#universal') and a.input_value('#ulinks').endswith('/pdf'))
    a.click('#ugo')
    check('Permission required before the first network read','Confirm' in a.inner_text('#ustatus') and not any('storage.example' in r for r in requests))
    r=run();check('Extensionless binary identified',save('.u-row .btn')[0]=='pdf.pdf',r)
    a.click('#uexample');r=run();z=archive()
    check('Bundled real files round-trip in one ZIP',len(z.filelist)==3 and all(z.read(n)==(ROOT.parent/'assets'/n).read_bytes() for n in z.namelist()),r)
    load('duplicate.dat','zipper','duplicate.dat','sheet','weird.wxyz','blank','denied','missing','partial','wrong.mp4','big')
    r=run()
    check('Deduplicate repeated URLs',a.locator('.u-row').count()==10)
    check('Mixed results preserve good files',a.locator('.u-done').count()==5,a.inner_text('#urows'))
    z=archive()
    check('Duplicate names preserved in ZIP',{'duplicate.dat','2-duplicate.dat'}<=set(z.namelist()),z.namelist())
    check('Original unknown extension retained',z.read('weird.wxyz')==b'a\0data')
    check('Empty files supported',z.read('blank')==b'')
    check('Office file MIME type maps to extension','sheet.xlsx' in z.namelist())
    for label,s in [('Explicit browser fallback','Original link'),('Missing file','HTTP 404'),('Partial response rejection','part of this file'),('Invalid video detection','valid media file'),('Memory cap','memory limit')]:
        check(label,s in a.inner_text('#urows'),a.inner_text('#urows')[-420:])
    run();check('Retry leaves successful rows intact',a.locator('.u-done').count()==5)
    load('article');run();check('Page discovery offers actual assets',a.locator('.u-select option').count()==2)
    a.select_option('.u-select select',index=1);a.click('.u-select button');run()
    check('File fetched from page matches original',save('.u-row .btn')[1]==sample)
    load('article');a.select_option('#upage','raw');a.fill('#uprefix','Raw');a.press('#uprefix','Tab');run()
    name,data=save('.u-row .btn');check('Explicit HTML export with filename prefix',name=='Raw-article.html' and b'<video' in data,name)
    a.click('#uclear');check('Clear releases the queue and resets permission',not a.is_checked('#uok') and not a.locator('.u-row').count())
    load('https://github.com/owner/project/blob/main/assets/file.pdf','https://www.dropbox.com/scl/fi/abc/intro.mp4?dl=0&rlkey=test','https://drive.google.com/file/d/testid/view')
    links=a.locator('.u-row a:first-child').evaluate_all('as=>as.map(a=>a.href)')
    check('GitHub public file mapping',links[0]=='https://raw.githubusercontent.com/owner/project/main/assets/file.pdf')
    check('Dropbox share key preserved','dl=1' in links[1] and 'rlkey=test' in links[1])
    check('Drive file mapping','id=testid' in links[2] and 'export=download' in links[2])
    load('https://youtu.be/abcdefghijk','https://www.netflix.com/watch/1','ftp://test.com/a','https://archive.org/details/test')
    check('No misleading file save for a player, invalid URL or collection',not a.is_enabled('#ugo') and 'YouTube Studio' in a.inner_text('#urows'))
    a.set_input_files('#utxt',{'name':'links.txt','mimeType':'text/plain','buffer':b'https://storage.example/abc.dat\nhttps://storage.example/demo.webm'})
    a.wait_for_selector('#urows .u-row:nth-child(2)')
    check('Import link list',a.locator('.u-row').count()==2)
    load(*[str(i) for i in range(26)])
    check('Batch limit is explicit',not a.is_enabled('#ugo') and '25' in a.inner_text('#ustatus'))
    a.click('#uclear');a.click('#uexample');run()
    a.set_viewport_size({'width':360,'height':850})
    check('Mobile queue fits the viewport',a.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    a.click('footer a[href="#download-any"]');check('Footer opens Universal',a.is_visible('#universal'))
    a.click('header a[href="#home"]');a.click('#quickDl');check('Homepage shortcut opens Universal',a.is_visible('#universal'))
    a.click('header a[href="#home"]')
    paths=a.evaluate("CARDS.map(c=>c.path)")
    check('114 distinct links',len(set(paths))==len(paths)==114)
    check('All tools show category artwork and an individual symbol',a.locator('.tool .dkw-art svg').count()==114)
    check('Nine illustrated categories plus All',a.locator('#filters .art-mini').count()==9)
    a.click('#quickDl')
    # Two actual loopback ports exercise browser cross-origin enforcement.
    # HTTPS and LAN input policy stays in production. Read via native fetch
    # in the test only, so no insecure test exceptions enter the product.
    a.goto(site+'robots.txt')  # Standalone test document, outside the app HTTPS-only policy.
    cors=a.evaluate("""async url=>Promise.all(['allow','deny'].map(async k=>{try{return await (await fetch(url+'/'+k)).text()}catch{return 'blocked'}}))""",other)
    check('Chromium cross-origin access enforced for HTTP fixture',cors==['Local public test file','blocked'],cors)
    check('No uncaught exceptions',not errors,errors)
    b.close()
server.shutdown()
total=sum(ok for _,ok in report)
print('SUMMARY',total,'passed',len(report)-total,'failed')
(ROOT/'universal-report.md').write_text('# DoneKwik v1.0.0 universal checks\n\n'+str(total)+' passed, '+str(len(report)-total)+' failed. Local site, synthetic host responses and two real HTTP origins. Share link checks cover URL mapping only.\n\n| Check | Result |\n|---|---|\n'+''.join('| '+n+' | '+('PASS' if ok else 'FAIL')+' |\n' for n,ok in report))
sys.exit(int(total!=len(report)))
