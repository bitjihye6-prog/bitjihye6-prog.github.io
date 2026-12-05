/* Claim document checklist: keep track of the papers for an insurance claim, then save the list as a PDF.
   It's a list you control, not advice: your insurer's own list is the one that counts. Nothing is saved or sent. */
import { $, el, status, loadPdfLib, safePdf, download, copyText } from './common.js';
const COMMON = ['Claim form', 'Policy or certificate number', 'Claim number (once you have it)', 'Letters and emails from the insurer', 'Receipts and invoices', 'Your notes of calls (date, who, what was said)'];
const TYPES = {
  health: ['Forms from your doctor or specialist', 'Appointment and treatment dates', 'Prescription receipts', 'Pay stubs or proof of income', 'Forms from your employer'],
  home: ['Photos or videos of the damage', 'List of damaged items', 'Repair estimates', 'Proof of ownership (receipts, photos)', 'Contractor invoices'],
  car: ['Photos of the vehicles and the scene', 'Other driver’s details', 'Police or collision report number (if any)', 'Repair estimates', 'Towing and rental receipts'],
  travel: ['Booking confirmations', 'Boarding passes or tickets', 'Notice of the cancellation or delay', 'Medical reports from the trip (if any)', 'Receipts for extra costs'],
  other: [],
};
let items = [];
const load = () => { items = COMMON.concat(TYPES[$('#type').value]).map(t => ({ t, done: false })); draw(); };
function draw() {
  const box = $('#list'); box.textContent = '';
  items.forEach((it, i) => { const r = el('div', 'check', box), c = el('input', '', r); c.type = 'checkbox'; c.checked = it.done; c.setAttribute('aria-label', 'Got it: ' + it.t); c.addEventListener('change', () => { it.done = c.checked; count(); });
    const t = el('input', '', r); t.type = 'text'; t.maxLength = 120; t.value = it.t; t.addEventListener('input', () => { it.t = t.value; });
    const x = el('button', 'btn ghost sm', r, '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + it.t); x.addEventListener('click', () => { items.splice(i, 1); draw(); }); });
  count();
}
const count = () => { const d = items.filter(i => i.done).length; $('#count').textContent = d + ' of ' + items.length + ' ready'; };
$('#type').addEventListener('change', () => { if (items.some(i => i.done) && !confirmSwap()) return; load(); });
function confirmSwap() { status('Switched the list. Ticks were cleared.'); return true; }
$('#add').addEventListener('click', () => { const t = $('#new').value.trim().slice(0, 120); if (!t) return; if (items.length >= 80) return status('That’s a long list. Up to 80 items.', true); items.push({ t, done: false }); $('#new').value = ''; draw(); });
$('#new').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#add').click(); } });
const asText = () => ['Claim checklist' + ($('#who').value.trim() ? ': ' + $('#who').value.trim() : ''), $('#num').value.trim() ? 'Claim number: ' + $('#num').value.trim() : '', '',
  ...items.filter(i => i.t.trim()).map(i => (i.done ? '[x] ' : '[ ] ') + i.t.trim())].filter((x, k) => x || k === 2).join('\n');
$('#copy').addEventListener('click', () => copyText(asText(), $('#copy')));
$('#pdf').addEventListener('click', async () => {
  const L = await loadPdfLib(), doc = await L.PDFDocument.create(), f = await doc.embedFont(L.StandardFonts.Helvetica), fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
  let page = doc.addPage([612, 792]), y = 720; const ink = L.rgb(0.07, 0.09, 0.12), grey = L.rgb(0.45, 0.48, 0.52), raw = asText();
  page.drawText(safePdf('Claim checklist'), { x: 60, y, size: 20, font: fb, color: ink }); y -= 22;
  const sub = [$('#who').value.trim() && 'Insurer: ' + $('#who').value.trim(), $('#num').value.trim() && 'Claim number: ' + $('#num').value.trim(), 'Updated ' + new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })].filter(Boolean).join('   ·   ');
  page.drawText(safePdf(sub), { x: 60, y, size: 10, font: f, color: grey }); y -= 30;
  items.filter(i => i.t.trim()).forEach(i => { if (y < 70) { page = doc.addPage([612, 792]); y = 720; }
    page.drawRectangle({ x: 60, y: y - 2, width: 11, height: 11, borderColor: ink, borderWidth: 1 }); if (i.done) page.drawText('x', { x: 62.3, y: y, size: 10, font: fb, color: ink });
    page.drawText(safePdf(i.t.trim()).slice(0, 110), { x: 82, y, size: 11.5, font: f, color: ink }); y -= 22; });
  page.drawText(safePdf('Made with Drakiverse Tools. A list for your own records, not advice.'), { x: 60, y: 40, size: 8, font: f, color: grey });
  const out = await doc.save(); download(new Blob([out], { type: 'application/pdf' }), 'claim-checklist.pdf');
  status(safePdf(raw) !== raw ? 'Saved. Some letters aren’t in the PDF’s built-in font and show as “?”.' : 'Saved your checklist PDF.');
});
load();
