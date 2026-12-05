/* PDF to images: each page drawn by PDF.js and saved as JPG or PNG; several pages come in a zip. All in this tab. */
import { $, status, progress, onePdf, loadPdfJs, PDFJS_OPTS, loadJsZip, showResult, outName, fmtSize, canvasBlob, EXT } from './common.js';
let file = null;
onePdf(f => { file = f; });
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; $('#result').style.display = 'none'; progress(0);
  const type = $('#fmt').value, dpi = +$('#dpi').value;
  try {
    const pdfjs = await loadPdfJs(), task = pdfjs.getDocument({ ...PDFJS_OPTS, data: new Uint8Array(await file.arrayBuffer()) }), doc = await task.promise;
    if (doc.numPages > 500) throw new Error('big');
    const c = document.createElement('canvas'), x = c.getContext('2d'), shots = [];
    for (let i = 1; i <= doc.numPages; i++) {
      status('Page ' + i + ' of ' + doc.numPages + '…');
      const page = await doc.getPage(i), base = page.getViewport({ scale: 1 }), k = Math.min(dpi / 72, Math.sqrt(16e6 / (base.width * base.height))), vp = page.getViewport({ scale: k });
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      await page.render({ canvas: c, canvasContext: x, viewport: vp }).promise;
      shots.push(await canvasBlob(c, type, 0.9)); page.cleanup(); progress(i / doc.numPages);
    }
    await task.destroy();
    if (shots.length === 1) showResult(shots[0], outName(file.name, '-page-1', EXT[type]), '1 image', fmtSize(shots[0].size));
    else {
      const JSZip = await loadJsZip(), zip = new JSZip();
      shots.forEach((b, i) => zip.file(outName(file.name, '-page-' + String(i + 1).padStart(String(shots.length).length, '0'), EXT[type]), b));
      const z = await zip.generateAsync({ type: 'blob' });
      showResult(z, outName(file.name, '-images', 'zip'), shots.length + ' images', 'In one zip · ' + fmtSize(z.size));
    }
    status('');
  } catch (e) { status(e && e.name === 'PasswordException' ? 'This PDF is password-protected. Open it, save a copy without a password, then try again.' : e.message === 'big' ? 'That PDF has more than 500 pages. Split it first, then try again.' : 'Sorry, this PDF couldn’t be turned into images. It may be damaged.', true); }
  progress(null); $('#go').disabled = false;
});
