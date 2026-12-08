/* 3D file converter: GLB, OBJ, STL and PLY. */
import { $, status, pickFiles, listFile } from './kit.js';
import { Viewer, loadModel, MODEL_EXT, exportModel } from './three-kit.js';
import { showResult, fmtSize } from './common.js';
import { baseName } from './three-ui.js';
let v = null, file = null, model = null;
pickFiles(f => MODEL_EXT.test(f.name) || /\.(bin|png|jpe?g|webp)$/i.test(f.name), async list => {
  status('Opening…'); $('#opts').hidden = false; if (!v) v = new Viewer($('#c3'));
  try { const r = await loadModel(list); file = list.find(f => MODEL_EXT.test(f.name)); model = r; listFile(file); v.set(r.obj); status('');
    $('#unit').value = /\.stl$/i.test(file.name) ? '0.001' : '1'; } catch (e) { status(e.message, true); }
}, { bad: 'Choose a GLB, GLTF, OBJ, STL or PLY file.' });
$('#fmt').addEventListener('input', () => { $('#unit').disabled = !/stl|ply/.test($('#fmt').value); });
$('#go').addEventListener('click', async () => {
  if (!model) return; const fmt = $('#fmt').value; $('#go').disabled = true; status('Converting…');
  try { // the viewer moved the model onto the floor; export it from where it sits, the units turned into millimetres for STL/PLY
    const mm = /stl|ply/.test(fmt) ? 1 / +$('#unit').value : 1, b = await exportModel(model.obj, fmt, { mm }); status('');
    showResult(b, baseName(file) + '.' + fmt, 'Converted to ' + fmt.toUpperCase(), fmtSize(b.size)); }
  catch (e) { status('Sorry, this model couldn’t be converted.', true); }
  $('#go').disabled = false;
});
