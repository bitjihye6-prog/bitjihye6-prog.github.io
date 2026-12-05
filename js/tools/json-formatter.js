/* JSON formatter: JSON.parse / JSON.stringify only (no eval). The text never leaves this tab. */
import { $, status, copyText } from './common.js';
const t = $('#text');
// A small JSON scanner that returns the index of the first character that can't be right (or -1).
function findError(s) {
  let i = 0; const ws = () => { while (/\s/.test(s[i] || '')) i++; };
  const val = () => { ws(); const ch = s[i];
    if (ch === '{') { i++; ws(); if (s[i] === '}') { i++; return; } for (;;) { ws(); if (s[i] !== '"') throw i; str(); ws(); if (s[i] !== ':') throw i; i++; val(); ws(); if (s[i] === ',') { i++; continue; } if (s[i] === '}') { i++; return; } throw i; } }
    if (ch === '[') { i++; ws(); if (s[i] === ']') { i++; return; } for (;;) { val(); ws(); if (s[i] === ',') { i++; continue; } if (s[i] === ']') { i++; return; } throw i; } }
    if (ch === '"') return str();
    const m = /^(-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?|true|false|null)/.exec(s.slice(i)); if (!m) throw i; i += m[0].length; };
  const str = () => { i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\\') i++; else if (s[i] < ' ') throw i; i++; } if (s[i] !== '"') throw i; i++; };
  try { val(); ws(); if (i < s.length) throw i; return -1; } catch (e) { return typeof e === 'number' ? e : -1; }
}
function parse() {
  try { return JSON.parse(t.value); }
  catch (e) {
    const m = /position (\d+)/.exec(e.message), lc = /line (\d+) column (\d+)/.exec(e.message);
    let where = '';
    // newer browsers don't say where the mistake is, so find the first place the text stops being valid JSON
    const at = m ? +m[1] : findError(t.value);
    if (!lc && !m && at >= 0) { const before = t.value.slice(0, at).split('\n'); where = ' at line ' + before.length + ', column ' + (before[before.length - 1].length + 1); }
    if (lc) where = ' at line ' + lc[1] + ', column ' + lc[2];
    else if (m) { const before = t.value.slice(0, +m[1]).split('\n'); where = ' at line ' + before.length + ', column ' + (before[before.length - 1].length + 1); t.focus(); t.setSelectionRange(+m[1], +m[1] + 1); }
    status('Not valid JSON' + where + '. ' + (/Unexpected end/.test(e.message) ? 'Something isn’t closed, like a } or ].' : 'Check for a missing comma or quote near there.'), true);
    return undefined;
  }
}
$('#fmt').addEventListener('click', () => { const v = parse(); if (v === undefined) return; const i = $('#ind').value; t.value = JSON.stringify(v, null, i === 't' ? '\t' : +i); status('Valid JSON, tidied.'); });
$('#min').addEventListener('click', () => { const v = parse(); if (v === undefined) return; const before = t.value.length; t.value = JSON.stringify(v); status('Valid JSON, shrunk by ' + Math.max(0, before - t.value.length).toLocaleString() + ' characters.'); });
$('#copy').addEventListener('click', e => copyText(t.value, e.target));
