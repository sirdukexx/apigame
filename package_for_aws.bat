@echo off
echo ==========================================
echo      Packaging for AWS Deployment
echo ==========================================

if exist "deploy_package.zip" del "deploy_package.zip"

powershell -command "Compress-Archive -Path server.js, database.js, package.json, ecosystem.config.js, README.md -DestinationPath deploy_package.zip"

echo.
echo [SUCCESS] Created 'deploy_package.zip'
echo.
echo You can now upload this file to your AWS server.
echo.
pause

