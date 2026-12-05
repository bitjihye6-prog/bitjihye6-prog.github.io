/* Colour picker: tap a photo to get a colour's HEX, RGB and HSL, and get its main colours as a palette. All in this tab. */
import { $, el, status, oneImage, copyText } from './common.js';
let bmp = null; const cv = $('#cv'), ctx = cv.getContext('2d', { willReadFrequently: true });
const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = Math.round(h * 60 + 360) % 360; }
  return 'hsl(' + h + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)'; }
oneImage((f, b) => { bmp = b; const w = Math.min(b.width, 1000); cv.width = w; cv.height = Math.round(b.height * w / b.width); ctx.drawImage(b, 0, 0, cv.width, cv.height); palette(); pickAt(cv.width / 2, cv.height / 2); }, 60e6);
function pickAt(x, y) {
  const [r, g, b] = ctx.getImageData(Math.min(cv.width - 1, Math.max(0, Math.round(x))), Math.min(cv.height - 1, Math.max(0, Math.round(y))), 1, 1).data;
  $('#sw').style.background = hex(r, g, b); $('#hex').textContent = hex(r, g, b); $('#rgb').textContent = 'rgb(' + r + ', ' + g + ', ' + b + ')'; $('#hsl').textContent = hsl(r, g, b);
}
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
let down = false;
cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); pickAt(...at(e)); });
cv.addEventListener('pointermove', e => { if (down) pickAt(...at(e)); });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { down = false; }));
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => copyText($('#' + b.dataset.copy).textContent, b)));
// the main colours: median cut over a small copy of the photo (the same answer every time)
function palette() {
  const n = +$('#count').value, t = document.createElement('canvas'), k = Math.min(1, 120 / Math.max(bmp.width, bmp.height)); t.width = Math.max(1, Math.round(bmp.width * k)); t.height = Math.max(1, Math.round(bmp.height * k));
  const tx = t.getContext('2d'); tx.drawImage(bmp, 0, 0, t.width, t.height); const d = tx.getImageData(0, 0, t.width, t.height).data, px = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) px.push([d[i], d[i + 1], d[i + 2]]);
  let boxes = [px];
  while (boxes.length < n) {
    let bi = -1, best = -1, ch = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } if ((hi - lo) * Math.sqrt(b.length) > best) { best = (hi - lo) * Math.sqrt(b.length); bi = i; ch = c; } } });
    if (bi < 0) break; const b = boxes[bi].sort((p, q) => p[ch] - q[ch]), m = b.length >> 1; boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  const cols = boxes.filter(b => b.length).map(b => { const s = [0, 0, 0]; b.forEach(p => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return { c: s.map(v => Math.round(v / b.length)), n: b.length }; }).sort((a, b) => b.n - a.n);
  // colours that look the same are shown once
  const uniq = []; cols.forEach(x => { if (!uniq.some(u => Math.hypot(u.c[0] - x.c[0], u.c[1] - x.c[1], u.c[2] - x.c[2]) < 18)) uniq.push(x); });
  const box = $('#pal'); box.textContent = ''; const all = [];
  uniq.forEach(({ c }) => { const h = hex(...c); all.push(h); const b = el('button', 'sw', box); b.type = 'button'; b.setAttribute('aria-label', 'Copy ' + h); el('i', '', b).style.background = h; el('span', '', b, h); b.addEventListener('click', () => copyText(h, b.lastChild)); });
  $('#copyall').onclick = () => copyText(all.join(', '), $('#copyall'));
}
$('#count').addEventListener('change', () => { if (bmp) palette(); });
