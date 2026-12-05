/* Unit converter. Factors are to a base unit per type; temperature has its own formulas. */
import { $, el } from './common.js';
const U = {
  Length: { m: ['metres', 1], km: ['kilometres', 1000], cm: ['centimetres', .01], mm: ['millimetres', .001], mi: ['miles', 1609.344], yd: ['yards', .9144], ft: ['feet', .3048], in: ['inches', .0254], nmi: ['nautical miles', 1852] },
  Weight: { kg: ['kilograms', 1], g: ['grams', .001], mg: ['milligrams', 1e-6], t: ['tonnes', 1000], lb: ['pounds', .45359237], oz: ['ounces', .028349523125], st: ['stone', 6.35029318] },
  Temperature: { c: ['°C'], f: ['°F'], k: ['kelvin'] },
  Volume: { l: ['litres', 1], ml: ['millilitres', .001], m3: ['cubic metres', 1000], gal: ['US gallons', 3.785411784], qt: ['US quarts', .946352946], cup: ['US cups', .2365882365], floz: ['US fl oz', .0295735295625], tbsp: ['tablespoons', .01478676478125], tsp: ['teaspoons', .00492892159375], ukgal: ['UK gallons', 4.54609] },
  Area: { m2: ['square metres', 1], km2: ['square km', 1e6], ha: ['hectares', 1e4], ac: ['acres', 4046.8564224], ft2: ['square feet', .09290304], mi2: ['square miles', 2589988.110336], in2: ['square inches', .00064516] },
  Speed: { kmh: ['km/h', 1 / 3.6], mph: ['mph', .44704], ms: ['m/s', 1], kn: ['knots', 1852 / 3600], pace: ['min per km', 'pace'] },
  Data: { b: ['bytes', 1], kb: ['KB', 1e3], mb: ['MB', 1e6], gb: ['GB', 1e9], tb: ['TB', 1e12], kib: ['KiB', 1024], mib: ['MiB', 1048576], gib: ['GiB', 1073741824] },
};
const toBase = (cat, u, v) => cat === 'Temperature' ? (u === 'c' ? v : u === 'f' ? (v - 32) * 5 / 9 : v - 273.15) : U[cat][u][1] === 'pace' ? (v > 0 ? 1000 / (v * 60) : NaN) : v * U[cat][u][1];
const fromBase = (cat, u, v) => cat === 'Temperature' ? (u === 'c' ? v : u === 'f' ? v * 9 / 5 + 32 : v + 273.15) : U[cat][u][1] === 'pace' ? (v > 0 ? 1000 / v / 60 : NaN) : v / U[cat][u][1];
const fmt = n => !Number.isFinite(n) ? '–' : Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-6 && n) ? n.toExponential(4) : (+n.toPrecision(8)).toLocaleString(undefined, { maximumFractionDigits: 8 });
const cat = $('#cat');
Object.keys(U).forEach(k => { const o = el('option', '', cat, k); o.value = k; });
function fill() {
  const c = cat.value, keys = Object.keys(U[c]);
  ['from', 'to'].forEach((id, i) => { const s = $('#' + id); s.textContent = ''; keys.forEach(k => { const o = el('option', '', s, U[c][k][0]); o.value = k; }); s.value = keys[Math.min(i, keys.length - 1)]; });
  run();
}
function run() {
  const c = cat.value, v = Number($('#v').value), base = toBase(c, $('#from').value, v);
  $('#out').textContent = fmt(fromBase(c, $('#to').value, base)) + ' ' + U[c][$('#to').value][0];
  const box = $('#all'); box.textContent = '';
  Object.keys(U[c]).forEach(k => { const d = el('div', '', box); el('b', '', d, fmt(fromBase(c, k, base))); el('span', '', d, U[c][k][0]); });
}
cat.addEventListener('change', fill); ['v', 'from', 'to'].forEach(id => $('#' + id).addEventListener('input', run)); fill();
