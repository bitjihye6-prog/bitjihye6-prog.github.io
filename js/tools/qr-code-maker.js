/* QR code maker: made with our own encoder (qr.js) on this device. Downloads as PNG or SVG. */
import { $, status, download, canvasBlob } from './common.js';
import { makeQr } from './qr.js';
let qr = null;
const hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000';
function draw() {
  const t = $('#txt').value || 'https://drakiverse.studio';
  try { qr = makeQr(t, $('#lvl').value); status(''); } catch (e) { qr = null; return status('That’s too long for a QR code. Shorten it, or lower the damage protection.', true); }
  const c = $('#qr'), x = c.getContext('2d'), q = 4, n = qr.size + q * 2, s = Math.floor(256 / n) || 1;
  c.width = c.height = n * s; x.fillStyle = hex($('#bg').value); x.fillRect(0, 0, c.width, c.height); x.fillStyle = hex($('#fg').value);
  for (let y = 0; y < qr.size; y++) for (let xx = 0; xx < qr.size; xx++) if (qr.get(xx, y)) x.fillRect((xx + q) * s, (y + q) * s, s, s);
}
['txt', 'lvl', 'fg', 'bg'].forEach(id => $('#' + id).addEventListener('input', draw)); draw();
$('#dl').addEventListener('click', async () => {
  if (!qr) return; const px = +$('#px').value, n = qr.size + 8, s = Math.max(1, Math.floor(px / n)), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = n * s; x.fillStyle = hex($('#bg').value); x.fillRect(0, 0, c.width, c.height); x.fillStyle = hex($('#fg').value);
  for (let y = 0; y < qr.size; y++) for (let xx = 0; xx < qr.size; xx++) if (qr.get(xx, y)) x.fillRect((xx + 4) * s, (y + 4) * s, s, s);
  download(await canvasBlob(c, 'image/png'), 'qr-code.png');
});
$('#dlsvg').addEventListener('click', () => {
  if (!qr) return; const n = qr.size + 8; let d = '';
  for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) if (qr.get(x, y)) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + hex($('#bg').value) + '"/><path d="' + d + '" fill="' + hex($('#fg').value) + '"/></svg>';
  download(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
});
