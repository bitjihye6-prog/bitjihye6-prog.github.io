/* Unlock PDF: remove the password from a PDF you can open. You need the password (unless the file only blocks editing or printing). All in this tab. */
import { $, status, onePdf, loadPdfLib, showResult, outName, fmtSize, bytesOf, progress, rasterPdf } from './common.js';
import { unlock, needsPassword } from './pdfcrypt.js';
let file = null, bytes = null;
const has = (b, s) => { const t = new TextEncoder().encode(s); outer: for (let i = 0; i <= b.length - t.length; i++) { for (let j = 0; j < t.length; j++) if (b[i + j] !== t[j]) continue outer; return true; } return false; };
onePdf(async f => {
  file = f; bytes = await bytesOf(f); $('#pwrow').hidden = true; $('#go').disabled = true;
  if (!has(bytes, '/Encrypt')) { status('This PDF isn’t locked. It opens without a password already.'); return; }
  let need = true;
  if (!has(bytes, '/ObjStm')) { try { const L = await loadPdfLib(), d = await L.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }); need = await needsPassword(L, d.context); } catch (e) { need = true; } }
  $('#pwrow').hidden = !need; $('#go').disabled = false;
  status(need ? 'Type the password you use to open it.' : 'This PDF opens without a password but blocks changes. Tap Unlock to remove that.');
});
$('#go').addEventListener('click', async () => {
  if (!bytes) return; const pw = $('#pwrow').hidden ? '' : $('#pw').value;
  $('#go').disabled = true; status('Unlocking…'); progress(0.2);
  try {
    let out, how;
    if (!has(bytes, '/ObjStm')) {
      const L = await loadPdfLib(), doc = await L.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
      if (!(await unlock(L, doc, pw))) { progress(null); $('#go').disabled = false; return status('That password isn’t right. Check capitals and try again.', true); }
      out = await doc.save({ useObjectStreams: true, updateFieldAppearances: false }); how = 'Text and links kept';
    } else {
      // files packed this way can't be decrypted piece by piece here, so each page is redrawn instead
      try { out = await rasterPdf(bytes, { dpi: 200, q: 0.9, password: pw }); }
      catch (e) { progress(null); $('#go').disabled = false; return status(e && e.name === 'PasswordException' ? 'That password isn’t right. Check capitals and try again.' : 'Sorry, this PDF couldn’t be unlocked.', true); }
      how = 'Pages kept as sharp pictures, so text can’t be selected';
    }
    progress(null); status('');
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-unlocked', 'pdf'), 'Password removed', how + ' · ' + fmtSize(out.length));
  } catch (e) { progress(null); console.error(e); status('Sorry, this PDF couldn’t be unlocked. It may use a kind of lock this tool doesn’t know.', true); }
  $('#go').disabled = false;
});
