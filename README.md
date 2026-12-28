<p align="center"><img src="assets/logo-wordmark-light.svg" alt="DoneKwik" width="280"></p>

# DoneKwik v1.0.0

Find a tool with **Ctrl K** or **⌘ K**, or drop files on the homepage to see compatible tools. Star a tool to save it to Favorites. Select a result to pass it to another tool or save a batch as a ZIP. Each tool has a shareable link.

The [catalog](tests/catalog.md) lists 113 entries across nine categories. It includes 96 new tools and presets alongside the original eleven workspaces and six downloader and search modes. Related presets reuse the same conversion engine.

## Which ZIP to use

| Package | Contents | Where it goes |
|---|---|---|
| GitHub Pages | A ready-built `docs/` folder with local assets and libraries | Repository root for deployments from the branch’s `/docs` folder |
| Full Project | The same `docs/` folder, source, optional server, tests, reports and two workflows | Repository root for development, release builds or deployment through Actions |

Both packages contain the same website. Extract one package. Keep the existing repository history, custom domain settings and any existing `CNAME` file. Neither ZIP contains a Git history or a private environment file.

## Preview without publishing

From the extracted folder, run the following command, then visit [localhost](http://localhost:8080/). On Windows, `py` can replace `python3`.

```sh
python3 -m http.server 8080 --directory docs
```

Serve the site over localhost or HTTPS. Opening the HTML as a file can prevent web workers, modules, the camera and offline caching from working.

## GitHub Pages

1. Check **Settings → Pages** in [Socialmania99/donekwik](https://github.com/Socialmania99/donekwik).
2. For **Deploy from a branch**, put the extracted `docs/` at the repository root. Verify the path is `docs/index.html` and include `docs/.nojekyll`, `docs/assets/` and `docs/vendor/`. Use the publishing branch and the **/docs** folder. Keep the Pages workflow disabled when using this method.
3. For **GitHub Actions**, use the full project. The workflow under `.github/workflows/pages.yml` rebuilds from source on pushes to `main` and on manual dispatch. Review that workflow before merging, as a push can update the live site. Set the optional Actions variable `CONTACT` to your public contact address before building.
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
| Files | Select spreadsheet sheets and cell types, add document headings, change archive compression, download public files with the server |
| Other | QR codes in PNG and SVG, camera mirror and snapshots, random IP examples and damaged copies for testing |

## Local data and limits

- Files selected for conversion are processed in the browser. Download results before closing or reloading the tab. History keeps recent filenames, sizes, tools and timestamps on this device. Clear History on shared devices. Settings, favorites and the optional server URL also use local storage.
- The app caches local tools after the first successful load where service workers and storage are available. External media, search and API requests still need a connection.
- Browser codecs and memory determine available formats and practical file size. Video conversion can take the duration of the clip. AVIF input and output are detected separately. PNG/JPG to SVG supports a single-color silhouette or an embedded original. Image cleanup trims edges and strips source metadata. It does not remove invisible SynthID.
- Word conversion omits embedded pictures. Spreadsheet conversion focuses on values. Check advanced formulas, formatting and dates. Use installed fonts for Hindi and Marathi. Proofread Kruti Dev conversions, especially unusual conjuncts.
- Use the current PDF password to unlock a file. Protect PDF adds AES-256 encryption. Store passwords separately. PDF to text requires selectable text. MHTML uses a simplified print preview with embedded images and the browser’s **Save as PDF** option. Dynamic content and complex layouts may change.
- MD5 and SHA tools generate and compare one-way digests. There is no hash reversal or password recovery. DES is included for legacy data only. Test card examples use sandbox numbers. Social post images carry a mockup label. Review template drafts for your own business before publication.
- Webcam requires permission. Choose Stop when finished. The damaged-file tool changes a copy in memory and leaves the source intact.

## Connected tools

| Feature | Requirement |
|---|---|
| YouTube charts and tag lookup | Supply your own YouTube Data API key at runtime, or paste saved JSON. Tags also accept saved page HTML with metadata. The browser sends live queries to Google. Keep keys out of static files. |
| YouTube thumbnails and LINE | Public, accessible media and an internet connection. Provider restrictions can require opening a source link. |
| Open-license search | Browser or server access to the selected provider. Check usage rights on the source page. |
| Platform downloads | GitHub Pages can show a command for local use. One-click downloads need a connected server with yt-dlp and FFmpeg. Platform access is off by default. |
| Direct file proxy | A running DoneKwik server and a supported public URL. |

Use only material you have permission to handle. Avoid exposing an unrestricted download server publicly.

## Source and optional server

Use Node.js 22 or newer for development. From the full project, `npm start` prepares local browser libraries and starts [the app](http://localhost:3000/). The included browser bundles allow this step without fetching packages. For the downloader install yt-dlp and FFmpeg separately on PATH, or review the Dockerfile and use Docker Compose with a private `.env` based on `.env.example`.

Use environment variables when starting Node directly. Configure `HOST=127.0.0.1` for local-only access, `PORT` for the listener, `CONTACT` for requests and `CORS_ORIGIN` for your exact Pages origin without a path. For example, the default GitHub Pages origin for this repository is `https://socialmania99.github.io`. Use your custom origin if applicable. Set `ALLOW_PLATFORMS=1` only for authorized downloads. Keep `ALLOW_PRIVATE` unset. The server also supports job, size, stream and duration limits. In the website’s downloader, enter the server URL and choose **Connect**. Use HTTPS for a remote server.

Edit `index.html` for the original tool engine, `assets/extra.js` for new tools, `assets/ui.js` for routing and catalog behavior, and `assets/studio.css` for styling. To refresh from installed dependencies use `npm install`. Build scripts also use the supplied bundles when a package is absent. Run these from the project root after editing.

```sh
npm run check
npm run vendor
npm run build:pages
```

Check the build reports six bundled libraries. Update the cache version in `sw.js` when changing cached files for a future release. The source HTML includes CDN fallbacks. Publish the generated `docs/` build to use the included local libraries.

## Verification

See the [Pages](tests/audit-static-report.md), [server](tests/audit-report.md) and [expanded](tests/expanded-report.md) reports. Counts overlap. Checks use Chromium, generated fixtures, local service responses and a simulated camera. Live providers and physical devices need separate verification.

For the browser suites use Python 3, FFmpeg with ffprobe, Node, and the packages listed in `.github/workflows/audit.yml`. Use Pillow with AVIF support, pypdf with AES support, and install Playwright Chromium. With the preview running on port 8080, run the following commands from a second terminal.

```sh
python3 tests/audit.py --static http://localhost:8080/
python3 tests/audit.py
python3 tests/expanded.py http://localhost:8080/
```

The expanded suite optionally accepts `HEIC_TEST` pointing to a sample HEIC file and `JSQR` pointing to the absolute path of the jsQR CommonJS bundle. Both checks ran for this release. These third-party test inputs are excluded from the release files.

See [third-party components](THIRD_PARTY.md) and the [project license](LICENSE).

