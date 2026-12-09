/* PDF to Word: reads the PDF's text with PDF.js (lines, sizes, bold and italic, alignment) and writes a real .docx you
   can edit; or, for the exact look, puts each page in the document as a picture. All in this tab; nothing is uploaded.
   Text from the PDF is XML-escaped into the .docx and never put into this page. */
import { $, onePdf, openPdfJs, bytesOf, status, progress, showResult, outName, fmtSize, loadJsZip, canvasBlob } from './common.js';

let file = null, bytes = null;
onePdf(async f => { file = f; bytes = await bytesOf(f); $('#go').disabled = false; });
const X = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '');
const median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 11; };

async function readPage(doc, n) {
  const page = await doc.getPage(n), vp = page.getViewport({ scale: 1 });
  try { await page.getOperatorList(); } catch (e) { /* fonts may stay unnamed */ }
  const tc = await page.getTextContent(), fontInfo = {};
  const fi = name => { if (fontInfo[name]) return fontInfo[name]; let nm = ''; try { const f = page.commonObjs.get(name); nm = (f && (f.name || f.loadedName)) || ''; } catch (e) { nm = ''; } const fam = (tc.styles[name] || {}).fontFamily || '';
    return (fontInfo[name] = { b: /bold|black|heavy|semibold|demi/i.test(nm), i: /italic|oblique/i.test(nm), serif: /times|serif|georgia|garamond|cambria|minion|book/i.test(nm + fam) && !/sans/i.test(nm + fam), mono: /courier|mono|consol/i.test(nm + fam) }); };
  const items = tc.items.filter(it => it.str != null && it.transform).map(it => { const t = pdfTransform(vp.transform, it.transform), size = Math.hypot(t[2], t[3]) || 10;
    return { s: it.str, x: t[4], y: t[5], w: Math.abs(it.width * (vp.scale || 1)), size, f: fi(it.fontName), eol: it.hasEOL }; }).filter(it => it.s.length);
  page.cleanup(); return { items, W: vp.width, H: vp.height };
}
function pdfTransform(m1, m2) { return [m1[0] * m2[0] + m1[2] * m2[1], m1[1] * m2[0] + m1[3] * m2[1], m1[0] * m2[2] + m1[2] * m2[3], m1[1] * m2[2] + m1[3] * m2[3], m1[0] * m2[4] + m1[2] * m2[5] + m1[4], m1[1] * m2[4] + m1[3] * m2[5] + m1[5]]; }

// items → lines → paragraphs
function layout({ items, W }) {
  const sorted = items.filter(i => i.s.trim() || i.w > 0).sort((a, b) => a.y - b.y || a.x - b.x), lines = [];
  for (const it of sorted) { const L = lines.find(l => Math.abs(l.y - it.y) < Math.max(2, Math.min(l.size, it.size) * .45)); if (L) { L.items.push(it); L.size = Math.max(L.size, it.size); } else lines.push({ y: it.y, size: it.size, items: [it] }); }
  lines.sort((a, b) => a.y - b.y);
  lines.forEach(L => { L.items.sort((a, b) => a.x - b.x); L.x = L.items[0].x; const last = L.items[L.items.length - 1]; L.r = last.x + last.w;
    L.runs = []; let prev = null; for (const it of L.items) { let s = it.s; if (prev && it.x - (prev.x + prev.w) > it.size * .22 && !/\s$/.test(prev.s) && !/^\s/.test(s)) s = ' ' + s;
      const r = L.runs[L.runs.length - 1]; if (r && r.b === it.f.b && r.i === it.f.i && Math.abs(r.size - it.size) < .6) r.s += s; else L.runs.push({ s, b: it.f.b, i: it.f.i, size: it.size, serif: it.f.serif, mono: it.f.mono }); prev = it; } });
  const body = median(lines.map(l => l.size)), left = Math.min(...lines.map(l => l.x), W), right = Math.max(...lines.map(l => l.r), 0), paras = [];
  let cur = null;
  for (const [i, L] of lines.entries()) {
    const prevL = lines[i - 1], gap = prevL ? L.y - prevL.y : 0, mid = (L.x + L.r) / 2, centred = Math.abs(mid - (left + right) / 2) < 12 && L.x - left > 24;
    const startsNew = !cur || gap > Math.max(L.size, prevL.size) * 1.65 || Math.abs(L.size - prevL.size) > .8 || (prevL.r < right - prevL.size * 6 && gap > L.size * 1.05) || centred !== cur.centred || /^\s*([•\-–·▪●○◦]|\d+[.)]|[a-z][.)])\s/.test(L.runs[0].s) || Math.abs(L.x - cur.x) > L.size * 2.5;
    if (startsNew) { cur = { lines: [], x: L.x, centred, size: L.size, before: prevL ? Math.max(0, gap - L.size * 1.25) : 0 }; paras.push(cur); }
    cur.lines.push(L); }
  return { paras, body, left };
}

function docxPara(p, body, left, last) {
  const size = p.size, heading = size >= body * 1.35 ? (size >= body * 1.8 ? 1 : 2) : 0, runs = [];
  p.lines.forEach((L, i) => { L.runs.forEach((r, j) => { let s = r.s; if (j === 0 && i > 0 && !/^\s/.test(s) && !/[-‐]$/.test(runs.length ? runs[runs.length - 1].s : '')) s = ' ' + s; runs.push({ ...r, s }); }); });
  const merged = []; for (const r of runs) { const m = merged[merged.length - 1]; if (m && m.b === r.b && m.i === r.i && Math.abs(m.size - r.size) < .6) m.s += r.s; else merged.push({ ...r }); }
  const ind = Math.max(0, Math.round((p.x - left) * 20)), sp = Math.round(Math.min(p.before, 40) * 20);
  const pPr = `<w:pPr>${heading ? `<w:pStyle w:val="Heading${heading}"/>` : ''}<w:spacing w:before="${sp}" w:after="0"/>${p.centred ? '<w:jc w:val="center"/>' : ''}${ind && !p.centred ? `<w:ind w:left="${ind}"/>` : ''}</w:pPr>`;
  const rx = merged.map(r => `<w:r><w:rPr>${r.serif ? '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>' : r.mono ? '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>' : ''}${r.b ? '<w:b/>' : ''}${r.i ? '<w:i/>' : ''}<w:sz w:val="${Math.max(8, Math.round(r.size * 2))}"/></w:rPr><w:t xml:space="preserve">${X(r.s)}</w:t></w:r>`).join('');
  return `<w:p>${pPr}${rx}${last ? '<w:r><w:br w:type="page"/></w:r>' : ''}</w:p>`;
}
const PIC = (rid, i, w, h) => `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${w}" cy="${h}"/><wp:docPr id="${i}" name="Page ${i}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${i}" name="page${i}.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;

async function convert(mode) {
  const { task, doc } = await openPdfJs(bytes), JSZip = await loadJsZip(), zip = new JSZip(), N = doc.numPages, parts = [], media = [];
  let W0 = 612, H0 = 792, textChars = 0;
  try {
    for (let n = 1; n <= N; n++) { status('Page ' + n + ' of ' + N + '…'); progress(n / N * .9);
      if (mode === 'text') { const pg = await readPage(doc, n); if (n === 1) { W0 = pg.W; H0 = pg.H; } textChars += pg.items.reduce((a, i) => a + i.s.trim().length, 0);
        const { paras, body, left } = layout(pg); paras.forEach((p, i) => parts.push(docxPara(p, body, Math.min(left, 72), n < N && i === paras.length - 1))); if (!paras.length && n < N) parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'); }
      else { const page = await doc.getPage(n), v = page.getViewport({ scale: 1 }); if (n === 1) { W0 = v.width; H0 = v.height; } const k = Math.min(2, Math.sqrt(8e6 / (v.width * v.height))), vp = page.getViewport({ scale: k }), c = document.createElement('canvas');
        c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await page.render({ canvas: c, canvasContext: x, viewport: vp }).promise;
        media.push(new Uint8Array(await (await canvasBlob(c, 'image/jpeg', .88)).arrayBuffer())); c.width = c.height = 0; page.cleanup();
        const wEmu = Math.round(v.width * 12700), hEmu = Math.round(v.height * 12700); parts.push(PIC('rIdP' + n, n, wEmu, hEmu)); }
    }
  } finally { await task.destroy(); }
  if (mode === 'text' && textChars < 20) return null;               // scanned: no text to read
  const mar = mode === 'text' ? 1080 : 0;
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + media.map((_, i) => `<Relationship Id="rIdP${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/page${i + 1}.jpg"/>`).join('') + '</Relationships>');
  media.forEach((m, i) => zip.file(`word/media/page${i + 1}.jpg`, m));
  zip.file('word/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/></w:rPr></w:style></w:styles>');
  zip.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + parts.join('') +
    `<w:sectPr><w:pgSz w:w="${Math.round(W0 * 20)}" w:h="${Math.round(H0 * 20)}"/><w:pgMar w:top="${mar}" w:right="${mar}" w:bottom="${mar}" w:left="${mar}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return { blob: await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' }), pages: N };
}

$('#go').addEventListener('click', async () => {
  if (!bytes) return; const b = $('#go'); b.disabled = true; const mode = (document.querySelector('input[name=mode]:checked') || {}).value || 'text';
  try { let r = await convert(mode), note = '';
    if (!r) { status('This PDF has no text to read (it looks scanned), so each page is going in as a picture…'); r = await convert('pics'); note = ' · pages as pictures. To get editable text from a scan, use “Scan to text (OCR)”.'; }
    showResult(r.blob, outName(file.name, '', 'docx'), 'Your Word file is ready', fmtSize(r.blob.size) + ' · ' + r.pages + (r.pages === 1 ? ' page' : ' pages') + note); status(''); }
  catch (e) { status(e && e.name === 'PasswordException' ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'That PDF couldn’t be turned into a Word file.', true); }
  progress(0); b.disabled = false;
});
