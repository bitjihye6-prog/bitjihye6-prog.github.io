# The pages for the second batch of tools. Run through tools/_build.py (it defines tool(), DRAKIO and friends).
def drop(accept, label, small, multiple=False):
    return (f'<div class="drop" id="drop" tabindex="0" role="button" aria-label="{label}"><input id="file" type="file" accept="{accept}"{" multiple" if multiple else ""}>'
            f'<strong>{label}</strong><small>{small}</small></div>')
PDF1 = drop('application/pdf,.pdf', 'Drop a PDF here', 'or tap to choose one · up to 150 MB')
IMG1 = drop('image/*', 'Drop an image here', 'JPG, PNG, WebP and more · or tap to choose')
TAIL = '<p class="status" id="status" aria-live="polite"></p><div class="bar" id="bar"><i></i></div>'
RES = lambda btn: f'<div class="result" id="result"><div class="big" id="saved"></div><p class="note" id="sizes"></p><button class="btn" id="dl">{btn}</button></div>'
P = lambda inner: f'<section class="panel">{inner}</section>'
F = lambda label, inp: f'<label class="f">{label}{inp}</label>'
GRID = lambda *x: '<div class="opts" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">' + ''.join(x) + '</div>'
RADIO = lambda name, opts: '<div class="opts">' + ''.join(f'<label class="opt"><input type="radio" name="{name}" value="{v}"{" checked" if i == 0 else ""}><div><b>{t}</b><span>{d}</span></div></label>' for i, (v, t, d) in enumerate(opts)) + '</div>'
PILLS = ['Runs on your device', 'No sign-up', 'Free']
TA = lambda id, ph, rows=10: f'<textarea id="{id}" rows="{rows}" placeholder="{ph}" spellcheck="false" maxlength="2000000"></textarea>'

pages = [
 ('split-pdf', 'PDF tool', 'Split PDF', 'Pull out the pages you need, or save every page as its own PDF.',
  P(PDF1 + '<ul class="files" id="files"></ul><div id="opts" hidden>' + RADIO('mode', [('range', 'Pick pages', 'Type the pages to keep, like 1-3, 5'), ('each', 'Every page on its own', 'You get a zip with one PDF per page')]) +
    F('Pages to keep', '<input id="pages" type="text" placeholder="1-3, 5" inputmode="numeric" maxlength="200">') + '<div class="row" style="margin-top:14px"><button class="btn" id="go">Split PDF</button></div></div>' + TAIL + RES('Download')),
  'Split a PDF or extract pages in your browser. Nothing is uploaded. Free, no sign-up.', DRAKIO),
 ('rotate-pdf', 'PDF tool', 'Rotate PDF', 'Turn sideways or upside-down pages the right way up.',
  P(PDF1 + '<ul class="files" id="files"></ul><div id="opts" hidden>' + RADIO('deg', [('90', 'Quarter turn right', '90° clockwise'), ('180', 'Upside down', '180°'), ('270', 'Quarter turn left', '90° anticlockwise')]) +
    F('Which pages (leave empty for all)', '<input id="pages" type="text" placeholder="All pages, or like 2, 4-6" maxlength="200">') + '<div class="row" style="margin-top:14px"><button class="btn" id="go">Rotate PDF</button></div></div>' + TAIL + RES('Download PDF')),
  'Rotate PDF pages in your browser. Nothing is uploaded. Free, no sign-up.', ''),
 ('remove-pdf-pages', 'PDF tool', 'Remove pages', 'Delete the pages you don’t need from a PDF.',
  P(PDF1 + '<ul class="files" id="files"></ul><div id="opts" hidden>' + F('Pages to remove', '<input id="pages" type="text" placeholder="like 2, 4-6" maxlength="200">') +
    '<div class="row" style="margin-top:14px"><button class="btn" id="go">Remove pages</button></div></div>' + TAIL + RES('Download PDF')),
  'Remove pages from a PDF in your browser. Nothing is uploaded. Free, no sign-up.', ''),
 ('pdf-to-images', 'PDF tool', 'PDF to images', 'Save each page of a PDF as a JPG or PNG picture.',
  P(PDF1 + '<ul class="files" id="files"></ul><div id="opts" hidden>' + GRID(F('Format', '<select id="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select>'),
    F('Sharpness', '<select id="dpi"><option value="100">Screen (100 dpi)</option><option value="150" selected>Good (150 dpi)</option><option value="220">Print (220 dpi)</option></select>')) +
    '<div class="row"><button class="btn" id="go">Make images</button></div></div>' + TAIL + RES('Download')),
  'Convert PDF pages to JPG or PNG images in your browser. Nothing is uploaded. Free.', ''),
 ('images-to-pdf', 'PDF tool', 'Images to PDF', 'Turn photos, scans or screenshots into one PDF, in the order you choose.',
  P(drop('image/*', 'Drop images here', 'JPG, PNG, WebP · add as many as you like', True) + '<ul class="files" id="files"></ul><div id="opts" hidden>' +
    GRID(F('Page size', '<select id="size"><option value="fit">Same as each image</option><option value="a4">A4</option><option value="letter">Letter</option></select>'),
         F('Margin', '<select id="margin"><option value="0">None</option><option value="18" selected>Small</option><option value="40">Large</option></select>')) +
    '<div class="row"><button class="btn" id="go">Make PDF</button></div></div>' + TAIL + RES('Download PDF')),
  'Combine images into a PDF in your browser. Nothing is uploaded. Free, no sign-up.', DRAKIO),
 ('pdf-page-numbers', 'PDF tool', 'Add page numbers', 'Number every page of a PDF, where you want them.',
  P(PDF1 + '<ul class="files" id="files"></ul><div id="opts" hidden>' + GRID(
    F('Position', '<select id="pos"><option value="bc">Bottom centre</option><option value="br">Bottom right</option><option value="bl">Bottom left</option><option value="tr">Top right</option></select>'),
    F('Style', '<select id="style"><option value="n">1, 2, 3</option><option value="pn">Page 1 of 9</option></select>'),
    F('Start at', '<input id="start" type="number" value="1" min="0" max="99999">'), F('Skip the first page', '<select id="skip"><option value="0">No</option><option value="1">Yes</option></select>')) +
    '<div class="row"><button class="btn" id="go">Add numbers</button></div></div>' + TAIL + RES('Download PDF')),
  'Add page numbers to a PDF in your browser. Nothing is uploaded. Free, no sign-up.', ''),
 ('compress-image', 'Image tool', 'Compress image', 'Make photos smaller in file size, keeping them looking good.',
  P(IMG1 + '<div id="opts" hidden><img class="preview" id="preview" alt="Your image"><p class="note" id="orig"></p>' + GRID(
    F('Save as', '<select id="fmt"><option value="image/jpeg">JPG</option><option value="image/webp">WebP (smallest)</option></select>'),
    F('Quality <span id="qv">72%</span>', '<input id="qual" type="range" min="30" max="95" value="72">'),
    F('Longest side (optional)', '<select id="max"><option value="0">Keep size</option><option value="3000">3000 px</option><option value="2000">2000 px</option><option value="1280">1280 px</option></select>')) +
    '<div class="row"><button class="btn" id="go">Compress image</button></div></div>' + TAIL + RES('Download image')),
  'Compress JPG, PNG and WebP images in your browser. Nothing is uploaded. Free.', ''),
 ('convert-image', 'Image tool', 'Convert image', 'Change a picture to JPG, PNG or WebP.',
  P(IMG1 + '<div id="opts" hidden><img class="preview" id="preview" alt="Your image"><p class="note" id="orig"></p>' + RADIO('fmt', [('image/jpeg', 'JPG', 'Best for photos, works everywhere'), ('image/png', 'PNG', 'Sharp edges, keeps see-through parts'), ('image/webp', 'WebP', 'Smallest files, works in modern apps')]) +
    '<div class="row"><button class="btn" id="go">Convert</button></div></div>' + TAIL + RES('Download image')),
  'Convert images between JPG, PNG and WebP in your browser. Nothing is uploaded. Free.', ''),
 ('crop-image', 'Image tool', 'Crop image', 'Drag the box to the part you want to keep.',
  P(IMG1 + '<div id="opts" hidden><div class="cropwrap" id="cropwrap"><canvas id="cv"></canvas><div class="cropbox" id="box"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div>' +
    '<div class="row" style="margin:14px 0"><span class="note">Shape:</span>' + ''.join(f'<button class="btn ghost sm" data-ar="{v}">{t}</button>' for v, t in [('0', 'Free'), ('1', 'Square'), ('0.8', '4:5'), ('1.7778', '16:9'), ('0.75', '3:4')]) + '</div>' +
    '<p class="note" id="dims"></p><div class="row"><button class="btn" id="go">Crop</button></div></div>' + TAIL + RES('Download image')),
  'Crop images in your browser. Nothing is uploaded. Free, no sign-up.', ''),
 ('passport-photo', 'Image tool', 'Passport photo', 'Fit a photo to an ID size, then print it on one 4×6 photo.',
  P(IMG1 + '<div id="opts" hidden>' + GRID(F('Size', '<select id="spec"><option value="ca">Canada passport · 50 × 70 mm</option><option value="us">US passport · 2 × 2 in</option><option value="eu">UK / EU · 35 × 45 mm</option><option value="in">India · 35 × 45 mm</option><option value="sq">Online forms · 600 × 600 px</option></select>')) +
    '<div class="ppwrap"><canvas id="pp"></canvas></div><p class="note">Drag the photo to move it. Line the chin up with the lower guide and the top of the head with the upper guide.</p>' +
    F('Zoom', '<input id="zoom" type="range" min="100" max="400" value="100">') +
    '<div class="row" style="margin-top:14px"><button class="btn" id="go">Save photo</button><button class="btn ghost" id="sheet">Save a 4×6 print sheet</button></div>' +
    '<p class="note">Rules differ by country and change over time (background colour, glasses, expression). Check your government’s current photo rules before you print.</p></div>' + TAIL + RES('Download')),
  'Make a passport or ID photo at the right size, plus a 4×6 print sheet, in your browser. Nothing is uploaded.', ''),
 ('remove-background', 'Image tool', 'Remove background', 'Clear a plain background, like a wall or a table, and get a see-through PNG.',
  P(IMG1 + '<div id="opts" hidden><p class="note">Tap the background in the picture to pick its colour. Works best on plain, even backgrounds.</p>' +
    '<div class="ppwrap"><canvas id="cv" class="pick"></canvas></div>' + GRID(F('How much to clear <span id="tv">30</span>', '<input id="tol" type="range" min="4" max="90" value="30">'), F('Soft edges', '<select id="soft"><option value="1" selected>On</option><option value="0">Off</option></select>')) +
    '<div class="row"><button class="btn" id="go">Remove background</button></div></div>' + TAIL + RES('Download PNG')),
  'Remove a plain background from a photo in your browser. Nothing is uploaded. Free.', ''),
 ('word-counter', 'Text tool', 'Word counter', 'Words, characters, sentences and reading time, as you type.',
  P(TA('text', 'Type or paste your text here', 12) + '<div class="stats" id="stats"></div>'), 'Count words and characters, with reading time. Nothing is sent anywhere. Free.', ''),
 ('case-converter', 'Text tool', 'Case converter', 'Change text to UPPER, lower, Title or Sentence case.',
  P(TA('text', 'Type or paste your text here') + '<div class="row" style="margin-top:12px">' + ''.join(f'<button class="btn ghost sm" data-case="{v}">{t}</button>' for v, t in [('upper', 'UPPER CASE'), ('lower', 'lower case'), ('title', 'Title Case'), ('sentence', 'Sentence case')]) +
    '<button class="btn sm" id="copy">Copy</button></div>' + TAIL), 'Convert text to upper, lower, title or sentence case. Nothing is sent anywhere. Free.', ''),
 ('clean-text', 'Text tool', 'Clean up text', 'Remove extra spaces, empty lines and odd line breaks from pasted text.',
  P(TA('text', 'Paste your text here') + '<div class="opts">' + ''.join(f'<label class="opt"><input type="checkbox" id="{i}"{" checked" if c else ""}><div><b>{t}</b><span>{d}</span></div></label>' for i, t, d, c in [
    ('sp', 'Extra spaces', 'Turn double spaces into one', True), ('el', 'Empty lines', 'Remove blank lines', True), ('jn', 'Broken lines', 'Join lines that were cut mid-sentence, like text copied from a PDF', False),
    ('qt', 'Curly quotes', 'Make quotes and dashes plain', False), ('du', 'Repeated lines', 'Keep only the first copy of each line', False)]) + '</div>' +
    '<div class="row"><button class="btn" id="go">Clean up</button><button class="btn ghost" id="copy">Copy</button></div>' + TAIL), 'Remove extra spaces and line breaks from text. Nothing is sent anywhere. Free.', ''),
 ('compare-text', 'Text tool', 'Compare text', 'Paste two versions and see exactly what changed.',
  P('<div class="two">' + F('Before', TA('a', 'The first version', 9)) + F('After', TA('b', 'The changed version', 9)) + '</div><div class="row" style="margin-top:12px"><button class="btn" id="go">Compare</button></div>' + TAIL +
    '<div class="diff" id="diff"></div>'), 'Compare two pieces of text and highlight the changes. Nothing is sent anywhere. Free.', ''),
 ('qr-code-maker', 'Everyday tool', 'QR code maker', 'Make a QR code for a link, text or Wi-Fi, and save it as a picture.',
  P(F('Link or text', '<input id="txt" type="text" placeholder="https://drakiverse.studio" maxlength="2000">') + GRID(
    F('Size', '<select id="px"><option value="512">Small · 512 px</option><option value="1024" selected>Medium · 1024 px</option><option value="2048">Large · 2048 px</option></select>'),
    F('Damage protection', '<select id="lvl"><option value="M">Normal</option><option value="L">Low (simplest code)</option><option value="Q">High</option><option value="H">Highest (for logos or stickers)</option></select>'),
    F('Colour', '<input id="fg" type="color" value="#05070d">'), F('Background', '<input id="bg" type="color" value="#ffffff">')) +
    '<div class="qrout"><canvas id="qr" width="256" height="256" aria-label="Your QR code"></canvas></div><div class="row"><button class="btn" id="dl">Download PNG</button><button class="btn ghost" id="dlsvg">Download SVG</button></div>' + TAIL),
  'Make a QR code for a link or text and download it as PNG or SVG. Made on your device. Free.', ''),
 ('password-generator', 'Everyday tool', 'Password generator', 'Strong random passwords, made on your device and never sent anywhere.',
  P(GRID(F('Length <span id="lv">18</span>', '<input id="len" type="range" min="8" max="64" value="18">'), F('How many', '<select id="count"><option>1</option><option selected>5</option><option>10</option></select>')) +
    '<div class="opts">' + ''.join(f'<label class="opt"><input type="checkbox" id="{i}"{" checked" if c else ""}><div><b>{t}</b></div></label>' for i, t, c in [('up', 'Capital letters (A–Z)', True), ('lo', 'Small letters (a–z)', True), ('di', 'Numbers (0–9)', True), ('sy', 'Symbols (!@#…)', True), ('am', 'Leave out look-alikes (0 O 1 l I)', True)]) + '</div>' +
    '<div class="row"><button class="btn" id="go">New passwords</button></div><ul class="files pw" id="list"></ul><p class="note" id="strength"></p>'),
  'Generate strong random passwords on your device. Nothing is sent or saved. Free.', ''),
 ('invoice-maker', 'Everyday tool', 'Invoice maker', 'Fill in the details and download a clean PDF invoice.',
  P('<div class="two">' + F('From (you or your business)', TA('from', 'Name\nAddress\nEmail', 4)) + F('Bill to', TA('to', 'Client name\nAddress', 4)) + '</div>' + GRID(
    F('Invoice number', '<input id="num" type="text" value="INV-001" maxlength="40">'), F('Date', '<input id="date" type="date">'), F('Due date', '<input id="due" type="date">'),
    F('Currency', '<select id="cur"><option>CAD</option><option>USD</option><option>EUR</option><option>GBP</option><option>AUD</option><option>INR</option><option>KRW</option></select>'),
    F('Tax %', '<input id="tax" type="number" value="13" min="0" max="100" step="0.01">')) +
    '<div class="items" id="items"></div><div class="row"><button class="btn ghost sm" id="add">+ Add line</button><span class="big" id="total"></span></div>' +
    F('Notes (optional)', TA('notes', 'Thank you for your business.', 2)) + '<div class="row" style="margin-top:14px"><button class="btn" id="go">Download PDF invoice</button></div>' + TAIL),
  'Make a PDF invoice in your browser. Nothing you type is sent or saved. Free, no sign-up.', ''),
 ('date-calculator', 'Everyday tool', 'Date calculator', 'Count the days between two dates, or find a date before or after another.',
  P('<h3 class="h3">Between two dates</h3>' + GRID(F('From', '<input id="d1" type="date">'), F('To', '<input id="d2" type="date">')) + '<div class="stats" id="between"></div>' +
    '<h3 class="h3">Add or take away</h3>' + GRID(F('Start', '<input id="d3" type="date">'), F('Number', '<input id="n" type="number" value="30" min="-100000" max="100000">'),
    F('Unit', '<select id="unit"><option value="d">days</option><option value="bd">working days (Mon–Fri)</option><option value="w">weeks</option><option value="m">months</option><option value="y">years</option></select>')) + '<div class="stats" id="added"></div>'),
  'Days between dates, working days, and adding days, weeks or months to a date. Free.', ''),
 ('unit-converter', 'Everyday tool', 'Unit converter', 'Length, weight, temperature, volume, area, speed and data.',
  P(GRID(F('Type', '<select id="cat"></select>'), F('Amount', '<input id="v" type="number" value="1" step="any">'), F('From', '<select id="from"></select>'), F('To', '<select id="to"></select>')) + '<div class="big" id="out"></div><div class="stats" id="all"></div>'),
  'Convert length, weight, temperature, volume, area, speed and data units. Free.', ''),
 ('json-formatter', 'Everyday tool', 'JSON formatter', 'Tidy, shrink and check JSON. It stays on your device.',
  P(TA('text', 'Paste JSON here', 12) + '<div class="row" style="margin-top:12px"><select id="ind" class="sel"><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="t">Tabs</option></select><button class="btn" id="fmt">Format</button><button class="btn ghost" id="min">Shrink</button><button class="btn ghost" id="copy">Copy</button></div>' + TAIL),
  'Format, minify and validate JSON in your browser. Nothing is sent anywhere. Free.', ''),
]
for (path, kick, title, lede, panel, desc, extra) in pages:
    tool(path, kick, title, lede, PILLS, panel, desc, '/js/tools/' + path + '.js', extra)
