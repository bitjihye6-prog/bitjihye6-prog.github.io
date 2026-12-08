/* Small shared pieces for the fifth batch of tools: tabs and mode buttons, copy and save buttons,
   stat tiles, money, and a picker for one file. Visitor text only ever goes in with textContent. */
import { $, el, status, download, copyText, fmtSize } from './common.js';
export { $, el, status, download, copyText, fmtSize };

// Buttons with data-tab show the matching data-panel; data-mode buttons just report the choice.
export function tabs(onChange) {
  const bs = [...document.querySelectorAll('[data-tab]')];
  bs.forEach(b => b.addEventListener('click', () => {
    bs.forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    if (onChange) onChange(b.dataset.tab);
  }));
  return () => (bs.find(b => b.getAttribute('aria-pressed') === 'true') || bs[0]).dataset.tab;
}
export function modes(onChange, attr = 'mode') {
  const bs = [...document.querySelectorAll('[data-' + attr + ']')];
  let cur = (bs.find(b => b.getAttribute('aria-pressed') === 'true') || bs[0] || {}).dataset?.[attr];
  bs.forEach(b => b.addEventListener('click', () => { cur = b.dataset[attr]; bs.forEach(x => x.setAttribute('aria-pressed', x === b)); if (onChange) onChange(cur); }));
  return () => cur;
}

// Copy and "Save as .txt" for the #out box.
export function copySave(name = 'text') {
  const c = $('#copy'), s = $('#save');
  if (c) c.addEventListener('click', () => { const v = $('#out').value; if (v) copyText(v, c); });
  if (s) s.addEventListener('click', () => { const v = $('#out').value; if (v) download(new Blob([v], { type: 'text/plain;charset=utf-8' }), (typeof name === 'function' ? name() : name) + '.txt'); });
}

export function stats(parent, pairs) {
  const st = el('div', 'stats', parent);
  pairs.forEach(([label, value]) => { const d = el('div', '', st); el('b', '', d, value); el('span', '', d, label); });
  return st;
}

export const money = (v, cur = 'CAD', dp) => { if (!Number.isFinite(v)) return '—'; const o = { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' }; if (dp !== undefined) { o.minimumFractionDigits = o.maximumFractionDigits = dp; } try { return v.toLocaleString(undefined, o); } catch (e) { return v.toLocaleString(undefined, { style: 'currency', currency: cur }); } };

// One file from the drop box (#drop / #file). accept(file) decides if it's the right kind.
export function pickFiles(accept, onFiles, { zone = '#drop', input = '#file', bad = 'That file type isn’t supported here.' } = {}) {
  const z = $(zone), i = $(input);
  const take = list => { const ok = [...list].filter(accept); if (ok.length) onFiles(ok); else if (list.length) status(bad, true); };
  i.addEventListener('change', () => { take(i.files); i.value = ''; });
  z.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); i.click(); } });
  ['dragenter', 'dragover'].forEach(t => z.addEventListener(t, e => { e.preventDefault(); z.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => z.addEventListener(t, e => { e.preventDefault(); z.classList.remove('over'); }));
  z.addEventListener('drop', e => take(e.dataTransfer.files));
}

export function listFile(f, extra) {
  const ul = $('#files'); if (!ul) return; ul.textContent = '';
  const li = el('li', '', ul); el('span', 'n', li, f.name); el('span', 's', li, extra || fmtSize(f.size));
}

// A download name from the visitor's text: letters, numbers, spaces and dashes only.
export const safeName = (s, fallback = 'file') => String(s || '').replace(/[^\p{L}\p{N} -]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 50) || fallback;

// Re-run calc() whenever anything inside #calc changes.
export function live(calc, root = '#calc') { document.querySelectorAll(root + ' input, ' + root + ' select').forEach(x => x.addEventListener('input', calc)); calc(); }
