/* Cover letter starter: your own words placed in a clean letter layout, ready to edit and save as a PDF.
   It only uses what you type; it never makes up experience. Nothing is sent or saved. */
import { $, status, loadPdfLib, safePdf, download, copyText } from './common.js';
const v = id => $('#' + id).value.trim();
const two = n => String(n).padStart(2, '0'), d = new Date();
$('#date').value = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
function letter() {
  const name = v('name') || 'Your Name', job = v('job') || 'the role', co = v('co') || 'your company', who = v('who');
  const when = $('#date').value ? new Date($('#date').value + 'T12:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
  const head = [name, [v('city'), v('phone'), v('email')].filter(Boolean).join(' · '), '', when, '', who ? who : '', co, ''].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
  const open = 'I’m applying for the ' + job + ' position at ' + co + (v('where') ? ', which I saw on ' + v('where') : '') + '.';
  const body = [open + (v('why') ? ' ' + v('why') : ''), v('bring'), v('proud')].filter(Boolean).join('\n\n');
  return head + '\n' + (who ? 'Dear ' + who + ',' : 'Dear Hiring Manager,') + '\n\n' + body + '\n\nThank you for your time. I’d welcome the chance to talk about how I could help ' + co + '.\n\nSincerely,\n' + name;
}
let edited = false;
const fill = () => { if (!edited) $('#out').value = letter(); };
document.querySelectorAll('#fields input, #fields textarea').forEach(i => i.addEventListener('input', fill));
$('#out').addEventListener('input', () => { edited = true; $('#redo').hidden = false; });
$('#redo').addEventListener('click', () => { edited = false; $('#redo').hidden = true; fill(); });
$('#copy').addEventListener('click', () => copyText($('#out').value, $('#copy')));
$('#pdf').addEventListener('click', async () => {
  const text = $('#out').value.slice(0, 20000); if (!text.trim()) return;
  const L = await loadPdfLib(), doc = await L.PDFDocument.create(), f = await doc.embedFont(L.StandardFonts.Helvetica), fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
  const W = 612, H = 792, M = 72, size = 11, lh = 15.5, max = W - 2 * M; let page = doc.addPage([W, H]), y = H - M;
  const lines = []; safePdf(text).split('\n').forEach(par => { if (!par) { lines.push(''); return; } let cur = ''; par.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(t, size) > max && cur) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur); });
  lines.forEach((l, i) => { if (y < M) { page = doc.addPage([W, H]); y = H - M; } page.drawText(l, { x: M, y, size: i === 0 ? 15 : size, font: i === 0 ? fb : f, color: L.rgb(0.07, 0.09, 0.12) }); y -= i === 0 ? 22 : lh; });
  doc.setTitle('Cover letter'); doc.setProducer('Drakiverse Tools'); doc.setCreator('Drakiverse Tools');
  const out = await doc.save(); download(new Blob([out], { type: 'application/pdf' }), ((v('name') || 'cover') .replace(/[^\p{L}\p{N} -]+/gu, '').trim().replace(/\s+/g, '-') || 'cover') + '-cover-letter.pdf');
  status(safePdf(text) !== text ? 'Saved. Some letters aren’t in the PDF’s built-in font and show as “?”.' : 'Saved your cover letter PDF.');
});
fill();
