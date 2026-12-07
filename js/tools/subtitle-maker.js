/* Subtitle maker: type captions while the video plays; save SRT or VTT. Captions are shown with textContent only. */
import { $, el, status, download } from './kit.js';
import { oneVideo, fmtTime } from './vidkit.js';
let name = 'subtitles', cues = []; const pv = $('#pv');
oneVideo(f => { name = f.name.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} -]+/gu, '').slice(0, 50) || 'subtitles'; cues = []; paint(); }, pv);
const ts = (s, sep) => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, x = Math.floor(ms / 1000) % 60; return [h, m, x].map(v => String(v).padStart(2, '0')).join(':') + sep + String(ms % 1000).padStart(3, '0'); };
const parse = v => { const m = /^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/.exec(String(v).trim()); return m ? (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3] : NaN; };
function add() {
  const t = $('#line').value.trim().slice(0, 200); if (!t) return status('Type the caption first.', true);
  const s = pv.currentTime, d = Math.max(0.3, +$('#dur').value || 3), prev = cues.filter(c => c.s < s).sort((a, b) => b.s - a.s)[0];
  if (prev && prev.e > s) prev.e = s;   // the one before ends when this one starts
  cues.push({ s, e: Math.min(pv.duration || s + d, s + d), t }); cues.sort((a, b) => a.s - b.s); $('#line').value = ''; status(''); paint(); $('#line').focus();
}
function paint() {
  const box = $('#cues'); box.textContent = '';
  cues.forEach((c, i) => { const r = el('div', 'cue', box);
    const tin = (v, set) => { const i2 = el('input', '', r); i2.type = 'text'; i2.value = fmtTime(v); i2.maxLength = 12; i2.setAttribute('aria-label', 'Time'); i2.addEventListener('change', () => { const n = parse(i2.value); if (Number.isFinite(n)) { set(n); cues.sort((a, b) => a.s - b.s); } paint(); }); };
    tin(c.s, v => { c.s = v; }); tin(c.e, v => { c.e = Math.max(c.s + 0.2, v); });
    const tx = el('input', '', r); tx.type = 'text'; tx.value = c.t; tx.maxLength = 200; tx.addEventListener('input', () => { c.t = tx.value; });
    const go = el('button', 'btn ghost sm', r, '▶'); go.type = 'button'; go.setAttribute('aria-label', 'Play from here'); go.addEventListener('click', () => { pv.currentTime = c.s; pv.play(); });
    const x = el('button', 'btn ghost sm', r, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Delete'); x.addEventListener('click', () => { cues.splice(i, 1); paint(); }); });
}
$('#add').addEventListener('click', add); $('#line').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
pv.addEventListener('timeupdate', () => { const t = pv.currentTime, c = cues.find(c => t >= c.s && t < c.e); $('#cap').textContent = c ? c.t : ''; });
const clean = s => s.replace(/\r?\n/g, ' ').replace(/-->/g, '→');
$('#srt').addEventListener('click', () => { if (!cues.length) return status('Add a caption first.', true); download(new Blob([cues.map((c, i) => (i + 1) + '\n' + ts(c.s, ',') + ' --> ' + ts(c.e, ',') + '\n' + clean(c.t) + '\n').join('\n')], { type: 'text/plain;charset=utf-8' }), name + '.srt'); });
$('#vtt').addEventListener('click', () => { if (!cues.length) return status('Add a caption first.', true); download(new Blob(['WEBVTT\n\n' + cues.map(c => ts(c.s, '.') + ' --> ' + ts(c.e, '.') + '\n' + clean(c.t) + '\n').join('\n')], { type: 'text/vtt;charset=utf-8' }), name + '.vtt'); });
