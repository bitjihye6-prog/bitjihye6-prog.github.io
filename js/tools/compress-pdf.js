/* Compress PDF, all in this tab.
   Balanced and Smallest redraw each page as a JPEG (PDF.js) and rebuild the file (pdf-lib); Light only tidies the file's structure. */
import { $, el, fmtSize, outName, download, dropZone, status, progress, isPdf, MAX, loadPdfLib, loadPdfJs, PDFJS_OPTS } from './common.js';

const LEVELS = { balanced: { dpi: 150, q: 0.72 }, strong: { dpi: 110, q: 0.55 } };
let file = null, result = null;

if (location.hash === '#resume') status('Tip: most job sites accept PDFs up to 2–5 MB. Start with Balanced; use Smallest if it is still too big.');

dropZone($('#drop'), $('#file'), f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), async ([f]) => {
  result = null; $('#result').style.display = 'none';
  if (f.size > MAX) return status('That PDF is over 150 MB, too big to handle safely in a browser.', true);
  if (!(await isPdf(f))) return status('That file isn’t a PDF.', true);
  file = f; status('');
  const ul = $('#files'); ul.textContent = '';
  const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtSize(f.size));
  $('#opts').hidden = false; $('#go').disabled = false;
});

$('#go').addEventListener('click', async () => {
  if (!file) return;
  const lvl = document.querySelector('input[name=lvl]:checked').value;
  $('#go').disabled = true; $('#result').style.display = 'none'; progress(0);
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const out = lvl === 'light' ? await light(bytes) : await redraw(bytes, LEVELS[lvl]);
    progress(null);
    if (out.length >= file.size) {
      status('This PDF is already about as small as this setting can make it. Try “Smallest” for a bigger saving.');
    } else {
      result = new Blob([out], { type: 'application/pdf' });
      const pct = Math.round((1 - out.length / file.size) * 100);
      $('#saved').textContent = pct < 1 ? 'Less than 1% smaller' : pct + '% smaller';
      $('#sizes').textContent = fmtSize(file.size) + ' → ' + fmtSize(out.length) + (lvl === 'light' ? '' : ' · pages are now pictures, so text can’t be selected');
      $('#result').style.display = 'block'; status('');
    }
  } catch (e) {
    progress(null); console.error('Compress PDF:', e);
    status(e && e.name === 'PasswordException' || /encrypt/i.test(String(e && e.message)) ? 'This PDF is password-protected. Open it, save a copy without a password, then try again.' : 'Sorry, this PDF couldn’t be compressed. It may be damaged.', true);
  }
  $('#go').disabled = false;
});

$('#dl').addEventListener('click', () => { if (result) download(result, outName(file.name, '-smaller', 'pdf')); });

async function light(bytes) {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  progress(0.6);
  return await doc.save({ useObjectStreams: true });
}

async function redraw(bytes, { dpi, q }) {
  const [pdfjs, { PDFDocument }] = await Promise.all([loadPdfJs(), loadPdfLib()]);
  const task = pdfjs.getDocument({ ...PDFJS_OPTS, data: bytes }), src = await task.promise;
  const out = await PDFDocument.create();
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  for (let i = 1; i <= src.numPages; i++) {
    status('Page ' + i + ' of ' + src.numPages + '…');
    const page = await src.getPage(i), base = page.getViewport({ scale: 1 });
    // never more than about 16 million pixels per page, so phones don't run out of memory
    const k = Math.min(dpi / 72, Math.sqrt(16e6 / (base.width * base.height)));
    const vp = page.getViewport({ scale: k });
    canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
    const jpg = new Uint8Array(await (await new Promise(r => canvas.toBlob(r, 'image/jpeg', q))).arrayBuffer());
    const img = await out.embedJpg(jpg);
    out.addPage([base.width, base.height]).drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
    page.cleanup(); progress(i / src.numPages);
  }
  canvas.width = canvas.height = 0; await task.destroy();
  return await out.save({ useObjectStreams: true });
}
