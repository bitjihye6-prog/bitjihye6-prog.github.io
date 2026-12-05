/* Remove background (plain backgrounds): tap the background; pixels of that colour joined to the tap are made see-through.
   Corners are used to start if nothing is tapped. All in this tab; no model, no upload. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize } from './common.js';
let file = null, bmp = null, seeds = [], k = 1;
const cv = $('#cv'), ctx = cv.getContext('2d');
oneImage((f, b) => {
  file = f; bmp = b; seeds = [];
  k = Math.min(1, 900 / b.width, 560 / b.height); cv.width = Math.round(b.width * k); cv.height = Math.round(b.height * k);
  ctx.drawImage(b, 0, 0, cv.width, cv.height);
}, 24e6);
$('#tol').addEventListener('input', () => { $('#tv').textContent = $('#tol').value; });
cv.addEventListener('click', e => {
  if (!bmp) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
  seeds.push([Math.round(x / k), Math.round(y / k)]);
  ctx.fillStyle = 'rgba(127,227,208,.95)'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.fill();
  status(seeds.length + ' spot' + (seeds.length === 1 ? '' : 's') + ' picked. Tap other background areas if needed, then press the button.');
});
$('#go').addEventListener('click', async () => {
  if (!bmp) return; status('Working…'); await new Promise(r => setTimeout(r, 30));
  const W = bmp.width, H = bmp.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0);
  const img = x.getImageData(0, 0, W, H), p = img.data, tol = +$('#tol').value, t2 = (tol * 4.4) ** 2;
  const start = seeds.length ? seeds : [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]];
  const mask = new Uint8Array(W * H), stack = [];
  for (const [sx, sy] of start) {
    const i0 = (sy * W + sx) * 4, r0 = p[i0], g0 = p[i0 + 1], b0 = p[i0 + 2];
    stack.push(sy * W + sx);
    while (stack.length) {
      const i = stack.pop(); if (mask[i]) continue; const j = i * 4, dr = p[j] - r0, dg = p[j + 1] - g0, db = p[j + 2] - b0;
      if (dr * dr + dg * dg + db * db > t2) continue; mask[i] = 1;
      const px = i % W; if (px > 0) stack.push(i - 1); if (px < W - 1) stack.push(i + 1); if (i >= W) stack.push(i - W); if (i < W * (H - 1)) stack.push(i + W);
    }
  }
  const soft = $('#soft').value === '1'; let cleared = 0;
  for (let i = 0; i < W * H; i++) {
    if (mask[i]) { p[i * 4 + 3] = 0; cleared++; continue; }
    if (soft) { const px = i % W; let n = 0; if (px > 0 && mask[i - 1]) n++; if (px < W - 1 && mask[i + 1]) n++; if (i >= W && mask[i - W]) n++; if (i < W * (H - 1) && mask[i + W]) n++; if (n) p[i * 4 + 3] = Math.round(255 * (1 - n * 0.2)); }
  }
  x.putImageData(img, 0, 0);
  if (cleared < W * H * 0.01) return status('Hardly anything matched. Tap right on the background, or raise “How much to clear”.', true);
  ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(c, 0, 0, cv.width, cv.height);
  const b = await canvasBlob(c, 'image/png'); seeds = [];
  status(''); showResult(b, outName(file.name, '-no-background', 'png'), Math.round(cleared / (W * H) * 100) + '% cleared', 'See-through PNG · ' + fmtSize(b.size) + ' · not right? Pick the image again and adjust');
});
