/* A small HEIC/HEIF reader: finds the main picture's tiles in the file, then the device's own HEVC decoder
   (WebCodecs) turns each tile into pixels. Only the boxes needed for a still photo are read; anything odd is refused.
   No third-party code, and nothing leaves the device. */

const fourcc = (d, o) => String.fromCharCode(d[o], d[o + 1], d[o + 2], d[o + 3]);
function boxes(d, start, end) {
  const out = []; let o = start;
  while (o + 8 <= end) {
    const dv = new DataView(d.buffer, d.byteOffset); let size = dv.getUint32(o), hdr = 8; const type = fourcc(d, o + 4);
    if (size === 1) { size = Number(dv.getBigUint64(o + 8)); hdr = 16; } else if (size === 0) size = end - o;
    if (size < hdr || o + size > end) throw new Error('bad box');
    out.push({ type, start: o, body: o + hdr, end: o + size }); o += size;
  }
  return out;
}
const kid = (d, b, t, full = false) => boxes(d, b.body + (full ? 4 : 0), b.end).find(x => x.type === t);

export function parseHeif(buf) {
  const d = new Uint8Array(buf), dv = new DataView(d.buffer, d.byteOffset), top = boxes(d, 0, d.length);
  const ftyp = top.find(b => b.type === 'ftyp'); if (!ftyp) throw new Error('not heif');
  const brands = []; for (let o = ftyp.body; o + 4 <= ftyp.end; o += 4) brands.push(fourcc(d, o));
  if (!brands.some(b => /^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(b))) throw new Error('not heif');
  const meta = top.find(b => b.type === 'meta'); if (!meta) throw new Error('no meta');
  const mk = boxes(d, meta.body + 4, meta.end), get = t => mk.find(b => b.type === t);
  // primary item
  const pitm = get('pitm'), pv = d[pitm.body]; const primary = pv === 0 ? dv.getUint16(pitm.body + 4) : dv.getUint32(pitm.body + 4);
  // item types
  const types = new Map(), iinf = get('iinf'), iv = d[iinf.body]; const ic = iv === 0 ? dv.getUint16(iinf.body + 4) : dv.getUint32(iinf.body + 4);
  boxes(d, iinf.body + 4 + (iv === 0 ? 2 : 4), iinf.end).slice(0, ic).forEach(b => { if (b.type !== 'infe') return; const v = d[b.body]; if (v < 2) return; let o = b.body + 4; const id = v === 2 ? dv.getUint16(o) : dv.getUint32(o); o += (v === 2 ? 2 : 4) + 2; types.set(id, fourcc(d, o)); });
  // where each item's bytes are
  const loc = new Map(), iloc = get('iloc'), lv = d[iloc.body]; let o = iloc.body + 4;
  const s1 = d[o] >> 4, s2 = d[o] & 15, s3 = d[o + 1] >> 4, s4 = lv >= 1 ? d[o + 1] & 15 : 0; o += 2;
  const rd = n => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + d[o + i]; o += n; return v; };
  const n = lv < 2 ? rd(2) : rd(4);
  for (let i = 0; i < n; i++) {
    const id = lv < 2 ? rd(2) : rd(4), method = lv >= 1 ? rd(2) & 15 : 0; rd(2); const base = rd(s3), ec = rd(2), ext = [];
    for (let e = 0; e < ec; e++) { if (lv >= 1 && s4) rd(s4); ext.push([base + rd(s1), rd(s2)]); }
    loc.set(id, { method, ext });
  }
  const idat = get('idat');
  const bytesOf = id => { const L = loc.get(id); if (!L) throw new Error('no data'); const at = L.method === 1 ? (idat ? idat.body : -1) : 0; if (at < 0 || L.method > 1) throw new Error('unsupported'); const parts = L.ext.map(([off, len]) => d.subarray(at + off, at + off + (len || (L.method === 1 ? idat.end - idat.body - off : d.length - off)))); if (parts.length === 1) return parts[0]; const all = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let k = 0; parts.forEach(p => { all.set(p, k); k += p.length; }); return all; };
  // references (a grid's tiles)
  const refs = new Map(), iref = get('iref');
  if (iref) { const rv = d[iref.body]; boxes(d, iref.body + 4, iref.end).forEach(b => { let p = b.body; const r = () => { const v = rv === 0 ? dv.getUint16(p) : dv.getUint32(p); p += rv === 0 ? 2 : 4; return v; }; const from = r(), c = dv.getUint16(p); p += 2; const to = []; for (let i = 0; i < c; i++) to.push(r()); if (b.type === 'dimg') refs.set(from, to); }); }
  // properties
  const iprp = get('iprp'), ipco = kid(d, iprp, 'ipco'), ipma = kid(d, iprp, 'ipma'), props = boxes(d, ipco.body, ipco.end), assoc = new Map();
  { const mv = d[ipma.body], fl = d[ipma.body + 3]; let p = ipma.body + 4; const c = dv.getUint32(p); p += 4;
    for (let i = 0; i < c; i++) { const id = mv < 1 ? dv.getUint16(p) : dv.getUint32(p); p += mv < 1 ? 2 : 4; const ac = d[p++], list = []; for (let a = 0; a < ac; a++) { let idx; if (fl & 1) { idx = dv.getUint16(p) & 0x7fff; p += 2; } else idx = d[p++] & 0x7f; if (idx) list.push(props[idx - 1]); } assoc.set(id, list); } }
  const prop = (id, t) => (assoc.get(id) || []).find(b => b && b.type === t);
  const ptype = types.get(primary); let tiles, rows = 1, cols = 1, W, H;
  if (ptype === 'grid') {
    const g = bytesOf(primary), big = g[1] & 1, gv = new DataView(g.buffer, g.byteOffset); rows = g[2] + 1; cols = g[3] + 1;
    W = big ? gv.getUint32(4) : gv.getUint16(4); H = big ? gv.getUint32(big ? 8 : 6) : gv.getUint16(6); tiles = refs.get(primary) || [];
    if (tiles.length !== rows * cols) throw new Error('bad grid');
  } else if (ptype === 'hvc1') { tiles = [primary]; } else throw new Error(ptype === 'av01' ? 'avif' : 'unsupported');
  const hv = prop(tiles[0], 'hvcC'); if (!hv) throw new Error('no hvcC');
  const ispe = prop(tiles[0], 'ispe'), tw = dv.getUint32(ispe.body + 4), th = dv.getUint32(ispe.body + 8);
  if (ptype !== 'grid') { W = tw; H = th; }
  if (W * H > 80e6) throw new Error('too big');
  const irot = prop(primary, 'irot'), imir = prop(primary, 'imir');
  return { W, H, rows, cols, tw, th, hvcC: d.slice(hv.body, hv.end), tiles: tiles.map(id => bytesOf(id)), rot: irot ? (d[irot.body] & 3) : 0, mir: imir ? (d[imir.body] & 1) + 1 : 0 };
}

// "hvc1.1.6.L93.B0" style codec string, from the hvcC record
export function codecString(c) {
  const space = c[1] >> 6, tier = (c[1] >> 5) & 1, prof = c[1] & 31; let compat = ((c[2] << 24) | (c[3] << 16) | (c[4] << 8) | c[5]) >>> 0, rev = 0;
  for (let i = 0; i < 32; i++) { rev = (rev << 1) | (compat & 1); compat >>>= 1; }
  const cons = [...c.subarray(6, 12)]; while (cons.length && cons[cons.length - 1] === 0) cons.pop();
  return ['hvc1', (space ? 'ABC'[space - 1] : '') + prof, (rev >>> 0).toString(16), (tier ? 'H' : 'L') + c[12]].concat(cons.map(b => b.toString(16).toUpperCase())).join('.');
}

// Decode with WebCodecs into a canvas the size of the photo, turned and mirrored as the file says.
export async function decodeHeif(info) {
  if (!('VideoDecoder' in window)) throw new Error('nodecoder');
  const config = { codec: codecString(info.hvcC), description: info.hvcC, optimizeForLatency: true };
  const sup = await VideoDecoder.isConfigSupported(config).catch(() => ({ supported: false })); if (!sup.supported) throw new Error('nodecoder');
  const c = document.createElement('canvas'); c.width = info.W; c.height = info.H; const x = c.getContext('2d');
  await new Promise((res, rej) => {
    let n = 0; const dec = new VideoDecoder({
      output: f => { const i = Number(f.timestamp), r = Math.floor(i / info.cols), col = i % info.cols; x.drawImage(f, col * info.tw, r * info.th); f.close(); if (++n === info.tiles.length) { dec.close(); res(); } },
      error: e => rej(e) });
    dec.configure(config); info.tiles.forEach((t, i) => dec.decode(new EncodedVideoChunk({ type: 'key', timestamp: i, data: t })));
    dec.flush().catch(rej);
  });
  if (!info.rot && !info.mir) return c;
  const sw = info.rot & 1, o = document.createElement('canvas'); o.width = sw ? c.height : c.width; o.height = sw ? c.width : c.height; const y = o.getContext('2d');
  y.translate(o.width / 2, o.height / 2); y.rotate(-info.rot * Math.PI / 2); if (info.mir === 1) y.scale(-1, 1); else if (info.mir === 2) y.scale(1, -1); y.drawImage(c, -c.width / 2, -c.height / 2); return o;
}
