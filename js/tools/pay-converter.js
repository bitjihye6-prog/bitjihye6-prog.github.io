/* Pay converter: hourly, daily, weekly, every two weeks, monthly and yearly, before tax. Nothing is saved or sent. */
import { $, el, num } from './common.js';
const money = v => Number.isFinite(v) ? v.toLocaleString(undefined, { style: 'currency', currency: $('#cur').value, maximumFractionDigits: v < 1000 ? 2 : 0 }) : '—';
function run() {
  const a = num($('#amt').value), per = $('#per').value, h = num($('#hrs').value), d = num($('#days').value), wk = 52 - (num($('#off').value) || 0), out = $('#out'); out.textContent = '';
  if (!(a > 0 && h > 0 && h <= 100 && d > 0 && d <= 7 && wk > 0)) { el('p', 'note', out, 'Fill in the pay, hours a week and days a week.'); return; }
  // everything goes through a yearly figure
  const year = { h: a * h * wk, d: a * d * wk, w: a * wk, b: a * wk / 2, sm: a * 24, m: a * 12, y: a }[per];
  const rows = [['Hourly', year / (h * wk)], ['Daily', year / (d * wk)], ['Weekly', year / wk], ['Every 2 weeks', year / wk * 2], ['Twice a month', year / 24], ['Monthly', year / 12], ['Yearly', year]];
  const st = el('div', 'stats', out); rows.forEach(([k, v]) => { const x = el('div', '', st); el('b', '', x, money(v)); el('span', '', x, k); });
  el('p', 'note', out, 'Before tax and deductions. Based on ' + h + ' hours a week' + (wk < 52 ? ' and ' + wk + ' paid weeks a year' : ', paid all 52 weeks') + '.');
}
document.querySelectorAll('#calc input, #calc select').forEach(x => x.addEventListener('input', run)); run();
