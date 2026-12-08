/* The home page: scroll drives the opening (which flies through the circle into the app carousel) and the ending; taps open an app's page.
   No cookies, no trackers, nothing sent anywhere. */
import { createAppView } from './appview.js';

const $ = id => document.getElementById(id);
const clamp = x => Math.min(1, Math.max(0, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out3 = x => 1 - Math.pow(1 - x, 3);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

const view = createAppView();
// every "#app-…" link opens that app's page, growing out of whatever was tapped
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-app]');
  if (!a) return; e.preventDefault(); view.show(a.dataset.app, a);
});

let scene = null;

/* The stage is 1280×720 on wide and nearly square screens, 720×1280 on tall phones, scaled to fit.
   The layout is chosen from the width and the tallest height seen at that width, so the browser bar
   sliding in and out while scrolling never flips or rebuilds it. */
let por = false, VW = 1280, VH = 720, lastW = 0, tallest = 0, dirty = true;
const H = $('hname'), G = $('hglow'); let HW = 1280, HH = 720, NB = { l: 0, t: 0, w: 0, h: 0 };
function layout(force) {
  const w = innerWidth;
  if (w !== lastW) { lastW = w; tallest = 0; force = true; }
  if (innerHeight > tallest + 60) { tallest = innerHeight; force = true; } else tallest = Math.max(tallest, innerHeight);
  if (!force) return;
  const h = tallest;
  por = h > w * 1.3; VW = por ? 720 : 1280; VH = por ? 1280 : 720;
  root.classList.toggle('por', por); root.classList.toggle('lan', !por);
  const s = Math.min(w / VW, h / VH);
  document.querySelectorAll('.st').forEach(st => st.style.setProperty('--s', s));

  if (scene) scene.resize(w, h, por);
  // the opening fills the whole screen, so the name sits in its top-left corner, just under the menu bar
  const hs = $('heroSt'); HW = w / s; HH = h / s; hs.style.width = HW + 'px'; hs.style.height = HH + 'px'; hs.style.setProperty('--ts', por ? 1 : Math.max(1, .8 / s));
  H.style.top = Math.max(por ? 170 : 110, 128 / s) + 'px';
  const tr = H.style.transform; H.style.transform = 'none';
  NB = { l: H.offsetLeft, t: H.offsetTop, w: H.offsetWidth, h: H.offsetHeight }; H.style.transform = tr;
  dirty = true;
}
layout(true);
addEventListener('resize', () => layout(false));
addEventListener('orientationchange', () => setTimeout(() => layout(true), 200));
addEventListener('scroll', () => { dirty = true; }, { passive: true });

// the 3D particles (only loaded when WebGL is available)
(async () => {
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return;
    const m = await import('./scene.js'); scene = m.createScene($('gl')); scene.resize(innerWidth, tallest || innerHeight, por); } catch (e) { scene = null; }
})();

// how far the visitor is through a pinned section (0 at its top, 1 when its last screen is reached)
function progress(r) { const len = r.height - tallest; return len > 0 ? clamp(-r.top / len) : (r.top < 0 ? 1 : 0); }
const vis = r => r.bottom > 0 && r.top < innerHeight;

// the opening's name: it starts huge and soft, settles into place, then a line of light sweeps across it
function hero(T, p) {
  const u = RM ? 1 : io(seg(T, .2, 2.0)), S = 5.5 + (1 - 5.5) * u;
  const cx = NB.l + NB.w / 2, cy = NB.t + NB.h / 2, gone = RM ? 0 : io(seg(p, .1, .5));
  const tx = (HW / 2 - cx) * (1 - u) + (cx - HW / 2) * gone * 1.4, ty = (HH / 2 - cy) * (1 - u) + (cy - HH / 2) * gone * 1.4;
  H.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + S * (1 + gone * 1.8) + ')';
  const bl = (1 - seg(T, .1, 1.2)) * 6 + gone * 10;
  H.style.filter = !RM && bl > .05 ? 'blur(' + bl + 'px)' : 'none';
  H.style.opacity = (RM ? 1 : seg(T, 0, .5)) * (1 - gone);
  const w = RM ? 1 : io(seg(T, 1.5, 2.5)), glow = Math.sin(Math.PI * w) * (1 - gone);
  G.style.left = (NB.l + w * NB.w) + 'px'; G.style.top = (NB.t - 12) + 'px'; G.style.height = (NB.h + 24) + 'px'; G.style.opacity = glow;
  H.style.textShadow = glow > .01 ? '0 0 ' + glow * 26 + 'px rgba(127,227,208,' + glow * .6 + ')' : 'none';
  const cap = (RM ? 1 : seg(T, 1.0, 1.8)) * (1 - seg(p, 0, .2));
  $('hcap').style.opacity = cap; $('hside').style.opacity = cap * .72; $('htags').style.opacity = cap;
  $('hcue').style.opacity = .5 * (RM ? 1 : seg(T, 2.2, 3)) * (1 - seg(p, 0, .08));
}
// the ending: the dust gathers into a brain, and the studio name rises in
const endLines = $('ename').querySelectorAll('.ln>span');
function ending(q) {
  endLines.forEach((l, i) => { const u = RM ? 1 : out3(seg(q, .25 + i * .05, .55 + i * .05)); l.style.transform = 'translateY(' + (1 - u) * 140 + '%)'; });
  $('ecap').style.opacity = RM ? 1 : seg(q, .45, .7);
}

const CZ = $('cz'), top = $('top'), end = $('end'), gl = $('gl'), t0 = performance.now();
// the opening stays on screen a little longer than its own animation, so the carousel can open and settle
const HOLD = .7, heroLen = r => r.height - tallest - innerHeight * HOLD;
// with reduced motion the carousel is simply the next section
if (RM && CZ) { top.after(CZ); CZ.style.setProperty('--o', 1); window.czStart && window.czStart(); }
// "Apps" in the menu jumps straight to the carousel, fully open
const toApps = () => scrollTo(0, Math.round(RM ? CZ.getBoundingClientRect().top + scrollY : top.offsetTop + heroLen(top.getBoundingClientRect()) * 1.02));
document.querySelectorAll('a[href="#apps"]').forEach(l => l.addEventListener('click', e => { e.preventDefault(); toApps(); try { history.replaceState(null, '', '#apps'); } catch (x) {} }));
if (location.hash === '#apps') addEventListener('load', toApps);
let lastEnd = -1, glOn = false;
function frame(now) {
  const T = (now - t0) / 1000;
  const rt = top.getBoundingClientRect(), re = end.getBoundingClientRect();
  const hl = heroLen(rt), ph = RM ? progress(rt) : hl > 0 ? clamp(-rt.top / hl) : progress(rt), pe = progress(re), inHero = vis(rt) && ph < .999, inEnd = vis(re);
  // only touch the page when something actually moved
  if (vis(rt) && (T < 3.2 || dirty)) hero(T, RM ? 0 : ph);
  // the apps arrive smoothly as soon as the circle of dots has gone past
  if (CZ && !RM) { const rv = clamp((ph - .66) / .24), e = rv * rv * (3 - 2 * rv); CZ.style.setProperty('--o', e.toFixed(3)); CZ.style.setProperty('--z', (1.08 - .08 * e).toFixed(4)); CZ.style.setProperty('--bl', (Math.max(0, 1 - rv / .5) * 12).toFixed(1) + 'px'); /* sharp well before it is fully in, so it never rests blurred */ CZ.classList.toggle('live', rv > .6); if (rv > .05 && !CZ.dataset.on) { CZ.dataset.on = 1; window.czStart && window.czStart(); } }
  if (inEnd && Math.abs(pe - lastEnd) > .0005) { lastEnd = pe; ending(RM ? 1 : pe); }
  const on = !!scene && (inHero || inEnd);
  if (on !== glOn) { glOn = on; gl.classList.toggle('on', on); }
  if (on) {
    const time = RM ? 2 : T;
    if (inEnd && (!inHero || re.top < innerHeight / 2)) scene.draw(time, 'end', RM ? 1 : pe);
    else scene.draw(time, 'hero', RM ? 0 : ph);
  }
  dirty = false;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
