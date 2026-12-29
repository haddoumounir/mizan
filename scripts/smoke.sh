#!/bin/sh
# Checks a running stack through the web port, the way a browser uses it.
set -eu

curl -fsS "http://127.0.0.1:${MIZAN_WEB_PORT:-3100}/" | grep -q 'data-database="up"'
echo "ok: web -> api -> database"
