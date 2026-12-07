/* Typing speed test: words a minute (5 letters = a word) and accuracy. Nothing is saved. */
import { $, el, stats } from './kit.js';
import { randInt } from './common.js';
const P = ['The best time to start was yesterday. The next best time is now, so open the app and add the first bill before you forget it again.',
 'Every app runs on your phone, with no servers and no accounts. Your files stay with you, and nothing you type is ever sent anywhere.',
 'A quick brown fox jumps over the lazy dog while the kettle boils, the cat watches from the window, and the rain taps softly on the glass.',
 'Pack the kitchen last, label every box with the room it goes to, and keep a bag with chargers, snacks and the keys for the first night.',
 'Practice makes progress. Type calmly, keep your eyes on the words, and let your fingers find the keys without looking down at them.',
 'Winter in Canada means warm coats, cold mornings, hot drinks, and the quiet sound of snow falling on the street outside the front door.'];
let text = '', start = 0, timer = 0, ended = false;
const box = $('#passage'), inp = $('#type'), st = $('#stats');
function newPassage() { let t = ''; const used = new Set(); while (t.length < 600) { let k; do k = randInt(P.length); while (used.has(k) && used.size < P.length); used.add(k); t += (t ? ' ' : '') + P[k]; } text = t; reset(); }
function reset() { clearInterval(timer); start = 0; ended = false; inp.value = ''; inp.disabled = false; paint(); st.textContent = ''; stats(st, [['Words a minute', '—'], ['Accuracy', '—'], ['Time left', fmt(+$('#len').value)]]); }
const fmt = s => Math.floor(s / 60) + ':' + String(Math.ceil(s % 60) % 60).padStart(2, '0');
function paint() { box.textContent = ''; const v = inp.value; for (let i = 0; i < Math.min(text.length, v.length + 220); i++) { const s = el('span', i < v.length ? (v[i] === text[i] ? 'ok' : 'bad') : i === v.length ? 'cur' : '', box, text[i]); } }
function score(final) {
  const v = inp.value, secs = start ? Math.min(+$('#len').value, (Date.now() - start) / 1000) : 0; let right = 0; for (let i = 0; i < v.length; i++) if (v[i] === text[i]) right++;
  const wpm = secs > 1 ? Math.round(right / 5 / (secs / 60)) : 0, acc = v.length ? Math.round(right / v.length * 100) : 100;
  st.textContent = ''; stats(st, [['Words a minute', String(wpm)], ['Accuracy', acc + '%'], [final ? 'Done' : 'Time left', final ? '✓' : fmt(Math.max(0, +$('#len').value - secs))]]);
}
inp.addEventListener('input', () => { if (ended) return; if (!start) { start = Date.now(); timer = setInterval(() => { if ((Date.now() - start) / 1000 >= +$('#len').value) { ended = true; clearInterval(timer); inp.disabled = true; score(true); } else score(); }, 250); }
  if (inp.value.length >= text.length) { ended = true; clearInterval(timer); score(true); } paint(); });
inp.addEventListener('paste', e => e.preventDefault());
$('#again').addEventListener('click', newPassage); $('#len').addEventListener('input', reset); newPassage();
