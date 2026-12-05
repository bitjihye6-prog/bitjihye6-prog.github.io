/* Case converter. The text never leaves this tab. */
import { $, copyText } from './common.js';
const t = $('#text'), SMALL = /^(a|an|and|as|at|but|by|for|in|nor|of|on|or|so|the|to|up|yet)$/i;
const F = {
  upper: s => s.toLocaleUpperCase(), lower: s => s.toLocaleLowerCase(),
  title: s => s.toLocaleLowerCase().replace(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu, (w, i) => (i > 0 && SMALL.test(w) ? w : w[0].toLocaleUpperCase() + w.slice(1))),
  sentence: s => s.toLocaleLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase()).replace(/\bi\b/g, 'I'),
};
document.querySelectorAll('[data-case]').forEach(b => b.addEventListener('click', () => { t.value = F[b.dataset.case](t.value); }));
$('#copy').addEventListener('click', e => copyText(t.value, e.target));
