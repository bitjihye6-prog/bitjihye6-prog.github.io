/* Images to PDF: pictures become pages, in the order shown. JPG and PNG go in as they are; other types are redrawn as JPG. */
import { $, el, status, progress, dropZone, loadPdfLib, showResult, outName, fmtSize, canvasBlob } from './common.js';
const SIZES = { a4: [595.28, 841.89], letter: [612, 792] };
let list = [];
dropZone($('#drop'), $('#file'), f => /^image\//.test(f.type), files => {
  for (const f of files) { if (list.length >= 200) { status('Up to 200 images at a time.', true); break; } if (f.size > 60 * 1048576) { status(f.name + ' is over 60 MB and was left out.', true); continue; } list.push(f); }
  draw();
});
function draw() {
  const ul = $('#files'); ul.textContent = ''; $('#result').style.display = 'none';
  list.forEach((f, i) => {
    const li = el('li', '', ul); el('span', 's', li, String(i + 1)); el('span', 'n', li, f.name); el('span', 's', li, fmtSize(f.size));
    const btn = (t, a, fn, off) => { const b = el('button', '', li, t); b.type = 'button'; b.setAttribute('aria-label', a + ' ' + f.name); b.disabled = off; b.addEventListener('click', fn); };
    btn('↑', 'Move up', () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; draw(); }, i === 0);
    btn('↓', 'Move down', () => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; draw(); }, i === list.length - 1);
    btn('✕', 'Remove', () => { list.splice(i, 1); draw(); }, false);
  });
  $('#opts').hidden = !list.length;
}
$('#go').addEventListener('click', async () => {
  if (!list.length) return; $('#go').disabled = true; progress(0);
  try {
    const { PDFDocument } = await loadPdfLib(), doc = await PDFDocument.create(), size = $('#size').value, m = +$('#margin').value;
    for (let i = 0; i < list.length; i++) {
      const f = list[i]; status('Image ' + (i + 1) + ' of ' + list.length + '…');
      let img;
      try {
        if (f.type === 'image/jpeg') img = await doc.embedJpg(new Uint8Array(await f.arrayBuffer()));
        else if (f.type === 'image/png') img = await doc.embedPng(new Uint8Array(await f.arrayBuffer()));
        else throw 0;
      } catch (e) {
        const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0);
        img = await doc.embedJpg(new Uint8Array(await (await canvasBlob(c, 'image/jpeg', 0.9)).arrayBuffer()));
      }
      const [pw, ph] = size === 'fit' ? [img.width * 0.75 + m * 2, img.height * 0.75 + m * 2] : SIZES[size];
      const s = Math.min((pw - m * 2) / img.width, (ph - m * 2) / img.height), w = img.width * s, h = img.height * s;
      doc.addPage([pw, ph]).drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      progress((i + 1) / list.length);
    }
    const b = await doc.save({ useObjectStreams: true });
    showResult(new Blob([b], { type: 'application/pdf' }), outName(list[0].name, '', 'pdf'), list.length + ' page' + (list.length === 1 ? '' : 's'), fmtSize(b.length)); status('');
  } catch (e) { status('One of the images couldn’t be read. Remove it and try again.', true); }
  progress(null); $('#go').disabled = false;
});
