/* Video editor: the project, time maths, speed curves, keyframes and undo.
   Everything the visitor adds stays in this tab. */

export const RATIOS = { '9:16': [9, 16], '1:1': [1, 1], '4:5': [4, 5], '16:9': [16, 9], '3:4': [3, 4], '4:3': [4, 3], '21:9': [21, 9], '2:3': [2, 3] };
let seq = 1; export const uid = p => p + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

export function newProject() {
  return { v: 1, ratio: '9:16', bg: { type: 'blur', color: '#000000', blur: 40 }, main: [], layers: [], audio: [], beats: [], fps: 30 };
}
export const media = new Map();   // id -> { id, kind, file, url, el?, img?, duration, w, h, thumbs, peaks, hasAudio, name }

export const ADJ0 = { br: 0, ct: 0, sa: 0, wa: 0, ti: 0, hu: 0, vi: 0, gr: 0, sh: 0, fd: 0, hl: 0 };
export function newClip(m, over = {}) {
  const img = m.kind === 'image';
  return Object.assign({ id: uid('c'), media: m.id, in: 0, out: img ? 3 : m.duration, speed: 1, curve: null, vol: 1, mute: false, fadeIn: 0, fadeOut: 0, filter: 'none', fstr: 1,
    adj: { ...ADJ0 }, crop: { l: 0, t: 0, r: 0, b: 0 }, rot: 0, flipH: false, flipV: false, fit: 'fit', scale: 1, x: 0, y: 0, angle: 0, opacity: 1, kf: [], trans: null, kb: img ? 'in' : 'none', anim: null }, over);
}

// ── speed curves (CapCut style): rate at points across the clip's source length ──
export const CURVES = {
  montage: [[0, 1], [0.25, 2.5], [0.45, 0.6], [0.6, 0.6], [0.8, 2.5], [1, 1]],
  hero: [[0, 1.6], [0.35, 1.6], [0.45, 0.3], [0.6, 0.3], [0.7, 1.6], [1, 1.6]],
  bullet: [[0, 2.5], [0.3, 2.5], [0.4, 0.25], [0.65, 0.25], [0.75, 2.5], [1, 2.5]],
  jump: [[0, 1], [0.4, 1], [0.45, 4], [0.55, 4], [0.6, 1], [1, 1]],
  flashin: [[0, 4], [0.3, 4], [0.45, 1], [1, 1]],
  flashout: [[0, 1], [0.55, 1], [0.7, 4], [1, 4]],
};
const rateAt = (pts, p) => { for (let i = 1; i < pts.length; i++) if (p <= pts[i][0]) { const [a, ra] = pts[i - 1], [b, rb] = pts[i], k = (p - a) / (b - a || 1); return ra + (rb - ra) * k; } return pts[pts.length - 1][1]; };
const curveCache = new WeakMap();
// table of output time -> source time for a clip with a curve
function curveTable(c) {
  const key = c.curve + ':' + c.in + ':' + c.out + ':' + c.speed; const hit = curveCache.get(c); if (hit && hit.key === key) return hit;
  const pts = CURVES[c.curve], L = c.out - c.in, N = 240, T = [0], S = [c.in]; let t = 0;
  for (let i = 1; i <= N; i++) { const p = (i - 0.5) / N, r = Math.max(0.05, rateAt(pts, p) * c.speed); t += (L / N) / r; T.push(t); S.push(c.in + L * i / N); }
  const tab = { key, T, S, dur: t, pts }; curveCache.set(c, tab); return tab;
}
export function clipDur(c) {
  if (c.curve && CURVES[c.curve]) return curveTable(c).dur;
  return Math.max(0.05, (c.out - c.in) / c.speed);
}
// source time and playback rate for a local (output) time in the clip
export function srcAt(c, lt) {
  if (c.curve && CURVES[c.curve]) {
    const { T, S, pts } = curveTable(c); let lo = 0, hi = T.length - 1; lt = Math.max(0, Math.min(T[hi], lt));
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= lt) lo = m; else hi = m; }
    const k = (lt - T[lo]) / (T[hi] - T[lo] || 1), s = S[lo] + (S[hi] - S[lo]) * k, p = (s - c.in) / (c.out - c.in || 1);
    return { s, rate: Math.max(0.0625, Math.min(16, rateAt(pts, p) * c.speed)) };
  }
  return { s: c.in + lt * c.speed, rate: c.speed };
}
export const TRANS_MAX = c => Math.min(1.5, clipDur(c) / 2);
// start time of each main clip, allowing for transitions that overlap two clips
export function layout(P) {
  let t = 0; const out = [];
  P.main.forEach((c, i) => { const d = clipDur(c); out.push({ c, start: t, dur: d, i }); const tr = c.trans && i < P.main.length - 1 ? Math.min(c.trans.dur, d / 2, clipDur(P.main[i + 1]) / 2) : 0; t += d - tr; });
  return out;
}
// the video ends where the last clip ends (music or text running past it is cut off there, like CapCut);
// with no clips, it lasts as long as the text, stickers and overlays
export function total(P) {
  const L = layout(P); if (L.length) return L[L.length - 1].start + L[L.length - 1].dur;
  let end = 0; P.layers.forEach(x => { end = Math.max(end, x.start + x.dur); }); return end;
}
export const aDur = a => Math.max(0.05, (a.out - a.in) / (a.speed || 1));

// ── keyframes: properties x, y, scale, angle, opacity at times relative to the item start ──
const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
export const KF_PROPS = ['x', 'y', 'scale', 'angle', 'opacity'];
export function kfAt(item, lt) {
  const o = {}; KF_PROPS.forEach(p => { o[p] = item[p]; });
  const K = item.kf; if (!K || !K.length) return o;
  if (lt <= K[0].t) return { ...o, ...pick(K[0]) }; if (lt >= K[K.length - 1].t) return { ...o, ...pick(K[K.length - 1]) };
  for (let i = 1; i < K.length; i++) if (lt <= K[i].t) { const a = K[i - 1], b = K[i], k = ease((lt - a.t) / (b.t - a.t || 1)); KF_PROPS.forEach(p => { o[p] = a[p] + (b[p] - a[p]) * k; }); return o; }
  return o;
}
const pick = k => { const o = {}; KF_PROPS.forEach(p => { o[p] = k[p]; }); return o; };
export function setKf(item, lt) {
  const v = kfAt(item, lt), K = item.kf || (item.kf = []); const near = K.find(k => Math.abs(k.t - lt) < 0.05);
  if (near) Object.assign(near, v, { t: near.t }); else { K.push({ t: lt, ...v }); K.sort((a, b) => a.t - b.t); }
}
// when an item has keyframes, editing x/y/scale at the playhead changes that keyframe
export function editProp(item, lt, prop, val) {
  if (item.kf && item.kf.length) { setKf(item, lt); const k = item.kf.find(k => Math.abs(k.t - lt) < 0.05); k[prop] = val; } else item[prop] = val;
}

// ── undo ──
export class History {
  constructor(get, set) { this.get = get; this.set = set; this.u = []; this.r = []; this.last = JSON.stringify(get()); }
  commit() { const s = JSON.stringify(this.get()); if (s === this.last) return false; this.u.push(this.last); if (this.u.length > 80) this.u.shift(); this.r = []; this.last = s; return true; }
  undo() { if (!this.u.length) return false; this.r.push(this.last); this.last = this.u.pop(); this.set(JSON.parse(this.last)); return true; }
  redo() { if (!this.r.length) return false; this.u.push(this.last); this.last = this.r.pop(); this.set(JSON.parse(this.last)); return true; }
}
export const fmt = (s, dp = 1) => { s = Math.max(0, s || 0); const m = Math.floor(s / 60), x = s - m * 60; return m + ':' + (x < 10 ? '0' : '') + x.toFixed(dp); };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
