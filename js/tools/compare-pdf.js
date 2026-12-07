/* Compare PDFs: the words of both versions are lined up (longest common run) and shown as kept, removed or added, all as plain text. */
import { $, el, status, stats, pickFiles } from './kit.js';
import { isPdf, progress } from './common.js';
import { pdfText } from './pdftext.js';
const F = { a: null, b: null };
['a', 'b'].forEach(k => pickFiles(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), async ([f]) => {
  if (f.size > 150 * 1048576) return status('That PDF is too big.', true); if (!(await isPdf(f))) return status('That file isn’t a PDF.', true);
  F[k] = f; $('#name' + k).textContent = f.name; status(''); $('#go').disabled = !(F.a && F.b);
}, { zone: '#drop' + k, input: '#file' + k }));
// word diff with Myers' O(ND) algorithm, so long documents stay quick when they're mostly the same
function diff(A, B) {
  const N = A.length, M = B.length, max = N + M, V = new Int32Array(2 * max + 2), trace = [];
  for (let D = 0; D <= max; D++) {
    trace.push(V.slice());
    for (let k = -D; k <= D; k += 2) {
      let x = (k === -D || (k !== D && V[max + k - 1] < V[max + k + 1])) ? V[max + k + 1] : V[max + k - 1] + 1, y = x - k;
      while (x < N && y < M && A[x] === B[y]) { x++; y++; } V[max + k] = x;
      if (x >= N && y >= M) { const out = []; let cx = N, cy = M;
        for (let d = D; d > 0; d--) { const v = trace[d], kk = cx - cy, down = (kk === -d || (kk !== d && v[max + kk - 1] < v[max + kk + 1])), pk = down ? kk + 1 : kk - 1, px = v[max + pk], py = px - pk;
          while (cx > px && cy > py) { out.push(['=', A[--cx]]); cy--; } if (down) out.push(['+', B[--cy]]); else out.push(['-', A[--cx]]); }
        while (cx > 0) { out.push(['=', A[--cx]]); cy--; } return out.reverse(); }
    }
    if (D > 6000) throw new Error('These versions are too different to compare word by word.');
  }
  return [];
}
$('#go').addEventListener('click', async () => {
  $('#go').disabled = true; const box = $('#diff'), st = $('#stats'); box.textContent = ''; st.textContent = ''; progress(0.1); status('Reading both PDFs…');
  try {
    const [a, b] = await Promise.all([pdfText(F.a), pdfText(F.b)]), split = t => t.join('\n¶\n').split(/(\s+)/).filter(s => s && !/^\s+$/.test(s));
    const A = split(a), B = split(b); if (A.length + B.length > 400000) throw new Error('These PDFs are too long to compare here.');
    status('Comparing…'); await new Promise(r => setTimeout(r, 30)); const d = diff(A, B);
    let add = 0, rem = 0; d.forEach(([o]) => { if (o === '+') add++; else if (o === '-') rem++; });
    stats(st, [['Words added', String(add)], ['Words removed', String(rem)], ['Pages', a.length + ' → ' + b.length]]);
    if (!add && !rem) { el('p', 'big', box, 'No differences in the text.'); status(''); progress(null); $('#go').disabled = false; return; }
    // show changes with a few words of context, and fold long unchanged stretches
    const keep = new Uint8Array(d.length); d.forEach(([o], i) => { if (o !== '=') for (let j = Math.max(0, i - 8); j <= Math.min(d.length - 1, i + 8); j++) keep[j] = 1; });
    let p = el('p', '', box), skipped = false, page = 1;
    d.forEach(([o, w], i) => { if (w === '¶') { if (o !== '+') page++; return; } if (!keep[i]) { if (!skipped) { el('span', 'gap', p, ' … '); skipped = true; } return; }
      if (skipped) { el('span', 'pg', p, ' [page ' + page + '] '); skipped = false; } el(o === '+' ? 'ins' : o === '-' ? 'del' : 'span', '', p, w); p.appendChild(document.createTextNode(' ')); });
    status(''); progress(null);
  } catch (e) { progress(null); status(e.message || 'Sorry, these PDFs couldn’t be compared.', true); }
  $('#go').disabled = false;
});
