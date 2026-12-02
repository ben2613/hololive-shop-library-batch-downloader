# Tampermonkey / Violentmonkey userscript

Hybrid repo: **the same** `src/*.js` run in the MV3 extension and in the userscript bundle. Only `background.js` (extension) vs `holo-gm.js` (userscript) differs for CloudFront fetch. See [structure.md](structure.md).

## Build

```bash
./userscript/build.sh
```

Output: `userscript/hololive-shop-batch.user.js` (~45 KB; no inlined talent JSON).

Optional: point talent at another ref while testing:

```bash
HOLO_TALENT_URL='https://cdn.jsdelivr.net/gh/ben2613/hololive-shop-library-batch-downloader@your-branch/assets/talent-structure.json' ./userscript/build.sh
```

## Install

1. [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install from `userscript/hololive-shop-batch.user.js` (paste or open file).
3. Allow `@connect` for CloudFront / jsDelivr when prompted.
4. Log in on [shop.hololivepro.com](https://shop.hololivepro.com).

## Shared vs split

| Piece | Extension | Userscript |
|-------|-----------|------------|
| Shop logic | `src/*.js` in `manifest.json` | Same files concatenated by `build.sh` |
| Talent tree | `assets/talent-structure.json` + `getURL` | `@resource talentStructure` → same JSON on jsDelivr (`master`) |
| CloudFront | `background.js` | `userscript/holo-gm.js` (`GM_xmlhttpRequest`) |
| JSZip | `vendor/jszip.min.js` | `@require` jsDelivr |

Change feature code once in `src/` → reload extension **or** re-run `build.sh` and bump the script in Tampermonkey.

After regenerating `assets/talent-structure.json`, merge to `master`, then re-run `build.sh` and update the script in Tampermonkey so `@version` bumps and `@resource` re-fetches from jsDelivr (`@master`).

Until `assets/` is on `master`, set `HOLO_TALENT_URL` to your branch when building (see above).