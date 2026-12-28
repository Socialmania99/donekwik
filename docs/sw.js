// DoneKwik service worker: app shell and libraries are cached so the converters and editors work offline.
// Paths are relative to the worker's scope, so it works at the site root and in a sub-folder (GitHub project pages).
const ASSET_KEYS = {"assets/studio.css":"?asset=3f070ac5879a","assets/downloads.css":"?asset=2098b484cbcc","assets/heic.js":"?asset=54f1326c0b8e","assets/compat.js":"?asset=98e6659cf2c9","assets/icons.js":"?asset=3e547c8c0bad","assets/beautify.min.js":"?asset=88dc8811bca8","assets/beautify-css.min.js":"?asset=c965fbb253da","assets/beautify-html.min.js":"?asset=9891f3bc2c54","assets/crypto-js.min.js":"?asset=769a555de553","assets/krutidev.js":"?asset=0d5aa0071497","assets/qr.js":"?asset=3a377dc57683","assets/protect.js":"?asset=5331d84c0cf6","assets/extra.js":"?asset=82db321136ce","assets/sources.js":"?asset=50070db0fa51","assets/media.js":"?asset=20214c352bc7","assets/downloads.js":"?asset=a9401c21faac","assets/universal.js":"?asset=fbbdbbf0d54b","assets/ui.js":"?asset=a30e1a9670d1"};
const V = 'donekwik-v1.0.0-universal.a6163c021894-' + self.registration.scope, S = self.registration.scope, P = n => new URL(n, S).pathname,
  CORE = [S, S + 'assets/icon-192.png', S + 'assets/logo-mark.svg', S+'manifest.webmanifest', ...['categories.webp','sources.js','universal.js','media.js','downloads.js','downloads.css','sample.vtt','sample.webm','compat.js','beautify-css.min.js', 'beautify-html.min.js', 'beautify.min.js', 'bold.woff', 'crypto-js.min.js', 'extra.js', 'heic-worker.js', 'heic.js', 'icons.js', 'italic.woff', 'krutidev.js', 'protect.js', 'pdf-worker.js', 'pen.woff', 'qpdf.js', 'qpdf.wasm', 'qr.js', 'regular.woff', 'studio.css', 'ui.js', 'valley.webp'].map(f=>S+'assets/'+f+(ASSET_KEYS['assets/'+f]||''))],
  LIBS = ['jszip.min.js', 'pdf-lib.min.js', 'marked.min.js', 'lame.min.js', 'pdf.min.mjs', 'pdf.worker.min.mjs'].map(f => S + 'vendor/' + f);
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(CORE.concat(LIBS).map(u => c.add(new Request(u,{cache:'reload'})).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && (/^donekwik-v\d+$/.test(x) || (x.startsWith("donekwik-v") && x.endsWith("-"+S)))).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url), same = u.origin === location.origin;
  if (same && r.mode === 'navigate' && (u.pathname === P('') || u.pathname === P('index.html'))) { e.respondWith(fetch(r).then(x => { if (x.ok) { const c = x.clone(); caches.open(V).then(ch => ch.put(S, c)); } return x; }).catch(() => caches.match(S))); return; }
  if (r.headers.has('range'))return;
  if ((same && (u.pathname.startsWith(P('vendor/')) || u.pathname.startsWith(P('assets/')))))
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(x => { if (x.ok || x.type === 'opaque') { const c = x.clone(); caches.open(V).then(ch => ch.put(r, c)); } return x; })));
});
