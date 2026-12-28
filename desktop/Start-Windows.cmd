@echo off
setlocal
cd /d "%USERPROFILE%" || exit /b 1
title DoneKwik v1.0.0
set "OPTION="
if /i "%~1"=="--setup" set "OPTION=--setup"
if not exist "%~dp0ToolSetup.py" goto incomplete
if not exist "%~dp0DoneKwik.py" goto incomplete
set "CHECK=import sys, tkinter; sys.exit(sys.version_info[:2] < (3,10))"
py -3 -c "%CHECK%" >nul 2>nul
if not errorlevel 1 goto launcher
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -c "%CHECK%" >nul 2>nul
if not errorlevel 1 goto local
python -c "%CHECK%" >nul 2>nul
if not errorlevel 1 goto python
if not defined OPTION goto setup
where winget >nul 2>nul || goto manual
echo DoneKwik needs Python 3.10 or newer with Tk.
choice /M "Install Python 3.12 for your account using WinGet"
if not "%ERRORLEVEL%"=="1" exit /b 1
winget install --source winget --id Python.Python.3.12 --scope user -e
if errorlevel 1 goto manual
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -c "%CHECK%" >nul 2>nul
if not errorlevel 1 goto local
goto manual
:launcher
py -3 "%~dp0DoneKwik.py" %OPTION%
goto result
:local
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" "%~dp0DoneKwik.py" %OPTION%
goto result
:python
python "%~dp0DoneKwik.py" %OPTION%
:result
if not errorlevel 1 exit /b 0
echo DoneKwik stopped. Check the error above and the included README.md.
pause
exit /b 1
:incomplete
echo Extract ALL files from the latest DoneKwik Desktop ZIP into a new folder first.
pause
exit /b 1
:setup
echo Run Setup-Windows.cmd to install Python with Tk and check media tools.
pause
exit /b 1
:manual
echo Install Python 3.12 with Tcl/Tk from https://www.python.org/downloads/windows/
echo Then double-click Setup-Windows.cmd again. See README.md for help.
pause
exit /b 1
