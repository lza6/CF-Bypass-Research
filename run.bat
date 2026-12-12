@echo off
REM CF-Bypass-Research launcher (Windows cmd; forwards to run.ps1).
REM Usage: run.bat <command> -- run `run.bat help` for the full list; examples:
REM   doctor | smoke | verify | test | go | ui | realcalls | e2e | accept | start | stop
REM Keep this file ASCII-only and CRLF: cmd.exe mis-parses UTF-8 comments under
REM legacy code pages (LF-only batches also break on labels/goto/multiline blocks).
setlocal
set "SCRIPT=%~dp0run.ps1"
powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" %*
exit /b %ERRORLEVEL%
