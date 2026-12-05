/* Watermark PDF: a word like CONFIDENTIAL or DRAFT across every page. All in this tab. */
import { $, status, onePdf, pdfLibLoad, loadPdfLib, showResult, outName, fmtSize, bytesOf, safePdf, progress } from './common.js';
let file = null;
onePdf(f => { file = f; });
const COL = { grey: [0.45, 0.47, 0.5], red: [0.8, 0.12, 0.15], blue: [0.1, 0.3, 0.75] };
$('#op').addEventListener('input', () => { $('#ov').textContent = $('#op').value + '%'; });
$('#go').addEventListener('click', async () => {
  const raw = $('#txt').value.trim().slice(0, 60); if (!file) return; if (!raw) return status('Type the watermark text first.', true);
  const text = safePdf(raw); $('#go').disabled = true; status('Adding the watermark…');
  try {
    const L = await loadPdfLib(), doc = await pdfLibLoad(await bytesOf(file)), font = await doc.embedFont(L.StandardFonts.HelveticaBold);
    const [r, g, b] = COL[$('#col').value], opacity = $('#op').value / 100, mode = $('#pos').value, pages = doc.getPages();
    pages.forEach((p, i) => {
      const { width: W, height: H } = p.getSize(), rot = p.getRotation().angle % 360;
      const size = mode === 'foot' ? Math.max(8, Math.min(W, H) / 50) : Math.min(W, H) * ({ s: 0.07, m: 0.11, l: 0.16 })[$('#sz').value] * Math.min(1, 12 / Math.max(6, text.length));
      const tw = font.widthOfTextAtSize(text, size), col = L.rgb(r, g, b);
      // turn the text against the page's own rotation, so it reads the right way in the viewer
      const put = (cx, cy, ang) => { const a = (ang + rot) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        p.drawText(text, { x: cx - (tw / 2) * c + (size * 0.35) * s, y: cy - (tw / 2) * s - (size * 0.35) * c, size, font, color: col, opacity, rotate: L.degrees(ang + rot) }); };
      if (mode === 'diag') put(W / 2, H / 2, 45);
      else if (mode === 'flat') put(W / 2, H / 2, 0);
      else if (mode === 'tile') { const step = tw * 0.9 + size * 3; for (let y = -H; y < 2 * H; y += size * 5) for (let x = -W; x < 2 * W; x += step) put(x + ((y / (size * 5)) % 2 ? step / 2 : 0), y, 30); }
      else put(W / 2, Math.max(18, H * 0.03), 0);
      progress((i + 1) / pages.length);
    });
    const out = await doc.save({ useObjectStreams: true }); progress(null);
    showResult(new Blob([out], { type: 'application/pdf' }), outName(file.name, '-watermarked', 'pdf'), 'Watermark added', pages.length + ' page' + (pages.length === 1 ? '' : 's') + ' · ' + fmtSize(out.length));
    status(text !== raw ? 'Saved. Some letters aren’t in the PDF’s built-in font and show as “?”.' : '');
  } catch (e) { progress(null); status(e.message || 'Sorry, this PDF couldn’t be changed.', true); }
  $('#go').disabled = false;
});
