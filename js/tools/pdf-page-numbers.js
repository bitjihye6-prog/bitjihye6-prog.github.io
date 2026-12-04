/* Add page numbers: drawn onto each page with pdf-lib's built-in Helvetica. All in this tab. */
import { $, status, onePdf, loadPdfLib, showResult, outName, fmtSize } from './common.js';
let file = null;
onePdf(f => { file = f; });
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; $('#result').style.display = 'none';
  try {
    const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
    const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer())), font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages(), pos = $('#pos').value, style = $('#style').value, skip = +$('#skip').value;
    const start = Math.max(0, Math.min(99999, Math.round(+$('#start').value || 1))), total = pages.length - skip + start - 1;
    pages.forEach((p, i) => {
      if (i < skip) return;
      const n = start + i - skip, t = style === 'pn' ? 'Page ' + n + ' of ' + total : String(n), size = 10, w = font.widthOfTextAtSize(t, size);
      const { width, height } = p.getSize(), m = 28;
      const x = pos === 'bl' ? m : pos === 'bc' ? (width - w) / 2 : width - m - w, y = pos === 'tr' ? height - m : m - 4;
      p.drawText(t, { x, y, size, font, color: rgb(0.25, 0.25, 0.28) });
    });
    const b = await doc.save({ useObjectStreams: true });
    showResult(new Blob([b], { type: 'application/pdf' }), outName(file.name, '-numbered', 'pdf'), (pages.length - skip) + ' pages numbered', fmtSize(b.length)); status('');
  } catch (e) { status(/encrypt/i.test(e.message) ? 'This PDF is password-protected. Save a copy without a password, then try again.' : 'Sorry, page numbers couldn’t be added. The PDF may be damaged.', true); }
  $('#go').disabled = false;
});
