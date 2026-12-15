/* Sound helpers shared by the audio editor and the music maker: decoding, effects that work on whole buffers (normalise,
   fades, noise reduction, voice and music split, echo, reverb, EQ), WAV and M4A saving. All in this tab. */
import { wav } from './ve/audio.js';
export { wav };
let muxP = null; const loadMux = () => muxP || (muxP = import('/js/lib/mp4-muxer.mjs'));
let AC = null; export const ac = () => { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; };
export const SR = 48000;

export async function decode(file) { const b = await file.arrayBuffer(); try { return await ac().decodeAudioData(b); } catch (e) { throw new Error('That sound couldn’t be opened. Try MP3, WAV, M4A or OGG.'); } }
export function make(ch, len, sr = SR) { return new AudioBuffer({ numberOfChannels: ch, length: Math.max(1, len), sampleRate: sr }); }
export function stereo(b) { if (b.numberOfChannels >= 2) return b; const o = make(2, b.length, b.sampleRate); o.copyToChannel(b.getChannelData(0), 0); o.copyToChannel(b.getChannelData(0), 1); return o; }
export function slice(b, from, to) { const s = Math.max(0, Math.round(from * b.sampleRate)), e = Math.min(b.length, Math.round(to * b.sampleRate)), o = make(b.numberOfChannels, e - s, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) o.copyToChannel(b.getChannelData(c).subarray(s, e), c); return o; }
export function map(b, fn) { const o = make(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); for (let i = 0; i < s.length; i++) d[i] = fn(s[i], i, c); } return o; }
export function peak(b) { let m = 0; for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c); for (let i = 0; i < s.length; i++) { const v = Math.abs(s[i]); if (v > m) m = v; } } return m; }
export function normalize(b, target = .97) { const p = peak(b) || 1, k = target / p; return map(b, v => v * k); }
export function reverse(b) { const o = make(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); for (let i = 0, n = s.length; i < n; i++) d[i] = s[n - 1 - i]; } return o; }

// offline graph: run a buffer through Web Audio nodes
export async function offline(b, build, extra = 0) { const o = new OfflineAudioContext(Math.max(2, b.numberOfChannels), b.length + Math.round(extra * b.sampleRate), b.sampleRate), src = o.createBufferSource(); src.buffer = b; const out = build(o, src) || src; out.connect(o.destination); src.start(); return o.startRendering(); }
export const eq = (b, { bass = 0, mid = 0, treble = 0 }) => offline(b, (o, s) => { const lo = o.createBiquadFilter(), md = o.createBiquadFilter(), hi = o.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 180; lo.gain.value = bass; md.type = 'peaking'; md.frequency.value = 1500; md.Q.value = .8; md.gain.value = mid; hi.type = 'highshelf'; hi.frequency.value = 4500; hi.gain.value = treble; s.connect(lo).connect(md).connect(hi); return hi; });
export const echo = (b, { delay = .3, feedback = .35, mix = .35 }) => offline(b, (o, s) => { const d = o.createDelay(2), fb = o.createGain(), wet = o.createGain(), dry = o.createGain(), out = o.createGain(); d.delayTime.value = delay; fb.gain.value = feedback; wet.gain.value = mix; dry.gain.value = 1; s.connect(dry).connect(out); s.connect(d); d.connect(fb).connect(d); d.connect(wet).connect(out); return out; }, delay * 6);
export function impulse(o, secs = 2.2, decay = 2.5) { const n = Math.round(o.sampleRate * secs), b = o.createBuffer(2, n, o.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); } return b; }
export const reverb = (b, { size = 2.2, mix = .3 }) => offline(b, (o, s) => { const cv = o.createConvolver(), wet = o.createGain(), dry = o.createGain(), out = o.createGain(); cv.buffer = impulse(o, size); wet.gain.value = mix; dry.gain.value = 1 - mix * .4; s.connect(dry).connect(out); s.connect(cv).connect(wet).connect(out); return out; }, size);
export const compress = b => offline(b, (o, s) => { const c = o.createDynamicsCompressor(); c.threshold.value = -24; c.knee.value = 12; c.ratio.value = 4; c.attack.value = .005; c.release.value = .2; const g = o.createGain(); g.gain.value = 1.6; s.connect(c).connect(g); return g; });
export const speed = async (b, rate) => { const o = new OfflineAudioContext(b.numberOfChannels, Math.ceil(b.length / rate), b.sampleRate), s = o.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(o.destination); s.start(); return o.startRendering(); };

// ── FFT (radix-2, in place) for noise reduction and the voice split ──
function fft(re, im, inv) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
const N = 2048, HOP = 512, WIN = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
// run every frame of every channel through fn(spectra) and put the result back together
async function stft(b, fn, onTick) { const chs = b.numberOfChannels, len = b.length, out = make(chs, len, b.sampleRate), ins = [...Array(chs)].map((_, c) => b.getChannelData(c)), outs = [...Array(chs)].map((_, c) => out.getChannelData(c)), norm = new Float32Array(len);
  const RE = [...Array(chs)].map(() => new Float32Array(N)), IM = [...Array(chs)].map(() => new Float32Array(N));
  for (let p = -N + HOP, f = 0; p < len; p += HOP, f++) { for (let c = 0; c < chs; c++) { const re = RE[c], im = IM[c]; for (let i = 0; i < N; i++) { const k = p + i; re[i] = k >= 0 && k < len ? ins[c][k] * WIN[i] : 0; im[i] = 0; } fft(re, im, false); }
    fn(RE, IM, f); for (let c = 0; c < chs; c++) { fft(RE[c], IM[c], true); for (let i = 0; i < N; i++) { const k = p + i; if (k >= 0 && k < len) { outs[c][k] += RE[c][i] * WIN[i]; if (!c) norm[k] += WIN[i] * WIN[i]; } } }
    if (f % 200 === 0) { if (onTick) onTick(Math.max(0, p) / len); await new Promise(r => setTimeout(r)); } }
  for (let c = 0; c < chs; c++) for (let k = 0; k < len; k++) if (norm[k] > 1e-6) outs[c][k] /= norm[k];
  return out; }
// noise reduction: learn the quietest frames' spectrum as the noise, then turn down every bin that is close to it
export async function denoise(b, strength = .7, onTick) {
  const chs = b.numberOfChannels, frames = [], mags = []; // pass 1: frame loudness and spectra of a sample of frames
  const prof = new Float32Array(N / 2 + 1); let cnt = 0; const tmp = { re: new Float32Array(N), im: new Float32Array(N) }, d0 = b.getChannelData(0);
  const loud = []; for (let p = 0; p + N < b.length; p += HOP * 4) { let e = 0; for (let i = 0; i < N; i++) e += d0[p + i] * d0[p + i]; loud.push([e, p]); }
  loud.sort((a, c) => a[0] - c[0]); const quiet = loud.slice(0, Math.max(4, Math.round(loud.length * .1)));
  for (const [, p] of quiet) { for (let i = 0; i < N; i++) { tmp.re[i] = d0[p + i] * WIN[i]; tmp.im[i] = 0; } fft(tmp.re, tmp.im, false); for (let k = 0; k <= N / 2; k++) prof[k] += Math.hypot(tmp.re[k], tmp.im[k]); cnt++; }
  for (let k = 0; k <= N / 2; k++) prof[k] /= cnt || 1; void frames; void mags; void chs;
  const prevG = new Float32Array(N / 2 + 1).fill(1), over = 1 + strength * 2.5;
  return stft(b, (RE, IM) => { for (let k = 0; k <= N / 2; k++) { let m = 0; for (let c = 0; c < RE.length; c++) m += Math.hypot(RE[c][k], IM[c][k]); m /= RE.length; let g = m > 0 ? Math.max(1 - strength * .95, 1 - over * prof[k] / m) : 0; g = Math.max(0, Math.min(1, g)); g = prevG[k] * .4 + g * .6; prevG[k] = g;
    for (let c = 0; c < RE.length; c++) { RE[c][k] *= g; IM[c][k] *= g; if (k && k < N / 2) { RE[c][N - k] *= g; IM[c][N - k] *= g; } } } }, onTick);
}
// voice and music: in a stereo mix, the singing is usually the same in both ears. Keep (voice) or remove (music) whatever is.
export async function splitVoice(b, keep = 'voice', onTick) { if (b.numberOfChannels < 2) throw new Error('This needs a stereo song: in a one-channel recording the voice and music can’t be told apart.');
  return stft(b, (RE, IM) => { for (let k = 0; k <= N / 2; k++) { const lr = RE[0][k], li = IM[0][k], rr = RE[1][k], ri = IM[1][k], ml = Math.hypot(lr, li), mr = Math.hypot(rr, ri), dot = (lr * rr + li * ri) / ((ml * mr) || 1), bal = Math.min(ml, mr) / (Math.max(ml, mr) || 1);
    const f = k * b.sampleRate / N, centre = Math.max(0, dot) * bal, inBand = f > 120 && f < 9000 ? 1 : .25; let m = Math.pow(centre, 6) * inBand; if (keep === 'music') m = 1 - m;
    for (const [R2, I2] of [[RE[0], IM[0]], [RE[1], IM[1]]]) { R2[k] *= m; I2[k] *= m; if (k && k < N / 2) { R2[N - k] *= m; I2[N - k] *= m; } } } }, onTick); }

// ── saving ──
export async function toM4A(b, onTick) { // AAC in MP4 where the browser can encode it, otherwise Opus in MP4
  if (!('AudioEncoder' in window)) return null; let cfg = null, mux = null; for (const [codec, m] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) { cfg = c; mux = m; break; } } catch (e) { /* next */ } }
  if (!cfg) return null; let s = stereo(b); if (s.sampleRate !== 48000) s = await resample(s, 48000);
  const { Muxer, ArrayBufferTarget } = await loadMux(), target = new ArrayBufferTarget(), muxer = new Muxer({ target, audio: { codec: mux, numberOfChannels: 2, sampleRate: 48000 }, fastStart: 'in-memory' });
  const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { throw e; } }); enc.configure(cfg); const L = s.getChannelData(0), R = s.getChannelData(1), F = 4800;
  for (let o = 0; o < s.length; o += F) { const n = Math.min(F, s.length - o), data = new Float32Array(n * 2); data.set(L.subarray(o, o + n), 0); data.set(R.subarray(o, o + n), n); const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / 48000 * 1e6), data }); enc.encode(ad); ad.close(); if (enc.encodeQueueSize > 20) await new Promise(r => setTimeout(r)); if (onTick) onTick(o / s.length); }
  await enc.flush(); enc.close(); muxer.finalize(); return { blob: new Blob([target.buffer], { type: 'audio/mp4' }), ext: mux === 'aac' ? 'm4a' : 'm4a' }; }
export async function resample(b, sr) { const o = new OfflineAudioContext(b.numberOfChannels, Math.ceil(b.duration * sr), sr), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); return o.startRendering(); }
export const toWav = b => wav([...Array(b.numberOfChannels)].map((_, c) => b.getChannelData(c)), b.sampleRate);

// waveform peaks for drawing
export function wavePeaks(b, n) { const d = b.getChannelData(0), d2 = b.numberOfChannels > 1 ? b.getChannelData(1) : d, out = new Float32Array(n), step = b.length / n; for (let i = 0; i < n; i++) { let m = 0; const s = Math.floor(i * step), e = Math.min(b.length, Math.floor((i + 1) * step)); for (let j = s; j < e; j += 4) { const v = Math.max(Math.abs(d[j]), Math.abs(d2[j])); if (v > m) m = v; } out[i] = m; } return out; }
