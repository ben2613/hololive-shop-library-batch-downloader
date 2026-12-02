// ==UserScript==
// @name         Hololive 語音懸浮批量下載器 (Userscript)
// @namespace    hololive-shop-batch
// @version      3.1.1-userscript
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
// @resource     talentStructure https://cdn.jsdelivr.net/gh/ben2613/hololive-shop-library-batch-downloader@master/assets/talent-structure.json
// @require      https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js
// @run-at       document-idle
// @license      MIT
// ==/UserScript==
/** Cross-origin binary fetch for Tampermonkey (replaces extension background.js). */
(function () {
  function gmBinary(url) {
    return new Promise((resolve, reject) => {
      const shop = /hololivepro\.com/i.test(url);
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        responseType: 'arraybuffer',
        withCredentials: shop,
        onload(resp) {
          if (resp.status < 200 || resp.status >= 300) {
            reject(new Error(`HTTP ${resp.status}`));
            return;
          }
          const buf = resp.response;
          if (!buf || !buf.byteLength) {
            reject(new Error('empty response'));
            return;
          }
          resolve(buf);
        },
        onerror: () => reject(new Error('GM_xmlhttpRequest failed')),
        ontimeout: () => reject(new Error('GM_xmlhttpRequest timeout')),
      });
    });
  }

  globalThis.HoloGmFetch = { binary: gmBinary };
})();/**
 * Parse order-item detail HTML (from fetch + credentials) for download metadata.
 * Phase 1: WAV is available without opening the action menu; MP3 is not in raw HTML.
 */
(function () {
  const global = typeof globalThis !== 'undefined' ? globalThis : window;

  function parseOrderItemHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const productTitle = doc.querySelector('h4')?.textContent?.trim() || '';

    const files = [];
    for (const audio of doc.querySelectorAll('audio[data-file-id]')) {
      const fileId = audio.getAttribute('data-file-id');
      const orderId = audio.getAttribute('data-order-id');
      const itemId = audio.getAttribute('data-item-id');
      if (!fileId) continue;

      const wavUrl = audio.querySelector('source[type="audio/wav"]')?.src || '';
      const dlLinks = [
        ...doc.querySelectorAll(`a[href*="/apps/downloads/downloads/${fileId}"]`),
      ];
      const shopDownloadUrl = dlLinks[0]?.href || '';
      const trackTitle =
        audio.closest('div.track')?.querySelector('.track-name')?.textContent?.trim() ||
        dlLinks.find((a) => /\.wav/i.test(a.textContent))?.textContent?.trim().replace(/\.wav$/i, '') ||
        '';

      files.push({ fileId, orderId, itemId, trackTitle, wavUrl, shopDownloadUrl });
    }

    return {
      productTitle,
      files,
      mp3InHtml: /\.mp3/i.test(html),
      wavInHtml: /\.wav/i.test(html),
    };
  }

  async function fetchOrderItemPage(itemUrl) {
    const url = (itemUrl || '').split('#')[0].split('?')[0];
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    return { url, html, ...parseOrderItemHtml(html) };
  }

  /** Compare fetch-parse vs live DOM (opens first action-icon menu when present). */
  async function probeOrderItemDownloads(itemUrl) {
    const fetched = await fetchOrderItemPage(itemUrl);
    let liveMenuMp3 = '';
    let liveActionIcons = 0;
    if (location.pathname.includes('/order_items/')) {
      liveActionIcons = document.querySelectorAll('div.action-icon').length;
      const icon = document.querySelector('div.action-icon');
      if (icon) {
        icon.click();
        await new Promise((r) => setTimeout(r, 350));
        liveMenuMp3 =
          [...document.querySelectorAll('a')].find((a) => a.href?.includes('.mp3'))?.href || '';
      }
    }
    return {
      fetched: {
        productTitle: fetched.productTitle,
        fileCount: fetched.files.length,
        mp3InHtml: fetched.mp3InHtml,
        wavInHtml: fetched.wavInHtml,
        files: fetched.files.map((f) => ({
          fileId: f.fileId,
          trackTitle: f.trackTitle,
          hasWavUrl: !!f.wavUrl,
          hasShopDownloadUrl: !!f.shopDownloadUrl,
        })),
      },
      live: { actionIcons: liveActionIcons, menuMp3Found: !!liveMenuMp3 },
      conclusion:
        fetched.mp3InHtml || !liveMenuMp3
          ? fetched.mp3InHtml
            ? 'mp3_present_in_html'
            : 'mp3_likely_needs_menu_or_api'
          : 'mp3_only_after_menu',
    };
  }

  global.HoloOrderItemParse = { parseOrderItemHtml, fetchOrderItemPage, probeOrderItemDownloads };
})();(function () {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function safeName(str, fallback) {
    const s = (str || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, ' ').trim();
    return (s || fallback).slice(0, 100);
  }

  function pickDownloadUrl(file, format) {
    if (format === 'wav') return file.shopDownloadUrl || file.wavUrl || '';
    return '';
  }

  const extApi = typeof chrome !== 'undefined' ? chrome : typeof browser !== 'undefined' ? browser : null;

  function base64ToArrayBuffer(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  function coerceArrayBuffer(res) {
    if (res?.bufferB64) return base64ToArrayBuffer(res.bufferB64);
    const data = res?.buffer;
    if (data instanceof ArrayBuffer) return data;
    if (ArrayBuffer.isView(data)) {
      return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    }
    return null;
  }

  function concatChunks(chunks, totalBytes) {
    const out = new Uint8Array(totalBytes);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.byteLength;
    }
    return out.buffer;
  }

  function fetchViaPort(url, credentials) {
    if (!extApi?.runtime?.connect) return Promise.reject(new Error('port fetch unavailable'));
    return new Promise((resolve, reject) => {
      const port = extApi.runtime.connect({ name: 'HOLO_FETCH_BLOB' });
      const chunks = [];
      let total = 0;
      let settled = false;

      const finish = (err, buf) => {
        if (settled) return;
        settled = true;
        try {
          port.disconnect();
        } catch (_e) {
          /* ignore */
        }
        if (err) reject(err);
        else resolve(buf);
      };

      port.onMessage.addListener((msg) => {
        if (msg?.type === 'chunk' && msg.data?.byteLength) {
          chunks.push(msg.data);
          total += msg.data.byteLength;
        } else if (msg?.type === 'done') {
          if (!total) finish(new Error('empty response'));
          else finish(null, concatChunks(chunks, total));
        } else if (msg?.type === 'error') {
          finish(new Error(msg.error || 'port fetch failed'));
        }
      });

      port.onDisconnect.addListener(() => {
        if (!settled) finish(new Error('background port closed'));
      });

      port.postMessage({ type: 'start', url, credentials });
    });
  }

  async function fetchViaExtension(url, credentials) {
    let lastErr = new Error('extension fetch failed');
    for (let attempt = 0; attempt < 4; attempt += 1) {
      if (attempt) await sleep(250 * attempt);
      let res;
      try {
        res = await extApi.runtime.sendMessage({
          type: 'HOLO_FETCH_BLOB',
          url,
          credentials,
        });
      } catch (err) {
        lastErr = err;
        continue;
      }
      if (res === undefined) {
        lastErr = new Error('background が応答しません（再試行中…）');
        continue;
      }
      if (!res?.ok) {
        lastErr = new Error(res.error || 'extension fetch failed');
        continue;
      }
      const buf = coerceArrayBuffer(res);
      if (!buf?.byteLength) {
        lastErr = new Error('empty or invalid buffer from background');
        continue;
      }
      return buf;
    }
    throw lastErr;
  }

  /** Userscript: HoloGmFetch; extension: background port/message; else page fetch. */
  async function fetchBinary(url) {
    const shop = /hololivepro\.com/i.test(url);
    if (globalThis.HoloGmFetch?.binary) {
      return globalThis.HoloGmFetch.binary(url);
    }
    if (extApi?.runtime?.connect) {
      try {
        return await fetchViaPort(url, shop);
      } catch (err) {
        console.warn('[holo-batch] port fetch', err);
      }
    }
    if (extApi?.runtime?.sendMessage) {
      return fetchViaExtension(url, shop);
    }
    const res = await fetch(url, { credentials: shop ? 'include' : 'omit', redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) throw new Error('empty response');
    return buf;
  }

  async function streamZipToWritable(zip, writable, onProgress) {
    const writer = writable.getWriter();
    try {
      await new Promise((resolve, reject) => {
        const stream = zip.generateInternalStream({ type: 'uint8array', compression: 'STORE' });
        let chain = Promise.resolve();
        stream.on('error', reject);
        stream.on('data', (chunk) => {
          chain = chain.then(() => writer.write(chunk));
        });
        stream.on('end', () => {
          chain.then(resolve).catch(reject);
        });
        if (onProgress) onProgress({ pct: 98, text: 'ZIP をストリーム書き込み…' });
        stream.resume();
      });
      // writer.close() commits the file; do not call writable.close() while locked
      await writer.close();
    } catch (err) {
      try {
        await writer.abort(err);
      } catch (_e) {
        /* ignore */
      }
      throw err;
    }
  }

  async function buildFilteredZip(itemLinks, format, opts = {}) {
    const JSZip = globalThis.JSZip;
    if (!JSZip) throw new Error('JSZip not loaded');
    const fetchPage = globalThis.HoloOrderItemParse?.fetchOrderItemPage;
    if (!fetchPage) throw new Error('HoloOrderItemParse not loaded');

    const delayProduct = opts.delayProductMs ?? 1200;
    const delayFile = opts.delayFileMs ?? 600;
    const onProgress = opts.onProgress || (() => {});
    const productTotal = itemLinks.length;

    function reportProgress(pi, fileIndex, fileCount, text) {
      const share = 90 / Math.max(productTotal, 1);
      const inner = fileCount > 0 ? (fileIndex + 0.5) / fileCount : 0.2;
      const pct = Math.min(95, Math.round(5 + (pi + inner) * share));
      onProgress({ pct, text });
    }

    const zip = new JSZip();
    const stats = { products: 0, filesOk: 0, filesFail: 0 };

    onProgress({ pct: 2, text: `商品 0 / ${productTotal} 準備中…` });

    for (let pi = 0; pi < itemLinks.length; pi++) {
      const link = itemLinks[pi];
      const href = link.href.split('?')[0];
      const listTitle = link.dataset.holoTitle || link.textContent.trim();
      reportProgress(pi, 0, 1, `商品 ${pi + 1}/${productTotal}: ${listTitle.slice(0, 32)}…`);

      let page;
      try {
        page = await fetchPage(href);
      } catch (err) {
        console.warn('[holo-batch] page', href, err);
        stats.filesFail += 1;
        await sleep(delayProduct);
        continue;
      }

      const folder = safeName(page.productTitle || listTitle, `product_${pi + 1}`);
      stats.products += 1;
      const usedPaths = new Set();
      const files = page.files || [];
      let fi = 0;

      for (const file of files) {
        const url = pickDownloadUrl(file, format);
        if (!url) {
          stats.filesFail += 1;
          continue;
        }
        reportProgress(
          pi,
          fi,
          files.length,
          `商品 ${pi + 1}/${productTotal} · ファイル ${fi + 1}/${files.length || 1}`
        );
        try {
          const binary = await fetchBinary(url);
          let base = safeName(file.trackTitle, `file_${file.fileId}`);
          const ext = `.${format}`;
          if (!base.toLowerCase().endsWith(ext)) base += ext;
          let zipPath = `${folder}/${base}`.normalize('NFC');
          let n = 2;
          while (usedPaths.has(zipPath)) {
            zipPath = `${folder}/${safeName(file.trackTitle, `file_${file.fileId}`)}_${n}${ext}`.normalize(
              'NFC'
            );
            n += 1;
          }
          usedPaths.add(zipPath);
          zip.file(zipPath, binary, { binary: true });
          stats.filesOk += 1;
        } catch (err) {
          console.warn('[holo-batch] file', file.fileId, err);
          stats.filesFail += 1;
        }
        await sleep(delayFile);
        fi += 1;
      }
      await sleep(delayProduct);
    }

    if (stats.filesOk === 0) throw new Error('ダウンロードできたファイルがありません');

    if (opts.zipWritable) {
      await streamZipToWritable(zip, opts.zipWritable, onProgress);
      onProgress({ pct: 100, text: '保存完了' });
      return { stats, streamed: true };
    }

    onProgress({ pct: 97, text: 'ZIP を生成中…' });
    const blob = await zip.generateAsync(
      { type: 'blob', compression: 'STORE' },
      (meta) => {
        const pct = 97 + Math.round(meta.percent / 100) * 2;
        onProgress({ pct: Math.min(99, pct), text: `ZIP を生成中… ${Math.round(meta.percent)}%` });
      }
    );
    onProgress({ pct: 100, text: 'ダウンロード準備完了' });
    return { blob, stats };
  }

  function safeFileToken(str, maxLen = 36) {
    return (str || '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, maxLen);
  }

  function buildZipFileName(format, filterInfo = {}) {
    const stamp = new Date().toISOString().slice(0, 10);
    const segments = ['hololive-library', format, stamp];
    const q = filterInfo.titleQuery?.trim();
    if (q) segments.push(`q-${safeFileToken(q, 28)}`);
    const talents = filterInfo.talentNames || [];
    if (talents.length) {
      const shown = talents.slice(0, 2).map((n) => safeFileToken(n, 24));
      let block = `talent-${shown.join('_')}`;
      if (talents.length > 2) block += `_+${talents.length - 2}`;
      segments.push(block);
    }
    if (!q && !talents.length && filterInfo.itemCount) {
      segments.push(`${filterInfo.itemCount}items`);
    }
    let name = `${segments.join('-')}.zip`;
    if (name.length > 200) name = `${name.slice(0, 196)}.zip`;
    return name;
  }

  function saveZipBlob(blob, format, filterInfo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = buildZipFileName(format, filterInfo);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 120_000);
  }

  async function runFromVisibleItems(format, getVisibleLinks, onProgress, filterInfo) {
    const items = getVisibleLinks();
    if (!items.length) throw new Error('表示中の商品がありません');

    if (format === 'mp3') {
      throw new Error('ライブラリ ZIP の MP3 は未対応です（CORS・署名 URL）。WAV を使うか、商品詳細ページの一括ボタンを使ってください。');
    }

    if (items.length > 10) {
      const ok = confirm(
        `表示中の商品は ${items.length} 件です（10 件超）。順次ダウンロードのため時間がかかり、サーバー負荷も大きくなります。\n続行しますか？`
      );
      if (!ok) return { cancelled: true };
    }

    const filterMeta = { ...filterInfo, itemCount: items.length };
    const buildOpts = { onProgress };
    const zipName = buildZipFileName(format, filterMeta);

    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: zipName,
          types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }],
        });
        buildOpts.zipWritable = await handle.createWritable();
      } catch (err) {
        if (err?.name === 'AbortError') return { cancelled: true };
        console.warn('[holo-batch] showSaveFilePicker', err);
      }
    }

    const result = await buildFilteredZip(items, format, buildOpts);
    if (result.blob) saveZipBlob(result.blob, format, filterMeta);
    return { cancelled: false, stats: result.stats, streamed: !!result.streamed };
  }

  globalThis.HoloLibraryBatchZip = { runFromVisibleItems, buildFilteredZip };
})();(function () {
  if (!/^\/apps\/downloads\/orders\/\d+\/?$/.test(location.pathname)) return;

  const ext = typeof chrome !== 'undefined' ? chrome : typeof browser !== 'undefined' ? browser : null;

  injectStyles();

  const skyPilot = document.querySelector('.sky-pilot.rte, .sky-pilot');
  if (!skyPilot) return;

  const { filterAside, mainWrap } = wrapTwoColumn(skyPilot);
  widenLibraryPageShell();
  let filterHeightRaf = 0;
  function scheduleFilterPanelHeight() {
    cancelAnimationFrame(filterHeightRaf);
    filterHeightRaf = requestAnimationFrame(() => syncFilterPanelHeight(filterAside));
  }
  scheduleFilterPanelHeight();
  window.addEventListener('resize', scheduleFilterPanelHeight, { passive: true });
  window.addEventListener('scroll', scheduleFilterPanelHeight, { passive: true });
  const statusEl = filterAside.querySelector('#holo-lib-status');
  const searchInput = filterAside.querySelector('#holo-lib-search');
  const talentBox = filterAside.querySelector('#holo-lib-talent-list');
  const talentSearch = filterAside.querySelector('#holo-lib-talent-search');

  const ROOT_GROUP_ORDER = ['ホロライブ', 'ホロスターズ', 'HOLOSTARS English', 'COVER', '卒業'];
  let catalogTalentNames = [];

  (async () => {
    try {
      statusEl.textContent = '正在載入所有分頁…';
      await fetchAllPages(statusEl);
      indexListItems();
      const talentData = await loadTalentStructure();
      catalogTalentNames = buildCatalogTalentNames(talentData.tree);
      renderTalentCheckboxes(talentBox, talentData);
      markItemsTalentMatch();
      statusEl.textContent = `共 ${countItems()} 件（已合併全部分頁）`;
      applyFilters();
      if (location.hash === '#holo-dl-probe' && globalThis.HoloOrderItemParse) {
        const probeHref = document.querySelector('a.sky-pilot-list-item[href*="order_items"]')?.href;
        if (probeHref) {
          globalThis.HoloOrderItemParse.probeOrderItemDownloads(probeHref).then((report) => {
            console.log('[holo-dl-probe]', report);
            statusEl.textContent += ' · probe logged to console';
          });
        }
      }
    } catch (err) {
      statusEl.textContent = `載入失敗：${err.message}`;
      console.error('[holo-library]', err);
    } finally {
      clearNextLinkLoading();
    }
  })();

  const unmappedLink = filterAside.querySelector('#holo-lib-unmapped-link');
  let unmappedPopupDismissed = false;

  searchInput.addEventListener('input', applyFilters);
  talentSearch.addEventListener('input', () => filterTalentCheckboxRows(talentSearch.value));
  talentBox.addEventListener('change', () => {
    unmappedPopupDismissed = false;
    applyFilters();
  });
  unmappedLink.addEventListener('click', () => {
    unmappedPopupDismissed = false;
    updateUnmappedPopup(true, searchInput.value.trim().toLowerCase(), true);
  });

  const btnBatchWav = filterAside.querySelector('#holo-lib-dl-wav');
  const btnBatchMp3 = filterAside.querySelector('#holo-lib-dl-mp3');

  function visibleListItemLinks() {
    return [...document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')].filter(
      (a) => a.style.display !== 'none'
    );
  }

  function buildFilterDownloadInfo() {
    const titleQuery = searchInput.value.trim();
    const talentNames = [
      ...new Set(
        [...talentBox.querySelectorAll('input[type="checkbox"]:checked')]
          .map((cb) => cb.dataset.nameJa)
          .filter(Boolean)
      ),
    ];
    return { titleQuery, talentNames };
  }

  const progressBox = () => filterAside.querySelector('#holo-lib-progress');
  const progressFill = () => filterAside.querySelector('#holo-lib-progress-fill');
  const progressTrack = () => filterAside.querySelector('#holo-lib-progress-track');
  const progressPct = () => filterAside.querySelector('#holo-lib-progress-pct');
  const progressText = () => filterAside.querySelector('#holo-lib-progress-text');

  function setBatchProgress(info) {
    const box = progressBox();
    const fill = progressFill();
    const track = progressTrack();
    const pctEl = progressPct();
    const textEl = progressText();
    if (!box || !fill) return;

    if (typeof info === 'string') {
      box.hidden = false;
      textEl.textContent = info;
      return;
    }

    const pct = Math.max(0, Math.min(100, info.pct ?? 0));
    box.hidden = false;
    fill.style.width = `${pct}%`;
    if (track) track.setAttribute('aria-valuenow', String(pct));
    if (pctEl) pctEl.textContent = `${pct}% `;
    if (textEl) {
      const t = info.text || '';
      textEl.textContent = t.length > 48 ? `${t.slice(0, 48)}…` : t;
      textEl.title = t.length > 48 ? t : '';
    }
  }

  function hideBatchProgress() {
    const box = progressBox();
    const fill = progressFill();
    if (box) box.hidden = true;
    if (fill) fill.style.width = '0%';
  }

  async function runLibraryZipBatch(format) {
    if (!globalThis.HoloLibraryBatchZip) {
      statusEl.textContent = 'ZIP モジュールが読み込まれていません';
      return;
    }
    const batchButtons = [btnBatchWav, btnBatchMp3];
    batchButtons.forEach((b) => {
      b.disabled = true;
    });
    setBatchProgress({ pct: 0, text: '開始…' });
    try {
      const result = await globalThis.HoloLibraryBatchZip.runFromVisibleItems(
        format,
        visibleListItemLinks,
        setBatchProgress,
        buildFilterDownloadInfo()
      );
      if (result?.cancelled) {
        statusEl.textContent = 'キャンセルしました';
        hideBatchProgress();
        return;
      }
      if (result?.stats) {
        const s = result.stats;
        setBatchProgress({ pct: 100, text: `完了 · ${s.filesOk} ファイル / ${s.products} 商品` });
        statusEl.textContent = `ZIP 完了 · ${s.filesOk} ファイル / ${s.products} 商品` + (s.filesFail ? ` · 失敗 ${s.filesFail}` : '');
      }
    } catch (err) {
      statusEl.textContent = `ZIP 失敗: ${err.message}`;
      console.error('[holo-library-batch]', err);
      hideBatchProgress();
    } finally {
      batchButtons.forEach((b) => {
        b.disabled = false;
      });
    }
  }

  btnBatchWav.addEventListener('click', () => runLibraryZipBatch('wav'));
  btnBatchMp3.addEventListener('click', () => runLibraryZipBatch('mp3'));

  function injectStyles() {
    if (document.getElementById('holo-library-styles')) return;
    const style = document.createElement('style');
    style.id = 'holo-library-styles';
    style.textContent = `
      #container:has(#holo-library-layout),
      .Container:has(#holo-library-layout),
      .holo-library-shell-wide.Container,
      #container.holo-library-shell-wide,
      .account.holo-library-shell-wide,
      .holo-library-shell-wide {
        max-width: min(1320px, calc(100vw - 40px)) !important;
        width: 100% !important;
        margin-left: auto !important;
        margin-right: auto !important;
        box-sizing: border-box;
      }
      .holo-library-layout {
        display: flex;
        gap: 20px;
        align-items: flex-start;
        width: 100%;
        max-width: min(1320px, calc(100vw - 40px));
        margin: 0 auto;
        text-align: left;
        box-sizing: border-box;
      }
      #holo-library-filter {
        flex: 0 0 280px;
        width: 280px;
        min-width: 280px;
        max-width: 280px;
        position: sticky;
        top: 16px;
        display: flex;
        flex-direction: column;
        padding: 14px;
        background: #f8f9fa;
        border: 1px solid #dadce0;
        border-radius: 10px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 13px;
        box-sizing: border-box;
        overflow: hidden;
      }
      #holo-library-filter h3,
      #holo-library-filter > label.field-label,
      #holo-library-filter > input[type="text"],
      #holo-lib-unmapped-link,
      .holo-lib-batch,
      #holo-lib-status {
        flex-shrink: 0;
      }
      #holo-library-filter > * {
        min-width: 0;
        max-width: 100%;
      }
      #holo-library-filter h3 {
        margin: 0 0 10px;
        font-size: 14px;
      }
      #holo-library-filter label.field-label {
        display: block;
        margin: 10px 0 4px;
        color: #5f6368;
        font-size: 12px;
      }
      #holo-library-filter input[type="text"] {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border: 1px solid #dadce0;
        border-radius: 6px;
      }
      #holo-lib-talent-list {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        border: 1px solid #dadce0;
        border-radius: 6px;
        padding: 6px 8px;
        background: #fff;
      }
      #holo-lib-talent-list label.row {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 3px 0;
        cursor: pointer;
        font-size: 12px;
      }
      #holo-lib-talent-list .holo-talent-count {
        color: #5f6368;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }
      #holo-lib-talent-list label.row.hidden { display: none; }
      #holo-lib-talent-list .holo-talent-root { margin-bottom: 10px; }
      #holo-lib-talent-list .holo-talent-root.hidden,
      #holo-lib-talent-list .holo-talent-sub.hidden { display: none; }
      #holo-lib-talent-list .holo-talent-root-title {
        font-weight: 600;
        font-size: 12px;
        color: #202124;
        margin: 6px 0 4px;
        padding-top: 4px;
        border-top: 1px solid #e8eaed;
      }
      #holo-lib-talent-list .holo-talent-root:first-child .holo-talent-root-title {
        border-top: none;
        padding-top: 0;
        margin-top: 0;
      }
      #holo-lib-talent-list .holo-talent-sub-title {
        font-size: 11px;
        color: #5f6368;
        margin: 4px 0 2px 4px;
      }
      #holo-library-main {
        flex: 1;
        min-width: 0;
      }
      #holo-library-main .sky-pilot,
      #holo-library-layout .sky-pilot {
        max-width: none !important;
        width: 100% !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
      }
      #holo-library-main .sky-pilot-files-list {
        width: 100%;
      }
      a.holo-next-loading {
        pointer-events: none;
        opacity: 0.85;
      }
      .holo-dl-spin {
        display: inline-block;
        animation: holo-spin 0.8s linear infinite;
      }
      @keyframes holo-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      #holo-lib-status {
        flex-shrink: 0;
        margin-top: 10px;
        color: #5f6368;
        font-size: 11px;
        line-height: 1.4;
        overflow: hidden;
        text-overflow: ellipsis;
        word-break: break-word;
        max-width: 100%;
      }
      #holo-unmapped-overlay {
        display: none;
        position: fixed;
        top: 16px;
        right: 16px;
        z-index: 100000;
        pointer-events: none;
        box-sizing: border-box;
      }
      #holo-unmapped-dialog {
        pointer-events: auto;
        width: min(380px, calc(100vw - 32px));
        max-height: min(70vh, 520px);
        background: #fff;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        display: flex;
        flex-direction: column;
        font-family: system-ui, -apple-system, sans-serif;
        overflow: hidden;
      }
      #holo-unmapped-dialog header {
        padding: 14px 16px 10px;
        border-bottom: 1px solid #e8eaed;
        position: relative;
      }
      #holo-unmapped-dialog h4 {
        margin: 0 24px 6px 0;
        font-size: 14px;
        color: #202124;
      }
      #holo-unmapped-dialog .holo-unmapped-desc {
        margin: 0;
        font-size: 11px;
        color: #5f6368;
        line-height: 1.45;
      }
      #holo-unmapped-close {
        position: absolute;
        top: 10px;
        right: 10px;
        border: none;
        background: #f1f3f4;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
      }
      #holo-unmapped-clones {
        overflow-y: auto;
        padding: 12px 16px 16px;
        text-align: left;
      }
      #holo-unmapped-clones .holo-unmapped-clone {
        display: block !important;
        margin-bottom: 10px;
        padding: 10px;
        border: 1px solid #f9ab00;
        border-radius: 8px;
        background: #fef7e0;
        text-decoration: none;
        color: inherit;
      }
      #holo-unmapped-clones .sky-pilot-file-heading {
        font-size: 12px;
        font-weight: 500;
      }
      #holo-lib-unmapped-link {
        display: none;
        margin-top: 6px;
        padding: 0;
        border: none;
        background: none;
        color: #1a73e8;
        font-size: 11px;
        cursor: pointer;
        text-align: left;
        text-decoration: underline;
      }
      .holo-lib-batch {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid #dadce0;
        width: 100%;
        min-width: 0;
        overflow: hidden;
      }
      .holo-lib-batch button {
        display: block;
        width: 100%;
        margin-top: 6px;
        padding: 8px 10px;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 500;
        color: #fff;
        cursor: pointer;
      }
      .holo-lib-batch button:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      #holo-lib-dl-wav { background: #0f9d58; }
      #holo-lib-dl-wav:hover:not(:disabled) { background: #0b8043; }
      #holo-lib-dl-mp3 { background: #1a73e8; }
      #holo-lib-dl-mp3:hover:not(:disabled) { background: #1557b0; }
      #holo-lib-progress {
        margin-top: 8px;
        width: 100%;
        min-width: 0;
        max-width: 100%;
        overflow: hidden;
      }
      #holo-lib-progress[hidden] {
        display: none !important;
      }
      #holo-lib-progress-track {
        height: 8px;
        background: #e8eaed;
        border-radius: 4px;
        overflow: hidden;
      }
      #holo-lib-progress-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #0f9d58, #34a853);
        border-radius: 4px;
        transition: width 0.2s ease;
      }
      #holo-lib-progress-label {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 8px;
        margin-top: 5px;
        font-size: 10px;
        color: #5f6368;
        line-height: 1.35;
        width: 100%;
        min-width: 0;
        max-width: 100%;
      }
      #holo-lib-progress-pct {
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
        color: #188038;
        font-weight: 600;
      }
      #holo-lib-progress-text {
        flex: 1 1 0;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(style);
  }

  const FILTER_STICKY_TOP_PX = 16;
  const FILTER_VIEWPORT_BOTTOM_PAD_PX = 16;
  const FILTER_PANEL_MIN_HEIGHT_PX = 280;

  function syncFilterPanelHeight(aside) {
    if (!aside) return;
    const top = Math.max(aside.getBoundingClientRect().top, FILTER_STICKY_TOP_PX);
    const h = Math.max(
      FILTER_PANEL_MIN_HEIGHT_PX,
      window.innerHeight - top - FILTER_VIEWPORT_BOTTOM_PAD_PX
    );
    aside.style.height = `${h}px`;
    aside.style.maxHeight = `${h}px`;
  }

  function wrapTwoColumn(skyPilotEl) {
    const layout = document.createElement('div');
    layout.id = 'holo-library-layout';
    layout.className = 'holo-library-layout';

    const filterAside = document.createElement('aside');
    filterAside.id = 'holo-library-filter';
    filterAside.innerHTML = `
      <h3>ライブラリーフィルター</h3>
      <label class="field-label" for="holo-lib-search">タイトル検索</label>
      <input type="text" id="holo-lib-search" placeholder="商品名の一部" autocomplete="off" />
      <label class="field-label" for="holo-lib-talent-search">タレント（複数可・OR）</label>
      <input type="text" id="holo-lib-talent-search" placeholder="タレント名で絞り込み" autocomplete="off" />
      <div id="holo-lib-talent-list"></div>
      <button type="button" id="holo-lib-unmapped-link"></button>
      <div class="holo-lib-batch">
        <span class="field-label">表示中の商品を ZIP</span>
        <button type="button" id="holo-lib-dl-wav">順次ダウンロード（WAV）</button>
        <button type="button" id="holo-lib-dl-mp3" disabled title="ZIP の MP3 は未対応。詳細ページの一括 MP3 を使用">順次ダウンロード（MP3・未対応）</button>
        <div id="holo-lib-progress" hidden>
          <div id="holo-lib-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100">
            <div id="holo-lib-progress-fill"></div>
          </div>
          <div id="holo-lib-progress-label">
            <span id="holo-lib-progress-pct"></span>
            <span id="holo-lib-progress-text"></span>
          </div>
        </div>
      </div>
      <div id="holo-lib-status">準備中…</div>
    `;

    const mainWrap = document.createElement('div');
    mainWrap.id = 'holo-library-main';

    skyPilotEl.parentNode.insertBefore(layout, skyPilotEl);
    mainWrap.appendChild(skyPilotEl);
    layout.appendChild(filterAside);
    layout.appendChild(mainWrap);

    return { filterAside, mainWrap };
  }

  function widenLibraryPageShell() {
    const layout = document.getElementById('holo-library-layout');
    if (!layout) return;
    const shells = [
      layout.closest('#container'),
      layout.closest('.Container'),
      layout.closest('.account'),
    ].filter(Boolean);
    for (const el of shells) {
      el.classList.add('holo-library-shell-wide');
    }
  }

  function findNextPageLink(root = document) {
    const loading = root.querySelector('a.holo-next-loading');
    if (loading) return loading;
    for (const a of root.querySelectorAll('a')) {
      if (/次のページへ/.test(a.textContent)) return a;
    }
    return null;
  }

  function listContainer(root = document) {
    return root.querySelector('.sky-pilot-files-list');
  }

  function itemHref(a) {
    try {
      return new URL(a.getAttribute('href'), location.origin).pathname;
    } catch {
      return a.getAttribute('href');
    }
  }

  function existingHrefs(list) {
    return new Set(
      [...list.querySelectorAll('a.sky-pilot-list-item, a[href*="/order_items/"]')].map(itemHref)
    );
  }

  function setNextLinkLoading(link, loading) {
    if (!link) return;
    if (loading) {
      link.classList.add('holo-next-loading');
      if (!link.dataset.holoOrigHtml) link.dataset.holoOrigHtml = link.innerHTML;
      link.innerHTML = '<span class="holo-dl-spin">⟳</span> 読み込み中…';
      return;
    }
    clearNextLinkLoading();
  }

  function clearNextLinkLoading() {
    const link = findNextPageLink(document);
    if (!link) return;
    link.classList.remove('holo-next-loading');
    link.style.pointerEvents = '';
    if (link.dataset.holoOrigHtml) {
      link.innerHTML = link.dataset.holoOrigHtml;
      delete link.dataset.holoOrigHtml;
    }
  }

  function finishPaginationUi() {
    clearNextLinkLoading();
    hidePagination(document);
  }

  function hidePagination(root = document) {
    const next = root.querySelector('a.holo-next-loading') || findNextPageLink(root);
    if (next) {
      const block = next.closest('p, div, nav, .pagination') || next;
      block.style.display = 'none';
    }
    for (const a of root.querySelectorAll('a')) {
      if (/前のページ/.test(a.textContent)) {
        const block = a.closest('p, div, nav') || a;
        block.style.display = 'none';
      }
    }
  }

  function nextPageUrl(root = document) {
    const link = findNextPageLink(root);
    return link ? new URL(link.getAttribute('href'), location.origin).href : null;
  }

  async function fetchAllPages(statusEl) {
    const list = listContainer();
    if (!list) throw new Error('找不到 .sky-pilot-files-list');

    const hrefs = existingHrefs(list);
    let url = nextPageUrl(document);
    let page = 1;
    const footerNext = () => findNextPageLink(document);

    while (url) {
      page += 1;
      setNextLinkLoading(footerNext(), true);
      statusEl.textContent = `正在載入第 ${page} 頁…`;

      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');

      for (const a of doc.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
        const href = itemHref(a);
        if (hrefs.has(href)) continue;
        hrefs.add(href);
        list.appendChild(a.cloneNode(true));
      }

      url = nextPageUrl(doc);
    }

    finishPaginationUi();
  }

  function indexListItems() {
    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title =
        a.querySelector('.sky-pilot-file-heading')?.textContent.trim() ||
        a.textContent.trim().replace(/\s+/g, ' ');
      a.dataset.holoTitle = title;
    }
  }

  // shortcut: shop titles (NFC ベ) vs JSON from DOM scrape (NFD ヘ+゙) — normalize before compare
  function normalizeForMatch(str) {
    return (str || '').normalize('NFKC');
  }

  const TALENT_MATCH_PREFIX_RE = /【(?:卒業|配信活動終了|退職)】/g;

  function stripForTalentMatch(str) {
    return normalizeForMatch(str).replace(TALENT_MATCH_PREFIX_RE, '');
  }

  function normalizedIncludes(haystack, needle) {
    if (!needle) return true;
    const h = stripForTalentMatch(haystack).toLowerCase();
    const n = stripForTalentMatch(needle).toLowerCase();
    return h.includes(n);
  }

  function buildCatalogTalentNames(tree) {
    const names = new Set();
    for (const subs of Object.values(tree || {})) {
      for (const list of Object.values(subs)) {
        for (const t of list) {
          if (t.name_ja) names.add(t.name_ja);
          if (t.name_en) names.add(t.name_en);
        }
      }
    }
    return [...names];
  }

  function titleHasCatalogTalent(title) {
    if (!title || !catalogTalentNames.length) return false;
    return catalogTalentNames.some((name) => normalizedIncludes(title, name));
  }

  function markItemsTalentMatch() {
    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title = a.dataset.holoTitle || '';
      if (titleHasCatalogTalent(title)) {
        delete a.dataset.holoNoTalent;
      } else {
        a.dataset.holoNoTalent = '1';
      }
    }
  }

  function getUnmappedItems(textQuery) {
    const q = textQuery || '';
    const rawQ = searchInput.value.trim();
    return [...document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')].filter((a) => {
      if (a.dataset.holoNoTalent !== '1') return false;
      if (!q && !rawQ) return true;
      const title = a.dataset.holoTitle || '';
      return normalizedIncludes(title, q) || (rawQ && normalizedIncludes(title, rawQ));
    });
  }

  function ensureUnmappedPopup() {
    let overlay = document.getElementById('holo-unmapped-overlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'holo-unmapped-overlay';
    overlay.innerHTML = `
      <div id="holo-unmapped-dialog" role="complementary" aria-live="polite">
        <header>
          <button type="button" id="holo-unmapped-close" aria-label="閉じる">×</button>
          <h4>タレント名が含まれない商品</h4>
          <p class="holo-unmapped-desc">
            タイトルに <code>talent-structure.json</code> のいずれのタレント名も含まれないため、タレント絞り込みではヒットしません（ユニット名・セット名のみ等）。
            <strong class="holo-unmapped-count"></strong>
          </p>
        </header>
        <div id="holo-unmapped-clones"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('#holo-unmapped-close').addEventListener('click', () => {
      unmappedPopupDismissed = true;
      overlay.style.display = 'none';
    });
    return overlay;
  }

  function updateUnmappedPopup(talentFilterOn, textQuery, forceOpen) {
    const unmapped = getUnmappedItems(textQuery);
    const link = filterAside.querySelector('#holo-lib-unmapped-link');

    if (!talentFilterOn || unmapped.length === 0) {
      link.style.display = 'none';
      const overlay = document.getElementById('holo-unmapped-overlay');
      if (overlay) overlay.style.display = 'none';
      return;
    }

    link.style.display = 'block';
    link.textContent = `タレント名なし ${unmapped.length} 件を表示`;

    const overlay = ensureUnmappedPopup();
    const container = overlay.querySelector('#holo-unmapped-clones');
    const countEl = overlay.querySelector('.holo-unmapped-count');
    countEl.textContent = ` ${unmapped.length} 件`;
    container.innerHTML = '';

    for (const a of unmapped) {
      const clone = a.cloneNode(true);
      clone.classList.add('holo-unmapped-clone');
      clone.style.display = '';
      container.appendChild(clone);
    }

    if (!unmappedPopupDismissed || forceOpen) {
      overlay.style.display = 'block';
      if (forceOpen) unmappedPopupDismissed = false;
    }
  }

  function countItems() {
    return document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item').length;
  }

  async function loadTalentStructure() {
    let data = null;
    if (typeof GM_getResourceText === 'function') {
      try {
        data = JSON.parse(GM_getResourceText('talentStructure'));
      } catch (err) {
        console.warn('[holo-lib] GM talentStructure', err);
      }
    }
    if (!data && ext?.runtime?.getURL) {
      try {
        const res = await fetch(ext.runtime.getURL('assets/talent-structure.json'));
        if (res.ok) data = await res.json();
      } catch (err) {
        console.warn('[holo-lib] extension talent-structure', err);
      }
    }
    if (!data) return { rootGroups: ROOT_GROUP_ORDER, tree: {} };
    const order = data.rootGroups?.length ? data.rootGroups : ROOT_GROUP_ORDER;
    return { rootGroups: order, tree: data.tree || {} };
  }

  function renderTalentCheckboxes(container, { rootGroups, tree }) {
    container.innerHTML = '';
    for (const root of rootGroups) {
      const subs = tree[root];
      if (!subs) continue;

      const rootEl = document.createElement('div');
      rootEl.className = 'holo-talent-root';

      const rootTitle = document.createElement('div');
      rootTitle.className = 'holo-talent-root-title';
      rootTitle.textContent = root;
      rootEl.appendChild(rootTitle);

      for (const [subName, talents] of Object.entries(subs)) {
        if (!talents?.length) continue;

        const subEl = document.createElement('div');
        subEl.className = 'holo-talent-sub';

        const subTitle = document.createElement('div');
        subTitle.className = 'holo-talent-sub-title';
        subTitle.textContent = subName;
        subEl.appendChild(subTitle);

        for (const t of talents) {
          const label = document.createElement('label');
          label.className = 'row';
          label.dataset.talentLabel = `${t.name_ja} ${t.name_en || ''}`.toLowerCase();
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = t.handle;
          cb.dataset.nameJa = t.name_ja;
          cb.dataset.nameEn = t.name_en || '';
          const span = document.createElement('span');
          span.className = 'holo-talent-name';
          span.textContent = t.name_ja;
          const countSpan = document.createElement('span');
          countSpan.className = 'holo-talent-count';
          countSpan.textContent = '';
          label.appendChild(cb);
          label.appendChild(span);
          label.appendChild(countSpan);
          subEl.appendChild(label);
        }

        rootEl.appendChild(subEl);
      }

      if (rootEl.querySelector('.holo-talent-sub')) container.appendChild(rootEl);
    }
  }

  function filterTalentCheckboxRows(query) {
    const q = query.trim().toLowerCase();
    for (const label of talentBox.querySelectorAll('label.row')) {
      const hay = label.dataset.talentLabel || '';
      label.classList.toggle('hidden', q && !hay.includes(q));
    }
    for (const sub of talentBox.querySelectorAll('.holo-talent-sub')) {
      const anyVisible = [...sub.querySelectorAll('label.row')].some((l) => !l.classList.contains('hidden'));
      sub.classList.toggle('hidden', q && !anyVisible);
    }
    for (const root of talentBox.querySelectorAll('.holo-talent-root')) {
      const anyVisible = [...root.querySelectorAll('.holo-talent-sub')].some((s) => !s.classList.contains('hidden'));
      root.classList.toggle('hidden', q && !anyVisible);
    }
  }

  function selectedTalentNames() {
    return [...talentBox.querySelectorAll('input[type="checkbox"]:checked')].flatMap((cb) => {
      const names = [cb.dataset.nameJa, cb.dataset.nameEn].filter(Boolean);
      return names;
    });
  }

  function countProductsForTalent(names, titleQuery) {
    const needles = names.filter(Boolean);
    if (!needles.length) return 0;
    const q = titleQuery || '';
    let n = 0;
    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title = a.dataset.holoTitle || '';
      if (q && !normalizedIncludes(title, q)) continue;
      if (needles.some((name) => normalizedIncludes(title, name))) n += 1;
    }
    return n;
  }

  function updateTalentProductCounts(titleQuery) {
    for (const label of talentBox.querySelectorAll('label.row')) {
      const cb = label.querySelector('input[type="checkbox"]');
      const countEl = label.querySelector('.holo-talent-count');
      if (!cb || !countEl) continue;
      const n = countProductsForTalent([cb.dataset.nameJa, cb.dataset.nameEn], titleQuery);
      countEl.textContent = `(${n})`;
    }
  }

  function applyFilters() {
    const q = searchInput.value.trim();
    const talentNames = selectedTalentNames();
    let visible = 0;

    for (const a of document.querySelectorAll('.sky-pilot-files-list a.sky-pilot-list-item')) {
      const title = a.dataset.holoTitle || '';
      const textOk = !q || normalizedIncludes(title, q);
      const talentOk =
        talentNames.length === 0 || talentNames.some((name) => normalizedIncludes(title, name));
      const show = textOk && talentOk;
      a.style.display = show ? '' : 'none';
      if (show) visible += 1;
    }

    const total = countItems();
    const unmappedTotal = getUnmappedItems('').length;
    statusEl.textContent =
      talentNames.length || q
        ? `顯示 ${visible} / ${total} 件`
        : `共 ${total} 件（已合併全部分頁）`;
    if (unmappedTotal > 0 && !talentNames.length) {
      statusEl.textContent += ` · タレント名なし ${unmappedTotal} 件`;
    }

    updateUnmappedPopup(talentNames.length > 0, q);
    updateTalentProductCounts(q);
  }
})();(function () {
  if (!/\/order_items\/\d+/.test(location.pathname)) return;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function isVisible(el) {
    return el && el.offsetParent !== null;
  }

  function menuOptionForFormat(root, formatKeyword) {
    const prefix = `${formatKeyword} ファイル`;
    const candidates = [...root.querySelectorAll('a, button, [role="menuitem"], li, span')].filter((el) => {
      if (!isVisible(el)) return false;
      const text = el.textContent.trim();
      if (!text.startsWith(prefix)) return false;
      const link = el.closest('a') || (el.tagName === 'A' ? el : el.querySelector('a[href]'));
      if (link?.href) return true;
      return el.children.length === 0;
    });
    return candidates[candidates.length - 1] || null;
  }

  async function dismissOpenMenus() {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(80);
  }

  function createFloatingPanel() {
    if (document.getElementById('holo-batch-dl-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'holo-batch-dl-panel';
    Object.assign(panel.style, {
      position: 'fixed',
      right: '20px',
      bottom: '30px',
      zIndex: '99999',
      backgroundColor: 'rgba(28, 30, 34, 0.95)',
      border: '1px solid #3c4043',
      borderRadius: '10px',
      padding: '12px',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)',
      display: 'none',
      flexDirection: 'column',
      gap: '8px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      minWidth: '150px'
    });

    const title = document.createElement('div');
    title.textContent = '語音批量下載';
    Object.assign(title.style, {
      color: '#e8eaed',
      fontSize: '12px',
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: '2px'
    });

    const btnMp3 = createButton('下載全部 MP3', '#1a73e8', '#1557b0');
    const btnWav = createButton('下載全部 WAV', '#0f9d58', '#0b8043');

    const statusText = document.createElement('div');
    statusText.id = 'holo-batch-dl-status';
    statusText.textContent = '準備就緒';
    Object.assign(statusText.style, {
      color: '#9aa0a6',
      fontSize: '11px',
      textAlign: 'center',
      marginTop: '2px'
    });

    btnMp3.addEventListener('click', () => runBatchDownload('MP3', statusText, [btnMp3, btnWav]));
    btnWav.addEventListener('click', () => runBatchDownload('WAV', statusText, [btnMp3, btnWav]));

    panel.appendChild(title);
    panel.appendChild(btnMp3);
    panel.appendChild(btnWav);
    panel.appendChild(statusText);
    document.body.appendChild(panel);
  }

  function createButton(text, bgColor, hoverColor) {
    const btn = document.createElement('button');
    btn.textContent = text;
    Object.assign(btn.style, {
      backgroundColor: bgColor,
      color: '#ffffff',
      border: 'none',
      borderRadius: '6px',
      padding: '8px 12px',
      fontSize: '13px',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'background-color 0.15s'
    });
    btn.addEventListener('mouseenter', () => (btn.style.backgroundColor = hoverColor));
    btn.addEventListener('mouseleave', () => (btn.style.backgroundColor = bgColor));
    return btn;
  }

  async function runBatchDownload(formatKeyword, statusEl, buttons) {
    const icons = Array.from(document.querySelectorAll('div.action-icon')).filter(
      (el) => el.offsetParent !== null
    );

    if (icons.length === 0) {
      statusEl.textContent = '找不到下載圖示';
      return;
    }

    buttons.forEach((b) => {
      b.disabled = true;
      b.style.opacity = '0.6';
      b.style.cursor = 'not-allowed';
    });

    let successCount = 0;

    for (let i = 0; i < icons.length; i++) {
      statusEl.textContent = `下載中：${i + 1} / ${icons.length}`;
      const icon = icons[i];
      const trackRoot = icon.closest('div.track') || icon.parentElement || document.body;

      await dismissOpenMenus();
      icon.scrollIntoView({ behavior: 'auto', block: 'center' });
      await sleep(150);

      icon.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
      icon.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
      icon.click();

      let targetOption = null;
      for (let attempt = 0; attempt < 30; attempt++) {
        await sleep(80);
        targetOption = menuOptionForFormat(trackRoot, formatKeyword);
        if (!targetOption) targetOption = menuOptionForFormat(document, formatKeyword);
        if (targetOption) break;
      }

      if (targetOption) {
        const link = targetOption.closest('a[href]') || targetOption.querySelector?.('a[href]');
        const clickable = link || targetOption.closest('li, [role="menuitem"], a, button') || targetOption;
        clickable.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
        clickable.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
        clickable.click();
        successCount++;
      }

      await dismissOpenMenus();
      await sleep(1800);
    }

    statusEl.textContent = `完成！(${successCount}/${icons.length})`;
    buttons.forEach((b) => {
      b.disabled = false;
      b.style.opacity = '1';
      b.style.cursor = 'pointer';
    });
  }

  createFloatingPanel();
  setInterval(() => {
    const panel = document.getElementById('holo-batch-dl-panel');
    if (!panel) return;
    const hasIcons = document.querySelectorAll('div.action-icon').length > 0;
    panel.style.display = hasIcons ? 'flex' : 'none';
  }, 1000);
})();