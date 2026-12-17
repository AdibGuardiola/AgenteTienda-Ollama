@echo off
REM Doble clic aqui para arrancar todo
cd /d "%~dp0"
start "Tienda (no cerrar)" cmd /k node tienda.mjs
timeout /t 2 /nobreak >nul
start "" http://localhost:8080
start "Agente de la tienda" cmd /k node agente.mjs
