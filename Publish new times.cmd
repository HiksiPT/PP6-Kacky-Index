@echo off
cd /d "%~dp0"
node tools\publish.mjs %*
echo.
pause
