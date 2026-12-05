/* Extract audio: takes the sound out of a video (or any audio file) and saves it as a WAV file, all in this tab. */
import { $, el, showResult, outName, fmtSize } from './common.js';
import { encodeWav, status, progress, fmtTime } from './media.js';
let buf = null, file = null;
$('#file').addEventListener('change', () => take($('#file').files[0]));
const dz = $('#drop'); ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => take(e.dataTransfer.files[0])); dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file').click(); } });
async function take(f) {
  $('#file').value = ''; if (!f) return; $('#result').style.display = 'none'; buf = null;
  if (!/^(video|audio)\//.test(f.type) && !/\.(mp4|mov|webm|m4v|mkv|m4a|mp3|ogg|wav|aac)$/i.test(f.name)) return status('That isn’t a video or audio file.', true);
  if (f.size > 500 * 1048576) return status('That file is over 500 MB, too big to handle in a browser.', true);
  status('Reading the sound…'); progress(0.3);
  try { const ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); buf = await ac.decodeAudioData(await f.arrayBuffer()); }
  catch (e) { progress(null); return status('No sound could be read from that file. It may have no audio track, or your browser can’t read this format.', true); }
  progress(null);
  if (buf.duration > 30 * 60) { buf = null; return status('That’s over 30 minutes of sound, too long to save as WAV here.', true); }
  file = f; status(''); $('#opts').hidden = false;
  const ul = $('#files'); ul.textContent = ''; const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtTime(buf.duration) + ' · ' + (buf.numberOfChannels > 1 ? 'stereo' : 'mono'));
  $('#from').value = '0'; $('#to').value = buf.duration.toFixed(1);
  $('#est').textContent = 'WAV is full quality, so it’s big: about ' + fmtSize(buf.duration * buf.sampleRate * Math.min(2, buf.numberOfChannels) * 2) + '.';
}
$('#go').addEventListener('click', () => {
  if (!buf) return; let a = Math.max(0, parseFloat($('#from').value) || 0), b = Math.min(buf.duration, parseFloat($('#to').value) || buf.duration);
  if (!(b > a)) return status('The end time has to be after the start time.', true);
  const wav = encodeWav(buf, a, b); status('');
  showResult(wav, outName(file.name, '-audio', 'wav'), 'Sound saved', fmtTime(b - a) + ' · WAV · ' + fmtSize(wav.size));
});
