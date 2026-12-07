/* SVG to PNG: the SVG is drawn as a picture (an <img>, where scripts inside an SVG never run) at the size you choose. */
import { $, status, pickFiles, listFile } from './kit.js';
import { canvasBlob, showResult, outName, fmtSize } from './common.js';
let name = '', img = null, ratio = 1; const cv = $('#cv');
pickFiles(f => /svg/.test(f.type) || /\.svg$/i.test(f.name), async ([f]) => {
  if (f.size > 20 * 1048576) return status('That SVG is too big.', true);
  const head = await f.slice(0, 4096).text(); if (!/<svg[\s>]/i.test(head)) return status('That file isn’t an SVG.', true);
  const url = URL.createObjectURL(new Blob([await f.arrayBuffer()], { type: 'image/svg+xml' })), im = new Image();
  im.onload = () => { img = im; name = f.name; ratio = (im.naturalHeight || 1) / (im.naturalWidth || 1); if (!im.naturalWidth) { ratio = 1; } listFile(f, Math.round(im.naturalWidth || 0) + ' × ' + Math.round(im.naturalHeight || 0)); status(''); $('#opts').hidden = false; draw(cv, Math.min(900, +$('#w').value)); };
  im.onerror = () => { URL.revokeObjectURL(url); status('That SVG couldn’t be drawn. It may be damaged or use features browsers can’t show.', true); };
  im.src = url;
});
function draw(c, w) {
  w = Math.max(1, Math.min(8000, Math.round(w) || 1024)); const h = Math.max(1, Math.round(w * ratio)); if (w * h > 64e6) throw new Error('That size is too big.');
  c.width = w; c.height = h; const x = c.getContext('2d'), bg = $('#bg').value; x.clearRect(0, 0, w, h);
  if (bg !== 'none') { x.fillStyle = bg === 'custom' ? $('#col').value : bg; x.fillRect(0, 0, w, h); } x.drawImage(img, 0, 0, w, h); return c;
}
['#w', '#bg', '#col'].forEach(s => $(s).addEventListener('input', () => { if (img) draw(cv, Math.min(900, +$('#w').value)); }));
$('#go').addEventListener('click', async () => { if (!img) return; try { const c = draw(document.createElement('canvas'), +$('#w').value), b = await canvasBlob(c, 'image/png'); showResult(b, outName(name, '', 'png'), 'PNG ready', c.width + ' × ' + c.height + ' · ' + fmtSize(b.size)); } catch (e) { status(e.message, true); } });
