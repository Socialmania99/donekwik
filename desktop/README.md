# DoneKwik v1.0.0 desktop downloader

The optional desktop app runs on this computer. It has no listening port, accounts or relay. It contacts the sources you select when you start a job. Only save media you have permission to download from that provider.

## Windows

1. Extract **all five files** to a fresh folder. Close older copies of DoneKwik. A personalized ZIP also has a sixth file, links.json.
2. Double-click **Setup-Windows.cmd**. If Python 3.10+ with Tk is missing, the script offers to install Python 3.12 via WinGet. If needed, get [Python with Tcl/Tk](https://www.python.org/downloads/windows/) manually and run setup again.
3. On Windows 10/11 x64, check the proposed downloads and click **Yes**. Wait for **All four tools are ready**. If you already have the new app open, choose **Repair tools** to do the same check. Use **Start-Windows.cmd** for subsequent launches.
4. Click **Find formats** again and use **Automatic** for the best available video and sound. You do not need to restart Windows after the in-app repair.

**How repair works.** DoneKwik looks in its own tools folder, common WinGet locations and PATH. It runs version checks and offers missing or broken tools. It also offers an update for older yt-dlp, a Python yt-dlp installation without its JavaScript components, or Deno 1. The downloads are [FFmpeg 9.1 Essentials with ffprobe](https://github.com/GyanD/codexffmpeg/releases/tag/9.1), [Deno 2.9.10](https://github.com/denoland/deno/releases/tag/v2.9.10) and [yt-dlp 2026.12.12](https://github.com/yt-dlp/yt-dlp/releases/tag/2026.12.12). With only FFmpeg, ffprobe and Deno missing, allow about 156 MiB of downloads and 1 GB of free space. Each download is checked against its expected length and SHA-256 before any executable is started. No media links are submitted during repair.

The verified executables go in %LOCALAPPDATA%\DoneKwik\tools\bin for this Windows account. System PATH and other software installations are unchanged. To uninstall these copies, close DoneKwik and delete that tools folder. If a download is blocked, use the official releases above and put the extracted executable files in that folder. Confirm all four with **Repair tools**. On other architectures install native tools on PATH and follow the instructions below. Use only trusted software sources.

**Limited mode.** Without FFmpeg or ffprobe, Automatic, MP4 and the resolution presets try a single combined file with sound. This may limit quality. If the provider only offers separate audio and video, repair the tools first. Converting audio or SRT subtitles also requires both FFmpeg tools. Deno is important for YouTube. Direct file downloads do not need any of these dependencies.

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

Keep yt-dlp and its dependencies up to date. To update a local copy, replace it with the current official executable from the project above. For a WinGet install, use `winget upgrade --source winget --id yt-dlp.yt-dlp -e`. On a missing format error, try **Find formats** again or return to **Automatic**. If no video is available, try the provider's export feature. For a site with a dedicated Download link, use that actual file address in Direct file.

The helper is distributed as readable Python source. No third-party binaries are included.
