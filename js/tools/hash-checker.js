/* Hash checker: SHA-1, SHA-256 and SHA-512 from the browser's own crypto, and MD5 written out below (it is not in the browser). */
import { $, el, status, tabs, pickFiles, listFile, copyText, fmtSize } from './kit.js';
// MD5 (RFC 1321), incremental so big files are read in pieces
function md5() {
  const K = new Uint32Array(64), S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
  let h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476], buf = new Uint8Array(64), bl = 0, len = 0;
  const M = new Uint32Array(16);
  const blk = b => { for (let i = 0; i < 16; i++) M[i] = b[i * 4] | b[i * 4 + 1] << 8 | b[i * 4 + 2] << 16 | b[i * 4 + 3] << 24;
    let [a, bb, c, d] = h; for (let i = 0; i < 64; i++) { let f, g; const r = i >> 4;
      if (r === 0) { f = (bb & c) | (~bb & d); g = i; } else if (r === 1) { f = (d & bb) | (~d & c); g = (5 * i + 1) & 15; } else if (r === 2) { f = bb ^ c ^ d; g = (3 * i + 5) & 15; } else { f = c ^ (bb | ~d); g = (7 * i) & 15; }
      const s = S[r * 4 + (i & 3)], t = d; d = c; c = bb; const x = (a + f + K[i] + M[g]) >>> 0; bb = (bb + ((x << s) | (x >>> (32 - s)))) >>> 0; a = t; }
    h = [(h[0] + a) >>> 0, (h[1] + bb) >>> 0, (h[2] + c) >>> 0, (h[3] + d) >>> 0]; };
  return { update(d) { len += d.length; let i = 0; if (bl) { const n = Math.min(64 - bl, d.length); buf.set(d.subarray(0, n), bl); bl += n; i = n; if (bl === 64) { blk(buf); bl = 0; } } for (; i + 64 <= d.length; i += 64) blk(d.subarray(i, i + 64)); if (i < d.length) { buf.set(d.subarray(i), 0); bl = d.length - i; } },
    hex() { const bits = len * 8, pad = new Uint8Array(((bl < 56 ? 56 : 120) - bl)); pad[0] = 0x80; const L = new Uint8Array(8); let lo = bits >>> 0, hi = Math.floor(bits / 2 ** 32); for (let i = 0; i < 4; i++) { L[i] = lo >>> (8 * i) & 255; L[i + 4] = hi >>> (8 * i) & 255; } this.update(pad); this.update(L);
      return h.map(v => [0, 1, 2, 3].map(i => (v >>> (8 * i) & 255).toString(16).padStart(2, '0')).join('')).join(''); } };
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
let last = null;
async function hashBytes(getChunks, total) {
  const m = md5(), parts = []; let done = 0;
  for await (const c of getChunks()) { m.update(c); parts.push(c); done += c.length; if (total > 8e6) status('Reading… ' + Math.round(done / total * 100) + '%'); }
  const all = new Uint8Array(done); let o = 0; parts.forEach(p => { all.set(p, o); o += p.length; });
  const out = { 'SHA-256': hex(await crypto.subtle.digest('SHA-256', all)), 'SHA-1': hex(await crypto.subtle.digest('SHA-1', all)), 'SHA-512': hex(await crypto.subtle.digest('SHA-512', all)), MD5: m.hex() };
  status(''); return out;
}
function show(res) {
  last = res; const box = $('#out'); box.textContent = ''; if (!res) return; const want = $('#cmp').value.trim().toLowerCase().replace(/\s+/g, '');
  let any = false;
  Object.entries(res).forEach(([k, v]) => { const r = el('div', 'hashrow' + (want && want === v ? ' match' : ''), box); el('b', '', r, k); el('code', '', r, v); const b = el('button', 'btn ghost sm', r, 'Copy'); b.type = 'button'; b.addEventListener('click', () => copyText(v, b)); if (want === v) any = true; });
  if (want) el('p', any ? 'ok' : 'bad', box, any ? '✓ It matches. The file is exactly the one you were given the hash for.' : '✗ No match. The file is different, or the hash was copied wrong.');
}
tabs(t => { if (t === 'text') textRun(); else show(null); });
pickFiles(() => true, async ([f]) => {
  if (f.size > 1024 * 1048576) return status('That file is over 1 GB, too big to check in a browser.', true);
  listFile(f); status('Reading…');
  try { show(await hashBytes(async function* () { const R = f.stream().getReader(); for (;;) { const { done, value } = await R.read(); if (done) return; yield value; } }, f.size)); }
  catch (e) { status('That file couldn’t be read.', true); }
});
async function textRun() { const t = new TextEncoder().encode($('#text').value); show(await hashBytes(async function* () { yield t; }, t.length)); }
$('#text').addEventListener('input', textRun); $('#cmp').addEventListener('input', () => show(last));
