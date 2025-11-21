@echo off
title Run API Tests
echo ==========================================
echo          Running API Tests
echo ==========================================

cd /d "%~dp0"

if not exist "node_modules" (
    echo [ERROR] Dependencies not found. Please run start_server.bat first.
    pause
    exit /b
)

node test_api.js

echo.
echo ==========================================
echo             Test Complete
echo ==========================================
pause

