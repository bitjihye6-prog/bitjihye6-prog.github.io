/* QR code reader: the browser's own BarcodeDetector where it has one, otherwise jsQR (self-hosted). From a picture or the camera.
   The camera picture is read here and never leaves the device. The code's text is shown as plain text; links open only if http(s). */
import { $, status, pickFiles, copyText } from './kit.js';
let jsqrP = null; const loadJsQR = () => jsqrP || (jsqrP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/lib/jsqr.js'; s.onload = () => res(window.jsQR); s.onerror = rej; document.head.appendChild(s); }));
let det = null; try { if ('BarcodeDetector' in window) det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; }
const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
async function read(src, w, h) {
  if (det) { try { const r = await det.detect(src); if (r.length) return r[0].rawValue; } catch (e) { /* fall back */ } }
  const k = Math.min(1, 1600 / Math.max(w, h)); cv.width = Math.round(w * k); cv.height = Math.round(h * k); ctx.drawImage(src, 0, 0, cv.width, cv.height);
  const jsQR = await loadJsQR(), d = ctx.getImageData(0, 0, cv.width, cv.height), r = jsQR(d.data, cv.width, cv.height, { inversionAttempts: 'attemptBoth' });
  return r ? r.data : null;
}
function show(text) {
  $('#result').style.display = 'block'; $('#txt').textContent = text; const a = $('#open'); let url = null;
  try { const u = new URL(text.trim()); if (u.protocol === 'https:' || u.protocol === 'http:') url = u; } catch (e) { /* not a link */ }
  a.hidden = !url; if (url) a.href = url.href;
  $('#warn').textContent = url ? 'This code links to ' + url.hostname + '. Only open it if you trust where you found the code.' : '';
  status('');
}
$('#copy').addEventListener('click', () => copyText($('#txt').textContent, $('#copy')));
pickFiles(f => /^image\//.test(f.type), async ([f]) => {
  stopCam(); status('Reading…'); let bmp; try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { return status('That picture couldn’t be opened.', true); }
  const t = await read(bmp, bmp.width, bmp.height); if (t != null) show(t); else { $('#result').style.display = 'none'; status('No QR code found. Try a closer, sharper picture.', true); }
});
let stream = null, raf = 0;
function stopCam() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; $('#pv').hidden = true; $('#cam').textContent = 'Use the camera'; }
$('#cam').addEventListener('click', async () => {
  if (stream) return stopCam();
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); }
  catch (e) { return status('The camera isn’t available. Allow camera access, or choose a photo instead.', true); }
  const v = $('#pv'); v.srcObject = stream; v.hidden = false; await v.play(); $('#cam').textContent = 'Stop the camera'; status('Point the camera at a QR code.');
  let busy = false;
  const tick = async () => { if (!stream) return; if (!busy && v.videoWidth) { busy = true; const t = await read(v, v.videoWidth, v.videoHeight); busy = false; if (t != null) { show(t); stopCam(); return; } } raf = requestAnimationFrame(tick); };
  tick();
});
