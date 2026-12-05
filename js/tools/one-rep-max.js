/* One-rep max and plate calculator. Estimates only: it doesn't tell you what to lift. Nothing is saved or sent. */
import { $, el, num } from './common.js';
const kg = () => $('#u').value === 'kg';
function rm() {
  const w = num($('#w').value), r = Math.round(num($('#r').value)), out = $('#rmout'); out.textContent = '';
  if (!(w > 0 && w < 2000 && r >= 1 && r <= 15)) { el('p', 'note', out, 'Type a weight and how many clean reps you did (1–15).'); return; }
  const ep = r === 1 ? w : w * (1 + r / 30), br = r === 1 ? w : w * 36 / (37 - r), avg = (ep + br) / 2, u = kg() ? ' kg' : ' lb', step = kg() ? 2.5 : 5, rd = x => Math.round(x / step) * step;
  const st = el('div', 'stats', out); [['Estimated 1RM', avg.toFixed(1) + u], ['Epley formula', ep.toFixed(1) + u], ['Brzycki formula', br.toFixed(1) + u]].forEach(([k, v]) => { const d = el('div', '', st); el('b', '', d, v); el('span', '', d, k); });
  const t = el('table', 'tbl', out), hr = el('tr', '', el('thead', '', t)); ['% of 1RM', 'Weight', 'Rounded'].forEach(h => el('th', '', hr, h)); const b = el('tbody', '', t);
  [100, 95, 90, 85, 80, 75, 70, 65, 60, 50].forEach(p => { const r2 = el('tr', '', b); el('td', '', r2, p + '%'); el('td', '', r2, (avg * p / 100).toFixed(1) + u); el('td', '', r2, rd(avg * p / 100) + u); });
}
const PL = { kg: [[25, '#d33'], [20, '#36c'], [15, '#eb3'], [10, '#3a5'], [5, '#eee'], [2.5, '#555'], [1.25, '#999']], lb: [[45, '#36c'], [35, '#eb3'], [25, '#3a5'], [10, '#eee'], [5, '#d33'], [2.5, '#555']] };
function plates() {
  const unit = $('#pu').value, list = PL[unit], tgt = num($('#tw').value), bar = num($('#bar').value), out = $('#pout'), vis = $('#plates'); out.textContent = ''; vis.textContent = '';
  if (!(tgt > 0 && bar >= 0 && tgt < 2000)) { el('p', 'note', out, 'Type the total weight you want on the bar.'); return; }
  if (tgt < bar) { el('p', 'note', out, 'That’s less than the bar on its own (' + bar + ' ' + unit + ').'); return; }
  let side = (tgt - bar) / 2; const use = [];
  list.forEach(([p]) => { while (side >= p - 1e-9 && use.length < 30) { use.push(p); side -= p; } });
  const got = bar + 2 * use.reduce((a, b) => a + b, 0);
  el('div', 'big', out, use.length ? 'Each side: ' + use.join(' + ') + ' ' + unit : 'Just the bar');
  el('p', 'note', out, Math.abs(got - tgt) < 1e-6 ? 'That makes exactly ' + got + ' ' + unit + '.' : 'Closest with these plates: ' + got + ' ' + unit + ' (' + (tgt - got).toFixed(2).replace(/\.?0+$/, '') + ' ' + unit + ' short).');
  el('div', 'bar', vis); use.forEach(p => { const c = list.find(x => x[0] === p), d = el('div', 'pl', vis, String(p)); d.style.background = c[1]; d.style.height = (40 + p / list[0][0] * 80) + 'px'; });
}
$('#pu').addEventListener('change', () => { $('#bar').value = $('#pu').value === 'kg' ? 20 : 45; plates(); });
['#w', '#r', '#u'].forEach(s => $(s).addEventListener('input', rm)); ['#tw', '#bar'].forEach(s => $(s).addEventListener('input', plates));
rm(); plates();
