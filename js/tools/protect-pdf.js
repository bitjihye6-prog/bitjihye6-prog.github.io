/* Lock PDF: add a password, with AES-256 encryption. The password never leaves this tab and isn't stored. */
import { $, status, onePdf, pdfLibLoad, loadPdfLib, showResult, outName, fmtSize, bytesOf, progress } from './common.js';
import { lock } from './pdfcrypt.js';
let file = null;
onePdf(f => { file = f; });
$('#show').addEventListener('change', () => { ['#pw', '#pw2'].forEach(s => { $(s).type = $('#show').checked ? 'text' : 'password'; }); });
$('#go').addEventListener('click', async () => {
  if (!file) return; const pw = $('#pw').value;
  if (pw.length < 4) return status('Use a password of at least 4 characters. Longer is safer.', true);
  if (pw !== $('#pw2').value) return status('The two passwords don’t match.', true);
  $('#go').disabled = true; status('Locking…'); progress(0.2);
  try {
    const L = await loadPdfLib();
    // save a plain copy first, so every part of the file is in one simple form, then encrypt that
    const plain = await (await pdfLibLoad(await bytesOf(file))).save({ useObjectStreams: false });
    progress(0.5); const doc = await L.PDFDocument.load(plain, { updateMetadata: false });
    await lock(L, doc, pw); progress(0.8);
    const out = await doc.save({ useObjectStreams: false, updateFieldAppearances: false }); progress(null);
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-locked', 'pdf'), 'PDF locked', 'AES-256 · it asks for the password when opened · ' + fmtSize(out.length));
    status('Keep the password somewhere safe. If it’s lost, nobody can open this copy, including us.');
  } catch (e) { progress(null); console.error(e); status(e.message && /password|read/.test(e.message) ? e.message : 'Sorry, this PDF couldn’t be locked.', true); }
  $('#go').disabled = false;
});
