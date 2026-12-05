/* Video to GIF: picks frames from a short part of your video and writes an animated GIF, all in this tab. */
import { $, el, showResult, outName, fmtSize } from './common.js';
import { openVideo, videoError, grabFrames, encodeGif, MAX_VIDEO, status, progress, fmtTime } from './media.js';
let file = null, info = null;
const pv = $('#pv'), a = $('#a'), b = $('#b'), MAXLEN = 15;
$('#file').addEventListener('change', () => take($('#file').files[0]));
const dz = $('#drop'); ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => take(e.dataTransfer.files[0])); dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file').click(); } });
async function take(f) {
  $('#file').value = ''; if (!f) return; $('#result').style.display = 'none';
  if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name)) return status('That isn’t a video file.', true);
  if (f.size > MAX_VIDEO) return status('That video is over 1 GB, too big to handle in a browser.', true);
  try { info = await openVideo(f, pv); } catch (e) { return status(videoError(e), true); }
  file = f; status(''); $('#opts').hidden = false; pv.controls = true; pv.muted = true;
  const ul = $('#files'); ul.textContent = ''; const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtTime(info.duration) + ' · ' + fmtSize(f.size));
  const steps = Math.round(info.duration * 10); a.max = b.max = steps; a.value = 0; b.value = Math.min(steps, 40); show();
}
const t = r => +r.value / 10;
function show(which) {
  if (t(b) - t(a) > MAXLEN) { if (which === 'a') b.value = +a.value + MAXLEN * 10; else a.value = +b.value - MAXLEN * 10; }
  if (t(a) > t(b) - 0.3) { if (which === 'a') a.value = Math.max(0, +b.value - 3); else b.value = Math.min(+b.max, +a.value + 3); }
  $('#av').textContent = fmtTime(t(a)); $('#bv').textContent = fmtTime(t(b)); $('#len').textContent = 'GIF length ' + fmtTime(t(b) - t(a)) + ' (up to ' + MAXLEN + ' s)';
  if (which) pv.currentTime = which === 'a' ? t(a) : t(b);
}
a.addEventListener('input', () => show('a')); b.addEventListener('input', () => show('b'));
$('#go').addEventListener('click', async () => {
  if (!file) return; pv.pause(); $('#go').disabled = true; progress(0);
  const W = +$('#w').value, fps = +$('#fps').value, s = Math.min(1, W / info.w), w = Math.round(info.w * s), h = Math.round(info.h * s);
  try {
    status('Picking frames…'); const frames = await grabFrames(file, { start: t(a), end: t(b), fps, w, h, onTick: f => progress(f * 0.5) });
    status('Making the GIF…'); await new Promise(r => setTimeout(r, 30));
    const gif = encodeGif(frames, w, h, Math.round(100 / fps), f => progress(0.5 + f * 0.5));
    progress(null); status('');
    showResult(new Blob([gif], { type: 'image/gif' }), outName(file.name, '', 'gif'), 'GIF ready', frames.length + ' frames · ' + w + '×' + h + ' · ' + fmtSize(gif.length));
    if (gif.length > 15e6) status('That’s a big GIF. For messages, try a smaller width or fewer frames per second.');
  } catch (e) { progress(null); status(e.message === 'format' ? videoError(e) : 'Sorry, this GIF couldn’t be made. Try a shorter part or a smaller size.', true); }
  $('#go').disabled = false;
});
