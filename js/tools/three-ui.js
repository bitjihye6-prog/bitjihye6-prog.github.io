/* Shared controls for the 3D tool pages: background, light, picture and spinning-video buttons. */
import { $, status } from './kit.js';
import { showResult, fmtSize, progress } from './common.js';
export function wire(v, name = () => 'model') {
  if ($('#bg')) $('#bg').addEventListener('input', () => v.setBg($('#bg').value));
  if ($('#light')) $('#light').addEventListener('input', () => v.light($('#light').value));
  if ($('#spin')) { const s = () => { v.spin = $('#spin').checked ? .6 : 0; }; $('#spin').addEventListener('input', s); s(); }
  if ($('#grid')) $('#grid').addEventListener('input', () => { v.grid.visible = $('#grid').checked; v.dirty = true; });
  if ($('#png')) $('#png').addEventListener('click', async () => { const b = await v.snapshot(2); showResult(b, name() + '.png', 'Picture ready', fmtSize(b.size)); });
  if ($('#vid')) $('#vid').addEventListener('click', async () => {
    const sh = $('#shape') ? $('#shape').value : 'sq', [w, h] = sh === 'tall' ? [1080, 1920] : sh === 'wide' ? [1920, 1080] : [1080, 1080], secs = $('#secs') ? +$('#secs').value : 6;
    $('#vid').disabled = true; status('Making the video…'); progress(0); const spin = v.spin; v.spin = 0;
    try { const r = await v.turntable({ seconds: secs, w, h, onTick: progress }); progress(null); status(''); showResult(r.blob, name() + '-spin.' + r.ext, 'Spinning video ready', w + '×' + h + ' · ' + secs + ' s · ' + fmtSize(r.blob.size)); }
    catch (e) { progress(null); status(e.message || 'The video couldn’t be made.', true); }
    v.spin = spin; $('#vid').disabled = false; });
}
export const baseName = f => (f && f.name ? f.name.replace(/\.[^.]*$/, '') : 'model').replace(/[^\p{L}\p{N} -]+/gu, '').trim().slice(0, 50) || 'model';
// finishes for generated models
export function material(THREE, kind, color) {
  const c = new THREE.Color(color);
  return { gloss: () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .18, metalness: .05, clearcoat: 1, clearcoatRoughness: .1 }), matte: () => new THREE.MeshStandardMaterial({ color: c, roughness: .85 }),
    metal: () => new THREE.MeshStandardMaterial({ color: c, roughness: .3, metalness: 1 }), chrome: () => new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color('#ffffff'), .6), roughness: .05, metalness: 1 }),
    glass: () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .05, transmission: .95, thickness: .5, ior: 1.45 }), clay: () => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }) }[kind]?.() || new THREE.MeshStandardMaterial({ color: c });
}
