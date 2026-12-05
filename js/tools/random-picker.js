/* Random picker: pick names from a list, make teams, roll dice, flip a coin or pick a number. Uses the browser's secure random numbers. */
import { $, el, randInt, status, num } from './common.js';
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const items = () => [...new Set($('#list').value.split('\n').map(s => s.trim()).filter(Boolean))].slice(0, 1000);
const out = (box, lines, big) => { box.textContent = ''; box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); if (big) el('div', 'big', box, big); lines.forEach(l => el('div', '', box, l)); };
$('#pick').addEventListener('click', () => { const a = items(), n = Math.max(1, Math.min(a.length, Math.round(num($('#howmany').value)) || 1)); if (a.length < 2) return status('Add at least 2 lines to pick from.', true); status('');
  const p = shuffle(a).slice(0, n); out($('#lout'), n > 1 ? p.map((x, i) => (i + 1) + '. ' + x) : [], n === 1 ? p[0] : ''); });
$('#shuf').addEventListener('click', () => { const a = items(); if (a.length < 2) return status('Add at least 2 lines.', true); status(''); out($('#lout'), shuffle(a).map((x, i) => (i + 1) + '. ' + x)); });
$('#teams').addEventListener('click', () => { const a = items(), t = Math.max(2, Math.min(50, Math.round(num($('#nteams').value)) || 2)); if (a.length < t) return status('You need at least as many names as teams.', true); status('');
  const s = shuffle(a), g = Array.from({ length: t }, () => []); s.forEach((x, i) => g[i % t].push(x)); out($('#lout'), g.map((m, i) => 'Team ' + (i + 1) + ': ' + m.join(', '))); });
$('#roll').addEventListener('click', () => { const n = Math.max(1, Math.min(20, Math.round(num($('#dice').value)) || 1)), s = +$('#sides').value, r = Array.from({ length: n }, () => randInt(s) + 1);
  out($('#dout'), n > 1 ? ['Rolls: ' + r.join(' · ')] : [], n > 1 ? 'Total ' + r.reduce((a, b) => a + b, 0) : String(r[0])); });
$('#flip').addEventListener('click', () => out($('#dout'), [], randInt(2) ? 'Heads' : 'Tails'));
$('#rnum').addEventListener('click', () => { let a = Math.round(num($('#min').value)), b = Math.round(num($('#max').value)); if (!Number.isFinite(a) || !Number.isFinite(b)) return status('Type two whole numbers.', true); if (a > b) [a, b] = [b, a];
  if (b - a > 1e9) return status('Keep the range under a billion.', true); status(''); out($('#nout'), [], String(a + randInt(b - a + 1))); });
