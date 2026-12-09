/* App carousel: one slide per app, opening as the visitor flies through the circle of dots. The phone plays the app: Renvo's real screen video, and the others tap through their real screens. */
// Lastly and Renvo come first and play their AI-made scenes (one video, /media/scenes/): the scene plays, the phone in it
// shows the real app for a moment, then the slide turns into the same phones-and-cards look as the other apps. The film is
// tinted to the slide's own dark colours and the same information cards float over it from the start, so it is one look.
// Going from Lastly to Renvo plays the bridge between the two scenes.
const SC_Q = { lastly: [[577, 105], [703, 121], [701, 435], [578, 407]], renvo: [[528, 141], [731, 141], [731, 566], [528, 566]] };
const A = [
 { id: 'lastly', word: 'BILLS', name: 'Lastly', k: 'Bills & expiries', h: 'Never miss a due date.', c1: '#0f5a55', c3: '#0a2a2a', acc: '#7FE3D0', dur: 11500, screens: ['lastly-home', 'lastly-bills', 'lastly-forecast', 'lastly-family'], sides: ['lastly-bills', 'lastly-forecast'],
   chips: [['<b>Hydro</b> $84 · due Friday', -0.40, -0.30], ['Passport expires in <b>58 days</b>', 0.30, -0.22], ['Rent <b>paid</b> ✓', 0.26, 0.20]],
   scene: { from: 0, bridge: 0, to: 4.45, show: [4.15, 4.45], img: '/media/scenes/lastly-home.webp', top: '#0a2a2a', bot: '#0a2a2a', tint: 'hue-rotate(150deg) saturate(.75) brightness(.42) contrast(1.15)' } },
 { id: 'renvo', word: 'RENEWALS', name: 'Renvo', k: 'Subscriptions', h: 'Know what renews, before it does.', c1: '#123a7a', c3: '#08142e', acc: '#5EC8FF', dur: 11500, video: '/renvo/img/scan-demo.mp4', sides: ['renvo-finder', 'renvo-saved'],
   chips: [['Netflix renews in <b>3 days</b>', 0.30, -0.28], ['<b>$816</b> a year on subscriptions', -0.42, -0.18], ['Gym <b>cancelled</b> · saved $520', 0.26, 0.20]],
   scene: { from: 5.05, bridge: 4.45, to: 9.45, show: [9.0, 9.4], img: '/media/scenes/renvo-cards.webp', top: '#08142e', bot: '#08142e', tint: 'hue-rotate(15deg) saturate(1.1) brightness(.55) contrast(1.1)' } },
 { id: 'folderoo', word: 'CLAIMS', name: 'Folderoo', k: 'Insurance claims', h: 'Every claim in one folder.', c1: '#0b4a5e', c3: '#06202b', acc: '#7FE3D0', screens: ['folderoo-home', 'folderoo-deadlines', 'folderoo-diary', 'folderoo-pdf'], sides: ['folderoo-deadlines', 'folderoo-diary'],
   chips: [['Claim #4821 · <b>3 papers left</b>', -0.42, -0.26], ['Reply due <b>Dec 12</b>', 0.30, -0.18], ['Call logged · <b>Dec 4</b>', 0.26, 0.20]] },
 { id: 'drakio', word: 'RESUMES', name: 'Drakio', k: 'Resumes', h: 'Your resume, fitted to every job.', c1: '#1a4e8a', c3: '#0a1a33', acc: '#5EC8FF', screens: ['drakio-home', 'drakio-jobs', 'drakio-match', 'drakio-changes'], sides: ['drakio-match', 'drakio-changes'],
   chips: [['Match <b>92%</b> · Data Analyst', 0.28, -0.28], ['<b>4 lines</b> changed · all true', -0.42, -0.16], ['PDF ready <b>✓</b>', 0.28, 0.20]] },
 { id: 'pluqo', word: 'MUSIC', name: 'Pluqo', k: 'Music out of thin air', h: 'Pull a string out of the air.', c1: '#0a6b7a', c3: '#062a33', acc: '#7FE3D0', screens: ['pluqo-home', 'pluqo-play', 'pluqo-3-0', 'pluqo-6-6'], sides: ['pluqo-play', 'pluqo-3-0'],
   chips: [['<b>C · E · G</b>', -0.36, -0.28], ['Recording <b>0:14</b>', 0.30, -0.20], ['Pinch to <b>pluck</b>', 0.26, 0.20]] },
 { id: 'quadpace', word: 'RUN', name: 'Quadpace', k: 'Run · lift · Hyrox', h: 'Run live, then race a ghost.', c1: '#0d3d5c', c3: '#061826', acc: '#5EC8FF', screens: ['quadpace-run', 'qp-00060', 'qp-00330', 'qp-00430'], sides: ['qp-00330', 'qp-shot-exercises'], clip: '/img/v2/qp/qp-run.mp4',
   chips: [['<b>5:12</b> /km', 0.30, -0.28], ['Ghost is <b>8 s</b> behind', -0.42, -0.18], ['PR · <b>10K 52:40</b>', 0.28, 0.20]] },
];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.getElementById('cz'), $ = s => root.querySelector(s), stage = $('#stage'); let i = -1, busy = false, timer = null;
A.forEach((a, k) => { const b = document.createElement('button'); b.innerHTML = '<span>' + a.name + '</span><i></i>'; b.onclick = () => go(k); $('#dots').appendChild(b); });
const IMG = s => '/img/v2/' + s + '.webp';
// the scene layer sits behind the word and the text, and covers the screen like a background film
const scn = document.createElement('div'); scn.className = 'scn'; scn.setAttribute('aria-hidden', 'true');
scn.innerHTML = '<i class="ft"></i><i class="fb"></i><div class="st"><video muted playsinline preload="auto" poster="/media/scenes/poster.jpg"><source src="/media/scenes/scenes.webm" type="video/webm"><source src="/media/scenes/scenes.mp4" type="video/mp4"></video><img class="scr" alt=""></div><div class="chip"></div><div class="chip"></div><div class="chip"></div>';
root.querySelector('.grain').after(scn);
const sv = scn.querySelector('video'), sst = scn.querySelector('.st'), sImg = scn.querySelector('.scr'), sChips = [...scn.querySelectorAll('.chip')]; let sFit = null, sSpots = [];
function quad(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  return 'matrix3d(' + [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, x0, y0, 0, 1].map(x => +x.toFixed(8)).join(',') + ')';
}
function scnFit() { const W0 = root.offsetWidth, H0 = root.offsetHeight, tall = H0 > W0 * 1.05, cTop = tall ? box($('#copy')).t : H0, k = tall ? Math.min(Math.max(W0 / 1280, H0 / 720) * .94, (cTop - 100) / 505) : Math.max(W0 / 1280, H0 / 720), dy = tall ? 80 + 265 * k - H0 / 2 : 0; scn.classList.toggle('scn-tall', tall); sst.style.transform = `translate(-50%, calc(-50% + ${dy}px)) scale(${k})`; // on tall screens the film is sized and lifted so both phones in it (frames y 95–566 of 720) sit between the menu and the text
  sFit = { k, dy, W0, H0 }; sSpots = []; }
addEventListener('resize', scnFit); // go() fits it for each slide
let sA = null; // the scene being shown
function startScene(a, prev) {
  a._end = 0;
  const S = a.scene; sA = a; scn.style.setProperty('--t', S.top); scn.style.setProperty('--b', S.bot); scn.classList.add('on'); sv.style.filter = S.tint || '';
  sImg.src = S.img; sImg.style.transform = quad(1080, 2340, SC_Q[a.id]); sImg.style.opacity = 0; sSpots = [];
  S.chips = a.chips; S.chips.forEach((c, n) => { sChips[n].innerHTML = c[0]; sChips[n].style.opacity = 0; }); // the same cards as the phones view; fixed text from this file only
  a._t0 = -1;
  const fromPrev = prev && prev.scene && prev.scene.to <= S.bridge + .01 && sv.currentTime >= S.bridge - .2;
  try { sv.currentTime = RM ? S.to : fromPrev ? Math.max(sv.currentTime, S.bridge) : S.from; } catch (e) { /* not loaded yet */ }
  if (!RM) sv.play().catch(() => {});
}
function sceneSpots(a) {
  const { k, dy, W0, H0 } = sFit, q = SC_Q[a.id], X = v => W0 / 2 + (v - 640) * k, Y = v => H0 / 2 + dy + (v - 360) * k;
  const P = { l: X(Math.min(...q.map(p => p[0]))), r: X(Math.max(...q.map(p => p[0]))), t: Y(Math.min(...q.map(p => p[1]))), b: Y(Math.max(...q.map(p => p[1]))) }, ph = P.b - P.t;
  const obs = obstacles(), placed = [], narrow = W0 < 600, allow = narrow ? .55 : .35, topLim = 72;
  return a.scene.chips.map((ch, n) => { const c = sChips[n], cw = c.offsetWidth, chh = c.offsetHeight, pref = ch[1] >= 0 ? 1 : -1, fy = Math.max(.04, Math.min(.85, .15 + (ch[2] + .3) * 1.1));
    for (const side of [pref, -pref]) for (const d of [0, .1, -.1, .2, -.2, .3, -.3, .45, -.45]) for (const f of [.25, -.05, allow]) {
      const x = side > 0 ? P.r - f * cw : P.l - (1 - f) * cw, y = P.t + ph * Math.max(0, Math.min(.92, fy + d)) - chh / 2, bx = { l: x, t: y, r: x + cw, b: y + chh };
      if (x < 10 || bx.r > W0 - 10 || y < topLim || bx.b > H0 - 10 || obs.some(q2 => hit(bx, q2)) || placed.some(q2 => hit(bx, q2, 10))) continue;
      placed.push(bx); return { x, y }; }
    return null; });
}
function toPhones(a) { if (!cur || !cur._scene || A[i] !== a) return; a._end = 0; a._phones = true; const old = cur; cur = build(a); a._phones = false; curT = 0; inDir = 1; old.remove();
  stopScene(); root.classList.remove('light', 'scene'); fit(); }
function stopScene() { sA = null; scn.classList.remove('on'); setTimeout(() => { if (!sA) sv.pause(); }, 600); }
function sceneTick() {
  if (!sA) return; const S = sA.scene, t = sv.currentTime;
  if (t >= S.to - .02 && !sv.paused) sv.pause();
  const o = RM ? 1 : Math.min(1, Math.max(0, (t - S.show[0]) / (S.show[1] - S.show[0]))); sImg.style.opacity = o;
  // the information cards float around the phone in the film, like the other apps' cards, in spots that cover no text
  if (sFit && !sSpots.length && S.chips.length) sSpots = sceneSpots(sA);
  if (sA._t0 < 0 && !sv.paused) sA._t0 = t;
  // a moment after the film ends, the slide becomes the phones-and-cards look
  if (sv.paused && t >= S.to - .05 && !RM) { if (!sA._end) sA._end = performance.now(); else if (performance.now() - sA._end > 900) { toPhones(sA); return; } }
  const now = performance.now() / 1000, t0 = sA._t0;
  sChips.forEach((c, n) => { const L = sSpots[n], v = RM ? 1 : t0 < 0 ? 0 : Math.max(0, Math.min(1, (t - t0 - .6 - n * .35) * 2.5)); if (!L || !v) { c.style.opacity = 0; return; }
    c.style.opacity = v; c.style.transform = `translate3d(${L.x}px, ${L.y + (1 - v) * 18 + Math.sin(now * 1.1 + n * 2) * 4}px, 0)`; });
}
function build(a) {
  const o = document.createElement('div'); o.className = 'obj';
  if (a.scene && !a._phones) { o._scene = true; stage.appendChild(o); return o; }
  const screen = a.video ? `<video src="${a.video}" muted playsinline loop autoplay preload="auto"></video>`
    : `<div class="reel">${a.screens.map((s, n) => `<img src="${IMG(s)}" class="${n ? '' : 'on'}" alt="">`).join('')}<i class="tap"></i></div>`;
  o.innerHTML = '<div class="plate"></div><div class="ring"></div>' + a.sides.map(s => `<div class="side"><img src="${IMG(s)}" alt=""></div>`).join('') +
    `<div class="phone"><div class="scr">${screen}</div></div>` + (a.clip ? `<div class="clip"><video src="${a.clip}" muted playsinline loop autoplay></video></div>` : '') +
    a.chips.map(c => `<div class="chip">${c[0]}</div>`).join('') + Array.from({ length: 7 }, () => '<i class="spark"></i>').join('');
  stage.appendChild(o); o.querySelectorAll('video').forEach(v => { v.muted = true; v.play().catch(() => {}); });
  const reel = o.querySelector('.reel'); if (reel) { o._a = a; playReel(reel, o); }
  o._L = null; return o;
}
// the screens on the back phones never repeat the one on the front phone
function fixSides(o, shown) {
  const a = o._a, pool = [...new Set([...a.screens, ...a.sides])], imgs = [...o.querySelectorAll('.side img')], name = i => i.getAttribute('src').split('/').pop().replace('.webp', '');
  imgs.forEach((im, n) => { if (name(im) !== shown) return; const used = imgs.map(name).concat(shown), alt = pool.find(s => !used.includes(s)); if (!alt) return;
    im.style.opacity = 0; setTimeout(() => { im.src = IMG(alt); im.style.opacity = 1; }, 250); });
}
// tap through the app's screens like a screen recording: a finger tap, then the next screen slides in
function playReel(reel, o) {
  const imgs = [...reel.querySelectorAll('img')], tap = reel.querySelector('.tap'), names = o._a.screens; let n = 0; fixSides(o, names[0]);
  const spots = [[.78, .9], [.5, .55], [.25, .9], [.7, .35]];
  if (RM) return;
  reel._t = setInterval(() => {
    const [x, y] = spots[n % spots.length]; tap.style.left = x * 100 + '%'; tap.style.top = y * 100 + '%'; tap.classList.remove('go'); void tap.offsetWidth; tap.classList.add('go');
    setTimeout(() => { const a = imgs[n % imgs.length], b = imgs[(n + 1) % imgs.length]; a.className = 'out'; b.className = 'in'; n++; fixSides(o, names[n % names.length]); setTimeout(() => { a.className = ''; b.className = 'on'; }, 560); }, 330);
  }, 1500);
}
const W = () => Math.min(innerWidth, 1400), port = () => innerHeight > innerWidth;
/* Layout: the phone is scaled to fit between the menu and the text/arrows, and every floating card gets a free spot
   next to the phone that never covers the text, the app list, the arrows or another card (or is left out if none fits). */
let FIT = null;
const off = e => { let x = 0, y = 0; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y }; };
const box = e => { const p = off(e); return { l: p.x, t: p.y, r: p.x + e.offsetWidth, b: p.y + e.offsetHeight }; };
const hit = (a, b, pad = 8) => a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
function obstacles() {
  const z = root.querySelector('.zin'), zs = z.getBoundingClientRect().width / (z.offsetWidth || 1) || 1, list = [];
  root.querySelectorAll('#copy > *').forEach(c => { const p = off(c), r = document.createRange(); r.selectNodeContents(c); const rs = [...r.getClientRects()].filter(x => x.width > 2);
    const w = c.tagName === 'A' ? c.offsetWidth : Math.min(c.offsetWidth, rs.length ? Math.max(...rs.map(x => x.right)) / zs - Math.min(...rs.map(x => x.left)) / zs : c.offsetWidth);
    list.push({ l: p.x, t: p.y, r: p.x + w, b: p.y + c.offsetHeight }); });
  if (port()) { const c = box($('#copy')); list.push({ ...c, block: 1 }); } // on tall screens the text runs the full width under the phone
  const dots = $('#dots'); if (getComputedStyle(dots).display !== 'none') list.push(box(dots));
  root.querySelectorAll('.arrow').forEach(a => list.push(box(a)));
  return list;
}
function fit() {
  const o = [...stage.querySelectorAll('.obj')].reverse().find(x => x.querySelector('.phone')); if (!o) return;
  stage.style.top = ''; stage.style.transform = '';
  const W0 = root.offsetWidth, H0 = root.offsetHeight, st = off(stage), ph = o.querySelector('.phone'), obs = obstacles();
  const pl = st.x + ph.offsetLeft, pr = pl + ph.offsetWidth, pt = ph.offsetTop, h = ph.offsetHeight;
  const nav = document.querySelector('.nav, header'), topLim = Math.max(70, nav ? nav.getBoundingClientRect().bottom + 10 : 70, H0 * .07);
  let bot = H0 - 12; obs.forEach(b => { if (b.r > pl - 10 && b.l < pr + 10 && b.t > H0 * .4) bot = Math.min(bot, b.t - 16); });
  const k = Math.max(.45, Math.min(1, (bot - topLim) / h)); let sy = st.y;
  if (k < 1) sy = topLim - k * pt; else { if (sy + pt < topLim) sy = topLim - pt; if (sy + pt + h > bot) sy = bot - pt - h; }
  stage.style.top = sy + 'px'; stage.style.transform = `scale(${k})`;
  FIT = { k, sx: st.x, sy, W: W0, H: H0, topLim, obs, P: { l: st.x + k * ph.offsetLeft, r: st.x + k * (ph.offsetLeft + ph.offsetWidth), t: sy + k * pt, b: sy + k * (pt + h) } };
  root.querySelectorAll('.obj').forEach(x => { x._L = null; });
}
function spots(o, a) {
  if (!FIT) fit(); if (!FIT) return []; const { P, W: W0, H: H0, topLim, obs } = FIT, ph = P.b - P.t, narrow = W0 < 600, allow = narrow ? .55 : .35, placed = [];
  // Quadpace's running clip goes first, low beside the phone, wherever it covers no text
  const clip = o.querySelector('.clip'); o._C = null;
  if (clip) { const k = FIT.k, cw = clip.offsetWidth * k, chh = clip.offsetHeight * k;
    for (const [fx, fy] of [[-.8, .55], [-.8, .3], [-.2, .62], [-.8, .75]]) { const x = fx < -.5 ? P.l - .8 * cw : P.r - .2 * cw, y = P.t + ph * fy, b = { l: x, t: y, r: x + cw, b: y + chh };
      if (x < 10 || b.r > W0 - 10 || b.b > H0 - 10 || obs.some(q => hit(b, q))) continue; o._C = { x, y }; placed.push(b); break; } }
  return [...o.querySelectorAll('.chip')].map((c, n) => {
    const ch = a.chips[n], cw = c.offsetWidth, chh = c.offsetHeight, pref = ch[1] >= 0 ? 1 : -1, fy = Math.max(.04, Math.min(.85, .15 + (ch[2] + .3) * 1.1));
    for (const side of [pref, -pref]) for (const dy of [0, .1, -.1, .2, -.2, .3, -.3, .45, -.45]) for (const f of [.25, -.05, allow]) {
      const x = side > 0 ? P.r - f * cw : P.l - (1 - f) * cw, y = P.t + ph * Math.max(0, Math.min(.92, fy + dy)) - chh / 2, b = { l: x, t: y, r: x + cw, b: y + chh };
      if (x < 10 || b.r > W0 - 10 || y < topLim || b.b > H0 - 10 || obs.some(q => hit(b, q)) || placed.some(q => hit(b, q, 10))) continue;
      placed.push(b); return { x, y, cw, chh }; }
    return null; });
}
addEventListener('resize', () => { requestAnimationFrame(fit); });
function place(o, a, t, dir) {
  if (o._scene) return;
  const e = 1 - t, w = W(), ph = o.querySelector('.phone'), sides = o.querySelectorAll('.side'), chips = o.querySelectorAll('.chip'), sp = o.querySelectorAll('.spark'), now = performance.now() / 1000, clip = o.querySelector('.clip');
  ph.style.transform = `translate3d(${dir * e * w * 0.8}px, ${e * 40}px, 0) rotateY(${dir * e * -55}deg) rotateZ(${dir * e * 18 - 3 + Math.sin(now * .8) * 1.2}deg) scale(${0.8 + 0.2 * t})`; ph.style.opacity = Math.min(1, t * 1.6);
  sides.forEach((s, n) => { const sx = (n ? 1 : -1) * (port() ? w * .25 : w * .17);
    s.style.transform = `translate3d(${(sx + dir * e * w * (0.95 + n * .2)) * 1.13}px, ${((port() ? -w * .22 : -w * .18) + Math.sin(now * .9 + n) * 6 + e * 60) * 1.13}px, -180px) rotateZ(${(n ? 9 : -9) + dir * e * 30}deg) scale(${(0.85 + .15 * t) * 1.13})`; s.style.opacity = Math.min(.9, t * 1.4); });
  if (!FIT) fit(); if (!FIT) return; if (!o._L) o._L = spots(o, a); const F = FIT;
  if (clip) { const C = o._C; if (!C) clip.style.opacity = 0; else { clip.style.transform = `translate3d(${(C.x - F.sx) / F.k + dir * e * w * 1.2}px, ${(C.y - F.sy) / F.k + Math.sin(now * 1.1) * 6}px, 0) rotateZ(-6deg)`; clip.style.opacity = Math.max(0, t * 2 - .8); } }
  // floating cards sit in their free spots (see spots); a card with no free spot stays hidden
  chips.forEach((c, n) => { const L = o._L[n]; if (!L) { c.style.opacity = 0; return; }
    // 140px nearer than the phones, so a card always sits on top of them; .9 undoes the perspective so it lands where spots() put it
    const tx = ((L.x + L.cw / 2 - F.sx) / F.k + dir * e * w * (1.1 + n * .15)) * .9 - L.cw / 2, ty = ((L.y + L.chh / 2 - F.sy) / F.k + Math.sin(now * 1.1 + n * 2) * 5) * .9 - L.chh / 2;
    c.style.transform = `translate3d(${tx}px, ${ty}px, 140px) scale(${(.7 + .3 * t) / F.k * .9})`; c.style.opacity = Math.max(0, t * 2 - .6 - n * .15); });
  sp.forEach((s, n) => { const ang = n * 0.9 + now * 0.25, rr = w * (0.2 + (n % 3) * 0.06); s.style.transform = `translate3d(${Math.cos(ang) * rr + dir * e * w}px, ${Math.sin(ang) * rr * .45 - w * .05}px, 0)`; s.style.opacity = t * (.4 + (n % 3) * .2); });
  o.querySelector('.ring').style.transform = `scale(${.6 + .4 * t}) rotate(${now * 6}deg)`; o.querySelector('.ring').style.opacity = t; o.querySelector('.plate').style.opacity = t;
}
let outA = null, cur = null, curT = 1, out = null, outT = 1, outDir = -1, inDir = 1;
function theme(a) { root.style.setProperty('--c1', a.c1); root.style.setProperty('--c3', a.c3); root.style.setProperty('--acc', a.acc); const bg = $('#bg'); bg.classList.remove('fade'); void bg.offsetWidth; bg.classList.add('fade'); }
function text(a, first) {
  const w = $('#word'), up = a.word;
  w.style.fontSize = 'min(' + (port() ? 26 : 21) + 'vw, ' + (88 / (up.length * 0.8)).toFixed(1) + 'vw)';
  w.className = 'word out';
  setTimeout(() => { w.innerHTML = [...up].map((ch, n) => `<span style="animation-delay:${n * 0.05}s">${ch}</span>`).join(''); w.className = 'word in'; }, first ? 0 : 380);
  const c = $('#copy'); c.className = 'copy'; c.innerHTML = `<div class="k">${a.k}</div><h2>${a.name}</h2><p>${a.h}</p><a class="b" href="#app-${a.id}" data-app="${a.id}">See ${a.name} →</a>`; void c.offsetWidth; setTimeout(() => c.className = 'copy in', first ? 100 : 250);
  root.querySelectorAll('.dots button').forEach((b, k) => b.classList.toggle('on', k === i));
}
function go(k, dir) {
  if (busy || (k === i && cur)) return; dir = dir || (k > i ? 1 : -1); busy = true;
  if (out) { kill(out); out.remove(); } const first = !cur;
  if (cur) { out = cur; outA = A[i]; outT = 1; outDir = -dir; }
  const prevA = cur ? A[i] : null; i = (k + A.length) % A.length; cur = build(A[i]); curT = 0; inDir = dir; theme(A[i]); text(A[i], first); fit();
  root.classList.toggle('light', !!A[i].light); root.classList.toggle('scene', !!A[i].scene); scnFit(); if (A[i].scene) startScene(A[i], dir > 0 ? prevA : null); else stopScene();
  setTimeout(() => busy = false, 900); restart();
}
const kill = o => { const r = o.querySelector('.reel'); if (r) clearInterval(r._t); o.querySelectorAll('video').forEach(v => v.pause()); };
const ease = x => 1 - Math.pow(1 - x, 3), easeIn = x => x * x * x;
let last = performance.now();
(function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (cur) { curT = RM ? 1 : Math.min(1, curT + dt / 1.05); place(cur, A[i], ease(curT), inDir); }
  sceneTick();
  if (out) { outT = RM ? 0 : Math.max(0, outT - dt / 0.6); place(out, outA, easeIn(outT), outDir); if (outT <= 0) { kill(out); out.remove(); out = null; } }
  requestAnimationFrame(loop);
})(last);
// moves on by itself (6 s, or longer for a scene), but not while an app's page is open on top or the carousel is off screen
function restart() { clearTimeout(timer); if (RM) return; const wait = () => { if (document.documentElement.classList.contains('av-open') || document.hidden || parseFloat(getComputedStyle(root).opacity) < .5) { timer = setTimeout(wait, 1000); return; } go(i + 1, 1); }; timer = setTimeout(wait, A[i].dur || 6000); }
$('#next').onclick = () => go(i + 1, 1); $('#prev').onclick = () => go(i - 1, -1);
let sx = null; root.addEventListener('pointerdown', e => { sx = e.clientX; }); root.addEventListener('pointerup', e => { if (sx == null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 50) go(i + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); });
window.czStart = () => go(0, 1);
