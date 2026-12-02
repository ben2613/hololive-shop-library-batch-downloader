# Tampermonkey / Violentmonkey userscript

Hybrid repo: **the same** `library-*.js`, `content.js`, and `order-item-parse.js` run in the MV3 extension and in the userscript bundle. Only `background.js` (extension) vs `holo-gm.js` (userscript) differs for CloudFront fetch.

## Build

```bash
./userscript/build.sh
```

Output: `userscript/hololive-shop-batch.user.js` (~45 KB; no inlined talent JSON).

Optional: point talent at another ref while testing:

```bash
HOLO_TALENT_URL='https://cdn.jsdelivr.net/gh/ben2613/hololive-shop-library-batch-downloader@your-branch/talent-structure.json' ./userscript/build.sh
```

## Install

1. [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install from `userscript/hololive-shop-batch.user.js` (paste or open file).
3. Allow `@connect` for CloudFront / jsDelivr when prompted.
4. Log in on [shop.hololivepro.com](https://shop.hololivepro.com).

## Shared vs split

| Piece | Extension | Userscript |
|-------|-----------|------------|
| Shop logic | Root `*.js` in `manifest.json` | Same files concatenated by `build.sh` |
| Talent tree | `talent-structure.json` + `getURL` | `@resource talentStructure` → same JSON on jsDelivr (`master`) |
| CloudFront | `background.js` | `userscript/holo-gm.js` (`GM_xmlhttpRequest`) |
| JSZip | `vendor/jszip.min.js` | `@require` jsDelivr |

Change feature code once at repo root → reload extension **or** re-run `build.sh` and bump the script in Tampermonkey.

After regenerating `talent-structure.json`, bump `@version` in the built script (re-run `build.sh`) so managers re-fetch the `@resource`.

## Layout

| Path | Role |
|------|------|
| `userscript/build.sh` | Meta + bundle root scripts |
| `userscript/holo-gm.js` | Userscript-only privileged fetch |
| Root `library-*.js` | Dual mode: extension APIs or `HoloGmFetch` / `GM_getResourceText` |