/* Tip calculator: the tip, the total and each person's share. */
import { $, el, live, money, stats } from './kit.js';
import { num } from './common.js';
function calc() {
  const b = num($('#bill').value), p = num($('#pct').value), n = Math.max(1, Math.round(num($('#ppl').value) || 1)), cur = $('#cur').value, out = $('#out'); out.textContent = '';
  if (!(b >= 0) || !(p >= 0)) { el('p', 'note', out, 'Type the bill and the tip %.'); return; }
  const tip = b * p / 100, total = b + tip; let each = total / n;
  if ($('#round').checked) each = Math.ceil(each);
  document.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.p === p));
  stats(out, [['Tip', money(tip, cur)], ['Total', money(total, cur)], [n > 1 ? 'Each person pays' : 'You pay', money(each, cur)]].concat($('#round').checked && n > 1 ? [['Extra from rounding', money(each * n - total, cur)]] : []));
}
document.querySelectorAll('[data-p]').forEach(x => x.addEventListener('click', () => { $('#pct').value = x.dataset.p; calc(); }));
live(calc);
