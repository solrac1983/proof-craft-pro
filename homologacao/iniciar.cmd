@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo SmartTest - Homologacao local
echo Mantenha esta janela aberta. Use Ctrl+C para encerrar.
if not exist "node_modules\tinbase\package.json" (
  call npm.cmd ci --ignore-scripts --no-audit --no-fund
  if errorlevel 1 goto falhou
)
if not exist "runtime\site\index.html" (
  node build.mjs
  if errorlevel 1 goto falhou
)
if /i "%~1"=="--check" (
  node server.mjs --check
  exit /b
)
node server.mjs --open
if not errorlevel 1 exit /b 0
:falhou
echo Verifique a mensagem acima e se outra janela ja esta executando o servidor.
pause
exit /b 1
