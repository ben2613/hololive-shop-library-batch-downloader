# Tampermonkey / Violentmonkey userscript

Hybrid repo: **the same** `src/*.js` run in the MV3 extension and in the userscript bundle. Only `background.js` (extension) vs `holo-gm.js` (userscript) differs for CloudFront fetch. See [structure.md](structure.md).

The **built** `hololive-shop-batch.user.js` is **not** in git — only published as a [GitHub Release](https://github.com/ben2613/hololive-shop-library-batch-downloader/releases) asset (CI on `master`).

## Local build

```bash
./userscript/build.sh
```

Writes `userscript/hololive-shop-batch.user.js` locally (gitignored). Talent JSON is not inlined.

Optional talent URL while testing a branch:

```bash
HOLO_TALENT_URL='https://cdn.jsdelivr.net/gh/ben2613/hololive-shop-library-batch-downloader@your-branch/assets/talent-structure.json' ./userscript/build.sh
```

## Install (auto-update)

1. [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. After the first **Release** exists on `master`, open:

   **https://github.com/ben2613/hololive-shop-library-batch-downloader/releases/latest/download/hololive-shop-batch.user.js**

   Tampermonkey should offer **Install**. `@updateURL` / `@downloadURL` point at that same `releases/latest/download/…` URL.

   Pasting a local file does not auto-update unless you set an update URL in script settings.

3. Allow `@connect` for CloudFront, jsDelivr, and GitHub when prompted.
4. Log in on [shop.hololivepro.com](https://shop.hololivepro.com).

### Updates

Tampermonkey checks the install URL periodically (**Dashboard → Check for userscript updates**). When a new Release has a higher `@version` in the file, you get an update.

**Bump `version` in `manifest.json`** when you want users to see an update (`@version` → `{version}-userscript`).

Talent JSON (`@resource`) comes from jsDelivr `assets/talent-structure.json` on `master`; it refreshes when users update the script after you merge asset changes.

## CI (maintainer)

On push to **`master`** touching `src/`, `assets/`, `manifest.json`, or `userscript/build.sh`, [`.github/workflows/userscript-release.yml`](../.github/workflows/userscript-release.yml) runs `./userscript/build.sh` and uploads the bundle to GitHub Release tag `userscript-v{manifest.version}` (replaces asset if the tag already exists).

## Shared vs split

| Piece | Extension | Userscript |
|-------|-----------|------------|
| Shop logic | `src/*.js` in `manifest.json` | Same files concatenated by `build.sh` |
| Talent tree | `assets/talent-structure.json` + `getURL` | `@resource` → jsDelivr `assets/…` on `master` |
| CloudFront | `background.js` | `userscript/holo-gm.js` |
| JSZip | `vendor/jszip.min.js` | `@require` jsDelivr |
| Built bundle | — | GitHub Release only (not in repo) |