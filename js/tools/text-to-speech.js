/* Text to speech with the voices built into this device. Only voices that run on the device are offered,
   because some browsers' online voices send the text to a server. Nothing is saved. */
import { $, el, status } from './common.js';
const synth = window.speechSynthesis, sel = $('#voice');
let voices = [];
function load() {
  if (!synth) { status('This browser can’t read text aloud. Try Chrome, Edge or Safari.', true); $('#play').disabled = true; return; }
  voices = synth.getVoices().filter(v => v.localService).sort((a, b) => (a.lang.split('-')[0] === navigator.language.split('-')[0] ? -1 : 0) - (b.lang.split('-')[0] === navigator.language.split('-')[0] ? -1 : 0) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
  const keep = sel.value; sel.textContent = '';
  voices.forEach((v, i) => { const o = el('option', '', sel, v.name.replace(/\s*\(.*?\)\s*/g, ' ').trim().slice(0, 50) + ' · ' + v.lang); o.value = String(i); });
  if (keep && +keep < voices.length) sel.value = keep;
  $('#play').disabled = !voices.length;
  status(voices.length ? '' : synth.getVoices().length ? 'This device only has online voices, which would send your text away, so they aren’t used. Add an offline voice in your phone’s text-to-speech settings.' : 'Loading voices…', !voices.length && synth.getVoices().length > 0);
}
if (synth) { load(); synth.addEventListener?.('voiceschanged', load); setTimeout(load, 800);
  setTimeout(() => { if (!synth.getVoices().length) status('No voices were found on this device. On Android, check Settings › Text-to-speech; on a computer, add a voice in your system’s speech settings.', true); }, 2500); }
$('#rate').addEventListener('input', () => { $('#rv').textContent = (+$('#rate').value).toFixed(1) + '×'; });
$('#play').addEventListener('click', () => {
  const text = $('#text').value.trim().slice(0, 30000); if (!text) return status('Type or paste some text first.', true);
  const v = voices[+sel.value]; if (!v) return;
  if (synth.paused) { synth.resume(); return; }
  synth.cancel();
  // long text is read sentence by sentence, which keeps some browsers from stopping early
  const parts = text.match(/[^.!?。！？\n]+[.!?。！？]*\s*|\n+/g) || [text]; let i = 0;
  const next = () => { if (i >= parts.length) { $('#now').textContent = ''; return; } const p = parts[i++]; if (!p.trim()) return next();
    const u = new SpeechSynthesisUtterance(p); u.voice = v; u.lang = v.lang; u.rate = +$('#rate').value; u.pitch = +$('#pitch').value;
    u.onstart = () => { $('#now').textContent = p.trim().slice(0, 160); }; u.onend = next; u.onerror = () => { $('#now').textContent = ''; }; synth.speak(u); };
  next(); status('');
});
$('#pause').addEventListener('click', () => { if (synth.speaking) synth.pause(); });
$('#stop').addEventListener('click', () => { synth.cancel(); $('#now').textContent = ''; });
window.addEventListener('pagehide', () => synth && synth.cancel());
