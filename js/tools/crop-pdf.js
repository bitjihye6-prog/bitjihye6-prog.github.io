/* Crop PDF: drag a box on the page (or let Auto find the white margins); the crop box is set on the pages. Text stays selectable. */
import { $, status } from './kit.js';
import { onePdf, openPdfJs, renderPage, pdfLibLoad, bytesOf, showResult, outName, fmtSize, isPwError } from './common.js';
let file = null, bytes = null, pdf = null, n = 1, box = null, base = null, info = null;
const pv = $('#pv'), ctx = pv.getContext('2d');
onePdf(async f => { file = f; n = 1; box = null; try { if (pdf) await pdf.task.destroy(); bytes = await bytesOf(f); pdf = await openPdfJs(bytes); } catch (e) { $('#opts').hidden = true; return status(isPwError(e) ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'This PDF couldn’t be opened.', true); } show(); });
async function show() {
  $('#pgn').textContent = 'Page ' + n + ' of ' + pdf.doc.numPages; $('#prev').disabled = n <= 1; $('#next').disabled = n >= pdf.doc.numPages;
  const w = Math.min(640, pv.parentElement.parentElement.clientWidth - 8); info = await renderPage(pdf.doc, n, pv, w);
  base = ctx.getImageData(0, 0, pv.width, pv.height); pv.style.width = w + 'px'; paint();
}
function paint() {
  if (!base) return; ctx.putImageData(base, 0, 0); if (!box) return; const W = pv.width, H = pv.height, x = box.x * W, y = box.y * H, w = box.w * W, h = box.h * H;
  ctx.fillStyle = 'rgba(5,7,13,.55)'; ctx.fillRect(0, 0, W, y); ctx.fillRect(0, y + h, W, H - y - h); ctx.fillRect(0, y, x, h); ctx.fillRect(x + w, y, W - x - w, h);
  ctx.strokeStyle = '#7FE3D0'; ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
}
let p0 = null; const pt = e => { const r = pv.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
pv.addEventListener('pointerdown', e => { pv.setPointerCapture(e.pointerId); p0 = pt(e); });
pv.addEventListener('pointermove', e => { if (!p0) return; const p = pt(e); box = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }; paint(); });
['pointerup', 'pointercancel'].forEach(t => pv.addEventListener(t, () => { p0 = null; if (box && (box.w < 0.03 || box.h < 0.03)) { box = null; paint(); } }));
$('#prev').addEventListener('click', () => { if (n > 1) { n--; show(); } }); $('#next').addEventListener('click', () => { if (n < pdf.doc.numPages) { n++; show(); } });
$('#reset').addEventListener('click', () => { box = null; paint(); });
$('#auto').addEventListener('click', () => {   // the smallest box around anything that isn't near-white, plus a little room
  const { width: W, height: H, data: d } = base; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const k = (y * W + x) * 4; if (d[k] < 235 || d[k + 1] < 235 || d[k + 2] < 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 < 0) return status('This page looks blank.', true); const m = 0.015; box = { x: Math.max(0, x0 / W - m), y: Math.max(0, y0 / H - m) }; box.w = Math.min(1, x1 / W + m) - box.x; box.h = Math.min(1, y1 / H + m) - box.y; status(''); paint();
});
$('#go').addEventListener('click', async () => {
  if (!box) return status('Drag on the page to choose the part to keep, or tap Auto.', true);
  $('#go').disabled = true; status('Cropping…');
  try {
    const doc = await pdfLibLoad(bytes), pages = doc.getPages(), all = document.querySelector('[name=scope]:checked').value === 'all';
    for (let i = 0; i < pages.length; i++) {
      if (!all && i !== n - 1) continue;
      const pg = await pdf.doc.getPage(i + 1), vp = pg.getViewport({ scale: 1 });   // as the page is seen, then back into the PDF's own numbers (handles turned pages)
      const [ax, ay] = vp.convertToPdfPoint(box.x * vp.width, box.y * vp.height), [bx, by] = vp.convertToPdfPoint((box.x + box.w) * vp.width, (box.y + box.h) * vp.height);
      const x = Math.min(ax, bx), y = Math.min(ay, by), w = Math.abs(bx - ax), h = Math.abs(by - ay); pages[i].setCropBox(x, y, w, h); pages[i].setMediaBox(x, y, w, h);
    }
    const out = await doc.save({ useObjectStreams: true }); status('');
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-cropped', 'pdf'), 'Cropped PDF ready', (all ? pages.length + ' pages' : 'Page ' + n) + ' cropped · ' + fmtSize(out.length));
  } catch (e) { status(e.message || 'Sorry, this PDF couldn’t be cropped.', true); }
  $('#go').disabled = false;
});
