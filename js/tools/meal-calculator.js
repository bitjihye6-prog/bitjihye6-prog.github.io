/* Meal calorie and protein adder: type the numbers from each label and see the totals. No built-in food data, no advice. Nothing is saved or sent. */
import { $, el, num } from './common.js';
let rows = [{ n: '', s: '1', k: '', p: '', c: '', f: '' }, { n: '', s: '1', k: '', p: '', c: '', f: '' }];
const COLS = [['n', 'Food', 'text', 'Like oatmeal'], ['s', 'Servings', 'decimal', '1'], ['k', 'Calories', 'decimal', '0'], ['p', 'Protein g', 'decimal', '0'], ['c', 'Carbs g', 'decimal', '0'], ['f', 'Fat g', 'decimal', '0']];
function draw() {
  const box = $('#list'); box.textContent = '';
  rows.forEach((r, i) => { const row = el('div', 'meal', box);
    COLS.forEach(([k, label, mode, ph]) => { const l = el('label', 'f', row, label), inp = el('input', '', l); inp.value = r[k]; inp.placeholder = ph; inp.maxLength = k === 'n' ? 60 : 8; if (mode === 'decimal') inp.inputMode = 'decimal'; inp.addEventListener('input', () => { r[k] = inp.value; run(); }); });
    const x = el('button', 'btn ghost sm', row, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + (r.n || 'row')); x.addEventListener('click', () => { rows.splice(i, 1); if (!rows.length) rows.push({ n: '', s: '1', k: '', p: '', c: '', f: '' }); draw(); }); });
  run();
}
$('#add').addEventListener('click', () => { if (rows.length < 60) { rows.push({ n: '', s: '1', k: '', p: '', c: '', f: '' }); draw(); } });
function run() {
  const t = { k: 0, p: 0, c: 0, f: 0 }; rows.forEach(r => { const s = num(r.s); const m = Number.isFinite(s) ? s : 1; ['k', 'p', 'c', 'f'].forEach(x => { const v = num(r[x]); if (Number.isFinite(v)) t[x] += v * m; }); });
  const st = $('#stats'); st.textContent = '';
  [['Calories', Math.round(t.k)], ['Protein', Math.round(t.p) + ' g'], ['Carbs', Math.round(t.c) + ' g'], ['Fat', Math.round(t.f) + ' g']].forEach(([k, v]) => { const d = el('div', '', st); el('b', '', d, String(v)); el('span', '', d, k); });
  const goals = $('#goals'); goals.textContent = ''; const gk = num($('#gk').value), gp = num($('#gp').value);
  [['Calories', t.k, gk, ''], ['Protein', t.p, gp, ' g']].forEach(([n, v, g, u]) => { if (!(g > 0)) return; const r = el('div', 'lim', goals); el('span', '', r, n + ': ' + Math.round(v) + u + ' of your ' + Math.round(g) + u); el('b', '', r, Math.round(v / g * 100) + '%'); el('i', '', el('div', 'track', r)).style.width = Math.min(100, v / g * 100) + '%'; });
}
['#gk', '#gp'].forEach(s => $(s).addEventListener('input', run)); draw();
