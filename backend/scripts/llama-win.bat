@echo off
setlocal

REM Caminho raiz (pasta 'backend')
pushd %~dp0\..
set ROOT=%CD%

REM Carrega .env se existir (simplificado: edite as vars abaixo se precisar)
set AI_CHAT_BASE_URL=http://127.0.0.1:8081
set AI_EMBED_BASE_URL=http://127.0.0.1:8082
set AI_CHAT_MODEL=%ROOT%\models\llama-3.1-8b-instruct-q4_k_m.gguf
set AI_EMBED_MODEL=%ROOT%\models\nomic-embed-text-v1.5.f16.gguf
set AI_CTX_SIZE=4096

for /f "tokens=1-2 delims=:" %%a in ("%AI_CHAT_BASE_URL%") do set CHAT_URL=%%b
for /f "tokens=1-2 delims=:" %%a in ("%AI_EMBED_BASE_URL%") do set EMBED_URL=%%b

for /f "tokens=1 delims=/" %%h in ("%CHAT_URL%") do set CHAT_HOST=%%h
for /f "tokens=2 delims=:" %%p in ("%AI_CHAT_BASE_URL%") do set CHAT_PORT=%%p

for /f "tokens=1 delims=/" %%h in ("%EMBED_URL%") do set EMBED_HOST=%%h
for /f "tokens=2 delims=:" %%p in ("%AI_EMBED_BASE_URL%") do set EMBED_PORT=%%p

REM Verifica binário
if not exist "%ROOT%\llama.cpp\llama-server.exe" (
  echo [i] Baixe/compile o llama.cpp (Windows). Sugestao:
  echo     - Instale Visual Studio Build Tools + CMake
  echo     - git clone https://github.com/ggerganov/llama.cpp
  echo     - cmake -S llama.cpp -B llama.cpp\build
  echo     - cmake --build llama.cpp\build --config Release
  echo     - copie build\bin\Release\llama-server.exe para llama.cpp\
  pause
  exit /b 1
)

start "chat" "%ROOT%\llama.cpp\llama-server.exe" --model "%AI_CHAT_MODEL%" --host "%CHAT_HOST%" --port %CHAT_PORT% --ctx-size %AI_CTX_SIZE% --api
start "embed" "%ROOT%\llama.cpp\llama-server.exe" --model "%AI_EMBED_MODEL%" --host "%EMBED_HOST%" --port %EMBED_PORT% --ctx-size 1024 --api

echo [i] Servidores iniciados. Pressione qualquer tecla para sair...
pause >nul
endlocal
