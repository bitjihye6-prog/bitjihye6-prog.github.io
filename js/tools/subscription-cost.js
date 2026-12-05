/* Subscription cost adder: what your subscriptions cost per month and per year. Nothing is saved or sent. */
import { $, el, num } from './common.js';
const PER_YEAR = { w: 52, m: 12, q: 4, y: 1 };
let subs = [{ n: '', p: '', f: 'm' }, { n: '', p: '', f: 'm' }, { n: '', p: '', f: 'y' }];
const money = v => v.toLocaleString(undefined, { style: 'currency', currency: $('#cur').value });
document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => { const empty = subs.find(s => !s.n && !s.p); if (empty) empty.n = b.dataset.add; else if (subs.length < 60) subs.push({ n: b.dataset.add, p: '', f: 'm' }); draw(); }));
$('#add').addEventListener('click', () => { if (subs.length < 60) { subs.push({ n: '', p: '', f: 'm' }); draw(); } });
function draw() {
  const box = $('#list'); box.textContent = '';
  subs.forEach((s, i) => { const r = el('div', 'rowi', box);
    const a = el('label', 'f', r, 'Name'); const ni = el('input', '', a); ni.maxLength = 50; ni.placeholder = 'Like Netflix'; ni.value = s.n; ni.addEventListener('input', () => { s.n = ni.value; run(); });
    const b = el('label', 'f', r, 'Price'); const pi = el('input', '', b); pi.inputMode = 'decimal'; pi.placeholder = '0.00'; pi.maxLength = 12; pi.value = s.p; pi.addEventListener('input', () => { s.p = pi.value; run(); });
    const c = el('label', 'f', r, 'Every'); const fi = el('select', '', c); [['w', 'week'], ['m', 'month'], ['q', '3 months'], ['y', 'year']].forEach(([v, t]) => { const o = el('option', '', fi, t); o.value = v; }); fi.value = s.f; fi.addEventListener('change', () => { s.f = fi.value; run(); });
    const x = el('button', 'btn ghost sm', r, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + (s.n || 'row')); x.addEventListener('click', () => { subs.splice(i, 1); if (!subs.length) subs.push({ n: '', p: '', f: 'm' }); draw(); }); });
  run();
}
function run() {
  const rows = subs.map(s => ({ n: s.n.trim() || 'Unnamed', y: (num(s.p) || 0) * PER_YEAR[s.f] })).filter(r => r.y > 0).sort((a, b) => b.y - a.y), year = rows.reduce((t, r) => t + r.y, 0);
  const st = $('#stats'); st.textContent = '';
  [['Per month', year / 12], ['Per year', year], ['Per day', year / 365]].forEach(([k, v]) => { const d = el('div', '', st); el('b', '', d, money(v)); el('span', '', d, k); });
  const box = $('#rank'); box.textContent = ''; if (!rows.length) return;
  rows.forEach(r => { const d = el('div', 'lim', box); el('span', '', d, r.n); el('b', '', d, money(r.y) + ' / year'); const t = el('div', 'track', d); el('i', '', t).style.width = (r.y / rows[0].y * 100) + '%'; });
}
$('#cur').addEventListener('change', run); draw();
