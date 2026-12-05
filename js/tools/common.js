/* Shared helpers for Drakiverse Tools. Files are read in this tab only: nothing is uploaded, nothing is stored.
   File names and other text from the visitor are only ever set with textContent, never as HTML. */
export const $ = (s, r = document) => r.querySelector(s);

export function el(tag, cls, parent, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  if (parent) parent.appendChild(e);
  return e;
}

export function fmtSize(n) {
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
  return (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB';
}

// A download name built from the visitor's file name: no folders, no odd characters, a sensible length.
export function outName(original, suffix, ext) {
  const base = String(original || 'file').replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().slice(0, 60) || 'file';
  return base + suffix + '.' + ext;
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// The drop zone: tap to choose, or drag files onto it. Only files whose type passes `accept` are kept.
export function dropZone(zone, input, accept, onFiles) {
  const take = list => { const ok = [...list].filter(accept); if (ok.length) onFiles(ok); else status('That file type isn’t supported here.', true); };
  input.addEventListener('change', () => { take(input.files); input.value = ''; });
  zone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.remove('over'); }));
  zone.addEventListener('drop', e => take(e.dataTransfer.files));
}

export function status(msg, isErr) {
  const s = $('#status'); if (!s) return;
  s.textContent = msg || ''; s.classList.toggle('err', !!isErr);
}

export function progress(frac) {
  const b = $('#bar'); if (!b) return;
  b.style.display = frac == null ? 'none' : 'block';
  b.firstElementChild.style.width = Math.round((frac || 0) * 100) + '%';
}

// Is this really a PDF? (Checks the first bytes, not the name.)
export async function isPdf(file) {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const s = String.fromCharCode(...head);
  return s.includes('%PDF-');
}

export const MAX = 150 * 1048576; // 150 MB per file keeps phones from running out of memory

// pdf-lib is a classic script (it sets window.PDFLib), so it is added only when a tool needs it.
let pdfLibP = null;
export function loadPdfLib() {
  if (!pdfLibP) pdfLibP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = '/js/lib/pdf-lib.min.js';
    s.onload = () => res(window.PDFLib); s.onerror = () => rej(new Error('pdf-lib did not load'));
    document.head.appendChild(s);
  });
  return pdfLibP;
}

// PDF.js, with eval turned off (the site's CSP forbids it) and its helpers served from this site.
let pdfjsP = null;
export function loadPdfJs() {
  if (!pdfjsP) pdfjsP = import('/js/lib/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = '/js/lib/pdfjs/pdf.worker.min.mjs'; return m; });
  return pdfjsP;
}
export const PDFJS_OPTS = { isEvalSupported: false, wasmUrl: '/js/lib/pdfjs/wasm/', standardFontDataUrl: '/js/lib/pdfjs/standard_fonts/', cMapUrl: '/js/lib/pdfjs/cmaps/', cMapPacked: true, enableXfa: false };

// "1-3, 5, 8-" → [0,1,2,4,7,…] (0-based, sorted, no repeats). Throws a plain-English message when it can't be read.
export function parseRanges(text, max) {
  const out = new Set(), parts = String(text).split(',').map(p => p.trim()).filter(Boolean);
  if (!parts.length) throw new Error('Type the page numbers, like 1-3, 5');
  for (const p of parts) {
    const m = /^(\d{1,6})?\s*(?:(-)\s*(\d{1,6})?)?$/.exec(p);
    if (!m || (!m[1] && !m[3])) throw new Error('“' + p.slice(0, 20) + '” isn’t a page number or a range like 2-5');
    const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : max) : a;
    if (a < 1 || b < 1 || a > max || b > max) throw new Error('This PDF has ' + max + ' page' + (max === 1 ? '' : 's') + '. Page ' + Math.max(a, b) + ' doesn’t exist.');
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(i - 1);
  }
  return [...out].sort((x, y) => x - y);
}

let zipP = null;
export function loadJsZip() {
  if (!zipP) zipP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/lib/jszip.min.js'; s.onload = () => res(window.JSZip); s.onerror = () => rej(new Error('jszip did not load')); document.head.appendChild(s); });
  return zipP;
}

// One PDF in: checks it, lists it, shows the options. ready(file) is called with the checked file.
export function onePdf(ready) {
  dropZone($('#drop'), $('#file'), f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), async ([f]) => {
    const r = $('#result'); if (r) r.style.display = 'none';
    if (f.size > MAX) return status('That PDF is over 150 MB, too big to handle safely in a browser.', true);
    if (!(await isPdf(f))) return status('That file isn’t a PDF.', true);
    status('');
    const ul = $('#files'); ul.textContent = ''; const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtSize(f.size));
    $('#opts').hidden = false; ready(f);
  });
}

// One image in: decodes it (turned the right way up) and hands back the bitmap.
export function oneImage(ready, maxPx = 50e6) {
  dropZone($('#drop'), $('#file'), f => /^image\//.test(f.type), async ([f]) => {
    const r = $('#result'); if (r) r.style.display = 'none';
    if (f.size > 60 * 1048576) return status('That image is over 60 MB, too big to handle in a browser.', true);
    let bmp; try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { return status('That image couldn’t be opened. Your browser may not support this format.', true); }
    if (bmp.width * bmp.height > maxPx) return status('That image is too large (over ' + Math.round(maxPx / 1e6) + ' megapixels) to handle here.', true);
    status(''); $('#opts').hidden = false; ready(f, bmp);
  });
}

export function canvasBlob(c, type, q) { return new Promise(r => c.toBlob(r, type, q)); }
export const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf', 'application/zip': 'zip' };

// Show the result box with a headline and a line of detail, and wire the download button to this blob.
let current = null;
export function showResult(blob, name, big, detail) {
  current = { blob, name };
  $('#saved').textContent = big; $('#sizes').textContent = detail || '';
  $('#result').style.display = 'block';
}
document.addEventListener('click', e => { if (e.target && e.target.id === 'dl' && current && $('#result')) download(current.blob, current.name); });

export async function copyText(text, btn) {
  try { await navigator.clipboard.writeText(text); const t = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = t; }, 1400); }
  catch (e) { status('Your browser blocked copying. Select the text and copy it yourself.', true); }
}

// pdf-lib's built-in fonts only know Western letters; anything else becomes "?" (callers tell the visitor when that happens).
export const safePdf = s => String(s).replace(/[^\x20-\x7E -ÿ€–—‘’“”•…\n]/g, '?');

// A fair random whole number from 0 to n-1, from the browser's secure random source.
export function randInt(n) {
  const lim = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
}

// Numbers typed by the visitor: commas and spaces allowed, anything odd gives NaN instead of an error.
export function num(v) { const n = parseFloat(String(v).replace(/[,\s]/g, '')); return Number.isFinite(n) ? n : NaN; }

// Bytes of a file whose first bytes we trust only after checking them.
export const bytesOf = async f => new Uint8Array(await f.arrayBuffer());

// The PDF loaded for preview: PDF.js document plus its loading task (destroy the task when done).
export async function openPdfJs(bytes, password) {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ ...PDFJS_OPTS, data: bytes.slice(), password });
  return { pdfjs, task, doc: await task.promise };
}

// Draw one page of a PDF.js document into a canvas at the given CSS width.
export async function renderPage(doc, n, canvas, cssW, dpr = Math.min(2, window.devicePixelRatio || 1)) {
  const page = await doc.getPage(n), v1 = page.getViewport({ scale: 1 }), k = cssW / v1.width * dpr, vp = page.getViewport({ scale: k });
  canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
  return { page, v1, k };
}

// Every page redrawn as a JPEG picture and put in a new PDF (used to flatten, and to unlock files we can't decrypt directly).
export async function rasterPdf(bytes, { dpi = 150, q = 0.85, password } = {}) {
  const [{ task, doc }, { PDFDocument }] = await Promise.all([openPdfJs(bytes, password), loadPdfLib()]);
  const out = await PDFDocument.create(), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      status('Page ' + i + ' of ' + doc.numPages + '…');
      const page = await doc.getPage(i), base = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: Math.min(dpi / 72, Math.sqrt(16e6 / (base.width * base.height))) });
      canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
      const img = await out.embedJpg(new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', q)).arrayBuffer()));
      out.addPage([base.width, base.height]).drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
      page.cleanup(); progress(i / doc.numPages);
    }
  } finally { canvas.width = canvas.height = 0; await task.destroy(); }
  return out.save({ useObjectStreams: true });
}

// Was this a password problem? (PDF.js and pdf-lib report it differently.)
export const isPwError = e => !!e && (e.name === 'PasswordException' || /encrypt|password/i.test(String(e.message)));

// Read a PDF with pdf-lib, turning its errors into plain English.
export async function pdfLibLoad(bytes, opts = {}) {
  const { PDFDocument } = await loadPdfLib();
  try { return await PDFDocument.load(bytes, { updateMetadata: false, ...opts }); }
  catch (e) { throw new Error(isPwError(e) ? 'This PDF is password-protected. Use “Unlock PDF” first if you know the password.' : 'This PDF couldn’t be read. It may be damaged.'); }
}
