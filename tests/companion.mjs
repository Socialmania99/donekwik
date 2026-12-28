// Companion logic checks. Browser APIs and DOM nodes are simulated.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir=new URL('../companion/',import.meta.url),src=file=>readFileSync(new URL(file,dir),'utf8');
const manifest=JSON.parse(src('manifest.json'));
const passed=[];
function check(label,value){assert.ok(value,label);console.log('PASS',label);passed.push(label)}
check('Manifest and entry points',manifest.version==='1.0.0'&&manifest.manifest_version===3&&!!src(manifest.background.service_worker)&&!!src(manifest.action.default_popup));
check('No persistent site permissions',!manifest.host_permissions&&!manifest.content_scripts&&!manifest.externally_connectable);
check('Identical link handling',src('sources.js')===src('../assets/sources.js'));
const seen=[],files=[],handlers={},tabs=[];
const env=vm.createContext({URL,setTimeout,console,document:{querySelectorAll:()=>files},chrome:{
  tabs:{create:async o=>tabs.push(o)},
  runtime:{onInstalled:{addListener:f=>handlers.install=f}},
  action:{setBadgeText:()=>{},setBadgeBackgroundColor:()=>{}},
  downloads:{download:async o=>{seen.push(o);return seen.length}},
  contextMenus:{removeAll:f=>f(),create:item=>{handlers.item=item},onClicked:{addListener:f=>handlers.clicked=f}}
}});
const run=s=>vm.runInContext(s,env);
env.importScripts=(...files)=>files.forEach(x=>run(src(x)));
run(src('worker.js'));handlers.install();
check('Context menu supports link, image, audio and video',handlers.item.contexts.length===4);
await handlers.clicked({menuItemId:'dk-save',linkUrl:'https://example.org/report.pdf'});
check('Click requests an explicit save',seen.length===1&&seen[0].saveAs&&seen[0].url.endsWith('/report.pdf'));
await run("directSave('https://github.com/Socialmania99/donekwik/blob/main/README.md',false)");
check('GitHub raw file to download manager',seen.at(-1).url==='https://raw.githubusercontent.com/Socialmania99/donekwik/main/README.md'&&!seen.at(-1).saveAs);
for(const [label,link] of Object.entries({player:'https://youtube.com/watch?v=abcdefghijk',playlist:'https://example.org/file.m3u8',unsafe:'javascript:alert(1)',credentials:'https://test:test@example.org/x',local:'https://127.0.0.1/x'})){
 let error=false;try{run('directLink('+JSON.stringify(link)+')')}catch{error=true}
 check('Reject '+label,error)
}
for(const [tagName,src,no] of [['VIDEO','https://media.example/m.mp4'],['A','https://example.org/doc.pdf'],['A','https://example.org/page'],['VIDEO','blob://123'],['VIDEO','https://example.org/private.mp4',true],['IMG','https://example.org/a.jpg'],['VIDEO','https://media.example/m.mp4']]){
 files.push({tagName,src,textContent:'',naturalWidth:640,closest:()=>no,hasAttribute:()=>false})
}
check('Source picker discovers and deduplicates published files and respects nodownload',run('visibleSources()').length===3);
await handlers.clicked({menuItemId:'dk-save',linkUrl:'https://youtu.be/AbCd1F-g_2H?si=discard-me'});
check('Share link opens DoneKwik video options with the ID only',tabs.length===1&&tabs[0].url==='https://www.socialmania99.com/donekwik/#download-video?youtube=AbCd1F-g_2H'&&seen.length===2);
check('Reject lookalike host',!run("playerLink('https://youtube.com.example.org/watch?v=abcdefghijk')"));
const html=src('popup.html');
check('Popup has all scripts and controls',Array.from(html.matchAll(/src="([^"]+)"/g)).every(m=>existsSync(new URL(m[1],dir)))&&Array.from(src('popup.js').matchAll(/\$\('(\w+)'\)/g)).every(m=>html.includes('id="'+m[1]+'"')));
writeFileSync(new URL('companion-report.md',import.meta.url),'# DoneKwik v1.0.0 optional companion\n\n'+passed.length+' unit checks passed. Chrome extension APIs and DOM nodes were simulated. Installation and native save dialogs require manual verification in desktop Chrome or Edge.\n\n'+passed.map(x=>'- PASS · '+x).join('\n')+'\n')
