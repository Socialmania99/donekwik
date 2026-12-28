/* DoneKwik v1.0.0 • Choices for player links. No relay or background service. */
const DKPlayer=(()=>{
  const languages={en:'English',hi:'Hindi',mr:'Marathi',es:'Spanish',fr:'French',de:'German',pt:'Portuguese',ja:'Japanese',ar:'Arabic',bn:'Bengali',ta:'Tamil',te:'Telugu',ur:'Urdu'};
  const formats={
    video:{best:'Best available',1080:'Up to 1080p',720:'Up to 720p',480:'Up to 480p'},
    audio:{mp3:'MP3 · 192 kbps',m4a:'M4A',wav:'WAV'},
    subs:{vtt:'WebVTT',srt:'SubRip (SRT)'}
  };
  const watch=id=>'https://www.youtube.com/watch?v='+id;
  const link=(url,label,cls='')=>{
    const a=h('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a
  };
  // Only fixed selections and a reconstructed public post go into a command.
  // Do not interpolate user text, URL parameters, passwords or filenames.
  function command(url,mode,fmt,lang='en'){
    const source=DKSources.publicPost(url);
    if(!source||!Object.hasOwn(formats,mode)||
      !Object.hasOwn(formats[mode],fmt)||!Object.hasOwn(languages,lang))throw Error('Invalid desktop options.');
    const args=['yt-dlp','--ignore-config','--no-playlist','--no-overwrites','--windows-filenames','--restrict-filenames'];
    if(mode==='video'){
      if(fmt!=='best')args.push('-f','"bv*[height<=?'+fmt+']+ba/b[height<=?'+fmt+']"');
      args.push('--merge-output-format','"mp4/mkv"')
    }
    if(mode==='audio'){
      args.push('-x','--audio-format',fmt);
      if(fmt==='mp3')args.push('--audio-quality','192K')
    }
    if(mode==='subs'){
      args.push('--skip-download','--write-subs','--write-auto-subs','--sub-langs','"'+lang+'(-orig)?"','--sub-format','"vtt/best"');
      if(fmt==='srt')args.push('--convert-subs','srt')
    }
    return [...args,'--','"'+source+'"'].join(' ')
  }
  const setup={
    win:'winget install --source winget --id yt-dlp.yt-dlp -e\nwinget install --source winget --id Gyan.FFmpeg -e\nwinget install --source winget --id DenoLand.Deno -e',
    mac:'brew install yt-dlp ffmpeg deno',
    linux:'Install yt-dlp with its default dependencies, FFmpeg and Deno for your distribution. Check that all three commands are available in Terminal.'
  };
  function launcher(cmd,os){
    if(os==='win')return [
      '@echo off','setlocal','title DoneKwik v1.0.0','echo DoneKwik - only save media you are authorized to download.',
      'cd /d "%USERPROFILE%" || exit /b 1',
      'if not exist "Downloads\\DoneKwik" mkdir "Downloads\\DoneKwik"',
      'cd /d "Downloads\\DoneKwik" || exit /b 1',
      'set "PATH=%LOCALAPPDATA%\\DoneKwik\\tools\\bin;%PATH%"',
      'for %%T in (yt-dlp ffmpeg ffprobe deno) do (','  where /q %%T || (','    echo Missing %%T. Follow Desktop setup in DoneKwik and open this launcher again.','    pause','    exit /b 1','  )',')',
      'echo '+cmd,'choice /m "Start this one local job"','if errorlevel 2 exit /b 1',cmd,
      'if errorlevel 1 (','  echo Download failed. See the source error above.','  pause','  exit /b 1',')',
      'echo Check the messages above for available formats or captions.','echo Output folder:','cd','pause',''
    ].join('\r\n');
    return ['#!/bin/sh','set -eu','mkdir -p "$HOME/Downloads/DoneKwik"','cd "$HOME/Downloads/DoneKwik"',
      'for t in yt-dlp ffmpeg ffprobe deno; do','  command -v "$t" >/dev/null || { echo "Missing $t. Follow Desktop setup in DoneKwik."; exit 1; }','done',
      'echo "Output folder: $PWD"',cmd,''].join('\n')
  }
  function choice(parent,id,title,values,initial){
    const l=h('label','',title),select=h('select');select.id=id;
    for(const [value,name] of Object.entries(values))select.add(new Option(name,value));
    select.value=initial;l.append(select);parent.append(l);return select
  }
  async function packageZip(group,status,job=null){
    try{
      const zip=new JSZip();
      for(const [name,bytes] of Object.entries(DKPackages[group]))zip.file(name,bytes,{base64:true});
      if(job)zip.file('links.json',JSON.stringify(job,null,2));
      const file=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
      await save('DoneKwik-v1.0.0-'+(group==='desktop'?'Desktop':'Browser-Companion')+'.zip',file);
      status(group==='desktop'?'Extract all files. Run Setup-Windows.cmd once and approve the tool downloads on Windows x64. Use Repair tools for missing components. On macOS or Linux, follow README.md.':'Extract the ZIP. Open Extensions in Chrome or Edge, enable Developer mode and choose Load unpacked. Select the extracted folder.')
    }catch(e){status('Unable to create the package. '+e.message)}
  }
  function helpers(parent,status){
    const panel=h('details','dk-helpers'),buttons=h('div','act');
    panel.append(h('summary','','More download options · Desktop app & signed-in files'));
    for(const [group,name,text] of [
      ['desktop','Get desktop app','Use yt-dlp and FFmpeg for public video pages, select available formats, or save large direct files. Windows, macOS and Linux.'],
      ['companion','Get browser companion','For an authorized account file, sign in on the original site in Chrome or Edge. Right-click its download link and choose Save file with DoneKwik. The browser handles account access.']
    ]){
      const b=h('button','ghost',name+' (.zip)'),section=h('div');
      const response=h('p','mu');response.setAttribute('role','status');
      b.onclick=()=>packageZip(group,msg=>{response.textContent=msg});
      section.append(b,h('p','mu',text),response);buttons.append(section)
    }
    panel.append(buttons,h('small','mu','No pasted links are included in these packages. Protected players and access restrictions still apply.'));parent.append(panel)
  }
  function desktop(parent,url,mode,permitted,status){
    const id=DKSources.youtube(url)||new URL(url).hostname.replace(/^www\./,'');
    const fields=h('div','opts'),steps=h('details','dk-steps'),cmd=h('pre'),guide=h('pre'),note=h('p','mu'),buttons=h('div','act');
    const os=choice(fields,'player-os','Computer',{win:'Windows',mac:'macOS',linux:'Linux'},/Mac/.test(navigator.platform)?'mac':/Linux/.test(navigator.platform)&&!/Android/.test(navigator.userAgent)?'linux':'win');
    const fmt=choice(fields,'player-fmt',mode==='video'?'Quality limit':'Format',formats[mode],{video:'best',audio:'mp3',subs:'vtt'}[mode]);
    const lang=mode==='subs'?choice(fields,'player-lang','Caption language',languages,'en'):null;
    const copy=h('button','btn','Copy download command'),file=h('button','ghost');
    steps.append(h('summary','','Desktop setup · one time'),h('p','','On Windows x64, open the extracted desktop app and choose Repair tools. For manual setup, install yt-dlp, FFmpeg with ffprobe and Deno. The commands below use WinGet on Windows or Homebrew on macOS.'),guide,
      link('https://github.com/yt-dlp/yt-dlp/wiki/Installation','yt-dlp installation ↗'),document.createTextNode(' · '),link('https://ffmpeg.org/download.html','FFmpeg ↗'),document.createTextNode(' · '),link('https://deno.com/','Deno ↗'));
    buttons.append(copy,file);
    const advanced=h('details','dk-advanced'),app=h('button','btn','Get desktop app with this link'),appStatus=h('p','mu');
    app.id='desktop-app';appStatus.setAttribute('role','status');
    const hint=h('p','mu');
    advanced.append(h('summary','','Already have yt-dlp? Show command and launcher'),steps,note,cmd,buttons);
    parent.append(h('p','','Check the formats offered by this source and download with yt-dlp and FFmpeg on your computer.'),fields,app,hint,appStatus,advanced);
    app.onclick=()=>{
      if(!permitted())return;
      const preset=mode==='subs'?'Captions '+fmt.value.toUpperCase():mode==='audio'?'Audio '+fmt.value.toUpperCase():fmt.value==='best'?'Best video + audio':'Up to '+fmt.value+'p';
      packageZip('desktop',msg=>appStatus.textContent=msg,{links:[DKSources.publicPost(url)],preset,language:lang?.value||'en'})
    };
    if(mode==='subs')parent.append(h('small','mu','Includes available automatic captions. If this language has no track, the command produces no file.'));
    const get=()=>command(url,mode,fmt.value,lang?.value);
    function update(){
      cmd.textContent=get();guide.textContent=setup[os.value];
      const win=os.value==='win';
      hint.textContent='This ZIP includes the public post link and your settings. '+(win?'Extract all files, run Setup-Windows.cmd and approve the tool downloads on Windows x64. Choose Repair tools if a tool is missing.':'Extract it and follow README.md to run DoneKwik.py with Python 3 and Tk.')+' Select Find formats or Download. Source permissions and availability apply.';
      appStatus.textContent='';
      note.textContent='Paste into '+(win?'PowerShell':'Terminal')+' in the folder where you want your file. '+(win?'Or review and run the .cmd launcher.':'Or review the launcher and run it with sh in Terminal.')+' Launchers save in Downloads/DoneKwik.';
      file.textContent=win?'Save Windows launcher (.cmd)':'Save shell launcher (.sh)';
      status('')
    }
    fields.onchange=update;update();
    copy.onclick=async()=>{
      if(!permitted())return;
      try{await navigator.clipboard.writeText(get());status('Command copied. Run it in '+(os.value==='win'?'PowerShell':'Terminal')+' to start the download.')}
      catch{const r=document.createRange();r.selectNodeContents(cmd);getSelection().removeAllRanges();getSelection().addRange(r);status('Command selected. Copy with Ctrl+C or ⌘C.')}
    };
    file.onclick=()=>{
      if(!permitted())return;
      save('DoneKwik-'+id+'-'+mode+(os.value==='win'?'.cmd':'.sh'),new Blob([launcher(get(),os.value)],{type:'text/plain'}));
      status('Launcher created. It contains the command shown above. Review it before running it on your computer.')
    };
    return app
  }
  // Only capture a user-selected, authorized browser tab. Never request a
  // microphone or camera. Stop every track on cancellation or navigation.
  const canRecord=()=>!!(navigator.mediaDevices?.getDisplayMedia&&window.MediaRecorder&&MediaRecorder.isTypeSupported('video/webm'));
  function capture(box,mode,permitted,emit,status,lock){
    const audio=mode==='audio',start=h('button','btn',audio?'Choose tab & record audio':'Choose tab & record'),pause=h('button','ghost','Pause'),stop=h('button','btn','Stop & preview'),cancel=h('button','ghost','Discard'),group=h('div','act'),timer=h('strong','dk-time');
    group.append(start,pause,stop,cancel,timer);
    box.append(h('p','','Open the video, then select its tab in the browser picker. '+(audio?'Enable tab audio. ':'Share tab audio to include sound. ')+'Play the part you own or have permission to record. Return here to stop and save.'),
      h('p','mu','Real-time WebM recording · 500 MiB limit · No microphone. Only the shared tab is captured. Protected media is unsupported.'),group);
    let current;
    function view(active){
      start.hidden=active;stop.hidden=pause.hidden=cancel.hidden=!active;pause.textContent='Pause';timer.textContent='';
      lock(active)
    }
    view(false);
    const release=job=>job.stream?.getTracks().forEach(t=>t.stop());
    function end(job,discard=false,msg=''){
      if(!job||current!==job)return;
      job.discard=discard;job.msg=msg;
      if(job.rec?.state&&job.rec.state!=='inactive')job.rec.stop();
      release(job);
      if(discard||!job.rec)finish(job)
    }
    function finish(j){
      clearInterval(j.interval);release(j);
      if(current!==j)return;
      current=null;view(false);
      if(j.discard||!j.bytes)return status(j.msg||'No recording saved.');
      const blob=new Blob(j.chunks,{type:audio?'audio/webm':'video/webm'});
      emit(blob,'DoneKwik-'+(audio?'audio':'video')+'-'+Date.now()+'.webm','');
      status((j.msg?j.msg+' ':'')+'Preview your recording below, then choose Save.',1)
    }
    function display(j){
      const elapsed=Math.floor((j.elapsed+(j.rec.state==='recording'?Date.now()-j.since:0))/1000);
      timer.textContent=(j.rec.state==='paused'?'Paused · ':'')+Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0')+' · '+fmt(j.bytes)
    }
    start.onclick=async()=>{
      if(current||!permitted())return;
      const j=current={chunks:[],bytes:0,elapsed:0};view(true);
      pause.disabled=stop.disabled=true;status('Choose a browser tab in the sharing dialog.');
      try{
        j.stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser',frameRate:30},audio:true,selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude'});
        if(current!==j){release(j);return}
        const video=j.stream.getVideoTracks()[0],tracks=j.stream.getAudioTracks();
        if(video?.getSettings().displaySurface!=='browser')throw Error('Choose a browser tab. Screens and windows are not recorded.');
        if(audio&&!tracks.length)throw Error('No tab audio shared. Choose the tab again and enable audio.');
        const stream=audio?new MediaStream(tracks):j.stream;
        const recorder=new MediaRecorder(stream,{mimeType:audio?'audio/webm':'video/webm'});
        recorder.ondataavailable=e=>{
          if(!e.data.size||current!==j)return;
          if(j.bytes+e.data.size>500*1024**2){end(j,false,'Recording reached the memory limit.');return}
          j.bytes+=e.data.size;j.chunks.push(e.data)
        };
        recorder.onstop=()=>finish(j);
        recorder.onerror=()=>end(j,true,'Recording failed. Try another browser tab.');
        video.onended=()=>end(j);if(audio)tracks[0].onended=()=>end(j);
        recorder.start(1000);j.rec=recorder;j.since=Date.now();j.interval=setInterval(()=>display(j),500);display(j);
        pause.disabled=stop.disabled=false;
        status(tracks.length?'Recording with tab audio.':'Recording video only. Tab audio is off.')
      }catch(e){
        end(j,true,e.name==='NotAllowedError'?'Tab sharing cancelled or blocked. No recording saved.':e.name==='NotSupportedError'||e.message==='Not supported'?'Tab recording is unavailable here. Use a desktop browser with tab sharing, or choose another method.':e.message)
      }
    };
    stop.onclick=()=>end(current);
    cancel.onclick=()=>end(current,true,'Recording discarded.');
    pause.onclick=()=>{
      const j=current;if(!j?.rec||j.rec.state==='inactive')return;
      if(j.rec.state==='paused'){j.rec.resume();j.since=Date.now();pause.textContent='Pause'}
      else{j.elapsed+=Date.now()-j.since;j.rec.pause();pause.textContent='Resume'}
      display(j)
    };
    return {start,close:()=>end(current,true,'Recording discarded.')}
  }
  return {watch,link,canRecord,desktop,capture,helpers,packageZip}
})();
