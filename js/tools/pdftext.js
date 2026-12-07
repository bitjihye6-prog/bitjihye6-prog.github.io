/* Shared: all the text of a PDF with PDF.js, page by page, with line breaks where the lines are. */
import { openPdfJs, bytesOf } from './common.js';
export async function pdfText(file, onPage) {
  const { doc, task } = await openPdfJs(await bytesOf(file)), pages = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i), tc = await pg.getTextContent(); let out = '', lastY = null;
      for (const it of tc.items) { if (!('str' in it)) continue; const y = it.transform[5]; if (lastY !== null && Math.abs(y - lastY) > 2) out += '\n'; out += it.str; if (it.hasEOL) out += '\n'; lastY = y; }
      pages.push(out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()); pg.cleanup(); if (onPage) onPage(i, doc.numPages);
    }
  } finally { await task.destroy(); }
  return pages;
}
