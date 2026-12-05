/* Meme maker: big outlined text at the top and bottom of any picture. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize } from './common.js';
let file = null, bmp = null; const cv = $('#cv'), ctx = cv.getContext('2d');
const FONT = 'Impact, "Anton", "Arial Black", "Helvetica Neue", system-ui, sans-serif';
oneImage((f, b) => { file = f; bmp = b; draw(); }, 40e6);
['#top', '#bottom', '#size', '#caps', '#col'].forEach(s => $(s).addEventListener('input', draw));
// wrap a line of text to the width; returns lines
function wrap(x, t, max) { const out = []; t.split('\n').forEach(p => { let cur = ''; p.split(' ').forEach(w => { const n = cur ? cur + ' ' + w : w; if (x.measureText(n).width > max && cur) { out.push(cur); cur = w; } else cur = n; }); out.push(cur); }); return out.filter((l, i, a) => l || a.length === 1); }
function paint(x, W, H) {
  x.drawImage(bmp, 0, 0, W, H);
  const caps = $('#caps').checked, px = Math.round(Math.min(W, H) * $('#size').value / 100), m = px * 0.35;
  x.font = '900 ' + px + 'px ' + FONT; x.textAlign = 'center'; x.lineJoin = 'round'; x.fillStyle = $('#col').value; x.strokeStyle = $('#col').value === '#000000' ? '#fff' : '#000'; x.lineWidth = Math.max(2, px / 7);
  const put = (t, top) => { if (!t.trim()) return; const lines = wrap(x, caps ? t.toUpperCase() : t, W - 2 * m).slice(0, 4), lh = px * 1.08;
    lines.forEach((l, i) => { const y = top ? m + px * 0.9 + i * lh : H - m - (lines.length - 1 - i) * lh - px * 0.12; x.strokeText(l, W / 2, y); x.fillText(l, W / 2, y); }); };
  put($('#top').value.slice(0, 200), true); put($('#bottom').value.slice(0, 200), false);
}
function draw() { if (!bmp) return; const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height)); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k); paint(ctx, cv.width, cv.height); }
$('#go').addEventListener('click', async () => {
  if (!bmp) return; const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); paint(c.getContext('2d'), c.width, c.height);
  const blob = await canvasBlob(c, 'image/jpeg', 0.92); status(''); showResult(blob, outName(file.name, '-meme', 'jpg'), 'Meme ready', c.width + ' × ' + c.height + ' px · ' + fmtSize(blob.size));
});
