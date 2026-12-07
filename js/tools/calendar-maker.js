/* Calendar maker: one month or a whole year, with common Canadian holidays, as a PDF or picture. */
import { $, status, safeName } from './kit.js';
import { canvasBlob, download } from './common.js';
import { sheet, savePdf } from './printable.js';
const MON = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en', { month: 'long' }));
const mo = $('#mo'); MON.forEach((m, i) => { const o = document.createElement('option'); o.value = i; o.textContent = m; mo.appendChild(o); });
const now = new Date(); $('#yr').value = now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mm = Math.floor((h + l - 7 * m + 114) / 31); return new Date(y, mm - 1, ((h + l - 7 * m + 114) % 31) + 1); }
const nth = (y, m, wd, n) => { const d = new Date(y, m, 1); const off = (wd - d.getDay() + 7) % 7; return new Date(y, m, 1 + off + (n - 1) * 7); };
function holidays(y) {
  const H = new Map(), add = (d, n) => H.set(d.getMonth() + '-' + d.getDate(), n), e = easter(y);
  add(new Date(y, 0, 1), 'New Year’s Day'); add(nth(y, 1, 1, 3), 'Family Day*'); add(new Date(e.getTime() - 2 * 864e5), 'Good Friday'); add(new Date(e.getTime() + 864e5), 'Easter Monday*');
  const v = new Date(y, 4, 24); v.setDate(24 - ((v.getDay() + 6) % 7)); add(v, 'Victoria Day'); add(new Date(y, 6, 1), 'Canada Day'); add(nth(y, 7, 1, 1), 'Civic Holiday*');
  add(nth(y, 8, 1, 1), 'Labour Day'); add(new Date(y, 8, 30), 'Truth and Reconciliation*'); add(nth(y, 9, 1, 2), 'Thanksgiving'); add(new Date(y, 10, 11), 'Remembrance Day*');
  add(new Date(y, 11, 25), 'Christmas Day'); add(new Date(y, 11, 26), 'Boxing Day*'); return H;
}
const INK = '#0b1b24', TEAL = '#0f7f86', SOFT = '#e7f5f3', GREY = '#8a97a3';
function month(c, x, y, w, h, Y, M, ws, H, big) {
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], full = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const head = big ? h * 0.06 : h * 0.16, dayRow = big ? h * 0.04 : h * 0.1, gh = h - head - dayRow, cw = w / 7, rh = gh / 6;
  c.fillStyle = TEAL; c.font = `600 ${head * 0.62}px Inter, system-ui, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(MON[M] + (big ? ' ' + Y : ''), x, y + head * 0.45);
  c.fillStyle = GREY; c.font = `500 ${dayRow * 0.5}px Inter, system-ui, sans-serif`; c.textAlign = big ? 'left' : 'center';
  for (let i = 0; i < 7; i++) { const d = (i + ws) % 7; c.fillText(big ? full[d] : days[d], big ? x + i * cw + cw * 0.06 : x + i * cw + cw / 2, y + head + dayRow / 2); }
  const first = (new Date(Y, M, 1).getDay() - ws + 7) % 7, n = new Date(Y, M + 1, 0).getDate();
  c.strokeStyle = '#d5dde3'; c.lineWidth = big ? 2 : 1;
  for (let d = 1; d <= n; d++) {
    const k = first + d - 1, cx = x + (k % 7) * cw, cy = y + head + dayRow + Math.floor(k / 7) * rh, hol = H && H.get(M + '-' + d), wk = new Date(Y, M, d).getDay();
    if (big) { if (hol) { c.fillStyle = SOFT; c.fillRect(cx, cy, cw, rh); } c.strokeRect(cx, cy, cw, rh); }
    else if (hol) { c.fillStyle = SOFT; c.beginPath(); c.arc(cx + cw / 2, cy + rh / 2, Math.min(cw, rh) * 0.42, 0, 7); c.fill(); }
    c.fillStyle = hol ? TEAL : (wk === 0 || wk === 6) ? '#55636f' : INK; c.font = `${hol ? 700 : 500} ${big ? rh * 0.2 : rh * 0.48}px Inter, system-ui, sans-serif`;
    c.textAlign = big ? 'left' : 'center'; c.textBaseline = big ? 'top' : 'middle'; c.fillText(String(d), big ? cx + cw * 0.07 : cx + cw / 2, big ? cy + rh * 0.08 : cy + rh / 2);
    if (big && hol) { c.font = `500 ${Math.min(rh * 0.12, cw * 0.1)}px Inter, system-ui, sans-serif`; c.fillStyle = TEAL; c.textBaseline = 'bottom'; let t = hol; while (c.measureText(t).width > cw * 0.9 && t.length > 4) t = t.slice(0, -2) + '…'; c.fillText(t, cx + cw * 0.07, cy + rh * 0.94); }
  }
}
const cv = $('#cv'); let last = null;
function draw() {
  const Y = Math.max(1, Math.min(2200, Math.round(+$('#yr').value) || now.getFullYear())), m = mo.value, ws = +$('#ws').value, H = $('#hol').checked ? holidays(Y) : null, title = $('#title').value.trim().slice(0, 60);
  const whole = m === 'all', s = sheet(cv, $('#paper').value, !whole), { c, W, H: Hh, u } = s, pad = 36 * u;
  c.textBaseline = 'middle';
  let top = pad;
  if (whole || title) { c.fillStyle = INK; c.font = `300 ${30 * u}px Inter, system-ui, sans-serif`; c.textAlign = 'left'; c.fillText(title || String(Y), pad, top + 16 * u); if (title && whole) { c.textAlign = 'right'; c.fillStyle = TEAL; c.fillText(String(Y), W - pad, top + 16 * u); } top += 46 * u; }
  if (whole) { const cols = 3, rows = 4, gx = 18 * u, gy = 14 * u, w = (W - 2 * pad - gx * (cols - 1)) / cols, h = (Hh - top - pad - 16 * u - gy * (rows - 1)) / rows; for (let i = 0; i < 12; i++) month(c, pad + (i % cols) * (w + gx), top + Math.floor(i / cols) * (h + gy), w, h, Y, i, ws, H, false); }
  else month(c, pad, top, W - 2 * pad, Hh - top - pad - 16 * u, Y, +m, ws, H, true);
  if (H) { c.fillStyle = GREY; c.font = `400 ${8 * u}px Inter, system-ui, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('Holidays: national and common ones. * Not a holiday in every province.', pad, Hh - pad * 0.55); }
  last = { s, name: safeName((title ? title + ' ' : '') + (whole ? Y : MON[m] + ' ' + Y), 'calendar') };
}
['#yr', '#mo', '#ws', '#paper', '#title', '#hol'].forEach(x => $(x).addEventListener('input', draw));
$('#go').addEventListener('click', async () => { status('Making the PDF…'); await savePdf(cv, last.s.pt, last.name + '.pdf', last.name); status(''); });
$('#png').addEventListener('click', async () => download(await canvasBlob(cv, 'image/png'), last.name + '.png'));
(document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
