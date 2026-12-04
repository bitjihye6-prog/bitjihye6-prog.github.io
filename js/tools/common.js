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
