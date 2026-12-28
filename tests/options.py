"""Advanced presets. Try each non-default dropdown value independently on fixtures."""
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
    for tool,group,inputs in a.evaluate("tools.filter(t=>t.advanced).map(t=>[t.id,t.cat,t.any?'*':t.in])"):
        files=[]
        if inputs:
            name={'mht':'test.mht','jpg-pdf':'photo.jpg','corrupt':'b.bin','unlock':'locked.pdf'}.get(tool,'a.pdf' if group=='PDF' else 'icon.svg' if inputs=='svg' else 'photo.'+('jpg' if inputs.startswith('jpg') else inputs if inputs in ['webp','avif'] else 'png'))
            files=[f/name]
            if tool=='merge':files.append(f/'b.pdf')
        controls=a.evaluate("""id=>[...document.querySelectorAll('#t-'+id+' .opts select')].map(e=>[e.name,e.value,[...e.options].filter(x=>x.value!==e.value).map(x=>x.value)])""",tool)
        base={k:default for k,default,_ in controls}
        cases=[(k,v) for k,_,vals in controls for v in vals]
        if tool in ('protect','des-encrypt') or not cases:cases.insert(0,(None,'sample'))
        extra={'count':{'rate':'120'},'pdf-png':{'sc':'1'},'pdf-wm':{'opacity':'42','t':'DoneKwik'},'pdf-num':{'font':'13','start':'10'},'aes-encrypt':{'context':'demo'},'aes-decrypt':{'context':'demo'},'palette':{'n':'3'},'pdf-ext':{'r':'1,3'}}
        if tool in ('tweet','instagram'):
            a.set_input_files('#t-'+tool+' [name=avatar]',f/'photo.png')
            a.set_input_files('#t-'+tool+' [name=photo]',f/'photo.jpg')
        for k,v in cases:
            label=tool+' · '+(k+' = ' if k else '')+v
            settings={**base,**opts.get(tool,{}),**extra.get(tool,{})}
            if k:settings[k]=v
            if tool=='des-decrypt' and k=='fmt':settings['src']=results['des-'+v]
            if tool=='base64' and k=='mode':settings['src']='SGVsbG8='
            if tool=='objects' and k=='kind':settings['n']=3
            if tool=='frombinary':settings['src']='01000001'
            if tool=='fromascii':settings['src']='65'
            try:
                status,names,enc=run(tool,files,settings)
                assert status.startswith('Done'),status or 'validation failed'
                if tool=='camera':
                    a.locator('#t-camera .preview button').first.click();a.wait_for_selector('#t-camera .res .row',timeout=4000)
                    a.locator('#t-camera .preview button').nth(1).click()
                    assert a.evaluate('!liveCamera')
                elif tool=='mht':assert 'Page preview' in a.inner_text('.printPages')
                elif tool=='line' and v=='Pack':assert a.locator('#t-line .preview a').count()>=1
                else:
                    data=base64.b64decode(enc)
                    assert names and data
                    if tool=='protect':(f/'locked.pdf').write_bytes(data)
                    if tool=='aes-encrypt':opts['aes-decrypt']['src']=data.decode()
                    if tool=='des-encrypt':results['des-'+settings['fmt']]=data.decode()
                    if tool in ('des-decrypt','aes-decrypt'):assert data==b'Hello, DoneKwik!'
                    if names[0].endswith(('.webp','.png','.jpg')):Image.open(io.BytesIO(data)).load()
                    if names[0].endswith('.pdf') and tool!='protect':assert len(PdfReader(io.BytesIO(data)).pages)>0
                    if tool=='qr' and v=='SVG':assert b'<svg' in data
                    if tool=='base64' and k=='mode':assert data==b'Hello'
                record(label,True)
            except Exception as e:record(label,False,str(e)[:150])
    record('No uncaught exceptions',not errors,str(errors)[:125])
    b.close()
n=sum(p for _,p,_ in report)
print('SUMMARY',n,'passed',len(report)-n,'failed')
(root/'options-report.md').write_text('# DoneKwik v1.0.0 advanced options\n\n'+str(n)+' passed, '+str(len(report)-n)+' failed. Non-default dropdowns are selected one at a time. Tools without a dropdown use a fixture or custom values. This checks execution and output, not every combination or every pixel. Simulated CDN, camera and saved metadata. See the core audit for the original workspaces.\n\n| Tool and option | Outcome | Detail |\n|---|---|---|\n'+''.join('| '+label.replace('|','/')+' | '+('Pass' if p else 'Fail')+' | '+detail.replace('|','/')+' |\n' for label,p,detail in report))
sys.exit(int(n!=len(report)))
