/* Add music to a video: the song is decoded here and mixed with the video's own sound while it records. Nothing is uploaded. */
import { $, status } from './kit.js';
import { oneVideo, record, fit, scaleTo, fmtTime } from './vidkit.js';
import { showResult, outName, fmtSize, progress } from './common.js';
let file = null, info = null, buffer = null;
oneVideo((f, i) => { file = f; info = i; $('#go').disabled = !buffer; });
$('#music').addEventListener('change', async () => {
  const f = $('#music').files[0]; $('#music').value = ''; if (!f) return;
  if (f.size > 200 * 1048576) return status('That song file is over 200 MB.', true);
  status('Opening the music…'); try { const ac = new (window.AudioContext || window.webkitAudioContext)(); buffer = await ac.decodeAudioData(await f.arrayBuffer()); ac.close(); }
  catch (e) { buffer = null; return status('That music file couldn’t be opened. Try an MP3 or M4A.', true); }
  $('#mname').textContent = f.name + ' · ' + fmtTime(buffer.duration); status(''); $('#go').disabled = !file;
});
[['#mv', '#mvv'], ['#vv', '#vvv']].forEach(([a, b]) => $(a).addEventListener('input', () => { $(b).textContent = $(a).value + '%'; }));
$('#go').addEventListener('click', async () => {
  if (!file || !buffer) return; $('#pv').pause(); $('#go').disabled = true; progress(0); status('Working… this takes as long as the video.');
  try { const [w, h] = scaleTo(info.w, info.h), vv = +$('#vv').value / 100;
    const r = await record({ clips: [{ file }], width: w, height: h, mute: vv === 0, videoVol: vv, draw: fit, onTick: progress,
      music: { buffer, vol: +$('#mv').value / 100, offset: Math.max(0, +$('#off').value || 0), loop: $('#loop').checked, fade: $('#fade').checked } });
    progress(null); status(''); showResult(r.blob, outName(file.name, '-with-music', r.ext), 'Video with music ready', fmtTime(r.seconds) + ' · ' + w + '×' + h + ' · ' + fmtSize(r.blob.size)); }
  catch (e) { progress(null); status(e.message || 'Sorry, this video couldn’t be made.', true); }
  $('#go').disabled = false;
});
