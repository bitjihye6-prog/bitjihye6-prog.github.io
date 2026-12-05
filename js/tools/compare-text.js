/* Compare text: a word-by-word difference (longest common subsequence). Shown with textContent only. The text never leaves this tab. */
import { $, el, status } from './common.js';
const tok = s => s.match(/\s+|[^\s]+/g) || [];
$('#go').addEventListener('click', () => {
  let a = tok($('#a').value), b = tok($('#b').value), unit = 'word';
  if (a.length * b.length > 12e6) { a = $('#a').value.split(/(?<=\n)/); b = $('#b').value.split(/(?<=\n)/); unit = 'line'; }
  if (a.length * b.length > 25e6) return status('These texts are too long to compare here. Try a smaller part.', true);
  const n = a.length, m = b.length, L = new Uint32Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * (m + 1) + j] = a[i] === b[j] ? L[(i + 1) * (m + 1) + j + 1] + 1 : Math.max(L[(i + 1) * (m + 1) + j], L[i * (m + 1) + j + 1]);
  const out = $('#diff'); out.textContent = ''; let i = 0, j = 0, add = 0, del = 0;
  const put = (tag, s) => { const last = out.lastChild;
    // an addition right next to a removal gets a space between them, so "four three" doesn't read as "fourthree"
    if (tag !== '#text' && last && /^(ins|del)$/i.test(last.nodeName) && last.nodeName.toLowerCase() !== tag) out.append(' ');
    if (last && last.nodeName.toLowerCase() === tag && tag !== '#text') last.textContent += s; else if (tag === '#text') out.append(s); else el(tag, '', out, s); };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { put('#text', a[i]); i++; j++; }
    else if (j < m && (i === n || L[i * (m + 1) + j + 1] >= L[(i + 1) * (m + 1) + j])) { put('ins', b[j]); if (b[j].trim()) add++; j++; }
    else { put('del', a[i]); if (a[i].trim()) del++; i++; }
  }
  out.style.display = 'block';
  status(add || del ? add + ' ' + unit + (add === 1 ? '' : 's') + ' added (green), ' + del + ' removed (red).' : 'No differences. The two texts are the same.');
});
