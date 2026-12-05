/* Character counter for social posts: counts as you type and shows how much room is left on each app. Nothing is sent anywhere. */
import { $, el, copyText } from './common.js';
// limits as published by each app (checked Dec 2026); apps change these from time to time
const LIMITS = [['X (free account)', 280, 'x'], ['Threads', 500], ['Bluesky', 300], ['Instagram caption', 2200], ['Instagram bio', 150], ['TikTok caption', 4000], ['TikTok bio', 80],
  ['LinkedIn post', 3000], ['Facebook post', 63206], ['YouTube title', 100], ['YouTube description', 5000], ['Pinterest description', 500]];
const seg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const graphemes = s => seg ? [...seg.segment(s)].map(x => x.segment) : Array.from(s);
const URL_RE = /\bhttps?:\/\/[^\s]+|\b(?:[a-z0-9-]+\.)+(?:com|ca|org|net|io|co|studio|app|dev|ai|me)(?:\/[^\s]*)?/gi;
// X counts most Latin letters as 1 and others (like Korean, Chinese and emoji) as 2, and every link as 23
function xCount(s) {
  let n = 0; const links = s.match(URL_RE) || []; s = s.replace(URL_RE, ''); n += links.length * 23;
  for (const g of graphemes(s)) { const c = g.codePointAt(0); n += (g.length > 2 || /\p{Extended_Pictographic}/u.test(g)) ? 2 : (c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247)) ? 1 : 2; }
  return n;
}
const box = $('#limits'), rows = LIMITS.map(([name, max, k]) => { const r = el('div', 'lim', box), b = el('span', '', r, name), v = el('b', '', r), t = el('div', 'track', r), i = el('i', '', t); return { max, k, r, v, i }; });
function run() {
  const s = $('#text').value, g = graphemes(s), chars = g.length, words = (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu) || []).length;
  const tags = (s.match(/(^|\s)#[\p{L}\p{N}_]+/gu) || []).length, ments = (s.match(/(^|\s)@[\w.]+/g) || []).length, emoji = g.filter(x => /\p{Extended_Pictographic}/u.test(x)).length;
  const st = $('#stats'); st.textContent = '';
  [['Characters', chars], ['Words', words], ['Lines', s ? s.split('\n').length : 0], ['Hashtags', tags], ['Mentions', ments], ['Emoji', emoji]].forEach(([k, v]) => { const d = el('div', '', st); el('b', '', d, v.toLocaleString()); el('span', '', d, k); });
  rows.forEach(r => { const used = r.k === 'x' ? xCount(s) : chars, left = r.max - used; r.v.textContent = left >= 0 ? left.toLocaleString() + ' left' : (-left).toLocaleString() + ' over';
    r.r.classList.toggle('over', left < 0); r.i.style.width = Math.min(100, used / r.max * 100) + '%'; });
  const cut = g.slice(0, 125).join(''); $('#peek').textContent = s.length ? cut + (g.length > 125 ? '… more' : '') : '';
}
$('#text').addEventListener('input', run); $('#copy').addEventListener('click', () => copyText($('#text').value, $('#copy'))); run();
