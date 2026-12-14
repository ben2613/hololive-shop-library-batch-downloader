// JSZip calls setImmediate; Tampermonkey sandbox never flushes it (generateAsync hangs at 0%).
// https://github.com/Stuk/jszip/issues/934 — load before @require JSZip.
globalThis.setImmediate = globalThis.setTimeout.bind(globalThis);