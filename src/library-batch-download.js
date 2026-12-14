(function () {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function safeName(str, fallback) {
    const s = (str || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, ' ').trim();
    return (s || fallback).slice(0, 100);
  }

  function pickDownloadUrl(file, format) {
    if (format === 'wav') return file.shopDownloadUrl || file.wavUrl || '';
    return '';
  }

  const batchDebug = { phase: 'idle', last: null };
  globalThis.HoloBatchDebug = batchDebug;

  function batchLog(phase, detail) {
    batchDebug.phase = phase;
    batchDebug.last = { phase, at: Date.now(), ...(detail || {}) };
    if (detail !== undefined) console.info('[holo-batch]', phase, detail);
    else console.info('[holo-batch]', phase);
  }

  function batchVersion() {
    if (globalThis.HoloBatchVersion) return globalThis.HoloBatchVersion;
    try {
      const v = extApi?.runtime?.getManifest?.()?.version;
      if (v) return `${v}-extension`;
    } catch (_e) {
      /* ignore */
    }
    return 'unknown';
  }

  function batchEnv() {
    const win = pageWindow();
    return {
      version: batchVersion(),
      userscriptGmFetch: !!globalThis.HoloGmFetch?.binary,
      extensionBackground: !!(extApi?.runtime?.connect || extApi?.runtime?.sendMessage),
      gmDownload: typeof GM_download === 'function',
      savePicker: typeof win.showSaveFilePicker === 'function',
      streamSaver: !!getStreamSaver(),
      userAgent: navigator.userAgent?.slice(0, 80),
    };
  }

  function getStreamSaver() {
    const s = globalThis.streamSaver;
    return s?.createWriteStream ? s : null;
  }

  function entryByteSize(entry) {
    if (entry.dir) return 0;
    const d = entry._data;
    if (!d) return 0;
    if (typeof d.uncompressedSize === 'number' && d.uncompressedSize > 0) return d.uncompressedSize;
    const c = d.content;
    if (c instanceof ArrayBuffer) return c.byteLength;
    if (ArrayBuffer.isView(c)) return c.byteLength;
    if (typeof c === 'string') return c.length;
    return 0;
  }

  function estimateZipPayload(zip) {
    let bytes = 0;
    let files = 0;
    zip.forEach((_path, entry) => {
      if (entry.dir) return;
      files += 1;
      bytes += entryByteSize(entry);
    });
    return { files, bytes, mb: Math.round((bytes / (1024 * 1024)) * 10) / 10 };
  }

  /** Plain Uint8Array for JSZip (avoids neutered / cross-realm ArrayBuffers). */
  function normalizeZipBinary(buf) {
    if (!buf || !buf.byteLength) return null;
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    const copy = new Uint8Array(u8.byteLength);
    copy.set(u8);
    return copy;
  }

  /** Blob path (no stream-to-disk): split ZIP when uncompressed audio in one archive exceeds this. */
  const BLOB_ZIP_SPLIT_AUDIO_BYTES = 150 * 1024 * 1024;
  const ZIP_STREAM_COALESCE_BYTES = 4 * 1024 * 1024;
  const ZIP_STREAM_LOG_EVERY_BYTES = 32 * 1024 * 1024;

  function zipGenerateTimeoutMs(audioBytes) {
    const mb = audioBytes / (1024 * 1024);
    return Math.min(30 * 60_000, Math.max(120_000, 120_000 + mb * 4_000));
  }

  async function pipeJsZipStreamToWriter(zip, writer, opts = {}) {
    const coalesceMax = opts.coalesceBytes ?? ZIP_STREAM_COALESCE_BYTES;
    const logEvery = opts.logEveryBytes ?? ZIP_STREAM_LOG_EVERY_BYTES;
    const logPhase = opts.logPhase || 'zip-stream-chunk';
    const onProgress = opts.onProgress;
    let total = 0;
    let lastLogTotal = 0;
    const parts = [];
    let pending = 0;

    const flushPending = async () => {
      if (!pending) return;
      const out = new Uint8Array(pending);
      let off = 0;
      for (const p of parts) {
        out.set(p, off);
        off += p.byteLength;
      }
      parts.length = 0;
      pending = 0;
      await writer.write(out);
    };

    const maybeLog = () => {
      if (total <= 0) return;
      if (lastLogTotal === 0 || total - lastLogTotal >= logEvery) {
        batchLog(logPhase, { total });
        lastLogTotal = total;
      }
    };

    let writes = 0;
    const flushPendingCounted = async () => {
      const before = pending;
      await flushPending();
      if (before) writes += 1;
    };
    await new Promise((resolve, reject) => {
      const stream = zip.generateInternalStream({ type: 'uint8array', compression: 'STORE' });
      let chain = Promise.resolve();
      stream.on('error', reject);
      stream.on('data', (chunk) => {
        total += chunk?.byteLength || 0;
        parts.push(chunk);
        pending += chunk.byteLength;
        maybeLog();
        if (opts.onChunk) opts.onChunk();
        if (pending >= coalesceMax) {
          chain = chain.then(() => flushPendingCounted());
        }
      });
      stream.on('end', () => {
        chain
          .then(() => flushPending())
          .then(resolve)
          .catch(reject);
      });
      if (onProgress) onProgress({ pct: 98, text: opts.progressText || 'ZIP をパッケージ中…' });
      stream.resume();
    });
    return { total, writes };
  }

  async function zipToBlobViaStream(zip, onProgress, onChunk) {
    const chunks = [];
    let total = 0;
    let lastLogTotal = 0;
    await new Promise((resolve, reject) => {
      const stream = zip.generateInternalStream({ type: 'uint8array', compression: 'STORE' });
      stream.on('error', reject);
      stream.on('data', (chunk) => {
        chunks.push(chunk);
        total += chunk.byteLength;
        if (lastLogTotal === 0 || total - lastLogTotal >= ZIP_STREAM_LOG_EVERY_BYTES) {
          batchLog('zip-blob-chunk', { total });
          lastLogTotal = total;
        }
        if (onChunk) onChunk();
      });
      stream.on('end', resolve);
      if (onProgress) onProgress({ pct: 98, text: 'ZIP をパッケージ中…' });
      stream.resume();
    });
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.byteLength;
    }
    batchLog('zip-blob-assembled', { total });
    return new Blob([out], { type: 'application/zip' });
  }

  async function generateZipBlob(zip, audioBytes, onProgress) {
    let lastChunkAt = Date.now();
    const timeoutMs = zipGenerateTimeoutMs(audioBytes);
    const stallTimer = setInterval(() => {
      const idleMs = Date.now() - lastChunkAt;
      if (idleMs >= 15_000) batchLog('zip-generate-stall', { idleMs, bytes: audioBytes });
    }, 15_000);
    try {
      batchLog('zip-generate-start', { bytes: audioBytes, timeoutMs });
      const blob = await Promise.race([
        zipToBlobViaStream(zip, onProgress, () => {
          lastChunkAt = Date.now();
        }),
        new Promise((_, reject) => {
          setTimeout(
            () => reject(new Error(`ZIP 生成タイムアウト（${Math.round(timeoutMs / 1000)}秒）`)),
            timeoutMs
          );
        }),
      ]);
      batchLog('zip-generate-done', { blobBytes: blob?.size });
      return blob;
    } catch (err) {
      batchLog('zip-generate-error', { message: err?.message || String(err) });
      throw err;
    } finally {
      clearInterval(stallTimer);
    }
  }

  /** StreamSaver: JSZip → WritableStream download (one .zip, no full blob assemble). */
  async function streamZipToStreamDownload(zip, filename, audioBytes, onProgress) {
    const streamSaver = getStreamSaver();
    if (!streamSaver) throw new Error('StreamSaver not loaded');

    batchLog('zip-stream-save-start', { filename, bytes: audioBytes });
    const fileStream = streamSaver.createWriteStream(filename);
    const writer = fileStream.getWriter();
    let total = 0;
    let lastChunkAt = Date.now();
    const timeoutMs = zipGenerateTimeoutMs(audioBytes);
    const stallTimer = setInterval(() => {
      const idleMs = Date.now() - lastChunkAt;
      if (idleMs >= 15_000) batchLog('zip-generate-stall', { idleMs, bytes: audioBytes, streamSaver: true });
    }, 15_000);

    try {
      let pipeTotal = 0;
      let pipeWrites = 0;
      await Promise.race([
        pipeJsZipStreamToWriter(zip, writer, {
          logPhase: 'zip-stream-save-chunk',
          progressText: 'ZIP をストリーム保存中…',
          onProgress,
          onChunk: () => {
            lastChunkAt = Date.now();
          },
        }).then((r) => {
          pipeTotal = r.total;
          pipeWrites = r.writes;
        }),
        new Promise((_, reject) => {
          setTimeout(
            () => reject(new Error(`ZIP ストリーム保存タイムアウト（${Math.round(timeoutMs / 1000)}秒）`)),
            timeoutMs
          );
        }),
      ]);
      await writer.close();
      batchLog('zip-stream-save-done', { total: pipeTotal, writes: pipeWrites });
    } catch (err) {
      batchLog('zip-stream-save-error', { message: err?.message || String(err) });
      try {
        await writer.abort(err);
      } catch (_e) {
        /* ignore */
      }
      throw err;
    } finally {
      clearInterval(stallTimer);
    }
  }

  /** Tampermonkey: File System Access lives on the page window, not the sandbox. */
  function pageWindow() {
    try {
      if (typeof unsafeWindow !== 'undefined') return unsafeWindow;
    } catch (_e) {
      /* ignore */
    }
    return globalThis;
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
    batchLog('zip-stream-start', estimateZipPayload(zip));
    const writer = writable.getWriter();
    try {
      const { total, writes } = await pipeJsZipStreamToWriter(zip, writer, {
        logPhase: 'zip-stream-chunk',
        progressText: 'ZIP をストリーム書き込み…',
        onProgress,
      }).catch((err) => {
        batchLog('zip-stream-error', { message: err?.message || String(err) });
        throw err;
      });
      batchLog('zip-stream-end', { streamBytes: total, writes });
      // writer.close() commits the file; do not call writable.close() while locked
      await writer.close();
      batchLog('zip-stream-closed');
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

    let zip = new JSZip();
    const stats = { products: 0, filesOk: 0, filesFail: 0, audioBytes: 0 };
    const useStreamSaverDownload = !opts.zipWritable && !!opts.streamSaverFileName;
    const useBlobSplit = !opts.zipWritable && !useStreamSaverDownload;
    let partAudioBytes = 0;
    let zipPartsEmitted = 0;

    async function flushBlobPart(isFinal) {
      if (partAudioBytes === 0) return;
      zipPartsEmitted += 1;
      const part = zipPartsEmitted;
      const multi = zipPartsEmitted > 1 || !isFinal;
      batchLog('zip-split-flush', { part, bytes: partAudioBytes, multi });
      onProgress({ pct: 96, text: multi ? `ZIP パート ${part} を生成中…` : 'ZIP を生成中…' });
      let blob;
      try {
        blob = await generateZipBlob(zip, partAudioBytes, onProgress);
      } catch (err) {
        throw new Error(
          `ZIP パート ${part} 失敗: ${err?.message || err}（フィルタを減らすか Chromium で保存先指定を試してください）`
        );
      }
      if (typeof opts.onZipPart === 'function') {
        await opts.onZipPart(blob, { part, multi });
      }
      zip = new JSZip();
      partAudioBytes = 0;
      await sleep(800);
    }

    if (useStreamSaverDownload) {
      batchLog('zip-stream-save-mode', { file: opts.streamSaverFileName });
    } else if (useBlobSplit) {
      batchLog('zip-split-enabled', { maxPartBytes: BLOB_ZIP_SPLIT_AUDIO_BYTES });
    }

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
          const raw = await fetchBinary(url);
          const binary = normalizeZipBinary(raw);
          if (!binary) throw new Error('empty audio buffer');
          batchLog('file-added', { fileId: file.fileId, bytes: binary.byteLength });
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
          if (
            useBlobSplit &&
            partAudioBytes > 0 &&
            partAudioBytes + binary.byteLength > BLOB_ZIP_SPLIT_AUDIO_BYTES
          ) {
            await flushBlobPart(false);
          }
          zip.file(zipPath, binary, { binary: true });
          stats.filesOk += 1;
          stats.audioBytes += binary.byteLength;
          partAudioBytes += binary.byteLength;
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

    const payload = estimateZipPayload(zip);
    batchLog('zip-entries-ready', {
      stats,
      files: stats.filesOk,
      bytes: stats.audioBytes,
      mb: Math.round((stats.audioBytes / (1024 * 1024)) * 10) / 10,
      jszipEstimate: payload,
      path: opts.zipWritable ? 'stream' : useStreamSaverDownload ? 'stream-saver' : 'blob-split',
      zipParts: useStreamSaverDownload ? 1 : zipPartsEmitted + (partAudioBytes > 0 ? 1 : 0),
    });

    if (opts.zipWritable) {
      await streamZipToWritable(zip, opts.zipWritable, onProgress);
      onProgress({ pct: 100, text: '保存完了' });
      return { stats, streamed: true };
    }

    if (useStreamSaverDownload) {
      onProgress({ pct: 97, text: 'ZIP をストリーム保存中…' });
      try {
        await streamZipToStreamDownload(zip, opts.streamSaverFileName, stats.audioBytes, onProgress);
        onProgress({ pct: 100, text: 'ダウンロード完了' });
        return { stats, streamSaved: true };
      } catch (err) {
        if (typeof opts.onZipPart !== 'function') throw err;
        batchLog('zip-stream-save-fallback', { message: err?.message || String(err) });
        onProgress({ pct: 97, text: 'ストリーム失敗、ZIP を生成中…' });
        const blob = await generateZipBlob(zip, stats.audioBytes, onProgress);
        await opts.onZipPart(blob, { part: 1, multi: false });
        onProgress({ pct: 100, text: 'ダウンロード準備完了' });
        return { stats, zipParts: 1, streamFallback: true };
      }
    }

    onProgress({ pct: 97, text: 'ZIP を生成中…' });
    if (partAudioBytes > 0) await flushBlobPart(true);
    onProgress({
      pct: 100,
      text: zipPartsEmitted > 1 ? `ZIP ${zipPartsEmitted} パート保存完了` : 'ダウンロード準備完了',
    });
    return { stats, zipParts: zipPartsEmitted };
  }

  function safeFileToken(str, maxLen = 36) {
    return (str || '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, maxLen);
  }

  function buildZipFileName(format, filterInfo = {}, partInfo) {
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
    if (partInfo?.multi) segments.push(`part${partInfo.part}`);
    let name = `${segments.join('-')}.zip`;
    if (name.length > 200) name = `${name.slice(0, 196)}.zip`;
    return name;
  }

  function saveZipBlob(blob, format, filterInfo, partInfo) {
    const name = buildZipFileName(format, filterInfo, partInfo);
    batchLog('zip-save-start', { name, blobBytes: blob?.size });
    const url = URL.createObjectURL(blob);
    const revoke = () => {
      try {
        URL.revokeObjectURL(url);
      } catch (_e) {
        /* ignore */
      }
    };
    if (typeof GM_download === 'function') {
      try {
        GM_download(url, name);
        batchLog('zip-save-gm-download', { name });
        setTimeout(revoke, 120_000);
        return;
      } catch (err) {
        console.warn('[holo-batch] GM_download', err);
        batchLog('zip-save-gm-download-fail', { message: err?.message || String(err) });
      }
    }
    const doc = pageWindow().document;
    const a = doc.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    doc.body.appendChild(a);
    a.click();
    a.remove();
    batchLog('zip-save-anchor-click', { name });
    setTimeout(revoke, 120_000);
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

    batchLog('run-start', { version: batchVersion(), items: items.length, zipName, env: batchEnv() });

    const win = pageWindow();
    if (typeof win.showSaveFilePicker === 'function') {
      try {
        batchLog('save-picker-open');
        const handle = await win.showSaveFilePicker({
          suggestedName: zipName,
          types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }],
        });
        buildOpts.zipWritable = await handle.createWritable();
        batchLog('save-picker-ok', { stream: true });
      } catch (err) {
        if (err?.name === 'AbortError') return { cancelled: true };
        console.warn('[holo-batch] showSaveFilePicker', err);
        batchLog('save-picker-fail', { name: err?.name, message: err?.message });
      }
    } else if (getStreamSaver()) {
      batchLog('save-picker-unavailable', { path: 'stream-saver' });
    } else {
      batchLog('save-picker-unavailable', { path: 'blob-split' });
    }
    if (!buildOpts.zipWritable) {
      buildOpts.onZipPart = (blob, partInfo) => saveZipBlob(blob, format, filterMeta, partInfo);
      if (getStreamSaver()) buildOpts.streamSaverFileName = zipName;
    }

    const result = await buildFilteredZip(items, format, buildOpts);
    batchLog('run-done', {
      streamed: !!result.streamed,
      streamSaved: !!result.streamSaved,
      streamFallback: !!result.streamFallback,
      stats: result.stats,
      zipParts: result.zipParts,
      blobBytes: result.blob?.size,
    });
    return { cancelled: false, stats: result.stats, streamed: !!result.streamed, zipParts: result.zipParts };
  }

  globalThis.HoloLibraryBatchZip = { runFromVisibleItems, buildFilteredZip };
})();