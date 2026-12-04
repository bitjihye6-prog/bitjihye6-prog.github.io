/* Compress image: redraw as JPG or WebP at a chosen quality, optionally smaller. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize, EXT } from './common.js';
let file = null, bmp = null, url = null;
oneImage((f, b) => { file = f; bmp = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); $('#preview').src = url; $('#orig').textContent = 'Now: ' + b.width + ' × ' + b.height + ' px · ' + fmtSize(f.size); });
$('#qual').addEventListener('input', () => { $('#qv').textContent = $('#qual').value + '%'; });
$('#go').addEventListener('click', async () => {
  if (!bmp) return;
  const max = +$('#max').value, k = max && Math.max(bmp.width, bmp.height) > max ? max / Math.max(bmp.width, bmp.height) : 1;
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d'), type = $('#fmt').value; x.imageSmoothingQuality = 'high';
  if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(bmp, 0, 0, c.width, c.height);
  const b = await canvasBlob(c, type, $('#qual').value / 100);
  if (!b) return status('Your browser couldn’t save that format. Try JPG.', true);
  if (b.size >= file.size && k === 1) return status('This image is already well compressed. Try a lower quality or a smaller size.');
  status(''); showResult(b, outName(file.name, '-small', EXT[type]), Math.max(0, Math.round((1 - b.size / file.size) * 100)) + '% smaller', fmtSize(file.size) + ' → ' + fmtSize(b.size) + ' · ' + c.width + ' × ' + c.height + ' px');
});
