/* Black and white PDF: each page is drawn, turned grey, and put back as a picture page. All in this tab. */
import { $, status } from './kit.js';
import { onePdf, openPdfJs, loadPdfLib, bytesOf, canvasBlob, progress, showResult, outName, fmtSize, isPwError } from './common.js';
let file = null; onePdf(f => { file = f; });
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; progress(0);
  const sharp = document.querySelector('[name=q]:checked').value === 'sharp', dpi = sharp ? 170 : 110, q = sharp ? 0.85 : 0.7;
  try {
    const [{ doc, task }, { PDFDocument }] = await Promise.all([openPdfJs(await bytesOf(file)), loadPdfLib()]), out = await PDFDocument.create(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        status('Page ' + i + ' of ' + doc.numPages + '…'); const pg = await doc.getPage(i), b = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(dpi / 72, Math.sqrt(16e6 / (b.width * b.height))) });
        c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvas: c, canvasContext: x, viewport: vp }).promise;
        const im = x.getImageData(0, 0, c.width, c.height), d = im.data; for (let k = 0; k < d.length; k += 4) { const l = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]; d[k] = d[k + 1] = d[k + 2] = l; } x.putImageData(im, 0, 0);
        const img = await out.embedJpg(new Uint8Array(await (await canvasBlob(c, 'image/jpeg', q)).arrayBuffer())); out.addPage([b.width, b.height]).drawImage(img, { x: 0, y: 0, width: b.width, height: b.height }); pg.cleanup(); progress(i / doc.numPages);
      }
    } finally { c.width = c.height = 0; await task.destroy(); }
    const bytes = await out.save({ useObjectStreams: true }); progress(null); status('');
    showResult(new Blob([bytes], { type: 'application/pdf' }), outName(file.name, '-black-and-white', 'pdf'), 'Black and white PDF ready', out.getPageCount() + ' pages · ' + fmtSize(bytes.length));
  } catch (e) { progress(null); status(isPwError(e) ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'Sorry, this PDF couldn’t be changed.', true); }
  $('#go').disabled = false;
});
