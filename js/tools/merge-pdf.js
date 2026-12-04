/* Merge PDF, all in this tab: the chosen files are joined with pdf-lib in the order shown. */
import { $, el, fmtSize, outName, download, dropZone, status, progress, isPdf, MAX, loadPdfLib } from './common.js';

let list = [], result = null;
if (location.hash === '#resume') status('Tip: add your resume first, then your cover letter. Use the arrows to change the order.');

dropZone($('#drop'), $('#file'), f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), async files => {
  for (const f of files) {
    if (list.length >= 50) { status('Up to 50 PDFs at a time.', true); break; }
    if (f.size > MAX) { status(f.name + ' is over 150 MB, too big to merge in a browser.', true); continue; }
    if (!(await isPdf(f))) { status(f.name + ' isn’t a PDF, so it was left out.', true); continue; }
    list.push(f);
  }
  draw();
});

function draw() {
  const ul = $('#files'); ul.textContent = ''; result = null; $('#result').style.display = 'none';
  list.forEach((f, i) => {
    const li = el('li', '', ul); el('span', 's', li, String(i + 1)); el('span', 'n', li, f.name); el('span', 's', li, fmtSize(f.size));
    const btn = (label, aria, fn, off) => { const b = el('button', '', li, label); b.type = 'button'; b.setAttribute('aria-label', aria + ' ' + f.name); b.disabled = off; b.addEventListener('click', fn); };
    btn('↑', 'Move up', () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; draw(); }, i === 0);
    btn('↓', 'Move down', () => { [list[i + 1], list[i]] = [list[i], list[i + 1]]; draw(); }, i === list.length - 1);
    btn('✕', 'Remove', () => { list.splice(i, 1); draw(); }, false);
  });
  $('#go').disabled = list.length < 2;
  $('#count').textContent = list.length === 1 ? 'Add at least one more PDF.' : list.length ? list.length + ' PDFs' : '';
}

$('#go').addEventListener('click', async () => {
  if (list.length < 2) return;
  $('#go').disabled = true; progress(0); status('Merging…');
  try {
    const { PDFDocument } = await loadPdfLib();
    const out = await PDFDocument.create();
    let pages = 0;
    for (let i = 0; i < list.length; i++) {
      let src;
      try { src = await PDFDocument.load(new Uint8Array(await list[i].arrayBuffer())); }
      catch (e) { throw new Error(/encrypt/i.test(String(e && e.message)) ? 'locked:' + i : 'bad:' + i); }
      const copied = await out.copyPages(src, src.getPageIndices());
      copied.forEach(p => out.addPage(p)); pages += copied.length;
      progress((i + 1) / list.length);
    }
    const bytes = await out.save({ useObjectStreams: true });
    result = new Blob([bytes], { type: 'application/pdf' });
    $('#saved').textContent = pages + ' pages, one PDF';
    $('#sizes').textContent = list.length + ' files merged · ' + fmtSize(bytes.length);
    $('#result').style.display = 'block'; status('');
  } catch (e) {
    const m = /^(locked|bad):(\d+)$/.exec(String(e && e.message));
    const name = m ? list[+m[2]].name : 'One of the files';
    status(m && m[1] === 'locked' ? name + ' is password-protected. Save a copy without a password, then try again.' : name + ' couldn’t be read. It may be damaged.', true);
  }
  progress(null); $('#go').disabled = list.length < 2;
});

$('#dl').addEventListener('click', () => { if (result) download(result, outName(list[0] && list[0].name, '-merged', 'pdf')); });
