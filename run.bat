@echo off
cd /d "%~dp0"
echo Wish Studio: http://localhost:5173
start "" http://localhost:5173
python server.py
