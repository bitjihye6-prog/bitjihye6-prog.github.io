/* Word counter: counts as you type. The text never leaves this tab. */
import { $, el } from './common.js';
const t = $('#text'), out = $('#stats');
const stat = (n, label) => { const d = el('div', '', out); el('b', '', d, n); el('span', '', d, label); };
const mins = m => m < 1 ? 'under 1 min' : Math.round(m) + ' min';
function count() {
  const s = t.value, words = (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
  out.textContent = '';
  stat(words.toLocaleString(), 'words'); stat(s.length.toLocaleString(), 'characters'); stat(s.replace(/\s/g, '').length.toLocaleString(), 'characters without spaces');
  stat((s.match(/[^.!?。！？]+[.!?。！？]+/g) || []).length.toLocaleString(), 'sentences'); stat(s.split(/\n\s*\n/).filter(p => p.trim()).length.toLocaleString(), 'paragraphs');
  stat(mins(words / 230), 'reading time'); stat(mins(words / 140), 'speaking time');
}
t.addEventListener('input', count); count();
