/* Rotate or flip video: quarter turns and mirroring, previewed live and recorded on the device. */
import { $, status } from './kit.js';
import { oneVideo, record, scaleTo, fmtTime } from './vidkit.js';
import { showResult, outName, fmtSize, progress } from './common.js';
let file = null, info = null, q = 0, mh = false, mv = false; const pv = $('#pv');
oneVideo((f, i) => { file = f; info = i; q = 0; mh = mv = false; show(); });
const show = () => { pv.style.transform = `rotate(${q * 90}deg) scale(${mh ? -1 : 1}, ${mv ? -1 : 1})` + (q % 2 ? ' scale(.6)' : ''); };
$('#l').addEventListener('click', () => { q = (q + 3) % 4; show(); }); $('#r').addEventListener('click', () => { q = (q + 1) % 4; show(); });
$('#h').addEventListener('click', () => { mh = !mh; show(); }); $('#v').addEventListener('click', () => { mv = !mv; show(); });
$('#go').addEventListener('click', async () => {
  if (!file) return; if (!q && !mh && !mv) return status('Turn or flip the video first.', true);
  pv.pause(); $('#go').disabled = true; progress(0); status('Working… this takes as long as the video.');
  try {
    const [w0, h0] = scaleTo(info.w, info.h), sw = q % 2, W = sw ? h0 : w0, H = sw ? w0 : h0;
    const draw = (c, v) => { c.save(); c.translate(W / 2, H / 2); c.rotate(q * Math.PI / 2); c.scale(mh ? -1 : 1, mv ? -1 : 1); c.drawImage(v, -w0 / 2, -h0 / 2, w0, h0); c.restore(); };
    const r = await record({ clips: [{ file }], width: W, height: H, draw, onTick: progress });
    progress(null); status(''); showResult(r.blob, outName(file.name, '-rotated', r.ext), 'Video ready', fmtTime(r.seconds) + ' · ' + W + '×' + H + ' · ' + fmtSize(r.blob.size));
  } catch (e) { progress(null); status(e.message || 'Sorry, this video couldn’t be changed.', true); }
  $('#go').disabled = false;
});
