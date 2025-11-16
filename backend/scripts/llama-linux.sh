#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.."; pwd)"

# Carrega .env se existir
if [ -f "$ROOT/.env" ]; then
  set -a
  source "$ROOT/.env"
  set +a
fi

# Defaults
AI_CHAT_BASE_URL="${AI_CHAT_BASE_URL:-http://127.0.0.1:8081}"
AI_EMBED_BASE_URL="${AI_EMBED_BASE_URL:-http://127.0.0.1:8082}"
AI_CHAT_MODEL="${AI_CHAT_MODEL:-$ROOT/models/llama-3.1-8b-instruct-q4_k_m.gguf}"
AI_EMBED_MODEL="${AI_EMBED_MODEL:-$ROOT/models/nomic-embed-text-v1.5.f16.gguf}"
AI_CTX_SIZE="${AI_CTX_SIZE:-4096}"

CHAT_HOST="$(echo "$AI_CHAT_BASE_URL"  | sed -E 's#https?://([^:/]+).*#\1#')"
CHAT_PORT="$(echo "$AI_CHAT_BASE_URL"  | sed -E 's#.*:([0-9]+).*#\1#')"
EMBED_HOST="$(echo "$AI_EMBED_BASE_URL" | sed -E 's#https?://([^:/]+).*#\1#' )"
EMBED_PORT="$(echo "$AI_EMBED_BASE_URL" | sed -E 's#.*:([0-9]+).*#\1#' )"

# Caminho do binário após CMake
SERVER_BIN="$ROOT/llama.cpp/build/bin/llama-server"

build_llama() {
  if [ ! -d "$ROOT/llama.cpp" ]; then
    echo "[i] Clonando llama.cpp..."
    git -C "$ROOT" clone https://github.com/ggml-org/llama.cpp
  fi

  echo "[i] Compilando com CMake (BLAS ligado se disponivel)..."
  cmake -S "$ROOT/llama.cpp" -B "$ROOT/llama.cpp/build" -DGGML_BLAS=ON -DGGML_BLAS_VENDOR=OpenBLAS
  cmake --build "$ROOT/llama.cpp/build" -j
}

# Compila se necessário
if [ ! -x "$SERVER_BIN" ]; then
  build_llama
fi

echo "[i] Iniciando servidor CHAT em $AI_CHAT_BASE_URL ..."
"$SERVER_BIN" \
  --model "$AI_CHAT_MODEL" \
  --host "$CHAT_HOST" \
  --port "$CHAT_PORT" \
  --ctx-size "$AI_CTX_SIZE" \
  2>&1 | sed 's/^/[chat] /' &

CHAT_PID=$!

# Se quiser apenas um servidor, comente o bloco abaixo
echo "[i] Iniciando servidor EMBED em $AI_EMBED_BASE_URL ..."
"$SERVER_BIN" \
  --model "$AI_EMBED_MODEL" \
  --host "$EMBED_HOST" \
  --port "$EMBED_PORT" \
  --ctx-size 1024 \
  --embeddings \
  2>&1 | sed 's/^/[embed] /' &

EMBED_PID=$!

trap "echo; echo '[i] Finalizando...'; kill $CHAT_PID $EMBED_PID 2>/dev/null || true" INT TERM
wait


# Para rodar:
#cd ~/Downloads/Trabalho/backend
#chmod +x scripts/llama-linux.sh
#./scripts/llama-linux.sh

