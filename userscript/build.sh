#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/userscript/hololive-shop-batch.user.js"
VERSION="$(python3 -c "import json; print(json.load(open('$ROOT/manifest.json'))['version'])")"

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
// @connect      shop.hololivepro.com
// @connect      *.hololivepro.com
// @connect      cloudfront.net
// @connect      *
// @require      https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js
// @run-at       document-idle
// @license      MIT
// ==/UserScript==
META

  cat "$ROOT/userscript/holo-gm.js"
  printf 'globalThis.HOLO_TALENT_STRUCTURE = %s;\n' "$(python3 -c "import json; print(json.dumps(json.load(open('$ROOT/talent-structure.json')), ensure_ascii=False, separators=(',', ':')))")"
  cat "$ROOT/order-item-parse.js"
  cat "$ROOT/userscript/lib/library-batch-download.js"
  cat "$ROOT/userscript/lib/library-list.js"
  cat "$ROOT/content.js"
} >"$OUT"

echo "Wrote $OUT ($(wc -c <"$OUT") bytes)"