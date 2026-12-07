/* Word cloud: counts the words in the text and lays them out on a canvas, biggest first, on a spiral. All in this tab. */
import { $, status } from './kit.js';
import { canvasBlob, download, randInt } from './common.js';
const STOP = new Set('a an and are as at be but by for from has have he her his i if in into is it its me my no not of on or our she so than that the their them then there they this to too up us was we were what when which who will with you your yours been being do does did done can could would should may might must just also very more most some such only own same other any all both each few here how why where about after again against before below between during over under out off once further while because until these those am im its dont cant wont ive youre theyre were thats'.split(' '));
const PAL = { teal: ['#7FE3D0', '#4fb8d8', '#5EC8FF', '#2fa38f', '#b9fff2', '#8fd8ff'], sun: ['#ff9a8b', '#ff6a88', '#ffe08a', '#f6c453', '#ffb36b', '#ff8fb1'], mono: ['#eef2f6', '#c9d2dc', '#9aa6b2', '#ffffff'] };
const BG = { teal: '#05141b', sun: '#1a0f14', mono: '#0b0d12' };
const cv = $('#cv'), ctx = cv.getContext('2d'); let seed = 0;
if (!$('#text').value) $('#text').value = 'Drakiverse Studio makes calm apps for everyday life. Every app runs on your phone, with no servers and no accounts. Lastly reminds you about bills and expiry dates. Renvo tracks subscriptions before they renew. Folderoo keeps every claim in one folder. Drakio fits your resume to each job. Pluqo lets you play music in the air. Quadpace races your friend’s ghost. Free tools work in your browser and nothing is uploaded. Privacy first, always on your phone.';
function words() {
  const counts = new Map();
  for (const m of $('#text').value.slice(0, 500000).toLowerCase().matchAll(/[\p{L}\p{N}’'-]+/gu)) {
    const w = m[0].replace(/^['’-]+|['’-]+$/g, '').replace(/[’']s$/, ''); if (w.length < 2 || /^\d+$/.test(w)) continue;
    if ($('#skip').checked && STOP.has(w.replace(/[’']/g, ''))) continue; counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, +$('#n').value);
}
function draw() {
  const shape = $('#shape').value, W = 1600, H = shape === 'wide' ? 1000 : shape === 'sq' ? 1600 : 2000, pal = PAL[$('#pal').value];
  cv.width = W; cv.height = H; ctx.fillStyle = BG[$('#pal').value]; ctx.fillRect(0, 0, W, H);
  const list = words(); if (!list.length) { status('Paste some text to make a cloud.'); return; } status('');
  const max = list[0][1], min = list[list.length - 1][1], boxes = [];
  const hit = b => boxes.some(o => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
  list.forEach(([w, c], i) => {
    let size = 38 + Math.pow(max === min ? 1 : (c - min) / (max - min), 0.6) * (W / 8.5); const vert = (i + seed) % 5 === 3 && i > 0;
    for (let tries = 0; tries < 6; tries++, size *= 0.82) {
      ctx.font = `${i < 3 ? 600 : 500} ${size}px Inter, system-ui, sans-serif`; const tw = ctx.measureText(w).width, th = size * 0.95;
      const bw = vert ? th : tw, bh = vert ? tw : th; let placed = null;
      for (let t = 0; t < 2400; t++) { const a = t * 0.11 + seed, r = t * 0.9, x = W / 2 + Math.cos(a) * r * (W / H) - bw / 2, y = H / 2 + Math.sin(a) * r - bh / 2;
        if (x < 10 || y < 10 || x + bw > W - 10 || y + bh > H - 10) { if (r > Math.max(W, H)) break; continue; }
        const b = { x: x - 4, y: y - 4, w: bw + 8, h: bh + 8 }; if (!hit(b)) { placed = b; break; } }
      if (!placed) continue; boxes.push(placed);
      ctx.save(); ctx.fillStyle = pal[(i + seed) % pal.length]; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.translate(placed.x + placed.w / 2, placed.y + placed.h / 2); if (vert) ctx.rotate(-Math.PI / 2); ctx.fillText(w, 0, size * 0.04); ctx.restore(); break;
    }
  });
}
let tm; ['#text', '#n', '#pal', '#shape', '#skip'].forEach(s => $(s).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 200); }));
$('#again').addEventListener('click', () => { seed = randInt(1000); draw(); });
$('#go').addEventListener('click', async () => download(await canvasBlob(cv, 'image/png'), 'word-cloud.png'));
(document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
