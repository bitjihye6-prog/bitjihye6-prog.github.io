/* The particle scene behind the opening and the ending.
   Opening: a rippling ring made of a grid of dots; scrolling turns it to face you and the camera flies through its hole.
   Ending: dust gathers into a brain. Everything is drawn on the phone; three.js is self-hosted. */
import * as THREE from '../three.module.min.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

export function createScene(canvas) {
  const small = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4;
  const NU = small ? 230 : 340, NV = small ? 78 : 110, N = NU * NV;
  let s = 777; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
  const UV = new Float32Array(N * 2), D = new Float32Array(N * 3), B = new Float32Array(N * 3), rnd = new Float32Array(N);
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const k = i * NV + j; UV[k * 2] = i / NU * 6.2832; UV[k * 2 + 1] = j / NV * 6.2832; rnd[k] = R();
    const a = R(), w = gauss() * .55 * (.5 + a);                       // a long diagonal river of dust
    D[k * 3] = -3.6 + a * 7.6 + gauss() * .35; D[k * 3 + 1] = 1.7 - a * 3.6 + w; D[k * 3 + 2] = gauss() * .9 - .6;
  }
  for (let k = 0; k < N; k++) {                                         // a brain seen from the side
    const q = R(); let p;
    if (q < .86) { const side = R() < .5 ? -1 : 1; let x, y, z, l; do { x = gauss(); y = gauss(); z = gauss(); l = Math.hypot(x, y, z); } while (l < 1e-3);
      x /= l; y /= l; z /= l; if (x * side < 0) x *= .3;
      const f = Math.sin(15 * (y * .8 + z * .6) + 4 * Math.sin(6 * x + 2 * z)) * Math.sin(12 * (z - .35 * y) + 3 * Math.sin(5 * y));
      const rr = 1 + .055 * f; p = [side * .32 + x * .6 * rr, y * .55 * rr + .1, z * .86 * rr]; }
    else if (q < .96) { const th = R() * 6.2832, ph = Math.acos(2 * R() - 1), st = 1 + .05 * Math.sin(40 * Math.cos(ph)); p = [Math.sin(ph) * Math.cos(th) * .48 * st, -.4 + Math.cos(ph) * .21 * st, -.55 + Math.sin(ph) * Math.sin(th) * .3 * st]; }
    else { const tt = R(), a = R() * 6.2832; p = [Math.cos(a) * .1, -.45 - tt * .6, -.25 + tt * .08 + Math.sin(a) * .1]; }
    B[k * 3] = p[2] * 1.3; B[k * 3 + 1] = p[1] * 1.3; B[k * 3 + 2] = -p[0] * 1.3;
  }

  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('uv2', new THREE.BufferAttribute(UV, 2)); g.setAttribute('pD', new THREE.BufferAttribute(D, 3));
  g.setAttribute('pB', new THREE.BufferAttribute(B, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
  const U = { uT: { value: 0 }, uOut: { value: 0 }, uForm: { value: 0 }, uRot: { value: 0 }, uFace: { value: 0 }, uPx: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec2 uv2; attribute vec3 pD; attribute vec3 pB; attribute float rnd;
      uniform float uT, uOut, uForm, uRot, uFace, uPx; varying vec3 vC; varying float vA;
      mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
      mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
      void main(){
        float u = uv2.x, v = uv2.y;
        float lump = 0.075 * sin(5.0 * u + uT * 0.9) * sin(3.0 * v - uT * 0.7) + 0.045 * sin(9.0 * u - uT * 1.3 + 2.0 * v) + 0.03 * sin(13.0 * v + uT);
        float Rr = 1.0 + 0.06 * sin(3.0 * u + uT * 0.5), rr = 0.5 + lump;
        vec3 ring = vec3((Rr + rr * cos(v)) * cos(u), (Rr + rr * cos(v)) * sin(u), rr * sin(v) * 0.9);
        ring = rotX((0.32 + 0.08 * sin(uT * 0.3)) * (1.0 - uFace)) * rotY((-0.35 + 0.12 * sin(uT * 0.25)) * (1.0 - uFace)) * rotZ(uRot) * ring * 0.72;
        float so = smoothstep(0.0, 1.0, clamp(uOut * 1.35 - rnd * 0.35, 0.0, 1.0));
        float sf = smoothstep(0.0, 1.0, clamp(uForm * 1.4 - rnd * 0.4, 0.0, 1.0));
        vec3 dust = pD + vec3(sin(uT * 0.5 + rnd * 30.0) * 0.12, cos(uT * 0.4 + rnd * 17.0) * 0.12, 0.0);
        vec3 p = mix(mix(ring, dust, so), rotY(uRot * 0.5 - 0.3) * pB, sf);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = min(7.0 * uPx, (1.9 + rnd * 0.9) * uPx * (6.0 / max(-mv.z, 0.05)) * mix(1.0, 1.35, so * (1.0 - sf)));
        float h = mix(clamp(ring.y * 0.38 + 0.5, 0.0, 1.0), clamp(p.y * 0.4 + 0.5, 0.0, 1.0), max(so, sf));
        vec3 violet = vec3(0.56, 0.4, 1.0), blue = vec3(0.24, 0.46, 1.0), teal = vec3(0.2, 0.9, 0.85), green = vec3(0.5, 1.0, 0.55);
        vC = h < 0.4 ? mix(violet, blue, h / 0.4) : (h < 0.7 ? mix(blue, teal, (h - 0.4) / 0.3) : mix(teal, green, (h - 0.7) / 0.3));
        vC = mix(vC, vec3(0.3, 0.85, 0.85), so * (1.0 - sf) * 0.5);
        vA = mix(0.55 + 0.45 * smoothstep(-1.0, 0.9, ring.z), 0.6 + 0.4 * rnd, max(so, sf)) * smoothstep(0.15, 0.9, -mv.z);
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float l = length(d); if (l > 0.5) discard; gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.15, l)); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; scene.add(pts);
  { const M = 700, P = new Float32Array(M * 3); for (let i = 0; i < M; i++) { P[i * 3] = (R() - .5) * 14; P[i * 3 + 1] = (R() - .5) * 8; P[i * 3 + 2] = -2 - R() * 6; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfd8ff, size: .022, transparent: true, opacity: .55 }))); }

  function resize() {
    const w = innerWidth, h = innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    // points keep the same look whatever the screen size (they were tuned on a 720 px tall view)
    U.uPx.value = (h / 720) * r.getPixelRatio() / 1.5;
  }
  resize(); addEventListener('resize', resize);

  /* hero: p = how far the visitor has scrolled through the opening (0 to 1)
     end:  q = how far through the ending */
  function draw(time, mode, prog) {
    const por = innerHeight > innerWidth;
    U.uT.value = time; U.uRot.value = time * .22;
    let px = por ? 0 : .42, py = por ? -.42 : .12, sc = por ? Math.min(.95, innerWidth / innerHeight * 1.6) : 1, dive = 0, still = 1;
    if (mode === 'hero') {
      const face = io(seg(prog, 0, .45)), cc = io(seg(prog, 0, .5)); dive = io(seg(prog, .35, 1));
      U.uFace.value = face; U.uOut.value = 0; U.uForm.value = 0;
      px *= 1 - cc; py *= 1 - cc; sc = sc + (1 - sc) * cc; still = 1 - cc;
    } else {
      U.uFace.value = 0; U.uOut.value = 1; U.uForm.value = io(seg(prog, .05, .75));
      px = por ? 0 : .95; py = por ? -.5 : .05; sc = por ? .8 : 1;
    }
    pts.position.set(px, py, 0); pts.scale.setScalar(sc);
    cam.position.set(Math.sin(time * .2) * .2 * still, Math.cos(time * .17) * .1 * still, 6 - dive * 8.5);
    cam.lookAt(0, 0, cam.position.z - 6);
    r.render(scene, cam);
  }
  return { draw };
}
