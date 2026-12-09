# Big editors (Dec 2026): PDF editor, Word and PDF converters, photo editor, design maker, audio editor, motion maker, music maker.
# Run through tools/_build.py (it defines tool(), PILLS, TAIL and friends). The editors share js/tools/shell.js.
def SHELL(p, stage, top='', bar='', export='Save', extra=''):
    return (f'<div class="ved ed" id="{p}">'
            f'<div class="ved-top"><button class="v-ib" id="{p}-undo" type="button" aria-label="Undo" disabled>↶</button><button class="v-ib" id="{p}-redo" type="button" aria-label="Redo" disabled>↷</button>'
            f'<span class="sp"></span>{top}<button class="btn" id="{p}-export" type="button">{export}</button></div>'
            f'{stage}{bar}<p class="ed-hint" id="{p}-hint"></p>'
            f'<div class="ved-tools" id="{p}-tools" role="toolbar"></div>'
            f'<div class="ved-sheet" id="{p}-sheet" hidden><div class="ved-sh-h"><b id="{p}-sh-title"></b><button class="v-ib" id="{p}-sh-done" type="button" aria-label="Done">✓</button></div><div class="ved-sh-b" id="{p}-sh-body"></div></div>'
            f'{extra}</div>')
OUT = '<div class="ed-out" id="out"></div>'

pages8 = [
 ('edit-pdf', 'PDF tool', 'PDF editor', 'Add and change text, highlight, white out, draw, add pictures, shapes and signatures on any PDF, then save it.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + SHELL('pe',
    '<div class="ed-stage" id="pe-stage"><div class="ed-page" id="pe-page"><canvas id="pe-pv" aria-label="The PDF page"></canvas><canvas class="ed-layer" id="pe-ov" aria-label="Your changes. Tap or draw on the page."></canvas></div></div>',
    bar='<div class="ved-bar ed-pages"><button class="v-ib" id="pe-prev" type="button" aria-label="Previous page">‹</button><span id="pe-pgn">Page 1</span><button class="v-ib" id="pe-next" type="button" aria-label="Next page">›</button><span class="sp"></span><button class="v-ib" id="pe-zo" type="button" aria-label="Zoom out">−</button><button class="v-ib" id="pe-zi" type="button" aria-label="Zoom in">+</button></div>',
    export='Save PDF', extra='<input id="pe-img" type="file" accept="image/png,image/jpeg,image/webp" hidden>') + '</div>' + TAIL + RES('Download PDF')),
  'Free online PDF editor: add or change text, highlight, white out, draw, add images, shapes and signatures. Your file never leaves your device.', FOLD),
 ('word-to-pdf', 'PDF tool', 'Word to PDF', 'Turn a Word document (.docx) into a PDF with real, selectable text.',
  P(drop('.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Drop a Word file here', '.docx · or tap to choose one') + FILES +
    '<div id="opts" hidden><p class="note">Keeps headings, bold and italic, colours, lists, tables, pictures, page breaks, page size and margins. Fonts are matched to the closest standard PDF font.</p>'
    '<div class="row"><button class="btn" id="go" disabled>Make PDF</button></div></div>' + TAIL + RES('Download PDF')),
  'Convert Word to PDF free in your browser: .docx to PDF with selectable text, headings, lists, tables and pictures. Nothing is uploaded.', DRAKIO),
 ('pdf-to-word', 'PDF tool', 'PDF to Word', 'Turn a PDF into a Word document (.docx) you can edit.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + RADIO('mode', [('text', 'Editable text', 'Paragraphs, headings, bold and italic, ready to change in Word'), ('pics', 'Exact look', 'Each page goes in as a picture, looking just like the PDF')]) +
    '<div class="row"><button class="btn" id="go" disabled>Make Word file</button></div></div>' + TAIL + RES('Download Word file')),
  'Convert PDF to Word free in your browser: an editable .docx with paragraphs, headings and bold, or the exact look. Nothing is uploaded.', DRAKIO),
 ('photo-editor', 'Image tool', 'Photo editor', 'Layers, curves, filters, crop, brush, clone, spot fix, object eraser, selections and text, all in your browser.',
  '<section class="panel wide"><div id="ph-open"><label class="drop" id="ph-drop" tabindex="0" for="ph-file"><input id="ph-file" type="file" accept="image/*" hidden><strong>Open a photo</strong><small>JPG, PNG, WebP, HEIC (on phones that support it) · or tap to choose</small></label>'
  '<p class="note" style="margin-top:12px">Or start blank:</p><div class="row"><button class="btn ghost sm" type="button" data-blank="1080x1080">Square 1080</button><button class="btn ghost sm" type="button" data-blank="1080x1350">Portrait 1080 × 1350</button><button class="btn ghost sm" type="button" data-blank="1080x1920">Tall 1080 × 1920</button><button class="btn ghost sm" type="button" data-blank="1920x1080">Wide 1920 × 1080</button><button class="btn ghost sm" type="button" data-blank="2480x3508">A4 print</button></div></div>'
  + SHELL('ph', '<div class="ed-stage" id="ph-stage"><canvas id="ph-cv" aria-label="Your picture. Drag to move a layer, two fingers to zoom."></canvas></div>',
    bar='<div class="ved-bar ed-pages"><span class="sp"></span><button class="v-ib" id="ph-zo" type="button" aria-label="Zoom out">−</button><button class="v-ib" id="ph-fit" type="button" aria-label="Fit to screen">⤢</button><button class="v-ib" id="ph-zi" type="button" aria-label="Zoom in">+</button></div>',
    export='Save', extra='<input id="ph-add" type="file" accept="image/*" hidden>').replace('<div class="ved ed" id="ph">', '<div class="ved ed" id="ph" hidden>') + TAIL + '</section>',
  'Free online photo editor: layers, curves, 70 filters, crop, brush, clone stamp, spot fix, object eraser, selections, magic wand and text. Nothing is uploaded.', ''),
 ('design-maker', 'Design tool', 'Design maker', 'Make posters, thumbnails, social posts, flyers, cards and logos from templates, with text, shapes, photos and a pen tool.',
  '<section class="panel wide"><div id="dm-open"><h3 class="h3">Start from a template</h3><div class="dm-temps" id="dm-temps"></div><h3 class="h3">Or start blank</h3><div class="row"><button class="btn ghost sm" type="button" data-size="post">Square post</button><button class="btn ghost sm" type="button" data-size="portrait">Portrait post</button><button class="btn ghost sm" type="button" data-size="story">Story</button><button class="btn ghost sm" type="button" data-size="thumb">Video thumbnail</button><button class="btn ghost sm" type="button" data-size="banner">Banner</button><button class="btn ghost sm" type="button" data-size="poster">Poster A4</button><button class="btn ghost sm" type="button" data-size="letter">Flyer</button><button class="btn ghost sm" type="button" data-size="card">Business card</button><button class="btn ghost sm" type="button" data-size="invite">Invitation</button><button class="btn ghost sm" type="button" data-size="logo">Logo</button><button class="btn ghost sm" type="button" data-size="pres">Slide</button></div></div>'
  + SHELL('dm', '<div class="ed-stage" id="dm-stage"><canvas id="dm-cv" aria-label="Your design. Tap something to change it, drag to move it."></canvas></div>', export='Save', extra='<input id="dm-img" type="file" accept="image/*" hidden>').replace('<div class="ved ed" id="dm">', '<div class="ved ed" id="dm" hidden>') + TAIL + '</section>',
  'Free design maker in your browser: posters, video thumbnails, social posts, flyers, business cards, invitations and logos. Templates, text, shapes, photos, pen tool. Save PNG, JPG, PDF or SVG. Nothing is uploaded.', ''),
 ('audio-editor', 'Audio tool', 'Audio editor', 'Cut, join and mix sound on tracks, record your voice, reduce noise, split voice from music, add echo and reverb, and save.',
  '<section class="panel wide"><div id="ae-open"><label class="drop" id="ae-drop" tabindex="0" for="ae-file"><input id="ae-file" type="file" accept="audio/*,video/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus,.webm" multiple hidden><strong>Open sound files</strong><small>MP3, WAV, M4A, OGG, FLAC, or a video’s sound · several at once</small></label>'
  '<div class="row" style="margin-top:12px"><button class="btn ghost sm" id="ae-blank" type="button">Start empty (to record)</button></div></div>'
  + SHELL('ae', '<div class="ed-stage ae-stage" id="ae-stage"><canvas id="ae-cv" aria-label="Timeline. Tap a clip to pick it, drag to move it, drag its ends to trim. Tap the top strip to move the playhead."></canvas></div>',
    bar='<div class="ved-bar"><button class="v-ib play" id="ae-play" type="button" aria-label="Play or pause">▶</button><button class="v-ib" id="ae-home" type="button" aria-label="Back to the start">⏮</button><span id="ae-time">0:00.0 / 0:00.0</span><span class="sp"></span><button class="v-ib" id="ae-zo" type="button" aria-label="Zoom out">−</button><button class="v-ib" id="ae-fitall" type="button" aria-label="Show everything">⤢</button><button class="v-ib" id="ae-zi" type="button" aria-label="Zoom in">+</button></div>',
    export='Save', extra='<input id="ae-file2" type="file" accept="audio/*,video/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus,.webm" multiple hidden>').replace('<div class="ved ed" id="ae">', '<div class="ved ed" id="ae" hidden>') + TAIL + '</section>',
  'Free online audio editor: cut, join and mix tracks, record voice, noise reduction, voice and music split (karaoke), echo, reverb, EQ, fades. Save WAV or M4A. Nothing is uploaded.', ''),
 ('motion-maker', 'Video tool', 'Motion maker', 'Make animated text videos from templates: kinetic words, title reveals, name bars, countdowns, quotes, logo reveals, slideshows and more.',
  '<section class="panel wide"><div id="mo-open"><h3 class="h3">Pick a template</h3><div class="dm-temps" id="mo-temps"></div></div>'
  + SHELL('mo', '<div class="ed-stage mo-stage" id="mo-stage"><canvas id="mo-cv" aria-label="Preview of your animation"></canvas></div>',
    bar='<div class="ved-bar"><button class="v-ib play" id="mo-play" type="button" aria-label="Play or pause">❚❚</button><input id="mo-t" type="range" min="0" max="1000" value="0" aria-label="Time" style="flex:1"><span id="mo-time">0.0 / 5 s</span></div>',
    export='Save MP4', extra='<input id="mo-photos" type="file" accept="image/*" multiple hidden><input id="mo-music" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" hidden>').replace('<div class="ved ed" id="mo">', '<div class="ved ed" id="mo" hidden>') + TAIL + '</section>',
  'Free motion graphics maker: animated text, intros, title reveals, name bars, countdowns, quotes, logo reveals and photo slideshows. Save as MP4 with music. Nothing is uploaded.', ''),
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
