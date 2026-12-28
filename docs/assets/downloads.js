/* DoneKwik v1.0.0. All six download views share a browser-local workspace. */
let dk='video';
const transfers={n:'Browser downloads',id:'downloads',all:[]};
const dsec=h('section'); dsec.hidden=true;dsec.id='dl';main.append(dsec);
const dq=s=>$(s,dsec);
const DT=[['any','Universal'],['video','Video'],['audio','Audio'],['subs','Subtitles'],['thumb','Thumbnail'],['file','Direct file'],['open','Open-license search']];
function showDl(k,u){dk=k||dk;show('dl','Download');dtab(dk,u)}
function dtab(k,u){downloads.switchTab(k,u)}
const downloads=(()=>{
  const M=DKMedia;
  const modes={
    any:['Universal downloader','Save files in your browser or choose Desktop download for video pages and large files.'],
    video:['Video downloader','Save a direct video, edit a clip or choose how to save a supported video link.','Paste a video page, direct media link or unencrypted on-demand M3U8 playlist.','video/*,.mkv,.mov,.webm,.m4v'],
    audio:['Audio extractor','Extract a soundtrack, trim a clip or convert an audio file.','Video or audio file link','audio/*,video/*'],
    subs:['Download subtitles','Select a published track or convert an existing caption file.','Direct SRT, VTT or a page with caption tracks','.srt,.vtt'],
    thumb:['Download thumbnails','Capture a frame or save a published YouTube thumbnail.','Video, image or YouTube link','video/*,image/*'],
    file:['Direct file downloader','Save an accessible file or create a ZIP on this device.','Public file link',''],
    open:['Open-license search','Browse images, video, audio and books at the original sources.']
  };
  dsec.innerHTML='<div class="tabs" id="dtabs"></div>'+
  '<div class="card" id="dmain"><div class="src-label"><label for="du">Source link</label><button class="quiet" id="demo">Try a sample</button></div>'+
  '<div class="dbar"><input id="du" type="url" placeholder="Paste an https:// link" autocomplete="off" spellcheck="false"><button class="ghost" id="dp">Paste</button></div>'+
  '<div class="source-hint mu" id="hint"></div><div class="drop local-d" id="ldrop"><span id="di"></span><div><b>Choose a file</b> or drop it here<small id="chosen">Use a local file or a media export ZIP</small></div><input id="dlocal" type="file" aria-label="Choose local source" hidden></div>'+
  '<div id="dsite" class="source-hint" aria-live="polite"></div><div id="dopt" class="opts"></div>'+
  '<label class="chk"><input type="checkbox" id="dok"><span>I have permission to save this content. <a href="#legal">Terms</a></span></label>'+
  '<div id="player-tools" hidden></div>'+
  '<div class="act"><button class="btn" id="dgo"></button><button class="ghost" id="dstream">Save original to disk</button><button class="ghost" id="dcancel" hidden>Cancel</button><button class="ghost" id="dclear">Clear</button></div>'+
  '<div class="pg"><i></i></div><p class="st" role="status" id="dst"></p><div id="dchoices"></div><div id="dresults"></div></div>'+
  '<div class="card" id="dopen" hidden><div class="dbar"><select id="os" aria-label="Source" style="width:auto"><option value=openverse-images>Images (Openverse)<option value=openverse-audio>Audio (Openverse)<option value=commons>Wikimedia Commons<option value=archive>Internet Archive<option value=gutenberg>Books (Gutenberg)</select><input id="oq" aria-label="Search for media" placeholder="Search free-to-use media"><button class="btn" id="osb">Search</button></div><p class="st" id="ost"></p><div class="grid" id="ores" style="margin-top:10px"></div></div>';
  const el=id=>dq('#'+id),input=el('du'),action=el('dgo'),status=el('dst'),opts=el('dopt'),choices=el('dchoices'),bar=dq('.pg i'),result=el('dresults');
  const set=(msg,p=0)=>{status.textContent=msg;bar.style.width=Math.max(0,Math.min(100,p*100))+'%'};
  const button=(s,fn,cls='ghost')=>{let b=h('button',cls,s);b.onclick=fn;return b};
  function external(url,label,cls=''){
    const a=h('a',cls,label);a.href=M.link(url);a.target='_blank';a.rel='noopener noreferrer';return a
  }
  DKPlayer.helpers(el('dmain'),set);
  let local=null,job=null;
  function field(n,l,control){
    const label=h('label','',l);control.name=n;label.append(control);opts.append(label);return control
  }
  function pick(n,l,vs){
    const select=field(n,l,h('select'));
    for(const [value,title] of vs)select.add(new Option(title,value));
    return select
  }
  function number(n,l,v,min=0,max=86400,step=.1) {
    return Object.assign(field(n,l,h('input')),{type:'number',min,max,step,name:n,value:v,placeholder:'End of file'})
  }
  const vals=()=>Object.fromEntries([...opts.querySelectorAll('[name]')].map(i=>[i.name,i.value]));
  function renderOptions(){
    opts.replaceChildren();
    const addTime=()=>[number('s','Start (seconds)',0),number('e','End (seconds)','')];
    const original=['original','Original quality'];
    let select,controls=[],rate;
    if(dk==='video'){
      select=pick('fmt','Output',[original,...Array.from(new Map(vt.map(([mime,x])=>[x,[mime,x.toUpperCase()+' · edit or convert']])).values())]);
      controls=[pick('h','Max height',[['0','Original'],...[2160,1440,1080,720,480,360,240].map(x=>[x,x+'p'])]),pick('bpp','Quality',[['3','Balanced'],['6','High'],['1.5','Smaller file']]),...addTime(),pick('mute','Sound',[['0','Keep'],['1','Mute']]),pick('sp','Speed',[1,.5,.75,1.25,1.5,2].map(s=>[s,s+'×']))];
    }
    if(dk==='audio'){
      select=pick('fmt','Output',[...(hasMp3?[['mp3','MP3']]:[]),['wav','WAV'],['original','Original audio file']]);
      rate=pick('br','MP3 bitrate',[192,128,256,64].map(b=>[b,b+' kbps']));
      controls=[...addTime(),pick('mono','Channels',[['0','Keep'],['1','Mono']]),number('gain','Volume %',100,0,300,1)]
    }
    if(dk==='subs'){
      select=pick('fmt','Output',[['original','Original captions'],['srt','SRT'],['vtt','WebVTT'],['txt','Plain text']]);
      controls=[number('sh','Shift (seconds)',0,-86400),pick('styles','Formatting',[['keep','Keep tags'],['strip','Strip tags']])]
    }
    if(dk==='thumb'){
      pick('fmt','Save as',[['image/jpeg','JPG'],['image/png','PNG'],...(WEBP?[['image/webp','WebP']]:[])]);
      number('at','Frame time (seconds)',0);number('w','Maximum width (px)',1920,16,8192,1);
      pick('size','YouTube resolution',[['maxresdefault','Best available'],['sddefault','Standard'],['hqdefault','High'],['mqdefault','Medium']])
    }
    if(dk==='file')select=pick('fmt','Save as',[['original','Original file'],['zip','ZIP archive']]);
    Object.assign(field('name','Output name (optional)',h('input')),{placeholder:'Use original name',maxLength:120});
    if(select){
      select.onchange=()=>{
        if(rate)rate.disabled=rate.parentElement.hidden=select.value!=='mp3';
        controls.forEach(i=>{i.disabled=i.parentElement.hidden=select.value==='original'});sync()
      };select.onchange()
    }
  }
  const youtube=DKSources.youtube;
  let activePlayer=null,recording=false;
  function closePlayer(){
    activePlayer?.close?.();activePlayer=null
  }
  window.addEventListener('pagehide',closePlayer);
  function consent(){
    if(el('dok').checked)return true;
    set('Confirm you have permission to save this content.');el('dok').focus();return false
  }
  function showPlayer(raw,id,isYouTube){
    const slot=el('dsite'),tools=el('player-tools'),mode=dk==='file'?'video':dk;
    const url=isYouTube?DKPlayer.watch(id):M.link(raw);
    const top=h('div',isYouTube?'player-top youtube-top':'player-top'),tabs=h('div','player-tabs'),pane=h('div','player-pane');
    const canCapture=['video','audio'].includes(mode)&&DKPlayer.canRecord()&&(mode!=='audio'||MediaRecorder.isTypeSupported('audio/webm'));
    const studio=isYouTube?('https://studio.youtube.com/video/'+id+'/'+(mode==='subs'?'translations':'edit')):url;
    const nav=h('div','act');
    top.append(h('b','',isYouTube?'YouTube · '+id:new URL(url).hostname),external(url,isYouTube?'Open video ↗':'Open source ↗','ghost'));
    if(isYouTube){
      nav.append(external(studio,'YouTube Studio ↗','ghost'),button('Get thumbnail',()=>showDl('thumb',raw)));
    }
    const localButton=button('Choose local file',()=>el('dlocal').click());nav.append(localButton);
    slot.append(top,h('p','mu','This link opens a player. Choose a way to save your '+({video:'video',audio:'audio',subs:'subtitles'})[mode]+'.'),nav);
    tools.replaceChildren(tabs,pane);
    const lock=active=>{
      recording=active;
      for(const e of [input,el('dlocal'),el('demo'),el('dp'),el('dclear'),el('dok')])e.disabled=active;
      tabs.inert=slot.inert=el('dtabs').inert=active
    };
    const choices=[];
    const desktop=DKSources.publicPost(url);
    if(desktop)choices.push(['desktop','Desktop download']);
    if(canCapture)choices.push(['record',mode==='audio'?'Record tab audio':'Record a tab']);
    choices.push(['export',isYouTube?'My uploads':'Source download']);
    if(!isYouTube)choices[desktop?'push':'unshift'](['find','Find published files']);
    const select=value=>{
      closePlayer();reset();pane.replaceChildren();
      for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.way===value);
      if(value==='desktop'){
        activePlayer={start:DKPlayer.desktop(pane,url,mode,consent,set)}
      }else if(value==='record'){
        activePlayer=DKPlayer.capture(pane,mode,consent,present,set,lock)
      }else if(value==='find'){
        pane.append(h('p','mu','Look for public files the site allows your browser to read. You can also use the source’s download controls.'));
        const start=button('Find files',()=>run(false,'',0,true),'btn');pane.append(start);activePlayer={start}
      }else{
        const text=mode==='subs'?'Open Subtitles in Studio, choose a language, then use the track menu to download captions.': 'In YouTube Studio, select Content, find your upload, then choose Menu → Download. Import the MP4 here to edit it or extract audio.';
        pane.append(h('p','',isYouTube?text:'Use the download or export control on the original page, then import the file here.'),external(isYouTube&&mode!=='subs'?'https://studio.youtube.com/':studio,isYouTube?'Open YouTube Studio ↗':'Visit original page ↗','ghost'));
        const start=button('Import file or ZIP',()=>el('dlocal').click(),'btn');pane.append(start);activePlayer={start}
      }
    };
    for(const [value,title] of choices){const b=button(title,()=>select(value),'ghost');b.dataset.way=value;tabs.append(b)}
    select(choices[0][0])
  }
  function chooseLocal(f){
    if(job||recording)return;
    local=f||null;input.value='';el('dlocal').value='';
    el('chosen').textContent=local?local.name+' · '+fmt(local.size):'Use a local file or a media export ZIP';
    el('ldrop').classList.toggle('on',!!local);reset();sync()
  }
  function reset(){set('');choices.replaceChildren();result.replaceChildren()}
  function sync(){
    const raw=input.value.trim(),s=siteOf(raw),slot=el('dsite'),yt=youtube(raw);
    if(!local)el('chosen').textContent=dk==='file'?'Process a file on this device':'Use a local file or a media export ZIP';
    closePlayer();
    slot.replaceChildren();
    let social=false;
    if(!local&&!yt&&raw&&s?.tier!=='drm'&&['video','audio','subs','file'].includes(dk)){
      try{social=DKSources.type(M.link(raw)).kind==='platform'&&!/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(new URL(raw).hostname)}catch{}
    }
    const player=!!((yt&&dk!=='thumb')||social);
    if(modes[dk])$('#sub').textContent=player?'Choose how to save media from this player link.':modes[dk][1];
    slot.classList.toggle('player-info',player);
    opts.hidden=el('ldrop').hidden=el('hint').hidden=action.hidden=player;
    el('player-tools').hidden=!player;el('player-tools').replaceChildren();
    if(player){
      el('dstream').hidden=true;
      showPlayer(raw,yt,!!yt);return
    }
    if(yt&&dk==='thumb')slot.textContent='Using the published video thumbnail. Frame time applies to video files only.';
    else if(s?.tier==='drm')slot.textContent='Protected streaming is unsupported.';
    else if(raw) {
      try{
        const url=M.link(raw);
        slot.append(h('span','',new URL(url).hostname+' · '),external(url,'Open source'));
        if(s?.tier==='platform')slot.append(h('p','','This platform may only offer downloads inside its own app. Use direct file links when the host permits browser access.'))
      }catch{slot.textContent='Enter a valid HTTPS link.'}
    }
    if(raw&&!yt&&s?.tier!=='drm')try{
      const kind=DKSources.type(M.link(raw)).kind;
      if(dk==='video'&&['subs','file','image','audio'].includes(kind))slot.append(button('Open in Universal',()=>showDl('any',raw)));
    }catch{}
    if(dk==='thumb')opts.querySelector('[name=at]').parentElement.hidden=!!yt;
    const original=vals().fmt==='original';
    action.textContent=dk==='video'&&!original?'Convert video':({video:'Get video',audio:original?'Get audio':'Extract audio',subs:'Get subtitles',thumb:'Get thumbnail',file:'Get file'})[dk]||'Get file';
    el('dstream').hidden=!window.showSaveFilePicker||!!local||!raw||!original||!['video','file'].includes(dk)||!!yt||/\.m3u8([?#]|$)/i.test(raw);
    el('dstream').title='Write a large direct file to disk without buffering it in memory'
  }
  function switchTab(k,u){
    closePlayer();
    if(u===undefined&&k==='any'&&!el('dmain').hidden&&DKSources.publicPost(input.value.trim())&&!dq('#ulinks').value.trim())u=input.value.trim();
    if(job){job.abort();job=null;busy(false)}
    dk=k;pathTo('download-'+k);
    for(const b of el('dtabs').children){
      b.classList.toggle('on',b.dataset.mode===k);b.setAttribute('aria-pressed',b.dataset.mode===k)
    }
    const [title,description,hint,accept]=modes[k];
    hd(['All tools','Downloads'],title,description);
    document.title=title+' · DoneKwik';
    el('dopen').hidden=k!=='open';el('dmain').hidden=['open','any'].includes(k);universal.show(k,u);
    if(k==='open'||k==='any')return;
    el('hint').textContent=hint;
    el('dlocal').accept=accept?accept+',.zip,application/zip':'';
    const sampleURL=new URL('assets/sample.'+(k==='subs'?'vtt':'webm'),location.href).href;
    if(u===undefined&&['vtt','webm'].some(x=>input.value===new URL('assets/sample.'+x,location.href).href))input.value=sampleURL;
    input.placeholder='Paste an https:// link';el('di').innerHTML=icon('Upload',23);
    if(u!==undefined){local=null;el('dlocal').value='';el('ldrop').classList.remove('on');input.value=u}
    if(k==='file'&&!local)el('chosen').textContent='Process a file on this device';
    renderOptions();reset();sync()
  }
  function busy(v){
    for(const e of [input,el('dlocal'),el('demo'),el('dp'),el('dclear'),el('dok'),action,el('dstream')])e.disabled=v;
    el('dcancel').hidden=!v;opts.inert=v;choices.inert=v;el('player-tools').inert=v;el('dsite').inert=v
  }
  function present(blob,name,custom){
    if(!blob?.size)throw Error('The output is empty. Check the file and options.');
    const ext=M.suffix(name);
    if(custom.trim())name=M.fileName(custom.replace(/\.[a-z0-9]{1,6}$/i,''))+(ext?'.'+ext:'');
    name=M.fileName(name);
    const o={n:name,b:blob,at:new Date(),u:URL.createObjectURL(blob),t:transfers};
    transfers.all.push(o);hist(name,transfers.n,blob.size);usage();
    const row=h('div','media-output'),info=h('div','media-label');
    if(/^(audio|video|image)\//.test(blob.type)&&!blob.type.includes('mp2t')&&!blob.type.includes('svg')){
      const tag=blob.type.split('/')[0],pv=h(tag==='image'?'img':tag);
      if(tag!=='image'){pv.controls=true;pv.preload='metadata';pv.playsInline=true}else pv.alt=name;
      pv.src=o.u;pv.onerror=()=>pv.replaceWith(h('span','mu','This browser cannot preview this format. You can still save the original.'));
      row.append(pv)
    }
    info.append(badge(ext),h('b','',name),h('small','mu',fmt(blob.size)));row.append(info);
    const buttons=h('div','act');
    buttons.append(button('Save',()=>save(name,blob).catch(e=>set(e.message)),'btn'),button('Details & send to',()=>select({k:'f',o})));
    row.append(buttons);result.append(row);o.row=row
  }
  function selectSource(items,depth){
    if(depth>3)throw Error('Use a direct link to the downloadable resource.');
    if(!items.length)throw Error('No downloadable source for this tab was published on that page. Try a direct link or choose a file.');
    const box=h('label','',items[0].entry?'Choose a file from this ZIP':'Choose a source'),pick=h('select');
    items.forEach((x,i)=>pick.add(new Option(x.label,i)));box.append(pick);
    choices.append(box,button('Use selected source',()=>run(false,items[+pick.value].entry||items[+pick.value].url,depth+1),'btn'));
    set('Found '+items.length+' source'+(items.length===1?'':'s')+'. Choose one to continue.')
  }
  // List archive members without inflating the exported media. A selection
  // never becomes a network URL, even if it has a URL-like filename.
  async function mediaArchive(file,signal) {
    let z;
    try{z=await JSZip.loadAsync(file)}catch{throw Error('Choose a complete ZIP file without password protection.')}
    signal.throwIfAborted();
    const kinds={video:['video'],audio:['audio','video'],thumb:['image','video'],subs:['subs']};
    const items=[];
    for(const e of Object.values(z.files)){
      if(e.dir||e.name.startsWith('__MACOSX/')||e.name.split('/').pop().startsWith('.'))continue;
      if(!kinds[dk]?.includes(M.identify(e.name).kind))continue;
      items.push({label:e.name.slice(-160),entry:e});
      if(items.length>3000)throw Error('Choose an archive with up to 3,000 matching media files.')
    }
    if(!items.length)throw Error('No matching media in this ZIP. Try another tab or select a different file.');
    return selectSource(items,0)
  }
  function readEntry(entry,signal,progress){
    return new Promise((resolve,reject)=>{
      const desc=M.identify(M.fileName(entry.name.split('/').pop())),parts=[];
      const reader=entry.internalStream('uint8array');
      const invalid=()=>Error('This file exceeds 512 MiB when unpacked. Choose a smaller item.');
      const expected=entry._data?.uncompressedSize;
      if(expected>M.limit)return reject(invalid());
      let size=0;
      reader.on('data',(bytes)=>{
        size+=bytes.byteLength;
        if(signal.aborted||size>M.limit){reader.pause();reject(signal.reason||invalid());return}
        parts.push(bytes);progress(size,expected)
      }).on('error',reject).on('end',()=>{
        if(!size || (expected&&size!==expected))return reject(Error('This archive entry is empty or incomplete.'));
        resolve({...desc,blob:new Blob(parts,{type:desc.mime})})
      }).resume()
    })
  }
  async function provider(url,signal){
    let u=new URL(url),id;
    if(/^(www\.)?archive\.org$/.test(u.hostname) && (id=u.pathname.match(/^\/details\/([A-Za-z0-9_.-]+)\/?$/)?.[1])){
      const j=await jsonRead('https://archive.org/metadata/'+encodeURIComponent(id),signal);
      const kinds={video:['video'],audio:['audio','video'],thumb:['image','video'],subs:['subs']};
      return (j.files||[]).filter(f=>f.name&&!f.private&&(dk==='file'||kinds[dk]?.includes(M.identify(f.name).kind)))
        .slice(0,120).map(f=>({label:f.name+' · '+fmt(+f.size||0),url:'https://archive.org/download/'+id+'/'+f.name.split('/').map(encodeURIComponent).join('/')}))
    }
    if(u.hostname==='commons.wikimedia.org' && u.pathname.startsWith('/wiki/File:')){
      const j=await jsonRead('https://commons.wikimedia.org/w/api.php?format=json&action=query&origin=*&prop=imageinfo&iiprop=url&titles='+encodeURIComponent(decodeURIComponent(u.pathname.slice(6))),signal);
      return Object.values(j.query?.pages||{}).flatMap(p=>p.imageinfo||[]).map(i=>({label:M.getName(i.url),url:M.link(i.url)}))
    }
    return null
  }
  async function jsonRead(url,signal){
    const data=await M.read(url,signal,null,6*1024*1024);
    return JSON.parse(await data.blob.text())
  }
  async function poster(id,g,signal){
    const sizes=['maxresdefault','sddefault','hqdefault','mqdefault'];
    for(const size of sizes.slice(sizes.indexOf(g.size))){
      const url='https://i.ytimg.com/vi/'+id+'/'+size+'.jpg';
      try{
        const r=await M.read(url,signal,null,16*1024*1024);
        const im=await createImageBitmap(r.blob);const ok=im.width>120;im.close();
        if(ok)return r
      }catch{signal.throwIfAborted()}
    }
    choices.append(external('https://i.ytimg.com/vi/'+id+'/hqdefault.jpg','Open thumbnail on YouTube','ghost'));
    throw Error('No thumbnail could be read. Open the published image and save it in your browser.')
  }

  async function frame(file,kind,g,signal) {
    let x,obj=URL.createObjectURL(file);
    try{
      if(kind==='image'){x=new Image();x.src=obj;await x.decode()}
      else{
        x=h('video');x.muted=true;x.playsInline=true;
        const event=(name,fn)=>new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>end(Error('Video did not load in time.')),18000);
          function end(e){clearTimeout(timer);x['on'+name]=x.onerror=null;e?reject(e):resolve()}
          x.onerror=()=>end(Error('This video format cannot be read by your browser.'));x['on'+name]=()=>end();fn()
        });
        await event('loadeddata',()=>x.src=obj);signal.throwIfAborted();
        if(+g.at>=x.duration)throw Error('Choose a frame before the end of this video.');
        if(+g.at)await event('seeked',()=>x.currentTime=+g.at)
      }
      const w=x.videoWidth||x.naturalWidth,ht=x.videoHeight||x.naturalHeight;
      const k=Math.min(1,(+g.w||1920)/w);
      return await toB(cv(x,Math.max(1,Math.round(w*k)),Math.max(1,Math.round(ht*k)),true),g.fmt,.94)
    } finally {if(x?.tagName==='VIDEO'){x.removeAttribute('src');x.load()}URL.revokeObjectURL(obj)}
  }
  async function process(item,g,signal,depth){
    let {kind,name,blob,url}=item;
    if(kind==='page'){
      if(blob.size>5*1024*1024)throw Error('Choose a smaller page or paste a media link.');
      return selectSource(M.discover(await blob.text(),url,dk),depth)
    }
    if(kind==='hls'){
      if(dk!=='video'||!url||g.fmt!=='original')throw Error('Use Video with Original quality and a direct M3U8 URL.');
      const list=M.playlist(await blob.text(),url);
      if(list.variants)return selectSource(list.variants,depth);
      blob=await M.assemble(list,signal,(i,n,b)=>set('Part '+(i+1)+' of '+n+' · '+fmt(b),i/n));
      name=base({name})+(list.init?'.mp4':'.ts');kind='video'
    }
    signal.throwIfAborted();
    const file=new File([blob],name,{type:blob.type});
    const emit=(n,b)=>{signal.throwIfAborted();present(b,n,g.name)};
    const progress=(p,t)=>{signal.throwIfAborted();set(t||'Processing…',p)};
    const convert=(id,params)=>tools.find(t=>t.id===id).run([file],key=>params[key]??'',emit,progress,signal);
    if(dk!=='file'&&!({video:['video'],audio:['video','audio'],subs:['subs'],thumb:['video','image']})[dk]?.includes(kind))
      throw Error('The source is not a matching '+dk+' file. Check the link and selected tab.');
    if(g.e!==''&&g.e!==undefined&&+g.e<=+g.s&&g.fmt!=='original')throw Error('End time must be later than start time.');
    if(dk==='audio'&&g.fmt==='original'&&kind!=='audio')throw Error('Choose WAV or MP3 to extract sound from a video.');
    if(dk==='subs'&&(!/-->/m.test(await blob.slice(0,16384).text())))throw Error('No time-coded SRT or VTT captions were found.');
    if(dk!=='file'&&blob.size>0 && /^(?:<!doctype\s+html|<html\b|<\?xml\b|<script\b)/i.test((await blob.slice(0,300).text()).trim()))
      throw Error('The source returned a page instead of media. Use a direct file link.');
    if(g.fmt==='original')emit(name,blob);
    else if(dk==='audio')await convert('audio',{...g,sp:'1',merge:'0'});
    else if(dk==='subs')await convert('subs',{...g,scale:'100'});
    else if(dk==='video')await convert('video',{...g,mode:'video'});
    else if(dk==='thumb'){
      const b=await frame(file,kind,g,signal);
      emit(base(file)+'-frame.'+({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[b.type],b)
    } else if(dk==='file'){
      const z=new JSZip();z.file(name,blob);emit(base(file)+'.zip',await z.generateAsync({type:'blob',compression:'DEFLATE'},p=>progress(p.percent/100,'Packing ZIP…')))
    }
    if(!signal.aborted)set('Ready. Save your file or send it to another tool.',1)
  }
  async function run(stream=false,selected='',depth=0,discover=false) {
    if(job||recording)return;
    if(activePlayer&&!discover&&!selected){activePlayer.start?.focus();return}
    if(!el('dok').checked)return set('Confirm you have permission to save this content.');
    if(!local&&!input.value.trim()&&!selected)return set('Choose a file or enter a source link.');
    if(!opts.hidden)for(const i of opts.querySelectorAll('input'))if(!i.reportValidity())return;
    const g=vals(), controller=job=new AbortController(),signal=controller.signal;
    let sink=null,url='';
    reset();busy(true);
    const progress=(n,total)=>set(fmt(n)+(total?' of '+fmt(total):' received'),total?n/total:.13);
    try{
      set('Checking the source…',.02);
      let item;
      if(local&&(!selected||typeof selected==='object')){
        if(local.size>M.limit)throw Error('Use a file smaller than 512 MiB for in-memory processing.');
        if(selected)item=await readEntry(selected,signal,progress);
        else if(dk!=='file' && M.suffix(local.name)==='zip')return await mediaArchive(local,signal);
        else item={...M.identify(M.fileName(local.name),local.type),blob:local};
        M.checkHeader(item,new Uint8Array(await item.blob.slice(0,512).arrayBuffer()))
      } else{
        url=DKSources.type(M.link(selected||input.value.trim())).url;
        const yt=youtube(url);
        if(siteOf(url)?.tier==='drm')throw Error('Protected streaming is unsupported.');
        if(yt&&dk!=='thumb'){
          job=null;busy(false);return switchTab(dk,url)
        }
        if(stream){
          const name=M.getName(url);
          const handle=await window.showSaveFilePicker({suggestedName:g.name.trim()?M.fileName(g.name)+(M.suffix(name)?'.'+M.suffix(name):''):name});
          signal.throwIfAborted();
          sink=await handle.createWritable();
          const r=await M.read(url,signal,progress,Number.MAX_SAFE_INTEGER,null,sink);
          if(dk==='video'&&r.kind!=='video')throw Error('Please provide a direct video file.');
          signal.throwIfAborted();await sink.close();sink=null;hist(handle.name,transfers.n,r.size);
          return set('Saved '+handle.name+' · '+fmt(r.size),1)
        }
        if(yt)item=await poster(yt,g,signal);
        else{
          const found=await provider(url,signal);
          signal.throwIfAborted();
          if(found)return selectSource(found,depth);
          item=await M.read(url,signal,progress)
        }
      }
      signal.throwIfAborted();await process(item,g,signal,depth)
    }catch(e){
      if(sink)await sink.abort().catch(()=>{});
      if(job!==controller)return;
      if(signal.aborted||e.name==='AbortError')set('Cancelled.');
      else {
        set(e.message||'Could not process the source.');
        if(url&&!youtube(url)&&siteOf(url)?.tier!=='drm'){
          choices.append(external(url,'Original link ↗','ghost'),button('Try Universal',()=>showDl('any',url)));
          if(/cannot read|no downloadable source/i.test(e.message)){
            choices.append(h('small','mu','For an authorized private file, sign in on the original site and save its file link with the browser companion. For a public video page, paste the link into the desktop app and choose Find formats.'),button('Get desktop app',()=>DKPlayer.packageZip('desktop',set)),button('Get browser companion',()=>DKPlayer.packageZip('companion',set)))
          }
        }
      }
    }finally {if(job===controller){job=null;busy(false)}}
  }
  for(const [k,title] of DT){
    const b=button(title,()=>switchTab(k),''); b.dataset.mode=k; el('dtabs').append(b)
  }
  input.oninput=()=>{local=null;el('chosen').textContent='Use a local file or a media export ZIP';el('ldrop').classList.remove('on');reset();sync()};
  input.onkeydown=e=>{if(e.key==='Enter')run()};
  el('dp').onclick=async()=>{try{input.value=(await navigator.clipboard.readText()).trim();input.oninput()}catch{input.focus();set('Use Ctrl+V, ⌘V or long-press to paste.')}};
  const drop=el('ldrop');drop.setAttribute('role','button');drop.tabIndex=0;
  drop.setAttribute('role','button');drop.setAttribute('tabindex','0');
  input.setAttribute('aria-label','Source link');
  drop.onclick=e=>{if(e.target!==el('dlocal'))el('dlocal').click()};
  drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();drop.click()}};
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('on')};
  drop.ondragleave=()=>drop.classList.toggle('on',!!local);
  drop.ondrop=e=>{e.preventDefault();if(job)return;chooseLocal(e.dataTransfer.files[0])};
  el('dlocal').onchange=e=>chooseLocal(e.target.files[0]);
  el('demo').onclick=()=>{
    chooseLocal(null);input.value=new URL('assets/sample.'+(dk==='subs'?'vtt':'webm'),location.href).href;sync();
    set(dk==='subs'?'Two short captions are ready to try.':'Three-second demo with a quiet test tone. You can save and edit this sample.')
  };
  el('dcancel').onclick=()=>{job?.abort();job=null;busy(false);set('Cancelled.')};
  el('dclear').onclick=()=>{chooseLocal(null);el('dok').checked=false;renderOptions();reset();sync()};
  action.onclick=()=>run();el('dstream').onclick=()=>run(true);
  el('osb').onclick=osearch;el('oq').onkeydown=e=>{if(e.key==='Enter')osearch()};
  return {switchTab,closePlayer}
})();

