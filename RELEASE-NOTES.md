# DoneKwik v1.0.0

**28 December 2026** · Static website and optional desktop downloader for Socialmania99/donekwik

The [catalog](tests/catalog.md) lists 114 tools and presets across nine categories. Both ZIPs include the same ready-to-host website. The website requires no application server or download relay. Its optional desktop workflow uses local installations of yt-dlp, FFmpeg and Deno. See the [README](README.md) for setup, file limits and example workflows.

## What changed

- Open [Apps](https://www.socialmania99.com/donekwik/#apps) in the navigation bar to download the desktop app or browser companion. Each has a setup guide. The standalone packages contain no saved links.

- Paste a YouTube video, Short, share or embed URL in Video to choose a desktop download, record an authorized tab, use the provider’s export or get a thumbnail. The old action rejected watch URLs before a download could start.
- The downloadable Python app lists available source formats and supports file batches, separate video and audio tracks, MP3, WAV, M4A, captions and posters. Windows x64 setup and **Repair tools** check for missing media tools and offer verified per-user downloads with confirmation. Without FFmpeg, video presets try a combined stream with sound. Direct file downloads remain independent of media tools. The helper uses no background server.
- Universal can package a batch of up to 25 links for the local app. This is opt-in because signed file URLs can grant access. The browser companion uses the normal browser download manager for permitted account files and routes YouTube links to the new controls.

- The new Universal downloader accepts up to 25 public file URLs and keeps successful results when other links fail. Choose an individual save or a ZIP with duplicate names preserved. It recognizes share links, validates partial responses, supports extensionless downloads and exposes source links for browser-managed saving.
- Pasted homepage links open Universal or the appropriate player controls. All nine categories, including Other, have new 3D artwork. Each card and tool header pairs that category illustration with a symbol for the action. Artwork is bundled locally.
- The static build adds content keys to local scripts and styles, preventing stale assets from breaking the first visit after a deployment. The software version stays at v1.0.0.
- The optional [browser companion](companion/README.md) offers a native save menu, link entry and a picker for published files on the active tab.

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
| Video links | Direct files, public formats through the desktop app, published tracks on readable pages and compatible unencrypted on-demand HLS. Live, protected and login-only sources are unsupported. |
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
| [Browser downloads](tests/downloads-report.md) | 36 | 0 | 0 |
| [Universal downloads](tests/universal-report.md) | 34 | 0 | 0 |
| [Advanced options](tests/options-report.md) | 238 | 0 | 0 |
| [Returning visitors](tests/update-report.md) | 7 | 0 | 0 |
| [Player links and packages](tests/player-report.md) | 50 | 0 | 0 |

The 656 passing website checks overlap across suites. Chromium opened every entry at 390 and 1440 CSS pixels. The advanced suite tried non-default selections individually with suitable inputs. It checked execution and output types. Combinations and visual correctness are not exhaustively verified. The static suite skipped HEIC, later verified in the expanded suite, AVIF encoding unavailable in the test browser and visual review of Devanagari letter shapes.

The download checks use synthetic media and simulated provider responses for reproducibility. The test suite compares original files byte for byte and reads exports with ffprobe, Pillow and ZIP readers. The browser also processed the three local samples while offline after upgrading a profile with the previous service worker installed.

In separate Chrome tests, the preview resolved the public [DoneKwik README](https://github.com/Socialmania99/donekwik/blob/main/README.md) and saved it. Both Universal and Video saved the 554 KB [MDN flower WebM](https://developer.mozilla.org/shared-assets/videos/flower.webm). The preview also exported all three bundled files together as a ZIP. Share link mapping for Drive and Dropbox was checked using fixtures. Provider credentials, availability, all combinations of options and a public GitHub Pages deployment remain outside these tests.

The optional extension passed [15 simulated API and logic checks](tests/companion-report.md), counted separately. The available headless test browser did not start its extension worker. Installation and native dialogs on desktop Chrome and Edge remain unverified.

The [desktop engine](tests/desktop-report.md) passed 26 checks with local media using real yt-dlp, including the fallback with FFmpeg and ffprobe hidden. Seven additional [repair tests](tests/repair.py) cover installation, rejection of damaged files, discovery, interruption and partial failure. The browser recording test used a simulated tab and checked saved streams with ffprobe. The [Windows x64 run](https://github.com/Socialmania99/donekwik/actions/runs/52304400443) started with only yt-dlp visible to DoneKwik, opened the Tk setup window, accepted the repair prompt in the test and installed FFmpeg, ffprobe and Deno from their verified releases. All four version checks and all 26 engine checks passed. The runner already had Python with Tk. The WinGet Python bootstrap, visual layout, live provider links and private accounts remain unverified.
