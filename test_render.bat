@echo off
cd /d "%~dp0"
rem Usage: test_render.bat [startFrame endFrame]   e.g.  test_render.bat 1250 1340  (digging scene)
set A=%1
set B=%2
if "%A%"=="" set A=0
if "%B%"=="" set B=89
call npm install
call npm rebuild esbuild >nul 2>&1
if not exist out mkdir out
call npx remotion render src/index.jsx Story out\test.mp4 --gl=angle --concurrency=3 --frames=%A%-%B%
echo Test done: out\test.mp4 (frames %A% to %B%, no sound)
pause
