/* 3D turntable video. */
import { $, status, pickFiles, listFile } from './kit.js';
import { Viewer, loadModel, MODEL_EXT } from './three-kit.js';
import { wire, baseName } from './three-ui.js';
let v = null, file = null;
pickFiles(f => MODEL_EXT.test(f.name) || /\.(bin|png|jpe?g|webp)$/i.test(f.name), async list => {
  status('Opening…'); $('#opts').hidden = false; if (!v) { v = new Viewer($('#c3'), { bg: 'teal' }); $('#bg').value = 'teal'; wire(v, () => baseName(file)); v.spin = .6; }
  try { const r = await loadModel(list); file = list.find(f => MODEL_EXT.test(f.name)); listFile(file); v.set(r.obj); status(''); } catch (e) { status(e.message, true); }
}, { bad: 'Choose a GLB, GLTF, OBJ, STL or PLY file.' });
