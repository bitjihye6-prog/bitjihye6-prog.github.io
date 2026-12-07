/* Trip fuel cost: litres used, cost and each person's share. */
import { $, el, live, money, stats } from './kit.js';
import { num } from './common.js';
function calc() {
  const km = num($('#km').value) * ($('#rt').checked ? 2 : 1), use = num($('#use').value), pr = num($('#price').value), n = Math.max(1, Math.round(num($('#ppl').value) || 1)), cur = $('#cur').value, out = $('#out'); out.textContent = '';
  if (!(km > 0 && use > 0 && pr >= 0)) { el('p', 'note', out, 'Fill in the distance, how much the car uses, and the gas price.'); return; }
  const L = km * use / 100, cost = L * pr;
  stats(out, [['Fuel cost', money(cost, cur)], ['Litres', L.toFixed(1) + ' L'], ['Distance', km.toLocaleString() + ' km'], ['Per km', money(cost / km, cur)]].concat(n > 1 ? [['Each person', money(cost / n, cur)]] : []));
  el('p', 'note', out, 'Tip: ' + use + ' L/100 km is about ' + (235.215 / use).toFixed(1) + ' miles per US gallon.');
}
live(calc);
