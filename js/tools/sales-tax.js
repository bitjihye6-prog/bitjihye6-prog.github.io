/* Sales tax for each province and territory (2026 rates). The maths only. */
import { $, el, live, money, stats } from './kit.js';
import { num } from './common.js';
// [name of the provincial part, its rate]; HST provinces have one combined tax
const R = { AB: [], BC: [['PST', 7]], MB: [['RST', 7]], SK: [['PST', 6]], QC: [['QST', 9.975]], YT: [], NT: [], NU: [],
  ON: 'HST13', NB: 'HST15', NL: 'HST15', NS: 'HST14', PE: 'HST15' };
function calc() {
  const p = $('#prov').value, a = num($('#amt').value), out = $('#out'); out.textContent = '';
  if (!(a >= 0)) { el('p', 'note', out, 'Type an amount.'); return; }
  const parts = typeof R[p] === 'string' ? [['HST', +R[p].slice(3)]] : [['GST', 5], ...R[p]], rate = parts.reduce((s, x) => s + x[1], 0);
  const before = $('#mode').value === 'add' ? a : a / (1 + rate / 100), tiles = [['Before tax', money(before)]];
  parts.forEach(([n, r]) => tiles.push([n + ' ' + r + '%', money(before * r / 100)]));
  tiles.push(['Total tax ' + (+rate.toFixed(3)) + '%', money(before * rate / 100)], ['Total', money(before * (1 + rate / 100))]);
  stats(out, tiles);
}
live(calc);
