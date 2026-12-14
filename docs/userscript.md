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
4. **Log in** on [shop.hololivepro.com](https://shop.hololivepro.com) (session required for library merge and ZIP).
5. **Library WAV ZIP:** accept the **save file** prompt when offered (Firefox needs this via the page window — avoid dismissing). If you only see `97% ZIP を生成中…` for a long time, **filter fewer items** (in-memory ZIP) or use **Chromium**.

Use the userscript **or** the MV3 extension, not both — duplicate UI otherwise.

### Updates

Tampermonkey checks the install URL periodically (**Dashboard → Check for userscript updates**). When a new Release has a higher `@version` in the file, you get an update.

### Version bumps (important)

| Change | Bump `manifest.json` `version`? |
|--------|----------------------------------|
| New features / fixes in `src/` that users should install | **Yes** — `@version` becomes `{version}-userscript` |
| Re-upload same version to fix a broken Release asset only | **No** — use **Run workflow**; users may need manual re-install |
| Talent JSON only (`assets/talent-structure.json`) | Optional — bumps prompt everyone to refresh `@resource` |

Re-pushing the same `version` with new code but **without** bumping → CI replaces the Release file, but Tampermonkey may **not** offer an update.

Talent JSON (`@resource`) comes from jsDelivr `assets/talent-structure.json` on `master`; it refreshes when users update the script after you merge asset changes.

## Debug ZIP stuck at 97%

Open DevTools → **Console**, filter **`[holo-batch]`**, run WAV ZIP again. **`run-start`** includes **`version`** (e.g. `3.1.7-userscript`) so you can confirm Tampermonkey picked up the release. Also type `HoloBatchDebug` after a run (last phase + timings).

| Log | Meaning |
|-----|---------|
| `save-picker-unavailable` + `zip-stream-save-mode` | **StreamSaver**: one ZIP streamed to Downloads (no full blob) |
| `save-picker-unavailable` + `zip-split-enabled` | No StreamSaver: split ZIP (~150 MB audio/part) |
| `zip-split-flush` / `zip-split-enabled` | Part ZIP built and saved (stream-to-disk not used) |
| `zip-stream-save-chunk` | Progress every ~32 MB (`writes` = coalesced 4 MB blocks in `zip-stream-save-done`) |
| `save-picker-ok` | Streaming to disk (`98% ストリーム`) |
| `zip-generate-start` + `mb` | Payload size before JSZip builds blob |
| `zip-generate-stall` | No progress ≥15s (often memory) |
| `zip-generate-progress` | JSZip still working |
| `zip-save-*` | Download step after blob built |

## CI (maintainer)

On push to **`master`** touching `src/`, `assets/`, `manifest.json`, or `userscript/build.sh`, [`.github/workflows/userscript-release.yml`](../.github/workflows/userscript-release.yml) runs `./userscript/build.sh` and uploads the bundle to GitHub Release tag `userscript-v{manifest.version}` (replaces asset if the tag already exists).

**Re-release without a code change** (failed job, broken asset): GitHub → **Actions** → **Userscript build & release** → **Run workflow** on `master`. Same `version` → overwrites the asset on tag `userscript-v{X}`; tell users to re-install only if Tampermonkey did not pick up the file.

Pull requests run [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) (syntax checks + userscript build smoke test).

## Shared vs split

| Piece | Extension | Userscript |
|-------|-----------|------------|
| Shop logic | `src/*.js` in `manifest.json` | Same files concatenated by `build.sh` |
| Talent tree | `assets/talent-structure.json` + `getURL` | `@resource` → jsDelivr `assets/…` on `master` |
| CloudFront | `background.js` | `userscript/holo-gm.js` |
| JSZip | `vendor/jszip.min.js` (**3.10.1**) | `@require` jsDelivr **3.10.1** |
| Built bundle | — | GitHub Release only (not in repo) |