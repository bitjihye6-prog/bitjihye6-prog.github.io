/* Lastly and Renvo scenes on the homepage. Scrolling plays the video (made in Higgsfield); at the end of each scene the
   phone's screen becomes the real app, and the name, labels and button appear. Scrolling back plays it in reverse.
   Only fixed text from this file is ever put on the page (textContent). */
(function () {
  const $ = id => document.getElementById(id), sec = $('scenes'), v = $('scV'), stage = $('scStage'), pin = $('scPin');
  if (!sec || !v) return;
  const S = [
    { id: 'lastly', word: 'BILLS', name: 'Lastly', k: 'BILLS & EXPIRIES', h: 'Never miss a due date.', icon: '/lastly/icon.png', t: '#e2a981', b: '#d7bca0', ink: 'rgba(255,255,255,.8)', ink2: '#3b2414', acc: '#b4530c', btn: '#3b2414', btnt: '#fff8f0',
      quad: [[603, 122], [707, 138], [706, 444], [598, 419]], show: [4.15, 4.45] },
    { id: 'renvo', word: 'RENEWALS', name: 'Renvo', k: 'SUBSCRIPTIONS', h: 'Know what renews, before it does.', icon: '/renvo/icon.png', t: '#0d1b1e', b: '#464d50', ink: 'rgba(46,230,200,.6)', ink2: '#eafffb', acc: '#2EE6C8', btn: '#2EE6C8', btnt: '#06201c',
      quad: [[528, 141], [731, 141], [731, 566], [528, 566]], show: [9.0, 9.4] },
  ];
  // scroll position → video time, with short holds where each app is shown
  const KEYS = [[0, 0], [.34, 4.15], [.42, 4.45], [.5, 4.45], [.56, 5.05], [.84, 9.0], [.92, 9.4], [1, 9.45]];
  const timeAt = p => { for (let i = 1; i < KEYS.length; i++) if (p <= KEYS[i][0]) { const [a, ta] = KEYS[i - 1], [b, tb] = KEYS[i]; return ta + (tb - ta) * (p - a) / (b - a || 1); } return KEYS[KEYS.length - 1][1]; };
  // a CSS matrix that places a w×h picture onto four corners, so the screenshot sits exactly on the phone's glass
  function quad(w, h, q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
    return 'matrix3d(' + [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, x0, y0, 0, 1].map(x => +x.toFixed(8)).join(',') + ')';
  }
  S.forEach((s, i) => { $('scScr' + i).style.transform = quad(1080, 2340, s.quad); });
  function fit() { const k = Math.min(innerWidth / 1280, pin.clientHeight / 720) * (innerWidth / pin.clientHeight < 1 ? 1.25 : 1); stage.style.transform = `translate(-50%,-50%) scale(${k})`; }
  addEventListener('resize', fit); fit();
  let cur = -1;
  function show(k) {
    if (k === cur) return; cur = k; const s = S[k];
    ['t', 'b', 'ink', 'ink2', 'acc', 'btn', 'btnt'].forEach(x => pin.style.setProperty('--' + x, s[x]));
    $('scWord').textContent = s.word; $('scN').textContent = s.name; $('scK').textContent = s.k; $('scH').textContent = s.h; $('scIc').src = s.icon;
    const a = $('scCta'); a.textContent = 'See ' + s.name + ' →'; a.href = '#app-' + s.id; a.dataset.app = s.id;
  }
  function paint(t) {
    const k = t < 4.75 ? 0 : 1; show(k);
    S.forEach((x, i) => { const o = Math.min(1, Math.max(0, (t - x.show[0]) / (x.show[1] - x.show[0]))) * (i === 0 ? Math.min(1, Math.max(0, (4.7 - t) / .25)) : 1);
      $('scScr' + i).style.opacity = o; $('scChips' + i).classList.toggle('on', o > .6); if (i === k) $('scCopy').classList.toggle('on', o > .6); });
  }
  // reduced motion: no scrubbing, just Lastly's finished scene
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { const go = () => { try { v.currentTime = 4.45; } catch (e) { /* not loaded yet */ } paint(4.45); }; v.addEventListener('loadedmetadata', go); go(); return; }
  let target = 0, shown = 0, near = false;
  const read = () => { const r = sec.getBoundingClientRect(); near = r.top < innerHeight * 1.5 && r.bottom > -innerHeight * .5; target = Math.min(1, Math.max(0, -r.top / (r.height - pin.clientHeight || 1))); };
  addEventListener('scroll', read, { passive: true }); read();
  paint(0);
  (function tick() {
    requestAnimationFrame(tick); if (!near) return;
    shown += (target - shown) * .18; if (Math.abs(target - shown) < .0005) shown = target;
    const t = timeAt(shown);
    if (v.readyState >= 1 && v.duration && Math.abs(v.currentTime - t) > .016 && !v.seeking) v.currentTime = Math.min(v.duration - .03, t);
    paint(t);
  })();
})();
