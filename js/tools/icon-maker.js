/* Icon maker: favicon.ico plus app and website icons in every common size, from a picture or from letters. All in this tab. */
import { $, el, status, dropZone, canvasBlob, showResult, fmtSize, loadJsZip } from './common.js';
let bmp = null, src = 'text';
const pv = $('#pv'), SIZES = [['favicon-16.png', 16], ['favicon-32.png', 32], ['favicon-48.png', 48], ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512], ['google-play-512.png', 512], ['app-icon-1024.png', 1024]];
dropZone($('#drop'), $('#file'), f => /^image\//.test(f.type), async ([f]) => {
  if (f.size > 40e6) return status('That image is too big.', true);
  try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); src = 'img'; $('#srcimg').checked = true; status(''); draw(); } catch (e) { status('That image couldn’t be opened.', true); }
});
document.querySelectorAll('input[name=src]').forEach(r => r.addEventListener('change', () => { src = r.value; draw(); }));
['#letters', '#bg', '#fg', '#shape', '#padd', '#clear'].forEach(s => $(s).addEventListener('input', draw));
// one icon of size S; full-bleed for the Apple and Play icons (they round the corners themselves)
function icon(S, full) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), shape = full ? 'square' : $('#shape').value, see = $('#clear').checked && !full;
  x.save(); x.beginPath();
  if (shape === 'circle') x.arc(S / 2, S / 2, S / 2, 0, 7); else if (shape === 'round' && x.roundRect) x.roundRect(0, 0, S, S, S * 0.22); else x.rect(0, 0, S, S);
  x.clip(); if (!(src === 'img' && see)) { x.fillStyle = $('#bg').value; x.fillRect(0, 0, S, S); }
  const pad = S * $('#padd').value / 100;
  if (src === 'img' && bmp) { const box = S - 2 * pad, k = Math.min(box / bmp.width, box / bmp.height), w = bmp.width * k, h = bmp.height * k; x.imageSmoothingQuality = 'high'; x.drawImage(bmp, (S - w) / 2, (S - h) / 2, w, h); }
  else { const t = ([...$('#letters').value.trim()].slice(0, 3).join('') || 'D'); x.fillStyle = $('#fg').value; x.textAlign = 'center'; x.textBaseline = 'middle';
    let px = (S - 2 * pad) * (t.length === 1 ? 0.78 : t.length === 2 ? 0.58 : 0.42); x.font = '700 ' + px + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    const w = x.measureText(t).width; if (w > S - 2 * pad) { px *= (S - 2 * pad) / w; x.font = '700 ' + px + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; }
    x.fillText(t, S / 2, S / 2 + px * 0.04); }
  x.restore(); return c;
}
function draw() {
  if (src === 'img' && !bmp) return; pv.textContent = '';
  [16, 32, 64, 128].forEach(s => { const f = el('figure', '', pv), c = icon(s * 2, false); c.style.width = c.style.height = s + 'px'; f.appendChild(c); el('figcaption', 'note', f, s + ' px'); });
}
draw();
// favicon.ico holds PNG pictures, which every current browser reads
function ico(pngs) {
  const head = 6 + 16 * pngs.length, total = head + pngs.reduce((n, p) => n + p.b.length, 0), o = new Uint8Array(total), v = new DataView(o.buffer);
  v.setUint16(2, 1, true); v.setUint16(4, pngs.length, true); let off = head;
  pngs.forEach((p, i) => { const e = 6 + 16 * i; o[e] = p.s >= 256 ? 0 : p.s; o[e + 1] = p.s >= 256 ? 0 : p.s; v.setUint16(e + 4, 1, true); v.setUint16(e + 6, 32, true); v.setUint32(e + 8, p.b.length, true); v.setUint32(e + 12, off, true); o.set(p.b, off); off += p.b.length; });
  return o;
}
const HOWTO = `How to use these icons on a website
Put the files in your site's main folder, then add these lines inside <head>:

<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">

For an Android or web app: icon-192.png and icon-512.png.
For a Google Play listing: google-play-512.png (512 × 512 PNG).
For the App Store or a big app icon: app-icon-1024.png.

Made with Drakiverse Tools (drakiverse.studio/tools). Made on your device; nothing was uploaded.
`;
$('#go').addEventListener('click', async () => {
  if (src === 'img' && !bmp) return status('Choose a picture first, or pick “Letters”.', true);
  status('Making icons…'); const Z = await loadJsZip(), z = new Z(), small = [];
  for (const [name, s] of SIZES) { const full = /apple|google|1024/.test(name), b = new Uint8Array(await (await canvasBlob(icon(s, full), 'image/png')).arrayBuffer()); z.file(name, b); if (s <= 48) small.push({ s, b }); }
  z.file('favicon.ico', ico(small)); z.file('how-to-use.txt', HOWTO);
  const blob = await z.generateAsync({ type: 'blob' }); status('');
  showResult(blob, 'icons.zip', SIZES.length + 1 + ' icons ready', 'favicon.ico, website, Apple, Android and Google Play sizes · ' + fmtSize(blob.size));
});
