#!/bin/zsh
set -euo pipefail
RAIZ="/Users/viniciusrodriguesalves/Documents/Projetos/professora-leticia"
HOMOLOG="/Users/viniciusrodriguesalves/Documents/Projetos/homologacao-inclusao"
cd "$RAIZ"

if ! docker info >/dev/null 2>&1; then
  open -a Docker
  for i in {1..60}; do
    docker info >/dev/null 2>&1 && break
    sleep 2
  done
fi
docker info >/dev/null

export SUPABASE_TELEMETRY_DISABLED=1
supabase start

mkdir -p "$HOMOLOG/evidencias"
if [[ ! -f "$HOMOLOG/site/js/supabase-config.js" ]]; then
  node scripts/homologacao-ambiente.mjs
fi

if lsof -nP -iTCP:4204 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "site de homologação já está em http://127.0.0.1:4204"
else
  nohup python3 -m http.server 4204 --bind 127.0.0.1 --directory "$HOMOLOG/site" >"$HOMOLOG/evidencias/site-4204.log" 2>&1 &
  echo $! >"$HOMOLOG/site-4204.pid"
  echo "site de homologação em http://127.0.0.1:4204"
fi

echo "API local: http://127.0.0.1:54321"
echo "Studio local: http://127.0.0.1:54323"
echo "E-mail local: http://127.0.0.1:54324"
