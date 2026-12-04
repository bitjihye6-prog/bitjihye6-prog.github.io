/* The apps story, played by scrolling: a card turns through the six apps over a line of huge words, lands on a star,
   the star opens into a glass bubble that bursts into dust ("Nothing leaves your phone"), a gallery of the apps slides
   past, screens float out of the dark, and the closing page opens. Tapping a card or a panel opens that app. */
import { APPS } from './apps-data.js';

const clamp = x => Math.min(1, Math.max(0, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out3 = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, u) => a + (b - a) * u;
const STAR = 'M0-46C4-12 12-4 46 0C12 4 4 12 0 46C-4 12-12 4-46 0C-12-4-4-12 0-46Z';
export const DURATION = 18.7;
// the story now starts straight at the app gallery (the card, the star and the bubble that came before it are gone)
export const START = 10.1;

function el(tag, cls, parent, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; parent.appendChild(e); return e; }
function svgStar(cls, fill) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '-50 -50 100 100'); if (cls) s.setAttribute('class', cls);
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', STAR); p.setAttribute('fill', fill); s.appendChild(p); return s;
}
function lines(parent, words) { words.forEach(w => { const l = el('span', 'ln', parent); el('span', '', l, w); }); }

export function createStory(st, openApp) {
  // the stage is built once; its size (landscape 1280×720 or portrait 720×1280) is set by the page
  const mq = el('div', 'mq', st);
  for (let r = 0; r < 5; r++) { el('span', '', mq, 'Made for everyday life'); el('i', '', mq, '·'); el('span', '', mq, 'Private by design'); el('i', '', mq, '·'); }
  const stage = el('div', 'cstage', st), card = el('button', 'card', stage); card.type = 'button';
  const front = el('span', 'fc', card), fimg = el('img', '', front); fimg.alt = ''; fimg.decoding = 'async'; const ft = el('span', 't', front);
  el('span', 'ed l', card); el('span', 'ed r', card);
  const starcard = el('span', 'starcard', card); starcard.appendChild(svgStar('', '#F4FFFC'));
  const star = svgStar('star', '#F4FFFC'); st.appendChild(star);
  const bubble = el('div', 'bubble', st), dust = el('canvas', 'dust', st), spark = svgStar('spark', '#fff'); st.appendChild(spark);
  const bw = el('div', 'bw', st); lines(bw, ['Nothing', 'leaves', 'your phone']);
  const bp = el('p', 'bp', st, 'No servers. No accounts. No tracking. Your bills, claims, songs, runs and resume stay on your device — they leave only when you choose to share them.');
  const strip = el('div', 'strip', st);
  const panels = APPS.map((a, i) => {
    const p = el('button', 'pn', strip); p.type = 'button'; p.style.background = a.bg; p.setAttribute('aria-label', 'Open ' + a.name);
    el('span', 'k', p, a.n + ' · ' + a.k.toUpperCase()); const ph = el('span', 'ph', p), im = el('img', '', ph); im.src = a.pan; im.alt = ''; im.loading = 'lazy';
    el('span', 'nm', p, a.name); p.addEventListener('click', () => openApp(a.id, p)); return p;
  });
  const fl = el('div', 'fl', st), flw = el('div', 'flw', fl);
  // the apps swirl in on two dotted arms, like a small galaxy, then pull into a point of light
  const spc = el('canvas', 'spc', fl), sg = spc.getContext('2d');
  const SP = APPS.map(a => ({ a }));
  const floats = SP.map(o => { const c = el('button', 'flc', flw); c.type = 'button'; c.setAttribute('aria-label', 'Open ' + o.a.name);
    const im = el('img', '', c); im.src = '/' + o.a.id + '/icon.png'; im.alt = ''; im.loading = 'lazy'; c.addEventListener('click', () => openApp(o.a.id, c)); return c; });
  const fin = el('div', 'final', st), fw2 = el('div', 'fw2', fin); lines(fw2, ['Quiet tools,', 'real relief']);
  const fbt = el('a', 'fbt', fin, 'Get the apps ↓'); fbt.href = '#get'; fin.appendChild(svgStar('fstar', '#BDEFE6'));
  let shown = -1, cur = 0;
  card.addEventListener('click', () => { if (cur < 6) openApp(APPS[cur].id, card); });

  const g = dust.getContext('2d'); let D = [], VW = 1280, VH = 720, por = false;
  function layout(w, h, portrait) {
    VW = w; VH = h; por = portrait; dust.width = w; dust.height = h; spc.width = w; spc.height = h; D = [];
    let rs = 9; const R = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    for (let q = 0; q < 2400; q++) { const a = R() * 6.2832, rr = 150 * Math.sqrt(R()), c = R();
      D.push([VW / 2 + Math.cos(a) * rr, VH / 2 + Math.sin(a) * rr, por ? (-120 + R() * 240) : (120 + R() * 520), por ? (120 + R() * 460) : (-80 + R() * 120), R(), c < .4 ? 'rgba(110,235,205,' : (c < .7 ? 'rgba(90,150,255,' : 'rgba(160,130,255,')]); }
  }

  const ICO = 64, place = (c, x, y, sc, op, r) => { c.style.transform = 'translate(' + (x - ICO / 2) + 'px,' + (y - ICO / 2) + 'px) scale(' + sc + ') rotate(' + (r || 0) + 'deg)'; c.style.opacity = op; };
  const tealBlue = (q, al) => 'rgba(' + Math.round(127 - 36 * q) + ',' + Math.round(227 - 103 * q) + ',' + Math.round(208 + 47 * q) + ',' + al + ')';
  function coreGlow(CX, CY, core) { const cg = sg.createRadialGradient(CX, CY, 0, CX, CY, 140 * core + 1);
    cg.addColorStop(0, 'rgba(220,255,248,' + core + ')'); cg.addColorStop(.25, 'rgba(127,227,208,' + core * .6 + ')'); cg.addColorStop(1, 'rgba(127,227,208,0)');
    sg.fillStyle = cg; sg.beginPath(); sg.arc(CX, CY, 140 * core + 1, 0, 6.2832); sg.fill(); }
  // orbits: the six apps circle the star on three tilted rings, then the rings close into the star
  function orbit(ftm, pull, rot, R0, CX, CY, tt) {
    const fl2 = por ? .5 : .36, tilt = -.22, ct = Math.cos(tilt), stl = Math.sin(tilt);
    const RR = [R0 * .42, R0 * .7, R0 * .98].map(r => r * (1 - pull));
    RR.forEach((r, ri) => { const show = seg(ftm, ri * .12, .5 + ri * .12); if (show <= 0) return;
      for (let i = 0, n = 48 + ri * 24; i < n; i++) { const a = i / n * 6.2832 + rot * (.4 - ri * .1), x = Math.cos(a) * r, y = Math.sin(a) * r * fl2;
        const front = Math.sin(a) > 0 ? 1 : .45; sg.fillStyle = tealBlue(ri / 2, show * .7 * front * (1 - pull * .6));
        sg.beginPath(); sg.arc(CX + x * ct - y * stl, CY + x * stl + y * ct, 1.8, 0, 6.2832); sg.fill(); } });
    floats.forEach((c, k) => { if (k >= 6) { c.style.opacity = 0; return; }
      const ri = k % 3, side = k < 3 ? 0 : Math.PI, u = out3(seg(ftm, k * .08, .6 + k * .08)), sp = [1.5, 1.05, .75][ri];
      const a = side + ri * 1.1 + ftm * sp, r = RR[ri] * (1 + (1 - u) * .4), x = Math.cos(a) * r, y = Math.sin(a) * r * fl2, front = Math.sin(a);
      place(c, x * ct - y * stl, x * stl + y * ct, (.82 + .22 * front) * (.4 + .6 * (1 - pull)), u * (1 - seg(pull, .75, 1)), 0); c.style.zIndex = front > 0 ? 3 : 1; });
    // the star in the middle grows as everything closes in
    const sr = (14 + 10 * Math.sin(ftm * 3)) * seg(ftm, .2, .6) + 60 * pull, sa = seg(ftm, .2, .6) * (1 - seg(tt, 17.15, 17.6));
    sg.save(); sg.translate(CX, CY); sg.rotate(ftm * .8); sg.fillStyle = 'rgba(189,239,230,' + sa + ')'; sg.shadowColor = 'rgba(127,227,208,.9)'; sg.shadowBlur = 24;
    sg.beginPath(); sg.moveTo(0, -sr); sg.quadraticCurveTo(sr * .12, -sr * .12, sr, 0); sg.quadraticCurveTo(sr * .12, sr * .12, 0, sr); sg.quadraticCurveTo(-sr * .12, sr * .12, -sr, 0); sg.quadraticCurveTo(-sr * .12, -sr * .12, 0, -sr); sg.fill(); sg.restore();
    coreGlow(CX, CY, seg(ftm, 1.6, 2.05) * (1 - seg(tt, 17.15, 17.6)) * .8);
  }

  function render(t) {
    const CX = VW / 2, CY = VH / 2, sx = por ? .56 : 1, sy = por ? 1.7 : 1;
    // 1. the card arrives out of the dark and turns, one app per half-turn
    const gr = out3(seg(t, 0, .7));
    mq.style.opacity = 0; mq.style.visibility = 'hidden'; mq.style.transform = 'translateY(-55%) translateX(' + (300 - t * 170) + 'px)';
    const sp = Math.max(0, (t - 2.0) / .72), k = Math.min(6, Math.floor(sp)), ang = 180 * Math.min(6, k + io(clamp((sp - k) / .7)));
    const n = Math.max(0, Math.floor((ang - 12 + 90) / 180)), vis = ((ang - 12 + 90) % 180 + 180) % 180 - 90;
    if (n < 6 && shown !== n) { const a = APPS[n]; fimg.src = a.card; ft.textContent = ''; el('small', '', ft, a.name.toUpperCase() + ' · ' + a.k.toUpperCase()); ft.appendChild(document.createTextNode(a.short)); card.setAttribute('aria-label', 'Open ' + a.name); shown = n; }
    cur = n; front.style.opacity = n < 6 ? 1 : 0; starcard.style.opacity = n >= 6 ? 1 : 0;
    const lift = io(seg(t, 6.35, 7.0));
    stage.style.opacity = t < 6.35 ? seg(t, 0, .5) : 1 - lift; stage.style.filter = gr < .99 ? 'blur(' + (1 - gr) * 14 + 'px)' : 'none';
    stage.style.visibility = 'hidden';
    card.style.transform = 'scale(' + (.05 + .95 * gr) + ') rotateZ(' + (1 - gr) * -90 + 'deg) rotateX(' + (6 + Math.sin(t * .8) * 2) + 'deg) rotateY(' + vis + 'deg)';
    // 2. the star lets go, turns, and opens into the glass bubble, which bursts into dust
    const sz = t < 6.35 ? lerp(16, 110, out3(seg(t, START, 6.35))) : lerp(110, 250, io(seg(t, 6.35, 7.1)));
    star.style.opacity = t >= 6.35 ? 1 - seg(t, 6.9, 7.25) : seg(t, START, START + .45); star.style.width = star.style.height = sz + 'px'; star.style.margin = (-sz / 2) + 'px 0 0 ' + (-sz / 2) + 'px';
    star.style.transform = 'rotate(' + io(seg(t, 6.35, 7.2)) * 90 + 'deg)';
    const bub = out3(seg(t, 6.8, 7.35)), pop = seg(t, 7.7, 7.95);
    bubble.style.opacity = bub * (1 - pop); bubble.style.transform = 'scale(' + (.3 + .7 * bub + pop * .25) + ') rotate(' + t * 20 + 'deg)';
    spark.style.opacity = seg(t, 6.9, 7.2) * (1 - seg(t, 9.5, 9.9)); spark.style.transform = 'rotate(' + t * 30 + 'deg)';
    g.clearRect(0, 0, VW, VH);
    const dt = t - 7.7;
    if (dt > 0 && t < 10.1) { const fade = 1 - seg(t, 9.6, 10.1);
      for (const d of D) { const u = out3(clamp(dt / 2.2)), x = d[0] + d[2] * u + Math.sin(dt * 2 + d[4] * 9) * 8, y = d[1] + d[3] * u - (por ? 0 : u * u * 60) + Math.cos(dt * 1.6 + d[4] * 7) * 8;
        g.fillStyle = d[5] + ((.25 + .6 * d[4]) * fade * (1 - u * .4)) + ')'; g.fillRect(x, y, 1.6 + d[4], 1.6 + d[4]); } }
    bw.querySelectorAll('.ln>span').forEach((l, i) => { const u = out3(seg(t, 7.8 + i * .1, 8.6 + i * .1)); l.style.transform = 'translateY(' + (1 - u) * 140 + '%)'; });
    bw.style.opacity = 1 - seg(t, 9.6, 10.0); bp.style.opacity = .75 * seg(t, 8.1, 8.6) * (1 - seg(t, 9.6, 10.0));
    // 3. the gallery slides past
    const tt = t + 1.3, PW = por ? 600 : 560, GAP = 14, span = APPS.length * (PW + GAP);
    const gq = seg(tt, 11.6, 15.2), gx = lerp(por ? 24 : 40, VW - span - 40, io(gq));
    strip.style.transform = 'translateX(' + gx + 'px)'; strip.style.opacity = tt < 15.0 ? seg(tt, 11.2, 11.65) : 1 - seg(tt, 15.0, 15.5);
    strip.style.visibility = tt > 10.9 && tt < 15.6 ? 'visible' : 'hidden';
    panels.forEach((p, i) => { const x = gx + i * (PW + GAP) + PW / 2 - CX, par = x * -.06; p.querySelector('.ph').style.transform = 'translateX(' + par + 'px) rotate(' + (x * .004) + 'deg)'; p.querySelector('.nm').style.transform = 'translateX(' + (-par * .6) + 'px)'; });
    // 4. screens float out of the dark; the closing page opens out of the middle
    const ftm = tt - 15.0, R0 = por ? 330 : 470, rot = ftm * 1.25, pull = io(seg(ftm, 1.25, 2.1));
    const fv = ftm > 0 && tt < 17.6; fl.style.visibility = fv ? 'visible' : 'hidden'; fl.style.opacity = ftm > 0 ? 1 - seg(tt, 17.15, 17.6) : 0;
    if (fv) { sg.clearRect(0, 0, VW, VH); orbit(ftm, pull, rot, R0, CX, CY, tt); }
    const op = io(seg(tt, 17.0, 18.3)), w0 = 24, h0 = 24;
    fin.style.opacity = seg(tt, 17.05, 17.7); fin.style.visibility = tt > 16.9 ? 'visible' : 'hidden';
    fin.style.left = lerp(CX - w0 / 2, 0, op) + 'px'; fin.style.top = lerp(CY - h0 / 2, 0, op) + 'px'; fin.style.width = lerp(w0, VW, op) + 'px'; fin.style.height = lerp(h0, VH, op) + 'px';
    fin.style.borderRadius = lerp(40, 0, op) + 'px'; fin.style.backgroundColor = 'rgba(5,7,13,' + (1 - op) + ')'; fin.style.borderColor = 'rgba(255,255,255,' + (.12 * (1 - op)) + ')'; fin.style.transform = 'none';
    fw2.querySelectorAll('.ln>span').forEach((l, i) => { const u = out3(seg(tt, 18.0 + i * .12, 19.0 + i * .12)); l.style.transform = 'translateY(' + (1 - u) * 140 + '%)'; });
    fbt.style.opacity = seg(tt, 18.5, 19); const fs = fin.querySelector('.fstar');
    fs.style.opacity = seg(tt, 18.0, 18.6); fs.style.transform = 'translateY(-50%) rotate(' + (tt - 18) * 12 + 'deg) scale(' + (.8 + .2 * out3(seg(tt, 18, 19))) + ')';
  }
  return { layout, render };
}
