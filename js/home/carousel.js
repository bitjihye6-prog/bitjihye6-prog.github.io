/* App carousel: one slide per app, opening as the visitor flies through the circle of dots. The phone plays the app: Renvo's real screen video, and the others tap through their real screens. */
const A = [
 { id: 'lastly', word: 'BILLS', name: 'Lastly', k: 'Bills & expiries', h: 'Never miss a due date.', c1: '#0f5a55', c3: '#0a2a2a', acc: '#7FE3D0', screens: ['lastly-home', 'lastly-bills', 'lastly-forecast', 'lastly-family'], sides: ['lastly-bills', 'lastly-forecast'],
   chips: [['<b>Hydro</b> $84 · due Friday', -0.40, -0.30], ['Passport expires in <b>58 days</b>', 0.30, -0.22], ['Rent <b>paid</b> ✓', 0.26, 0.20]] },
 { id: 'renvo', word: 'RENEWALS', name: 'Renvo', k: 'Subscriptions', h: 'Know what renews, before it does.', c1: '#123a7a', c3: '#08142e', acc: '#5EC8FF', video: '/renvo/img/scan-demo.mp4', sides: ['renvo-finder', 'renvo-saved'],
   chips: [['Netflix renews in <b>3 days</b>', 0.30, -0.28], ['<b>$816</b> a year on subscriptions', -0.42, -0.18], ['Gym <b>cancelled</b> · saved $520', 0.26, 0.20]] },
 { id: 'folderoo', word: 'CLAIMS', name: 'Folderoo', k: 'Insurance claims', h: 'Every claim in one folder.', c1: '#0b4a5e', c3: '#06202b', acc: '#7FE3D0', screens: ['folderoo-home', 'folderoo-deadlines', 'folderoo-diary', 'folderoo-pdf'], sides: ['folderoo-deadlines', 'folderoo-diary'],
   chips: [['Claim #4821 · <b>3 papers left</b>', -0.42, -0.26], ['Reply due <b>Dec 12</b>', 0.30, -0.18], ['Call logged · <b>Dec 4</b>', 0.26, 0.20]] },
 { id: 'drakio', word: 'RESUMES', name: 'Drakio', k: 'Resumes', h: 'Your resume, fitted to every job.', c1: '#1a4e8a', c3: '#0a1a33', acc: '#5EC8FF', screens: ['drakio-home', 'drakio-jobs', 'drakio-match', 'drakio-changes'], sides: ['drakio-match', 'drakio-changes'],
   chips: [['Match <b>92%</b> · Data Analyst', 0.28, -0.28], ['<b>4 lines</b> changed · all true', -0.42, -0.16], ['PDF ready <b>✓</b>', 0.28, 0.20]] },
 { id: 'pluqo', word: 'MUSIC', name: 'Pluqo', k: 'Music out of thin air', h: 'Pull a string out of the air.', c1: '#0a6b7a', c3: '#062a33', acc: '#7FE3D0', screens: ['pluqo-home', 'pluqo-play', 'pluqo-3-0', 'pluqo-6-6'], sides: ['pluqo-home', 'pluqo-3-0'],
   chips: [['<b>C · E · G</b>', -0.36, -0.28], ['Recording <b>0:14</b>', 0.30, -0.20], ['Pinch to <b>pluck</b>', 0.26, 0.20]] },
 { id: 'quadpace', word: 'RUN', name: 'Quadpace', k: 'Run · lift · Hyrox', h: 'Run live, then race a ghost.', c1: '#0d3d5c', c3: '#061826', acc: '#5EC8FF', screens: ['quadpace-run', 'qp-00060', 'qp-00330', 'qp-00430'], sides: ['qp-00330', 'qp-shot-exercises'], clip: '/img/v2/qp/qp-run.mp4',
   chips: [['<b>5:12</b> /km', 0.30, -0.28], ['Ghost is <b>8 s</b> behind', -0.42, -0.18], ['PR · <b>10K 52:40</b>', 0.28, 0.20]] },
];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.getElementById('cz'), $ = s => root.querySelector(s), stage = $('#stage'); let i = -1, busy = false, timer = null;
A.forEach((a, k) => { const b = document.createElement('button'); b.innerHTML = '<span>' + a.name + '</span><i></i>'; b.onclick = () => go(k); $('#dots').appendChild(b); });
const IMG = s => '/img/v2/' + s + '.webp';
function build(a) {
  const o = document.createElement('div'); o.className = 'obj';
  const screen = a.video ? `<video src="${a.video}" muted playsinline loop autoplay preload="auto"></video>`
    : `<div class="reel">${a.screens.map((s, n) => `<img src="${IMG(s)}" class="${n ? '' : 'on'}" alt="">`).join('')}<i class="tap"></i></div>`;
  o.innerHTML = '<div class="plate"></div><div class="ring"></div>' + a.sides.map(s => `<div class="side"><img src="${IMG(s)}" alt=""></div>`).join('') +
    `<div class="phone"><div class="scr">${screen}</div></div>` + (a.clip ? `<div class="clip"><video src="${a.clip}" muted playsinline loop autoplay></video></div>` : '') +
    a.chips.map(c => `<div class="chip">${c[0]}</div>`).join('') + Array.from({ length: 7 }, () => '<i class="spark"></i>').join('');
  stage.appendChild(o); o.querySelectorAll('video').forEach(v => { v.muted = true; v.play().catch(() => {}); });
  const reel = o.querySelector('.reel'); if (reel) playReel(reel);
  return o;
}
// tap through the app's screens like a screen recording: a finger tap, then the next screen slides in
function playReel(reel) {
  const imgs = [...reel.querySelectorAll('img')], tap = reel.querySelector('.tap'); let n = 0;
  const spots = [[.78, .9], [.5, .55], [.25, .9], [.7, .35]];
  if (RM) return;
  reel._t = setInterval(() => {
    const [x, y] = spots[n % spots.length]; tap.style.left = x * 100 + '%'; tap.style.top = y * 100 + '%'; tap.classList.remove('go'); void tap.offsetWidth; tap.classList.add('go');
    setTimeout(() => { const a = imgs[n % imgs.length], b = imgs[(n + 1) % imgs.length]; a.className = 'out'; b.className = 'in'; n++; setTimeout(() => { a.className = ''; b.className = 'on'; }, 560); }, 330);
  }, 1500);
}
const W = () => Math.min(innerWidth, 1400), port = () => innerHeight > innerWidth;
function place(o, a, t, dir) {
  const e = 1 - t, w = W(), ph = o.querySelector('.phone'), sides = o.querySelectorAll('.side'), chips = o.querySelectorAll('.chip'), sp = o.querySelectorAll('.spark'), now = performance.now() / 1000, clip = o.querySelector('.clip');
  ph.style.transform = `translate3d(${dir * e * w * 0.8}px, ${e * 40}px, 0) rotateY(${dir * e * -55}deg) rotateZ(${dir * e * 18 - 3 + Math.sin(now * .8) * 1.2}deg) scale(${0.8 + 0.2 * t})`; ph.style.opacity = Math.min(1, t * 1.6);
  sides.forEach((s, n) => { const sx = (n ? 1 : -1) * (port() ? w * .25 : w * .17);
    s.style.transform = `translate3d(${sx + dir * e * w * (0.95 + n * .2)}px, ${(port() ? -w * .22 : -w * .18) + Math.sin(now * .9 + n) * 6 + e * 60}px, 0) rotateZ(${(n ? 9 : -9) + dir * e * 30}deg) scale(${0.85 + .15 * t})`; s.style.opacity = Math.min(.9, t * 1.4); });
  if (clip) { clip.style.transform = `translate3d(${(port() ? -w * .30 : -w * .27) + dir * e * w * 1.2}px, ${(port() ? w * .10 : w * .08) + Math.sin(now * 1.1) * 6}px, 0) rotateZ(-6deg)`; clip.style.opacity = Math.max(0, t * 2 - .8); }
  // floating cards stay inside the screen, whatever its width
  chips.forEach((c, n) => { const ch = a.chips[n], cw = c.offsetWidth || 160, x = Math.max(-innerWidth / 2 + 10, Math.min(innerWidth / 2 - cw - 10, ch[1] * w * (port() ? .85 : 1))); c.style.transform = `translate3d(${x + dir * e * w * (1.1 + n * .15)}px, ${ch[2] * w * (port() ? .62 : .55) + Math.sin(now * 1.1 + n * 2) * 5}px, 0) scale(${.7 + .3 * t})`; c.style.opacity = Math.max(0, t * 2 - .6 - n * .15); });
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
  i = (k + A.length) % A.length; cur = build(A[i]); curT = 0; inDir = dir; theme(A[i]); text(A[i], first);
  setTimeout(() => busy = false, 900); restart();
}
const kill = o => { const r = o.querySelector('.reel'); if (r) clearInterval(r._t); o.querySelectorAll('video').forEach(v => v.pause()); };
const ease = x => 1 - Math.pow(1 - x, 3), easeIn = x => x * x * x;
let last = performance.now();
(function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (cur) { curT = RM ? 1 : Math.min(1, curT + dt / 1.05); place(cur, A[i], ease(curT), inDir); }
  if (out) { outT = RM ? 0 : Math.max(0, outT - dt / 0.6); place(out, outA, easeIn(outT), outDir); if (outT <= 0) { kill(out); out.remove(); out = null; } }
  requestAnimationFrame(loop);
})(last);
function restart() { clearInterval(timer); if (!RM) timer = setInterval(() => go(i + 1, 1), 6000); }
$('#next').onclick = () => go(i + 1, 1); $('#prev').onclick = () => go(i - 1, -1);
let sx = null; root.addEventListener('pointerdown', e => { sx = e.clientX; }); root.addEventListener('pointerup', e => { if (sx == null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 50) go(i + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); });
window.czStart = () => go(0, 1);
