/* Resize image, all in this tab: the photo is drawn onto a canvas at the new size and saved as JPG, PNG or WebP. */
import { $, fmtSize, outName, download, dropZone, status } from './common.js';

const MAXPX = 50e6; // about 50 megapixels, the most a phone can safely hold
let file = null, bmp = null, url = null, result = null;
const W = $('#w'), H = $('#h'), lock = $('#lock'), fmt = $('#fmt'), qual = $('#qual');

if (location.hash === '#photo') status('Tip: most application forms want a small headshot. Try “600 px wide” and JPG.');

dropZone($('#drop'), $('#file'), f => /^image\/(jpeg|png|webp)$/.test(f.type), async ([f]) => {
  result = null; $('#result').style.display = 'none';
  if (f.size > 60 * 1048576) return status('That image is over 60 MB, too big to resize in a browser.', true);
  try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch (e) { return status('That image couldn’t be opened. It may be damaged.', true); }
  if (bmp.width * bmp.height > MAXPX) return status('That image is too large (over 50 megapixels) to resize here.', true);
  file = f; status('');
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(f); $('#preview').src = url;
  $('#orig').textContent = 'Now: ' + bmp.width + ' × ' + bmp.height + ' px · ' + fmtSize(f.size);
  W.value = bmp.width; H.value = bmp.height;
  fmt.value = f.type === 'image/png' ? 'image/png' : f.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  $('#opts').hidden = false;
});

const num = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
W.addEventListener('input', () => { if (bmp && lock.checked) { const w = num(W.value, 1, 12000); if (w) H.value = Math.max(1, Math.round(w * bmp.height / bmp.width)); } });
H.addEventListener('input', () => { if (bmp && lock.checked) { const h = num(H.value, 1, 12000); if (h) W.value = Math.max(1, Math.round(h * bmp.width / bmp.height)); } });
qual.addEventListener('input', () => { $('#qv').textContent = qual.value + '%'; });
document.querySelectorAll('[data-pct],[data-px]').forEach(b => b.addEventListener('click', () => {
  if (!bmp) return;
  const w = b.dataset.pct ? Math.round(bmp.width * b.dataset.pct / 100) : Math.min(bmp.width, +b.dataset.px);
  W.value = Math.max(1, w); H.value = Math.max(1, Math.round(w * bmp.height / bmp.width));
}));

$('#go').addEventListener('click', async () => {
  if (!bmp) return;
  const w = num(W.value, 1, 12000), h = num(H.value, 1, 12000);
  if (!w || !h) return status('Enter a width and height between 1 and 12,000 pixels.', true);
  if (w * h > MAXPX) return status('That size is too large. Keep it under 50 megapixels.', true);
  status('Resizing…');
  // shrink in halves first so big reductions stay sharp
  let src = bmp, sw = bmp.width, sh = bmp.height;
  while (sw / 2 >= w && sh / 2 >= h) {
    const c = document.createElement('canvas'); c.width = Math.round(sw / 2); c.height = Math.round(sh / 2);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    src = c; sw = c.width; sh = c.height;
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (fmt.value === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } // JPG has no transparency
  x.drawImage(src, 0, 0, w, h);
  result = await new Promise(r => c.toBlob(r, fmt.value, qual.value / 100));
  if (!result) return status('Your browser couldn’t save that format. Try JPG.', true);
  $('#saved').textContent = w + ' × ' + h + ' px';
  $('#sizes').textContent = fmtSize(file.size) + ' → ' + fmtSize(result.size);
  $('#result').style.display = 'block'; status('');
});

$('#dl').addEventListener('click', () => {
  if (!result) return;
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[result.type] || 'jpg';
  download(result, outName(file.name, '-' + W.value + 'x' + H.value, ext));
});
