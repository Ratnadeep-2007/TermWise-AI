@echo off
setlocal
cd /d "%~dp0"
title TermWise AI
set "PORT=8000"
if defined TERMWISE_PORT set "PORT=%TERMWISE_PORT%"

echo ============================================
echo  TermWise AI - starting local workspace
echo  http://127.0.0.1:%PORT%
echo ============================================
echo.

if defined TERMWISE_PYTHON (
  set "VPY=%TERMWISE_PYTHON%"
  goto check_backend
)

REM ---- 1. Find Python 3.11+ ----
set "PY="
where python >nul 2>nul && set "PY=python"
if defined PY ( %PY% -c "import sys; sys.exit(0 if sys.version_info >= (3,11) else 1)" >nul 2>nul )
if errorlevel 1 set "PY="
if not defined PY ( where py >nul 2>nul && set "PY=py -3" )
if not defined PY (
  echo [ERROR] Python not found. Install Python 3.11+ from https://www.python.org/downloads/
  echo         Tick "Add python.exe to PATH" during install, then run start.bat again.
  pause
  exit /b 1
)

REM ---- 2. Reuse a working environment; a moved/stale venv gets a fresh fallback ----
set "VENV=.venv"
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -c "import sys; sys.exit(0 if sys.version_info >= (3,11) else 1)" >nul 2>nul
  if errorlevel 1 set "VENV=.venv-local"
)
if not exist "%VENV%\Scripts\python.exe" (
  echo [setup] Creating %VENV% ...
  %PY% -m venv "%VENV%"
  if errorlevel 1 (
    echo [ERROR] Could not create .venv. Check your Python installation.
    pause
    exit /b 1
  )
)
set "VPY=%VENV%\Scripts\python.exe"

REM ---- 3. Install backend dependencies (first run / when missing) ----
:check_backend
"%VPY%" -c "import fastapi, uvicorn, pdfplumber, docx, httpx, multipart" >nul 2>nul
if errorlevel 1 (
  echo [setup] Installing backend dependencies ...
  "%VPY%" -m pip install -r backend\requirements.txt
  if errorlevel 1 (
    echo [ERROR] Backend dependency install failed. Check your internet connection.
    pause
    exit /b 1
  )
)

REM ---- 4. Always build current source so old dist files cannot mask changes ----
(
  where npm >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Node.js/npm not found. Install Node 22.12+ from https://nodejs.org/
    echo         Then run start.bat again. ^(Backend-only alternative: see README "Run locally".^)
    pause
    exit /b 1
  )
  pushd frontend
  if not exist "node_modules\.bin\vite.cmd" (
    echo [setup] Installing frontend dependencies ...
    call npm ci
    if errorlevel 1 ( popd & echo [ERROR] npm ci failed. & pause & exit /b 1 )
  )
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

REM ---- 6. Validate the configured port and check for an existing server ----
"%VPY%" -c "import sys; p=int(sys.argv[1]); sys.exit(0 if 1024 <= p <= 65535 else 1)" "%PORT%" >nul 2>nul
if errorlevel 1 (
  echo [ERROR] TERMWISE_PORT must be a number between 1024 and 65535.
  pause
  exit /b 1
)
"%VPY%" -c "import socket,sys; s=socket.socket(); s.settimeout(1); busy=s.connect_ex(('127.0.0.1',int(sys.argv[1]))) == 0; s.close(); sys.exit(1 if busy else 0)" "%PORT%"
if errorlevel 1 (
  echo [ERROR] Port %PORT% is already in use - TermWise may already be running.
  echo         Open http://127.0.0.1:%PORT% in your browser, or close the other
  echo         server window ^(Ctrl+C^) first, then run start.bat again.
  pause
  exit /b 1
)

REM ---- 7. Open browser shortly after server starts ----
if /I not "%~1"=="--no-browser" start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://127.0.0.1:%PORT%"

echo.
echo Server running. Press Ctrl+C in this window to stop.
echo.
"%VPY%" -m uvicorn backend.app.main:app --host 127.0.0.1 --port "%PORT%" %ENVARG%

echo.
echo Server stopped.
pause
endlocal
