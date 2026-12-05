# The fourth batch of tool pages. Run through tools/_build.py (uses helpers from _pages.py and _pages3.py).
VID1 = drop('video/*,.mp4,.mov,.webm,.m4v', 'Drop a video here', 'MP4, MOV or WebM · up to 1 GB')
PREV = '<video id="pv" class="vid" playsinline muted preload="metadata" aria-label="Your video"></video>'
TRIMUI = ('<div class="trim"><label>Start <input id="a" type="range" min="0" max="10" value="0" step="1"><output id="av">0:00</output></label>'
          '<label>End <input id="b" type="range" min="0" max="10" value="10" step="1"><output id="bv">0:00</output></label></div><p class="note" id="len"></p>')
pages4 = [
 ('compress-video', 'Video tool', 'Compress video', 'Make a video smaller for email, WhatsApp or an upload limit.',
  P(VID1 + FILES + '<div id="opts" hidden>' + PREV + RADIO('lvl', [('mid', 'Balanced · 720p', 'Good for sharing and most upload limits'), ('small', 'Smallest · 480p', 'For strict limits and slow connections'), ('good', 'Sharper · 1080p', 'Still smaller, keeps more detail')]) +
    '<label class="opt" style="padding:8px 12px"><input type="checkbox" id="mute"><div><b>Remove the sound</b></div></label><p class="note" id="est"></p>'
    '<div class="row"><button class="btn" id="go">Compress video</button></div></div>' + TAIL + RES('Download video')),
  'Compress a video in your browser to share on WhatsApp or email. Nothing is uploaded. Free, no sign-up.', ''),
 ('trim-video', 'Video tool', 'Trim video', 'Keep only the part of a video you want.',
  P(VID1 + FILES + '<div id="opts" hidden>' + PREV + TRIMUI + '<div class="row"><button class="btn ghost sm" id="seta" type="button">Start here</button><button class="btn ghost sm" id="setb" type="button">End here</button>'
    '<span class="note">Play the video and tap to mark the spot.</span></div><div class="row" style="margin-top:14px"><button class="btn" id="go">Trim video</button></div></div>' + TAIL + RES('Download clip')),
  'Trim or cut a video in your browser. Nothing is uploaded. Free, no sign-up.', ''),
 ('video-to-gif', 'Video tool', 'Video to GIF', 'Turn a short part of a video into an animated GIF.',
  P(VID1 + FILES + '<div id="opts" hidden>' + PREV + TRIMUI + GRID(F('Width', '<select id="w"><option value="320">Small · 320 px</option><option value="480" selected>Medium · 480 px</option><option value="640">Large · 640 px</option></select>'),
    F('Smoothness', '<select id="fps"><option value="8">8 frames a second</option><option value="12" selected>12 frames a second</option><option value="15">15 frames a second</option></select>')) +
    '<div class="row"><button class="btn" id="go">Make GIF</button></div></div>' + TAIL + RES('Download GIF')),
  'Convert a video clip to an animated GIF in your browser. Nothing is uploaded. Free.', ''),
 ('extract-audio', 'Video tool', 'Extract audio', 'Save the sound from a video as an audio file.',
  P(drop('video/*,audio/*,.mp4,.mov,.webm,.m4a,.mp3', 'Drop a video here', 'MP4, MOV, WebM, or an audio file') + FILES + '<div id="opts" hidden>' +
    GRID(F('From (seconds)', '<input id="from" type="number" min="0" step="0.1" value="0">'), F('To (seconds)', '<input id="to" type="number" min="0" step="0.1">')) +
    '<p class="note" id="est"></p><div class="row"><button class="btn" id="go">Save as WAV</button></div></div>' + TAIL + RES('Download WAV')),
  'Extract the audio from a video as a WAV file, in your browser. Nothing is uploaded. Free.', ''),
 ('screenshot-frame', 'Image tool', 'Screenshot frame', 'Put a screenshot in a phone or browser frame on a smooth background.',
  P(IMG1 + '<div id="opts" hidden>' + GRID(F('Frame', '<select id="frame"><option value="phone">Phone</option><option value="browser">Browser</option><option value="none">Just rounded corners</option></select>'),
    F('Background', '<select id="bg"><option value="teal">Teal</option><option value="ocean">Ocean blue</option><option value="night">Night</option><option value="sand">Sand</option><option value="white">White</option><option value="custom">My colour</option></select>'),
    F('Size', '<select id="size"><option value="fit">Fit the screenshot</option><option value="sq">Square post</option><option value="pt">Portrait 4:5</option><option value="st">Story 9:16</option><option value="ls">Wide 16:9</option></select>'),
    F('Space around', '<input id="pad" type="range" min="3" max="25" value="10">')) +
    '<div id="customrow" hidden>' + F('My colour', '<input id="custom" type="color" value="#0b2a3a">') + '</div><div id="urlrow" hidden>' + F('Web address in the bar', '<input id="url" type="text" value="drakiverse.studio" maxlength="80">') + '</div>'
    '<label class="opt" style="padding:8px 12px"><input type="checkbox" id="shadow" checked><div><b>Soft shadow</b></div></label>'
    '<canvas id="cv" class="pickcv" style="cursor:default" aria-label="Preview"></canvas><div class="row"><button class="btn" id="go">Save picture</button></div></div>' + TAIL + RES('Download PNG')),
  'Add a phone or browser frame and a background to screenshots, in your browser. Nothing is uploaded. Free.', ''),
 ('meme-maker', 'Image tool', 'Meme maker', 'Big bold text on the top and bottom of any picture.',
  P(IMG1 + '<div id="opts" hidden>' + GRID(F('Top text', '<input id="top" type="text" maxlength="200" value="When the PDF is 40 MB">'), F('Bottom text', '<input id="bottom" type="text" maxlength="200" value="Compress PDF">'),
    F('Size', '<input id="size" type="range" min="5" max="16" value="9">'), F('Colour', '<input id="col" type="color" value="#ffffff">')) +
    '<label class="opt" style="padding:8px 12px"><input type="checkbox" id="caps" checked><div><b>ALL CAPS</b></div></label><canvas id="cv" class="pickcv" style="cursor:default" aria-label="Preview"></canvas>'
    '<div class="row"><button class="btn" id="go">Save meme</button></div></div>' + TAIL + RES('Download meme')),
  'Make a meme with top and bottom text, in your browser. Nothing is uploaded. Free.', ''),
 ('markdown-to-pdf', 'Text tool', 'Markdown to PDF', 'Write notes with simple Markdown (# headings, **bold**, - lists) and save a clean PDF.',
  P('<div class="two">' + F('Markdown', TA('text', '# Title', 18)) + '<div><span class="note">Preview</span><div class="mdpv" id="pv"></div></div></div>' + GRID(
    F('Paper', '<select id="paper"><option value="letter">Letter</option><option value="a4">A4</option></select>'), F('Text size', '<select id="fs"><option value="10">Small</option><option value="11" selected>Normal</option><option value="12.5">Large</option></select>')) +
    '<div class="row"><button class="btn" id="go">Download PDF</button></div>' + TAIL),
  'Convert Markdown to a clean PDF in your browser: headings, lists, tables and code. Nothing is uploaded. Free.', ''),
 ('text-to-speech', 'Text tool', 'Text to speech', 'Have your phone or computer read text aloud with its built-in voices.',
  P(TA('text', 'Type or paste what you want read aloud', 8) + GRID(F('Voice', '<select id="voice"></select>'), F('Speed <span id="rv">1.0×</span>', '<input id="rate" type="range" min="0.5" max="2" step="0.1" value="1">'), F('Pitch', '<input id="pitch" type="range" min="0.5" max="1.5" step="0.1" value="1">')) +
    '<div class="row"><button class="btn" id="play">▶ Read aloud</button><button class="btn ghost" id="pause">Pause</button><button class="btn ghost" id="stop">Stop</button></div><p class="now" id="now" aria-live="polite"></p>'
    '<p class="note">Only voices that run on your device are listed, so your text isn’t sent anywhere. Your browser plays the speech; it can’t be saved as a file.</p>' + TAIL),
  'Read text aloud with your device’s own voices. Nothing is sent anywhere. Free.', ''),
 ('loan-calculator', 'Money tool', 'Loan and mortgage calculator', 'See the payment, the total interest and what’s left each year.',
  P('<div id="calc">' + GRID(F('Amount borrowed', NUMIN('amt', '400000', '', 'any', '100000000')), F('Interest rate %', NUMIN('rate', '4.5', '', 'any', '99')), F('Years', NUMIN('yrs', '25', '', 'any', '50')),
    F('Payments', '<select id="freq"><option value="m">Monthly</option><option value="s">Twice a month</option><option value="b">Every 2 weeks</option><option value="ab">Every 2 weeks, accelerated</option><option value="w">Weekly</option><option value="aw">Weekly, accelerated</option></select>'), F('Currency', CUR)) +
    '<label class="opt" style="padding:8px 12px"><input type="checkbox" id="semi" checked><div><b>Canadian mortgage</b><span>Interest compounds twice a year, as on Canadian fixed-rate mortgages. Untick for car and other loans.</span></div></label></div>'
    '<div id="out" aria-live="polite"></div><p class="note">The maths only, not advice. Your lender’s numbers can differ slightly because of rounding and fees.</p>'),
  'Mortgage and loan payment calculator with Canadian semi-annual compounding, total interest and a yearly table. Free.', LASTLY),
 ('pay-converter', 'Job tool', 'Pay converter', 'Turn hourly pay into yearly, monthly and every-two-weeks pay, and back.',
  P('<div id="calc">' + GRID(F('Pay', NUMIN('amt', '25', '', 'any', '100000000')), F('Per', '<select id="per"><option value="h">Hour</option><option value="d">Day</option><option value="w">Week</option><option value="b">2 weeks</option><option value="sm">Half month</option><option value="m">Month</option><option value="y">Year</option></select>'),
    F('Hours a week', NUMIN('hrs', '37.5', '', 'any', '100')), F('Days a week', NUMIN('days', '5', '', 'any', '7')), F('Unpaid weeks off a year', NUMIN('off', '0', '', 'any', '51')), F('Currency', CUR)) + '</div><div id="out" aria-live="polite"></div>'),
  'Convert hourly pay to yearly salary, monthly and biweekly pay, and back. Free.', DRAKIO),
 ('meal-calculator', 'Fitness tool', 'Meal calorie adder', 'Add up calories and protein from food labels for a meal or a day.',
  P('<div class="rows" id="list"></div><button class="btn ghost sm" id="add" type="button">+ Add food</button><div class="stats" id="stats"></div>'
    '<h3 class="h3">Your own targets (optional)</h3>' + GRID(F('Calories', NUMIN('gk', '', 'Like 2000', 'any', '20000')), F('Protein g', NUMIN('gp', '', 'Like 120', 'any', '2000'))) + '<div class="limits" id="goals"></div>'
    '<p class="note">Type the numbers from each food’s label. This adds them up; it doesn’t give diet advice.</p>'),
  'Add up calories, protein, carbs and fat from food labels. Nothing is saved or sent. Free.', QUAD),
 ('moving-checklist', 'Everyday tool', 'Moving checklist', 'What to book, change and cancel when you move, with dates from your moving day.',
  P(GRID(F('Moving day', '<input id="day" type="date">')) + '<div id="list"></div><div class="row" style="margin-top:12px"><input id="new" type="text" maxlength="140" placeholder="Add something else" style="flex:1"><select id="grp" class="sel"></select><button class="btn ghost" id="add" type="button">Add</button></div>'
    '<p class="big" id="count"></p><div class="row"><button class="btn" id="pdf">Download PDF</button><button class="btn ghost" id="copy">Copy as text</button></div>' + TAIL),
  'A moving checklist with dates: utilities, mail forwarding, address changes and moving day. Save as PDF. Free.', LASTLY),
]
for (path, kick, title, lede, panel, desc, extra) in pages4:
    tool(path, kick, title, lede, PILLS, panel, desc, '/js/tools/' + path + '.js', extra)
