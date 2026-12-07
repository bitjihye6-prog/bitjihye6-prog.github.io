/* Screen recorder: getDisplayMedia (the browser asks what to share), optionally mixed with the microphone, recorded here. */
import { $, status, download } from './kit.js';
import { recorderType } from './media.js';
let rec = null, streams = [], blob = null, ext = 'webm', t0 = 0, timer = 0;
const ok = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !!recorderType();
if (!ok) { $('#go').disabled = true; $('#sup').textContent = 'This browser can’t record the screen. On a computer, use Chrome, Edge or Firefox. On a phone, use the phone’s own screen recorder.'; }
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function stopAll() { streams.forEach(s => s.getTracks().forEach(t => t.stop())); streams = []; clearInterval(timer); }
$('#go').addEventListener('click', async () => {
  if (rec) { rec.stop(); return; }
  let screen; try { screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: $('#sys').checked }); } catch (e) { return status('Recording didn’t start. Choose a screen, window or tab to share.', true); }
  streams = [screen]; const tracks = [...screen.getVideoTracks()]; let ac = null;
  let mic = null; if ($('#mic').checked) { try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); streams.push(mic); } catch (e) { status('The microphone isn’t available, so only the screen is recorded.', true); } }
  const sys = screen.getAudioTracks();
  if (mic && sys.length) { ac = new AudioContext(); const d = ac.createMediaStreamDestination(); ac.createMediaStreamSource(new MediaStream(sys)).connect(d); ac.createMediaStreamSource(mic).connect(d); tracks.push(...d.stream.getAudioTracks()); }
  else tracks.push(...sys, ...(mic ? mic.getAudioTracks() : []));
  const rt = recorderType(tracks.some(t => t.kind === 'audio')); ext = rt.ext; const parts = [];
  rec = new MediaRecorder(new MediaStream(tracks), { mimeType: rt.type }); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  rec.onstop = () => { stopAll(); if (ac) ac.close(); rec = null; blob = new Blob(parts, { type: rt.type.split(';')[0] }); const v = $('#pv'); v.src = URL.createObjectURL(blob); v.hidden = false; $('#dl2').hidden = false; $('#go').textContent = 'Start recording'; status('Done. Watch it below, then download it.'); };
  screen.getVideoTracks()[0].addEventListener('ended', () => { if (rec && rec.state !== 'inactive') rec.stop(); });
  rec.start(1000); t0 = Date.now(); $('#go').textContent = '■ Stop recording'; status(''); $('#pv').hidden = true; $('#dl2').hidden = true;
  timer = setInterval(() => { $('#time').textContent = fmt((Date.now() - t0) / 1000); }, 250);
});
$('#dl2').addEventListener('click', () => { if (blob) download(blob, 'screen-recording.' + ext); });
