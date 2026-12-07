/* Voice recorder: the microphone is recorded by the browser's MediaRecorder; recordings stay in this tab until saved. */
import { $, el, status, download } from './kit.js';
import { fmtSize } from './common.js';
let rec = null, stream = null, t0 = 0, timer = 0, ac = null, an = null, raf = 0, n = 0;
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
const pick = () => window.MediaRecorder ? TYPES.find(t => MediaRecorder.isTypeSupported(t)) : null;
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function meter() {
  const c = $('#meter'), x = c.getContext('2d'), W = c.width = c.clientWidth * 2, H = c.height = 80, d = new Uint8Array(an.fftSize);
  const loop = () => { an.getByteTimeDomainData(d); x.clearRect(0, 0, W, H); x.strokeStyle = '#7FE3D0'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < d.length; i++) { const X = i / d.length * W, Y = d[i] / 255 * H; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); raf = requestAnimationFrame(loop); }; loop();
}
$('#go').addEventListener('click', async () => {
  if (rec) { rec.stop(); return; }
  const type = pick(); if (!type) return status('This browser can’t record sound. Try Chrome, Edge, Firefox or Safari.', true);
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { return status('The microphone isn’t available. Allow microphone access for this site and try again.', true); }
  status(''); const parts = []; rec = new MediaRecorder(stream, { mimeType: type }); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  ac = new (window.AudioContext || window.webkitAudioContext)(); an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); meter();
  rec.onstop = () => {
    clearInterval(timer); cancelAnimationFrame(raf); stream.getTracks().forEach(t => t.stop()); ac.close(); rec = null; $('#go').textContent = '● Record'; $('#go').classList.remove('on');
    const blob = new Blob(parts, { type: type.split(';')[0] }), ext = /mp4/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm', name = 'recording-' + (++n) + '.' + ext, secs = (Date.now() - t0) / 1000;
    const li = el('li', '', $('#list')); el('span', 'n', li, name); el('span', 's', li, fmt(secs) + ' · ' + fmtSize(blob.size));
    const au = el('audio', '', li); au.controls = true; au.src = URL.createObjectURL(blob);
    const b = el('button', 'btn ghost sm', li, 'Save'); b.type = 'button'; b.addEventListener('click', () => download(blob, name));
  };
  rec.start(500); t0 = Date.now(); $('#go').textContent = '■ Stop'; $('#go').classList.add('on'); timer = setInterval(() => { $('#time').textContent = fmt((Date.now() - t0) / 1000); }, 250);
});
