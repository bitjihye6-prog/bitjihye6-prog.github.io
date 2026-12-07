/* Fancy fonts: the same words in Unicode letter styles, each with a copy button. */
import { $, el, copyText } from './kit.js';
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', a = 'abcdefghijklmnopqrstuvwxyz', D = '0123456789';
// Mathematical alphanumeric blocks: [capital start, small start, digit start or null], with the gaps Unicode fills elsewhere
const math = (C, s, d, fix = {}) => ch => { if (fix[ch]) return fix[ch]; let i = A.indexOf(ch); if (i >= 0) return String.fromCodePoint(C + i); i = a.indexOf(ch); if (i >= 0) return String.fromCodePoint(s + i); i = D.indexOf(ch); if (i >= 0 && d) return String.fromCodePoint(d + i); return ch; };
const STYLES = [
  ['Bold', math(0x1D400, 0x1D41A, 0x1D7CE)],
  ['Italic', math(0x1D434, 0x1D44E, null, { h: 'ℎ' })],
  ['Bold italic', math(0x1D468, 0x1D482)],
  ['Script', math(0x1D49C, 0x1D4B6, null, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' })],
  ['Bold script', math(0x1D4D0, 0x1D4EA)],
  ['Fraktur', math(0x1D504, 0x1D51E, null, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' })],
  ['Outline', math(0x1D538, 0x1D552, 0x1D7D8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' })],
  ['Sans bold', math(0x1D5D4, 0x1D5EE, 0x1D7EC)],
  ['Sans italic', math(0x1D608, 0x1D622)],
  ['Typewriter', math(0x1D670, 0x1D68A, 0x1D7F6)],
  ['Bubbles', ch => { let i = A.indexOf(ch); if (i >= 0) return String.fromCodePoint(0x24B6 + i); i = a.indexOf(ch); if (i >= 0) return String.fromCodePoint(0x24D0 + i); i = D.indexOf(ch); if (i > 0) return String.fromCodePoint(0x2460 + i - 1); return ch === '0' ? '⓪' : ch; }],
  ['Squares', ch => { const i = A.indexOf(ch.toUpperCase()); return i >= 0 ? String.fromCodePoint(0x1F130 + i) : ch; }],
  ['Wide', ch => { const c = ch.codePointAt(0); return c >= 33 && c <= 126 ? String.fromCodePoint(c + 0xFEE0) : ch === ' ' ? '　' : ch; }],
  ['Small caps', ch => ({ a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' })[ch.toLowerCase()] || ch],
  ['Underline', ch => ch + '̲'],
  ['Strike', ch => ch + '̶'],
  ['Upside down', null],
];
const FLIP = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '.': '˙', ',': "'", '?': '¿', '!': '¡', '(': ')', ')': '(', "'": ',' };
const conv = (s, f) => f ? [...s].map(f).join('') : [...s].reverse().map(ch => FLIP[ch.toLowerCase()] || ch).join('');
function run() {
  const t = $('#t').value.slice(0, 300), list = $('#list'); list.textContent = '';
  STYLES.forEach(([name, f]) => { const r = el('div', 'fancy', list), v = conv(t, f); el('span', 'note', r, name); el('div', 'ft', r, v); const b = el('button', 'btn ghost sm', r, 'Copy'); b.type = 'button'; b.addEventListener('click', () => copyText(v, b)); });
}
$('#t').addEventListener('input', run); run();
