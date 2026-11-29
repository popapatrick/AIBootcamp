#!/usr/bin/env bash
# Pornește demo-ul local (API + UI Plan B) cu o singură comandă. macOS și Linux. Fără cheie API, fără tunel.
# Folosire: bash scripts/demo_local.sh        (PORT=8020 bash scripts/demo_local.sh pentru alt port)
set -e
cd "$(dirname "$0")/.."
PORT="${PORT:-8000}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Eroare: python3 nu este instalat. Instalează Python 3.10 sau mai nou." >&2; exit 1
fi
if ! python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)'; then
  echo "Eroare: ai $(python3 -V 2>&1); e nevoie de Python >= 3.10." >&2; exit 1
fi

if [ ! -x .venv/bin/python ]; then
  echo ">> Creez mediul virtual .venv ..."
  python3 -m venv .venv
fi
if ! .venv/bin/python -c 'import fastapi, uvicorn, yaml, jsonschema, pydantic' >/dev/null 2>&1; then
  echo ">> Instalez dependențele din requirements.txt (o singură dată) ..."
  .venv/bin/python -m pip install --quiet --upgrade pip
  .venv/bin/python -m pip install --quiet -r requirements.txt
fi

if .venv/bin/python -c "import socket,sys; s=socket.socket(); sys.exit(0 if s.connect_ex(('127.0.0.1',$PORT))==0 else 1)"; then
  echo "Eroare: portul $PORT este ocupat. Folosește alt port: PORT=8010 bash scripts/demo_local.sh" >&2; exit 1
fi

URL="http://localhost:$PORT/ui/"
[ -f frontend/lovable-app/dist/index.html ] && URL="http://localhost:$PORT/app/"
(
  for _ in $(seq 1 60); do
    if .venv/bin/python -c "import urllib.request,sys; urllib.request.urlopen('http://127.0.0.1:$PORT/health', timeout=1)" >/dev/null 2>&1; then
      echo ">> Gata. Interfața: $URL"
      if command -v open >/dev/null 2>&1; then open "$URL" >/dev/null 2>&1 || true
      elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL" >/dev/null 2>&1 || true
      else echo ">> Deschide în browser: $URL"; fi
      exit 0
    fi
    sleep 1
  done
  echo ">> Serverul nu a răspuns în 60 s; verifică mesajele de mai sus." >&2
) &

echo ">> Pornesc API-ul pe http://127.0.0.1:$PORT (Ctrl+C oprește). Date FICTIVE, fără cheie API."
exec .venv/bin/python -m uvicorn backend.api.main:app --host 127.0.0.1 --port "$PORT"
