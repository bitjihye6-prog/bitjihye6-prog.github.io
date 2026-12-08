/* Shared by the 3D tools: a viewer (three.js r187, MIT, self-hosted), loaders, exporters, measurements and a turntable video.
   Files open in this tab and are never uploaded. */
import * as THREE from '/js/lib/three/three.module.js';
import { OrbitControls } from '/js/lib/three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from '/js/lib/three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from '/js/lib/three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeVertices };

export const BGS = { dark: { n: 'Dark', c: '#0b1219' }, studio: { n: 'Studio grey', c: '#d9dde2' }, white: { n: 'White', c: '#ffffff' }, teal: { n: 'Teal glow', grad: ['#0b2a3a', '#05090f'] }, sunset: { n: 'Sunset', grad: ['#ff9a8b', '#3b1d4a'] }, none: { n: 'See-through' } };

export class Viewer {
  constructor(canvas, { bg = 'dark', grid = false } = {}) {
    this.cv = canvas; this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(35, 1, .01, 1e5); this.cam.position.set(3, 2, 5);
    const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    this.key = new THREE.DirectionalLight(0xffffff, 1.6); this.key.position.set(4, 8, 6); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -.0004; this.key.shadow.normalBias = .02; this.scene.add(this.key);
    this.fill = new THREE.HemisphereLight(0xffffff, 0x334455, .5); this.scene.add(this.fill);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: .22 })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.receiveShadow = true; this.scene.add(this.shadow);
    this.grid = new THREE.GridHelper(10, 20, 0x4fb8d8, 0x2a3a48); this.grid.visible = grid; this.scene.add(this.grid);
    this.ctl = new OrbitControls(this.cam, canvas); this.ctl.enableDamping = true; this.ctl.addEventListener('change', () => this.dirty = true);
    this.root = new THREE.Group(); this.scene.add(this.root); this.spin = 0; this.dirty = true; this.setBg(bg);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement); this.resize();
    const loop = () => { requestAnimationFrame(loop); if (this.paused) return; if (this.spin) { this.root.rotation.y += this.spin * .01; this.dirty = true; } if (this.ctl.update() || this.dirty) { this.r.render(this.scene, this.cam); this.dirty = false; } }; loop();
  }
  resize() { const p = this.cv.parentElement.getBoundingClientRect(), w = Math.max(2, p.width), h = Math.max(2, p.height); this.r.setSize(w, h, false); this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }
  setBg(k) { const b = BGS[k] || BGS.dark; this.bgKey = k; if (k === 'none') this.scene.background = null; else if (b.grad) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, b.grad[0]); g.addColorStop(1, b.grad[1]); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.scene.background = t; } else this.scene.background = new THREE.Color(b.c); this.dirty = true; }
  light(k) { const L = { studio: [1.6, .5, [4, 8, 6]], soft: [.8, 1.1, [2, 6, 4]], dramatic: [2.8, .12, [-6, 4, 2]], top: [2, .4, [0, 10, .5]] }[k] || [1.6, .5, [4, 8, 6]]; this.key.intensity = L[0]; this.fill.intensity = L[1]; this.lightDir = L[2]; this.place(); this.dirty = true; }
  // put an object on the floor in the middle, and frame it
  set(obj) {
    this.root.clear(); this.root.rotation.set(0, 0, 0); if (!obj) { this.dirty = true; return; } this.root.add(obj);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3()); obj.position.sub(new THREE.Vector3(c.x, b.min.y, c.z)); this.size = b.getSize(new THREE.Vector3()); this.place(); this.frame();
  }
  place() { const s = this.size || new THREE.Vector3(1, 1, 1), m = Math.max(s.x, s.y, s.z) || 1, d = this.lightDir || [4, 8, 6]; this.key.position.set(d[0] * m / 2, d[1] * m / 2, d[2] * m / 2); const sc = this.key.shadow.camera; sc.left = sc.bottom = -m; sc.right = sc.top = m; sc.near = .01; sc.far = m * 20; sc.updateProjectionMatrix(); this.shadow.scale.set(m * 4, m * 4, 1); this.grid.scale.setScalar(m / 4); }
  frame(dir = [1, .6, 1.4]) { const s = this.size || new THREE.Vector3(1, 1, 1), m = Math.max(s.x, s.y, s.z) || 1, d = m / (2 * Math.tan(this.cam.fov * Math.PI / 360)) * 1.35 + m / 2; const v = new THREE.Vector3(...dir).normalize().multiplyScalar(d); this.ctl.target.set(0, s.y / 2, 0); this.cam.position.copy(this.ctl.target).add(v); this.cam.near = m / 1000; this.cam.far = m * 100; this.cam.updateProjectionMatrix(); this.ctl.update(); this.dirty = true; }
  snapshot(scale = 2, type = 'image/png') { const w = this.cv.width, h = this.cv.height; this.r.setPixelRatio(Math.min(4, (devicePixelRatio || 1) * scale)); this.resize(); this.r.render(this.scene, this.cam); return new Promise(res => this.cv.toBlob(b => { this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.resize(); void w; void h; res(b); }, type, .95)); }
  // a spinning video: the camera circles the model once
  async turntable({ seconds = 6, w = 1080, h = 1080, fps = 30, onTick } = {}) {
    this.paused = true; const old = { w: this.cv.style.width, h: this.cv.style.height, pr: this.r.getPixelRatio(), asp: this.cam.aspect };
    this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const t0 = this.cam.position.clone().sub(this.ctl.target), N = Math.round(seconds * fps);
    // fit the whole model in the video frame from every side, keeping the current height angle
    const rad = (this.size ? this.size.length() / 2 : 1), vf = this.cam.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * this.cam.aspect), dist = rad / Math.sin(Math.min(vf, hf)) * 1.08, el = Math.atan2(t0.y, Math.hypot(t0.x, t0.z));
    const r = Math.cos(el) * dist, y = Math.sin(el) * dist, a0 = Math.atan2(t0.z, t0.x);
    const frame = i => { const a = a0 + i / N * Math.PI * 2; this.cam.position.set(this.ctl.target.x + Math.cos(a) * r, this.ctl.target.y + y, this.ctl.target.z + Math.sin(a) * r); this.cam.lookAt(this.ctl.target); this.r.render(this.scene, this.cam); };
    try { return await encode(this.cv, w, h, fps, N, frame, onTick); }
    finally { this.r.setPixelRatio(old.pr); this.cam.aspect = old.asp; this.resize(); this.cam.position.copy(t0.add(this.ctl.target)); this.paused = false; this.dirty = true; }
  }
}
// frames to MP4 with WebCodecs (mp4-muxer), or WebM with MediaRecorder where WebCodecs can't
export async function encode(cv, w, h, fps, N, frame, onTick) {
  const cfgs = ['avc1.640033', 'avc1.640028', 'avc1.42E028'].map(codec => ({ codec, width: w, height: h, bitrate: w * h * fps * .12, framerate: fps, avc: { format: 'avc' } }));
  let cfg = null; if ('VideoEncoder' in window) for (const c of cfgs) { try { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; } } catch (e) { /* next */ } }
  if (cfg) { const { Muxer, ArrayBufferTarget } = await import('/js/lib/mp4-muxer.mjs'), mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
    const enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: () => {} }); enc.configure(cfg);
    for (let i = 0; i < N; i++) { frame(i); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close(); while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 2)); if (onTick && i % 4 === 0) onTick(i / N); }
    await enc.flush(); mux.finalize(); return { blob: new Blob([mux.target.buffer], { type: 'video/mp4' }), ext: 'mp4' }; }
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!type) throw new Error('This browser can’t make videos.');
  const st = cv.captureStream(0), tr = st.getVideoTracks()[0], rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: w * h * fps * .12 }), parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const done = new Promise(r => { rec.onstop = r; }); rec.start();
  for (let i = 0; i < N; i++) { frame(i); tr.requestFrame && tr.requestFrame(); await new Promise(r => setTimeout(r, 1000 / fps)); if (onTick) onTick(i / N); }
  rec.stop(); await done; return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' };
}

// ── opening models ──
export const MODEL_EXT = /\.(glb|gltf|obj|stl|ply)$/i;
export async function loadModel(files) {
  files = [...files]; const main = files.find(f => MODEL_EXT.test(f.name)); if (!main) throw new Error('Choose a GLB, GLTF, OBJ, STL or PLY file.');
  if (main.size > 300 * 1048576) throw new Error('That model is over 300 MB, too big for a browser.');
  const ext = main.name.split('.').pop().toLowerCase(), urls = new Map(files.map(f => [f.name, URL.createObjectURL(f)]));
  const mgr = new THREE.LoadingManager(); mgr.setURLModifier(u => { const n = decodeURIComponent(u.split('/').pop().split('?')[0]); return urls.get(n) || (u.startsWith('blob:') || u.startsWith('data:') ? u : 'about:blank'); });
  try {
    if (ext === 'glb' || ext === 'gltf') {
      const { GLTFLoader } = await import('/js/lib/three/addons/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('/js/lib/three/addons/libs/meshopt_decoder.module.js');
      const l = new GLTFLoader(mgr); l.setMeshoptDecoder(MeshoptDecoder);
      const g = await new Promise((res, rej) => l.load(urls.get(main.name), res, null, rej)).catch(e => { throw new Error(/draco/i.test(String(e && e.message)) ? 'This model is compressed with Draco, which isn’t supported here yet. Export it without Draco compression.' : 'That model couldn’t be opened. It may be damaged, or need files that weren’t chosen with it.'); });
      return { obj: g.scene, name: main.name, anims: g.animations };
    }
    if (ext === 'obj') { const { OBJLoader } = await import('/js/lib/three/addons/loaders/OBJLoader.js'); const o = new OBJLoader(mgr).parse(await main.text()); o.traverse(m => { if (m.isMesh && (!m.material || m.material.type === 'MeshPhongMaterial')) m.material = stdMat('#d7dde3'); }); return { obj: o, name: main.name }; }
    const buf = await main.arrayBuffer();
    if (ext === 'stl') { const { STLLoader } = await import('/js/lib/three/addons/loaders/STLLoader.js'); const g = new STLLoader().parse(buf); g.computeVertexNormals(); const m = new THREE.Mesh(g, g.hasColors ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }) : stdMat('#cfd6dd')); m.rotation.x = -Math.PI / 2; const grp = new THREE.Group(); grp.add(m); grp.userData.zUp = true; return { obj: grp, name: main.name, geo: g }; }
    if (ext === 'ply') { const { PLYLoader } = await import('/js/lib/three/addons/loaders/PLYLoader.js'); const g = new PLYLoader().parse(buf); if (!g.index && !g.attributes.normal) g.computeVertexNormals(); const isPts = !g.index && g.attributes.position.count % 3 !== 0; const m = isPts ? new THREE.Points(g, new THREE.PointsMaterial({ size: .01, vertexColors: !!g.attributes.color })) : new THREE.Mesh(g, g.attributes.color ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }) : stdMat('#cfd6dd')); return { obj: m, name: main.name }; }
  } finally { setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 30000); }
  throw new Error('That file type isn’t supported.');
}
export const stdMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: .45, metalness: .05, ...o });

// ── saving models ──
export async function exportModel(obj, fmt, { mm = 1 } = {}) {
  obj.updateMatrixWorld(true);
  if (fmt === 'glb') { const { GLTFExporter } = await import('/js/lib/three/addons/exporters/GLTFExporter.js'); const r = await new GLTFExporter().parseAsync(obj, { binary: true }); return new Blob([r], { type: 'model/gltf-binary' }); }
  if (fmt === 'obj') { const { OBJExporter } = await import('/js/lib/three/addons/exporters/OBJExporter.js'); return new Blob([new OBJExporter().parse(obj)], { type: 'text/plain' }); }
  // STL and PLY: baked into one mesh, Z up (3D-printing convention), scaled to millimetres
  const g = bake(obj, mm, true), m = new THREE.Mesh(g);
  if (fmt === 'stl') { const { STLExporter } = await import('/js/lib/three/addons/exporters/STLExporter.js'); return new Blob([new STLExporter().parse(m, { binary: true })], { type: 'model/stl' }); }
  if (fmt === 'ply') { const { PLYExporter } = await import('/js/lib/three/addons/exporters/PLYExporter.js'); return new Promise(res => new PLYExporter().parse(m, d => res(new Blob([d], { type: 'application/octet-stream' })), { binary: true })); }
  throw new Error('Unknown format');
}
// every mesh in world space, as one geometry (positions and normals only)
export function bake(obj, scale = 1, zUp = false) {
  const pos = [], rot = new THREE.Matrix4().makeRotationX(zUp ? Math.PI / 2 : 0), sm = new THREE.Matrix4().makeScale(scale, scale, scale); obj.updateMatrixWorld(true);
  obj.traverse(o => { if (!o.isMesh || !o.geometry) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.applyMatrix4(rot); g.applyMatrix4(sm); const p = g.attributes.position; for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals(); return out;
}
// size, volume, area, open edges: for 3D printing checks
export function measure(obj) {
  const g = bake(obj), p = g.attributes.position, n = p.count / 3; let vol = 0, area = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (let i = 0; i < n; i++) { a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1); c.fromBufferAttribute(p, i * 3 + 2); vol += a.dot(b.clone().cross(c)) / 6; area += ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2; }
  const gi = mergeVertices(g.deleteAttribute('normal') && g, 1e-5), idx = gi.index.array, edges = new Map();
  for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const u = idx[i + k], v = idx[i + (k + 1) % 3], key = u < v ? u * 4294967296 + v : v * 4294967296 + u; edges.set(key, (edges.get(key) || 0) + 1); }
  let open = 0, nonManifold = 0; edges.forEach(c => { if (c === 1) open++; else if (c > 2) nonManifold++; });
  const box = new THREE.Box3().setFromBufferAttribute(g.attributes.position);
  return { tris: n, verts: gi.attributes.position.count, volume: Math.abs(vol), area, size: box.getSize(new THREE.Vector3()), open, nonManifold, openGeo: openEdges(gi, edges) };
}
function openEdges(gi, edges) { const p = gi.attributes.position, idx = gi.index.array, pts = [], seen = new Set();
  for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const u = idx[i + k], v = idx[i + (k + 1) % 3], key = u < v ? u * 4294967296 + v : v * 4294967296 + u; if (edges.get(key) === 1 && !seen.has(key)) { seen.add(key); pts.push(p.getX(u), p.getY(u), p.getZ(u), p.getX(v), p.getY(v), p.getZ(v)); if (pts.length > 600000) return pts; } }
  return pts; }
export const fonts3d = { 'Montserrat': 'Montserrat', 'Bebas Neue': 'BebasNeue', 'Anton': 'Anton', 'Archivo Black': 'ArchivoBlack', 'Bangers': 'Bangers', 'Pacifico': 'Pacifico', 'Lobster': 'Lobster', 'Playfair Display': 'PlayfairDisplay' };
const fontCache = new Map();
export async function font3d(name) { if (fontCache.has(name)) return fontCache.get(name); const { FontLoader } = await import('/js/lib/three/addons/loaders/FontLoader.js'); const j = await (await fetch('/fonts/3d/' + fonts3d[name] + '.typeface.json')).json(), f = new FontLoader().parse(j); fontCache.set(name, f); return f; }
