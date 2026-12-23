#!/bin/bash
cd "$(dirname "$0")" || exit 1

PORT=5174
URL="http://localhost:$PORT"

if lsof -i :$PORT >/dev/null 2>&1; then
  open "$URL"
  exit 0
fi

(sleep 1.5 && open "$URL") &
npm run dev -- --port $PORT
