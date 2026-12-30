#!/bin/sh
# Checks a running stack from outside, the way a browser uses it.
# Usage: smoke.sh [URL], by default the local Docker stack.
set -eu

url="${1:-http://127.0.0.1:${MIZAN_WEB_PORT:-3100}}"
curl -fsS --retry 3 "$url/" | grep -q 'data-database="up"'
echo "ok: web -> api -> database"
curl -fsS --retry 3 "$url/api/auth/ok" | grep -q '"ok":true'
echo "ok: sign-in service"
