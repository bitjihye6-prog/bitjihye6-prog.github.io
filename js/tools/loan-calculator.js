/* Loan and mortgage payment calculator: the payment, the total interest and a year-by-year table.
   It does the maths only; it doesn't recommend a loan. Nothing is saved or sent. */
import { $, el, num } from './common.js';
const PER = { m: 12, s: 24, b: 26, w: 52, ab: 26, aw: 52 };   // accelerated payments: the monthly payment split, paid every 2 weeks or weekly
const money = v => Number.isFinite(v) ? v.toLocaleString(undefined, { style: 'currency', currency: $('#cur').value }) : '—';
function run() {
  const P = num($('#amt').value), r = num($('#rate').value) / 100, yrs = num($('#yrs').value), f = $('#freq').value, semi = $('#semi').checked, out = $('#out'); out.textContent = '';
  if (!(P > 0 && r >= 0 && r < 1 && yrs > 0 && yrs <= 50)) { el('p', 'note', out, 'Fill in the amount, interest rate and years.'); return; }
  const n = PER[f], N = Math.round(yrs * n);
  // the interest rate for one payment period; Canadian fixed-rate mortgages compound twice a year
  const per = k => r === 0 ? 0 : semi ? Math.pow(1 + r / 2, 2 / k) - 1 : r / k;
  const pay = (i, cnt) => i === 0 ? P / cnt : P * i / (1 - Math.pow(1 + i, -cnt));
  const i = per(n); let pmt;
  if (f === 'ab' || f === 'aw') { pmt = pay(per(12), Math.round(yrs * 12)) / (f === 'ab' ? 2 : 4); } else pmt = pay(i, N);
  let bal = P, paid = 0, int = 0, k = 0; const years = [];
  while (bal > 0.005 && k < N + 2000) { const ip = bal * i, pp = Math.min(bal, pmt - ip); if (pp <= 0) break; bal -= pp; int += ip; paid += ip + pp; k++;
    if (k % n === 0 || bal <= 0.005) years.push({ y: Math.ceil(k / n), int, paid, bal: Math.max(0, bal) }); }
  const st = el('div', 'stats', out);
  [['Each payment', money(pmt)], ['Payments', k.toLocaleString()], ['Total interest', money(int)], ['Total paid', money(paid)], ['Paid off in', (k / n).toFixed(1) + ' years']].forEach(([a, b]) => { const d = el('div', '', st); el('b', '', d, b); el('span', '', d, a); });
  if (f === 'ab' || f === 'aw') el('p', 'note', out, 'Accelerated payments pay a little extra each year, so the loan ends sooner.');
  const t = el('table', 'tbl', el('div', 'tscroll', out)), hr = el('tr', '', el('thead', '', t)); ['Year', 'Interest so far', 'Paid so far', 'Still owed'].forEach(h => el('th', '', hr, h)); const b = el('tbody', '', t);
  years.forEach(r2 => { const tr = el('tr', '', b); el('td', '', tr, String(r2.y)); el('td', '', tr, money(r2.int)); el('td', '', tr, money(r2.paid)); el('td', '', tr, money(r2.bal)); });
}
document.querySelectorAll('#calc input, #calc select').forEach(x => x.addEventListener('input', run)); run();
