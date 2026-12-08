/* Video editor playback: keeps every clip's element at the right moment and paints frames.
   One Player shows the preview; another can record the finished video in real time when the fast exporter isn't available. */
import { media, layout, srcAt, total, aDur } from './core.js';
import { elFor, dropEl, poolEntry, poolKeys, seekTo } from './media.js';
import { drawFrame } from './render.js';
import { route, fadeGain, ctx } from './audio.js';

export class Player {
  constructor(canvas, getP, { prefix = 'p:', onTime, silent = false } = {}) {
    this.cv = canvas; this.x = canvas.getContext('2d'); this.getP = getP; this.prefix = prefix; this.onTime = onTime; this.silent = silent;
    this.t = 0; this.playing = false; this.raf = 0; this.sel = null; this.redrawSoon = () => { if (!this.playing) { cancelAnimationFrame(this.rr); this.rr = requestAnimationFrame(() => this.draw()); } };
  }
  srcFor = (key, m) => { if (m.kind === 'image') return m.img; const e = poolEntry(this.prefix + key); return e && e.el.readyState >= 2 ? e.el : null; };
  // which clips, overlays and sounds are playing at t, and where in their own files
  wanted(t) {
    const P = this.getP(), out = [];
    for (const o of layout(P)) { if (t >= o.start - .6 && t < o.start + o.dur) { const lt = Math.max(0, t - o.start), { s, rate } = srcAt(o.c, lt); out.push({ key: o.c.id, m: media.get(o.c.media), s, rate, live: t >= o.start, gain: o.c.mute ? 0 : fadeGain(o.c.vol, lt, o.dur, o.c.fadeIn, o.c.fadeOut) }); } }
    for (const l of P.layers) if (l.kind === 'overlay' && t >= l.start - .6 && t < l.start + l.dur) { const m = media.get(l.media); if (m && m.kind === 'video') { const lt = Math.max(0, t - l.start); out.push({ key: l.id, m, s: (l.in || 0) + lt * (l.speed || 1), rate: l.speed || 1, live: t >= l.start, gain: l.mute ? 0 : fadeGain(l.vol ?? 1, lt, l.dur, l.fadeIn, l.fadeOut) }); } }
    const T = total(P);
    for (const a of P.audio) { const d = a.loopToEnd ? T - a.start : aDur(a); if (t >= a.start - .3 && t < a.start + d) { const lt = Math.max(0, t - a.start), seg = a.out - a.in, sp = a.speed || 1; out.push({ key: a.id, m: media.get(a.media), s: a.in + ((lt * sp) % seg), rate: sp, live: t >= a.start, gain: a.mute ? 0 : fadeGain(a.vol, lt, d, a.fadeIn, a.fadeOut) }); } }
    return out.filter(w => w.m && w.m.kind !== 'image');
  }
  sync(t, playing) {
    const want = this.wanted(t), keep = new Set();
    for (const w of want) {
      const key = this.prefix + w.key; keep.add(key); const el = elFor(key, w.m), e = poolEntry(key);
      if (!e.hooked) { e.hooked = true; el.addEventListener('seeked', this.redrawSoon); el.addEventListener('loadeddata', this.redrawSoon); }
      if (!this.silent) { const g = route(e); g.gain.value = w.live && playing ? w.gain : 0; } else el.muted = true;
      if (playing && w.live) {
        if (Math.abs(el.playbackRate - w.rate) > .01) el.playbackRate = w.rate;
        if (el.paused) { if (Math.abs(el.currentTime - w.s) > .05) el.currentTime = w.s; el.play().catch(() => {}); }
        else if (Math.abs(el.currentTime - w.s) > .3 * Math.max(1, w.rate)) el.currentTime = w.s;
      } else { if (!el.paused) el.pause(); if (Math.abs(el.currentTime - w.s) > .015 && !el.seeking) el.currentTime = w.s; }
    }
    for (const k of poolKeys()) if (k.startsWith(this.prefix) && !keep.has(k)) { const e = poolEntry(k); if (!e.el.paused) e.el.pause(); if (e.gain && e.gain.gain) e.gain.gain.value = 0; }
  }
  draw() { drawFrame(this.x, this.getP(), this.t, this.srcFor, id => media.get(id), { guides: !this.playing, sel: this.sel }); }
  seek(t) { this.t = Math.max(0, Math.min(t, total(this.getP()))); this.sync(this.t, false); this.draw(); if (this.onTime) this.onTime(this.t); }
  play() {
    const P = this.getP(), T = total(P); if (!T) return; if (this.t >= T - .05) this.t = 0; if (!this.silent) ctx();
    this.playing = true; const t0 = this.t, s0 = performance.now();
    const loop = () => { if (!this.playing) return; this.t = t0 + (performance.now() - s0) / 1000; if (this.t >= T) { this.t = T; this.pause(); this.seek(T); if (this.onEnd) this.onEnd(); return; } this.sync(this.t, true); this.draw(); if (this.onTime) this.onTime(this.t); this.raf = requestAnimationFrame(loop); };
    this.sync(this.t, true); loop();
  }
  pause() { this.playing = false; cancelAnimationFrame(this.raf); for (const k of poolKeys()) if (k.startsWith(this.prefix)) { const e = poolEntry(k); e.el.pause(); if (e.gain && e.gain.gain) e.gain.gain.value = 0; } this.draw(); }
  release() { this.pause(); for (const k of poolKeys()) if (k.startsWith(this.prefix)) dropEl(k); }
  // wait until every element needed at t shows exactly that moment (used by the frame-exact exporter)
  async exact(t) {
    this.t = t; const want = this.wanted(t).filter(w => w.live || true), jobs = [];
    for (const w of want) { const key = this.prefix + w.key, el = elFor(key, w.m); el.muted = true; if (!el.paused) el.pause(); if (el.readyState < 1) jobs.push(new Promise(r => { el.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 3000); }).then(() => seekTo(el, w.s))); else jobs.push(seekTo(el, Math.min(w.s, (el.duration || w.s + 1) - .001))); }
    await Promise.all(jobs);
    for (const w of want) { const el = poolEntry(this.prefix + w.key).el; if (el.readyState < 2) await new Promise(r => { el.addEventListener('loadeddata', r, { once: true }); setTimeout(r, 1500); }); }
    drawFrame(this.x, this.getP(), t, this.srcFor, id => media.get(id), {});
  }
}
