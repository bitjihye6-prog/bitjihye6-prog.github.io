/* Age calculator: exact age, totals, and the next birthday. */
import { $, el, live, stats } from './kit.js';
const on = $('#on'); if (!on.value) on.value = new Date().toLocaleDateString('en-CA');
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
function calc() {
  const out = $('#out'); out.textContent = ''; if (!$('#dob').value || !on.value) return;
  const a = D($('#dob').value), b = D(on.value); if (b < a) { el('p', 'note', out, 'The “age on” date is before the birthday.'); return; }
  let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; }
  const days = Math.round((b - a) / 864e5); let next = new Date(b.getFullYear(), a.getMonth(), a.getDate(), 12); if (next <= b) next = new Date(b.getFullYear() + 1, a.getMonth(), a.getDate(), 12);
  if (next.getMonth() !== a.getMonth()) next = new Date(next.getFullYear(), 2, 1, 12);   // Feb 29 birthdays: March 1 in other years
  const until = Math.round((next - b) / 864e5);
  stats(out, [['Age', y + ' years'], ['And', m + ' months, ' + d + ' days'], ['Days alive', days.toLocaleString()], ['Weeks', Math.floor(days / 7).toLocaleString()], ['Next birthday in', until === 0 ? 'Today! 🎉' : until + ' days'], ['Born on a', a.toLocaleDateString(undefined, { weekday: 'long' })]]);
}
live(calc);
