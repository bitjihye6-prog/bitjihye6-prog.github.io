/* Photo to sketch: grey, inverted and blurred copies blended with "colour dodge", the classic pencil-sketch method. */
import { $, status, modes } from './kit.js';
import { oneImage } from './common.js';
import { saveCanvas } from './imgsave.js';
let name = '', bmp = null; const cv = $('#cv'); const mode = modes(() => draw());
oneImage((f, b) => { name = f.name; bmp = b; draw(); });
function render(c, k) {
  const W = c.width = Math.round(bmp.width * k), H = c.height = Math.round(bmp.height * k), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, W, H);
  const base = x.getImageData(0, 0, W, H), d = base.data, grey = new Float32Array(W * H);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) grey[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const b = document.createElement('canvas'); b.width = W; b.height = H; const bx = b.getContext('2d', { willReadFrequently: true }), inv = bx.createImageData(W, H);
  for (let j = 0; j < grey.length; j++) { const v = 255 - grey[j]; inv.data[j * 4] = inv.data[j * 4 + 1] = inv.data[j * 4 + 2] = v; inv.data[j * 4 + 3] = 255; }
  bx.putImageData(inv, 0, 0); const t = document.createElement('canvas'); t.width = W; t.height = H; const tx = t.getContext('2d', { willReadFrequently: true });
  tx.filter = 'blur(' + (+$('#bl').value * Math.max(W, H) / 1400).toFixed(1) + 'px)'; tx.drawImage(b, 0, 0); const bl = tx.getImageData(0, 0, W, H).data;
  const m = mode(), gamma = 0.3 + (+$('#dk').value / 100) * 2.6;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    const g = grey[j], s = Math.min(255, g * 255 / Math.max(1, 255 - bl[i])); let v = 255 * Math.pow(s / 255, gamma);
    if (m === 'charcoal') v = 255 * Math.pow(v / 255, 1.6) * 0.92;
    if (m === 'colour') { const f = v / 255; d[i] = 255 - (255 - d[i]) * (1 - f) * 0.9; d[i + 1] = 255 - (255 - d[i + 1]) * (1 - f) * 0.9; d[i + 2] = 255 - (255 - d[i + 2]) * (1 - f) * 0.9; d[i] *= f * 0.35 + 0.65; d[i + 1] *= f * 0.35 + 0.65; d[i + 2] *= f * 0.35 + 0.65; }
    else d[i] = d[i + 1] = d[i + 2] = v;
  }
  x.putImageData(base, 0, 0); return c;
}
function draw() { if (bmp) render(cv, Math.min(1, 1000 / Math.max(bmp.width, bmp.height))); }
let tm = 0; ['#dk', '#bl'].forEach(s => $(s).addEventListener('input', () => { cancelAnimationFrame(tm); tm = requestAnimationFrame(draw); }));
$('#go').addEventListener('click', async () => { if (!bmp) return; status('Saving…'); await saveCanvas(render(document.createElement('canvas'), Math.min(1, 3000 / Math.max(bmp.width, bmp.height))), name, '-sketch', 'Sketch ready'); status(''); });
