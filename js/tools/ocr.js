/* Scan to text (OCR): pages or photos are drawn into a canvas here and the pixels sent to a worker running Tesseract.
   Nothing is uploaded. The result is only ever shown in a text box. */
import { $, status, pickFiles, listFile, copySave } from './kit.js';
import { progress, isPdf, openPdfJs, bytesOf, parseRanges, canvasBlob } from './common.js';
let file = null, kind = '', worker = null, seq = 0;
const waits = new Map();
async function ocr(canvas) {
  if (!worker) { worker = new Worker('/js/tools/ocr-worker.js'); worker.onmessage = e => { const w = waits.get(e.data.id); if (w) { waits.delete(e.data.id); e.data.error ? w[1](new Error(e.data.error)) : w[0](e.data); } }; worker.onerror = () => waits.forEach(w => w[1](new Error('engine'))); }
  const id = ++seq; const px = await (await canvasBlob(canvas, 'image/png')).arrayBuffer();
  return new Promise((res, rej) => { waits.set(id, [res, rej]); worker.postMessage({ id, px }, [px]); });
}
// pictures are scaled so text is a sensible size for the engine: long side up to 2400 px
function toCanvas(src, w, h) { const k = Math.min(1, 2400 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return c; }
pickFiles(f => /pdf$|^image\//.test(f.type) || /\.(pdf|png|jpe?g|webp|gif|bmp)$/i.test(f.name), async ([f]) => {
  if (f.size > 150 * 1048576) return status('That file is over 150 MB, too big to read here.', true);
  kind = (await isPdf(f)) ? 'pdf' : /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name) ? 'img' : '';
  if (!kind) return status('That file isn’t a picture or a PDF.', true);
  file = f; listFile(f); status(''); $('#opts').hidden = false; $('#pgrow').hidden = kind !== 'pdf'; $('#out').value = '';
});
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#go').disabled = true; const out = $('#out'); out.value = ''; progress(0.02);
  try {
    if (kind === 'img') {
      status('Getting the reading engine ready…'); let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('That picture couldn’t be opened.'); }
      const c = toCanvas(bmp, bmp.width, bmp.height); status('Reading the words…'); const r = await ocr(c); out.value = r.text.trim();
    } else {
      const { doc, task } = await openPdfJs(await bytesOf(file)); let pages;
      try { pages = parseRanges($('#pages').value || '1-', doc.numPages); } catch (e) { await task.destroy(); throw e; }
      if (pages.length > 50) { await task.destroy(); throw new Error('Pick 50 pages or fewer at a time.'); }
      const parts = [];
      for (let i = 0; i < pages.length; i++) {
        status('Reading page ' + (pages[i] + 1) + (pages.length > 1 ? ' (' + (i + 1) + ' of ' + pages.length + ')' : '') + '…');
        const pg = await doc.getPage(pages[i] + 1), v = pg.getViewport({ scale: 1 }), k = Math.min(3, 2400 / Math.max(v.width, v.height)), vp = pg.getViewport({ scale: k });
        const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvas: c, canvasContext: x, viewport: vp }).promise; pg.cleanup();
        const r = await ocr(c); parts.push((pages.length > 1 ? '— Page ' + (pages[i] + 1) + ' —\n' : '') + r.text.trim()); out.value = parts.join('\n\n'); progress((i + 1) / pages.length);
      }
      await task.destroy();
    }
    progress(null); status(out.value.trim() ? 'Done. Check the text: scans can have small mistakes.' : 'No words were found. Try a sharper, straighter photo.', !out.value.trim());
  } catch (e) { progress(null); status(/engine|init|data|import|wasm|fetch/i.test(e.message) ? 'The reading engine couldn’t start in this browser. Try Chrome, Edge, Safari or Firefox.' : (e.message || 'Sorry, that couldn’t be read.'), true); }
  $('#go').disabled = false;
});
copySave(() => (file ? file.name.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} -]+/gu, '').slice(0, 50) : 'text') + '-text');
