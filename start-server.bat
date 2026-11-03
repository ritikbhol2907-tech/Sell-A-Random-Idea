@echo off
echo ============================================
echo  Sell Your Stupid Idea - API Server
echo ============================================
echo.
echo Starting server on http://localhost:3000
echo Database: srai.db (SQLite)
echo.
echo Press Ctrl+C to stop
echo.

cd /d "%~dp0"
call npm start
