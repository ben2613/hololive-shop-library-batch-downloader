# Hololive 語音批量下載器

Browser extension and optional Tampermonkey userscript for batch-downloading voice files on [shop.hololivepro.com](https://shop.hololivepro.com) (content you already purchased).

**Pick one install method** — use the **extension** if you develop or want MV3 background fetch; use the **userscript** if you only want Tampermonkey + GitHub Releases. Do not run both unless you enjoy duplicate sidebars.

## Quick start

### Browser extension

1. **Chrome / Edge / Brave:** `chrome://extensions` → Developer mode → **Load unpacked** → this repo folder.
2. **Firefox:** `about:debugging` → **This Firefox** → **Load Temporary Add-on** → `manifest.json` in this folder.
3. Log in to the shop, open your **digital library** (`/apps/downloads/orders/{customerId}`) or an **order item** detail page.
4. Reload the tab after you reload the extension.

### Tampermonkey userscript

Install from [GitHub Releases](https://github.com/ben2613/hololive-shop-library-batch-downloader/releases/latest/download/hololive-shop-batch.user.js) (built on merge to `master`; bundle not stored in git). See [docs/userscript.md](docs/userscript.md).

You must be **logged in** to the shop. **Library WAV ZIP** on Chromium may prompt for a **save location** (`showSaveFilePicker`); cancel falls back to a normal download. **Firefox** may not offer the streamed save picker — expect a blob download instead.

## What it does (short)

| Page | Behavior |
|------|----------|
| **Library list** | Merge all pages, filter by title + talent, **WAV ZIP** for visible rows |
| **Order item detail** | Floating panel — sequential **MP3 / WAV** via the shop download menu |

MP3 **library ZIP** is not supported (signed URLs only after the per-track menu). Use the detail-page panel for MP3.

## Repository layout

Shared shop logic lives in [`src/`](src/); talent data in [`assets/`](assets/). See [docs/structure.md](docs/structure.md).

## Documentation

| Doc | Contents |
|-----|----------|
| [docs/structure.md](docs/structure.md) | Folders, extension vs userscript |
| [docs/features.md](docs/features.md) | Files in the repo, library UI, detail UI, which script runs where |
| [docs/library-batch.md](docs/library-batch.md) | Phases 1–3, ZIP workflow, probe / debugging, Chrome background fetch |
| [docs/talent-structure.md](docs/talent-structure.md) | Regenerating `assets/talent-structure.json` from `/pages/talent` |
| [docs/install.md](docs/install.md) | Dev install, `background.js` / Firefox vs Chromium |

## Credits

Initial project was done by **DW**, with **Google Gemini**.