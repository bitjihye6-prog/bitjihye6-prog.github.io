/* Join videos: clips play one after another into the same recording, in the order shown. Nothing is uploaded. */
import { $, el, status, pickFiles, fmtSize } from './kit.js';
import { isVideo, record, fit, even, fmtTime, recorderType } from './vidkit.js';
import { openVideo, MAX_VIDEO } from './media.js';
import { showResult, fmtSize as fs, progress } from './common.js';
let clips = [];
pickFiles(isVideo, async list => {
  if (!recorderType()) return status('This browser can’t make videos. Try Chrome or Edge.', true);
  for (const f of list) { if (f.size > MAX_VIDEO) { status(f.name + ' is over 1 GB.', true); continue; } try { const i = await openVideo(f); URL.revokeObjectURL(i.url); clips.push({ file: f, w: i.w, h: i.h, d: i.duration }); } catch (e) { status(f.name + ' couldn’t be opened.', true); } }
  if (clips.length > 20) clips = clips.slice(0, 20); paint();
}, { bad: 'Those aren’t video files.' });
function paint() {
  const ul = $('#files'); ul.textContent = '';
  clips.forEach((c, i) => { const li = el('li', '', ul); el('span', 'n', li, (i + 1) + '. ' + c.file.name); el('span', 's', li, fmtTime(c.d) + ' · ' + fmtSize(c.file.size));
    const mk = (t, lbl, fn) => { const b = el('button', 'btn ghost sm', li, t); b.type = 'button'; b.setAttribute('aria-label', lbl); b.addEventListener('click', fn); return b; };
    mk('↑', 'Move up', () => { if (i) { [clips[i - 1], clips[i]] = [clips[i], clips[i - 1]]; paint(); } }).disabled = !i;
    mk('↓', 'Move down', () => { if (i < clips.length - 1) { [clips[i + 1], clips[i]] = [clips[i], clips[i + 1]]; paint(); } }).disabled = i === clips.length - 1;
    mk('✕', 'Remove', () => { clips.splice(i, 1); paint(); }); });
  $('#opts').hidden = clips.length < 1; $('#go').disabled = clips.length < 2;
  $('#est').textContent = clips.length < 2 ? 'Add at least two clips.' : 'Total ' + fmtTime(clips.reduce((s, c) => s + c.d, 0)) + '. Making it takes about as long.';
}
$('#go').addEventListener('click', async () => {
  if (clips.length < 2) return; $('#go').disabled = true; progress(0); status('Working… this takes as long as all the clips together.');
  const p = +$('#res').value, shape = $('#shape').value, f0 = clips[0];
  const ratio = shape === '916' ? 9 / 16 : shape === '169' ? 16 / 9 : shape === '11' ? 1 : f0.w / f0.h;
  const [W, H] = ratio >= 1 ? [even(p * ratio), even(p)] : [even(p), even(p / ratio)];
  try { const r = await record({ clips, width: W, height: H, draw: fit, onTick: progress });
    progress(null); status(''); showResult(r.blob, 'joined-video.' + r.ext, clips.length + ' clips joined', fmtTime(r.seconds) + ' · ' + W + '×' + H + ' · ' + fs(r.blob.size)); }
  catch (e) { progress(null); status(e.message || 'Sorry, these videos couldn’t be joined.', true); }
  $('#go').disabled = false;
});
