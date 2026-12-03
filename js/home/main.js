/* The home page: scroll drives three scenes (opening, apps, ending); taps open an app's page.
   No cookies, no trackers, nothing sent anywhere. */
import { createStory, DURATION } from './story.js';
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

// the stage: 1280×720 on wide screens, 720×1280 on phones held upright, scaled to fit
let por = false, VW = 1280, VH = 720;
const story = RM ? null : createStory($('storySt'), (id, el) => view.show(id, el));
function layout() {
  por = innerHeight > innerWidth * 1.05; VW = por ? 720 : 1280; VH = por ? 1280 : 720;
  root.classList.toggle('por', por); root.classList.toggle('lan', !por);
  const s = Math.min(innerWidth / VW, innerHeight / VH);
  document.querySelectorAll('.st').forEach(st => st.style.setProperty('--s', s));
  if (story) story.layout(VW, VH, por);
}
layout(); addEventListener('resize', layout);

// how far the visitor is through a pinned section (0 at its top, 1 when its last screen is reached)
function progress(sec) { const r = sec.getBoundingClientRect(), len = r.height - innerHeight; return len > 0 ? clamp(-r.top / len) : (r.top < 0 ? 1 : 0); }
function onScreen(sec) { const r = sec.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }

// the 3D particles (only loaded when WebGL is available)
let scene = null;
(async () => {
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return;
    const m = await import('./scene.js'); scene = m.createScene($('gl')); } catch (e) { scene = null; }
})();

// the opening's name: it starts huge and soft, settles into place, then a line of light sweeps across it
const H = $('hname'), G = $('hglow'), t0 = performance.now();
function hero(T, p) {
  const u = RM ? 1 : io(seg(T, .2, 2.0)), S = 5.5 + (1 - 5.5) * u;
  const cx = H.offsetLeft + H.offsetWidth / 2, cy = H.offsetTop + H.offsetHeight / 2;
  const gone = RM ? 0 : io(seg(p, .1, .55));
  const tx = (VW / 2 - cx) * (1 - u) + (cx - VW / 2) * gone * 1.4, ty = (VH / 2 - cy) * (1 - u) + (cy - VH / 2) * gone * 1.4;
  H.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + S * (1 + gone * 1.8) + ')';
  const bl = (1 - seg(T, .1, 1.2)) * 6 + gone * 10;
  H.style.filter = !RM && bl > .05 ? 'blur(' + bl + 'px)' : 'none';
  H.style.opacity = (RM ? 1 : seg(T, 0, .5)) * (1 - gone);
  const w = RM ? 1 : io(seg(T, 1.5, 2.5)), glow = Math.sin(Math.PI * w) * (1 - gone);
  G.style.left = (H.offsetLeft + w * H.offsetWidth) + 'px'; G.style.top = (H.offsetTop - 12) + 'px'; G.style.height = (H.offsetHeight + 24) + 'px'; G.style.opacity = glow;
  H.style.textShadow = glow > .01 ? '0 0 ' + glow * 26 + 'px rgba(127,227,208,' + glow * .6 + ')' : 'none';
  const cap = (RM ? 1 : seg(T, 1.0, 1.8)) * (1 - seg(p, 0, .25));
  ['hcap', 'hside', 'htags'].forEach(id => { $(id).style.opacity = cap * (id === 'hside' ? .72 : id === 'htags' ? .55 : 1); });
  $('hcue').style.opacity = .5 * (RM ? 1 : seg(T, 2.2, 3)) * (1 - seg(p, 0, .1));
}
// the ending: the dust gathers into a brain, and the studio name rises in
function ending(q) {
  const lines = $('ename').querySelectorAll('.ln>span');
  lines.forEach((l, i) => { const u = RM ? 1 : out3(seg(q, .25 + i * .05, .55 + i * .05)); l.style.transform = 'translateY(' + (1 - u) * 105 + '%)'; });
  $('ecap').style.opacity = RM ? 1 : seg(q, .45, .7);
}

const top = $('top'), apps = $('apps'), end = $('end'), gl = $('gl');
function frame(now) {
  const T = (now - t0) / 1000;
  const ph = progress(top), pe = progress(end);
  hero(T, RM ? 0 : ph);
  if (story && onScreen(apps)) story.render(progress(apps) * DURATION);
  ending(RM ? 1 : pe);
  const inHero = onScreen(top) && ph < .999, inEnd = onScreen(end);
  gl.classList.toggle('on', !!scene && (inHero || inEnd));
  if (scene && (inHero || inEnd)) {
    const time = RM ? 2 : T;
    if (inEnd && (!inHero || end.getBoundingClientRect().top < innerHeight / 2)) scene.draw(time, 'end', RM ? 1 : pe);
    else scene.draw(time, 'hero', RM ? 0 : ph);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
