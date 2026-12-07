/* Shared by the calendar maker and habit tracker: a canvas drawn at print size, saved as a one-page PDF. */
import { loadPdfLib, canvasBlob, download } from './common.js';
export const PAPER = { letter: [612, 792], a4: [595.28, 841.89] };
export function sheet(cv, paper, landscape, dpi = 200) {
  let [w, h] = PAPER[paper]; if (landscape) [w, h] = [h, w];
  cv.width = Math.round(w / 72 * dpi); cv.height = Math.round(h / 72 * dpi);
  const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); return { c, W: cv.width, H: cv.height, pt: [w, h], u: dpi / 72 };
}
export async function savePdf(cv, pt, name, title) {
  const { PDFDocument } = await loadPdfLib(), doc = await PDFDocument.create();
  const img = await doc.embedPng(new Uint8Array(await (await canvasBlob(cv, 'image/png')).arrayBuffer()));
  doc.addPage(pt).drawImage(img, { x: 0, y: 0, width: pt[0], height: pt[1] }); doc.setTitle(title); doc.setProducer('Drakiverse Tools'); doc.setCreator('Drakiverse Tools');
  download(new Blob([await doc.save()], { type: 'application/pdf' }), name);
}
