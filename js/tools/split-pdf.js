/* Split PDF: keep chosen pages as one PDF, or save every page as its own PDF in a zip. All in this tab. */
import { $, status, progress, onePdf, parseRanges, loadPdfLib, loadJsZip, showResult, outName, fmtSize } from './common.js';
let file = null;
onePdf(f => { file = f; });
const sync = () => { $('#pages').closest('label').hidden = document.querySelector('input[name=mode]:checked').value !== 'range'; };
document.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', sync)); sync();
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; $('#result').style.display = 'none';
  try {
    const { PDFDocument } = await loadPdfLib();
    const src = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
    const n = src.getPageCount();
    if (document.querySelector('input[name=mode]:checked').value === 'range') {
      const idx = parseRanges($('#pages').value, n), out = await PDFDocument.create();
      (await out.copyPages(src, idx)).forEach(p => out.addPage(p));
      const b = await out.save({ useObjectStreams: true });
      showResult(new Blob([b], { type: 'application/pdf' }), outName(file.name, '-pages', 'pdf'), idx.length + ' of ' + n + ' pages kept', fmtSize(b.length));
    } else {
      const JSZip = await loadJsZip(), zip = new JSZip();
      for (let i = 0; i < n; i++) {
        const out = await PDFDocument.create(); out.addPage((await out.copyPages(src, [i]))[0]);
        zip.file(outName(file.name, '-page-' + String(i + 1).padStart(String(n).length, '0'), 'pdf'), await out.save()); progress((i + 1) / n);
      }
      const z = await zip.generateAsync({ type: 'blob' });
      showResult(z, outName(file.name, '-pages', 'zip'), n + ' separate PDFs', 'In one zip · ' + fmtSize(z.size));
    }
    status('');
  } catch (e) { status(/encrypt/i.test(e.message) ? 'This PDF is password-protected. Save a copy without a password, then try again.' : e.message && /page|range|Type/.test(e.message) ? e.message : 'Sorry, this PDF couldn’t be split. It may be damaged.', true); }
  progress(null); $('#go').disabled = false;
});
