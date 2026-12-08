/* 3D phone mockup: a phone body built here (rounded box, glass, camera bump) with the screenshot on its screen. */
import { $, el, status } from './kit.js';
import { Viewer, THREE } from './three-kit.js';
import { wire } from './three-ui.js';
import { oneImage } from './common.js';
let v = null, tex = null, ratio = 19.5 / 9, name = 'mockup';
function rounded(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function phone(color) {
  const W = 1, H = W * Math.min(2.3, Math.max(1.6, ratio)) + .08, D = .09, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(W, H, .13), { depth: D, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 4, curveSegments: 24 }), new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color), metalness: .6, roughness: .28, clearcoat: 1, clearcoatRoughness: .2 }));
  body.position.z = -D / 2; g.add(body);
  const sw = W - .07, sh = H - .07, sg = new THREE.ShapeGeometry(rounded(sw, sh, .1), 24), pos = sg.attributes.position, uv = [];
  for (let i = 0; i < pos.count; i++) uv.push(pos.getX(i) / sw + .5, pos.getY(i) / sh + .5); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const screen = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.z = D / 2 + .016; g.add(screen);
  const glass = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: .12, roughness: .02, metalness: 0, clearcoat: 1, color: 0xffffff, depthWrite: false })); glass.position.z = D / 2 + .018; g.add(glass);
  const isl = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .12, 6, 12), new THREE.MeshBasicMaterial({ color: 0x000000 })); isl.rotation.z = Math.PI / 2; isl.position.set(0, sh / 2 - .06, D / 2 + .019); g.add(isl);
  const bump = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(.38, .38, .09), { depth: .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 3 }), body.material); bump.position.set(-W / 2 + .26, H / 2 - .26, -D / 2 - .035); g.add(bump);
  [[-.07, .07], [.07, .07], [-.07, -.07]].forEach(([x, y]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .03, 32), new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, metalness: .5, roughness: .1, clearcoat: 1 })); l.rotation.x = Math.PI / 2; l.position.set(-W / 2 + .26 + x, H / 2 - .26 + y, -D / 2 - .05); g.add(l); });
  return g;
}
const ANG = { Front: [[0, 0, 0], [0, .1, 1]], 'Tilt left': [[0, .45, 0], [0, .15, 1]], 'Tilt right': [[0, -.45, 0], [0, .15, 1]], Hero: [[-.12, -.5, -.12], [.25, .2, 1]], 'Lying flat': [[-1.25, 0, .35], [0, 1.4, .9]], Back: [[0, Math.PI, 0], [0, .1, 1]] };
let ang = 'Hero';
function build() {
  if (!tex) return; const g = new THREE.Group(), p = phone($('#ph').value), [r] = ANG[ang]; p.rotation.set(...r); g.add(p);
  if ($('#two').checked) { const q = phone($('#ph').value); q.rotation.set(r[0], r[1] + .35, r[2]); q.position.set(.75, .12, -.55); g.add(q); }
  v.set(g); v.frame(ANG[ang][1]);
}
Object.keys(ANG).forEach(k => { const b = el('button', 'btn ghost sm', $('#angles'), k); b.type = 'button'; b.setAttribute('aria-pressed', k === ang); b.addEventListener('click', () => { ang = k; $('#angles').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); build(); }); });
oneImage((f, bmp) => {
  name = f.name.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} -]+/gu, '').slice(0, 40) + '-mockup'; ratio = bmp.height / bmp.width;
  const c = document.createElement('canvas'), k = Math.min(1, 2048 / Math.max(bmp.width, bmp.height)); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  if (tex) tex.dispose(); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  if (!v) { v = new Viewer($('#c3'), { bg: 'teal' }); $('#bg').value = 'teal'; wire(v, () => name); } status(''); build();
});
['#ph', '#two'].forEach(s => $(s).addEventListener('input', build));
