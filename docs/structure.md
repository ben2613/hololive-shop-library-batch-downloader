# Repository layout

```
.
├── manifest.json           # MV3 — load unpacked from repo root
├── background.js           # Extension only: CloudFront fetch (service worker)
├── vendor/jszip.min.js     # Extension only (userscript uses jsDelivr @require)
├── assets/
│   └── talent-structure.json
├── src/                    # Shared by extension + userscript
│   ├── content.js          # Order-item detail: MP3/WAV panel
│   ├── order-item-parse.js
│   ├── library-batch-download.js
│   └── library-list.js
├── userscript/
│   ├── build.sh
│   ├── holo-gm.js          # Userscript only: GM_xmlhttpRequest
│   └── hololive-shop-batch.user.js   # gitignored; CI → GitHub Release
├── legacy/                 # Not in manifest (old popup experiment)
└── docs/
```

| Change | Extension | Userscript |
|--------|-----------|------------|
| Feature logic | Edit `src/` | Same — re-run `userscript/build.sh` |
| Talent catalog | Edit `assets/talent-structure.json` | `@resource` on jsDelivr `assets/…` |
| CORS fetch | `background.js` | `userscript/holo-gm.js` |