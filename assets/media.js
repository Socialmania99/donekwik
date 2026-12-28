/* DoneKwik v1.0.0. Direct anonymous media reads and finite clear HLS.
   Responses never go to a relay. Follow references only over HTTPS or on this origin. */
const DKMedia = (() => {
  const MB = 1024 ** 2, limit = 512 * MB;
  const assert = (v, m) => { if (!v) throw Error(m) };
  function link(value, base) {
    let u;
    try { u = new URL(value, base) } catch { throw Error('Paste a full link beginning with https://') }
    assert((u.protocol === 'https:' || (u.protocol === 'http:' && u.origin === location.origin)) &&
      !u.username && !u.password, 'Use a public HTTPS address without embedded credentials.');
    if (u.origin !== location.origin) {
      const host = u.hostname.toLowerCase().replace(/\.$/,'');
      assert(!/^(?:localhost$|0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|\[)|\.(?:local|localhost|internal)$/.test(host),
        'Private network addresses are unsupported.');
    }
    return u.href
  }
  const fileName = x => (x || 'media').replace(/[\x00-\x1f\\\/:*?"<>|\u202a-\u202e\u2066-\u2069]/g, '-')
    .trim().replace(/^[. ]+|[. ]+$/g,'').slice(0,166) || 'media';
  const getName = (url, headers) => {
    const cd = headers?.get('content-disposition') || '';
    let name = cd.match(/filename\*=UTF-8''([^;]+)/i)?.[1] ||
      cd.match(/filename\s*=\s*"?([^";]+)/i)?.[1] || new URL(url).pathname.split('/').pop();
    try { name = decodeURIComponent(name) } catch {}
    return fileName(name)
  };
  const formats = {
    mp4:'video/mp4',m4v:'video/mp4', webm:'video/webm',mov:'video/quicktime',mkv:'video/x-matroska',ogv:'video/ogg',ts:'video/mp2t',
    mp3:'audio/mpeg',m4a:'audio/mp4',oga:'audio/ogg',ogg:'audio/ogg',opus:'audio/ogg',flac:'audio/flac',wav:'audio/wav',aac:'audio/aac',
    vtt:'text/vtt',srt:'application/x-subrip',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',avif:'image/avif',
    m3u8:'application/vnd.apple.mpegurl',html:'text/html',htm:'text/html',pdf:'application/pdf',zip:'application/zip',
    svg:'image/svg+xml',txt:'text/plain',md:'text/markdown',ics:'text/calendar',json:'application/json',xml:'application/xml',csv:'text/csv',
    docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    doc:'application/msword',xls:'application/vnd.ms-excel',ppt:'application/vnd.ms-powerpoint',
    gz:'application/gzip',rar:'application/vnd.rar','7z':'application/x-7z-compressed',tar:'application/x-tar',
    epub:'application/epub+zip',avi:'video/x-msvideo',mpg:'video/mpeg',mpeg:'video/mpeg',bmp:'image/bmp',heic:'image/heic'
  };
  const suffix = n => (n.match(/\.([a-z0-9]{1,8})$/i)?.[1] || '').toLowerCase();
  function identify(name,type) {
    let ext = suffix(name), mime = type?.split(';')[0]?.toLowerCase() || '';
    if (mime === 'text/html' || mime === 'application/xhtml+xml') return {kind:'page',name,mime};
    if (/mpegurl/i.test(mime) || ext==='m3u8') return {kind:'hls',name,mime};
    if (/^(srt|vtt)$/.test(ext) || /vtt|subrip/.test(mime)) return {kind:'subs',name,mime};
    if (!mime || /octet-stream|text\/plain/.test(mime)) mime = formats[ext] || mime;
    const kind = /^(video|audio|image)\//.test(mime) ? mime.split('/')[0] : 'file';
    if (!ext || (kind!=='file' && !formats[ext] && mime!=='image/svg+xml')) {
      const expected=Object.keys(formats).find(k=>formats[k]===mime);
      if (expected && expected !== ext) name += '.' + expected;
    }
    return {kind,name,mime}
  }
  // Treat the link and Content-Type as hints. Some hosts return a login or
  // an error with HTTP 200, and object stores may omit the type altogether.
  function checkHeader(desc, head) {
    const prefix = String.fromCharCode(...head), box = prefix.slice(4,8);
    const mp4 = ['ftyp','moov','mdat','free','wide','skip','uuid'].includes(box);
    const ebml = head[0]===26 && head[1]===69 && head[2]===223 && head[3]===163;
    if (desc.kind==='file' && (!desc.mime || /octet-stream/.test(desc.mime))) {
      const type = prefix.startsWith('%PDF-')?'application/pdf':prefix.startsWith('PK\x03\x04')?'application/zip':prefix.startsWith('\x89PNG')?'image/png':prefix.startsWith('\xff\xd8\xff')?'image/jpeg':prefix.startsWith('RIFF')&&prefix.slice(8,12)==='WAVE'?'audio/wav':mp4 && !/M4A|M4B|avif|heic|heix|mif1/i.test(prefix.slice(8,12))?'video/mp4':ebml && prefix.includes('webm')?'video/webm':'';
      if(type)Object.assign(desc,identify(desc.name,type))
    }
    if (!['video','audio','image'].includes(desc.kind))return;
    const invalid='The source did not return a valid media file. Check the link or choose a saved file.';
    if(!/svg/.test(desc.mime))assert(!/^(?:<|\{|\[|access denied|not found|forbidden|unauthorized|error\b)/i.test(prefix.trimStart()),invalid);
    // HLS fragments are checked against the initialization map in assemble().
    if (desc.kind==='video') {
      assert(head.length >= 12, invalid);
      if (/mp4|quicktime|x-m4v/.test(desc.mime))assert(mp4 || ['moof','sidx','styp','emsg','prft'].includes(box),invalid);
      if (/webm|matroska/.test(desc.mime))assert(ebml,invalid);
    }
  }
  // Track time without data, so a large transfer is not killed just because it is long.
  async function read(url, signal, progress, cap = limit, range, sink, raw = false) {
    const ctl = new AbortController(), stop=()=>ctl.abort();
    let timer, timedOut = false;
    const heartbeat=()=>{clearTimeout(timer);timer=setTimeout(()=>{timedOut=true;stop()},30000)};
    signal.throwIfAborted(); signal.addEventListener('abort',stop,{once:true});
    try {
      heartbeat();
      const demo=['sample.vtt','sample.webm','valley.webp'].some(x=>url===new URL('assets/'+x,location.href).href);
      const r=await fetch(link(url),{credentials:demo?'same-origin':'omit',referrerPolicy:'no-referrer',signal:ctl.signal,
        headers:range?{Range:'bytes='+range.start+'-'+range.end}:{}});
      if (!r.ok) throw Error('The source returned HTTP '+r.status+'. Check access and link expiry.');
      link(r.url || url);
      const len=Number(r.headers.get('content-length'))||0;
      const desc=identify(getName(r.url||url,r.headers),r.headers.get('content-type'));
      if (!raw && (desc.kind==='page'||desc.kind==='hls')) {
        assert(!sink && cap===limit, 'The source returned a web page or another playlist instead of media.');
        cap=Math.min(cap,5*MB)
      }
      if (range) {
        const cr=r.headers.get('content-range');
        assert(r.status===206 && (!cr || cr.startsWith('bytes '+range.start+'-'+range.end+'/')), 'The host did not return the requested byte range.')
      }
      const overflow='This exceeds the browser memory limit. Use Save original to disk for a large direct file.';
      assert(len<=cap,overflow);
      assert(r.body,'The source returned no data.');
      const head=new Uint8Array(512); let n=0; const chunks=[], reader=r.body.getReader();
      while (true) {
        const {value,done}=await reader.read(); if(done)break;
        heartbeat(); signal.throwIfAborted();
        if(n<head.length)head.set(value.subarray(0,head.length-n),n);
        n+=value.length; assert(n<=cap,overflow);
        if(sink)await sink.write(value);else chunks.push(value);
        progress?.(n,len)
      }
      assert(n || raw && r.status===200,'The response was empty.');
      if(n)checkHeader(desc,head.subarray(0,Math.min(n,head.length)));
      if(!range && r.status===206) {
        const hdr=/^bytes 0-(\d+)\/(\d+)$/.exec(r.headers.get('content-range')||'');
        assert(hdr && +hdr[1]+1===n && n===+hdr[2], 'The source only returned part of this file. Use the browser download option.')
      }
      if(range)assert(n===range.end-range.start+1,'An incomplete media segment was received.');
      if(!r.headers.get('content-encoding') && len && (new URL(url).origin===location.origin||range))
        assert(n===len,'Incomplete download. Please retry.');
      return {...desc,url:r.url||url,size:n,blob:sink?null:new Blob(chunks,{type:desc.mime})}
    } catch(e) {
      signal.throwIfAborted();
      if(timedOut)throw Error('The source stopped responding. Retry or open the original link.');
      if (e instanceof TypeError)throw Error('This browser cannot read the source. Check your connection or use the provider’s download option, then choose the saved file.');
      throw e
    } finally {clearTimeout(timer);stop();signal.removeEventListener('abort',stop)}
  }
  // DOM inside a template is inert. Never mount or run a source page.
  function discover(markup, base, mode) {
    const t=document.createElement('template'); t.innerHTML=markup;
    const root=t.content, items=new Map(), seen=new Set();
    function add(raw,label,kind) {
      if(!raw||items.size>=60)return;
      try {
        const url=link(raw,base);
        const name=getName(url);
        kind=kind||identify(name).kind;
        if(!(mode==='file'||kind===mode||kind==='video'&&['audio','thumb'].includes(mode)||
          kind==='hls'&&mode==='video'||kind==='image'&&mode==='thumb'))return;
        if(!items.has(url))items.set(url,{url,label:((label||name)+' · '+new URL(url).hostname).slice(0,150)})
      } catch {}
    }
    for (const el of root.querySelectorAll('video, audio, video source, audio source, track, a[href], meta[property],meta[name]')) {
      const tag=el.tagName;
      if(tag==='A' && mode==='file' && /\.[a-z0-9]{1,12}([?#]|$)/i.test(el.getAttribute('href'))&&!/\.(html?|php|aspx?)([?#]|$)/i.test(el.getAttribute('href')))add(el.getAttribute('href'),el.textContent.trim().slice(0,75));
      if (tag==='META') {
        const prop=el.getAttribute('property')||el.getAttribute('name');
        if (/^(og:(video|image|audio)(:url|:secure_url)?|twitter:player:stream)$/i.test(prop))
          add(el.content,'Page '+prop,prop.startsWith('og:')?prop.split(':')[1]:'video')
      } else if(tag==='A'){
        if(el.hasAttribute('download')||/\.(webm|mp4|mov|m4v|mp3|wav|vtt|srt|ogg|m3u8|m4a|ogv)([?#]|$)/i.test(el.getAttribute('href')))
          add(el.getAttribute('href'),el.textContent.trim().slice(0,75))
      } else {
        if(el.hasAttribute('controlslist') && /\bnodownload\b/i.test(el.getAttribute('controlslist')))continue;
        if(el.closest('[controlslist~="nodownload" i]'))continue;
        if(tag==='VIDEO')add(el.getAttribute('poster'),'Poster image','image');
        const kind=tag==='TRACK'?'subs':(tag==='SOURCE'?el.parentElement:el).tagName.toLowerCase();
        add(el.getAttribute('src'),el.getAttribute('label')||el.getAttribute('srclang')||el.getAttribute('type'),kind)
      }
    }
    return [...items.values()]
  }
  function attrs(s) {
    return Object.fromEntries([...s.matchAll(/([A-Z0-9-]+)=("[^"]*"|[^,]*)/g)].map(m=>[m[1],m[2].replace(/^"|"$/g,'')]))
  }
  function playlist(s,base) {
    const lines = s.trim().split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
    assert(lines[0]==='#EXTM3U','This is not a valid HLS playlist.');
    assert(!lines.some(l=>/^#EXT-X-(SESSION-)?KEY:/.test(l)&&attrs(l).METHOD!=='NONE'),'Encrypted streams are unsupported. Use the provider’s official download.');
    assert(!lines.some(l=>/^#EXT-X-(DISCONTINUITY$|GAP$|I-FRAMES-ONLY|SKIP:)/.test(l)),'This playlist contains gaps or timeline changes. Use a continuous on-demand stream.');
    const variants=[],parts=[];let next=null, br=null, prev,init=false,seconds=0;
    function part(raw, spec) {
      const url=link(raw,base);
      let range;
      if(spec){
        const m=/^(\d+)(?:@(\d+))?$/.exec(spec);
        assert(m && (m[2]!==undefined || prev?.url===url && prev.range),'Invalid byte range.');
        const start=m[2]===undefined?prev.range.end+1:Number(m[2]);
        range={start,end:start+Number(m[1])-1};
        assert(Number.isSafeInteger(range.end)&&range.end>=start,'Invalid byte range.')
      }
      prev={url,range};parts.push(prev);
      assert(parts.length<=2500,'Choose a shorter playlist with at most 2,500 parts.')
    }
    for (const l of lines.slice(1)) {
      if(l.startsWith('#EXT-X-STREAM-INF:'))next=attrs(l);
      else if(l.startsWith('#EXT-X-BYTERANGE:'))br=l.split(':')[1];
      else if(l.startsWith('#EXTINF:'))seconds+=parseFloat(l.slice(8))||0;
      else if(l.startsWith('#EXT-X-MAP:')) {
        const a=attrs(l);assert(!parts.length&&a.URI,'Changing initialization segments are unsupported.');
        part(a.URI,a.BYTERANGE);init=true
      } else if(l[0]!=='#'){
        if(next){
          const alt=next.AUDIO&&lines.some(t=>t.startsWith('#EXT-X-MEDIA:')&&attrs(t)['GROUP-ID']===next.AUDIO&&attrs(t).URI);
          variants.push({url:link(l,base),rate:+next.BANDWIDTH||0,label:[next.RESOLUTION,next.BANDWIDTH&&Math.round(next.BANDWIDTH/1000)+' kbps',alt&&'separate audio · video only'].filter(Boolean).join(' · ')||'Video'});
          next=null
        }else{part(l,br);br=null}
      }
    }
    if(variants.length)return {variants:variants.sort((a,b)=>b.rate-a.rate)};
    assert(lines.includes('#EXT-X-ENDLIST'),'Only complete on-demand playlists are supported. This looks like a live or unfinished stream.');
    assert(parts.length>Number(init)&&seconds>0,'No complete video segments found.');
    return {parts,init,seconds}
  }
  async function assemble(list,signal,progress,budget=limit){
    let bytes=0;const chunks=[];
    for(const [i,p] of list.parts.entries()){
      const item=await read(p.url,signal,n=>progress(i,list.parts.length,bytes+n),budget-bytes-1,p.range);
      const head=new Uint8Array(await item.blob.slice(0,400).arrayBuffer());
      const box=String.fromCharCode(...head.slice(4,8));
      if(list.init)assert(i===0?['ftyp','moov'].includes(box):['styp','sidx','moof','emsg','prft','free'].includes(box),'Expected a fragmented MP4 stream.');
      else assert(head[0]===71&&head[188]===71&&item.size%188===0,'Expected standard MPEG-TS segments or an MP4 initialization map.');
      bytes+=item.size;chunks.push(item.blob);
    }
    return new Blob(chunks,{type:list.init?'video/mp4':'video/mp2t'})
  }
  return {link,fileName,getName,identify,checkHeader,read,discover,playlist,assemble,limit,suffix}
})();

