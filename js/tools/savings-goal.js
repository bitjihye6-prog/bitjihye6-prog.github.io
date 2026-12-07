/* Savings goal: how much to put away each week, two weeks or month to reach a goal by a date. The maths only. */
import { $, el, live, money, stats } from './kit.js';
import { num } from './common.js';
const by = $('#by'); if (!by.value) { const d = new Date(); d.setFullYear(d.getFullYear() + 1); by.value = d.toISOString().slice(0, 10); }
function calc() {
  const goal = num($('#goal').value), have = num($('#have').value) || 0, r = (num($('#rate').value) || 0) / 100, cur = $('#cur').value, out = $('#out'); out.textContent = '';
  const end = new Date(by.value + 'T12:00'), days = (end - new Date()) / 864e5;
  if (!(goal > 0)) { el('p', 'note', out, 'Type your goal.'); return; }
  if (!(days > 0)) { el('p', 'note', out, 'Pick a date in the future.'); return; }
  if (have >= goal) { el('p', 'big', out, 'You’re already there!'); return; }
  // payment per period so that have grows with interest and the payments reach the goal
  const per = n => { const i = r / n, k = Math.max(1, Math.floor(days / 365 * n)); const fv = have * Math.pow(1 + i, k); return i ? (goal - fv) * i / (Math.pow(1 + i, k) - 1) : (goal - have) / k; };
  stats(out, [['Each week', money(per(52), cur)], ['Every 2 weeks', money(per(26), cur)], ['Each month', money(per(12), cur)], ['Still to save', money(goal - have, cur)], ['Time left', days >= 60 ? Math.round(days / 30.44) + ' months' : Math.ceil(days) + ' days']]);
  if (r) el('p', 'note', out, 'With ' + (r * 100) + '% a year added on, you need to put in a little less than the gap.');
}
live(calc);
