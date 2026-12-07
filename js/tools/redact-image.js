/* Hide parts of a picture: drag boxes over names, numbers or faces, then save. The covered pixels are replaced, not layered. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize } from './common.js';
let file = null, bmp = null, boxes = [], mode = 'black';
const cv = $('#cv'), ctx = cv.getContext('2d');
oneImage((f, b) => { file = f; bmp = b; boxes = []; fit(); draw(); }, 40e6);
function fit() { const w = Math.min(bmp.width, 1400); cv.width = w; cv.height = Math.round(bmp.height * w / bmp.width); }
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
if (location.hash === '#blur') { const b = document.querySelector('[data-mode="blur"]'); if (b) b.click(); }
// cover one box on any canvas; x, y, w, h are shares of the picture
function cover(c, x, W, H, bx) {
  const r = { x: Math.round(bx.x * W), y: Math.round(bx.y * H), w: Math.max(1, Math.round(bx.w * W)), h: Math.max(1, Math.round(bx.h * H)) };
  if (bx.m === 'black') { x.fillStyle = '#000'; x.fillRect(r.x, r.y, r.w, r.h); return; }
  // pixelate or blur: shrink the area to a few cells and stretch it back, so the detail is gone (not just hidden)
  const cell = bx.m === 'pixel' ? Math.max(6, Math.round(Math.min(r.w, r.h) / 6)) : Math.max(4, Math.round(Math.min(r.w, r.h) / 10));
  const sw = Math.max(1, Math.round(r.w / cell)), sh = Math.max(1, Math.round(r.h / cell)), t = document.createElement('canvas'); t.width = sw; t.height = sh;
  const tx = t.getContext('2d'); tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = 'high'; tx.drawImage(c, r.x, r.y, r.w, r.h, 0, 0, sw, sh);
  x.save(); x.imageSmoothingEnabled = bx.m !== 'pixel'; x.drawImage(t, 0, 0, sw, sh, r.x, r.y, r.w, r.h);
  if (bx.m === 'blur') { for (let i = 0; i < 2; i++) { const t2 = document.createElement('canvas'); t2.width = Math.max(1, sw >> 1); t2.height = Math.max(1, sh >> 1); t2.getContext('2d').drawImage(t, 0, 0, t2.width, t2.height); x.drawImage(t2, 0, 0, t2.width, t2.height, r.x, r.y, r.w, r.h); } }
  x.restore();
}
function draw(live) {
  if (!bmp) return; ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  boxes.concat(live ? [live] : []).forEach(b => cover(cv, ctx, cv.width, cv.height, b));
  if (live) { ctx.strokeStyle = '#7FE3D0'; ctx.lineWidth = 2; ctx.strokeRect(live.x * cv.width, live.y * cv.height, live.w * cv.width, live.h * cv.height); }
  $('#n').textContent = boxes.length ? boxes.length + ' area' + (boxes.length === 1 ? '' : 's') + ' hidden' : 'Drag over what you want to hide.';
  $('#undo').disabled = !boxes.length; $('#go').disabled = !boxes.length;
}
let st = null;
const at = e => { const r = cv.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
const box = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y), m: mode });
cv.addEventListener('pointerdown', e => { if (!bmp) return; cv.setPointerCapture(e.pointerId); st = at(e); });
cv.addEventListener('pointermove', e => { if (st) draw(box(st, at(e))); });
cv.addEventListener('pointerup', e => { if (!st) return; const b = box(st, at(e)); st = null; if (b.w * cv.width > 4 && b.h * cv.height > 4) boxes.push(b); draw(); });
cv.addEventListener('pointercancel', () => { st = null; draw(); });
$('#undo').addEventListener('click', () => { boxes.pop(); draw(); });
$('#go').addEventListener('click', async () => {
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
  boxes.forEach(b => cover(c, x, c.width, c.height, b));
  const type = /jpe?g/i.test(file.type) ? 'image/jpeg' : 'image/png', blob = await canvasBlob(c, type, 0.93);
  showResult(blob, outName(file.name, '-hidden', type === 'image/png' ? 'png' : 'jpg'), boxes.length + ' area' + (boxes.length === 1 ? '' : 's') + ' hidden', c.width + ' × ' + c.height + ' px · ' + fmtSize(blob.size) + ' · the saved copy has no photo details');
  status(boxes.some(b => b.m !== 'black') ? 'Tip: for passwords, card or account numbers, the black box is safest. Blurred text can sometimes be guessed.' : '');
});
