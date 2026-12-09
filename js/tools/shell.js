/* The editor shell shared by the bigger tools (PDF editor, photo editor, design maker, audio editor, motion and music
   makers): a row of tools, a bottom sheet for settings, undo and redo, and small controls. The page markup comes from
   SHELL() in tools/_pages8.py with ids that start with a short prefix. Only fixed labels from the tools' own code are
   put on the page, always with textContent. */
import { $, el } from './common.js';

export const SW = ['#ffffff', '#000000', '#7FE3D0', '#4fb8d8', '#FFE14D', '#ff6a88', '#ff9a3c', '#8fff8a', '#b388ff', '#0b2a3a', '#d0021b', '#1a4fd8'];

export function makeShell(p, { onChange = () => {}, getState, setState, limit = 60, history = true } = {}) {
  const tools = $('#' + p + '-tools'), sheet = $('#' + p + '-sheet'), body = $('#' + p + '-sh-body'), title = $('#' + p + '-sh-title');
  const undoB = $('#' + p + '-undo'), redoB = $('#' + p + '-redo'), U = [], R = [];
  let last = getState ? getState() : null;
  const upd = () => { if (undoB) undoB.disabled = !U.length; if (redoB) redoB.disabled = !R.length; };
  // one history step, only if something changed
  function commit() { if (!getState) return; const s = getState(); if (s === last) return; U.push(last); if (U.length > limit) U.shift(); R.length = 0; last = s; upd(); }
  function reset() { if (getState) last = getState(); U.length = R.length = 0; upd(); }
  async function step(from, to) { if (!from.length) return; to.push(last); last = from.pop(); await setState(last); upd(); onChange(); }
  if (history && undoB) undoB.addEventListener('click', () => step(U, R)); if (history && redoB) redoB.addEventListener('click', () => step(R, U));
  if (history) document.addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); step(U, R); } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) { e.preventDefault(); step(R, U); } });

  function clear() { tools.textContent = ''; }
  function tool(icon, label, fn, opt = {}) { const b = opt.for ? el('label', 'v-tool', tools) : el('button', 'v-tool', tools); if (opt.for) b.htmlFor = opt.for; else { b.type = 'button'; b.addEventListener('click', fn); }
    el('span', 'i', b, icon); el('span', 't', b, label); if (opt.on) b.classList.add('on'); if (opt.back) b.classList.add('back'); return b; }
  function openSheet(t) { body.textContent = ''; title.textContent = t; sheet.hidden = false; body.scrollTop = 0; return body; }
  function closeSheet() { sheet.hidden = true; body.textContent = ''; }
  const done = $('#' + p + '-sh-done'); if (done) done.addEventListener('click', () => { closeSheet(); commit(); onChange('done'); });
  function slider(parent, label, val, min, max, stp, fn, f = v => v) { const w = el('label', 'v-sl', parent), top = el('div', '', w); el('span', '', top, label); const o = el('b', '', top, f(val));
    const r = el('input', '', w); Object.assign(r, { type: 'range', min, max, step: stp, value: val }); r.addEventListener('input', () => { o.textContent = f(+r.value); fn(+r.value); onChange(); }); r.addEventListener('change', commit); return r; }
  function choices(parent, opts, cur, fn, cls = '') { const g = el('div', 'v-grid ' + cls, parent);
    Object.entries(opts).forEach(([k, v]) => { const b = el('button', 'v-ch' + (k === String(cur) ? ' on' : ''), g, typeof v === 'string' ? v : v.n); b.type = 'button';
      b.addEventListener('click', () => { g.querySelectorAll('.v-ch').forEach(x => x.classList.toggle('on', x === b)); fn(k); onChange(); commit(); }); }); return g; }
  function swatches(parent, label, cur, fn, allowNone) { const w = el('div', 'v-sw', parent); el('span', '', w, label); const row = el('div', '', w);
    if (allowNone) { const n = el('button', 'none' + (!cur ? ' on' : ''), row, '⌀'); n.type = 'button'; n.setAttribute('aria-label', 'None'); n.addEventListener('click', () => { fn(null); row.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === n)); onChange(); commit(); }); }
    SW.forEach(c => { const b = el('button', cur === c ? 'on' : '', row); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.addEventListener('click', () => { fn(c); row.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); onChange(); commit(); }); });
    const ci = el('input', '', row); ci.type = 'color'; ci.setAttribute('aria-label', 'Any colour'); ci.value = /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#7fe3d0'; ci.addEventListener('input', () => { fn(ci.value); onChange(); }); ci.addEventListener('change', commit); }
  function toggle(parent, label, on, fn) { const l = el('label', 'v-tg', parent), i = el('input', '', l); i.type = 'checkbox'; i.checked = !!on; el('span', '', l, label); i.addEventListener('change', () => { fn(i.checked); onChange(); commit(); }); return i; }
  function button(parent, label, fn, cls = 'btn ghost sm') { const b = el('button', cls, parent, label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function text(parent, label, val, fn, { area = false, max = 2000, ph = '' } = {}) { const w = el('label', 'v-in', parent); el('span', '', w, label); const i = el(area ? 'textarea' : 'input', area ? 'v-ta' : '', w);
    if (!area) i.type = 'text'; i.maxLength = max; i.value = val || ''; if (ph) i.placeholder = ph; i.addEventListener('input', () => { fn(i.value); onChange(); }); i.addEventListener('change', commit); return i; }
  upd();
  return { tools, sheet, body, tool, clear, openSheet, closeSheet, slider, choices, swatches, toggle, button, text, commit, reset, h: (parent, t) => el('h4', '', parent, t), note: (parent, t) => el('p', 'note', parent, t) };
}

// say something in the tool's status line for a while
export function sayer(id = 'status') { let tm = 0; return (msg, err) => { const s = document.getElementById(id); if (!s) return; s.textContent = msg || ''; s.classList.toggle('err', !!err); clearTimeout(tm); if (msg && !err) tm = setTimeout(() => { if (s.textContent === msg) s.textContent = ''; }, 6000); }; }

// pointer helper: position of an event inside an element, in that element's own pixels (canvas.width/height)
export function at(e, c) { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) }; }

// pinch and two-finger pan on an element; cb({ scale, dx, dy }) per move
export function pinch(elm, cb) { const pts = new Map(); let d0 = 0, c0 = null;
  elm.addEventListener('pointerdown', e => pts.set(e.pointerId, e));
  elm.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size !== 2) return; const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), c = { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
    if (d0) cb({ scale: d / d0, dx: c.x - c0.x, dy: c.y - c0.y }); d0 = d; c0 = c; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => elm.addEventListener(t, e => { pts.delete(e.pointerId); if (pts.size < 2) d0 = 0; }));
  return () => pts.size; }
