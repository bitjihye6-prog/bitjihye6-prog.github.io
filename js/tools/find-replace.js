/* Find and replace: change every match in the text. Patterns run only on the visitor's own text, in this tab. */
import { $, copySave } from './kit.js';
const go = () => {
  const t = $('#text').value, f = $('#f').value, r = $('#r').value, out = $('#out'), n = $('#count');
  if (!f) { out.value = t; n.textContent = 'Type what to find.'; return; }
  let re;
  try {
    let src = $('#rx').checked ? f : f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if ($('#word').checked) src = '(?<![\\p{L}\\p{N}_])(?:' + src + ')(?![\\p{L}\\p{N}_])';
    re = new RegExp(src, 'gu' + ($('#case').checked ? '' : 'i'));
  } catch (e) { n.textContent = 'That pattern isn’t valid: ' + String(e.message).slice(0, 120); out.value = t; return; }
  let c = 0; const res = t.replace(re, (...m) => { c++; return $('#rx').checked ? r.replace(/\$(\d)/g, (_, k) => m[+k] ?? '') : r; });
  out.value = res; n.textContent = c ? c + ' change' + (c === 1 ? '' : 's') + ' made.' : 'No matches found.';
};
['#text', '#f', '#r', '#case', '#word', '#rx'].forEach(s => $(s).addEventListener('input', go));
if (!$('#text').value) $('#text').value = 'Our colour scheme uses teal. The colour of the logo is teal too.';
$('#f').value = 'colour'; $('#r').value = 'color'; go(); copySave('replaced');
