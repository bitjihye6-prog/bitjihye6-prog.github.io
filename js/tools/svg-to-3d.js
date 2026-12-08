/* SVG to 3D: SVGLoader shapes extruded into a model. The SVG is read as data (never shown as a page). */
import { $, status, pickFiles, listFile } from './kit.js';
import { Viewer, THREE, exportModel } from './three-kit.js';
import { wire, material, baseName } from './three-ui.js';
import { showResult, fmtSize } from './common.js';
let v = null, file = null, data = null, model = null, tm = 0;
pickFiles(f => /svg/.test(f.type) || /\.svg$/i.test(f.name), async ([f]) => {
  if (f.size > 10 * 1048576) return status('That SVG is too big.', true); const t = await f.text(); if (!/<svg[\s>]/i.test(t.slice(0, 5000))) return status('That file isn’t an SVG.', true);
  file = f; listFile(f); $('#opts').hidden = false; if (!v) { v = new Viewer($('#c3'), { bg: 'teal' }); $('#bg').value = 'teal'; wire(v, () => baseName(file)); }
  const { SVGLoader } = await import('/js/lib/three/addons/loaders/SVGLoader.js'); try { data = new SVGLoader().parse(t); } catch (e) { return status('That SVG couldn’t be read.', true); }
  build(true);
});
// SVG y points down: mirror the geometry and swap each triangle's corners so its faces still point outwards
function flipY(g) { g.scale(1, -1, 1); const g2 = g.index ? g.toNonIndexed() : g; for (const name of ['position', 'normal', 'uv']) { const a = g2.attributes[name]; if (!a) continue; const n = a.itemSize, arr = a.array; for (let i = 0; i < arr.length; i += 3 * n) for (let k = 0; k < n; k++) { const t = arr[i + n + k]; arr[i + n + k] = arr[i + 2 * n + k]; arr[i + 2 * n + k] = t; } } g2.computeVertexNormals(); return g2; }
async function build(reframe) {
  if (!data) return; const { SVGLoader } = await import('/js/lib/three/addons/loaders/SVGLoader.js');
  const grp = new THREE.Group(), depth = +$('#depth').value, bev = +$('#bevel').value / 10, one = $('#cm').value === 'one'; let n = 0;
  data.paths.forEach((p, i) => {
    const fill = p.userData.style && p.userData.style.fill, col = one ? $('#col').value : (fill && fill !== 'none' ? fill : p.color && p.color.getStyle ? '#' + p.color.getHexString() : '#7FE3D0');
    let shapes = fill === 'none' ? [] : SVGLoader.createShapes(p);
    if (!shapes.length && p.userData.style && p.userData.style.stroke && p.userData.style.stroke !== 'none') { // outlines become thin walls
      p.subPaths.forEach(sp => { const g = SVGLoader.pointsToStroke(sp.getPoints(), p.userData.style); if (g) { const m = new THREE.Mesh(flipY(g), material(THREE, $('#mat').value, one ? $('#col').value : p.userData.style.stroke)); grp.add(m); n++; } }); return; }
    shapes.forEach(s => { const g = new THREE.ExtrudeGeometry(s, { depth: depth + i * .01, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * .6, bevelSegments: 3, curveSegments: 16 }); const m = new THREE.Mesh(flipY(g), material(THREE, $('#mat').value, col)); grp.add(m); n++; });
  });
  if (!n) return status('No filled shapes were found in this SVG.', true); status('');
  const box = new THREE.Box3().setFromObject(grp), s = box.getSize(new THREE.Vector3()), k = 2 / Math.max(s.x, s.y, 1e-6); grp.scale.multiplyScalar(k);
  const holder = new THREE.Group(); holder.add(grp); model = holder; v.set(holder); if (reframe) v.frame([.3, .2, 1]);
}
['#depth', '#bevel', '#mat', '#cm', '#col'].forEach(s => $(s).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => build(false), 150); }));
$('#glb').addEventListener('click', async () => { if (!model) return; const b = await exportModel(model, 'glb'); showResult(b, baseName(file) + '-3d.glb', '3D model ready', fmtSize(b.size)); });
$('#stl').addEventListener('click', async () => { if (!model) return; const w = Math.max(1, +$('#mm').value || 60), b = await exportModel(model, 'stl', { mm: w / Math.max(v.size.x, 1e-6) }); showResult(b, baseName(file) + '.stl', 'Ready to print', w + ' mm wide · ' + fmtSize(b.size)); });
