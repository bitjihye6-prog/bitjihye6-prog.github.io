/* Timer, stopwatch and countdown. Times come from the device clock, so they stay right even if the tab sleeps. Nothing is saved. */
import { $, el } from './common.js';
const two = n => String(n).padStart(2, '0');
const fmt = (ms, tenths) => { ms = Math.max(0, ms); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return (h ? h + ':' + two(m) : two(m)) + ':' + two(s) + (tenths ? '.' + Math.floor(ms / 100) % 10 : ''); };
// tabs
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b));
  document.querySelectorAll('.tabp').forEach(p => { p.hidden = p.id !== b.dataset.tab; });
}));
// keep the screen awake while something runs (where the browser allows it)
let lock = null; const awake = async on => { try { if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; } };
// a short chime made in the browser (no sound file)
let ac = null; function chime() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  [0, 0.35, 0.7].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [880, 988, 1175][i]; o.connect(g); g.connect(ac.destination);
    g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.3, ac.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.3); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.32); });
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {} }

// ── timer ──
let tEnd = 0, tLeft = 0, tRun = false; const tShow = $('#tclock'), title = document.title;
const read = () => ((+$('#th').value || 0) * 3600 + (+$('#tm').value || 0) * 60 + (+$('#ts').value || 0)) * 1000;
const tPaint = () => { tShow.textContent = fmt(tRun ? tEnd - Date.now() : (tLeft || read())); };
['#th', '#tm', '#ts'].forEach(s => $(s).addEventListener('input', () => { if (!tRun) { tLeft = 0; tPaint(); } }));
document.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => { $('#th').value = 0; $('#tm').value = b.dataset.min; $('#ts').value = 0; tRun = false; tLeft = 0; $('#tgo').textContent = 'Start'; tPaint(); }));
$('#tgo').addEventListener('click', () => {
  if (ac && ac.state === 'suspended') ac.resume();
  if (tRun) { tLeft = tEnd - Date.now(); tRun = false; $('#tgo').textContent = 'Resume'; awake(false); document.title = title; }
  else { const ms = tLeft || read(); if (ms <= 0) return; tEnd = Date.now() + ms; tRun = true; $('#tgo').textContent = 'Pause'; awake(true); if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } }
});
$('#treset').addEventListener('click', () => { tRun = false; tLeft = 0; $('#tgo').textContent = 'Start'; tShow.classList.remove('done'); document.title = title; awake(false); tPaint(); });

// ── stopwatch ──
let sStart = 0, sAcc = 0, sRun = false, laps = [];
const sNow = () => sAcc + (sRun ? Date.now() - sStart : 0);
$('#sgo').addEventListener('click', () => { if (sRun) { sAcc += Date.now() - sStart; sRun = false; $('#sgo').textContent = 'Resume'; awake(false); } else { sStart = Date.now(); sRun = true; $('#sgo').textContent = 'Stop'; awake(true); } });
$('#slap').addEventListener('click', () => { if (!sRun && !sAcc) return; const t = sNow(), prev = laps.length ? laps[laps.length - 1] : 0; laps.push(t);
  const li = el('li', '', null); el('span', 's', li, 'Lap ' + laps.length); el('span', 'n', li, fmt(t - prev, true)); el('span', 's', li, fmt(t, true)); $('#laps').prepend(li); });
$('#sreset').addEventListener('click', () => { sRun = false; sAcc = 0; laps = []; $('#laps').textContent = ''; $('#sgo').textContent = 'Start'; awake(false); });

// ── countdown to a date ──
const cd = $('#cdate'), d0 = new Date(Date.now() + 7 * 864e5); cd.value = d0.getFullYear() + '-' + two(d0.getMonth() + 1) + '-' + two(d0.getDate()) + 'T09:00';
function cdPaint() {
  const t = new Date(cd.value).getTime(); if (!Number.isFinite(t)) { $('#cclock').textContent = '—'; return; }
  let ms = t - Date.now(), past = ms < 0; ms = Math.abs(ms);
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60;
  $('#cclock').textContent = (d ? d + 'd ' : '') + two(h) + ':' + two(m) + ':' + two(s);
  $('#cnote').textContent = past ? 'That time has passed. This is how long ago it was.' : (d >= 1 ? d + ' day' + (d === 1 ? '' : 's') + ' to go (' + Math.ceil(ms / 864e5) + ' sleeps).' : 'Less than a day to go.');
}

// one loop draws all three
(function tick() {
  if (tRun) { const left = tEnd - Date.now(); if (left <= 0) { tRun = false; tLeft = 0; $('#tgo').textContent = 'Start'; tShow.textContent = '00:00'; tShow.classList.add('done'); document.title = '⏰ Time’s up'; chime(); awake(false); } else { tShow.textContent = fmt(left + 999); document.title = fmt(left + 999) + ' · Timer'; } }
  $('#sclock').textContent = fmt(sNow(), true); if (!$('#count').hidden) cdPaint();
  requestAnimationFrame(tick);
})();
tPaint();
