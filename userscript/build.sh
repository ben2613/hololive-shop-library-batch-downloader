#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/src"
OUT="$ROOT/userscript/hololive-shop-batch.user.js"
VERSION="$(python3 -c "import json; print(json.load(open('$ROOT/manifest.json'))['version'])")"
TALENT_REF="${HOLO_TALENT_URL:-https://cdn.jsdelivr.net/gh/ben2613/hololive-shop-library-batch-downloader@master/assets/talent-structure.json}"
GITHUB_REPO="${HOLO_GITHUB_REPO:-ben2613/hololive-shop-library-batch-downloader}"
RELEASE_DL="https://github.com/${GITHUB_REPO}/releases/latest/download/hololive-shop-batch.user.js"

{
  cat <<META
// ==UserScript==
// @name         Hololive 語音懸浮批量下載器 (Userscript)
// @namespace    hololive-shop-batch
// @version      ${VERSION}-userscript
// @description  Batch download Hololive shop voices — library WAV ZIP + detail MP3/WAV
// @author       ben2613
// @updateURL    ${RELEASE_DL}
// @downloadURL  ${RELEASE_DL}
// @connect      github.com
// @connect      githubusercontent.com
// @match        *://shop.hololivepro.com/*
// @match        *://*.hololivepro.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getResourceText
// @grant        GM_download
// @connect      shop.hololivepro.com
// @connect      *.hololivepro.com
// @connect      cloudfront.net
// @connect      jsdelivr.net
// @connect      jimmywarting.github.io
// @resource     talentStructure ${TALENT_REF}
// @require      data:application/javascript,globalThis.setImmediate%3DglobalThis.setTimeout.bind(globalThis)%3B
// @require      https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js
// @require      https://cdn.jsdelivr.net/npm/streamsaver@2.0.6/StreamSaver.min.js
// @run-at       document-idle
// @license      MIT
// ==/UserScript==
META

  echo "globalThis.HoloBatchVersion = \"${VERSION}-userscript\";"
  echo 'if (typeof streamSaver !== "undefined") streamSaver.mitm = "https://jimmywarting.github.io/StreamSaver.js/mitm.html";'
  cat "$ROOT/userscript/holo-gm.js"
  cat "$SRC/order-item-parse.js"
  cat "$SRC/library-batch-download.js"
  cat "$SRC/library-list.js"
  cat "$SRC/content.js"
} >"$OUT"

echo "Wrote $OUT ($(wc -c <"$OUT") bytes)"
echo "Talent @resource: $TALENT_REF"