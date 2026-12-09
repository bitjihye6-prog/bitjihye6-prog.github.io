/* Photo editor: layers, adjustments (light, colour, curves), 70 filters, crop and turn, brush and eraser, clone stamp,
   spot fix and object eraser, selections (box, oval, lasso, magic wand), text, blend modes, and export. Everything runs
   on canvases in this tab; pictures are never uploaded. Typed text is only drawn on canvases. */
import { $, el, download, canvasBlob, fmtSize } from './common.js';
import { makeShell, sayer, at } from './shell.js';
import { FILTERS, FILTER_GROUPS, FONTS, loadFont, cssFilter, extras, finish } from './ve/render.js';

const say = sayer(), cv = $('#ph-cv'), vx = cv.getContext('2d'), stage = $('#ph-stage'), hint = $('#ph-hint');
const MAXPX = 16e6, BLENDS = { 'source-over': 'Normal', multiply: 'Multiply', screen: 'Screen', overlay: 'Overlay', 'soft-light': 'Soft light', 'hard-light': 'Hard light', darken: 'Darken', lighten: 'Lighten', 'color-dodge': 'Dodge', 'color-burn': 'Burn', difference: 'Difference', hue: 'Hue', saturation: 'Saturation', color: 'Colour', luminosity: 'Brightness' };
const ADJ0 = { exp: 0, br: 0, ct: 0, hi: 0, sh: 0, wh: 0, bk: 0, sa: 0, vib: 0, hu: 0, wa: 0, ti: 0, fd: 0, vi: 0, gr: 0, sharp: 0, bl: 0 };
let D = null, sel = null, mode = 'move', zoom = 1, pan = { x: 0, y: 0 }, view = { k: 1, ox: 0, oy: 0 }, mask = null, tmpSel = null, cropR = null, cloneSrc = null, dirtyAll = true;
const brush = { size: 40, hard: .7, op: 1, c: '#ff6a88' };
let seq = 0; const nid = () => 'L' + (++seq);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const cx = c => c.getContext('2d', { willReadFrequently: true });
const SH = makeShell('ph', { onChange: () => { if (sel) sel.dirty = true; render(); }, history: false });

// ── history: whole-document snapshots (pixels copied), up to 15 steps ──
const U = [], R = [];
function snap() { return { W: D.W, H: D.H, sel: sel && sel.id, layers: D.layers.map(l => ({ ...l, c: l.c ? copy(l.c) : null, cache: null, adj: { ...l.adj }, curve: l.curve && JSON.parse(JSON.stringify(l.curve)), text: l.text && { ...l.text } })) }; }
function copy(c) { const d = mk(c.width, c.height); d.getContext('2d').drawImage(c, 0, 0); return d; }
function commit() { if (!D) return; U.push(last); if (U.length > 15) U.shift(); R.length = 0; last = snap(); updH(); }
let last = null;
function restore(s) { D = { W: s.W, H: s.H, layers: s.layers.map(l => ({ ...l, c: l.c ? copy(l.c) : null, dirty: true })) }; sel = D.layers.find(l => l.id === s.sel) || D.layers[D.layers.length - 1]; mask = null; fitView(); tools(); render(); }
function updH() { $('#ph-undo').disabled = !U.length; $('#ph-redo').disabled = !R.length; }
$('#ph-undo').addEventListener('click', () => { if (!U.length) return; R.push(last); last = U.pop(); restore(last); updH(); });
$('#ph-redo').addEventListener('click', () => { if (!R.length) return; U.push(last); last = R.pop(); restore(last); updH(); });
document.addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); $('#ph-undo').click(); } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) { e.preventDefault(); $('#ph-redo').click(); } });

// ── opening ──
function newDoc(W, H, fill) { D = { W, H, layers: [] }; const l = pixelLayer('Background', W, H); if (fill) { const x = l.c.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, W, H); } D.layers.push(l); sel = l; U.length = R.length = 0; last = snap(); updH(); $('#ph-open').hidden = true; $('#ph').hidden = false; fitView(); setMode('move'); }
function pixelLayer(name, w, h) { return { id: nid(), name, kind: 'pixel', c: mk(w, h), x: 0, y: 0, s: 1, rot: 0, op: 1, blend: 'source-over', vis: true, filter: 'none', fstr: 1, adj: { ...ADJ0 }, curve: null, dirty: true }; }
async function loadImg(f) { if (!/^image\//.test(f.type)) { say('That isn’t a picture.', true); return null; } if (f.size > 60e6) { say('That picture is over 60 MB.', true); return null; }
  try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { say('That picture couldn’t be opened. Your browser may not support this format.', true); return null; } }
function fitIn(w, h) { const k = Math.min(1, Math.sqrt(MAXPX / (w * h))); return [Math.round(w * k), Math.round(h * k)]; }
async function openFile(f) { const b = await loadImg(f); if (!b) return; const [W, H] = fitIn(b.width, b.height); newDoc(W, H); D.layers[0].name = 'Photo'; D.layers[0].c.getContext('2d').drawImage(b, 0, 0, W, H); last = snap(); render(); if (W < b.width) say('Big picture: working at ' + W + ' × ' + H + '.'); }
$('#ph-file').addEventListener('change', async () => { const f = $('#ph-file').files[0]; $('#ph-file').value = ''; if (f) openFile(f); });
const dropz = $('#ph-drop'); dropz.addEventListener('dragover', e => { e.preventDefault(); }); dropz.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) openFile(f); });
document.querySelectorAll('[data-blank]').forEach(b => b.addEventListener('click', () => { const [w, h] = b.dataset.blank.split('x').map(Number); newDoc(w, h, '#ffffff'); render(); }));
$('#ph-add').addEventListener('change', async () => { const f = $('#ph-add').files[0]; $('#ph-add').value = ''; if (!f || !D) return; const b = await loadImg(f); if (!b) return;
  const k = Math.min(1, D.W * .8 / b.width, D.H * .8 / b.height), l = pixelLayer('Picture', b.width * k, b.height * k); l.c.getContext('2d').drawImage(b, 0, 0, l.c.width, l.c.height); l.x = (D.W - l.c.width) / 2; l.y = (D.H - l.c.height) / 2;
  D.layers.push(l); sel = l; setMode('move'); commit(); render(); });

// ── view ──
function fitView() { if (!D) return; const r = stage.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
  const k = Math.min((cv.width - 24 * d) / D.W, (cv.height - 24 * d) / D.H) * zoom; view = { k, ox: (cv.width - D.W * k) / 2 + pan.x * d, oy: (cv.height - D.H * k) / 2 + pan.y * d, d }; }
addEventListener('resize', () => { fitView(); render(); });
$('#ph-zi').addEventListener('click', () => { zoom = Math.min(16, zoom * 1.4); fitView(); render(); }); $('#ph-zo').addEventListener('click', () => { zoom = Math.max(.25, zoom / 1.4); if (zoom <= 1) pan = { x: 0, y: 0 }; fitView(); render(); });
$('#ph-fit').addEventListener('click', () => { zoom = 1; pan = { x: 0, y: 0 }; fitView(); render(); });
const toDoc = p => ({ x: (p.x - view.ox) / view.k, y: (p.y - view.oy) / view.k });

// ── a layer, finished: curves, light, colour, filter, texture ──
function textCanvas(l) { const t = l.text, x0 = mk(4, 4).getContext('2d'), fam = `"${t.font}", Inter, system-ui, sans-serif`; x0.font = `${t.bold ? 800 : 500} ${t.size}px ${fam}`; const lines = String(t.str || ' ').split('\n');
  const w = Math.max(...lines.map(s => x0.measureText(s).width)) + t.size * .6 + (t.sw || 0) * 2, h = lines.length * t.size * 1.2 + t.size * .4 + (t.sw || 0) * 2, c = mk(w, h), x = c.getContext('2d');
  x.font = x0.font; x.textBaseline = 'top'; x.textAlign = t.align || 'center'; const ax = t.align === 'left' ? t.size * .3 + (t.sw || 0) : t.align === 'right' ? w - t.size * .3 - (t.sw || 0) : w / 2;
  if (t.shadow) { x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = t.size * .25; x.shadowOffsetY = t.size * .06; }
  lines.forEach((s, i) => { const yy = t.size * .2 + (t.sw || 0) + i * t.size * 1.2; if (t.sw) { x.lineWidth = t.sw * 2; x.lineJoin = 'round'; x.strokeStyle = t.stroke || '#000'; x.strokeText(s, ax, yy); } x.fillStyle = t.color; x.fillText(s, ax, yy); }); return c; }
function lut(l) { const a = l.adj, C = l.curve, ex = Math.pow(2, a.exp / 50), out = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)], any = a.exp || a.hi || a.sh || a.wh || a.bk || C;
  if (!any) return null; const m = C ? curveLut(C.m) : null, ch = C ? [curveLut(C.r), curveLut(C.g), curveLut(C.b)] : null;
  for (let i = 0; i < 256; i++) { let v = i / 255; v = Math.min(1, v * ex); const s = 1 - Math.min(1, v * 2), h = Math.max(0, v * 2 - 1);
    v += a.sh / 100 * .35 * s * (1 - v) + a.hi / 100 * .35 * h * (a.hi < 0 ? v : 1 - v); v = a.bk / 100 * .15 * (1 - v) * (1 - v) + v; v = v + a.wh / 100 * .15 * v * v; v = Math.max(0, Math.min(1, v));
    for (let k = 0; k < 3; k++) { let o = m ? m[Math.round(v * 255)] / 255 : v; if (ch) o = ch[k][Math.round(o * 255)] / 255; out[k][i] = Math.round(o * 255); } } return out; }
function render1(l) { // the layer's look, cached until it changes
  if (!l.dirty && l.cache) return l.cache; const src = l.kind === 'text' ? textCanvas(l) : l.c; l.srcW = src.width; l.srcH = src.height;
  const c = l.cache && l.cache.width === src.width && l.cache.height === src.height ? l.cache : mk(src.width, src.height), x = c.getContext('2d', { willReadFrequently: true });
  x.clearRect(0, 0, c.width, c.height); const css = cssFilter({ filter: l.filter, fstr: l.fstr, adj: { br: l.adj.br, ct: l.adj.ct, sa: l.adj.sa + l.adj.vib * .6, hu: l.adj.hu, bl: l.adj.bl } }); x.filter = css; x.drawImage(src, 0, 0); x.filter = 'none';
  const L = lut(l); if (L || l.adj.sharp) { const im = x.getImageData(0, 0, c.width, c.height), d = im.data; if (L) for (let i = 0; i < d.length; i += 4) { d[i] = L[0][d[i]]; d[i + 1] = L[1][d[i + 1]]; d[i + 2] = L[2][d[i + 2]]; } if (l.adj.sharp) sharpen(im, l.adj.sharp / 100); x.putImageData(im, 0, 0); }
  const e = extras({ filter: l.filter, fstr: l.fstr, adj: l.adj }); if (e.wa || e.ti || e.vi || e.gr || e.fd || e.teal || e.glow || e.ca || e.mk) finish(x, c.width, c.height, e, 1);
  l.cache = c; l.dirty = false; return c; }
function sharpen(im, k) { const { width: w, height: h, data: d } = im, s = new Uint8ClampedArray(d); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4; for (let c = 0; c < 3; c++) { const v = s[i + c] * 5 - s[i - 4 + c] - s[i + 4 + c] - s[i - w * 4 + c] - s[i + w * 4 + c]; d[i + c] = s[i + c] + (v - s[i + c]) * k; } } }
function drawLayer(x, l) { const c = render1(l); x.save(); x.globalAlpha = l.op; x.globalCompositeOperation = l.blend; x.translate(l.x + c.width * l.s / 2, l.y + c.height * l.s / 2); x.rotate(l.rot * Math.PI / 180); x.scale(l.s, l.s); x.drawImage(c, -c.width / 2, -c.height / 2); x.restore(); }
let comp = null;
function composite(target) { const c = target || (comp && comp.width === D.W && comp.height === D.H ? comp : (comp = mk(D.W, D.H))), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); D.layers.forEach(l => { if (l.vis) drawLayer(x, l); }); return c; }
let raf = 0; function render() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintView(); }); }
function paintView() { if (!D) return; const c = composite(); vx.setTransform(1, 0, 0, 1, 0, 0); vx.fillStyle = '#0a1118'; vx.fillRect(0, 0, cv.width, cv.height);
  const { k, ox, oy } = view; vx.save(); vx.translate(ox, oy); vx.scale(k, k); // checkerboard for see-through areas
  vx.fillStyle = checker(); vx.fillRect(0, 0, D.W, D.H); vx.imageSmoothingQuality = 'high'; vx.drawImage(c, 0, 0); vx.restore();
  vx.save(); vx.translate(ox, oy); vx.scale(k, k); const lw = 1.5 / k * view.d;
  if (mask) { vx.globalAlpha = .35; vx.drawImage(maskTint(), 0, 0); vx.globalAlpha = 1; }
  if (tmpSel) drawSelShape(tmpSel, lw);
  if (sel && mode === 'move' && sel.cache) { const w = sel.cache.width * sel.s, h = sel.cache.height * sel.s; vx.translate(sel.x + w / 2, sel.y + h / 2); vx.rotate(sel.rot * Math.PI / 180); vx.strokeStyle = '#2ec4b6'; vx.lineWidth = lw; vx.setLineDash([6 / k, 4 / k]); vx.strokeRect(-w / 2, -h / 2, w, h); vx.setLineDash([]); vx.fillStyle = '#2ec4b6'; vx.beginPath(); vx.arc(w / 2, h / 2, 9 / k * view.d, 0, 7); vx.fill(); }
  vx.restore();
  if (cropR) { vx.save(); vx.translate(ox, oy); vx.scale(k, k); vx.fillStyle = 'rgba(0,0,0,.55)'; vx.beginPath(); vx.rect(0, 0, D.W, D.H); vx.rect(cropR.x, cropR.y + cropR.h, cropR.w, -cropR.h); vx.fill('evenodd'); vx.strokeStyle = '#fff'; vx.lineWidth = lw * 1.4; vx.strokeRect(cropR.x, cropR.y, cropR.w, cropR.h); vx.globalAlpha = .4; for (let i = 1; i < 3; i++) { vx.beginPath(); vx.moveTo(cropR.x + cropR.w * i / 3, cropR.y); vx.lineTo(cropR.x + cropR.w * i / 3, cropR.y + cropR.h); vx.moveTo(cropR.x, cropR.y + cropR.h * i / 3); vx.lineTo(cropR.x + cropR.w, cropR.y + cropR.h * i / 3); vx.stroke(); } vx.globalAlpha = 1; vx.fillStyle = '#fff'; vx.beginPath(); vx.arc(cropR.x + cropR.w, cropR.y + cropR.h, 10 / k * view.d, 0, 7); vx.fill(); vx.restore(); }
  if (cursor && /brush|erase|clone|heal|remove/.test(mode)) { vx.strokeStyle = 'rgba(255,255,255,.8)'; vx.lineWidth = 1.5; vx.beginPath(); vx.arc(cursor.x, cursor.y, brush.size / 2 * k, 0, 7); vx.stroke(); }
  if (cloneSrc && mode === 'clone') { const p = { x: ox + cloneSrc.x * k, y: oy + cloneSrc.y * k }; vx.strokeStyle = '#ffe14d'; vx.lineWidth = 2; vx.beginPath(); vx.moveTo(p.x - 10, p.y); vx.lineTo(p.x + 10, p.y); vx.moveTo(p.x, p.y - 10); vx.lineTo(p.x, p.y + 10); vx.stroke(); }
}
let chk = null; function checker() { if (chk) return chk; const c = mk(16, 16), x = c.getContext('2d'); x.fillStyle = '#d9dde3'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#b7bec8'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); chk = vx.createPattern(c, 'repeat'); return chk; }
let tint = null; function maskTint() { if (tint && tint.v === mask.v) return tint.c; const c = mk(D.W, D.H), x = c.getContext('2d'); x.fillStyle = '#2e8cff'; x.fillRect(0, 0, D.W, D.H); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0); tint = { c, v: mask.v }; return c; }
function drawSelShape(s, lw) { vx.strokeStyle = '#fff'; vx.lineWidth = lw; vx.setLineDash([5 * lw, 4 * lw]); vx.beginPath(); pathOf(vx, s); vx.stroke(); vx.setLineDash([]); }
function pathOf(x, s) { if (s.t === 'rect') x.rect(s.x, s.y, s.w, s.h); else if (s.t === 'oval') x.ellipse(s.x + s.w / 2, s.y + s.h / 2, Math.abs(s.w / 2), Math.abs(s.h / 2), 0, 0, 7); else { x.moveTo(s.p[0], s.p[1]); for (let i = 2; i < s.p.length; i += 2) x.lineTo(s.p[i], s.p[i + 1]); x.closePath(); } }

// ── modes and pointer ──
const HINT = { move: 'Drag the layer to move it; use the round handle to resize. Two fingers or the − + buttons to zoom.', brush: 'Paint on the picture.', erase: 'Rub out parts of this layer.', clone: 'Tap “Set source” then tap where to copy from; then paint where it goes.', heal: 'Brush over a spot or blemish; it blends away when you let go.', remove: 'Brush over the thing to remove; it’s filled in from around it when you let go.', rect: 'Drag to select a box.', oval: 'Drag to select an oval.', lasso: 'Draw around what you want to select.', wand: 'Tap an area to select everything of a similar colour.', crop: 'Drag the corners, or drag inside to move, then tap Apply.', pan: 'Drag to move around.' };
function setMode(m) { mode = m; hint.textContent = HINT[m] || ''; if (m !== 'crop') cropR = null; tools(); render(); }
let cursor = null, dragS = null; const pts = new Map(); let pinch0 = null;
cv.addEventListener('pointerdown', e => { if (!D) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); if (pts.size === 2) { dragS = null; const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: zoom, cx: (a.clientX + b.clientX) / 2, cy: (a.clientY + b.clientY) / 2, px: pan.x, py: pan.y }; return; }
  const p = at(e, cv), q = toDoc(p); cursor = p; startDrag(q, e); });
cv.addEventListener('pointermove', e => { if (!D) return; if (pts.has(e.pointerId)) pts.set(e.pointerId, e); const p = at(e, cv); cursor = p;
  if (pinch0 && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom = Math.max(.25, Math.min(16, pinch0.z * d / pinch0.d)); pan = { x: pinch0.px + ((a.clientX + b.clientX) / 2 - pinch0.cx), y: pinch0.py + ((a.clientY + b.clientY) / 2 - pinch0.cy) }; fitView(); render(); return; }
  if (dragS) moveDrag(toDoc(p), e); else if (/brush|erase|clone|heal|remove/.test(mode)) render(); });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; if (dragS) endDrag(); }));
cv.addEventListener('pointerleave', () => { cursor = null; render(); });
cv.addEventListener('wheel', e => { if (!D) return; e.preventDefault(); zoom = Math.max(.25, Math.min(16, zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); fitView(); render(); }, { passive: false });

function layerAt(q) { for (let i = D.layers.length - 1; i >= 0; i--) { const l = D.layers[i]; if (!l.vis) continue; const c = render1(l), w = c.width * l.s, h = c.height * l.s, cxp = l.x + w / 2, cyp = l.y + h / 2, a = -l.rot * Math.PI / 180, dx = q.x - cxp, dy = q.y - cyp, rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
  if (Math.abs(rx) <= w / 2 && Math.abs(ry) <= h / 2) { if (l.kind === 'text') return l; const lx = Math.floor((rx + w / 2) / l.s), ly = Math.floor((ry + h / 2) / l.s); try { if (cx(l.c).getImageData(lx, ly, 1, 1).data[3] > 10) return l; } catch (e) { return l; } } } return null; }
// layer pixel coordinates of a document point (undoes move, size and turn)
function toLayer(l, q) { const w = l.srcW * l.s, h = l.srcH * l.s, cxp = l.x + w / 2, cyp = l.y + h / 2, a = -l.rot * Math.PI / 180, dx = q.x - cxp, dy = q.y - cyp; return { x: (dx * Math.cos(a) - dy * Math.sin(a) + w / 2) / l.s, y: (dx * Math.sin(a) + dy * Math.cos(a) + h / 2) / l.s }; }
function paintable() { if (sel && sel.kind === 'pixel') return sel; const l = pixelLayer('Paint', D.W, D.H); D.layers.push(l); sel = l; tools(); return l; }

function startDrag(q, e) {
  if (mode === 'move') { const w = sel && sel.cache ? sel.cache.width * sel.s : 0, h = sel && sel.cache ? sel.cache.height * sel.s : 0;
    if (sel && Math.hypot(q.x - (sel.x + w / 2 + (w / 2) * Math.cos(sel.rot * Math.PI / 180) - (h / 2) * Math.sin(sel.rot * Math.PI / 180)), q.y - (sel.y + h / 2 + (w / 2) * Math.sin(sel.rot * Math.PI / 180) + (h / 2) * Math.cos(sel.rot * Math.PI / 180))) < 22 / view.k * view.d) { dragS = { t: 'size', q0: q, s0: sel.s, x0: sel.x, y0: sel.y, w: w / sel.s, h: h / sel.s }; return; }
    const l = layerAt(q); if (l && l !== sel) { sel = l; tools(); } if (sel && l === sel) { dragS = { t: 'move', q0: q, x0: sel.x, y0: sel.y }; } else dragS = { t: 'pan', p0: { x: e.clientX, y: e.clientY }, pan0: { ...pan } }; render(); return; }
  if (mode === 'pan') { dragS = { t: 'pan', p0: { x: e.clientX, y: e.clientY }, pan0: { ...pan } }; return; }
  if (mode === 'crop') { const r = cropR; if (r && Math.hypot(q.x - (r.x + r.w), q.y - (r.y + r.h)) < 30 / view.k * view.d) dragS = { t: 'csize' }; else if (r && q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.h) dragS = { t: 'cmove', q0: q, r0: { ...r } }; else { cropR = { x: q.x, y: q.y, w: 1, h: 1 }; dragS = { t: 'csize' }; } return; }
  if (mode === 'rect' || mode === 'oval') { tmpSel = { t: mode, x: q.x, y: q.y, w: 0, h: 0 }; dragS = { t: 'sel', q0: q }; return; }
  if (mode === 'lasso') { tmpSel = { t: 'lasso', p: [q.x, q.y] }; dragS = { t: 'sel' }; return; }
  if (mode === 'wand') { wand(q); return; }
  if (mode === 'clone' && cloneSetting) { cloneSrc = q; cloneSetting = false; say('Source set. Now paint where the copy goes.'); tools(); render(); return; }
  if (mode === 'clone' && !cloneSrc) { say('Tap “Set source” first.', true); return; }
  if (/brush|erase|clone/.test(mode)) { const l = paintable(); const lp = toLayer(l, q); dragS = { t: 'paint', l, last: lp, off: mode === 'clone' ? { x: cloneSrc.x - q.x, y: cloneSrc.y - q.y } : null, snapC: mode === 'clone' ? copy(composite(mk(D.W, D.H))) : null, q0: q }; dab(dragS, lp, q); return; }
  if (mode === 'heal' || mode === 'remove') { const m = mk(D.W, D.H); dragS = { t: 'mask', m, last: q }; stamp(m, q, q); render(); }
}
function moveDrag(q, e) { const d = dragS;
  if (d.t === 'pan') { pan = { x: d.pan0.x + e.clientX - d.p0.x, y: d.pan0.y + e.clientY - d.p0.y }; fitView(); render(); return; }
  if (d.t === 'move') { sel.x = d.x0 + q.x - d.q0.x; sel.y = d.y0 + q.y - d.q0.y; d.moved = true; render(); return; }
  if (d.t === 'size') { sel.s = Math.max(.02, Math.hypot(q.x - d.x0, q.y - d.y0) / Math.hypot(d.w * d.s0, d.h * d.s0) * d.s0); d.moved = true; render(); return; }
  if (d.t === 'csize') { cropR.w = Math.max(8, q.x - cropR.x); cropR.h = Math.max(8, q.y - cropR.y); if (cropRatio) cropR.h = cropR.w / cropRatio; clampCrop(); render(); return; }
  if (d.t === 'cmove') { cropR.x = d.r0.x + q.x - d.q0.x; cropR.y = d.r0.y + q.y - d.q0.y; clampCrop(); render(); return; }
  if (d.t === 'sel') { if (tmpSel.t === 'lasso') tmpSel.p.push(q.x, q.y); else { tmpSel.w = q.x - d.q0.x; tmpSel.h = q.y - d.q0.y; } render(); return; }
  if (d.t === 'paint') { const lp = toLayer(d.l, q); dab(d, lp, q); d.last = lp; return; }
  if (d.t === 'mask') { stamp(d.m, d.last, q); d.last = q; maskPreview = d.m; render(); }
}
let maskPreview = null;
function endDrag() { const d = dragS; dragS = null;
  if ((d.t === 'move' || d.t === 'size') && d.moved) commit();
  if (d.t === 'sel') { const m = mk(D.W, D.H), x = m.getContext('2d'); x.fillStyle = '#000'; x.beginPath(); pathOf(x, tmpSel); x.fill(); setMask(m, selOp); tmpSel = null; tools(); }
  if (d.t === 'paint') { d.l.dirty = true; commit(); }
  if (d.t === 'mask') { maskPreview = null; fillIn(d.m, mode === 'heal'); }
  render(); }
function clampCrop() { cropR.x = Math.max(0, Math.min(D.W - cropR.w, cropR.x)); cropR.y = Math.max(0, Math.min(D.H - cropR.h, cropR.y)); cropR.w = Math.min(cropR.w, D.W - cropR.x); cropR.h = Math.min(cropR.h, D.H - cropR.y); }

// brush dabs along the line from the last point
function dab(d, a, q) { const l = d.l, x = l.c.getContext('2d'), b = d.last, sz = brush.size / l.s, step = Math.max(1, sz * .15), n = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / step));
  for (let i = 1; i <= n; i++) { const p = { x: b.x + (a.x - b.x) * i / n, y: b.y + (a.y - b.y) * i / n }; x.save();
    const g = x.createRadialGradient(p.x, p.y, sz / 2 * brush.hard, p.x, p.y, sz / 2);
    if (mode === 'erase') { x.globalCompositeOperation = 'destination-out'; g.addColorStop(0, 'rgba(0,0,0,' + brush.op + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, sz / 2, 0, 7); x.fill(); }
    else if (mode === 'clone') { x.beginPath(); x.arc(p.x, p.y, sz / 2, 0, 7); x.clip(); x.globalAlpha = brush.op; x.translate(-l.x / l.s, -l.y / l.s); x.scale(1 / l.s, 1 / l.s); x.drawImage(d.snapC, -d.off.x, -d.off.y); }
    else { const c = brush.c, r = parseInt(c.slice(1, 3), 16), gg = parseInt(c.slice(3, 5), 16), bb = parseInt(c.slice(5, 7), 16); g.addColorStop(0, `rgba(${r},${gg},${bb},${brush.op})`); g.addColorStop(1, `rgba(${r},${gg},${bb},0)`); x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, sz / 2, 0, 7); x.fill(); }
    x.restore(); }
  d.last = a; l.dirty = true; render(); }
function stamp(m, a, b) { const x = m.getContext('2d'); x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineWidth = brush.size; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x + .01, b.y); x.stroke(); m.v = (m.v || 0) + 1; }

// fill a brushed area from what is around it (spot fix and object eraser), on the selected picture layer
function fillIn(m, soft) { const l = sel && sel.kind === 'pixel' ? sel : D.layers.find(x => x.kind === 'pixel'); if (!l) return; say('Filling in…');
  const md = m.getContext('2d').getImageData(0, 0, D.W, D.H).data; let x0 = D.W, y0 = D.H, x1 = 0, y1 = 0; for (let y = 0; y < D.H; y++) for (let x = 0; x < D.W; x++) if (md[(y * D.W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return say(''); const pad = Math.round(brush.size * 1.5); x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(D.W - 1, x1 + pad); y1 = Math.min(D.H - 1, y1 + pad);
  // work in the layer's own pixels (layers that were moved, sized or turned are handled by mapping the box)
  const a = toLayer(l, { x: x0, y: y0 }), bpt = toLayer(l, { x: x1, y: y1 }), lx0 = Math.max(0, Math.floor(Math.min(a.x, bpt.x))), ly0 = Math.max(0, Math.floor(Math.min(a.y, bpt.y))), lx1 = Math.min(l.c.width, Math.ceil(Math.max(a.x, bpt.x))), ly1 = Math.min(l.c.height, Math.ceil(Math.max(a.y, bpt.y))), w = lx1 - lx0, h = ly1 - ly0;
  if (w < 2 || h < 2) return say(''); const lc = cx(l.c), im = lc.getImageData(lx0, ly0, w, h), d = im.data, hole = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = Math.round(l.x + (lx0 + x) * l.s), py = Math.round(l.y + (ly0 + y) * l.s); if (px >= 0 && py >= 0 && px < D.W && py < D.H && md[(py * D.W + px) * 4 + 3] > 20) hole[y * w + x] = 1; }
  inpaint(d, hole, w, h, soft); lc.putImageData(im, lx0, ly0); l.dirty = true; commit(); render(); say(''); }
// multi-scale fill: shrink, fill the hole by averaging its edge inward, grow back, then copy fine texture from beside the hole
function inpaint(d, hole, w, h) {
  const levels = []; let cur = { d: new Float32Array(d.length), hole: Uint8Array.from(hole), w, h }; for (let i = 0; i < d.length; i++) cur.d[i] = d[i];
  while (cur.w > 24 && cur.h > 24 && levels.length < 6) { levels.push(cur); const nw = cur.w >> 1, nh = cur.h >> 1, nd = new Float32Array(nw * nh * 4), nhl = new Uint8Array(nw * nh);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { let s = [0, 0, 0, 0], c = 0, any = 0; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const j = (y * 2 + dy) * cur.w + x * 2 + dx; if (cur.hole[j]) { any = 1; continue; } for (let k = 0; k < 4; k++) s[k] += cur.d[j * 4 + k]; c++; }
      if (c) for (let k = 0; k < 4; k++) nd[(y * nw + x) * 4 + k] = s[k] / c; nhl[y * nw + x] = c === 0 ? 1 : 0; void any; }
    cur = { d: nd, hole: nhl, w: nw, h: nh }; }
  diffuse(cur, 400);
  for (let li = levels.length - 1; li >= 0; li--) { const up = levels[li]; for (let y = 0; y < up.h; y++) for (let x = 0; x < up.w; x++) { const j = y * up.w + x; if (!up.hole[j]) continue; const sx = Math.min(cur.w - 1, x >> 1), sy = Math.min(cur.h - 1, y >> 1); for (let k = 0; k < 4; k++) up.d[j * 4 + k] = cur.d[(sy * cur.w + sx) * 4 + k]; }
    diffuse(up, 6, true); cur = up; }
  // a little grain so the filled area isn't flat
  for (let i = 0; i < w * h; i++) if (hole[i]) { const n = (Math.random() - .5) * 6; for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.max(0, Math.min(255, cur.d[i * 4 + k] + n)); d[i * 4 + 3] = cur.d[i * 4 + 3]; }
}
function diffuse(L, iters, keep) { const { d, hole, w, h } = L, known = Uint8Array.from(hole, v => v ? 0 : 1);
  for (let it = 0; it < iters; it++) { let changed = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; if (!hole[j]) continue; let s0 = 0, s1 = 0, s2 = 0, s3 = 0, c = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const q = yy * w + xx; if (!known[q] && !keep) continue; s0 += d[q * 4]; s1 += d[q * 4 + 1]; s2 += d[q * 4 + 2]; s3 += d[q * 4 + 3]; c++; }
      if (c) { d[j * 4] = s0 / c; d[j * 4 + 1] = s1 / c; d[j * 4 + 2] = s2 / c; d[j * 4 + 3] = s3 / c; if (!known[j]) { known[j] = 1; changed++; } } }
    if (!changed && !keep && it > 2) break; } }

// ── selections ──
let selOp = 'new';
function setMask(m, op) { if (!mask || op === 'new') { mask = m; } else { const x = mask.getContext('2d'); x.globalCompositeOperation = op === 'add' ? 'source-over' : 'destination-out'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over'; } mask.v = (mask.v || 0) + 1; render(); }
function wand(q) { const c = composite(mk(D.W, D.H)), id = cx(c).getImageData(0, 0, D.W, D.H).data, x0 = Math.floor(q.x), y0 = Math.floor(q.y); if (x0 < 0 || y0 < 0 || x0 >= D.W || y0 >= D.H) return;
  const i0 = (y0 * D.W + x0) * 4, ref = [id[i0], id[i0 + 1], id[i0 + 2], id[i0 + 3]], tol = wandTol * 2.55, m = mk(D.W, D.H), mx = m.getContext('2d'), md = mx.createImageData(D.W, D.H), seen = new Uint8Array(D.W * D.H), st = [y0 * D.W + x0];
  while (st.length) { const j = st.pop(); if (seen[j]) continue; seen[j] = 1; const i = j * 4; if (Math.abs(id[i] - ref[0]) + Math.abs(id[i + 1] - ref[1]) + Math.abs(id[i + 2] - ref[2]) + Math.abs(id[i + 3] - ref[3]) > tol * 3) continue; md.data[i + 3] = 255; const x = j % D.W, y = (j / D.W) | 0;
    if (x > 0) st.push(j - 1); if (x < D.W - 1) st.push(j + 1); if (y > 0) st.push(j - D.W); if (y < D.H - 1) st.push(j + D.W); }
  mx.putImageData(md, 0, 0); setMask(m, selOp); tools(); }
let wandTol = 18;
function selApply(what) { if (!mask) return; const l = sel && sel.kind === 'pixel' ? sel : [...D.layers].reverse().find(x => x.kind === 'pixel' && x.vis) || null;
  if (what === 'none') { mask = null; tools(); render(); return; }
  if (what === 'invert') { const m = mk(D.W, D.H), x = m.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, D.W, D.H); x.globalCompositeOperation = 'destination-out'; x.drawImage(mask, 0, 0); mask = m; mask.v = 1; render(); return; }
  if (what === 'feather') { const m = mk(D.W, D.H), x = m.getContext('2d'); x.filter = 'blur(' + Math.max(2, Math.round(Math.min(D.W, D.H) / 150)) + 'px)'; x.drawImage(mask, 0, 0); mask = m; mask.v = 1; render(); return; }
  if (what === 'all') { const m = mk(D.W, D.H), x = m.getContext('2d'); x.fillRect(0, 0, D.W, D.H); mask = m; mask.v = 1; tools(); render(); return; }
  if (!l) return say('Pick a picture layer first (Layers).', true);
  const lm = maskFor(l);
  if (what === 'delete') { const x = l.c.getContext('2d'); x.globalCompositeOperation = 'destination-out'; x.drawImage(lm, 0, 0); x.globalCompositeOperation = 'source-over'; }
  if (what === 'keep') { const x = l.c.getContext('2d'); x.globalCompositeOperation = 'destination-in'; x.drawImage(lm, 0, 0); x.globalCompositeOperation = 'source-over'; }
  if (what === 'fill') { const t = mk(l.c.width, l.c.height), x = t.getContext('2d'); x.fillStyle = brush.c; x.fillRect(0, 0, t.width, t.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(lm, 0, 0); l.c.getContext('2d').drawImage(t, 0, 0); }
  if (what === 'copy') { // a copy of what you see inside the selection, as a new layer on top
    const n = pixelLayer('Cut-out', D.W, D.H), x = n.c.getContext('2d'); x.drawImage(composite(mk(D.W, D.H)), 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0); D.layers.push(n); sel = n; mask = null; setMode('move'); commit(); tools(); render(); return; }
  l.dirty = true; commit(); tools(); render(); }
function maskFor(l) { const m = mk(l.c.width, l.c.height), x = m.getContext('2d'); const w = l.c.width * l.s, h = l.c.height * l.s; x.translate(l.c.width / 2, l.c.height / 2); x.scale(1 / l.s, 1 / l.s); x.rotate(-l.rot * Math.PI / 180); x.translate(-(l.x + w / 2), -(l.y + h / 2)); x.drawImage(mask, 0, 0); return m; }

// ── crop and turn the whole picture ──
let cropRatio = 0;
function openCrop() { setMode('crop'); cropR = { x: D.W * .05, y: D.H * .05, w: D.W * .9, h: D.H * .9 }; render(); const b = SH.openSheet('Crop and turn');
  SH.choices(b, { 0: 'Free', 1: '1:1', [4 / 5]: '4:5', [9 / 16]: '9:16', [16 / 9]: '16:9', [3 / 2]: '3:2', [2 / 3]: '2:3', [4 / 3]: '4:3' }, String(cropRatio), v => { cropRatio = +v; if (cropRatio) { cropR.h = cropR.w / cropRatio; if (cropR.h > D.H) { cropR.h = D.H; cropR.w = D.H * cropRatio; } clampCrop(); } render(); });
  const r = el('div', 'row', b); SH.button(r, 'Apply crop', () => doCrop(), 'btn sm'); SH.button(r, '↻ Turn right', () => turn(1)); SH.button(r, '↺ Turn left', () => turn(-1)); SH.button(r, '⇋ Flip', () => flip(true)); SH.button(r, '⇅ Flip down', () => flip(false));
  SH.h(b, 'Straighten the selected layer'); SH.slider(b, 'Angle', sel ? sel.rot : 0, -45, 45, .5, v => { if (sel) sel.rot = v; render(); }, v => v + '°'); }
function doCrop() { if (!cropR) return; const r = { x: Math.round(cropR.x), y: Math.round(cropR.y), w: Math.round(cropR.w), h: Math.round(cropR.h) }; D.layers.forEach(l => { l.x -= r.x; l.y -= r.y; }); D.W = r.w; D.H = r.h; mask = null; cropR = null; SH.closeSheet(); setMode('move'); fitView(); commit(); render(); }
function turn(dir) { const W = D.W, H = D.H; D.layers.forEach(l => { if (l.kind === 'pixel') { const c = mk(l.c.height, l.c.width), x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(dir * Math.PI / 2); x.drawImage(l.c, -l.c.width / 2, -l.c.height / 2); l.c = c; }
    const w = (l.srcW || l.c.width) * l.s, h = (l.srcH || l.c.height) * l.s, cxp = l.x + w / 2, cyp = l.y + h / 2, ncx = dir > 0 ? H - cyp : cyp, ncy = dir > 0 ? cxp : W - cxp; if (l.kind === 'text') l.rot += dir * 90; const nw = l.kind === 'pixel' ? h : w, nh = l.kind === 'pixel' ? w : h; l.x = ncx - nw / 2; l.y = ncy - nh / 2; l.dirty = true; });
  D.W = H; D.H = W; mask = null; cropR = cropR ? { x: D.W * .05, y: D.H * .05, w: D.W * .9, h: D.H * .9 } : null; fitView(); commit(); render(); }
function flip(h) { D.layers.forEach(l => { if (l.kind !== 'pixel') return; const c = mk(l.c.width, l.c.height), x = c.getContext('2d'); if (h) { x.translate(c.width, 0); x.scale(-1, 1); } else { x.translate(0, c.height); x.scale(1, -1); } x.drawImage(l.c, 0, 0); l.c = c;
    const w = l.c.width * l.s, hh = l.c.height * l.s; if (h) l.x = D.W - l.x - w; else l.y = D.H - l.y - hh; l.dirty = true; }); commit(); render(); }
function openCanvasSize() { const b = SH.openSheet('Picture size'); let w = D.W, h = D.H; const iw = SH.text(b, 'Width (px)', String(w), v => { w = Math.max(16, Math.min(8000, parseInt(v) || w)); }), ih = SH.text(b, 'Height (px)', String(h), v => { h = Math.max(16, Math.min(8000, parseInt(v) || h)); });
  const r = el('div', 'row', b); SH.button(r, 'Resize picture', () => { if (w * h > MAXPX) return say('That’s bigger than 16 megapixels.', true); const kx = w / D.W, ky = h / D.H; D.layers.forEach(l => { if (l.kind === 'pixel') { const c = mk(l.c.width * kx, l.c.height * ky); c.getContext('2d').drawImage(l.c, 0, 0, c.width, c.height); l.c = c; } else l.text.size *= Math.min(kx, ky); l.x *= kx; l.y *= ky; l.dirty = true; }); D.W = w; D.H = h; fitView(); commit(); render(); SH.closeSheet(); }, 'btn sm');
  SH.button(r, 'Change canvas only', () => { if (w * h > MAXPX) return say('That’s bigger than 16 megapixels.', true); const dx = (w - D.W) / 2, dy = (h - D.H) / 2; D.layers.forEach(l => { l.x += dx; l.y += dy; }); D.W = w; D.H = h; fitView(); commit(); render(); SH.closeSheet(); });
  iw.inputMode = ih.inputMode = 'numeric'; }

// ── panels ──
function openAdjust() { const l = sel; if (!l) return; const b = SH.openSheet('Adjust · ' + l.name); const row = el('div', 'row', b); SH.button(row, 'Auto', () => { autoFix(l); openAdjust(); render(); commit(); }); SH.button(row, 'Reset', () => { l.adj = { ...ADJ0 }; l.curve = null; l.dirty = true; openAdjust(); render(); commit(); });
  const S = (k, lab, a, z) => SH.slider(b, lab, l.adj[k], a, z, 1, v => { l.adj[k] = v; l.dirty = true; }, v => (v > 0 ? '+' : '') + v);
  SH.h(b, 'Light'); S('exp', 'Exposure', -100, 100); S('br', 'Brightness', -60, 60); S('ct', 'Contrast', -60, 60); S('hi', 'Highlights', -100, 100); S('sh', 'Shadows', -100, 100); S('wh', 'Whites', -100, 100); S('bk', 'Blacks', -100, 100);
  SH.h(b, 'Colour'); S('sa', 'Saturation', -100, 100); S('vib', 'Vibrance', -100, 100); S('wa', 'Warmth', -60, 60); S('ti', 'Tint', -60, 60); S('hu', 'Hue', -180, 180);
  SH.h(b, 'Effects'); S('sharp', 'Sharpen', 0, 100); S('bl', 'Blur', 0, 100); S('fd', 'Fade', 0, 60); S('vi', 'Vignette', 0, 90); S('gr', 'Grain', 0, 80); }
function autoFix(l) { const c = l.kind === 'pixel' ? l.c : render1(l), k = Math.min(1, 256 / Math.max(c.width, c.height)), t = mk(c.width * k, c.height * k); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); const d = cx(t).getImageData(0, 0, t.width, t.height).data;
  let sum = 0, n = 0, lo = 255, hi = 0, sat = 0; const hist = new Uint32Array(256); for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 20) continue; const v = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) | 0; hist[v]++; sum += v; n++; sat += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); }
  if (!n) return; let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * .01 && lo === 255) lo = v; if (acc > n * .99) { hi = v; break; } } const mean = sum / n;
  l.adj = { ...ADJ0, exp: Math.round(Math.max(-40, Math.min(40, (118 - mean) / 2))), bk: lo > 18 ? -Math.min(60, lo) : 0, wh: hi < 235 ? Math.min(60, 255 - hi) : 0, ct: Math.round(Math.max(-10, Math.min(15, (160 - (hi - lo)) / 8))), vib: sat / n < 40 ? 25 : 8 }; l.dirty = true; }
function openFilters() { const l = sel; if (!l) return; const b = SH.openSheet('Filters'), tabs = el('div', 'v-ftabs', b), g = el('div', 'v-grid filters', b), btns = {}; let group = (FILTERS[l.filter] || {}).c || 'All';
  const src = render1({ ...l, filter: 'none', adj: { ...ADJ0 }, curve: null, dirty: true, cache: null }), tw = 96, th = Math.max(54, Math.min(150, Math.round(tw * src.height / src.width))), small = mk(tw, th); small.getContext('2d').drawImage(src, 0, 0, tw, th);
  ['All', ...FILTER_GROUPS].forEach(n => { const t = el('button', 'v-ftab' + (n === group ? ' on' : ''), tabs, n); t.type = 'button'; t.addEventListener('click', () => { group = n; tabs.querySelectorAll('.v-ftab').forEach(x => x.classList.toggle('on', x === t)); show(); }); });
  Object.keys(FILTERS).forEach(k => { const bt = el('button', 'v-ch v-fl' + (k === l.filter ? ' on' : ''), g); bt.type = 'button'; const c = el('canvas', '', bt); c.width = tw; c.height = th; el('span', '', bt, FILTERS[k].n); btns[k] = bt;
    bt.addEventListener('click', () => { g.querySelectorAll('.v-ch').forEach(x => x.classList.toggle('on', x === bt)); l.filter = k; l.dirty = true; render(); commit(); }); });
  const show = () => Object.entries(btns).forEach(([k, bt]) => { bt.hidden = !(k === 'none' || group === 'All' || FILTERS[k].c === group); }); show();
  const keys = Object.keys(FILTERS); let i = 0; (function batch() { if (!b.isConnected) return; for (const end = Math.min(keys.length, i + 10); i < end; i++) { const k = keys[i]; render1Into(btns[k].querySelector('canvas'), small, k); } if (i < keys.length) requestAnimationFrame(batch); })();
  SH.slider(b, 'Strength', Math.round(l.fstr * 100), 0, 100, 1, v => { l.fstr = v / 100; l.dirty = true; }, v => v + '%'); }
function render1Into(c, src, k) { const x = c.getContext('2d'); x.filter = cssFilter({ filter: k, fstr: 1, adj: {} }); x.drawImage(src, 0, 0); x.filter = 'none'; const e = extras({ filter: k, fstr: 1, adj: {} }); finish(x, c.width, c.height, e, 1); }
// curves: a graph with points; tap to add, drag to move, drag a point off the graph to remove it
function openCurves() { const l = sel; if (!l) return; l.curve = l.curve || { m: [[0, 0], [255, 255]], r: [[0, 0], [255, 255]], g: [[0, 0], [255, 255]], b: [[0, 0], [255, 255]] }; let ch = 'm'; const b = SH.openSheet('Curves');
  SH.choices(b, { m: 'All', r: 'Red', g: 'Green', b: 'Blue' }, ch, v => { ch = v; drawG(); }); const g = el('canvas', 'curve', b); g.width = g.height = 512; Object.assign(g.style, { width: '100%', maxWidth: '320px', aspectRatio: '1', display: 'block', margin: '8px auto', background: '#0b141c', borderRadius: '10px', touchAction: 'none' });
  const gx = g.getContext('2d'), col = { m: '#e8eef4', r: '#ff5a5a', g: '#5aff7a', b: '#5aa8ff' };
  function drawG() { gx.clearRect(0, 0, 512, 512); gx.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 1; i < 4; i++) { gx.beginPath(); gx.moveTo(i * 128, 0); gx.lineTo(i * 128, 512); gx.moveTo(0, i * 128); gx.lineTo(512, i * 128); gx.stroke(); }
    const L = curveLut(l.curve[ch]); gx.strokeStyle = col[ch]; gx.lineWidth = 3; gx.beginPath(); for (let i = 0; i < 256; i++) gx[i ? 'lineTo' : 'moveTo'](i * 2, 511 - L[i] * 2); gx.stroke(); gx.fillStyle = col[ch]; l.curve[ch].forEach(([x, y]) => { gx.beginPath(); gx.arc(x * 2, 511 - y * 2, 9, 0, 7); gx.fill(); }); }
  let dragI = -1; const P = e => { const p = at(e, g); return [Math.max(0, Math.min(255, p.x / 2)), Math.max(0, Math.min(255, (511 - p.y) / 2))]; };
  g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); const [x, y] = P(e), pts2 = l.curve[ch]; dragI = pts2.findIndex(q => Math.hypot(q[0] - x, q[1] - y) < 14); if (dragI < 0) { pts2.push([x, y]); pts2.sort((a, c) => a[0] - c[0]); dragI = pts2.findIndex(q => q[0] === x && q[1] === y); } l.dirty = true; drawG(); render(); });
  g.addEventListener('pointermove', e => { if (dragI < 0) return; const pts2 = l.curve[ch], [x, y] = P(e), out = at(e, g); if ((out.y < -20 || out.y > 532) && dragI > 0 && dragI < pts2.length - 1) { pts2.splice(dragI, 1); dragI = -1; } else { const lo = dragI > 0 ? pts2[dragI - 1][0] + 1 : 0, hi = dragI < pts2.length - 1 ? pts2[dragI + 1][0] - 1 : 255; pts2[dragI] = [dragI === 0 ? 0 : dragI === pts2.length - 1 ? 255 : Math.max(lo, Math.min(hi, x)), y]; } l.dirty = true; drawG(); render(); });
  ['pointerup', 'pointercancel'].forEach(t => g.addEventListener(t, () => { if (dragI >= 0 || true) commit(); dragI = -1; }));
  const r = el('div', 'row', b); SH.button(r, 'S-curve (more contrast)', () => { l.curve[ch] = [[0, 0], [64, 48], [192, 210], [255, 255]]; l.dirty = true; drawG(); render(); commit(); }); SH.button(r, 'Matte', () => { l.curve[ch] = [[0, 28], [128, 128], [255, 240]]; l.dirty = true; drawG(); render(); commit(); }); SH.button(r, 'Reset', () => { l.curve[ch] = [[0, 0], [255, 255]]; l.dirty = true; drawG(); render(); commit(); });
  SH.note(b, 'Tap the line to add a point and drag it. Drag a point off the top or bottom to remove it.'); drawG(); }
function curveLut(p) { const n = p.length, xs = p.map(q => q[0]), ys = p.map(q => q[1]), out = new Uint8ClampedArray(256); if (n < 2) { for (let i = 0; i < 256; i++) out[i] = i; return out; }
  const dl = [], m = []; for (let i = 0; i < n - 1; i++) dl.push((ys[i + 1] - ys[i]) / ((xs[i + 1] - xs[i]) || 1)); m[0] = dl[0]; m[n - 1] = dl[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (dl[i - 1] + dl[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!dl[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / dl[i], b2 = m[i + 1] / dl[i], s = a * a + b2 * b2; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * dl[i]; m[i + 1] = t * b2 * dl[i]; } }
  for (let x = 0; x < 256; x++) { let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; if (x <= xs[0]) { out[x] = ys[0]; continue; } if (x >= xs[n - 1]) { out[x] = ys[n - 1]; continue; } const h = xs[i + 1] - xs[i] || 1, t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    out[x] = Math.round((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]); } return out; }
function openBrush(m) { setMode(m); const b = SH.openSheet({ brush: 'Brush', erase: 'Eraser', clone: 'Clone stamp', heal: 'Spot fix', remove: 'Object eraser' }[m]);
  if (m === 'brush') SH.swatches(b, 'Colour', brush.c, v => { brush.c = v; });
  SH.slider(b, 'Size', brush.size, 2, 400, 1, v => { brush.size = v; }, v => v + ' px'); if (m === 'brush' || m === 'erase' || m === 'clone') { SH.slider(b, 'Hardness', Math.round(brush.hard * 100), 0, 100, 1, v => { brush.hard = v / 100; }, v => v + '%'); SH.slider(b, 'Strength', Math.round(brush.op * 100), 5, 100, 1, v => { brush.op = v / 100; }, v => v + '%'); }
  if (m === 'clone') { const r = el('div', 'row', b); SH.button(r, 'Set source', () => { cloneSetting = true; say('Now tap the spot to copy from.'); SH.closeSheet(); }, 'btn sm'); }
  if (m === 'heal' || m === 'remove') SH.note(b, m === 'heal' ? 'Best for small spots, dust and blemishes.' : 'Best on plain backgrounds like sky, walls, sand or grass. Do big things in a few smaller strokes.');
  SH.note(b, 'Close this panel, then use it on the picture.'); }
let cloneSetting = false;
function openSelect() { const b = SH.openSheet('Select'); SH.choices(b, { rect: '▭ Box', oval: '◯ Oval', lasso: '➰ Lasso', wand: '✦ Magic wand' }, mode, v => { setMode(v); SH.closeSheet(); });
  SH.choices(b, { new: 'New selection', add: 'Add to it', sub: 'Take away' }, selOp, v => { selOp = v; }); SH.slider(b, 'Magic wand range', wandTol, 1, 80, 1, v => { wandTol = v; }); const r = el('div', 'row', b); SH.button(r, 'Select all', () => selApply('all')); }
function openText(l) { const t = l.text; loadFont(t.font).then(() => { l.dirty = true; render(); }); const b = SH.openSheet('Text');
  SH.text(b, 'Text', t.str, v => { t.str = v; l.dirty = true; }, { area: true, max: 500 }); SH.choices(b, Object.fromEntries(Object.keys(FONTS).map(f => [f, f])), t.font, v => { t.font = v; loadFont(v).then(() => { l.dirty = true; render(); }); l.dirty = true; }, 'fonts');
  SH.slider(b, 'Size', t.size, 10, 600, 1, v => { t.size = v; l.dirty = true; }); SH.swatches(b, 'Colour', t.color, v => { t.color = v; l.dirty = true; }); SH.swatches(b, 'Outline', t.sw ? t.stroke : null, v => { t.stroke = v || '#000'; t.sw = v ? Math.max(2, t.sw || Math.round(t.size / 18)) : 0; l.dirty = true; }, true);
  SH.toggle(b, 'Bold', t.bold, v => { t.bold = v; l.dirty = true; }); SH.toggle(b, 'Shadow', t.shadow, v => { t.shadow = v; l.dirty = true; }); SH.choices(b, { left: 'Left', center: 'Centre', right: 'Right' }, t.align, v => { t.align = v; l.dirty = true; }); }
function addText() { const l = { ...pixelLayer('Text', 1, 1), kind: 'text', c: null, text: { str: 'Your text', font: 'Montserrat', size: Math.round(Math.min(D.W, D.H) / 9), color: '#ffffff', stroke: '#000000', sw: 0, bold: true, shadow: true, align: 'center' } };
  const c = textCanvas(l); l.x = (D.W - c.width) / 2; l.y = (D.H - c.height) / 2; D.layers.push(l); sel = l; setMode('move'); commit(); openText(l); render(); }
function openLayers() { const b = SH.openSheet('Layers'), list = el('div', 'ph-layers', b);
  [...D.layers].reverse().forEach(l => { const r = el('div', 'ph-ly' + (l === sel ? ' on' : ''), list), th = el('canvas', '', r); th.width = 44; th.height = 44; const c = render1(l), k = Math.min(44 / c.width, 44 / c.height); th.getContext('2d').drawImage(c, (44 - c.width * k) / 2, (44 - c.height * k) / 2, c.width * k, c.height * k);
    const nm = el('button', 'nm', r, l.name); nm.type = 'button'; nm.addEventListener('click', () => { sel = l; setMode('move'); openLayers(); });
    const eye = el('button', 'v-ib', r, l.vis ? '👁' : '◌'); eye.type = 'button'; eye.setAttribute('aria-label', l.vis ? 'Hide' : 'Show'); eye.addEventListener('click', () => { l.vis = !l.vis; commit(); render(); openLayers(); });
    const up = el('button', 'v-ib', r, '↑'); up.type = 'button'; up.setAttribute('aria-label', 'Move up'); up.addEventListener('click', () => { const i = D.layers.indexOf(l); if (i < D.layers.length - 1) { D.layers.splice(i, 1); D.layers.splice(i + 1, 0, l); commit(); render(); openLayers(); } });
    const dn = el('button', 'v-ib', r, '↓'); dn.type = 'button'; dn.setAttribute('aria-label', 'Move down'); dn.addEventListener('click', () => { const i = D.layers.indexOf(l); if (i > 0) { D.layers.splice(i, 1); D.layers.splice(i - 1, 0, l); commit(); render(); openLayers(); } }); });
  const r = el('div', 'row', b); SH.button(r, '+ Empty layer', () => { const l = pixelLayer('Layer', D.W, D.H); D.layers.push(l); sel = l; commit(); openLayers(); render(); }); const lab = el('label', 'btn ghost sm', r, '+ Picture'); lab.htmlFor = 'ph-add';
  if (sel) { SH.h(b, 'Selected: ' + sel.name); SH.slider(b, 'Opacity', Math.round(sel.op * 100), 0, 100, 1, v => { sel.op = v / 100; }, v => v + '%'); SH.h(b, 'Blend'); SH.choices(b, BLENDS, sel.blend, v => { sel.blend = v; });
    const r2 = el('div', 'row', b); SH.button(r2, 'Duplicate', () => { const n = { ...sel, id: nid(), name: sel.name + ' copy', c: sel.c ? copy(sel.c) : null, adj: { ...sel.adj }, text: sel.text && { ...sel.text }, cache: null, dirty: true, x: sel.x + 20, y: sel.y + 20 }; D.layers.splice(D.layers.indexOf(sel) + 1, 0, n); sel = n; commit(); render(); openLayers(); });
    SH.button(r2, 'Merge down', () => mergeDown()); SH.button(r2, 'Delete', () => { if (D.layers.length < 2) return say('A picture needs at least one layer.', true); D.layers.splice(D.layers.indexOf(sel), 1); sel = D.layers[D.layers.length - 1]; commit(); render(); openLayers(); });
    SH.button(r2, 'Flatten all', () => { const c = composite(mk(D.W, D.H)); const l = pixelLayer('Picture', D.W, D.H); l.c.getContext('2d').drawImage(c, 0, 0); D.layers = [l]; sel = l; commit(); render(); openLayers(); }); } }
function mergeDown() { const i = D.layers.indexOf(sel); if (i < 1) return say('There’s no layer under this one.', true); const lo = D.layers[i - 1], m = pixelLayer(lo.name, D.W, D.H), x = m.c.getContext('2d'); drawLayer(x, lo); drawLayer(x, sel); D.layers.splice(i - 1, 2, m); sel = m; commit(); render(); openLayers(); }

// ── tool row ──
function tools() { SH.clear(); const T = SH.tool; if (!D) return;
  if (mask && /rect|oval|lasso|wand|move/.test(mode)) { T('‹', 'Done', () => selApply('none'), { back: true }); T('✂', 'Cut out', () => selApply('copy')); T('🗑', 'Delete', () => selApply('delete')); T('◐', 'Keep only', () => selApply('keep')); T('🪣', 'Fill', () => { const b = SH.openSheet('Fill colour'); SH.swatches(b, 'Colour', brush.c, v => { brush.c = v; }); SH.button(b, 'Fill the selection', () => { selApply('fill'); SH.closeSheet(); }, 'btn sm'); });
    T('⇆', 'Invert', () => selApply('invert')); T('◌', 'Soften edge', () => selApply('feather')); T('⊕', 'Select more', openSelect); return; }
  if (mode !== 'move') { T('‹', 'Done', () => { setMode('move'); SH.closeSheet(); }, { back: true }); }
  T('✥', 'Move', () => setMode('move'), { on: mode === 'move' }); T('☰', 'Layers', openLayers); T('⚙', 'Adjust', openAdjust); T('◑', 'Filters', openFilters); T('〰', 'Curves', openCurves);
  T('⌗', 'Crop', openCrop, { on: mode === 'crop' }); T('⬚', 'Select', openSelect, { on: /rect|oval|lasso|wand/.test(mode) }); T('🖌', 'Brush', () => openBrush('brush'), { on: mode === 'brush' }); T('⌫', 'Eraser', () => openBrush('erase'), { on: mode === 'erase' });
  T('✚', 'Spot fix', () => openBrush('heal'), { on: mode === 'heal' }); T('✦', 'Remove object', () => openBrush('remove'), { on: mode === 'remove' }); T('⎘', 'Clone', () => openBrush('clone'), { on: mode === 'clone' });
  T('T', 'Text', addText); if (sel && sel.kind === 'text') T('✎', 'Edit text', () => openText(sel)); T('🖼', 'Add photo', null, { for: 'ph-add' }); T('⤢', 'Size', openCanvasSize); }

// ── export ──
$('#ph-export').addEventListener('click', () => { if (!D) return; const b = SH.openSheet('Save'); let fmt = 'image/jpeg', q = 92, sc = 100;
  SH.choices(b, { 'image/jpeg': 'JPG', 'image/png': 'PNG (keeps see-through)', 'image/webp': 'WebP' }, fmt, v => { fmt = v; }); SH.slider(b, 'Quality', q, 40, 100, 1, v => { q = v; }, v => v + '%'); SH.slider(b, 'Size', sc, 10, 100, 1, v => { sc = v; }, v => v + '% · ' + Math.round(D.W * v / 100) + ' × ' + Math.round(D.H * v / 100));
  const go = SH.button(b, 'Save picture', async () => { go.disabled = true; const full = composite(mk(D.W, D.H)), c = mk(D.W * sc / 100, D.H * sc / 100), x = c.getContext('2d'); if (fmt === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = 'high'; x.drawImage(full, 0, 0, c.width, c.height);
    const blob = await canvasBlob(c, fmt, q / 100); go.disabled = false; if (!blob) return say('The picture couldn’t be saved.', true); download(blob, 'edited.' + { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[fmt]); say('Saved · ' + fmtSize(blob.size)); }, 'btn'); });
new ResizeObserver(() => { if (D) { fitView(); render(); } }).observe(stage);
