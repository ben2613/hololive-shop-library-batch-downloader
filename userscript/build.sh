#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/userscript/hololive-shop-batch.user.js"
VERSION="$(python3 -c "import json; print(json.load(open('$ROOT/manifest.json'))['version'])")"
# Talent JSON: same file as the extension (web_accessible). Bump @version to refresh in Tampermonkey.
TALENT_REF="${HOLO_TALENT_URL:-https://cdn.jsdelivr.net/gh/ben2613/hololive-shop-library-batch-downloader@master/talent-structure.json}"

{
  cat <<META
// ==UserScript==
// @name         Hololive 語音懸浮批量下載器 (Userscript)
// @namespace    hololive-shop-batch
// @version      ${VERSION}-userscript
// @description  Batch download Hololive shop voices — library WAV ZIP + detail MP3/WAV
// @author       ben2613
// @match        *://shop.hololivepro.com/*
// @match        *://*.hololivepro.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getResourceText
// @connect      shop.hololivepro.com
// @connect      *.hololivepro.com
// @connect      cloudfront.net
// @connect      jsdelivr.net
// @resource     talentStructure ${TALENT_REF}
// @require      https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js
// @run-at       document-idle
// @license      MIT
// ==/UserScript==
META

  cat "$ROOT/userscript/holo-gm.js"
  cat "$ROOT/order-item-parse.js"
  cat "$ROOT/library-batch-download.js"
  cat "$ROOT/library-list.js"
  cat "$ROOT/content.js"
} >"$OUT"

echo "Wrote $OUT ($(wc -c <"$OUT") bytes)"
echo "Talent @resource: $TALENT_REF"