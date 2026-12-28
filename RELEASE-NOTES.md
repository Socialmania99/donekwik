# DoneKwik v1.0.0

**28 December 2026** · Browser-only build for Socialmania99/donekwik

The [catalog](tests/catalog.md) lists 113 tools and presets across nine categories. Both ZIPs include the same ready-to-host website. No application server, download proxy, command-line downloader or externally hosted script is required. See the [README](README.md) for setup, file limits and example workflows.

## What changed

- Get a direct video at original quality, or select a browser-supported format and adjust dimensions, playback speed, quality, sound and clip boundaries. Try the included three-second clip or timed caption file.
- Drop a media export ZIP into Video, Audio, Subtitles or Thumbnail, select one file, then save or process it. Other entries remain compressed. Results can be sent to compatible tools.
- Discover published media tracks on readable pages, choose public files from Wikimedia Commons or the Internet Archive and select the quality of a compatible on-demand HLS playlist.
- Save original direct links to disk in supporting browsers. Buffered downloads show progress, support cancellation and check for empty files, disguised errors and incomplete segments.
- Export MP3 or WAV, take a video still, convert SRT and WebVTT, shift captions and pack a direct file into a ZIP. YouTube thumbnail requests fall back to smaller images when a larger one is missing.
- Search the catalog, save favorites, share a tool link, switch themes and reopen the cached app offline. Browser storage holds preferences and recent result metadata. Save working files before closing the tab.

## Reference review

The [Allinone.tools grayscale converter](https://allinone.tools/images/black-white-img) identifies HTML5 Canvas as the technology it uses to process images. Its [About page](https://allinone.tools/about) describes local processing. Its [privacy policy](https://allinone.tools/privacy) also discusses uploads for server processing. These pages do not establish the exact framework or processing path for every utility.

The [published catalog](https://allinone.tools/tools) lists social utilities including YouTube thumbnails, tags and trending videos. The [thumbnail tool](https://allinone.tools/social-media/thumbnail-grabber) retrieves poster images. I found no general full-video downloader in the catalog. The [trending page](https://allinone.tools/social-media/youtube-trending-videos) displayed an empty result or quota message during review. Live provider behavior can change.

DoneKwik uses HTML, CSS and JavaScript with Canvas, MediaRecorder, Web Audio, Fetch streams, Web Workers, WebAssembly, browser storage and a service worker. It ships browser libraries with the site. Local actions run on the device. Searches and source lookups contact providers directly. A remote host controls whether a browser can read its files under [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS). A watch page URL alone does not establish permission or provide readable media bytes. For your own YouTube uploads, [download from Studio](https://support.google.com/youtube/answer/56100?hl=en) and choose the exported file.

## Scope and substitutions

| Requested feature | Delivered behavior |
|---|---|
| Video links | Direct files, published tracks on accessible pages and compatible unencrypted on-demand HLS. Live, protected and login-only sources are unsupported. |
| Social media lookups | Network and provider permissions apply. YouTube charts and tags support a user-supplied API key or saved data. |
| MD5 and SHA decrypt | One-way digest generation and expected-value comparison. Hash reversal and password recovery are unavailable. |
| Gemini watermark remover | Image cleanup strips original metadata and trims edges. Invisible SynthID removal is unavailable. |
| Password-protected PDF | Opening a protected document requires its current password. |
| Credit card generator | Sandbox examples for interface testing. |
| Tweet and Instagram generators | Downloadable designs with a visible mockup label. |

## Verification

| Report | Passed | Failed | Skipped |
|---|---:|---:|---:|
| [Static site](tests/audit-static-report.md) | 176 | 0 | 3 |
| [Catalog and exports](tests/expanded-report.md) | 115 | 0 | 0 |
| [Browser downloads](tests/downloads-report.md) | 37 | 0 | 0 |

The 328 passing checks overlap across suites. Chromium opened every entry at 390 and 1440 CSS pixels. The browser checks included offline reload, processing a cached clip, HEIC decoding, independent QR scanning and password-protected PDF exports. The static suite skipped HEIC, which the expanded suite covered, AVIF encoding unavailable in the tested browser, and visual review of Devanagari letter shapes.

The downloader suite compares original media byte for byte and inspects exports with ffprobe, Pillow and ZIP readers. It exercises a browser filesystem handle for disk writes and a simulated chooser. A separate manual Chrome check saved the bundled WebM from the preview. External services use simulated responses in the automated tests. The checks do not certify every provider, device, browser or live GitHub Pages deployment.
