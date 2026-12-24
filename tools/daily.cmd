@echo off
rem Run by the scheduled task "PP6 Kacky Index daily update".
cd /d "%~dp0.."
set GIT_TERMINAL_PROMPT=0
set GCM_INTERACTIVE=never
echo Started %date% %time%> last-publish.log
node tools\publish.mjs >> last-publish.log 2>&1
exit /b %errorlevel%
