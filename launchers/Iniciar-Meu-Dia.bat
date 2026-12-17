@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PORT=8123
if not exist index.html (
  echo Coloque este arquivo na mesma pasta do index.html
  pause
  exit /b 1
)
echo Meu Dia rodando em http://localhost:%PORT%/index.html
echo Deixe esta janela aberta enquanto usa o app. Feche-a para encerrar.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%/index.html"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1" -Port %PORT%
pause
