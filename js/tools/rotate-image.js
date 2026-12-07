/* Rotate and flip image: quarter turns, mirror, flip, and a small straighten that crops the corners. */
import { $, status } from './kit.js';
import { oneImage } from './common.js';
import { saveCanvas } from './imgsave.js';
let name = '', bmp = null, q = 0, mh = false, mv = false; const cv = $('#cv');
oneImage((f, b) => { name = f.name; bmp = b; q = 0; mh = mv = false; $('#ang').value = 0; draw(); });
function render(c, k) {
  const a = +$('#ang').value * Math.PI / 180, sw = q % 2, w0 = bmp.width * k, h0 = bmp.height * k, W = sw ? h0 : w0, H = sw ? w0 : h0;
  // straightening: zoom in just enough that no empty corners show
  const z = a ? (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(W / H, H / W)) : 1;
  c.width = Math.round(W); c.height = Math.round(H); const x = c.getContext('2d');
  x.translate(W / 2, H / 2); x.rotate(q * Math.PI / 2 + a); x.scale((mh ? -1 : 1) * z, (mv ? -1 : 1) * z); x.drawImage(bmp, -w0 / 2, -h0 / 2, w0, h0); return c;
}
const draw = () => { if (bmp) render(cv, Math.min(1, 1100 / Math.max(bmp.width, bmp.height))); $('#av').textContent = $('#ang').value + '°'; };
$('#l').addEventListener('click', () => { q = (q + 3) % 4; draw(); }); $('#r').addEventListener('click', () => { q = (q + 1) % 4; draw(); });
$('#h').addEventListener('click', () => { if (q % 2) mv = !mv; else mh = !mh; draw(); }); $('#v').addEventListener('click', () => { if (q % 2) mh = !mh; else mv = !mv; draw(); });
$('#ang').addEventListener('input', draw);
$('#go').addEventListener('click', async () => { if (!bmp) return; status('Saving…'); await saveCanvas(render(document.createElement('canvas'), 1), name, '-rotated', 'Photo ready'); status(''); });
