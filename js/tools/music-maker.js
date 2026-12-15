/* Music maker: original instrumental tracks written and played on this device from a style, mood, tempo and length.
   Chords, bass line, melody and drums are composed by rules (with a random seed, so "Make another" gives a new song) and
   played by small synthesizers with Web Audio. Save WAV or M4A. Nothing is uploaded and no outside service is used. */
import { $, el, download, fmtSize } from './common.js';
import * as K from './audiokit.js';

const say = (() => { let tm = 0; return (msg, err) => { const s = document.getElementById('status'); if (!s) return; s.textContent = msg || ''; s.classList.toggle('err', !!err); clearTimeout(tm); if (msg && !err) tm = setTimeout(() => { if (s.textContent === msg) s.textContent = ''; }, 6000); }; })(), cv = $('#mm-wave'), wx = cv.getContext('2d');
const STYLES = {
  lofi: { n: 'Lo-fi chill', bpm: 78, swing: .18, kit: 'soft', bass: 'sub', chords: 'keys', lead: 'keys', pad: true, vinyl: true, arp: false },
  hiphop: { n: 'Hip-hop beat', bpm: 90, swing: .1, kit: 'boom', bass: 'sub', chords: 'keys', lead: 'pluck', pad: false, vinyl: false, arp: false },
  trap: { n: 'Trap', bpm: 140, half: true, swing: 0, kit: 'trap', bass: '808', chords: 'pad', lead: 'bell', pad: true, arp: false },
  pop: { n: 'Pop', bpm: 112, swing: 0, kit: 'pop', bass: 'pick', chords: 'piano', lead: 'lead', pad: true, arp: false },
  house: { n: 'House / EDM', bpm: 124, swing: 0, kit: 'four', bass: 'saw', chords: 'stab', lead: 'lead', pad: true, arp: true, duck: true },
  synthwave: { n: 'Synthwave', bpm: 100, swing: 0, kit: 'pop', bass: 'saw8', chords: 'pad', lead: 'lead', pad: true, arp: true },
  ambient: { n: 'Ambient', bpm: 70, swing: 0, kit: 'none', bass: 'sub', chords: 'pad', lead: 'bell', pad: true, arp: false, long: true },
  cinematic: { n: 'Cinematic', bpm: 84, swing: 0, kit: 'epic', bass: 'sub', chords: 'strings', lead: 'strings', pad: true, arp: true },
  acoustic: { n: 'Acoustic / folk', bpm: 96, swing: .08, kit: 'shaker', bass: 'pick', chords: 'pluck', lead: 'pluck', pad: false, arp: true },
  corporate: { n: 'Upbeat background', bpm: 118, swing: 0, kit: 'pop', bass: 'pick', chords: 'piano', lead: 'pluck', pad: true, arp: true },
  jazz: { n: 'Jazzy', bpm: 96, swing: .3, kit: 'brush', bass: 'walk', chords: 'keys7', lead: 'keys', pad: false, arp: false },
  rock: { n: 'Rock', bpm: 128, swing: 0, kit: 'rock', bass: 'pick', chords: 'power', lead: 'lead', pad: false, arp: false },
};
const MOODS = { happy: { n: 'Happy', minor: false, prog: [[1, 5, 6, 4], [1, 4, 5, 4], [4, 1, 5, 6], [1, 6, 4, 5]] }, calm: { n: 'Calm', minor: false, prog: [[1, 3, 4, 4], [4, 1, 4, 5], [1, 5, 4, 1], [6, 4, 1, 5]] },
  sad: { n: 'Sad', minor: true, prog: [[1, 6, 3, 7], [1, 4, 6, 5], [6, 4, 1, 5], [1, 7, 6, 7]] }, dark: { n: 'Dark', minor: true, prog: [[1, 6, 7, 1], [1, 2, 6, 5], [1, 1, 6, 5], [1, 4, 1, 5]] },
  epic: { n: 'Epic', minor: true, prog: [[1, 6, 3, 7], [6, 7, 1, 1], [1, 3, 7, 6], [6, 4, 1, 5]] }, dreamy: { n: 'Dreamy', minor: false, prog: [[1, 3, 6, 4], [4, 5, 3, 6], [1, 4, 1, 4], [6, 5, 4, 5]] } };
const KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
let opts = { style: 'lofi', mood: 'calm', bpm: 0, len: 60, key: -1, seed: Date.now() % 1e9, on: { drums: true, bass: true, chords: true, melody: true, pad: true } }, song = null, buf = null, playing = null;

// seeded random, so the same settings and seed make the same song
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// ── composing ──
function compose() { const R = rng(opts.seed), st = STYLES[opts.style], md = MOODS[opts.mood], bpm = opts.bpm || st.bpm, beat = 60 / bpm, bar = beat * 4, key = opts.key >= 0 ? opts.key : Math.floor(R() * 12);
  const scale = md.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], prog = md.prog[Math.floor(R() * md.prog.length)], prog2 = md.prog[Math.floor(R() * md.prog.length)];
  const bars = Math.max(4, Math.round(opts.len / bar / 4) * 4), root = 48 + key - (key > 6 ? 12 : 0);
  const chordOf = deg => { const i = deg - 1, notes = [0, 2, 4].map(k => root + scale[(i + k) % 7] + 12 * Math.floor((i + k) / 7)); if (st.chords === 'keys7' || opts.style === 'jazz') notes.push(root + scale[(i + 6) % 7] + 12 * Math.floor((i + 6) / 7)); return notes; };
  // sections: intro, verse, chorus, verse, chorus, outro (by bars)
  const plan = []; for (let b = 0; b < bars; b++) { const part = b < 4 ? 'intro' : b >= bars - 4 ? 'outro' : Math.floor((b - 4) / 8) % 2 ? 'chorus' : 'verse'; plan.push({ b, part, deg: (part === 'chorus' ? prog2 : prog)[b % 4] }); }
  const ev = [];   // { t, d, inst, m (midi), v (0..1) }
  // melody motif: a rhythm and contour reused with variation
  const motif = [...Array(8)].map(() => ({ on: R() < .62, step: Math.floor(R() * 5) - 2, len: R() < .25 ? 2 : 1 })), motif2 = motif.map(n => ({ ...n, step: n.step + (R() < .4 ? (R() < .5 ? 1 : -1) : 0), on: R() < .2 ? !n.on : n.on }));
  plan.forEach(({ b, part, deg }) => { const t0 = b * bar, ch = chordOf(deg), lvl = part === 'intro' ? .8 : part === 'outro' ? .5 : part === 'chorus' ? 1 : .8;
    if (opts.on.chords) { if (st.chords === 'pluck' || st.chords === 'piano') for (let i = 0; i < (st.chords === 'piano' ? 4 : 8); i++) { const n = st.chords === 'piano' ? ch : [ch[i % ch.length] + (i >= 4 ? 12 : 0)]; n.forEach(m => ev.push({ t: t0 + i * bar / (st.chords === 'piano' ? 4 : 8), d: bar / 4 * .95, inst: st.chords, m: m + 12, v: .5 * lvl })); }
      else if (st.chords === 'stab') for (let i = 0; i < 8; i++) { if ([1, 3, 4, 6].includes(i) || (part === 'chorus' && i === 7)) ch.forEach(m => ev.push({ t: t0 + i * beat / 2, d: beat * .35, inst: 'stab', m: m + 12, v: .45 * lvl })); }
      else if (st.chords === 'power') for (let i = 0; i < 8; i++) ev.push({ t: t0 + i * beat / 2, d: beat * .45, inst: 'power', m: ch[0], v: .5 * lvl });
      else ch.forEach(m => ev.push({ t: t0, d: bar * .98, inst: st.chords, m: m + 12, v: .32 * lvl })); }
    if (opts.on.pad && st.pad && part !== 'intro' || (opts.on.pad && st.long)) ch.forEach(m => ev.push({ t: t0, d: bar, inst: 'pad', m: m + 12, v: .2 * lvl }));
    if (opts.on.bass && part !== 'intro' || (opts.on.bass && st.long)) { const r0 = ch[0] - 12;
      if (st.bass === 'saw8') for (let i = 0; i < 8; i++) ev.push({ t: t0 + i * beat / 2, d: beat * .45, inst: 'bass', m: r0, v: .55 });
      else if (st.bass === 'walk') for (let i = 0; i < 4; i++) ev.push({ t: t0 + i * beat, d: beat * .9, inst: 'bass', m: [r0, r0 + scale[2], r0 + 7, r0 + scale[(2 + Math.floor(R() * 3)) % 7]][i], v: .6 });
      else if (st.bass === '808') { [0, 1.5, 2.5, 3].forEach((s, i) => { if (i === 0 || R() < .6) ev.push({ t: t0 + s * beat, d: beat * (i ? .7 : 1.4), inst: '808', m: r0 - 12 + (i === 3 && R() < .4 ? 12 : 0), v: .8 }); }); }
      else if (st.bass === 'saw') for (let i = 0; i < 8; i++) { if (i % 2 === 1) ev.push({ t: t0 + i * beat / 2, d: beat * .4, inst: 'bass', m: r0, v: .6 }); }
      else [0, 1.5, 2, 3.5].forEach((s, i) => { if (i === 0 || i === 2 || R() < .55) ev.push({ t: t0 + s * beat, d: beat * (i % 2 ? .45 : .9), inst: st.bass === 'sub' ? 'sub' : 'bass', m: r0 + (i === 3 && R() < .3 ? 7 : 0), v: .62 }); }); }
    if (opts.on.melody && (part === 'verse' || part === 'chorus') && st.lead) { const mm = part === 'chorus' ? motif2 : motif, top = scale.map(s => root + 12 + s).concat(scale.map(s => root + 24 + s)); let idx = 7 + scale.indexOf(scale.find((_, i) => (root + scale[i]) % 12 === ch[2] % 12) ?? 0);
      mm.forEach((n, i) => { idx = Math.max(0, Math.min(top.length - 1, idx + n.step)); if (n.on) ev.push({ t: t0 + i * beat / 2 + (st.swing && i % 2 ? st.swing * beat / 2 : 0), d: beat / 2 * n.len * .9, inst: st.lead, m: top[idx], v: .42 * lvl }); }); }
    if (st.arp && opts.on.chords && part !== 'intro') for (let i = 0; i < 16; i++) ev.push({ t: t0 + i * beat / 4, d: beat / 4 * .8, inst: 'arp', m: ch[[0, 1, 2, 1][i % 4]] + 24, v: .17 * lvl });
    if (opts.on.drums && st.kit !== 'none' && (part !== 'intro' || st.kit === 'shaker')) drums(ev, st, t0, beat, part, R, b);
  });
  return { ev, dur: bars * bar + 2.5, bpm, key, st, bars, beat }; }
function drums(ev, st, t0, beat, part, R, b) { const D = (s, inst, v = 1) => ev.push({ t: t0 + s * beat + (st.swing && (s * 2) % 2 === 1 ? st.swing * beat / 2 : 0), d: .3, inst, v }), fill = b % 8 === 7;
  const k = st.kit; if (k === 'four') { for (let i = 0; i < 4; i++) D(i, 'kick'); for (let i = 0; i < 4; i++) D(i + .5, 'ohat', .55); [1, 3].forEach(i => D(i, 'clap', .8)); for (let i = 0; i < 8; i++) D(i / 2, 'hat', .3); }
  else if (k === 'trap') { D(0, 'kick'); if (R() < .6) D(2.5, 'kick', .9); D(2, 'clap'); for (let i = 0; i < 16; i++) { if (fill && i > 11) { D(i / 4, 'hat', .5); D(i / 4 + .125, 'hat', .4); } else D(i / 4, 'hat', i % 2 ? .3 : .5); } }
  else if (k === 'shaker') { for (let i = 0; i < 8; i++) D(i / 2, 'shaker', i % 2 ? .5 : .3); if (part !== 'intro') { D(0, 'kick', .7); D(2, 'kick', .6); D(1, 'snare', .45); D(3, 'snare', .45); } }
  else if (k === 'brush') { [0, 2.5].forEach(s => D(s, 'kick', .55)); [1, 3].forEach(s => D(s, 'snare', .35)); for (let i = 0; i < 4; i++) { D(i, 'ride', .4); D(i + .66, 'ride', .25); } }
  else if (k === 'epic') { D(0, 'tom', 1); D(1.5, 'tom', .7); D(2, 'tom', .9); if (part === 'chorus') { D(3, 'tom', .8); D(3.5, 'tom', .8); D(2, 'snare', .6); } }
  else { D(0, 'kick'); D(k === 'boom' ? 1.75 : 2, 'kick', k === 'boom' ? .7 : 1); if (k === 'boom' || R() < .3) D(2.5, 'kick', .7); [1, 3].forEach(s => D(s, 'snare', k === 'soft' ? .55 : .85)); for (let i = 0; i < 8; i++) D(i / 2, 'hat', (i % 2 ? .28 : .42) * (k === 'soft' ? .7 : 1));
    if (fill) { D(3.5, 'snare', .6); D(3.75, 'snare', .7); } }
  if (part === 'chorus' && b % 8 === 0) D(0, 'crash', .6); }

// ── playing the song with small synthesizers ──
const CURVE4 = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 4)), CURVE2 = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 2));
let noiseB = null; const noise = o => { if (noiseB && noiseB.sampleRate === o.sampleRate) return noiseB; const b = o.createBuffer(1, o.sampleRate, o.sampleRate), d = b.getChannelData(0); const r = rng(7); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return (noiseB = b); };
function env(g, t, a, d, v, rel = .08) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, d - rel)); g.gain.exponentialRampToValueAtTime(.0005, t + d + rel); }
function voice(o, out, e, st) { const t = e.t, f = hz(e.m || 60), g = o.createGain(); g.connect(out);
  const osc = (type, fr, det = 0) => { const s = o.createOscillator(); s.type = type; s.frequency.value = fr; s.detune.value = det; s.start(t); s.stop(t + e.d + 1.5); return s; };
  const lp = (fr, q = .7) => { const b = o.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = fr; b.Q.value = q; return b; };
  switch (e.inst) {
    case 'keys': case 'keys7': case 'piano': { const a = osc('sine', f), b = osc('triangle', f * 2), m = o.createGain(); m.gain.value = .25; b.connect(m).connect(g); a.connect(g); env(g, t, .006, e.d, e.v * .6, .4); g.gain.setTargetAtTime(e.v * .25, t + .05, .35); break; }
    case 'pluck': case 'arp': { const a = osc('sawtooth', f), fl = lp(f * 6, 1); fl.frequency.setValueAtTime(f * 8, t); fl.frequency.exponentialRampToValueAtTime(f * 1.5, t + .25); a.connect(fl).connect(g); env(g, t, .004, Math.min(e.d, .35), e.v * .5, .15); break; }
    case 'bell': { const a = osc('sine', f), b = osc('sine', f * 3.01), m = o.createGain(); m.gain.value = .3; b.connect(m).connect(g); a.connect(g); env(g, t, .003, e.d, e.v * .5, .9); g.gain.setTargetAtTime(.0005, t + .02, .5); break; }
    case 'lead': { const a = osc(st.chords === 'power' ? 'sawtooth' : 'square', f, -6), b = osc('sawtooth', f, 7), fl = lp(f * 4, 2); a.connect(fl); b.connect(fl); fl.connect(g); env(g, t, .01, e.d, e.v * .32, .12); break; }
    case 'strings': case 'pad': { const fl = lp(e.inst === 'strings' ? 2600 : 1600); [-9, 0, 9].forEach(dt => osc('sawtooth', f, dt).connect(fl)); fl.connect(g); env(g, t, e.inst === 'pad' ? .5 : .25, e.d, e.v * .16, .8); break; }
    case 'stab': { const fl = lp(2400, 2); [-10, 10].forEach(dt => osc('sawtooth', f, dt).connect(fl)); fl.connect(g); env(g, t, .004, e.d, e.v * .3, .1); break; }
    case 'power': { const fl = lp(1800, 1), sh = o.createWaveShaper(); sh.curve = CURVE4; [1, 1.4983, 2].forEach(k => osc('sawtooth', f * k).connect(sh)); sh.connect(fl).connect(g); env(g, t, .005, e.d, e.v * .25, .06); break; }
    case 'sub': { osc('sine', f).connect(g); env(g, t, .01, e.d, e.v * .9, .1); break; }
    case 'bass': { const fl = lp(f * 4, 3); fl.frequency.setValueAtTime(f * 8, t); fl.frequency.exponentialRampToValueAtTime(f * 2, t + .15); osc('sawtooth', f).connect(fl); osc('sine', f).connect(g); fl.connect(g); env(g, t, .006, e.d, e.v * .45, .07); break; }
    case '808': { const s = osc('sine', f); s.frequency.setValueAtTime(f * 2.2, t); s.frequency.exponentialRampToValueAtTime(f, t + .06); const sh = o.createWaveShaper(); sh.curve = CURVE2; s.connect(sh).connect(g); env(g, t, .003, e.d, e.v * .85, .25); break; }
    case 'kick': { const s = osc('sine', 150); s.frequency.setValueAtTime(st.kit === 'four' ? 140 : 120, t); s.frequency.exponentialRampToValueAtTime(42, t + .14); s.connect(g); env(g, t, .002, .28, e.v * .95, .08); break; }
    case 'tom': { const s = osc('sine', 90); s.frequency.setValueAtTime(110, t); s.frequency.exponentialRampToValueAtTime(48, t + .4); s.connect(g); env(g, t, .002, .6, e.v * .9, .3); const nz = o.createBufferSource(); nz.buffer = noise(o); const f2 = lp(800); const g2 = o.createGain(); nz.connect(f2).connect(g2).connect(out); env(g2, t, .001, .1, e.v * .3, .1); nz.start(t); nz.stop(t + .4); break; }
    case 'snare': case 'clap': { const nz = o.createBufferSource(); nz.buffer = noise(o); const bp = o.createBiquadFilter(); bp.type = e.inst === 'clap' ? 'bandpass' : 'highpass'; bp.frequency.value = e.inst === 'clap' ? 1400 : 1200; nz.connect(bp).connect(g); nz.start(t, (e.nv || 0) * .17); nz.stop(t + .4);
      if (e.inst === 'clap') { g.gain.setValueAtTime(0, t); [0, .012, .024].forEach(d => { g.gain.setValueAtTime(e.v * .5, t + d); g.gain.exponentialRampToValueAtTime(.05, t + d + .01); }); g.gain.exponentialRampToValueAtTime(.0005, t + .22); }
      else { env(g, t, .001, .14, e.v * .45, .08); const s = osc('triangle', 190); const g3 = o.createGain(); s.connect(g3).connect(out); env(g3, t, .001, .06, e.v * .3, .05); } break; }
    case 'hat': case 'ohat': case 'shaker': case 'ride': case 'crash': { const nz = o.createBufferSource(); nz.buffer = noise(o); const hp = o.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = e.inst === 'shaker' ? 5000 : e.inst === 'ride' ? 6000 : 7000; nz.connect(hp).connect(g); nz.start(t, (e.nv || 0) * .17); const L = { hat: .03, ohat: .16, shaker: .05, ride: .35, crash: 1.4 }[e.inst]; nz.stop(t + L + .3); env(g, t, .001, L, e.v * (e.inst === 'crash' ? .25 : .22), L * .8); break; }
  } }
async function render(s, onTick) { const sr = 44100, o = new OfflineAudioContext(2, Math.ceil(s.dur * sr), sr), st = s.st;
  const bus = o.createGain(), drumBus = o.createGain(), master = o.createDynamicsCompressor(), outG = o.createGain(); master.threshold.value = -14; master.ratio.value = 3; outG.gain.value = .9; bus.connect(master); drumBus.connect(master); master.connect(outG).connect(o.destination);
  const verb = o.createConvolver(); verb.buffer = K.impulse(o, st.long ? 4 : 2.2, st.long ? 2 : 3); const send = o.createGain(); send.gain.value = st.long ? .55 : st.kit === 'epic' ? .4 : .22; send.connect(verb).connect(master);
  if (st.duck) { // the music dips on each kick, like dance tracks
    for (let b = 0; b < s.bars * 4; b++) { const t = b * s.beat; bus.gain.setValueAtTime(.35, t); bus.gain.linearRampToValueAtTime(1, t + s.beat * .7); } }
  // Each different note (instrument, pitch, length) is played once into a small sample, then the song is put together
  // from those samples. Playing every note live with its own filters took minutes for a long song.
  const NZ = /snare|clap|hat|ride|crash|tom|shaker/, key = e => e.inst + '|' + (e.m || 0) + '|' + e.d.toFixed(3) + '|' + (NZ.test(e.inst) ? e.nv : ''), cache = new Map(), todo = [];
  s.ev.forEach((e, i) => { if (NZ.test(e.inst)) e.nv = i % 3; const k = key(e); if (!cache.has(k)) { cache.set(k, null); todo.push(e); } });
  for (let i = 0; i < todo.length; i += 24) { await Promise.all(todo.slice(i, i + 24).map(async e => { const len = e.d + (/crash|pad|strings|bell|tom/.test(e.inst) ? 2.4 : 1.2), so = new OfflineAudioContext(1, Math.ceil(len * sr), sr);
      noiseB = null; voice(so, so.destination, { ...e, t: 0, v: 1 }, st); cache.set(key(e), await so.startRendering()); })); if (onTick) onTick(i / todo.length * .35); }
  noiseB = null;
  const evs = s.ev.slice().sort((x, y) => x.t - y.t), R = rng(opts.seed ^ 0x5bd1e995); let next = 0, crackT = 0;
  const add = upto => { while (next < evs.length && evs[next].t < upto) { const e = evs[next++], drum = /kick|snare|clap|hat|ride|crash|tom|shaker|808/.test(e.inst), g = o.createGain(), src = o.createBufferSource(); src.buffer = cache.get(key(e)); g.gain.value = e.v; src.connect(g); g.connect(drum ? drumBus : bus); if (!/kick|808|sub|bass/.test(e.inst)) g.connect(send); src.start(e.t); }
    if (st.vinyl) for (; crackT < Math.min(upto, s.dur); crackT += .12 + R() * 1.1) { const c = o.createBufferSource(); c.buffer = noise(o); const cg = o.createGain(); cg.gain.value = .015 + R() * .03; c.connect(cg).connect(master); c.start(crackT, R() * .9, .002); } };
  add(2); for (let k = 1; k < s.dur - .5; k++) o.suspend(k).then(() => { add(k + 2); if (onTick) onTick(.35 + .65 * k / s.dur); o.resume(); });
  if (st.vinyl) { const nz = o.createBufferSource(); nz.buffer = noise(o); nz.loop = true; const hp = o.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; const g = o.createGain(); g.gain.value = .006; nz.connect(hp).connect(g).connect(master); nz.start(0); nz.stop(s.dur); }
  // fade the last bar out
  outG.gain.setValueAtTime(.9, s.dur - 3); outG.gain.linearRampToValueAtTime(0, s.dur - .2);
  const b = await o.startRendering(); return K.normalize(b, .93); }

// ── page ──
function choices(id, map, cur, fn) { const g = $(id); g.textContent = ''; Object.entries(map).forEach(([k, v]) => { const b = el('button', 'v-ch' + (k === cur ? ' on' : ''), g, v.n || v); b.type = 'button'; b.addEventListener('click', () => { g.querySelectorAll('.v-ch').forEach(x => x.classList.toggle('on', x === b)); fn(k); }); }); }
choices('#mm-style', STYLES, opts.style, k => { opts.style = k; opts.bpm = 0; $('#mm-bpm').value = STYLES[k].bpm; $('#mm-bpmv').textContent = STYLES[k].bpm + ' BPM'; });
choices('#mm-mood', MOODS, opts.mood, k => { opts.mood = k; });
$('#mm-bpm').value = STYLES[opts.style].bpm; $('#mm-bpm').addEventListener('input', () => { opts.bpm = +$('#mm-bpm').value; $('#mm-bpmv').textContent = opts.bpm + ' BPM'; });
$('#mm-len').addEventListener('input', () => { opts.len = +$('#mm-len').value; $('#mm-lenv').textContent = fmt(opts.len); });
const keySel = $('#mm-key'); ['Any key', ...KEYS].forEach((k, i) => { const o = el('option', '', keySel, k); o.value = String(i - 1); }); keySel.addEventListener('change', () => { opts.key = +keySel.value; });
document.querySelectorAll('[data-part]').forEach(c => c.addEventListener('change', () => { opts.on[c.dataset.part] = c.checked; }));
const fmt = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
async function make(newSeed) { if (newSeed) opts.seed = Math.floor(Math.random() * 1e9); stopPlay(); const b = $('#mm-go'), b2 = $('#mm-again'); b.disabled = b2.disabled = true; say('Writing and playing your song…');
  try { song = compose(); buf = await render(song, f => say('Writing and playing your song… ' + Math.round(f * 100) + '%')); drawWave(); $('#mm-out').hidden = false; $('#mm-info').textContent = STYLES[opts.style].n + ' · ' + MOODS[opts.mood].n + ' · ' + song.bpm + ' BPM · key of ' + KEYS[song.key] + (MOODS[opts.mood].minor ? ' minor' : ' major') + ' · ' + fmt(buf.duration) + ' · song #' + opts.seed; say(''); play(); }
  catch (e) { say('That didn’t work on this browser.', true); } b.disabled = b2.disabled = false; }
$('#mm-go').addEventListener('click', () => make(false)); $('#mm-again').addEventListener('click', () => make(true));
function drawWave(p = -1) { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth * d, h = cv.clientHeight * d; cv.width = w; cv.height = h; if (!buf) return; const P = K.wavePeaks(buf, Math.floor(w / 2)); wx.clearRect(0, 0, w, h);
  P.forEach((v, i) => { wx.fillStyle = p >= 0 && i / P.length < p ? '#7FE3D0' : 'rgba(127,227,208,.35)'; const hh = Math.max(1, v * h * .9); wx.fillRect(i * 2, (h - hh) / 2, 1.4, hh); }); }
let t0 = 0, src = null;
function play() { stopPlay(); const a = K.ac(); src = a.createBufferSource(); src.buffer = buf; src.connect(a.destination); src.start(); t0 = a.currentTime; $('#mm-play').textContent = '❚❚ Pause'; src.onended = () => { if (src) stopPlay(); };
  const tick = () => { if (!src) return; drawWave((K.ac().currentTime - t0) / buf.duration); requestAnimationFrame(tick); }; tick(); }
function stopPlay() { if (src) { const s = src; src = null; try { s.stop(); } catch (e) { /* ended */ } } $('#mm-play').textContent = '▶ Play'; drawWave(); }
$('#mm-play').addEventListener('click', () => { if (!buf) return; if (src) stopPlay(); else play(); });
$('#mm-wav').addEventListener('click', () => { if (!buf) return; const b = K.toWav(buf); download(b, 'song-' + opts.seed + '.wav'); say('Saved · ' + fmtSize(b.size)); });
$('#mm-m4a').addEventListener('click', async () => { if (!buf) return; say('Saving…'); const r = await K.toM4A(buf); if (!r) { const b = K.toWav(buf); download(b, 'song-' + opts.seed + '.wav'); return say('This browser can’t make M4A files, so it’s a WAV.'); } download(r.blob, 'song-' + opts.seed + '.m4a'); say('Saved · ' + fmtSize(r.blob.size)); });
