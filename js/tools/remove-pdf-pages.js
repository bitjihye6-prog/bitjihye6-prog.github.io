/* Remove pages from a PDF. All in this tab. */
import { $, status, onePdf, parseRanges, loadPdfLib, showResult, outName, fmtSize } from './common.js';
let file = null;
onePdf(f => { file = f; });
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; $('#result').style.display = 'none';
  try {
    const { PDFDocument } = await loadPdfLib();
    const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer())), n = doc.getPageCount();
    const idx = parseRanges($('#pages').value, n);
    if (idx.length >= n) throw new Error('That would remove every page. Leave at least one.');
    idx.slice().reverse().forEach(i => doc.removePage(i));
    const b = await doc.save({ useObjectStreams: true });
    showResult(new Blob([b], { type: 'application/pdf' }), outName(file.name, '-edited', 'pdf'), (n - idx.length) + ' page' + (n - idx.length === 1 ? '' : 's') + ' left', idx.length + ' removed · ' + fmtSize(b.length)); status('');
  } catch (e) { status(/encrypt/i.test(e.message) ? 'This PDF is password-protected. Save a copy without a password, then try again.' : /page|range|Type|Leave/.test(e.message) ? e.message : 'Sorry, this PDF couldn’t be changed. It may be damaged.', true); }
  $('#go').disabled = false;
});
