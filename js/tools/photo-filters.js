/* Photo filters: brightness, contrast, colour, warmth, fade and vignette, worked out pixel by pixel on a canvas. */
import { $, el, status } from './kit.js';
import { oneImage } from './common.js';
import { saveCanvas } from './imgsave.js';
const LOOKS = { Original: [0, 0, 0, 0, 0, 0], Warm: [5, 5, 10, 30, 0, 15], Cool: [0, 8, -5, -30, 0, 10], 'Black and white': [5, 20, -100, 0, 0, 20], Vintage: [5, -10, -30, 20, 30, 35], Vivid: [5, 20, 45, 5, 0, 10], Soft: [10, -20, -10, 5, 25, 0], Night: [-15, 25, -20, -35, 0, 50] };
const ids = ['br', 'ct', 'sa', 'wa', 'fa', 'vi'];
let name = '', src = null; const cv = $('#cv'), ctx = cv.getContext('2d', { willReadFrequently: true });
Object.entries(LOOKS).forEach(([k, v], i) => { const b = el('button', 'btn ghost sm', $('#looks'), k); b.type = 'button'; b.setAttribute('aria-pressed', i === 0); b.addEventListener('click', () => { ids.forEach((id, j) => { $('#' + id).value = v[j]; }); $('#looks').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }); });
oneImage((f, bmp) => { name = f.name; const k = Math.min(1, 4000 / Math.max(bmp.width, bmp.height)); src = document.createElement('canvas'); src.width = Math.round(bmp.width * k); src.height = Math.round(bmp.height * k); src.getContext('2d').drawImage(bmp, 0, 0, src.width, src.height); draw(); });
function apply(c, x, s) {
  const [br, ct, sa, wa, fa, vi] = ids.map(id => +$('#' + id).value), W = c.width, H = c.height, im = x.getImageData(0, 0, W, H), d = im.data;
  const cf = (259 * (ct * 2.55 + 255)) / (255 * (259 - ct * 2.55)), b = br * 2.55, sat = 1 + sa / 100, w = wa * 0.6, fade = fa / 100, vg = vi / 100;
  const lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) lut[i] = cf * (i + b - 128) + 128;
  const cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy);
  for (let y = 0, k = 0; y < H; y++) for (let xx = 0; xx < W; xx++, k += 4) {
    let r = lut[d[k]], g = lut[d[k + 1]], bl = lut[d[k + 2]]; const l = 0.299 * r + 0.587 * g + 0.114 * bl;
    r = l + (r - l) * sat + w; g = l + (g - l) * sat + w * 0.2; bl = l + (bl - l) * sat - w;
    if (fade) { r = r * (1 - fade) + (r * 0.7 + 60) * fade; g = g * (1 - fade) + (g * 0.7 + 60) * fade; bl = bl * (1 - fade) + (bl * 0.7 + 66) * fade; }
    if (vg) { const t = Math.hypot(xx - cx, y - cy) / R, f = 1 - vg * Math.max(0, t - 0.35) * 1.5; r *= f; g *= f; bl *= f; }
    d[k] = r; d[k + 1] = g; d[k + 2] = bl;
  }
  x.putImageData(im, 0, 0);
}
let tm = 0;
function draw(full) {
  if (!src) return; const k = full ? 1 : Math.min(1, 1100 / Math.max(src.width, src.height)), c = full ? document.createElement('canvas') : cv;
  c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); const x = full ? c.getContext('2d', { willReadFrequently: true }) : ctx; x.drawImage(src, 0, 0, c.width, c.height); apply(c, x); return c;
}
ids.forEach(id => $('#' + id).addEventListener('input', () => { cancelAnimationFrame(tm); tm = requestAnimationFrame(() => draw()); }));
$('#reset').addEventListener('click', () => $('#looks').firstChild.click());
$('#go').addEventListener('click', async () => { if (!src) return; status('Saving…'); const c = draw(true); await saveCanvas(c, name, '-edited', 'Photo ready'); status(''); });
