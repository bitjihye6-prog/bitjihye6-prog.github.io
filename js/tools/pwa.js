/* "Add to home screen": registers the offline helper (sw.js) and shows the install button where the browser offers it.
   The offline helper keeps copies of this site's own tool files only; nothing a visitor opens is ever stored. */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('/js/tools/sw.js', { scope: '/' }).catch(() => {});
}
let ask = null;
const btn = document.getElementById('install');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (btn) btn.classList.add('on'); });
if (btn) btn.addEventListener('click', async () => { if (!ask) return; ask.prompt(); try { await ask.userChoice; } catch (e) {} ask = null; btn.classList.remove('on'); });
// once installed, save every tool for offline use
const saveAll = () => navigator.serviceWorker && navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage('cacheAll')).catch(() => {});
addEventListener('appinstalled', saveAll);
if (matchMedia('(display-mode: standalone)').matches) saveAll();
