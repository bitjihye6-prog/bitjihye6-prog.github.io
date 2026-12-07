/* Sort and dedupe lines: order a list, shuffle it, or remove repeats. All in this tab. */
import { $, copySave, modes } from './kit.js';
import { randInt } from './common.js';
const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const op = modes(run, 'op');
function run() {
  let L = $('#text').value.split(/\r?\n/); const before = L.length;
  if ($('#trim').checked) L = L.map(s => s.trim());
  if ($('#empty').checked) L = L.filter(s => s.trim());
  if ($('#dupe').checked) { const seen = new Set(); L = L.filter(s => { const k = $('#ic').checked ? s.toLowerCase() : s; if (seen.has(k)) return false; seen.add(k); return true; }); }
  const o = op(), cmp = $('#ic').checked ? coll.compare : (a, b) => a < b ? -1 : a > b ? 1 : 0;
  if (o === 'az') L.sort(cmp); else if (o === 'za') L.sort((a, b) => cmp(b, a));
  else if (o === 'num') { const n = s => { const m = /-?\d+(?:[.,]\d+)?/.exec(s); return m ? parseFloat(m[0].replace(',', '.')) : Infinity; }; L.sort((a, b) => n(a) - n(b) || cmp(a, b)); }
  else if (o === 'len') L.sort((a, b) => a.length - b.length || cmp(a, b));
  else if (o === 'rev') L.reverse();
  else if (o === 'mix') for (let i = L.length - 1; i > 0; i--) { const j = randInt(i + 1); [L[i], L[j]] = [L[j], L[i]]; }
  $('#out').value = L.join('\n'); $('#count').textContent = before + ' lines in, ' + L.length + ' lines out.';
}
['#text', '#dupe', '#empty', '#trim', '#ic'].forEach(s => $(s).addEventListener('input', run));
if (!$('#text').value) $('#text').value = 'banana\nApple\ncherry\napple\n\nBanana\ndate';
run(); copySave('sorted');
