/* Video editor that runs in this tab. Files open as local blob: addresses and are never uploaded.
   Text the visitor types is only ever drawn on the canvas or set with textContent. */
import { newProject, newClip, media, uid, layout, total, clipDur, aDur, srcAt, setKf, kfAt, editProp, History, fmt, clamp, RATIOS, CURVES, ADJ0, TRANS_MAX } from './ve/core.js';
import { addMedia, addBitmap, addBlob, thumbs, peaks, isVid, isImg, isAud, audioBuffer } from './ve/media.js';
import { FILTERS, FILTER_GROUPS, drawFrame, TRANS, FONTS, loadFont, TEXT_IN, TEXT_OUT, TEXT_LOOP, CAPTION_STYLES, EFFECTS, SHAPES, frameSize, hitLayer } from './ve/render.js';
import { Player } from './ve/player.js';
import { SFX, sfx, findBeats, recordVoice, ctx } from './ve/audio.js';
import { exportVideo, reverseMedia, canFast } from './ve/export.js';
import { download } from './common.js';

document.body.dataset.noDrip = '1';
const $ = s => document.querySelector(s);
const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
const say = (t, bad) => { const s = $('#status'); s.textContent = t || ''; s.classList.toggle('err', !!bad); };

let P = newProject(), sel = null;   // sel = { type: 'clip'|'layer'|'audio'|'trans', id }
const hist = new History(() => P, v => { P = v; sel = null; refresh(); });
let commitT = 0; const commit = (now) => { clearTimeout(commitT); if (now) { hist.commit(); updUndo(); } else commitT = setTimeout(() => { hist.commit(); updUndo(); }, 350); };
const updUndo = () => { $('#v-undo').disabled = !hist.u.length; $('#v-redo').disabled = !hist.r.length; };

// ── preview ──
const cv = $('#v-cv'), stage = $('#v-stage');
const player = new Player(cv, () => P, { prefix: 'p:', onTime: t => onTime(t) });
function sizeCanvas() {
  const [fw, fh] = frameSize(P, 1080), r = stage.getBoundingClientRect(), maxW = r.width - 8, maxH = r.height - 8, k = Math.min(maxW / fw, maxH / fh), dpr = Math.min(2, devicePixelRatio || 1);
  const cw = Math.max(2, Math.floor(fw * k)), ch = Math.max(2, Math.floor(fh * k)); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  const w = Math.round(cw * dpr), h = Math.round(ch * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } player.draw();
}
new ResizeObserver(() => sizeCanvas()).observe(stage);

// ── timeline ──
let pps = 60; const tl = $('#v-tl'), tracks = $('#v-tracks'); let programmatic = false;
const padX = () => tl.clientWidth / 2;
function onTime(t) {
  $('#v-time').textContent = fmt(t) + ' / ' + fmt(total(P));
  if (player.playing) { programmatic = true; tl.scrollLeft = t * pps; requestAnimationFrame(() => { programmatic = false; }); }
  $('#v-kf').classList.toggle('on', !!kfHere());
}
tl.addEventListener('scroll', () => { if (programmatic || player.playing) return; player.seek(tl.scrollLeft / pps); });
function setTime(t) { programmatic = true; tl.scrollLeft = t * pps; player.seek(t); requestAnimationFrame(() => { programmatic = false; }); }

const LANE_H = { main: 64, layer: 30, audio: 36 };
function lanes(items, startOf, endOf) { const ls = []; items.slice().sort((a, b) => startOf(a) - startOf(b)).forEach(it => { let i = ls.findIndex(l => l.every(o => endOf(o) <= startOf(it) + 1e-3 || startOf(o) >= endOf(it) - 1e-3)); if (i < 0) { ls.push([]); i = ls.length - 1; } ls[i].push(it); }); return ls; }
const KIND = { text: ['T', 'Text'], sticker: ['☺', 'Sticker'], overlay: ['▣', 'Overlay'], effect: ['✦', 'Effect'], adjust: ['◐', 'Filter'] };

function renderTimeline() {
  const T = total(P), span = Math.max(T, ...P.layers.map(l => l.start + l.dur), ...P.audio.map(a => a.start + (a.loopToEnd ? 0 : aDur(a)))), W = Math.max(span, 1) * pps; tracks.textContent = ''; tracks.style.width = (W + padX() * 2) + 'px'; tracks.style.paddingLeft = tracks.style.paddingRight = padX() + 'px';
  // ruler
  const ru = el('div', 'v-ruler', tracks); ru.style.width = W + 'px'; const step = pps > 90 ? 1 : pps > 30 ? 2 : pps > 12 ? 5 : 10;
  for (let s = 0; s <= span + step; s += step) { const k = el('span', '', ru, fmt(s, 0)); k.style.left = s * pps + 'px'; }
  for (const b of P.beats) { const k = el('i', 'v-beat', ru); k.style.left = b * pps + 'px'; }
  // main track
  const mt = el('div', 'v-lane v-main', tracks); mt.style.width = W + 'px';
  const L = layout(P);
  L.forEach(o => {
    const c = o.c, m = media.get(c.media), b = el('div', 'v-clip' + (isSel('clip', c.id) ? ' sel' : ''), mt); b.style.left = o.start * pps + 'px'; b.style.width = Math.max(8, o.dur * pps - 2) + 'px';
    b.dataset.id = c.id; const strip = el('canvas', 'v-strip', b); paintStrip(strip, m, c, o.dur);
    if (c.speed !== 1 || c.curve) el('span', 'v-badge', b, c.curve ? '⟿ ' + c.curve : c.speed + '×'); if (c.mute || !c.vol) el('span', 'v-badge r', b, '🔇');
    b.addEventListener('click', e => { e.stopPropagation(); select({ type: 'clip', id: c.id }); });
    if (isSel('clip', c.id)) handles(b, c, 'clip');
    if (o.i < L.length - 1) { const tb = el('button', 'v-trans' + (c.trans ? ' on' : '') + (isSel('trans', c.id) ? ' sel' : ''), mt, c.trans ? '⧓' : '+'); tb.type = 'button'; tb.title = 'Transition'; tb.setAttribute('aria-label', 'Transition between clips'); tb.style.left = (o.start + o.dur - (c.trans ? Math.min(c.trans.dur, o.dur / 2) / 2 : 0)) * pps - 12 + 'px';
      tb.addEventListener('click', e => { e.stopPropagation(); select({ type: 'trans', id: c.id }); openTrans(c); }); }
  });
  const add = el('label', 'v-addclip', mt, '+'); add.htmlFor = 'v-add'; add.style.left = (L.length ? L[L.length - 1].start + L[L.length - 1].dur : 0) * pps + 6 + 'px'; add.title = 'Add clips';
  // layers
  for (const lane of lanes(P.layers, l => l.start, l => l.start + l.dur)) { const ln = el('div', 'v-lane v-layers', tracks); ln.style.width = W + 'px';
    lane.forEach(l => { const b = el('div', 'v-item k-' + l.kind + (isSel('layer', l.id) ? ' sel' : '') + (l.hidden ? ' off' : ''), ln); b.style.left = l.start * pps + 'px'; b.style.width = Math.max(10, l.dur * pps - 2) + 'px';
      el('span', 'ic', b, KIND[l.kind][0]); el('span', 'lb', b, l.kind === 'text' ? (l.text.str || '').replace(/\n/g, ' ') : l.kind === 'sticker' ? (l.sticker.emoji || SHAPES[l.sticker.shape] || '') : l.kind === 'effect' ? EFFECTS[l.type] : l.kind === 'adjust' ? (FILTERS[l.filter] || {}).n || 'Adjust' : (media.get(l.media) || {}).name || 'Overlay');
      if (l.kf && l.kf.length) l.kf.forEach(k => { const d = el('i', 'v-kfm', b); d.style.left = k.t * pps + 'px'; });
      b.addEventListener('click', e => { e.stopPropagation(); select({ type: 'layer', id: l.id }); }); if (isSel('layer', l.id)) { handles(b, l, 'layer'); dragMove(b, l, 'layer'); } }); }
  // audio
  for (const lane of lanes(P.audio, a => a.start, a => a.start + (a.loopToEnd ? T - a.start : aDur(a)))) { const ln = el('div', 'v-lane v-audio', tracks); ln.style.width = W + 'px';
    lane.forEach(a => { const d = a.loopToEnd ? T - a.start : aDur(a), b = el('div', 'v-aud k-' + a.kind + (isSel('audio', a.id) ? ' sel' : ''), ln); b.style.left = a.start * pps + 'px'; b.style.width = Math.max(10, d * pps - 2) + 'px';
      const wv = el('canvas', 'v-wave', b); paintWave(wv, media.get(a.media), a, d); el('span', 'lb', b, (a.kind === 'voice' ? '🎙 ' : a.kind === 'sfx' ? '✦ ' : '♪ ') + ((media.get(a.media) || {}).name || ''));
      b.addEventListener('click', e => { e.stopPropagation(); select({ type: 'audio', id: a.id }); }); if (isSel('audio', a.id)) { handles(b, a, 'audio'); dragMove(b, a, 'audio'); } }); }
  if (P.main.length && span > T + .05) { const e = el('i', 'v-end', tracks); e.style.left = padX() + T * pps + 'px'; e.title = 'The video ends here'; }
  if (!P.main.length && !P.layers.length && !P.audio.length) el('p', 'v-hint', tracks, 'Your clips will line up here. Scroll the timeline to move through the video.');
  programmatic = true; tl.scrollLeft = player.t * pps; requestAnimationFrame(() => { programmatic = false; });
}
async function paintStrip(cvs, m, c, dur) {
  const w = Math.max(8, Math.round(dur * pps)), h = 56; cvs.width = w; cvs.height = h; const x = cvs.getContext('2d'); x.fillStyle = '#123'; x.fillRect(0, 0, w, h); if (!m) return;
  const th = await thumbs(m); if (!th.length) return; const tw = Math.max(1, th[0].width * h / th[0].height);
  for (let px = 0; px < w; px += tw) { const lt = (px + tw / 2) / pps, s = m.kind === 'image' ? 0 : srcAt(c, Math.min(lt, dur)).s, i = Math.min(th.length - 1, Math.max(0, Math.floor(s / m.duration * th.length))); x.drawImage(th[i], px, 0, tw, h); }
}
async function paintWave(cvs, m, a, d) {
  const w = Math.max(8, Math.round(d * pps)), h = 34; cvs.width = w; cvs.height = h; if (!m) return; const pk = await peaks(m); if (!pk.length) return; const x = cvs.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.55)'; const seg = a.out - a.in;
  for (let px = 0; px < w; px += 3) { const lt = px / pps, s = a.in + ((lt * (a.speed || 1)) % seg), v = pk[Math.min(pk.length - 1, Math.floor(s * 20))] || 0, bh = Math.max(1, v * h * .9 * Math.min(2, a.vol || 1)); x.fillRect(px, (h - bh) / 2, 2, bh); }
}
const isSel = (type, id) => sel && sel.type === type && sel.id === id;
// trim handles at both ends of the selected block
function handles(b, it, type) {
  ['l', 'r'].forEach(side => { const h = el('div', 'v-h ' + side, b); h.setAttribute('aria-label', side === 'l' ? 'Trim start' : 'Trim end');
    h.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); h.setPointerCapture(e.pointerId); const x0 = e.clientX, o = JSON.parse(JSON.stringify(it)), m = media.get(it.media);
      const mv = ev => { const dt = (ev.clientX - x0) / pps; trim(it, o, side, dt, type, m); player.seek(player.t); renderTimelineSoon(); };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); commit(true); renderTimeline(); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); }); });
}
function trim(it, o, side, dt, type, m) {
  if (type === 'layer' && it.kind !== 'overlay') { if (side === 'l') { const ns = clamp(o.start + dt, 0, o.start + o.dur - .1); it.start = ns; it.dur = o.dur - (ns - o.start); } else it.dur = Math.max(.1, o.dur + dt); return; }
  const sp = type === 'clip' ? (it.speed || 1) : (it.speed || 1), maxOut = m ? (m.kind === 'image' ? 3600 : m.duration) : o.out;
  if (type === 'clip' && m && m.kind === 'image') { if (side === 'r') it.out = Math.max(.2, o.out + dt); else it.out = Math.max(.2, o.out - dt); return; }
  if (side === 'l') { const ni = clamp(o.in + dt * sp, 0, o.out - .1); it.in = ni; if (type !== 'clip') it.start = Math.max(0, o.start + (ni - o.in) / sp); if (type === 'layer') it.dur = (it.out - it.in) / sp; }
  else { it.out = clamp(o.out + dt * sp, o.in + .1, maxOut); if (type === 'layer') it.dur = (it.out - it.in) / sp; }
}
// drag a layer or sound sideways to move it in time
function dragMove(b, it) {
  b.addEventListener('pointerdown', e => { if (e.target.classList.contains('v-h')) return; const x0 = e.clientX, s0 = it.start; let moved = false; b.setPointerCapture(e.pointerId);
    const mv = ev => { const dt = (ev.clientX - x0) / pps; if (Math.abs(ev.clientX - x0) > 6) moved = true; if (!moved) return; let ns = Math.max(0, s0 + dt); for (const bt of P.beats) if (Math.abs(bt - ns) < 6 / pps) ns = bt; it.start = ns; b.style.left = ns * pps + 'px'; };
    const up = () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); if (moved) { commit(true); renderTimeline(); player.seek(player.t); } };
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); });
}
let rts = 0; const renderTimelineSoon = () => { cancelAnimationFrame(rts); rts = requestAnimationFrame(renderTimeline); };
tracks.addEventListener('click', () => { select(null); });
// pinch the timeline to zoom
{ const pts = new Map(); let d0 = 0, p0 = pps;
  tl.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') pts.set(e.pointerId, e.clientX); if (pts.size === 2) { const [a, b] = [...pts.values()]; d0 = Math.abs(a - b); p0 = pps; } });
  tl.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e.clientX); if (pts.size === 2 && d0 > 10) { const [a, b] = [...pts.values()]; zoomTo(p0 * Math.abs(a - b) / d0); } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => tl.addEventListener(t, e => pts.delete(e.pointerId))); }
function zoomTo(v) { const t = player.t; pps = clamp(v, 8, 400); renderTimeline(); setTime(t); }
$('#v-zin').addEventListener('click', () => zoomTo(pps * 1.5)); $('#v-zout').addEventListener('click', () => zoomTo(pps / 1.5));

// ── selection and tools ──
const find = s => !s ? null : s.type === 'clip' || s.type === 'trans' ? P.main.find(c => c.id === s.id) : s.type === 'layer' ? P.layers.find(l => l.id === s.id) : P.audio.find(a => a.id === s.id);
function select(s) { sel = s && find(s) ? s : null; player.sel = sel && sel.type === 'layer' ? find(sel) : null; closeSheet(); renderTimeline(); renderTools(); player.draw(); }
const toolsBox = $('#v-tools');
function tool(icon, label, fn, opts = {}) {
  const b = opts.for ? el('label', 'v-tool', toolsBox) : el('button', 'v-tool', toolsBox); if (opts.for) b.htmlFor = opts.for; else { b.type = 'button'; b.addEventListener('click', fn); }
  el('span', 'i', b, icon); el('span', 't', b, label); if (opts.on) b.classList.add('on'); return b;
}
function renderTools() {
  toolsBox.textContent = ''; const it = find(sel);
  if (!it) {
    tool('＋', 'Add', null, { for: 'v-add' }); tool('▭', 'Canvas', openCanvas); tool('▨', 'Background', openBg); tool('T', 'Text', () => addText()); tool('CC', 'Captions', openCaptions);
    tool('☺', 'Stickers', () => openStickers()); tool('▣', 'Overlay', null, { for: 'v-ovl' }); tool('♪', 'Music', null, { for: 'v-music' }); tool('✦', 'Sound FX', openSfx); tool('🎙', 'Voice', openVoice);
    tool('✧', 'Effects', () => openEffects()); tool('◐', 'Filters', () => addAdjust()); tool('♩', 'Beats', openBeats); tool('💾', 'Projects', openProjects);
    return;
  }
  const back = tool('‹', 'Back', () => select(null)); back.classList.add('back');
  if (sel.type === 'clip') { const c = it, m = media.get(c.media), img = m && m.kind === 'image';
    tool('✂', 'Split', () => splitClip(c)); tool('⏱', 'Speed', () => openSpeed(c)); if (!img) tool('🔊', 'Volume', () => openVolume(c, 'clip'));
    tool('◐', 'Filters', () => openFilters(c)); tool('☀', 'Adjust', () => openAdjust(c)); tool('✥', 'Transform', () => openTransform(c, true)); tool('⌗', 'Crop', () => openCrop(c));
    tool('↻', 'Rotate', () => { c.rot = ((c.rot || 0) + 90) % 360; commit(true); player.draw(); }); tool('⇋', 'Flip', () => { c.flipH = !c.flipH; commit(true); player.draw(); });
    tool(c.fit === 'fill' ? '▢' : '▣', c.fit === 'fill' ? 'Fit' : 'Fill', () => { c.fit = c.fit === 'fill' ? 'fit' : 'fill'; c.scale = 1; c.x = c.y = 0; commit(true); renderTools(); player.draw(); });
    tool('◆', 'Keyframe', () => toggleKf(c), { on: !!kfHere() }); tool('◑', 'Fade', () => openVFade(c));
    if (img) tool('⤡', 'Motion', () => openKb(c)); else { tool('⇆', 'Reverse', () => reverseClip(c)); tool('❄', 'Freeze', () => freeze(c)); tool('🎵', 'Extract audio', () => extractAudio(c)); }
    tool('⧉', 'Duplicate', () => dupClip(c)); tool('←', 'Move left', () => moveClip(c, -1)); tool('→', 'Move right', () => moveClip(c, 1)); tool('🗑', 'Delete', () => delClip(c));
  } else if (sel.type === 'trans') { tool('⧓', 'Transition', () => openTrans(it)); tool('🗑', 'Remove', () => { it.trans = null; commit(true); select(null); refresh(); });
  } else if (sel.type === 'layer') { const l = it;
    if (l.kind === 'text') { tool('✎', 'Edit', () => openText(l)); tool('Aa', 'Style', () => openTextStyle(l)); tool('✨', 'Animate', () => openAnim(l)); }
    if (l.kind === 'sticker') { tool('☺', 'Change', () => openStickers(l)); tool('✨', 'Animate', () => openAnim(l)); }
    if (l.kind === 'overlay') { tool('⬭', 'Mask', () => openMask(l)); tool('▩', 'Green screen', () => openChroma(l)); tool('◫', 'Blend', () => openBlend(l)); tool('◐', 'Filters', () => openFilters(l)); tool('☀', 'Adjust', () => openAdjust(l)); tool('⌗', 'Crop', () => openCrop(l)); tool('✨', 'Animate', () => openAnim(l)); if ((media.get(l.media) || {}).kind === 'video') tool('🔊', 'Volume', () => openVolume(l, 'layer')); }
    if (l.kind === 'effect') { tool('✧', 'Change', () => openEffects(l)); tool('♩', l.beat ? 'On beats ✓' : 'On beats', () => { l.beat = !l.beat; if (l.beat && !P.beats.length) say('Find the beats first: tap Back, then Beats.'); commit(true); renderTools(); player.draw(); }); }
    if (l.kind === 'adjust') { tool('◐', 'Filters', () => openFilters(l)); tool('☀', 'Adjust', () => openAdjust(l)); }
    if (l.kind === 'text' || l.kind === 'sticker' || l.kind === 'overlay') { tool('✥', 'Transform', () => openTransform(l)); tool('◆', 'Keyframe', () => toggleKf(l), { on: !!kfHere() }); }
    tool('✂', 'Split', () => splitLayer(l)); tool('⧉', 'Duplicate', () => { const n = JSON.parse(JSON.stringify(l)); n.id = uid('l'); n.start = l.start + l.dur; P.layers.push(n); commit(true); select({ type: 'layer', id: n.id }); });
    tool(l.hidden ? '◌' : '●', l.hidden ? 'Show' : 'Hide', () => { l.hidden = !l.hidden; commit(true); renderTools(); renderTimeline(); player.draw(); });
    tool('🗑', 'Delete', () => { P.layers = P.layers.filter(x => x !== l); commit(true); select(null); refresh(); });
  } else if (sel.type === 'audio') { const a = it;
    tool('🔊', 'Volume', () => openVolume(a, 'audio')); tool('⏱', 'Speed', () => openASpeed(a)); tool('✂', 'Split', () => splitAudio(a)); tool('♩', 'Find beats', () => beatsFrom(a));
    tool('↻', a.loopToEnd ? 'Loop ✓' : 'Loop to end', () => { a.loopToEnd = !a.loopToEnd; commit(true); refresh(); renderTools(); });
    tool('⧉', 'Duplicate', () => { const n = { ...a, id: uid('a'), start: a.start + aDur(a) }; P.audio.push(n); commit(true); select({ type: 'audio', id: n.id }); });
    tool('🗑', 'Delete', () => { P.audio = P.audio.filter(x => x !== a); commit(true); select(null); refresh(); });
  }
}

// ── bottom sheet ──
const sheet = $('#v-sheet'), body = $('#v-sh-body');
function openSheet(title) { body.textContent = ''; $('#v-sh-title').textContent = title; sheet.hidden = false; return body; }
function closeSheet() { sheet.hidden = true; body.textContent = ''; }
$('#v-sh-done').addEventListener('click', () => { closeSheet(); commit(true); if (sel && sel.type === 'trans') select(null); else renderTimeline(); });
function slider(parent, label, val, min, max, step, onIn, fmtv = v => v) {
  const w = el('label', 'v-sl', parent); const top = el('div', '', w); el('span', '', top, label); const out = el('b', '', top, fmtv(val));
  const r = el('input', '', w); Object.assign(r, { type: 'range', min, max, step, value: val }); r.addEventListener('input', () => { out.textContent = fmtv(+r.value); onIn(+r.value); player.draw(); commit(); }); return r;
}
function choices(parent, opts, cur, onPick, cls = '') {
  const g = el('div', 'v-grid ' + cls, parent);
  Object.entries(opts).forEach(([k, v]) => { const b = el('button', 'v-ch' + (k === cur ? ' on' : ''), g, typeof v === 'string' ? v : v.n); b.type = 'button'; b.addEventListener('click', () => { g.querySelectorAll('.v-ch').forEach(x => x.classList.toggle('on', x === b)); onPick(k); player.draw(); commit(true); }); });
  return g;
}
const SW = ['#ffffff', '#000000', '#7FE3D0', '#4fb8d8', '#FFE14D', '#ff6a88', '#ff9a3c', '#8fff8a', '#b388ff', '#0b2a3a'];
function swatches(parent, label, cur, onPick, allowNone) {
  const w = el('div', 'v-sw', parent); el('span', '', w, label); const row = el('div', '', w);
  if (allowNone) { const n = el('button', 'none' + (!cur ? ' on' : ''), row, '⌀'); n.type = 'button'; n.setAttribute('aria-label', 'None'); n.addEventListener('click', () => { onPick(null); player.draw(); commit(true); }); }
  SW.forEach(c => { const b = el('button', cur === c ? 'on' : '', row); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.addEventListener('click', () => { onPick(c); row.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); player.draw(); commit(true); }); });
  const ci = el('input', '', row); ci.type = 'color'; ci.value = /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#7fe3d0'; ci.addEventListener('input', () => { onPick(ci.value); player.draw(); commit(); });
}
function toggle(parent, label, on, fn) { const l = el('label', 'v-tg', parent); const i = el('input', '', l); i.type = 'checkbox'; i.checked = !!on; el('span', '', l, label); i.addEventListener('change', () => { fn(i.checked); player.draw(); commit(true); }); return i; }

// ── adding things ──
async function addFiles(list, where = 'main') {
  const files = [...list].slice(0, 50); if (!files.length) return; say('Opening ' + files.length + ' file' + (files.length > 1 ? 's' : '') + '…');
  let at = player.t; const L = layout(P), idx = sel && sel.type === 'clip' ? P.main.findIndex(c => c.id === sel.id) + 1 : P.main.length; let ins = idx;
  for (const f of files) {
    try { const m = await addMedia(f); if (m.kind === 'audio') { addAudio(m, 'music'); continue; }
      if (where === 'main') { const c = newClip(m); if (m.kind === 'image') c.out = 3; P.main.splice(ins++, 0, c); }
      else { const l = { id: uid('l'), kind: 'overlay', media: m.id, start: at, dur: m.kind === 'image' ? 3 : Math.min(m.duration, 60), in: 0, out: m.kind === 'image' ? 3 : Math.min(m.duration, 60), speed: 1, vol: 1, x: .18, y: -.22, scale: 1, angle: 0, opacity: 1, box: .45, kf: [], filter: 'none', adj: { ...ADJ0 }, crop: { l: 0, t: 0, r: 0, b: 0 }, mask: 'round', blend: 'source-over' }; P.layers.push(l); sel = { type: 'layer', id: l.id }; }
      thumbs(m); } catch (e) { say(e.message, true); }
  }
  void L; if (!$('#status').classList.contains('err')) say(''); commit(true); refresh(); sizeCanvas(); renderTools();
}
function addAudio(m, kind, at = player.t) { const a = { id: uid('a'), kind, media: m.id, start: kind === 'music' && !P.audio.some(x => x.kind === 'music') ? 0 : at, in: 0, out: m.duration, vol: kind === 'music' ? .8 : 1, fadeIn: 0, fadeOut: kind === 'music' ? 1.5 : 0, speed: 1 }; P.audio.push(a); peaks(m).then(renderTimelineSoon); return a; }
$('#v-add').addEventListener('change', e => { addFiles(e.target.files, 'main'); e.target.value = ''; });
$('#file').addEventListener('change', e => { addFiles(e.target.files, 'main'); e.target.value = ''; });
$('#v-ovl').addEventListener('change', e => { addFiles(e.target.files, 'overlay'); e.target.value = ''; });
$('#v-music').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; say('Opening the music…'); try { const m = await addMedia(f, isVid(f) ? 'video' : 'audio'); const a = addAudio(m, 'music'); commit(true); refresh(); select({ type: 'audio', id: a.id }); say(''); } catch (err) { say(err.message, true); } });
const drop = $('#drop'); ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); })); ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); })); drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));

function addText(over = {}) {
  const l = { id: uid('l'), kind: 'text', start: player.t, dur: 3, x: 0, y: 0, scale: 1, angle: 0, opacity: 1, kf: [], animIn: 'pop', animOut: 'fade', loop: 'none', inDur: .5, outDur: .4,
    text: { str: 'Your text', font: 'Montserrat', size: 110, color: '#ffffff', strokeW: 0, stroke: '#000000', bg: null, shadow: 'rgba(0,0,0,.5)', align: 'center', weight: 800, ...savedStyle() }, ...over };
  loadFont(l.text.font).then(() => player.draw()); P.layers.push(l); commit(true); sel = { type: 'layer', id: l.id }; refresh(); renderTools(); openText(l); return l;
}
function savedStyle() { try { const v = JSON.parse(localStorage.getItem('ve-style') || 'null'); if (!v || typeof v !== 'object') return {}; const o = {}; ['font', 'size', 'color', 'strokeW', 'stroke', 'bg', 'shadow', 'glow', 'hi', 'words', 'upper', 'italic', 'weight', 'spacing', 'align'].forEach(k => { if (k in v && (typeof v[k] === 'string' || typeof v[k] === 'number' || typeof v[k] === 'boolean' || v[k] === null)) o[k] = typeof v[k] === 'string' ? v[k].slice(0, 40) : v[k]; }); if (o.font && !FONTS[o.font]) delete o.font; return o; } catch (e) { return {}; } }
function addAdjust() { const l = { id: uid('l'), kind: 'adjust', start: player.t, dur: Math.max(2, total(P) - player.t) || 5, filter: 'cine', fstr: 1, adj: { ...ADJ0 } }; P.layers.push(l); commit(true); sel = { type: 'layer', id: l.id }; refresh(); renderTools(); openFilters(l); }

// ── clip actions ──
function clipAt(c) { return layout(P).find(o => o.c === c); }
function splitClip(c) {
  const o = clipAt(c), lt = player.t - o.start; if (lt < .1 || lt > o.dur - .1) return say('Move the playhead inside the clip to split it.', true);
  const m = media.get(c.media), s = m.kind === 'image' ? lt : srcAt(c, lt).s, b = JSON.parse(JSON.stringify(c)); b.id = uid('c');
  if (m.kind === 'image') { b.out = c.out - lt; c.out = lt; } else { c.out = s; b.in = s; } b.kf = []; c.kf = (c.kf || []).filter(k => k.t < lt); c.trans = null;
  P.main.splice(P.main.indexOf(c) + 1, 0, b); commit(true); say(''); select({ type: 'clip', id: b.id });
}
function dupClip(c) { const b = JSON.parse(JSON.stringify(c)); b.id = uid('c'); P.main.splice(P.main.indexOf(c) + 1, 0, b); commit(true); select({ type: 'clip', id: b.id }); }
function moveClip(c, d) { const i = P.main.indexOf(c), j = i + d; if (j < 0 || j >= P.main.length) return; P.main.splice(i, 1); P.main.splice(j, 0, c); commit(true); refresh(); }
function delClip(c) { P.main = P.main.filter(x => x !== c); commit(true); select(null); refresh(); sizeCanvas(); }
function splitLayer(l) { const lt = player.t - l.start; if (lt < .1 || lt > l.dur - .1) return say('Move the playhead inside it to split.', true); const b = JSON.parse(JSON.stringify(l)); b.id = uid('l'); b.start = player.t; b.dur = l.dur - lt; l.dur = lt; if (l.kind === 'overlay') { const sp = l.speed || 1; b.in = (l.in || 0) + lt * sp; l.out = b.in; } b.kf = []; P.layers.push(b); commit(true); select({ type: 'layer', id: b.id }); }
function splitAudio(a) { const lt = player.t - a.start, d = aDur(a); if (lt < .1 || lt > d - .1) return say('Move the playhead inside the sound to split it.', true); const s = a.in + lt * (a.speed || 1), b = { ...a, id: uid('a'), start: player.t, in: s }; a.out = s; a.fadeOut = 0; b.fadeIn = 0; P.audio.push(b); commit(true); select({ type: 'audio', id: b.id }); }
async function freeze(c) {
  const o = clipAt(c), lt = player.t - o.start; if (lt < 0 || lt > o.dur) return; const m = media.get(c.media), v = document.createElement('video'); v.muted = true; v.src = m.url; await new Promise(r => { v.onloadeddata = r; setTimeout(r, 3000); });
  v.currentTime = srcAt(c, lt).s; await new Promise(r => { v.onseeked = r; setTimeout(r, 2000); }); const k = Math.min(1, 2160 / Math.max(m.w, m.h)), oc = new OffscreenCanvas(Math.round(m.w * k), Math.round(m.h * k)); oc.getContext('2d').drawImage(v, 0, 0, oc.width, oc.height);
  const fm = await addBitmap(oc.transferToImageBitmap(), 'Freeze frame'); v.removeAttribute('src'); v.load();
  if (lt > .1 && lt < o.dur - .1) splitClip(c); const i = P.main.indexOf(c) + 1, f = newClip(fm, { out: 2, kb: 'none', filter: c.filter, adj: { ...c.adj }, crop: { ...c.crop }, rot: c.rot, flipH: c.flipH, fit: c.fit, scale: c.scale, x: c.x, y: c.y });
  P.main.splice(lt > .1 ? i : i - 1, 0, f); commit(true); refresh(); say('Added a 2-second freeze frame.');
}
async function reverseClip(c) {
  const m = media.get(c.media); say('Reversing… 0%'); try { const blob = await reverseMedia(m, c.in, c.out, p => say('Reversing… ' + Math.round(p * 100) + '%')); const nm = await addBlob(blob, 'reversed-' + m.name.replace(/\.[^.]*$/, '') + '.mp4', 'video'); c.media = nm.id; c.in = 0; c.out = nm.duration; c.curve = null; thumbs(nm).then(renderTimelineSoon); commit(true); refresh(); say('Reversed.'); } catch (e) { say(e.message, true); }
}
function extractAudio(c) { const m = media.get(c.media), o = clipAt(c), a = { id: uid('a'), kind: 'music', media: m.id, start: o.start, in: c.in, out: c.out, vol: c.vol, fadeIn: 0, fadeOut: 0, speed: c.speed }; c.mute = true; P.audio.push(a); peaks(m).then(renderTimelineSoon); commit(true); refresh(); say('The sound is now its own track below, and the clip is muted.'); }

// keyframes
function kfHere() { const it = find(sel); if (!it || (sel.type !== 'clip' && sel.type !== 'layer')) return null; const st = sel.type === 'clip' ? (clipAt(it) || {}).start : it.start, lt = player.t - st; return (it.kf || []).find(k => Math.abs(k.t - lt) < .05); }
function toggleKf(it) { const st = sel.type === 'clip' ? clipAt(it).start : it.start, lt = player.t - st, k = kfHere(); if (k) it.kf = it.kf.filter(x => x !== k); else { setKf(it, lt); say('Keyframe added. Move the playhead, then move, resize or turn it to animate.'); } commit(true); renderTools(); renderTimeline(); player.draw(); }
const localT = it => player.t - (sel && sel.type === 'clip' ? (clipAt(it) || { start: 0 }).start : it.start);

// ── panels ──
function openCanvas() { const b = openSheet('Canvas'); choices(b, Object.fromEntries(Object.keys(RATIOS).map(k => [k, { n: k + ({ '9:16': ' · Tall, for stories and short videos', '1:1': ' · Square', '4:5': ' · Instagram', '16:9': ' · YouTube' }[k] || '') }])), P.ratio, k => { P.ratio = k; sizeCanvas(); }); }
function openBg() { const b = openSheet('Background'); choices(b, { blur: 'Blurred video', color: 'Colour', image: 'Picture' }, P.bg.type, k => { if (k === 'image') { $('#v-bgimg').click(); return; } P.bg.type = k; openBg(); });
  if (P.bg.type === 'blur') slider(b, 'Blur', P.bg.blur || 40, 5, 100, 1, v => { P.bg.blur = v; });
  if (P.bg.type === 'color') swatches(b, 'Colour', P.bg.color, c => { P.bg.color = c; }); }
$('#v-bgimg').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const m = await addMedia(f, 'image'); P.bg = { ...P.bg, type: 'image', media: m.id }; commit(true); player.draw(); openBg(); } catch (err) { say(err.message, true); } });
function openSpeed(c) { const b = openSheet('Speed'); const tabs = choices(b, { normal: 'Normal', curve: 'Curve' }, c.curve ? 'curve' : 'normal', k => { if (k === 'normal') c.curve = null; else c.curve = c.curve || 'montage'; openSpeed(c); refresh(); }); void tabs;
  if (c.curve) choices(b, { montage: 'Montage', hero: 'Hero', bullet: 'Bullet', jump: 'Jump cut', flashin: 'Flash in', flashout: 'Flash out' }, c.curve, k => { c.curve = k; refresh(); });
  slider(b, c.curve ? 'Overall speed' : 'Speed', c.speed, .1, 10, .05, v => { c.speed = v; renderTimelineSoon(); onTime(player.t); }, v => v.toFixed(2) + '×');
  el('p', 'note', b, 'Length now ' + fmt(clipDur(c)) + '. The voice keeps its normal pitch.'); }
function openASpeed(a) { const b = openSheet('Speed'); slider(b, 'Speed', a.speed || 1, .5, 2, .05, v => { a.speed = v; renderTimelineSoon(); }, v => v.toFixed(2) + '×'); }
function openVolume(it, type) { const b = openSheet('Volume'); slider(b, 'Volume', Math.round((it.vol ?? 1) * 100), 0, 200, 1, v => { it.vol = v / 100; it.mute = v === 0; renderTimelineSoon(); }, v => v + '%');
  slider(b, 'Fade in', it.fadeIn || 0, 0, 5, .1, v => { it.fadeIn = v; }, v => v.toFixed(1) + 's'); slider(b, 'Fade out', it.fadeOut || 0, 0, 5, .1, v => { it.fadeOut = v; }, v => v.toFixed(1) + 's'); void type; }
function openVFade(c) { const b = openSheet('Picture fade'); slider(b, 'Fade in from black', c.vfadeIn || 0, 0, 3, .1, v => { c.vfadeIn = v; }, v => v.toFixed(1) + 's'); slider(b, 'Fade out to black', c.vfadeOut || 0, 0, 3, .1, v => { c.vfadeOut = v; }, v => v.toFixed(1) + 's'); }
function openKb(c) { const b = openSheet('Photo motion'); choices(b, { none: 'Still', in: 'Zoom in', out: 'Zoom out', left: 'Pan left', right: 'Pan right' }, c.kb, k => { c.kb = k; });
  slider(b, 'Shown for', c.out - c.in, .5, 30, .1, v => { c.out = c.in + v; renderTimelineSoon(); }, v => v.toFixed(1) + 's'); }
// Filters in groups, each shown on a small picture of this frame
function openFilters(it) { const b = openSheet('Filters'), tabs = el('div', 'v-ftabs', b), g = el('div', 'v-grid filters', b), btns = {};
  let group = (FILTERS[it.filter] || {}).c || 'All';
  const keys = gname => Object.keys(FILTERS).filter(k => k === 'none' || gname === 'All' || FILTERS[k].c === gname);
  ['All', ...FILTER_GROUPS].forEach(n => { const t = el('button', 'v-ftab' + (n === group ? ' on' : ''), tabs, n); t.type = 'button'; t.addEventListener('click', () => { group = n; tabs.querySelectorAll('.v-ftab').forEach(x => x.classList.toggle('on', x === t)); show(); }); });
  const keep = [it.filter, it.fstr], [W0, H0] = [cv.width, cv.height], tw = 96, th = Math.max(54, Math.min(170, Math.round(tw * H0 / W0)));
  Object.keys(FILTERS).forEach(k => { const bt = el('button', 'v-ch v-fl' + (k === (it.filter || 'none') ? ' on' : ''), g); bt.type = 'button';
    const c = el('canvas', '', bt); c.width = tw; c.height = th; el('span', '', bt, FILTERS[k].n); btns[k] = bt;
    bt.addEventListener('click', () => { g.querySelectorAll('.v-ch').forEach(x => x.classList.toggle('on', x === bt)); it.filter = keep[0] = k; player.draw(); commit(true); }); });
  function show() { const ks = keys(group); Object.entries(btns).forEach(([k, bt]) => { bt.hidden = !ks.includes(k); }); }
  show();
  // draw the little pictures a few at a time, so the sheet opens at once
  const P0 = P, list = Object.keys(FILTERS); let n = 0;
  (function batch() { if (!b.isConnected || P !== P0) return; const end = Math.min(list.length, n + 8);
    for (; n < end; n++) { const k = list[n], x = btns[k].querySelector('canvas').getContext('2d'); it.filter = k; it.fstr = 1;
      try { x.fillStyle = '#05070d'; x.fillRect(0, 0, tw, th); drawFrame(x, P, player.t, player.srcFor, id => media.get(id), {}); } catch (e) { /* frame not ready yet */ } }
    it.filter = keep[0]; it.fstr = keep[1]; if (n < list.length) requestAnimationFrame(batch); })();
  slider(b, 'Strength', Math.round((it.fstr ?? 1) * 100), 0, 100, 1, v => { it.fstr = keep[1] = v / 100; }, v => v + '%'); }
function openAdjust(it) { const b = openSheet('Adjust'); it.adj = it.adj || { ...ADJ0 };
  const auto = el('button', 'btn ghost sm', b, 'Auto adjust'); auto.type = 'button'; auto.addEventListener('click', () => autoAdjust(it));
  [['br', 'Brightness', -60, 60], ['ct', 'Contrast', -60, 60], ['sa', 'Saturation', -100, 100], ['wa', 'Warmth', -60, 60], ['ti', 'Tint', -60, 60], ['hu', 'Hue', -180, 180], ['fd', 'Fade', 0, 60], ['vi', 'Vignette', 0, 90], ['gr', 'Grain', 0, 80], ['bl', 'Blur', 0, 100]]
    .forEach(([k, n, a, z]) => slider(b, n, it.adj[k] || 0, a, z, 1, v => { it.adj[k] = v; })); }
// auto adjust: stretch the frame's levels and even out its colour cast
function autoAdjust(it) {
  const s = document.createElement('canvas'); s.width = 64; s.height = 64; const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let lo = 255, hi = 0, r = 0, g = 0, bb = 0;
  const L = []; for (let i = 0; i < d.length; i += 4) { const l = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; L.push(l); r += d[i]; g += d[i + 1]; bb += d[i + 2]; } L.sort((a, b) => a - b); lo = L[Math.floor(L.length * .02)]; hi = L[Math.floor(L.length * .98)];
  const mid = (lo + hi) / 2; it.adj.br = clamp(Math.round((128 - mid) / 2.2), -30, 30); it.adj.ct = clamp(Math.round((200 / Math.max(40, hi - lo) - 1) * 40), -10, 40); it.adj.wa = clamp(Math.round((bb - r) / (L.length) / 1.5), -25, 25); it.adj.sa = 12; void g;
  commit(true); openAdjust(it); player.draw();
}
function openTransform(it, isClip) { const b = openSheet('Position and size'); const lt = () => localT(it), k = () => kfAt(it, lt());
  slider(b, 'Size', Math.round(k().scale * 100), 10, 400, 1, v => editProp(it, lt(), 'scale', v / 100), v => v + '%');
  slider(b, 'Left / right', Math.round(k().x * 100), -100, 100, 1, v => editProp(it, lt(), 'x', v / 100));
  slider(b, 'Up / down', Math.round(k().y * 100), -100, 100, 1, v => editProp(it, lt(), 'y', v / 100));
  slider(b, 'Turn', Math.round(k().angle), -180, 180, 1, v => editProp(it, lt(), 'angle', v), v => v + '°');
  slider(b, 'Opacity', Math.round(k().opacity * 100), 0, 100, 1, v => editProp(it, lt(), 'opacity', v / 100), v => v + '%');
  if (!isClip && it.kind === 'overlay') { slider(b, 'Border', it.border || 0, 0, 30, 1, v => { it.border = v; }); swatches(b, 'Border colour', it.borderColor || '#ffffff', c => { it.borderColor = c; }); }
  const r = el('button', 'btn ghost sm', b, 'Reset'); r.type = 'button'; r.addEventListener('click', () => { Object.assign(it, { scale: 1, x: 0, y: 0, angle: 0, opacity: 1, kf: [] }); commit(true); openTransform(it, isClip); player.draw(); });
  el('p', 'note', b, 'Tip: you can also drag it on the preview. Add keyframes to animate it.'); }
function openCrop(it) { const b = openSheet('Crop'); it.crop = it.crop || { l: 0, t: 0, r: 0, b: 0 }; [['l', 'Left'], ['r', 'Right'], ['t', 'Top'], ['b', 'Bottom']].forEach(([k, n]) => slider(b, n, Math.round(it.crop[k] * 100), 0, 45, 1, v => { it.crop[k] = v / 100; }, v => v + '%')); }
function openTrans(c) { const b = openSheet('Transition'); choices(b, { none: 'None', ...TRANS }, c.trans ? c.trans.type : 'none', k => { c.trans = k === 'none' ? null : { type: k, dur: c.trans ? c.trans.dur : .6 }; refresh(); openTrans(c); });
  if (c.trans) { slider(b, 'Length', c.trans.dur, .2, TRANS_MAX(c), .1, v => { c.trans.dur = v; renderTimelineSoon(); }, v => v.toFixed(1) + 's');
    const all = el('button', 'btn ghost sm', b, 'Use on every cut'); all.type = 'button'; all.addEventListener('click', () => { P.main.slice(0, -1).forEach(x => { x.trans = { ...c.trans }; }); commit(true); refresh(); say('Added to every cut.'); }); }
  const t = clipAt(c); if (t) setTime(t.start + t.dur - (c.trans ? c.trans.dur : 0) - .2); }

// text
function openText(l) { const b = openSheet('Text'); const ta = el('textarea', 'v-ta', b); ta.value = l.text.str; ta.maxLength = 500; ta.rows = 3; ta.addEventListener('input', () => { l.text.str = ta.value; player.draw(); renderTimelineSoon(); commit(); }); setTimeout(() => ta.focus(), 50);
  const fg = el('div', 'v-grid fonts', b); Object.keys(FONTS).forEach(f => { const x = el('button', 'v-ch' + (l.text.font === f ? ' on' : ''), fg, 'Aa ' + f); x.type = 'button'; x.style.fontFamily = `"${f}", Inter`; loadFont(f).then(() => { x.style.fontFamily = `"${f}", Inter`; });
    x.addEventListener('click', () => { l.text.font = f; fg.querySelectorAll('.v-ch').forEach(y => y.classList.toggle('on', y === x)); loadFont(f).then(() => player.draw()); commit(true); }); });
  slider(b, 'Size', l.text.size, 20, 300, 1, v => { l.text.size = v; }); swatches(b, 'Colour', l.text.color, c => { l.text.color = c; });
  choices(b, { left: '⯇ Left', center: '≡ Centre', right: 'Right ⯈' }, l.text.align, k => { l.text.align = k; }); }
function openTextStyle(l) { const b = openSheet('Text style'); const T = l.text;
  el('h4', '', b, 'Ready-made'); choices(b, Object.fromEntries(Object.entries(CAPTION_STYLES).map(([k, v]) => [k, v.n])), null, k => { const s = CAPTION_STYLES[k]; Object.assign(T, { stroke: null, strokeW: 0, bg: null, glow: null, hi: null, upper: false, words: false }, s); delete T.n; loadFont(T.font).then(() => player.draw()); if (s.animIn) l.animIn = s.animIn; openTextStyle(l); });
  swatches(b, 'Outline', T.strokeW ? T.stroke : null, c => { if (c) { T.stroke = c; T.strokeW = T.strokeW || 8; } else T.strokeW = 0; }, true);
  slider(b, 'Outline width', T.strokeW || 0, 0, 30, 1, v => { T.strokeW = v; });
  swatches(b, 'Background', T.bg, c => { T.bg = c ? c + 'cc' : null; }, true); swatches(b, 'Shadow', T.shadow ? '#000000' : null, c => { T.shadow = c ? c + '99' : null; }, true);
  swatches(b, 'Glow', T.glow, c => { T.glow = c; }, true); swatches(b, 'Highlight the word being said', T.hi, c => { T.hi = c; T.words = !!c; }, true);
  slider(b, 'Letter spacing', T.spacing || 0, -10, 40, 1, v => { T.spacing = v; }); slider(b, 'Weight', T.weight || 700, 300, 900, 100, v => { T.weight = v; });
  toggle(b, 'CAPITALS', T.upper, v => { T.upper = v; }); toggle(b, 'Italic', T.italic, v => { T.italic = v; });
  const save = el('button', 'btn ghost sm', b, 'Use this style for new text'); save.type = 'button'; save.addEventListener('click', () => { try { localStorage.setItem('ve-style', JSON.stringify({ ...T, str: undefined })); say('Saved. New text will use this style.'); } catch (e) { say('This browser didn’t let the style be saved.', true); } }); }
function openAnim(l) { const b = openSheet('Animation'); el('h4', '', b, 'In'); choices(b, TEXT_IN, l.animIn || 'none', k => { l.animIn = k; setTime(l.start); player.play(); });
  slider(b, 'In length', l.inDur ?? .5, .1, 3, .1, v => { l.inDur = v; }, v => v.toFixed(1) + 's');
  el('h4', '', b, 'Out'); choices(b, TEXT_OUT, l.animOut || 'none', k => { l.animOut = k; setTime(Math.max(l.start, l.start + l.dur - 1)); player.play(); });
  slider(b, 'Out length', l.outDur ?? .4, .1, 3, .1, v => { l.outDur = v; }, v => v.toFixed(1) + 's');
  el('h4', '', b, 'Loop'); choices(b, TEXT_LOOP, l.loop || 'none', k => { l.loop = k; }); }

// captions
function openCaptions() { const b = openSheet('Captions');
  el('p', 'note', b, 'Type what’s said while the video plays, or open a subtitle file. Automatic captions would need your sound sent to a server, so they aren’t here: everything stays on your device.');
  const row = el('div', 'v-row', b), inp = el('input', '', row); inp.type = 'text'; inp.maxLength = 200; inp.placeholder = 'Caption at the playhead'; const add = el('button', 'btn', row, 'Add'); add.type = 'button';
  const st = el('select', '', b); Object.entries(CAPTION_STYLES).forEach(([k, v]) => { const o = el('option', '', st, v.n); o.value = k; }); st.value = 'bold';
  const mk = (str, start, dur) => { const s = CAPTION_STYLES[st.value], l = { id: uid('l'), kind: 'text', caption: true, start, dur, x: 0, y: .28, scale: 1, angle: 0, opacity: 1, kf: [], animIn: s.animIn || 'pop', animOut: 'none', loop: 'none', inDur: .25, outDur: .2, text: { str, align: 'center', ...s } }; delete l.text.n; loadFont(l.text.font).then(() => player.draw()); P.layers.push(l); return l; };
  add.addEventListener('click', () => { const v = inp.value.trim(); if (!v) return; const prev = P.layers.filter(l => l.caption && l.start < player.t && l.start + l.dur > player.t); prev.forEach(p => { p.dur = player.t - p.start; }); mk(v, player.t, 2.5); inp.value = ''; commit(true); refresh(); inp.focus(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add.click(); } });
  const imp = el('label', 'btn ghost sm', b, 'Open .srt or .vtt'); imp.htmlFor = 'v-srt';
  const all = el('button', 'btn ghost sm', b, 'Apply this style to all captions'); all.type = 'button'; all.addEventListener('click', () => { const s = CAPTION_STYLES[st.value]; P.layers.filter(l => l.caption).forEach(l => { const str = l.text.str; l.text = { str, align: 'center', ...s }; delete l.text.n; }); loadFont(CAPTION_STYLES[st.value].font).then(() => player.draw()); commit(true); refresh(); });
  $('#v-srt').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || f.size > 2e6) return; const txt = await f.text(), cues = parseSubs(txt); cues.forEach(c => mk(c.t, c.s, c.e - c.s)); commit(true); refresh(); say(cues.length + ' captions added.'); };
}
function parseSubs(txt) { const out = [], ts = s => { const m = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/.exec(s); return m ? (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(3, '0') / 1000 : NaN; };
  txt.replace(/\r/g, '').split(/\n\n+/).forEach(bl => { const lines = bl.split('\n'), i = lines.findIndex(l => l.includes('-->')); if (i < 0) return; const [a, b] = lines[i].split('-->'), s = ts(a), e = ts(b), t = lines.slice(i + 1).join('\n').replace(/<[^>]*>/g, '').trim().slice(0, 500); if (Number.isFinite(s) && Number.isFinite(e) && t) out.push({ s, e, t }); });
  return out.slice(0, 2000); }

// stickers
const EMOJI = '😀 😂 🥹 😍 🤩 😎 🥳 😭 😡 🤯 😴 🤔 🫶 👍 👏 🙌 💪 🙏 👀 🔥 ✨ ⭐ 🌟 💯 ❤️ 💙 💚 💛 🧡 💜 🖤 🤍 💔 💥 💫 🎉 🎊 🎁 🎂 🎈 🏆 🥇 🎯 🚀 ⚡ 🌈 ☀️ 🌙 ❄️ 🌸 🌹 🍀 🍕 🍔 🍟 ☕ 🧋 🍿 🎵 🎶 🎧 🎤 📸 🎬 📱 💻 💸 💰 📈 ✅ ❌ ⚠️ ❓ ❗ 👉 👈 👆 👇 💬 🗯️ 🐶 🐱 🦊 🐼 🦄 🐝 🌊 🏖️ ✈️ 🏠 🇨🇦 🇰🇷 🇺🇸 🇬🇧 🇮🇳'.split(' ');
function openStickers(l) { const b = openSheet('Stickers');
  const pick = st => { if (l) { l.sticker = st; commit(true); refresh(); return; } const n = { id: uid('l'), kind: 'sticker', start: player.t, dur: 3, x: 0, y: -.1, scale: 1, angle: 0, opacity: 1, kf: [], animIn: 'pop', animOut: 'fade', loop: 'none', sticker: st }; P.layers.push(n); commit(true); sel = { type: 'layer', id: n.id }; refresh(); renderTools(); closeSheet(); };
  el('h4', '', b, 'Shapes'); const sg = el('div', 'v-emoji', b); Object.entries(SHAPES).forEach(([k, v]) => { const x = el('button', '', sg, v); x.type = 'button'; x.addEventListener('click', () => pick({ shape: k, color: '#7FE3D0' })); });
  el('h4', '', b, 'Emoji'); const eg = el('div', 'v-emoji', b); EMOJI.forEach(e => { const x = el('button', '', eg, e); x.type = 'button'; x.addEventListener('click', () => pick({ emoji: e })); });
  if (l && l.sticker.shape) swatches(b, 'Colour', l.sticker.color, c => { l.sticker.color = c; }); }
// overlays
function openMask(l) { const b = openSheet('Mask'); choices(b, { none: 'None', round: 'Rounded', circle: 'Circle', heart: 'Heart', star: 'Star', line: 'Band' }, l.mask || 'none', k => { l.mask = k; }); }
function openBlend(l) { const b = openSheet('Blend'); choices(b, { 'source-over': 'Normal', screen: 'Screen', multiply: 'Multiply', overlay: 'Overlay', lighten: 'Lighten', darken: 'Darken', 'soft-light': 'Soft light', 'hard-light': 'Hard light', difference: 'Difference', 'color-dodge': 'Dodge' }, l.blend || 'source-over', k => { l.blend = k; });
  slider(b, 'Opacity', Math.round((l.opacity ?? 1) * 100), 0, 100, 1, v => editProp(l, localT(l), 'opacity', v / 100), v => v + '%'); }
function openChroma(l) { const b = openSheet('Green screen'); l.chroma = l.chroma || { on: false, color: '#00ff00', sim: 40, smooth: 20 };
  toggle(b, 'Remove a colour', l.chroma.on, v => { l.chroma.on = v; }); swatches(b, 'Colour to remove', l.chroma.color, c => { l.chroma.color = c || '#00ff00'; });
  const pk = el('button', 'btn ghost sm', b, 'Pick it from the preview'); pk.type = 'button'; pk.addEventListener('click', () => { say('Tap the colour to remove in the preview.'); picking = c => { l.chroma.color = c; l.chroma.on = true; commit(true); openChroma(l); player.draw(); say(''); }; });
  slider(b, 'Strength', l.chroma.sim, 1, 100, 1, v => { l.chroma.sim = v; }); slider(b, 'Soft edges', l.chroma.smooth, 0, 60, 1, v => { l.chroma.smooth = v; }); }
let picking = null;
// effects
function openEffects(l) { const b = openSheet('Effects'); choices(b, EFFECTS, l ? l.type : null, k => { if (l) { l.type = k; refresh(); return; } const n = { id: uid('l'), kind: 'effect', type: k, start: player.t, dur: 2, amount: 60, beat: false }; P.layers.push(n); commit(true); sel = { type: 'layer', id: n.id }; refresh(); renderTools(); openEffects(n); }, 'fx');
  if (l) slider(b, 'Amount', l.amount ?? 60, 0, 100, 1, v => { l.amount = v; }, v => v + '%'); }
// sound
function openSfx() { const b = openSheet('Sound effects'); const g = el('div', 'v-grid', b); Object.entries(SFX).forEach(([k, n]) => { const x = el('button', 'v-ch', g, '▶ ' + n); x.type = 'button';
  x.addEventListener('click', async () => { const m = await addBlob(sfx(k), n + '.wav', 'audio'); const a = addAudio(m, 'sfx'); a.fadeOut = 0; commit(true); refresh(); const au = new Audio(m.url); au.play().catch(() => {}); }); });
  el('p', 'note', b, 'Each sound is made on your device and added at the playhead.'); }
let rec = null;
function openVoice() { const b = openSheet('Voice-over'); const lvl = el('div', 'v-lvl', b), bar = el('i', '', lvl), go = el('button', 'btn', b, '● Record from the playhead'); go.type = 'button';
  el('p', 'note', b, 'The video plays silently while you talk. Your voice stays on this device.');
  go.addEventListener('click', async () => {
    if (rec) { const r = rec; rec = null; player.pause(); go.textContent = '● Record from the playhead'; const blob = await r.h.stop(); try { const m = await addBlob(blob, 'Voice ' + (P.audio.filter(a => a.kind === 'voice').length + 1) + '.' + (blob.type.includes('mp4') ? 'm4a' : 'webm'), 'audio'); const a = addAudio(m, 'voice', r.at); a.out = Math.min(m.duration, (performance.now() - r.t0) / 1000); commit(true); refresh(); select({ type: 'audio', id: a.id }); } catch (e) { say(e.message, true); } return; }
    try { const h = await recordVoice(v => { bar.style.width = Math.round(v * 100) + '%'; }); rec = { h, at: player.t, t0: performance.now() }; go.textContent = '■ Stop'; const keep = P.main.map(c => c.mute); P.main.forEach(c => { c.mute = true; }); player.play(); player.onEnd = () => { P.main.forEach((c, i) => { c.mute = keep[i]; }); if (rec) go.click(); }; }
    catch (e) { say('The microphone isn’t available. Allow it for this site and try again.', true); } }); }
function openBeats() { const b = openSheet('Beats'); el('p', 'note', b, 'Beat marks show on the timeline. Effects can pulse on them, and dragged items snap to them.');
  const music = P.audio.find(a => a.kind === 'music'); const auto = el('button', 'btn', b, music ? 'Find the beats in the music' : 'Add music first'); auto.type = 'button'; auto.disabled = !music; auto.addEventListener('click', () => beatsFrom(music));
  const tap = el('button', 'btn ghost', b, 'Add a beat at the playhead'); tap.type = 'button'; tap.addEventListener('click', () => { P.beats.push(player.t); P.beats.sort((a, c) => a - c); commit(true); renderTimeline(); });
  const clr = el('button', 'btn ghost sm', b, 'Clear beats'); clr.type = 'button'; clr.addEventListener('click', () => { P.beats = []; commit(true); renderTimeline(); });
  const fx = el('button', 'btn ghost sm', b, 'Add a zoom pulse on every beat'); fx.type = 'button'; fx.addEventListener('click', () => { if (!P.beats.length) return say('Find or add beats first.', true); P.layers.push({ id: uid('l'), kind: 'effect', type: 'zoom', start: 0, dur: total(P), amount: 60, beat: true }); commit(true); refresh(); }); }
async function beatsFrom(a) { if (!a) return; say('Listening for the beat…'); const m = media.get(a.media), bt = await findBeats(m, a.in, a.out); P.beats = bt.map(t => a.start + (t - a.in) / (a.speed || 1)).filter(t => t >= 0); commit(true); renderTimeline(); say(P.beats.length ? P.beats.length + ' beats found.' : 'No clear beat found.', !P.beats.length); }

// ── projects saved on this device (IndexedDB, only when asked) ──
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('drakiverse-editor', 1); r.onupgradeneeded = () => { r.result.createObjectStore('projects'); r.result.createObjectStore('files'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
const tx = (db, st, mode, fn) => new Promise((res, rej) => { const t = db.transaction(st, mode), out = fn(t); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); });
async function saveProject(name) { const db = await idb(), used = new Set([...JSON.stringify(P).matchAll(/"(m[0-9a-z]+)"/g)].map(m => m[1]));
  await tx(db, ['files'], 'readwrite', t => { used.forEach(id => { const m = media.get(id); if (!m) return; t.objectStore('files').put({ kind: m.kind, name: m.name, blob: m.file || null }, id); }); });
  await tx(db, ['projects'], 'readwrite', t => t.objectStore('projects').put({ name, when: Date.now(), P }, name)); }
async function listProjects() { const db = await idb(); return new Promise(res => { const out = [], r = db.transaction('projects').objectStore('projects').openCursor(); r.onsuccess = () => { const c = r.result; if (c) { out.push(c.value); c.continue(); } else res(out.sort((a, b) => b.when - a.when)); }; r.onerror = () => res([]); }); }
async function loadProject(rec) { const db = await idb(), ids = new Set([...JSON.stringify(rec.P).matchAll(/"(m[0-9a-z]+)"/g)].map(m => m[1]));
  for (const id of ids) { if (media.has(id)) continue; const f = await new Promise(r => { const q = db.transaction('files').objectStore('files').get(id); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); if (!f || !f.blob) continue; try { const m = await addMedia(new File([f.blob], f.name, { type: f.blob.type }), f.kind); media.delete(m.id); m.id = id; media.set(id, m); } catch (e) { /* a missing file is skipped */ } }
  P = rec.P; hist.u = []; hist.r = []; hist.last = JSON.stringify(P); select(null); refresh(); sizeCanvas(); }
function openProjects() { const b = openSheet('Projects'); el('p', 'note', b, 'Projects are kept only in this browser on this device, and only when you tap Save.');
  const row = el('div', 'v-row', b), nm = el('input', '', row); nm.type = 'text'; nm.maxLength = 40; nm.value = 'My video'; const sv = el('button', 'btn', row, 'Save'); sv.type = 'button';
  sv.addEventListener('click', async () => { try { await saveProject(nm.value.trim().slice(0, 40) || 'My video'); say('Saved on this device.'); openProjects(); } catch (e) { say('This browser didn’t allow saving. It may be in private mode or out of space.', true); } });
  const nw = el('button', 'btn ghost sm', b, 'Start a new video'); nw.type = 'button'; nw.addEventListener('click', () => { P = newProject(); hist.commit(); select(null); refresh(); sizeCanvas(); });
  listProjects().then(list => { if (!list.length) return; el('h4', '', b, 'Saved'); list.forEach(p => { const r = el('div', 'v-proj', b); el('span', '', r, p.name); el('small', '', r, new Date(p.when).toLocaleString());
    const o = el('button', 'btn ghost sm', r, 'Open'); o.type = 'button'; o.addEventListener('click', () => loadProject(p).then(() => say('Opened.')));
    const d = el('button', 'btn ghost sm', r, '✕'); d.type = 'button'; d.setAttribute('aria-label', 'Delete'); d.addEventListener('click', async () => { const db = await idb(); await tx(db, ['projects'], 'readwrite', t => t.objectStore('projects').delete(p.name)); openProjects(); }); }); }).catch(() => {}); }

// ── preview gestures: tap to pick a layer, drag to move, pinch to resize and turn ──
{ const pts = new Map(); let g0 = null;
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
    if (picking) { const x = cv.getContext('2d').getImageData(Math.floor(nx * cv.width), Math.floor(ny * cv.height), 1, 1).data; const f = picking; picking = null; f('#' + [x[0], x[1], x[2]].map(v => v.toString(16).padStart(2, '0')).join('')); return; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId);
    if (pts.size === 1) { if (!player.playing) { const h = hitLayer(P, player.t, nx, ny); if (h && !isSel('layer', h.id)) select({ type: 'layer', id: h.id }); else if (!h && !(sel && sel.type === 'clip')) { const o = layout(P).find(o => player.t >= o.start && player.t < o.start + o.dur); if (o && !sel) select({ type: 'clip', id: o.c.id }); } } }
    const it = find(sel); if (!it || (sel.type !== 'layer' && sel.type !== 'clip') || it.kind === 'effect' || it.kind === 'adjust') { g0 = null; return; }
    const lt = localT(it), k = kfAt(it, lt), ps = [...pts.values()]; g0 = { it, lt, k, ps: ps.map(p => ({ ...p })), d: ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0, a: ps.length > 1 ? Math.atan2(ps[1].y - ps[0].y, ps[1].x - ps[0].x) : 0 };
  });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId) || !g0) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const r = cv.getBoundingClientRect(), ps = [...pts.values()], { it, lt, k } = g0;
    if (ps.length === 1 && g0.ps.length === 1) { editProp(it, lt, 'x', clamp(k.x + (ps[0].x - g0.ps[0].x) / r.width, -1, 1)); editProp(it, lt, 'y', clamp(k.y + (ps[0].y - g0.ps[0].y) / r.height, -1, 1)); }
    else if (ps.length > 1 && g0.d) { const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), a = Math.atan2(ps[1].y - ps[0].y, ps[1].x - ps[0].x); editProp(it, lt, 'scale', clamp(k.scale * d / g0.d, .05, 8)); editProp(it, lt, 'angle', k.angle + (a - g0.a) * 180 / Math.PI); }
    player.draw(); });
  const end = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (g0) { commit(true); if (pts.size) { const it = g0.it, lt = localT(it), ps = [...pts.values()]; g0 = { it, lt, k: kfAt(it, lt), ps: ps.map(p => ({ ...p })), d: 0, a: 0 }; } else g0 = null; } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { const it = find(sel); if (!it || sel.type === 'audio') return; e.preventDefault(); const lt = localT(it), k = kfAt(it, lt); editProp(it, lt, 'scale', clamp(k.scale * (e.deltaY < 0 ? 1.06 : 1 / 1.06), .05, 8)); player.draw(); commit(); }, { passive: false }); }

// ── top bar ──
$('#v-play').addEventListener('click', () => { if (player.playing) player.pause(); else { ctx(); player.play(); } });
player.onEnd = null; const syncPlay = () => { $('#v-play').textContent = player.playing ? '❚❚' : '▶'; requestAnimationFrame(syncPlay); }; syncPlay();
$('#v-undo').addEventListener('click', () => { if (hist.undo()) { updUndo(); refresh(); sizeCanvas(); } }); $('#v-redo').addEventListener('click', () => { if (hist.redo()) { updUndo(); refresh(); sizeCanvas(); } });
$('#v-kf').addEventListener('click', () => { const it = find(sel); if (it && (sel.type === 'clip' || sel.type === 'layer')) toggleKf(it); else say('Select a clip, text, sticker or overlay first.'); });
$('#v-full').addEventListener('click', () => { const s = $('#ved'); if (document.fullscreenElement) document.exitFullscreen(); else if (s.requestFullscreen) s.requestFullscreen().catch(() => {}); });
document.addEventListener('keydown', e => { if (/input|textarea|select/i.test(e.target.tagName)) return; if (e.code === 'Space') { e.preventDefault(); $('#v-play').click(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); (e.shiftKey ? $('#v-redo') : $('#v-undo')).click(); } else if (e.key === 'Delete' || e.key === 'Backspace') { const b = [...toolsBox.querySelectorAll('.v-tool')].find(x => x.textContent.includes('Delete')); if (b) b.click(); } else if (e.key === 's' && sel && sel.type === 'clip') splitClip(find(sel)); });

// ── export ──
$('#v-export').addEventListener('click', openExport);
async function openExport() {
  if (!P.main.length && !P.layers.length) return say('Add a clip first.', true); player.pause(); const b = openSheet('Export');
  const opts = { short: 1080, fps: 30, quality: 1 };
  el('h4', '', b, 'Resolution'); choices(b, { 480: '480p', 720: '720p', 1080: '1080p', 1440: '2K', 2160: '4K' }, '1080', k => { opts.short = +k; est(); });
  el('h4', '', b, 'Frame rate'); choices(b, { 24: '24', 30: '30', 60: '60' }, '30', k => { opts.fps = +k; est(); });
  el('h4', '', b, 'Quality'); choices(b, { .6: 'Smaller file', 1: 'Recommended', 1.6: 'Higher' }, '1', k => { opts.quality = +k; est(); });
  const info = el('p', 'note', b), go = el('button', 'btn', b, 'Make my video'); go.type = 'button'; const prog = el('div', 'v-prog', b), bar = el('i', '', prog); prog.hidden = true; const res = el('div', 'v-res', b);
  const est = async () => { const [w, h] = frameSize(P, opts.short), T = total(P), mb = w * h * opts.fps * .09 * opts.quality * T / 8 / 1e6 + T * .024; const fast = await canFast(w, h, opts.fps); info.textContent = w + ' × ' + h + ' · ' + fmt(T, 0) + ' · about ' + Math.max(1, Math.round(mb)) + ' MB. ' + (fast ? 'Makes an MP4, usually faster than the video plays.' : 'This browser records in real time, so it takes as long as the video.'); };
  est(); let ab = null;
  go.addEventListener('click', async () => {
    if (ab) { ab.abort(); return; } ab = new AbortController(); go.textContent = 'Stop'; prog.hidden = false; res.textContent = '';
    try { const r = await exportVideo(P, { ...opts, signal: ab.signal, onTick: p => { bar.style.width = Math.round(p * 100) + '%'; }, onStage: s => say(s) });
      say('Done! ' + r.w + ' × ' + r.h + ' · ' + (r.blob.size / 1048576).toFixed(1) + ' MB'); const v = el('video', 'v-out', res); v.controls = true; v.playsInline = true; v.src = URL.createObjectURL(r.blob);
      const name = 'drakiverse-video-' + new Date().toISOString().slice(0, 10) + '.' + r.ext, row = el('div', 'v-row', res), dl = el('button', 'btn', row, 'Save to device'); dl.type = 'button'; dl.addEventListener('click', () => download(r.blob, name));
      const f = new File([r.blob], name, { type: r.blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { const sh = el('button', 'btn ghost', row, 'Share'); sh.type = 'button'; sh.addEventListener('click', () => navigator.share({ files: [f] }).catch(() => {})); }
      requestAnimationFrame(() => res.scrollIntoView({ behavior: 'smooth', block: 'nearest' })); }
    catch (e) { say(e.message === 'stopped' ? 'Stopped.' : (e.message || 'Sorry, the video couldn’t be made.'), e.message !== 'stopped'); }
    ab = null; go.textContent = 'Make my video'; prog.hidden = true; bar.style.width = '0'; });
}

function refresh() { $('#v-empty').hidden = !!(P.main.length || P.layers.length); renderTimeline(); onTime(player.t); player.seek(player.t); }
renderTools(); refresh(); updUndo();
addEventListener('beforeunload', e => { if (P.main.length || P.layers.length) { e.preventDefault(); e.returnValue = ''; } });
