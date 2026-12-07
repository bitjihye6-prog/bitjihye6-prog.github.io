/* Shared by the image tools: save a canvas in the chosen format and show the result box. */
import { $ } from './kit.js';
import { canvasBlob, showResult, outName, fmtSize, EXT } from './common.js';
export async function saveCanvas(c, name, suffix, big) {
  let type = $('#fmt') ? $('#fmt').value : 'image/png'; let src = c;
  if (type === 'image/jpeg') { src = document.createElement('canvas'); src.width = c.width; src.height = c.height; const x = src.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); }
  const b = await canvasBlob(src, type, 0.92); showResult(b, outName(name, suffix, EXT[type] || 'png'), big, c.width + ' × ' + c.height + ' · ' + fmtSize(b.size));
}
