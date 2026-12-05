/* Resume word checker: finds the words a job ad repeats and shows which are already on your resume.
   It never adds anything: only use a missing word if it's true for you. Nothing is sent anywhere. */
import { $, el, status } from './common.js';
const STOP = new Set(('a about above across after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each either else ever every few for from further get gets got had has have having he her here hers him his how i if in into is it its itself just less let like made make makes many may me might more most much must my need needs new no nor not now of off on once one only or other our ours out over own per please plus put same shall she should so some such than that the their them then there these they this those through to too under until up upon us use used using very via was we well were what when where whether which while who whom whose why will with within without would yet you your yours ' +
  'ability able across activities additional applicant applicants apply area areas based benefit benefits best candidate candidates career company competitive day days demonstrated desired duties environment equal employer employment ensure etc excellent experience experienced familiarity following full good great help high hire hiring hours ideal include includes including individual job join key knowledge level looking minimum must opportunity opportunities part people per plus position preferred previous proven provide qualifications related required requirement requirements responsibilities responsible role salary skills strong successful support team teams time type understanding upon want work working world year years ' +
  'asset assets daily nice bonus fast paced dynamic passionate motivated detail oriented self starter ' +
  'canada canadian ontario toronto remote hybrid onsite site location week weekly month monthly annual annually hour hourly').split(/\s+/));
const norm = w => w.toLowerCase().replace(/[’']s$/, '').replace(/^[^a-z0-9+#.]+|[^a-z0-9+#]+$/g, '');
const IRREG = { built: 'build', wrote: 'write', written: 'write', led: 'lead', ran: 'run', taught: 'teach', made: 'make', brought: 'bring', analyses: 'analysis' };
const stem = w => { w = IRREG[w] || w; return w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '') : w; };
const words = t => (t.match(/[A-Za-z0-9][A-Za-z0-9+#.\-’']*/g) || []).map(norm).filter(Boolean);
function terms(ad) {
  const w = words(ad), count = new Map(), add = (k, n = 1) => count.set(k, (count.get(k) || 0) + n);
  w.forEach(x => { if (x.length > 1 && !STOP.has(x) && !/^\d+$/.test(x)) add(x); });
  for (let i = 0; i + 1 < w.length; i++) { const a = w[i], b = w[i + 1]; if (!STOP.has(a) && !STOP.has(b) && a.length > 1 && b.length > 1 && !/^\d+$/.test(a + b)) add(a + ' ' + b, 0.9); }
  // one entry per word family ("stakeholder" and "stakeholders"), shown in its most common form
  const fam = new Map();
  for (const [k, n] of count) { const key = k.split(' ').map(stem).join(' '), f = fam.get(key); if (!f) fam.set(key, { k, n, best: n }); else { f.n += n; if (n > f.best) { f.best = n; f.k = k; } } }
  count.clear(); fam.forEach(f => count.set(f.k, f.n));
  // keep two-word phrases that come up more than once; drop single words that only appear inside them
  const out = [...count].filter(([k, n]) => k.includes(' ') ? n >= 1.8 : true);
  const phrases = out.filter(([k]) => k.includes(' '));
  return out.filter(([k, n]) => k.includes(' ') || !phrases.some(([p, pn]) => p.split(' ').includes(k) && pn >= n * 0.9)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30);
}
$('#go').addEventListener('click', () => {
  const ad = $('#ad').value, cv = $('#cv').value;
  if (ad.trim().length < 80) return status('Paste the whole job ad first (at least a few lines).', true);
  if (cv.trim().length < 80) return status('Paste your resume text too.', true);
  status('');
  const have = new Set(words(cv).map(stem)), cvFlat = ' ' + words(cv).map(stem).join(' ') + ' ';
  const list = terms(ad), found = [], missing = [];
  list.forEach(([k]) => { const s = k.split(' ').map(stem); (s.length > 1 ? cvFlat.includes(' ' + s.join(' ') + ' ') : have.has(s[0])) ? found.push(k) : missing.push(k); });
  const pct = list.length ? Math.round(found.length / list.length * 100) : 0;
  $('#score').textContent = pct + '% of the ad’s main words are on your resume';
  const chips = (box, arr, cls) => { box.textContent = ''; arr.forEach(k => el('span', cls, box, k)); if (!arr.length) el('span', '', box, 'None'); };
  chips($('#found'), found, 'ok'); chips($('#missing'), missing, 'no'); $('#res').hidden = false;
});
