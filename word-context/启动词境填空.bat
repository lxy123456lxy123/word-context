@echo off
cd /d "%~dp0"
start /b "" cmd /c "ping 127.0.0.1 -n 3 >nul & start "" http://localhost:8765"
python server.py
pause
