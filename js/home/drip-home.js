/* Drip on the homepage: sits in the corner, says something short about the part of the page you're on,
   waves when tapped, and can be closed for this visit. Nothing is stored. */
import { makeDrip } from '/js/tools/helper.js';
// Drip waits until the apps carousel is behind you, so he never covers the first screens
const d = makeDrip(document.body, { className: 'home' });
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
W.classList.add('gone');
// the right end of a heading's text (not the whole block), so Drip can stand next to the words
const textEnd = el => { const r = document.createRange(); r.selectNodeContents(el); const rs = [...r.getClientRects()].filter(x => x.width > 2); return rs.length ? rs[rs.length - 1] : el.getBoundingClientRect(); };
// Drip never stands on words: next to a heading when there is room, otherwise at the right end of the small label above it,
// and on the first screen in the corner unless the corner has text, then just above that text.
const over = (a, b) => a.x < b.right && a.x + a.w > b.left && a.y < b.bottom && a.y + a.h > b.top;
let gone = false, quiet = false; // quiet: no room for his bubble here, so he only smiles
function spot(w) {
  const vw = innerWidth, vh = innerHeight, dw = 84 * S(), dh = 92 * S(), corner = { x: vw - dw - Math.max(14, vw * .02), y: vh - dh - Math.max(14, vh * .02) };
  let p = corner; gone = !w || w === 'cz'; quiet = false;
  if (w === 'cz') { const L = czSpot(dw, dh); if (L) p = L; }
  else if (w === 'app-index' || w === 'privacy' || w === 'tools' || w === 'get') {
    const sec = document.getElementById(w), h = sec && sec.querySelector('h2');
    if (h) { const r = textEnd(h), rg = document.createRange(); rg.selectNodeContents(h); const right = Math.max(r.right, ...[...rg.getClientRects()].filter(x => x.width > 2).map(x => x.right));
      if (right + 14 + dw <= vw - 8) { p = { x: right + 14, y: r.bottom - dh + 4 }; quiet = right + 14 + dw + 290 > vw; }
      else { const k = sec.querySelector('.kicker'), kr = (k || h).getBoundingClientRect(); p = { x: vw - dw - 12, y: kr.bottom - dh + 2 }; quiet = true; } } }
  else if (w === 'end' || w === 'bottom') { if (small()) gone = true; else { const f = document.querySelector('.foot'); if (f) { const r = f.getBoundingClientRect(); p = { x: vw - dw - 24, y: Math.min(corner.y, r.top - dh + 8) }; } } }
  else if (!w) { const box = { x: corner.x, y: corner.y, w: dw, h: dh }, hits = ['hside', 'hcap', 'htags', 'hcue'].map(id => document.getElementById(id)).filter(e => e && e.offsetParent && getComputedStyle(e).opacity > .1).map(e => e.getBoundingClientRect()).filter(r => r.width && over(box, r));
    if (hits.length) p = { x: corner.x, y: Math.min(...hits.map(r => r.top)) - dh - 6 }; }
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
function place() { raf = 0; const p = spot(last), sm = last === 'cz' && wide() ? .72 : 1; W.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${S() * sm})`; W.classList.toggle('gone', gone);
  if (last !== 'cz') bubble.style.maxWidth = '';
  const side = (last === 'cz' && czRoom >= 150) || (['app-index', 'privacy', 'tools', 'get'].includes(last) && p.x + 84 * S() + 280 < innerWidth);
  W.classList.toggle('say-side', side); W.classList.toggle('say-left', !side && p.x > innerWidth * .55); W.classList.toggle('say-below', !side && p.y < 200 && last !== null); }
if (MODE === 'move') { W.classList.add('move'); place(); addEventListener('resize', () => raf || (raf = requestAnimationFrame(place))); }

// the carousel fades in after the last scroll event, so look again now and then too
const check = () => { const w = where();
  if (MODE === 'move' && !raf) raf = requestAnimationFrame(place);
  if (w && w !== last) { last = w; const [m, t] = LINES[w];
    if (MODE === 'move') place(); if (w === 'cz') czTalk(m, t, 4200); else { if (!t || quiet || gone) { bubble.classList.remove('on'); d.set(m, '', 0); } else d.set(m, t, 4200); } if (w === 'bottom') d.burst(); if (MODE === 'move') place(); }
  else if (!w && last && MODE === 'move') { last = null; place(); } };
addEventListener('scroll', check, { passive: true }); setInterval(() => { if (!document.hidden) { check(); if (last === 'cz' && MODE === 'move' && !raf) raf = requestAnimationFrame(place); } }, 700);
// when the carousel changes app, Drip names it
const name = cz && cz.querySelector('#copy');
if (name) new MutationObserver(() => { const h = name.querySelector('h2'); if (h && last === 'cz' && czRoom >= 150 && !document.documentElement.classList.contains('av-open')) { bubble.style.maxWidth = Math.min(280, czRoom) + 'px'; d.say('That’s ' + h.textContent + '!', 2200); } }).observe(name, { childList: true });
