#!/bin/sh
# Menjalankan hasil build di runtime Cloudflare lokal. Contoh: jalan.sh 8799 --var MODE:demo
P=$1; shift
exec npx wrangler dev -c dist/server/wrangler.json --port "$P" --persist-to "/tmp/plp-$P" "$@" > "/tmp/plp-$P.log" 2>&1
