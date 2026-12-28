const $=id=>document.getElementById(id), say=text=>$('notice').textContent=text;
async function download(url){
  try{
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
$('save').onclick=()=>download($('url').value.trim());
$('find').onclick=async()=>{
  const list=$('files');list.replaceChildren();
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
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
