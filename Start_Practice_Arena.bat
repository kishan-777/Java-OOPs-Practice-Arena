@echo off
title Java OOPs Practice Arena Launcher
color 0A
echo ========================================================
echo          JAVA OOPS PRACTICE ARENA LAUNCHER
echo ========================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Node.js is not installed or not in PATH!
    echo Please install Node.js from https://nodejs.org/ to run the arena.
    echo.
    pause
    exit /b
)

where javac >nul 2>nul
if %errorlevel% neq 0 (
    color 0E
    echo [WARNING] Java JDK (javac) was not found in PATH!
    echo Code execution might require Java JDK installed from https://adoptium.net/
    echo.
)

if not exist node_modules (
    echo [INFO] Installing required packages (first time only, please wait)...
    call npm install
    echo.
)

echo [1/3] Starting Java Compiler Backend Server (Port 3001)...
start "Java Backend Server" cmd /k "node server.js"
timeout /t 2 /nobreak > nul

echo [2/3] Starting Web Arena Server (Port 5173)...
start "Vite Web Server" cmd /k "npx vite --host"
timeout /t 3 /nobreak > nul

echo [3/3] Opening Arena in Web Browser...
start "" "http://localhost:5173/"

echo.
echo ========================================================
echo   Practice Arena Launched Successfully!
echo   Keep the 2 backend terminal windows open while practicing.
echo ========================================================
echo.
pause
