const $=id=>document.getElementById(id), say=text=>$('notice').textContent=text;
async function download(url){
  try{
    const player=playerLink(url);
    if(player){await chrome.tabs.create({url:player});return}
    const id=await directSave(url,$('ask').checked);
    say('Sent to browser downloads. Check the download manager for progress.');
    chrome.action.setBadgeText({text:''});
    const report=async()=>{
      const [item]=await chrome.downloads.search({id});
      if(!item)return;
      if(item.state==='complete')say('Saved '+item.filename.split(/[\\/]/).pop());
      else if(item.state==='interrupted')say('Download interrupted. '+(item.error||'Check the original link.'));
      else setTimeout(report,800)
    };
    report().catch(()=>{})
  }catch(e){say(e.message||'Check this file link.')}
}
$('url').oninput=()=>{
  const link=playerLink($('url').value.trim());
  $('save').textContent=link?'Open video options':'Save file';
  say(link?'Opens this video ID in DoneKwik. Choose a desktop download or a recording.':'Use links you have permission to save. The browser handles the download.')
};
$('save').onclick=()=>download($('url').value.trim());
$('find').onclick=async()=>{
  const list=$('files');list.replaceChildren();
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(playerLink(tab.url)){
      $('url').value=tab.url;$('url').oninput();return
    }
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:visibleSources});
    for(const [raw,name] of result){
      let url;try{url=directLink(raw)}catch{continue}
      const row=document.createElement('article'),info=document.createElement('div'),host=document.createElement('small'),save=document.createElement('button');
      info.textContent=name;host.textContent=new URL(url).hostname;info.append(host);
      save.textContent='Save';save.onclick=()=>download(url);row.append(info,save);list.append(row)
    }
    say(list.children.length?list.children.length+' direct links found. Choose a file.':'No direct files found. The site may use a protected player or an app-only link.')
  }catch{say('Open an ordinary web page and try again. Browser pages and restricted tabs are unavailable.')}
};
