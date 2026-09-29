@echo off
title Java OOPS & LeetCode Practice Arena
echo ========================================================
echo   Java OOPS Practice Arena - Launcher
echo ========================================================
echo.

:: Check for Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b
)

:: Check for Java JDK
where javac >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] Java JDK (javac) was not found in your PATH!
    echo You need Java JDK installed to compile and run code in the arena.
    echo Download JDK from: https://adoptium.net/
    echo.
)

:: Check if node_modules exists
if not exist node_modules (
    echo [INFO] Installing required packages (first time only)...
    npm install
)

echo [INFO] Starting Backend and Frontend servers...
echo Frontend: http://localhost:5173
echo.
npm start
pause
