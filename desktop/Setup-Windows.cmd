@echo off
setlocal
if not exist "%~dp0Start-Windows.cmd" (
  echo Extract all files in the Desktop ZIP before running setup.
  pause
  exit /b 1
)
call "%~dp0Start-Windows.cmd" --setup
exit /b %errorlevel%
