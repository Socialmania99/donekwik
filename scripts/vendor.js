#!/usr/bin/env node
// Copies the browser libraries from node_modules into ./vendor and writes index.local.html,
// a copy of index.html that loads them from ./vendor instead of a CDN (works offline / behind firewalls).
// The checked-in docs/vendor bundles are used if node_modules is missing. CDN links are a final fallback.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), nm = path.join(root, 'node_modules');
const LIBS = [ // [npm package, file inside package, local name, CDN URL used in index.html]
  ['jszip', 'dist/jszip.min.js', 'jszip.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'],
  ['pdf-lib', 'dist/pdf-lib.min.js', 'pdf-lib.min.js', 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'],
  ['marked', 'marked.min.js', 'marked.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/marked/4.3.0/marked.min.js'],
  ['lamejs', 'lame.min.js', 'lame.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js'],
  ['pdfjs-dist', 'build/pdf.min.mjs', 'pdf.min.mjs', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/build/pdf.min.mjs'],
  ['pdfjs-dist', 'build/pdf.worker.min.mjs', 'pdf.worker.min.mjs', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/build/pdf.worker.min.mjs']
];
// Copies the libraries into outDir and returns the html with CDN links swapped for ./vendor links.
function vendorLibs(outDir, html) {
  fs.mkdirSync(outDir, { recursive: true }); let ok = 0;
  for (const [pkg, file, name, cdn] of LIBS) {
    let src = path.join(nm, pkg, file);
    if (!fs.existsSync(src)) src = path.join(root, 'docs', 'vendor', name);
    if (!fs.existsSync(src)) src = path.join(root, 'vendor', name);
    if (!fs.existsSync(src)) { console.warn('skip   ' + pkg + '/' + file + ' (not installed, CDN stays)'); continue; }
    const dest=path.join(outDir,name);
    if(name==='pdf.worker.min.mjs'){
      let code=fs.readFileSync(src,'utf8');
      if(!code.startsWith('// Used by PDF.js'))code=fs.readFileSync(path.join(root,'assets','compat.js'),'utf8')+'\n'+code;
      fs.writeFileSync(dest,code);
    }else if(src!==dest) fs.copyFileSync(src,dest); html = html.split(cdn).join('./vendor/' + name); ok++; console.log('vendor ' + name);
  }
  return { html, ok };
}
module.exports = { LIBS, vendorLibs };
if (require.main === module) {
  const r = vendorLibs(path.join(root, 'vendor'), fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
  fs.writeFileSync(path.join(root, 'index.local.html'), r.html);
  console.log(r.ok + '/' + LIBS.length + ' libraries vendored. Wrote index.local.html');
}
