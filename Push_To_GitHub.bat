@echo off
title Push Updates to GitHub - Java OOPs Practice Arena
echo ========================================================
echo   Pushing updates to GitHub Repository
echo   https://github.com/kishan-777/Java-OOPs-Practice-Arena
echo ========================================================
echo.

git status
echo.
echo Staging changes...
git add .

set /p commit_msg="Enter commit message (press Enter for default): "
if "%commit_msg%"=="" set commit_msg="Update Java OOPS Practice Arena questions and features"

git commit -m "%commit_msg%"
echo.
echo Pushing to GitHub...
git push origin main
echo.
echo ========================================================
echo   Successfully synced with GitHub!
echo ========================================================
pause
