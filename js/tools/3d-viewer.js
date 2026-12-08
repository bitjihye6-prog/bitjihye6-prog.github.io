/* 3D model viewer. */
import { $, status, pickFiles, listFile, stats, fmtSize } from './kit.js';
import { Viewer, loadModel, MODEL_EXT, THREE } from './three-kit.js';
import { wire, baseName } from './three-ui.js';
let v = null, file = null;
pickFiles(f => MODEL_EXT.test(f.name) || /\.(bin|png|jpe?g|webp|ktx2)$/i.test(f.name), async list => {
  status('Opening…'); $('#opts').hidden = false; if (!v) { v = new Viewer($('#c3')); wire(v, () => baseName(file)); }
  try { const r = await loadModel(list); file = list.find(f => MODEL_EXT.test(f.name)); listFile(file); v.set(r.obj); status('');
    let tris = 0, meshes = 0; r.obj.traverse(o => { if (o.isMesh && o.geometry) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    const s = v.size; $('#info').textContent = ''; stats($('#info'), [['Triangles', Math.round(tris).toLocaleString()], ['Parts', String(meshes)], ['Size (units)', [s.x, s.y, s.z].map(x => +x.toPrecision(3)).join(' × ')], ['File', fmtSize(file.size)]].concat(r.anims && r.anims.length ? [['Animations', String(r.anims.length)]] : []));
    if (r.anims && r.anims.length) { const mix = new THREE.AnimationMixer(r.obj); r.anims.forEach(a => mix.clipAction(a).play()); const clk = new THREE.Clock(); const tick = () => { mix.update(clk.getDelta()); v.dirty = true; requestAnimationFrame(tick); }; tick(); }
  } catch (e) { status(e.message, true); }
}, { bad: 'Choose a GLB, GLTF, OBJ, STL or PLY file.' });
$('#wire').addEventListener('input', () => { if (!v) return; v.root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.wireframe = $('#wire').checked; }); }); v.dirty = true; });
