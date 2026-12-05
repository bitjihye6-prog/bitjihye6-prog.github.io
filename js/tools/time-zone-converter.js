/* Time zone converter: one time, shown in as many places as you like. Uses the browser's own time zone data. Nothing is saved. */
import { $, el } from './common.js';
const here = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
let zones = [];
try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { zones = ['UTC', 'America/Toronto', 'America/Vancouver', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Africa/Lagos', 'Asia/Kolkata', 'Asia/Seoul', 'Asia/Tokyo', 'Australia/Sydney']; }
if (!zones.includes(here)) zones.unshift(here); if (!zones.includes('UTC')) zones.push('UTC');
const label = z => z.replace(/_/g, ' ').replace(/^.*\//, '') + ' · ' + z.split('/')[0].replace('America', 'Americas');
const fill = sel => zones.forEach(z => { const o = el('option', '', sel, label(z)); o.value = z; });
fill($('#from')); fill($('#add')); $('#from').value = here;
let list = [...new Set([here, 'America/Vancouver', 'Europe/London', 'Africa/Lagos', 'Asia/Kolkata', 'Asia/Seoul', 'Australia/Sydney'])].filter(z => zones.includes(z));
const two = n => String(n).padStart(2, '0'), now = new Date();
$('#date').value = now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate()); $('#time').value = two(now.getHours()) + ':' + two(now.getMinutes());
// minutes a zone is ahead of UTC at a given moment
function offset(ms, tz) { const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(ms)).forEach(x => { p[x.type] = +x.value; });
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000; }
// the moment when the clock in tz shows this date and time
function moment(y, mo, d, h, mi, tz) { const wall = Date.UTC(y, mo - 1, d, h, mi); let t = wall - offset(wall, tz) * 60000; t = wall - offset(t, tz) * 60000; return t; }
const fmtOff = m => 'UTC' + (m >= 0 ? '+' : '−') + Math.floor(Math.abs(m) / 60) + (Math.abs(m) % 60 ? ':' + two(Math.abs(m) % 60) : '');
function draw() {
  const [y, mo, d] = $('#date').value.split('-').map(Number), [h, mi] = ($('#time').value || '0:0').split(':').map(Number), from = $('#from').value;
  const box = $('#zones'); box.textContent = ''; if (!y) return;
  const t = moment(y, mo, d, h, mi, from), base = offset(t, from);
  list.forEach((z, i) => {
    const off = offset(t, z), row = el('div', 'zone', box), a = el('div', '', row);
    el('b', '', a, new Intl.DateTimeFormat(undefined, { timeZone: z, hour: 'numeric', minute: '2-digit' }).format(t));
    el('span', '', a, ' ' + new Intl.DateTimeFormat(undefined, { timeZone: z, weekday: 'short', month: 'short', day: 'numeric' }).format(t));
    const dh = (off - base) / 60; el('span', '', row, label(z) + ' · ' + fmtOff(off) + (z === from ? '' : ' · ' + (dh >= 0 ? '+' : '') + dh + ' h'));
    const x = el('button', 'btn ghost sm', row, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + z); x.addEventListener('click', () => { list.splice(i, 1); draw(); });
  });
}
['#date', '#time', '#from'].forEach(s => $(s).addEventListener('input', draw));
$('#addbtn').addEventListener('click', () => { const z = $('#add').value; if (z && !list.includes(z) && list.length < 20) { list.push(z); draw(); } });
$('#nowbtn').addEventListener('click', () => { const n = new Date(); $('#from').value = here; $('#date').value = n.getFullYear() + '-' + two(n.getMonth() + 1) + '-' + two(n.getDate()); $('#time').value = two(n.getHours()) + ':' + two(n.getMinutes()); draw(); });
draw();
