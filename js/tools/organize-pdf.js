/* Organize pages: see every page, drag them into a new order, turn or delete them, then save. All in this tab. */
import { $, el, status, onePdf, openPdfJs, pdfLibLoad, loadPdfLib, showResult, outName, fmtSize, bytesOf, progress } from './common.js';

let file = null, bytes = null, pdf = null, order = [];   // order: [{ i: original page index, r: extra turn in degrees, c: thumbnail canvas }]
const grid = $('#thumbs');

onePdf(async f => {
  file = f; order = []; grid.textContent = ''; $('#go').disabled = true; status('Opening…');
  try { if (pdf) await pdf.task.destroy(); bytes = await bytesOf(f); pdf = await openPdfJs(bytes); }
  catch (e) { pdf = null; return status(e && e.name === 'PasswordException' ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'This PDF couldn’t be opened. It may be damaged.', true); }
  const N = pdf.doc.numPages; if (N > 400) return status('This PDF has ' + N + ' pages. Organize works with up to 400 pages at a time; split it first.', true);
  for (let i = 0; i < N; i++) order.push({ i, r: 0, c: document.createElement('canvas') });
  draw(); status('Drag pages to change the order, or use the buttons.'); $('#go').disabled = false;
  // thumbnails are drawn one at a time so big files stay responsive
  for (const o of order) { try { const p = await pdf.doc.getPage(o.i + 1), vp = p.getViewport({ scale: 1 }), k = 150 / Math.max(vp.width, vp.height), v = p.getViewport({ scale: k });
    o.c.width = Math.ceil(v.width); o.c.height = Math.ceil(v.height); const x = o.c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.c.width, o.c.height);
    await p.render({ canvas: o.c, canvasContext: x, viewport: v }).promise; p.cleanup(); } catch (e) { /* a page that can't be drawn still moves */ } }
});

function draw() {
  grid.textContent = '';
  order.forEach((o, k) => {
    const card = el('div', 'thumb', grid); card.dataset.k = k; card.appendChild(o.c); o.c.style.transform = 'rotate(' + o.r + 'deg)';
    const g = el('small', 'grip', card, '⠿ Page ' + (o.i + 1)); g.title = 'Drag to move';
    const tb = el('div', 'tb', card);
    const b = (t, aria, fn, off) => { const x = el('button', '', tb, t); x.type = 'button'; x.setAttribute('aria-label', aria + ', page ' + (o.i + 1)); x.disabled = !!off; x.addEventListener('click', ev => { ev.stopPropagation(); fn(); }); };
    b('←', 'Move earlier', () => { [order[k - 1], order[k]] = [order[k], order[k - 1]]; draw(); }, k === 0);
    b('↻', 'Turn right', () => { o.r = (o.r + 90) % 360; o.c.style.transform = 'rotate(' + o.r + 'deg)'; });
    b('✕', 'Delete', () => { if (order.length === 1) return status('A PDF needs at least one page.', true); order.splice(k, 1); draw(); });
    b('→', 'Move later', () => { [order[k + 1], order[k]] = [order[k], order[k + 1]]; draw(); }, k === order.length - 1);
  });
  $('#count').textContent = order.length + ' page' + (order.length === 1 ? '' : 's');
}

// drag to reorder (touch, pen or mouse)
let drag = null;
grid.addEventListener('pointerdown', e => { const c = e.target.closest('.thumb'); if (!c || e.target.closest('button') || (e.pointerType !== 'mouse' && !e.target.closest('.grip'))) return; drag = { from: +c.dataset.k, card: c, id: e.pointerId, moved: false, x: e.clientX, y: e.clientY }; });
grid.addEventListener('pointermove', e => {
  if (!drag) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
  if (!drag.moved) { drag.moved = true; drag.card.classList.add('drag'); try { grid.setPointerCapture(drag.id); } catch (x) {} }
  e.preventDefault(); grid.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
  const t = document.elementFromPoint(e.clientX, e.clientY), over = t && t.closest('.thumb'); if (over && over !== drag.card) { over.classList.add('over'); drag.to = +over.dataset.k; } else drag.to = undefined;
});
const end = () => { if (!drag) return; const d = drag; drag = null; grid.querySelectorAll('.over,.drag').forEach(x => x.classList.remove('over', 'drag'));
  if (d.moved && d.to !== undefined && d.to !== d.from) { const [m] = order.splice(d.from, 1); order.splice(d.to, 0, m); draw(); } };
grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);

$('#go').addEventListener('click', async () => {
  if (!order.length) return; $('#go').disabled = true; status('Saving…'); progress(0.3);
  try {
    const L = await loadPdfLib(), src = await pdfLibLoad(bytes), out = await L.PDFDocument.create();
    const pages = await out.copyPages(src, order.map(o => o.i));
    pages.forEach((p, k) => { if (order[k].r) p.setRotation(L.degrees((p.getRotation().angle + order[k].r) % 360)); out.addPage(p); });
    const b = await out.save({ useObjectStreams: true }); progress(null);
    showResult(new Blob([b], { type: 'application/pdf' }), outName(file.name, '-organized', 'pdf'), order.length + ' page' + (order.length === 1 ? '' : 's') + ' in your order', fmtSize(b.length));
    status('');
  } catch (e) { progress(null); status(e.message || 'Sorry, this PDF couldn’t be saved.', true); }
  $('#go').disabled = false;
});
