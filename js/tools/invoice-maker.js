/* Invoice maker: builds a PDF with pdf-lib from what is typed here. Nothing is sent or saved; closing the tab clears it. */
import { $, el, status, loadPdfLib, download, outName } from './common.js';
const NODEC = new Set(['KRW']);
const num = (v, lo, hi) => { const n = Number(String(v).replace(/,/g, '')); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0; };
const money = (n, c) => c + ' ' + n.toLocaleString('en-US', { minimumFractionDigits: NODEC.has(c) ? 0 : 2, maximumFractionDigits: NODEC.has(c) ? 0 : 2 });
const today = new Date(), iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
$('#date').value = iso(today); $('#due').value = iso(new Date(today.getTime() + 14 * 864e5));
function row(desc = '', qty = 1, price = '') {
  if ($('#items').children.length >= 50) return status('Up to 50 lines.', true);
  const r = el('div', 'it', $('#items'));
  const i = (cls, type, val, ph, extra) => { const e = el('input', cls, r); e.type = type; e.value = val; e.placeholder = ph; Object.assign(e, extra || {}); e.addEventListener('input', total); return e; };
  i('d', 'text', desc, 'Description', { maxLength: 120 }); i('q', 'number', qty, 'Qty', { min: 0, max: 1e6, step: 'any' }); i('p', 'number', price, 'Price', { min: 0, max: 1e9, step: 'any' });
  const x = el('button', '', r, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove line'); x.addEventListener('click', () => { r.remove(); total(); });
  total();
}
function lines() { return [...document.querySelectorAll('#items .it')].map(r => ({ d: r.querySelector('.d').value.trim(), q: num(r.querySelector('.q').value, 0, 1e6), p: num(r.querySelector('.p').value, 0, 1e9) })).filter(l => l.d || l.p); }
function sums() { const sub = lines().reduce((s, l) => s + l.q * l.p, 0), tax = sub * num($('#tax').value, 0, 100) / 100; return { sub, tax, all: sub + tax }; }
function total() { $('#total').textContent = 'Total ' + money(sums().all, $('#cur').value); }
$('#add').addEventListener('click', () => row()); ['tax', 'cur'].forEach(id => $('#' + id).addEventListener('input', total));
row('Design work', 10, 75); row();
// The built-in PDF font covers Western European letters; anything else is swapped for "?" so the PDF never breaks.
const safe = s => String(s).replace(/[^\x20-\x7E -ÿ€–—‘’“”•…\n]/g, '?');
$('#go').addEventListener('click', async () => {
  const L = lines(); if (!L.length) return status('Add at least one line with a description and a price.', true);
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const doc = await PDFDocument.create(), f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([612, 792]), y = 740; const cur = $('#cur').value, ink = rgb(0.1, 0.11, 0.14), mute = rgb(0.42, 0.45, 0.5);
  const text = (s, x, yy, o = {}) => page.drawText(safe(s), { x, y: yy, size: o.size || 10, font: o.bold ? fb : f, color: o.color || ink });
  const right = (s, xr, yy, o = {}) => { s = safe(s); text(s, xr - (o.bold ? fb : f).widthOfTextAtSize(s, o.size || 10), yy, o); };
  text('INVOICE', 48, y, { size: 26, bold: true }); right(safe($('#num').value), 564, y + 6, { size: 12, bold: true });
  right('Date: ' + $('#date').value, 564, y - 12, { color: mute }); right('Due: ' + $('#due').value, 564, y - 26, { color: mute });
  y -= 70; text('FROM', 48, y, { size: 8, bold: true, color: mute }); text('BILL TO', 320, y, { size: 8, bold: true, color: mute });
  const block = (s, x, yy) => s.split('\n').slice(0, 6).forEach((l, i) => text(l.slice(0, 60), x, yy - 14 - i * 13));
  block($('#from').value, 48, y); block($('#to').value, 320, y);
  y -= 120; page.drawRectangle({ x: 48, y: y - 6, width: 516, height: 22, color: rgb(0.93, 0.95, 0.96) });
  text('Description', 56, y, { bold: true, size: 9 }); right('Qty', 380, y, { bold: true, size: 9 }); right('Price', 470, y, { bold: true, size: 9 }); right('Amount', 556, y, { bold: true, size: 9 });
  y -= 24;
  for (const l of L) {
    if (y < 120) { page = doc.addPage([612, 792]); y = 740; }
    text(l.d.slice(0, 70), 56, y); right(String(l.q), 380, y); right(money(l.p, cur), 470, y); right(money(l.q * l.p, cur), 556, y);
    page.drawLine({ start: { x: 48, y: y - 8 }, end: { x: 564, y: y - 8 }, thickness: 0.5, color: rgb(0.88, 0.9, 0.92) }); y -= 22;
  }
  const s = sums(); y -= 8;
  right('Subtotal', 470, y, { color: mute }); right(money(s.sub, cur), 556, y); y -= 16;
  right('Tax (' + num($('#tax').value, 0, 100) + '%)', 470, y, { color: mute }); right(money(s.tax, cur), 556, y); y -= 22;
  right('Total', 470, y, { bold: true, size: 13 }); right(money(s.all, cur), 556, y, { bold: true, size: 13 });
  const notes = $('#notes').value.trim(); if (notes) { y -= 50; text('NOTES', 48, y, { size: 8, bold: true, color: mute }); notes.split('\n').slice(0, 6).forEach((l, i) => text(l.slice(0, 95), 48, y - 14 - i * 13, { color: mute })); }
  download(new Blob([await doc.save()], { type: 'application/pdf' }), outName($('#num').value || 'invoice', '', 'pdf'));
  const typed = $('#from').value + $('#to').value + $('#num').value + L.map(l => l.d).join('') + notes;
  status(safe(typed) !== typed ? 'Saved. Some letters aren’t in the PDF’s built-in font and show as “?”.' : 'Saved your invoice PDF.');
});
