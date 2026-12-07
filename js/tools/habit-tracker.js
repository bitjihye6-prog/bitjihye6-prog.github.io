/* Habit tracker: a month of checkboxes for each habit, as a printable PDF. */
import { $, status, safeName } from './kit.js';
import { sheet, savePdf } from './printable.js';
const mo = $('#mo'); if (!mo.value) { const d = new Date(); d.setDate(1); if (new Date().getDate() > 20) d.setMonth(d.getMonth() + 1); mo.value = d.toISOString().slice(0, 7); }
if (!$('#habits').value) $('#habits').value = 'Drink 8 glasses of water\nWalk 30 minutes\nRead 10 pages\nNo phone in bed\nStretch';
const cv = $('#cv'); let last = null;
function draw() {
  const [Y, M] = mo.value.split('-').map(Number), n = new Date(Y, M, 0).getDate(), habits = $('#habits').value.split(/\n/).map(s => s.trim()).filter(Boolean).slice(0, 12);
  const s = sheet(cv, $('#paper').value, true), { c, W, H, u } = s, pad = 30 * u, name = new Date(Y, M - 1, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });
  c.fillStyle = '#0b1b24'; c.font = `300 ${26 * u}px Inter, system-ui, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('Habit tracker', pad, pad + 12 * u);
  c.textAlign = 'right'; c.fillStyle = '#0f7f86'; c.fillText(name, W - pad, pad + 12 * u);
  const top = pad + 44 * u, lw = Math.min(190 * u, (W - 2 * pad) * 0.28), cw = (W - 2 * pad - lw) / n, rows = Math.max(habits.length, 5), rh = Math.min(40 * u, (H - top - pad - 18 * u) / (rows + 1));
  c.font = `500 ${Math.min(10 * u, cw * 0.45)}px Inter, system-ui, sans-serif`; c.textAlign = 'center'; c.fillStyle = '#55636f';
  for (let d = 1; d <= n; d++) { const wd = new Date(Y, M - 1, d).getDay(); c.fillStyle = wd === 0 || wd === 6 ? '#0f7f86' : '#55636f'; c.fillText(String(d), pad + lw + (d - 0.5) * cw, top + rh / 2); }
  for (let r = 0; r < rows; r++) {
    const y = top + (r + 1) * rh; if (r % 2 === 0) { c.fillStyle = '#f2f8f7'; c.fillRect(pad, y, W - 2 * pad, rh); }
    c.fillStyle = '#0b1b24'; c.textAlign = 'left'; c.font = `500 ${Math.min(11 * u, rh * 0.36)}px Inter, system-ui, sans-serif`; let t = habits[r] || ''; while (t && c.measureText(t).width > lw - 12 * u) t = t.slice(0, -2) + '…'; c.fillText(t, pad + 8 * u, y + rh / 2);
    c.strokeStyle = '#9fb3bd'; c.lineWidth = 1.2 * u / 2; const b = Math.min(cw, rh) * 0.56;
    for (let d = 0; d < n; d++) { const x = pad + lw + (d + 0.5) * cw - b / 2; c.beginPath(); c.roundRect ? c.roundRect(x, y + (rh - b) / 2, b, b, b * 0.2) : c.rect(x, y + (rh - b) / 2, b, b); c.stroke(); }
  }
  c.fillStyle = '#8a97a3'; c.font = `400 ${8 * u}px Inter, system-ui, sans-serif`; c.textAlign = 'left'; c.fillText('Tick a box each day you do it. Don’t break the chain.', pad, H - pad * 0.6);
  last = { s, name: safeName('habit tracker ' + name, 'habit-tracker') };
}
['#mo', '#paper', '#habits'].forEach(x => $(x).addEventListener('input', draw));
$('#go').addEventListener('click', async () => { status('Making the PDF…'); await savePdf(cv, last.s.pt, last.name + '.pdf', 'Habit tracker'); status(''); });
(document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
