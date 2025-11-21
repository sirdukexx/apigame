@echo off
title Game Slot API Server
echo ==========================================
echo      Starting Game Slot API Server
echo ==========================================

cd /d "%~dp0"

if not exist "node_modules" (
    echo [INFO] First time setup: Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies. Please check Node.js installation.
        pause
        exit /b
    )
)

echo [INFO] Starting server...
echo [INFO] Server will be available at http://localhost:3000
echo.
node server.js

pause

