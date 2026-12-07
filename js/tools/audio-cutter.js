/* Audio cutter: the sound is decoded here, the chosen part (with fades) is saved as WAV. Nothing is uploaded. */
import { $, status, pickFiles, listFile } from './kit.js';
import { encodeWav, fmtTime } from './media.js';
import { showResult, outName, fmtSize } from './common.js';
let file = null, buf = null, ac = null, playing = null; const a = $('#a'), b = $('#b'), wave = $('#wave');
pickFiles(f => /^(audio|video)\//.test(f.type) || /\.(mp3|m4a|wav|ogg|oga|aac|flac|opus|mp4|mov|webm)$/i.test(f.name), async ([f]) => {
  if (f.size > 200 * 1048576) return status('That file is over 200 MB.', true); status('Opening…');
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); buf = await ac.decodeAudioData(await f.arrayBuffer()); }
  catch (e) { return status('That file couldn’t be opened. Try an MP3, M4A or WAV.', true); }
  if (buf.duration > 3 * 3600) return status('That recording is too long to cut here.', true);
  file = f; listFile(f, fmtTime(buf.duration)); status(''); $('#opts').hidden = false; $('#result').style.display = 'none';
  const steps = Math.round(buf.duration * 10); a.max = b.max = steps; a.value = 0; b.value = Math.min(steps, 300); show(); 
}, { bad: 'That isn’t a sound or video file.' });
const t = r => +r.value / 10;
let peaks = null;
function draw() {
  const W = wave.width = wave.clientWidth * 2 || 1200, H = wave.height = 220, x = wave.getContext('2d'), d = buf.getChannelData(0), n = W / 2;
  if (!peaks || peaks.length !== n) { peaks = new Float32Array(n); const step = Math.floor(d.length / n) || 1; for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step; j < (i + 1) * step && j < d.length; j += 8) m = Math.max(m, Math.abs(d[j])); peaks[i] = m; } }
  x.clearRect(0, 0, W, H); const s = t(a) / buf.duration * n, e = t(b) / buf.duration * n;
  for (let i = 0; i < n; i++) { x.fillStyle = i >= s && i <= e ? '#7FE3D0' : 'rgba(238,242,246,.25)'; const h = Math.max(2, peaks[i] * H * 0.95); x.fillRect(i * 2, (H - h) / 2, 1.5, h); }
}
function show(which) {
  if (t(a) > t(b) - 0.5) { if (which === 'a') a.value = Math.max(0, +b.value - 5); else b.value = Math.min(+b.max, +a.value + 5); }
  $('#av').textContent = fmtTime(t(a)); $('#bv').textContent = fmtTime(t(b)); $('#len').textContent = 'Length ' + fmtTime(t(b) - t(a)); draw();
}
a.addEventListener('input', () => show('a')); b.addEventListener('input', () => show('b'));
function cut() {
  const r = buf.sampleRate, s = Math.floor(t(a) * r), e = Math.floor(t(b) * r), ch = Math.min(2, buf.numberOfChannels), out = new AudioBuffer({ length: e - s, numberOfChannels: ch, sampleRate: r });
  const fin = $('#fin').checked ? Math.min((e - s) / 3, r * 1.5) : 0, fout = $('#fout').checked ? Math.min((e - s) / 3, r * 2) : 0;
  for (let c = 0; c < ch; c++) { const src = buf.getChannelData(c).subarray(s, e), dst = out.getChannelData(c); for (let i = 0; i < src.length; i++) { let g = 1; if (i < fin) g = i / fin; if (src.length - i < fout) g = Math.min(g, (src.length - i) / fout); dst[i] = src[i] * g; } }
  return out;
}
$('#play').addEventListener('click', async () => {
  if (!buf) return; if (playing) { playing.stop(); playing = null; $('#play').textContent = '▶ Play the part'; return; }
  if (ac.state === 'suspended') await ac.resume(); const s = ac.createBufferSource(); s.buffer = cut(); s.connect(ac.destination); s.start(); playing = s; $('#play').textContent = '■ Stop';
  s.onended = () => { if (playing === s) { playing = null; $('#play').textContent = '▶ Play the part'; } };
});
$('#go').addEventListener('click', () => { if (!buf) return; const w = encodeWav(cut()); showResult(w, outName(file.name, '-cut', 'wav'), 'Cut ready', fmtTime(t(b) - t(a)) + ' · ' + fmtSize(w.size)); });
addEventListener('resize', () => { if (buf) draw(); });
