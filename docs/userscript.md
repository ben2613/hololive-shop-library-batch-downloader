# Tampermonkey / Violentmonkey userscript

The extension can be installed as a **userscript** (no unpacked extension folder).

## Build the installable script

```bash
./userscript/build.sh
```

Output: `userscript/hololive-shop-batch.user.js` (bundles talent JSON + shop logic).

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) from your browser’s extension store.
2. Open `userscript/hololive-shop-batch.user.js` in the browser (or Tampermonkey → **Create new script** → paste file contents → save).
3. Confirm **@connect** includes `cloudfront.net` when prompted.
4. Log in to [shop.hololivepro.com](https://shop.hololivepro.com), open the library or an order-item page.

After edits to extension sources, re-run `build.sh` and update the script in Tampermonkey (or enable automatic updates if you host the `.user.js` on a raw URL).

## vs extension

| | Extension | Userscript |
|--|-----------|------------|
| CloudFront fetch | `background.js` | `GM_xmlhttpRequest` (`userscript/holo-gm.js`) |
| Talent tree | `talent-structure.json` web_accessible | Inlined at build time |
| JSZip | `vendor/jszip.min.js` | `@require` from jsDelivr |
| Streamed ZIP save | `showSaveFilePicker` | Same (page context) |

Library MP3 ZIP is still unsupported; detail-page MP3 batch is unchanged.

## Source layout

| Path | Role |
|------|------|
| `userscript/build.sh` | Bundle meta + sources |
| `userscript/holo-gm.js` | Privileged binary fetch |
| `userscript/lib/library-*.js` | Forks of extension scripts (no `chrome.*`) |
| `order-item-parse.js`, `content.js` | Shared with extension (unchanged) |