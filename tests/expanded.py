"""Exercise the expanded catalog against a built site. Usage: python tests/expanded.py http://localhost:8080/"""
import sys, os, base64, io, json, tempfile, hashlib, re, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
from pypdf import PdfReader
import fixtures
root=pathlib.Path(__file__).resolve().parent
tmp=tempfile.TemporaryDirectory()
f=pathlib.Path(fixtures.make(tmp.name))
Image.open(f/'photo.png').save(f/'photo.avif')
(f/'test.mht').write_text('MIME-Version: 1.0\nContent-Type: multipart/related; boundary="abc"\n\n--abc\nContent-Type: text/html\n\n<h2>Page preview</h2><script>alert(1)</script>\n--abc--')
testdata={'brand':'Example','url':'https://example.org','email':'test@example.org','operator':'Example','service':'Converts text','rules':'Local only','extra':'No tracking'}
opts={'crop':{'x':10,'y':20,'w':150,'h':130},'protect':{'pw':'sample-pass','confirm':'sample-pass'},'unlock':{'pw':'sample-pass'},'aes-encrypt':{'pw':'sample-password','confirm':'sample-password'},'aes-decrypt':{'pw':'sample-password'},'des-encrypt':{'pw':'1234567890123456','iv':'0123456789abcdef'},'des-decrypt':{'pw':'1234567890123456','iv':'0123456789abcdef'},'terms':testdata,'privacy':testdata,'split':{'ranges':'1-2,3'},'from64':{'src':base64.b64encode((f/'photo.png').read_bytes()).decode()},'thumb':{'src':'abcdefghijk'},'line':{'src':'123'},'trending':{'json':json.dumps({'items':[{'id':'abcdefghijk','snippet':{'title':'Sample','channelTitle':'Channel'}}]})},'tags':{'src':'{"videoDetails":{"keywords":["one","two"]}}'}}
errors=[]; report=[]; results={}
def record(label,ok,detail=''):
    print('PASS' if ok else 'FAIL',label,detail,flush=True);report.append((label,ok,detail))
def run(tool,files=None,values=None):
    a.evaluate("""id=>{openTool(id);cur.set([])}""",tool)
    sel='#t-'+tool
    if files: a.set_input_files(sel+' .drop input',files)
    a.evaluate("""([id,v])=>{for(const [key,value] of Object.entries(v))document.querySelector('#t-'+id+' [name="'+key+'"]').value=value}""",[tool,values or {}])
    a.evaluate("""id=>document.querySelector('#t-'+id+' .act .btn').click()""",tool)
    for _ in range(250):
        if a.evaluate("!document.querySelector('#t-'+cur.id+' .act .btn').disabled"):break
        a.wait_for_timeout(50)
    return a.evaluate("""async()=>{let status=document.querySelector('#t-'+cur.id+' .st').textContent;let os=cur.all;let data=os.length?await new Promise(res=>{let rd=new FileReader;rd.onload=()=>res(rd.result.split(',')[1]);rd.readAsDataURL(os[0].b)}):'';return [status,os.map(o=>o.n),data]}""")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    a=b.new_page(viewport={'width':1376,'height':850},service_workers='block');a.on('pageerror',lambda e:errors.append(str(e)))
    a.route(re.compile(r'^https://(i\.ytimg\.com|stickershop\.line-scdn\.net)/'),lambda route:route.fulfill(path=f/'photo.png',content_type='image/png',headers={'Access-Control-Allow-Origin':'*'}))
    a.goto(sys.argv[1]);a.evaluate('document.fonts.ready.then(()=>true)')
    cat=a.evaluate("CARDS.map(c=>[c.id,c.group,c.title,c.path])")
    record('Catalog count and unique paths',len(cat)==len({r[3] for r in cat})==114)
    (root/'catalog.md').write_text('# DoneKwik v1.0.0 catalog\n\n114 entries, including seven downloader and search modes. Related tasks can share the same converter.\n\n| Category | Tool | URL fragment |\n|---|---|---|\n'+''.join('| '+g+' | '+n+' | `#'+p+'` |\n' for _,g,n,p in sorted(cat,key=lambda r:(r[1],r[2]))))
    for tool,group,inputs in a.evaluate("tools.filter(t=>t.advanced).map(t=>[t.id,t.cat,t.any?'*':t.in])"):
        try:
            files=[]
            if inputs:
                name={'mht':'test.mht','jpg-pdf':'photo.jpg','corrupt':'b.bin','unlock':'locked.pdf'}.get(tool,'a.pdf' if group=='PDF' else 'icon.svg' if inputs=='svg' else 'photo.'+('jpg' if inputs.startswith('jpg') else inputs if inputs in ['webp','avif'] else 'png'))
                files=[f/name]
                if tool=='merge':files.append(f/'b.pdf')
            status,names,enc=run(tool,files,opts.get(tool))
            assert status.startswith('Done'),status or 'validation blocked'
            if tool=='camera':
                a.locator('#t-camera .preview button').first.click()
                a.wait_for_selector('#t-camera .res .row', timeout=4000)
                a.locator('#t-camera .preview button').nth(1).click()
                assert a.evaluate('!liveCamera')
            elif tool=='mht':
                assert 'Page preview' in a.inner_text('.printPages')
                assert len(a.pdf())>1000
            else:
                data=base64.b64decode(enc);assert data and names
                name=names[0]
                if name.endswith(('.jpg','.webp','.png')):
                    i=Image.open(io.BytesIO(data));i.load()
                    if tool=='crop':assert i.size==(150,130)
                    if tool=='slice':assert len(names)==4 and i.size==(200,150)
                    if tool=='invert':assert i.getpixel((0,0))[:3]==(255,255,127)
                    if tool=='qr':assert len(i.getcolors())==2
                elif name.endswith('.svg'):
                    assert b'<svg' in data and b'<path' in data
                elif name.endswith('.pdf'):
                    reader=PdfReader(io.BytesIO(data))
                    if tool=='protect':
                        assert reader.is_encrypted
                        (f/'locked.pdf').write_bytes(data)
                    else:
                        assert not reader.is_encrypted
                        n=len(reader.pages);assert n>0
                        if tool=='merge':assert n==5
                        if tool=='split':assert n==2 and len(names)==2
                        if tool=='unlock':assert n==3
                elif name.endswith('.bin'):assert len(data)<(f/'b.bin').stat().st_size
                else:
                    t=data.decode();results[tool]=t
                    if tool in ['aes-encrypt','des-encrypt']:opts[tool.replace('encrypt','decrypt')]['src']=t
                    if tool in ['aes-decrypt','des-decrypt']:assert t=='Hello, DoneKwik!'
                    if tool in ['md5','sha1','sha224','sha256','sha384','sha512','ripemd160']:assert t==hashlib.new(tool,b'Hello, DoneKwik!').hexdigest()
                    if tool=='words':assert 'lakh' in t
                    if tool=='unicode':assert 'भारत' in t
                    if tool=='tags':assert t=='one, two'
                    if tool=='json-tree':assert a.locator('.tree details').count()>1
            detail={'thumb':'Mocked CDN response','line':'Mocked CDN response','trending':'Saved JSON response','tags':'Saved JSON input','camera':'Simulated camera','mht':'Preview and print to PDF'}.get(tool,'')
            record(tool,True,detail)
        except Exception as e:record(tool,False,str(e)[:180])
    status,_,_=run('unlock',[f/'locked.pdf'],{'pw':'wrong password'})
    record('Wrong PDF password rejected',status.startswith('⚠'))
    status,_,_=run('aes-decrypt',values={'src':results['aes-encrypt'],'pw':'wrong password'})
    record('Wrong AES password rejected',status.startswith('⚠'))
    if os.environ.get('HEIC_TEST'):
        status,names,data=run('image',[os.environ['HEIC_TEST']],{'fmt':'image/png'})
        record('HEIC file decodes',status.startswith('Done') and base64.b64decode(data).startswith(b'\x89PNG'),status)
    import zipfile,subprocess
    def inspect(label,tool,files,settings,expect):
        try:
            status,names,data=run(tool,[f/x for x in files],settings)
            assert expect(status,names,base64.b64decode(data)),str(names)+' '+status
            record(label,True)
        except Exception as err:
            record(label,False,str(err)[:160])
    (f/'note.txt').write_text('   test   \n   Another line   ')
    (f/'sample.srt').write_text('1\n00:00:01,000 --> 00:00:02,000\n<b>Speech</b>')
    inspect('Sheet selection','sheet',['book.xlsx'],{'fmt':'csv','sheet':2},lambda s,n,b:len(n)==1 and b'line1' in b and b'Chai' not in b)
    inspect('Force text cell types','sheet',['book.xlsx'],{'fmt':'json','sheet':1,'types':'text'},lambda s,n,b:json.loads(b)[0]['Qty']=='3')
    inspect('Heading and whitespace','doc',['note.txt'],{'fmt':'txt','heading':'Example','space':'trim'},lambda s,n,b:b==b'Example\n\ntest\nAnother line')
    inspect('Subtitle scale, shift and formatting','subs',['sample.srt'],{'fmt':'vtt','sh':'0.5','scale':'200','styles':'strip'},lambda s,n,b:b'00:00:02.500 --> 00:00:04.500' in b and b'<b>' not in b)
    def archive_ok(s,n,b):
        z=zipfile.ZipFile(io.BytesIO(b))
        return n==['new-name.zip'] and len(z.namelist())==2 and all(x.compress_type==0 for x in z.infolist())
    inspect('Archive naming, duplicates and compression','zip',['note.txt','note.txt'],{'mode':'create','level':'0','name':'new-name.zip'},archive_ok)
    inspect('Match checksum','hash',['note.txt'],{'expected':hashlib.sha256((f/'note.txt').read_bytes()).hexdigest()},lambda s,n,b:'Checksum matches.' in s)
    inspect('Reject checksum mismatch','hash',['note.txt'],{'expected':'0'*64},lambda s,n,b:'Checksum mismatch.' in s)
    inspect('PDF 270 degree turn','pdf-rot',['a.pdf'],{'angle':'270'},lambda s,n,b:PdfReader(io.BytesIO(b)).pages[0].rotation==270)
    inspect('PDF custom number start','pdf-num',['a.pdf'],{'start':7,'font':14},lambda s,n,b:'7 / 9' in PdfReader(io.BytesIO(b)).pages[0].extract_text())
    inspect('PDF custom stamp','pdf-wm',['a.pdf'],{'t':'APPROVED','opacity':20,'angle':0},lambda s,n,b:'APPROVED' in PdfReader(io.BytesIO(b)).pages[0].extract_text())
    inspect('PDF text with joined lines','pdf-txt',['a.pdf'],{'line':'Join lines'},lambda s,n,b:len(b)>10 and b'\n' not in b)
    if os.environ.get('JSQR'):
        def scan(s,n,b):
            im=Image.open(io.BytesIO(b)).convert('RGBA')
            script="const qr=require(process.env.JSQR),fs=require('fs'),r=qr(new Uint8ClampedArray(fs.readFileSync(0)),512,512);if(r)process.stdout.write(r.data)"
            return subprocess.check_output(['node','-e',script],input=im.tobytes()).decode()=='DoneKwik भारत'
        inspect('Independent QR scan with jsQR','qr',[],{'src':'DoneKwik भारत','width':512,'ecc':'High'},scan)
    for width in [390,1440]:
        a.set_viewport_size({'width':width,'height':844})
        bad=a.evaluate("""()=>{const bad=[];for(let c of CARDS){c.go();if(document.documentElement.scrollWidth>innerWidth+1||(!cur&&!c.id.startsWith('download-')))bad.push(c.id)}showHome('All');return bad}""")
        record(str(width)+'px · all 114 entries open without horizontal page overflow',not bad,','.join(bad))
    record('No uncaught page errors',not errors,', '.join(errors)[:300])
    b.close()
ok=sum(1 for _,v,_ in report if v);print('SUMMARY',ok,'passed',len(report)-ok,'failed')
(root/'expanded-report.md').write_text('# DoneKwik v1.0.0 expanded browser checks\n\n'+str(ok)+' passed, '+str(len(report)-ok)+' failed. Tests use Chromium and local fixtures. Live external services are not certified.\n\n| Result | Check | Scope |\n|---|---|---|\n'+''.join('| '+('PASS' if v else 'FAIL')+' | '+n+' | '+d.replace('|','/')+' |\n' for n,v,d in report))
sys.exit(int(ok!=len(report)))
