/* The apps story, played by scrolling: a card turns through the six apps over a line of huge words, lands on a star,
   the star opens into a glass bubble that bursts into dust ("Nothing leaves your phone"), a gallery of the apps slides
   past, screens float out of the dark, and the closing page opens. Tapping a card or a panel opens that app. */
import { APPS } from './apps-data.js';

const clamp = x => Math.min(1, Math.max(0, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out3 = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, u) => a + (b - a) * u;
const STAR = 'M0-46C4-12 12-4 46 0C12 4 4 12 0 46C-4 12-12 4-46 0C-12-4-4-12 0-46Z';
export const DURATION = 18.7;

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
  const cta = el('a', 'cta2', st, 'Tap a card to open the app'); cta.href = '#app-index';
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
  const FL = [[-500, -220, -300, 190, 120, 0], [380, -240, -200, 150, 100, 1], [440, 140, -100, 230, 150, 5], [-430, 170, -50, 170, 110, 3], [150, -280, -500, 120, 80, 2], [-250, -300, -700, 110, 70, 5], [560, -40, -600, 130, 90, 4], [-620, -10, -500, 120, 160, 4]];
  const floats = FL.map((f, i) => { const a = APPS[f[5]], c = el('button', 'flc', flw); c.type = 'button'; c.setAttribute('aria-label', 'Open ' + a.name);
    c.style.width = f[3] + 'px'; c.style.height = f[4] + 'px'; const im = el('img', '', c); im.src = a.gal[i % 4]; im.alt = ''; im.loading = 'lazy'; c.addEventListener('click', () => openApp(a.id, c)); return c; });
  const fin = el('div', 'final', st), fw2 = el('div', 'fw2', fin); lines(fw2, ['Quiet tools,', 'real relief']);
  const fbt = el('a', 'fbt', fin, 'Get the apps ↓'); fbt.href = '#get'; fin.appendChild(svgStar('fstar', '#BDEFE6'));
  let shown = -1, cur = 0;
  card.addEventListener('click', () => { if (cur < 6) openApp(APPS[cur].id, card); });

  const g = dust.getContext('2d'); let D = [], VW = 1280, VH = 720, por = false;
  function layout(w, h, portrait) {
    VW = w; VH = h; por = portrait; dust.width = w; dust.height = h; D = [];
    let rs = 9; const R = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    for (let q = 0; q < 2400; q++) { const a = R() * 6.2832, rr = 150 * Math.sqrt(R()), c = R();
      D.push([VW / 2 + Math.cos(a) * rr, VH / 2 + Math.sin(a) * rr, por ? (-120 + R() * 240) : (120 + R() * 520), por ? (120 + R() * 460) : (-80 + R() * 120), R(), c < .4 ? 'rgba(110,235,205,' : (c < .7 ? 'rgba(90,150,255,' : 'rgba(160,130,255,')]); }
  }

  function render(t) {
    const CX = VW / 2, CY = VH / 2, sx = por ? .56 : 1, sy = por ? 1.7 : 1;
    // 1. the card arrives out of the dark and turns, one app per half-turn
    const gr = out3(seg(t, 0, .7));
    mq.style.opacity = seg(t, .6, 1.6) * (1 - seg(t, 6.4, 6.9)); mq.style.transform = 'translateY(-55%) translateX(' + (300 - t * 170) + 'px)';
    const sp = Math.max(0, (t - 2.0) / .72), k = Math.min(6, Math.floor(sp)), ang = 180 * Math.min(6, k + io(clamp((sp - k) / .7)));
    const n = Math.max(0, Math.floor((ang - 12 + 90) / 180)), vis = ((ang - 12 + 90) % 180 + 180) % 180 - 90;
    if (n < 6 && shown !== n) { const a = APPS[n]; fimg.src = a.card; ft.textContent = ''; el('small', '', ft, a.name.toUpperCase() + ' · ' + a.k.toUpperCase()); ft.appendChild(document.createTextNode(a.short)); card.setAttribute('aria-label', 'Open ' + a.name); shown = n; }
    cur = n; front.style.opacity = n < 6 ? 1 : 0; starcard.style.opacity = n >= 6 ? 1 : 0;
    const lift = io(seg(t, 6.35, 7.0));
    stage.style.opacity = t < 6.35 ? seg(t, 0, .5) : 1 - lift; stage.style.filter = gr < .99 ? 'blur(' + (1 - gr) * 14 + 'px)' : 'none';
    stage.style.visibility = t < 7.05 ? 'visible' : 'hidden';
    card.style.transform = 'scale(' + (.05 + .95 * gr) + ') rotateZ(' + (1 - gr) * -90 + 'deg) rotateX(' + (6 + Math.sin(t * .8) * 2) + 'deg) rotateY(' + vis + 'deg)';
    cta.style.opacity = t < 6.35 ? seg(t, 1.6, 2.2) : 0; cta.style.visibility = t < 6.4 ? 'visible' : 'hidden';
    // 2. the star lets go, turns, and opens into the glass bubble, which bursts into dust
    const sz = lerp(110, 250, io(seg(t, 6.35, 7.1)));
    star.style.opacity = t >= 6.35 ? 1 - seg(t, 6.9, 7.25) : 0; star.style.width = star.style.height = sz + 'px'; star.style.margin = (-sz / 2) + 'px 0 0 ' + (-sz / 2) + 'px';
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
    const gx = lerp(VW + 20, VW - span - 40, io(seg(tt, 11.0, 15.2)));
    strip.style.transform = 'translateX(' + gx + 'px)'; strip.style.opacity = tt < 15.0 ? 1 : 1 - seg(tt, 15.0, 15.5);
    strip.style.visibility = tt > 10.9 && tt < 15.6 ? 'visible' : 'hidden';
    panels.forEach((p, i) => { const x = gx + i * (PW + GAP) + PW / 2 - CX, par = x * -.06; p.querySelector('.ph').style.transform = 'translateX(' + par + 'px) rotate(' + (x * .004) + 'deg)'; p.querySelector('.nm').style.transform = 'translateX(' + (-par * .6) + 'px)'; });
    // 4. screens float out of the dark; the closing page opens out of the middle
    const ftm = tt - 15.0;
    fl.style.opacity = ftm > 0 ? 1 - seg(tt, 17.6, 18.2) : 0; fl.style.visibility = ftm > 0 && tt < 18.2 ? 'visible' : 'hidden';
    floats.forEach((c, i) => { const f = FL[i], u = out3(seg(ftm, i * .07, 1.1 + i * .07));
      c.style.transform = 'translate3d(' + (f[0] * sx - f[3] / 2) + 'px,' + (f[1] * sy - f[4] / 2 + Math.sin(t + i) * 6) + 'px,' + (f[2] - (1 - u) * 900 + ftm * 70) + 'px)'; c.style.opacity = u; });
    const op = io(seg(tt, 17.0, 18.3)), w0 = por ? 200 : 220, h0 = por ? 260 : 140;
    fin.style.opacity = seg(tt, 16.0, 16.5); fin.style.visibility = tt > 15.9 ? 'visible' : 'hidden';
    fin.style.left = lerp(CX - w0 / 2, 0, op) + 'px'; fin.style.top = lerp(CY - h0 / 2, 0, op) + 'px'; fin.style.width = lerp(w0, VW, op) + 'px'; fin.style.height = lerp(h0, VH, op) + 'px';
    fin.style.borderRadius = lerp(10, 0, op) + 'px'; fin.style.backgroundColor = 'rgba(5,7,13,' + (1 - op) + ')'; fin.style.borderColor = 'rgba(255,255,255,' + (.12 * (1 - op)) + ')'; fin.style.transform = 'translateY(' + (1 - seg(tt, 16.0, 16.8)) * 40 + 'px)';
    fw2.querySelectorAll('.ln>span').forEach((l, i) => { const u = out3(seg(tt, 18.0 + i * .12, 19.0 + i * .12)); l.style.transform = 'translateY(' + (1 - u) * 140 + '%)'; });
    fbt.style.opacity = seg(tt, 18.5, 19); const fs = fin.querySelector('.fstar');
    fs.style.opacity = seg(tt, 18.0, 18.6); fs.style.transform = 'translateY(-50%) rotate(' + (tt - 18) * 12 + 'deg) scale(' + (.8 + .2 * out3(seg(tt, 18, 19))) + ')';
  }
  return { layout, render };
}
