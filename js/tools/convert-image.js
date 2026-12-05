/* Convert image: redraw and save as JPG, PNG or WebP. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize, EXT } from './common.js';
let file = null, bmp = null, url = null;
oneImage((f, b) => { file = f; bmp = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); $('#preview').src = url; $('#orig').textContent = 'Now: ' + (f.type.replace('image/', '').toUpperCase() || 'image') + ' · ' + b.width + ' × ' + b.height + ' px · ' + fmtSize(f.size); });
$('#go').addEventListener('click', async () => {
  if (!bmp) return;
  const type = document.querySelector('input[name=fmt]:checked').value, c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  const x = c.getContext('2d'); if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(bmp, 0, 0);
  const b = await canvasBlob(c, type, 0.92);
  if (!b || b.type !== type) return status('Your browser can’t save that format. Try JPG or PNG.', true);
  status(''); showResult(b, outName(file.name, '', EXT[type]), 'Now a ' + EXT[type].toUpperCase(), fmtSize(file.size) + ' → ' + fmtSize(b.size));
});
