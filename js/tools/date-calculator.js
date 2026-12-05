/* Date calculator. Dates are handled at noon UTC so daylight-saving changes never shift a day. */
import { $, el } from './common.js';
const D = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], 12)) : null; };
const iso = d => d.toISOString().slice(0, 10), DAY = 864e5;
const today = new Date(), t0 = iso(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate(), 12)));
$('#d1').value = t0; $('#d2').value = iso(new Date(D(t0).getTime() + 100 * DAY)); $('#d3').value = t0;
const stat = (box, n, label) => { const d = el('div', '', box); el('b', '', d, n); el('span', '', d, label); };
function between() {
  const a = D($('#d1').value), b = D($('#d2').value), box = $('#between'); box.textContent = ''; if (!a || !b) return;
  const days = Math.round((b - a) / DAY), [s, e] = days >= 0 ? [a, b] : [b, a];
  let y = e.getUTCFullYear() - s.getUTCFullYear(), m = e.getUTCMonth() - s.getUTCMonth(), d = e.getUTCDate() - s.getUTCDate();
  if (d < 0) { m--; d += new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), 0)).getUTCDate(); } if (m < 0) { y--; m += 12; }
  let work = 0; for (let t = s.getTime() + DAY; t <= e.getTime() && work < 1e6; t += DAY) { const w = new Date(t).getUTCDay(); if (w && w < 6) work++; }
  stat(box, Math.abs(days).toLocaleString(), 'days' + (days < 0 ? ' (the second date is earlier)' : ''));
  stat(box, Math.floor(Math.abs(days) / 7) + ' w ' + Math.abs(days) % 7 + ' d', 'weeks and days');
  stat(box, (y ? y + ' y ' : '') + m + ' m ' + d + ' d', 'years, months, days'); stat(box, work.toLocaleString(), 'working days (Mon–Fri)');
}
function add() {
  const s = D($('#d3').value), n = Math.max(-100000, Math.min(100000, Math.round(+$('#n').value || 0))), u = $('#unit').value, box = $('#added'); box.textContent = ''; if (!s) return;
  let r = new Date(s);
  if (u === 'd') r = new Date(s.getTime() + n * DAY);
  else if (u === 'w') r = new Date(s.getTime() + n * 7 * DAY);
  else if (u === 'bd') { let left = Math.abs(n); const step = n < 0 ? -DAY : DAY; while (left > 0) { r = new Date(r.getTime() + step); const w = r.getUTCDay(); if (w && w < 6) left--; } }
  else { const months = u === 'y' ? n * 12 : n, day = s.getUTCDate(); r = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + months, 1, 12)); const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate(); r.setUTCDate(Math.min(day, last)); }
  stat(box, r.toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }), 'the result');
}
['d1', 'd2'].forEach(id => $('#' + id).addEventListener('input', between)); ['d3', 'n', 'unit'].forEach(id => $('#' + id).addEventListener('input', add));
between(); add();
