# DoneKwik v1.0.0

**28 December 2026** · Prepared for Socialmania99/donekwik

This release packages the browser application and the optional download service separately from any live deployment. The [catalog](tests/catalog.md) provides a direct link fragment for each tool or preset. See the [README](README.md) for local preview, GitHub Pages and optional service configuration.

## Highlights

- A responsive homepage with light and dark appearances, keyword and link search, category filters, grid and list views, and a direct link for each tool.
- Favorites, local history, a results view and file handoff between compatible tools. The guides in the footer walk through photo compression, PDF assembly and QR creation.
- File handling includes batch conversions, a crop preview, target-size compression, page ranges, PDF passwords, selected-sheet export, duplicate filenames in archives and subtitle retiming.
- New browser workflows include QR creation, social image slicing, post design, Hindi typing conversion, list cleanup, live camera preview and a JSON tree viewer.
- Six local dependency bundles plus fonts, icons, artwork, workers and supporting libraries. The optional server can run separately from the static website.

## Comparing the requested screenshots

| Reference | Delivered behavior |
|---|---|
| MD5 and SHA decrypt cards | The corresponding digest tools compare an expected hash with a calculated value. They do not recover the original text. |
| Gemini watermark remover | Image cleanup removes original metadata and can trim edges. Invisible SynthID removal is unavailable. |
| Password-protected PDF | Unlock requires the current password. Test a copy before distributing the exported file. |
| Credit card generator | Sandbox examples for interface testing only. |
| Tweet and Instagram generators | Downloadable designs with a visible mockup label. |
| Online social and media tools | Network availability, API quotas, access permissions and optional server configuration can affect results. |
| Company footer | Guides, release highlights, help, terms, privacy, disclaimer, supported sites, a GitHub issues link and a link to Socialmania99. |

## Verification scope

| Report | Passed | Failed | Skipped |
|---|---:|---:|---:|
| [GitHub Pages build](tests/audit-static-report.md) | 177 | 0 | 3 |
| [Local server build](tests/audit-report.md) | 258 | 0 | 5 |
| [Expanded catalog and exports](tests/expanded-report.md) | 115 | 0 | 0 |

The reports overlap. Browser checks covered every catalog entry at 390 and 1440 CSS pixels. The expanded suite decoded a HEIC sample, read a QR code containing Hindi text with an independent decoder, verified custom PDF exports and rejected incorrect PDF and AES passwords. A separate check opened the extracted static ZIP and tested theme switching, saved favorites, keyboard search, QR output, results and guide links.

The core suites skipped AVIF output on this Chromium build, visual confirmation of Devanagari glyphs and HEIC input. HEIC was covered separately in the expanded suite. The server suite also skipped live provider searches and actual yt-dlp downloads. Local fixtures, mocked CDN responses, saved metadata, a simulated webcam and a downloader test double were used where applicable. This release has not been tested on a live GitHub Pages deployment.

