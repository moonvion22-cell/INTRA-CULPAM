@echo off
title INTRA CULPAM - Demo Jugable
echo Iniciando servidor local de INTRA CULPAM en http://localhost:4173 ...
powershell -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
