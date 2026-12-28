# DoneKwik v1.0.0 third-party components

The website includes local copies of the following browser components. See [the bundled notices](assets/NOTICES.txt) and the license headers within each file. The project license covers DoneKwik’s own code. Third-party components retain their respective licenses.

| Component | Purpose | License or source |
|---|---|---|
| JSZip 3.10.1 | ZIP, XLSX, ODS and DOCX packages | MIT or GPL-3.0 |
| pdf-lib 1.17.1 | PDF editing, merging and creation | MIT |
| marked 4.3.0 | Markdown rendering | MIT |
| PDF.js 6.2.108 | PDF to images and text, with a compatibility prelude added to the worker | Apache-2.0 |
| heic2any 0.0.4 | HEIC decoding, with the worker separated for local hosting | [heic2any](https://github.com/alexcorvi/heic2any), MIT, includes libheif under LGPL |
| lamejs 1.2.1 | MP3 encoding | [lamejs](https://github.com/zhuker/lamejs), LGPL |
| QPDF, WebAssembly build | PDF rewriting and authenticated opening | [QPDF](https://github.com/qpdf/qpdf), Apache-2.0, [WebAssembly build](https://github.com/zonuexe/qpdf-wasm) |
| @pdfsmaller/pdf-encrypt 1.2.0 | PDF password protection | [PDFSmaller](https://github.com/smither777/pdf-encrypt), MIT |
| CryptoJS 4.2.0 | Digests and DES interoperability | MIT |
| JS Beautifier 1.15.1 | JS, CSS and HTML formatting | MIT |
| Kruti Dev Unicode converter | Hindi conversion, with BharatType mappings | MIT, see assets/krutidev.js |
| Kazuhiko Arase QR code library | QR module generation, bundled from qrcode-terminal | MIT |
| Lucide | Vector icons | ISC, with MIT notices for Feather |
| DM Sans, Fraunces and Caveat | Locally served typography | SIL Open Font License 1.1 |

The browser bundles in `vendor` and `assets` are served as separate, replaceable files. Rebuild the site after replacing a component. Source projects for the other core libraries include [JSZip](https://github.com/Stuk/jszip), [pdf-lib](https://github.com/Hopding/pdf-lib), [marked](https://github.com/markedjs/marked), [PDF.js](https://github.com/mozilla/pdf.js), [CryptoJS](https://github.com/brix/crypto-js) and [JS Beautifier](https://github.com/beautifier/js-beautify).

The sample video and caption file are original DoneKwik fixtures. The clip contains a synthetic test tone. FFmpeg and ffprobe are used in development for generating and inspecting test media. The browser application requires neither. Playwright, jsQR and the HEIC test image are separate development inputs.

