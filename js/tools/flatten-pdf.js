/* Flatten PDF: lock form answers into the page, or turn every page into a picture so nothing can be edited. All in this tab. */
import { $, status, onePdf, pdfLibLoad, showResult, outName, fmtSize, bytesOf, progress, rasterPdf } from './common.js';
let file = null;
onePdf(f => { file = f; });
$('#go').addEventListener('click', async () => {
  if (!file) return; const mode = document.querySelector('input[name=mode]:checked').value;
  $('#go').disabled = true; status('Flattening…'); progress(0.1);
  try {
    let out, how;
    if (mode === 'forms') {
      const doc = await pdfLibLoad(await bytesOf(file)); let n = 0;
      try { const form = doc.getForm(); n = form.getFields().length; if (n) form.flatten(); } catch (e) { throw new Error('This form couldn’t be flattened. Try “Everything into pictures”.'); }
      if (!n) { progress(null); $('#go').disabled = false; return status('This PDF has no form boxes. Choose “Everything into pictures” to flatten notes and drawings too.', true); }
      out = await doc.save({ useObjectStreams: true }); how = n + ' form box' + (n === 1 ? '' : 'es') + ' locked in · text still selectable';
    } else {
      try { out = await rasterPdf(await bytesOf(file), { dpi: 170, q: 0.88 }); } catch (e) { throw new Error(e && e.name === 'PasswordException' ? 'This PDF is password-protected. Use “Unlock PDF” first.' : 'This PDF couldn’t be read. It may be damaged.'); }
      how = 'Every page is now a picture: notes, drawings and answers can’t be changed';
    }
    progress(null); status('');
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-flat', 'pdf'), 'PDF flattened', how + ' · ' + fmtSize(out.length));
  } catch (e) { progress(null); status(e.message || 'Sorry, this PDF couldn’t be flattened.', true); }
  $('#go').disabled = false;
});
