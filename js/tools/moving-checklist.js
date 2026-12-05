/* Moving checklist: what to book, change and cancel when you move, grouped by when to do it. Edit it, tick it off, save it as a PDF. Nothing is saved or sent. */
import { $, el, status, loadPdfLib, safePdf, download, copyText } from './common.js';
const START = [
  ['6–8 weeks before', ['Give notice to your landlord (check your lease for how much)', 'Book movers or a truck', 'Get boxes, tape and markers', 'Start selling or giving away what you won’t take']],
  ['2–4 weeks before', ['Set up mail forwarding (Canada Post or your local post office)', 'Book hydro / electricity for the new place', 'Book internet and phone for the new place', 'Arrange tenant or home insurance for the new place', 'Book the elevator or loading dock, if there is one']],
  ['1 week before', ['Cancel or move utilities at the old place', 'Pack a first-night bag (chargers, toiletries, sheets, snacks)', 'Clean out the fridge and freezer', 'Confirm the movers or truck pickup time']],
  ['Moving day', ['Take meter photos at both places', 'Check every room and cupboard before you leave', 'Hand back the old keys', 'Photograph the new place before unpacking']],
  ['After you move', ['Update your address with your bank and credit cards', 'Update your address with the tax office (CRA in Canada)', 'Update your driver’s licence and health card', 'Update your address with your employer', 'Update online shopping and subscriptions', 'Register your children at their new school, if needed']],
];
let groups = START.map(([g, items]) => ({ g, items: items.map(t => ({ t, done: false })) }));
function draw() {
  const box = $('#list'); box.textContent = '';
  groups.forEach(gr => { el('h3', 'h3', box, gr.g + (when(gr.g) ? ' · ' + when(gr.g) : ''));
    gr.items.forEach((it, i) => { const r = el('div', 'check', box), c = el('input', '', r); c.type = 'checkbox'; c.checked = it.done; c.setAttribute('aria-label', 'Done: ' + it.t); c.addEventListener('change', () => { it.done = c.checked; count(); });
      const t = el('input', '', r); t.type = 'text'; t.maxLength = 140; t.value = it.t; t.addEventListener('input', () => { it.t = t.value; });
      const x = el('button', 'btn ghost sm', r, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + it.t); x.addEventListener('click', () => { gr.items.splice(i, 1); draw(); }); }); });
  const sel = $('#grp'), keep = sel.value; sel.textContent = ''; groups.forEach((g, i) => { const o = el('option', '', sel, g.g); o.value = String(i); }); if (keep) sel.value = keep;
  count();
}
// the dates each group covers, once a moving day is chosen
function when(g) {
  const d = $('#day').value; if (!d) return ''; const day = new Date(d + 'T12:00'), f = x => x.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), add = n => new Date(day.getTime() + n * 864e5);
  return { '6–8 weeks before': 'by ' + f(add(-42)), '2–4 weeks before': f(add(-28)) + ' – ' + f(add(-14)), '1 week before': 'from ' + f(add(-7)), 'Moving day': f(day), 'After you move': 'within a month' }[g] || '';
}
const count = () => { const all = groups.flatMap(g => g.items), d = all.filter(i => i.done).length; $('#count').textContent = d + ' of ' + all.length + ' done'; };
$('#day').addEventListener('input', draw);
$('#add').addEventListener('click', () => { const t = $('#new').value.trim().slice(0, 140); if (!t) return; const g = groups[+$('#grp').value || 0]; if (groups.reduce((n, x) => n + x.items.length, 0) >= 150) return status('That’s a long list. Up to 150 items.', true); g.items.push({ t, done: false }); $('#new').value = ''; draw(); });
$('#new').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#add').click(); } });
const asText = () => ['Moving checklist' + ($('#day').value ? ' · moving ' + $('#day').value : '')].concat(...groups.map(g => ['', g.g + (when(g.g) ? ' (' + when(g.g) + ')' : ''), ...g.items.filter(i => i.t.trim()).map(i => (i.done ? '[x] ' : '[ ] ') + i.t.trim())])).join('\n');
$('#copy').addEventListener('click', () => copyText(asText(), $('#copy')));
$('#pdf').addEventListener('click', async () => {
  const L = await loadPdfLib(), doc = await L.PDFDocument.create(), f = await doc.embedFont(L.StandardFonts.Helvetica), fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
  let page = doc.addPage([612, 792]), y = 720; const ink = L.rgb(0.07, 0.09, 0.12), grey = L.rgb(0.45, 0.48, 0.52), raw = asText();
  page.drawText('Moving checklist', { x: 60, y, size: 20, font: fb, color: ink }); y -= 20;
  if ($('#day').value) { page.drawText(safePdf('Moving day: ' + new Date($('#day').value + 'T12:00').toLocaleDateString('en-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })), { x: 60, y, size: 10, font: f, color: grey }); y -= 10; }
  groups.forEach(g => { const items = g.items.filter(i => i.t.trim()); if (!items.length) return; if (y < 110) { page = doc.addPage([612, 792]); y = 720; }
    y -= 22; page.drawText(safePdf(g.g + (when(g.g) ? '  ·  ' + when(g.g) : '')), { x: 60, y, size: 12.5, font: fb, color: ink }); y -= 8;
    items.forEach(i => { if (y < 70) { page = doc.addPage([612, 792]); y = 720; } y -= 18;
      page.drawRectangle({ x: 60, y: y - 2, width: 10, height: 10, borderColor: ink, borderWidth: 1 }); if (i.done) page.drawText('x', { x: 62, y: y - 0.5, size: 9.5, font: fb, color: ink });
      page.drawText(safePdf(i.t.trim()).slice(0, 105), { x: 80, y, size: 10.5, font: f, color: ink }); }); });
  page.drawText('Made with Drakiverse Tools (drakiverse.studio/tools)', { x: 60, y: 40, size: 8, font: f, color: grey });
  const out = await doc.save(); download(new Blob([out], { type: 'application/pdf' }), 'moving-checklist.pdf');
  status(safePdf(raw) !== raw ? 'Saved. Some letters aren’t in the PDF’s built-in font and show as “?”.' : 'Saved your checklist PDF.');
});
draw();
