/* Add text to a photo: a caption, a name or a repeating watermark. Drag the text to place it. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize } from './common.js';
let file = null, bmp = null, pos = { x: 0.5, y: 0.85 };
const cv = $('#cv'), ctx = cv.getContext('2d');
const FONTS = { sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, Menlo, Consolas, monospace', round: '"Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif' };
oneImage((f, b) => { file = f; bmp = b; const w = Math.min(b.width, 1400); cv.width = w; cv.height = Math.round(b.height * w / b.width); draw(); }, 40e6);
['#txt', '#font', '#size', '#col', '#style', '#op', '#tile', '#bold'].forEach(s => $(s).addEventListener('input', draw));
function paint(x, W, H) {
  const lines = $('#txt').value.slice(0, 300).split('\n').slice(0, 8); if (!lines.join('').trim()) return;
  const px = Math.max(8, Math.round(Math.min(W, H) * $('#size').value / 400)), col = $('#col').value, style = $('#style').value;
  x.save(); x.globalAlpha = $('#op').value / 100; x.font = ($('#bold').checked ? '700 ' : '400 ') + px + 'px ' + FONTS[$('#font').value]; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = px * 1.2, block = (cx, cy) => {
    const top = cy - (lines.length - 1) * lh / 2;
    if (style === 'bar') { const w = Math.max(...lines.map(l => x.measureText(l).width)) + px; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(cx - w / 2, top - lh / 2 - px * 0.15, w, lh * lines.length + px * 0.3); }
    lines.forEach((l, i) => { const y = top + i * lh;
      if (style === 'outline') { x.lineWidth = Math.max(2, px / 9); x.strokeStyle = isLight(col) ? '#000' : '#fff'; x.lineJoin = 'round'; x.strokeText(l, cx, y); }
      if (style === 'shadow') { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = px / 5; x.shadowOffsetY = px / 14; }
      x.fillStyle = col; x.fillText(l, cx, y); x.shadowColor = 'transparent'; });
  };
  if ($('#tile').checked) { x.translate(W / 2, H / 2); x.rotate(-Math.PI / 6); const w = Math.max(...lines.map(l => x.measureText(l).width)) + px * 3, h = lh * lines.length + px * 2.5, R = Math.hypot(W, H);
    for (let yy = -R; yy < R; yy += h) for (let xx = -R; xx < R; xx += w) block(xx + ((Math.round(yy / h) & 1) ? w / 2 : 0), yy); }
  else block(pos.x * W, pos.y * H);
  x.restore();
}
const isLight = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) > 150; };
function draw() { if (!bmp) return; ctx.drawImage(bmp, 0, 0, cv.width, cv.height); paint(ctx, cv.width, cv.height); }
let d = false; const setPos = e => { const r = cv.getBoundingClientRect(); pos = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; draw(); };
cv.addEventListener('pointerdown', e => { d = true; cv.setPointerCapture(e.pointerId); setPos(e); });
cv.addEventListener('pointermove', e => { if (d) setPos(e); });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { d = false; }));
$('#go').addEventListener('click', async () => {
  if (!bmp) return; if (!$('#txt').value.trim()) return status('Type some text first.', true);
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const x = c.getContext('2d'); x.drawImage(bmp, 0, 0); paint(x, c.width, c.height);
  const type = /png/i.test(file.type) ? 'image/png' : 'image/jpeg', blob = await canvasBlob(c, type, 0.93);
  status(''); showResult(blob, outName(file.name, '-text', type === 'image/png' ? 'png' : 'jpg'), 'Text added', c.width + ' × ' + c.height + ' px · ' + fmtSize(blob.size));
});
