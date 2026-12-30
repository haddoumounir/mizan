#!/bin/sh
# Checks a running stack from outside, the way a browser uses it.
# Usage: smoke.sh [WEB_URL ADMIN_URL], by default the local Docker stack.
set -eu

web="${1:-http://127.0.0.1:${MIZAN_WEB_PORT:-3100}}"
admin="${2:-http://127.0.0.1:${MIZAN_ADMIN_PORT:-3200}}"
curl -fsS --retry 3 "$web/" | grep -q 'data-database="up"'
echo "ok: web -> api -> database"
curl -fsS --retry 3 "$web/api/auth/ok" | grep -q '"ok":true'
echo "ok: sign-in service"
curl -fsS --retry 3 "$admin/sign-in" | grep -q 'Mizan admin'
curl -fsS --retry 3 "$admin/api/auth/ok" | grep -q '"ok":true'
echo "ok: admin -> api"
