/* Fill in a PDF form: the PDF's own fields become boxes here; the answers are written into a fresh copy of the PDF on each save. All in this tab.
   Field names come from the file, so they are only ever shown with textContent. */
import { $, el, status, onePdf, pdfLibLoad, loadPdfLib, showResult, outName, fmtSize, bytesOf, safePdf } from './common.js';

let file = null, bytes = null, rows = [];
const nice = n => (String(n).split('.').pop() || String(n)).replace(/\[\d+\]/g, '').replace(/[_-]+/g, ' ').trim().slice(0, 80) || 'Field';
const kind = (L, fd) => fd instanceof L.PDFTextField ? 'text' : fd instanceof L.PDFCheckBox ? 'check' : (fd instanceof L.PDFDropdown || fd instanceof L.PDFRadioGroup || fd instanceof L.PDFOptionList) ? 'pick' : null;

onePdf(async f => {
  file = f; rows = []; const box = $('#fields'); box.textContent = ''; $('#go').disabled = true; status('Reading the form…');
  let doc; try { bytes = await bytesOf(f); doc = await pdfLibLoad(bytes); } catch (e) { return status(e.message, true); }
  const L = await loadPdfLib(); let fields = [];
  try { fields = doc.getForm().getFields(); } catch (e) { fields = []; }
  for (const fd of fields) {
    const k = kind(L, fd); if (!k) continue;          // buttons and signature boxes aren't filled here
    const name = fd.getName(); let input;
    try {
      if (k === 'check') {
        const wrap = el('label', 'opt', box); input = el('input', '', wrap); input.type = 'checkbox'; input.checked = fd.isChecked(); el('div', '', wrap).appendChild(el('b', '', null, nice(name)));
      } else {
        const wrap = el('label', 'f', box); el('span', '', wrap, nice(name));
        if (k === 'text') { const multi = fd.isMultiline(); input = el(multi ? 'textarea' : 'input', '', wrap); if (multi) input.rows = 3; else input.type = 'text'; input.maxLength = fd.getMaxLength() || 5000; input.value = fd.getText() || ''; }
        else { input = el('select', '', wrap); el('option', '', input, '—').value = ''; const cur = [].concat(fd.getSelected() || []); fd.getOptions().forEach(o => { const op = el('option', '', input, o); op.value = o; op.selected = cur.includes(o); }); }
      }
    } catch (e) { continue; }
    rows.push({ name, k, input });
  }
  if (!rows.length) return status('This PDF has no fill-in boxes. You can still sign it with “Sign PDF”, or print it and fill it in by hand.', true);
  status(rows.length + ' box' + (rows.length === 1 ? '' : 'es') + ' found. Fill them in, then save.'); $('#go').disabled = false;
});

$('#go').addEventListener('click', async () => {
  if (!rows.length) return; $('#go').disabled = true; status('Saving…');
  try {
    const L = await loadPdfLib(), doc = await pdfLibLoad(bytes), form = doc.getForm(); let changed = false;
    for (const r of rows) {
      const fd = form.getFieldMaybe(r.name); if (!fd) continue;
      if (r.k === 'text') { const v = r.input.value, s = safePdf(v); if (s !== v) changed = true; fd.setText(s || undefined); }
      else if (r.k === 'check') r.input.checked ? fd.check() : fd.uncheck();
      else if (r.input.value) fd.select(r.input.value); else if (fd.clear) fd.clear();
    }
    form.updateFieldAppearances(await doc.embedFont(L.StandardFonts.Helvetica));
    const flat = $('#flat').checked; if (flat) form.flatten();
    const out = await doc.save({ useObjectStreams: true });
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-filled', 'pdf'), 'Form filled', (flat ? 'Answers locked in · ' : 'Still editable · ') + fmtSize(out.length));
    status(changed ? 'Saved. Some letters aren’t in the PDF’s built-in font and show as “?”.' : '');
  } catch (e) { console.error(e); status('Sorry, this form couldn’t be saved. It may use a kind of form this tool can’t fill (like XFA).', true); }
  $('#go').disabled = false;
});
