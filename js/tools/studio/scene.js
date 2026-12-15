/* 3D Studio scene: the plain-data scene and how it becomes three.js objects at any moment in time.
   Shapes, 3D text, models, photo cards, lights and a posable mannequin; keyframes and camera moves. */
import { THREE, font3d } from '../three-kit.js';

let seq = 1; export const sid = p => p + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
export const D2R = Math.PI / 180;
export function newScene() { return { v: 1, ratio: '16:9', dur: 5, fps: 30, world: { sky: 'teal', ground: true, groundColor: '#1a2630', fog: 0, light: 'studio' }, cam: { fov: 35, p: [6, 3.2, 8], target: [0, 1, 0], kf: [], move: null, amount: 1, shake: 0 }, objs: [] }; }
export const SHAPES = { box: 'Cube', sphere: 'Sphere', cylinder: 'Cylinder', cone: 'Cone', torus: 'Ring', capsule: 'Capsule', plane: 'Floor tile', pyramid: 'Pyramid', knot: 'Knot' };
export function newObj(type, over = {}) {
  const base = { id: sid('o'), type, name: SHAPES[type] || ({ text: '3D text', model: 'Model', image: 'Photo card', mannequin: 'Mannequin', light: 'Light' })[type] || type, p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1],
    mat: { color: '#7FE3D0', finish: 'gloss', glow: 0, opacity: 1 }, kf: [], visible: true };
  if (type === 'text') Object.assign(base, { text: { str: 'Hello', font: 'Archivo Black', depth: .3, bevel: .04 } });
  if (type === 'mannequin') Object.assign(base, { mat: { color: '#d8dde3', finish: 'clay', glow: 0, opacity: 1 }, pose: 'stand', action: null, speed: 1 });
  if (type === 'light') Object.assign(base, { light: { kind: 'point', color: '#ffd9a8', power: 30 }, p: [2, 3, 2] });
  return Object.assign(base, over);
}

// ── finishes ──
export const FINISH = { gloss: 'Glossy', matte: 'Matte', metal: 'Metal', chrome: 'Chrome', glass: 'Glass', glow: 'Glowing', clay: 'Clay', plastic: 'Plastic' };
export function makeMat(m, map) {
  const c = new THREE.Color(m.color || '#ffffff'), o = { color: c, map: map || null, transparent: (m.opacity ?? 1) < 1, opacity: m.opacity ?? 1, side: map ? THREE.DoubleSide : THREE.FrontSide };
  let mat;
  switch (m.finish) {
    case 'matte': mat = new THREE.MeshStandardMaterial({ ...o, roughness: .9 }); break;
    case 'metal': mat = new THREE.MeshStandardMaterial({ ...o, roughness: .32, metalness: 1 }); break;
    case 'chrome': mat = new THREE.MeshStandardMaterial({ ...o, color: c.clone().lerp(new THREE.Color('#fff'), .55), roughness: .04, metalness: 1 }); break;
    case 'glass': mat = new THREE.MeshPhysicalMaterial({ ...o, roughness: .04, transmission: .96, thickness: .6, ior: 1.45, transparent: false }); break;
    case 'clay': mat = new THREE.MeshStandardMaterial({ ...o, roughness: 1 }); break;
    case 'plastic': mat = new THREE.MeshPhysicalMaterial({ ...o, roughness: .45, clearcoat: .3 }); break;
    case 'glow': mat = new THREE.MeshStandardMaterial({ ...o, emissive: c, emissiveIntensity: 2.2, roughness: .5 }); break;
    default: mat = new THREE.MeshPhysicalMaterial({ ...o, roughness: .16, metalness: .05, clearcoat: 1, clearcoatRoughness: .08 });
  }
  if (m.glow && m.finish !== 'glow') { mat.emissive = c; mat.emissiveIntensity = m.glow * 2; }
  return mat;
}

// ── mannequin: joints are groups; limbs are capsules ──
const J = ['hips', 'spine', 'chest', 'neck', 'head', 'lSh', 'lEl', 'lHa', 'rSh', 'rEl', 'rHa', 'lHip', 'lKn', 'lFt', 'rHip', 'rKn', 'rFt'];
export const JOINT_NAMES = { hips: 'Hips', spine: 'Waist', chest: 'Chest', head: 'Head', lSh: 'Left shoulder', lEl: 'Left elbow', rSh: 'Right shoulder', rEl: 'Right elbow', lHip: 'Left hip', lKn: 'Left knee', rHip: 'Right hip', rKn: 'Right knee' };
function mannequin(mat) {
  const g = {}, root = new THREE.Group(), seg = (len, rad) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, Math.max(.01, len - rad * 2), 6, 14), mat); m.position.y = -len / 2; m.castShadow = true; return m; };
  const add = (name, parent, pos, mesh) => { const j = new THREE.Group(); j.name = name; j.position.set(...pos); parent.add(j); if (mesh) j.add(mesh); g[name] = j; return j; };
  add('hips', root, [0, .98, 0]); const pel = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 14), mat); pel.scale.set(1.15, .7, .8); g.hips.add(pel);
  add('spine', g.hips, [0, .06, 0]); const ab = seg(.26, .12); ab.position.y = .13; g.spine.add(ab);
  add('chest', g.spine, [0, .26, 0]); const ch = new THREE.Mesh(new THREE.SphereGeometry(.18, 22, 16), mat); ch.scale.set(1.15, 1, .75); ch.position.y = .1; g.chest.add(ch);
  add('neck', g.chest, [0, .27, 0]); const nk = seg(.1, .05); nk.position.y = .05; g.neck.add(nk);
  add('head', g.neck, [0, .1, 0]); const hd = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 18), mat); hd.scale.set(.9, 1.15, 1); hd.position.y = .11; g.head.add(hd);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.02, .05, 10), mat); nose.rotation.x = Math.PI / 2; nose.position.set(0, .1, .11); g.head.add(nose);   // shows which way it faces
  [['l', 1], ['r', -1]].forEach(([s, x]) => {
    add(s + 'Sh', g.chest, [.2 * x, .2, 0], seg(.3, .05)); add(s + 'El', g[s + 'Sh'], [0, -.3, 0], seg(.27, .045)); add(s + 'Ha', g[s + 'El'], [0, -.28, 0]); const h = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), mat); h.scale.set(.8, 1.2, .5); h.position.y = -.05; g[s + 'Ha'].add(h);
    add(s + 'Hip', g.hips, [.1 * x, -.05, 0], seg(.44, .07)); add(s + 'Kn', g[s + 'Hip'], [0, -.44, 0], seg(.43, .055)); add(s + 'Ft', g[s + 'Kn'], [0, -.43, 0]); const f = new THREE.Mesh(new THREE.BoxGeometry(.09, .06, .22), mat); f.position.set(0, -.03, .06); g[s + 'Ft'].add(f);
  });
  root.userData.joints = g; return root;
}
// poses: joint -> [x, y, z] degrees (x swings forward/back, z swings out to the side)
export const POSES = {
  stand: { lSh: [0, 0, 8], rSh: [0, 0, -8], lEl: [-8, 0, 0], rEl: [-8, 0, 0] },
  tpose: { lSh: [0, 0, 88], rSh: [0, 0, -88] },
  wave: { lSh: [0, 0, 8], rSh: [0, 0, -150], rEl: [0, 0, -25], lEl: [-8, 0, 0] },
  hero: { lSh: [0, 0, 25], rSh: [0, 0, -25], lEl: [-70, 0, -40], rEl: [-70, 0, 40], chest: [-4, 0, 0], lHip: [0, 0, 6], rHip: [0, 0, -6] },
  point: { rSh: [-85, 0, 0], lSh: [0, 0, 8], lEl: [-8, 0, 0], head: [0, -10, 0] },
  think: { rSh: [-30, 0, -10], rEl: [-130, 0, 0], lSh: [-20, 0, 5], lEl: [-80, 30, 0], head: [8, 0, 6] },
  sit: { hips: [0, 0, 0], lHip: [-90, 0, 4], rHip: [-90, 0, -4], lKn: [90, 0, 0], rKn: [90, 0, 0], lSh: [-20, 0, 6], rSh: [-20, 0, -6], lEl: [-40, 0, 0], rEl: [-40, 0, 0] },
  cheer: { lSh: [0, 0, 150], rSh: [0, 0, -150], lEl: [0, 0, 15], rEl: [0, 0, -15], head: [-10, 0, 0] },
  run: { lHip: [-45, 0, 0], lKn: [60, 0, 0], rHip: [30, 0, 0], rKn: [20, 0, 0], lSh: [40, 0, 8], rSh: [-50, 0, -8], lEl: [-80, 0, 0], rEl: [-80, 0, 0], chest: [10, 0, 0] },
  phone: { rSh: [-35, 0, -10], rEl: [-115, 0, 0], lSh: [-30, 0, 10], lEl: [-105, 0, 0], head: [22, 0, 0] },
};
export const ACTIONS = { none: 'Still', walk: 'Walk', run: 'Run', wave: 'Wave', dance: 'Dance', jump: 'Jump', turn: 'Look around', idle: 'Breathe' };
function poseMannequin(root, d, t) {
  const g = root.userData.joints, P = d.pose === 'custom' ? (d.joints || {}) : { ...(POSES[d.pose] || POSES.stand), ...(d.joints || {}) }, sp = d.speed || 1, w = t * sp * Math.PI * 2;
  J.forEach(n => { const r = P[n] || [0, 0, 0]; g[n].rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R); }); g.hips.position.y = d.pose === 'sit' ? .55 : .98;
  let fwd = 0; const s = Math.sin, c = Math.cos;
  switch (d.action) {
    case 'walk': { const a = 28; g.lHip.rotation.x = -s(w) * a * D2R; g.rHip.rotation.x = s(w) * a * D2R; g.lKn.rotation.x = Math.max(0, s(w + 1.6)) * 45 * D2R; g.rKn.rotation.x = Math.max(0, -s(w + 1.6)) * 45 * D2R;
      g.lSh.rotation.x = s(w) * 25 * D2R; g.rSh.rotation.x = -s(w) * 25 * D2R; g.lEl.rotation.x = -20 * D2R; g.rEl.rotation.x = -20 * D2R; g.hips.position.y = .98 + Math.abs(c(w)) * .03; g.chest.rotation.y = s(w) * .08; fwd = t * sp * 1.3; break; }
    case 'run': { g.lHip.rotation.x = -s(w * 1.4) * 50 * D2R; g.rHip.rotation.x = s(w * 1.4) * 50 * D2R; g.lKn.rotation.x = (40 + s(w * 1.4 + 1.6) * 50) * D2R; g.rKn.rotation.x = (40 - s(w * 1.4 + 1.6) * 50) * D2R;
      g.lSh.rotation.x = s(w * 1.4) * 55 * D2R; g.rSh.rotation.x = -s(w * 1.4) * 55 * D2R; g.lEl.rotation.x = g.rEl.rotation.x = -85 * D2R; g.chest.rotation.x = 12 * D2R; g.hips.position.y = .95 + Math.abs(c(w * 1.4)) * .08; fwd = t * sp * 3.6; break; }
    case 'wave': g.rSh.rotation.set(0, 0, -150 * D2R); g.rEl.rotation.z = (-25 + s(w * 2) * 25) * D2R; break;
    case 'dance': g.hips.position.y = .96 + Math.abs(s(w * 2)) * .06; g.hips.rotation.y = s(w) * .3; g.lSh.rotation.set(0, 0, (90 + s(w * 2) * 50) * D2R); g.rSh.rotation.set(0, 0, (-90 + s(w * 2 + 1) * 50) * D2R); g.lKn.rotation.x = Math.abs(s(w * 2)) * 30 * D2R; g.rKn.rotation.x = Math.abs(s(w * 2 + 1.5)) * 30 * D2R; g.head.rotation.z = s(w * 2) * .15; break;
    case 'jump': { const ph = (t * sp) % 1.2, h = ph < .8 ? s(ph / .8 * Math.PI) : 0; g.hips.position.y = .98 + h * .6 - (ph > .8 ? s((ph - .8) / .4 * Math.PI) * .15 : 0); g.lSh.rotation.z = (8 + h * 140) * D2R; g.rSh.rotation.z = -(8 + h * 140) * D2R; g.lKn.rotation.x = g.rKn.rotation.x = (1 - h) * 25 * D2R; break; }
    case 'turn': g.head.rotation.y = s(w * .5) * .9; g.chest.rotation.y = s(w * .5) * .3; break;
    case 'idle': g.chest.rotation.x = s(w * .5) * .03; g.head.rotation.x = s(w * .5 + 1) * .03; break;
  }
  return fwd;
}

// ── building three.js objects from the data ──
export async function build(d, assets) {
  let o;
  const mat = makeMat(d.mat, d.type === 'image' && assets.tex(d.media));
  switch (d.type) {
    case 'box': o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); o.position.y = .5; break;
    case 'sphere': o = new THREE.Mesh(new THREE.SphereGeometry(.5, 48, 32), mat); o.position.y = .5; break;
    case 'cylinder': o = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1, 48), mat); o.position.y = .5; break;
    case 'cone': o = new THREE.Mesh(new THREE.ConeGeometry(.5, 1, 48), mat); o.position.y = .5; break;
    case 'pyramid': o = new THREE.Mesh(new THREE.ConeGeometry(.6, 1, 4), mat); o.position.y = .5; o.rotation.y = Math.PI / 4; break;
    case 'torus': o = new THREE.Mesh(new THREE.TorusGeometry(.4, .14, 24, 64), mat); o.position.y = .55; break;
    case 'knot': o = new THREE.Mesh(new THREE.TorusKnotGeometry(.35, .11, 160, 20), mat); o.position.y = .6; break;
    case 'capsule': o = new THREE.Mesh(new THREE.CapsuleGeometry(.3, .6, 8, 24), mat); o.position.y = .6; break;
    case 'plane': o = new THREE.Mesh(new THREE.BoxGeometry(2, .04, 2), mat); o.position.y = .02; break;
    case 'image': { const a = assets.aspect(d.media) || 1; o = new THREE.Mesh(new THREE.PlaneGeometry(a >= 1 ? 1.6 : 1.6 * a, a >= 1 ? 1.6 / a : 1.6), mat); o.position.y = (a >= 1 ? 1.6 / a : 1.6) / 2 + .05; break; }
    case 'text': { const { TextGeometry } = await import('/js/lib/three/addons/geometries/TextGeometry.js'); const f = await font3d(d.text.font).catch(() => font3d('Montserrat'));
      const g = new TextGeometry(d.text.str || ' ', { font: f, size: .6, depth: d.text.depth ?? .3, curveSegments: 8, bevelEnabled: (d.text.bevel ?? .04) > 0, bevelThickness: d.text.bevel ?? .04, bevelSize: (d.text.bevel ?? .04) * .7, bevelSegments: 4 });
      g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y, -(bb.max.z + bb.min.z) / 2); o = new THREE.Mesh(g, mat); break; }
    case 'model': { const src = assets.model(d.media); o = src ? src.clone(true) : new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); if (src && d.recolor) o.traverse(m => { if (m.isMesh) m.material = mat; }); break; }
    case 'mannequin': o = mannequin(mat); break;
    case 'light': { const L = d.light, col = new THREE.Color(L.color); const l = L.kind === 'sun' ? new THREE.DirectionalLight(col, L.power / 10) : L.kind === 'spot' ? new THREE.SpotLight(col, L.power, 0, Math.PI / 6, .4, 1.5) : new THREE.PointLight(col, L.power, 0, 1.6);
      l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0005; o = l; const icon = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), new THREE.MeshBasicMaterial({ color: col })); icon.userData.editorOnly = true; o.add(icon); break; }
    default: o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  }
  const holder = new THREE.Group(); holder.add(o); holder.userData.id = d.id; holder.userData.kind = d.type; holder.userData.inner = o;
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.pick = d.id; } });
  return holder;
}
// ── where things are at time t ──
const lerp = (a, b, k) => a + (b - a) * k, ez = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
export function trs(d, t) {
  const K = d.kf; if (!K || !K.length) return { p: d.p, r: d.r, s: d.s };
  if (t <= K[0].t) return K[0]; if (t >= K[K.length - 1].t) return K[K.length - 1];
  for (let i = 1; i < K.length; i++) if (t <= K[i].t) { const a = K[i - 1], b = K[i], k = (b.ease === 'linear' ? x => x : ez)((t - a.t) / (b.t - a.t || 1)); return { p: a.p.map((v, j) => lerp(v, b.p[j], k)), r: a.r.map((v, j) => lerp(v, b.r[j], k)), s: a.s.map((v, j) => lerp(v, b.s[j], k)) }; }
  return K[K.length - 1];
}
export function setKey(d, t) { const v = trs(d, t), K = d.kf; const near = K.find(k => Math.abs(k.t - t) < .04); const key = { t: near ? near.t : t, p: [...v.p], r: [...v.r], s: [...v.s] }; if (near) Object.assign(near, key); else { K.push(key); K.sort((a, b) => a.t - b.t); } }
export function apply(holder, d, t) {
  const v = trs(d, t); holder.position.set(...v.p); holder.rotation.set(v.r[0] * D2R, v.r[1] * D2R, v.r[2] * D2R); holder.scale.set(...v.s); holder.visible = d.visible !== false;
  if (d.type === 'mannequin') { const fwd = poseMannequin(holder.userData.inner, d, t); holder.userData.inner.position.z = fwd; }
  if (d.spin) holder.userData.inner.rotation.y = t * d.spin * Math.PI * 2 / Math.max(.1, 1);
}

// ── camera ──
export const MOVES = { none: 'Still', orbit: 'Orbit around', dolly: 'Dolly in', pull: 'Pull back', crane: 'Crane up', pan: 'Pan sideways', push: 'Slow push-in', reveal: 'Rise and reveal', spiral: 'Spiral in', topdown: 'Top-down drop', vertigo: 'Dolly zoom (vertigo)', flyover: 'Fly over' };
export function camAt(S, t) {
  const C = S.cam, k = S.dur ? Math.min(1, Math.max(0, t / S.dur)) : 0, e = ez(k), A = C.amount ?? 1;
  let p = new THREE.Vector3(...C.p), tg = new THREE.Vector3(...C.target), fov = C.fov || 35;
  if (C.kf && C.kf.length) { const K = C.kf; if (t <= K[0].t) { p.set(...K[0].p); tg.set(...K[0].target); } else if (t >= K[K.length - 1].t) { p.set(...K[K.length - 1].p); tg.set(...K[K.length - 1].target); } else for (let i = 1; i < K.length; i++) if (t <= K[i].t) { const a = K[i - 1], b = K[i], q = ez((t - a.t) / (b.t - a.t || 1)); p.set(...a.p.map((v, j) => lerp(v, b.p[j], q))); tg.set(...a.target.map((v, j) => lerp(v, b.target[j], q))); break; } }
  else if (C.move && C.move !== 'none') {
    const off = p.clone().sub(tg), r = Math.hypot(off.x, off.z), a0 = Math.atan2(off.z, off.x), side = new THREE.Vector3(-off.z, 0, off.x).normalize();
    switch (C.move) {
      case 'orbit': { const a = a0 + e * Math.PI * .9 * A; p.set(tg.x + Math.cos(a) * r, p.y, tg.z + Math.sin(a) * r); break; }
      case 'dolly': p.lerp(tg, e * .45 * A); break;
      case 'pull': p.add(off.clone().multiplyScalar(e * .6 * A)); break;
      case 'crane': p.y += e * 3 * A; tg.y += e * .5 * A; break;
      case 'pan': p.addScaledVector(side, (e - .5) * 4 * A); tg.addScaledVector(side, (e - .5) * 4 * A); break;
      case 'push': p.lerp(tg, e * .25 * A); break;
      case 'reveal': p.y = lerp(tg.y + .3, p.y + 1.5 * A, e); break;
      case 'spiral': { const a = a0 + e * Math.PI * 1.2 * A, rr = r * (1 - .45 * e); p.set(tg.x + Math.cos(a) * rr, p.y - e * 1 * A, tg.z + Math.sin(a) * rr); break; }
      case 'vertigo': { const d0 = p.distanceTo(tg); p.lerp(tg, e * .55 * Math.min(A, 1.6)); fov = Math.min(110, 2 * Math.atan(Math.tan((C.fov || 35) * D2R / 2) * d0 / Math.max(.05, p.distanceTo(tg))) / D2R); break; }
      case 'flyover': p.addScaledVector(off.clone().setY(0).normalize(), -(e - .5) * r * 1.6 * A); p.y += 1.2 * A; tg.addScaledVector(off.clone().setY(0).normalize(), -(e - .5) * r * 1.2 * A); break;
      case 'topdown': p.set(tg.x + .01, lerp(p.y + 6 * A, p.y, e), tg.z + lerp(.01, off.z, e)); break;
    }
  }
  if (C.shake) { const s = C.shake * .03, n = i => Math.sin(t * (7.1 + i) + i * 13) * .6 + Math.sin(t * (13.3 + i * 2) + i * 7) * .4; p.add(new THREE.Vector3(n(1), n(2), n(3)).multiplyScalar(s * 2)); tg.add(new THREE.Vector3(n(4), n(5), n(6)).multiplyScalar(s * 3)); }
  return { p, tg, fov };
}

// ── world: sky, floor, fog and a light mood ──
export const SKIES = { teal: ['Teal night', '#0b2a3a', '#05090f'], studio: ['Studio', '#e9edf1', '#b8c2cc'], day: ['Day sky', '#7ec8ff', '#e8f6ff'], sunset: ['Sunset', '#ff9a6b', '#3b1d4a'], night: ['Night', '#0a1030', '#000005'], white: ['White', '#ffffff', '#f2f4f6'], black: ['Black', '#000000', '#000000'], green: ['Green screen', '#00b140', '#00b140'] };
export const MOODS = { studio: 'Studio', sunny: 'Sunny', soft: 'Cloudy', golden: 'Golden hour', night: 'Moonlight', neon: 'Neon', dramatic: 'Dramatic' };
export function skyTexture(key) { const [, a, b] = SKIES[key] || SKIES.teal, c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function mood(rig, key) {
  const M = { studio: [[4, 8, 6], '#ffffff', 2, '#ffffff', '#445566', .6, 1, []], sunny: [[6, 10, 3], '#fff1d6', 3.2, '#bfe3ff', '#6b5a40', .8, 1.1, []], soft: [[2, 10, 2], '#ffffff', .9, '#ffffff', '#8899aa', 1.3, 1, []],
    golden: [[-8, 2.2, 3], '#ffb066', 3.4, '#ffd6a8', '#3a2a40', .45, 1.05, []], night: [[-3, 6, -4], '#9fb8ff', 1, '#203060', '#05060a', .25, .7, []], dramatic: [[-6, 4, 1], '#ffffff', 3.5, '#000000', '#000000', .05, .9, []],
    neon: [[0, 8, 0], '#ffffff', .25, '#101020', '#000000', .2, 1, [['#7FE3D0', [-3, 2, 2]], ['#ff4fa3', [3, 2, -1]]]] }[key] || null;
  if (!M) return; const [d, kc, ki, sky, gnd, hi, exp, pts] = M;
  rig.key.position.set(...d); rig.key.color.set(kc); rig.key.intensity = ki; rig.hemi.color.set(sky); rig.hemi.groundColor.set(gnd); rig.hemi.intensity = hi; rig.renderer.toneMappingExposure = exp;
  rig.extra.forEach(l => rig.scene.remove(l)); rig.extra = pts.map(([c, p]) => { const l = new THREE.PointLight(new THREE.Color(c), 40, 0, 1.6); l.position.set(...p); rig.scene.add(l); return l; });
}
