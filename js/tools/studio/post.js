/* 3D Studio camera look: film effects drawn on the shot after the 3D render, all on this device.
   Bloom (bright things glow), light beams (rays from the sun or a lamp through fog and gaps), depth of field (the lens
   focuses on one distance and blurs the rest), colour grades, vignette, film grain and lens fringing.
   Used for the camera view, the video and the pictures; the editing view stays plain. */
import { THREE } from '../three-kit.js';

export const GRADES = { natural: 'Natural', cinematic: 'Cinematic', golden: 'Golden', cool: 'Cool night', faded: 'Soft and faded', vivid: 'Vivid', noir: 'Black and white' };
// contrast, saturation, shadow tint, highlight tint
const G = { natural: [1, 1, [0, 0, 0], [1, 1, 1]], cinematic: [1.12, .95, [0, .018, .03], [1.05, 1, .93]], golden: [1.06, 1.05, [.02, .008, 0], [1.1, 1, .82]],
  cool: [1.08, .9, [0, .012, .04], [.92, 1, 1.08]], faded: [.88, .85, [.035, .04, .045], [1, 1, .98]], vivid: [1.1, 1.3, [0, 0, 0], [1, 1, 1]], noir: [1.3, 0, [0, 0, 0], [1, 1, 1]] };
export const LOOKS = {
  clean: ['Clean', { bloom: 0, rays: 0, dof: 0, grade: 'natural', vignette: 0, grain: 0, fringe: 0 }],
  cinematic: ['Cinematic', { bloom: 25, rays: 0, dof: 15, grade: 'cinematic', vignette: 35, grain: 15, fringe: 10 }],
  dreamy: ['Dreamy', { bloom: 60, rays: 20, dof: 35, grade: 'faded', vignette: 25, grain: 10, fringe: 0 }],
  beams: ['Light beams', { bloom: 35, rays: 70, dof: 0, grade: 'cinematic', vignette: 40, grain: 12, fringe: 0 }],
  golden: ['Golden hour', { bloom: 40, rays: 45, dof: 20, grade: 'golden', vignette: 30, grain: 12, fringe: 5 }],
  night: ['Neon night', { bloom: 75, rays: 0, dof: 10, grade: 'cool', vignette: 45, grain: 18, fringe: 15 }],
  noir: ['Film noir', { bloom: 15, rays: 30, dof: 10, grade: 'noir', vignette: 55, grain: 35, fringe: 0 }],
};
export const isOn = L => !!L && (L.bloom || L.rays || L.dof || L.vignette || L.grain || L.fringe || (L.grade && L.grade !== 'natural'));

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const DEPTH = `uniform float near, far; float distAt(sampler2D d, vec2 uv){ float z = texture2D(d, uv).x * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }`;

export function createPost(renderer) {
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qs.add(quad);
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
  let W = 0, H = 0, main, dofT, lv = [], tmp = [], rayA, rayB;
  function alloc(w, h) { if (w === W && h === H) return; W = w; H = h; [main, dofT, rayA, rayB, ...lv, ...tmp].forEach(t => t && t.dispose());
    main = rt(w, h, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); dofT = rt(w, h);
    lv = []; tmp = []; for (let i = 1; i <= 5; i++) { const a = Math.max(1, w >> i), b = Math.max(1, h >> i); lv.push(rt(a, b)); tmp.push(rt(a, b)); }
    rayA = rt(Math.max(1, w >> 2), Math.max(1, h >> 2)); rayB = rt(Math.max(1, w >> 2), Math.max(1, h >> 2)); }
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); };

  const dof = mat(`uniform sampler2D tC, tD; uniform float focus, amount, aspect; varying vec2 vUv; ${DEPTH}
    float coc(float d){ return clamp(abs(d - focus) / max(d, .001) * amount, 0., 1.); }
    void main(){ float c0 = coc(distAt(tD, vUv)); vec3 acc = texture2D(tC, vUv).rgb; float wsum = 1.; float R = c0 * .018;
      if (R > .0004) for (int i = 1; i < 40; i++) { float fi = float(i), r = sqrt(fi / 40.) * R, a = fi * 2.39996; vec2 uv = vUv + vec2(cos(a) / aspect, sin(a)) * r;
        float cs = coc(distAt(tD, uv)); float w = smoothstep(0., 1., cs * .018 / max(r, 1e-5) + .25); acc += texture2D(tC, uv).rgb * w; wsum += w; }
      gl_FragColor = vec4(acc / wsum, 1.); }`, { tC: { value: null }, tD: { value: null }, focus: { value: 5 }, amount: { value: 0 }, aspect: { value: 1 }, near: { value: .02 }, far: { value: 500 } });
  const bright = mat(`uniform sampler2D tC; uniform float th; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tC, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = clamp((l - th) / max(l, 1e-4), 0., 1.); gl_FragColor = vec4(c * k, 1.); }`, { tC: { value: null }, th: { value: .9 } });
  const blur = mat(`uniform sampler2D tC; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tC, vUv).rgb * .227; c += (texture2D(tC, vUv + dir * 1.384).rgb + texture2D(tC, vUv - dir * 1.384).rgb) * .316; c += (texture2D(tC, vUv + dir * 3.23).rgb + texture2D(tC, vUv - dir * 3.23).rgb) * .07; gl_FragColor = vec4(c, 1.); }`, { tC: { value: null }, dir: { value: new THREE.Vector2() } });
  const rayMask = mat(`uniform sampler2D tC, tD; uniform vec2 lp; uniform float aspect; varying vec2 vUv; ${DEPTH}
    void main(){ float d = texture2D(tD, vUv).x; float sky = step(.9999, d); vec3 c = texture2D(tC, vUv).rgb; float l = dot(c, vec3(.3, .59, .11));
      float dist = length((vUv - lp) * vec2(aspect, 1.)); float fall = pow(clamp(1. - dist / 1.1, 0., 1.), 2.);
      float m = (sky * (.35 + 2.5 * (1. - smoothstep(0., .12, dist))) + smoothstep(.7, 2.2, l) * .8) * fall; gl_FragColor = vec4(vec3(m), 1.); }`, { tC: { value: null }, tD: { value: null }, lp: { value: new THREE.Vector2() }, aspect: { value: 1 }, near: { value: .02 }, far: { value: 500 } });
  const rays = mat(`uniform sampler2D tC; uniform vec2 lp; varying vec2 vUv;
    void main(){ vec2 st = (vUv - lp) / 72. * .95; vec2 uv = vUv; float il = 1., acc = 0.; for (int i = 0; i < 72; i++) { uv -= st; acc += texture2D(tC, uv).r * il; il *= .975; } gl_FragColor = vec4(vec3(acc / 72. * 2.2), 1.); }`, { tC: { value: null }, lp: { value: new THREE.Vector2() } });
  const fin = mat(`uniform sampler2D tC, b1, b2, b3, b4, b5, tR; uniform float bloom, raysK, exposure, contrast, sat, vig, grain, fringe, seed, aspect; uniform vec3 rayCol, lift, gain; varying vec2 vUv;
    vec3 comp(vec2 uv){ vec3 c = texture2D(tC, uv).rgb; vec3 b = texture2D(b1, uv).rgb * .5 + texture2D(b2, uv).rgb * .6 + texture2D(b3, uv).rgb * .7 + texture2D(b4, uv).rgb * .8 + texture2D(b5, uv).rgb * .9;
      return c + b * bloom + texture2D(tR, uv).r * rayCol * raysK; }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main(){ vec2 o = (vUv - .5) * fringe * .012; vec3 c = fringe > 0. ? vec3(comp(vUv + o).r, comp(vUv).g, comp(vUv - o).b) : comp(vUv);
      c = aces(c * exposure); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c = (c - .5) * contrast + .5;
      c = c * gain + lift * (1. - l); c = clamp(c, 0., 1.);
      vec2 q = (vUv - .5) * vec2(aspect, 1.); c *= 1. - vig * smoothstep(.35, 1.15, length(q) * 1.15);
      c = srgb(clamp(c, 0., 1.)); c += (hash(vUv * 1000.) - .5) * grain * .12; gl_FragColor = vec4(c, 1.); }`,
    { tC: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, b5: { value: null }, tR: { value: null }, bloom: { value: 0 }, raysK: { value: 0 }, exposure: { value: 1 }, contrast: { value: 1 }, sat: { value: 1 },
      vig: { value: 0 }, grain: { value: 0 }, fringe: { value: 0 }, seed: { value: 0 }, aspect: { value: 1 }, rayCol: { value: new THREE.Color() }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) } });
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

  // L: the look; view: where on screen { x, y, w, h } in pixels of the drawing buffer (null = the whole canvas)
  // opts: { focus (distance), light: { pos: Vector3 (world), color: Color }, time }
  function render(scene, cam, L, w, h, view, opts) {
    alloc(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)));
    const exp = renderer.toneMappingExposure, tm = renderer.toneMapping;
    renderer.setRenderTarget(main); renderer.setScissorTest(false); renderer.clear(); renderer.render(scene, cam);
    const asp = W / H; let src = main.texture;
    if (L.dof > 0) { const u = dof.uniforms; u.tC.value = main.texture; u.tD.value = main.depthTexture; u.focus.value = opts.focus || 5; u.amount.value = L.dof / 100 * 2.2; u.aspect.value = asp; u.near.value = cam.near; u.far.value = cam.far; pass(dof, dofT); src = dofT.texture; }
    const bl = L.bloom / 100;
    if (bl > 0) { bright.uniforms.tC.value = src; bright.uniforms.th.value = .95 - bl * .35; pass(bright, lv[0]);
      for (let i = 0; i < lv.length; i++) { if (i) { blur.uniforms.tC.value = lv[i - 1].texture; blur.uniforms.dir.value.set(0, 0); pass(blur, lv[i]); }
        blur.uniforms.tC.value = lv[i].texture; blur.uniforms.dir.value.set(1 / lv[i].width, 0); pass(blur, tmp[i]); blur.uniforms.tC.value = tmp[i].texture; blur.uniforms.dir.value.set(0, 1 / lv[i].height); pass(blur, lv[i]); } }
    let rk = 0;
    if (L.rays > 0 && opts.light) { const v = opts.light.pos.clone().project(cam), front = v.z < 1 && v.z > -1;
      if (front) { const lp = new THREE.Vector2(v.x * .5 + .5, v.y * .5 + .5); const fade = 1 - Math.min(1, Math.max(0, (Math.max(Math.abs(v.x), Math.abs(v.y)) - 1.2) / .8));
        rayMask.uniforms.lp.value.copy(lp); rayMask.uniforms.tC.value = src; rayMask.uniforms.tD.value = main.depthTexture; rayMask.uniforms.aspect.value = asp; rayMask.uniforms.near.value = cam.near; rayMask.uniforms.far.value = cam.far; pass(rayMask, rayA);
        rays.uniforms.tC.value = rayA.texture; rays.uniforms.lp.value.copy(lp); pass(rays, rayB); rk = L.rays / 100 * 1.6 * fade; } }
    const u = fin.uniforms, g = G[L.grade] || G.natural; u.tC.value = src; [u.b1, u.b2, u.b3, u.b4, u.b5].forEach((x, i) => { x.value = bl > 0 ? lv[i].texture : black; }); u.tR.value = rk > 0 ? rayB.texture : black;
    u.bloom.value = bl * 1.4; u.raysK.value = rk; u.exposure.value = exp; u.contrast.value = g[0]; u.sat.value = g[1]; u.lift.value.set(...g[2]); u.gain.value.set(...g[3]);
    u.vig.value = L.vignette / 100 * .9; u.grain.value = L.grain / 100; u.fringe.value = L.fringe / 100; u.seed.value = ((opts.time || 0) * 24 % 97) * 1.37; u.aspect.value = asp; u.rayCol.value.copy(opts.light ? opts.light.color : new THREE.Color(1, 1, 1));
    renderer.setRenderTarget(null); const V = view || { x: 0, y: 0, w: renderer.domElement.width, h: renderer.domElement.height };
    const pr = renderer.getPixelRatio(); renderer.setViewport(V.x / pr, V.y / pr, V.w / pr, V.h / pr); renderer.setScissor(V.x / pr, V.y / pr, V.w / pr, V.h / pr); renderer.setScissorTest(true);
    renderer.toneMapping = THREE.NoToneMapping; pass(fin, null); renderer.toneMapping = tm; renderer.setScissorTest(false);
  }
  return { render };
}
