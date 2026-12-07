/* Base64, URL and HTML encoding and decoding. Results are only ever shown as plain text. */
import { $, copySave, modes } from './kit.js';
const b64e = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x8000) x += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(x); };
const b64d = s => { const x = atob(s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')); const b = Uint8Array.from(x, c => c.charCodeAt(0)); return new TextDecoder('utf-8', { fatal: false }).decode(b); };
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const htmld = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|#39);/gi, (m, k) => { k = k.toLowerCase(); if (k[0] === '#') { const n = k[1] === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; } return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[k]; });
const F = { b64e, b64d, urle: encodeURIComponent, urld: s => decodeURIComponent(s.replace(/\+/g, ' ')), htmle: s => s.replace(/[&<>"']/g, c => ENT[c]), htmld };
const mode = modes(run);
function run() { const t = $('#text').value; try { $('#out').value = t ? F[mode()](t) : ''; $('#status').textContent = ''; } catch (e) { $('#out').value = ''; $('#status').textContent = 'That isn’t valid ' + (mode().startsWith('b64') ? 'Base64' : 'encoded text') + '.'; } }
$('#text').addEventListener('input', run); if (!$('#text').value) $('#text').value = 'Hello from drakiverse.studio ✨'; run(); copySave('converted');
