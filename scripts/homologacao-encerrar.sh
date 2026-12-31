#!/bin/zsh
set -euo pipefail
RAIZ="/Users/viniciusrodriguesalves/Documents/Projetos/professora-leticia"
HOMOLOG="/Users/viniciusrodriguesalves/Documents/Projetos/homologacao-inclusao"
cd "$RAIZ"

if [[ -f "$HOMOLOG/site-4204.pid" ]]; then
  pid="$(cat "$HOMOLOG/site-4204.pid")"
  if kill -0 "$pid" >/dev/null 2>&1; then
    kill "$pid" || true
  fi
  rm -f "$HOMOLOG/site-4204.pid"
fi

export SUPABASE_TELEMETRY_DISABLED=1
supabase stop

echo "Homologação local encerrada. A produção não foi alterada."
