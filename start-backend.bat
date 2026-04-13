@echo off
REM Skin Cancer AI - Start Backend Server
REM This script starts the FastAPI backend on port 8000

echo.
echo ========================================
echo   Skin Cancer AI - Backend Server
echo ========================================
echo.
echo Starting FastAPI backend on http://localhost:8000
echo Press Ctrl+C to stop the server
echo.
echo API Documentation: http://localhost:8000/docs
echo.

python backend/app.py

pause
