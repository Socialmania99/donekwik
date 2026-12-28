<p align="center"><img src="assets/logo-wordmark-light.svg" alt="DoneKwik" width="280"></p>

# DoneKwik v1.0.0

Find a tool with **Ctrl K** or **⌘ K**, or drop files on the homepage to see compatible tools. Star a tool to save it to Favorites. Select a result to pass it to another tool or save a batch as a ZIP. Each tool has a shareable link.

The [catalog](tests/catalog.md) lists 114 entries across nine categories. It includes 96 new tools and presets alongside the original eleven workspaces and seven downloader and search modes. Related presets reuse the same conversion engine.

## Which ZIP to use

Visit [DoneKwik apps](https://www.socialmania99.com/donekwik/#apps) for standalone desktop and browser companion downloads and installation instructions. These two ZIPs are generated from bundled source and exclude your links.

| Package | Contents | Where it goes |
|---|---|---|
| GitHub Pages | A ready-built `docs/` folder with local assets and libraries | Repository root for deployments from the branch’s `/docs` folder |
| Full Project | The same `docs/` folder, source, desktop downloader, optional browser companion, tests, reports and GitHub Actions workflows | Repository root for development, release builds or deployment through Actions |

Both packages contain the same website and can generate the desktop and browser ZIPs locally. Extract one package. Keep the existing repository history, custom domain settings and any existing `CNAME` file. Neither ZIP contains a Git history or a private environment file.

## Universal downloader

Use the **Universal downloader** shortcut on the home page or open `#download-any`. To test it immediately, select **Try 3 samples**, confirm permission, select **Get files**, then **Save all as ZIP**. To use your own links, paste up to 25 HTTPS links, one per line. The search box also accepts a URL followed by Enter. Imported text files must contain one URL per line.

- Review the destination host for each item. GitHub file pages, Dropbox file shares and Google Drive file pages have direct-link handling. Access restrictions still apply. The app shows the original share page as well.
- Choose **Find published files** to look for file links on a readable page. Use **Save HTML source** when you intentionally want the page markup. Pick a media tab for conversion, frame extraction or captions.
- Use **Get files** to prepare downloads. Save individual results, pass them to another tool, or use **Save all as ZIP**. Retry unresolved links without discarding earlier successes. Successful results also appear in Results. Remove a result there or reload to release its contents.
- For links the host will serve to a browser but not to website JavaScript, right-click **Original link** and choose **Save link as** where available. Large files can use the direct-to-disk action on compatible browsers. The [optional Chrome and Edge companion](companion/README.md) offers browser-managed downloads and a page picker. The browser extension is distributed separately and inside this full project.

## Desktop download and private files

For video pages, paste the link into **Video**. Supported YouTube, Instagram, TikTok, Facebook, X, Vimeo, Reddit and Dailymotion post addresses offer **Get desktop app with this link**. This packages the recognized post URL and output options on this device. More providers can be tried in the desktop app itself. See the [setup guide](desktop/README.md).

1. Extract the desktop ZIP. On Windows x64 run **Setup-Windows.cmd** once and approve the verified downloads. Use **Start-Windows.cmd** for later launches. **Repair tools** can recover missing FFmpeg, ffprobe, Deno or yt-dlp without restarting. Combined video files with sound can work with yt-dlp alone. On macOS or Linux use Python with Tk as described in the guide.
2. Paste an authorized video URL if the form is empty, confirm permission and choose **Find formats**. Select a format or keep Automatic. Choose **Download**. Use **Open folder** to see saved files.
3. For multiple video pages, open **Universal → Desktop download**. Set a preset and optionally include up to 25 links. Included URLs are saved as plain text inside the ZIP. Keep private links private. For other file types use **Direct file**.
4. For an account-only file, log in at the original site using your regular Chrome or Edge profile and use the site's export control or [browser companion](companion/README.md) on the permitted download link. Chrome may include the destination's session cookies. The app never asks you to export cookies or provide credentials. Some sites require a particular request or reject cross-site downloads.

The desktop app invokes yt-dlp and FFmpeg locally. It never runs a server. Format listing, direct public download, caption availability and quality depend on the host. The app cannot authorize private videos or defeat content protection. You can also record an authorized tab in compatible desktop browsers using the browser's sharing permission. This gives a real-time WebM capture. Screen and window shares are rejected. Return to the DoneKwik tab and use **Stop & preview**, then **Save**. Ending or cancelling sharing releases the tracks.

## Preview without publishing

From the extracted folder, run the following command, then visit [localhost](http://localhost:8080/). On Windows, `py` can replace `python3`.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Serve the site over localhost or HTTPS. Opening the HTML as a file can prevent web workers, modules, the camera and offline caching from working.

## GitHub Pages

1. Check **Settings → Pages** in [Socialmania99/donekwik](https://github.com/Socialmania99/donekwik).
2. For **Deploy from a branch**, put the extracted `docs/` at the repository root. Verify the path is `docs/index.html` and include `docs/.nojekyll`, `docs/assets/` and `docs/vendor/`. Use the publishing branch and the **/docs** folder. This repository uses branch publishing. Leave the alternative Pages workflow idle while this setting is active.
3. For **GitHub Actions**, use the full project. The workflow under `.github/workflows/pages.yml` rebuilds from source on manual dispatch. Switch the Pages source to GitHub Actions before running that workflow. Set the optional Actions variable `CONTACT` to your public contact address before building.
4. Check the homepage, a direct link such as `#t-merge`, an export and offline reload on the deployed origin. The project supports a subdirectory such as `/donekwik/`.

## What changed

| Category | Examples |
|---|---|
| Image | Pixel crop with preview, color palette, batch conversions, target-size compression, invert, black and white, Base64 and SVG exports |
| PDF | Merge in order, split by range, metadata, optimization, password protection, numbered pages, watermarks, rotation and text extraction |
| Audio & video | Convert, trim, fade, change playback speed, export frames, shift and scale subtitles, search open-license collections |
| Social media | Labeled post mockups, image tiles, YouTube thumbnails, charts and tags, LINE stickers |
| Text & lists | Hindi Unicode and Kruti Dev 010, handwriting, reading emphasis, Indian and international numbers, lists and test data |
| Web | Syntax formatting, JSON tree view, XML, color codes, slugs, identifiers and editable policy drafts |
| Encryption | Password-based AES-GCM messages, legacy DES compatibility, Base64, URL and HTML encoding, file checksums and text hashes |
| Files | Select spreadsheet sheets and cell types, add document headings, change archive compression, save accessible files and ZIP contents locally |
| Other | QR codes in PNG and SVG, camera mirror and snapshots, random IP examples and damaged copies for testing |

## Local data and limits

- Files selected for conversion are processed in the browser. Download results before closing or reloading the tab. History keeps recent filenames, sizes, tools and timestamps on this device. Clear History on shared devices. Settings and favorites also use local storage.
- The app caches local tools after the first successful load where service workers and storage are available. External media, search and API requests still need a connection.
- Browser codecs and memory determine available formats and practical file size. Video conversion can take the duration of the clip. AVIF input and output are detected separately. PNG/JPG to SVG supports a single-color silhouette or an embedded original. Image cleanup trims edges and strips source metadata. It does not remove invisible SynthID.
- Word conversion omits embedded pictures. Spreadsheet conversion focuses on values. Check advanced formulas, formatting and dates. Use installed fonts for Hindi and Marathi. Proofread Kruti Dev conversions, especially unusual conjuncts.
- Use the current PDF password to unlock a file. Protect PDF adds AES-256 encryption. Store passwords separately. PDF to text requires selectable text. MHTML uses a simplified print preview with embedded images and the browser’s **Save as PDF** option. Dynamic content and complex layouts may change.
- MD5 and SHA tools generate and compare one-way digests. There is no hash reversal or password recovery. DES is included for legacy data only. Test card examples use sandbox numbers. Social post images carry a mockup label. Review template drafts for your own business before publication.
- Webcam requires permission. Choose Stop when finished. The damaged-file tool changes a copy in memory and leaves the source intact.

## Try video, audio and subtitle tools

1. Open **Video downloader** or append `#download-video` to the site URL. Click **Try a sample** to load a three-second WebM clip with a quiet tone.
2. Confirm you have permission to save it. Keep **Original quality** and choose **Get video**. Preview the result and click **Save**.
3. For an edit, choose a supported video output. Set start and end times, height, sound, speed or quality. Choose **Convert video**. Keep the tab active while it records.
4. Choose **Audio** to create an MP3 or WAV, **Thumbnail** to take a still image, or **Subtitles** to try the sample captions. The **Direct file** tab can save the original or make a ZIP.

For an account export, open Video, Audio, Thumbnail or Subtitles. Drop a complete, unencrypted ZIP onto the file box. Choose the main action, then select the desired file inside the ZIP. DoneKwik lists compatible media and extracts just the selected entry. Use smaller archives with up to 3,000 matching entries. Links inside an account export are ignored.

## What works online

| Input | What to expect |
|---|---|
| HTTPS file link | The browser reads from the original host. The host must allow access from the site origin using CORS. Links requiring a signed-in session may fail. There is no proxy. |
| HTML page | For a readable page, DoneKwik looks for published audio, video, poster and caption links. Pick a source to continue. Embedded player scripts do not run. |
| Internet Archive item or Wikimedia Commons file page | Choose a published file from the provider’s metadata. File access can differ from access to the metadata. |
| M3U8 link | Use **Video → Original quality**. Choose a variant if prompted. The browser assembles a complete, continuous, unencrypted on-demand playlist of up to 2,500 parts. Fragmented MP4 stays MP4. MPEG-TS stays TS. All required segments must be readable. Separate audio tracks are not remixed. |
| YouTube and other social media | Use Desktop download for supported public posts, Thumbnail for YouTube posters, or the provider’s own export for your uploads. Compatible desktop browsers can record an authorized tab. Live streams, encrypted playlists and DRM are unsupported. |
| YouTube charts and tags | Supply your own YouTube Data API key for a live lookup, or use saved JSON. Tags also accept saved page HTML. Live lookups send the query and key to Google. Keep keys out of static files. |
| LINE and open-license search | Public provider access is required. Review the license on the source page. Providers can set quotas or restrict downloads. |

The downloader uses up to 512 MiB of input per in-memory operation. Decoding and encoding can need much more working memory. Smaller devices may run out earlier. **Save original to disk** uses the browser’s file picker to stream large direct video and file links where supported. Streaming skips edits and does not place a copy in Results. Remote content and searches require internet access. Local files stay in the browser.

## Development and testing

The browser uses local JavaScript, CSS, fonts, workers and WebAssembly. Static hosting is sufficient. The ready-built site contains all runtime dependencies. Node.js 18 or newer runs the build scripts. Python 3 serves the development preview. The supplied browser bundles allow the build to run without a package install.

```sh
npm run check
npm run vendor
npm run build:pages
npm start
```

With the localhost preview running, a second terminal can run the checks below. See [.github/workflows/audit.yml](.github/workflows/audit.yml) for Python and Chromium setup. Tests use FFmpeg and ffprobe to generate synthetic files and verify outputs. Set HEIC_TEST to the path of a HEIC fixture and JSQR to a local jsQR module path to include both optional expanded checks.

```sh
node tests/companion.mjs
python3 tests/apps.py http://127.0.0.1:8080/
python3 tests/universal.py http://127.0.0.1:8080/
python3 tests/options.py http://127.0.0.1:8080/
python3 tests/downloads.py http://127.0.0.1:8080/
python3 tests/player.py http://127.0.0.1:8080/
python3 tests/expanded.py http://127.0.0.1:8080/
python3 tests/audit.py --static http://127.0.0.1:8080/
```

Run `python3 tests/repair.py` to check the recovery logic with simulated downloads. The [Windows workflow](.github/workflows/windows.yml) starts with yt-dlp only, exercises the Tk repair dialog, downloads verified upstream binaries to a temporary folder and then runs the local test suite. It runs on Windows x64 and needs Internet access to GitHub Releases.

The desktop integration test needs yt-dlp and FFmpeg on your PATH. Run `python3 tests/desktop.py` for the generated local fixtures. For the optional upgrade test, run `python3 tests/update.py /path/to/previous/docs` with a previous 113 or 114-entry build. It starts a temporary static fixture locally.

The [release notes](RELEASE-NOTES.md) explain the test coverage and reference review. For distribution terms, see [LICENSE](LICENSE) and [third-party notices](THIRD_PARTY.md).
