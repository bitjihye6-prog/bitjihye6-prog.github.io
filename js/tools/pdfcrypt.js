/* PDF password protection, written for Drakiverse Tools, following the PDF standard's "Standard security handler"
   (ISO 32000-1 §7.6.3 and ISO 32000-2 §7.6.4). Locking uses AES-256 (revision 6). Unlocking understands
   revisions 2–6 (RC4 40/128-bit, AES-128, AES-256). AES and SHA come from the browser (WebCrypto); MD5 and RC4,
   which the browser doesn't offer, are below. Passwords are only ever used here, in this tab. */
const enc = new TextEncoder(), S = crypto.subtle;
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ── MD5 (RFC 1321) ──
const K = new Uint32Array(64).map((_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32));
const R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
export function md5(msg) {
  const n = msg.length, len = ((n + 8) >> 6) + 1 << 6, b = new Uint8Array(len); b.set(msg); b[n] = 0x80;
  const bits = n * 8; for (let i = 0; i < 8; i++) b[len - 8 + i] = Math.floor(bits / 2 ** (8 * i)) & 255;
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476; const M = new Uint32Array(16);
  for (let o = 0; o < len; o += 64) {
    for (let i = 0; i < 16; i++) M[i] = b[o + 4 * i] | b[o + 4 * i + 1] << 8 | b[o + 4 * i + 2] << 16 | b[o + 4 * i + 3] << 24;
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g; const r = i >> 4;
      if (r === 0) { F = (B & C) | (~B & D); g = i; } else if (r === 1) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15; }
      else if (r === 2) { F = B ^ C ^ D; g = (3 * i + 5) & 15; } else { F = C ^ (B | ~D); g = (7 * i) & 15; }
      const t = D; D = C; C = B; const x = (A + F + K[i] + M[g]) | 0, s = R[r * 4 + (i & 3)]; B = (B + (x << s | x >>> (32 - s))) | 0; A = t;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const out = new Uint8Array(16); [a0, b0, c0, d0].forEach((v, i) => { for (let j = 0; j < 4; j++) out[i * 4 + j] = (v >>> (8 * j)) & 255; });
  return out;
}
// ── RC4 ──
export function rc4(key, data) {
  const s = new Uint8Array(256).map((_, i) => i); let j = 0;
  for (let i = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; }
  const o = new Uint8Array(data.length); let i = 0; j = 0;
  for (let k = 0; k < data.length; k++) { i = (i + 1) & 255; j = (j + s[i]) & 255; [s[i], s[j]] = [s[j], s[i]]; o[k] = data[k] ^ s[(s[i] + s[j]) & 255]; }
  return o;
}
// ── AES through WebCrypto ──
const aesKey = (k, use) => S.importKey('raw', k, 'AES-CBC', false, use);
const cbcEnc = async (k, iv, d) => new Uint8Array(await S.encrypt({ name: 'AES-CBC', iv }, typeof k.type === 'string' ? k : await aesKey(k, ['encrypt']), d));
// CBC without padding (the PDF uses this for its key boxes): encrypt as normal and drop the padding block
const cbcEncRaw = async (k, iv, d) => (await cbcEnc(k, iv, d)).subarray(0, d.length);
// CBC decrypt without padding: add a block that decrypts to valid padding, so WebCrypto accepts it
async function cbcDecRaw(k, iv, d) {
  const key = await aesKey(k, ['encrypt', 'decrypt']), last = d.subarray(d.length - 16);
  const pad = (await cbcEnc(key, last, new Uint8Array(16).fill(16))).subarray(0, 16);
  return new Uint8Array(await S.decrypt({ name: 'AES-CBC', iv }, key, cat(d, pad)));
}
const sha = async (alg, d) => new Uint8Array(await S.digest(alg, d));

// ISO 32000-2 algorithm 2.B: the slow, salted password hash used by AES-256 PDFs
async function hash2B(pw, salt, udata) {
  let k = await sha('SHA-256', cat(pw, salt, udata)), e = null, i = 0;
  while (i < 64 || e[e.length - 1] > i - 32) {
    const unit = cat(pw, k, udata), k1 = new Uint8Array(unit.length * 64); for (let j = 0; j < 64; j++) k1.set(unit, j * unit.length);
    e = await cbcEncRaw(k.subarray(0, 16), k.subarray(16, 32), k1);
    let m = 0; for (let j = 0; j < 16; j++) m += e[j];
    k = await sha(['SHA-256', 'SHA-384', 'SHA-512'][m % 3], e); i++;
  }
  return k.subarray(0, 32);
}
const pwBytes = p => enc.encode(String(p).normalize('NFKC')).subarray(0, 127);

// ── walking pdf-lib's objects ──
// fn(bytes, ref) returns the new bytes for every string and stream (except those listed in skip)
async function each(L, ctx, fn, skip) {
  const fix = async (o, ref) => {
    if (o instanceof L.PDFString || o instanceof L.PDFHexString) return L.PDFHexString.of(hex(await fn(o.asBytes(), ref)));
    if (o instanceof L.PDFArray) { for (let i = 0; i < o.size(); i++) { const v = o.get(i), n = await fix(v, ref); if (n !== v) o.set(i, n); } return o; }
    if (o instanceof L.PDFDict) { for (const [k, v] of o.entries()) { const n = await fix(v, ref); if (n !== v) o.set(k, n); } return o; }
    return o;
  };
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (skip.has(obj)) continue;
    if (obj instanceof L.PDFStream) {
      const t = obj.dict.get(L.PDFName.of('Type'));
      if (t && (t.asString?.() === '/XRef')) continue;
      await fix(obj.dict, ref);
      const data = await fn(obj.getContents(), ref);
      ctx.assign(ref, L.PDFRawStream.of(obj.dict, data));
    } else { const n = await fix(obj, ref); if (n !== obj) ctx.assign(ref, n); }
  }
}
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const unhex = s => { s = s.replace(/[^0-9a-f]/gi, ''); if (s.length % 2) s += '0'; const o = new Uint8Array(s.length / 2); for (let i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16); return o; };

// ── lock ──
export async function lock(L, doc, password) {
  const ctx = doc.context, pw = pwBytes(password), owner = rnd(32), fk = rnd(32);
  // P = -4: every use is allowed once the PDF is open; the password guards opening it
  const P = -4;
  const uv = rnd(8), uk = rnd(8), U = cat(await hash2B(pw, uv, new Uint8Array()), uv, uk);
  const UE = await cbcEncRaw(await hash2B(pw, uk, new Uint8Array()), new Uint8Array(16), fk);
  const ov = rnd(8), ok = rnd(8), O = cat(await hash2B(owner, ov, U), ov, ok);
  const OE = await cbcEncRaw(await hash2B(owner, ok, U), new Uint8Array(16), fk);
  const perms = new Uint8Array(16); new DataView(perms.buffer).setInt32(0, P, true); perms.set([255, 255, 255, 255, 84, 97, 100, 98], 4); perms.set(rnd(4), 12);
  const Perms = await cbcEncRaw(fk, new Uint8Array(16), perms);
  const key = await aesKey(fk, ['encrypt']);
  await each(L, ctx, async b => { const iv = rnd(16); return cat(iv, await cbcEnc(key, iv, b)); }, new Set());
  const H = x => L.PDFHexString.of(hex(x));
  const dict = ctx.obj({ Filter: 'Standard', V: 5, R: 6, Length: 256, P, EncryptMetadata: true, StmF: 'StdCF', StrF: 'StdCF',
    CF: { StdCF: { AuthEvent: 'DocOpen', CFM: 'AESV3', Length: 32 } } });
  dict.set(L.PDFName.of('O'), H(O)); dict.set(L.PDFName.of('U'), H(U)); dict.set(L.PDFName.of('OE'), H(OE)); dict.set(L.PDFName.of('UE'), H(UE)); dict.set(L.PDFName.of('Perms'), H(Perms));
  ctx.trailerInfo.Encrypt = ctx.register(dict);
  const id = H(rnd(16)); ctx.trailerInfo.ID = ctx.obj([id, id]);
}

// ── unlock ──
const PAD = unhex('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A');
const pad32 = p => cat(p.subarray(0, 32), PAD.subarray(0, 32 - Math.min(32, p.length)));
const bytesOfObj = (L, o) => o instanceof L.PDFString || o instanceof L.PDFHexString ? o.asBytes() : null;

// Returns the file key for this password, or null if it's wrong. Throws for encryption this tool can't read.
async function fileKey(L, ctx, E, password) {
  const g = n => ctx.lookup(E.get(L.PDFName.of(n))), num = n => { const v = g(n); return v ? v.asNumber() : undefined; };
  const filter = g('Filter'); if (!filter || filter.asString() !== '/Standard') throw new Error('other');
  const R = num('R'), V = num('V'), O = bytesOfObj(L, g('O')), U = bytesOfObj(L, g('U')), P = num('P');
  const pw = R >= 5 ? pwBytes(password) : new Uint8Array([...String(password)].map(c => c.charCodeAt(0) & 255)).subarray(0, 32);
  if (R >= 5) {
    const UE = bytesOfObj(L, g('UE')), OE = bytesOfObj(L, g('OE'));
    const h = R === 5 ? async (p, s, u) => sha('SHA-256', cat(p, s, u)) : hash2B;
    if (eq(await h(pw, U.subarray(32, 40), new Uint8Array()), U.subarray(0, 32))) return { k: await cbcDecRaw(await h(pw, U.subarray(40, 48), new Uint8Array()), new Uint8Array(16), UE), R, V };
    const u48 = U.subarray(0, 48);
    if (eq(await h(pw, O.subarray(32, 40), u48), O.subarray(0, 32))) return { k: await cbcDecRaw(await h(pw, O.subarray(40, 48), u48), new Uint8Array(16), OE), R, V };
    return null;
  }
  const n = R === 2 ? 5 : (num('Length') || 40) / 8, ids = ctx.trailerInfo.ID, id0 = ids ? bytesOfObj(L, ctx.lookup(ids).get(0)) || new Uint8Array() : new Uint8Array();
  const em = g('EncryptMetadata'), noMeta = R >= 4 && em && em.toString() === 'false';
  const userKey = up => { let k = md5(cat(pad32(up), O, new Uint8Array([P & 255, P >> 8 & 255, P >> 16 & 255, P >>> 24 & 255]), id0, noMeta ? new Uint8Array([255, 255, 255, 255]) : new Uint8Array()));
    if (R >= 3) for (let i = 0; i < 50; i++) k = md5(k.subarray(0, n)); return k.subarray(0, n); };
  const check = k => { if (R === 2) return eq(rc4(k, PAD), U); let x = rc4(k, md5(cat(PAD, id0))); for (let i = 1; i <= 19; i++) x = rc4(k.map(b => b ^ i), x); return eq(x, U.subarray(0, 16)); };
  let k = userKey(pw); if (check(k)) return { k, R, V };
  // maybe it's the owner password: it unwraps the user password
  let ok = md5(pad32(pw)); if (R >= 3) for (let i = 0; i < 50; i++) ok = md5(ok); ok = ok.subarray(0, n);
  let up = O; if (R === 2) up = rc4(ok, O); else for (let i = 19; i >= 0; i--) up = rc4(ok.map(b => b ^ i), up);
  k = userKey(up); return check(k) ? { k, R, V } : null;
}

export async function needsPassword(L, ctx) {
  const E = ctx.lookup(ctx.trailerInfo.Encrypt); if (!E) return false;
  try { return !(await fileKey(L, ctx, E, '')); } catch (e) { return true; }
}

// Decrypts every object in place and removes the lock. Returns false if the password is wrong.
export async function unlock(L, doc, password) {
  const ctx = doc.context, E = ctx.lookup(ctx.trailerInfo.Encrypt);
  const got = await fileKey(L, ctx, E, password); if (!got) return false;
  const { k, R, V } = got;
  // which method strings and streams use
  const cf = ctx.lookup(E.get(L.PDFName.of('CF'))), method = which => {
    if (V < 4) return 'rc4';
    const n = ctx.lookup(E.get(L.PDFName.of(which))); const name = n ? n.asString().slice(1) : 'Identity'; if (name === 'Identity') return 'none';
    const f = cf && ctx.lookup(cf.get(L.PDFName.of(name))), m = f && ctx.lookup(f.get(L.PDFName.of('CFM'))); const s = m ? m.asString() : '/None';
    return s === '/V2' ? 'rc4' : s === '/AESV2' ? 'aes128' : s === '/AESV3' ? 'aes256' : 'none';
  };
  const mStr = method('StrF'), mStm = method('StmF');
  const objKey = (ref, aes) => md5(cat(k, new Uint8Array([ref.objectNumber & 255, ref.objectNumber >> 8 & 255, ref.objectNumber >> 16 & 255, ref.generationNumber & 255, ref.generationNumber >> 8 & 255]), aes ? enc.encode('sAlT') : new Uint8Array())).subarray(0, Math.min(k.length + 5, 16));
  const dec = async (m, b, ref) => {
    if (m === 'none' || !b.length) return b;
    if (m === 'rc4') return rc4(objKey(ref, false), b);
    if (b.length < 32 || b.length % 16) return b.length === 16 ? new Uint8Array() : b;   // an empty string is just its IV
    const key = await aesKey(m === 'aes256' ? k : objKey(ref, true), ['decrypt']);
    try { return new Uint8Array(await S.decrypt({ name: 'AES-CBC', iv: b.subarray(0, 16) }, key, b.subarray(16))); } catch (e) { return b; }
  };
  const meta = new Set(); // with /EncryptMetadata false, the XMP metadata stream was left as it is
  const em = ctx.lookup(E.get(L.PDFName.of('EncryptMetadata'))); if (R >= 4 && em && em.toString() === 'false') for (const [, o] of ctx.enumerateIndirectObjects()) if (o instanceof L.PDFStream) { const t = o.dict.get(L.PDFName.of('Type')); if (t && t.asString?.() === '/Metadata') meta.add(o); }
  // strings and streams use different methods, so streams are handled by marking which bytes came from where
  const skip = new Set([E, ...meta]);
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (skip.has(obj)) continue;
    const fixStr = async o => {
      if (o instanceof L.PDFString || o instanceof L.PDFHexString) return L.PDFHexString.of(hex(await dec(mStr, o.asBytes(), ref)));
      if (o instanceof L.PDFArray) { for (let i = 0; i < o.size(); i++) { const v = o.get(i), n = await fixStr(v); if (n !== v) o.set(i, n); } }
      else if (o instanceof L.PDFDict) for (const [kk, v] of o.entries()) { const n = await fixStr(v); if (n !== v) o.set(kk, n); }
      return o;
    };
    if (obj instanceof L.PDFStream) {
      const t = obj.dict.get(L.PDFName.of('Type')); if (t && t.asString?.() === '/XRef') continue;
      await fixStr(obj.dict); ctx.assign(ref, L.PDFRawStream.of(obj.dict, await dec(mStm, obj.getContents(), ref)));
    } else { const n = await fixStr(obj); if (n !== obj) ctx.assign(ref, n); }
  }
  ctx.trailerInfo.Encrypt = undefined;
  return true;
}
