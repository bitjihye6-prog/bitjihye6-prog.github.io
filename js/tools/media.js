/* Shared video and audio helpers for Drakiverse Tools. Everything runs in this tab with the browser's own
   video player and recorder; the visitor's file is opened as a local blob: address and never uploaded.
   GIF and WAV files are written here byte by byte (GIF89a and RIFF/WAVE formats). */
import { status, progress } from './common.js';

export const MAX_VIDEO = 1024 * 1048576;   // 1 GB: bigger files make phones run out of memory

// Open a video file in a <video> element and wait until its size and length are known.
export function openVideo(file, video = document.createElement('video')) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    video.preload = 'auto'; video.playsInline = true; video.src = url;
    video.onloadedmetadata = () => { video.onerror = null; if (!video.videoWidth) { URL.revokeObjectURL(url); rej(new Error('novideo')); } else res({ video, url, duration: video.duration, w: video.videoWidth, h: video.videoHeight }); };
    video.onerror = () => { URL.revokeObjectURL(url); rej(new Error('format')); };
  });
}
export const videoError = e => e && e.message === 'novideo' ? 'That file has no picture track.' : 'That video couldn’t be opened. Your browser may not play this format; try an MP4.';

// The best file type this browser's recorder can make: MP4 where it can, WebM otherwise.
export function recorderType(audio = true) {
  const list = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  if (!window.MediaRecorder) return null;
  for (const t of list) if (MediaRecorder.isTypeSupported(t)) return { type: t, ext: t.startsWith('video/mp4') ? 'mp4' : 'webm' };
  return null;
}

const seek = (v, t) => new Promise(r => { if (Math.abs(v.currentTime - t) < 0.001 && v.readyState >= 2) return r(); v.addEventListener('seeked', () => r(), { once: true }); v.currentTime = t; });

// Keep the screen on while a long job runs (where the browser allows it).
let lock = null;
export async function awake(on) { try { if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; } }

// Play the video once from start to end while the recorder copies it at a new size and bit rate.
// This takes as long as the clip itself. Returns { blob, ext }.
export async function rerecord(file, { start = 0, end, width, height, vbps, abps = 128000, fps = 30, mute = false, onTick } = {}) {
  const rt = recorderType(); if (!rt) throw new Error('This browser can’t record video. Try Chrome or Edge.');
  const { video, url, duration } = await openVideo(file); end = Math.min(end ?? duration, duration);
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(fps);
  let ac = null;
  if (!mute) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaElementSource(video), dest = ac.createMediaStreamDestination(); src.connect(dest);
      dest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); } catch (e) { ac = null; }
  } else video.muted = true;
  const rec = new MediaRecorder(stream, { mimeType: rt.type, videoBitsPerSecond: vbps, audioBitsPerSecond: mute ? undefined : abps });
  const parts = []; rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
  const done = new Promise(r => { rec.onstop = r; });
  await seek(video, start); ctx.drawImage(video, 0, 0, width, height);
  let stopped = false;
  const draw = () => { if (stopped) return; ctx.drawImage(video, 0, 0, width, height); if (onTick) onTick((video.currentTime - start) / Math.max(0.01, end - start));
    if (video.currentTime >= end - 0.02 || video.ended) { stop(); return; }
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(draw); else requestAnimationFrame(draw); };
  const stop = () => { if (stopped) return; stopped = true; video.pause(); setTimeout(() => rec.state !== 'inactive' && rec.stop(), 120); };
  video.addEventListener('ended', stop);
  if (ac && ac.state === 'suspended') await ac.resume();
  rec.start(1000); await awake(true);
  try { await video.play(); } catch (e) { stop(); throw new Error('The video couldn’t be played here. Tap the button again.'); }
  draw();
  await done; await awake(false); stream.getTracks().forEach(t => t.stop()); if (ac) ac.close(); URL.revokeObjectURL(url); video.removeAttribute('src'); video.load();
  return { blob: new Blob(parts, { type: rt.type.split(';')[0] }), ext: rt.ext };
}

// Grab frames at even steps between start and end, drawn into a w × h canvas.
export async function grabFrames(file, { start, end, fps, w, h, onTick }) {
  const { video, url } = await openVideo(file), c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }), out = [], n = Math.max(1, Math.round((end - start) * fps));
  video.muted = true;
  for (let i = 0; i < n; i++) { await seek(video, Math.min(end - 0.001, start + i / fps)); ctx.drawImage(video, 0, 0, w, h); out.push(ctx.getImageData(0, 0, w, h).data.slice()); if (onTick) onTick((i + 1) / n); }
  URL.revokeObjectURL(url); video.removeAttribute('src'); video.load();
  return out;
}

// ── GIF89a ──
// One shared 256-colour palette, chosen by median cut over a sample of every frame; ordered dithering hides banding.
function palette(frames, n = 255) {
  const px = [], step = Math.max(1, Math.floor(frames.length * frames[0].length / 4 / 60000));
  frames.forEach(f => { for (let i = 0; i < f.length; i += 4 * step) px.push([f[i], f[i + 1], f[i + 2]]); });
  let boxes = [px];
  while (boxes.length < n) {
    let bi = -1, best = -1, ch = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } const s = (hi - lo) * b.length; if (s > best) { best = s; bi = i; ch = c; } } });
    if (bi < 0 || best <= 0) break; const b = boxes[bi].sort((p, q) => p[ch] - q[ch]), m = b.length >> 1; boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  return boxes.filter(b => b.length).map(b => { const s = [0, 0, 0]; b.forEach(p => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return s.map(v => Math.round(v / b.length)); });
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.5) * 24);
function lzw(idx, minCode) {
  const out = [], clear = 1 << minCode, eoi = clear + 1; let size = minCode + 1, next = eoi + 1, dict = new Map(), cur = 0, bits = 0;
  const emit = c => { cur |= c << bits; bits += size; while (bits >= 8) { out.push(cur & 255); cur >>>= 8; bits -= 8; } };
  emit(clear); let w = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], key = w * 4096 + k, got = dict.get(key);
    if (got !== undefined) { w = got; continue; }
    emit(w); if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; } else { emit(clear); dict = new Map(); size = minCode + 1; next = eoi + 1; }
    w = k;
  }
  emit(w); emit(eoi); if (bits) out.push(cur & 255);
  return out;
}
export function encodeGif(frames, w, h, delayCs, onTick) {
  const pal = palette(frames); while (pal.length < 256) pal.push([0, 0, 0]);
  const cache = new Int16Array(32768).fill(-1);
  const near = (r, g, b) => { const k = (r >> 3) << 10 | (g >> 3) << 5 | (b >> 3); let v = cache[k]; if (v >= 0) return v; let bd = 1e9;
    for (let i = 0; i < 256; i++) { const p = pal[i], d = (p[0] - r) ** 2 * 3 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 2; if (d < bd) { bd = d; v = i; } } cache[k] = v; return v; };
  const B = []; const s = t => { for (let i = 0; i < t.length; i++) B.push(t.charCodeAt(i)); }, u16 = v => B.push(v & 255, v >> 8 & 255);
  s('GIF89a'); u16(w); u16(h); B.push(0xF7, 0, 0); pal.forEach(p => B.push(p[0], p[1], p[2]));
  B.push(0x21, 0xFF, 11); s('NETSCAPE2.0'); B.push(3, 1, 0, 0, 0);   // loop forever
  frames.forEach((f, fi) => {
    B.push(0x21, 0xF9, 4, 0x04, delayCs & 255, delayCs >> 8, 0, 0); B.push(0x2C); u16(0); u16(0); u16(w); u16(h); B.push(0);
    const idx = new Uint8Array(w * h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const d = BAYER[(y & 3) * 4 + (x & 3)], o = i * 4, c = v => v + d < 0 ? 0 : v + d > 255 ? 255 : v + d | 0; idx[i] = near(c(f[o]), c(f[o + 1]), c(f[o + 2])); }
    const data = lzw(idx, 8); B.push(8); for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); B.push(n); for (let j = 0; j < n; j++) B.push(data[i + j]); } B.push(0);
    if (onTick) onTick((fi + 1) / frames.length);
  });
  B.push(0x3B);
  return new Uint8Array(B);
}

// ── WAV (16-bit PCM) ──
export function encodeWav(buf, from = 0, to = buf.duration) {
  const ch = Math.min(2, buf.numberOfChannels), rate = buf.sampleRate, a = Math.floor(from * rate), b = Math.min(buf.length, Math.floor(to * rate)), n = Math.max(0, b - a);
  const out = new DataView(new ArrayBuffer(44 + n * ch * 2)), str = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVE'); str(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const chans = Array.from({ length: ch }, (_, c) => buf.getChannelData(c)); let o = 44;
  for (let i = a; i < b; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, chans[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7FFF, true); o += 2; }
  return new Blob([out.buffer], { type: 'audio/wav' });
}

export const fmtTime = s => { s = Math.max(0, s); const m = Math.floor(s / 60), x = s - m * 60; return m + ':' + (x < 10 ? '0' : '') + x.toFixed(1); };
export { status, progress };
