/* Sale price with stacked discounts and tax, and a unit price comparison. */
import { $, el, tabs, stats, money } from './kit.js';
import { num } from './common.js';
tabs();
function sale() {
  const p = num($('#p').value), d1 = num($('#d1').value) || 0, d2 = num($('#d2').value) || 0, tx = num($('#tx').value) || 0, out = $('#out1'); out.textContent = '';
  if (!(p >= 0)) { el('p', 'note', out, 'Type the price.'); return; }
  const after = p * (1 - Math.min(100, d1) / 100) * (1 - Math.min(100, d2) / 100), off = p - after;
  stats(out, [['Sale price', money(after)], ['You save', money(off) + ' · ' + (p ? (off / p * 100).toFixed(1) : 0) + '%'], ['With tax', money(after * (1 + tx / 100))]]);
  if (d2) el('p', 'note', out, 'Two discounts aren’t added together: ' + d1 + '% then ' + d2 + '% off is ' + (off / p * 100).toFixed(1) + '% off in total.');
}
['#p', '#d1', '#d2', '#tx'].forEach(s => $(s).addEventListener('input', sale)); sale();
// unit price
const UNITS = { g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000], oz: ['g', 28.3495], lb: ['g', 453.592], each: ['each', 1] };
function addItem(name, price, size, u0) {
  const r = el('div', 'rowi', $('#items'));
  const f = (lbl, html) => { const l = el('label', 'f', r, lbl); const i = document.createElement(html.tag); Object.assign(i, html.p); l.appendChild(i); i.addEventListener('input', unitCalc); return i; };
  f('Item', { tag: 'input', p: { type: 'text', value: name, maxLength: 40 } }); f('Price', { tag: 'input', p: { type: 'number', value: price, min: 0, step: 'any', inputMode: 'decimal' } }); f('Size', { tag: 'input', p: { type: 'number', value: size, min: 0, step: 'any', inputMode: 'decimal' } });
  const s = f('Unit', { tag: 'select', p: {} }); Object.keys(UNITS).forEach(k => { const o = el('option', '', s, k); o.value = k; }); s.value = u0;
  const x = el('button', 'btn ghost sm', r, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove'); x.addEventListener('click', () => { r.remove(); unitCalc(); });
}
function unitCalc() {
  const out = $('#out2'); out.textContent = ''; const rows = [...$('#items').children].map(r => { const [n, p, s, u] = r.querySelectorAll('input,select'); const [base, k] = UNITS[u.value]; const q = num(s.value) * k; return { n: n.value || 'Item', p: num(p.value), q, base, per: num(p.value) / q }; }).filter(x => x.per > 0 && Number.isFinite(x.per));
  if (rows.length < 2) { el('p', 'note', out, 'Fill in two or more items.'); return; }
  const bases = new Set(rows.map(r => r.base)); if (bases.size > 1) { el('p', 'note', out, 'Compare the same kind of unit (weight with weight, volume with volume).'); return; }
  rows.sort((a, b) => a.per - b.per); const best = rows[0], base = best.base, k = base === 'each' ? 1 : 100;
  const t = el('table', 'tbl', out), hr = el('tr', '', el('thead', '', t)); ['Item', 'Price per ' + (base === 'each' ? 'item' : '100 ' + base), ''].forEach(h => el('th', '', hr, h)); const tb = el('tbody', '', t);
  rows.forEach((r, i) => { const tr = el('tr', '', tb); el('td', '', tr, r.n); el('td', '', tr, money(r.per * k)); el('td', '', tr, i === 0 ? '✓ Cheapest' : '+' + ((r.per / best.per - 1) * 100).toFixed(0) + '%'); });
}
addItem('Small', '4.99', '500', 'g'); addItem('Big', '8.49', '1', 'kg');
$('#add').addEventListener('click', () => { addItem('', '', '', 'g'); });
unitCalc();
