#!/usr/bin/env bash
# Builds and starts the site on :3000 for site-check. Repo specific.
set -euo pipefail
npm run build
nohup npx next start -p 3000 > /tmp/next.log 2>&1 &
for i in $(seq 1 30); do curl -sf http://localhost:3000/ >/dev/null && exit 0; sleep 1; done
cat /tmp/next.log; exit 1
