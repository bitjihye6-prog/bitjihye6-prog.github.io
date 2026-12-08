/* Video editor: opening the visitor's files (as local blob: addresses, never uploaded), thumbnails, sound waves,
   and the <video>/<audio> elements that play them. */
import { media, uid } from './core.js';

const LIMIT = 1024 * 1048576;
export const isVid = f => /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name);
export const isImg = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|avif|bmp)$/i.test(f.name);
export const isAud = f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i.test(f.name);

const once = (el, ok, bad) => new Promise((res, rej) => { const a = () => { done(); res(); }, b = () => { done(); rej(new Error('format')); }, done = () => { el.removeEventListener(ok, a); el.removeEventListener(bad, b); }; el.addEventListener(ok, a); el.addEventListener(bad, b); });
export function seekTo(v, t) { return new Promise(r => { if (Math.abs(v.currentTime - t) < 0.002 && v.readyState >= 2) return r(); const f = () => { v.removeEventListener('seeked', f); r(); }; v.addEventListener('seeked', f); v.currentTime = t; setTimeout(f, 1500); }); }

export async function addMedia(file, kind) {
  if (file.size > LIMIT) throw new Error(file.name + ' is over 1 GB, too big for a browser.');
  kind = kind || (isVid(file) ? 'video' : isImg(file) ? 'image' : isAud(file) ? 'audio' : '');
  if (!kind) throw new Error(file.name + ' isn’t a video, photo or sound file.');
  const m = { id: uid('m'), kind, file, name: file.name, url: URL.createObjectURL(file), thumbs: [], peaks: null };
  if (kind === 'video') {
    const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.playsInline = true; v.src = m.url;
    try { await once(v, 'loadedmetadata', 'error'); } catch (e) { URL.revokeObjectURL(m.url); throw new Error(file.name + ' couldn’t be opened. Your browser may not play this format; try an MP4.'); }
    if (!v.videoWidth) throw new Error(file.name + ' has no picture.');
    m.duration = Number.isFinite(v.duration) ? v.duration : 0; m.w = v.videoWidth; m.h = v.videoHeight; m.probe = v;
    if (!m.duration) { v.currentTime = 1e9; await once(v, 'seeked', 'error').catch(() => {}); m.duration = v.duration || 1; }
  } else if (kind === 'image') {
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error(file.name + ' couldn’t be opened.'); }
    const k = Math.min(1, 2160 / Math.max(bmp.width, bmp.height)); if (k < 1) { const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close(); bmp = c.transferToImageBitmap(); }
    m.img = bmp; m.w = bmp.width; m.h = bmp.height; m.duration = 3600;
  } else {
    const a = document.createElement('audio'); a.preload = 'auto'; a.src = m.url;
    try { await once(a, 'loadedmetadata', 'error'); } catch (e) { URL.revokeObjectURL(m.url); throw new Error(file.name + ' couldn’t be opened. Try an MP3 or M4A.'); }
    m.duration = a.duration || 1;
  }
  media.set(m.id, m); return m;
}
// a picture made in the editor (freeze frame) becomes media too
export async function addBitmap(bmp, name) { const m = { id: uid('m'), kind: 'image', name, img: bmp, w: bmp.width, h: bmp.height, duration: 3600, thumbs: [] }; media.set(m.id, m); return m; }
export async function addBlob(blob, name, kind) { return addMedia(new File([blob], name, { type: blob.type }), kind); }

// small pictures along a clip for the timeline
export async function thumbs(m, n = 8, h = 56) {
  if (m.thumbs.length) return m.thumbs;
  const w = Math.round(h * (m.w || 16) / (m.h || 9)), mk = src => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h); return c; };
  if (m.kind === 'image') { m.thumbs = [mk(m.img)]; return m.thumbs; }
  if (m.kind !== 'video') return [];
  const v = m.probe; n = Math.max(2, Math.min(n, Math.ceil(m.duration)));
  for (let i = 0; i < n; i++) { await seekTo(v, Math.min(m.duration - 0.05, (i + 0.5) * m.duration / n)); m.thumbs.push(mk(v)); }
  return m.thumbs;
}
// decoded sound, kept for waveforms, beat finding and export
const decoded = new Map();
export async function audioBuffer(m) {
  if (decoded.has(m.id)) return decoded.get(m.id);
  const p = (async () => { if (!m.file || m.file.size > 400 * 1048576) return null; try { const ac = new OfflineAudioContext(2, 48000, 48000); return await ac.decodeAudioData(await m.file.arrayBuffer()); } catch (e) { return null; } })();
  decoded.set(m.id, p); return p;
}
export async function peaks(m, per = 20) {
  if (m.peaks) return m.peaks; const b = await audioBuffer(m); if (!b) { m.peaks = []; return m.peaks; }
  const d = b.getChannelData(0), n = Math.ceil(b.duration * per), step = Math.floor(d.length / n) || 1, out = new Float32Array(n);
  for (let i = 0; i < n; i++) { let mx = 0; for (let j = i * step, e = Math.min(d.length, j + step); j < e; j += 16) { const v = Math.abs(d[j]); if (v > mx) mx = v; } out[i] = mx; }
  m.peaks = out; m.hasAudio = out.some(v => v > 0.002); return out;
}

// one playing element per clip or sound item (the same file can be in two clips at once during a transition)
const pool = new Map();
export function elFor(key, m) {
  let e = pool.get(key); if (e && e.mid === m.id) return e.el;
  if (e) dropEl(key);
  const el = document.createElement(m.kind === 'audio' ? 'audio' : 'video'); el.preload = 'auto'; el.playsInline = true; el.src = m.url; el.crossOrigin = 'anonymous';
  if (el.tagName === 'VIDEO') el.muted = false; el.preservesPitch = true;
  pool.set(key, { el, mid: m.id }); return el;
}
export function dropEl(key) { const e = pool.get(key); if (!e) return; e.el.pause(); e.el.removeAttribute('src'); e.el.load(); if (e.node) try { e.node.disconnect(); } catch (x) { /* gone */ } pool.delete(key); }
export const poolEntry = key => pool.get(key);
export const poolKeys = () => [...pool.keys()];
export function pauseAll() { pool.forEach(e => { if (!e.el.paused) e.el.pause(); }); }
