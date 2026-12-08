/* Take-home pay for one employee in ten countries, with only the basic allowances and credits. The maths only, not advice.
   Rates (checked December 2026):
   Canada 2026: CRA T4127 Payroll Deductions Formulas, 122nd edition (January 2026).
   US 2026: IRS inflation adjustments for tax year 2026; Social Security wage base $184,500 (SSA).
   UK 2026/27: HMRC rates via Deloitte UK tax tables 2026/27; Scotland: gov.scot Scottish Income Tax 2026 to 2027.
   Australia 2026-27: ATO (16% rate becomes 15% from 1 July 2026); Medicare levy 2%; LITO.
   New Zealand 2026/27: IRD rates (unchanged), ACC earners' levy 1.75% to $156,641, IETC.
   Ireland 2026: Budget 2026 (USC 2% band to €28,700); PRSI 4.2%, 4.35% from 1 October 2026.
   India FY 2026-27: new regime slabs, ₹75,000 standard deduction, section 87A rebate to ₹12 lakh, 4% cess.
   South Korea 2026: income tax law rates; 4.75% national pension (cap ₩6.59M a month), 3.595% health, 13.14% long-term care, 0.9% employment insurance.
   Singapore YA2027: resident rates; CPF 20% (age 55 and below) on wages to $8,000 a month.
   UAE: no personal income tax. */
import { $, el, money, stats } from './kit.js';
import { num } from './common.js';

const B = (a, r) => ({ a, r });   // bracket starts and their rates
const tax = (b, x) => { let t = 0; for (let i = 0; i < b.a.length; i++) { const top = i + 1 < b.a.length ? b.a[i + 1] : Infinity; if (x > b.a[i]) t += (Math.min(x, top) - b.a[i]) * b.r[i]; } return t; };
const clamp0 = v => Math.max(0, v);

// ── Canada ──
const CA_FED = B([0, 58523, 117045, 181440, 258482], [.14, .205, .26, .29, .33]);
const CA_PROV = {
  AB: [B([0, 61200, 154259, 185111, 246813, 370220], [.08, .10, .12, .13, .14, .15]), 22769], BC: [B([0, 50363, 100728, 115648, 140430, 190405, 265545], [.056, .077, .105, .1229, .147, .168, .205]), 13216],
  MB: [B([0, 47000, 100000], [.108, .1275, .174]), 15780], NB: [B([0, 52333, 104666, 193861], [.094, .14, .16, .195]), 13664],
  NL: [B([0, 44678, 89354, 159528, 223340, 285319, 570638, 1141275], [.087, .145, .158, .178, .198, .208, .213, .218]), 13094], NS: [B([0, 30995, 61991, 97417, 157124], [.0879, .1495, .1667, .175, .21]), 11932],
  NT: [B([0, 53003, 106009, 172346], [.059, .086, .122, .1405]), 18198], NU: [B([0, 55801, 111602, 181439], [.04, .07, .09, .115]), 19659],
  ON: [B([0, 53891, 107785, 150000, 220000], [.0505, .0915, .1116, .1216, .1316]), 12989], PE: [B([0, 33928, 65820, 106890, 142520, 200000], [.095, .1347, .166, .1762, .19, .20]), 15000],
  SK: [B([0, 54532, 155805], [.105, .125, .145]), 20381], YT: [B([0, 58523, 117045, 181440, 500000], [.064, .09, .109, .128, .15]), null],
};
const QC_B = B([0, 54345, 108680, 132245], [.14, .19, .24, .2575]);
const caBPA = inc => inc <= 181440 ? 16452 : inc >= 258482 ? 14829 : 16452 - (inc - 181440) / (258482 - 181440) * 1623;
function canada(inc, o) {
  const p = o.reg, qc = p === 'QC', pens = clamp0(Math.min(inc, 74600) - 3500), cpp1 = pens * (qc ? .063 : .0595), cpp2 = clamp0(Math.min(inc, 85000) - 74600) * .04;
  const base = pens * (qc ? .053 : .0495), enh = cpp1 - base + cpp2, ei = Math.min(inc, 68900) * (qc ? .013 : .0163), qpip = qc ? Math.min(inc, 103000) * .0043 : 0, taxable = inc - enh;
  let fed = clamp0(tax(CA_FED, taxable) - .14 * (caBPA(taxable) + Math.min(1501, inc) + base + ei + qpip)); if (qc) fed *= 1 - .165;
  const rows = [['Federal income tax', fed]];
  // Quebec 2026 (Revenu Québec): 14/19/24/25.75 %, basic personal amount 18,952 at 14 %, deduction for workers (6 %, up to 1,450); enhanced QPP is deductible
  if (qc) rows.push(['Quebec income tax', clamp0(tax(QC_B, clamp0(taxable - Math.min(1450, inc * .06))) - .14 * 18952)]);
  else { const [b, bpa] = CA_PROV[p]; let pr = clamp0(tax(b, taxable) - b.r[0] * ((bpa ?? caBPA(taxable)) + base + ei));
    if (p === 'ON') { pr += clamp0(pr - 5818) * .2 + clamp0(pr - 7446) * .36; const t = taxable; pr += t <= 20000 ? 0 : t <= 36000 ? Math.min(300, (t - 20000) * .06) : t <= 48000 ? Math.min(450, 300 + (t - 36000) * .06) : t <= 72000 ? Math.min(600, 450 + (t - 48000) * .25) : t <= 200000 ? Math.min(750, 600 + (t - 72000) * .25) : Math.min(900, 750 + (t - 200000) * .25); }
    rows.push(['Provincial income tax' + (p === 'ON' ? ' and health premium' : ''), pr]); }
  rows.push([qc ? 'QPP' : 'CPP', cpp1 + cpp2], ['EI', ei]); if (qc) rows.push(['QPIP', qpip]);
  return { rows, note: qc ? 'Quebec income tax is worked out with the basic personal amount and the deduction for workers only; other Quebec credits can lower it.' : '' };
}
// ── United States (federal + FICA; state as a rough %) ──
const US = { s: [B([0, 12400, 50400, 105700, 201775, 256225, 640600], [.10, .12, .22, .24, .32, .35, .37]), 16100, 200000], m: [B([0, 24800, 100800, 211400, 403550, 512450, 768700], [.10, .12, .22, .24, .32, .35, .37]), 32200, 250000], h: [B([0, 17700, 67450, 105700, 201750, 256200, 640600], [.10, .12, .22, .24, .32, .35, .37]), 24150, 200000] };
function usa(inc, o) {
  const [b, sd, addl] = US[o.fs] || US.s, fed = tax(b, clamp0(inc - sd)), ss = Math.min(inc, 184500) * .062, med = inc * .0145 + clamp0(inc - addl) * .009, st = inc * Math.min(20, Math.max(0, o.st || 0)) / 100;
  const rows = [['Federal income tax', fed], ['Social Security', ss], ['Medicare', med]]; if (st) rows.push(['State and local tax (your %)', st]);
  return { rows, note: 'State income tax is a rough % you choose: 0 in states like Texas, Florida and Washington, often 3–6% elsewhere.' };
}
// ── United Kingdom ──
function uk(inc, o) {
  const pa = clamp0(12570 - clamp0(inc - 100000) / 2), sc = o.reg === 'SC'; let it;
  if (sc) it = tax(B([0, 3967, 16956, 31092, 62430, 112570], [.19, .20, .21, .42, .45, .48]), clamp0(inc - pa));   // gov.scot 2026-27 bands above the allowance
  else { const t = clamp0(inc - pa); it = Math.min(t, 37700) * .2 + clamp0(Math.min(t, 125140 - pa) - 37700) * .4 + clamp0(inc - 125140) * .45; }
  const ni = clamp0(Math.min(inc, 50270) - 12570) * .08 + clamp0(inc - 50270) * .02;
  return { rows: [['Income Tax' + (sc ? ' (Scottish rates)' : ''), it], ['National Insurance', ni]], note: 'Student loan and pension payments aren’t included.' };
}
// ── Australia (2026-27) ──
function aus(inc) {
  let it = tax(B([0, 18200, 45000, 135000, 190000], [0, .15, .30, .37, .45]), inc);
  const lito = inc <= 37500 ? 700 : inc <= 45000 ? 700 - (inc - 37500) * .05 : inc <= 66667 ? 325 - (inc - 45000) * .015 : 0; it = clamp0(it - lito);
  const ml = inc <= 27222 ? 0 : Math.min(inc * .02, (inc - 27222) * .1);
  return { rows: [['Income tax', it], ['Medicare levy', ml]], note: 'Super is paid by your employer on top of your pay, so it isn’t taken out here.' };
}
// ── New Zealand ──
function nz(inc, o) {
  let it = tax(B([0, 15600, 53500, 78100, 180000], [.105, .175, .30, .33, .39]), inc);
  const ietc = inc >= 24000 && inc <= 66000 ? 520 : inc > 66000 && inc < 70000 ? clamp0(520 - (inc - 66000) * .13) : 0; it = clamp0(it - ietc);
  const acc = Math.min(inc, 156641) * .0175, ks = o.ks ? inc * o.ks / 100 : 0;
  const rows = [['Income tax (PAYE)', it], ['ACC earners’ levy', acc]]; if (ks) rows.push(['KiwiSaver ' + o.ks + '%', ks]);
  return { rows, note: ietc ? 'Includes the independent earner tax credit.' : '' };
}
// ── Ireland (2026, single) ──
function ie(inc) {
  const it = clamp0(Math.min(inc, 44000) * .2 + clamp0(inc - 44000) * .4 - 4000);
  const usc = inc <= 13000 ? 0 : tax(B([0, 12012, 28700, 70044], [.005, .02, .03, .08]), inc), prsi = inc / 52 <= 352 ? 0 : inc * (.042 * .75 + .0435 * .25);
  return { rows: [['Income tax', it], ['USC', usc], ['PRSI', prsi]], note: 'For a single person with the personal and employee tax credits. PRSI is 4.2%, rising to 4.35% from 1 October 2026.' };
}
// ── India (new regime) ──
function india(inc) {
  const ti = clamp0(inc - 75000); let t = tax(B([0, 400000, 800000, 1200000, 1600000, 2000000, 2400000], [0, .05, .10, .15, .20, .25, .30]), ti);
  if (ti <= 1200000) t = 0; else t = Math.min(t, ti - 1200000);   // section 87A rebate, then marginal relief just above ₹12 lakh
  const sur = ti > 20000000 ? .25 : ti > 10000000 ? .15 : ti > 5000000 ? .10 : 0; t *= 1 + sur; const cess = t * .04;
  return { rows: [['Income tax' + (sur ? ' with surcharge' : ''), t], ['Health and education cess', cess]], note: 'New tax regime with the ₹75,000 standard deduction. Provident fund (EPF) depends on your basic pay and isn’t included.' };
}
// ── South Korea ──
function korea(inc) {
  const mo = inc / 12, np = Math.min(Math.max(mo, 410000), 6590000) * .0475 * 12, hi = inc * .03595, ltc = hi * .1314, ui = inc * .009;
  const ded = inc <= 5e6 ? inc * .7 : inc <= 15e6 ? 3.5e6 + (inc - 5e6) * .4 : inc <= 45e6 ? 7.5e6 + (inc - 15e6) * .15 : inc <= 1e8 ? 12e6 + (inc - 45e6) * .05 : Math.min(2e7, 14.75e6 + (inc - 1e8) * .02);
  const base = clamp0(inc - ded - 1.5e6 - np - hi - ltc - ui);
  let t = tax(B([0, 14e6, 50e6, 88e6, 150e6, 300e6, 500e6, 1e9], [.06, .15, .24, .35, .38, .40, .42, .45]), base);
  const cap = inc <= 33e6 ? 740000 : inc <= 70e6 ? Math.max(660000, 740000 - (inc - 33e6) * .008) : inc <= 120e6 ? Math.max(500000, 660000 - (inc - 70e6) * .5) : Math.max(200000, 500000 - (inc - 120e6) * .5);
  t = clamp0(t - Math.min(cap, t <= 1.3e6 ? t * .55 : 715000 + (t - 1.3e6) * .3)); const local = t * .1;
  return { rows: [['Income tax (소득세)', t], ['Local income tax (지방소득세)', local], ['National pension (국민연금)', np], ['Health insurance (건강보험)', hi], ['Long-term care (장기요양)', ltc], ['Employment insurance (고용보험)', ui]], note: 'For one person with no dependants, using the basic deductions and credits.' };
}
// ── Singapore (resident) ──
function sg(inc, o) {
  const cpf = o.cpf === false ? 0 : Math.min(inc, 96000) * .2, ci = clamp0(inc - cpf - 1000);
  const it = tax(B([0, 20000, 30000, 40000, 80000, 120000, 160000, 200000, 240000, 280000, 320000, 500000, 1000000], [0, .02, .035, .07, .115, .15, .18, .19, .195, .20, .22, .23, .24]), ci);
  const rows = [['Income tax', it]]; if (cpf) rows.push(['CPF (20%)', cpf]);
  return { rows, note: 'For a tax resident aged 55 or under. CPF applies to Singapore citizens and permanent residents. Bonuses and other reliefs aren’t included.' };
}
function uae(inc, o) { const p = o.nat ? inc * .11 : 0; return { rows: p ? [['Pension (GPSSA, 11%)', p]] : [], note: 'The UAE has no personal income tax. UAE nationals usually pay a pension share (often 11%); others usually have nothing taken off.' }; }

const C = {
  CA: { cur: 'CAD', f: canada, hrs: 37.5, reg: [['ON', 'Ontario'], ['BC', 'British Columbia'], ['AB', 'Alberta'], ['QC', 'Quebec'], ['MB', 'Manitoba'], ['SK', 'Saskatchewan'], ['NS', 'Nova Scotia'], ['NB', 'New Brunswick'], ['NL', 'Newfoundland and Labrador'], ['PE', 'Prince Edward Island'], ['YT', 'Yukon'], ['NT', 'Northwest Territories'], ['NU', 'Nunavut']], regLabel: 'Province', year: '2026' },
  US: { cur: 'USD', f: usa, hrs: 40, fs: true, st: true, year: '2026' },
  GB: { cur: 'GBP', f: uk, hrs: 37.5, reg: [['EN', 'England, Wales or N. Ireland'], ['SC', 'Scotland']], regLabel: 'Where you live', year: '2026/27' },
  AU: { cur: 'AUD', f: aus, hrs: 38, year: '2026–27' },
  NZ: { cur: 'NZD', f: nz, hrs: 40, ks: true, year: '2026/27' },
  IE: { cur: 'EUR', f: ie, hrs: 39, year: '2026' },
  IN: { cur: 'INR', f: india, hrs: 48, year: 'FY 2026–27' },
  KR: { cur: 'KRW', f: korea, hrs: 40, year: '2026', dp: 0 },
  SG: { cur: 'SGD', f: sg, hrs: 44, cpf: true, year: 'YA 2027' },
  AE: { cur: 'AED', f: uae, hrs: 40, nat: true, year: '2026' },
};
const DEF = { CA: 60000, US: 60000, GB: 35000, AU: 80000, NZ: 65000, IE: 45000, IN: 1200000, KR: 45000000, SG: 72000, AE: 180000 };

function field(label, node) { const l = el('label', 'f', $('#more'), label); l.appendChild(node); node.addEventListener('input', calc); return node; }
function sel(id, opts) { const s = document.createElement('select'); s.id = id; opts.forEach(([v, t]) => { const o = el('option', '', s, t); o.value = v; }); return s; }
function numIn(id, v, max) { const i = document.createElement('input'); Object.assign(i, { id, type: 'number', inputMode: 'decimal', value: v, min: 0, max, step: 'any' }); return i; }
function setup() {
  const c = C[$('#cty').value], m = $('#more'); m.textContent = '';
  if (c.reg) field(c.regLabel, sel('reg', c.reg));
  if (c.fs) field('Filing as', sel('fs', [['s', 'Single'], ['m', 'Married, filing jointly'], ['h', 'Head of household']]));
  if (c.st) field('State tax % (rough)', numIn('st', '0', 15));
  if (c.ks) field('KiwiSaver', sel('ks', [['0', 'Not in KiwiSaver'], ['3', '3%'], ['4', '4%'], ['6', '6%'], ['8', '8%'], ['10', '10%']]));
  if (c.cpf) field('CPF', sel('cpf', [['y', 'Citizen or PR (pays CPF)'], ['n', 'Foreigner (no CPF)']]));
  if (c.nat) field('Citizenship', sel('nat', [['n', 'Expat'], ['y', 'UAE national']]));
  m.hidden = !m.children.length; $('#hrs').value = c.hrs; $('#amt').value = DEF[$('#cty').value]; calc();
}
function calc() {
  const k = $('#cty').value, c = C[k], amt = Math.min(1e10, num($('#amt').value)), per = $('#per').value, hrs = num($('#hrs').value) || c.hrs, out = $('#out'); out.textContent = '';
  const inc = { y: 1, m: 12, b: 26, w: 52, h: hrs * 52 }[per] * amt;
  if (!(inc > 0)) { el('p', 'note', out, 'Type your pay.'); return; }
  const o = { reg: $('#reg')?.value, fs: $('#fs')?.value, st: num($('#st')?.value), ks: +($('#ks')?.value || 0), cpf: $('#cpf') ? $('#cpf').value === 'y' : true, nat: $('#nat')?.value === 'y' };
  const r = c.f(inc, o), ded = r.rows.reduce((s, x) => s + x[1], 0), net = inc - ded, m = v => money(v, c.cur, c.dp);
  stats(out, [['Take-home a year', m(net)], ['A month', m(net / 12)], ['Every 2 weeks', m(net / 26)], ['A week', m(net / 52)]]);
  const t = el('table', 'tbl', el('div', 'tscroll', out)), tb = el('tbody', '', t);
  [['Gross pay', inc]].concat(r.rows.map(([a, v]) => [a, -v])).concat([['Take-home', net]]).forEach(([a, v], i, all) => { const tr = el('tr', i === all.length - 1 ? 'tot' : '', tb); el('td', '', tr, a); el('td', '', tr, m(v)); });
  el('p', 'note', out, 'About ' + (ded / inc * 100).toFixed(1) + '% of your pay goes to tax and deductions.' + (r.note ? ' ' + r.note : ''));
  $('#basis').textContent = 'Using ' + c.year + ' rates.';
}
$('#cty').addEventListener('input', setup); ['#amt', '#per', '#hrs'].forEach(s => $(s).addEventListener('input', calc));
// Start with the visitor's own country when the browser's language says it (a fixed list, nothing else is used)
const guess = (navigator.language || '').split('-')[1]; if (guess && C[guess.toUpperCase()]) $('#cty').value = guess.toUpperCase();
setup();
