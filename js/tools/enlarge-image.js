/* Enlarge image: scaled up in smooth steps, then an unsharp mask brings the edges back. It can't add detail that isn't there. */
import { $, status } from './kit.js';
import { oneImage } from './common.js';
import { saveCanvas } from './imgsave.js';
let name = '', bmp = null; const cv = $('#cv');
oneImage((f, b) => { name = f.name; bmp = b; $('#orig').textContent = 'Now ' + b.width + ' × ' + b.height + ' px.'; preview(); }, 16e6);
function up(k) {
  let c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
  const W = Math.round(bmp.width * k), H = Math.round(bmp.height * k); if (W * H > 60e6) throw new Error('That would be too big (over 60 megapixels). Pick a smaller size.');
  while (c.width < W) { const n = document.createElement('canvas'); n.width = Math.min(W, c.width * 2); n.height = Math.min(H, c.height * 2); const x = n.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n.width, n.height); c = n; }
  return sharpen(c, +$('#sh').value / 100 * 1.4);
}
function sharpen(c, amt) {
  if (!amt) return c; const x = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, b = document.createElement('canvas'); b.width = W; b.height = H; const bx = b.getContext('2d');
  bx.filter = 'blur(' + Math.max(1, Math.round(Math.max(W, H) / 1400)) + 'px)'; bx.drawImage(c, 0, 0);
  const o = x.getImageData(0, 0, W, H), bl = bx.getImageData(0, 0, W, H).data, d = o.data;
  for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] = d[i + j] + (d[i + j] - bl[i + j]) * amt;
  x.putImageData(o, 0, 0); return c;
}
function preview() {   // a close-up of the middle at the real enlarged size
  if (!bmp) return; const k = +$('#k').value, s = Math.min(bmp.width, bmp.height, Math.round(400 / k)), sx = (bmp.width - s) / 2, sy = (bmp.height - s) / 2;
  const t = document.createElement('canvas'); t.width = t.height = s; t.getContext('2d').drawImage(bmp, sx, sy, s, s, 0, 0, s, s);
  const save = bmp; bmp = t; const c = up(k); bmp = save; cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0);
  $('#sv').textContent = $('#sh').value + '%';
}
['#k', '#sh'].forEach(s => $(s).addEventListener('input', preview));
$('#go').addEventListener('click', async () => { if (!bmp) return; status('Enlarging…'); await new Promise(r => setTimeout(r, 30)); try { const c = up(+$('#k').value); await saveCanvas(c, name, '-' + $('#k').value + 'x', 'Bigger picture ready'); status(''); } catch (e) { status(e.message || 'That picture couldn’t be enlarged here.', true); } });
