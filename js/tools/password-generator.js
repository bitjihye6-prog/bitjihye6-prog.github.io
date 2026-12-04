/* Password generator: crypto.getRandomValues with rejection sampling (no bias). Nothing is sent or stored. */
import { $, el, status, copyText } from './common.js';
const SETS = { up: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lo: 'abcdefghijklmnopqrstuvwxyz', di: '0123456789', sy: '!@#$%^&*()-_=+[]{};:,.?/~' };
const pick = n => { const lim = 256 - 256 % n, b = new Uint8Array(1); for (;;) { crypto.getRandomValues(b); if (b[0] < lim) return b[0] % n; } };
function make() {
  const len = +$('#len').value, sets = Object.keys(SETS).filter(k => $('#' + k).checked).map(k => $('#am').checked ? SETS[k].replace(/[0O1lI]/g, '') : SETS[k]);
  if (!sets.length) return status('Choose at least one kind of character.', true);
  status(''); const all = sets.join(''), ul = $('#list'); ul.textContent = '';
  for (let c = 0; c < +$('#count').value; c++) {
    const p = sets.map(s => s[pick(s.length)]); while (p.length < len) p.push(all[pick(all.length)]);
    for (let i = p.length - 1; i > 0; i--) { const j = pick(i + 1); [p[i], p[j]] = [p[j], p[i]]; }
    const li = el('li', '', ul), pw = p.join(''); el('span', 'n', li, pw); const b = el('button', '', li, '⧉'); b.type = 'button'; b.setAttribute('aria-label', 'Copy password'); b.addEventListener('click', () => copyText(pw, b));
  }
  const bits = Math.round(len * Math.log2(all.length));
  $('#strength').textContent = 'About ' + bits + ' bits of randomness: ' + (bits >= 100 ? 'very strong.' : bits >= 70 ? 'strong.' : bits >= 50 ? 'fair. Make it longer.' : 'weak. Make it longer.');
}
$('#len').addEventListener('input', () => { $('#lv').textContent = $('#len').value; make(); });
['up', 'lo', 'di', 'sy', 'am', 'count'].forEach(id => $('#' + id).addEventListener('change', make));
$('#go').addEventListener('click', make); make();
