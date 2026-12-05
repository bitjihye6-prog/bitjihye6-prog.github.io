/* Sign PDF: draw a signature (or use a picture of one), tap where it goes on each page, and save. All in this tab. */
import { $, status, onePdf, openPdfJs, renderPage, pdfLibLoad, loadPdfLib, showResult, outName, fmtSize, bytesOf, progress } from './common.js';

let file = null, bytes = null, pdf = null, n = 1, shot = null, size = 0.3, ink = '#0b1f4d';
const place = new Map();           // page number → { x, y } centre of the signature, as a share of the page
const pv = $('#pv'), pad = $('#pad'), pctx = pad.getContext('2d');

// ── the signature pad ──
function fitPad() { const r = pad.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; const old = pad.width ? pctx.getImageData(0, 0, pad.width, pad.height) : null; pad.width = Math.round(r.width * d); pad.height = Math.round(r.height * d); if (old) pctx.putImageData(old, 0, 0); }
let last = null;
pad.addEventListener('pointerdown', e => { fitPad0(); pad.setPointerCapture(e.pointerId); last = pt(e); dot(last); });
pad.addEventListener('pointermove', e => { if (!last) return; const p = pt(e); pctx.strokeStyle = ink; pctx.lineWidth = 2.6 * (pad.width / pad.clientWidth); pctx.lineCap = pctx.lineJoin = 'round'; pctx.beginPath(); pctx.moveTo(last.x, last.y); pctx.lineTo(p.x, p.y); pctx.stroke(); last = p; });
['pointerup', 'pointercancel'].forEach(t => pad.addEventListener(t, () => { if (last) { last = null; trim(); } }));
const pt = e => { const r = pad.getBoundingClientRect(); return { x: (e.clientX - r.left) * pad.width / r.width, y: (e.clientY - r.top) * pad.height / r.height }; };
const dot = p => { pctx.fillStyle = ink; pctx.beginPath(); pctx.arc(p.x, p.y, 1.3 * (pad.width / pad.clientWidth), 0, 7); pctx.fill(); };
let padReady = false; function fitPad0() { if (!padReady) { fitPad(); padReady = true; } }
$('#clear').addEventListener('click', () => { pctx.clearRect(0, 0, pad.width, pad.height); shot = null; drawPage(); });
document.querySelectorAll('[data-ink]').forEach(b => b.addEventListener('click', () => { ink = b.dataset.ink; document.querySelectorAll('[data-ink]').forEach(x => x.classList.toggle('on', x === b)); }));

// a picture of a signature: white or light paper becomes see-through
$('#sigfile').addEventListener('change', async () => {
  const f = $('#sigfile').files[0]; $('#sigfile').value = ''; if (!f || !/^image\//.test(f.type) || f.size > 20e6) return status('Choose a JPG or PNG picture of your signature.', true);
  let bmp; try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { return status('That picture couldn’t be opened.', true); }
  fitPad0(); pctx.clearRect(0, 0, pad.width, pad.height);
  const k = Math.min(pad.width * 0.9 / bmp.width, pad.height * 0.9 / bmp.height), w = bmp.width * k, h = bmp.height * k;
  pctx.drawImage(bmp, (pad.width - w) / 2, (pad.height - h) / 2, w, h);
  const im = pctx.getImageData(0, 0, pad.width, pad.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; d[i + 3] = Math.round(d[i + 3] * Math.max(0, Math.min(1, (215 - l) / 90))); }
  pctx.putImageData(im, 0, 0); trim(); status('');
});

// the drawn ink, cut to its edges
function trim() {
  const { width: W, height: H } = pad, d = pctx.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { shot = null; return; }
  const m = 4, c = document.createElement('canvas'); c.width = x1 - x0 + 1 + 2 * m; c.height = y1 - y0 + 1 + 2 * m;
  c.getContext('2d').drawImage(pad, x0 - m, y0 - m, c.width, c.height, 0, 0, c.width, c.height); shot = c; drawPage();
}

// ── the page ──
onePdf(async f => {
  file = f; place.clear(); n = 1; status('Opening…');
  try { if (pdf) await pdf.task.destroy(); bytes = await bytesOf(f); pdf = await openPdfJs(bytes); }
  catch (e) { pdf = null; $('#opts').hidden = true; return status(e && e.name === 'PasswordException' ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'This PDF couldn’t be opened. It may be damaged.', true); }
  status(''); fitPad0(); await showPage();
});
let base = null;
async function showPage() {
  $('#pgn').textContent = 'Page ' + n + ' of ' + pdf.doc.numPages;
  $('#prev').disabled = n <= 1; $('#next').disabled = n >= pdf.doc.numPages;
  const w = Math.min(700, $('#pvwrap').parentElement.clientWidth - 4);
  await renderPage(pdf.doc, n, pv, w); base = document.createElement('canvas'); base.width = pv.width; base.height = pv.height; base.getContext('2d').drawImage(pv, 0, 0);
  pv.style.width = w + 'px'; drawPage();
}
function drawPage() {
  if (!base) return; const c = pv.getContext('2d'); c.drawImage(base, 0, 0);
  const p = place.get(n); if (!p || !shot) { $('#unplace').disabled = !p; return; }
  const w = pv.width * size, h = w * shot.height / shot.width;
  c.drawImage(shot, p.x * pv.width - w / 2, p.y * pv.height - h / 2, w, h);
  c.strokeStyle = 'rgba(79,184,216,.9)'; c.setLineDash([6, 4]); c.lineWidth = 2; c.strokeRect(p.x * pv.width - w / 2, p.y * pv.height - h / 2, w, h); c.setLineDash([]);
  $('#unplace').disabled = false;
}
let dragging = false;
const setAt = e => { const r = pv.getBoundingClientRect(); place.set(n, { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }); drawPage(); count(); };
pv.addEventListener('pointerdown', e => { if (!shot) return status('Draw your signature in the box first.', true); status(''); dragging = true; pv.setPointerCapture(e.pointerId); setAt(e); });
pv.addEventListener('pointermove', e => { if (dragging) setAt(e); });
['pointerup', 'pointercancel'].forEach(t => pv.addEventListener(t, () => { dragging = false; }));
$('#prev').addEventListener('click', () => { if (n > 1) { n--; showPage(); } });
$('#next').addEventListener('click', () => { if (n < pdf.doc.numPages) { n++; showPage(); } });
$('#unplace').addEventListener('click', () => { place.delete(n); drawPage(); count(); });
$('#size').addEventListener('input', () => { size = $('#size').value / 100; drawPage(); });
const count = () => { $('#go').disabled = !place.size; $('#placed').textContent = place.size ? 'Signature on ' + place.size + ' page' + (place.size === 1 ? '' : 's') + '.' : ''; };

// ── save ──
$('#go').addEventListener('click', async () => {
  if (!shot || !place.size) return;
  $('#go').disabled = true; status('Signing…'); progress(0.2);
  try {
    const { degrees } = await loadPdfLib(), doc = await pdfLibLoad(bytes), pages = doc.getPages();
    const png = await doc.embedPng(new Uint8Array(await (await new Promise(r => shot.toBlob(r, 'image/png'))).arrayBuffer()));
    for (const [pn, p] of place) {
      const pg = await pdf.doc.getPage(pn), vp = pg.getViewport({ scale: 1 }), rot = pg.rotate % 360;
      const w = vp.width * size, h = w * shot.height / shot.width;
      // the signature's lower-left corner as you see the page, turned back into the PDF's own coordinates
      const [x, y] = vp.convertToPdfPoint(p.x * vp.width - w / 2, p.y * vp.height + h / 2);
      pages[pn - 1].drawImage(png, { x, y, width: w, height: h, rotate: degrees(rot) });
    }
    const out = await doc.save({ useObjectStreams: true }); progress(null);
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-signed', 'pdf'), 'Signed PDF ready', place.size + ' page' + (place.size === 1 ? '' : 's') + ' signed · ' + fmtSize(out.length));
    status('');
  } catch (e) { progress(null); status(e.message || 'Sorry, this PDF couldn’t be signed.', true); }
  $('#go').disabled = false;
});
