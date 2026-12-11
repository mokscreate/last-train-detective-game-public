@echo off
chcp 65001 >nul
cd /d "%~dp0"
python npc_bridge.py
pause
