/* Word to PDF: reads a .docx (it is a zip of XML) with JSZip, lays the text out with pdf-lib's standard fonts, and saves
   a PDF with real, selectable text. Headings, bold, italic, underline, colours, sizes, alignment, lists, tables, pictures,
   page breaks, page size and margins are kept. All in this tab; the file is never uploaded. Text from the file only goes
   into the PDF, never into this page. */
import { $, dropZone, status, progress, showResult, outName, fmtSize, loadPdfLib, loadJsZip, el, safePdf } from './common.js';

let file = null;
dropZone($('#drop'), $('#file'), f => /\.docx$/i.test(f.name) || /officedocument\.wordprocessingml/.test(f.type), async ([f]) => {
  $('#result').style.display = 'none';
  if (/\.doc$/i.test(f.name)) return status('That’s an old .doc file. Open it in Word, save it as .docx, then try again.', true);
  if (f.size > 60e6) return status('That file is over 60 MB, too big to handle here.', true);
  file = f; const ul = $('#files'); ul.textContent = ''; const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtSize(f.size));
  $('#opts').hidden = false; $('#go').disabled = false; status('');
});

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const kids = (n, name) => n ? [...n.childNodes].filter(c => c.localName === name) : [];
const kid = (n, name) => kids(n, name)[0] || null;
const attr = (n, name) => n ? (n.getAttributeNS(W, name) ?? n.getAttribute('w:' + name)) : null;
const on = n => !!n && !/^(0|false|off)$/i.test(attr(n, 'val') || '');
const TW = v => (+v || 0) / 20;                        // twips → points

// fonts: the 12 standard PDF fonts, picked by the Word font's family
function family(name) { const s = String(name || '').toLowerCase(); if (/courier|consol|mono|code/.test(s)) return 'Courier'; if (/times|georgia|garamond|cambria|book|serif|minion|palatino|baskerville/.test(s) && !/sans/.test(s)) return 'Times'; return 'Helvetica'; }
const FK = { Helvetica: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'], Times: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'], Courier: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'] };

// run properties, merged from defaults → paragraph style → run style → direct
function readR(rPr, base = {}) { const o = { ...base }; if (!rPr) return o;
  const b = kid(rPr, 'b'); if (b) o.b = on(b); const i = kid(rPr, 'i'); if (i) o.i = on(i); const u = kid(rPr, 'u'); if (u) o.u = attr(u, 'val') !== 'none';
  const st = kid(rPr, 'strike'); if (st) o.s = on(st); const sz = kid(rPr, 'sz'); if (sz) o.sz = (+attr(sz, 'val') || 22) / 2;
  const c = kid(rPr, 'color'); if (c && /^[0-9a-f]{6}$/i.test(attr(c, 'val') || '')) o.c = '#' + attr(c, 'val'); const f = kid(rPr, 'rFonts'); if (f) { const nm = attr(f, 'ascii') || attr(f, 'hAnsi'); if (nm) o.f = family(nm); }
  const caps = kid(rPr, 'caps'); if (caps) o.caps = on(caps); const va = kid(rPr, 'vertAlign'); if (va) o.va = attr(va, 'val'); const hl = kid(rPr, 'highlight'); if (hl) o.hl = attr(hl, 'val'); return o; }
function readP(pPr, base = {}) { const o = { ...base }; if (!pPr) return o;
  const jc = kid(pPr, 'jc'); if (jc) o.jc = attr(jc, 'val'); const sp = kid(pPr, 'spacing'); if (sp) { if (attr(sp, 'before') != null) o.before = TW(attr(sp, 'before')); if (attr(sp, 'after') != null) o.after = TW(attr(sp, 'after')); if (attr(sp, 'line') != null) { const ln = +attr(sp, 'line'); o.line = attr(sp, 'lineRule') === 'exact' || attr(sp, 'lineRule') === 'atLeast' ? { pt: ln / 20 } : { k: ln / 240 }; } }
  const ind = kid(pPr, 'ind'); if (ind) { const l = attr(ind, 'left') ?? attr(ind, 'start'); if (l != null) o.left = TW(l); const r = attr(ind, 'right') ?? attr(ind, 'end'); if (r != null) o.right = TW(r); if (attr(ind, 'firstLine') != null) o.first = TW(attr(ind, 'firstLine')); if (attr(ind, 'hanging') != null) o.first = -TW(attr(ind, 'hanging')); }
  const sh = kid(pPr, 'shd'); if (sh && /^[0-9a-f]{6}$/i.test(attr(sh, 'fill') || '')) o.shd = '#' + attr(sh, 'fill');
  const pb = kid(pPr, 'pageBreakBefore'); if (pb) o.pageBreak = on(pb);
  const np = kid(pPr, 'numPr'); if (np && kid(np, 'numId')) o.num = { id: attr(kid(np, 'numId'), 'val'), lv: attr(kid(np, 'ilvl'), 'val') || '0' }; return o; }

async function convert() {
  const JSZip = await loadJsZip(), PL = await loadPdfLib(); let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); } catch (e) { throw new Error('That file couldn’t be opened. It may not be a real .docx.'); }
  const xml = async p => { const f = zip.file(p); if (!f) return null; const d = new DOMParser().parseFromString(await f.async('string'), 'application/xml'); return d.querySelector('parsererror') ? null : d; };
  const doc = await xml('word/document.xml'); if (!doc) throw new Error('That file isn’t a Word document.');
  const styles = await xml('word/styles.xml'), numbering = await xml('word/numbering.xml'), rels = await xml('word/_rels/document.xml.rels');
  // styles
  const S = {}, defR = readR(styles && kid(kid(styles.querySelector('docDefaults'), 'rPrDefault'), 'rPr'), { sz: 11, f: 'Helvetica', c: '#000000' }), defP = readP(styles && kid(kid(styles.querySelector('docDefaults'), 'pPrDefault'), 'pPr'), { after: 8, line: { k: 1.08 } });
  if (styles) [...styles.getElementsByTagNameNS(W, 'style')].forEach(s => { S[attr(s, 'styleId')] = s; });
  const memo = {};
  function style(id, depth = 0) { if (!id || !S[id] || depth > 8) return { r: {}, p: {} }; if (memo[id]) return memo[id]; const s = S[id], base = style(attr(kid(s, 'basedOn'), 'val'), depth + 1);
    const nm = (attr(kid(s, 'name'), 'val') || '').toLowerCase(), r = readR(kid(s, 'rPr'), base.r), p = readP(kid(s, 'pPr'), base.p);
    const hm = nm.match(/^heading (\d)/); if (hm) p.heading = +hm[1]; if (nm === 'title') p.heading = 0; if (/list/.test(nm)) p.list = true;
    return (memo[id] = { r, p }); }
  // numbering: numId → level → { fmt, text }
  const NUM = {}; if (numbering) { const abs = {}; [...numbering.getElementsByTagNameNS(W, 'abstractNum')].forEach(a => { abs[attr(a, 'abstractNumId')] = Object.fromEntries(kids(a, 'lvl').map(l => [attr(l, 'ilvl'), { fmt: attr(kid(l, 'numFmt'), 'val'), text: attr(kid(l, 'lvlText'), 'val') || '', ind: readP(kid(l, 'pPr')) }])); });
    [...numbering.getElementsByTagNameNS(W, 'num')].forEach(n => { NUM[attr(n, 'numId')] = abs[attr(kid(n, 'abstractNumId'), 'val')] || {}; }); }
  const counters = {};
  const RID = {}; if (rels) [...rels.getElementsByTagName('Relationship')].forEach(r => { RID[r.getAttribute('Id')] = r.getAttribute('Target'); });
  // page
  const body = kid(doc.documentElement, 'body'), sect = kid(body, 'sectPr'), pg = kid(sect, 'pgSz'), mar = kid(sect, 'pgMar');
  const PW = pg ? TW(attr(pg, 'w')) || 612 : 612, PH = pg ? TW(attr(pg, 'h')) || 792 : 792, M = { t: mar ? TW(attr(mar, 'top')) : 72, b: mar ? TW(attr(mar, 'bottom')) : 72, l: mar ? TW(attr(mar, 'left')) : 72, r: mar ? TW(attr(mar, 'right')) : 72 };
  const out = await PL.PDFDocument.create(), fonts = {}; let lost = false;
  const font = r => { const key = FK[r.f || 'Helvetica'][(r.b ? 1 : 0) + (r.i ? 2 : 0)]; return fonts[key] || (fonts[key] = out.embedStandardFont(PL.StandardFonts[key])); };
  const col = h => { const v = parseInt(String(h || '#000000').slice(1), 16); return PL.rgb((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };
  const HL = { yellow: '#ffff00', green: '#00ff00', cyan: '#00ffff', magenta: '#ff00ff', blue: '#0000ff', red: '#ff0000', darkBlue: '#000080', lightGray: '#d3d3d3', darkGray: '#a9a9a9' };
  let page = null, y = 0; const newPage = () => { page = out.addPage([PW, PH]); y = PH - M.t; };
  newPage();
  const imgCache = {};
  async function image(rid) { if (imgCache[rid]) return imgCache[rid]; const t = RID[rid]; if (!t) return null; const f = zip.file('word/' + t.replace(/^\/?word\//, '').replace(/^\.\.\//, '')) || zip.file(t.replace(/^\//, '')); if (!f) return null;
    const b = await f.async('uint8array'); let im = null;
    try { if (b[0] === 0x89 && b[1] === 0x50) im = await out.embedPng(b); else if (b[0] === 0xff && b[1] === 0xd8) im = await out.embedJpg(b); else { const bmp = await createImageBitmap(new Blob([b])); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); im = await out.embedPng(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer())); } } catch (e) { im = null; }
    return (imgCache[rid] = im); }

  // a paragraph → pieces: words with their run style, pictures, line breaks
  async function pieces(p, rBase) { const out2 = [];
    async function walk(n, rb) { for (const c of n.childNodes) { const ln = c.localName;
      if (ln === 'r') { const r = readR(kid(c, 'rPr'), { ...rb, ...style(attr(kid(kid(c, 'rPr'), 'rStyle'), 'val')).r }); r.r0 = 1;
        for (const t of c.childNodes) { const tn = t.localName;
          if (tn === 't') { let s = t.textContent; if (r.caps) s = s.toUpperCase(); out2.push({ text: s, r }); }
          else if (tn === 'tab') out2.push({ text: '    ', r }); else if (tn === 'br') out2.push(attr(t, 'type') === 'page' ? { page: 1 } : { br: 1 });
          else if (tn === 'drawing') { const blip = t.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main', 'blip')[0], ext = t.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing', 'extent')[0];
            const rid = blip && (blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') || blip.getAttribute('r:embed')); if (rid) out2.push({ img: rid, w: ext ? +ext.getAttribute('cx') / 12700 : 200, h: ext ? +ext.getAttribute('cy') / 12700 : 150 }); }
          else if (tn === 'sym') out2.push({ text: '•', r }); } }
      else if (ln === 'hyperlink' || ln === 'smartTag' || ln === 'ins' || ln === 'sdt' || ln === 'sdtContent' || ln === 'fldSimple') await walk(c, { ...rb, ...(ln === 'hyperlink' ? { c: '#1a4fd8', u: true } : {}) }); } }
    await walk(p, rBase); return out2; }

  async function para(p, x0, width, inCell) {
    const pPr = kid(p, 'pPr'), st = style(attr(kid(pPr, 'pStyle'), 'val')), P = readP(pPr, { ...defP, ...st.p }), R0 = { ...defR, ...st.r, ...readR(kid(pPr, 'rPr'), {}) };
    if (P.heading != null && !st.r.sz) R0.sz = [26, 20, 16, 14, 12, 12, 11][P.heading] || 12; if (P.heading != null && st.r.b == null) R0.b = true;
    const items = await pieces(p, R0), first = P.first || 0; let left = x0 + (P.left || 0), right = x0 + width - (P.right || 0);
    // list marker
    let marker = null; if (P.num) { const id = P.num.id, lv = P.num.lv, L = (NUM[id] || {})[lv];
      if (L && id !== '0') { const key = id + ':' + lv; counters[key] = (counters[key] || 0) + 1; Object.keys(counters).forEach(k2 => { const [i2, l2] = k2.split(':'); if (i2 === id && +l2 > +lv) counters[k2] = 0; });
        const nmb = counters[key], fm = L.fmt; marker = fm === 'bullet' ? '•' : (L.text || '%1.').replace(/%(\d)/g, (m, d) => { const v = d - 1 === +lv ? nmb : counters[id + ':' + (d - 1)] || 1; return fm === 'lowerLetter' ? String.fromCharCode(96 + v) : fm === 'upperLetter' ? String.fromCharCode(64 + v) : fm === 'lowerRoman' ? roman(v).toLowerCase() : fm === 'upperRoman' ? roman(v) : String(v); });
        if (P.left == null && L.ind.left != null) left = x0 + L.ind.left; else if (P.left == null) left = x0 + 18 * (+lv + 1); } }
    if (P.pageBreak) newPage();
    y -= P.before || 0; const fs = R0.sz || 11;
    // break into words, measure, wrap
    const words = []; for (const it of items) { if (it.text != null) { const parts = it.text.split(/( +)/); for (const w of parts) if (w) words.push({ ...it, text: w, sp: /^ +$/.test(w) }); } else words.push(it); }
    let line = [], lw = 0, firstLine = true; const lines = [];
    const avail = () => right - left - (firstLine ? first : 0);
    for (const w of words) {
      if (w.br || w.page) { lines.push({ items: line, w: lw, br: true, page: w.page }); line = []; lw = 0; firstLine = false; continue; }
      if (w.img) { const im = await image(w.img); const sc = Math.min(1, avail() / w.w, (PH - M.t - M.b) / w.h); w.dw = w.w * sc; w.dh = w.h * sc; w.im = im; if (line.length && lw + w.dw > avail()) { lines.push({ items: line, w: lw }); line = []; lw = 0; firstLine = false; } line.push(w); lw += w.dw; continue; }
      const f = font(w.r), sz = (w.r.sz || fs) * (w.r.va ? .65 : 1), t = safePdf(w.text); if (t !== w.text) lost = true; w.t = t; w.f = f; w.sz = sz;
      let ww; try { ww = f.widthOfTextAtSize(t, sz); } catch (e) { w.t = t.replace(/[^\x20-\x7e]/g, '?'); ww = f.widthOfTextAtSize(w.t, sz); lost = true; } w.ww = ww;
      if (w.sp && !line.length) continue;
      if (!w.sp && lw + ww > avail() && line.length) { while (line.length && line[line.length - 1].sp) lw -= line.pop().ww; lines.push({ items: line, w: lw }); line = []; lw = 0; firstLine = false; }
      if (ww > avail() && !w.sp) { // one long word: split it by letters
        let chunk = ''; for (const ch of w.t) { const cw = f.widthOfTextAtSize(chunk + ch, sz); if (cw > avail() && chunk) { line.push({ ...w, t: chunk, ww: f.widthOfTextAtSize(chunk, sz) }); lines.push({ items: line, w: lw + f.widthOfTextAtSize(chunk, sz) }); line = []; lw = 0; firstLine = false; chunk = ch; } else chunk += ch; }
        w.t = chunk; w.ww = f.widthOfTextAtSize(chunk, sz); }
      line.push(w); lw += w.ww; }
    if (line.length || !lines.length) lines.push({ items: line, w: lw, last: true }); else lines[lines.length - 1].last = true;
    // draw
    lines.forEach((L, li) => {
      const maxSz = Math.max(fs, ...L.items.filter(i => i.sz).map(i => i.sz)), imgH = Math.max(0, ...L.items.filter(i => i.im).map(i => i.dh));
      const lh = P.line && P.line.pt ? Math.max(P.line.pt, imgH) : Math.max(maxSz * 1.17 * (P.line ? P.line.k : 1.08), imgH + 2);
      if (y - lh < M.b && !inCell) newPage();
      const base = y - (imgH ? imgH : maxSz * .95); const lx = left + (li === 0 ? first : 0), aw = right - lx;
      let x = lx, gap = 0; const jc = P.jc || 'left';
      if (jc === 'center') x = lx + (aw - L.w) / 2; else if (jc === 'right' || jc === 'end') x = right - L.w; else if (jc === 'both' && !L.last && !L.br) { const sps = L.items.filter(i => i.sp).length; if (sps) gap = (aw - L.w) / sps; }
      if (li === 0 && marker) { const f = font(R0); page.drawText(safePdf(marker), { x: Math.max(x0, lx - 16), y: base, size: fs, font: f, color: col(R0.c) }); }
      if (P.shd) page.drawRectangle({ x: left, y: y - lh, width: right - left, height: lh, color: col(P.shd) });
      for (const it of L.items) {
        if (it.im) { page.drawImage(it.im, { x, y: base, width: it.dw, height: it.dh }); x += it.dw; continue; }
        if (!it.t) continue; const yy = base + (it.r.va === 'superscript' ? maxSz * .35 : it.r.va === 'subscript' ? -maxSz * .12 : 0);
        if (it.r.hl && HL[it.r.hl]) page.drawRectangle({ x, y: yy - it.sz * .22, width: it.ww + (it.sp ? gap : 0), height: it.sz * 1.15, color: col(HL[it.r.hl]) });
        if (!it.sp) page.drawText(it.t, { x, y: yy, size: it.sz, font: it.f, color: col(it.r.c) });
        if (it.r.u) page.drawLine({ start: { x, y: yy - it.sz * .12 }, end: { x: x + it.ww + (it.sp ? gap : 0), y: yy - it.sz * .12 }, thickness: Math.max(.5, it.sz / 18), color: col(it.r.c) });
        if (it.r.s) page.drawLine({ start: { x, y: yy + it.sz * .3 }, end: { x: x + it.ww, y: yy + it.sz * .3 }, thickness: Math.max(.5, it.sz / 18), color: col(it.r.c) });
        x += it.ww + (it.sp ? gap : 0); }
      y -= lh; if (L.page) newPage(); });
    y -= P.after ?? 8;
  }
  async function table(t, x0, width) {
    const grid = kids(kid(t, 'tblGrid'), 'gridCol').map(g => TW(attr(g, 'w'))), total = grid.reduce((a, b) => a + b, 0) || width, k = Math.min(1, width / total);
    const cols = grid.length ? grid.map(g => g * k) : null, tblPr = kid(t, 'tblPr'), tb = kid(tblPr, 'tblBorders'), borders = !tb || [...tb.children].some(b => !/^(nil|none)$/.test(attr(b, 'val') || ''));
    for (const tr of kids(t, 'tr')) {
      const cells = kids(tr, 'tc'), n = cells.length, ws = cols && cols.length >= n ? cells.map((c, i) => { const span = +attr(kid(kid(c, 'tcPr'), 'gridSpan'), 'val') || 1; return cols.slice(i, i + span).reduce((a, b) => a + b, 0); }) : cells.map(() => width / n);
      // lay each cell out on a scratch run to find the row height, then draw for real
      const yTop = y; let rowH = 0; const saved = { page, y };
      const results = [];
      for (const [i, c] of cells.entries()) { y = yTop - 4; const x = x0 + ws.slice(0, i).reduce((a, b) => a + b, 0); const shd = kid(kid(c, 'tcPr'), 'shd');
        if (shd && /^[0-9a-f]{6}$/i.test(attr(shd, 'fill') || '')) results.push({ x, w: ws[i], fill: '#' + attr(shd, 'fill') });
        for (const ch of c.childNodes) { if (ch.localName === 'p') await para(ch, x + 5, ws[i] - 10, true); else if (ch.localName === 'tbl') await table(ch, x + 4, ws[i] - 8); }
        rowH = Math.max(rowH, yTop - y + 2); results.push({ x, w: ws[i] }); page = saved.page; }
      y = yTop - rowH; if (borders) { let x = x0; for (const w of ws) { page.drawRectangle({ x, y, width: w, height: rowH, borderColor: col('#808080'), borderWidth: .5 }); x += w; } }
      if (y < M.b) newPage();
    }
    y -= 6;
  }
  const blocks = [...body.childNodes].filter(c => c.localName === 'p' || c.localName === 'tbl' || c.localName === 'sdt');
  for (const [bi, b] of blocks.entries()) {
    if (b.localName === 'p') await para(b, M.l, PW - M.l - M.r);
    else if (b.localName === 'tbl') await table(b, M.l, PW - M.l - M.r);
    else for (const c of kid(b, 'sdtContent') ? kid(b, 'sdtContent').childNodes : []) { if (c.localName === 'p') await para(c, M.l, PW - M.l - M.r); else if (c.localName === 'tbl') await table(c, M.l, PW - M.l - M.r); }
    if (bi % 20 === 0) { progress(bi / blocks.length); await new Promise(r => setTimeout(r)); }
  }
  // drop an empty last page
  if (out.getPageCount() > 1 && y > PH - M.t - 1) out.removePage(out.getPageCount() - 1);
  const title = (doc.documentElement && file.name.replace(/\.docx$/i, '')) || 'Document'; out.setTitle(title); out.setProducer('drakiverse.studio'); out.setCreator('drakiverse.studio');
  return { bytes: await out.save({ useObjectStreams: true }), lost, pages: out.getPageCount() };
}
function roman(n) { const m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; }

$('#go').addEventListener('click', async () => {
  if (!file) return; const b = $('#go'); b.disabled = true; status('Making your PDF…'); progress(.05);
  try { const r = await convert(), blob = new Blob([r.bytes], { type: 'application/pdf' });
    showResult(blob, outName(file.name, '', 'pdf'), 'Your PDF is ready', fmtSize(blob.size) + ' · ' + r.pages + (r.pages === 1 ? ' page' : ' pages'));
    status(r.lost ? 'Some characters (like non-Latin letters or emoji) aren’t in the standard PDF fonts and became “?”.' : ''); }
  catch (e) { status(e.message || 'That file couldn’t be turned into a PDF.', true); }
  progress(0); b.disabled = false;
});
