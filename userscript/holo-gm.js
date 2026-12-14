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
          const raw = resp.response;
          if (!raw || !raw.byteLength) {
            reject(new Error('empty response'));
            return;
          }
          // Copy so JSZip (userscript scope) owns bytes; Firefox GM buffer can confuse JSZip.
          const copy = new Uint8Array(raw.byteLength);
          copy.set(new Uint8Array(raw));
          resolve(copy.buffer);
        },
        onerror: () => reject(new Error('GM_xmlhttpRequest failed')),
        ontimeout: () => reject(new Error('GM_xmlhttpRequest timeout')),
      });
    });
  }

  globalThis.HoloGmFetch = { binary: gmBinary };
})();