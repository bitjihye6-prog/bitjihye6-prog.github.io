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
  get: ['wow', 'Scan the tree with your phone to get an app.'],
  privacy: ['happy', 'Nothing leaves your phone. Promise.'],
  end: ['happy', 'Thanks for stopping by! Try the free tools too.'],
};
let last = null;
const cz = document.getElementById('cz');
// which section is in the middle of the screen
function where() {
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 60) return 'end';
  if (cz && parseFloat(getComputedStyle(cz).opacity) > .6 && cz.getBoundingClientRect().bottom > innerHeight / 2) return 'cz';
  for (const id of ['end', 'privacy', 'get', 'app-index']) { const el = document.getElementById(id); if (el) { const r = el.getBoundingClientRect(); if (r.top < innerHeight * .55 && r.bottom > innerHeight * .45) return id; } }
  return null;
}
addEventListener('scroll', () => { const w = where(); if (w && w !== last) { last = w; const [m, t] = LINES[w]; d.set(m, t, 4200); if (w === 'end') d.burst(); } }, { passive: true });
// when the carousel changes app, Drip names it
const name = cz && cz.querySelector('#copy');
if (name) new MutationObserver(() => { const h = name.querySelector('h2'); if (h && last === 'cz') d.say('That’s ' + h.textContent + '!', 2200); }).observe(name, { childList: true });
