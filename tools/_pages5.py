# The fifth batch of tool pages. Run through tools/_build.py (uses helpers from _pages.py, _pages3.py and _pages4.py).
HASH['blur-faces'] = '#blur'
OUT = lambda rows=10, ph='The result shows here': f'<textarea id="out" rows="{rows}" readonly placeholder="{ph}" spellcheck="false"></textarea>'
COPYSAVE = '<div class="row"><button class="btn" id="copy" type="button">Copy</button><button class="btn ghost" id="save" type="button">Save as .txt</button></div>'
CHK = lambda id, label, on=False, sub='': f'<label class="opt" style="padding:8px 12px"><input type="checkbox" id="{id}"{" checked" if on else ""}><div><b>{label}</b>{"<span>" + sub + "</span>" if sub else ""}</div></label>'
CV = lambda label='Preview': f'<canvas id="cv" class="pickcv" style="cursor:default" aria-label="{label}"></canvas>'
FMT = F('Save as', '<select id="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select>')
PROV = ('<select id="prov"><option value="ON">Ontario</option><option value="BC">British Columbia</option><option value="AB">Alberta</option><option value="QC">Quebec</option>'
        '<option value="MB">Manitoba</option><option value="SK">Saskatchewan</option><option value="NS">Nova Scotia</option><option value="NB">New Brunswick</option>'
        '<option value="NL">Newfoundland and Labrador</option><option value="PE">Prince Edward Island</option><option value="YT">Yukon</option><option value="NT">Northwest Territories</option><option value="NU">Nunavut</option></select>')
VIDMANY = drop('video/*,.mp4,.mov,.webm,.m4v', 'Drop videos here', 'MP4, MOV or WebM · add two or more', True)
AUD1 = drop('audio/*,video/*,.mp3,.m4a,.wav,.ogg,.aac,.mp4,.mov,.webm', 'Drop a song or recording here', 'MP3, M4A, WAV, OGG, or a video · up to 200 MB')

pages5 = [
 # ── PDF ──
 ('pdf-to-text', 'PDF tool', 'PDF to text', 'Pull every word out of a PDF so you can copy, search or edit it.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + CHK('marks', 'Show where each page starts', True) + '<div class="row"><button class="btn" id="go">Get the text</button></div>' + OUT(14) + COPYSAVE +
    '<p class="note" id="tip"></p></div>' + TAIL),
  'Extract all the text from a PDF in your browser, to copy or save as a .txt file. Nothing is uploaded. Free.', DRAKIO),
 ('ocr', 'PDF and image tool', 'Scan to text (OCR)', 'Read the words in a scanned PDF, a photo of a page, or a screenshot, so you can copy them.',
  P(drop('application/pdf,image/*,.pdf', 'Drop a scan, photo or PDF here', 'JPG, PNG, WebP or PDF · English text') + FILES + '<div id="opts" hidden>' +
    '<div id="pgrow" hidden>' + F('Pages to read', '<input id="pages" type="text" value="1-5" maxlength="60">') + '<p class="note">Each page takes a few seconds on a phone.</p></div>' +
    '<div class="row"><button class="btn" id="go">Read the text</button></div>' + OUT(14, 'The words found show here') + COPYSAVE +
    '<p class="note">The first time, your browser downloads the reading engine (about 7 MB) from this site. After that it works offline. Your pages are read on your device and never uploaded.</p></div>' + TAIL),
  'Free OCR in your browser: turn a scanned PDF, photo or screenshot into text you can copy. Nothing is uploaded.', FOLD),
 ('crop-pdf', 'PDF tool', 'Crop PDF', 'Trim white margins or cut every page down to the part you need.',
  P(PDF1 + FILES + '<div id="opts" hidden><p class="note">Drag on the page to draw the part to keep, or use Auto.</p>'
    '<div class="row"><button class="btn ghost sm" id="prev" type="button">← Page</button><span class="note" id="pgn"></span><button class="btn ghost sm" id="next" type="button">Page →</button><button class="btn ghost sm" id="auto" type="button">Auto: trim white margins</button><button class="btn ghost sm" id="reset" type="button">Reset</button></div>'
    '<div class="pgwrap"><canvas id="pv" class="pickcv" aria-label="The page. Drag to choose the part to keep."></canvas></div>' +
    RADIO('scope', [('all', 'Crop every page the same', 'Best for scans and books'), ('one', 'Only this page', 'The other pages stay as they are')]) +
    '<div class="row"><button class="btn" id="go">Crop PDF</button></div></div>' + TAIL + RES('Download PDF')),
  'Crop PDF pages and trim white margins in your browser. Nothing is uploaded. Free.', ''),
 ('grayscale-pdf', 'PDF tool', 'Black and white PDF', 'Turn a colour PDF into greys, to print cheaper or meet a form’s rules.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + RADIO('q', [('sharp', 'Sharp', 'Clear for printing'), ('small', 'Smaller file', 'Good for email')]) +
    '<p class="note">Each page is redrawn in greys, so its text can’t be selected afterwards.</p><div class="row"><button class="btn" id="go">Make it black and white</button></div></div>' + TAIL + RES('Download PDF')),
  'Convert a colour PDF to black and white (greyscale) in your browser. Nothing is uploaded. Free.', ''),
 ('add-to-pdf', 'PDF tool', 'Add pages to a PDF', 'Put a photo, a blank page or another PDF anywhere inside your PDF.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + MODES([('img', 'A picture'), ('blank', 'A blank page'), ('pdf', 'Another PDF')]) +
    '<div id="pick" class="row" style="margin-top:12px"><label class="btn ghost" style="cursor:pointer"><span id="picklbl">Choose a picture</span><input id="more" type="file" accept="image/*" hidden></label><span class="note" id="morename"></span></div>' +
    GRID(F('Put it', '<select id="where"><option value="end">At the end</option><option value="start">At the start</option><option value="after">After page…</option></select>'), F('Page', NUMIN('after', '1', '', '1', '100000'))) +
    '<div class="row"><button class="btn" id="go" disabled>Add to PDF</button></div></div>' + TAIL + RES('Download PDF')),
  'Insert an image, a blank page or another PDF into a PDF, at any page, in your browser. Nothing is uploaded. Free.', FOLD),
 ('compare-pdf', 'PDF tool', 'Compare PDFs', 'Find what changed between two versions of a document: added and removed words, page by page.',
  P('<div class="two"><div><h3 class="h3">Old version</h3><label class="drop" id="dropa" tabindex="0"><input id="filea" type="file" accept="application/pdf,.pdf"><strong>Old PDF</strong><small id="namea">tap to choose</small></label></div>'
    '<div><h3 class="h3">New version</h3><label class="drop" id="dropb" tabindex="0"><input id="fileb" type="file" accept="application/pdf,.pdf"><strong>New PDF</strong><small id="nameb">tap to choose</small></label></div></div>'
    '<div class="row" style="margin-top:14px"><button class="btn" id="go" disabled>Compare</button></div><div id="stats"></div><div class="diff" id="diff"></div>' + TAIL),
  'Compare two PDF files and see added and removed text, in your browser. Nothing is uploaded. Free.', FOLD),
 # ── Images ──
 ('heic-to-jpg', 'Image tool', 'HEIC to JPG', 'Turn iPhone photos (HEIC) into JPGs that open on any phone, computer or website.',
  P(drop('image/heic,image/heif,.heic,.heif', 'Drop HEIC photos here', 'iPhone photos · add as many as you like', True) + '<div id="opts" hidden>' +
    GRID(F('Save as', '<select id="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select>'), F('Quality <span id="qv">90%</span>', '<input id="qual" type="range" min="50" max="100" value="90">')) +
    '<div class="row"><button class="btn" id="go">Convert</button></div></div><ul class="files" id="files"></ul>' + TAIL +
    '<div class="result" id="result"><div class="big" id="saved"></div><p class="note" id="sizes"></p><button class="btn" id="dl">Download</button></div>'
    '<p class="note">Uses your device’s own picture decoder. Works on most Android phones, iPhones and Macs; some computers can’t open HEIC.</p>'),
  'Convert HEIC iPhone photos to JPG in your browser. Nothing is uploaded. Free, no limits.', ''),
 ('photo-filters', 'Image tool', 'Photo filters', 'Fix brightness and colour, or give a photo a look, then save it.',
  P(IMG1 + '<div id="opts" hidden><div class="tabs" id="looks"></div>' + GRID(F('Brightness', '<input id="br" type="range" min="-60" max="60" value="0">'), F('Contrast', '<input id="ct" type="range" min="-60" max="60" value="0">'),
    F('Colour', '<input id="sa" type="range" min="-100" max="80" value="0">'), F('Warmth', '<input id="wa" type="range" min="-50" max="50" value="0">'), F('Fade', '<input id="fa" type="range" min="0" max="60" value="0">'), F('Vignette', '<input id="vi" type="range" min="0" max="80" value="0">')) +
    CV('Your photo with the filter') + '<div class="row">' + FMT + '<button class="btn ghost" id="reset" type="button">Reset</button><button class="btn" id="go">Save photo</button></div></div>' + TAIL + RES('Download photo')),
  'Free photo filters and colour correction in your browser: brightness, contrast, warmth and looks. Nothing is uploaded.', ''),
 ('rotate-image', 'Image tool', 'Rotate and flip image', 'Turn a sideways or upside-down photo, or mirror it.',
  P(IMG1 + '<div id="opts" hidden><div class="row"><button class="btn ghost" id="l" type="button">↺ Left</button><button class="btn ghost" id="r" type="button">↻ Right</button><button class="btn ghost" id="h" type="button">⇋ Mirror</button><button class="btn ghost" id="v" type="button">⇵ Flip</button></div>' +
    F('Straighten <span id="av">0°</span>', '<input id="ang" type="range" min="-45" max="45" step="0.5" value="0">') + CV('Your photo, turned') + '<div class="row">' + FMT + '<button class="btn" id="go">Save photo</button></div></div>' + TAIL + RES('Download photo')),
  'Rotate, straighten or flip a photo in your browser. Nothing is uploaded. Free.', ''),
 ('svg-to-png', 'Image tool', 'SVG to PNG', 'Turn an SVG logo or icon into a sharp PNG at any size.',
  P(drop('image/svg+xml,.svg', 'Drop an SVG here', 'or tap to choose one') + FILES + '<div id="opts" hidden>' + GRID(F('Width (px)', NUMIN('w', '1024', '', '1', '8000')), F('Background', '<select id="bg"><option value="none">See-through</option><option value="#ffffff">White</option><option value="#000000">Black</option><option value="custom">My colour</option></select>'),
    F('My colour', '<input id="col" type="color" value="#0b2a3a">')) + CV('Your SVG as a picture') + '<div class="row"><button class="btn" id="go">Save PNG</button></div></div>' + TAIL + RES('Download PNG')),
  'Convert SVG to PNG at any size, with a see-through background, in your browser. Nothing is uploaded. Free.', ''),
 ('enlarge-image', 'Image tool', 'Enlarge image', 'Make a small picture 2, 3 or 4 times bigger, with edges kept crisp.',
  P(IMG1 + '<div id="opts" hidden><p class="note" id="orig"></p>' + GRID(F('Make it', '<select id="k"><option value="2">2× bigger</option><option value="3">3× bigger</option><option value="4">4× bigger</option></select>'),
    F('Sharpen <span id="sv">40%</span>', '<input id="sh" type="range" min="0" max="100" value="40">'), FMT) + CV('A close-up of the enlarged picture') +
    '<p class="note">This smooths and sharpens; it can’t invent detail that isn’t in the photo.</p><div class="row"><button class="btn" id="go">Enlarge</button></div></div>' + TAIL + RES('Download picture')),
  'Upscale an image 2×, 3× or 4× with smooth, sharp edges, in your browser. Nothing is uploaded. Free.', ''),
 ('photo-to-sketch', 'Image tool', 'Photo to sketch', 'Turn a photo into a pencil or charcoal drawing.',
  P(IMG1 + '<div id="opts" hidden>' + MODES([('pencil', 'Pencil'), ('charcoal', 'Charcoal'), ('colour', 'Colour pencil')]) + GRID(F('Lines', '<input id="dk" type="range" min="1" max="100" value="55">'), F('Softness', '<input id="bl" type="range" min="2" max="30" value="10">')) +
    CV('Your photo as a sketch') + '<div class="row"><button class="btn" id="go">Save sketch</button></div></div>' + TAIL + RES('Download sketch')),
  'Turn a photo into a pencil sketch in your browser. Nothing is uploaded. Free.', ''),
 # ── Video and audio ──
 ('mute-video', 'Video tool', 'Mute video', 'Take all the sound out of a video before you share it.',
  P(VID1 + FILES + '<div id="opts" hidden>' + PREV + '<div class="row"><button class="btn" id="go">Remove the sound</button></div></div>' + TAIL + RES('Download video')),
  'Remove the audio from a video in your browser. Nothing is uploaded. Free.', ''),
 ('rotate-video', 'Video tool', 'Rotate or flip video', 'Turn a sideways video the right way up, or mirror a selfie video.',
  P(VID1 + FILES + '<div id="opts" hidden><div class="row"><button class="btn ghost" id="l" type="button">↺ Left</button><button class="btn ghost" id="r" type="button">↻ Right</button><button class="btn ghost" id="h" type="button">⇋ Mirror</button><button class="btn ghost" id="v" type="button">⇵ Flip</button></div>'
    '<div class="vwrap" id="vwrap">' + PREV + '</div><div class="row"><button class="btn" id="go">Save video</button></div></div>' + TAIL + RES('Download video')),
  'Rotate a video 90 or 180 degrees, or flip it, in your browser. Nothing is uploaded. Free.', ''),
 ('video-speed', 'Video tool', 'Video speed', 'Make a video play in slow motion or fast forward.',
  P(VID1 + FILES + '<div id="opts" hidden>' + PREV + GRID(F('Speed', '<select id="sp"><option value="0.25">0.25× · very slow</option><option value="0.5">0.5× · slow motion</option><option value="0.75">0.75×</option><option value="1.5">1.5×</option><option value="2" selected>2× · fast</option><option value="3">3×</option><option value="4">4× · very fast</option></select>')) +
    CHK('snd', 'Keep the sound', True, 'The voice stays at its normal pitch') + '<p class="note" id="est"></p><div class="row"><button class="btn" id="go">Save video</button></div></div>' + TAIL + RES('Download video')),
  'Speed up or slow down a video in your browser. Nothing is uploaded. Free.', ''),
 ('join-videos', 'Video tool', 'Join videos', 'Put several clips together into one video, in the order you choose.',
  P(VIDMANY + '<ul class="files" id="files"></ul><div id="opts" hidden>' + GRID(F('Shape', '<select id="shape"><option value="first">Same as the first clip</option><option value="916">Tall 9:16</option><option value="169">Wide 16:9</option><option value="11">Square</option></select>'),
    F('Quality', '<select id="res"><option value="720">720p</option><option value="1080">1080p</option><option value="480">480p · smaller</option></select>')) +
    '<p class="note" id="est"></p><div class="row"><button class="btn" id="go">Join videos</button></div></div>' + TAIL + RES('Download video')),
  'Merge video clips into one in your browser. Nothing is uploaded. Free.', ''),
 ('add-music', 'Video tool', 'Add music to a video', 'Put a song or voice-over under a video, and choose how loud each one is.',
  P(VID1 + FILES + '<div id="opts" hidden>' + PREV + '<div class="row"><label class="btn ghost" style="cursor:pointer">Choose music<input id="music" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac" hidden></label><span class="note" id="mname">No music chosen yet</span></div>' +
    GRID(F('Music volume <span id="mvv">80%</span>', '<input id="mv" type="range" min="0" max="100" value="80">'), F('Video’s own sound <span id="vvv">40%</span>', '<input id="vv" type="range" min="0" max="100" value="40">'), F('Music starts at (seconds)', NUMIN('off', '0', '', 'any', '3600'))) +
    CHK('loop', 'Repeat the music if it’s shorter', True) + CHK('fade', 'Fade the music out at the end', True) + '<div class="row"><button class="btn" id="go" disabled>Save video</button></div></div>' + TAIL + RES('Download video')),
  'Add background music to a video in your browser. Nothing is uploaded. Free.', ''),
 ('audio-cutter', 'Audio tool', 'Audio cutter', 'Cut a song or voice note down to the part you want, with a fade in and out. Good for ringtones.',
  P(AUD1 + FILES + '<div id="opts" hidden><canvas id="wave" class="wave" aria-label="The sound wave. The kept part is lit."></canvas>' + TRIMUI +
    '<div class="row"><button class="btn ghost" id="play" type="button">▶ Play the part</button>' + CHK('fin', 'Fade in', True) + CHK('fout', 'Fade out', True) + '</div><div class="row"><button class="btn" id="go">Save as WAV</button></div></div>' + TAIL + RES('Download WAV')),
  'Cut and trim audio files in your browser, with fade in and out. Make ringtones. Nothing is uploaded. Free.', ''),
 ('voice-recorder', 'Audio tool', 'Voice recorder', 'Record your voice, play it back, and save it.',
  P('<div class="rec"><button class="btn" id="go" type="button">● Record</button><span class="big" id="time">0:00</span></div><canvas id="meter" class="meter" aria-hidden="true"></canvas>'
    '<ul class="files" id="list"></ul><p class="note">Your browser asks to use the microphone. The sound stays on this device; recordings are gone when you close the page unless you save them.</p>' + TAIL),
  'A free online voice recorder that works in your browser. Nothing is uploaded or stored.', ''),
 ('screen-recorder', 'Video tool', 'Screen recorder', 'Record your screen, a window or a tab, with your voice if you like.',
  P(CHK('mic', 'Also record my microphone') + CHK('sys', 'Record the sound from the tab or screen', True) + '<div class="row"><button class="btn" id="go" type="button">Start recording</button><span class="big" id="time"></span></div>'
    '<video id="pv" class="vid" playsinline controls hidden></video><div class="row"><button class="btn" id="dl2" type="button" hidden>Download video</button></div>'
    '<p class="note" id="sup">Works in Chrome, Edge and Firefox on a computer. Phones don’t allow websites to record the screen; use your phone’s own screen recorder.</p>' + TAIL),
  'Record your screen in the browser, with microphone, and save the video. Nothing is uploaded. Free.', ''),
 ('subtitle-maker', 'Video tool', 'Subtitle maker', 'Play your video, type what’s said, and save subtitles as SRT or VTT.',
  P(VID1 + FILES + '<div id="opts" hidden><div class="vwrap" id="vwrap"><video id="pv" class="vid" playsinline controls preload="metadata" aria-label="Your video"></video><div class="cap" id="cap" aria-live="polite"></div></div>'
    '<div class="row"><input id="line" type="text" maxlength="200" placeholder="Type a caption, then tap Add" style="flex:1"><button class="btn" id="add" type="button">Add at this moment</button></div>' +
    F('Each caption lasts (seconds)', NUMIN('dur', '3', '', '0.1', '30')) + '<div class="rows" id="cues"></div>'
    '<div class="row"><button class="btn" id="srt" type="button">Save .srt</button><button class="btn ghost" id="vtt" type="button">Save .vtt</button></div></div>' + TAIL),
  'Make subtitles for a video in your browser and save SRT or VTT files. Nothing is uploaded. Free.', ''),
 # ── Text ──
 ('word-cloud', 'Text tool', 'Word cloud', 'Paste any text and see its most used words as a picture.',
  P(TA('text', 'Paste text here', 8) + GRID(F('Words', '<select id="n"><option>40</option><option selected>80</option><option>150</option></select>'), F('Colours', '<select id="pal"><option value="teal">Teal and blue</option><option value="sun">Sunset</option><option value="mono">Black and white</option></select>'),
    F('Shape', '<select id="shape"><option value="wide">Wide</option><option value="sq">Square</option><option value="tall">Tall</option></select>')) + CHK('skip', 'Leave out small words (the, and, of…)', True) +
    CV('Your word cloud') + '<div class="row"><button class="btn ghost" id="again" type="button">Shuffle</button><button class="btn" id="go" type="button">Save PNG</button></div>' + TAIL),
  'Make a word cloud from any text in your browser and save it as a picture. Nothing is uploaded. Free.', ''),
 ('find-replace', 'Text tool', 'Find and replace', 'Change a word or phrase everywhere in a piece of text at once.',
  P(TA('text', 'Paste your text here', 9) + GRID(F('Find', '<input id="f" type="text" maxlength="500">'), F('Replace with', '<input id="r" type="text" maxlength="500">')) +
    '<div class="row">' + CHK('case', 'Match capitals') + CHK('word', 'Whole words only') + CHK('rx', 'Pattern (regular expression)') + '</div><p class="note" id="count"></p>' + OUT(9) + COPYSAVE + TAIL),
  'Find and replace text online, with whole-word and pattern options, in your browser. Nothing is uploaded. Free.', ''),
 ('sort-lines', 'Text tool', 'Sort and dedupe lines', 'Put a list in order, shuffle it, or take out the repeats.',
  P(TA('text', 'One item per line', 9) + '<div class="tabs" role="group" id="ops"><button class="btn ghost sm" data-op="az" aria-pressed="true" type="button">A → Z</button><button class="btn ghost sm" data-op="za" type="button" aria-pressed="false">Z → A</button>'
    '<button class="btn ghost sm" data-op="num" type="button" aria-pressed="false">Numbers</button><button class="btn ghost sm" data-op="len" type="button" aria-pressed="false">Shortest first</button><button class="btn ghost sm" data-op="rev" type="button" aria-pressed="false">Reverse</button><button class="btn ghost sm" data-op="mix" type="button" aria-pressed="false">Shuffle</button><button class="btn ghost sm" data-op="keep" type="button" aria-pressed="false">Keep order</button></div>'
    '<div class="row">' + CHK('dupe', 'Remove repeats', True) + CHK('empty', 'Remove empty lines', True) + CHK('trim', 'Trim spaces', True) + CHK('ic', 'Ignore capitals') + '</div><p class="note" id="count"></p>' + OUT(9) + COPYSAVE),
  'Sort lines alphabetically, remove duplicate lines, shuffle a list, in your browser. Free.', ''),
 ('fancy-text', 'Text tool', 'Fancy fonts', 'Type once and copy your words in bold, script, outline and more, for bios, captions and posts.',
  P(F('Your text', '<input id="t" type="text" maxlength="300" value="drakiverse studio">') + '<div class="rows" id="list"></div>'
    '<p class="note">These are special Unicode letters, so they paste anywhere. Screen readers may read them oddly, so keep important words plain.</p>'),
  'Fancy text generator: bold, italic, script, bubble and more for Instagram and TikTok bios. Copy and paste. Free.', ''),
 # ── Money ──
 ('sales-tax', 'Money tool', 'Sales tax calculator', 'Add GST, HST or PST to a price, or take it out of a total, for any province.',
  P('<div id="calc">' + GRID(F('Province', PROV), F('Amount', NUMIN('amt', '100', '', 'any', '100000000')), F('The amount is', '<select id="mode"><option value="add">Before tax</option><option value="rem">After tax, tax included</option></select>')) +
    '</div><div id="out" aria-live="polite"></div><p class="note">Rates for 2026. Some items (like basic groceries) aren’t taxed, and a few provinces tax some things differently.</p>'),
  'Canadian sales tax calculator for 2026: GST, HST, PST and QST for every province, forwards and backwards. Free.', LASTLY),
 ('tip-calculator', 'Money tool', 'Tip calculator', 'Work out the tip and what each person pays.',
  P('<div id="calc">' + GRID(F('Bill', NUMIN('bill', '84.50', '', 'any', '1000000')), F('Tip %', NUMIN('pct', '18', '', 'any', '100')), F('People', NUMIN('ppl', '2', '', '1', '100')), F('Currency', CUR)) +
    '<div class="row"><button class="btn ghost sm" type="button" data-p="10">10%</button><button class="btn ghost sm" type="button" data-p="15">15%</button><button class="btn ghost sm" type="button" data-p="18">18%</button><button class="btn ghost sm" type="button" data-p="20">20%</button><button class="btn ghost sm" type="button" data-p="25">25%</button></div>' +
    CHK('round', 'Round each share up to a whole number') + '</div><div id="out" aria-live="polite"></div>'),
  'Tip calculator: the tip and each person’s share, with rounding. Free.', LASTLY),
 ('discount-calculator', 'Money tool', 'Discount and unit price', 'See the real price after a sale, or which size is the better deal.',
  P(TABS([('sale', 'Sale price'), ('unit', 'Which is cheaper?')]) + '<div data-panel="sale">' + GRID(F('Price', NUMIN('p', '79.99', '', 'any', '100000000')), F('% off', NUMIN('d1', '30', '', 'any', '100')), F('Extra % off', NUMIN('d2', '', 'Like 10', 'any', '100')), F('Tax %', NUMIN('tx', '13', '', 'any', '50'))) + '<div id="out1" aria-live="polite"></div></div>'
    '<div data-panel="unit" hidden><div class="rows" id="items"></div><button class="btn ghost sm" id="add" type="button">+ Add another</button><div id="out2" aria-live="polite"></div></div>'),
  'Discount calculator with stacked discounts and tax, plus a unit price comparison to find the better deal. Free.', ''),
 ('savings-goal', 'Money tool', 'Savings goal', 'How much to put away each week or month to reach a goal by a date.',
  P('<div id="calc">' + GRID(F('Goal', NUMIN('goal', '5000', '', 'any', '100000000')), F('Saved already', NUMIN('have', '500', '', 'any', '100000000')), F('By', '<input id="by" type="date">'),
    F('Interest % a year (optional)', NUMIN('rate', '', 'Like 3', 'any', '50')), F('Currency', CUR)) + '</div><div id="out" aria-live="polite"></div><p class="note">The maths only, not advice.</p>'),
  'Savings goal calculator: how much to save each week, two weeks or month to reach your goal by a date. Free.', LASTLY),
 ('take-home-pay', 'Money tool', 'Take-home pay calculator', 'A rough idea of your pay after income tax and payroll deductions, in your country.',
  P('<div id="calc">' + GRID(F('Country', '<select id="cty"><option value="CA">🇨🇦 Canada</option><option value="US">🇺🇸 United States</option><option value="GB">🇬🇧 United Kingdom</option><option value="AU">🇦🇺 Australia</option>'
    '<option value="NZ">🇳🇿 New Zealand</option><option value="IE">🇮🇪 Ireland</option><option value="IN">🇮🇳 India</option><option value="KR">🇰🇷 South Korea</option><option value="SG">🇸🇬 Singapore</option><option value="AE">🇦🇪 United Arab Emirates</option></select>'),
    F('Pay', NUMIN('amt', '60000', '', 'any', '10000000000')), F('Per', '<select id="per"><option value="y">Year</option><option value="m">Month</option><option value="b">2 weeks</option><option value="w">Week</option><option value="h">Hour</option></select>'),
    F('Hours a week', NUMIN('hrs', '37.5', '', 'any', '100'))) +
    '<div id="more" class="opts" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"></div></div><div id="out" aria-live="polite"></div><p class="note" id="basis"></p>'
    '<p class="note">An estimate for one employee with only the basic allowances and credits. Your real pay depends on your employer, benefits, pension, other credits and where you live. This is not tax advice.</p>'),
  'Take-home pay calculator for Canada, the US, UK, Australia, New Zealand, Ireland, India, South Korea, Singapore and the UAE: tax and payroll deductions per year, month and paycheque. Free.', DRAKIO),
 ('fuel-cost', 'Money tool', 'Trip fuel cost', 'What a drive costs in gas, and each person’s share.',
  P('<div id="calc">' + GRID(F('Distance (km)', NUMIN('km', '450', '', 'any', '100000')), F('Car uses (L/100 km)', NUMIN('use', '8.5', '', 'any', '50')), F('Gas price (per litre)', NUMIN('price', '1.55', '', 'any', '20')),
    F('People sharing', NUMIN('ppl', '1', '', '1', '50')), F('Currency', CUR)) + CHK('rt', 'Round trip (there and back)', True) + '</div><div id="out" aria-live="polite"></div>'),
  'Trip fuel cost calculator in litres per 100 km: total gas cost and split per person. Free.', ''),
 # ── Everyday ──
 ('age-calculator', 'Everyday tool', 'Age calculator', 'Your exact age in years, months and days, and how long until your next birthday.',
  P('<div id="calc">' + GRID(F('Born on', '<input id="dob" type="date" value="1995-06-15">'), F('Age on', '<input id="on" type="date">')) + '</div><div id="out" aria-live="polite"></div>'),
  'Age calculator: exact age in years, months and days, total days, and the next birthday. Free.', ''),
 ('calendar-maker', 'Everyday tool', 'Calendar maker', 'Make a clean month or whole-year calendar to print or share.',
  P(GRID(F('Year', NUMIN('yr', '2027', '', '1', '2200')), F('Month', '<select id="mo"><option value="all">Whole year</option></select>'), F('Week starts', '<select id="ws"><option value="0">Sunday</option><option value="1">Monday</option></select>'),
    F('Paper', '<select id="paper"><option value="letter">Letter</option><option value="a4">A4</option></select>')) + F('Title (optional)', '<input id="title" type="text" maxlength="60" placeholder="Like Family calendar">') +
    CHK('hol', 'Show Canadian holidays', True) + CV('Your calendar') + '<div class="row"><button class="btn" id="go">Download PDF</button><button class="btn ghost" id="png" type="button">Save picture</button></div>' + TAIL),
  'Printable calendar maker: any month or year, Sunday or Monday start, with Canadian holidays. Download a PDF. Free.', LASTLY),
 ('habit-tracker', 'Everyday tool', 'Habit tracker', 'A printable month of checkboxes for the habits you want to keep.',
  P(GRID(F('Month', '<input id="mo" type="month">'), F('Paper', '<select id="paper"><option value="letter">Letter</option><option value="a4">A4</option></select>')) +
    F('Habits, one per line (up to 12)', TA('habits', 'Drink water', 6)) + CV('Your habit tracker') + '<div class="row"><button class="btn" id="go">Download PDF</button></div>' + TAIL),
  'Free printable habit tracker: type your habits and download a month of checkboxes as a PDF.', QUAD),
 ('typing-test', 'Everyday tool', 'Typing speed test', 'Type the passage as fast as you can. See your words a minute and accuracy.',
  P(GRID(F('Time', '<select id="len"><option value="30">30 seconds</option><option value="60" selected>1 minute</option><option value="120">2 minutes</option></select>')) +
    '<div class="typebox" id="passage" aria-label="The passage to type"></div><textarea id="type" rows="3" placeholder="Start typing here; the clock starts with your first letter" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>'
    '<div id="stats"></div><div class="row"><button class="btn ghost" id="again" type="button">New passage</button></div>'),
  'Free typing speed test: words per minute and accuracy, in your browser.', ''),
 ('encode-decode', 'Everyday tool', 'Base64 and URL encoder', 'Encode or decode Base64, URLs and HTML characters.',
  P(MODES([('b64e', 'Base64 encode'), ('b64d', 'Base64 decode'), ('urle', 'URL encode'), ('urld', 'URL decode'), ('htmle', 'HTML escape'), ('htmld', 'HTML unescape')]) + TA('text', 'Type or paste here', 7) + OUT(7) + COPYSAVE + TAIL),
  'Base64 encode and decode, URL encode and decode, HTML escape, in your browser. Free.', ''),
 ('hash-checker', 'Everyday tool', 'Hash checker', 'Get the SHA-256, SHA-1 or MD5 of a file or text, and check it against one you were given.',
  P(TABS([('file', 'A file'), ('text', 'Text')]) + '<div data-panel="file">' + drop('*/*', 'Drop a file here', 'Any file · up to 2 GB') + FILES + '</div><div data-panel="text" hidden>' + TA('text', 'Type or paste text', 5) + '</div>' +
    F('Compare with (optional)', '<input id="cmp" type="text" maxlength="200" placeholder="Paste the hash you were given" spellcheck="false">') + '<div class="rows" id="out"></div>' + TAIL),
  'Check a file’s SHA-256, SHA-1, SHA-512 or MD5 hash in your browser. Nothing is uploaded. Free.', ''),
 ('lorem-ipsum', 'Everyday tool', 'Lorem ipsum', 'Placeholder text for designs and mock-ups.',
  P(GRID(F('How many', NUMIN('n', '3', '', '1', '100')), F('Of', '<select id="unit"><option value="p">Paragraphs</option><option value="s">Sentences</option><option value="w">Words</option></select>')) +
    CHK('start', 'Start with “Lorem ipsum dolor sit amet”', True) + OUT(10) + COPYSAVE),
  'Lorem ipsum generator: paragraphs, sentences or words of placeholder text. Free.', ''),
 ('contrast-checker', 'Everyday tool', 'Colour contrast checker', 'Check that text is easy to read on its background (WCAG AA and AAA).',
  P('<div id="calc">' + GRID(F('Text colour', '<input id="fg" type="color" value="#0b2a3a">'), F('Text hex', '<input id="fgx" type="text" value="#0b2a3a" maxlength="9">'),
    F('Background', '<input id="bgc" type="color" value="#7fe3d0">'), F('Background hex', '<input id="bgx" type="text" value="#7fe3d0" maxlength="9">')) +
    '<div class="row"><button class="btn ghost sm" id="swap" type="button">⇄ Swap</button></div></div><div class="sample" id="sample"><b>Big heading text</b><p>Normal body text, like this sentence, needs more contrast to be easy to read.</p></div><div id="out" aria-live="polite"></div>'),
  'Colour contrast checker for WCAG AA and AAA: contrast ratio for text and background colours. Free.', ''),
 ('qr-reader', 'Everyday tool', 'QR code reader', 'Read a QR code from a photo or screenshot, or with your camera.',
  P(drop('image/*', 'Drop a photo of a QR code', 'or a screenshot · tap to choose') + '<div class="row" style="margin-top:12px"><button class="btn ghost" id="cam" type="button">Use the camera</button></div>'
    '<video id="pv" class="vid" playsinline muted hidden aria-label="Camera"></video><div class="result" id="result" style="display:none"><div class="big">Found</div><pre class="qrout" id="txt"></pre>'
    '<div class="row"><button class="btn" id="copy" type="button">Copy</button><a class="btn ghost" id="open" href="#" target="_blank" rel="noopener noreferrer nofollow" hidden>Open link</a></div><p class="note" id="warn"></p></div>' + TAIL +
    '<p class="note">The picture is read on your device. Check a link before you open it: QR codes can point anywhere.</p>'),
  'Read a QR code from an image or with your camera, in your browser. Nothing is uploaded. Free.', ''),
]
for (path, kick, title, lede, panel, desc, extra) in pages5:
    tool(path, kick, title, lede, PILLS, panel, desc, '/js/tools/' + path + '.js', extra)
