@echo off
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Instale o Node.js 22 ou mais novo: https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules\electron" (
  echo Instalando. Na primeira vez pode levar alguns minutos.
  call npm install
  if errorlevel 1 (
    echo A instalacao falhou. Veja a mensagem acima.
    pause
    exit /b 1
  )
)

call npm start
if errorlevel 1 pause
