#!/usr/bin/env node
// Builds the static site for GitHub Pages (or any static host) into ./docs, or into the folder given as the first argument.
// Use installed libraries or the supplied browser bundles. CONTACT sets the public contact.
const fs = require('fs'), path = require('path'), { vendorLibs, LIBS } = require('./vendor.js');
const root = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || path.join(root, 'docs')), CONTACT = (process.env.CONTACT || 'https://github.com/Socialmania99/donekwik/issues').replace(/[<>&"]/g, '');
 fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
let { html, ok } = vendorLibs(path.join(out, 'vendor'), fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
// GitHub Pages cannot send headers, so the policy goes in a meta tag. HTTPS is allowed for reading explicitly requested sources.
const CSP = ["default-src 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https:", "media-src 'self' blob: data:",
  "connect-src 'self' https:", "worker-src 'self' blob:", "font-src 'self' data:", "object-src 'none'", "base-uri 'none'", "form-action 'self'"].join('; ');
if (ok !== LIBS.length) throw Error('Missing browser libraries. Restore docs/vendor before building.');
html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="static" content="true"><meta http-equiv="Content-Security-Policy" content="' + CSP + '">');
// Give each HTML-linked JS and CSS file a stable content key. An already
// installed worker can safely serve an older shell during the first update.
const {createHash}=require('node:crypto');
const versions={};
html=html.replace(/((?:src|href)="(?:\.\/)?)(assets\/[\w.-]+\.(?:css|js))"/g,(_,attr,file)=>{
  const stamp=createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex').slice(0,12);
  versions[file]='?asset='+stamp;
  return attr+file+versions[file]+'"'
});
const buildKey=createHash('sha256').update(html).digest('hex').slice(0,12);
const worker=fs.readFileSync(path.join(root,'sw.js'),'utf8').replace("const ASSET_KEYS = {};",'const ASSET_KEYS = '+JSON.stringify(versions)+';').replace('universal.source-', 'universal.'+buildKey+'-');
fs.writeFileSync(path.join(out,'sw.js'),worker);
fs.writeFileSync(path.join(out, 'index.html'), html);
for (const f of ['manifest.webmanifest', 'THIRD_PARTY.md']) fs.copyFileSync(path.join(root, f), path.join(out, f));
for (const f of fs.readdirSync(path.join(root, 'assets'))) fs.copyFileSync(path.join(root, 'assets', f), path.join(out, 'assets', f));
const page = (title, body) => '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><link rel="icon" href="assets/favicon.svg"></head><body style="font:16px/1.6 system-ui,sans-serif;max-width:640px;margin:2rem auto;padding:0 1rem">' + body + '</body></html>\n';
fs.writeFileSync(path.join(out, 'terms.html'), page('DoneKwik terms and privacy', '<h1>Terms, privacy and takedown</h1><p>DoneKwik converters and editors run in your browser. Your files are not uploaded to this site.</p><p>This is a static site. It has no server of its own and stores nothing about you except settings, favorites, and recent result filenames, sizes, tool names and timestamps in your browser. The hosting provider may keep ordinary visit logs under its own policy.</p><p>YouTube and LINE requests contact the respective providers. Open-license search runs from your browser and contacts Openverse, Wikimedia Commons, the Internet Archive and Project Gutenberg directly. Opening a link contacts the source provider. Network operations depend on the source allowing browser access.</p><p>You are responsible for having the right to any file you download or convert. Rights holders can send takedown notices to ' + CONTACT + '.</p><p><a href="./">Back to DoneKwik</a></p>'));
fs.writeFileSync(path.join(out, '404.html'), page('Page not found', '<h1>Page not found</h1><p><a id="h" href="/">Go to DoneKwik</a></p><script>var s=location.pathname.split("/")[1];if(/github\\.io$/.test(location.hostname)&&s)document.getElementById("h").href="/"+s+"/"</script>'));
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n'); fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Built ' + out + ' (' + ok + '/' + LIBS.length + ' libraries bundled' + (ok < LIBS.length ? '; missing files' : '') + ')');
