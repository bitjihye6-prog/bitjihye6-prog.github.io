/* PDF to text: every word in the PDF, ready to copy or save. Shown only in a text box. */
import { $, status, copySave } from './kit.js';
import { onePdf, progress, isPwError } from './common.js';
import { pdfText } from './pdftext.js';
let file = null;
onePdf(f => { file = f; $('#out').value = ''; $('#tip').textContent = ''; });
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; status('Reading…'); progress(0);
  try {
    const pages = await pdfText(file, (i, n) => progress(i / n)); progress(null);
    const marks = $('#marks').checked, text = pages.map((p, i) => (marks && pages.length > 1 ? '— Page ' + (i + 1) + ' —\n' : '') + p).join('\n\n');
    $('#out').value = text; const words = (text.match(/[\p{L}\p{N}]+/gu) || []).length;
    status(words + ' words from ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + '.');
    $('#tip').textContent = words < pages.length * 5 ? 'Very little text was found, so this may be a scan (pictures of pages). Try “Scan to text (OCR)” instead.' : '';
  } catch (e) { progress(null); status(isPwError(e) ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'This PDF couldn’t be read. It may be damaged.', true); }
  $('#go').disabled = false;
});
copySave(() => (file ? file.name.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} -]+/gu, '').slice(0, 50) : 'pdf') + '-text');
