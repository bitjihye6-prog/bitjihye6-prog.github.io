/* Photo to lithophane: brightness becomes thickness (dark = thick). The mesh is a closed solid (front, back and sides), saved as a binary STL. */
import { $, status } from './kit.js';
import { Viewer, THREE } from './three-kit.js';
import { oneImage, showResult, fmtSize } from './common.js';
let v = null, img = null, name = 'lithophane', mesh = null, tm = 0;
oneImage((f, bmp) => { img = bmp; name = f.name.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} -]+/gu, '').slice(0, 40) + '-lithophane'; if (!v) { v = new Viewer($('#c3'), { bg: 'dark' }); } status(''); build(true); });
function grid() {
  const W = Math.max(20, Math.min(400, +$('#w').value || 100)), step = +$('#res').value, H = W * img.height / img.width, nx = Math.max(2, Math.round(W / step)), ny = Math.max(2, Math.round(H / step));
  const c = document.createElement('canvas'); c.width = nx; c.height = ny; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, nx, ny); const d = x.getImageData(0, 0, nx, ny).data;
  const tmin = Math.max(.4, +$('#tmin').value || .8), tmax = Math.max(tmin + .2, +$('#tmax').value || 3), bmm = Math.max(0, +$('#border').value || 0), bcells = Math.round(bmm / step), T = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4, l = (.299 * d[k] + .587 * d[k + 1] + .114 * d[k + 2]) / 255; const edge = i < bcells || j < bcells || i >= nx - bcells || j >= ny - bcells; T[j * nx + i] = edge ? tmax : tmin + (1 - l) * (tmax - tmin); }
  return { W, H, nx, ny, T, step };
}
// position of a grid point (front surface) on the chosen shape; back surface sits behind it
function shapeFn(kind, W, H) {
  if (kind === 'curve') { const R = W / Math.PI * 1.6; return (u, v2, t) => { const a = (u - .5) * W / R; return [Math.sin(a) * (R + t), v2 * H, Math.cos(a) * (R + t) - R]; }; }
  return (u, v2, t) => [(u - .5) * W, v2 * H, t];
}
function build(first) {
  if (!img) return; const { W, H, nx, ny, T } = grid(), kind = $('#shape').value, P = shapeFn(kind, W, H), pos = [], col = [], tmin = Math.min(...T), tmax = Math.max(...T);
  const round = kind === 'round', inside = (i, j) => !round || Math.hypot((i / (nx - 1) - .5) * W, (j / (ny - 1) - .5) * H) <= Math.min(W, H) / 2;
  const front = (i, j) => P(i / (nx - 1), 1 - j / (ny - 1), T[j * nx + i]), back = (i, j) => P(i / (nx - 1), 1 - j / (ny - 1), 0);
  // light shining through: thin parts glow warm, thick parts stay dark (used for the preview only)
  const glow = t => { const k = Math.pow(1 - (t - tmin) / Math.max(1e-6, tmax - tmin), 1.6); return [.08 + .92 * k, .06 + .82 * k, .04 + .62 * k]; }, DARK = [.05, .04, .03];
  const tri = (a, b, c, ca = DARK, cb = DARK, cc = DARK) => { pos.push(...a, ...b, ...c); col.push(...ca, ...cb, ...cc); }, quad = (a, b, c, d, cs) => { cs = cs || [DARK, DARK, DARK, DARK]; tri(a, b, c, cs[0], cs[1], cs[2]); tri(a, c, d, cs[0], cs[2], cs[3]); };
  const gc = (i, j) => glow(T[j * nx + i]);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { if (!(inside(i, j) && inside(i + 1, j) && inside(i, j + 1) && inside(i + 1, j + 1))) continue;
    quad(front(i, j), front(i, j + 1), front(i + 1, j + 1), front(i + 1, j), [gc(i, j), gc(i, j + 1), gc(i + 1, j + 1), gc(i + 1, j)]); quad(back(i, j), back(i + 1, j), back(i + 1, j + 1), back(i, j + 1));
    // side walls where the next cell is outside (or at the edge)
    const wall = (a1, a2, b1, b2) => quad(front(...a1), front(...a2), back(...a2), back(...a1));
    const out = (ii, jj) => ii < 0 || jj < 0 || ii >= nx - 1 || jj >= ny - 1 || !(inside(ii, jj) && inside(ii + 1, jj) && inside(ii, jj + 1) && inside(ii + 1, jj + 1));
    if (out(i, j - 1)) wall([i + 1, j], [i, j]); if (out(i, j + 1)) wall([i, j + 1], [i + 1, j + 1]); if (out(i - 1, j)) wall([i, j], [i, j + 1]); if (out(i + 1, j)) wall([i + 1, j + 1], [i + 1, j]); void wall; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const lit = $('#lit').checked; if (lit) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = lit ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: .7 });
  if (mesh) mesh.geometry.dispose(); mesh = new THREE.Mesh(g, mat); mesh.rotation.x = 0; const holder = new THREE.Group(); holder.add(mesh); holder.scale.setScalar(.02);
  v.set(holder); if (first) v.frame([0, .05, 1]); v.light('studio'); v.setBg(lit ? 'dark' : 'teal');
  $('#est').textContent = 'About ' + Math.round(W) + ' × ' + Math.round(H) + ' mm · ' + (pos.length / 9).toLocaleString() + ' triangles.';
}
['#shape', '#w', '#tmin', '#tmax', '#border', '#res', '#lit'].forEach(s => $(s).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => build(false), 250); }));
$('#go').addEventListener('click', async () => {
  if (!mesh) return; status('Saving…'); const { STLExporter } = await import('/js/lib/three/addons/exporters/STLExporter.js');
  const gg = mesh.geometry.clone(); gg.deleteAttribute('color'); const m = new THREE.Mesh(gg.rotateX(Math.PI / 2)), b = new Blob([new STLExporter().parse(m, { binary: true })], { type: 'model/stl' }); status('');
  showResult(b, name + '.stl', 'Lithophane ready to print', fmtSize(b.size));
});
