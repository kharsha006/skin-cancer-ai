@echo off
REM Skin Cancer AI - Setup Script
REM This script installs all dependencies needed for the project

echo.
echo ========================================
echo   Skin Cancer AI - Setup
echo ========================================
echo.
echo This script will install all required dependencies.
echo This may take 5-10 minutes on first run.
echo.

echo [1/2] Installing Python dependencies...
echo.
pip install -r requirements.txt

if errorlevel 1 (
    echo.
    echo ERROR: Failed to install Python packages
    echo Try running: pip install -r requirements.txt
    pause
    exit /b 1
)

echo.
echo [2/2] Installing Node.js dependencies...
echo.
npm install

if errorlevel 1 (
    echo.
    echo ERROR: Failed to install Node packages
    echo Try running: npm install
    pause
    exit /b 1
)

echo.
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Open a terminal and run: start-backend.bat
echo 2. Open another terminal and run: start-frontend.bat
echo 3. Open http://localhost:3000 in your browser
echo.
echo Enjoy the Skin Cancer AI detector!
echo.
pause
