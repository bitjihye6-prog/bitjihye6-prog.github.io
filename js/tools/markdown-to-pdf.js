/* Markdown to PDF: write or paste notes in Markdown and save a clean PDF. All in this tab.
   The Markdown is read with marked's lexer (tokens only); the preview is built with textContent, never as HTML. */
import { $, el, status, loadPdfLib, safePdf, download } from './common.js';
let markedP = null;
const loadMarked = () => markedP || (markedP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/lib/marked.min.js'; s.onload = () => res(window.marked); s.onerror = () => rej(new Error('marked did not load')); document.head.appendChild(s); }));
const SAMPLE = `# Moving checklist

Notes for **Saturday**. Call the landlord *before* 10 am.

## To do
- Book the truck
- Change address with \`Canada Post\`
  - Mail forwarding for 12 months
1. Pack the kitchen
2. Clean the oven

> Keep the receipts for everything.

| Item | Cost |
| --- | --- |
| Truck | $180 |
| Boxes | $45 |

---
Made with [Drakiverse Tools](https://drakiverse.studio/tools).`;
const ta = $('#text'); if (!ta.value) ta.value = SAMPLE;

// inline tokens → runs of { t, b, i, c, href }
function runs(tokens, st = {}) {
  const out = [];
  (tokens || []).forEach(k => {
    if (k.type === 'strong') out.push(...runs(k.tokens, { ...st, b: true }));
    else if (k.type === 'em') out.push(...runs(k.tokens, { ...st, i: true }));
    else if (k.type === 'del') out.push(...runs(k.tokens, { ...st, s: true }));
    else if (k.type === 'codespan') out.push({ ...st, t: unesc(k.text), c: true });
    else if (k.type === 'link') { out.push(...runs(k.tokens, { ...st, href: k.href })); }
    else if (k.type === 'image') out.push({ ...st, t: '[' + (k.text || 'image') + ']' });
    else if (k.type === 'br') out.push({ ...st, t: '\n' });
    else if (k.tokens) out.push(...runs(k.tokens, st));
    else out.push({ ...st, t: unesc(k.text != null ? k.text : k.raw || '') });
  });
  return out;
}
const unesc = s => String(s).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// ── preview (DOM, textContent only) ──
function inlineDom(parent, rs) { rs.forEach(r => { let n = document.createTextNode(r.t);
  if (r.c) { const c = document.createElement('code'); c.appendChild(n); n = c; } if (r.b) { const b = document.createElement('strong'); b.appendChild(n); n = b; }
  if (r.i) { const i = document.createElement('em'); i.appendChild(n); n = i; } if (r.s) { const s = document.createElement('s'); s.appendChild(n); n = s; }
  if (r.href && /^(https?:|mailto:)/i.test(r.href)) { const a = document.createElement('a'); a.href = r.href; a.rel = 'noopener noreferrer'; a.target = '_blank'; a.appendChild(n); n = a; } parent.appendChild(n); }); }
function blocksDom(parent, toks) {
  toks.forEach(k => {
    if (k.type === 'heading') inlineDom(el('h' + Math.min(4, k.depth + 1), '', parent), runs(k.tokens));
    else if (k.type === 'paragraph' || k.type === 'text') inlineDom(el('p', '', parent), runs(k.tokens || [{ type: 'text', text: k.text }]));
    else if (k.type === 'list') { const l = el(k.ordered ? 'ol' : 'ul', '', parent); if (k.ordered && k.start > 1) l.start = k.start; k.items.forEach(it => blocksDom(el('li', '', l), it.tokens)); }
    else if (k.type === 'code') el('pre', '', parent, k.text);
    else if (k.type === 'blockquote') blocksDom(el('blockquote', '', parent), k.tokens);
    else if (k.type === 'hr') el('hr', '', parent);
    else if (k.type === 'table') { const t = el('table', 'tbl', parent), hr = el('tr', '', el('thead', '', t)); k.header.forEach(h => inlineDom(el('th', '', hr), runs(h.tokens))); const tb = el('tbody', '', t); k.rows.forEach(r => { const tr = el('tr', '', tb); r.forEach(c => inlineDom(el('td', '', tr), runs(c.tokens))); }); }
    else if (k.type === 'html') el('p', '', parent, k.text);
  });
}
async function preview() { const m = await loadMarked(), box = $('#pv'); box.textContent = ''; try { blocksDom(box, m.lexer(ta.value.slice(0, 300000))); } catch (e) { el('p', 'note', box, 'This Markdown couldn’t be read.'); } }
let tm = null; ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(preview, 150); }); preview();

// ── PDF ──
$('#go').addEventListener('click', async () => {
  const m = await loadMarked(), L = await loadPdfLib(), doc = await L.PDFDocument.create(), SF = L.StandardFonts;
  const F = { r: await doc.embedFont(SF.Helvetica), b: await doc.embedFont(SF.HelveticaBold), i: await doc.embedFont(SF.HelveticaOblique), bi: await doc.embedFont(SF.HelveticaBoldOblique), c: await doc.embedFont(SF.Courier) };
  const [PW, PH] = $('#paper').value === 'a4' ? [595.28, 841.89] : [612, 792], M = 60, base = +$('#fs').value, ink = L.rgb(0.07, 0.09, 0.12), grey = L.rgb(0.42, 0.46, 0.52), teal = L.rgb(0.06, 0.45, 0.48);
  let page = doc.addPage([PW, PH]), y = PH - M, lost = false;
  const font = r => r.c ? F.c : r.b && r.i ? F.bi : r.b ? F.b : r.i ? F.i : F.r;
  const need = h => { if (y - h < M) { page = doc.addPage([PW, PH]); y = PH - M; } };
  const S = s => { const t = safePdf(s); if (t !== s) lost = true; return t; };
  // lay out runs as wrapped lines starting at x0, width w
  function para(rs, { x0 = M, w = PW - 2 * M, size = base, lead = 1.45, color = ink, bold = false, first = '' } = {}) {
    const words = []; if (first) words.push({ t: first, r: { b: bold } });
    rs.forEach(r => { r = bold ? { ...r, b: true } : r; S(r.t).split(/(\s+)/).forEach(t => { if (t) words.push({ t: t.includes('\n') ? '\n' : t, r }); }); });
    let line = [], lw = 0; const lh = size * lead;
    const flush = () => { need(lh); let x = x0; y -= size; line.forEach(({ t, r, w: ww }) => { const f = font(r), sz = r.c ? size * 0.92 : size;
      if (r.c && t.trim()) page.drawRectangle({ x: x - 1, y: y - 2.5, width: ww + 2, height: sz + 3, color: L.rgb(0.93, 0.95, 0.96) });
      page.drawText(t, { x, y, size: sz, font: f, color: r.href ? teal : color }); if (r.href && t.trim()) page.drawLine({ start: { x, y: y - 1.5 }, end: { x: x + ww, y: y - 1.5 }, thickness: 0.5, color: teal });
      if (r.s && t.trim()) page.drawLine({ start: { x, y: y + sz * 0.3 }, end: { x: x + ww, y: y + sz * 0.3 }, thickness: 0.7, color });
      x += ww; }); y -= lh - size; line = []; lw = 0; };
    words.forEach(wd => { if (wd.t === '\n') { flush(); return; } const ww = font(wd.r).widthOfTextAtSize(wd.t, wd.r.c ? size * 0.92 : size);
      if (lw + ww > w && line.length && wd.t.trim()) { while (line.length && !line[line.length - 1].t.trim()) line.pop(); flush(); }
      if (!line.length && !wd.t.trim()) return; line.push({ ...wd, w: ww }); lw += ww; });
    if (line.length) flush();
  }
  function blocks(toks, x0 = M, w = PW - 2 * M) {
    toks.forEach(k => {
      if (k.type === 'heading') { const sz = [base * 2, base * 1.55, base * 1.25, base * 1.1][Math.min(3, k.depth - 1)]; y -= sz * 0.6; need(sz * 2); para(runs(k.tokens), { x0, w, size: sz, bold: true, lead: 1.25 }); y -= sz * 0.25; }
      else if (k.type === 'paragraph' || k.type === 'text') { para(runs(k.tokens || [{ type: 'text', text: k.text }]), { x0, w }); y -= base * 0.55; }
      else if (k.type === 'list') { k.items.forEach((it, n) => { const mark = k.ordered ? ((k.start || 1) + n) + '.' : '•', ind = base * 1.5;
          need(base * 1.5); const y0 = y; page.drawText(mark, { x: x0 + 2, y: y0 - base, size: base, font: F.r, color: ink });
          const sub = it.tokens.filter(t => t.type !== 'list'); sub.forEach(t => para(runs(t.tokens || [{ type: 'text', text: t.text }]), { x0: x0 + ind, w: w - ind }));
          const nested = it.tokens.filter(t => t.type === 'list'); if (nested.length) blocks(nested, x0 + ind, w - ind); }); y -= base * 0.55; }
      else if (k.type === 'code') { const lines = S(k.text).split('\n'), lh = base * 1.3; lines.forEach((l, i) => { need(lh + 6); if (i === 0) y -= 4;
          page.drawRectangle({ x: x0, y: y - lh - 2, width: w, height: lh + (i === 0 ? 4 : 0) + (i === lines.length - 1 ? 4 : 0), color: L.rgb(0.94, 0.96, 0.97) });
          let t = l; while (t && F.c.widthOfTextAtSize(t, base * 0.9) > w - 12) t = t.slice(0, -1); y -= base; page.drawText(t, { x: x0 + 6, y, size: base * 0.9, font: F.c, color: ink }); y -= lh - base; }); y -= base * 0.8; }
      else if (k.type === 'blockquote') { const top = y; blocks(k.tokens, x0 + 14, w - 14); page.drawLine({ start: { x: x0 + 3, y: top - 2 }, end: { x: x0 + 3, y: y + base * 0.5 }, thickness: 2.5, color: L.rgb(0.5, 0.85, 0.8) }); }
      else if (k.type === 'hr') { need(base * 1.5); y -= base * 0.6; page.drawLine({ start: { x: x0, y }, end: { x: x0 + w, y }, thickness: 0.8, color: L.rgb(0.8, 0.83, 0.86) }); y -= base * 0.9; }
      else if (k.type === 'table') { const cols = k.header.length, cw = w / cols, pad = 5;
          const row = (cells, head) => { need(base * 2); const top = y; let low = y;
            cells.forEach((c, i) => { y = top - pad; para(runs(c.tokens), { x0: x0 + i * cw + pad, w: cw - 2 * pad, size: base * 0.95, bold: head, lead: 1.3 }); low = Math.min(low, y); });
            y = low - pad + 2; page.drawLine({ start: { x: x0, y }, end: { x: x0 + w, y }, thickness: head ? 1 : 0.5, color: head ? ink : L.rgb(0.82, 0.85, 0.88) }); };
          row(k.header, true); k.rows.forEach(r => row(r, false)); y -= base * 0.8; }
      else if (k.type === 'html') { para([{ t: k.text }], { x0, w, color: grey }); y -= base * 0.5; }
    });
  }
  try { blocks(m.lexer(ta.value.slice(0, 300000))); } catch (e) { return status('Sorry, this Markdown couldn’t be made into a PDF.', true); }
  const first = (ta.value.match(/^#\s+(.+)$/m) || [])[1]; doc.setTitle(safePdf(first || 'Document')); doc.setProducer('Drakiverse Tools'); doc.setCreator('Drakiverse Tools');
  const out = await doc.save(); download(new Blob([out], { type: 'application/pdf' }), ((first || 'document').replace(/[^\p{L}\p{N} -]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 50) || 'document') + '.pdf');
  status(lost ? 'Saved. Some letters aren’t in the PDF’s built-in font and show as “?”.' : 'Saved your PDF (' + doc.getPageCount() + ' page' + (doc.getPageCount() === 1 ? '' : 's') + ').');
});
