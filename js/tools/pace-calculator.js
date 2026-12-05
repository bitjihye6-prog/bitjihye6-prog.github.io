/* Pace calculator: pace from a time, time from a pace, splits and race-time estimates. Nothing is saved or sent. */
import { $, el, num } from './common.js';
const MI = 1.609344, two = n => String(n).padStart(2, '0');
const hms = s => { if (!Number.isFinite(s) || s <= 0) return '—'; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + two(m) : m) + ':' + two(x); };
const secs = (h, m, s) => (num(h) || 0) * 3600 + (num(m) || 0) * 60 + (num(s) || 0);
document.querySelectorAll('[data-km]').forEach(b => b.addEventListener('click', () => { $('#unit').value = 'km'; $('#dist').value = b.dataset.km; run(); }));
document.querySelectorAll('input[name=find]').forEach(r => r.addEventListener('change', () => { const f = r.value; $('#trow').hidden = f === 'time'; $('#prow').hidden = f === 'pace'; $('#drow').hidden = f === 'dist'; run(); }));
function run() {
  const find = document.querySelector('input[name=find]:checked').value, unit = $('#unit').value, out = $('#out'); out.textContent = '';
  const toKm = d => unit === 'mi' ? d * MI : d, perKmFromUnit = p => unit === 'mi' ? p / MI : p;
  let km = toKm(num($('#dist').value)), t = secs($('#h').value, $('#m').value, $('#s').value), pk = perKmFromUnit(secs(0, $('#pm').value, $('#ps').value));
  if (find === 'pace') pk = t / km; else if (find === 'time') t = pk * km; else km = t / pk;
  if (!(km > 0 && t > 0 && pk > 0 && Number.isFinite(km + t + pk))) { el('p', 'note', out, 'Fill in the two boxes above to see the answer.'); return; }
  if (km > 1000) { el('p', 'note', out, 'That’s further than this calculator goes (1,000 km).'); return; }
  const st = el('div', 'stats', out);
  [['Time', hms(t)], ['Pace per km', hms(pk)], ['Pace per mile', hms(pk * MI)], ['Distance', (km).toFixed(2) + ' km · ' + (km / MI).toFixed(2) + ' mi'], ['Speed', (3600 / pk).toFixed(1) + ' km/h · ' + (3600 / pk / MI).toFixed(1) + ' mph']]
    .forEach(([k, v]) => { const d = el('div', '', st); el('b', '', d, v); el('span', '', d, k); });
  // splits for each km (or mile), up to 50
  const step = unit === 'mi' ? MI : 1, n = Math.min(50, Math.ceil(km / step - 1e-9));
  if (n > 1) { el('h3', 'h3', out, 'Splits'); const tb = el('table', 'tbl', out), hr = el('tr', '', el('thead', '', tb)); el('th', '', hr, unit === 'mi' ? 'Mile' : 'Km'); el('th', '', hr, 'Total time'); const b = el('tbody', '', tb);
    for (let i = 1; i <= n; i++) { const d = Math.min(i * step, km), r = el('tr', '', b); el('td', '', r, i === n && d < i * step - 1e-9 ? (d / step).toFixed(2) : String(i)); el('td', '', r, hms(d * pk)); } }
  // Riegel's formula (T2 = T1 × (D2/D1)^1.06): a common rough estimate, best for races near the distance you ran
  el('h3', 'h3', out, 'Other distances at the same effort'); el('p', 'note', out, 'A rough estimate using Riegel’s formula. Real race times depend on training, course and weather.');
  const tb2 = el('table', 'tbl', out), b2 = el('tbody', '', tb2);
  [['5K', 5], ['10K', 10], ['Half marathon', 21.0975], ['Marathon', 42.195]].forEach(([nm, d]) => { const T = t * Math.pow(d / km, 1.06), r = el('tr', '', b2); el('td', '', r, nm); el('td', '', r, hms(T)); el('td', '', r, hms(T / d) + ' /km'); });
}
document.querySelectorAll('#calc input, #calc select').forEach(i => i.addEventListener('input', run)); run();
