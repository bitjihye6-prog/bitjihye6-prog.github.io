/* Collage maker: put up to 9 photos in a grid, row or column, sized for a post, story or print. All in this tab. */
import { $, el, status, dropZone, canvasBlob, showResult, fmtSize } from './common.js';
let list = [];   // { name, bmp }
const cv = $('#cv'), ctx = cv.getContext('2d');
const SHAPE = { sq: [2048, 2048], pt: [1638, 2048], st: [1152, 2048], ls: [2048, 1152], a4: [2480, 3508] };
dropZone($('#drop'), $('#file'), f => /^image\//.test(f.type), async files => {
  for (const f of files) {
    if (list.length >= 9) { status('Up to 9 photos in one collage.', true); break; }
    if (f.size > 60e6) { status(f.name + ' is too big.', true); continue; }
    try { list.push({ name: f.name, bmp: await createImageBitmap(f, { imageOrientation: 'from-image' }) }); } catch (e) { status(f.name + ' couldn’t be opened.', true); }
  }
  $('#opts').hidden = !list.length; rows(); draw();
});
function rows() {
  const ul = $('#files'); ul.textContent = '';
  list.forEach((it, i) => { const li = el('li', '', ul); el('span', 's', li, String(i + 1)); el('span', 'n', li, it.name);
    const b = (t, a, fn, off) => { const x = el('button', '', li, t); x.type = 'button'; x.setAttribute('aria-label', a + ' ' + it.name); x.disabled = off; x.addEventListener('click', () => { fn(); rows(); draw(); }); };
    b('↑', 'Move up', () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; }, i === 0);
    b('↓', 'Move down', () => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; }, i === list.length - 1);
    b('✕', 'Remove', () => { list.splice(i, 1); $('#opts').hidden = !list.length; }, false); });
}
['#layout', '#shape', '#gap', '#rad', '#bg'].forEach(s => $(s).addEventListener('input', draw));
// the cells for n photos inside W × H, as [x, y, w, h]
function cells(n, W, H, g, layout) {
  if (layout === 'row') return Array.from({ length: n }, (_, i) => { const w = (W - g * (n + 1)) / n; return [g + i * (w + g), g, w, H - 2 * g]; });
  if (layout === 'col') return Array.from({ length: n }, (_, i) => { const h = (H - g * (n + 1)) / n; return [g, g + i * (h + g), W - 2 * g, h]; });
  if (layout === 'big' && n >= 3) { const bigH = (H - 3 * g) * 0.62, rest = n - 1, w = (W - g * (rest + 1)) / rest, out = [[g, g, W - 2 * g, bigH]];
    for (let i = 0; i < rest; i++) out.push([g + i * (w + g), 2 * g + bigH, w, H - 3 * g - bigH]); return out; }
  const cols = Math.ceil(Math.sqrt(n)), rowsN = Math.ceil(n / cols), h = (H - g * (rowsN + 1)) / rowsN, out = [];
  for (let r = 0; r < rowsN; r++) { const inRow = Math.min(cols, n - r * cols), w = (W - g * (inRow + 1)) / inRow; for (let c = 0; c < inRow; c++) out.push([g + c * (w + g), g + r * (h + g), w, h]); }
  return out;
}
function paint(x, W, H) {
  const g = Math.round(Math.min(W, H) * $('#gap').value / 400), rad = Math.min(W, H) * $('#rad').value / 400;
  x.fillStyle = $('#bg').value; x.fillRect(0, 0, W, H);
  cells(list.length, W, H, g, $('#layout').value).forEach(([cx, cy, cw, ch], i) => {
    const b = list[i].bmp, k = Math.max(cw / b.width, ch / b.height), sw = cw / k, sh = ch / k;   // fill the cell, cropping the middle
    x.save(); x.beginPath(); if (x.roundRect) x.roundRect(cx, cy, cw, ch, rad); else x.rect(cx, cy, cw, ch); x.clip();
    x.drawImage(b, (b.width - sw) / 2, (b.height - sh) / 2, sw, sh, cx, cy, cw, ch); x.restore();
  });
}
function draw() { if (!list.length) return; const [W, H] = SHAPE[$('#shape').value], k = Math.min(1, 640 / Math.max(W, H)); cv.width = Math.round(W * k); cv.height = Math.round(H * k); paint(ctx, cv.width, cv.height); }
$('#go').addEventListener('click', async () => {
  if (list.length < 2) return status('Add at least 2 photos.', true);
  const [W, H] = SHAPE[$('#shape').value], c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), W, H);
  const blob = await canvasBlob(c, 'image/jpeg', 0.92); status('');
  showResult(blob, 'collage-' + list.length + '-photos.jpg', 'Collage ready', W + ' × ' + H + ' px · ' + fmtSize(blob.size));
});
