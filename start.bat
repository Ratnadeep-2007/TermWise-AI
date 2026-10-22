@echo off
setlocal
cd /d "%~dp0"
title TermWise AI

echo ============================================
echo  TermWise AI - starting local workspace
echo  http://127.0.0.1:8000
echo ============================================
echo.

REM ---- 1. Find Python 3.12+ ----
set "PY="
where python3.13 >nul 2>nul && set "PY=python3.13"
if not defined PY ( where py >nul 2>nul && set "PY=py -3" )
if not defined PY ( where python >nul 2>nul && set "PY=python" )
if not defined PY (
  echo [ERROR] Python not found. Install Python 3.12+ from https://www.python.org/downloads/
  echo         Tick "Add python.exe to PATH" during install, then run start.bat again.
  pause
  exit /b 1
)

REM ---- 2. Create virtual environment (first run only) ----
if not exist ".venv\Scripts\python.exe" (
  echo [setup] Creating .venv ...
  %PY% -m venv .venv
  if errorlevel 1 (
    echo [ERROR] Could not create .venv. Check your Python installation.
    pause
    exit /b 1
  )
)
set "VPY=.venv\Scripts\python.exe"

REM ---- 3. Install backend dependencies (first run / when missing) ----
"%VPY%" -c "import fastapi, uvicorn, pdfplumber, docx" >nul 2>nul
if errorlevel 1 (
  echo [setup] Installing backend dependencies ...
  "%VPY%" -m pip install -r backend\requirements.txt
  if errorlevel 1 (
    echo [ERROR] Backend dependency install failed. Check your internet connection.
    pause
    exit /b 1
  )
)

REM ---- 4. Build frontend (first run / when dist missing) ----
if not exist "frontend\dist\index.html" (
  where npm >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Node.js/npm not found. Install Node 22.12+ from https://nodejs.org/
    echo         Then run start.bat again. ^(Backend-only alternative: see README "Run locally".^)
    pause
    exit /b 1
  )
  echo [setup] Installing frontend dependencies ...
  pushd frontend
  call npm ci
  if errorlevel 1 ( popd & echo [ERROR] npm ci failed. & pause & exit /b 1 )
  echo [setup] Building frontend ...
  call npm run build
  if errorlevel 1 ( popd & echo [ERROR] Frontend build failed. & pause & exit /b 1 )
  popd
)

REM ---- 5. Optional AI: load .env if present ----
set "ENVARG="
if exist ".env" (
  "%VPY%" -c "import dotenv" >nul 2>nul
  if errorlevel 1 "%VPY%" -m pip install python-dotenv >nul
  set "ENVARG=--env-file .env"
  echo [info] Found .env - AI settings will be loaded from it.
) else (
  echo [info] No .env found - running with local rule-based extraction ^(no AI key needed^).
)

REM ---- 6. Fail clearly if port 8000 is already in use ----
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue) { exit 1 }"
if errorlevel 1 (
  echo [ERROR] Port 8000 is already in use - TermWise may already be running.
  echo         Open http://127.0.0.1:8000 in your browser, or close the other
  echo         server window ^(Ctrl+C^) first, then run start.bat again.
  pause
  exit /b 1
)

REM ---- 7. Open browser shortly after server starts ----
start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://127.0.0.1:8000"

echo.
echo Server running. Press Ctrl+C in this window to stop.
echo.
"%VPY%" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 %ENVARG%

echo.
echo Server stopped.
pause
endlocal
