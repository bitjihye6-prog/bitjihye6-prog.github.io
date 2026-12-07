/* Video speed: played at the new speed while the recorder copies it, so slow motion takes longer to make. */
import { $, status } from './kit.js';
import { oneVideo, record, fit, scaleTo, fmtTime } from './vidkit.js';
import { showResult, outName, fmtSize, progress } from './common.js';
let file = null, info = null; oneVideo((f, i) => { file = f; info = i; est(); });
const est = () => { if (!info) return; const s = +$('#sp').value; $('#est').textContent = 'New length ' + fmtTime(info.duration / s) + '. Making it takes about as long.' + (s > 2 && $('#snd').checked ? ' At this speed some browsers drop the sound.' : ''); $('#pv').playbackRate = s; };
['#sp', '#snd'].forEach(x => $(x).addEventListener('input', est));
$('#go').addEventListener('click', async () => {
  if (!file) return; $('#pv').pause(); $('#go').disabled = true; progress(0); status('Working…');
  try { const s = +$('#sp').value, [w, h] = scaleTo(info.w, info.h); const r = await record({ clips: [{ file }], width: w, height: h, rate: s, mute: !$('#snd').checked, draw: fit, onTick: progress });
    progress(null); status(''); showResult(r.blob, outName(file.name, '-' + s + 'x', r.ext), s < 1 ? 'Slow-motion video ready' : 'Fast video ready', fmtTime(r.seconds) + ' · ' + w + '×' + h + ' · ' + fmtSize(r.blob.size)); }
  catch (e) { progress(null); status(e.message || 'Sorry, this video couldn’t be changed.', true); }
  $('#go').disabled = false;
});
