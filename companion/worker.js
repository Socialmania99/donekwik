importScripts('sources.js','direct.js');
chrome.runtime.onInstalled.addListener(()=>{
  chrome.contextMenus.removeAll(()=>{
    chrome.contextMenus.create({id:'dk-save',title:'Save file with DoneKwik…',contexts:['link','image','audio','video'],targetUrlPatterns:['https://*/*']})
  })
});
chrome.contextMenus.onClicked.addListener(async info=>{
  if(info.menuItemId!=='dk-save')return;
  try{
    await directSave(info.srcUrl||info.linkUrl,true);
    await chrome.action.setBadgeText({text:''})
  }catch{
    await chrome.action.setBadgeBackgroundColor({color:'#c13264'});
    await chrome.action.setBadgeText({text:'!'})
  }
});
