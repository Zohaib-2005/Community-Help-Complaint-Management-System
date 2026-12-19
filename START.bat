@echo off
title Community Help - Start Application
cd /d "%~dp0"
color 0B
echo.
echo  ================================================
echo       COMMUNITY HELP - COMPLAINT PORTAL
echo  ================================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Please install the LTS version from https://nodejs.org/
  echo Then double-click START.bat again.
  pause
  exit /b 1
)
if not exist ".env" (
  echo .env file is missing. Please restore it from the project ZIP.
  pause
  exit /b 1
)
echo Checking project packages...
if not exist "node_modules" (
  echo First-time setup: installing required packages...
  call npm install
  if errorlevel 1 (
    echo.
    echo Package installation failed. Check your internet connection.
    pause
    exit /b 1
  )
)
echo.
echo Starting Community Help...
echo Keep this window open while using the website.
echo Website: http://localhost:3000
echo.
start "" http://localhost:3000
call npm start
pause
