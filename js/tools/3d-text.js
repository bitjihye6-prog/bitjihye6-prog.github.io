/* 3D text maker: TextGeometry with fonts converted from OFL fonts (self-hosted). */
import { $, status } from './kit.js';
import { Viewer, THREE, font3d, fonts3d, exportModel } from './three-kit.js';
import { wire, material } from './three-ui.js';
import { showResult, fmtSize } from './common.js';
const fs = $('#font'); Object.keys(fonts3d).forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; fs.appendChild(o); }); fs.value = 'Archivo Black';
const v = new Viewer($('#c3'), { bg: 'teal' }); $('#bg').value = 'teal'; wire(v, () => name());
const name = () => ($('#t').value || '3d-text').replace(/[^\p{L}\p{N} -]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 40) || '3d-text';
let mesh = null, tm = 0, first = true, moved = false; v.ctl.addEventListener('start', () => { moved = true; });
async function build() {
  const txt = $('#t').value.slice(0, 40) || ' '; let font; try { font = await font3d(fs.value); } catch (e) { return status('The font couldn’t be loaded.', true); }
  const { TextGeometry } = await import('/js/lib/three/addons/geometries/TextGeometry.js');
  const size = 1, depth = +$('#depth').value / 100 * .8, bev = +$('#bevel').value / 100 * .12;
  const g = new TextGeometry(txt, { font, size, depth, curveSegments: 10, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * .7, bevelSegments: 5 }); g.center();
  const m = new THREE.Mesh(g, material(THREE, $('#mat').value, $('#col').value)); const grp = new THREE.Group(); m.position.y = 0; grp.add(m);
  if (mesh) { mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } mesh = grp; const keep = !first && moved; const cam = v.cam.position.clone(), tgt = v.ctl.target.clone(); v.set(grp);
  if (keep) { v.cam.position.copy(cam); v.ctl.target.copy(tgt); v.ctl.update(); } else v.frame([0.35, .25, 1]); first = false; status('');
}
['#t', '#font', '#depth', '#bevel', '#mat', '#col'].forEach(s => $(s).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(build, 120); }));
build();
$('#glb').addEventListener('click', async () => { const b = await exportModel(mesh, 'glb'); showResult(b, name() + '.glb', '3D model ready', fmtSize(b.size)); });
$('#stl').addEventListener('click', async () => { const s = v.size, mm = 100 / Math.max(s.x, .001), b = await exportModel(mesh, 'stl', { mm }); showResult(b, name() + '.stl', 'Ready to print', 'About 100 mm wide · ' + fmtSize(b.size)); });
