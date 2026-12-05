/* Clean up text. The text never leaves this tab. */
import { $, status, copyText } from './common.js';
const t = $('#text');
$('#go').addEventListener('click', () => {
  let s = t.value; const before = s.length;
  if ($('#qt').checked) s = s.replace(/[‘’‚‛]/g, "'").replace(/[“”„‟]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/ /g, ' ');
  if ($('#jn').checked) s = s.replace(/([^\n.!?:;])\n(?=[^\n])/g, '$1 ');
  if ($('#sp').checked) s = s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
  if ($('#el').checked) s = s.replace(/\n\s*\n+/g, '\n');
  if ($('#du').checked) { const seen = new Set(); s = s.split('\n').filter(l => { const k = l.trim(); if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true; }).join('\n'); }
  t.value = s; status('Done. ' + Math.max(0, before - s.length).toLocaleString() + ' characters removed.');
});
$('#copy').addEventListener('click', e => copyText(t.value, e.target));
