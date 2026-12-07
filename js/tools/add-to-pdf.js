/* Add pages to a PDF: a picture, a blank page or another PDF, at the start, the end, or after any page. All in this tab. */
import { $, status, modes } from './kit.js';
import { onePdf, pdfLibLoad, bytesOf, isPdf, showResult, outName, fmtSize, canvasBlob } from './common.js';
let file = null, extra = null;
onePdf(f => { file = f; ready(); });
const LBL = { img: 'Choose a picture', pdf: 'Choose a PDF' }, ACC = { img: 'image/*', pdf: 'application/pdf,.pdf' };
const mode = modes(m => { extra = null; $('#morename').textContent = ''; $('#pick').hidden = m === 'blank'; $('#picklbl').textContent = LBL[m] || ''; $('#more').accept = ACC[m] || ''; ready(); });
const ready = () => { $('#go').disabled = !file || (mode() !== 'blank' && !extra); };
$('#more').addEventListener('change', async () => { const f = $('#more').files[0]; $('#more').value = ''; if (!f) return;
  if (mode() === 'pdf' && !(await isPdf(f))) return status('That file isn’t a PDF.', true);
  if (mode() === 'img' && !/^image\//.test(f.type)) return status('That isn’t a picture.', true);
  if (f.size > 150 * 1048576) return status('That file is too big.', true); extra = f; $('#morename').textContent = f.name; status(''); ready(); });
$('#where').addEventListener('input', () => { $('#after').disabled = $('#where').value !== 'after'; }); $('#after').disabled = true;
$('#go').addEventListener('click', async () => {
  $('#go').disabled = true; status('Adding…');
  try {
    const doc = await pdfLibLoad(await bytesOf(file)), count = doc.getPageCount(), wh = $('#where').value;
    let at = wh === 'start' ? 0 : wh === 'end' ? count : Math.round(+$('#after').value); if (!(at >= 0 && at <= count)) throw new Error('This PDF has ' + count + ' pages. Pick a page from 0 to ' + count + '.');
    const ref = doc.getPage(Math.min(count - 1, Math.max(0, at - 1))).getSize(); let added = 0;
    if (mode() === 'blank') { doc.insertPage(at, [ref.width, ref.height]); added = 1; }
    else if (mode() === 'pdf') { const other = await pdfLibLoad(await bytesOf(extra)), cp = await doc.copyPages(other, other.getPageIndices()); cp.forEach((p, i) => doc.insertPage(at + i, p)); added = cp.length; }
    else {
      let bmp; try { bmp = await createImageBitmap(extra, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('That picture couldn’t be opened.'); }
      const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
      const img = await doc.embedJpg(new Uint8Array(await (await canvasBlob(c, 'image/jpeg', 0.9)).arrayBuffer()));
      const land = c.width > c.height, [pw, ph] = land ? [Math.max(ref.width, ref.height), Math.min(ref.width, ref.height)] : [Math.min(ref.width, ref.height), Math.max(ref.width, ref.height)], m = 24, s = Math.min((pw - 2 * m) / c.width, (ph - 2 * m) / c.height);
      const pg = doc.insertPage(at, [pw, ph]); pg.drawImage(img, { x: (pw - c.width * s) / 2, y: (ph - c.height * s) / 2, width: c.width * s, height: c.height * s }); added = 1;
    }
    const out = await doc.save({ useObjectStreams: true }); status('');
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-added', 'pdf'), added + ' page' + (added === 1 ? '' : 's') + ' added', doc.getPageCount() + ' pages now · ' + fmtSize(out.length));
  } catch (e) { status(e.message || 'Sorry, that couldn’t be added.', true); }
  ready();
});
