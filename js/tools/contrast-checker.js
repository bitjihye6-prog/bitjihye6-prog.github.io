/* Colour contrast checker: WCAG 2 contrast ratio between text and background. */
import { $, el } from './kit.js';
const norm = v => { let s = String(v).trim().replace(/^#?/, '#'); if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + s.slice(1).split('').map(c => c + c).join(''); return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : null; };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
function run() {
  const fg = norm($('#fgx').value), bg = norm($('#bgx').value), out = $('#out'); out.textContent = '';
  if (!fg || !bg) { el('p', 'note', out, 'Type colours like #0b2a3a.'); return; }
  $('#sample').style.color = fg; $('#sample').style.background = bg;
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x), r = (a + 0.05) / (b + 0.05);
  const st = el('div', 'stats', out); const tile = (l, ok) => { const d = el('div', ok ? 'pass' : 'fail', st); el('b', '', d, ok ? 'Pass' : 'Fail'); el('span', '', d, l); };
  const d0 = el('div', '', st); el('b', '', d0, r.toFixed(2) + ' : 1'); el('span', '', d0, 'Contrast ratio');
  tile('Normal text, AA (4.5)', r >= 4.5); tile('Large text, AA (3)', r >= 3); tile('Normal text, AAA (7)', r >= 7); tile('Large text, AAA (4.5)', r >= 4.5);
}
const pair = (c, x) => { $(c).addEventListener('input', () => { $(x).value = $(c).value; run(); }); $(x).addEventListener('input', () => { const n = norm($(x).value); if (n) $(c).value = n; run(); }); };
pair('#fg', '#fgx'); pair('#bgc', '#bgx');
$('#swap').addEventListener('click', () => { const a = $('#fgx').value; $('#fgx').value = $('#bgx').value; $('#bgx').value = a; $('#fg').value = norm($('#fgx').value) || '#000000'; $('#bgc').value = norm($('#bgx').value) || '#ffffff'; run(); });
run();
