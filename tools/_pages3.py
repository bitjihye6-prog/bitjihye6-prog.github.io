# The third batch of tool pages. Run through tools/_build.py (it defines tool(), DRAKIO and friends, and _pages.py's helpers).
def promo(app, title, text):
    return f'<a class="panel promo" href="/#app-{app}"><img src="/{app}/icon.png" alt=""><div><b>{title}</b><span>{text} Coming soon to Google Play.</span></div></a>'
LASTLY = promo('lastly', 'Bills every month?', 'Lastly reminds you before bills and expiry dates come due, and splits bills too.')
RENVO = promo('renvo', 'Lose track of subscriptions?', 'Renvo lists every subscription and reminds you before each one renews.')
QUAD = promo('quadpace', 'Training for something?', 'Quadpace tracks your runs, lifts and Hyrox sessions, and lets you race a friend’s ghost.')
FOLD = promo('folderoo', 'Working on a claim?', 'Folderoo keeps every claim’s papers, dates and letters in one folder on your phone.')
PWD = lambda id, label: F(label, f'<input id="{id}" type="password" autocomplete="new-password" maxlength="127">')
NUMIN = lambda id, val='', ph='', step='any', mx='1000000': f'<input id="{id}" type="number" inputmode="decimal" value="{val}" placeholder="{ph}" step="{step}" min="0" max="{mx}">'
TABS = lambda items: '<div class="tabs" role="group">' + ''.join(f'<button class="btn ghost sm" type="button" data-tab="{i}" aria-pressed="{"true" if k == 0 else "false"}">{t}</button>' for k, (i, t) in enumerate(items)) + '</div>'
MODES = lambda items: '<div class="tabs" role="group">' + ''.join(f'<button class="btn ghost sm" type="button" data-mode="{i}" aria-pressed="{"true" if k == 0 else "false"}">{t}</button>' for k, (i, t) in enumerate(items)) + '</div>'
CUR = '<select id="cur"><option>CAD</option><option>USD</option><option>EUR</option><option>GBP</option><option>AUD</option><option>INR</option><option>NGN</option><option>KRW</option></select>'
FILES = '<ul class="files" id="files"></ul>'

pages3 = [
 ('sign-pdf', 'PDF tool', 'Sign PDF', 'Draw your signature, tap where it goes, and save the signed PDF.',
  P(PDF1 + FILES + '<div id="opts" hidden><h3 class="h3">1 · Your signature</h3><canvas class="sigpad" id="pad" aria-label="Draw your signature here"></canvas>'
    '<div class="row" style="margin-top:10px"><button class="btn ghost sm on" type="button" data-ink="#0b1f4d">Dark blue</button><button class="btn ghost sm" type="button" data-ink="#111111">Black</button><button class="btn ghost sm" id="clear" type="button">Clear</button>'
    '<label class="btn ghost sm" style="cursor:pointer">Use a photo of it<input id="sigfile" type="file" accept="image/*" hidden></label></div>'
    '<h3 class="h3">2 · Tap the page where it goes</h3><div class="row"><button class="btn ghost sm" id="prev" type="button">← Page</button><span class="note" id="pgn"></span><button class="btn ghost sm" id="next" type="button">Page →</button><button class="btn ghost sm" id="unplace" type="button" disabled>Remove from this page</button></div>'
    '<div class="pgwrap" id="pvwrap"><canvas id="pv" class="pickcv" aria-label="The page. Tap to place your signature."></canvas></div>' + F('Signature size', '<input id="size" type="range" min="10" max="60" value="30">') +
    '<p class="note" id="placed"></p><div class="row"><button class="btn" id="go" disabled>Save signed PDF</button></div></div>' + TAIL + RES('Download signed PDF')),
  'Sign a PDF by drawing your signature, right in your browser. Your file and signature are never uploaded. Free.', DRAKIO),
 ('fill-pdf-form', 'PDF tool', 'Fill in a PDF form', 'Type into a PDF form’s boxes, tick its checkboxes, and save it.',
  P(PDF1 + FILES + '<div id="opts" hidden><div class="fields" id="fields"></div><label class="opt"><input type="checkbox" id="flat"><div><b>Lock my answers in</b><span>The saved form can’t be changed afterwards</span></div></label>'
    '<div class="row" style="margin-top:14px"><button class="btn" id="go" disabled>Save filled PDF</button></div></div>' + TAIL + RES('Download PDF')),
  'Fill in PDF forms in your browser: text boxes, checkboxes and lists. Nothing is uploaded. Free.', FOLD),
 ('watermark-pdf', 'PDF tool', 'Watermark PDF', 'Put a word like DRAFT, COPY or CONFIDENTIAL on every page.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + F('Watermark text', '<input id="txt" type="text" value="CONFIDENTIAL" maxlength="60">') + GRID(
    F('Where', '<select id="pos"><option value="diag">Across the middle</option><option value="flat">Middle, straight</option><option value="tile">Repeated all over</option><option value="foot">Small, at the bottom</option></select>'),
    F('Size', '<select id="sz"><option value="s">Small</option><option value="m" selected>Medium</option><option value="l">Large</option></select>'),
    F('Colour', '<select id="col"><option value="grey">Grey</option><option value="red">Red</option><option value="blue">Blue</option></select>'),
    F('See-through <span id="ov">25%</span>', '<input id="op" type="range" min="8" max="80" value="25">')) +
    '<div class="row"><button class="btn" id="go">Add watermark</button></div></div>' + TAIL + RES('Download PDF')),
  'Add a text watermark like DRAFT or CONFIDENTIAL to a PDF in your browser. Nothing is uploaded. Free.', ''),
 ('organize-pdf', 'PDF tool', 'Organize pages', 'See every page, then drag to reorder, turn or delete pages.',
  P(PDF1 + FILES + '<div id="opts" hidden><p class="note">Drag a page by its <b>⠿</b> handle, or use the arrows. ↻ turns a page, ✕ deletes it.</p><div class="thumbs" id="thumbs"></div>'
    '<div class="row"><button class="btn" id="go" disabled>Save PDF</button><span class="note" id="count"></span></div></div>' + TAIL + RES('Download PDF')),
  'Reorder, rotate and delete PDF pages by dragging, right in your browser. Nothing is uploaded. Free.', ''),
 ('protect-pdf', 'PDF tool', 'Lock PDF with a password', 'Add a password, so the PDF can only be opened by people who know it.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + GRID(PWD('pw', 'Password'), PWD('pw2', 'Type it again')) +
    '<label class="opt" style="padding:8px 12px"><input type="checkbox" id="show"><div><b>Show password</b></div></label>'
    '<p class="note">Uses AES-256, the strongest lock PDFs have. Pick something you’ll remember: a lost password can’t be recovered.</p>'
    '<div class="row"><button class="btn" id="go">Lock PDF</button></div></div>' + TAIL + RES('Download locked PDF')),
  'Password-protect a PDF with AES-256 encryption, right in your browser. The file and password are never uploaded. Free.', FOLD),
 ('unlock-pdf', 'PDF tool', 'Unlock PDF', 'Remove the password from a PDF you’re allowed to open, so you don’t have to type it every time.',
  P(PDF1 + FILES + '<div id="opts" hidden><div id="pwrow" hidden>' + PWD('pw', 'Password') + '</div>'
    '<p class="note">You need the PDF’s password. This tool can’t guess or break passwords.</p><div class="row"><button class="btn" id="go" disabled>Unlock PDF</button></div></div>' + TAIL + RES('Download unlocked PDF')),
  'Remove a password from a PDF you can open, right in your browser. The file and password are never uploaded. Free.', ''),
 ('flatten-pdf', 'PDF tool', 'Flatten PDF', 'Lock form answers, notes and drawings into the page so they can’t be changed.',
  P(PDF1 + FILES + '<div id="opts" hidden>' + RADIO('mode', [('forms', 'Lock form answers', 'Keeps text sharp and selectable'), ('all', 'Everything into pictures', 'Notes, drawings and stamps too. Text can’t be selected afterwards')]) +
    '<div class="row"><button class="btn" id="go">Flatten PDF</button></div></div>' + TAIL + RES('Download PDF')),
  'Flatten PDF forms and annotations in your browser so they can’t be edited. Nothing is uploaded. Free.', ''),
 ('redact-image', 'Image tool', 'Hide parts of a picture', 'Cover names, account numbers or faces in a screenshot or photo before you share it.',
  P(IMG1 + '<div id="opts" hidden>' + MODES([('black', 'Black box'), ('pixel', 'Pixelate'), ('blur', 'Blur')]) +
    '<canvas id="cv" class="pickcv" aria-label="Your picture. Drag over the parts to hide."></canvas><p class="note" id="n"></p>'
    '<div class="row"><button class="btn ghost" id="undo" disabled>Undo</button><button class="btn" id="go" disabled>Save picture</button></div></div>' + TAIL + RES('Download picture')),
  'Black out, pixelate or blur private details in screenshots and photos, in your browser. Nothing is uploaded. Free.', ''),
 ('text-on-image', 'Image tool', 'Add text to a photo', 'Put a caption, name or repeating watermark on a photo. Drag the text to place it.',
  P(IMG1 + '<div id="opts" hidden>' + F('Text', '<textarea id="txt" rows="2" maxlength="300">Your text</textarea>') + GRID(
    F('Font', '<select id="font"><option value="sans">Clean</option><option value="serif">Classic</option><option value="round">Rounded</option><option value="mono">Typewriter</option></select>'),
    F('Size', '<input id="size" type="range" min="6" max="60" value="22">'), F('Colour', '<input id="col" type="color" value="#ffffff">'),
    F('Style', '<select id="style"><option value="shadow">Soft shadow</option><option value="outline">Outline</option><option value="bar">Dark bar behind</option><option value="plain">Plain</option></select>'),
    F('See-through', '<input id="op" type="range" min="15" max="100" value="100">')) +
    '<div class="row"><label class="opt" style="padding:8px 12px"><input type="checkbox" id="bold" checked><div><b>Bold</b></div></label><label class="opt" style="padding:8px 12px"><input type="checkbox" id="tile"><div><b>Repeat all over (watermark)</b></div></label></div>'
    '<canvas id="cv" class="pickcv" aria-label="Your photo. Drag to move the text."></canvas><div class="row"><button class="btn" id="go">Save photo</button></div></div>' + TAIL + RES('Download photo')),
  'Add text, captions or a watermark to photos in your browser. Nothing is uploaded. Free.', ''),
 ('collage-maker', 'Image tool', 'Collage maker', 'Put up to 9 photos together for a post, a story or a print.',
  P(drop('image/*', 'Drop photos here', 'Up to 9 · JPG, PNG, WebP', True) + FILES + '<div id="opts" hidden>' + GRID(
    F('Layout', '<select id="layout"><option value="grid">Grid</option><option value="big">One big, rest below</option><option value="row">Side by side</option><option value="col">Stacked</option></select>'),
    F('Shape', '<select id="shape"><option value="sq">Square post</option><option value="pt">Portrait post 4:5</option><option value="st">Story 9:16</option><option value="ls">Wide 16:9</option><option value="a4">A4 print</option></select>'),
    F('Space between', '<input id="gap" type="range" min="0" max="20" value="6">'), F('Round corners', '<input id="rad" type="range" min="0" max="30" value="4">'),
    F('Background', '<input id="bg" type="color" value="#ffffff">')) +
    '<canvas id="cv" class="pickcv" style="max-height:640px;width:auto;cursor:default" aria-label="Collage preview"></canvas><div class="row"><button class="btn" id="go">Save collage</button></div></div>' + TAIL + RES('Download collage')),
  'Make a photo collage or grid in your browser, sized for posts, stories or print. Nothing is uploaded. Free.', ''),
 ('remove-photo-info', 'Image tool', 'Remove photo location', 'Strip the location, camera and date hidden inside photos before you share them.',
  P(drop('image/*,.heic,.heif', 'Drop photos here', 'JPG, PNG, WebP, HEIC · as many as you like', True) + FILES +
    '<p class="note">JPG, PNG and WebP are cleaned without re-saving, so the picture doesn’t change at all. Other formats are saved as a fresh JPG.</p>' + TAIL + RES('Download')),
  'Remove GPS location, camera and date details (EXIF) from photos in your browser. Nothing is uploaded. Free.', ''),
 ('icon-maker', 'Image tool', 'Icon maker', 'A favicon.ico plus website, Apple, Android and Google Play icons, all in one go.',
  P('<div class="opts">' + ''.join(f'<label class="opt"><input type="radio" name="src" value="{v}" id="src{v}"{" checked" if v == "text" else ""}><div><b>{t}</b><span>{d}</span></div></label>' for v, t, d in [('text', 'Letters', 'Up to 3 letters on a colour'), ('img', 'A picture', 'Your logo or drawing')]) + '</div>' +
    drop('image/*', 'Drop a picture here', 'A square PNG works best') + GRID(
    F('Letters', '<input id="letters" type="text" value="D" maxlength="3">'), F('Background', '<input id="bg" type="color" value="#0b2a3a">'), F('Letter colour', '<input id="fg" type="color" value="#7FE3D0">'),
    F('Shape', '<select id="shape"><option value="round">Rounded</option><option value="square">Square</option><option value="circle">Circle</option></select>'), F('Space around', '<input id="padd" type="range" min="0" max="30" value="10">')) +
    '<label class="opt" style="padding:8px 12px"><input type="checkbox" id="clear"><div><b>See-through background (pictures only)</b></div></label>'
    '<div class="row" id="pv" style="align-items:flex-end;gap:18px;margin:16px 0"></div><div class="row"><button class="btn" id="go">Make icons</button></div>' + TAIL + RES('Download icons (zip)')),
  'Make a favicon.ico and app icons (Apple, Android, Google Play) from a picture or letters, in your browser. Free.', ''),
 ('color-picker', 'Image tool', 'Colour picker', 'Tap a photo to get any colour’s code, and see its main colours as a palette.',
  P(IMG1 + '<div id="opts" hidden><canvas id="cv" class="pickcv" aria-label="Your photo. Tap to pick a colour."></canvas>'
    '<div class="picked"><i id="sw"></i><div class="stats" style="margin:0;flex:1">' + ''.join(f'<div><b id="{i}">—</b><span>{t} <button class="btn ghost sm" type="button" data-copy="{i}">Copy</button></span></div>' for i, t in [('hex', 'HEX'), ('rgb', 'RGB'), ('hsl', 'HSL')]) + '</div></div>'
    '<h3 class="h3">Main colours</h3><div class="row">' + F('How many', '<select id="count" class="sel"><option>4</option><option selected>6</option><option>8</option><option>10</option></select>') + '<button class="btn ghost sm" id="copyall" type="button">Copy all</button></div>'
    '<div class="swatches" id="pal"></div></div>' + TAIL),
  'Pick colours from a photo and get HEX, RGB and HSL codes plus a palette, in your browser. Free.', ''),
 ('character-counter', 'Text tool', 'Character counter', 'See how much room is left for a post on X, Instagram, TikTok, LinkedIn and more.',
  P(TA('text', 'Type or paste your post', 8) + '<div class="row" style="margin-top:10px"><button class="btn ghost sm" id="copy">Copy</button></div><div class="stats" id="stats"></div>'
    '<div class="limits" id="limits"></div><h3 class="h3">What shows before “more” on Instagram</h3><p class="note" id="peek"></p><p class="note">Limits as published by each app in December 2026. X counts links as 23 and some letters and emoji as 2.</p>'),
  'Count characters for X, Instagram, TikTok, LinkedIn, Threads and YouTube, with what’s left on each. Free.', ''),
 ('timer', 'Everyday tool', 'Timer and stopwatch', 'A timer with a chime, a stopwatch with laps, and a countdown to any date.',
  P(TABS([('timer', 'Timer'), ('watch', 'Stopwatch'), ('count', 'Countdown to a date')]) +
    '<div class="tabp" id="timer"><div class="clock" id="tclock" aria-live="off">05:00</div>' + GRID(F('Hours', '<input id="th" type="number" min="0" max="99" value="0" inputmode="numeric">'), F('Minutes', '<input id="tm" type="number" min="0" max="59" value="5" inputmode="numeric">'), F('Seconds', '<input id="ts" type="number" min="0" max="59" value="0" inputmode="numeric">')) +
    '<div class="row">' + ''.join(f'<button class="btn ghost sm" type="button" data-min="{m}">{m} min</button>' for m in (1, 3, 5, 10, 15, 25, 30, 60)) + '</div><div class="row" style="margin-top:14px"><button class="btn" id="tgo">Start</button><button class="btn ghost" id="treset">Reset</button></div></div>'
    '<div class="tabp" id="watch" hidden><div class="clock" id="sclock">00:00.0</div><div class="row"><button class="btn" id="sgo">Start</button><button class="btn ghost" id="slap">Lap</button><button class="btn ghost" id="sreset">Reset</button></div><ul class="files" id="laps"></ul></div>'
    '<div class="tabp" id="count" hidden>' + F('Date and time', '<input id="cdate" type="datetime-local">') + '<div class="clock" id="cclock">—</div><p class="note" id="cnote" style="text-align:center"></p></div>'
    '<p class="note">The screen stays on while a timer runs, where your browser allows it. Keep this tab open to hear the chime.</p>'),
  'A free online timer with a chime, a stopwatch with laps, and a countdown to any date. Works offline once loaded.', QUAD),
 ('time-zone-converter', 'Everyday tool', 'Time zone converter', 'See one time in several cities at once, for calls and meetings.',
  P(GRID(F('Date', '<input id="date" type="date">'), F('Time', '<input id="time" type="time">'), F('In', '<select id="from"></select>')) +
    '<div class="row"><button class="btn ghost sm" id="nowbtn" type="button">Now</button></div><div class="zones" id="zones" aria-live="polite"></div>'
    '<div class="row">' + F('Add a place', '<select id="add" class="sel"></select>') + '<button class="btn ghost" id="addbtn" type="button">Add</button></div>'
    '<p class="note">Daylight saving changes are included, using your browser’s up-to-date time zone data.</p>'),
  'Convert a time between time zones and cities, with daylight saving included. Free.', ''),
 ('percentage-calculator', 'Everyday tool', 'Percentage calculator', 'Percent of a number, percent change, discounts and sales tax.',
  P(''.join(f'<h3 class="h3">{h}</h3><div class="row" style="align-items:flex-end">{a}<span class="note">{mid}</span>{b}</div><div class="big" id="r-{k}"></div>' for k, h, a, mid, b in [
    ('of', 'What is X% of Y?', F('Percent', NUMIN('of1', '15')), '% of', F('Number', NUMIN('of2', '80'))),
    ('what', 'X is what percent of Y?', F('Number', NUMIN('wh1', '30')), 'out of', F('Total', NUMIN('wh2', '120'))),
    ('chg', 'Percent change', F('From', NUMIN('ch1', '50')), 'to', F('To', NUMIN('ch2', '65'))),
    ('off', 'Price after a discount', F('Price', NUMIN('di1', '120')), 'with', F('% off', NUMIN('di2', '25'))),
    ('tax', 'Add sales tax', F('Price', NUMIN('tx1', '100')), 'plus', F('Tax %', NUMIN('tx2', '13'))),
    ('untax', 'Take tax out of a total', F('Total paid', NUMIN('ut1', '113')), 'included', F('Tax %', NUMIN('ut2', '13')))])),
  'Calculate percentages, percent change, discounts and sales tax. Free, works offline.', LASTLY),
 ('random-picker', 'Everyday tool', 'Random picker', 'Pick a name, make teams, roll dice, flip a coin or pick a number.',
  P('<h3 class="h3">From a list</h3>' + TA('list', 'One name or item per line', 6) + GRID(F('Pick how many', '<input id="howmany" type="number" min="1" max="1000" value="1">'), F('Number of teams', '<input id="nteams" type="number" min="2" max="50" value="2">')) +
    '<div class="row"><button class="btn" id="pick">Pick</button><button class="btn ghost" id="shuf">Shuffle all</button><button class="btn ghost" id="teams">Make teams</button></div><div class="result pop" id="lout" style="display:block"></div>'
    '<h3 class="h3">Dice and coin</h3>' + GRID(F('Dice', '<input id="dice" type="number" min="1" max="20" value="2">'), F('Sides', '<select id="sides"><option>4</option><option selected>6</option><option>8</option><option>10</option><option>12</option><option>20</option><option>100</option></select>')) +
    '<div class="row"><button class="btn" id="roll">Roll</button><button class="btn ghost" id="flip">Flip a coin</button></div><div class="result" id="dout" style="display:block"></div>'
    '<h3 class="h3">A number between</h3>' + GRID(F('From', '<input id="min" type="number" value="1">'), F('To', '<input id="max" type="number" value="100">')) +
    '<div class="row"><button class="btn" id="rnum">Pick a number</button></div><div class="result" id="nout" style="display:block"></div>' + TAIL),
  'Pick a random name, make teams, roll dice, flip a coin or pick a number. Fair and free.', ''),
 ('barcode-maker', 'Everyday tool', 'Barcode maker', 'Make a Code 128, EAN-13 or UPC-A barcode and save it as PNG or SVG.',
  P(GRID(F('Type', '<select id="type"><option value="c128">Code 128 (letters and numbers)</option><option value="ean">EAN-13 (products)</option><option value="upc">UPC-A (products, North America)</option></select>'),
    F('Height', '<select id="h"><option value="60">Short</option><option value="120" selected>Normal</option><option value="200">Tall</option></select>')) +
    F('What to put in it', '<input id="txt" type="text" value="DRAKIVERSE-2026" maxlength="80" autocomplete="off">') +
    '<label class="opt" style="padding:8px 12px"><input type="checkbox" id="human" checked><div><b>Show the text under the bars</b></div></label><div class="bc"><canvas id="bc" aria-label="Your barcode"></canvas></div>'
    '<div class="row"><button class="btn" id="png">Download PNG</button><button class="btn ghost" id="svg">Download SVG</button></div>' + TAIL +
    '<p class="note">Selling products in stores? Real product barcodes (EAN/UPC) need a number from GS1. This tool draws the barcode for a number you already have.</p>'),
  'Make Code 128, EAN-13 and UPC-A barcodes and download PNG or SVG. Made on your device. Free.', ''),
 ('split-bill', 'Money tool', 'Split a bill', 'Share a bill evenly, or by what each person had, with tax and tip.',
  P(RADIO('mode', [('even', 'Split evenly', 'Everyone pays the same'), ('items', 'By what each person had', 'Tax and tip shared fairly')]) + GRID(F('Currency', CUR), F('Tax %', NUMIN('tax', '13', '', 'any', '100')), F('Tip %', NUMIN('tip', '15', '', 'any', '100'))) +
    '<div class="row">' + ''.join(f'<button class="btn ghost sm" type="button" data-tip="{t}">{t}% tip</button>' for t in (0, 10, 15, 18, 20)) + '</div>'
    '<div id="even">' + GRID(F('Bill before tax', NUMIN('amt', '', '0.00')), F('People', '<input id="ppl" type="number" min="1" max="100" value="2" inputmode="numeric">')) + '</div>'
    '<div id="items" hidden><div class="rows" id="plist"></div><button class="btn ghost sm" id="addp" type="button">+ Add person</button></div>'
    '<label class="opt" style="padding:8px 12px;margin-top:12px"><input type="checkbox" id="round"><div><b>Round each share up to the nearest 5¢</b></div></label><div id="out" aria-live="polite"></div>'),
  'Split a restaurant bill evenly or by what each person ordered, with tax and tip. Free.', LASTLY),
 ('subscription-cost', 'Money tool', 'Subscription cost adder', 'Add up your subscriptions and see what they cost per month and per year.',
  P(GRID(F('Currency', CUR)) + '<div class="row"><span class="note">Quick add:</span>' + ''.join(f'<button class="btn ghost sm" type="button" data-add="{n}">{n}</button>' for n in ('Netflix', 'Spotify', 'Disney+', 'Prime', 'YouTube Premium', 'iCloud', 'Google One', 'Gym', 'Phone plan', 'Crave')) + '</div>'
    '<div class="rows" id="list"></div><button class="btn ghost sm" id="add" type="button">+ Add a subscription</button><div class="stats" id="stats"></div><h3 class="h3">Biggest first</h3><div class="limits" id="rank"></div>'),
  'Add up subscription costs per month and per year. Nothing is saved or sent. Free.', RENVO),
 ('resume-keyword-checker', 'Job tool', 'Resume word checker', 'Paste a job ad and your resume to see which of the ad’s words you already use.',
  P('<div class="two">' + F('Job ad', TA('ad', 'Paste the whole job ad', 10)) + F('Your resume', TA('cv', 'Paste your resume text', 10)) + '</div><div class="row" style="margin-top:12px"><button class="btn" id="go">Check</button></div>' + TAIL +
    '<div id="res" hidden><div class="big" id="score"></div><h3 class="h3">Already on your resume</h3><div class="chips" id="found"></div><h3 class="h3">In the ad, not on your resume</h3><div class="chips" id="missing"></div>'
    '<p class="note"><b>Only add a word if it’s true for you.</b> Use the ad’s wording for skills and experience you really have.</p></div>'),
  'Compare your resume with a job ad and see which keywords are missing. Nothing is uploaded. Free.', DRAKIO),
 ('cover-letter-maker', 'Job tool', 'Cover letter starter', 'Fill in a few boxes in your own words, then edit the letter and save it as a PDF.',
  P('<div id="fields">' + GRID(F('Your name', '<input id="name" type="text" maxlength="80">'), F('Email', '<input id="email" type="email" maxlength="120">'), F('Phone', '<input id="phone" type="tel" maxlength="40">'), F('City', '<input id="city" type="text" maxlength="60">'), F('Date', '<input id="date" type="date">')) +
    GRID(F('Job title', '<input id="job" type="text" maxlength="100">'), F('Company', '<input id="co" type="text" maxlength="100">'), F('Hiring manager (if you know)', '<input id="who" type="text" maxlength="80">'), F('Where you saw the job', '<input id="where" type="text" maxlength="80" placeholder="Like LinkedIn">')) +
    F('Why this job, in a sentence or two', TA('why', 'What draws you to this role or company?', 2)) + F('What you’d bring (from your real experience)', TA('bring', 'Skills and experience from your resume that match the job', 4)) +
    F('A result you’re proud of (optional)', TA('proud', 'Something you did, with a number if you have one', 3)) + '</div>'
    '<h3 class="h3">Your letter <small class="note">edit anything</small></h3><textarea id="out" rows="18" maxlength="20000"></textarea>'
    '<div class="row" style="margin-top:12px"><button class="btn" id="pdf">Download PDF</button><button class="btn ghost" id="copy">Copy</button><button class="btn ghost" id="redo" hidden>Rebuild from the boxes</button></div>' + TAIL),
  'Write a cover letter in your own words and save it as a PDF. Nothing you type is sent or saved. Free.', DRAKIO),
 ('pace-calculator', 'Fitness tool', 'Pace calculator', 'Find your running pace, finish time or distance, with splits.',
  P('<div id="calc">' + RADIO('find', [('pace', 'Find my pace', 'From distance and time'), ('time', 'Find my time', 'From distance and pace'), ('dist', 'Find my distance', 'From time and pace')]) +
    '<div id="drow">' + GRID(F('Distance', NUMIN('dist', '5', '', 'any', '1000')), F('Unit', '<select id="unit"><option value="km">km</option><option value="mi">miles</option></select>')) +
    '<div class="row">' + ''.join(f'<button class="btn ghost sm" type="button" data-km="{k}">{t}</button>' for k, t in [('5', '5K'), ('10', '10K'), ('21.0975', 'Half'), ('42.195', 'Marathon'), ('1.609344', '1 mile')]) + '</div></div>'
    '<div id="trow">' + GRID(F('Hours', '<input id="h" type="number" min="0" max="99" value="0" inputmode="numeric">'), F('Minutes', '<input id="m" type="number" min="0" max="59" value="27" inputmode="numeric">'), F('Seconds', '<input id="s" type="number" min="0" max="59" value="30" inputmode="numeric">')) + '</div>'
    '<div id="prow" hidden>' + GRID(F('Pace minutes (per km or mile)', '<input id="pm" type="number" min="0" max="59" value="5" inputmode="numeric">'), F('Pace seconds', '<input id="ps" type="number" min="0" max="59" value="30" inputmode="numeric">')) + '</div></div>'
    '<div id="out" aria-live="polite"></div>'),
  'Running pace calculator: pace per km or mile, finish time, splits and race estimates. Free.', QUAD),
 ('one-rep-max', 'Fitness tool', 'One-rep max and plates', 'Estimate your one-rep max, and see which plates to put on the bar.',
  P('<h3 class="h3">One-rep max</h3>' + GRID(F('Weight lifted', NUMIN('w', '80', '', 'any', '2000')), F('Clean reps', '<input id="r" type="number" min="1" max="15" value="5" inputmode="numeric">'), F('Unit', '<select id="u"><option value="kg">kg</option><option value="lb">lb</option></select>')) +
    '<div id="rmout" aria-live="polite"></div><h3 class="h3">Plate calculator</h3>' + GRID(F('Total weight', NUMIN('tw', '100', '', 'any', '2000')), F('Bar', NUMIN('bar', '20', '', 'any', '100')), F('Unit', '<select id="pu"><option value="kg">kg plates</option><option value="lb">lb plates</option></select>')) +
    '<div id="pout" aria-live="polite"></div><div class="plates" id="plates" aria-hidden="true"></div><p class="note">These are estimates from common formulas, not training advice.</p>'),
  'Estimate your one-rep max (Epley and Brzycki) and work out barbell plates in kg or lb. Free.', QUAD),
 ('claim-checklist', 'Everyday tool', 'Claim document checklist', 'Keep track of the papers for an insurance claim, and save the list as a PDF.',
  P(GRID(F('Kind of claim', '<select id="type"><option value="health">Health or disability</option><option value="home">Home or property</option><option value="car">Car</option><option value="travel">Travel</option><option value="other">Other</option></select>'),
    F('Insurer (optional)', '<input id="who" type="text" maxlength="80">'), F('Claim number (optional)', '<input id="num" type="text" maxlength="60">')) +
    '<p class="note">A starting list of papers people often keep. Edit it to match what your insurer asks for: their list is the one that counts.</p><div class="rows" id="list"></div>'
    '<div class="row"><input id="new" type="text" maxlength="120" placeholder="Add something else" style="flex:1"><button class="btn ghost" id="add" type="button">Add</button></div>'
    '<p class="big" id="count"></p><div class="row"><button class="btn" id="pdf">Download PDF</button><button class="btn ghost" id="copy">Copy as text</button></div>' + TAIL),
  'Make a checklist of documents for an insurance claim and save it as a PDF. Nothing is saved or sent. Free.', FOLD),
]
for (path, kick, title, lede, panel, desc, extra) in pages3:
    tool(path, kick, title, lede, PILLS, panel, desc, '/js/tools/' + path + '.js', extra)
