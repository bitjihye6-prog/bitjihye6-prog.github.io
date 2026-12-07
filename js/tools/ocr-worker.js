/* OCR worker: Tesseract (tesseract.js-core, self-hosted) reads English text from the pixels it is sent.
   Everything stays in this browser; the engine and its English data load from this site only. */
let ready = null;
const simd = (() => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } })();
function boot() {
  if (ready) return ready;
  ready = (async () => {
    const core = simd ? 'tesseract-core-simd-lstm' : 'tesseract-core-lstm';
    importScripts('/js/lib/tesseract/' + core + '.js');
    const [M, data] = await Promise.all([
      self.TesseractCore({ locateFile: f => '/js/lib/tesseract/' + f }),
      fetch('/js/lib/tesseract/eng.traineddata.gz').then(r => { if (!r.ok) throw new Error('data'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })]);
    M.FS.writeFile('eng.traineddata', new Uint8Array(data));
    const api = new M.TessBaseAPI(); if (api.Init(null, 'eng')) throw new Error('init');
    return { M, api };
  })();
  return ready;
}
self.onmessage = async e => {
  const { id, px } = e.data;
  try {
    const { M, api } = await boot();
    M.FS.writeFile('/input', new Uint8Array(px)); api.SetImageFile(1, 0);   // a PNG made in the page; 1 = follow its orientation
    const text = api.GetUTF8Text(); const conf = api.MeanTextConf ? api.MeanTextConf() : -1; api.Clear();
    self.postMessage({ id, text, conf });
  } catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
};
