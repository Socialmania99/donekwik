# DoneKwik Downloader v1.0.0

This optional desktop extension sends HTTPS file links to the Chrome or Edge download manager. The website runs independently. No tokens, password, proxy or background server are needed.

## Try it

1. Extract the companion ZIP. If using the full project, locate the `companion` folder.
2. Go to the browser’s Extensions management page. Enable Developer mode, select **Load unpacked**, then choose the folder containing `manifest.json`.
3. Pin DoneKwik. Paste an HTTPS link to a file you can save, then select **Save file**. Keep **Ask where to save** enabled to choose the destination.
4. Alternatively, open a page with a published video, picture or download link. Select **Find files on this page** and choose the item to save. Or right-click a direct link or media element and choose **Save file with DoneKwik…**.
5. Check your browser’s download manager for progress, warnings and interruptions. Remove the extension from the same Extensions page to uninstall it.

## YouTube links

Paste a YouTube watch or share link, then press **Open video options**. On a YouTube video page, **Find files on this page** also offers this option. The right-click action on a YouTube link opens these same controls. This opens DoneKwik on www.socialmania99.com and passes only the video ID in the URL fragment. Choose an authorized desktop download, a browser recording when available, a thumbnail, or a Studio export. The companion itself handles direct links through the browser download manager.

## Permissions and limits

- Downloads starts native transfers and checks progress for the ID just requested. Normal browser protections and source access rules apply. Chrome can include cookies for the destination. Avoid untrusted files.
- Context menus adds a save command. Active tab and scripting read standard links and media elements only on the active page after a user action. The extension has no persistent host permissions, telemetry, request listener or server.
- This extension handles direct files. It cannot turn a protected or login-only player into an accessible file. A source can redirect to a preview, error page or sign-in form. Verify the file type after saving. The website handles readable, unencrypted, on-demand HLS playlists.
- The included unit checks used simulated extension APIs. Native installation, site-specific access and browser save dialogs require testing on a desktop browser.
