/* DoneKwik v1.0.0 | interpret ordinary public links. Never translate a player
   into a private API call or pass a URL to a third-party relay. */
const DKSources = (() => {
  // Return only a validated public identifier. Discard tracking and playlists.
  function youtube(value){
    try{
      const u=new URL(value);
      if(u.protocol!=='https:'||u.username||u.password||u.port)return;
      const host=u.hostname.replace(/^(www|m|music)\./,'');
      let id;
      if(host==='youtu.be')id=u.pathname.match(/^\/([a-zA-Z0-9_-]{11})\/?$/)?.[1];
      if(['youtube.com','youtube-nocookie.com'].includes(host)){
        if(/^\/watch\/?$/.test(u.pathname))id=u.searchParams.get('v');
        else id=u.pathname.match(/^\/(?:live|shorts|embed|v)\/([a-zA-Z0-9_-]{11})\/?$/)?.[1];
      }
      if(id&&/^[a-zA-Z0-9_-]{11}$/.test(id))return id
    }catch{}
  }
  // Reconstruct a single public post from a known host and restricted path.
  // No profile/collection, redirect parameters, arbitrary hosts or shell text.
  function publicPost(value){
    const id=youtube(value);
    if(id)return 'https://www.youtube.com/watch?v='+id;
    try{
      const u=new URL(value);
      if(u.protocol!=='https:'||u.username||u.password||u.port)return;
      const host=u.hostname.replace(/^(www|m)\./,''),path=u.pathname.replace(/\/$/,'');
      if(host==='facebook.com'&&path==='/watch'&&/^\d{4,24}$/.test(u.searchParams.get('v')))
        return 'https://www.facebook.com/watch?v='+u.searchParams.get('v');
      const patterns=new Map([
        ['instagram.com',/^\/(?:reel|p|tv)\/[\w-]{5,30}$/],
        ['tiktok.com',/^\/@[\w.]{1,30}\/video\/\d{8,25}$/],
        ['facebook.com',/^\/(?:reel|[\w.]+\/videos)\/\d{4,24}$/],
        ['x.com',/^\/[\w]{1,20}\/status\/\d{4,24}$/],
        ['twitter.com',/^\/[\w]{1,20}\/status\/\d{4,24}$/],
        ['vimeo.com',/^\/\d{3,14}$/],
        ['reddit.com',/^\/r\/\w+\/comments\/[a-z0-9]{3,15}(?:\/[\w-]+)?$/],
        ['dailymotion.com',/^\/video\/[a-zA-Z0-9]+$/]
      ]);
      if(path.length<250&&patterns.get(host)?.test(path))return 'https://'+(host==='vimeo.com'||host==='x.com'||host==='twitter.com'?'':'www.')+host+path
    }catch{}
  }
  const type = url => {
    const u = new URL(url), h = u.hostname.toLowerCase().replace(/^www\./,''), p = u.pathname;
    const site = d => h===d || h.endsWith('.'+d);
    const direct = /\.(?:[a-z0-9]{1,10})$/i.test(p);
    let kind='file', label='Direct link', target=url;
    if (h==='github.com' && /^\/[^/]+\/[^/]+\/blob\/[^/]+\/.+/.test(p)) {
      const [,user,repo,,...tail]=p.split('/');
      target='https://raw.githubusercontent.com/'+user+'/'+repo+'/'+tail.join('/');
      label='GitHub raw file'
    } else if(site('dropbox.com') && /^\/(?:scl\/fi|s)\//.test(p)){
      u.searchParams.delete('raw');u.searchParams.set('dl','1');target=u.href;label='Dropbox file'
    } else if(h==='drive.google.com' && p.startsWith('/file/d/')){
      const id=p.split('/')[3];
      if(/^[a-zA-Z0-9_-]+$/.test(id)){
        const d=new URL('https://drive.google.com/uc');d.searchParams.set('export','download');d.searchParams.set('id',id);
        if(u.searchParams.has('resourcekey'))d.searchParams.set('resourcekey',u.searchParams.get('resourcekey'));
        target=d.href;label='Google Drive file'
      }
    } else if(site('youtube.com')||site('youtu.be')||site('youtube-nocookie.com')){
      if(youtube(url)){kind='youtube';label='YouTube video page'}
      else {kind='platform';label='YouTube page'}
    } else if((h==='archive.org'&&p.startsWith('/details/'))||(h==='commons.wikimedia.org'&&p.startsWith('/wiki/File:'))){
      kind='catalog';label=h==='archive.org'?'Internet Archive':'Wikimedia Commons'
    } else if(/\.m3u8$/i.test(p)) {kind='hls';label='HLS playlist'}
    else if(/\.mpd$/i.test(p)){kind='manifest';label='DASH manifest'}
    else if(['instagram.com','tiktok.com','x.com','twitter.com','facebook.com','fb.watch','vimeo.com','pinterest.com','reddit.com','dailymotion.com'].some(site) && !direct){kind='platform';label=h+' page'}
    else if(/\.(?:mp4|mov|mkv|m4v|webm|ogv|ts|avi|flv|wmv|m2ts|mpeg|mpg)$/i.test(p)){kind='video';label='Video file'}
    else if(/\.(?:mp3|wav|aac|opus|oga|ogg|flac|aif|aiff|m4a|wma)$/i.test(p)){kind='audio';label='Audio file'}
    else if(/\.(?:srt|vtt)$/i.test(p)){kind='subs';label='Subtitles'}
    else if(/\.(?:jpe?g|png|webp|bmp|heic|gif|avif|svg)$/i.test(p)){kind='image';label='Image file'}
    return {kind,label,url:target,source:url}
  };
  return {type,youtube,publicPost}
})();
