/* Audio editor: several tracks of sound on a timeline. Cut, split, move, trim, fade, change volume, record your voice,
   and apply noise reduction, voice or music only, echo, reverb, EQ, speed, reverse and "make louder". Saves WAV or M4A.
   All in this tab; nothing is uploaded. */
import { $, el, download, fmtSize } from './common.js';
import { makeShell, sayer, at } from './shell.js';
import { recordVoice } from './ve/audio.js';
import * as K from './audiokit.js';

const say = sayer(), cv = $('#ae-cv'), x = cv.getContext('2d'), stage = $('#ae-stage');
let tracks = [], sel = null, zoom = 60, scroll = 0, head = 0, playing = false, nodes = [], t0 = 0, h0 = 0, seq = 0, recording = null;
const nid = () => 'c' + (++seq), ROW = 74, RULER = 26, COLORS = ['#2ec4b6', '#5EC8FF', '#ff6a88', '#ffb03c', '#b388ff', '#8fff8a'];
const snap = () => tracks.map(t => ({ ...t, clips: t.clips.map(c => ({ ...c })) }));
let U = [], R = [], last = [];
function commit() { U.push(last); if (U.length > 50) U.shift(); R.length = 0; last = snap(); upd(); }
function upd() { $('#ae-undo').disabled = !U.length; $('#ae-redo').disabled = !R.length; }
$('#ae-undo').addEventListener('click', () => { if (!U.length) return; R.push(last); last = U.pop(); tracks = last.map(t => ({ ...t, clips: t.clips.map(c => ({ ...c })) })); sel = null; stop(); tools(); draw(); upd(); });
$('#ae-redo').addEventListener('click', () => { if (!R.length) return; U.push(last); last = R.pop(); tracks = last.map(t => ({ ...t, clips: t.clips.map(c => ({ ...c })) })); sel = null; stop(); tools(); draw(); upd(); });
const SH = makeShell('ae', { onChange: () => draw(), history: false });
const dur = c => (c.out - c.in), end = () => Math.max(0, ...tracks.flatMap(t => t.clips.map(c => c.start + dur(c))));
const clipOf = id => { for (const t of tracks) { const c = t.clips.find(c => c.id === id); if (c) return [t, c]; } return [null, null]; };

// ── adding sound ──
function newTrack(name) { const t = { id: 'T' + (++seq), name: name || 'Track ' + (tracks.length + 1), vol: 1, mute: false, color: COLORS[tracks.length % COLORS.length], clips: [] }; tracks.push(t); return t; }
async function addFile(f, track) { if (f.size > 300e6) return say('That file is over 300 MB.', true); say('Opening ' + f.name + '…');
  try { const b = await K.decode(f); if (b.duration > 3 * 3600) return say('That sound is longer than 3 hours.', true); addBuffer(b, f.name.replace(/\.[^.]+$/, '').slice(0, 40), track); say(''); } catch (e) { say(e.message, true); } }
function addBuffer(b, name, track, at2) { const t = track || newTrack(name); const c = { id: nid(), buf: b, name, start: at2 ?? (track ? Math.max(0, ...t.clips.map(c => c.start + dur(c))) : 0), in: 0, out: b.duration, gain: 1, fi: 0, fo: 0 }; c.peaks = K.wavePeaks(b, Math.min(20000, Math.ceil(b.duration * 100))); t.clips.push(c); sel = c.id;
  $('#ae-open').hidden = true; $('#ae').hidden = false; commit(); fit(); tools(); draw(); }
$('#ae-file').addEventListener('change', async () => { const fs = [...$('#ae-file').files]; $('#ae-file').value = ''; for (const f of fs) await addFile(f); });
$('#ae-file2').addEventListener('change', async () => { const fs = [...$('#ae-file2').files]; $('#ae-file2').value = ''; for (const f of fs) await addFile(f); });
const dz = $('#ae-drop'); dz.addEventListener('dragover', e => e.preventDefault()); dz.addEventListener('drop', async e => { e.preventDefault(); for (const f of e.dataTransfer.files) await addFile(f); });
$('#ae-blank').addEventListener('click', () => { $('#ae-open').hidden = true; $('#ae').hidden = false; if (!tracks.length) newTrack(); commit(); fit(); tools(); draw(); });

// ── drawing the timeline ──
function fit() { const r = stage.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(Math.max(r.height, RULER + ROW * Math.max(2, tracks.length) + 20) * d); cv.style.width = r.width + 'px'; cv.style.height = cv.height / d + 'px'; x.setTransform(d, 0, 0, d, 0, 0); }
new ResizeObserver(() => { fit(); draw(); }).observe(stage);
const W = () => cv.width / Math.min(2, devicePixelRatio || 1), tx = t => (t - scroll) * zoom, xt = px => px / zoom + scroll;
const fmt = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };
function draw() { const w = W(), h = cv.height / Math.min(2, devicePixelRatio || 1); x.clearRect(0, 0, w, h); x.fillStyle = '#070d13'; x.fillRect(0, 0, w, h);
  // ruler
  x.fillStyle = '#9fb0bf'; x.font = '11px Inter, system-ui'; const stepS = [.1, .5, 1, 2, 5, 10, 15, 30, 60, 120, 300].find(s => s * zoom > 70) || 600;
  for (let s = Math.floor(scroll / stepS) * stepS; tx(s) < w; s += stepS) { const px = tx(s); x.fillRect(px, RULER - 8, 1, 8); x.fillText(fmt(s).replace(/\.0$/, ''), px + 3, 12); }
  tracks.forEach((t, i) => { const y = RULER + i * ROW; x.fillStyle = i % 2 ? '#0a1219' : '#0c151d'; x.fillRect(0, y, w, ROW);
    t.clips.forEach(c => { const a = tx(c.start), b = tx(c.start + dur(c)); if (b < 0 || a > w) return; const on = c.id === sel;
      x.fillStyle = t.mute ? 'rgba(120,130,140,.25)' : hexA(t.color, on ? .38 : .22); x.beginPath(); x.roundRect ? x.roundRect(a, y + 6, b - a, ROW - 12, 8) : x.rect(a, y + 6, b - a, ROW - 12); x.fill();
      x.strokeStyle = on ? '#fff' : hexA(t.color, .8); x.lineWidth = on ? 2 : 1; x.stroke();
      // waveform
      x.save(); x.beginPath(); x.rect(a, y + 6, b - a, ROW - 12); x.clip(); x.fillStyle = t.mute ? '#56606a' : t.color; const mid = y + ROW / 2, amp = (ROW - 22) / 2, P = c.peaks, per = P.length / c.buf.duration;
      for (let px = Math.max(0, Math.floor(a)); px < Math.min(w, b); px++) { const tt = c.in + (px - a) / zoom, i0 = Math.floor(tt * per), v = (P[i0] || 0) * c.gain * fadeAt(c, (px - a) / zoom); const hh = Math.max(1, Math.min(1, v) * amp); x.fillRect(px, mid - hh, 1, hh * 2); }
      // fade lines
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.5; if (c.fi) { x.beginPath(); x.moveTo(a, y + ROW - 6); x.lineTo(a + c.fi * zoom, y + 6); x.stroke(); } if (c.fo) { x.beginPath(); x.moveTo(b - c.fo * zoom, y + 6); x.lineTo(b, y + ROW - 6); x.stroke(); }
      x.fillStyle = '#fff'; x.font = '600 11px Inter, system-ui'; x.fillText(c.name || '', a + 8, y + 19); x.restore();
      if (on) { x.fillStyle = '#fff'; x.fillRect(a - 3, y + ROW / 2 - 14, 6, 28); x.fillRect(b - 3, y + ROW / 2 - 14, 6, 28); } });
    x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '11px Inter, system-ui'; x.fillText((t.mute ? '🔇 ' : '') + t.name, 6, y + ROW - 8); });
  const ph = tx(head); x.fillStyle = '#ff6a88'; x.fillRect(ph - 1, 0, 2, h); x.beginPath(); x.moveTo(ph - 6, 0); x.lineTo(ph + 6, 0); x.lineTo(ph, 8); x.fill();
  $('#ae-time').textContent = fmt(head) + ' / ' + fmt(end()); }
const hexA = (h, a) => { const v = parseInt(h.slice(1), 16); return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`; };
const fadeAt = (c, lt) => { let g = 1; if (c.fi && lt < c.fi) g *= lt / c.fi; if (c.fo && dur(c) - lt < c.fo) g *= Math.max(0, (dur(c) - lt) / c.fo); return g; };

// ── touch on the timeline ──
let drag = null;
function hitClip(p) { const i = Math.floor((p.y - RULER) / ROW); if (i < 0 || i >= tracks.length) return null; const t = tracks[i], tt = xt(p.x); const c = [...t.clips].reverse().find(c => tt >= c.start - 6 / zoom && tt <= c.start + dur(c) + 6 / zoom); return c ? { t, c, i } : { t, i }; }
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const r = cv.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
  if (p.y < RULER) { drag = { t: 'head' }; head = Math.max(0, xt(p.x)); if (playing) play(); draw(); return; }
  const hcl = hitClip(p); if (!hcl || !hcl.c) { sel = null; tools(); head = Math.max(0, xt(p.x)); if (playing) play(); drag = { t: 'pan', x0: p.x, s0: scroll }; draw(); return; }
  const { c } = hcl, a = tx(c.start), b = tx(c.start + dur(c)), was = sel === c.id; sel = c.id; tools();
  if (was && Math.abs(p.x - a) < 14) drag = { t: 'L', c, in0: c.in, s0: c.start }; else if (was && Math.abs(p.x - b) < 14) drag = { t: 'R', c, out0: c.out }; else drag = { t: 'move', c, x0: p.x, y0: p.y, s0: c.start, ti: hcl.i };
  draw(); });
cv.addEventListener('pointermove', e => { if (!drag) return; const r = cv.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
  if (drag.t === 'head') { head = Math.max(0, xt(p.x)); draw(); return; }
  if (drag.t === 'pan') { scroll = Math.max(0, drag.s0 - (p.x - drag.x0) / zoom); draw(); return; }
  const c = drag.c, dt = (p.x - (drag.x0 ?? p.x)) / zoom; drag.moved = true;
  if (drag.t === 'move') { let s = Math.max(0, drag.s0 + dt); const snapPts = [head, ...tracks.flatMap(t => t.clips.filter(o => o !== c).flatMap(o => [o.start, o.start + dur(o)]))]; for (const q of snapPts) { if (Math.abs(s - q) * zoom < 8) s = q; if (Math.abs(s + dur(c) - q) * zoom < 8) s = q - dur(c); } c.start = Math.max(0, s);
    const ti = Math.max(0, Math.min(tracks.length - 1, Math.floor((p.y - RULER) / ROW))); if (ti !== drag.ti) { const from = tracks[drag.ti], to = tracks[ti]; from.clips.splice(from.clips.indexOf(c), 1); to.clips.push(c); drag.ti = ti; } }
  if (drag.t === 'L') { const tt = xt(p.x), d2 = Math.max(-drag.in0, Math.min(c.out - .05 - drag.in0, tt - drag.s0)); c.in = drag.in0 + d2; c.start = drag.s0 + d2; }
  if (drag.t === 'R') { const tt = xt(p.x); c.out = Math.max(c.in + .05, Math.min(c.buf.duration, tt - c.start + c.in)); }
  draw(); });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { if (drag && drag.moved) { commit(); if (playing) play(); } drag = null; }));
cv.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom = Math.max(2, Math.min(800, zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); scroll = Math.max(0, scroll + e.deltaX / zoom); } draw(); }, { passive: false });
$('#ae-zi').addEventListener('click', () => { zoom = Math.min(800, zoom * 1.5); draw(); }); $('#ae-zo').addEventListener('click', () => { zoom = Math.max(2, zoom / 1.5); draw(); });
$('#ae-fitall').addEventListener('click', () => { zoom = Math.max(2, (W() - 30) / Math.max(1, end())); scroll = 0; draw(); });

// ── playing ──
function stop() { nodes.forEach(n => { try { n.stop(); } catch (e) { /* done */ } }); nodes = []; playing = false; $('#ae-play').textContent = '▶'; }
function play() { stop(); const a = K.ac(), now = a.currentTime + .05; t0 = now; h0 = head; playing = true; $('#ae-play').textContent = '❚❚';
  const master = a.createGain(); master.connect(a.destination);
  tracks.forEach(t => { if (t.mute) return; t.clips.forEach(c => { const ce = c.start + dur(c); if (ce <= head) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = c.buf; s.connect(g).connect(master);
    const off = Math.max(0, head - c.start), when = now + Math.max(0, c.start - head); envelope(g.gain, c, t.vol, when, off); s.start(when, c.in + off, dur(c) - off); nodes.push(s); }); });
  const tick = () => { if (!playing) return; head = h0 + (K.ac().currentTime - t0); if (head >= end()) { head = end(); stop(); draw(); return; } if (tx(head) > W() - 40) scroll = head - 40 / zoom; draw(); requestAnimationFrame(tick); }; tick(); }
function envelope(p, c, vol, when, off) { const v = c.gain * vol, d = dur(c); p.setValueAtTime(v * fadeAt(c, off), when); if (c.fi && off < c.fi) p.linearRampToValueAtTime(v, when + c.fi - off); if (c.fo) { const fs = Math.max(off, d - c.fo); p.setValueAtTime(v * fadeAt(c, fs), when + fs - off); p.linearRampToValueAtTime(0, when + d - off); } }
$('#ae-play').addEventListener('click', () => { if (playing) { stop(); draw(); } else { if (head >= end() - .01) head = 0; play(); } });
$('#ae-home').addEventListener('click', () => { head = 0; scroll = 0; if (playing) play(); draw(); });
document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(document.activeElement.tagName) || $('#ae').hidden) return; if (e.key === ' ') { e.preventDefault(); $('#ae-play').click(); } if ((e.key === 'Delete' || e.key === 'Backspace') && sel) delClip(); if (e.key === 's' && sel) split(); });

// ── editing ──
function split() { const [t, c] = clipOf(sel); if (!c || head <= c.start + .02 || head >= c.start + dur(c) - .02) return say('Put the playhead (red line) inside the selected clip to split it.', true);
  const lt = head - c.start, n = { ...c, id: nid(), in: c.in + lt, start: head, fi: 0 }; c.out = c.in + lt; c.fo = 0; t.clips.push(n); sel = n.id; commit(); tools(); draw(); }
function delClip() { const [t, c] = clipOf(sel); if (!c) return; t.clips.splice(t.clips.indexOf(c), 1); sel = null; commit(); tools(); draw(); }
async function apply(fn, label) { const [, c] = clipOf(sel); if (!c) return; stop(); say(label + '…'); const prog = $('#bar'); try { const part = K.slice(c.buf, c.in, c.out), out = await fn(part, p => { if (prog) prog.firstChild.style.width = Math.round(p * 100) + '%'; });
  c.buf = out; c.in = 0; c.out = out.duration; c.peaks = K.wavePeaks(out, Math.min(20000, Math.ceil(out.duration * 100))); commit(); draw(); say(label + ' · done'); } catch (e) { say(e.message || 'That didn’t work on this clip.', true); } if (prog) prog.firstChild.style.width = '0'; }
function openVolume() { const [, c] = clipOf(sel); const b = SH.openSheet('Volume and fades'); SH.slider(b, 'Volume', Math.round(c.gain * 100), 0, 300, 1, v => { c.gain = v / 100; }, v => v + '%');
  SH.slider(b, 'Fade in', c.fi, 0, Math.min(10, dur(c) / 2), .1, v => { c.fi = v; }, v => v.toFixed(1) + ' s'); SH.slider(b, 'Fade out', c.fo, 0, Math.min(10, dur(c) / 2), .1, v => { c.fo = v; }, v => v.toFixed(1) + ' s');
  const r = el('div', 'row', b); SH.button(r, 'Make it as loud as possible (normalise)', () => apply(async p => K.normalize(p), 'Normalise')); }
function openEffects() { const b = SH.openSheet('Effects'); const row = (t, d, fn) => { const w = el('div', 'ae-fx', b), bt = el('button', 'btn ghost sm', w, t); bt.type = 'button'; bt.addEventListener('click', fn); el('span', '', w, d); };
  let ns = .7; row('Reduce noise', 'Takes out hiss, hum and fan noise. Works best with a second or two of quiet in the clip.', () => apply((p, cb) => K.denoise(p, ns, cb), 'Reducing noise')); SH.slider(b, 'Noise reduction strength', 70, 10, 100, 1, v => { ns = v / 100; }, v => v + '%');
  row('Voice only', 'Keeps the singing or talking from a stereo song and drops most of the music.', () => apply((p, cb) => K.splitVoice(p, 'voice', cb), 'Finding the voice'));
  row('Music only (karaoke)', 'Takes the singing out of a stereo song.', () => apply((p, cb) => K.splitVoice(p, 'music', cb), 'Taking the voice out'));
  row('Make louder', 'Evens out quiet and loud parts, then lifts the level.', () => apply(async p => K.normalize(await K.compress(p), .95), 'Making louder'));
  row('Echo', 'Repeats the sound a few times.', () => apply(p => K.echo(p, {}), 'Adding echo')); row('Reverb', 'Sounds like a big room or hall.', () => apply(p => K.reverb(p, {}), 'Adding reverb'));
  row('Reverse', 'Plays it backwards.', () => apply(async p => K.reverse(p), 'Reversing'));
  SH.h(b, 'Bass and treble'); const q = { bass: 0, mid: 0, treble: 0 }; SH.slider(b, 'Bass', 0, -15, 15, 1, v => { q.bass = v; }, v => v + ' dB'); SH.slider(b, 'Middle', 0, -15, 15, 1, v => { q.mid = v; }, v => v + ' dB'); SH.slider(b, 'Treble', 0, -15, 15, 1, v => { q.treble = v; }, v => v + ' dB'); SH.button(b, 'Apply bass and treble', () => apply(p => K.eq(p, q), 'Changing the sound'));
  SH.h(b, 'Speed (changes the pitch too)'); let sp = 1; SH.slider(b, 'Speed', 100, 50, 200, 5, v => { sp = v / 100; }, v => v + '%'); SH.button(b, 'Apply speed', () => apply(p => K.speed(p, sp), 'Changing speed')); }
function openTrack() { const [t] = clipOf(sel); const tr = t || tracks[0]; if (!tr) return; const b = SH.openSheet(tr.name); SH.text(b, 'Name', tr.name, v => { tr.name = v.slice(0, 30); }); SH.slider(b, 'Track volume', Math.round(tr.vol * 100), 0, 200, 1, v => { tr.vol = v / 100; }, v => v + '%'); SH.toggle(b, 'Mute this track', tr.mute, v => { tr.mute = v; });
  const r = el('div', 'row', b); SH.button(r, 'Delete track', () => { tracks.splice(tracks.indexOf(tr), 1); sel = null; commit(); SH.closeSheet(); fit(); tools(); draw(); }); }
async function openRecord() { const b = SH.openSheet('Record your voice'); const lvl = el('div', 'ae-lvl', b), bar2 = el('i', '', lvl), st = el('p', 'note', b, 'Recording starts at the red line, on a new track.'); const go = SH.button(b, '● Start recording', async () => {
    if (recording) { go.disabled = true; const blob = await recording.stop(); recording = null; go.textContent = '● Start recording'; go.disabled = false; stop(); try { const buf = await K.ac().decodeAudioData(await blob.arrayBuffer()); addBuffer(buf, 'Voice', newTrack('Voice'), recStart); SH.closeSheet(); } catch (e) { say('The recording couldn’t be read.', true); } return; }
    try { recording = await recordVoice(v => { bar2.style.width = Math.round(v * 100) + '%'; }); } catch (e) { return say(e && e.name === 'NotAllowedError' ? 'The microphone wasn’t allowed. You can allow it in your browser’s site settings.' : (e.message || 'The microphone couldn’t be used.'), true); }
    recStart = head; go.textContent = '■ Stop'; st.textContent = 'Recording… tap Stop when you’re done.'; if (tracks.some(t => t.clips.length)) play(); }, 'btn'); }
let recStart = 0;

function tools() { SH.clear(); const T = SH.tool;
  if (sel) { T('‹', 'Back', () => { sel = null; tools(); draw(); }, { back: true }); T('✂', 'Split', split); T('🔊', 'Volume', openVolume); T('✦', 'Effects', openEffects); T('⧉', 'Copy', () => { const [t, c] = clipOf(sel); const n = { ...c, id: nid(), start: c.start + dur(c) }; t.clips.push(n); sel = n.id; commit(); draw(); }); T('☰', 'Track', openTrack); T('🗑', 'Delete', delClip); return; }
  T('＋', 'Add sound', null, { for: 'ae-file2' }); T('🎙', 'Record', openRecord); T('☰', 'Track', openTrack); T('▤', 'New track', () => { newTrack(); commit(); fit(); draw(); }); }

// ── saving: mix every track into one sound ──
async function mixdown() { const len = Math.max(.1, end()), sr = 48000, o = new OfflineAudioContext(2, Math.ceil(len * sr), sr);
  tracks.forEach(t => { if (t.mute) return; t.clips.forEach(c => { const s = o.createBufferSource(), g = o.createGain(); s.buffer = c.buf; s.connect(g).connect(o.destination); envelope(g.gain, c, t.vol, c.start, 0); s.start(c.start, c.in, dur(c)); }); });
  let out = await o.startRendering(); if (K.peak(out) > .99) out = K.normalize(out, .98); return out; }
$('#ae-export').addEventListener('click', () => { if (!end()) return say('Add some sound first.', true); stop(); const b = SH.openSheet('Save'); let fmt2 = 'm4a';
  SH.choices(b, { m4a: 'M4A · smaller, plays everywhere', wav: 'WAV · best quality, bigger' }, fmt2, v => { fmt2 = v; });
  const go = SH.button(b, 'Save sound', async () => { go.disabled = true; say('Mixing…'); try { const mix = await mixdown(); let blob, ext = fmt2;
    if (fmt2 === 'm4a') { const r = await K.toM4A(mix); if (r) blob = r.blob; else { blob = K.toWav(mix); ext = 'wav'; say('This browser can’t make M4A files, so it’s a WAV.'); } } else blob = K.toWav(mix);
    download(blob, 'audio.' + ext); say('Saved · ' + fmtSize(blob.size) + ' · ' + fmt(mix.duration)); } catch (e) { say('The sound couldn’t be saved.', true); } go.disabled = false; }, 'btn'); });
tools();
