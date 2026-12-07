/* Take-home pay estimate for Canada, 2026: federal and provincial income tax with only the basic credits, plus CPP (or QPP) and EI.
   Rates from the CRA's T4127 Payroll Deductions Formulas (122nd edition, January 2026). A rough estimate, not tax advice. */
import { $, el, live, money, stats } from './kit.js';
import { num } from './common.js';
const B = (a, r) => ({ a, r });   // bracket starts and rates
const FED = B([0, 58523, 117045, 181440, 258482], [.14, .205, .26, .29, .33]);
const PROV = {
  AB: [B([0, 61200, 154259, 185111, 246813, 370220], [.08, .10, .12, .13, .14, .15]), 22769],
  BC: [B([0, 50363, 100728, 115648, 140430, 190405, 265545], [.056, .077, .105, .1229, .147, .168, .205]), 13216],
  MB: [B([0, 47000, 100000], [.108, .1275, .174]), 15780],
  NB: [B([0, 52333, 104666, 193861], [.094, .14, .16, .195]), 13664],
  NL: [B([0, 44678, 89354, 159528, 223340, 285319, 570638, 1141275], [.087, .145, .158, .178, .198, .208, .213, .218]), 13094],
  NS: [B([0, 30995, 61991, 97417, 157124], [.0879, .1495, .1667, .175, .21]), 11932],
  NT: [B([0, 53003, 106009, 172346], [.059, .086, .122, .1405]), 18198],
  NU: [B([0, 55801, 111602, 181439], [.04, .07, .09, .115]), 19659],
  ON: [B([0, 53891, 107785, 150000, 220000], [.0505, .0915, .1116, .1216, .1316]), 12989],
  PE: [B([0, 33928, 65820, 106890, 142520, 200000], [.095, .1347, .166, .1762, .19, .20]), 15000],
  SK: [B([0, 54532, 155805], [.105, .125, .145]), 20381],
  YT: [B([0, 58523, 117045, 181440, 500000], [.064, .09, .109, .128, .15]), null],
};
const tax = (b, x) => { let t = 0; for (let i = 0; i < b.a.length; i++) { const top = i + 1 < b.a.length ? b.a[i + 1] : Infinity; if (x > b.a[i]) t += (Math.min(x, top) - b.a[i]) * b.r[i]; } return t; };
const fedBPA = inc => inc <= 181440 ? 16452 : inc >= 258482 ? 14829 : 16452 - (inc - 181440) / (258482 - 181440) * 1623;
function calc() {
  const amt = num($('#amt').value), per = $('#per').value, hrs = num($('#hrs').value) || 37.5, p = $('#prov').value, out = $('#out'); out.textContent = '';
  const inc = per === 'y' ? amt : per === 'h' ? amt * hrs * 52 : per === 'm' ? amt * 12 : amt * 26;
  if (!(inc > 0)) { el('p', 'note', out, 'Type your pay.'); return; }
  const qc = p === 'QC';
  // CPP or QPP, the enhanced part is a deduction and the base part a credit; EI (and QPIP in Quebec) are credits
  const pens = Math.max(0, Math.min(inc, 74600) - 3500), cpp1 = pens * (qc ? .063 : .0595), cpp2 = Math.max(0, Math.min(inc, 85000) - 74600) * .04;
  const base = pens * (qc ? .053 : .0495), enh = cpp1 - base + cpp2;
  const ei = Math.min(inc, 68900) * (qc ? .013 : .0163), qpip = qc ? Math.min(inc, 103000) * .0043 : 0;
  const taxable = inc - enh;
  let fed = tax(FED, taxable) - .14 * (fedBPA(taxable) + Math.min(1501, inc) + base + ei + qpip);
  fed = Math.max(0, fed); if (qc) fed *= 1 - .165;   // Quebec abatement
  let prov = 0, note = '';
  if (qc) note = 'Quebec income tax is filed with Revenu Québec and isn’t included here, so your real take-home pay will be lower.';
  else {
    const [b, bpa] = PROV[p], low = b.r[0];
    prov = tax(b, taxable) - low * ((bpa ?? fedBPA(taxable)) + base + ei);
    prov = Math.max(0, prov);
    if (p === 'ON') { const sur = Math.max(0, prov - 5818) * .2 + Math.max(0, prov - 7446) * .36; prov += sur;
      const t = taxable, ohp = t <= 20000 ? 0 : t <= 36000 ? Math.min(300, (t - 20000) * .06) : t <= 48000 ? Math.min(450, 300 + (t - 36000) * .06) : t <= 72000 ? Math.min(600, 450 + (t - 48000) * .25) : t <= 200000 ? Math.min(750, 600 + (t - 72000) * .25) : Math.min(900, 750 + (t - 200000) * .25); prov += ohp; }
  }
  const ded = fed + prov + cpp1 + cpp2 + ei + qpip, net = inc - ded;
  stats(out, [['Take-home a year', money(net)], ['A month', money(net / 12)], ['Every 2 weeks', money(net / 26)], ['A week', money(net / 52)]]);
  const t = el('table', 'tbl', el('div', 'tscroll', out)), tb = el('tbody', '', t);
  [['Gross pay', inc], ['Federal income tax', -fed], [qc ? 'Quebec income tax (not included)' : 'Provincial income tax' + (p === 'ON' ? ' and health premium' : ''), -prov], [qc ? 'QPP' : 'CPP', -(cpp1 + cpp2)], ['EI', -ei]].concat(qc ? [['QPIP', -qpip]] : []).concat([['Take-home', net]])
    .forEach(([k, v]) => { const tr = el('tr', '', tb); el('td', '', tr, k); el('td', '', tr, money(v)); });
  el('p', 'note', out, 'About ' + (ded / inc * 100).toFixed(1) + '% of your pay goes to tax, ' + (qc ? 'QPP' : 'CPP') + ' and EI.' + (note ? ' ' + note : ''));
}
live(calc);
