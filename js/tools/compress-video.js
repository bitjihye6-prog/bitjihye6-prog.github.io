/* Compress video: plays your video once in this tab while the browser's recorder copies it smaller. Nothing is uploaded. */
import { $, el, showResult, outName, fmtSize } from './common.js';
import { openVideo, videoError, rerecord, recorderType, MAX_VIDEO, status, progress, fmtTime } from './media.js';
let file = null, info = null;
const LV = { small: { h: 480, k: 0.07 }, mid: { h: 720, k: 0.09 }, good: { h: 1080, k: 0.11 } };
const fit = (w, h, maxH) => { const s = Math.min(1, maxH / Math.min(w, h)); return [Math.round(w * s / 2) * 2, Math.round(h * s / 2) * 2]; };
const pv = $('#pv');
$('#file').addEventListener('change', () => take($('#file').files[0]));
const dz = $('#drop'); ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => take(e.dataTransfer.files[0])); dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file').click(); } });
async function take(f) {
  $('#file').value = ''; if (!f) return; $('#result').style.display = 'none';
  if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name)) return status('That isn’t a video file.', true);
  if (f.size > MAX_VIDEO) return status('That video is over 1 GB, too big to handle in a browser.', true);
  if (!recorderType()) return status('This browser can’t make videos. Try Chrome or Edge.', true);
  try { info = await openVideo(f, pv); } catch (e) { return status(videoError(e), true); }
  file = f; status(''); $('#opts').hidden = false;
  const ul = $('#files'); ul.textContent = ''; const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, info.w + '×' + info.h + ' · ' + fmtTime(info.duration) + ' · ' + fmtSize(f.size));
  guess();
}
function guess() {
  if (!info) return; const L = LV[document.querySelector('input[name=lvl]:checked').value], [w, h] = fit(info.w, info.h, L.h);
  const vb = Math.round(w * h * 30 * L.k), est = (vb + 128000) / 8 * info.duration;
  $('#est').textContent = 'About ' + fmtSize(est) + ' at ' + w + '×' + h + '. It takes as long as the video (' + fmtTime(info.duration) + '); keep this tab open.';
}
document.querySelectorAll('input[name=lvl]').forEach(r => r.addEventListener('change', guess));
$('#go').addEventListener('click', async () => {
  if (!file) return; const L = LV[document.querySelector('input[name=lvl]:checked').value], [w, h] = fit(info.w, info.h, L.h);
  $('#go').disabled = true; progress(0); status('Working… the video plays silently while it’s copied.');
  try {
    const r = await rerecord(file, { width: w, height: h, vbps: Math.round(w * h * 30 * L.k), mute: $('#mute').checked, onTick: f => progress(Math.min(1, f)) });
    progress(null); status('');
    const pct = Math.round((1 - r.blob.size / file.size) * 100);
    showResult(r.blob, outName(file.name, '-smaller', r.ext), pct > 0 ? pct + '% smaller' : 'Done', fmtSize(file.size) + ' → ' + fmtSize(r.blob.size) + ' · ' + w + '×' + h + ' · ' + r.ext.toUpperCase());
    if (pct <= 0) status('This video was already small. Try a lower setting.');
  } catch (e) { progress(null); status(e.message || 'Sorry, this video couldn’t be compressed.', true); }
  $('#go').disabled = false;
});
