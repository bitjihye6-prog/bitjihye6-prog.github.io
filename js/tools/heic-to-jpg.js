/* HEIC to JPG: the browser's own decoder if it has one (Safari), else our HEIF reader plus the device's HEVC decoder.
   Several photos at once; one photo downloads directly, more come as a ZIP. Nothing is uploaded. */
import { $, el, status, pickFiles, fmtSize } from './kit.js';
import { canvasBlob, showResult, outName, loadJsZip, progress } from './common.js';
import { parseHeif, decodeHeif } from './heif.js';
let files = [];
$('#qual').addEventListener('input', () => { $('#qv').textContent = $('#qual').value + '%'; });
pickFiles(f => /\.(heic|heif)$/i.test(f.name) || /hei[cf]/i.test(f.type), list => {
  files = list.filter(f => f.size < 100 * 1048576).slice(0, 100); $('#result').style.display = 'none';
  const ul = $('#files'); ul.textContent = ''; files.forEach(f => { const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, fmtSize(f.size)); });
  $('#opts').hidden = !files.length; status(files.length ? '' : 'Those files are too big.', !files.length);
}, { bad: 'Choose HEIC or HEIF photos (from an iPhone).' });
async function toCanvas(f) {
  try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); return c; } catch (e) { /* not built in: read it ourselves */ }
  let info; try { info = parseHeif(await f.arrayBuffer()); } catch (e) { throw new Error(e.message === 'avif' ? 'is an AVIF picture inside, which this tool can’t read yet' : e.message === 'too big' ? 'is too large' : 'isn’t a photo this tool can read'); }
  try { return await decodeHeif(info); } catch (e) { throw new Error('nodecoder'); }
}
$('#go').addEventListener('click', async () => {
  if (!files.length) return; $('#go').disabled = true; const type = $('#fmt').value, q = +$('#qual').value / 100, ext = type === 'image/png' ? 'png' : 'jpg', out = [], bad = [];
  for (let i = 0; i < files.length; i++) {
    status('Converting ' + (i + 1) + ' of ' + files.length + '…'); progress(i / files.length);
    try { const c = await toCanvas(files[i]); out.push({ name: outName(files[i].name, '', ext), blob: await canvasBlob(c, type, q), w: c.width, h: c.height }); c.width = c.height = 0; }
    catch (e) { if (e.message === 'nodecoder') { progress(null); $('#go').disabled = false; return status('This browser can’t decode HEIC photos. Try Chrome on Android, Safari, or Edge on Windows with the HEVC extension.', true); } bad.push(files[i].name + ' ' + e.message); }
  }
  progress(null); $('#go').disabled = false;
  if (!out.length) return status('None of these could be converted. ' + bad.slice(0, 2).join('; ') + '.', true);
  if (out.length === 1) showResult(out[0].blob, out[0].name, 'Photo converted', out[0].w + ' × ' + out[0].h + ' · ' + fmtSize(out[0].blob.size));
  else { const JSZip = await loadJsZip(), z = new JSZip(), used = new Set(); out.forEach(o => { let n = o.name, k = 2; while (used.has(n)) n = o.name.replace(/(\.\w+)$/, '-' + k++ + '$1'); used.add(n); z.file(n, o.blob); });
    const zb = await z.generateAsync({ type: 'blob' }); showResult(zb, 'photos-' + ext + '.zip', out.length + ' photos converted', 'ZIP · ' + fmtSize(zb.size)); }
  status(bad.length ? bad.length + ' couldn’t be converted: ' + bad.slice(0, 3).join('; ') + '.' : '', !!bad.length);
});
