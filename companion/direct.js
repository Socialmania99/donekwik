function playerLink(value){
  const id=DKSources.youtube(value);
  if(id)return 'https://www.socialmania99.com/donekwik/#download-video?youtube='+id
}
function directLink(value) {
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||/^(localhost$|0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|\[)|\.(local|localhost|internal)$/.test(u.hostname.replace(/\.$/,'')))throw Error('Use a public HTTPS file link.');
  const source=DKSources.type(u.href);
  if(['platform','youtube','catalog','manifest','hls'].includes(source.kind))throw Error('This is a player, collection or playlist. Pick a direct file link.');
  return source.url
}
function directSave(value,saveAs){
  const url=directLink(value);
  return chrome.downloads.download({url,saveAs,conflictAction:'uniquify'})
}
// Runs only when the user presses Find files on this page. Do not access
// request history, cookies, scripts, private player data, or frames.
function visibleSources(){
  const files=new Map();
  for(const node of document.querySelectorAll('video, audio, video source, audio source, track, img, a[href]')){
    if(files.size>=120)break;
    if(node.closest('[controlslist~="nodownload" i]')||node.mediaKeys||node.parentElement?.mediaKeys)continue;
    const url=node.href||node.currentSrc||node.src;
    if(!url||!url.startsWith('https:'))continue;
    if(node.tagName==='IMG'&&node.naturalWidth<80)continue;
    if(node.tagName==='A'&&!node.hasAttribute('download')&&!/\.(?:png|jpe?g|webp|avif|gif|svg|tiff?|pdf|epub|docx?|xlsx?|pptx?|zip|rar|tar|gz|7z|csv|txt|md|json|xml|webm|mp4|mov|m4v|srt|vtt|mp3|wav|flac|ogg|m4a)(?:[?#]|$)/i.test(url))continue;
    files.set(url,(node.textContent.trim()||node.alt||new URL(url).pathname.split('/').pop()||node.tagName).slice(0,90))
  }
  return [...files.entries()]
}
