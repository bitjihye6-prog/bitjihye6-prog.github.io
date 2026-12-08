/* Drip on the homepage: sits in the corner, says something short about the part of the page you're on,
   waves when tapped, and can be closed for this visit. Nothing is stored. */
import { makeDrip } from '/js/tools/helper.js';
const d = makeDrip(document.body, { className: 'home', hello: 'Hi! I’m Drip. Scroll down to meet the apps.' });
const x = document.createElement('button'); x.className = 'drip-x'; x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Hide Drip');
document.body.classList.add('drip-home-pad');
x.addEventListener('click', e => { e.stopPropagation(); d.wrap.remove(); document.body.classList.remove('drip-home-pad'); }); d.wrap.appendChild(x);
const LINES = {
  cz: ['happy', 'These are our apps. Swipe to see them all!'],
  'app-index': ['idle', 'Tap any app to see what it does.'],
  scenes: ['wow', ''],
  tools: ['wow', 'Free tools too! Your files never get uploaded.'],
  get: ['wow', 'Scan the tree with your phone to get an app.'],
  privacy: ['happy', 'Nothing leaves your phone. Promise.'],
  end: ['happy', 'Thanks for stopping by! Try the free tools too.'],
  bottom: ['happy', 'Thanks for stopping by! Try the free tools too.'],
};
let last = null;
const cz = document.getElementById('cz');
// which section is in the middle of the screen
function where() {
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 60) return 'bottom';
  if (cz && parseFloat(getComputedStyle(cz).opacity) > .6 && cz.getBoundingClientRect().bottom > innerHeight / 2) return 'cz';
  for (const id of ['end', 'privacy', 'get', 'tools', 'app-index', 'scenes']) { const el = document.getElementById(id); if (el) { const r = el.getBoundingClientRect(); if (r.top < innerHeight * .55 && r.bottom > innerHeight * .45) return id; } }
  return null;
}
// Drip floats to the part of the page he is talking about.
const MODE = 'move';
const W = d.wrap, small = () => innerWidth < 560, S = () => (small() ? .82 : 1);
// the right end of a heading's text (not the whole block), so Drip can stand next to the words
const textEnd = el => { const r = document.createRange(); r.selectNodeContents(el); const rs = [...r.getClientRects()].filter(x => x.width > 2); return rs.length ? rs[rs.length - 1] : el.getBoundingClientRect(); };
function spot(w) {
  const vw = innerWidth, vh = innerHeight, dw = 84 * S(), dh = 92 * S(), corner = { x: vw - dw - Math.max(14, vw * .02), y: vh - dh - Math.max(14, vh * .02) };
  let p = corner;
  if (w === 'cz') { const L = czSpot(dw, dh); if (L) p = L; }
  else if (w === 'app-index' || w === 'privacy' || w === 'tools') { const h = document.querySelector('#' + w + ' h2'); if (h) { const r = textEnd(h); p = { x: r.right + 14, y: r.bottom - dh + 4 }; } }
  else if (w === 'get') { const q = document.querySelector('#get .qr-card'); if (q) { const r = q.getBoundingClientRect(); p = { x: r.right - dw - 8, y: r.top - dh + 10 }; } }
  else if (w === 'end' || w === 'bottom') { const f = document.querySelector('.foot'); if (f) { const r = f.getBoundingClientRect(); p = { x: vw - dw - 24, y: Math.min(corner.y, r.top - dh + 8) }; } }
  return { x: Math.max(8, Math.min(vw - dw - 8, p.x)), y: Math.max(70, Math.min(vh - dh - 8, p.y)) };
}
// On the app carousel Drip keeps out of the way: under the text on the left (wide screens), or in the bottom corner
// (tall screens). He only talks there when his bubble fits between him and the arrows, so it never covers the apps.
const bubble = W.querySelector('.drip-say'), wide = () => cz && getComputedStyle(cz.querySelector('#dots')).display !== 'none';
let czRoom = 0;
function czSpot(dw, dh) {
  const vh = innerHeight, arrow = cz.querySelector('.arrow.l'), ar = arrow ? arrow.getBoundingClientRect() : { left: innerWidth / 2 - 58 };
  if (!wide()) { czRoom = 0; return null; }
  const c = cz.querySelector('#copy').getBoundingClientRect(), y = vh - dh * .72 - 6;
  czRoom = ar.left - (c.left + 70 * S()) - 14; return { x: c.left - 6, y: Math.max(c.bottom + 2, y) };
}
const czTalk = (m, t, ms) => { if (czRoom >= 150) { bubble.style.maxWidth = Math.min(280, czRoom) + 'px'; d.set(m, t, ms); } else { bubble.classList.remove('on'); d.set(m, '', 0); } };
let raf = 0;
function place() { raf = 0; const p = spot(last), sm = last === 'cz' && wide() ? .72 : 1; W.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${S() * sm})`; W.style.transformOrigin = '0 0';
  if (last !== 'cz') bubble.style.maxWidth = '';
  const side = (last === 'cz' && czRoom >= 150) || (['app-index', 'privacy', 'tools'].includes(last) && p.x + 84 * S() + 280 < innerWidth);
  W.classList.toggle('say-side', side); W.classList.toggle('say-left', !side && p.x > innerWidth * .55); W.classList.toggle('say-below', !side && p.y < 200); }
if (MODE === 'move') { W.classList.add('move'); place(); addEventListener('resize', () => raf || (raf = requestAnimationFrame(place))); }

// the carousel fades in after the last scroll event, so look again now and then too
const check = () => { const w = where();
  if (MODE === 'move' && !raf) raf = requestAnimationFrame(place);
  if (w && w !== last) { last = w; const [m, t] = LINES[w];
    if (MODE === 'move') place(); if (w === 'cz') czTalk(m, t, 4200); else { if (!t) bubble.classList.remove('on'); d.set(m, t, 4200); } if (w === 'bottom') d.burst(); if (MODE === 'move') place(); }
  else if (!w && last && MODE === 'move') { last = null; place(); } };
addEventListener('scroll', check, { passive: true }); setInterval(() => { if (!document.hidden) { check(); if (last === 'cz' && MODE === 'move' && !raf) raf = requestAnimationFrame(place); } }, 700);
// when the carousel changes app, Drip names it
const name = cz && cz.querySelector('#copy');
if (name) new MutationObserver(() => { const h = name.querySelector('h2'); if (h && last === 'cz' && czRoom >= 150) { bubble.style.maxWidth = Math.min(280, czRoom) + 'px'; d.say('That’s ' + h.textContent + '!', 2200); } }).observe(name, { childList: true });
