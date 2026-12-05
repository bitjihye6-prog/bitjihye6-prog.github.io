/* Barcode maker: Code 128 (letters and numbers), EAN-13 and UPC-A, saved as PNG or SVG. Made on your device.
   The bar patterns are the published Code 128 and EAN/UPC tables. */
import { $, status, download } from './common.js';
const C128 = ['212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412', '211214', '211232', '2331112'];
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const Rc = L.map(p => [...p].map(b => b === '1' ? '0' : '1').join('')), G = Rc.map(p => [...p].reverse().join(''));
const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const widths = w => [...w].map((n, i) => (i % 2 ? '0' : '1').repeat(+n)).join('');

// Code 128: set C for runs of digits (shorter bars), set B for everything else
function code128(text) {
  if (!/^[\x20-\x7E]+$/.test(text)) throw new Error('Code 128 here takes plain letters, numbers and symbols (no accents or emoji).');
  const codes = []; let i = 0, set = null;
  const digitsAt = k => { let n = 0; while (k + n < text.length && /\d/.test(text[k + n])) n++; return n; };
  while (i < text.length) {
    const run = digitsAt(i), useC = run >= 4 || (run >= 2 && run === text.length - i && (set === 'C' || i === 0));
    if (useC && run >= 2) {
      if (set !== 'C') { codes.push(set === null ? 105 : 99); set = 'C'; }
      const pairs = Math.floor(run / 2); for (let p = 0; p < pairs; p++) { codes.push(+text.substr(i, 2)); i += 2; }
    } else {
      if (set !== 'B') { codes.push(set === null ? 104 : 100); set = 'B'; }
      codes.push(text.charCodeAt(i) - 32); i++;
    }
  }
  const check = codes.reduce((s, c, k) => s + c * (k || 1), 0) % 103;
  return widths(codes.concat(check).map(c => C128[c]).join('') + C128[106]);
}
const eanCheck = d => { const s = [...d].reduce((a, c, i) => a + +c * (i % 2 ? 3 : 1), 0); return String((10 - s % 10) % 10); };
function ean13(d) {
  if (!/^\d{12,13}$/.test(d)) throw new Error('EAN-13 needs 12 digits (the 13th, the check digit, is worked out for you).');
  const c = eanCheck(d.slice(0, 12)); if (d.length === 13 && d[12] !== c) throw new Error('The last digit should be ' + c + '. Check the number, or leave the last digit off.');
  d = d.slice(0, 12) + c; const par = PAR[+d[0]];
  let bits = '101'; for (let i = 1; i <= 6; i++) bits += (par[i - 1] === 'L' ? L : G)[+d[i]]; bits += '01010'; for (let i = 7; i <= 12; i++) bits += Rc[+d[i]]; bits += '101';
  return { bits, text: d };
}
function upca(d) {
  if (!/^\d{11,12}$/.test(d)) throw new Error('UPC-A needs 11 digits (the 12th, the check digit, is worked out for you).');
  const c = eanCheck('0' + d.slice(0, 11)); if (d.length === 12 && d[11] !== c) throw new Error('The last digit should be ' + c + '. Check the number, or leave the last digit off.');
  return { bits: ean13('0' + d.slice(0, 11) + c).bits, text: d.slice(0, 11) + c };
}
let cur = null;
function make() {
  const type = $('#type').value, raw = $('#txt').value.trim().slice(0, 80);
  $('#txt').placeholder = type === 'c128' ? 'Any text, like ABC-12345' : type === 'ean' ? '12 digits' : '11 digits';
  if (!raw) { cur = null; $('#bc').getContext('2d').clearRect(0, 0, 9999, 9999); status(''); return; }
  try {
    const r = type === 'c128' ? { bits: code128(raw), text: raw } : type === 'ean' ? ean13(raw.replace(/\s/g, '')) : upca(raw.replace(/\s/g, ''));
    cur = { ...r, type }; status(type === 'c128' ? '' : 'Full number: ' + r.text); paint($('#bc'), 3);
  } catch (e) { cur = null; status(e.message, true); }
}
// draw at m pixels per bar module, with quiet space either side and the text underneath
function paint(c, m) {
  const q = 10, bh = +$('#h').value, show = $('#human').checked, W = (cur.bits.length + 2 * q) * m, fs = Math.round(m * 9), H = Math.round(bh * m / 3) + (show ? fs + m * 4 : 0) + m * 4;
  c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000';
  for (let i = 0; i < cur.bits.length; i++) if (cur.bits[i] === '1') x.fillRect((q + i) * m, m * 2, m, Math.round(bh * m / 3));
  if (show) { x.font = fs + 'px ui-monospace, Menlo, Consolas, monospace'; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(cur.text, W / 2, Math.round(bh * m / 3) + m * 3); }
}
function svg() {
  const q = 10, bh = +$('#h').value / 3, show = $('#human').checked, W = cur.bits.length + 2 * q, H = bh + 4 + (show ? 13 : 0);
  let rects = '', i = 0; while (i < cur.bits.length) { if (cur.bits[i] === '1') { let j = i; while (cur.bits[j] === '1') j++; rects += `<rect x="${q + i}" y="2" width="${j - i}" height="${bh}"/>`; i = j; } else i++; }
  const esc = s => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 4}" height="${H * 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${rects}</g>` +
    (show ? `<text x="${W / 2}" y="${bh + 12}" font-family="monospace" font-size="9" text-anchor="middle">${esc(cur.text)}</text>` : '') + '</svg>';
}
['#type', '#txt', '#h', '#human'].forEach(s => $(s).addEventListener('input', make));
const name = () => 'barcode-' + cur.text.replace(/[^A-Za-z0-9-]+/g, '').slice(0, 30);
$('#png').addEventListener('click', () => { if (!cur) return status('Type something to put in the barcode first.', true); const c = document.createElement('canvas'); paint(c, 6); c.toBlob(b => download(b, name() + '.png'), 'image/png'); });
$('#svg').addEventListener('click', () => { if (!cur) return status('Type something to put in the barcode first.', true); download(new Blob([svg()], { type: 'image/svg+xml' }), name() + '.svg'); });
make();
