/* Split a bill: even or by what each person had, with tax and tip shared fairly. Nothing is saved or sent. */
import { $, el, num } from './common.js';
let people = [{ n: 'Person 1', a: '' }, { n: 'Person 2', a: '' }];
const money = v => Number.isFinite(v) ? v.toLocaleString(undefined, { style: 'currency', currency: $('#cur').value }) : '—';
document.querySelectorAll('[data-tip]').forEach(b => b.addEventListener('click', () => { $('#tip').value = b.dataset.tip; run(); }));
document.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', sync));
function sync() { const uneven = document.querySelector('input[name=mode]:checked').value === 'items'; $('#even').hidden = uneven; $('#items').hidden = !uneven; draw(); }
function draw() {
  const box = $('#plist'); box.textContent = '';
  people.forEach((p, i) => { const r = el('div', 'rowi', box);
    const a = el('label', 'f', r, 'Name'); const ni = el('input', '', a); ni.maxLength = 40; ni.value = p.n; ni.addEventListener('input', () => { p.n = ni.value; run(); });
    const b = el('label', 'f', r, 'What they had'); const ai = el('input', '', b); ai.inputMode = 'decimal'; ai.placeholder = '0.00'; ai.maxLength = 12; ai.value = p.a; ai.addEventListener('input', () => { p.a = ai.value; run(); });
    el('span', '', r);
    const x = el('button', 'btn ghost sm', r, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + (p.n || 'person')); x.disabled = people.length <= 2; x.addEventListener('click', () => { people.splice(i, 1); draw(); }); });
  run();
}
$('#addp').addEventListener('click', () => { if (people.length < 30) { people.push({ n: 'Person ' + (people.length + 1), a: '' }); draw(); } });
function run() {
  const uneven = document.querySelector('input[name=mode]:checked').value === 'items', taxR = num($('#tax').value) || 0, tipR = num($('#tip').value) || 0, round = $('#round').checked;
  const out = $('#out'); out.textContent = '';
  let sub = uneven ? people.reduce((s, p) => s + (num(p.a) || 0), 0) : num($('#amt').value);
  if (!Number.isFinite(sub) || sub <= 0) { el('p', 'note', out, 'Type the bill amount (before tax) to see the split.'); return; }
  const tax = sub * taxR / 100, tip = sub * tipR / 100, total = sub + tax + tip;
  const sum = el('div', 'stats', out); [['Bill', sub], ['Tax', tax], ['Tip', tip], ['Total', total]].forEach(([k, v]) => { const d = el('div', '', sum); el('b', '', d, money(v)); el('span', '', d, k); });
  const shares = uneven ? people.map(p => ({ n: p.n || 'Someone', v: (num(p.a) || 0) / sub * total })) : Array.from({ length: Math.max(1, Math.min(100, Math.round(num($('#ppl').value)) || 1)) }, (_, i) => ({ n: 'Each person', v: total / Math.max(1, Math.min(100, Math.round(num($('#ppl').value)) || 1)) }));
  const t = el('table', 'tbl', out), hr = el('tr', '', el('thead', '', t)); el('th', '', hr, 'Who'); el('th', '', hr, 'Pays'); const tb = el('tbody', '', t);
  const list = uneven ? shares : [shares[0]];
  list.forEach(s => { const r = el('tr', '', tb); el('td', '', r, s.n + (uneven ? '' : ' (' + shares.length + ' people)')); el('td', '', r, money(round ? Math.ceil(s.v * 20) / 20 : s.v)); });
  if (round) { const paid = shares.reduce((a, s) => a + Math.ceil(s.v * 20) / 20, 0); el('p', 'note', out, 'Rounded up to the nearest 5¢. Together that’s ' + money(paid) + ', ' + money(paid - total) + ' extra for the tip.'); }
  else if (uneven) el('p', 'note', out, 'Tax and tip are shared in proportion to what each person had.');
}
['#amt', '#tax', '#tip', '#ppl', '#cur', '#round'].forEach(s => $(s).addEventListener('input', run));
sync();
