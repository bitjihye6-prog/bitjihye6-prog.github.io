/* Percentage calculator: percent of, what percent, change, discounts and tax. Results update as you type. */
import { $, num } from './common.js';
const f = (n, d = 2) => Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: d }) : '—';
const v = id => num($('#' + id).value);
const calcs = {
  of: () => f(v('of1') / 100 * v('of2')),
  what: () => { const r = v('wh1') / v('wh2') * 100; return f(r) + '%'; },
  chg: () => { const a = v('ch1'), b = v('ch2'), r = (b - a) / Math.abs(a) * 100; return Number.isFinite(r) ? (r >= 0 ? 'Up ' : 'Down ') + f(Math.abs(r)) + '%' : '—'; },
  off: () => { const p = v('di1'), r = v('di2'), save = p * r / 100; return Number.isFinite(save) ? f(p - save) + '  (you save ' + f(save) + ')' : '—'; },
  tax: () => { const p = v('tx1'), r = v('tx2'), t = p * r / 100; return Number.isFinite(t) ? f(p + t) + '  (tax ' + f(t) + ')' : '—'; },
  untax: () => { const tot = v('ut1'), r = v('ut2'), pre = tot / (1 + r / 100); return Number.isFinite(pre) ? f(pre) + ' before tax  (tax ' + f(tot - pre) + ')' : '—'; },
};
const run = () => Object.entries(calcs).forEach(([k, fn]) => { $('#r-' + k).textContent = fn(); });
document.querySelectorAll('input').forEach(i => i.addEventListener('input', run)); run();
