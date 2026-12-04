/* Tapping an app opens its page over the site: the tapped card grows to fill the screen in the app's colours,
   then the page settles in. "All apps" (or Escape, or the back button) closes it again.
   The address shows #app-name so the page can be shared; on load it is only looked up in the fixed list of apps. */
import { APPS, byId } from './apps-data.js';

function el(tag, cls, parent, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; parent.appendChild(e); return e; }

export function createAppView() {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ov = el('div', 'av', document.body); ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  const tile = el('div', 'av-tile', document.body); tile.hidden = true;
  let open = null, from = null, lastFocus = null;

  function build(a) {
    ov.textContent = ''; ov.style.background = a.bg; ov.setAttribute('aria-label', a.name);
    const top = el('div', 'av-top', ov), back = el('button', 'av-back', top, '← All apps'); back.type = 'button'; back.addEventListener('click', () => close(true));
    const hero = el('section', 'av-hero', ov), copy = el('div', 'av-copy', hero);
    el('p', 'av-k', copy, a.n + ' · ' + a.k.toUpperCase()); el('h2', 'av-name', copy, a.name); el('p', 'av-line', copy, a.line);
    const fe = el('ol', 'av-fe', copy); a.f.forEach(x => { const li = el('li', '', fe); el('b', '', li, x[0]); el('span', '', li, x[1]); });
    const bt = el('div', 'av-btns', copy), get = el('a', 'av-get', bt, 'Coming soon to Google Play'); get.href = '/get/' + a.id + '/'; get.style.background = a.acc; get.style.color = a.accInk;
    el('span', 'av-price', bt, a.price);
    const shots = el('div', 'av-shots', hero); a.shots.forEach(src => { const f = el('div', 'av-shot', shots), im = el('img', '', f); im.src = src; im.alt = a.name + ' screen'; });
    if (a.vids) {   // short clips from the app, playing silently on a loop
      const mo = el('section', 'av-motion', ov); el('p', 'av-k', mo, 'IN MOTION'); el('h3', 'av-h3', mo, 'See it move');
      const g = el('div', 'av-vids', mo);
      a.vids.forEach(([src, label]) => { const f = el('figure', 'av-vid', g), v = el('video', '', f);
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata'; v.poster = src + '.webp'; v.setAttribute('aria-label', label);
        if (RM) v.controls = true; else v.autoplay = true;
        v.src = src + '.mp4'; el('figcaption', '', f, label); });
    }
    const more = el('section', 'av-more', ov); el('p', 'av-k', more, 'INSIDE ' + a.name.toUpperCase()); el('h3', 'av-h3', more, 'A closer look');
    const gal = el('div', 'av-gal', more); a.gal.forEach(src => { const f = el('div', 'av-g', gal), im = el('img', '', f); im.src = src; im.alt = ''; im.loading = 'lazy'; });
    const pv = el('div', 'av-priv', more); el('b', '', pv, 'Stays on your phone'); el('p', '', pv, a.keeps + ' No servers, no accounts, no tracking.');
    const l1 = el('a', '', pv, a.name + ' privacy policy →'); l1.href = a.legal + 'privacy.html';
    const l2 = el('a', '', pv, a.name + ' terms of use →'); l2.href = a.legal + 'terms.html';
    if (a.page) { const l3 = el('a', '', pv, 'Everything about ' + a.name + ' →'); l3.href = a.page; }
    const nav = el('div', 'av-next', more), i = APPS.indexOf(a), nx = APPS[(i + 1) % APPS.length];
    const nb = el('button', 'av-nextb', nav, 'Next: ' + nx.name + ' →'); nb.type = 'button'; nb.addEventListener('click', () => { build(nx); ov.scrollTop = 0; setHash(nx.id); });
    return back;
  }
  function setHash(id) { try { history.replaceState(null, '', id ? '#app-' + id : location.pathname + location.search); } catch (e) {} }

  function show(id, source) {
    const a = byId(id); if (!a) return;
    lastFocus = document.activeElement; open = a; from = source || null;
    const back = build(a); setHash(a.id); document.documentElement.classList.add('av-open');
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    if (RM || !r || !r.width) { ov.hidden = false; ov.classList.add('in'); back.focus({ preventScroll: true }); return; }
    // the tapped card grows to fill the screen
    tile.hidden = false; tile.style.background = a.bg; tile.style.left = r.left + 'px'; tile.style.top = r.top + 'px'; tile.style.width = r.width + 'px'; tile.style.height = r.height + 'px';
    tile.style.borderRadius = '20px'; tile.style.transition = 'none'; tile.getBoundingClientRect();
    tile.style.transition = 'left .6s cubic-bezier(.7,0,.2,1),top .6s cubic-bezier(.7,0,.2,1),width .6s cubic-bezier(.7,0,.2,1),height .6s cubic-bezier(.7,0,.2,1),border-radius .6s';
    tile.style.left = '0px'; tile.style.top = '0px'; tile.style.width = innerWidth + 'px'; tile.style.height = innerHeight + 'px'; tile.style.borderRadius = '0px';
    setTimeout(() => { ov.hidden = false; ov.scrollTop = 0; requestAnimationFrame(() => ov.classList.add('in')); back.focus({ preventScroll: true }); }, 560);
    setTimeout(() => { tile.hidden = true; }, 900);
  }
  function close(fromButton) {
    if (!open) return; open = null; ov.classList.remove('in'); document.documentElement.classList.remove('av-open'); setHash(null);
    setTimeout(() => { ov.hidden = true; ov.textContent = ''; }, RM ? 0 : 350);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) close(); });
  addEventListener('hashchange', () => { const m = location.hash.match(/^#app-([a-z]+)$/); if (m && byId(m[1])) { if (!open || open.id !== m[1]) show(m[1]); } else if (open) close(); });
  const m = location.hash.match(/^#app-([a-z]+)$/); if (m && byId(m[1])) show(m[1]);
  return { show, close };
}
