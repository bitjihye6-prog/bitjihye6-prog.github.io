/* Video editor: draws one frame of the project at time t onto a canvas.
   Sources (video elements or pictures) are handed in already at the right moment; this file only paints. */
import { RATIOS, layout, srcAt, kfAt, clamp } from './core.js';

export function frameSize(P, short = 1080) { const [a, b] = RATIOS[P.ratio] || [9, 16]; return a < b ? [short, Math.round(short * b / a / 2) * 2] : [Math.round(short * a / b / 2) * 2, short]; }

// ── looks ──
// Filters, in groups. Every look is our own mix of the same few steps: a CSS filter (f), warmth (wa), tint (ti), fade (fd),
// vignette (vi), grain (gr), teal-and-orange (teal), glow, a colour wash (col + ca) and a one-colour picture (mono).
// Keys of older looks stay the same, so saved projects keep their filter.
export const FILTER_GROUPS = ['Portrait', 'Everyday', 'Food', 'Travel', 'Film', 'Movie', 'Mood', 'Black & white', 'Night'];
export const FILTERS = {
  none: { n: 'None' },
  // Portrait
  natural: { n: 'Natural', c: 'Portrait', f: 'brightness(1.04) saturate(1.05) contrast(1.02)', wa: 6 },
  peach: { n: 'Peach', c: 'Portrait', f: 'brightness(1.06) saturate(1.08) contrast(.96)', wa: 14, ti: 8, fd: 6 },
  rosy: { n: 'Rosy', c: 'Portrait', f: 'brightness(1.05) saturate(1.1)', ti: 18, wa: 6 },
  porcelain: { n: 'Porcelain', c: 'Portrait', f: 'brightness(1.12) contrast(.92) saturate(.85)', wa: -6, fd: 10, glow: 1 },
  honey: { n: 'Honey', c: 'Portrait', f: 'saturate(1.1) contrast(1.04)', wa: 26, fd: 6 },
  glow: { n: 'Soft glow', c: 'Portrait', f: 'brightness(1.08) contrast(.94)', glow: 1, wa: 8 },
  clear: { n: 'Clear', c: 'Portrait', f: 'brightness(1.06) contrast(1.08) saturate(1.04)' },
  // Everyday
  fresh: { n: 'Fresh', c: 'Everyday', f: 'brightness(1.08) saturate(1.15) contrast(1.02)', wa: -6 },
  bright: { n: 'Bright', c: 'Everyday', f: 'brightness(1.15) contrast(1.02)' },
  daily: { n: 'Daily', c: 'Everyday', f: 'saturate(1.08) contrast(1.05)', wa: 4 },
  latte: { n: 'Latte', c: 'Everyday', f: 'saturate(.85) contrast(.95) brightness(1.04)', wa: 18, fd: 14 },
  cream: { n: 'Cream', c: 'Everyday', f: 'brightness(1.08) saturate(.9) contrast(.9)', wa: 12, fd: 18 },
  breeze: { n: 'Breeze', c: 'Everyday', f: 'brightness(1.08) saturate(1.05)', wa: -16, fd: 8 },
  sunny: { n: 'Sunny', c: 'Everyday', f: 'brightness(1.08) saturate(1.2)', wa: 24 },
  summer: { n: 'Summer', c: 'Everyday', f: 'brightness(1.05) saturate(1.3)', wa: 22 },
  pastel: { n: 'Pastel', c: 'Everyday', f: 'brightness(1.08) contrast(.85) saturate(.8)', fd: 22 },
  // Food
  tasty: { n: 'Tasty', c: 'Food', f: 'saturate(1.3) contrast(1.08) brightness(1.04)', wa: 14 },
  crisp: { n: 'Crisp', c: 'Food', f: 'contrast(1.18) saturate(1.12) brightness(1.03)' },
  juicy: { n: 'Juicy', c: 'Food', f: 'saturate(1.45) contrast(1.05)', ti: 6 },
  bakery: { n: 'Bakery', c: 'Food', f: 'saturate(1.05) contrast(.98) brightness(1.06)', wa: 30, fd: 8 },
  brunch: { n: 'Brunch', c: 'Food', f: 'brightness(1.1) saturate(1.1) contrast(.96)', wa: 10, fd: 10 },
  // Travel
  vivid: { n: 'Vivid', c: 'Travel', f: 'saturate(1.35) contrast(1.08)' },
  sky: { n: 'Sky', c: 'Travel', f: 'saturate(1.2) contrast(1.06)', wa: -20, col: '#2f8cff', ca: .12 },
  forest: { n: 'Forest', c: 'Travel', f: 'saturate(1.15) contrast(1.1) brightness(.96)', ti: -18, vi: 20 },
  ocean: { n: 'Ocean', c: 'Travel', f: 'saturate(1.2) contrast(1.05)', wa: -26, col: '#00a3b4', ca: .14 },
  sunset: { n: 'Sunset', c: 'Travel', f: 'saturate(1.25) contrast(1.06)', wa: 34, ti: 10, vi: 20 },
  gold: { n: 'Golden', c: 'Travel', f: 'saturate(1.15) contrast(1.05)', wa: 35, ti: -8 },
  desert: { n: 'Desert', c: 'Travel', f: 'saturate(.95) contrast(1.08) sepia(.15)', wa: 28, fd: 8 },
  alpine: { n: 'Alpine', c: 'Travel', f: 'brightness(1.06) contrast(1.12) saturate(.95)', wa: -22 },
  // Film
  film: { n: 'Film', c: 'Film', f: 'contrast(1.06) saturate(.9)', gr: 30, fd: 10, wa: 8 },
  vintage: { n: 'Vintage', c: 'Film', f: 'sepia(.35) contrast(.92) saturate(.85)', fd: 18, wa: 12, vi: 30 },
  retro: { n: 'Retro', c: 'Film', f: 'sepia(.5) saturate(1.2) hue-rotate(-12deg)', gr: 20, vi: 25 },
  s70: { n: '70s', c: 'Film', f: 'sepia(.3) saturate(1.25) contrast(.95) hue-rotate(-8deg)', wa: 20, fd: 14, gr: 18 },
  s90: { n: '90s', c: 'Film', f: 'saturate(1.15) contrast(1.1)', ti: 8, fd: 12, gr: 26, vi: 15 },
  instant: { n: 'Instant', c: 'Film', f: 'contrast(.9) saturate(.9) brightness(1.08)', wa: 10, ti: -6, fd: 24, vi: 20 },
  faded: { n: 'Faded', c: 'Film', f: 'contrast(.82) saturate(.8)', fd: 30 },
  chrome: { n: 'Chrome', c: 'Film', f: 'contrast(1.2) saturate(1.2)', wa: 6, vi: 20, gr: 10 },
  mm8: { n: '8mm', c: 'Film', f: 'sepia(.25) contrast(1.1) saturate(.9)', wa: 14, gr: 45, vi: 45, fd: 8 },
  vhs: { n: 'Tape', c: 'Film', f: 'saturate(1.3) contrast(.95) blur(.4px)', ti: 10, gr: 35, fd: 10 },
  sepia: { n: 'Sepia', c: 'Film', f: 'sepia(.85) contrast(1.05)', vi: 20 },
  // Movie
  cine: { n: 'Cinematic', c: 'Movie', f: 'contrast(1.15) saturate(1.05)', teal: 1, vi: 25 },
  blockbuster: { n: 'Blockbuster', c: 'Movie', f: 'contrast(1.25) saturate(1.15)', teal: 1, vi: 30 },
  moody: { n: 'Moody', c: 'Movie', f: 'brightness(.9) contrast(1.2) saturate(.75)', wa: -12, vi: 35 },
  thriller: { n: 'Thriller', c: 'Movie', f: 'brightness(.88) contrast(1.25) saturate(.6)', ti: -14, vi: 40 },
  matte: { n: 'Matte', c: 'Movie', f: 'contrast(.9) saturate(.85)', fd: 20, vi: 15 },
  epic: { n: 'Epic', c: 'Movie', f: 'contrast(1.2) saturate(.9) sepia(.15)', wa: 22, vi: 35 },
  bleach: { n: 'Bleach', c: 'Movie', f: 'contrast(1.35) saturate(.45) brightness(1.02)', vi: 20 },
  cyber: { n: 'Cyber', c: 'Movie', f: 'contrast(1.2) saturate(1.3) hue-rotate(-10deg)', ti: 26, wa: -24, vi: 25 },
  // Mood
  dream: { n: 'Dreamy', c: 'Mood', f: 'brightness(1.1) saturate(1.2) contrast(.9)', glow: 1 },
  lavender: { n: 'Lavender', c: 'Mood', f: 'brightness(1.05) saturate(.9) contrast(.95)', col: '#9a7bff', ca: .18, fd: 8 },
  mint: { n: 'Mint', c: 'Mood', f: 'brightness(1.05) saturate(.95)', col: '#3cffc8', ca: .14, fd: 10 },
  candy: { n: 'Candy', c: 'Mood', f: 'saturate(1.4) brightness(1.06) contrast(.95)', ti: 16, fd: 6 },
  toy: { n: 'Toy camera', c: 'Mood', f: 'saturate(1.4) contrast(1.25)', vi: 70, wa: 10 },
  cross: { n: 'Cross', c: 'Mood', f: 'contrast(1.2) saturate(1.3) hue-rotate(8deg)', ti: -16, wa: 16 },
  infra: { n: 'Infrared', c: 'Mood', f: 'hue-rotate(160deg) saturate(1.3) contrast(1.1)', ti: 10 },
  warm: { n: 'Warm', c: 'Mood', f: 'saturate(1.1)', wa: 28 },
  cool: { n: 'Cool', c: 'Mood', f: 'saturate(1.05)', wa: -28 },
  // Black & white
  bw: { n: 'B&W', c: 'Black & white', f: 'grayscale(1) contrast(1.15)' },
  noir: { n: 'Noir', c: 'Black & white', f: 'grayscale(1) contrast(1.5) brightness(.9)', vi: 45 },
  silver: { n: 'Silver', c: 'Black & white', f: 'grayscale(1) contrast(1.05) brightness(1.08)', fd: 10 },
  punch: { n: 'Hard mono', c: 'Black & white', f: 'grayscale(1) contrast(1.8)' },
  softmono: { n: 'Soft mono', c: 'Black & white', f: 'grayscale(1) contrast(.85) brightness(1.06)', fd: 16 },
  grainy: { n: 'Grainy mono', c: 'Black & white', f: 'grayscale(1) contrast(1.2)', gr: 45, vi: 25 },
  blueprint: { n: 'Blue tone', c: 'Black & white', f: 'grayscale(1) contrast(1.1)', mono: '#2a7fff' },
  rosemono: { n: 'Rose tone', c: 'Black & white', f: 'grayscale(1) contrast(1.05)', mono: '#ff6a9a' },
  tealmono: { n: 'Teal tone', c: 'Black & white', f: 'grayscale(1) contrast(1.1)', mono: '#2ec4b6' },
  // Night
  night: { n: 'Night', c: 'Night', f: 'brightness(.85) contrast(1.2) saturate(.9)', wa: -30, ti: 10 },
  neon: { n: 'Neon', c: 'Night', f: 'saturate(1.6) contrast(1.2)', ti: 22, wa: -18, glow: 1 },
  midnight: { n: 'Midnight', c: 'Night', f: 'brightness(.8) contrast(1.15) saturate(.8)', col: '#1d3cff', ca: .16, vi: 35 },
  city: { n: 'City lights', c: 'Night', f: 'contrast(1.15) saturate(1.2)', wa: 18, glow: 1, vi: 25 },
};
export function cssFilter(c) {
  const f = FILTERS[c.filter] || FILTERS.none, a = c.adj || {}, k = c.fstr ?? 1, parts = [];
  if (f.f && k > 0) parts.push(k >= 1 ? f.f : f.f.replace(/\(([\d.-]+)(deg)?\)/g, (m, v, d) => { const base = /hue/.test(m) ? 0 : /sepia|grayscale/.test(m) ? 0 : 1; return '(' + (base + (v - base) * k).toFixed(3) + (d || '') + ')'; }));
  if (a.br) parts.push(`brightness(${1 + a.br / 100})`); if (a.ct) parts.push(`contrast(${1 + a.ct / 100})`); if (a.sa) parts.push(`saturate(${1 + a.sa / 100})`); if (a.hu) parts.push(`hue-rotate(${a.hu}deg)`);
  if (a.bl) parts.push(`blur(${a.bl / 10}px)`);
  return parts.join(' ') || 'none';
}
export const extras = c => { const f = FILTERS[c.filter] || {}, a = c.adj || {}, k = c.fstr ?? 1; return { wa: (f.wa || 0) * k + (a.wa || 0), ti: (f.ti || 0) * k + (a.ti || 0), vi: (f.vi || 0) * k + (a.vi || 0), gr: (f.gr || 0) * k + (a.gr || 0), fd: (f.fd || 0) * k + (a.fd || 0), teal: f.teal ? k : 0, glow: f.glow ? k : 0, col: f.col, ca: (f.ca || 0) * k, mono: f.mono, mk: f.mono ? k : 0 }; };
let grainC = null; function grain() { if (grainC) return grainC; grainC = document.createElement('canvas'); grainC.width = grainC.height = 256; const x = grainC.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return grainC; }
// warmth, tint, fade, vignette, grain: painted only over the pixels just drawn (source-atop)
export function finish(x, W, H, e, t) {
  x.save(); x.globalCompositeOperation = 'source-atop';
  if (e.wa) { x.globalAlpha = Math.min(.45, Math.abs(e.wa) / 140); x.fillStyle = e.wa > 0 ? '#ff9a3c' : '#3c9aff'; x.globalCompositeOperation = 'soft-light'; x.fillRect(0, 0, W, H); }
  if (e.ti) { x.globalAlpha = Math.min(.35, Math.abs(e.ti) / 160); x.fillStyle = e.ti > 0 ? '#ff3cd2' : '#3cff6e'; x.globalCompositeOperation = 'soft-light'; x.fillRect(0, 0, W, H); }
  if (e.teal) { x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .35 * e.teal; const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, '#008c8c'); g.addColorStop(1, '#ff9a4a'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  if (e.mono && e.mk) { x.globalCompositeOperation = 'color'; x.globalAlpha = .85 * e.mk; x.fillStyle = e.mono; x.fillRect(0, 0, W, H); }
  if (e.col && e.ca) { x.globalCompositeOperation = 'soft-light'; x.globalAlpha = Math.min(.6, e.ca * 2); x.fillStyle = e.col; x.fillRect(0, 0, W, H); }
  if (e.fd) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = Math.min(.5, e.fd / 120); x.fillStyle = '#d8d2c8'; x.fillRect(0, 0, W, H); }
  if (e.glow) { x.globalCompositeOperation = 'screen'; x.globalAlpha = .25 * e.glow; x.filter = 'blur(' + Math.round(W / 60) + 'px)'; x.drawImage(x.canvas, 0, 0); x.filter = 'none'; }
  if (e.gr) { x.globalCompositeOperation = 'overlay'; x.globalAlpha = Math.min(.6, e.gr / 100); const p = x.createPattern(grain(), 'repeat'); x.translate(((t * 997) % 256) | 0, ((t * 571) % 256) | 0); x.fillStyle = p; x.fillRect(-256, -256, W + 512, H + 512); x.setTransform(1, 0, 0, 1, 0, 0); }
  if (e.vi) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = Math.min(.9, e.vi / 100); const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.restore();
}
const scratch = {}; function sc(k, W, H) { let c = scratch[k]; if (!c) c = scratch[k] = document.createElement('canvas'); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d', { willReadFrequently: k === 'chroma' }); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; return [c, x]; }

// ── placing a picture: crop, quarter turns, flips, fit, keyframes, Ken Burns, transition moves ──
function place(x, W, H, it, src, sw, sh, lt, dur, fx = {}) {
  const cr = it.crop || { l: 0, t: 0, r: 0, b: 0 }, cx = cr.l * sw, cy = cr.t * sh, cw = sw * (1 - cr.l - cr.r), ch = sh * (1 - cr.t - cr.b); if (cw < 2 || ch < 2) return;
  const q = ((it.rot || 0) / 90) & 3, rw = q & 1 ? ch : cw, rh = q & 1 ? cw : ch, k = kfAt(it, lt);
  let s = it.fit === 'fill' ? Math.max(W / rw, H / rh) : Math.min(W / rw, H / rh);
  if (it.box) s = it.box * Math.min(W, H) / Math.max(rw, rh);   // overlays: size as a share of the frame
  let kb = 1, kx = 0, ky = 0; if (it.kb && it.kb !== 'none' && dur) { const p = clamp(lt / dur, 0, 1); if (it.kb === 'in') kb = 1 + .15 * p; else if (it.kb === 'out') kb = 1.15 - .15 * p; else if (it.kb === 'left') { kb = 1.12; kx = (.5 - p) * .08; } else if (it.kb === 'right') { kb = 1.12; kx = (p - .5) * .08; } }
  s *= k.scale * kb * (fx.s || 1);
  x.save(); x.globalAlpha *= clamp(k.opacity * (fx.alpha ?? 1), 0, 1);
  if (fx.clip) fx.clip(x, W, H);
  x.translate(W / 2 + (k.x + kx + (fx.dx || 0)) * W, H / 2 + (k.y + ky + (fx.dy || 0)) * H); x.rotate(((k.angle || 0) + (fx.a || 0)) * Math.PI / 180);
  x.scale(s * (it.flipH ? -1 : 1), s * (it.flipV ? -1 : 1)); x.rotate(q * Math.PI / 2);
  if (it.mask && it.mask !== 'none') { maskPath(x, it.mask, cw, ch); x.clip(); }
  x.drawImage(src, cx, cy, cw, ch, -cw / 2, -ch / 2, cw, ch);
  if (it.border) { x.lineWidth = it.border / s; x.strokeStyle = it.borderColor || '#fff'; if (it.mask && it.mask !== 'none') { maskPath(x, it.mask, cw, ch); x.stroke(); } else x.strokeRect(-cw / 2, -ch / 2, cw, ch); }
  x.restore();
}
function maskPath(x, m, w, h) {
  x.beginPath(); const r = Math.min(w, h) / 2;
  if (m === 'circle') x.arc(0, 0, r, 0, Math.PI * 2);
  else if (m === 'round') x.roundRect ? x.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * .12) : x.rect(-w / 2, -h / 2, w, h);
  else if (m === 'heart') { const s = r / 16; x.moveTo(0, 6 * s); for (let a = 0; a <= Math.PI * 2 + .01; a += .05) x.lineTo(16 * s * Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s); }
  else if (m === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
  else if (m === 'line') x.rect(-w / 2, -h * .18, w, h * .36);
  x.closePath();
}
// green screen: pixels close to the key colour become see-through (worked on a smaller copy for speed)
function chroma(src, sw, sh, ck) {
  const k = Math.min(1, 540 / Math.max(sw, sh)), w = Math.max(2, Math.round(sw * k)), h = Math.max(2, Math.round(sh * k)), [c, x] = sc('chroma', w, h); x.clearRect(0, 0, w, h); x.drawImage(src, 0, 0, w, h);
  const im = x.getImageData(0, 0, w, h), d = im.data, kr = parseInt(ck.color.slice(1, 3), 16), kg = parseInt(ck.color.slice(3, 5), 16), kbb = parseInt(ck.color.slice(5, 7), 16), sim = (ck.sim ?? 40) * 2.2, sm = (ck.smooth ?? 20) * 2 + 1;
  for (let i = 0; i < d.length; i += 4) { const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kbb); if (dist < sim) d[i + 3] = 0; else if (dist < sim + sm) d[i + 3] = d[i + 3] * (dist - sim) / sm;
    if (d[i + 3] && kg > kr && kg > kbb) { const m = (d[i] + d[i + 2]) / 2; if (d[i + 1] > m) d[i + 1] = m; } }   // remove green spill
  x.putImageData(im, 0, 0); return [c, w, h];
}

// ── transitions: how the outgoing (A) and incoming (B) clips are drawn at progress p ──
export const TRANS = { fade: 'Fade', black: 'Dip to black', white: 'Dip to white', slideL: 'Slide left', slideR: 'Slide right', slideU: 'Slide up', slideD: 'Slide down', pushL: 'Push', zoomIn: 'Zoom in', zoomOut: 'Zoom out', spin: 'Spin', blur: 'Blur', wipeL: 'Wipe', wipeU: 'Wipe up', circle: 'Circle', flash: 'Flash', glitch: 'Glitch' };
const eo = p => 1 - Math.pow(1 - p, 3), ei = p => p * p * p, eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
function transFx(type, p) {
  const A = {}, B = {}; let over = null; const q = eio(p);
  switch (type) {
    case 'fade': B.alpha = p; break;
    case 'black': case 'white': if (p < .5) { A.alpha = 1; over = [type === 'black' ? '#000' : '#fff', p * 2]; } else { B.alpha = 1; A.alpha = 0; over = [type === 'black' ? '#000' : '#fff', (1 - p) * 2]; } break;
    case 'slideL': B.dx = 1 - q; break; case 'slideR': B.dx = -(1 - q); break; case 'slideU': B.dy = 1 - q; break; case 'slideD': B.dy = -(1 - q); break;
    case 'pushL': A.dx = -q; B.dx = 1 - q; break;
    case 'zoomIn': A.s = 1 + q * 1.5; A.alpha = 1 - p; B.s = .6 + .4 * q; B.alpha = p; break;
    case 'zoomOut': A.s = 1 - q * .4; A.alpha = 1 - p; B.s = 1.6 - .6 * q; B.alpha = p; break;
    case 'spin': A.a = q * 180; A.s = 1 - q * .6; A.alpha = 1 - p; B.a = (q - 1) * 180; B.s = .4 + .6 * q; B.alpha = p; break;
    case 'blur': A.blur = q * 30; B.blur = (1 - q) * 30; B.alpha = p; break;
    case 'wipeL': B.clip = (x, W, H) => { x.beginPath(); x.rect(W * (1 - q), 0, W * q, H); x.clip(); }; break;
    case 'wipeU': B.clip = (x, W, H) => { x.beginPath(); x.rect(0, H * (1 - q), W, H * q); x.clip(); }; break;
    case 'circle': B.clip = (x, W, H) => { x.beginPath(); x.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * eo(p), 0, Math.PI * 2); x.clip(); }; break;
    case 'flash': B.alpha = p > .5 ? 1 : 0; over = ['#fff', 1 - Math.abs(p - .5) * 2]; break;
    case 'glitch': B.alpha = p > .5 ? 1 : 0; A.dx = (Math.random() - .5) * .06 * (1 - Math.abs(p - .5) * 2); B.dx = A.dx; over = ['glitch', 1 - Math.abs(p - .5) * 2]; break;
    default: B.alpha = p;
  }
  return { A, B, over };
}

// ── text ──
export const FONTS = { Inter: 'Inter', Montserrat: 'Montserrat', 'Bebas Neue': 'BebasNeue', Anton: 'Anton', 'Archivo Black': 'ArchivoBlack', Bangers: 'Bangers', Pacifico: 'Pacifico', Lobster: 'Lobster', 'Dancing Script': 'DancingScript', Caveat: 'Caveat', 'Playfair Display': 'PlayfairDisplay', 'Space Mono': 'SpaceMono-Bold' };
const loaded = new Set();
export function loadFont(name) {
  if (name === 'Inter' || loaded.has(name)) return Promise.resolve(); loaded.add(name);
  try { const f = new FontFace(name, `url(/fonts/ed/${FONTS[name]}.woff2)`, { weight: '100 900' }); document.fonts.add(f); return f.load().catch(() => {}); } catch (e) { return Promise.resolve(); }
}
export const TEXT_IN = { none: 'None', fade: 'Fade', pop: 'Pop', up: 'Slide up', down: 'Slide down', left: 'From left', right: 'From right', type: 'Typewriter', zoom: 'Zoom', blur: 'Blur in', bounce: 'Bounce', spin: 'Spin' };
export const TEXT_OUT = { none: 'None', fade: 'Fade', down: 'Slide down', up: 'Slide up', zoom: 'Zoom out', blur: 'Blur out', pop: 'Pop out' };
export const TEXT_LOOP = { none: 'None', pulse: 'Pulse', wiggle: 'Wiggle', float: 'Float', flicker: 'Flicker', shake: 'Shake', rainbow: 'Rainbow' };
function textAnim(L, lt) {
  const o = { alpha: 1, dx: 0, dy: 0, s: 1, a: 0, blur: 0, chars: Infinity, hue: null }, ind = Math.min(L.inDur ?? .5, L.dur / 2), outd = Math.min(L.outDur ?? .4, L.dur / 2);
  if (L.animIn && L.animIn !== 'none' && lt < ind) { const p = clamp(lt / ind, 0, 1), e = eo(p);
    ({ fade: () => { o.alpha = p; }, pop: () => { o.s = p < .7 ? p / .7 * 1.12 : 1.12 - (p - .7) / .3 * .12; o.alpha = Math.min(1, p * 3); }, up: () => { o.dy = (1 - e) * .08; o.alpha = p; }, down: () => { o.dy = -(1 - e) * .08; o.alpha = p; },
      left: () => { o.dx = -(1 - e) * .3; o.alpha = p; }, right: () => { o.dx = (1 - e) * .3; o.alpha = p; }, type: () => { o.chars = Math.floor(p * 200); }, zoom: () => { o.s = .3 + .7 * e; o.alpha = p; }, blur: () => { o.blur = (1 - p) * 20; o.alpha = p; },
      bounce: () => { o.dy = -Math.abs(Math.cos(p * Math.PI * 2.5)) * (1 - p) * .1; o.alpha = Math.min(1, p * 4); }, spin: () => { o.a = (1 - e) * -180; o.s = e; o.alpha = p; } }[L.animIn] || (() => {}))(); }
  const left = L.dur - lt;
  if (L.animOut && L.animOut !== 'none' && left < outd) { const p = clamp(1 - left / outd, 0, 1), e = ei(p);
    ({ fade: () => { o.alpha *= 1 - p; }, down: () => { o.dy += e * .08; o.alpha *= 1 - p; }, up: () => { o.dy -= e * .08; o.alpha *= 1 - p; }, zoom: () => { o.s *= 1 - e * .7; o.alpha *= 1 - p; }, blur: () => { o.blur += p * 20; o.alpha *= 1 - p; }, pop: () => { o.s *= p < .3 ? 1 + p / .3 * .12 : 1.12 * (1 - (p - .3) / .7); } }[L.animOut] || (() => {}))(); }
  const T = lt; switch (L.loop) { case 'pulse': o.s *= 1 + .06 * Math.sin(T * 6); break; case 'wiggle': o.a += 4 * Math.sin(T * 9); break; case 'float': o.dy += .012 * Math.sin(T * 2.5); break;
    case 'flicker': o.alpha *= .65 + .35 * (Math.sin(T * 37) > -.3 ? 1 : 0); break; case 'shake': o.dx += .006 * Math.sin(T * 53); o.dy += .006 * Math.cos(T * 47); break; case 'rainbow': o.hue = (T * 120) % 360; break; }
  return o;
}
// caption looks: words appear one by one, the current word highlighted
export const CAPTION_STYLES = {
  plain: { n: 'Plain', font: 'Montserrat', color: '#ffffff', stroke: '#000000', strokeW: 6, size: 64, weight: 700 },
  box: { n: 'Boxed', font: 'Montserrat', color: '#ffffff', bg: 'rgba(0,0,0,.65)', size: 56, weight: 700 },
  bold: { n: 'Bold pop', font: 'Anton', color: '#ffffff', stroke: '#000000', strokeW: 10, size: 84, upper: true, hi: '#FFE14D', words: true },
  karaoke: { n: 'Karaoke', font: 'Montserrat', color: '#ffffff', stroke: '#000000', strokeW: 8, size: 70, weight: 800, hi: '#7FE3D0', words: true },
  neon: { n: 'Neon', font: 'Bebas Neue', color: '#7FE3D0', glow: '#7FE3D0', size: 90, upper: true },
  type: { n: 'Typewriter', font: 'Space Mono', color: '#ffffff', bg: 'rgba(0,0,0,.75)', size: 48, animIn: 'type' },
};
function drawText(x, W, H, L, lt) {
  const T = L.text, k = kfAt(L, lt), an = textAnim(L, lt); if (an.alpha <= 0.001) return;
  const u = Math.min(W, H) / 1080, size = (T.size || 72) * u * k.scale * an.s, fam = `"${T.font || 'Inter'}", Inter, system-ui, sans-serif`;
  const str = T.upper ? String(T.str || '').toUpperCase() : String(T.str || ''); let lines = str.split('\n');
  x.save(); x.globalAlpha = clamp(k.opacity * an.alpha, 0, 1);
  x.translate(W / 2 + (k.x + an.dx) * W, H / 2 + (k.y + an.dy) * H); x.rotate(((k.angle || 0) + an.a) * Math.PI / 180);
  x.font = `${T.italic ? 'italic ' : ''}${T.weight || (T.bold ? 800 : 600)} ${size}px ${fam}`; x.textBaseline = 'middle'; x.textAlign = T.align || 'center';
  if ('letterSpacing' in x) x.letterSpacing = ((T.spacing || 0) * u) + 'px';
  if (an.blur) x.filter = `blur(${an.blur * u}px)`;
  // typewriter: only the first n letters
  if (an.chars < Infinity) { let n = an.chars; lines = lines.map(l => { const s = l.slice(0, Math.max(0, n)); n -= l.length; return s; }); }
  const lh = size * (T.lineH || 1.2), widths = lines.map(l => x.measureText(l).width), maxW = Math.max(1, ...widths), h = lh * lines.length, ax = x.textAlign === 'center' ? 0 : x.textAlign === 'left' ? -maxW / 2 : maxW / 2;
  if (T.bg) { const pad = size * .3; x.fillStyle = T.bg; x.beginPath(); if (x.roundRect) x.roundRect(-maxW / 2 - pad, -h / 2 - pad * .6, maxW + pad * 2, h + pad * 1.2, size * .25); else x.rect(-maxW / 2 - pad, -h / 2 - pad * .6, maxW + pad * 2, h + pad * 1.2); x.fill(); }
  const color = an.hue != null ? `hsl(${an.hue},90%,65%)` : T.color || '#fff';
  // word-by-word captions: highlight the word being said
  const words = T.words ? str.split(/\s+/).filter(Boolean) : null, cur = words ? Math.min(words.length - 1, Math.floor(lt / Math.max(.01, L.dur) * words.length)) : -1;
  lines.forEach((ln, i) => {
    const y = -h / 2 + lh * (i + .5);
    if (T.shadow) { x.shadowColor = T.shadow; x.shadowBlur = size * .25; x.shadowOffsetY = size * .06; }
    if (T.glow) { x.shadowColor = T.glow; x.shadowBlur = size * .5; }
    if (T.strokeW) { x.lineJoin = 'round'; x.lineWidth = T.strokeW * u * k.scale; x.strokeStyle = T.stroke || '#000'; x.strokeText(ln, ax, y); }
    x.shadowColor = 'transparent';
    if (words && T.hi) { // draw word by word so one can be coloured
      let wx = x.textAlign === 'center' ? -widths[i] / 2 : ax - (x.textAlign === 'right' ? widths[i] : 0), idx = lines.slice(0, i).join(' ').split(/\s+/).filter(Boolean).length; const sp = x.measureText(' ').width; x.textAlign = 'left';
      ln.split(' ').forEach(w => { x.fillStyle = idx === cur ? T.hi : color; if (idx === cur) { x.save(); x.translate(wx + x.measureText(w).width / 2, y); x.scale(1.08, 1.08); x.fillText(w, -x.measureText(w).width / 2, 0); x.restore(); } else x.fillText(w, wx, y); wx += x.measureText(w).width + sp; idx++; });
      x.textAlign = T.align || 'center';
    } else { x.fillStyle = color; x.fillText(ln, ax, y); }
  });
  x.restore();
}
// ── stickers: emoji or simple shapes ──
export const SHAPES = { heart: '♥', star: '★', arrow: '➜', circle: '●', ring: '◯', check: '✔', cross: '✖', burst: '✸', bubble: '💬' };
function drawSticker(x, W, H, L, lt) {
  const k = kfAt(L, lt), an = textAnim(L, lt), S = L.sticker, size = 160 * Math.min(W, H) / 1080 * k.scale * an.s;
  x.save(); x.globalAlpha = clamp(k.opacity * an.alpha, 0, 1); x.translate(W / 2 + (k.x + an.dx) * W, H / 2 + (k.y + an.dy) * H); x.rotate(((k.angle || 0) + an.a) * Math.PI / 180);
  x.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (S.shape) { x.fillStyle = S.color || '#7FE3D0'; x.fillText(SHAPES[S.shape] || '★', 0, 0); } else x.fillText(S.emoji || '✨', 0, size * .05);
  x.restore();
}

// ── whole-frame effects ──
export const EFFECTS = { shake: 'Shake', zoom: 'Zoom pulse', push: 'Slow push-in', flash: 'Flash', glitch: 'Glitch', rgb: 'RGB split', vhs: 'VHS', blur: 'Blur', film: 'Old film', leak: 'Light leak', bars: 'Cinema bars', mirror: 'Mirror', strobe: 'B&W strobe', snow: 'Snow', sparkle: 'Sparkles', vignette: 'Dark edges', invert: 'Negative', bloom: 'Glow' };
function beatPulse(P, t) { let last = -9; for (const b of P.beats || []) { if (b <= t) last = b; else break; } return Math.exp(-(t - last) * 8); }
function rnd(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function effect(x, W, H, E, lt, t, P) {
  const I = (E.amount ?? 60) / 100, pulse = E.beat ? beatPulse(P, t) : 1, [c, cx] = sc('fx', W, H); cx.drawImage(x.canvas, 0, 0);
  const redraw = (dx = 0, dy = 0, s = 1, a = 0) => { x.save(); x.clearRect(0, 0, W, H); x.translate(W / 2 + dx, H / 2 + dy); x.rotate(a); x.scale(s, s); x.drawImage(c, -W / 2, -H / 2); x.restore(); };
  switch (E.type) {
    case 'shake': { const m = W * .02 * I * pulse; redraw((rnd(Math.floor(t * 30)) - .5) * m, (rnd(Math.floor(t * 30) + 9) - .5) * m, 1.04); break; }
    case 'zoom': redraw(0, 0, 1 + .12 * I * (E.beat ? pulse : (.5 + .5 * Math.sin(lt * 6)))); break;
    case 'push': redraw(0, 0, 1 + .2 * I * clamp(lt / Math.max(.1, E.dur), 0, 1)); break;
    case 'flash': { const a = E.beat ? pulse : Math.max(0, 1 - lt * 3); x.save(); x.globalAlpha = a * I; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.restore(); break; }
    case 'glitch': case 'rgb': { const g = E.type === 'glitch', on = !g || rnd(Math.floor(t * 12)) < .5 + .4 * I || (E.beat && pulse > .4), off = W * .012 * I * (g ? 2 : 1) * (E.beat ? .4 + pulse : 1);
      if (!on) break; const [r, rx] = sc('fx2', W, H); x.save(); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      [['#f00', -off], ['#0f0', 0], ['#00f', off]].forEach(([col, dx]) => { rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, W, H); rx.drawImage(c, dx, 0); rx.globalCompositeOperation = 'multiply'; rx.fillStyle = col; rx.fillRect(0, 0, W, H); x.drawImage(r, 0, 0); });
      x.restore(); if (g) for (let i = 0; i < 6; i++) { const y = rnd(Math.floor(t * 12) * 7 + i) * H, h = H * .03 * rnd(i + t), sh = (rnd(i * 3 + Math.floor(t * 12)) - .5) * W * .1 * I; x.drawImage(c, 0, y, W, h, sh, y, W, h); } break; }
    case 'vhs': { x.save(); x.globalAlpha = .9; x.drawImage(c, W * .004 * I, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(255,240,230,1)'; x.fillRect(0, 0, W, H); x.restore();
      x.save(); x.globalAlpha = .18 * I; x.fillStyle = '#000'; for (let y = 0; y < H; y += Math.max(2, H / 360)) x.fillRect(0, y, W, Math.max(1, H / 720)); x.globalAlpha = .12 * I; x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, W, H);
      const y = ((t * .3) % 1) * H; x.globalAlpha = .25 * I; x.globalCompositeOperation = 'screen'; x.fillStyle = '#fff'; x.fillRect(0, y, W, H * .01); x.restore(); break; }
    case 'blur': x.save(); x.clearRect(0, 0, W, H); x.filter = `blur(${W * .02 * I * (E.beat ? pulse : 1)}px)`; x.drawImage(c, 0, 0); x.restore(); break;
    case 'film': { x.save(); x.clearRect(0, 0, W, H); x.filter = 'sepia(.6) contrast(1.1)'; x.globalAlpha = .85 + .15 * rnd(Math.floor(t * 24)); x.drawImage(c, 0, 0); x.restore();
      x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .35 * I; x.fillStyle = x.createPattern(grain(), 'repeat'); x.translate(rnd(t) * 256, rnd(t + 1) * 256); x.fillRect(-256, -256, W + 512, H + 512); x.restore();
      x.save(); x.strokeStyle = 'rgba(30,20,10,.5)'; x.lineWidth = Math.max(1, W / 600); for (let i = 0; i < 3; i++) if (rnd(Math.floor(t * 24) + i * 5) < .5 * I) { const sx = rnd(Math.floor(t * 24) * 3 + i) * W; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx + W * .005, H); x.stroke(); } x.restore(); break; }
    case 'leak': { x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .55 * I; const px = W * (.5 + .5 * Math.sin(lt * .9)), g = x.createRadialGradient(px, H * .2, 0, px, H * .2, W * .9); g.addColorStop(0, 'rgba(255,150,60,.9)'); g.addColorStop(.5, 'rgba(255,60,90,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore(); break; }
    case 'bars': { const b = H * .12 * I * Math.min(1, lt * 2); x.fillStyle = '#000'; x.fillRect(0, 0, W, b); x.fillRect(0, H - b, W, b); break; }
    case 'mirror': x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(c, 0, 0, W / 2, H, 0, 0, W / 2, H); x.restore(); break;
    case 'strobe': if ((E.beat ? pulse > .5 : Math.floor(lt * 6) % 2)) { x.save(); x.clearRect(0, 0, W, H); x.filter = 'grayscale(1) contrast(1.4)'; x.drawImage(c, 0, 0); x.restore(); } break;
    case 'snow': case 'sparkle': { x.save(); const n = Math.round(90 * I); for (let i = 0; i < n; i++) { const sp = .05 + rnd(i) * .1, px = (rnd(i + 50) * W + Math.sin(lt + i) * W * .02) % W, py = ((rnd(i + 99) + lt * sp) % 1) * H, r = (1 + rnd(i + 7) * 3) * W / 1080 * (E.type === 'sparkle' ? 2 : 1.5);
        x.globalAlpha = E.type === 'sparkle' ? .5 + .5 * Math.sin(lt * 8 + i) : .85; x.fillStyle = E.type === 'sparkle' ? '#fff6c8' : '#fff';
        if (E.type === 'sparkle') { x.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? r * .35 : r * 2.2; x.lineTo(px + Math.cos(a) * rr, (E.type === 'sparkle' ? rnd(i + 99) * H : py) + Math.sin(a) * rr); } x.fill(); } else { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } } x.restore(); break; }
    case 'vignette': { x.save(); const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${.9 * I})`); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore(); break; }
    case 'invert': x.save(); x.clearRect(0, 0, W, H); x.filter = 'invert(1)'; x.drawImage(c, 0, 0); x.restore(); break;
    case 'bloom': x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .5 * I * (E.beat ? .4 + pulse : 1); x.filter = `blur(${W / 40}px) brightness(1.2)`; x.drawImage(c, 0, 0); x.restore(); break;
  }
}

// ── the frame ──
// srcFor(key, mediaId) returns a drawable at the right moment (video element or picture), or null if not ready
export function drawFrame(x, P, t, srcFor, mediaOf, opts = {}) {
  const W = x.canvas.width, H = x.canvas.height; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
  x.fillStyle = P.bg.type === 'color' ? P.bg.color : '#000'; x.fillRect(0, 0, W, H);
  const L = layout(P), act = L.filter(o => t >= o.start && t < o.start + o.dur + (o.i === L.length - 1 ? 1e-3 : 0));
  // background: a blurred, zoomed copy of the clip behind it
  if (P.bg.type === 'blur' && act.length) { const o = act[act.length - 1], m = mediaOf(o.c.media), s = m && srcFor(o.c.id, m); if (s && m) { const [b, bx] = sc('bg', 96, Math.max(2, Math.round(96 * H / W))); const k = Math.max(b.width / m.w, b.height / m.h); bx.filter = 'none'; bx.drawImage(s, (b.width - m.w * k) / 2, (b.height - m.h * k) / 2, m.w * k, m.h * k);
      x.save(); x.filter = `blur(${Math.max(1, (P.bg.blur || 40) / 12)}px) brightness(.85)`; x.drawImage(b, -W * .05, -H * .05, W * 1.1, H * 1.1); x.restore(); } }
  if (P.bg.type === 'image' && P.bg.media) { const m = mediaOf(P.bg.media); if (m && m.img) { const k = Math.max(W / m.w, H / m.h); x.drawImage(m.img, (W - m.w * k) / 2, (H - m.h * k) / 2, m.w * k, m.h * k); } }
  // main clips (two during a transition)
  let tr = null; if (act.length === 2) { const a = act[0], b = act[1], d = Math.max(.01, a.start + a.dur - b.start); tr = transFx(a.c.trans.type, clamp((t - b.start) / d, 0, 1)); }
  act.forEach((o, i) => {
    const c = o.c, m = mediaOf(c.media), s = m && srcFor(c.id, m); if (!s) return; const lt = t - o.start, fx = tr ? (i === 0 ? tr.A : tr.B) : {};
    if (tr && i === 0 && fx.alpha === 0) return;
    const fstr = cssFilter(c), ex = extras(c), needs = ex.wa || ex.ti || ex.vi || ex.gr || ex.fd || ex.teal || ex.glow || ex.ca || ex.mk || fx.blur;
    // audio-only fade is separate; this is the picture's own fade in/out
    let fa = 1; if (c.vfadeIn && lt < c.vfadeIn) fa = lt / c.vfadeIn; if (c.vfadeOut && o.dur - lt < c.vfadeOut) fa = Math.min(fa, (o.dur - lt) / c.vfadeOut);
    if (needs) { const [lc, lx] = sc('clip', W, H); lx.clearRect(0, 0, W, H); lx.filter = fstr + (fx.blur ? ` blur(${fx.blur * W / 1080}px)` : ''); place(lx, W, H, c, s, m.w, m.h, lt, o.dur, { ...fx, alpha: 1 }); lx.filter = 'none'; finish(lx, W, H, ex, t);
      x.save(); x.globalAlpha = (fx.alpha ?? 1) * fa; x.drawImage(lc, 0, 0); x.restore(); }
    else { x.save(); x.globalAlpha = fa; x.filter = fstr; place(x, W, H, c, s, m.w, m.h, lt, o.dur, fx); x.restore(); }
  });
  if (tr && tr.over) { if (tr.over[0] === 'glitch') effect(x, W, H, { type: 'glitch', amount: 100 * tr.over[1] }, 0, t, P); else { x.save(); x.globalAlpha = tr.over[1]; x.fillStyle = tr.over[0]; x.fillRect(0, 0, W, H); x.restore(); } }
  // layers from the bottom row up: overlays and effects affect what is under them; text and stickers draw on top
  const on = P.layers.filter(l => !l.hidden && t >= l.start && t < l.start + l.dur).sort((a, b) => (a.row || 0) - (b.row || 0) || (KIND_ORDER[a.kind] - KIND_ORDER[b.kind]));
  for (const l of on) {
    const lt = t - l.start;
    if (l.kind === 'overlay') { const m = mediaOf(l.media), s = m && srcFor(l.id, m); if (!s) continue; let src = s, w = m.w, h = m.h; if (l.chroma && l.chroma.on) [src, w, h] = chroma(s, m.w, m.h, l.chroma);
      const an = textAnim(l, lt); x.save(); x.globalCompositeOperation = l.blend || 'source-over'; x.filter = cssFilter(l); place(x, W, H, l, src, w, h, lt, l.dur, { alpha: an.alpha, s: an.s, dx: an.dx, dy: an.dy, a: an.a }); x.restore(); }
    else if (l.kind === 'effect') effect(x, W, H, l, lt, t, P);
    else if (l.kind === 'adjust') { const [c, cx] = sc('adj', W, H); cx.drawImage(x.canvas, 0, 0); x.save(); x.clearRect(0, 0, W, H); x.filter = cssFilter(l); x.drawImage(c, 0, 0); x.restore(); const ex = extras(l); if (ex.wa || ex.ti || ex.vi || ex.gr || ex.fd || ex.teal || ex.glow || ex.ca || ex.mk) finish(x, W, H, ex, t); }
    else if (l.kind === 'text') drawText(x, W, H, l, lt);
    else if (l.kind === 'sticker') drawSticker(x, W, H, l, lt);
  }
  if (opts.guides && opts.sel) guides(x, W, H, opts.sel, t);
  x.restore();
}
const KIND_ORDER = { adjust: 0, overlay: 1, effect: 2, sticker: 3, text: 4 };
function guides(x, W, H, l, t) { if (!l.kind || l.kind === 'effect' || l.kind === 'adjust' || t < l.start || t >= l.start + l.dur) return; const k = kfAt(l, t - l.start); x.save(); x.strokeStyle = 'rgba(127,227,208,.9)'; x.setLineDash([8, 6]); x.lineWidth = 2; const r = Math.min(W, H) * .12 * (k.scale || 1); x.strokeRect(W / 2 + k.x * W - r, H / 2 + k.y * H - r * .6, r * 2, r * 1.2); x.restore(); }
// where a layer is on screen (for tapping it in the preview)
export function hitLayer(P, t, nx, ny) { const on = P.layers.filter(l => !l.hidden && (l.kind === 'text' || l.kind === 'sticker' || l.kind === 'overlay') && t >= l.start && t < l.start + l.dur); for (let i = on.length - 1; i >= 0; i--) { const k = kfAt(on[i], t - on[i].start), r = .14 * (k.scale || 1) * (on[i].kind === 'overlay' ? (on[i].box || .5) * 3 : 1); if (Math.abs(nx - .5 - k.x) < r && Math.abs(ny - .5 - k.y) < r) return on[i]; } return null; }
