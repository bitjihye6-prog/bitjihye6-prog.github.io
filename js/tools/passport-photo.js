/* Passport photo: frame the face inside the chosen size with head guides, save at 300 dpi, or as a 4×6 in print sheet. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize } from './common.js';
// width and height in mm (or px for online), and where the head should sit (top of head / chin, as a share of the height)
const SPEC = { ca: { w: 50, h: 70, top: 0.13, chin: 0.62, n: 'Canada passport' }, us: { w: 50.8, h: 50.8, top: 0.11, chin: 0.69, n: 'US passport' },
  eu: { w: 35, h: 45, top: 0.1, chin: 0.8, n: 'UK / EU' }, in: { w: 35, h: 45, top: 0.1, chin: 0.8, n: 'India' }, sq: { px: 600, w: 1, h: 1, top: 0.12, chin: 0.74, n: 'Online forms' } };
let file = null, bmp = null, off = { x: 0, y: 0 }, zoom = 1;
const cv = $('#pp'), ctx = cv.getContext('2d');
const spec = () => SPEC[$('#spec').value];
const outSize = s => s.px ? [s.px, s.px] : [Math.round(s.w / 25.4 * 300), Math.round(s.h / 25.4 * 300)];
oneImage((f, b) => { file = f; bmp = b; zoom = 1; $('#zoom').value = 100; off = { x: 0, y: 0 }; draw(); });
function frame(c, x, W, H, guides) {
  // cover the frame with the photo, then apply zoom and the dragged offset
  const base = Math.max(W / bmp.width, H / bmp.height) * zoom, w = bmp.width * base, h = bmp.height * base;
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.drawImage(bmp, (W - w) / 2 + off.x * W, (H - h) / 2 + off.y * H, w, h);
  if (guides) { const s = spec(); x.strokeStyle = 'rgba(127,227,208,.95)'; x.lineWidth = Math.max(2, W / 200); x.setLineDash([W / 40, W / 60]);
    [s.top, s.chin].forEach(t => { x.beginPath(); x.moveTo(0, H * t); x.lineTo(W, H * t); x.stroke(); }); x.setLineDash([]);
    x.beginPath(); x.ellipse(W / 2, H * (s.top + s.chin) / 2, W * 0.28, H * (s.chin - s.top) / 2, 0, 0, 6.2832); x.stroke(); }
}
function draw() { if (!bmp) return; const [W, H] = outSize(spec()), k = Math.min(1, 520 / H); cv.width = Math.round(W * k); cv.height = Math.round(H * k); frame(cv, ctx, cv.width, cv.height, true); }
$('#spec').addEventListener('change', draw);
$('#zoom').addEventListener('input', () => { zoom = $('#zoom').value / 100; draw(); });
let d = null;
cv.addEventListener('pointerdown', e => { if (!bmp) return; cv.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, o: { ...off } }; cv.style.cursor = 'grabbing'; });
cv.addEventListener('pointermove', e => { if (!d) return; const r = cv.getBoundingClientRect(); off = { x: d.o.x + (e.clientX - d.x) / r.width, y: d.o.y + (e.clientY - d.y) / r.height }; draw(); });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { d = null; cv.style.cursor = ''; }));
async function photo() { const [W, H] = outSize(spec()), c = document.createElement('canvas'); c.width = W; c.height = H; frame(c, c.getContext('2d'), W, H, false); return c; }
$('#go').addEventListener('click', async () => {
  if (!bmp) return; const c = await photo(), b = await canvasBlob(c, 'image/jpeg', 0.95), s = spec();
  status(''); showResult(b, outName(file.name, '-' + $('#spec').value + '-photo', 'jpg'), s.n + ' photo', (s.px ? '' : s.w + ' × ' + s.h + ' mm at 300 dpi · ') + c.width + ' × ' + c.height + ' px · ' + fmtSize(b.size));
});
$('#sheet').addEventListener('click', async () => {
  if (!bmp) return; const one = await photo(), s = spec();
  // a 4×6 in sheet at 300 dpi, turned whichever way fits more photos, with thin cut lines between them
  const g = 6, fit = (W, H) => ({ W, H, cols: Math.max(1, Math.floor((W + g) / (one.width + g))), rows: Math.max(1, Math.floor((H + g) / (one.height + g))) });
  const a = fit(1800, 1200), b2 = fit(1200, 1800), L = a.cols * a.rows >= b2.cols * b2.rows ? a : b2, { W: SW, H: SH, cols, rows } = L;
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, SW, SH);
  const ox = (SW - cols * one.width - (cols - 1) * g) / 2, oy = (SH - rows * one.height - (rows - 1) * g) / 2;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const px = ox + q * (one.width + g), py = oy + r * (one.height + g); x.drawImage(one, px, py); x.strokeStyle = '#bbb'; x.lineWidth = 1; x.strokeRect(px - .5, py - .5, one.width + 1, one.height + 1); }
  const b = await canvasBlob(c, 'image/jpeg', 0.95);
  status(''); showResult(b, outName(file.name, '-4x6-sheet', 'jpg'), cols * rows + ' photos on one 4×6', 'Print it at 4 × 6 in (10 × 15 cm), actual size · ' + fmtSize(b.size));
});
