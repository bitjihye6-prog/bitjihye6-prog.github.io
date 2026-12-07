/* Mute video: the picture is copied with no sound track. Nothing is uploaded. */
import { $, status } from './kit.js';
import { oneVideo, record, fit, scaleTo, fmtTime } from './vidkit.js';
import { showResult, outName, fmtSize, progress } from './common.js';
let file = null, info = null; oneVideo((f, i) => { file = f; info = i; });
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#pv').pause(); $('#go').disabled = true; progress(0); status('Working… this takes as long as the video.');
  try { const [w, h] = scaleTo(info.w, info.h); const r = await record({ clips: [{ file }], width: w, height: h, mute: true, draw: fit, onTick: progress });
    progress(null); status(''); showResult(r.blob, outName(file.name, '-muted', r.ext), 'Silent video ready', fmtTime(r.seconds) + ' · ' + w + '×' + h + ' · ' + fmtSize(r.blob.size)); }
  catch (e) { progress(null); status(e.message || 'Sorry, this video couldn’t be changed.', true); }
  $('#go').disabled = false;
});
