/* Screenshot frame: puts a screenshot in a phone or browser frame on a coloured background, for posts and app listings. All in this tab. */
import { $, status, oneImage, canvasBlob, showResult, outName, fmtSize } from './common.js';
let file = null, bmp = null;
const cv = $('#cv'), ctx = cv.getContext('2d');
const BG = { teal: ['#06201f', '#0f5a55', '#7FE3D0'], ocean: ['#050b1c', '#123a7a', '#5EC8FF'], night: ['#05070d', '#0b1626', '#1d3b52'], sand: ['#f3efe6', '#e7dcc6', '#d4c3a1'], white: ['#ffffff', '#f2f4f7', '#e6eaf0'] };
const SIZE = { fit: null, sq: [2048, 2048], pt: [1638, 2048], st: [1152, 2048], ls: [2048, 1152] };
oneImage((f, b) => { file = f; bmp = b; draw(); }, 40e6);
['#frame', '#bg', '#size', '#pad', '#shadow', '#url', '#custom'].forEach(s => $(s).addEventListener('input', draw));
function rr(x, X, Y, W, H, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, W, H, r); else x.rect(X, Y, W, H); }
function paint(x, W, H) {
  const kind = $('#frame').value, pad = $('#pad').value / 100, bgk = $('#bg').value;
  const cols = bgk === 'custom' ? [$('#custom').value, $('#custom').value, $('#custom').value] : BG[bgk], g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, cols[0]); g.addColorStop(0.6, cols[1]); g.addColorStop(1, cols[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // the frame's outer size, fitted inside the padding
  const iw = bmp.width, ih = bmp.height, bez = kind === 'phone' ? 0.035 : 0, bar = kind === 'browser' ? 0.075 : 0;
  const fw = iw * (1 + 2 * bez), fh = kind === 'phone' ? ih + iw * 2 * bez : ih + iw * bar;
  const k = Math.min(W * (1 - 2 * pad) / fw, H * (1 - 2 * pad) / fh), w = fw * k, h = fh * k, X = (W - w) / 2, Y = (H - h) / 2, u = iw * k;
  if ($('#shadow').checked) { x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = Math.min(W, H) * 0.05; x.shadowOffsetY = Math.min(W, H) * 0.02; rr(x, X, Y, w, h, kind === 'phone' ? u * 0.13 : u * 0.02); x.fillStyle = '#000'; x.fill(); x.restore(); }
  if (kind === 'phone') {
    const r = u * 0.13, b = u * bez; rr(x, X, Y, w, h, r); x.fillStyle = '#0b0d12'; x.fill(); x.lineWidth = Math.max(1, u * 0.006); x.strokeStyle = '#3a4250'; x.stroke();
    x.save(); rr(x, X + b, Y + b, u, ih * k, r - b); x.clip(); x.drawImage(bmp, X + b, Y + b, u, ih * k); x.restore();
    const q = Math.min(u, ih * k); rr(x, X + w / 2 - q * 0.14, Y + b + q * 0.025, q * 0.28, q * 0.075, q * 0.04); x.fillStyle = '#000'; x.fill();
  } else if (kind === 'browser') {
    const r = u * 0.02, bh = u * bar; rr(x, X, Y, w, h, r); x.fillStyle = '#1b2230'; x.fill();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { x.beginPath(); x.arc(X + bh * 0.45 + i * bh * 0.42, Y + bh / 2, bh * 0.13, 0, 7); x.fillStyle = c; x.fill(); });
    const ux = X + bh * 1.6, uw = w - bh * 2.2; rr(x, ux, Y + bh * 0.22, uw, bh * 0.56, bh * 0.28); x.fillStyle = '#0d121b'; x.fill();
    x.fillStyle = '#9fb0c4'; x.font = Math.round(bh * 0.3) + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; x.textBaseline = 'middle';
    x.save(); x.beginPath(); x.rect(ux, Y, uw - bh * 0.3, bh); x.clip(); x.fillText($('#url').value.slice(0, 80), ux + bh * 0.3, Y + bh / 2); x.restore();
    x.save(); rr(x, X, Y + bh, w, h - bh, [0, 0, r, r]); x.clip(); x.drawImage(bmp, X, Y + bh, w, h - bh); x.restore();
  } else { x.save(); rr(x, X, Y, w, h, u * 0.03); x.clip(); x.drawImage(bmp, X, Y, w, h); x.restore(); }
}
function dims() { const s = SIZE[$('#size').value]; if (s) return s; const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)); return [Math.round(bmp.width * k * 1.35), Math.round(bmp.height * k * 1.25)]; }
function draw() { if (!bmp) return; $('#urlrow').hidden = $('#frame').value !== 'browser'; $('#customrow').hidden = $('#bg').value !== 'custom'; const [W, H] = dims(), k = Math.min(1, 700 / Math.max(W, H)); cv.width = Math.round(W * k); cv.height = Math.round(H * k); paint(ctx, cv.width, cv.height); }
$('#go').addEventListener('click', async () => {
  if (!bmp) return; const [W, H] = dims(), c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), W, H);
  const blob = await canvasBlob(c, 'image/png'); status('');
  showResult(blob, outName(file.name, '-framed', 'png'), 'Framed picture ready', W + ' × ' + H + ' px · ' + fmtSize(blob.size));
});
