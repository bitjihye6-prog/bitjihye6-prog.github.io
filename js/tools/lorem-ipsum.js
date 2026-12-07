/* Lorem ipsum: placeholder text, made here from a fixed word list. */
import { $, copySave } from './kit.js';
import { randInt } from './common.js';
const W = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nunc gravida vitae ornare quam viverra orci sagittis eu volutpat odio facilisis mauris amet massa vitae tortor condimentum lacinia'.split(' ');
const cap = s => s[0].toUpperCase() + s.slice(1);
const sent = () => { const n = 6 + randInt(10), w = []; for (let i = 0; i < n; i++) w.push(W[randInt(W.length)]); if (n > 9) w[3 + randInt(4)] += ','; return cap(w.join(' ')) + '.'; };
const para = () => { const n = 3 + randInt(4), s = []; for (let i = 0; i < n; i++) s.push(sent()); return s.join(' '); };
const START = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';
function run() {
  const n = Math.max(1, Math.min(100, Math.round(+$('#n').value) || 1)), u = $('#unit').value, st = $('#start').checked; let out;
  if (u === 'w') { const w = []; for (let i = 0; i < n; i++) w.push(W[randInt(W.length)]); if (st) w.splice(0, Math.min(5, n), ...'lorem ipsum dolor sit amet'.split(' ').slice(0, Math.min(5, n))); out = cap(w.join(' ')); }
  else if (u === 's') { const s = []; for (let i = 0; i < n; i++) s.push(sent()); if (st) s[0] = START; out = s.join(' '); }
  else { const p = []; for (let i = 0; i < n; i++) p.push(para()); if (st) p[0] = START + ' ' + p[0]; out = p.join('\n\n'); }
  $('#out').value = out;
}
['#n', '#unit', '#start'].forEach(s => $(s).addEventListener('input', run)); run(); copySave('lorem-ipsum');
