/* Crop image: drag the box (or its corners) over the picture; the crop is cut from the full-size image. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize, EXT } from './common.js';
let file = null, bmp = null, ar = 0, box = null, k = 1;
const cv = $('#cv'), bx = $('#box');
oneImage((f, b) => {
  file = f; bmp = b;
  const maxW = Math.min(cv.parentElement.parentElement.clientWidth - 4, 900);
  k = Math.min(1, maxW / b.width, 520 / b.height);
  cv.width = Math.round(b.width * k); cv.height = Math.round(b.height * k); cv.getContext('2d').drawImage(b, 0, 0, cv.width, cv.height);
  box = { x: cv.width * 0.1, y: cv.height * 0.1, w: cv.width * 0.8, h: cv.height * 0.8 }; setAr(ar); place();
});
function place() {
  box.w = Math.max(20, Math.min(box.w, cv.width)); box.h = Math.max(20, Math.min(box.h, cv.height));
  box.x = Math.max(0, Math.min(box.x, cv.width - box.w)); box.y = Math.max(0, Math.min(box.y, cv.height - box.h));
  Object.assign(bx.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
  $('#dims').textContent = Math.round(box.w / k) + ' × ' + Math.round(box.h / k) + ' px';
}
function setAr(a) {
  ar = a; document.querySelectorAll('[data-ar]').forEach(b => b.classList.toggle('on', +b.dataset.ar === a));
  if (box && a) { const cx = box.x + box.w / 2, cy = box.y + box.h / 2; let w = box.w, h = w / a; if (h > cv.height) { h = cv.height * 0.9; w = h * a; } if (w > cv.width) { w = cv.width * 0.9; h = w / a; } box = { x: cx - w / 2, y: cy - h / 2, w, h }; place(); }
}
document.querySelectorAll('[data-ar]').forEach(b => b.addEventListener('click', () => setAr(+b.dataset.ar)));
let drag = null;
bx.addEventListener('pointerdown', e => { e.preventDefault(); bx.setPointerCapture(e.pointerId); drag = { h: e.target.dataset.h || 'move', sx: e.clientX, sy: e.clientY, b: { ...box } }; });
bx.addEventListener('pointermove', e => {
  if (!drag) return; const r = cv.getBoundingClientRect(), s = cv.width / r.width, dx = (e.clientX - drag.sx) * s, dy = (e.clientY - drag.sy) * s, b = { ...drag.b };
  if (drag.h === 'move') { b.x += dx; b.y += dy; }
  else {
    if (drag.h.includes('w')) { b.x += dx; b.w -= dx; } if (drag.h.includes('e')) b.w += dx;
    if (drag.h.includes('n')) { b.y += dy; b.h -= dy; } if (drag.h.includes('s')) b.h += dy;
    if (ar) { const nh = b.w / ar; if (drag.h.includes('n')) b.y += b.h - nh; b.h = nh; }
    if (b.w < 20 || b.h < 20) return;
  }
  box = b; place();
});
['pointerup', 'pointercancel'].forEach(t => bx.addEventListener(t, () => { drag = null; }));
$('#go').addEventListener('click', async () => {
  if (!bmp) return;
  const sx = Math.round(box.x / k), sy = Math.round(box.y / k), sw = Math.round(box.w / k), sh = Math.round(box.h / k);
  const c = document.createElement('canvas'); c.width = sw; c.height = sh; c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
  const type = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg', b = await canvasBlob(c, type, 0.92);
  status(''); showResult(b, outName(file.name, '-cropped', EXT[type]), sw + ' × ' + sh + ' px', fmtSize(b.size));
});
