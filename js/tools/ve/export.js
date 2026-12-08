/* Video editor export. Fast path: every frame is drawn exactly and encoded with WebCodecs into an MP4 (mp4-muxer, MIT, self-hosted),
   with the sound mixed offline. Fallback: the project plays once in real time while MediaRecorder records it. All on the device. */
import { total, media } from './core.js';
import { frameSize } from './render.js';
import { Player } from './player.js';
import { mixdown, reverseBuffer, ctx, tap, untap } from './audio.js';
import { audioBuffer, seekTo } from './media.js';

let muxP = null; const loadMux = () => muxP || (muxP = import('/js/lib/mp4-muxer.mjs'));
const AVC = ['avc1.640033', 'avc1.64002A', 'avc1.640028', 'avc1.4D4028', 'avc1.42E028', 'avc1.42001F'];
async function videoCodec(w, h, fps, bitrate) {
  if (!('VideoEncoder' in window)) return null;
  for (const codec of AVC) { const c = { codec, width: w, height: h, bitrate, framerate: fps, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return { cfg: c, mux: 'avc' }; } catch (e) { /* try next */ } }
  for (const [codec, mux] of [['vp09.00.40.08', 'vp9'], ['av01.0.08M.08', 'av1']]) { const c = { codec, width: w, height: h, bitrate, framerate: fps }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return { cfg: c, mux }; } catch (e) { /* next */ } }
  return null;
}
async function audioCodec() {
  if (!('AudioEncoder' in window)) return null;
  for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) return { cfg: c, mux }; } catch (e) { /* next */ } }
  return null;
}
export async function canFast(w = 1080, h = 1920, fps = 30) { return !!(await videoCodec(w, h, fps, 8e6)); }

async function encodeAudio(muxer, ac, mix, onTick) {
  const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { throw e; } }); enc.configure(ac.cfg);
  const F = 4800; for (let o = 0; o < mix.len; o += F) { const n = Math.min(F, mix.len - o), data = new Float32Array(n * 2); data.set(mix.L[0].subarray(o, o + n), 0); data.set(mix.L[1].subarray(o, o + n), n);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / 48000 * 1e6), data }); enc.encode(ad); ad.close();
    if (enc.encodeQueueSize > 20) await new Promise(r => setTimeout(r, 0)); if (onTick) onTick(o / mix.len); }
  await enc.flush(); enc.close();
}

export async function exportVideo(P, { short = 1080, fps = 30, quality = 1, onTick, onStage, signal } = {}) {
  const [W, H] = frameSize(P, short), T = total(P); if (!T) throw new Error('Add a clip first.');
  const bitrate = Math.round(W * H * fps * .09 * quality), vc = await videoCodec(W, H, fps, bitrate);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  if (!vc) return recordRealtime(P, cv, fps, bitrate, { onTick, onStage, signal });
  const { Muxer, ArrayBufferTarget } = await loadMux(), ac = await audioCodec();
  onStage && onStage('Mixing the sound…'); const mix = ac ? await mixdown(P, p => onTick && onTick(p * .1)) : null;
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: vc.mux, width: W, height: H, frameRate: fps }, audio: ac ? { codec: ac.mux, numberOfChannels: 2, sampleRate: 48000 } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let err = null; const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { err = e; } }); enc.configure(vc.cfg);
  const pl = new Player(cv, () => P, { prefix: 'x:', silent: true }), N = Math.max(1, Math.round(T * fps));
  onStage && onStage('Making the video…');
  try {
    for (let i = 0; i < N; i++) {
      if (signal && signal.aborted) throw new Error('stopped'); if (err) throw err;
      await pl.exact(i / fps);
      const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
      while (enc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2));
      if (onTick && i % 3 === 0) onTick(.1 + .85 * i / N);
    }
    await enc.flush(); enc.close();
    if (ac) { onStage && onStage('Adding the sound…'); await encodeAudio(muxer, ac, mix, p => onTick && onTick(.95 + .05 * p)); }
  } finally { pl.release(); }
  muxer.finalize();
  return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4', w: W, h: H, seconds: T, fast: true };
}

// real time: play the project into a full-size canvas and record it with the mixed live sound
async function recordRealtime(P, cv, fps, bitrate, { onTick, onStage, signal }) {
  const types = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const type = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t)); if (!type) throw new Error('This browser can’t make videos. Try Chrome or Edge.');
  onStage && onStage('Recording… this takes as long as the video.');
  const a = ctx(), dest = a.createMediaStreamDestination(), stream = cv.captureStream(fps); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
  const pl = new Player(cv, () => P, { prefix: 'r:' }), T = total(P);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate, audioBitsPerSecond: 192000 }), parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const done = new Promise(r => { rec.onstop = r; });
  await pl.exact(0); tap(dest); rec.start(1000);
  pl.onTime = t => { if (onTick) onTick(t / T); };
  await new Promise(r => { pl.onEnd = r; pl.play(); const chk = setInterval(() => { if (signal && signal.aborted) { clearInterval(chk); pl.pause(); r(); } if (!pl.playing) clearInterval(chk); }, 200); });
  await new Promise(r => setTimeout(r, 200)); rec.stop(); await done; untap(dest); pl.release();
  if (signal && signal.aborted) throw new Error('stopped');
  return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.startsWith('video/mp4') ? 'mp4' : 'webm', w: cv.width, h: cv.height, seconds: T, fast: false };
}

// Reverse a clip: frames are taken last to first and encoded into a new MP4 with the sound reversed too.
export async function reverseMedia(m, from, to, onTick) {
  const short = Math.min(1080, Math.min(m.w, m.h)), k = short / Math.min(m.w, m.h), W = Math.round(m.w * k / 2) * 2, H = Math.round(m.h * k / 2) * 2, fps = 30;
  const vc = await videoCodec(W, H, fps, Math.round(W * H * fps * .1)); if (!vc) throw new Error('This browser can’t reverse videos. Try Chrome or Edge.');
  if (to - from > 60) throw new Error('Reverse works on up to 60 seconds. Split the clip first.');
  const { Muxer, ArrayBufferTarget } = await loadMux(), ac = await audioCodec();
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: vc.mux, width: W, height: H, frameRate: fps }, audio: ac ? { codec: ac.mux, numberOfChannels: 2, sampleRate: 48000 } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  const enc = new VideoEncoder({ output: (c, mm) => muxer.addVideoChunk(c, mm), error: () => {} }); enc.configure(vc.cfg);
  const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = m.url; await new Promise(r => { v.onloadeddata = r; setTimeout(r, 4000); });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), N = Math.max(1, Math.round((to - from) * fps));
  for (let i = 0; i < N; i++) { await seekTo(v, Math.max(from, to - (i + .5) / fps)); x.drawImage(v, 0, 0, W, H); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close(); while (enc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2)); if (onTick) onTick(i / N * .9); }
  await enc.flush(); enc.close(); v.removeAttribute('src'); v.load();
  if (ac) { const b = await audioBuffer(m); if (b) { const s = Math.floor(from * b.sampleRate), e = Math.min(b.length, Math.floor(to * b.sampleRate)), seg = new OfflineAudioContext(2, Math.max(1, e - s), b.sampleRate).createBuffer(2, Math.max(1, e - s), b.sampleRate);
      for (let c = 0; c < 2; c++) seg.getChannelData(c).set(b.getChannelData(Math.min(c, b.numberOfChannels - 1)).subarray(s, e)); const r = reverseBuffer(seg);
      await encodeAudio(muxer, ac, { L: [r.getChannelData(0), r.getChannelData(1)], len: r.length }); } }
  muxer.finalize(); if (onTick) onTick(1);
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
export { media };
