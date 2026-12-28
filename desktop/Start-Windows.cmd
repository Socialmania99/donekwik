@echo off
setlocal
cd /d "%USERPROFILE%"
where py >nul 2>nul
if errorlevel 1 goto python
py -3 "%~dp0DoneKwik.py"
if errorlevel 1 goto fail
exit /b 0
:python
where python >nul 2>nul
if errorlevel 1 goto fail
python "%~dp0DoneKwik.py"
if errorlevel 1 goto fail
exit /b 0
:fail
echo DoneKwik needs Python 3.10 or later with Tk. See README.md and Setup-Windows.cmd.
pause
exit /b 1
