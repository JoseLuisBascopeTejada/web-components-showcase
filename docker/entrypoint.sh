#!/bin/sh
set -eu

cd /app

LOCK_FILE="package-lock.json"
STAMP_FILE="node_modules/.lock.sha256"

if [ -f "$LOCK_FILE" ]; then
  CURRENT_HASH="$(sha256sum "$LOCK_FILE" | awk '{print $1}')"
  STORED_HASH=""
  if [ -f "$STAMP_FILE" ]; then
    STORED_HASH="$(cat "$STAMP_FILE")"
  fi

  if [ "$CURRENT_HASH" != "$STORED_HASH" ]; then
    echo "[entrypoint] package-lock.json ha cambiado; ejecutando npm ci..."
    npm ci
    echo "$CURRENT_HASH" > "$STAMP_FILE"
  fi
fi

exec "$@"
