/* Shared by the fifth batch of video tools: pick a video, and a recorder that plays one or more clips into a canvas
   (turned, flipped or sped up) while the browser's MediaRecorder copies it, optionally mixing in music. All on the device. */
import { $, el, status, pickFiles, fmtSize } from './kit.js';
import { openVideo, videoError, recorderType, MAX_VIDEO, awake, fmtTime } from './media.js';
export { fmtTime, recorderType };
export const isVideo = f => /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name);
export function oneVideo(ready, preview = $('#pv')) {
  pickFiles(isVideo, async ([f]) => {
    const r = $('#result'); if (r) r.style.display = 'none';
    if (f.size > MAX_VIDEO) return status('That video is over 1 GB, too big to handle in a browser.', true);
    if (!recorderType()) return status('This browser can’t make videos. Try Chrome or Edge.', true);
    let info; try { info = await openVideo(f, preview || undefined); } catch (e) { return status(videoError(e), true); }
    status(''); if (preview) preview.controls = true; $('#opts').hidden = false;
    const ul = $('#files'); if (ul) { ul.textContent = ''; const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtTime(info.duration) + ' · ' + fmtSize(f.size)); }
    ready(f, info);
  }, { bad: 'That isn’t a video file.' });
}
export const even = v => Math.max(2, Math.round(v / 2) * 2);
// clips: [{ file }]; draw(ctx, video, W, H) paints one frame; rate = playback speed; music = { buffer, vol, offset, loop, fade }
export async function record({ clips, width, height, fps = 30, rate = 1, mute = false, videoVol = 1, music = null, draw, onTick, vbps }) {
  const rt = recorderType(); if (!rt) throw new Error('This browser can’t record video. Try Chrome or Edge.');
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height);
  const stream = canvas.captureStream(fps); let ac = null, dest = null;
  if (!mute || music) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); dest = ac.createMediaStreamDestination(); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); } catch (e) { ac = null; } }
  const opened = []; for (const c of clips) opened.push(await openVideo(c.file));
  const total = opened.reduce((s, o) => s + o.duration, 0) / rate;
  const rec = new MediaRecorder(stream, { mimeType: rt.type, videoBitsPerSecond: vbps || Math.round(width * height * fps * 0.12), audioBitsPerSecond: 128000 });
  const parts = []; rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); }; const done = new Promise(r => { rec.onstop = r; });
  let mus = null;
  if (ac && ac.state === 'suspended') await ac.resume();
  rec.start(1000); await awake(true);
  if (music && ac) { const g = ac.createGain(), s = ac.createBufferSource(); s.buffer = music.buffer; s.loop = !!music.loop; g.gain.value = music.vol; s.connect(g).connect(dest);
    const t0 = ac.currentTime + Math.max(0, music.offset || 0); s.start(t0); if (music.fade && total > 3) { g.gain.setValueAtTime(music.vol, ac.currentTime + total - 2.5); g.gain.linearRampToValueAtTime(0, ac.currentTime + total); } mus = s; }
  let elapsed = 0;
  try {
    for (const o of opened) {
      const v = o.video; v.playbackRate = rate; v.preservesPitch = true; let node = null, gain = null;
      if (ac && !mute) { try { node = ac.createMediaElementSource(v); gain = ac.createGain(); gain.gain.value = videoVol; node.connect(gain).connect(dest); } catch (e) { node = null; } } else v.muted = true;
      await new Promise((res, rej) => {
        let stopped = false; const stop = () => { if (stopped) return; stopped = true; v.pause(); res(); };
        const tick = () => { if (stopped) return; draw(ctx, v, width, height); if (onTick) onTick(Math.min(1, (elapsed + v.currentTime / rate) / total));
          if (v.ended || v.currentTime >= o.duration - 0.03) { stop(); return; } if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else requestAnimationFrame(tick); };
        v.addEventListener('ended', stop); v.currentTime = 0; v.play().then(tick, () => rej(new Error('The video couldn’t be played here. Tap the button again.')));
      });
      elapsed += o.duration / rate; if (node) { node.disconnect(); gain.disconnect(); }
      URL.revokeObjectURL(o.url); v.removeAttribute('src'); v.load();
    }
  } finally {
    await new Promise(r => setTimeout(r, 150)); if (rec.state !== 'inactive') rec.stop(); await done; await awake(false);
    if (mus) try { mus.stop(); } catch (e) { /* already stopped */ } stream.getTracks().forEach(t => t.stop()); if (ac) ac.close();
  }
  return { blob: new Blob(parts, { type: rt.type.split(';')[0] }), ext: rt.ext, seconds: total };
}
// draw a frame filling the box, keeping its shape (letterboxed)
export function fit(ctx, v, W, H) { const k = Math.min(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h); }
export const scaleTo = (w, h, max = 1920) => { const k = Math.min(1, max / Math.max(w, h)); return [even(w * k), even(h * k)]; };
