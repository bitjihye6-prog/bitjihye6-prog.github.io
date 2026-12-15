# Music maker (Dec 2026). Run through tools/_build.py (it defines tool(), PILLS, TAIL, GRID and F).
pages8 = [
 ('music-maker', 'Audio tool', 'Music maker', 'Make an original instrumental track in seconds: pick a style and a mood, set the speed and length, and save it for your videos.',
  '<section class="panel wide"><h3 class="h3">Style</h3><div class="v-grid" id="mm-style"></div>'
  '<h3 class="h3" style="margin-top:18px">Mood</h3><div class="v-grid" id="mm-mood"></div>'
  + GRID(F('Speed <span id="mm-bpmv">78 BPM</span>', '<input id="mm-bpm" type="range" min="60" max="160" step="1" value="78">'),
         F('Length <span id="mm-lenv">1:00</span>', '<input id="mm-len" type="range" min="15" max="240" step="5" value="60">'),
         F('Key', '<select id="mm-key"></select>'))
  + '<div class="row mm-parts" style="margin:6px 0 14px">' + ''.join(f'<label class="chk"><input type="checkbox" data-part="{k}" checked> {n}</label>' for k, n in (('drums', 'Drums'), ('bass', 'Bass'), ('chords', 'Chords'), ('melody', 'Melody'), ('pad', 'Pads')))
  + '</div><div class="row"><button class="btn" id="mm-go" type="button">♪ Make music</button><button class="btn ghost" id="mm-again" type="button">↻ Make another</button></div>'
  '<div id="mm-out" hidden style="margin-top:18px"><canvas id="mm-wave" style="width:100%;height:90px;display:block;border-radius:12px;background:rgba(255,255,255,.03)" aria-label="Waveform of your song"></canvas>'
  '<p class="now" id="mm-info"></p><div class="row"><button class="btn" id="mm-play" type="button">▶ Play</button><button class="btn ghost" id="mm-m4a" type="button">Save M4A</button><button class="btn ghost" id="mm-wav" type="button">Save WAV</button></div></div>'
  '<p class="note">Every song is written and played on your device by simple rules and small synthesizers, so it is new each time and nothing is sent anywhere. The music you make is yours to use in your videos, free.</p>' + TAIL + '</section>',
  'Free music maker: original instrumental background music for videos, lo-fi, hip-hop, trap, pop, house, ambient, cinematic and more. Pick style, mood, tempo and length. Save WAV or M4A. Nothing is uploaded.', ''),
]
for (path, kick, title, lede, panel, desc, extra) in pages8:
    tool(path, kick, title, lede, PILLS, panel, desc, '/js/tools/' + path + '.js', extra)
