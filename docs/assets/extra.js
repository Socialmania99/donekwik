let liveCamera, previewToken = 0;

function stopCamera() {
  liveCamera?.getTracks().forEach(t => t.stop());
  liveCamera = null;
  let v = $('#mirror');
  if (v) {
    v.srcObject = null;
    v.hidden = true
  }
}
addEventListener('pagehide', stopCamera);
const check = (ok, msg) => {
  if (!ok) throw Error(msg)
};

function pages(s, n) {
  let a = [];
  for (let t of s.split(',')) {
    let m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(t);
    check(m && +m[1] > 0 && +m[1] <= n && (!m[2] || (+m[2] >= +m[1] && +m[2] <= n)), 'Enter pages between 1 and ' + n);
    for (let i = +m[1]; i <= +(m[2] || m[1]); i++) {
      check(a.length < 5000, 'Select up to 5000 pages.');
      a.push(i - 1)
    }
  }
  return a
} {
  const pick = (label, key, opts) => O(label, [key, opts.split('|').map(o => '<option>' + esc(o) + '</option>').join('')]),
    field = (label, key, v = '', type = 'text', opts = '') => I(label, key, 'type="' + type + '" value="' + xe(v) + '" ' + opts),
    num = (label, key, v, min = 1, max = 9999, step = 1) => field(label, key, v, 'number', 'min=' + min + ' max=' + max +
      ' step=' + step + ' required'),
    color = (label, key, v) => field(label, key, v, 'color'),
    pass = (l = 'Password', k = 'pw') => field(l, k, '', 'password', 'autocomplete=off'),
    area = (s, l = 'Input', k = 'src') => '<label class="full">' + l + '<textarea name="' + k +
    '" placeholder="Type or paste here…" spellcheck="false">' + esc(s) + '</textarea></label>',
    utf = s => new TextEncoder().encode(s),
    decode = b => new TextDecoder('utf-8', {
      fatal: true
    }).decode(b),
    un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
    binary = b => {
      let s = '';
      for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
      return s
    },
    b64 = b => btoa(binary(b)),
    legacy = id => tools.find(t => t.id === id),
    zone = id => $('#t-' + id),
    random = n => {
      let b = new Uint32Array(1);
      do {
        crypto.getRandomValues(b)
      } while (b[0] >= 4294967296 - 4294967296 % n);
      return b[0] % n
    },
    choose = a => a[random(a.length)],
    mix = a => {
      for (let i = a.length - 1; i > 0; i--) {
        let j = random(i + 1);
        [a[i], a[j]] = [a[j], a[i]]
      }
      return a
    },
    lines = s => s.replace(/\r/g, '').split('\n'),
    canvas = (w, h) => {
      check(w >= 1 && h >= 1 && w <= 16384 && h <= 16384 && w * h <= 4e7, 'Choose smaller, positive dimensions up to 40 MP.');
      return mk(Math.round(w), Math.round(h))
    },
    output = async (c, g, out, name, format = g('format') || 'png') => {
        let mime = 'image/' + (format === 'jpg' ? 'jpeg' : format),
          b = await toB(c, mime, (+g('quality') || 92) / 100);
        check(b && b.type === mime, 'Choose a format supported by this browser.');
        out(name + '.' + format, b)
      },
      format = pick('File type', 'format', 'png|jpg|webp') + num('JPG / WebP quality %', 'quality', 90, 1, 100);

  function add(cat, id, n, icon, about, options, run, input = '', go = 'Generate', note = '') {
    tools.push({
      advanced: true,
      id,
      n,
      cat,
      icon,
      h: about,
      fm: input || cat,
      note,
      o: options,
      go,
      text: !input,
      any: input === '*',
      in: input === '*' ? '' : input,
      async run(fs, g, out, progress) {
        const pane = $('.preview', zone(id)),
          s = g('src'),
          link = (url, label) => {
            const a = h('a', 'ghost', label);
            a.href = url;
            a.rel = 'noopener noreferrer';
            a.target = '_blank';
            pane.append(a)
          };
        const print = (v, suffix = 'txt', name = id) => {
          let text = String(v),
            t = h('textarea', 'copytext'),
            b = h('button', 'ghost', 'Copy output');
          t.value = text;
          t.readOnly = true;
          t.setAttribute('aria-label', 'Output');
          b.onclick = async () => {
            try {
              await navigator.clipboard.writeText(text);
              b.textContent = 'Copied'
            } catch {
              t.select();
              b.textContent = 'Use Ctrl+C'
            }
          };
          pane.append(t, b);
          out(name + '.' + suffix, new Blob([text], {
            type: ({
              json: 'application/json',
              html: 'text/html',
              css: 'text/css',
              js: 'text/javascript',
              xml: 'application/xml'
            } [suffix] || 'text/plain') + ';charset=utf-8'
          }))
        };
        if ($('[name=src]', zone(id))) check(s.length, 'Add some input first.');
        const res = await run(s, g, {
          fs,
          out,
          print,
          progress,
          pane,
          link,
          id
        });
        if (typeof res === 'string') print(res)
      }
    })
  }
  const text = (cat) => (id, n, icon, desc, s, opts, run, go = 'Convert', note = '') => add(cat, id, n, icon, desc, (s === null ?
    '' : area(s)) + opts, run, '', go, note);
  const batch = (id, n, icon, desc, opts, fn, accept = IMG, note = '') => add('Image', id, n, icon, desc, opts, async (s, g,
  a) => {
    for (let [idx, f] of a.fs.entries()) {
      a.progress(idx / a.fs.length, f.name);
      let im = await loadImg(f);
      await fn(im, g, {
        ...a,
        f,
        w: im.naturalWidth || 300,
        h: im.naturalHeight || 150,
        name: base(f)
      })
    }
  }, accept, 'Export images', note);
  const maxWidth = field('Max width (px)', 'max', '', 'number', 'min=1 max=16384 placeholder=Original'),
    bg = color('Matte', 'bg', '#ffffff');
  for (let pair of ['WebP JPG', 'PNG JPG', 'JPG PNG', 'SVG PNG', 'PNG WebP', 'JPG WebP', 'WebP PNG', 'AVIF JPG']) {
    let [from, to] = pair.split(' '), fmt = to.toLowerCase();
    batch(pair.toLowerCase().replace(' ', '-'), from + ' to ' + to, 'ImageDown', 'Convert ' + from + ' files to ' + to +
      ' in a batch.', maxWidth + (from === 'SVG' ? num('Scale', 'scale', 2, 1, 10) : '') + (to === 'JPG' ? bg : '') + (fmt !==
        'png' ? num('Quality %', 'quality', 92, 1, 100) : pick('Smoothing', 'smoothing', 'High|Pixelated')), async (im, g, {
        w,
        h,
        name,
        out
      }) => {
        let z = (+g('max') ? Math.min(1, +g('max') / w) : 1) * (+g('scale') || 1),
          c = canvas(Math.max(1, w * z), Math.max(1, h * z)),
          x = c.getContext('2d');
        if (g('bg')) {
          x.fillStyle = g('bg');
          x.fillRect(0, 0, c.width, c.height)
        }
        x.imageSmoothingEnabled = g('smoothing') !== 'Pixelated';
        x.imageSmoothingQuality = 'high';
        x.drawImage(im, 0, 0, c.width, c.height);
        await output(c, g, out, name, fmt)
      }, from === 'JPG' ? 'jpg jpeg' : from.toLowerCase())
  }
  for (let from of ['PNG', 'JPG']) batch(from.toLowerCase() + '-svg', from + ' to SVG', 'PenLine',
    'Trace a logo or embed a full-color photo.', pick('Conversion', 'kind', 'Trace silhouette|Embed original') + num(
      'Trace resolution', 'size', 512, 32, 1600) + num('Threshold', 'cut', 155, 0, 255) + color('Ink', 'ink', '#272244'),
    async (im, g, {
        w,
        h,
        f,
        out,
        name
      }) => {
        let content, box = w + ' ' + h;
        if (g('kind') === 'Embed original') {
          check(/^image\/(png|jpeg)$/.test(f.type), 'Select a PNG or JPEG.');
          content = '<image width="' + w + '" height="' + h + '" href="data:' + f.type + ';base64,' + b64(new Uint8Array(await f
            .arrayBuffer())) + '"/>'
        } else {
          let z = Math.min(1, g('size') / Math.max(w, h)),
            a = Math.max(1, Math.round(w * z)),
            b = Math.max(1, Math.round(h * z)),
            p = cv(im, a, b).getContext('2d').getImageData(0, 0, a, b).data,
            d = '';
          box = a + ' ' + b;
          for (let y = 0; y < b; y++) {
            let start = -1;
            for (let x = 0; x <= a; x++) {
              let k = (y * a + x) * 4,
                on = x < a && p[k + 3] > 64 && .299 * p[k] + .587 * p[k + 1] + .114 * p[k + 2] <= +g('cut');
              if (on && start < 0) start = x;
              if (!on && start >= 0) {
                d += 'M' + start + ' ' + y + 'h' + (x - start) + 'v1H' + start + 'Z';
                start = -1
              }
            }
          }
          check(d, 'Increase the threshold or use embed mode.');
          content = '<path fill="' + g('ink') + '" d="' + d + '"/>'
        }
        out(name + '.svg', new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h +
          '" viewBox="0 0 ' + box + '">' + content + '</svg>'
        ], {
          type: 'image/svg+xml'
        }))
      }, from === 'PNG' ? 'png' : 'jpg jpeg',
      'Tracing creates a single-color vector path. Embedding keeps the original raster pixels.');
  add('Image', 'compress', 'Compress image', 'Minimize2', 'Reduce file size with a quality or KB target.', pick('Format',
    'format', 'jpg|webp') + num('Quality %', 'q', 80, 1, 100) + maxWidth + field('Target KB', 'kb', '', 'number',
    'min=5 placeholder=Optional'), async (s, g, {
    fs,
    out,
    progress
  }) => {
    await legacy('image').run(fs, k => ({
      fmt: g('format') === 'jpg' ? 'image/jpeg' : 'image/webp',
      q: g('q'),
      kb: g('kb'),
      w: g('max')
    })[k], out, progress)
  }, IMG, 'Compress images');
  for (let [id, n, icon, desc, o] of [
      ['crop', 'Image cropper', 'Crop', 'Drag to crop or select a rectangle in pixels.', num('Left', 'x', 0, 0, 50000) + num(
        'Top', 'y', 0, 0, 50000) + field('Width', 'w', '', 'number', 'min=1 placeholder=Remaining') + field('Height', 'h', '',
        'number', 'min=1 placeholder=Remaining')],
      ['resize', 'Resize image', 'Scaling', 'Fit, fill or stretch to a custom size.', num('Width', 'w', 1080) + num('Height', 'h',
        1080) + pick('Mode', 'mode', 'Fit|Fill|Stretch') + bg],
      ['invert', 'Invert image colors', 'Contrast', 'Create a photographic negative.', num('Strength %', 'amount', 100, 0, 100)],
      ['bw', 'Black and white', 'Blend', 'Create grayscale or monochrome images.', pick('Mode', 'mode', 'Grayscale|Threshold') +
        num('Threshold', 'cut', 128, 0, 255)
      ],
      ['cleanup', 'Image cleanup', 'Eraser', 'Strip EXIF and trim visible marks at the edges.', num('Trim left', 'x', 0, 0) + num(
        'Trim right', 'r', 0, 0) + num('Trim top', 'y', 0, 0) + num('Trim bottom', 'b', 0, 0)]
    ]) batch(id, n, icon, desc, o + format, async (im, g, {
      w,
      h,
      out,
      name
    }) => {
      let l = +g('x'),
        t = +g('y'),
        a = +g('w') || w - l - g('r'),
        b = +g('h') || h - t - g('b'),
        c = canvas(a, b),
        x = c.getContext('2d');
      if (id === 'resize') {
        let z = g('mode') === 'Fill' ? Math.max(a / w, b / h) : Math.min(a / w, b / h);
        x.fillStyle = g('bg');
        x.fillRect(0, 0, a, b);
        x.imageSmoothingQuality = 'high';
        if (g('mode') === 'Stretch') x.drawImage(im, 0, 0, a, b);
        else x.drawImage(im, (a - w * z) / 2, (b - h * z) / 2, w * z, h * z)
      } else {
        check(l + a <= w && t + b <= h, 'Crop exceeds ' + w + ' × ' + h + ' pixels.');
        x.drawImage(im, -l, -t);
        if (id === 'invert' || id === 'bw') {
          let data = x.getImageData(0, 0, a, b),
            p = data.data;
          for (let k = 0; k < p.length; k += 4) {
            let v = .299 * p[k] + .587 * p[k + 1] + .114 * p[k + 2];
            if (g('mode') === 'Threshold') v = v < +g('cut') ? 0 : 255;
            for (let j = k; j < k + 3; j++) p[j] = id === 'invert' ? p[j] + (255 - 2 * p[j]) * g('amount') / 100 : v
          }
          x.putImageData(data, 0, 0)
        }
      }
      await output(c, g, out, name + '-' + id)
    }, IMG, id === 'cleanup' ?
    'Re-encodes the pixels without original EXIF data. Does not detect or remove invisible Gemini SynthID.' : '');
  add('Image', 'image64', 'Image to Base64', 'CodeXml', 'Encode images as data URLs, text or CSS.', pick('Mode', 'mode',
    'Data URL|Raw|CSS'), async (s, g, {
    fs,
    print
  }) => {
    for (let f of fs) {
      check(f.size < 16e6, 'Select a file under 16 MB.');
      let b = b64(new Uint8Array(await f.arrayBuffer())),
        u = 'data:' + f.type + ';base64,' + b;
      print(g('mode') === 'CSS' ? 'url("' + u + '")' : g('mode') === 'Raw' ? b : u, 'txt', base(f))
    }
  }, IMG, 'Encode');
  text('Image')('from64', 'Base64 to image', 'ImageUp', 'Decode a data URL or raw image string.', '', format, async (s, g, {
    out
  }) => {
    let i = await loadImg(new File([un64(s.replace(/^data:image\/[^,]+,/i, ''))], 'image.png', {
      type: 'image/png'
    }));
    await output(cv(i, i.naturalWidth, i.naturalHeight), g, out, 'decoded')
  });
  batch('palette', 'Color palette', 'Palette', 'Sample dominant tones and export HEX codes.', num('Swatches', 'n', 6, 1, 30) +
    num('Precision (bits)', 'bits', 4, 1, 7), (im, g, {
      name,
      print,
      pane
    }) => {
      let p = cv(im, 150, 150).getContext('2d').getImageData(0, 0, 150, 150).data,
        map = new Map(),
        shift = 8 - g('bits');
      for (let i = 0; i < p.length; i += 4) {
        if (p[i + 3] < 120) continue;
        let k = [0, 1, 2].map(j => p[i + j] >> shift).join('-'),
          r = map.get(k) || [0, 0, 0, 0];
        for (let j = 0; j < 3; j++) r[j] += p[i + j];
        r[3]++;
        map.set(k, r)
      }
      let hex = [...map.values()].sort((a, b) => b[3] - a[3]).slice(0, +g('n')).map(r => '#' + r.slice(0, 3).map(v => Math
        .round(v / r[3]).toString(16).padStart(2, '0')).join(''));
      check(hex.length, 'No opaque pixels.');
      let bar = h('div', 'swatches');
      for (let code of hex) {
        let sw = h('span');
        sw.style.background = code;
        bar.append(sw)
      }
      pane.append(bar);
      print(hex.join('\n'), 'txt', name + '-palette')
    });

  // PDF tools
  const pdf = (id, n, icon, desc, o, run, accept = 'pdf', note = '') => add('PDF', id, n, icon, desc, o, async (_, g, a) => run(g,
    a), accept, n, note);
  for (let [id, name, icon, desc, o] of [
      ['protect', 'Protect PDF', 'FileLock', 'Add a password with AES-256 encryption.', pass('New password') + pass(
          'Confirm password', 'confirm') + pass('Owner password (optional)', 'owner') + pick('Printing', 'print',
        'full|low|none') + pick('Allow copying', 'copy', 'Yes|No')
      ],
      ['unlock', 'Unlock PDF', 'FileKey', 'Open your PDFs with their existing password.', pass('Current password')],
      ['optimize', 'Optimize PDF', 'Minimize2', 'Recompress streams and organize PDF objects.', pick('Layout', 'layout',
        'Compact|Fast web view') + num('Compression', 'level', 9, 1, 9)]
    ]) pdf(id, name, icon, desc, o, async (g, {
      fs,
      out
    }) => {
      let pw = g('pw');
      if (id !== 'optimize') check(pw && utf(pw).length <= 127 && !pw.includes('\0'),
        'Enter a password up to 127 UTF-8 bytes.');
      if (id === 'protect') check(pw === g('confirm'), 'Passwords do not match.');
      if (id === 'protect') {
        check(crypto.subtle, 'Use HTTPS or localhost to protect PDFs.');
        const owner = g('owner');
        check(!owner || owner !== pw, 'Choose a different owner password or leave it blank.');
        for (let f of fs) {
          const bytes = await PDFEncrypt.encryptPDF(new Uint8Array(await f.arrayBuffer()), pw, {
            algorithm: 'AES-256',
            ownerPassword: owner || crypto.randomUUID(),
            allowPrinting: g('print') !== 'none',
            allowHighQualityPrint: g('print') === 'full',
            allowCopying: g('copy') === 'Yes'
          });
          out(base(f) + '-protect.pdf', new Blob([bytes], {
            type: 'application/pdf'
          }))
        }
        return
      }
      let args = id === 'unlock' ? ['--password=' + pw, '--decrypt'] : ['--recompress-flate', '--compression-level=' + g(
        'level'), g('layout') === 'Compact' ? '--object-streams=generate' : '--linearize'];
      for (let f of fs) {
        let input = await f.arrayBuffer(),
          bytes = await new Promise((resolve, reject) => {
            let w = new Worker('assets/pdf-worker.js'),
              finish = ({
                error,
                bytes
              }) => {
                clearTimeout(timer);
                w.terminate();
                if (error) reject(Error(error));
                else resolve(bytes)
              };
            let timer = setTimeout(() => finish({
              error: 'PDF processing timed out.'
            }), 90000);
            w.onmessage = e => finish(e.data);
            w.onerror = () => finish({
              error: 'Open the hosted website to use PDF processing.'
            });
            w.postMessage({
              args,
              input
            }, [input])
          });
        out(base(f) + '-' + id + '.pdf', new Blob([bytes], {
          type: 'application/pdf'
        }))
      }
    }, 'pdf', id === 'unlock' ? 'Only process PDFs you have permission to unlock. All files must use the same password.' :
    id === 'protect' ?
    'Store your password safely. A blank owner password is randomized and discarded. Print and copy permissions depend on the reader.' :
    'Optimized files can be larger than the original.');
  const order = pick('File order', 'order', 'As added|Name A–Z|Reverse'),
    sorted = (fs, g) => g('order') === 'Reverse' ? fs.reverse() : g('order') === 'Name A–Z' ? fs.sort((a, b) => a.name
      .localeCompare(b.name, undefined, {
        numeric: true
      })) : fs,
    D = () => PDFLib.PDFDocument;
  pdf('merge', 'Merge PDF', 'Merge', 'Combine multiple PDFs in any order.', order + field('Pages per PDF', 'pages', '', 'text',
    'placeholder="All, or 1-3,5"') + field('Output name', 'name', 'merged'), async (g, {
    fs,
    out
  }) => {
    let d = await D().create();
    for (let f of sorted(fs, g)) {
      let src = await D().load(await f.arrayBuffer());
      (await d.copyPages(src, g('pages') ? pages(g('pages'), src.getPageCount()) : src.getPageIndices())).forEach(p => d
        .addPage(p))
    }
    out((g('name').replace(/[^\p{L}\p{N} _-]/gu, '') || 'merged') + '.pdf', await bl(d))
  });
  pdf('split', 'Split PDF', 'Scissors', 'Export individual pages or custom ranges.', num('Pages per file', 'size', 1, 1, 5000) +
    field('Custom groups', 'ranges', '', 'text', 'placeholder="1-3, 4-6, 7"'), async (g, {
      fs,
      out
    }) => {
      for (let f of fs) {
        let src = await D().load(await f.arrayBuffer()),
          n = src.getPageCount(),
          k = +g('size');
        let list = g('ranges') ? g('ranges').split(',').map(s => pages(s, n)) : Array.from({
          length: Math.ceil(n / k)
        }, (_, i) => Array.from({
          length: Math.min(k, n - k * i)
        }, (_, j) => i * k + j));
        check(list.length <= 1000 && list.flat().length <= 10000, 'Split at most 1,000 groups and 10,000 pages.');
        for (let [i, ix] of list.entries()) {
          let d = await D().create();
          (await d.copyPages(src, ix)).forEach(p => d.addPage(p));
          out(base(f) + '-' + P(i + 1, 3) + '.pdf', await bl(d))
        }
      }
    }, 'pdf', 'Each comma-separated range creates a new PDF and takes priority over group size.');
  pdf('meta', 'PDF metadata', 'FileSearch', 'Inspect, update or clear document properties.', pick('Action', 'action',
      'Inspect|Update|Clear fields') + field('Title', 'Title') + field('Author', 'Author') + field('Keywords', 'Keywords') +
    field('Subject', 'Subject'), async (g, {
      fs,
      out,
      print
    }) => {
      for (let f of fs) {
        let d = await D().load(await f.arrayBuffer(), {
            updateMetadata: false
          }),
          v = {
            pages: d.getPageCount()
          };
        for (let k of ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModificationDate']) {
          if (g('action') !== 'Inspect' && !k.endsWith('Date') && (g(k) || g('action') === 'Clear fields')) {
            let s = g('action') === 'Clear fields' ? '' : g(k);
            d['set' + k](k === 'Keywords' ? s.split(',') : s)
          }
          v[k] = d['get' + k]() ?? null
        }
        if (g('action') !== 'Inspect') out(base(f) + '-updated.pdf', await bl(d));
        print(JSON.stringify(v, null, 2), 'json', base(f) + '-metadata')
      }
    }, 'pdf', 'Clear fields applies to document information. Embedded XMP is unchanged.');
  pdf('jpg-pdf', 'JPG to PDF', 'FileImage', 'Fit photos to A4, Letter or original sizes.', order + pick('Paper', 'page',
      'A4|Letter|Image size') + pick('Orientation', 'layout', 'Auto|Portrait|Landscape') + num('Margin (pt)', 'gap', 18, 0,
    144) + num('JPEG quality %', 'q', 92, 1, 100), async (g, {
      fs,
      out
    }) => {
      let d = await D().create();
      for (let f of sorted(fs, g)) {
        let i = await loadImg(f),
          c = cv(i, i.naturalWidth, i.naturalHeight, true),
          im = await d.embedJpg(await (await toB(c, 'image/jpeg', g('q') / 100)).arrayBuffer()),
          m = +g('gap');
        let [w, h] = g('page') === 'A4' ? [595, 842] : [612, 792];
        if (g('layout') === 'Landscape' || g('layout') === 'Auto' && c.width > c.height)[w, h] = [h, w];
        if (g('page') === 'Image size') {
          w = c.width + 2 * m;
          h = c.height + 2 * m
        }
        let z = Math.min((w - 2 * m) / c.width, (h - 2 * m) / c.height);
        d.addPage([w, h]).drawImage(im, {
          x: (w - c.width * z) / 2,
          y: (h - c.height * z) / 2,
          width: c.width * z,
          height: c.height * z
        })
      }
      out('photos.pdf', await bl(d))
    }, IMG);
  for (let [key, n, icon, d, o] of [
      ['png', 'PDF to PNG', 'Images', 'Render each page as an image.', num('Scale', 'sc', 1.5, .5, 4, .5)],
      ['txt', 'PDF to text', 'ScanText', 'Extract selectable text.', pick('Line breaks', 'line', 'Keep|Join lines')],
      ['ext', 'Extract PDF pages', 'FileOutput', 'Keep selected pages in a new PDF.', field('Pages', 'r', '1')],
      ['rot', 'Rotate PDF', 'RefreshCw', 'Turn pages clockwise by a chosen angle.', pick('Rotation', 'angle', '90|180|270')],
      ['num', 'Number PDF pages', 'ListOrdered', 'Add page numbers in the footer.', num('Start at', 'start', 1, 0) + num(
        'Font size', 'font', 10, 6, 48)],
      ['wm', 'Watermark PDF', 'FilePenLine', 'Stamp a diagonal label on each page.', field('Watermark', 't', 'DRAFT') + num(
        'Opacity %', 'opacity', 35, 1, 100) + num('Angle', 'angle', 40, -180, 180)]
    ]) pdf('pdf-' + key, n, icon, d, o, async (g, {
    fs,
    out,
    progress
  }) => {
    if (key === 'txt' && g('line') === 'Join lines') {
      const files = [];
      await legacy('pdf').run(fs, k => k === 'mode' ? key : g(k), (name, b) => files.push([name, b]), progress);
      for (const [name, b] of files) out(name, new Blob([(await b.text()).replace(/\s+/g, ' ').trim()], {
        type: 'text/plain'
      }));
    } else await legacy('pdf').run(fs, k => k === 'mode' ? key : g(k), out, progress)
  });
  pdf('mht', 'MHTML & MHT to PDF', 'Globe', 'Print web archives with embedded images.', num('Text size (pt)', 'size', 12, 8, 24) +
    pick('Images', 'pics', 'Include|Hide'), async (g, {
        fs,
        pane
      }) => {
        const doc = h('div', 'printPages'),
          b = h('button', 'btn', 'Print / Save as PDF');
        b.onclick = () => window.print();
        doc.style.fontSize = g('size') + 'pt';
        for (let f of fs) {
          check(f.size < 40e6, 'Choose an archive under 40 MB.');
          let raw = binary(new Uint8Array(await f.arrayBuffer())),
            boundary = /boundary\s*=\s*"?([^";\r\n]+)/i.exec(raw)?.[1]?.trim();
          check(boundary, 'Missing MIME boundary.');
          let markup = '',
            url = '',
            pics = new Map();
          for (let part of raw.split('--' + boundary).slice(1)) {
            let segments = part.replace(/^\r?\n/, '').split(/\r?\n\r?\n/),
              head = segments.shift().replace(/\r?\n[ \t]+/g, ' '),
              body = segments.join('\r\n\r\n'),
              type = /content-type:\s*([^;\s]+)/i.exec(head)?.[1]?.toLowerCase(),
              loc = /content-location:\s*([^\r\n]+)/i.exec(head)?.[1]?.trim(),
              cid = /content-id:\s*<([^>]+)>/i.exec(head)?.[1];
            if (!type || !/^image\/(png|jpeg|webp|gif)$|^text\/html$/.test(type)) continue;
            if (/transfer-encoding:\s*quoted-printable/i.test(head)) body = body.replace(/=\r?\n/g, '').replace(
              /=([a-f\d]{2})/ig, (_, n) => String.fromCharCode(parseInt(n, 16)));
            let bytes = /transfer-encoding:\s*base64/i.test(head) ? un64(body) : Uint8Array.from(body, c => c.charCodeAt(0));
            if (type === 'text/html' && !markup) {
              markup = new TextDecoder(/charset=["']?([^"'; \r\n]+)/i.exec(head)?.[1] || 'utf-8').decode(bytes);
              url = loc
            } else if (type.startsWith('image/')) {
              let u = 'data:' + type + ';base64,' + b64(bytes);
              if (loc) pics.set(loc, u);
              if (cid) pics.set('cid:' + cid, u)
            }
          }
          check(markup, 'No HTML found.');
          let template = h('template');
          template.innerHTML = markup;
          let page = h('article', 'paper');

          function copy(src, dest) {
            for (let e of src.childNodes) {
              if (e.nodeType === 3) {
                dest.append(document.createTextNode(e.data));
                continue
              }
              if (e.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT|OBJECT|IFRAME|SVG|TITLE|FORM|TEMPLATE)$/i.test(e.tagName))
                continue;
              if (e.tagName === 'IMG' && g('pics') === 'Include') {
                let k = e.getAttribute('src'),
                  full;
                try {
                  full = new URL(k, url).href
                } catch {}
                let v = pics.get(k) || pics.get(full);
                if (v) {
                  let i = new Image();
                  i.src = v;
                  dest.append(i)
                }
                continue
              }
              let n = /^(P|DIV|H[1-6]|BR|UL|OL|LI|B|I|STRONG|EM|PRE|CODE|TABLE|TR|TH|TD|TBODY|THEAD|BLOCKQUOTE|HR)$/.test(e
                .tagName) ? h(e.tagName) : dest;
              if (n !== dest) dest.append(n);
              copy(e, n)
            }
          }
          copy(template.content, page);
          doc.append(page)
        }
        pane.append(b, doc)
      }, 'mht mhtml',
      'Simplified print layout. Scripts, forms, external resources and custom styles are omitted. Choose Save as PDF in the print dialog.');

  // Text, lists and graphics
  const word = text('Text'),
    demo = 'Make room for big ideas.\nStart with a small step.',
    locale = pick('Language', 'lang', 'en|hi|mr|tr|fr|de|es'),
    segments = (v, l, t = 'grapheme') => [...new Intl.Segmenter(l, {
      granularity: t
    }).segment(v)].filter(x => t !== 'word' || x.isWordLike).map(x => x.segment);
  word('bionic', 'Bionic reading converter', 'BookOpen', 'Emphasize the first part of each word.', demo, num('Bold portion %',
    'part', 50, 1, 100) + num('Font size', 'size', 22, 12, 60) + locale, (s, g, {
    pane,
    print
  }) => {
    let content = s.split(/([\p{L}\p{M}\p{N}]+)/u).map((v, i) => {
      if (i % 2 === 0) return esc(v);
      let a = segments(v, g('lang')),
        n = Math.ceil(a.length * g('part') / 100);
      return '<b>' + esc(a.slice(0, n).join('')) + '</b>' + esc(a.slice(n).join(''))
    }).join('');
    let p = h('p', 'reading');
    p.style.fontSize = g('size') + 'px';
    p.innerHTML = content;
    pane.append(p);
    print(
      '<!doctype html><meta charset="utf-8"><title>Reading</title><article style="max-width:60ch;margin:2em auto;white-space:pre-wrap;font:' +
      g('size') + 'px/1.65 sans-serif">' + content + '</article>', 'html')
  });
  word('count', 'Character counter', 'TextSearch', 'Count words, characters and reading time.', demo, locale + num(
    'Words per minute', 'rate', 220, 40, 1000), (s, g) => {
    let l = g('lang'),
      w = segments(s, l, 'word').length;
    return ['Characters  ' + segments(s, l).length, 'Without spaces  ' + segments(s.replace(/\s/g, ''), l).length, 'Words  ' +
      w, 'Sentences  ' + segments(s, l, 'sentence').length, 'Lines  ' + lines(s).length, 'UTF-8 bytes  ' + utf(s).length,
      'Reading time  ' + Math.ceil(60 * w / g('rate')) + ' seconds'
    ].join('\n')
  }, 'Count');
  for (let to of [true, false]) word(to ? 'kruti' : 'unicode', to ? 'Unicode to Kruti Dev' : 'Kruti Dev to Unicode', 'Type', to ?
    'Encode Devanagari for Kruti Dev 010.' : 'Recover Hindi from legacy Kruti Dev text.', to ? 'मेरा नाम भारत है।' :
    'esjk uke Hkkjr gSA', pick('Spacing', 'trim', 'Keep|Trim lines'), (s, g) => lines(s).map(v => (to ? KrutiDev
      .unicodeToKrutiDev : KrutiDev.krutiDevToUnicode)(g('trim') === 'Keep' ? v : v.trim())).join('\n'), 'Convert',
    'Apply the Kruti Dev 010 font to legacy output in your layout editor. Check mixed-language text manually.');
  const ones =
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
    .split(' ');

  function say(n, india) {
    if (n < 20) return ones[n];
    if (n < 100) return '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')[Math.floor(n / 10)] + (n % 10 ?
      '-' + ones[n % 10] : '');
    let [v, name] = [...(india ? [
        [1e7, 'crore'],
        [1e5, 'lakh']
      ] : [
        [1e12, 'trillion'],
        [1e9, 'billion'],
        [1e6, 'million']
      ]), [1000, 'thousand'],
      [100, 'hundred']
    ].find(([v]) => n >= v);
    return say(Math.floor(n / v), india) + ' ' + name + (n % v ? ' ' + say(n % v, india) : '')
  }
  word('words', 'Numbers to words', 'WholeWord', 'Spell numbers in Indian or international English.', '12,34,567.89', pick(
    'System', 'kind', 'Indian|International') + pick('Case', 'case', 'Sentence|Uppercase|Lowercase'), (s, g) => lines(s).map(
    v => {
      let m = /^(-?)(\d{1,15})(?:\.(\d+))?$/.exec(v.trim().replace(/,/g, ''));
      check(m, 'Enter one number per line, up to 15 digits before the decimal point.');
      let r = (m[1] ? 'minus ' : '') + say(+m[2], g('kind') === 'Indian') + (m[3] ? ' point ' + [...m[3]].map(d => ones[d])
        .join(' ') : '');
      return g('case') === 'Uppercase' ? r.toUpperCase() : g('case') === 'Sentence' ? r[0].toUpperCase() + r.slice(1) : r
    }).join('\n'));
  const objects = {
    Desk: 'Pencil,Marker,Folder,Desk lamp,Stapler,Notebook,Calendar,Paperclip,Headphones,Ruler,Mouse,Phone,Monitor,Keyboard,Envelope,Postcard',
    Home: 'Kettle,Mirror,Bottle,Blanket,Comb,Clock,Towel,Basket,Candle,Plate,Chair,Cup,Vase,Book,Key,Scissors',
    Outdoors: 'Tent,Bicycle,Helmet,Compass,Backpack,Canoe,Kite,Rock,Leaf,Branch,Glove,Camera,Map,Torch,Flag,Bench'
  };
  word('objects', 'Random object generator', 'Dices', 'Pick ideas for drawing or games.', null, pick('Collection', 'kind',
    'All|Desk|Home|Outdoors') + num('Items', 'n', 8, 1, 100) + pick('Repeats', 'rep', 'Avoid|Allow') + field(
    'Custom list (commas)', 'pool'), (_, g) => {
    let pool = [...new Set((g('pool') || objects[g('kind')] || Object.values(objects).join(',')).split(',').map(v => v.trim())
      .filter(Boolean))];
    check(pool.length, 'Enter some objects.');
    if (g('rep') === 'Avoid') {
      check(g('n') <= pool.length, 'Pick at most ' + pool.length + ' unique objects.');
      return mix(pool).slice(0, +g('n')).join('\n')
    }
    return Array.from({
      length: +g('n')
    }, () => choose(pool)).join('\n')
  }, 'Generate');
  word('cards', 'Test card generator', 'CreditCard', 'Choose sandbox card numbers for checkout tests.', null, pick('Brand',
      'kind', 'Mixed|Visa|Mastercard|Amex|Discover') + num('Rows', 'n', 3, 1, 30) + pick('Display', 'display',
    'Grouped|Digits'), (_, g) => {
      const samples = {
        Visa: '4242424242424242',
        Mastercard: '5555555555554444',
        Amex: '378282246310005',
        Discover: '6011111111111117'
      };
      return Array.from({
        length: +g('n')
      }, () => {
        let brand = g('kind') === 'Mixed' ? choose(Object.keys(samples)) : g('kind'),
          s = samples[brand];
        return brand + '  ' + (g('display') === 'Grouped' ? s.match(/.{1,4}/g).join(' ') : s)
      }).join('\n')
    }, 'Generate test data', 'Fixed test numbers only. No live credit card details, expiry dates or security codes.');
  for (let [key, n, icon, desc] of [
      ['shuffle', 'Randomize list', 'Shuffle', 'Shuffle rows and optionally deduplicate.'],
      ['reverse', 'Reverse list', 'ListRestart', 'Reverse the order of rows or values.'],
      ['sort', 'Sort list', 'ArrowDownAZ', 'Sort numbers and text in natural order.'],
      ['unique', 'Remove duplicates', 'ListOrdered', 'Keep the first occurrence of each entry.']
    ]) {
    word(key, n, icon, desc, 'Orange\nMango\nApple\nGrape\nApple', pick('Separator', 'sep', 'Line break|Comma|Pipe') + pick(
      'Spacing', 'trim', 'Trim and omit blanks|Keep') + (key === 'unique' ? pick('Case', 'sensitive',
      'Ignore case|Match case') : pick('Duplicates', 'dup', 'Keep|Remove')) + (key === 'sort' ? pick('Direction', 'order',
      'Ascending|Descending') : ''), (s, g) => {
      let sep = {
          'Line break': '\n',
          Comma: ',',
          Pipe: '|'
        } [g('sep')],
        a = s.replace(/\r/g, '').split(sep);
      if (g('trim') !== 'Keep') a = a.map(v => v.trim()).filter(Boolean);
      if (key === 'unique' || g('dup') === 'Remove') {
        let seen = new Set();
        a = a.filter(v => {
          let k = g('sensitive') === 'Ignore case' ? v.toLowerCase() : v;
          if (seen.has(k)) return false;
          seen.add(k);
          return true
        })
      }
      if (key === 'shuffle') mix(a);
      if (key === 'reverse') a.reverse();
      if (key === 'sort') {
        a.sort((a, b) => a.localeCompare(b, undefined, {
          numeric: true
        }));
        if (g('order') === 'Descending') a.reverse()
      }
      return a.join(sep)
    }, 'Process list')
  }
  word('password', 'Password generator', 'KeyRound', 'Create random passwords with custom rules.', null, num('Length', 'length',
    20, 8, 256) + num('Count', 'n', 3, 1, 100) + pick('Characters', 'groups',
    'Letters, digits and symbols|Letters and digits|Letters|Digits') + pick('Lookalikes', 'similar', 'Exclude|Keep') + field(
    'Allowed symbols', 'symbols', '!@#$%&*-_+=?'), (_, g) => {
    let groups = ['abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '0123456789', g('symbols')];
    groups = g('groups') === 'Digits' ? [groups[2]] : groups.slice(0, g('groups') === 'Letters' ? 2 : g('groups') ===
      'Letters and digits' ? 3 : 4);
    groups = groups.map(k => [...(g('similar') === 'Exclude' ? k.replace(/[O0o1Il|]/g, '') : k)]);
    check(groups.every(a => a.length), 'Add allowed symbols.');
    let all = groups.flat();
    return Array.from({
      length: +g('n')
    }, () => {
      let a = groups.map(choose);
      while (a.length < +g('length')) a.push(choose(all));
      return mix(a).join('')
    }).join('\n')
  }, 'Generate passwords', 'Clear results when done. Only result filenames and basic file information are logged locally.');
  word('repeat', 'Repeat text', 'Repeat', 'Repeat a phrase with custom separators.', 'DoneKwik', num('Copies', 'n', 5, 1, 10000) +
    field('Separator (\\n for lines)', 'sep', '\\n') + pick('Numbering', 'kind', 'Off|On'), (s, g) => {
      check((s.length + g('sep').length) * g('n') < 3000000, 'Shorten your input or reduce the number of copies.');
      return Array.from({
        length: +g('n')
      }, (_, i) => (g('kind') === 'On' ? (i + 1) + '. ' : '') + s).join(g('sep').replace(/\\n/g, '\n'))
    }, 'Repeat');
  word('ipbin', 'IP to binary', 'Network', 'Convert IPv4 octets to binary digits.', '192.0.2.15', pick('Separator', 'sep',
    'Dots|Spaces|None'), (s, g) => lines(s).map(v => {
    let a = v.trim().split('.');
    check(a.length === 4 && a.every(k => /^\d{1,3}$/.test(k) && +k < 256), 'Enter a valid IPv4 address on each line.');
    return a.map(k => (+k).toString(2).padStart(8, '0')).join({
      Dots: '.',
      Spaces: ' ',
      None: ''
    } [g('sep')])
  }).join('\n'));
  for (let [id, n, sample, radix, read] of [
      ['ascii', 'Text to ASCII', 'DoneKwik', 10, false],
      ['fromascii', 'ASCII to text', '68 111 110 101', 10, true],
      ['binary', 'Text to binary', 'DoneKwik', 2, false],
      ['frombinary', 'Binary to text', '01000100 01001011', 2, true]
    ]) {
    word(id, n, 'Binary', read ? 'Read numeric codes as ASCII or UTF-8.' : 'Export character codes as a list of bytes.', sample,
      pick('Encoding', 'encoding', radix === 2 ? 'UTF-8|ASCII' : 'ASCII|UTF-8') + pick('Separator', 'sep',
        'Spaces|Commas|Lines'), (s, g) => {
        let delim = {
            Spaces: ' ',
            Commas: ',',
            Lines: '\n'
          } [g('sep')],
          max = g('encoding') === 'ASCII' ? 127 : 255;
        if (read) {
          let a = s.trim().split(delim).map(v => v.trim()).filter(Boolean);
          check(a.length && a.every(v => (radix === 2 ? /^[01]{1,8}$/ : /^\d{1,3}$/).test(v) && parseInt(v, radix) <= max),
            'Check the encoding and separator.');
          return decode(Uint8Array.from(a, x => parseInt(x, radix)))
        }
        let b = utf(s);
        check(b.every(v => v <= max), 'Choose UTF-8 for non-ASCII text.');
        return Array.from(b, v => v.toString(radix).padStart(radix === 2 ? 8 : 1, '0')).join(delim)
      })
  }
  for (let [id, n, ico] of [
      ['caps', 'Capitalize words', 'CaseSensitive'],
      ['lower', 'Lowercase text', 'CaseLower'],
      ['upper', 'Uppercase text', 'CaseUpper']
    ]) word(id, n, ico, 'Change case with language-aware rules.', demo, locale + pick('Spacing', 'trim',
    'Preserve|Collapse spaces'), (s, g) => {
    if (g('trim') !== 'Preserve') s = s.trim().replace(/[ \t]+/g, ' ');
    return id === 'upper' ? s.toLocaleUpperCase(g('lang')) : id === 'lower' ? s.toLocaleLowerCase(g('lang')) : s
      .toLocaleLowerCase(g('lang')).replace(/(^|[^\p{L}\p{M}])(\p{L})/gu, (_, p, w) => p + w.toLocaleUpperCase(g('lang')))
  });

  function wrap(font, s, width) {
    let x = mk(1, 1).getContext('2d'),
      a = [];
    x.font = font;
    check(s.length < 20000, 'Limit artwork to 20,000 characters.');
    for (let row of lines(s)) {
      let line = '';
      for (let token of row.split(/(\s+)/)) {
        if (x.measureText(line + token).width > width && line) {
          a.push(line);
          line = ''
        }
        for (let c of token) {
          if (x.measureText(line + c).width > width && line) {
            a.push(line);
            line = ''
          }
          line += c
        }
      }
      a.push(line)
    }
    return a
  }
  for (let pen of [true, false]) word(pen ? 'write' : 'textimage', pen ? 'Text to handwriting' : 'Text to image', pen ?
    'PenLine' : 'FileType', pen ? 'Set a handwritten note on ruled or plain paper.' : 'Create a custom typographic graphic.',
    demo,
    pick('Style', 'style', pen ? 'Ruled|Plain|Grid' : 'Bold|Serif|Monospace') + num('Canvas width', 'w', 1080, 300, 4000) + num(
      'Type size', 'size', 52, 12, 200) + pick('Align', 'align', 'left|center|right') + color('Ink', 'ink', pen ? '#193f86' :
      '#35245c') + color('Paper', 'paper', pen ? '#fffef6' : '#eee7ff') + format,
    async (s, g, {
      out
    }) => {
      let w = +g('w'),
        sz = +g('size'),
        lh = Math.ceil(sz * 1.45),
        style = g('style'),
        font = pen ? sz + 'px Pen' : style === 'Bold' ? '700 ' + sz + 'px DM' : sz + 'px ' + style.toLowerCase();
      await document.fonts.load(font);
      let rows = wrap(font, s, w - 80),
        c = canvas(w, 80 + rows.length * lh),
        x = c.getContext('2d');
      x.fillStyle = g('paper');
      x.fillRect(0, 0, w, c.height);
      x.font = font;
      x.textAlign = g('align');
      x.fillStyle = g('ink');
      x.strokeStyle = '#809ec25c';
      if (style === 'Grid')
        for (let i = 0; i < w; i += lh / 2) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i, c.height);
          x.stroke()
        }
      for (let [i, line] of rows.entries()) {
        let y = 40 + sz + i * lh;
        if (pen && style !== 'Plain') {
          x.beginPath();
          x.moveTo(0, y + 4);
          x.lineTo(w, y + 4);
          x.stroke()
        }
        x.fillText(line, ({
          left: 40,
          right: w - 40,
          center: w / 2
        })[g('align')], y, w - 80)
      }
      await output(c, g, out, 'note')
    }, 'Create image');

  // Encoding and checksums
  const enc = text('Encryption'),
    sample = 'Hello, DoneKwik!';
  enc('base64', 'Base64 encode / decode', 'CodeXml', 'Encode UTF-8 text using standard or URL-safe Base64.', sample, pick(
    'Action', 'mode', 'Encode|Decode') + pick('Variant', 'type', 'Standard|URL-safe'), (s, g) => {
    if (g('mode') === 'Decode') return decode(un64(s.replace(/-/g, '+').replace(/_/g, '/')));
    let v = b64(utf(s));
    return g('type') === 'URL-safe' ? v.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : v
  });
  for (let alg of ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512', 'RIPEMD-160', 'SHA-224']) {
    let fn = alg.replace('-', ''),
      id = fn.toLowerCase();
    enc(id, alg + ' hash', 'Fingerprint', 'Generate a ' + alg + ' digest or verify a checksum.', sample, pick('Format', 'fmt',
      'Hex|Uppercase hex|Base64') + field('Expected checksum (optional)', 'expected'), (s, g, {
      pane
    }) => {
      let words = CryptoJS[fn](s),
        hex = words.toString(),
        v = g('fmt') === 'Base64' ? CryptoJS.enc.Base64.stringify(words) : g('fmt') === 'Hex' ? hex : hex.toUpperCase(),
        str = g('expected').trim();
      if (str) pane.append(h('b', 'match', (g('fmt') === 'Base64' ? v === str : hex === str.toLowerCase()) ?
        'Checksum matches' : 'Checksum mismatch'));
      return v
    }, 'Calculate hash', 'One-way digest for comparison. Select the same encoding as the expected checksum.')
  }
  for (let decrypt of [false, true]) {
    let act = decrypt ? 'Decrypt' : 'Encrypt',
      op = act.toLowerCase();
    enc('aes-' + op, 'AES ' + op, decrypt ? 'Unlock' : 'Lock', decrypt ? 'Read a DoneKwik encrypted message.' :
      'Protect a private message with AES-GCM.', decrypt ? '' : sample, pass() + (!decrypt ? pass('Confirm password',
        'confirm') : '') + field('Context (optional)', 'context'), async (s, g) => {
        check(crypto.subtle, 'Open DoneKwik over HTTPS or localhost.');
        check(g('pw'), 'Enter a password.');
        check(decrypt || g('confirm') === g('pw'), 'Passwords do not match.');
        let p = decrypt ? s.trim().split('.') : [],
          rand = n => crypto.getRandomValues(new Uint8Array(n));
        if (decrypt) check(p[0] === 'DK1' && p.length === 4, 'Paste a DK1 message.');
        let salt = decrypt ? un64(p[1]) : rand(16),
          iv = decrypt ? un64(p[2]) : rand(12);
        check(salt.length === 16 && iv.length === 12, 'Invalid message.');
        let pk = await crypto.subtle.importKey('raw', utf(g('pw')), 'PBKDF2', false, ['deriveKey']),
          key = await crypto.subtle.deriveKey({
            name: 'PBKDF2',
            salt,
            iterations: 600000,
            hash: 'SHA-256'
          }, pk, {
            name: 'AES-GCM',
            length: 256
          }, false, [op]);
        try {
          let b = new Uint8Array(await crypto.subtle[op]({
            name: 'AES-GCM',
            iv,
            additionalData: utf(g('context'))
          }, key, decrypt ? un64(p[3]) : utf(s)));
          return decrypt ? decode(b) : ['DK1', b64(salt), b64(iv), b64(b)].join('.')
        } catch {
          throw Error('Check the message, password and context.')
        }
      }, act, 'Use the same password and context on both sides. DoneKwik uses its DK1 message format.');
    enc('des-' + op, 'DES ' + op + ' (legacy)', decrypt ? 'Unlock' : 'Lock', 'Work with legacy DES-CBC test vectors.', decrypt ?
      '' : sample, pass('Key · 16 hex digits') + field('IV · 16 hex digits', 'iv') + pick('Encoding', 'fmt', 'Base64|Hex'), (s,
        g) => {
        for (let k of ['pw', 'iv']) check(/^[a-f\d]{16}$/i.test(g(k)), 'Provide a 16-digit hex key and IV.');
        let C = CryptoJS,
          key = C.enc.Hex.parse(g('pw')),
          o = {
            iv: C.enc.Hex.parse(g('iv')),
            mode: C.mode.CBC,
            padding: C.pad.Pkcs7
          },
          codec = C.enc[g('fmt')];
        if (!decrypt) return codec.stringify(C.DES.encrypt(s, key, o).ciphertext);
        let data = codec.parse(s.trim());
        check(data.sigBytes && data.sigBytes % 8 === 0, 'Check input format.');
        let msg = C.DES.decrypt({
          ciphertext: data
        }, key, o);
        check(msg.sigBytes > 0, 'Check the key and IV.');
        return msg.toString(C.enc.Utf8)
      }, act, 'Legacy compatibility only. DES does not authenticate messages. Use AES for sensitive data.');
    let op2 = decrypt ? 'decode' : 'encode';
    enc('url-' + op2, 'URL ' + op2, 'Link', 'Transform a URL or one component.', decrypt ? 'Hello%20world' : 'Hello world', pick(
      'Scope', 'type', 'Component|Full URL|Form field'), (s, g) => {
      let full = g('type') === 'Full URL',
        form = g('type') === 'Form field';
      if (decrypt) return full ? decodeURI(s) : decodeURIComponent(form ? s.replace(/\+/g, ' ') : s);
      return full ? encodeURI(s) : form ? encodeURIComponent(s).replace(/%20/g, '+') : encodeURIComponent(s)
    });
    enc('html-' + op2, 'HTML ' + op2, 'CodeXml', 'Convert special characters and HTML entities.', decrypt ? '&lt;main&gt;' :
      '<main>Design & code</main>', pick('Spacing', 'space', 'Preserve|Trim'), (s, g) => {
        if (g('space') === 'Trim') s = s.trim();
        if (!decrypt) return xe(s).replace(/'/g, '&#39;');
        let t = h('textarea');
        t.innerHTML = s.replace(/</g, '&lt;');
        return t.value
      })
  }
  const web = text('Web'),
    css = '.card { background: #fff; color: rgb(45, 42, 86); margin: 0 12px; }',
    json = '{"name":"DoneKwik","tools":["Image","PDF","Text"],"available":true}',
    indent = pick('Indent', 'indent', '2|4|8');
  for (let [ext, name, example, fn] of [
      ['css', 'CSS', css, 'css_beautify'],
      ['html', 'HTML', '<main><section><h1>DoneKwik</h1><p>Ready.</p></section></main>', 'html_beautify'],
      ['js', 'JS', 'const add=(x,y)=>{return x+y;};', 'js_beautify']
    ]) {
    web(ext + '-pretty', name + ' beautify', 'FileCode', 'Format ' + name + ' with indentation and wrapping.', example, indent +
      num('Line width', 'wrap', 90, 30, 240) + pick('Indent using', 'unit', 'Spaces|Tabs'), (s, g, {
        print
      }) => print(window[fn](s, {
        indent_size: +g('indent'),
        indent_with_tabs: g('unit') === 'Tabs',
        wrap_line_length: +g('wrap'),
        preserve_newlines: true
      }), ext), 'Format ' + name)
  }
  web('css-min', 'CSS minify', 'Minimize2', 'Trim CSS whitespace and optional comments.', css, pick('Comments', 'comments',
    'Keep license comments|Keep all|Remove'), (s, g, {
    print
  }) => {
    let r = '',
      space = false;
    for (let token of s.match(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\\.|[^\s]|\s+/g) || []) {
      if (token.startsWith('/*') && g('comments') !== 'Keep all' && !(token.startsWith('/*!') && g('comments') !==
        'Remove')) {
        space = true;
        continue
      }
      if (/^\s/.test(token)) {
        space = true;
        continue
      }
      if (space && r && !/[{,;>~]$/.test(r) && !/[{},;>~]/.test(token[0])) r += ' ';
      if (token === '}' && r.endsWith(';')) r = r.slice(0, -1);
      r += token;
      space = false
    }
    print(r, 'css')
  }, 'Minify');

  function ordered(v) {
    return Array.isArray(v) ? v.map(ordered) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k,
      ordered(v[k])
    ])) : v
  }
  for (let [id, name, desc] of [
      ['json-pretty', 'JSON beautify', 'Format JSON and optionally sort keys.'],
      ['json-min', 'JSON minify', 'Compact JSON and remove whitespace.'],
      ['json-tree', 'JSON viewer', 'Explore objects in a collapsible tree.']
    ]) {
    web(id, name, 'Braces', desc, json, (id === 'json-min' ? '' : indent) + pick('Key order', 'order', 'Original|Alphabetical') +
      (id === 'json-tree' ? num('Expanded levels', 'levels', 2, 0, 10) : ''), (s, g, {
        print,
        pane
      }) => {
        let v = JSON.parse(s);
        if (g('order') === 'Alphabetical') v = ordered(v);
        if (id === 'json-tree') {
          let shown = 0;

          function branch(k, v, level) {
            check(++shown <= 15000, 'Use fewer than 15,000 nodes.');
            if (v === null || typeof v !== 'object') return h('div', 'leaf', k + '  ' + JSON.stringify(v));
            let node = h('details');
            node.open = level < +g('levels');
            node.append(h('summary', '', k + ' · ' + (Array.isArray(v) ? 'Array' : 'Object') + ' (' + Object.keys(v).length +
              ')'));
            Object.entries(v).forEach(([k, v]) => node.append(branch(k, v, level + 1)));
            return node
          }
          let box = h('div', 'tree');
          box.append(branch('Root', v, 0));
          pane.append(box)
        }
        print(JSON.stringify(v, null, +g('indent') || 0), 'json')
      }, id === 'json-tree' ? 'View JSON' : 'Format JSON')
  }
  web('xml', 'JSON to XML', 'CodeXml', 'Convert nested objects, arrays and values.', json, field('Root element', 'root',
    'document') + field('Array element', 'item', 'item') + indent, (s, g, {
    print
  }) => {
    let valid = k => /^[a-zA-Z_][\w.-]*$/.test(k);
    check(valid(g('root')) && valid(g('item')), 'Enter valid XML names.');

    function xml(k, v, depth) {
      let p = ' '.repeat(depth * g('indent')),
        tag = valid(k) ? k : 'entry',
        attr = valid(k) ? '' : ' key="' + xe(k) + '"',
        obj = v && typeof v === 'object',
        body = obj ? '\n' + Object.entries(v).map(([k, c]) => xml(Array.isArray(v) ? g('item') : k, c, depth + 1)).join(
        '\n') + '\n' + p : xe(v ?? '');
      return p + '<' + tag + attr + '>' + body + '</' + tag + '>'
    }
    print('<?xml version="1.0" encoding="UTF-8"?>\n' + xml(g('root'), JSON.parse(s), 0), 'xml')
  });
  web('hex', 'HEX / RGB converter', 'Pipette', 'Convert color codes and preview a swatch.', '#6741dd', pick('Case', 'case',
    'Uppercase|Lowercase') + num('Opacity %', 'alpha', 100, 0, 100), (s, g, {
    pane
  }) => {
    let raw = s.trim().replace(/^#/, ''),
      rgb;
    if (/^([a-f\d]{3}|[a-f\d]{6})$/i.test(raw)) {
      if (raw.length === 3) raw = [...raw].map(k => k + k).join('');
      rgb = raw.match(/../g).map(k => parseInt(k, 16))
    } else {
      let m = /^(?:rgb\()?\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*\)?$/i.exec(raw);
      check(m && m.slice(1).every(v => +v <= 255), 'Use #12ABCD, #ABC or rgb(10, 20, 30).');
      rgb = m.slice(1).map(Number)
    }
    let hex = '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join(''),
      rgba = 'rgba(' + rgb.join(', ') + ', ' + g('alpha') / 100 + ')',
      sw = h('div', 'swatches');
    sw.style.background = rgba;
    pane.append(sw);
    return (g('case') === 'Uppercase' ? hex.toUpperCase() : hex) + '\nrgb(' + rgb.join(', ') + ')\n' + rgba
  });
  for (let priv of [true, false]) {
    web(priv ? 'privacy' : 'terms', priv ? 'Privacy policy generator' : 'Terms generator', 'FileText',
      'Create an editable website policy draft.', null, field('Website name', 'brand') + field('Website URL', 'url', '',
      'url') + field('Operator', 'operator') + field('Contact email', 'email', '', 'email') + field('Effective date', 'date',
        new Date().toISOString().slice(0, 10), 'date') + field('Service description', 'service') + area('', priv ?
        'Data collected, purpose and retention' : 'User rules, paid services and cancellations', 'rules') + area('', priv ?
        'Cookies, third parties and sharing' : 'Ownership and permitted use', 'extra'), (_, g, {
        print
      }) => {
        check(['brand', 'url', 'operator', 'email', 'date', 'rules', 'extra', 'service'].every(k => g(k).trim()),
          'Complete each field before generating the draft.');
        print(['# ' + (priv ? 'Privacy policy' : 'Terms of use') + ' for ' + g('brand'), 'Effective ' + g('date'), g(
          'operator') + ' operates ' + g('url') + '. ' + g('service'), priv ? '## Information we collect and why' :
          '## Using our service', g('rules'), priv ? '## Cookies and third parties' : '## Ownership and permissions', g(
            'extra'), priv ? '## Privacy requests' : '## Questions and disputes', 'Please contact ' + g('operator') +
          ' at ' + g('email') + ' with ' + (priv ?
            'questions about your information or requests to access, correct or delete it.' :
            'questions about these terms or to report a concern.'), '## Changes',
          'We will post updates on this website with their effective date.'
        ].join('\n\n'), 'md')
      }, 'Create draft', 'Starting draft only. Review for your actual practices and jurisdiction before publishing.')
  }
  web('slug', 'URL slug generator', 'Link', 'Turn titles into readable URL segments.', 'A short guide to great design', pick(
    'Separator', 'sep', '-|_') + pick('Case', 'mode', 'Lowercase|Preserve'), (s, g) => lines(s).map(v => (g('mode') ===
    'Lowercase' ? v.toLowerCase() : v).normalize('NFC').replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim().split(/\s+/).join(g(
    'sep'))).join('\n'));
  web('uuid', 'UUID generator', 'Hash', 'Create random version 4 identifiers.', null, num('Count', 'n', 5, 1, 500) + pick('Case',
    'mode', 'Lowercase|Uppercase'), (_, g) => Array.from({
    length: +g('n')
  }, () => {
    let v = crypto.randomUUID();
    return g('mode') === 'Uppercase' ? v.toUpperCase() : v
  }).join('\n'), 'Generate');

  const social = text('Social');

  function videoID(s) {
    let v = s.trim();
    if (!/^[\w-]{11}$/.test(v)) {
      let u = new URL(v);
      check(/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(u.hostname), 'Paste a YouTube URL or ID.');
      v = u.searchParams.get('v') || u.pathname.split('/').filter(Boolean).pop() || ''
    }
    check(/^[\w-]{11}$/.test(v), 'Check the video ID.');
    return v
  }
  async function remote(url, file, {
    link,
    pane,
    out
  }) {
    link(url, 'Open original ↗');
    let i = new Image();
    i.referrerPolicy = 'no-referrer';
    i.src = url;
    check(await i.decode().then(() => i.naturalWidth > 120 || !file.startsWith('youtube')).catch(() => false),
      'Image unavailable. Try another size or check your connection.');
    pane.prepend(i);
    try {
      let r = await fetch(url, {
        referrerPolicy: 'no-referrer'
      });
      if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) throw Error();
      out(file, await r.blob())
    } catch {
      pane.append(h('p', 'mu', 'Save the image from the Open original tab.'))
    }
  }
  social('thumb', 'YouTube thumbnail grabber', 'Youtube', 'Save a thumbnail from a public video link.', '', pick('Size', 'size',
    'High|Maximum|Standard|Medium'), (s, g, a) => {
    let id = videoID(s);
    return remote('https://i.ytimg.com/vi/' + id + '/' + ({
      High: 'hqdefault',
      Maximum: 'maxresdefault',
      Standard: 'sddefault',
      Medium: 'mqdefault'
    })[g('size')] + '.jpg', 'youtube-' + id + '.jpg', a)
  }, 'Get thumbnail', 'Paste a YouTube link or video ID. Resolutions depend on YouTube availability.');
  social('line', 'LINE sticker downloader', 'Sticker', 'Open public sticker images or a pack archive.', '', pick('ID type',
    'kind', 'Sticker|Pack') + pick('Asset', 'variant', 'Sticker|Animation|Preview'), (s, g, a) => {
    let m = /(?:^|\/(?:sticker|product)\/)(\d+)(?:[/?#]|$)/.exec(s.trim());
    check(m, 'Enter a sticker ID, pack ID or LINE Store product link.');
    let id = m[1],
      root = 'https://stickershop.line-scdn.net/stickershop/v1/';
    if (s.includes('/product/') || g('kind') === 'Pack') {
      a.link(root + 'product/' + id + '/android/stickers.zip', 'Open pack ZIP ↗');
      a.link('https://store.line.me/stickershop/product/' + id + '/en', 'View LINE Store ↗');
      return
    }
    return remote(root + 'sticker/' + id + '/android/' + ({
      Sticker: 'sticker.png',
      Animation: 'sticker_animation.png',
      Preview: 'sticker@2x.png'
    })[g('variant')], 'line-' + id + '.png', a)
  }, 'Get sticker', 'Use public assets you have permission to save. LINE controls pack and variant availability.');
  const key = pass('YouTube Data API key', 'key'),
    apiNote =
    'Live lookup sends your key to Google and clears it after the request. You can also import a saved videos.list JSON response.';
  async function youtube(params, g) {
    check(g('key').trim(), 'Enter a YouTube Data API key or use a saved response.');
    let r = await fetch('https://www.googleapis.com/youtube/v3/videos?' + new URLSearchParams({
      part: 'snippet,statistics',
      ...params
    }), {
      headers: {
        'X-Goog-Api-Key': g('key').trim()
      },
      referrerPolicy: 'no-referrer'
    });
    check(r.ok, 'YouTube request failed. Check the key, quota and query.');
    let data = await r.json();
    check(data.items?.length, 'No matching videos.');
    return data.items
  }
  social('trending', 'YouTube trending videos', 'TrendingUp', 'Explore the most popular chart by region.', null, key + field(
    'Country code', 'region', 'IN') + num('Videos', 'n', 10, 1, 50) + pick('Sort', 'sort', 'Chart rank|Views|Newest') + area(
    '', 'Optional videos.list JSON', 'json'), async (_, g, {
    link
  }) => {
    let region = g('region').trim().toUpperCase();
    check(/^[A-Z]{2}$/.test(region), 'Use a two-letter country code.');
    let items = g('json').trim() ? JSON.parse(g('json')).items : await youtube({
      chart: 'mostPopular',
      regionCode: region,
      maxResults: g('n')
    }, g);
    check(Array.isArray(items) && items.length, 'Import a videos.list response containing items.');
    if (g('sort') === 'Views') items.sort((a, b) => Number(b.statistics?.viewCount || 0) - Number(a.statistics?.viewCount ||
      0));
    if (g('sort') === 'Newest') items.sort((a, b) => new Date(b.snippet.publishedAt) - new Date(a.snippet.publishedAt));
    return items.slice(0, +g('n')).map(({
      id,
      snippet,
      statistics
    }, i) => {
      let u = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id),
        str = (i + 1) + '. ' + snippet.title + ' · ' + snippet.channelTitle;
      link(u, str + ' ↗');
      return str + '\n' + (statistics?.viewCount || '—') + ' views · ' + u
    }).join('\n\n')
  }, 'Show videos', apiNote);
  social('tags', 'YouTube tags extractor', 'Tags', 'Extract published tags from a link, JSON or HTML.', '', key + pick(
    'Separator', 'sep', 'Commas|Lines|Hashtags'), async (s, g) => {
    let v = s.trim(),
      tags;
    if (v.startsWith('{')) {
      let j = JSON.parse(v);
      tags = j.items?.[0]?.snippet?.tags || j.snippet?.tags || j.tags || j.keywords || j.videoDetails?.keywords
    } else if (v.startsWith('<')) {
      let t = h('template');
      t.innerHTML = v;
      tags = t.content.querySelector('meta[name="keywords" i]')?.content?.split(',') || [...t.content.querySelectorAll(
        'meta[property="og:video:tag"]')].map(t => t.content)
    } else tags = (await youtube({
      id: videoID(s)
    }, g))[0]?.snippet?.tags;
    check(Array.isArray(tags) && tags.length, 'No published tags found.');
    let a = [...new Set(tags.map(t => String(t).trim()).filter(Boolean))];
    return g('sep') === 'Hashtags' ? a.map(t => '#' + t.replace(/\s+/g, '')).join(' ') : a.join(g('sep') === 'Lines' ?
      '\n' : ', ')
  }, 'Extract tags', apiNote);
  add('Social', 'slice', 'X image slicer', 'Grid2X2', 'Cut a post into numbered tiles.', num('Columns', 'cols', 2, 1, 8) + num(
    'Rows', 'rows', 2, 1, 8) + pick('Order', 'order', 'Left to right|Right to left') + format, async (s, g, {
    fs,
    out
  }) => {
    let cols = +g('cols'),
      rows = +g('rows');
    for (let f of fs) {
      let im = await loadImg(f),
        w = im.naturalWidth,
        h = im.naturalHeight;
      check(w >= cols && h >= rows, 'Choose fewer tiles.');
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < cols; k++) {
          let i = g('order') === 'Left to right' ? k : cols - 1 - k,
            x = Math.floor(w * i / cols),
            y = Math.floor(h * j / rows),
            a = Math.floor(w * (i + 1) / cols) - x,
            b = Math.floor(h * (j + 1) / rows) - y,
            c = canvas(a, b);
          c.getContext('2d').drawImage(im, x, y, a, b, 0, 0, a, b);
          await output(c, g, out, base(f) + '-' + P(j * cols + k + 1))
        }
    }
  }, IMG, 'Slice images');
  for (let insta of [true, false]) {
    let id = insta ? 'instagram' : 'tweet';
    social(id, insta ? 'Instagram post generator' : 'Tweet generator', insta ? 'ImagePlus' : 'MessageSquare',
      'Design a labeled post mockup for export.', 'A little more time to create.',
      field('Name', 'name', 'DoneKwik') + field('Username', 'handle', 'donekwik') + pick('Theme', 'theme', 'Light|Dark') +
      color('Accent', 'accent', '#7156de') + field('Date', 'date', 'Today') + num('Likes', 'likes', 120, 0, 1e9) + num(
        'Comments', 'comments', 8, 0, 1e9) +
      '<label>Profile photo<input type="file" name="avatar" accept="image/*"></label><label>Post image<input type="file" name="photo" accept="image/*"></label>' +
      format,
      async (s, g, {
        out
      }) => {
        let pic = async k => {
          let f = $('[name=' + k + ']', zone(id)).files[0];
          return f ? await loadImg(f) : null
        };
        let avatar = await pic('avatar'),
          photo = await pic('photo'),
          dark = g('theme') === 'Dark',
          ink = dark ? '#fafafa' : '#181822',
          soft = dark ? '#c2c1d0' : '#696977';
        await document.fonts.load('700 40px DM');
        let a = wrap('40px DM', s, 968);
        check(a.length < 70, 'Use under 70 lines.');
        let ih = insta ? 1040 : photo ? 540 : 0,
          c = canvas(1080, 345 + a.length * 55 + ih),
          x = c.getContext('2d');

        function cover(i, l, t, w, h) {
          let z = Math.max(w / i.naturalWidth, h / i.naturalHeight),
            a = w / z,
            b = h / z;
          x.drawImage(i, (i.naturalWidth - a) / 2, (i.naturalHeight - b) / 2, a, b, l, t, w, h)
        }
        x.fillStyle = dark ? '#16151c' : '#fff';
        x.fillRect(0, 0, c.width, c.height);
        x.save();
        x.beginPath();
        x.arc(97, 88, 50, 0, Math.PI * 2);
        x.clip();
        x.fillStyle = g('accent');
        x.fillRect(47, 38, 100, 100);
        if (avatar) cover(avatar, 47, 38, 100, 100);
        else {
          x.font = '700 48px DM';
          x.fillStyle = 'white';
          x.fillText(g('name').slice(0, 1), 80, 105)
        }
        x.restore();
        x.font = '700 39px DM';
        x.fillStyle = ink;
        x.fillText(g('name'), 172, 80, 600);
        x.font = '30px DM';
        x.fillStyle = soft;
        x.fillText('@' + g('handle').replace(/^@/, ''), 172, 122, 600);
        x.font = '700 24px DM';
        x.fillText('MOCKUP', 900, 93);
        let y = 166;

        function draw() {
          if (!ih) return;
          if (photo) cover(photo, 20, y, 1040, ih);
          else {
            let gr = x.createLinearGradient(20, y, 1060, y + ih);
            gr.addColorStop(0, g('accent'));
            gr.addColorStop(1, '#f7bfa3');
            x.fillStyle = gr;
            x.fillRect(20, y, 1040, ih);
            x.fillStyle = '#fff';
            x.font = '700 82px DM';
            x.fillText(g('name'), 84, y + ih / 2, 900)
          }
          y += ih + 16
        }
        if (insta) draw();
        x.fillStyle = ink;
        x.font = '40px DM';
        for (let l of a) {
          x.fillText(l, 54, y + 44);
          y += 55
        }
        if (!insta) draw();
        x.fillStyle = soft;
        x.font = '30px DM';
        x.fillText(g('date') + '   ·   ' + g('likes') + ' likes   ·   ' + g('comments') + ' comments', 54, c.height - 84,
        950);
        x.font = '700 22px DM';
        x.fillText((insta ? 'Instagram' : 'X') + ' post preview   /   Made with DoneKwik', 54, c.height - 34);
        await output(c, g, out, id + '-mockup')
      }, 'Create post')
  }
  const other = text('Other');
  other('qr', 'QR code generator', 'QrCode', 'Create custom QR codes in PNG or SVG.', 'https://www.socialmania99.com/', pick(
    'File type', 'type', 'PNG|SVG') + num('Width (px)', 'width', 1024, 128, 4096) + pick('Correction', 'ecc',
    'Medium|Low|Quartile|High') + num('Quiet zone', 'margin', 4, 4, 16) + color('Foreground', 'ink', '#19182a') + color(
    'Background', 'bg', '#ffffff'), async (s, g, {
    out
  }) => {
    let qr = new QR(-1, ({
        Medium: 0,
        Low: 1,
        Quartile: 3,
        High: 2
      })[g('ecc')]),
      b = utf(s);
    check(b.length <= 2953, 'Shorten the text.');
    check(g('ink') !== g('bg'), 'Choose contrasting colors.');
    qr.addData(binary(b));
    try {
      qr.make()
    } catch {
      throw Error('Shorten the input or choose a lower correction level.')
    }
    let n = qr.getModuleCount(),
      m = +g('margin'),
      size = n + 2 * m,
      w = +g('width'),
      z = Math.floor(w / size),
      offset = Math.floor((w - z * n) / 2),
      path = '',
      c = canvas(w, w),
      x = c.getContext('2d');
    x.fillStyle = g('bg');
    x.fillRect(0, 0, w, w);
    x.fillStyle = g('ink');
    if (g('type') === 'PNG') check(z >= 1, 'Increase image width.');
    for (let y = 0; y < n; y++)
      for (let i = 0; i < n; i++)
        if (qr.isDark(y, i)) {
          x.fillRect(offset + i * z, offset + y * z, z, z);
          path += 'M' + (i + m) + ' ' + (y + m) + 'h1v1h-1Z'
        }
    if (g('type') === 'SVG') out('code.svg', new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="' + w +
      '" height="' + w + '" viewBox="0 0 ' + size + ' ' + size +
      '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + g('bg') + '"/><path fill="' + g(
        'ink') + '" d="' + path + '"/></svg>'
    ], {
      type: 'image/svg+xml'
    }));
    else await output(c, g, out, 'code')
  }, 'Generate QR code');
  other('ip', 'Random IP generator', 'Network', 'Create sample IP addresses for documentation.', null, pick('Range', 'range',
    'Documentation IPv4|Private 10.x|Private 192.168.x|Documentation IPv6') + num('Addresses', 'n', 10, 1, 500), (_, g) => {
    let a = new Set();
    while (a.size < +g('n')) a.add(g('range') === 'Documentation IPv6' ? '2001:db8:' + Array.from({
      length: 6
    }, () => random(65536).toString(16)).join(':') : (g('range') === 'Private 10.x' ? '10.' + random(256) + '.' + random(
      256) : g('range') === 'Private 192.168.x' ? '192.168.' + random(256) : choose(['192.0.2', '198.51.100',
      '203.0.113'
    ])) + '.' + (random(254) + 1));
    return [...a].join('\n')
  }, 'Generate');
  add('Other', 'corrupt', 'Corrupt a file', 'FileWarning', 'Make a damaged copy for error handling tests.', pick('Method',
    'method', 'Truncate end|Zero bytes|Flip bits') + num('Affected %', 'percent', 5, 1, 100) + pick('Location (byte edits)',
    'location', 'Start|Middle|End'), async (_, g, {
    fs,
    out
  }) => {
    for (let f of fs) {
      check(f.size && f.size < 128e6, 'Select a non-empty file under 128 MB.');
      let d = new Uint8Array(await f.arrayBuffer()),
        n = Math.ceil(d.length * g('percent') / 100),
        start = g('location') === 'Start' ? 0 : g('location') === 'Middle' ? Math.floor((d.length - n) / 2) : d.length - n;
      if (g('method') === 'Zero bytes') d.fill(0, start, start + n);
      if (g('method') === 'Flip bits')
        for (let k = start; k < start + n; k++) d[k] ^= 255;
      out('DAMAGED-TEST-' + f.name + '.bin', new Blob([g('method') === 'Truncate end' ? d.subarray(0, d.length - n) : d], {
        type: 'application/octet-stream'
      }))
    }
  }, '*', 'Create test copies', 'Creates a clearly labeled .bin copy. The original file stays untouched.');
  add('Other', 'camera', 'Webcam test', 'Camera', 'Preview your camera, mirror it or save a frame.', pick('Camera', 'facing',
      'Front|Rear') + pick('Ideal width', 'size', '1280|640|1920|3840') + pick('Mirror', 'mirror', 'Yes|No') +
    '<video id="mirror" muted autoplay playsinline hidden class="full"></video>', async (_, g, {
      pane,
      out
    }) => {
      stopCamera();
      check(navigator.mediaDevices?.getUserMedia, 'Use HTTPS or localhost and allow camera access.');
      let v = $('#mirror'),
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: {
              ideal: g('facing') === 'Front' ? 'user' : 'environment'
            },
            width: {
              ideal: +g('size')
            }
          },
          audio: false
        });
      if (zone('camera').hidden) {
        stream.getTracks().forEach(t => t.stop());
        return
      }
      liveCamera = stream;
      v.srcObject = stream;
      v.hidden = false;
      v.style.transform = g('mirror') === 'Yes' ? 'scaleX(-1)' : '';
      try {
        await v.play()
      } catch (e) {
        stopCamera();
        throw e
      }
      let shot = h('button', 'ghost', 'Capture frame'),
        stop = h('button', 'ghost', 'Stop camera');
      stop.onclick = () => {
        stopCamera();
        pane.replaceChildren();
        $('.st', zone('camera')).textContent = 'Camera stopped.'
      };
      shot.onclick = async () => {
        let c = canvas(v.videoWidth, v.videoHeight),
          x = c.getContext('2d');
        if (v.style.transform) {
          x.translate(c.width, 0);
          x.scale(-1, 1)
        }
        x.drawImage(v, 0, 0);
        await output(c, g, out, 'webcam')
      };
      pane.append(h('p', 'mu', v.videoWidth + ' × ' + v.videoHeight + ' · No audio'), shot, stop);
    }, '', 'Start camera', 'Requires camera permission. The stream stops when you leave this tool.');
}
