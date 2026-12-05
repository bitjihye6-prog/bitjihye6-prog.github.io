/* Trim video: choose a start and end, and the browser's recorder copies just that part. Nothing is uploaded. */
import { $, el, showResult, outName, fmtSize } from './common.js';
import { openVideo, videoError, rerecord, recorderType, MAX_VIDEO, status, progress, fmtTime } from './media.js';
let file = null, info = null;
const pv = $('#pv'), a = $('#a'), b = $('#b');
$('#file').addEventListener('change', () => take($('#file').files[0]));
const dz = $('#drop'); ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => take(e.dataTransfer.files[0])); dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file').click(); } });
async function take(f) {
  $('#file').value = ''; if (!f) return; $('#result').style.display = 'none';
  if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name)) return status('That isn’t a video file.', true);
  if (f.size > MAX_VIDEO) return status('That video is over 1 GB, too big to handle in a browser.', true);
  if (!recorderType()) return status('This browser can’t make videos. Try Chrome or Edge.', true);
  try { info = await openVideo(f, pv); } catch (e) { return status(videoError(e), true); }
  file = f; status(''); $('#opts').hidden = false; pv.controls = true;
  const ul = $('#files'); ul.textContent = ''; const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtTime(info.duration) + ' · ' + fmtSize(f.size));
  const steps = Math.round(info.duration * 10); a.max = b.max = steps; a.value = 0; b.value = steps; show();
}
const t = r => +r.value / 10;
function show(which) {
  if (t(a) > t(b) - 0.5) { if (which === 'a') a.value = Math.max(0, +b.value - 5); else b.value = Math.min(+b.max, +a.value + 5); }
  $('#av').textContent = fmtTime(t(a)); $('#bv').textContent = fmtTime(t(b)); $('#len').textContent = 'Clip length ' + fmtTime(t(b) - t(a));
  if (which) pv.currentTime = which === 'a' ? t(a) : t(b);
}
a.addEventListener('input', () => show('a')); b.addEventListener('input', () => show('b'));
$('#seta').addEventListener('click', () => { a.value = Math.round(pv.currentTime * 10); show(); });
$('#setb').addEventListener('click', () => { b.value = Math.round(pv.currentTime * 10); show(); });
$('#go').addEventListener('click', async () => {
  if (!file) return; pv.pause(); $('#go').disabled = true; progress(0); status('Working… this takes as long as the clip.');
  try {
    const s = Math.min(1, 1920 / Math.max(info.w, info.h)), w = Math.round(info.w * s / 2) * 2, h = Math.round(info.h * s / 2) * 2;
    const r = await rerecord(file, { start: t(a), end: t(b), width: w, height: h, vbps: Math.round(w * h * 30 * 0.12), onTick: f => progress(Math.min(1, f)) });
    progress(null); status('');
    showResult(r.blob, outName(file.name, '-trimmed', r.ext), 'Clip ready', fmtTime(t(b) - t(a)) + ' · ' + w + '×' + h + ' · ' + fmtSize(r.blob.size) + ' · ' + r.ext.toUpperCase());
  } catch (e) { progress(null); status(e.message || 'Sorry, this video couldn’t be trimmed.', true); }
  $('#go').disabled = false;
});
