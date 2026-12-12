@echo off
REM CF-Bypass-Research launcher (Windows cmd; forwards to run.ps1)
REM Usage: run.bat test | go | verify | doctor | smoke | bench | start | stop
REM Keep this file ASCII-only and CRLF: cmd.exe mis-parses UTF-8 comments under
REM legacy code pages, and LF-only batches break on quoted arguments.
setlocal
set "SCRIPT=%~dp0run.ps1"
powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" %*
exit /b %ERRORLEVEL%
