/* Video editor sound: live preview through Web Audio, the final mix rendered offline (speed changes keep their pitch),
   beat finding, sound effects made here from scratch, and voice-over recording. Nothing leaves the device. */
import { media, layout, srcAt, clipDur, aDur, total } from './core.js';
import { audioBuffer } from './media.js';

let ac = null, master = null;
export function ctx() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; }
// connect an element once; returns its gain node
export function route(entry) {
  if (entry.gain) return entry.gain; const a = ctx();
  try { entry.node = a.createMediaElementSource(entry.el); entry.gain = a.createGain(); entry.node.connect(entry.gain).connect(master); } catch (e) { entry.gain = { gain: { value: 1, setTargetAtTime() {} } }; }
  return entry.gain;
}
// while recording in real time, the sound goes to the recorder instead of the speakers
export function tap(dest) { ctx(); master.connect(dest); try { master.disconnect(ac.destination); } catch (e) { /* not connected */ } }
export function untap(dest) { try { master.disconnect(dest); } catch (e) { /* gone */ } master.connect(ac.destination); }
export const fadeGain = (vol, lt, dur, fin, fout) => { let g = vol; if (fin && lt < fin) g *= lt / fin; if (fout && dur - lt < fout) g *= Math.max(0, (dur - lt) / fout); return Math.max(0, g); };

// ── time-stretch: grains of the source are laid down at the output rate (overlap-add, lined up by cross-correlation) ──
function stretch(src, ch, outLen, sr, posAt) {
  const N = 2048, hop = 512, out = new Float32Array(outLen + N), win = new Float32Array(N), seek = 256, data = src.getChannelData(Math.min(ch, src.numberOfChannels - 1));
  for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let prev = -1;
  for (let o = 0; o < outLen; o += hop) {
    let p = Math.round(posAt(o / sr) * sr);
    if (prev >= 0) { // pick the nearby start that best continues the last grain
      const want = prev + hop; let best = p, bv = -Infinity;
      for (let d = -seek; d <= seek; d += 16) { const q = p + d; if (q < 0 || q + N >= data.length) continue; let s = 0; for (let k = 0; k < N / 2; k += 8) s += data[q + k] * data[want + k] || 0; if (s > bv) { bv = s; best = q; } }
      p = best;
    }
    for (let k = 0; k < N; k++) { const v = data[p + k]; if (v !== undefined) out[o + k] += v * win[k] * (2 * hop / N); }
    prev = p;
  }
  return out.subarray(0, outLen);
}
// the whole mix, at 48 kHz stereo
export async function mixdown(P, onTick) {
  const sr = 48000, T = total(P), len = Math.max(1, Math.ceil(T * sr)), L = [new Float32Array(len), new Float32Array(len)];
  const add = async (m, mapper, start, dur, gainAt) => {
    const b = await audioBuffer(m); if (!b) return; const n = Math.ceil(dur * sr), s0 = Math.floor(start * sr);
    for (let ch = 0; ch < 2; ch++) {
      const plain = mapper.plain, seg = plain ? null : stretch(b, ch, Math.ceil(dur * b.sampleRate), b.sampleRate, lt => mapper.at(lt)), d = b.getChannelData(Math.min(ch, b.numberOfChannels - 1));
      for (let i = 0; i < n; i++) { const j = s0 + i; if (j < 0 || j >= len) continue; const lt = i / sr; const v = plain ? d[Math.floor((mapper.in + lt) * b.sampleRate)] || 0 : seg[Math.floor(i * (b.sampleRate / sr))] || 0; L[ch][j] += v * gainAt(lt); }
    }
  };
  const lay = layout(P); let n = 0; const all = lay.length + P.audio.length + P.layers.length;
  for (const o of lay) { const c = o.c, m = media.get(c.media); n++; if (onTick) onTick(n / all); if (!m || m.kind !== 'video' || c.mute || !c.vol) continue;
    const plain = !c.curve && c.speed === 1; await add(m, { plain, in: c.in, at: lt => srcAt(c, lt).s }, o.start, o.dur, lt => fadeGain(c.vol, lt, o.dur, c.fadeIn, c.fadeOut)); }
  for (const l of P.layers) { n++; if (l.kind !== 'overlay' || l.mute || !l.vol) continue; const m = media.get(l.media); if (!m || m.kind !== 'video') continue;
    await add(m, { plain: (l.speed || 1) === 1, in: l.in || 0, at: lt => (l.in || 0) + lt * (l.speed || 1) }, l.start, l.dur, lt => fadeGain(l.vol, lt, l.dur, l.fadeIn, l.fadeOut)); }
  for (const a of P.audio) { n++; if (onTick) onTick(n / all); if (a.mute || !a.vol) continue; const m = media.get(a.media); if (!m) continue;
    const d = a.loopToEnd ? Math.max(0, T - a.start) : aDur(a), seg = a.out - a.in, sp = a.speed || 1;
    await add(m, { plain: sp === 1 && !a.loopToEnd, in: a.in, at: lt => a.in + ((lt * sp) % seg) }, a.start, d, lt => fadeGain(a.vol, lt, d, a.fadeIn, a.fadeOut));
  }
  // gentle limiter so loud mixes don't crackle
  for (const ch of L) for (let i = 0; i < ch.length; i++) { const v = ch[i]; ch[i] = v > 1 || v < -1 ? Math.tanh(v) : v; }
  return { L, sr, len };
}
// reverse a sound (for reversed clips)
export function reverseBuffer(b) { const a = new OfflineAudioContext(b.numberOfChannels, b.length, b.sampleRate).createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = a.getChannelData(c); for (let i = 0, n = s.length; i < n; i++) d[i] = s[n - 1 - i]; } return a; }

// ── beats: an onset curve, the tempo from its autocorrelation, then a beat grid lined up with the strongest hits ──
export async function findBeats(m, from = 0, to = Infinity) {
  const b = await audioBuffer(m); if (!b) return [];
  const sr = b.sampleRate, d = b.getChannelData(0), hop = 512, n = Math.floor(d.length / hop), e = new Float32Array(n), on = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k += 2) { const v = d[i * hop + k]; s += v * v; } e[i] = Math.sqrt(s); }
  for (let i = 1; i < n; i++) { let avg = 0; for (let k = 1; k <= 8; k++) avg += e[Math.max(0, i - k)]; on[i] = Math.max(0, e[i] - avg / 8); }
  const fps = sr / hop; let bestLag = 0, bv = -1;
  for (let bpm = 70; bpm <= 180; bpm += .5) { const lag = fps * 60 / bpm, L = Math.round(lag); let s = 0; for (let i = L; i < n; i++) s += on[i] * on[i - L]; s *= 1 + .1 * Math.exp(-Math.pow((bpm - 120) / 40, 2)); if (s > bv) { bv = s; bestLag = lag; } }
  if (!bestLag) return []; let bestPh = 0, pv = -1;
  for (let ph = 0; ph < bestLag; ph++) { let s = 0; for (let i = ph; i < n; i += bestLag) s += on[Math.round(i)]; if (s > pv) { pv = s; bestPh = ph; } }
  const out = []; for (let i = bestPh; i < n; i += bestLag) { const t = i / fps; if (t >= from && t <= to) out.push(t); }
  return out;
}

// ── sound effects, synthesised ──
export const SFX = { whoosh: 'Whoosh', rise: 'Riser', pop: 'Pop', click: 'Click', ding: 'Ding', boom: 'Boom', shutter: 'Camera', glitch: 'Glitch', swipe: 'Swipe', bell: 'Bell', drop: 'Bass drop', tick: 'Tick tock' };
export function sfx(type) {
  const sr = 48000, dur = { whoosh: .8, rise: 2.2, pop: .25, click: .08, ding: 1.4, boom: 1.6, shutter: .35, glitch: .6, swipe: .45, bell: 2, drop: 1.8, tick: 2 }[type] || 1, n = Math.ceil(sr * dur), d = new Float32Array(n);
  let ph = 0, lp = 0; const noise = () => Math.random() * 2 - 1;
  for (let i = 0; i < n; i++) { const t = i / sr, p = t / dur; let v = 0;
    switch (type) {
      case 'whoosh': case 'swipe': { const f = type === 'swipe' ? .35 : .08 + .5 * Math.sin(Math.PI * p); lp += f * (noise() - lp); v = lp * Math.sin(Math.PI * p) * 1.6; break; }
      case 'rise': { const f = .02 + .5 * p * p; lp += f * (noise() - lp); ph += 2 * Math.PI * (120 + 900 * p * p) / sr; v = (lp * .7 + Math.sin(ph) * .25) * p; break; }
      case 'pop': ph += 2 * Math.PI * (600 * Math.exp(-t * 30) + 180) / sr; v = Math.sin(ph) * Math.exp(-t * 22); break;
      case 'click': v = noise() * Math.exp(-t * 300) + Math.sin(2 * Math.PI * 2000 * t) * Math.exp(-t * 120) * .5; break;
      case 'ding': v = (Math.sin(2 * Math.PI * 1320 * t) + .5 * Math.sin(2 * Math.PI * 2640 * t) + .25 * Math.sin(2 * Math.PI * 3960 * t)) * Math.exp(-t * 3.5) * .5; break;
      case 'bell': v = (Math.sin(2 * Math.PI * 523 * t) + .6 * Math.sin(2 * Math.PI * 1307 * t) + .3 * Math.sin(2 * Math.PI * 2093 * t)) * Math.exp(-t * 2) * .45; break;
      case 'boom': ph += 2 * Math.PI * (40 + 120 * Math.exp(-t * 8)) / sr; lp += .02 * (noise() - lp); v = (Math.sin(ph) + lp * 2) * Math.exp(-t * 2.5); break;
      case 'drop': ph += 2 * Math.PI * (30 + 200 * Math.exp(-t * 3)) / sr; v = Math.tanh(Math.sin(ph) * 2) * Math.exp(-t * 1.4) * .8; break;
      case 'shutter': v = noise() * (Math.exp(-t * 60) + (t > .12 ? Math.exp(-(t - .12) * 50) : 0)) * .8; break;
      case 'glitch': { const s = Math.floor(t * 40) % 3; ph += 2 * Math.PI * [220, 880, 3520][s] / sr; v = (Math.sign(Math.sin(ph)) * .4 + noise() * .3 * (s === 2)) * (1 - p); break; }
      case 'tick': { const k = t % .5; v = (Math.floor(t / .5) % 2 ? Math.sin(2 * Math.PI * 1500 * k) : Math.sin(2 * Math.PI * 1000 * k)) * Math.exp(-k * 80); break; }
    }
    d[i] = Math.max(-1, Math.min(1, v * .9)); }
  return wav([d], sr);
}
export function wav(chs, sr) {
  const n = chs[0].length, c = chs.length, buf = new DataView(new ArrayBuffer(44 + n * c * 2)), s = (o, t) => { for (let i = 0; i < t.length; i++) buf.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); buf.setUint32(4, 36 + n * c * 2, true); s(8, 'WAVE'); s(12, 'fmt '); buf.setUint32(16, 16, true); buf.setUint16(20, 1, true); buf.setUint16(22, c, true); buf.setUint32(24, sr, true); buf.setUint32(28, sr * c * 2, true); buf.setUint16(32, c * 2, true); buf.setUint16(34, 16, true); s(36, 'data'); buf.setUint32(40, n * c * 2, true);
  let o = 44; for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { const v = Math.max(-1, Math.min(1, chs[k][i])); buf.setInt16(o, v < 0 ? v * 32768 : v * 32767, true); o += 2; }
  return new Blob([buf.buffer], { type: 'audio/wav' });
}

// ── voice-over ──
export async function recordVoice(onLevel) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!type) { stream.getTracks().forEach(t => t.stop()); throw new Error('This browser can’t record sound.'); }
  const rec = new MediaRecorder(stream, { mimeType: type }), parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const a = ctx(), an = a.createAnalyser(); an.fftSize = 512; a.createMediaStreamSource(stream).connect(an); const buf = new Uint8Array(an.fftSize); let raf = 0;
  const loop = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); if (onLevel) onLevel(m / 128); raf = requestAnimationFrame(loop); }; loop();
  rec.start(250);
  return { stop: () => new Promise(r => { rec.onstop = () => { cancelAnimationFrame(raf); stream.getTracks().forEach(t => t.stop()); r(new Blob(parts, { type: type.split(';')[0] })); }; rec.stop(); }) };
}
