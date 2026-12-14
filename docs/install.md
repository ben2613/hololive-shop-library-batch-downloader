# Install (development)

## Before you try

- **Log in** at [shop.hololivepro.com](https://shop.hololivepro.com). The library and downloads use your session cookies.
- This tool batch-downloads **digital goods from your account**. Use it only in line with the shop’s terms and your own risk tolerance.
- **Library WAV ZIP (Chromium):** you may get a **Save as** dialog for the `.zip` (`showSaveFilePicker`). Pick a path with enough free space. Dismiss → falls back to a default download folder.
- **Firefox:** streamed save-to-disk is less reliable; ZIP may download via a single large browser download instead.

## Extension steps

1. `chrome://extensions` or `about:debugging` → load unpacked / temporary add-on  
2. Select the **repo root** (folder that contains `manifest.json`)  
3. **Library list** (`/apps/downloads/orders/{customer_id}`): filters and ZIP batch run automatically  
4. **Detail pages** (`.../order_items/...`): floating MP3/WAV panel from `src/content.js`

After changing `manifest.json`, `background.js`, or anything under `src/`, **reload the extension**, then reload the shop tab.

Use **either** the extension **or** the Tampermonkey userscript ([userscript.md](userscript.md)), not both on the same browser profile.

## Background script (browser difference)

Library ZIP downloads call `background.js` to fetch CloudFront without page CORS.

| Browser | Notes |
|---------|--------|
| **Chrome / Edge / Brave** | `manifest.json` uses MV3 `"service_worker": "background.js"`. |
| **Firefox** | Recent Firefox (MV3) also accepts `service_worker`. If an older build only allows `background.scripts`, temporarily replace the `background` block with `"scripts": ["background.js"]` (not valid in Chrome). |

Large files use **`runtime.connect`** chunk streaming when possible; `sendMessage` + base64 is the fallback. See [library-batch.md](library-batch.md).