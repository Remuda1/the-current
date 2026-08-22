@echo off
setlocal
set "SITE_DIR=%~dp0"
set "PYTHON_EXE=C:\Users\toto\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if not exist "%PYTHON_EXE%" set "PYTHON_EXE=python"
start "The Current local server" /min "%PYTHON_EXE%" "%SITE_DIR%server.py"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4173/index.html"
endlocal
