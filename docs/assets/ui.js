const icon = (k, n = 18) => '<svg width="' + n + '" height="' + n +
  '" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
  (SYMBOLS[k] || SYMBOLS.Shapes) + '</svg>';
const groups = {
  All: ['LayoutGrid', 'All tools', '#6e50e4'],
  Image: ['Image', 'Image', '#8850ef'],
  PDF: ['FileText', 'PDF', '#ed515c'],
  Media: ['Clapperboard', 'Audio & video', '#3d83ee'],
  Social: ['MessageSquare', 'Social media', '#dd4993'],
  Text: ['Type', 'Text & lists', '#de8b1b'],
  Web: ['CodeXml', 'Web', '#16a184'],
  Encryption: ['LockKeyhole', 'Encryption', '#5363da'],
  Files: ['Files', 'Files', '#3077ca'],
  Other: ['Shapes', 'Other', '#9b55de']
};
const overrides = {
  image: ['Image', 'Image', 'Image converter', 'Convert between JPG, PNG, WebP and more.'],
  audio: ['Media', 'AudioLines', 'Audio converter', 'Trim, merge and convert audio to MP3 or WAV.'],
  video: ['Media', 'Video', 'Video converter', 'Trim, compress or extract frames from video.'],
  sheet: ['Files', 'Table', 'Spreadsheet converter', 'Convert XLSX, ODS, CSV, TSV and JSON.'],
  doc: ['Files', 'FileText', 'Document converter', 'Turn Word, Markdown and text into PDFs.'],
  subs: ['Media', 'Captions', 'Subtitle converter', 'Shift captions and convert SRT and VTT.'],
  imgedit: ['Image', 'SlidersHorizontal', 'Image editor', 'Crop, rotate, apply filters and add a watermark.'],
  pdf: ['PDF', 'FileText', 'PDF tools', 'Edit pages, add numbers and export files.'],
  zip: ['Files', 'FileArchive', 'Archive manager', 'Create, compress or unpack ZIP and GZ files.'],
  hash: ['Encryption', 'ShieldCheck', 'Checksums', 'Check file integrity using SHA digests.'],
  text: ['Text', 'Type', 'Text lab', 'Transform CSV, JSON, Markdown and more.'],
  'download-any': ['Files','CloudDownload','Universal downloader','Save any file type from a link or a batch of links.'],
  'download-video': ['Media', 'Download', 'Video downloader', 'Save direct videos, HLS streams or edited clips.'],
  'download-audio': ['Media', 'Headphones', 'Audio extractor', 'Save MP3 or WAV from a video or audio link.'],
  'download-subs': ['Media', 'Captions', 'Download subtitles', 'Save SRT, VTT or plain text captions.'],
  'download-thumb': ['Media', 'ImageDown', 'Download thumbnails', 'Save a frame or YouTube poster.'],
  'download-open': ['Media', 'Globe', 'Open-license search', 'Find images, recordings and books to reuse.'],
  'download-file': ['Files', 'CloudDownload', 'Direct file downloader', 'Save files directly or pack them into a ZIP.']
};
const featured = ['download-any', 'image', 'merge', 'download-video', 'qr', 'audio', 'compress', 'count', 'imgedit', 'video', 'jpg-pdf',
  'password', 'thumb', 'sheet', 'json-pretty', 'crop'
];
const special = {
  'download-any': '#674edd',
  qr: '#0ca37d',
  compress: '#e57b32',
  audio: '#d54994',
  split: '#f35360',
  count: '#6156dc',
  crop: '#963de6',
  password: '#159d9d'
};
for (let [idx, c] of CARDS.entries()) {
  let t = tools.find(x => x.id === c.tid);
  c.id = c.tid || 'download-' + DC[idx][0];
  let [group, icn, title, summary] = overrides[c.id] || [t.cat, t.icon, t.n, t.h];
  Object.assign(c, {
    group,
    icn,
    title,
    summary,
    color: special[c.id] || groups[group][2],
    path: c.tid ? 't-' + c.tid : c.id
  });
  if (t) Object.assign(t, {
    title,
    group,
    icon: icn
  })
}
CARDS.sort((a, b) => ((featured.indexOf(a.id) + 1) || 999) - ((featured.indexOf(b.id) + 1) || 999));
$('#count').textContent = CARDS.length;
$('#sortic').innerHTML = icon('ArrowDownWideNarrow');
$('#upicon').innerHTML = icon('Upload', 16);
for (let [key, icn, title] of [
    ['home', 'LayoutGrid', 'All tools'],
    ['fav', 'Star', 'Favorites'],
    ['res', 'FolderDown', 'Results'],
    ['hv', 'History', 'History'],
    ['apps', 'Laptop', 'Apps']
  ]) {
  let a = h('a');
  a.href = '#' + key;
  a.innerHTML = icon(icn, 17);
  a.append(title);
  nav.append(a)
}
let currentPath = '',
  group = 'All',
  returnY = 0,
  routeBusy = false;

function pathTo(path) {
  currentPath = path;
  if (!routeBusy && location.hash !== '#' + path) try {
    history.pushState(null, '', '#' + path)
  } catch {}
  syncStar()
}

function syncStar() {
  let c = CARDS.find(x => x.path === currentPath),
    b = $('#pin');
  const heading=$('#hd>div');
  heading.querySelector('.dkw-art')?.remove();
  if(c)heading.insertAdjacentHTML('afterbegin',art(c));
  b.hidden = !c;
  if (!c) return;
  b.innerHTML = favIc(FAV.has(c.key));
  b.title = FAV.has(c.key) ? 'Remove favorite' : 'Add favorite';
  b.setAttribute('aria-label', b.title);
  b.onclick = () => toggleFav(c)
}

function onView(id, k) {
  if (id !== 't-camera') stopCamera();
  if (id !== 'dl') downloads.closePlayer();
  let home = id === 'home',
    key = home ? (mode === 'All' ? 'home' : mode) : id === 'dl' ? 'download-' + dk : id === 'info' ? k : id;
  $('#hero').hidden = !(home && mode === 'All');
  $('#det').hidden = true;
  sel = null;
  if (!home && !$('#home').hidden) returnY = scrollY;
  document.body.classList.toggle('inside', !home);
  $('#hd').style.display = home ? 'none' : 'flex';
  [...nav.children].forEach(a => a.setAttribute('aria-current', a.hash === '#' + key ? 'page' : 'false'));
  pathTo(key);
  document.title = (CARDS.find(c => c.path === key)?.title || (id==='info' && infoPages[k]?.[0]) || 'Free online tools') + ' · DoneKwik'
}
const search = $('#gs');

function showHome(m = 'All', q = '') {
  mode = m;
  mq = q.toLowerCase().trim();
  group = 'All';
  search.value = q;
  show('home');
  paintHome()
}

function art(c){
  const symbol=icon(c.icn,18);
  return '<span class="dkw-art group-'+c.group+'" aria-hidden="true" style="--c:'+c.color+'"><i></i><span>'+symbol+'</span></span>'
}
function card(c) {
  let d = h('article', 'tc tool');
  d.style.setProperty('--c', c.color);
  let a = h('a', 'launch');
  a.href = '#' + c.path;
  a.innerHTML = art(c);
  a.append(h('b', '', c.title), h('small', '', c.summary));
  a.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if(c.id==='download-any' && /^https?:\/\//i.test(search.value.trim())){
      const pasted=search.value.trim();search.value='';mq='';showDl(DKSources.publicPost(pasted)?'video':'any',pasted)
    }else c.go()
  };
  let b = h('button', 'star'),
    pinned = FAV.has(c.key);
  b.title = (pinned ? 'Unpin ' : 'Favorite ') + c.title;
  b.setAttribute('aria-label', b.title);
  b.setAttribute('aria-pressed', pinned);
  b.innerHTML = icon('Star', 19);
  b.onclick = () => {
    const y = scrollY;
    toggleFav(c);
    scrollTo(0, y);
    $('#hgrid a[href="#' + c.path + '"]')?.nextElementSibling.focus({
      preventScroll: true
    })
  };
  d.append(a, b);
  return d
}

function mark() {
  document.querySelectorAll('#hgrid .tc:not(.tool)').forEach(el => el.classList.toggle('sel', !!sel && sel.o === el._o))
}

function paintHome() {
  let G = $('#hgrid'),
    F = $('#filters'),
    so = $('#sort').value;
  G.replaceChildren();
  F.replaceChildren();
  F.hidden = mode !== 'All';
  $('#title').textContent = mode === 'res' ? 'Results' : mode === 'fav' ? 'Favorites' : mq ? 'Search results' : mode !== 'All' ?
    GH[mode] : 'Explore tools';
  for (let [k, [icn, label]] of Object.entries(groups)) {
    let b = h('button', 'filter');
    b.innerHTML = k==='All'?icon(icn, 16):'<i aria-hidden="true" class="art-mini group-'+k+'"></i>';
    b.append(label);
    b.setAttribute('aria-pressed', group === k);
    b.onclick = () => {
      group = k;
      paintHome();
      let a = $('.filter[aria-pressed=true]');
      a.focus({
        preventScroll: true
      });
      if (F.scrollWidth > F.clientWidth) F.scrollLeft = a.offsetLeft - 30
    };
    F.append(b)
  }
  let norm = s => s.toLowerCase().replace(/[\W_]+/g, '');
  let it = mode === 'res' ? ALL().reverse().map(({
    o,
    t
  }) => ({
    n: o.n,
    o,
    t
  })) : CARDS.filter(c => (mode === 'fav' ? FAV.has(c.key) : mode === 'All' || c.cat === mode) && (group === 'All' || c
    .group === group));
  if (mq) {
    let terms = mq.split(/\s+/).map(norm).filter(Boolean);
    it = it.filter(c => {
      let hay = norm([c.title, c.fm, c.group, c.n, c.summary, c.inn || '', c.id, ({
        tweet: 'twitter',
        cards: 'credit card number generator',
        cleanup: 'metadata watermark',
        camera: 'mirror'
      })[c.id]].join(' '));
      return terms.length && terms.every(t => hay.includes(t))
    });
    it.sort((a, b) => Number(norm(b.title).includes(norm(mq))) - Number(norm(a.title).includes(norm(mq))))
  }
  if (so === 'name') it.sort((a, b) => (a.title || a.n).localeCompare(b.title || b.n));
  if (so === 'fav') it.sort((x, y) => Number(FAV.has(y.key)) - Number(FAV.has(x.key)));
  $('#total').textContent = it.length;
  let g = h('div', 'grid ' + view);
  it.forEach(c => g.append(mode === 'res' ? fcard(c) : card(c)));
  G.append(g);
  if (!it.length) {
    let e = h('div', 'empty');
    e.innerHTML = icon(mode === 'fav' ? 'Star' : mode === 'res' ? 'FolderDown' : 'Search', 32);
    e.append(h('h3', '', mode === 'fav' ? 'No favorites yet' : mode === 'res' ? 'No files yet' : 'No matching tools'), h('p',
      'mu', mode === 'fav' ? 'Select the star on a tool to pin it here.' : mode === 'res' ?
      'Files you make in this tab appear here until cleared or reloaded.' : 'Try a different keyword or reset your filters.'));
    let b = h('button', 'ghost', 'Explore all tools');
    b.onclick = () => showHome();
    e.append(b);
    G.append(e)
  }
  mark()
}
// Both apps are packaged from the bundled source, without the visitor's links.
function appDownloads(page) {
  const list=h('div','dk-app-list');
  const apps=[
    {id:'desktop',title:'Desktop downloader',platform:'Windows, macOS & Linux',group:'Media',icn:'Laptop',color:'#6554e5',
      description:'Choose a video format, combine video and audio, or save a batch of up to 25 files. Uses yt-dlp and FFmpeg on your computer.',
      action:'Download desktop ZIP',help:'Desktop setup',
      steps:['Extract all files to a new folder. Run Setup-Windows.cmd once. On Windows x64, approve the tool downloads and wait for all four checks. Use Start-Windows.cmd next time or Repair tools for missing components.',
        'On macOS or Linux, follow README.md to install Python with Tk and the media tools. Run python3 DoneKwik.py in the extracted folder.',
        'Paste a video link, confirm permission and choose Find formats. Select a format and click Download. For documents and archives, choose Direct file.']},
    {id:'companion',title:'Browser companion',platform:'Chrome & Edge on desktop',group:'Web',icn:'MousePointer2',color:'#337cca',
      description:'Save a file from the current page with your browser’s download manager. Use a permitted file link on sites where you’re signed in.',
      action:'Download extension ZIP',help:'Extension setup',
      steps:['Extract the ZIP. Open the Extensions page in Chrome or Edge and turn on Developer mode.',
        'Choose Load unpacked and select the folder containing manifest.json. Pin DoneKwik for quick access.',
        'Open the source page. Choose Find files on this page in the extension, or right-click an available file and select Save file with DoneKwik.']}
  ];
  for(const item of apps){
    const article=h('article','dk-app card'),top=h('div','dk-app-top'),badge=h('span','dk-version','v1.0.0');
    top.innerHTML=art(item);top.append(badge);
    const download=h('button','btn'),details=h('details'),steps=h('ol'),msg=h('p','dk-app-status');
    msg.setAttribute('role','status');
    download.innerHTML=icon('Download',17);download.append(item.action);
    for(const step of item.steps)steps.append(h('li','',step));
    details.append(h('summary','',item.help),steps);
    download.onclick=async()=>{
      msg.textContent='Preparing your ZIP…';download.disabled=true;
      try{await DKPlayer.packageZip(item.id,message=>{msg.textContent=message})}
      finally{download.disabled=false}
    };
    article.append(top,h('h2','',item.title),h('span','dk-os',item.platform),h('p','mu',item.description),download,msg,details);
    list.append(article)
  }
  const web=h('div','dk-web card'),copy=h('div'),link=h('a','ghost','Open Universal downloader →');
  link.href='#download-any';
  copy.append(h('h2','','Prefer to stay in the browser?'),h('p','mu','Save direct file links individually or together in a ZIP.'));
  web.append(copy,link);
  page.append(list,web,h('p','dk-access mu','Both ZIPs exclude your links. Only save content you have permission to download. Availability depends on the source. Protected playback is unsupported.'))
}

const infoPages = {
  apps: ['DoneKwik apps'],
  blog: ['DoneKwik guides', 'Three ways to combine tools and get more from a single file.'],
  about: ['About DoneKwik',
    'DoneKwik v1.0.0 is a collection of browser tools by Socialmania99. Convert a file, edit it, then select a result to send it to another tool. Most tools run locally.'
  ],
  privacy: ['Privacy',
    'Converters and editors run in this tab. Settings, favorites, and up to 12 result filenames with sizes, tool names and times stay in local storage. Clear recent files on the History page. Reloading releases working files.',
    'The Apps page builds both ZIPs in your browser without including your links. The desktop app contacts the sources you choose. The browser companion uses your browser’s download manager. If you include links in a customized ZIP, keep that ZIP private.',
    'Online search, thumbnail, sticker and YouTube requests contact the respective providers. Direct links are fetched from their original hosts. Camera access is optional. Hosting providers may keep request logs.'
  ],
  faq: ['Frequently asked questions',
    'Can I work offline? • Once the site finishes caching, local tools work offline. Online services still require a connection.',
    'Where are my results? • Open Results in this tab. Download files before refreshing. History stores recent filenames only.',
    'How do I save several files? • Open Universal downloader. Enter one public file URL per line and confirm permission. Choose Get files, then Save all as ZIP. Each file can also be saved individually.',
    'How do I save a video? • Paste a direct media URL in Video downloader, choose Get video and save the result. For supported player pages, choose Desktop download to prepare the app with your link. Open it on your computer, confirm permission, then choose Find formats and Download.',
    'Can I record a tab? • On a compatible desktop browser, choose Record a tab, select the tab and share its audio. Return here to stop, preview and save your WebM recording.',
    'What if the file needs a sign-in? • Sign in at the original site and use its download control or an authorized file link with the browser companion. Some services restrict downloads.',
    'Can I process a batch? • Choose Add files. Reorder files with the arrows, run a compatible tool, then save selected outputs together as a ZIP.'
  ],
  news: ['What’s new',
    'DoneKwik v1.0.0 now has a dedicated Apps page. Get the desktop downloader for Windows, macOS and Linux or the Chrome and Edge companion.',
    'Paste a supported video page into Video downloader to see desktop options or record a tab in compatible browsers. The desktop app lists available formats and can merge audio and video with FFmpeg.',
    'Universal downloader accepts up to 25 file links. Save the results one at a time or as a ZIP. You can also prepare a batch for the desktop app.',
    'Use Ctrl K or ⌘ K from any screen to search. Drop files to find compatible tools.'
  ],
  disclaimer: ['Disclaimer',
    'Keep a backup of your originals. Review documents, compressed images, test data and legal drafts before using them. Generated social images are mockups. Third-party availability and browser formats vary.'
  ]
};

function route() {
  routeBusy = true;
  let k = location.hash.slice(1),
    c = CARDS.find(c => c.path === k);
  const player=k.match(/^download-(video|audio|subs|thumb)\?youtube=([a-zA-Z0-9_-]{11})$/);
  if(player)showDl(player[1],DKPlayer.watch(player[2]));
  else if (c) c.go();
  else if (['fav', 'res'].includes(k)) showHome(k);
  else if (['sites', 'legal', 'hv'].includes(k)) showView(k, {
    sites: 'Source guide',
    legal: 'Terms and takedown',
    hv: 'History'
  } [k]);
  else if (Object.hasOwn(infoPages, k)) {
    let [title, ...p] = infoPages[k];
    show('info', k);
    hd(['DoneKwik', title], title);
    const page = $('#info');
    page.replaceChildren(...p.map(x => h('p', '', x)));
    page.classList.toggle('dk-apps',k==='apps');
    if(k==='apps'){
      hd(['DoneKwik','Apps'],title,'Choose a downloader for your computer or browser.');
      appDownloads(page)
    }
    if(k==='news'||k==='faq'){
      const bar=h('div','dk-shortcuts');
      for(const [key,label] of [['apps','Get the apps'],['download-any','Universal downloader'],['download-video','Video downloader']]){
        const link=h('a',key==='apps'?'btn':'ghost',label);link.href='#'+key;bar.append(link)
      }
      page.append(bar)
    }
    if (k === 'blog') {
      for (const [title, copy, ids] of [
        ['Get under a photo upload limit', 'Crop to the required ratio first. Select the result and send it to Compress image. Set a target size in KB. If the photo loses too much detail, try a smaller width and inspect the new output before saving.', ['crop', 'compress']],
        ['Assemble a PDF application', 'Start with JPG to PDF for scanned pages. Move pages into reading order using the arrows. Merge with supporting PDFs, then add page numbers. Apply a password last if the recipient accepts encrypted PDFs.', ['jpg-pdf', 'merge', 'pdf-num', 'protect']],
        ['Turn a link into a printable QR code', 'Paste the full destination URL. Keep the foreground dark and the background light. Use a quiet zone of at least four modules. Export SVG for print or PNG for a post. Scan the final design before sharing.', ['qr', 'instagram']]
      ]) {
        const article = h('article', 'guide');
        article.append(h('h2', '', title), h('p', '', copy));
        for (const id of ids) {
          const tool = CARDS.find(c => c.id === id);
          const link = h('a', 'ghost', tool.title + ' ↗');
          link.href = '#' + tool.path;
          article.append(link)
        }
        page.append(article)
      }
    }
  } else showHome();
  routeBusy = false
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  let a = e.target.closest('a[href^="#"]');
  if (a && !e.defaultPrevented && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) {
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    route()
  }
});
$('#back').onclick = () => {
  show('home');
  paintHome();
  scrollTo(0, returnY)
};
if (/Mac|iPhone/.test(navigator.platform)) $('kbd').textContent = '⌘ K';
search.oninput = () => {
  mq = search.value.trim().toLowerCase();
  if(/^https?:\/\//i.test(mq))mq='universal downloader';
  group = 'All';
  paintHome()
};
search.onpaste=e=>{
  const s=e.clipboardData?.getData('text/plain')?.trim();
  if(s?.includes('\n')&&/^https?:\/\//i.test(s)){e.preventDefault();search.value='';search.oninput();showDl('any',s)}
};
search.onkeydown = e => {
  if (e.key === 'Escape') {
    search.value = '';
    search.oninput();
    return
  }
  if (e.key !== 'Enter') return;
  if (/^https?:\/\//i.test(search.value.trim())) {
    let u = search.value.trim();
    search.value = '';
    search.oninput();
    showDl(DKSources.publicPost(u)?'video':'any', u)
  } else $('#hgrid .launch')?.click()
};
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    showHome();
    search.focus()
  }
});
$('#sort').onchange = paintHome;
for (let [k, v] of [
    ['vg', 'grid'],
    ['vl', 'list']
  ]) $('#' + k).onclick = () => {
  view = v;
  $('#vg').setAttribute('aria-pressed', view === 'grid');
  $('#vl').setAttribute('aria-pressed', view === 'list');
  paintHome()
};
hdrop.onkeydown = e => {
  if (['Enter', ' '].includes(e.key)) {
    e.preventDefault();
    $('#hf').click()
  }
};
addEventListener('dragover', e => {
  if (e.dataTransfer.types.includes('Files')) e.preventDefault()
});
addEventListener('drop', e => {
  if (!e.defaultPrevented && e.dataTransfer.files.length) {
    e.preventDefault();
    showHome();
    suggest([...e.dataTransfer.files])
  }
});
$('#up').onclick = () => scrollTo({
  top: 0,
  behavior: 'smooth'
});
$('.links').innerHTML = '<div>' + $('.brand').outerHTML +
'<p>Free tools for everyday tasks.<br>Built by Socialmania99.</p></div>';
for (let [name, ids] of [
    ['Image tools', ['image', 'compress', 'crop', 'imgedit', 'palette']],
    ['PDF tools', ['merge', 'split', 'jpg-pdf', 'protect', 'unlock']],
    ['More tools', ['download-any', 'qr', 'audio', 'video', 'password', 'json-pretty']],
    ['DoneKwik', []]
  ]) {
  let col = h('div');
  col.append(h('h3', '', name));
  $('.links').append(col);
  if (ids.length)
    for (let id of ids) {
      let a = h('a', '', CARDS.find(c => c.id === id).title);
      a.href = '#' + CARDS.find(c => c.id === id).path;
      col.append(a)
    }
  else
    for (let [k, label] of Object.entries({
        apps: 'Download apps',
        about: 'About',
        news: 'What’s new',
        blog: 'Blog & guides',
        faq: 'FAQ',
        sites: 'Source guide',
        privacy: 'Privacy',
        legal: 'Terms',
        disclaimer: 'Disclaimer',
        issue: 'Report a bug or suggest a tool',
        contact: 'Contact'
      })) {
      let a = h('a', '', label);
      a.href = k === 'issue' ? 'https://github.com/Socialmania99/donekwik/issues/new' : k === 'contact' ?
        'https://www.socialmania99.com/' : '#' + k;
      col.append(a)
    }
}
document.querySelectorAll('input[type=range]').forEach(el => {
  let v = h('output');
  el.after(v);
  (el.oninput = () => v.textContent = el.value)()
});
async function cropPreview(f) {
  let token = ++previewToken,
    box = $('#t-crop');
  $('.cropbox', box)?.remove();
  if (!f) return;
  try {
    let img = await loadImg(f);
    if (token !== previewToken) return;
    let frame = h('div', 'cropbox'),
      rect = h('div', 'marquee');
    frame.append(img, rect);
    $('.chips', box).after(frame);
    img.draggable = false;
    let x = img.naturalWidth,
      y = img.naturalHeight,
      start = null;
    let input = k => $('[name=' + k + ']', box),
      point = e => {
        let b = frame.getBoundingClientRect();
        return [Math.max(0, Math.min(x, Math.round((e.clientX - b.left) * x / b.width))), Math.max(0, Math.min(y, Math.round((e
          .clientY - b.top) * y / b.height)))]
      };
    let draw = () => {
      let l = +input('x').value,
        t = +input('y').value;
      Object.assign(rect.style, {
        left: l / x * 100 + '%',
        top: t / y * 100 + '%',
        width: (+input('w').value || x - l) / x * 100 + '%',
        height: (+input('h').value || y - t) / y * 100 + '%'
      })
    };
    frame.onpointerdown = e => {
      start = point(e);
      frame.setPointerCapture(e.pointerId)
    };
    frame.onpointermove = e => {
      if (!start) return;
      let [a, b] = point(e);
      [Math.min(start[0], a), Math.min(start[1], b), Math.max(1, Math.abs(start[0] - a)), Math.max(1, Math.abs(start[1] - b))]
      .forEach((v, i) => input('xywh' [i]).value = v);
      draw()
    };
    frame.onpointerup = frame.onpointercancel = () => start = null;
    for (let k of 'xywh') input(k).oninput = draw;
    draw()
  } catch {}
}
$('#hero').onpointermove = e => {
  if (e.pointerType === 'touch') return;
  let r = e.currentTarget.getBoundingClientRect(),
    s = $('.sky');
  s.style.transform = 'translate(' + ((e.clientX / r.width - .5) * -9) + 'px,' + (((e.clientY - r.top) / r.height - .5) * -9) +
    'px)'
};
