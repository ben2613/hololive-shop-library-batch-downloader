# Vendor

| File | Version | Notes |
|------|---------|--------|
| `jszip.min.js` | **3.10.1** | Keep in sync with userscript `@require` (`npm/jszip@3.10.1` on jsDelivr). CI checks the header comment in this file. |

To refresh (only when intentionally upgrading):

```bash
curl -fsSL -o vendor/jszip.min.js https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js
head -3 vendor/jszip.min.js   # should say JSZip v3.10.1
```