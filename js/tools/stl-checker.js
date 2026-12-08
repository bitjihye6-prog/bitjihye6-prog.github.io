/* STL checker: size, volume, weight, cost and open edges (holes), worked out from the mesh here. */
import { $, el, status, pickFiles, listFile, stats } from './kit.js';
import { Viewer, loadModel, MODEL_EXT, measure, THREE } from './three-kit.js';
let v = null, M = null, file = null;
pickFiles(f => MODEL_EXT.test(f.name), async list => {
  status('Checking…'); $('#opts').hidden = false; if (!v) { v = new Viewer($('#c3'), { grid: true }); }
  try { const r = await loadModel(list); file = list[0]; listFile(file); v.set(r.obj); M = measure(r.obj);
    if (M.openGeo.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.openGeo, 3)); const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xff3355 })); v.root.add(lines); }   // measured in world space, so no extra offset
    $('#unit').value = /\.stl$/i.test(file.name) ? '1' : '1000'; show(); status(''); } catch (e) { status(e.message, true); }
}, { bad: 'Choose an STL, OBJ, GLB or PLY file.' });
function show() {
  if (!M) return; const u = +$('#unit').value, s = M.size.clone().multiplyScalar(u), vol = M.volume * u * u * u / 1000, area = M.area * u * u / 100, g = vol * +$('#dens').value, cost = g / 1000 * (+$('#kg').value || 0);
  $('#info').textContent = ''; stats($('#info'), [['Size (mm)', [s.x, s.z, s.y].map(x => x.toFixed(1)).join(' × ')], ['Volume', vol.toFixed(1) + ' cm³'], ['Surface', area.toFixed(1) + ' cm²'], ['Weight solid', g.toFixed(0) + ' g'], ['Material cost', '≈ ' + cost.toFixed(2)], ['Triangles', M.tris.toLocaleString()]]);
  const vd = $('#verdict'); vd.textContent = ''; const ok = !M.open && !M.nonManifold, box = el('div', 'verdict ' + (ok ? 'ok' : 'warn'), vd);
  el('b', '', box, ok ? '✓ Watertight. This mesh has no holes, so it should slice cleanly.' : '⚠ This mesh has problems that can make slicing fail.');
  if (!ok) { el('p', 'note', box, (M.open ? M.open.toLocaleString() + ' open edges (holes, shown in red). ' : '') + (M.nonManifold ? M.nonManifold.toLocaleString() + ' edges shared by more than two faces. ' : '') + 'Most slicers can repair small holes; for big ones, fix the model in its 3D program.'); }
  if (s.x > 250 || s.y > 250 || s.z > 250) el('p', 'note', box, 'It’s bigger than 25 cm on one side, more than many printers can fit. Check the units above.');
  el('p', 'note', box, 'Weight is for a solid print. With 15–20% infill it’s usually about a third to a half of that.');
}
['#unit', '#dens', '#kg'].forEach(s => $(s).addEventListener('input', show));
