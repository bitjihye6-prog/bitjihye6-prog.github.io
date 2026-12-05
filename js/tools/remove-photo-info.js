/* Remove photo info: strips location (GPS), camera and date details from photos before you share them.
   JPEG, PNG and WebP are cleaned without re-saving the picture, so quality doesn't change. All in this tab. */
import { $, el, status, dropZone, showResult, fmtSize, outName, loadJsZip, canvasBlob, progress } from './common.js';
let done = [];
const u16 = (b, o, le) => le ? b[o] | b[o + 1] << 8 : b[o] << 8 | b[o + 1];
const u32 = (b, o, le) => (le ? (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) : (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3])) >>> 0;

// read the few EXIF details we report (all checked against the data's length; a bad file just reports less)
function readExif(t) {
  const out = {}; if (t.length < 8) return out; const le = t[0] === 0x49; if (u16(t, 2, le) !== 42) return out;
  const ifd = (off, fn) => { if (off + 2 > t.length) return; const n = u16(t, off, le); for (let i = 0; i < n && off + 2 + i * 12 + 12 <= t.length; i++) { const e = off + 2 + i * 12; fn(u16(t, e, le), u16(t, e + 2, le), u32(t, e + 4, le), e + 8); } };
  const str = (cnt, vo) => { const o = cnt > 4 ? u32(t, vo, le) : vo; let s = ''; for (let i = 0; i < cnt && o + i < t.length && t[o + i]; i++) s += String.fromCharCode(t[o + i]); return s.replace(/[^\x20-\x7E]/g, '').trim().slice(0, 60); };
  const rat = o => { const n = u32(t, o, le), d = u32(t, o + 4, le); return d ? n / d : 0; };
  let gps = 0, ex = 0;
  ifd(u32(t, 4, le), (tag, ty, cnt, vo) => { if (tag === 0x010F) out.make = str(cnt, vo); if (tag === 0x0110) out.model = str(cnt, vo); if (tag === 0x0132) out.date = str(cnt, vo); if (tag === 0x0112) out.orient = u16(t, vo, le); if (tag === 0x8825) gps = u32(t, vo, le); if (tag === 0x8769) ex = u32(t, vo, le); });
  if (ex) ifd(ex, (tag, ty, cnt, vo) => { if (tag === 0x9003) out.date = str(cnt, vo); });
  if (gps) { const g = {}; ifd(gps, (tag, ty, cnt, vo) => { if ((tag === 2 || tag === 4) && cnt === 3) { const o = u32(t, vo, le); if (o + 24 <= t.length) g[tag] = rat(o) + rat(o + 8) / 60 + rat(o + 16) / 3600; } if (tag === 1 || tag === 3) g['r' + tag] = String.fromCharCode(t[vo]); });
    if (g[2] !== undefined && g[4] !== undefined) out.gps = (g.r1 === 'S' ? -g[2] : g[2]).toFixed(4) + ', ' + (g.r3 === 'W' ? -g[4] : g[4]).toFixed(4); else out.gps = 'yes'; }
  return out;
}
// a tiny EXIF block that only says which way up the photo is
function orientOnly(v) { const b = new Uint8Array([0x45, 0x78, 0x69, 0x66, 0, 0, 0x4D, 0x4D, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, v, 0, 0, 0, 0, 0, 0]); return b; }

function cleanJpeg(b) {
  const info = {}, parts = [b.subarray(0, 2)]; let o = 2, orient = 1;
  while (o + 4 <= b.length) {
    if (b[o] !== 0xFF) throw new Error('bad');
    const m = b[o + 1]; if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7) || m === 0x01) { parts.push(b.subarray(o, o + 2)); o += 2; continue; }
    if (m === 0xDA) { parts.push(b.subarray(o)); break; }   // start of the picture data: everything after is kept as it is
    const len = u16(b, o + 2), seg = b.subarray(o, o + 2 + len); if (len < 2 || o + 2 + len > b.length) throw new Error('bad');
    const id = String.fromCharCode(...seg.subarray(4, Math.min(seg.length, 18)));
    if (m === 0xE1 && id.startsWith('Exif\0')) { Object.assign(info, readExif(seg.subarray(10))); orient = info.orient || 1; info.exif = 1; }
    else if (m === 0xE1) info.xmp = 1;
    else if (m === 0xED) info.iptc = 1;
    else if (m === 0xFE) info.comment = 1;
    const keep = !(m === 0xE1 || m === 0xED || m === 0xFE || (m >= 0xE3 && m <= 0xEF && m !== 0xEE) || (m === 0xE2 && !id.startsWith('ICC_PROFILE')));
    if (keep) parts.push(seg); else if (m !== 0xE1 && m !== 0xED && m !== 0xFE) info.other = 1;
    o += 2 + len;
  }
  if (orient > 1 && orient <= 8) { const ex = orientOnly(orient), seg = new Uint8Array(4 + ex.length); seg.set([0xFF, 0xE1, (ex.length + 2) >> 8, (ex.length + 2) & 255]); seg.set(ex, 4); parts.splice(1, 0, seg); }
  return { out: join(parts), info };
}
function cleanPng(b) {
  const info = {}, parts = [b.subarray(0, 8)]; let o = 8;
  while (o + 12 <= b.length) {
    const len = u32(b, o), type = String.fromCharCode(...b.subarray(o + 4, o + 8)), end = o + 12 + len; if (end > b.length) throw new Error('bad');
    if (/^(tEXt|zTXt|iTXt|eXIf|tIME)$/.test(type)) { info[type === 'eXIf' ? 'exif' : 'text'] = 1; if (type === 'eXIf') Object.assign(info, readExif(b.subarray(o + 8, o + 8 + len))); }
    else parts.push(b.subarray(o, end));
    o = end; if (type === 'IEND') break;
  }
  return { out: join(parts), info };
}
function cleanWebp(b) {
  const info = {}, parts = []; let o = 12, vp8x = null;
  while (o + 8 <= b.length) {
    const type = String.fromCharCode(...b.subarray(o, o + 4)), len = u32(b, o + 4, true), end = o + 8 + len + (len & 1); if (o + 8 + len > b.length) throw new Error('bad');
    if (type === 'EXIF') { info.exif = 1; const d = b.subarray(o + 8, o + 8 + len); Object.assign(info, readExif(d[0] === 0x45 ? d.subarray(6) : d)); }
    else if (type === 'XMP ') info.xmp = 1;
    else { const c = b.slice(o, Math.min(end, b.length)); if (type === 'VP8X') vp8x = c; parts.push(c); }
    o = end;
  }
  if (vp8x) vp8x[8] &= ~0x0C;   // the flags that said "this file has EXIF / XMP"
  const body = join(parts), head = new Uint8Array(12); head.set(b.subarray(0, 12)); const size = body.length + 4;
  head[4] = size & 255; head[5] = size >> 8 & 255; head[6] = size >> 16 & 255; head[7] = size >>> 24 & 255;
  return { out: join([head, body]), info };
}
const join = a => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };

dropZone($('#drop'), $('#file'), f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name), async files => {
  done = []; const ul = $('#files'); ul.textContent = ''; $('#result').style.display = 'none';
  for (const [i, f] of files.slice(0, 100).entries()) {
    progress(i / files.length); const li = el('li', '', ul); el('span', 'n', li, f.name); const s = el('span', 's', li, '…');
    if (f.size > 80e6) { s.textContent = 'Too big'; continue; }
    const b = new Uint8Array(await f.arrayBuffer()); let r = null, ext;
    try {
      if (b[0] === 0xFF && b[1] === 0xD8) { r = cleanJpeg(b); ext = 'jpg'; }
      else if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) { r = cleanPng(b); ext = 'png'; }
      else if (String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') { r = cleanWebp(b); ext = 'webp'; }
    } catch (e) { r = null; }
    if (!r) {   // other formats (like HEIC) or a file we couldn't read safely: re-save it as a fresh JPEG, which carries no details
      try { const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
        r = { out: new Uint8Array(await (await canvasBlob(c, 'image/jpeg', 0.92)).arrayBuffer()), info: { resaved: 1 } }; ext = 'jpg'; }
      catch (e) { s.textContent = 'Couldn’t open'; continue; }
    }
    const I = r.info, found = [];
    if (I.gps) found.push(I.gps === 'yes' ? 'location' : 'location (' + I.gps + ')');
    if (I.make || I.model) found.push('camera (' + [I.make, I.model].filter(Boolean).join(' ') + ')');
    if (I.date) found.push('date taken');
    if (I.exif && !found.length) found.push('photo details');
    if (I.xmp || I.iptc || I.text || I.comment) found.push('editing notes');
    s.textContent = I.resaved ? 'Saved as a clean JPG' : found.length ? 'Removed: ' + found.join(', ') : 'Nothing to remove';
    done.push({ name: outName(f.name, '-clean', ext), data: r.out });
  }
  progress(null); if (!done.length) return status('None of those files could be cleaned.', true);
  status('');
  if (done.length === 1) showResult(new Blob([done[0].data]), done[0].name, 'Photo cleaned', fmtSize(done[0].data.length) + ' · the picture itself is unchanged');
  else { const Z = await loadJsZip(), z = new Z(); const seen = {}; done.forEach(d => { let n = d.name; while (seen[n]) n = n.replace(/(\.\w+)$/, '-' + (++seen[d.name]) + '$1'); seen[n] = 1; z.file(n, d.data); });
    const blob = await z.generateAsync({ type: 'blob' }); showResult(blob, 'clean-photos.zip', done.length + ' photos cleaned', 'One zip · ' + fmtSize(blob.size)); }
});
