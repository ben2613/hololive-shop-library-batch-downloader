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
2. **For auto-updates:** install from a URL (after merge to `master`), e.g. open in the browser:

   `https://cdn.jsdelivr.net/gh/ben2613/hololive-shop-library-batch-downloader@master/userscript/hololive-shop-batch.user.js`

   Tampermonkey should offer **Install**. The script header includes `@updateURL` / `@downloadURL` on that same URL.

   Local file install (paste / open `hololive-shop-batch.user.js`) works but **does not** get remote updates unless you add the URL yourself in the script settings.

3. Allow `@connect` for CloudFront / jsDelivr when prompted.
4. Log in on [shop.hololivepro.com](https://shop.hololivepro.com).

### Updates

Tampermonkey checks the install URL periodically (and on **Dashboard → Check for userscript updates**). When `@version` in the hosted file is newer than yours, it offers or applies an update.

### Maintainer workflow (CI)

On push to **`master`** (when `src/`, `assets/`, `manifest.json`, or `userscript/build.sh` change), [`.github/workflows/userscript-release.yml`](../.github/workflows/userscript-release.yml):

1. Runs `./userscript/build.sh`
2. Commits `userscript/hololive-shop-batch.user.js` if it changed (`[skip ci]` — does not re-trigger)
3. Creates or updates GitHub Release tag `userscript-v{manifest.version}` with the `.user.js` asset

Bump **`version`** in `manifest.json` when you want Tampermonkey users to see an update (`@version` becomes `{version}-userscript`).

Talent JSON on jsDelivr refreshes when you merge `assets/talent-structure.json` to `master` and users update the script (`@resource` is re-read on script update).

### Install from GitHub Release (optional)

`https://github.com/ben2613/hololive-shop-library-batch-downloader/releases/latest/download/hololive-shop-batch.user.js`

Release assets are not auto-linked in `@updateURL` (that URL stays jsDelivr `@master`). Use Release for a manual download or pin a version.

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