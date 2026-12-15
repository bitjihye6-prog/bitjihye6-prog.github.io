/* 3D Studio: an easy 3D scene editor in this tab (three.js r187, self-hosted). Make a shot, then export an MP4 and its
   first and last frames for AI video apps. Files open as local blob: addresses; nothing is uploaded. Typed text is only drawn in 3D or set with textContent. */
import { THREE, loadModel, MODEL_EXT, exportModel, encode, fonts3d } from './three-kit.js';
import { OrbitControls } from '/js/lib/three/addons/controls/OrbitControls.js';
import { TransformControls } from '/js/lib/three/addons/controls/TransformControls.js';
import { RoomEnvironment } from '/js/lib/three/addons/environments/RoomEnvironment.js';
import { newScene, newObj, build, apply, setKey, trs, camAt, mood, skyTexture, makeMat, SHAPES, FINISH, POSES, ACTIONS, MOVES, SKIES, MOODS, JOINT_NAMES, D2R, sid } from './studio/scene.js';
import { download } from './common.js';
import { createPost, LOOKS, GRADES, isOn } from './studio/post.js';

document.body.dataset.noDrip = '1';
const $ = s => document.querySelector(s);
const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
const say = (t, bad) => { const s = $('#status'); s.textContent = t || ''; s.classList.toggle('err', !!bad); };
const fmt = s => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };

let S = newScene(), selId = null, t = 0, playing = false, camView = false;
// ── undo ──
const U = [], R = []; let last = JSON.stringify(S);
function commit() { const s = JSON.stringify(S); if (s === last) return; U.push(last); if (U.length > 60) U.shift(); R.length = 0; last = s; upd(); }
const upd = () => { $('#s-undo').disabled = !U.length; $('#s-redo').disabled = !R.length; };
async function restore(s) { S = JSON.parse(s); last = s; selId = null; await rebuildAll(); refresh(); upd(); }
$('#s-undo').addEventListener('click', () => { if (U.length) { R.push(last); restore(U.pop()); } }); $('#s-redo').addEventListener('click', () => { if (R.length) { U.push(last); restore(R.pop()); } });

// ── renderer, world, cameras ──
const cv = $('#s-cv'), stage = $('#s-stage');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .6;
const key = new THREE.DirectionalLight(0xffffff, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 60 }); scene.add(key); scene.add(key.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, .6); scene.add(hemi);
const rig = { renderer, scene, key, hemi, extra: [] }; const post = createPost(renderer);
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: '#1a2630', roughness: .95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const grid = new THREE.GridHelper(20, 40, 0x4fb8d8, 0x2a3a48); grid.material.transparent = true; grid.material.opacity = .35; grid.position.y = .002; grid.userData.editorOnly = true; scene.add(grid);
const ed = new THREE.PerspectiveCamera(40, 1, .02, 500); ed.position.set(8, 5, 10);
const shot = new THREE.PerspectiveCamera(35, 16 / 9, .02, 500);
const camHelper = new THREE.CameraHelper(shot); camHelper.userData.editorOnly = true; scene.add(camHelper);
const orbit = new OrbitControls(ed, cv); orbit.target.set(0, 1, 0); orbit.enableDamping = true;
const gizmo = new TransformControls(ed, cv); gizmo.setSize(1.1); const gh = gizmo.getHelper(); gh.userData.editorOnly = true; scene.add(gh);
gizmo.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; if (!e.value) { readBack(); commit(); } });
gizmo.addEventListener('objectChange', () => readBack(true));
const holders = new Map(), assets = { models: new Map(), tex: new Map(), files: new Map(),
  model: id => assets.models.get(id), tex: id => (assets.tex.get(id) || {}).t || null, aspect: id => (assets.tex.get(id) || {}).a || 1 };
let exporting = false; // while true, only the exporter draws on the canvas
function size() { if (exporting) return; const r = stage.getBoundingClientRect(), w = Math.max(2, r.width), h = Math.max(2, r.height); renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; ed.aspect = w / h; ed.updateProjectionMatrix(); }
new ResizeObserver(size).observe(stage); size();
const RATIO = { '16:9': 16 / 9, '9:16': 9 / 16, '1:1': 1, '4:5': .8, '2.39:1': 2.39 };
function world() {
  const W = S.world; scene.background = skyTexture(W.sky); ground.visible = !!W.ground; ground.material.color.set(W.groundColor || '#1a2630'); if (W.sky === 'green') { ground.material.color.set('#00b140'); }
  scene.fog = W.fog ? new THREE.Fog(new THREE.Color((SKIES[W.sky] || SKIES.teal)[2]), 4, 4 + (100 - W.fog) * .8) : null; mood(rig, W.light || 'studio');
}
let shotTg = new THREE.Vector3();
function setShot(time) { const { p, tg, fov } = camAt(S, time); shot.position.copy(p); shot.lookAt(tg); shotTg.copy(tg); shot.fov = fov || S.cam.fov; shot.aspect = RATIO[S.ratio] || 16 / 9; shot.updateProjectionMatrix(); camHelper.update(); }
function frame(time, forExport) {
  S.objs.forEach(d => { const h = holders.get(d.id); if (h) apply(h, d, time); });
  if (selId && !gizmo.dragging) { const h = holders.get(selId); if (h && gizmo.object !== h) gizmo.attach(h); }
  setShot(time);
  const showEd = !forExport && !camView; scene.traverse(o => { if (o.userData.editorOnly) o.visible = showEd && (o !== camHelper || true); });
  if (!showEd) gh.visible = false;
}
// the film look (post.js): focus distance, and where the light beams come from (the first lamp you placed, else the sun)
const look = () => S.look || (S.look = { ...LOOKS.clean[1] });
function lookOpts(time) { const L = look(); let focus = shot.position.distanceTo(shotTg);
  if (L.focus) { const h = holders.get(L.focus); if (h) { const b = new THREE.Box3().setFromObject(h); if (!b.isEmpty()) focus = shot.position.distanceTo(b.getCenter(new THREE.Vector3())); } }
  let light = null; const lamp = S.objs.find(d => d.type === 'light' && d.visible !== false && holders.get(d.id));
  if (lamp) { light = { pos: holders.get(lamp.id).getWorldPosition(new THREE.Vector3()), color: new THREE.Color(lamp.light.color) }; }
  else light = { pos: shot.position.clone().add(key.position.clone().normalize().multiplyScalar(300)), color: key.color.clone() };
  return { focus, light, time }; }
// draws the shot (with its film look when one is on) at w × h pixels into view { x, y, w, h } of the drawing buffer
function drawShot(w, h, view, time) { if (isOn(S.look)) post.render(scene, shot, look(), w, h, view, lookOpts(time)); else { renderer.setRenderTarget(null); if (view) { const pr = renderer.getPixelRatio(); renderer.setViewport(view.x / pr, view.y / pr, view.w / pr, view.h / pr); } renderer.render(scene, shot); } }
// letterbox the shot camera inside the preview when looking through it
function render() {
  if (camView || playing) { const r = stage.getBoundingClientRect(), a = RATIO[S.ratio] || 16 / 9; let w = r.width, h = r.width / a; if (h > r.height) { h = r.height; w = h * a; }
    renderer.setScissorTest(true); renderer.setClearColor(0x000000, 1); renderer.setViewport(0, 0, r.width, r.height); renderer.setScissor(0, 0, r.width, r.height); renderer.clear();
    renderer.setViewport((r.width - w) / 2, (r.height - h) / 2, w, h); renderer.setScissor((r.width - w) / 2, (r.height - h) / 2, w, h);
    if (isOn(S.look)) { const pr = renderer.getPixelRatio(), k = Math.min(1, 1600 / (w * pr)); post.render(scene, shot, look(), w * pr * k, h * pr * k, { x: (r.width - w) / 2 * pr, y: (r.height - h) / 2 * pr, w: w * pr, h: h * pr }, lookOpts(t)); } else renderer.render(scene, shot);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, r.width, r.height); }
  else renderer.render(scene, ed);
}
let p0 = 0, t0 = 0;
(function loop() { requestAnimationFrame(loop); if (playing) { t = t0 + (performance.now() - p0) / 1000; if (t >= S.dur) { t = S.dur; playing = false; syncPlay(); } $('#s-t').value = t; showTime(); } orbit.update(); if (!exporting) { frame(t); render(); } })();

// ── objects ──
const gen = new Map(); // only the newest rebuild of an object lands, so quick typing never leaves ghost copies
async function rebuild(d) { const g = (gen.get(d.id) || 0) + 1; gen.set(d.id, g); const h = await build(d, assets);
  if (gen.get(d.id) !== g || !find(d.id)) { dispose(h); return holders.get(d.id) || h; }
  const old = holders.get(d.id); if (old) { const was = gizmo.object === old; if (was) gizmo.detach(); scene.remove(old); dispose(old); if (was) { scene.add(h); gizmo.attach(h); } }
  holders.set(d.id, h); scene.add(h); apply(h, d, t); return h; }
async function rebuildAll() { holders.forEach(h => { scene.remove(h); dispose(h); }); holders.clear(); gizmo.detach(); for (const d of S.objs) await rebuild(d); world(); }
function dispose(h) { h.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); }
const find = id => S.objs.find(o => o.id === id);
// gizmo moved the holder: store it (as a keyframe at the playhead if the object is animated)
function readBack(live) { const d = find(selId), h = holders.get(selId); if (!d || !h) return; const p = h.position.toArray(), r = [h.rotation.x / D2R, h.rotation.y / D2R, h.rotation.z / D2R], s = h.scale.toArray();
  if (d.kf.length) { setKey(d, t); const k = d.kf.find(k => Math.abs(k.t - t) < .04); k.p = p; k.r = r; k.s = s; } else { d.p = p; d.r = r; d.s = s; } if (!live) renderKeys(); }
async function add(type, over = {}) { const d = newObj(type, over); if (!over.p && type !== 'light') { const tg = orbit.target; d.p = [Math.round(tg.x * 2) / 2, 0, Math.round(tg.z * 2) / 2]; for (let n = 0; n < 8 && S.objs.some(o => o.type !== 'light' && Math.hypot(o.p[0] - d.p[0], o.p[2] - d.p[2]) < 1.2); n++) d.p[0] += n % 2 ? -1.5 * (n + 1) : 1.5 * (n + 1); } S.objs.push(d); await rebuild(d); select(d.id); commit(); return d; }
function select(id) { selId = id && find(id) ? id : null; const h = holders.get(selId); if (h) gizmo.attach(h); else gizmo.detach(); closeSheet(); renderTools(); renderKeys(); }
// tap to select (a tap is a press that didn't move much, so orbiting doesn't select)
{ let down = null; cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || gizmo.dragging || camView) { down = null; return; } down = null;
    const r = cv.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), ray = new THREE.Raycaster(); ray.setFromCamera(m, ed);
    const hits = ray.intersectObjects([...holders.values()], true).filter(h => h.object.userData.pick || h.object.parent?.userData?.id); let id = null;
    for (const h of hits) { let o = h.object; while (o && !o.userData.id) o = o.parent; if (o) { id = o.userData.id; break; } }
    if (id !== selId) select(id); }); }

// ── tools and sheets ──
const tools = $('#s-tools'), sheet = $('#s-sheet'), body = $('#s-sh-body');
function tool(icon, label, fn, opt = {}) { const b = opt.for ? el('label', 'v-tool', tools) : el('button', 'v-tool', tools); if (opt.for) b.htmlFor = opt.for; else { b.type = 'button'; b.addEventListener('click', fn); } el('span', 'i', b, icon); el('span', 't', b, label); if (opt.on) b.classList.add('on'); if (opt.back) b.classList.add('back'); return b; }
function openSheet(title) { body.textContent = ''; $('#s-sh-title').textContent = title; sheet.hidden = false; return body; }
function closeSheet() { sheet.hidden = true; body.textContent = ''; }
$('#s-sh-done').addEventListener('click', () => { closeSheet(); commit(); });
function slider(p, label, val, min, max, step, fn, f = v => v) { const w = el('label', 'v-sl', p), top = el('div', '', w); el('span', '', top, label); const o = el('b', '', top, f(val)); const r = el('input', '', w); Object.assign(r, { type: 'range', min, max, step, value: val }); r.addEventListener('input', () => { o.textContent = f(+r.value); fn(+r.value); }); r.addEventListener('change', commit); return r; }
function choices(p, opts, cur, fn, cls = '') { const g = el('div', 'v-grid ' + cls, p); Object.entries(opts).forEach(([k, v]) => { const b = el('button', 'v-ch' + (k === cur ? ' on' : ''), g, typeof v === 'string' ? v : v[0]); b.type = 'button'; b.addEventListener('click', () => { g.querySelectorAll('.v-ch').forEach(x => x.classList.toggle('on', x === b)); fn(k); commit(); }); }); return g; }
function colors(p, label, cur, fn) { const w = el('div', 'v-sw', p); el('span', '', w, label); const row = el('div', '', w); ['#7FE3D0', '#4fb8d8', '#ffffff', '#d8dde3', '#20262c', '#FFE14D', '#ff9a3c', '#ff6a88', '#b388ff', '#8fff8a', '#c8a27a', '#0b2a3a'].forEach(c => { const b = el('button', cur === c ? 'on' : '', row); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.addEventListener('click', () => { row.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); fn(c); commit(); }); });
  const ci = el('input', '', row); ci.type = 'color'; ci.value = /^#[0-9a-f]{6}$/i.test(cur) ? cur : '#7fe3d0'; ci.addEventListener('input', () => fn(ci.value)); ci.addEventListener('change', commit); }
function renderTools() {
  tools.textContent = ''; const d = find(selId);
  if (!d) { tool('✦', 'Templates', openTemplates); tool('■', 'Shapes', openShapes); tool('A', '3D text', () => add('text')); tool('🧍', 'Mannequin', () => add('mannequin', { p: [0, 0, 0] }));
    tool('⬚', 'Model', null, { for: 's-model' }); tool('🖼', 'Photo card', null, { for: 's-photo' }); tool('💡', 'Light', () => add('light')); tool('🌍', 'World', openWorld); tool('🎥', 'Camera', openCamera); tool('🎬', 'Film look', openFilm);
    tool('☰', 'Objects', openObjects); tool('⏱', 'Length', openLength); tool('💾', 'Scenes', openScenes); return; }
  tool('‹', 'Back', () => select(null), { back: true });
  if (d.type === 'text') tool('✎', 'Text', () => openText(d)); if (d.type === 'mannequin') { tool('🧍', 'Pose', () => openPose(d)); tool('🏃', 'Action', () => openAction(d)); }
  if (d.type === 'light') tool('💡', 'Light', () => openLight(d)); else tool('🎨', 'Look', () => openLook(d));
  tool('✥', 'Move', () => setMode('translate'), { on: gizmo.mode === 'translate' }); tool('↻', 'Turn', () => setMode('rotate'), { on: gizmo.mode === 'rotate' }); tool('⤡', 'Size', () => setMode('scale'), { on: gizmo.mode === 'scale' });
  tool('◆', 'Keyframe', () => { setKey(d, t); commit(); renderKeys(); say('Keyframe at ' + fmt(t) + '. Move the time, then move the object, to animate it.'); }); if (d.kf.length) tool('⌫', 'Clear keys', () => { const v = trs(d, t); d.p = [...v.p]; d.r = [...v.r]; d.s = [...v.s]; d.kf = []; commit(); renderKeys(); renderTools(); });
  if (d.type !== 'light' && d.type !== 'mannequin') tool('⟳', d.spin ? 'Spin ✓' : 'Spin', () => { d.spin = d.spin ? 0 : .2; commit(); renderTools(); });
  tool('⬇', 'To floor', () => dropToFloor(d)); tool('⧉', 'Duplicate', async () => { const n = JSON.parse(JSON.stringify(d)); n.id = sid('o'); n.p = [d.p[0] + 1, d.p[1], d.p[2]]; n.kf.forEach(k => { k.p[0] += 1; }); S.objs.push(n); await rebuild(n); select(n.id); commit(); });
  tool(d.visible === false ? '◌' : '●', d.visible === false ? 'Show' : 'Hide', () => { d.visible = d.visible === false; commit(); renderTools(); });
  tool('🗑', 'Delete', () => { const h = holders.get(d.id); gizmo.detach(); if (h) { scene.remove(h); dispose(h); } holders.delete(d.id); S.objs = S.objs.filter(o => o !== d); select(null); commit(); });
}
function setMode(m) { gizmo.setMode(m); renderTools(); }
function dropToFloor(d) { const h = holders.get(d.id); if (!h) return; const b = new THREE.Box3().setFromObject(h); h.position.y -= b.min.y; selId = d.id; readBack(); commit(); }

function openShapes() { const b = openSheet('Shapes'); const g = el('div', 'v-grid', b); Object.entries(SHAPES).forEach(([k, n]) => { const x = el('button', 'v-ch', g, n); x.type = 'button'; x.addEventListener('click', () => add(k)); }); }
function openLook(d) { const b = openSheet('Look'); const re = () => rebuild(d);
  colors(b, 'Colour', d.mat.color, c => { d.mat.color = c; re(); }); choices(b, FINISH, d.mat.finish, k => { d.mat.finish = k; re(); });
  slider(b, 'Glow', d.mat.glow || 0, 0, 1, .05, v => { d.mat.glow = v; re(); }, v => Math.round(v * 100) + '%'); slider(b, 'See-through', 1 - (d.mat.opacity ?? 1), 0, .9, .05, v => { d.mat.opacity = 1 - v; re(); }, v => Math.round(v * 100) + '%');
  if (d.type === 'model') { const l = el('label', 'v-tg', b), i = el('input', '', l); i.type = 'checkbox'; i.checked = !!d.recolor; el('span', '', l, 'Use this colour instead of the model’s own'); i.addEventListener('change', () => { d.recolor = i.checked; re(); commit(); }); } }
function openText(d) { const b = openSheet('3D text'); const i = el('input', '', b); i.type = 'text'; i.maxLength = 40; i.value = d.text.str; let tm = 0; i.addEventListener('input', () => { d.text.str = i.value.slice(0, 40); clearTimeout(tm); tm = setTimeout(() => rebuild(d).then(h => { if (selId === d.id && h.parent) gizmo.attach(h); }), 200); }); i.addEventListener('change', commit);
  const fg = el('div', 'v-grid', b); Object.keys(fonts3d).forEach(f => { const x = el('button', 'v-ch' + (d.text.font === f ? ' on' : ''), fg, f); x.type = 'button'; x.addEventListener('click', () => { d.text.font = f; fg.querySelectorAll('.v-ch').forEach(y => y.classList.toggle('on', y === x)); rebuild(d).then(h => { if (selId === d.id && h.parent) gizmo.attach(h); }); commit(); }); });
  slider(b, 'Depth', d.text.depth, .02, 1.5, .02, v => { d.text.depth = v; clearTimeout(tm); tm = setTimeout(() => rebuild(d).then(h => { if (selId === d.id && h.parent) gizmo.attach(h); }), 150); }); slider(b, 'Rounded edges', d.text.bevel, 0, .12, .005, v => { d.text.bevel = v; clearTimeout(tm); tm = setTimeout(() => rebuild(d).then(h => { if (selId === d.id && h.parent) gizmo.attach(h); }), 150); }); }
function openPose(d) { const b = openSheet('Pose'); choices(b, Object.fromEntries(Object.keys(POSES).map(k => [k, k[0].toUpperCase() + k.slice(1).replace('tpose', 'T-pose')])), d.pose, k => { d.pose = k; d.joints = {}; openPose(d); });
  el('h4', '', b, 'Fine-tune'); d.joints = d.joints || {}; const base = POSES[d.pose] || {};
  Object.entries(JOINT_NAMES).forEach(([j, n]) => { const cur = d.joints[j] || base[j] || [0, 0, 0], axis = /Sh/.test(j) ? 2 : 0; slider(b, n + (axis === 2 ? ' (out)' : ' (forward)'), cur[axis] * (axis === 2 && j[0] === 'r' ? -1 : 1) * (axis === 0 ? -1 : 1), -180, 180, 1, v => { const c = [...cur]; c[axis] = v * (axis === 2 && j[0] === 'r' ? -1 : 1) * (axis === 0 ? -1 : 1); d.joints[j] = c; cur[axis] = c[axis]; }, v => v + '°'); }); }
function openAction(d) { const b = openSheet('Action'); choices(b, ACTIONS, d.action || 'none', k => { d.action = k === 'none' ? null : k; if (!playing) { t0 = 0; t = 0; playing = true; p0 = performance.now(); syncPlay(); } });
  slider(b, 'Speed', d.speed || 1, .3, 2.5, .05, v => { d.speed = v; }, v => v.toFixed(2) + '×'); el('p', 'note', b, 'Walk and Run move the mannequin forward the way it faces. Turn it with the Turn tool.'); }
function openLight(d) { const b = openSheet('Light'); const re = () => rebuild(d).then(h => { if (selId === d.id && h.parent) gizmo.attach(h); }); choices(b, { point: 'Bulb', spot: 'Spotlight', sun: 'Sun' }, d.light.kind, k => { d.light.kind = k; re(); });
  colors(b, 'Colour', d.light.color, c => { d.light.color = c; re(); }); slider(b, 'Brightness', d.light.power, 1, 150, 1, v => { d.light.power = v; re(); }); }
function openWorld() { const b = openSheet('World'); const W = S.world; el('h4', '', b, 'Sky'); choices(b, Object.fromEntries(Object.entries(SKIES).map(([k, v]) => [k, v[0]])), W.sky, k => { W.sky = k; world(); });
  el('h4', '', b, 'Light'); choices(b, MOODS, W.light, k => { W.light = k; world(); });
  const l = el('label', 'v-tg', b), i = el('input', '', l); i.type = 'checkbox'; i.checked = W.ground; el('span', '', l, 'Floor'); i.addEventListener('change', () => { W.ground = i.checked; world(); commit(); });
  colors(b, 'Floor colour', W.groundColor, c => { W.groundColor = c; world(); }); slider(b, 'Fog', W.fog || 0, 0, 95, 1, v => { W.fog = v; world(); }, v => v + '%');
  el('p', 'note', b, 'Tip: the Green screen sky makes a plain green background you can key out later.'); }
function openFilm() { const b = openSheet('Film look'); const L = look(); if (!camView) { camView = true; $('#s-cam').classList.add('on'); }
  el('p', 'note', b, 'How the camera sees your scene. You see it when you look through the camera, and in the video and pictures.');
  el('h4', '', b, 'Ready-made looks'); choices(b, Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, v[0]])), null, k => { Object.assign(L, LOOKS[k][1]); openFilm(); });
  slider(b, 'Glow (bloom)', L.bloom, 0, 100, 1, v => { L.bloom = v; }, v => v + '%');
  slider(b, 'Light beams', L.rays, 0, 100, 1, v => { L.rays = v; }, v => v + '%');
  el('p', 'note', b, 'Beams come from the first Light you placed, or from the sun of the World light. Fog under World and objects in front of the light make them stronger.');
  slider(b, 'Background blur (depth of field)', L.dof, 0, 100, 1, v => { L.dof = v; }, v => v + '%');
  el('h4', '', b, 'Keep in focus'); choices(b, Object.fromEntries([['', 'What the camera looks at'], ...S.objs.filter(d => d.type !== 'light').map(d => [d.id, d.name])]), L.focus || '', k => { L.focus = k || null; });
  el('h4', '', b, 'Colour'); choices(b, GRADES, L.grade || 'natural', k => { L.grade = k; });
  slider(b, 'Dark corners (vignette)', L.vignette, 0, 100, 1, v => { L.vignette = v; }, v => v + '%');
  slider(b, 'Film grain', L.grain, 0, 100, 1, v => { L.grain = v; }, v => v + '%');
  slider(b, 'Lens colour edges', L.fringe, 0, 100, 1, v => { L.fringe = v; }, v => v + '%'); }
function openCamera() { const b = openSheet('Camera'); const C = S.cam;
  const v = el('button', 'btn' + (camView ? '' : ' ghost'), b, camView ? 'Back to the editing view' : 'Look through the camera'); v.type = 'button'; v.addEventListener('click', () => { camView = !camView; $('#s-cam').classList.toggle('on', camView); openCamera(); });
  const set = el('button', 'btn ghost', b, 'Put the camera where I’m looking'); set.type = 'button'; set.addEventListener('click', () => { C.p = ed.position.toArray(); C.target = orbit.target.toArray(); if (C.kf.length) { const k = C.kf.find(k => Math.abs(k.t - t) < .04); if (k) { k.p = C.p; k.target = C.target; } } commit(); say('Camera placed.'); });
  el('h4', '', b, 'Camera move'); choices(b, MOVES, C.kf.length ? null : (C.move || 'none'), k => { C.move = k; C.kf = []; if (!camView) { camView = true; $('#s-cam').classList.add('on'); } play(true); });
  slider(b, 'Move amount', C.amount ?? 1, .2, 2.5, .05, x => { C.amount = x; }, x => x.toFixed(2) + '×'); slider(b, 'Handheld shake', C.shake || 0, 0, 1, .05, x => { C.shake = x; }, x => Math.round(x * 100) + '%');
  el('h4', '', b, 'Lens'); choices(b, { 75: 'Ultra-wide 14mm', 60: 'Wide 18mm', 45: '24mm', 35: '35mm', 25: '50mm', 15: 'Close-up 85mm', 10: 'Tele 135mm' }, String(C.fov), k => { C.fov = +k; });
  el('h4', '', b, 'Your own path'); el('p', 'note', b, 'Move the time, frame the view, then add a point. The camera glides between your points.');
  const kk = el('button', 'btn ghost sm', b, '◆ Add a camera point here (' + fmt(t) + ')'); kk.type = 'button'; kk.addEventListener('click', () => { const K = C.kf, k = { t, p: ed.position.toArray(), target: orbit.target.toArray() }; const n = K.findIndex(x => Math.abs(x.t - t) < .04); if (n >= 0) K[n] = k; else { K.push(k); K.sort((a, c) => a.t - c.t); } C.move = null; commit(); renderKeys(); openCamera(); });
  if (C.kf.length) { const c = el('button', 'btn ghost sm', b, 'Remove my camera points (' + C.kf.length + ')'); c.type = 'button'; c.addEventListener('click', () => { C.kf = []; commit(); renderKeys(); openCamera(); }); } }
function openObjects() { const b = openSheet('Objects'); if (!S.objs.length) el('p', 'note', b, 'Nothing here yet. Add a shape, text, a mannequin or a model.');
  S.objs.forEach(d => { const r = el('div', 'v-proj', b), n = el('input', '', r); n.type = 'text'; n.value = d.name; n.maxLength = 30; n.setAttribute('aria-label', 'Name'); n.addEventListener('change', () => { d.name = n.value.slice(0, 30); commit(); });
    const s = el('button', 'btn ghost sm', r, 'Select'); s.type = 'button'; s.addEventListener('click', () => select(d.id)); const h = el('button', 'btn ghost sm', r, d.visible === false ? 'Show' : 'Hide'); h.type = 'button'; h.addEventListener('click', () => { d.visible = d.visible === false; commit(); openObjects(); }); }); }
function openLength() { const b = openSheet('Length and shape'); choices(b, { 3: '3 s', 5: '5 s', 8: '8 s', 10: '10 s', 15: '15 s' }, String(S.dur), k => { S.dur = +k; $('#s-t').max = S.dur; showTime(); renderKeys(); });
  el('h4', '', b, 'Video shape'); choices(b, { '16:9': '16:9 wide', '9:16': '9:16 tall', '1:1': '1:1 square', '4:5': '4:5', '2.39:1': '2.39:1 cinema' }, S.ratio, k => { S.ratio = k; }); el('p', 'note', b, 'AI video apps usually make 5 or 10 second videos.'); }

// ── templates ──
const TPL = {
  product: ['Product turntable', () => ({ world: { sky: 'studio', ground: true, groundColor: '#dfe4e9', fog: 0, light: 'studio' }, cam: { fov: 35, p: [3.2, 2, 4.2], target: [0, .9, 0], kf: [], move: 'push', amount: 1.2, shake: 0 },
    objs: [newObj('cylinder', { name: 'Stand', p: [0, 0, 0], s: [1.4, .5, 1.4], mat: { color: '#ffffff', finish: 'matte', glow: 0, opacity: 1 } }), newObj('knot', { name: 'Product', p: [0, .55, 0], s: [1, 1, 1], spin: .2, mat: { color: '#7FE3D0', finish: 'chrome', glow: 0, opacity: 1 } })] })],
  walk: ['Character walking', () => ({ world: { sky: 'day', ground: true, groundColor: '#c8b89a', fog: 30, light: 'sunny' }, cam: { fov: 35, p: [3.5, 1.6, 5], target: [0, 1, 1], kf: [], move: 'pull', amount: 1, shake: .3 },
    objs: [newObj('mannequin', { name: 'Walker', p: [0, 0, -3], pose: 'stand', action: 'walk', speed: 1 }), newObj('box', { name: 'Box', p: [-2.5, 0, 0], s: [1, 1, 1], mat: { color: '#c8a27a', finish: 'matte', glow: 0, opacity: 1 } }), newObj('cylinder', { name: 'Post', p: [2.5, 0, -1], s: [.3, 3, .3], mat: { color: '#20262c', finish: 'metal', glow: 0, opacity: 1 } })] })],
  logo: ['Logo reveal', () => ({ world: { sky: 'black', ground: true, groundColor: '#05080b', fog: 0, light: 'neon' }, cam: { fov: 35, p: [0, .8, 6], target: [0, .7, 0], kf: [], move: 'reveal', amount: 1, shake: 0 },
    objs: [newObj('text', { name: 'Logo', p: [0, .3, 0], text: { str: 'drakiverse', font: 'Archivo Black', depth: .3, bevel: .03 }, mat: { color: '#d8dde3', finish: 'chrome', glow: 0, opacity: 1 } }), newObj('torus', { name: 'Ring', p: [0, -.2, -1.2], s: [5, 5, 1], r: [0, 0, 0], mat: { color: '#7FE3D0', finish: 'glow', glow: 1, opacity: 1 } })] })],
  room: ['Room fly-through', () => ({ world: { sky: 'white', ground: true, groundColor: '#b89a7a', fog: 0, light: 'golden' }, cam: { fov: 45, p: [0, 1.6, 6], target: [0, 1.1, 0], kf: [], move: 'dolly', amount: 1.3, shake: .15 },
    objs: [newObj('box', { name: 'Back wall', p: [0, 0, -3], s: [8, 3.2, .2], mat: { color: '#efe8df', finish: 'matte', glow: 0, opacity: 1 } }), newObj('box', { name: 'Left wall', p: [-4, 0, 0], s: [.2, 3.2, 6], mat: { color: '#e9e1d6', finish: 'matte', glow: 0, opacity: 1 } }),
      newObj('box', { name: 'Table', p: [0, 0, -.5], s: [2, .75, 1], mat: { color: '#8a5a3c', finish: 'gloss', glow: 0, opacity: 1 } }), newObj('sphere', { name: 'Lamp', p: [-.6, .75, -.5], s: [.35, .35, .35], mat: { color: '#ffd9a8', finish: 'glow', glow: 1, opacity: 1 } }),
      newObj('cylinder', { name: 'Vase', p: [.5, .75, -.4], s: [.25, .6, .25], mat: { color: '#7FE3D0', finish: 'glass', glow: 0, opacity: 1 } }), newObj('box', { name: 'Sofa', p: [-2.6, 0, -1.8], s: [1.2, .8, 2.4], mat: { color: '#3c5a6b', finish: 'matte', glow: 0, opacity: 1 } }),
      newObj('light', { name: 'Window light', p: [3, 2.6, 1], light: { kind: 'spot', color: '#ffd9a8', power: 60 } })] })],
  beams: ['Light beams in fog', () => { const o = [newObj('light', { name: 'Sun', p: [1.3, 4.6, -10], light: { kind: 'point', color: '#ffe2b0', power: 120 } })];
    for (let i = 0; i < 9; i++) o.push(newObj('cylinder', { name: 'Pillar ' + (i + 1), p: [(i % 3 - 1) * 2.4, 0, -2 - Math.floor(i / 3) * 2.4], s: [.35, 4.5, .35], mat: { color: '#2a2f33', finish: 'matte', glow: 0, opacity: 1 } }));
    o.push(newObj('mannequin', { name: 'Figure', p: [0, 0, 1.2], r: [0, 180, 0], pose: 'stand' }));
    return { world: { sky: 'night', ground: true, groundColor: '#14181b', fog: 55, light: 'dramatic' }, cam: { fov: 35, p: [0, 1.4, 7], target: [0, 1.8, -3], kf: [], move: 'push', amount: 1.2, shake: .1 }, look: { ...LOOKS.beams[1] }, objs: o }; }],
  city: ['City at night', () => { const o = []; let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (!x && z > -2) continue; const h = 1 + r() * 5.5, glow = r() < .18;
      o.push(newObj('box', { name: 'Building', p: [x * 1.6, 0, z * 1.6], s: [1.1, h, 1.1], mat: { color: glow ? (r() < .5 ? '#7FE3D0' : '#4fb8d8') : '#1b232b', finish: glow ? 'glow' : 'gloss', glow: glow ? .6 : 0, opacity: 1 } })); }
    return { world: { sky: 'night', ground: true, groundColor: '#0b1014', fog: 40, light: 'neon' }, cam: { fov: 45, p: [0, 9, 12], target: [0, 1.5, 0], kf: [], move: 'spiral', amount: 1, shake: 0 }, look: { ...LOOKS.night[1] }, objs: o }; }],
  vertigo: ['Dolly zoom', () => ({ world: { sky: 'sunset', ground: true, groundColor: '#3a2f2a', fog: 25, light: 'golden' }, cam: { fov: 25, p: [0, 1.5, 9], target: [0, 1.4, 0], kf: [], move: 'vertigo', amount: 1.3, shake: 0 }, look: { ...LOOKS.golden[1] },
    objs: [newObj('mannequin', { name: 'Hero', p: [0, 0, 0], r: [0, 0, 0], pose: 'stand' }), ...[-1, 1].flatMap(sd => [0, 1, 2, 3].map(i => newObj('box', { name: 'Wall', p: [sd * 2.2, 0, -2 - i * 3], s: [.4, 3.5 + i, 2.6], mat: { color: '#8a6a55', finish: 'matte', glow: 0, opacity: 1 } })))] })],
  empty: ['Empty scene', () => ({ world: { sky: 'teal', ground: true, groundColor: '#1a2630', fog: 0, light: 'studio' }, cam: { fov: 35, p: [6, 3.2, 8], target: [0, 1, 0], kf: [], move: null, amount: 1, shake: 0 }, objs: [] })],
};
function openTemplates() { const b = openSheet('Start from a template'); const g = el('div', 'v-grid', b); Object.entries(TPL).forEach(([k, [n, f]]) => { const x = el('button', 'v-ch', g, n); x.type = 'button'; x.addEventListener('click', () => useTemplate(f)); }); el('p', 'note', b, 'A template replaces the current scene. You can undo it.'); }
async function useTemplate(f) { const tpl = f(); if (!tpl.look) tpl.look = { ...LOOKS.clean[1] }; Object.assign(S, tpl); t = 0; selId = null; await rebuildAll(); ed.position.set(...tpl.cam.p).add(new THREE.Vector3(2, 1.5, 2)); orbit.target.set(...tpl.cam.target); commit(); refresh(); camView = true; $('#s-cam').classList.add('on'); closeSheet(); play(true); }

// ── files: models and photos ──
$('#s-model').addEventListener('change', async e => { const list = [...e.target.files]; e.target.value = ''; if (!list.length) return; say('Opening the model…');
  try { const r = await loadModel(list), id = sid('m'); r.obj.traverse(o => { if (o.geometry) o.userData.shared = true; }); assets.models.set(id, r.obj); const main = list.find(f => MODEL_EXT.test(f.name)); assets.files.set(id, { kind: 'model', files: list });
    const b = new THREE.Box3().setFromObject(r.obj), s = b.getSize(new THREE.Vector3()), k = 1.6 / Math.max(s.x, s.y, s.z, 1e-6), c = b.getCenter(new THREE.Vector3()); r.obj.position.set(-c.x, -b.min.y, -c.z); const wrap = new THREE.Group(); wrap.add(r.obj); assets.models.set(id, wrap);
    await add('model', { media: id, name: main.name.replace(/\.[^.]*$/, '').slice(0, 30), s: [k, k, k] }); say(''); } catch (err) { say(err.message, true); } });
$('#s-photo').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 2048 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const id = sid('m'); assets.tex.set(id, { t: tx, a: c.width / c.height }); assets.files.set(id, { kind: 'image', files: [f] }); await add('image', { media: id, name: f.name.replace(/\.[^.]*$/, '').slice(0, 30), mat: { color: '#ffffff', finish: 'matte', glow: 0, opacity: 1 } }); } catch (err) { say('That picture couldn’t be opened.', true); } });

// ── time ──
const tr = $('#s-t'); tr.max = S.dur; tr.addEventListener('input', () => { playing = false; t = +tr.value; syncPlay(); showTime(); });
function showTime() { $('#s-time').textContent = fmt(t) + ' / ' + fmt(S.dur); }
function play(fromStart) { if (fromStart) t = 0; if (t >= S.dur - .02) t = 0; t0 = t; p0 = performance.now(); playing = true; syncPlay(); }
const syncPlay = () => { $('#s-play').textContent = playing ? '❚❚' : '▶'; };
$('#s-play').addEventListener('click', () => { if (playing) { playing = false; syncPlay(); } else play(); });
$('#s-cam').addEventListener('click', () => { camView = !camView; $('#s-cam').classList.toggle('on', camView); });
['translate', 'rotate', 'scale'].forEach((m, i) => { const b = $('#s-m' + i); b.addEventListener('click', () => setMode(m)); });
function renderKeys() { const k = $('#s-keys'); k.textContent = ''; const d = find(selId), dur = S.dur || 1;
  (d ? d.kf : []).forEach(x => { const i = el('button', 'kf', k); i.type = 'button'; i.style.left = (x.t / dur * 100) + '%'; i.setAttribute('aria-label', 'Keyframe at ' + fmt(x.t)); i.addEventListener('click', () => { t = x.t; tr.value = t; showTime(); }); });
  S.cam.kf.forEach(x => { const i = el('button', 'kf cam', k); i.type = 'button'; i.style.left = (x.t / dur * 100) + '%'; i.setAttribute('aria-label', 'Camera point at ' + fmt(x.t)); i.addEventListener('click', () => { t = x.t; tr.value = t; showTime(); }); }); }

// ── export for AI video apps ──
$('#s-export').addEventListener('click', openExport);
function renderAt(w, h, time) { exporting = true; frame(time, true); const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); shot.aspect = w / h; shot.updateProjectionMatrix(); drawShot(w, h, null, time); return () => { exporting = false; renderer.setPixelRatio(pr); size(); }; }
const pngOf = (w, h, time) => new Promise(res => { const undo = renderAt(w, h, time); cv.toBlob(b => { undo(); res(b); }, 'image/png'); });
function openExport() { playing = false; syncPlay(); const b = openSheet('Export for AI video'), o = { res: 720, fps: 24, pic: 0 };
  el('h4', '', b, 'Quality'); choices(b, { 720: '720p', 1080: '1080p' }, '720', k => { o.res = +k; }); choices(b, { 24: '24 fps', 30: '30 fps' }, '24', k => { o.fps = +k; });
  el('h4', '', b, 'Start, end and single pictures'); choices(b, { 0: 'Same as video', 1440: '1440p sharp', 2160: '4K' }, '0', k => { o.pic = +k; });
  el('p', 'note', b, S.ratio + ' · ' + S.dur + ' seconds. Change these under Length.');
  const go = el('button', 'btn', b, 'Make video and start/end frames'); go.type = 'button'; const pr = el('div', 'v-prog', b), bar = el('i', '', pr); pr.hidden = true; const out = el('div', 'v-res', b);
  const one = el('button', 'btn ghost sm', b, 'Just this frame as a picture'); one.type = 'button'; one.addEventListener('click', async () => { const [w, h] = dims(o.res); download(await pngOf(...picDims(o), t), 'frame.png'); });
  const glb = el('button', 'btn ghost sm', b, 'Save the scene as a 3D file (GLB)'); glb.type = 'button'; glb.addEventListener('click', async () => { const g = new THREE.Group(); S.objs.forEach(d => { const h = holders.get(d.id); if (h && d.type !== 'light') { const c = h.clone(true); c.traverse(x => { if (x.userData.editorOnly) x.visible = false; }); g.add(c); } }); download(await exportModel(g, 'glb'), 'scene.glb'); });
  go.addEventListener('click', async () => { go.disabled = true; pr.hidden = false; out.textContent = ''; const [w, h] = dims(o.res), N = Math.round(S.dur * o.fps); say('Rendering…');
    try { const first = await pngOf(...picDims(o), 0), lastF = await pngOf(...picDims(o), S.dur), undo = renderAt(w, h, 0);
      const r = await encode(cv, w, h, o.fps, N, i => { frame(i / o.fps, true); shot.aspect = w / h; shot.updateProjectionMatrix(); renderer.setViewport(0, 0, w, h); drawShot(w, h, null, i / o.fps); }, p => { bar.style.width = Math.round(p * 100) + '%'; }); undo(); frame(t);
      say('Done! ' + w + ' × ' + h + ' · ' + (r.blob.size / 1048576).toFixed(1) + ' MB'); const v = el('video', 'v-out', out); v.src = URL.createObjectURL(r.blob); v.controls = true; v.playsInline = true; v.loop = true; requestAnimationFrame(() => out.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
      const row = el('div', 'v-row wrap', out); [['Video', r.blob, 'scene.' + r.ext], ['Start frame', first, 'start-frame.png'], ['End frame', lastF, 'end-frame.png']].forEach(([n, bl, fn]) => { const x = el('button', 'btn' + (n === 'Video' ? '' : ' ghost'), row, 'Save ' + n.toLowerCase()); x.type = 'button'; x.addEventListener('click', () => download(bl, fn)); });
      const g = el('ol', 'hf', out); ['Open your AI video app and start a new video from images.', 'For a shot that starts and ends like yours: upload Start frame and End frame, and describe the style (for example “photoreal, golden light, 35mm film”).', 'To copy the movement: use a feature that takes a reference or motion video, and upload the Video.', 'Your 3D scene sets the layout and camera move; the AI video app adds the realistic look.'].forEach(s => el('li', '', g, s));
    } catch (e) { exporting = false; size(); say(e.message || 'The video couldn’t be made.', true); }
    go.disabled = false; pr.hidden = true; bar.style.width = '0'; });
}
const picDims = o => { if (!o.pic) return dims(o.res); let [w, h] = dims(o.pic); const k = Math.min(1, 4096 / Math.max(w, h), (renderer.capabilities.maxTextureSize || 4096) / Math.max(w, h)); return [Math.round(w * k / 2) * 2, Math.round(h * k / 2) * 2]; };
const dims = r => { const a = RATIO[S.ratio] || 16 / 9; return a >= 1 ? [Math.round(r * a / 2) * 2, r] : [r, Math.round(r / a / 2) * 2]; };

// ── scenes saved on this device (only when asked) ──
function idb() { return new Promise((res, rej) => { const q = indexedDB.open('drakiverse-studio', 1); q.onupgradeneeded = () => { q.result.createObjectStore('scenes'); q.result.createObjectStore('files'); }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
const txp = (db, st, mode, fn) => new Promise((res, rej) => { const x = db.transaction(st, mode); fn(x); x.oncomplete = () => res(); x.onerror = () => rej(x.error); });
function openScenes() { const b = openSheet('Scenes'); el('p', 'note', b, 'Scenes are kept only in this browser on this device, and only when you tap Save.');
  const row = el('div', 'v-row', b), nm = el('input', '', row); nm.type = 'text'; nm.maxLength = 40; nm.value = 'My scene'; const sv = el('button', 'btn', row, 'Save'); sv.type = 'button';
  sv.addEventListener('click', async () => { try { const db = await idb(), ids = S.objs.map(o => o.media).filter(Boolean); await txp(db, ['files'], 'readwrite', x => ids.forEach(id => { const f = assets.files.get(id); if (f) x.objectStore('files').put(f, id); })); await txp(db, ['scenes'], 'readwrite', x => x.objectStore('scenes').put({ name: nm.value.slice(0, 40) || 'My scene', when: Date.now(), S }, nm.value.slice(0, 40) || 'My scene')); say('Saved on this device.'); openScenes(); } catch (e) { say('This browser didn’t allow saving.', true); } });
  idb().then(db => { const out = [], q = db.transaction('scenes').objectStore('scenes').openCursor(); q.onsuccess = async () => { const c = q.result; if (c) { out.push(c.value); c.continue(); return; } if (!out.length) return; el('h4', '', b, 'Saved');
    out.sort((a, c2) => c2.when - a.when).forEach(s => { const r = el('div', 'v-proj', b); el('span', '', r, s.name); el('small', '', r, new Date(s.when).toLocaleString()); const o = el('button', 'btn ghost sm', r, 'Open'); o.type = 'button';
      o.addEventListener('click', async () => { for (const d of s.S.objs) { if (!d.media || assets.files.has(d.media)) continue; const f = await new Promise(rs => { const g = db.transaction('files').objectStore('files').get(d.media); g.onsuccess = () => rs(g.result); g.onerror = () => rs(null); }); if (!f) continue;
        if (f.kind === 'model') { try { const r2 = await loadModel(f.files), bb = new THREE.Box3().setFromObject(r2.obj), c = bb.getCenter(new THREE.Vector3()); r2.obj.position.set(-c.x, -bb.min.y, -c.z); const w = new THREE.Group(); w.add(r2.obj); assets.models.set(d.media, w); assets.files.set(d.media, f); } catch (e) { /* skipped */ } }
        else { const bmp = await createImageBitmap(f.files[0]), cc = document.createElement('canvas'); cc.width = bmp.width; cc.height = bmp.height; cc.getContext('2d').drawImage(bmp, 0, 0); const tx = new THREE.CanvasTexture(cc); tx.colorSpace = THREE.SRGBColorSpace; assets.tex.set(d.media, { t: tx, a: bmp.width / bmp.height }); assets.files.set(d.media, f); } }
        U.push(last); await restore(JSON.stringify(s.S)); say('Opened.'); }); }); }; }).catch(() => {}); }

function refresh() { $('#s-t').max = S.dur; tr.value = t; showTime(); renderTools(); renderKeys(); world(); }
document.addEventListener('keydown', e => { if (/input|textarea|select/i.test(e.target.tagName)) return; if (e.key === 'g') setMode('translate'); else if (e.key === 'r') setMode('rotate'); else if (e.key === 's') setMode('scale'); else if (e.code === 'Space') { e.preventDefault(); $('#s-play').click(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); (e.shiftKey ? $('#s-redo') : $('#s-undo')).click(); } else if (e.key === 'Delete' && selId) [...tools.querySelectorAll('.v-tool')].find(x => x.textContent.includes('Delete'))?.click(); });
(async () => { await useTemplate(TPL.product[1]); U.length = 0; last = JSON.stringify(S); upd(); camView = false; $('#s-cam').classList.remove('on'); playing = false; syncPlay(); t = 1.5; tr.value = t; showTime(); })();
void makeMat;
