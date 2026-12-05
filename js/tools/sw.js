/* Offline helper for Drakiverse Tools. It keeps copies of the site's own tool pages, scripts and styles so the tools
   open without internet. It never sees or stores the files a visitor opens: those never leave the page.
   Only GET requests to this site's tool files are handled; everything else goes to the network as normal. */
const V = 'drakiverse-tools-v1';
const CORE = ['/tools/', '/ko/tools/', '/css/tools.css', '/js/tools/common.js', '/js/tools/hub.js', '/js/tools/pwa.js', '/img/mark-small.svg', '/img/favicon.svg', '/tools/manifest.webmanifest'];
const MINE = /^\/(tools\/|ko\/tools\/|js\/tools\/|js\/lib\/|css\/tools\.css|fonts\/|img\/(mark|favicon|tools-icon)|(drakio|lastly|renvo|folderoo|quadpace|pluqo)\/icon\.png)/;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('drakiverse-tools-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const keep = (req, res) => { if (res && res.ok && res.type === 'basic') { const c = res.clone(); caches.open(V).then(x => x.put(req, c)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin || !MINE.test(u.pathname)) return;
  if (u.pathname.startsWith('/js/lib/')) {   // big libraries rarely change: use the saved copy first
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => keep(r, res)))); return;
  }
  // everything else: the newest copy when online, the saved copy when offline
  e.respondWith(fetch(r).then(res => keep(r, res)).catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || (r.mode === 'navigate' ? caches.match(u.pathname.startsWith('/ko/') ? '/ko/tools/' : '/tools/') : Response.error()))));
});
self.addEventListener('message', e => {
  if (e.data !== 'cacheAll' || e.origin !== location.origin) return;
  e.waitUntil(fetch('/tools/offline.json').then(r => r.json()).then(list => caches.open(V).then(c =>
    Promise.all(list.filter(p => typeof p === 'string' && MINE.test(p)).map(p => c.match(p).then(hit => hit || c.add(p).catch(() => {})))))).catch(() => {}));
});
