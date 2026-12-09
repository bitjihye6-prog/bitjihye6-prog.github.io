/* PDF editor: add and change text, highlight, white out, draw, shapes, pictures, signatures and ticks on a PDF, then
   save it. The PDF is read with PDF.js and saved with pdf-lib, all in this tab; nothing is uploaded. Typed text is only
   drawn on a canvas or written into the PDF, never put into the page as HTML. */
import { $, el, onePdf, openPdfJs, loadPdfLib, pdfLibLoad, bytesOf, showResult, outName, fmtSize, progress, safePdf, canvasBlob } from './common.js';
import { makeShell, sayer, at } from './shell.js';

const say = sayer(), pv = $('#pe-pv'), ov = $('#pe-ov'), ox = ov.getContext('2d'), stage = $('#pe-stage'), hint = $('#pe-hint');
let file = null, bytes = null, pdf = null, n = 1, v1 = null, base = null, zoom = 1, k = 1, mode = 'select', sel = null, drag = null, textItems = [];
let pages = {}, images = {}, imgSeq = 0;                     // pages: page number → list of things added; images: id → picture
const style = { c: '#111111', s: 14, f: 'Helvetica', b: false, i: false, sw: 2, hl: '#ffe14d', shape: 'rect' };
const FONTS = { Helvetica: 'Helvetica, Arial, sans-serif', Times: '"Times New Roman", Times, serif', Courier: '"Courier New", Courier, monospace' };
const SH = makeShell('pe', { onChange: () => draw(), getState: () => JSON.stringify(pages), setState: s => { pages = JSON.parse(s); sel = null; tools(); draw(); } });
const list = () => (pages[n] = pages[n] || []);
const HINT = { select: 'Tap something you added to change it. Drag the page to move around.', edit: 'Tap any line of the PDF’s own text to change it.', text: 'Tap where the new text goes.', hl: 'Drag over the words to highlight them.', white: 'Drag over what you want to hide.', draw: 'Draw with your finger or mouse.', shape: 'Drag to draw the shape.', place: 'Tap where it goes.' };
function setMode(m) { mode = m; sel = null; hint.textContent = HINT[m] || ''; ov.style.cursor = m === 'select' ? 'default' : 'crosshair'; tools(); draw(); }

// ── open ──
onePdf(async f => {
  file = f; pages = {}; images = {}; n = 1; say('Opening…');
  try { if (pdf) await pdf.task.destroy(); bytes = await bytesOf(f); pdf = await openPdfJs(bytes); }
  catch (e) { pdf = null; $('#opts').hidden = true; return say(e && e.name === 'PasswordException' ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'This PDF couldn’t be opened. It may be damaged.', true); }
  say(''); zoom = 1; SH.reset(); setMode('select'); await show();
});
async function show() {
  const page = await pdf.doc.getPage(n); v1 = page.getViewport({ scale: 1 });
  const fit = Math.max(200, stage.clientWidth - 24), cssW = fit * zoom, d = Math.min(2, devicePixelRatio || 1); k = cssW / v1.width;
  const vp = page.getViewport({ scale: k * d }); pv.width = ov.width = Math.ceil(vp.width); pv.height = ov.height = Math.ceil(vp.height);
  pv.style.width = ov.style.width = cssW + 'px'; pv.style.height = ov.style.height = cssW * v1.height / v1.width + 'px';
  const c = pv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, pv.width, pv.height); await page.render({ canvas: pv, canvasContext: c, viewport: vp }).promise;
  // the page's own text, for "Edit text"
  try { const tc = await page.getTextContent(); textItems = tc.items.filter(it => it.str && it.str.trim()).map(it => { const t = pdf.pdfjs.Util.transform(v1.transform, it.transform), h = Math.hypot(t[2], t[3]) || 10;
      return { str: it.str, x: t[4], y: t[5] - h, w: it.width || h * it.str.length * .5, h: h * 1.22, size: h, font: /bold/i.test(it.fontName + (tc.styles[it.fontName] || {}).fontFamily) ? 'b' : '', fam: (tc.styles[it.fontName] || {}).fontFamily || '' }; }).filter(o => Math.abs(o.w) > 1); }
  catch (e) { textItems = []; }
  base = d; $('#pe-pgn').textContent = 'Page ' + n + ' of ' + pdf.doc.numPages; $('#pe-prev').disabled = n <= 1; $('#pe-next').disabled = n >= pdf.doc.numPages; draw();
}
$('#pe-prev').addEventListener('click', () => { if (n > 1) { n--; sel = null; show(); tools(); } });
$('#pe-next').addEventListener('click', () => { if (pdf && n < pdf.doc.numPages) { n++; sel = null; show(); tools(); } });
$('#pe-zi').addEventListener('click', () => { if (!pdf) return; zoom = Math.min(4, zoom * 1.35); show(); });
$('#pe-zo').addEventListener('click', () => { if (!pdf) return; zoom = Math.max(.5, zoom / 1.35); show(); });
addEventListener('resize', () => { if (pdf) show(); });

// ── drawing what was added ──
const S = () => k * base;                                    // page units → overlay pixels
function fontCss(o, s) { return (o.i ? 'italic ' : '') + (o.b ? '700 ' : '400 ') + s + 'px ' + FONTS[o.f || 'Helvetica']; }
function lines(o) { return String(o.str || '').split('\n'); }
function textBox(o) { ox.font = fontCss(o, o.s); const w = Math.max(...lines(o).map(l => ox.measureText(l).width), o.s * .5); return { x: o.x, y: o.y, w, h: lines(o).length * o.s * 1.2 }; }
function bbox(o) {
  if (o.t === 'text') return textBox(o);
  if (o.t === 'line' || o.t === 'arrow') return { x: Math.min(o.x1, o.x2) - 4, y: Math.min(o.y1, o.y2) - 4, w: Math.abs(o.x2 - o.x1) + 8, h: Math.abs(o.y2 - o.y1) + 8 };
  if (o.t === 'ink') { const xs = o.p.filter((_, i) => i % 2 === 0), ys = o.p.filter((_, i) => i % 2); return { x: Math.min(...xs) - 3, y: Math.min(...ys) - 3, w: Math.max(...xs) - Math.min(...xs) + 6, h: Math.max(...ys) - Math.min(...ys) + 6 }; }
  return { x: Math.min(o.x, o.x + o.w), y: Math.min(o.y, o.y + o.h), w: Math.abs(o.w), h: Math.abs(o.h) };
}
function paint(x, o, s) {
  x.save(); x.scale(s, s);
  if (o.t === 'white' || o.t === 'edit') { x.fillStyle = o.bg || '#ffffff'; x.fillRect(o.x, o.y, o.w, o.h); }
  if (o.t === 'hl') { x.globalCompositeOperation = 'multiply'; x.globalAlpha = .45; x.fillStyle = o.c; x.fillRect(o.x, o.y, o.w, o.h); }
  if (o.t === 'rect' || o.t === 'ellipse') { x.beginPath(); if (o.t === 'rect') x.rect(o.x, o.y, o.w, o.h); else x.ellipse(o.x + o.w / 2, o.y + o.h / 2, Math.abs(o.w / 2), Math.abs(o.h / 2), 0, 0, 7); if (o.fill) { x.fillStyle = o.fill; x.fill(); } if (o.sw) { x.lineWidth = o.sw; x.strokeStyle = o.c; x.stroke(); } }
  if (o.t === 'line' || o.t === 'arrow') { x.strokeStyle = o.c; x.lineWidth = o.sw; x.lineCap = 'round'; x.beginPath(); x.moveTo(o.x1, o.y1); x.lineTo(o.x2, o.y2); if (o.t === 'arrow') arrowHead(o).forEach(([a, b]) => { x.moveTo(o.x2, o.y2); x.lineTo(a, b); }); x.stroke(); }
  if (o.t === 'ink') { x.strokeStyle = o.c; x.lineWidth = o.sw; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(o.p[0], o.p[1]); for (let i = 2; i < o.p.length; i += 2) x.lineTo(o.p[i], o.p[i + 1]); if (o.p.length === 2) x.lineTo(o.p[0] + .1, o.p[1]); x.stroke(); }
  if (o.t === 'img' && images[o.id]) x.drawImage(images[o.id].bmp, o.x, o.y, o.w, o.h);
  if (o.t === 'text' || o.t === 'edit') { const t = o.t === 'edit' ? o.tx : o; x.font = fontCss(t, t.s); x.fillStyle = t.c; x.textBaseline = 'alphabetic'; lines(t).forEach((l, i) => x.fillText(l, t.x, t.y + t.s * .82 + i * t.s * 1.2)); }
  x.restore();
}
function arrowHead(o) { const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), L = Math.max(8, o.sw * 4); return [[o.x2 - L * Math.cos(a - .45), o.y2 - L * Math.sin(a - .45)], [o.x2 - L * Math.cos(a + .45), o.y2 - L * Math.sin(a + .45)]]; }
function draw() {
  if (!v1) return; ox.clearRect(0, 0, ov.width, ov.height); const s = S();
  list().forEach(o => paint(ox, o, s));
  if (drag && drag.ghost) paint(ox, drag.ghost, s);
  if (mode === 'edit') { ox.save(); ox.strokeStyle = 'rgba(46,140,255,.55)'; ox.setLineDash([3, 3]); textItems.forEach(t => ox.strokeRect(t.x * s, t.y * s, t.w * s, t.h * s)); ox.restore(); }
  if (sel) { const b = bbox(sel); ox.save(); ox.strokeStyle = '#2ec4b6'; ox.lineWidth = 2; ox.setLineDash([6, 4]); ox.strokeRect(b.x * s - 4, b.y * s - 4, b.w * s + 8, b.h * s + 8); ox.setLineDash([]);
    if (sel.t !== 'ink' && sel.t !== 'line' && sel.t !== 'arrow') { ox.fillStyle = '#2ec4b6'; ox.beginPath(); ox.arc((b.x + b.w) * s + 4, (b.y + b.h) * s + 4, 9 * base, 0, 7); ox.fill(); } ox.restore(); }
}

// ── touch and mouse on the page ──
const P = e => { const p = at(e, ov), s = S(); return { x: p.x / s, y: p.y / s }; };
const hitObj = p => [...list()].reverse().find(o => { const b = bbox(o), m = 6 / k; return p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m; });
const nearHandle = p => { if (!sel || ['ink', 'line', 'arrow'].includes(sel.t)) return false; const b = bbox(sel); return Math.hypot(p.x - (b.x + b.w + 4 / k), p.y - (b.y + b.h + 4 / k)) < 18 / k; };
ov.addEventListener('pointerdown', e => {
  if (!v1) return; ov.setPointerCapture(e.pointerId); const p = P(e);
  if (mode === 'select') {
    if (nearHandle(p)) { drag = { kind: 'size', p0: p, o0: JSON.parse(JSON.stringify(sel)), b0: bbox(sel) }; return; }
    const o = hitObj(p); if (o) { sel = o; drag = { kind: 'move', p0: p, o0: JSON.parse(JSON.stringify(o)) }; tools(); draw(); return; }
    sel = null; tools(); draw(); drag = { kind: 'pan', cx: e.clientX, cy: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop }; return; }
  if (mode === 'text') { addText(p); return; }
  if (mode === 'edit') { const t = textItems.find(t => p.x >= t.x - 2 && p.x <= t.x + t.w + 2 && p.y >= t.y - 2 && p.y <= t.y + t.h + 2); if (t) editExisting(t); else say('Tap right on a line of the PDF’s text.'); return; }
  if (mode === 'place' && drag && drag.placing) { const o = drag.placing; o.x = p.x - o.w / 2; o.y = p.y - o.h / 2; list().push(o); drag = null; sel = o; setModeKeep('select'); SH.commit(); return; }
  if (mode === 'draw') { drag = { kind: 'ink', ghost: { t: 'ink', p: [p.x, p.y], c: style.c, sw: style.sw } }; draw(); return; }
  if (mode === 'hl' || mode === 'white' || mode === 'shape') { const t = mode === 'shape' ? style.shape : mode;
    const g = t === 'line' || t === 'arrow' ? { t, x1: p.x, y1: p.y, x2: p.x, y2: p.y, c: style.c, sw: style.sw } : { t, x: p.x, y: p.y, w: 0, h: 0, c: mode === 'hl' ? style.hl : style.c, sw: t === 'white' || t === 'hl' ? 0 : style.sw, bg: t === 'white' ? sample(p, p) : undefined, fill: null };
    drag = { kind: 'make', p0: p, ghost: g }; }
});
ov.addEventListener('pointermove', e => {
  if (!drag) return; const p = P(e);
  if (drag.kind === 'pan') { stage.scrollLeft = drag.sl - (e.clientX - drag.cx); stage.scrollTop = drag.st - (e.clientY - drag.cy); return; }
  if (drag.kind === 'ink') { drag.ghost.p.push(p.x, p.y); draw(); return; }
  if (drag.kind === 'make') { const g = drag.ghost; if ('x1' in g) { g.x2 = p.x; g.y2 = p.y; } else { g.w = p.x - drag.p0.x; g.h = p.y - drag.p0.y; } draw(); return; }
  if (drag.kind === 'move') { const dx = p.x - drag.p0.x, dy = p.y - drag.p0.y, o = sel, o0 = drag.o0; if ('x1' in o) { o.x1 = o0.x1 + dx; o.y1 = o0.y1 + dy; o.x2 = o0.x2 + dx; o.y2 = o0.y2 + dy; } else if (o.t === 'ink') o.p = o0.p.map((v, i) => v + (i % 2 ? dy : dx)); else { o.x = o0.x + dx; o.y = o0.y + dy; } if (o.t === 'edit') { o.tx.x = o0.tx.x + dx; o.tx.y = o0.tx.y + dy; } drag.moved = true; draw(); return; }
  if (drag.kind === 'size') { const b = drag.b0, f = Math.max(.15, Math.max((p.x - b.x) / b.w, (p.y - b.y) / b.h)), o = sel, o0 = drag.o0;
    if (o.t === 'text') o.s = Math.max(4, Math.min(200, o0.s * f)); else if (o.t === 'edit') { o.tx.s = Math.max(4, o0.tx.s * f); o.w = o0.w * f; o.h = o0.h * f; }
    else if (o.t === 'img') { o.w = o0.w * f; o.h = o0.h * f; } else { o.w = p.x - o.x; o.h = p.y - o.y; } drag.moved = true; draw(); }
});
['pointerup', 'pointercancel'].forEach(ty => ov.addEventListener(ty, () => {
  if (!drag) return; const d = drag; drag = null;
  if (d.kind === 'ink' && d.ghost.p.length >= 2) { list().push(d.ghost); SH.commit(); }
  if (d.kind === 'make') { const g = d.ghost, b = bbox(g); if (b.w > 3 || b.h > 3) { if (g.t === 'white') g.bg = sample({ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }); list().push(norm(g)); SH.commit(); } }
  if ((d.kind === 'move' || d.kind === 'size') && d.moved) SH.commit();
  draw();
}));
const norm = o => { if ('w' in o && o.t !== 'img') { if (o.w < 0) { o.x += o.w; o.w = -o.w; } if (o.h < 0) { o.y += o.h; o.h = -o.h; } } return o; };
function setModeKeep(m) { mode = m; hint.textContent = HINT[m] || ''; tools(); draw(); }

// the colour around a box on the page (so white-out matches coloured paper)
function sample(a, b) { try { const s = S(), x0 = Math.max(0, Math.floor(Math.min(a.x, b.x) * s) - 3), y0 = Math.max(0, Math.floor(Math.min(a.y, b.y) * s) - 3), w = Math.min(pv.width - x0, Math.ceil(Math.abs(b.x - a.x) * s) + 6), h = Math.min(pv.height - y0, Math.ceil(Math.abs(b.y - a.y) * s) + 6);
  const d = pv.getContext('2d').getImageData(x0, y0, Math.max(1, w), Math.max(1, h)).data, cnt = {}; let best = 'ffffff', bn = 0;
  for (let i = 0; i < d.length; i += 4 * 3) { const key = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3); const c = (cnt[key] = (cnt[key] || 0) + 1); if (c > bn) { bn = c; best = [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); } }
  return '#' + best; } catch (e) { return '#ffffff'; } }

// ── adding things ──
function addText(p, str = '') { const o = { t: 'text', x: p.x, y: p.y - style.s * .6, s: style.s, c: style.c, f: style.f, b: style.b, i: style.i, str: str || 'Your text' }; list().push(o); sel = o; setModeKeep('select'); SH.commit(); openText(o, !str); }
function editExisting(t) {
  const f = /times|serif/i.test(t.fam) && !/sans/i.test(t.fam) ? 'Times' : /courier|mono/i.test(t.fam) ? 'Courier' : 'Helvetica';
  const s = Math.round(t.size * 10) / 10, bg = sample({ x: t.x, y: t.y }, { x: t.x + t.w, y: t.y + t.h });
  const o = { t: 'edit', x: t.x - 1, y: t.y - 1, w: t.w + 2, h: t.h + 2, bg, tx: { x: t.x, y: t.y + (t.h - s * 1.22) / 2, s, c: '#111111', f, b: t.font === 'b', i: false, str: t.str } };
  list().push(o); sel = o; setModeKeep('select'); SH.commit(); openText(o.tx, false, o);
}
function openText(t, fresh, holder) { const b = SH.openSheet(holder ? 'Change text' : 'Text');
  const ta = SH.text(b, 'Text', t.str, v => { t.str = v; }, { area: true, max: 4000 }); if (fresh) { ta.select(); } setTimeout(() => ta.focus(), 60);
  SH.choices(b, { Helvetica: 'Sans', Times: 'Serif', Courier: 'Mono' }, t.f, v => { t.f = style.f = v; });
  SH.toggle(b, 'Bold', t.b, v => { t.b = style.b = v; }); SH.toggle(b, 'Italic', t.i, v => { t.i = style.i = v; });
  SH.slider(b, 'Size', t.s, 5, 96, .5, v => { t.s = style.s = v; }, v => v + ' pt'); SH.swatches(b, 'Colour', t.c, v => { t.c = style.c = v; });
  if (holder) { SH.note(b, 'The old words are covered with the page’s own colour, and your words go on top.'); SH.swatches(b, 'Cover colour', holder.bg, v => { holder.bg = v; }); }
  SH.note(b, 'PDFs only carry Latin letters in these fonts; other characters turn into “?”.'); }
function openStyle(o) { const b = SH.openSheet('Style');
  if (o.t === 'hl') { SH.swatches(b, 'Highlight', o.c, v => { o.c = style.hl = v; }); return; }
  if (o.t === 'white') { SH.swatches(b, 'Colour', o.bg, v => { o.bg = v; }); return; }
  SH.swatches(b, 'Line colour', o.c, v => { o.c = style.c = v; });
  if (o.t === 'rect' || o.t === 'ellipse') SH.swatches(b, 'Fill', o.fill, v => { o.fill = v; }, true);
  if (o.t !== 'img') SH.slider(b, 'Line width', o.sw || 0, o.t === 'rect' || o.t === 'ellipse' ? 0 : .5, 12, .5, v => { o.sw = style.sw = v; }, v => v + ' pt'); }
function openShapes() { const b = SH.openSheet('Shapes'); SH.choices(b, { rect: '▭ Rectangle', ellipse: '◯ Circle', line: '╱ Line', arrow: '→ Arrow' }, style.shape, v => { style.shape = v; setMode('shape'); SH.closeSheet(); }); SH.swatches(b, 'Colour', style.c, v => { style.c = v; }); SH.slider(b, 'Line width', style.sw, .5, 12, .5, v => { style.sw = v; }, v => v + ' pt'); }
function openDraw() { setMode('draw'); const b = SH.openSheet('Draw'); SH.swatches(b, 'Ink', style.c, v => { style.c = v; }); SH.slider(b, 'Pen size', style.sw, .5, 12, .5, v => { style.sw = v; }, v => v + ' pt'); SH.note(b, 'Close this panel and draw on the page.'); }
function openHl() { setMode('hl'); const b = SH.openSheet('Highlight'); SH.choices(b, { '#ffe14d': 'Yellow', '#8fff8a': 'Green', '#7fe3ff': 'Blue', '#ff9ad5': 'Pink', '#ffb36b': 'Orange' }, style.hl, v => { style.hl = v; SH.closeSheet(); }); SH.note(b, 'Pick a colour, then drag over the words.'); }
// a mark (tick, cross, dot) drawn as lines, so it works in every PDF font
function addMark(kind) { const s = 14, p = { x: v1.width / 2, y: v1.height / 2 }, P2 = kind === 'tick' ? [0, .55, .35, .9, 1, 0] : kind === 'cross' ? null : null;
  let o; if (kind === 'tick') o = { t: 'ink', p: P2.map((v, i) => (i % 2 ? p.y : p.x) + v * s), c: style.c, sw: 2 };
  else if (kind === 'cross') { o = { t: 'ink', p: [p.x, p.y, p.x + s, p.y + s], c: style.c, sw: 2 }; list().push(o); o = { t: 'ink', p: [p.x + s, p.y, p.x, p.y + s], c: style.c, sw: 2 }; }
  else o = { t: 'ellipse', x: p.x, y: p.y, w: 8, h: 8, c: style.c, sw: 0, fill: style.c };
  list().push(o); sel = o; setModeKeep('select'); SH.commit(); say('Drag it into place.'); }
function addDate() { const d = new Date(), str = d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); addText({ x: v1.width / 2 - 40, y: v1.height / 2 }, safePdf(str)); }

// pictures and signatures
$('#pe-img').addEventListener('change', async () => { const f = $('#pe-img').files[0]; $('#pe-img').value = ''; if (!f) return; if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 25e6) return say('Choose a JPG, PNG or WebP picture under 25 MB.', true);
  let bmp; try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { return say('That picture couldn’t be opened.', true); }
  placeImage(bmp, f.type === 'image/jpeg' ? 'jpg' : 'png', f.type === 'image/webp' ? null : await bytesOf(f)); });
function placeImage(bmp, kind, raw) { const id = 'i' + (++imgSeq); images[id] = { bmp, kind, raw }; const w = Math.min(v1.width * .4, bmp.width), h = w * bmp.height / bmp.width;
  const o = { t: 'img', id, x: v1.width / 2 - w / 2, y: v1.height / 3, w, h }; list().push(o); sel = o; setModeKeep('select'); SH.commit(); say('Drag it into place, and use the round handle to resize it.'); }
function openSign() { const b = SH.openSheet('Signature'), c = el('canvas', 'sigpad', b); c.style.width = '100%'; c.style.height = '160px'; c.style.background = '#fff'; c.style.borderRadius = '10px'; c.style.touchAction = 'none';
  requestAnimationFrame(() => { c.width = c.clientWidth * 2; c.height = c.clientHeight * 2; }); const x = c.getContext('2d'); let last = null, ink = '#0b1f4d';
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); last = at(e, c); }); c.addEventListener('pointermove', e => { if (!last) return; const p = at(e, c); x.strokeStyle = ink; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(last.x, last.y); x.lineTo(p.x, p.y); x.stroke(); last = p; });
  ['pointerup', 'pointercancel'].forEach(t => c.addEventListener(t, () => { last = null; }));
  SH.choices(b, { '#0b1f4d': 'Dark blue', '#111111': 'Black' }, ink, v => { ink = v; });
  const row = el('div', 'row', b); SH.button(row, 'Clear', () => x.clearRect(0, 0, c.width, c.height)); SH.button(row, 'Put it on the page', async () => { const t = trimCanvas(c); if (!t) return say('Draw your signature first.', true); SH.closeSheet(); placeImage(await createImageBitmap(t), 'png', null); }, 'btn sm'); }
function trimCanvas(c) { const { width: W, height: H } = c, d = c.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const o = document.createElement('canvas'); o.width = x1 - x0 + 9; o.height = y1 - y0 + 9; o.getContext('2d').drawImage(c, x0 - 4, y0 - 4, o.width, o.height, 0, 0, o.width, o.height); return o; }

// ── the tool row ──
function tools() { SH.clear(); const T = SH.tool;
  if (!pdf) return;
  if (sel) { T('‹', 'Back', () => { sel = null; tools(); draw(); }, { back: true });
    if (sel.t === 'text') T('✎', 'Text', () => openText(sel)); else if (sel.t === 'edit') T('✎', 'Text', () => openText(sel.tx, false, sel)); else if (sel.t !== 'img') T('🎨', 'Style', () => openStyle(sel));
    T('⧉', 'Copy', () => { const c = JSON.parse(JSON.stringify(sel)); if ('x1' in c) { c.x1 += 12; c.x2 += 12; c.y1 += 12; c.y2 += 12; } else if (c.t === 'ink') c.p = c.p.map(v => v + 12); else { c.x += 12; c.y += 12; } if (c.tx) { c.tx.x += 12; c.tx.y += 12; } list().push(c); sel = c; SH.commit(); draw(); });
    T('⬆', 'To front', () => { const L = list(); L.splice(L.indexOf(sel), 1); L.push(sel); SH.commit(); draw(); });
    T('🗑', 'Delete', () => { const L = list(); L.splice(L.indexOf(sel), 1); sel = null; SH.commit(); tools(); draw(); }); return; }
  T('☝', 'Select', () => setMode('select'), { on: mode === 'select' }); T('✎', 'Edit text', () => setMode('edit'), { on: mode === 'edit' }); T('T', 'Add text', () => setMode('text'), { on: mode === 'text' });
  T('🖍', 'Highlight', openHl, { on: mode === 'hl' }); T('▮', 'White out', () => setMode('white'), { on: mode === 'white' }); T('✏', 'Draw', openDraw, { on: mode === 'draw' });
  T('▭', 'Shapes', openShapes, { on: mode === 'shape' }); T('🖼', 'Picture', null, { for: 'pe-img' }); T('✍', 'Signature', openSign);
  T('✓', 'Tick', () => addMark('tick')); T('✗', 'Cross', () => addMark('cross')); T('📅', 'Date', addDate); }

// ── save ──
const rgbOf = (R, h) => { const v = parseInt(String(h || '#000000').slice(1), 16); return R.rgb((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };
$('#pe-export').addEventListener('click', async () => {
  if (!pdf) return say('Open a PDF first.', true); const btn = $('#pe-export'); btn.disabled = true; say('Saving…');
  try {
    const PL = await loadPdfLib(), doc = await pdfLibLoad(bytes), fonts = {}, emb = {}; let lost = false;
    const font = async t => { const key = { Helvetica: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'], Times: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'], Courier: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'] }[t.f || 'Helvetica'][(t.b ? 1 : 0) + (t.i ? 2 : 0)];
      return fonts[key] || (fonts[key] = await doc.embedFont(PL.StandardFonts[key])); };
    const nums = Object.keys(pages).map(Number).filter(p => pages[p].length);
    for (const pn of nums) {
      const page = doc.getPage(pn - 1), jp = await pdf.doc.getPage(pn), vp = jp.getViewport({ scale: 1 }), rot = vp.rotation || 0, C = (x, y) => vp.convertToPdfPoint(x, y);
      const box = o => { const a = C(o.x, o.y), b = C(o.x + o.w, o.y + o.h); return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(b[0] - a[0]), height: Math.abs(b[1] - a[1]) }; };
      for (const o of pages[pn]) {
        if (o.t === 'white' || o.t === 'edit') page.drawRectangle({ ...box(o), color: rgbOf(PL, o.bg || '#ffffff') });
        if (o.t === 'hl') page.drawRectangle({ ...box(o), color: rgbOf(PL, o.c), opacity: .45, blendMode: PL.BlendMode.Multiply });
        if (o.t === 'rect') page.drawRectangle({ ...box(o), color: o.fill ? rgbOf(PL, o.fill) : undefined, borderColor: o.sw ? rgbOf(PL, o.c) : undefined, borderWidth: o.sw || 0 });
        if (o.t === 'ellipse') { const b = box(o); page.drawEllipse({ x: b.x + b.width / 2, y: b.y + b.height / 2, xScale: b.width / 2, yScale: b.height / 2, color: o.fill ? rgbOf(PL, o.fill) : undefined, borderColor: o.sw ? rgbOf(PL, o.c) : undefined, borderWidth: o.sw || 0 }); }
        const seg = (x1, y1, x2, y2, c, sw) => { const a = C(x1, y1), b = C(x2, y2); page.drawLine({ start: { x: a[0], y: a[1] }, end: { x: b[0], y: b[1] }, thickness: sw, color: rgbOf(PL, c), lineCap: PL.LineCapStyle.Round }); };
        if (o.t === 'line' || o.t === 'arrow') { seg(o.x1, o.y1, o.x2, o.y2, o.c, o.sw); if (o.t === 'arrow') arrowHead(o).forEach(([a, b]) => seg(o.x2, o.y2, a, b, o.c, o.sw)); }
        if (o.t === 'ink') { if (o.p.length === 2) seg(o.p[0], o.p[1], o.p[0] + .2, o.p[1], o.c, o.sw); for (let i = 2; i < o.p.length; i += 2) seg(o.p[i - 2], o.p[i - 1], o.p[i], o.p[i + 1], o.c, o.sw); }
        if (o.t === 'img') { const im = images[o.id]; if (!im) continue; if (!emb[o.id]) { let raw = im.raw, kind = im.kind; if (!raw) { const c = document.createElement('canvas'); c.width = im.bmp.width; c.height = im.bmp.height; c.getContext('2d').drawImage(im.bmp, 0, 0); raw = new Uint8Array(await (await canvasBlob(c, 'image/png')).arrayBuffer()); kind = 'png'; } emb[o.id] = kind === 'jpg' ? await doc.embedJpg(raw) : await doc.embedPng(raw); }
          const b = box(o); page.drawImage(emb[o.id], { ...b, rotate: PL.degrees(0) }); }
        if (o.t === 'text' || o.t === 'edit') { const t = o.t === 'edit' ? o.tx : o, f = await font(t);
          for (const [i, l] of lines(t).entries()) { const clean = safePdf(l); if (clean !== l) lost = true; if (!clean.trim()) continue; const a = C(t.x, t.y + t.s * .82 + i * t.s * 1.2);
            page.drawText(clean, { x: a[0], y: a[1], size: t.s, font: f, color: rgbOf(PL, t.c), rotate: PL.degrees(rot) }); } }
      }
      progress(nums.indexOf(pn) / Math.max(1, nums.length));
    }
    const out = await doc.save({ useObjectStreams: true }), blob = new Blob([out], { type: 'application/pdf' });
    const covered = nums.some(pn => pages[pn].some(o => o.t === 'white' || o.t === 'edit'));
    showResult(blob, outName(file.name, 'edited', 'pdf'), 'Your PDF is ready', fmtSize(blob.size) + (nums.length ? ' · changes on ' + nums.length + (nums.length === 1 ? ' page' : ' pages') : ' · nothing was changed') +
      (covered ? '. Covered words are hidden but can still be copied out of the file; to remove them for good, run it through “Flatten PDF”.' : ''));
    say(lost ? 'Some characters aren’t in the PDF’s standard fonts and became “?”.' : '');
  } catch (e) { say(e.message || 'The PDF couldn’t be saved.', true); }
  btn.disabled = false;
});
document.addEventListener('keydown', e => { if (!sel || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'Delete' || e.key === 'Backspace') { const L = list(); L.splice(L.indexOf(sel), 1); sel = null; SH.commit(); tools(); draw(); } });
setMode('select');
