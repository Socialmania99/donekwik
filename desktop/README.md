# DoneKwik v1.0.0 desktop downloader

The optional desktop app runs on this computer. It has no listening port, accounts or relay. It contacts the sources you select when you start a job. Only save media you have permission to download from that provider.

## Windows

1. Extract the ZIP into its own folder. Review the included scripts.
2. For first-time setup, double-click **Setup-Windows.cmd**. Confirm only if you want WinGet to install the missing tools. If you manage software yourself, install [Python 3.12 with Tk](https://www.python.org/downloads/), [yt-dlp](https://github.com/yt-dlp/yt-dlp/wiki/Installation), [FFmpeg with ffprobe](https://ffmpeg.org/download.html) and [Deno](https://deno.com/). Make the commands available on PATH.
3. Double-click **Start-Windows.cmd**. Check the activity panel for missing dependencies. If a launcher is blocked, use your approved Python environment to open DoneKwik.py.

## macOS and Linux

Use Python 3.10 or newer with Tk, FFmpeg with ffprobe, Deno, and the current official yt-dlp executable. On macOS with Homebrew, use `brew install python python-tk yt-dlp ffmpeg deno`. On Linux install the corresponding packages, including python3-tk, and follow the yt-dlp installation instructions above. To use a Python virtual environment for yt-dlp, install `python3 -m pip install -U "yt-dlp[default]"` inside it. Run `python3 DoneKwik.py` from the extracted folder.

## Download

- Paste one video link, confirm permission and press **Find formats**. Choose a track or keep Automatic. A video-only selection requests a matching audio track when one is available. Then choose **Download**. Availability depends on the provider and device. Unknown resolutions may exceed a selected quality limit.
- Paste up to 25 HTTPS links of the same type for a batch. For any ordinary files or authorized signed links, select **Direct file**. This downloads original bytes without a browser memory limit. Direct file mode works without media dependencies. Only open files you trust.
- For video pages and clear on-demand HLS or DASH links, use **Best video + audio** or **MP4 if available**. For an audio file, choose MP3, WAV or M4A. Use Automatic when changing the output. Captions require a published or automatic track. Enter a language code such as en, hi or mr.
- **Open folder** shows your results. The default destination is Downloads/DoneKwik. Choose a different folder if a file already exists. Allow temporary working space for merging and converting.
- A ZIP generated for a particular public post includes **links.json**. The file pre-fills the link and settings. No job starts until you confirm permission and click a button. Delete links.json to clear it. Keep personalized ZIPs private.

## Access and troubleshooting

For account-only files, sign in to the provider in your regular browser. Use its own export button or a permitted direct file link with the DoneKwik browser companion. This app never requests passwords, cookies or login tokens. A signed file URL may itself be sensitive. Only use it locally and avoid sharing logs. A provider can require authentication, reject requests or change formats. No support for DRM, paid access circumvention or protected streams. Use the official download option for restricted content.

Keep yt-dlp and its dependencies up to date. For a WinGet install, use `winget upgrade --source winget --id yt-dlp.yt-dlp -e`. On a missing format error, try **Find formats** again or return to **Automatic**. If no video is available, try the provider's export feature. For a site with a dedicated Download link, use that actual file address in Direct file.

The helper is distributed as readable Python source. No third-party binaries are included.
