/* Rotate PDF: turn all pages, or the ones chosen, by 90, 180 or 270 degrees. All in this tab. */
import { $, status, onePdf, parseRanges, loadPdfLib, showResult, outName, fmtSize } from './common.js';
let file = null;
onePdf(f => { file = f; });
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; $('#result').style.display = 'none';
  try {
    const { PDFDocument, degrees } = await loadPdfLib();
    const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer())), pages = doc.getPages();
    const turn = +document.querySelector('input[name=deg]:checked').value;
    const idx = $('#pages').value.trim() ? parseRanges($('#pages').value, pages.length) : pages.map((_, i) => i);
    idx.forEach(i => pages[i].setRotation(degrees((pages[i].getRotation().angle + turn) % 360)));
    const b = await doc.save({ useObjectStreams: true });
    showResult(new Blob([b], { type: 'application/pdf' }), outName(file.name, '-rotated', 'pdf'), idx.length + ' page' + (idx.length === 1 ? '' : 's') + ' turned', fmtSize(b.length)); status('');
  } catch (e) { status(/encrypt/i.test(e.message) ? 'This PDF is password-protected. Save a copy without a password, then try again.' : /page|range|Type/.test(e.message) ? e.message : 'Sorry, this PDF couldn’t be rotated. It may be damaged.', true); }
  $('#go').disabled = false;
});
