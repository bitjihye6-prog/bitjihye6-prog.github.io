/* "Drip", the Drakiverse Tools helper: a small animated character drawn in SVG that reacts to what the tool is doing.
   Original artwork made for this site. It only watches the page (the status line, the result box, the file box);
   it never reads files and nothing is stored. Messages are set with textContent. */
const NS = 'http://www.w3.org/2000/svg';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const panel = document.querySelector('main .panel'); if (panel) init();

function svg(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

function init() {
  const wrap = document.createElement('div'); wrap.className = 'drip'; wrap.setAttribute('aria-hidden', 'true');
  const bubble = document.createElement('div'); bubble.className = 'drip-say'; wrap.appendChild(bubble);
  const s = svg('svg', { viewBox: '0 0 120 130', width: 92, height: 100 }, wrap);
  const defs = svg('defs', {}, s), g = svg('linearGradient', { id: 'dripBody', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  svg('stop', { offset: 0, 'stop-color': '#9ff3e2' }, g); svg('stop', { offset: 1, 'stop-color': '#2fa38f' }, g);
  const shadow = svg('ellipse', { cx: 60, cy: 124, rx: 30, ry: 4, fill: 'rgba(0,0,0,.35)' }, s);
  const rig = svg('g', {}, s);                                  // everything that moves together
  // antenna with the studio's little star
  const stalk = svg('path', { d: 'M60 34 Q62 18 70 12', stroke: '#2fa38f', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, rig);
  const star = svg('path', { d: 'M70 4 L72.4 9.6 L78 12 L72.4 14.4 L70 20 L67.6 14.4 L62 12 L67.6 9.6 Z', fill: '#5EC8FF' }, rig);
  // arms (behind the body)
  const armL = svg('path', { d: 'M26 78 Q14 82 12 92', stroke: '#2fa38f', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, rig);
  const armR = svg('path', { d: 'M94 78 Q106 82 108 92', stroke: '#2fa38f', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, rig);
  // body: a soft drop shape
  const body = svg('path', { d: 'M60 30 C88 30 100 56 100 82 C100 106 82 120 60 120 C38 120 20 106 20 82 C20 56 32 30 60 30 Z', fill: 'url(#dripBody)' }, rig);
  svg('ellipse', { cx: 46, cy: 52, rx: 10, ry: 6, fill: 'rgba(255,255,255,.35)', transform: 'rotate(-25 46 52)' }, rig);
  // eyes
  const eyes = svg('g', {}, rig), E = [];
  for (const x of [46, 74]) {
    const eg = svg('g', {}, eyes);
    svg('ellipse', { cx: x, cy: 76, rx: 9, ry: 11, fill: '#fff' }, eg);
    const pupil = svg('circle', { cx: x, cy: 77, r: 5, fill: '#05202a' }, eg);
    const glint = svg('circle', { cx: x + 2, cy: 74, r: 1.6, fill: '#fff' }, eg);
    const lid = svg('rect', { x: x - 10, y: 64, width: 20, height: 0, fill: '#5fd1bd' }, eg);   // closes for a blink
    const happy = svg('path', { d: `M${x - 7} 78 Q${x} 70 ${x + 7} 78`, stroke: '#05202a', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', opacity: 0 }, rig);
    E.push({ x, pupil, glint, lid, happy, eg });
  }
  const cheeks = [svg('ellipse', { cx: 34, cy: 92, rx: 6, ry: 3.5, fill: '#ff9e8a', opacity: .45 }, rig), svg('ellipse', { cx: 86, cy: 92, rx: 6, ry: 3.5, fill: '#ff9e8a', opacity: .45 }, rig)];
  const mouth = svg('path', { d: 'M52 96 Q60 102 68 96', stroke: '#05202a', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, rig);
  const sweat = svg('path', { d: 'M92 60 q4 6 0 9 q-4 -3 0 -9 Z', fill: '#bdf3ff', opacity: 0 }, rig);
  const sparks = [0, 1, 2, 3, 4].map(() => svg('path', { d: 'M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z', fill: '#7FE3D0', opacity: 0 }, s));

  panel.style.position = 'relative'; panel.appendChild(wrap);

  // ── states ──
  const MOUTH = { idle: 'M52 96 Q60 102 68 96', happy: 'M50 94 Q60 108 70 94', work: 'M54 98 L66 98', worry: 'M52 100 Q60 94 68 100', wow: 'M56 98 Q60 92 64 98 Q60 104 56 98' };
  let mood = 'idle', since = performance.now(), look = { x: 0, y: 0 }, lookT = { x: 0, y: 0 }, sayTimer = null;
  const say = (text, ms = 3200) => { clearTimeout(sayTimer); bubble.textContent = text; bubble.classList.add('on'); if (ms) sayTimer = setTimeout(() => bubble.classList.remove('on'), ms); };
  const set = (m, text, ms) => { mood = m; since = performance.now(); mouth.setAttribute('d', MOUTH[m] || MOUTH.idle); if (text) say(text, ms); };

  // what the page is doing
  const status = document.getElementById('status'), result = document.getElementById('result'), drop = document.getElementById('drop');
  const short = t => t.length > 70 ? t.slice(0, 67) + '…' : t;
  if (status) new MutationObserver(() => {
    const t = status.textContent.trim(); if (!t) return;
    if (status.classList.contains('err')) set('worry', short(t), 5000);
    else if (/…$|\.\.\.$/.test(t)) set('work', short(t), 0);
    else set('idle', short(t), 4000);
  }).observe(status, { childList: true, characterData: true, subtree: true, attributes: true });
  if (result) new MutationObserver(() => { if (getComputedStyle(result).display !== 'none') { const t = (document.getElementById('saved') || {}).textContent || 'Done!'; set('happy', 'Done! ' + short(t), 4500); burst(); } })
    .observe(result, { attributes: true, attributeFilter: ['style'] });
  if (drop) {
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, () => { if (mood !== 'wow') set('wow', 'Ooh, drop it here!', 0); }));
    drop.addEventListener('dragleave', () => set('idle'));
    const inp = drop.querySelector('input[type=file]');
    // listened to on the way down (capture), before the tool reads the file and clears the box
    if (inp) drop.addEventListener('change', () => { if (inp.files && inp.files.length) set('happy', inp.files.length > 1 ? 'Got ' + inp.files.length + ' files!' : 'Got it!', 2600); }, true);
    drop.addEventListener('pointerenter', () => { lookT = { x: -4, y: 3 }; });
  }
  // follows the finger or pointer with its eyes
  addEventListener('pointermove', e => { const r = wrap.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1; lookT = { x: dx / d * Math.min(4, d / 60), y: dy / d * Math.min(3, d / 80) }; }, { passive: true });
  // a tap on Drip makes it wave
  wrap.addEventListener('click', () => { set('happy', ['Hi! Everything stays on your device.', 'Nothing gets uploaded. Promise.', 'Need a hand? Drop a file in.'][Math.floor(Math.random() * 3)], 3200); waveUntil = performance.now() + 1400; });
  wrap.removeAttribute('aria-hidden'); wrap.setAttribute('role', 'button'); wrap.setAttribute('aria-label', 'Drip, the helper. Tap to say hi.');

  let waveUntil = 0, sparkT = -1;
  function burst() { sparkT = performance.now(); }

  setTimeout(() => set('idle', helloFor(), 3800), 700);

  let blinkAt = performance.now() + 1500;
  (function frame(now) {
    const t = now / 1000, age = (now - since) / 1000;
    let bob = RM ? 0 : Math.sin(t * 2) * 2, squash = 1, tilt = 0, shake = 0;
    if (!RM) {
      if (mood === 'happy' && age < 1.2) { const k = Math.sin(age * Math.PI * 2.5) * Math.exp(-age * 2.2); bob = -Math.abs(k) * 14; squash = 1 + k * .06; }
      if (mood === 'work') { tilt = Math.sin(t * 3) * 4; }
      if (mood === 'worry' && age < .8) shake = Math.sin(age * 40) * 3 * (1 - age / .8);
      if (mood === 'wow') { bob = Math.sin(t * 8) * 1.5 - 4; }
    }
    rig.setAttribute('transform', `translate(${60 + shake} ${120 + bob}) rotate(${tilt}) scale(${2 - squash} ${squash}) translate(-60 -120)`);
    shadow.setAttribute('rx', 30 - Math.max(0, -bob) * .8);
    // eyes look around a little, and toward the work when busy
    if (mood === 'work') lookT = { x: Math.sin(t * 2.4) * 4, y: 2 };
    look.x += (lookT.x - look.x) * .15; look.y += (lookT.y - look.y) * .15;
    let blink = 0; if (now > blinkAt) { const b = (now - blinkAt) / 140; blink = b < 1 ? Math.sin(b * Math.PI) : 0; if (b >= 1) blinkAt = now + 2200 + Math.random() * 2600; }
    const closed = mood === 'happy' && age < 2.5;
    E.forEach(e => {
      e.pupil.setAttribute('cx', e.x + look.x); e.pupil.setAttribute('cy', 77 + look.y + (mood === 'wow' ? -1 : 0)); e.pupil.setAttribute('r', mood === 'wow' ? 6 : mood === 'worry' ? 4 : 5);
      e.glint.setAttribute('cx', e.x + 2 + look.x * .6); e.glint.setAttribute('cy', 74 + look.y * .6);
      e.lid.setAttribute('height', closed ? 0 : 24 * (mood === 'worry' ? Math.max(blink, .25) : blink)); e.eg.setAttribute('opacity', closed ? 0 : 1); e.happy.setAttribute('opacity', closed ? 1 : 0);
    });
    cheeks.forEach(c => c.setAttribute('opacity', mood === 'happy' ? .8 : .45));
    sweat.setAttribute('opacity', mood === 'worry' ? .9 : 0);
    star.setAttribute('transform', `rotate(${RM ? 0 : (mood === 'work' ? t * 240 : Math.sin(t * 1.5) * 12)} 70 12)`);
    stalk.setAttribute('d', `M60 34 Q${62 + (RM ? 0 : Math.sin(t * 1.7) * 2)} 18 70 12`);
    const wave = now < waveUntil && !RM ? Math.sin(now / 90) * 10 : 0;
    armR.setAttribute('d', wave ? `M94 78 Q108 70 ${110 + wave * .3} ${58 + wave}` : (mood === 'happy' && age < 1.4 ? 'M94 78 Q108 68 112 58' : 'M94 78 Q106 82 108 92'));
    armL.setAttribute('d', mood === 'happy' && age < 1.4 ? 'M26 78 Q12 68 8 58' : mood === 'worry' ? 'M26 78 Q18 70 30 64' : 'M26 78 Q14 82 12 92');
    if (sparkT > 0) { const k = (now - sparkT) / 900; sparks.forEach((p, i) => { const a = -Math.PI / 2 + (i - 2) * .55, r = 30 + k * 40; p.setAttribute('transform', `translate(${60 + Math.cos(a) * r} ${70 + Math.sin(a) * r}) scale(${1.4 - k})`); p.setAttribute('opacity', Math.max(0, 1 - k)); }); if (k > 1) sparkT = -1; }
    requestAnimationFrame(frame);
  })(performance.now());

  function helloFor() {
    const h = document.querySelector('h1'); const name = h ? h.textContent.trim() : '';
    if (drop) return 'Hi! Tap the box to pick your file.';
    if (/counter|calculator|converter|picker|timer/i.test(name)) return 'Hi! Type in the boxes. I’ll do the maths.';
    return 'Hi! I’m Drip. Everything stays on your device.';
  }
}
