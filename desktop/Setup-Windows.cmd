@echo off
setlocal
cd /d "%USERPROFILE%"
echo DoneKwik v1.0.0 - optional desktop setup
echo This uses Microsoft WinGet to install Python 3.12 with Tk, yt-dlp, FFmpeg
echo and Deno if missing. You can also install these tools yourself.
where winget >nul 2>nul || goto manual
choice /M "Install the missing tools now"
if not "%ERRORLEVEL%"=="1" exit /b 1
py -3 -c "import sys, tkinter; sys.exit(sys.version_info[:2] < (3,10))" >nul 2>nul
if not errorlevel 1 goto engine
python -c "import sys, tkinter; sys.exit(sys.version_info[:2] < (3,10))" >nul 2>nul
if not errorlevel 1 goto engine
winget install --source winget --id Python.Python.3.12 -e
if errorlevel 1 goto manual
:engine
where yt-dlp >nul 2>nul
if not errorlevel 1 goto media
winget install --source winget --id yt-dlp.yt-dlp -e
if errorlevel 1 goto manual
:media
where ffmpeg >nul 2>nul
if errorlevel 1 goto ffmpeg
where ffprobe >nul 2>nul
if not errorlevel 1 goto deno
:ffmpeg
winget install --source winget --id Gyan.FFmpeg -e
if errorlevel 1 goto manual
:deno
where deno >nul 2>nul
if not errorlevel 1 goto done
winget install --source winget --id DenoLand.Deno -e
if errorlevel 1 goto manual
:done
echo Close this window, then double click Start-Windows.cmd in the extracted folder.
echo Check the activity log to verify installed tools. Restart Windows if PATH needs refreshing.
pause
exit /b 0
:manual
echo WinGet was unavailable or a package did not install. See README.md for the individual installers.
pause
exit /b 1
