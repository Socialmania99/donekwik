/* DoneKwik v1.0.0. Public link queue with individual saves and batch ZIP.
   Queue contents live only in this document. */
const universal=(()=>{
  const M=DKMedia, root=h('div','card');root.id='universal';root.hidden=true;dsec.append(root);
  root.innerHTML='<div class="u-head"><label for="ulinks">File links</label><button class="quiet" id="uexample">Try 3 samples</button></div>'+
   '<textarea id="ulinks" rows="3" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste a link or a list of links, one per line"></textarea>'+
   '<div class="u-head u-help"><small id="ucount">Up to 25 links · Documents, media, archives and more</small><div><button class="quiet" id="upaste">Paste</button><button class="quiet" id="uimport">Import list</button><input type="file" aria-label="Text file with links" id="utxt" accept=".txt,.url,.csv,text/plain" hidden></div></div>'+
   '<div class="opts" id="uoptions"><label>When a link is a page<select id="upage"><option value="discover">Find published files</option><option value="raw">Save HTML source</option></select></label>'+
   '<label>Filename prefix (optional)<input id="uprefix" maxlength="50" placeholder="Keep original names"></label></div>'+
   '<label class="chk"><input type="checkbox" id="uok">I have permission to save these files.</label>'+
   '<div class="act"><button class="btn" id="ugo">Get files</button><button class="ghost" id="uzip" hidden>Save all as ZIP</button><button class="ghost" id="ucancel" hidden>Cancel</button><button class="ghost" id="udesktop">Desktop download</button><button class="ghost" id="uclear">Clear</button></div>'+
   '<section id="ubatch" class="dk-batch" hidden><b>Save on this computer</b><p class="mu">Use the desktop app for video pages, available quality levels, DASH or large files. For account-only files, use the browser companion while signed in to the original site.</p>'+
   '<label>Desktop output<select id="uformat"><option>Best video + audio</option><option>MP4 if available</option><option>Up to 1080p</option><option>Up to 720p</option><option>Audio MP3</option><option>Audio WAV</option><option>Audio M4A</option><option>Thumbnail</option><option>Direct file</option></select></label>'+
   '<label class="chk"><input id="uinclude" type="checkbox"><span>Include these links in the ZIP as plain text. Keep it private if a link grants access.</span></label>'+
   '<div class="act"><button id="uapp" class="btn">Get desktop app (.zip)</button><button id="ucompanion" class="ghost">Get browser companion (.zip)</button></div></section>'+
   '<p role="status" aria-live="polite" id="ustatus"></p><div id="urows"></div>'+
   '<details class="u-notes"><summary>Large files, platform links and browser access</summary><p>For a large file, choose Save to disk when available. If a source blocks reading, right-click or long-press its original link and choose Save link as, or open it and use your browser’s save controls. A sign-in or player page may require the provider’s own download button.</p>'+
   '<p>You can also use the optional DoneKwik companion included in the full project on desktop Chrome and Edge. It uses the browser download manager. It cannot unlock private or protected videos.</p><p>Files stay on this device. Links go directly to their hosts when you request them. Each in-memory batch is limited to 512 MiB.</p></details>';
  const $u=id=>root.querySelector('#u'+id),input=$u('links'),rows=$u('rows'),status=$u('status'),go=$u('go'),zip=$u('zip'),ok=$u('ok');
  const make=(label,fn,primary=false)=>{const b=h('button',primary?'btn':'ghost',label);b.onclick=fn;return b};
  const anchor=(u,title)=>{const a=h('a','u-direct',title+' ↗');a.href=M.link(u);a.rel='noreferrer noopener';a.target='_blank';return a};
  $u('desktop').setAttribute('aria-expanded','false');
  let queue=[],job=null,bytes=0;
  const count=()=>queue.filter(f=>f.data).length;
  function busy(active){
    for(const el of root.querySelectorAll('input,select,textarea,button:not(#ucancel)'))el.disabled=active;
    $u('cancel').hidden=!active;zip.hidden=count()<1;go.textContent=count()?'Retry remaining':queue.length===1?'Get file':'Get files';
    const done=queue.length>0&&!queue.some(r=>allowed(r)&&!r.data);
    if(done && count())go.textContent='Files ready';
    if(!active)go.disabled=done
  }
  function row(record){
    const {name,url,kind,label,source}=record;
    const box=h('div','u-row'),main=h('div','u-main'),actions=h('div','act'),note=h('p','mu'),p=h('progress');
    p.max=1;p.hidden=true;const title=h('b','',name),meta=h('small','mu',label+(url?' · '+new URL(url).hostname:''));
    main.append(title,meta);box.append(main,actions,p,note);rows.append(box);
    Object.assign(record,{actions,note,p,box,title,main});
    if(!url){note.textContent=record.error;return}
    actions.append(anchor(url,'Original link'));
    if(url!==source)actions.append(anchor(source,'Share page'));
    if(kind==='youtube'){
      const id=DKSources.youtube(url);
      title.textContent='YouTube · '+id;
      for(const [tab,caption] of [['video','Video options'],['audio','Audio'],['subs','Subtitles'],['thumb','Get thumbnail']])
        actions.append(make(caption,()=>{showDl(tab,url);if(ok.checked)dq('#dok').checked=true},tab==='video'));
      actions.append(anchor('https://studio.youtube.com/video/'+id+'/edit','YouTube Studio'));
      note.textContent='Choose an output for this player link. Desktop downloads and tab recordings stay separate from file ZIPs.';
    }else if(kind==='catalog'){
      actions.append(make('Choose files',()=>showDl('file',url)));
    }else if(kind==='protected'){
      note.textContent='This is a protected service. Use the provider’s authorized download option.';
    }else{
      if(window.showSaveFilePicker&&!['platform','hls','manifest'].includes(kind))
        actions.append(make('Save to disk',()=>disk(record)));
      const tab=(mode,label)=>actions.append(make(label,()=>showDl(mode,url)));
      if(kind==='platform'){tab('video','Video options');tab('audio','Audio');tab('subs','Subtitles')}
      if(kind==='video'||kind==='hls')tab('video',kind==='hls'?'Select quality':'Video options');
      if(kind==='audio'||kind==='video')tab('audio','Audio options');
      if(kind==='subs')tab('subs','Convert captions');
      if(kind==='platform')note.textContent='We can check for published files if the page allows access. Otherwise use the platform’s own download option.';
      if(kind==='manifest')note.textContent='For an authorized, clear DASH video, choose Desktop download. Select Best video + audio to merge the tracks.';
    }
  }
  function refresh(){
    if(job)return;
    $u('options').hidden=false;
    $u('batch').hidden=true;$u('include').checked=false;$u('desktop').setAttribute('aria-expanded','false');
    queue=[];bytes=0;rows.replaceChildren();status.textContent='';
    const lines=[...new Set(input.value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean))];
    $u('count').textContent=lines.length?lines.length+' unique link'+(lines.length===1?'':'s')+' · 25 per batch':'Up to 25 links · Documents, media, archives and more';
    if(lines.length>25){status.textContent='Choose up to 25 links per batch.';busy(false);go.disabled=true;return}
    for(const line of lines){
      let item;
      try{
        const record=DKSources.type(M.link(line));
        if(siteOf(record.url)?.tier==='drm')record.kind='protected';
        item={...record,name:M.getName(record.url)||record.label};
        if(!new URL(item.url).pathname.split('/').pop())item.name=new URL(item.url).hostname
      } catch(e){item={name:'Check link '+(queue.length+1),error:e.message}}
      queue.push(item);row(item)
    }
    busy(false);
    const singleVideo=queue.length===1&&!!DKSources.publicPost(queue[0].url);
    $u('options').hidden=singleVideo;
    if(singleVideo){
      go.disabled=false;go.textContent='Video options';status.textContent=queue[0].kind==='youtube'?'Choose video, audio, subtitles or thumbnail below.':'Choose video options to save a public post.';return
    }
    const available=queue.filter(allowed);
    if(queue.length&&!available.length){go.disabled=true;status.textContent='See the options below for this source.'}
  }
  const allowed=r=>r.url&&!['youtube','protected','manifest','catalog'].includes(r.kind);
  const prefix=()=>{const s=$u('prefix').value.trim();return s?M.fileName(s)+'-':''};
  function progress(r,n,total){
    r.p.hidden=false;if(total)r.p.value=n/total;else r.p.removeAttribute('value');
    r.note.textContent=fmt(n)+(total?' of '+fmt(total):' received')
  }
  function ready(){
    if(job)return false;
    if(!queue.length){status.textContent='Paste at least one HTTPS file link.';input.focus();return false}
    if(!ok.checked){status.textContent='Confirm permission before downloading.';ok.focus();return false}
    return true
  }
  function finish(msg){
    job=null;busy(false);status.textContent=msg;
    for(const r of queue)r.p.hidden=true
  }
  async function disk(r){
    if(!ready())return;
    job=new AbortController();busy(true);let sink;
    try{
      const handle=await window.showSaveFilePicker({suggestedName:prefix()+r.name});
      sink=await handle.createWritable();
      const res=await M.read(r.url,job.signal,(a,b)=>progress(r,a,b),Number.MAX_SAFE_INTEGER,undefined,sink,true);
      if(res.kind==='page'&&$u('page').value!=='raw')throw Error('The host sent a web page. Use Get files to find published links.');
      job.signal.throwIfAborted();await sink.close();sink=null;
      hist(handle.name,transfers.n,res.size);r.note.textContent='Saved '+handle.name+' · '+fmt(res.size)
    }catch(e){if(sink)await sink.abort().catch(()=>{});r.note.textContent=e.name==='AbortError'?'Save cancelled.':e.message}
    finish(r.note.textContent)
  }
  function picker(r,items,kind='any'){
    if(!items.length)throw Error('No public file links found. Use the original page, or select Save HTML source.');
    r.select?.remove();const field=h('div','u-select'),select=h('select');
    select.setAttribute('aria-label','File from '+r.name);
    for(const [i,o] of items.entries())select.add(new Option(o.label,i));
    field.append(select,make('Use selected link',()=>{
      const url=items[+select.value].url;
      if(kind==='video')showDl('video',url);
      else{input.value=queue.map(x=>x===r?url:x.source||'').join('\n');refresh()}
    }));r.select=field;r.box.append(field);
    r.note.textContent=items.length+' available. Choose a source to continue.'
  }
  async function get(r,signal){
    const raw=$u('page').value==='raw';
    let item=await M.read(r.url,signal,(n,total)=>progress(r,n,total),M.limit-bytes,undefined,undefined,true);
    signal.throwIfAborted();
    if(item.kind==='page'){
      if(!raw){
        if(item.size>5*1024*1024)throw Error('Page too large to inspect. Choose Save HTML source or enter a direct file URL.');
        return picker(r,M.discover(await item.blob.text(),item.url,'file'))
      }
      if(!/\.html?$/i.test(item.name))item.name+='.html'
    }
    if(item.kind==='hls'){
      if(item.size>5*1024*1024)throw Error('Choose a smaller playlist.');
      const list=M.playlist(await item.blob.text(),item.url);
      if(list.variants)return picker(r,list.variants,'video');
      const file=await M.assemble(list,signal,(i,n,b)=>{progress(r,i+1,n);r.note.textContent='Part '+(i+1)+' of '+n+' · '+fmt(b)},M.limit-bytes);
      item={name:base({name:item.name})+(list.init?'.mp4':'.ts'),blob:file,size:file.size}
    }
    signal.throwIfAborted();
    if(item.size+bytes>M.limit)throw Error('Try a smaller batch or use Save to disk.');
    const name=prefix()+item.name;
    r.title.textContent=name;r.note.textContent='Ready · '+(item.size?fmt(item.size):'Empty file, 0 bytes');
    r.data={name,blob:item.blob};bytes+=item.size;r.box.classList.add('u-done');
    const o={n:name,b:item.blob,at:new Date(),u:URL.createObjectURL(item.blob),t:transfers};
    transfers.all.push(o);hist(name,transfers.n,item.size);usage();
    const saveButton=make('Save',()=>save(name,item.blob).catch(e=>r.note.textContent=e.message),true);
    r.actions.prepend(saveButton,make('Details & send to',()=>select({k:'f',o})));
    r.select?.remove()
  }
  async function start(){
    if(queue.length===1&&DKSources.publicPost(queue[0].url)){showDl('video',queue[0].url);if(ok.checked)dq('#dok').checked=true;return}
    if(!ready())return;
    const pending=queue.filter(r=>allowed(r)&&!r.data);
    job=new AbortController();busy(true);
    for(const [i,r] of pending.entries()){
      status.textContent='Getting file '+(i+1)+' of '+pending.length+'…';
      r.note.textContent='Connecting…';r.select?.remove();
      try{await get(r,job.signal)}
      catch(e){
        r.note.textContent=job.signal.aborted?'Cancelled.':e.message;
        if(/cannot read|stopped responding/i.test(e.message)){
          r.note.textContent='The host did not let this page read the file. Right-click or long-press Original link and choose Save link as, or open the source to save it.';
          if(!r.fallback){
            r.fallback=true;
            r.actions.append(make('Desktop app',()=>DKPlayer.packageZip('desktop',m=>r.note.textContent=m)),make('Browser companion',()=>DKPlayer.packageZip('companion',m=>r.note.textContent=m)))
          }
        }
      }finally{r.p.hidden=true}
      if(job.signal.aborted)break
    }
    finish((job.signal.aborted?'Cancelled. ':'')+count()+' of '+queue.length+' ready. '+(count()?'Save individually or as a ZIP. ':'')+(queue.length>count()?'Check the other links below.':''))
  }
  zip.onclick=async()=>{
    if(!ready())return;
    job=new AbortController();busy(true);
    try{
      const z=new JSZip(),seen=new Set();
      for(const {data:d} of queue)if(d){
        let name=d.name,i=1;while(seen.has(name.toLowerCase()))name=(++i)+'-'+d.name;seen.add(name.toLowerCase());z.file(name,d.blob)
      }
      const out=await z.generateAsync({type:'blob',compression:'STORE',streamFiles:true},m=>{
        status.textContent='Creating ZIP · '+Math.round(m.percent)+'%'
      });
      job.signal.throwIfAborted();await save('DoneKwik-files.zip',out);finish('ZIP ready · '+count()+' files.')
    }catch(e){finish(job.signal.aborted?'ZIP cancelled.':e.message)}
  };
  $u('desktop').setAttribute('aria-controls','ubatch');
  $u('desktop').onclick=()=>{
    const pane=$u('batch');
    pane.hidden=!pane.hidden;$u('desktop').setAttribute('aria-expanded',String(!pane.hidden));
    if(!pane.hidden){
      $u('format').value=queue.length&&queue.every(r=>['image','file','subs'].includes(r.kind))?'Direct file':'Best video + audio';
      $u('include').disabled=!queue.length;
      if(!queue.length)$u('include').checked=false;
      pane.scrollIntoView({block:'nearest'})
    }
  };
  $u('app').onclick=()=>{
    const include=$u('include').checked;
    if(include&&!ready())return;
    if(include&&queue.some(r=>!r.url||!r.url.startsWith('https://')||r.kind==='protected')){
      status.textContent='Remove invalid, protected or non-HTTPS links before including a list.';return
    }
    const links=queue.map(item=>DKSources.publicPost(item.url)||item.url);
    if(include&&links.join('\n').length>60000){status.textContent='Use a shorter list of links.';return}
    DKPlayer.packageZip('desktop',msg=>status.textContent=msg,include?{links,preset:$u('format').value}:null)
  };
  $u('companion').onclick=()=>DKPlayer.packageZip('companion',msg=>status.textContent=msg);
  go.onclick=start;input.oninput=refresh;$u('page').onchange=refresh;$u('prefix').onchange=refresh;
  input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();go.click()}};
  $u('clear').onclick=()=>{input.value='';ok.checked=false;$u('prefix').value='';$u('page').value='discover';refresh();input.focus()};
  $u('cancel').onclick=()=>job?.abort();
  $u('example').onclick=()=>{input.value=['assets/sample.webm','assets/sample.vtt','assets/valley.webp'].map(x=>new URL(x,location.href).href).join('\n');$u('page').value='discover';refresh()};
  $u('paste').onclick=async()=>{try{input.value=(await navigator.clipboard.readText()).trim();refresh()}catch{input.focus();status.textContent='Use Ctrl+V, ⌘V or long-press to paste.'}};
  $u('import').onclick=()=>$u('txt').click();
  $u('txt').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value='';
    if(file.size>512*1024){status.textContent='Choose a link list under 512 KB.';return}
    const lines=(await file.text()).split(/\r?\n/).map(x=>x.trim().replace(/^URL=/i,'')).filter(l=>/^(?:https?:\/\/)/i.test(l));
    input.value=lines.join('\n');refresh();if(!lines.length)status.textContent='No links found. Use one URL per line.'
  };
  return {show(k,u){root.hidden=k!=='any';if(!root.hidden&&!job&&u!==undefined){input.value=u;ok.checked=false;refresh()}}}
})();
