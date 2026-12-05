"""Builds the static Drakiverse Tools pages (tools/index.html and one folder per live tool).
Run: python3 tools/_build.py   The output is plain HTML; no script is inline (the site's CSP allows scripts from this site only)."""
import os, html
ROOT = os.path.dirname(os.path.abspath(__file__))
CSP = ("default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; "
       "font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self'; object-src 'none'; "
       "base-uri 'self'; form-action 'none'; upgrade-insecure-requests")

# id, name, short line, category, icon letters, live?
TOOLS = [
  ('compress-pdf', 'Compress PDF', 'Make a PDF small enough to email or upload', 'pdf', 'PDF', True),
  ('merge-pdf', 'Merge PDF', 'Join several PDFs into one, in any order', 'pdf', 'PDF', True),
  ('split-pdf', 'Split PDF', 'Pull out the pages you need', 'pdf', 'PDF', True),
  ('rotate-pdf', 'Rotate PDF', 'Turn pages the right way up', 'pdf', 'PDF', True),
  ('remove-pdf-pages', 'Remove pages', 'Delete pages from a PDF', 'pdf', 'PDF', True),
  ('pdf-to-images', 'PDF to images', 'Save every page as a picture', 'pdf', 'PDF', True),
  ('images-to-pdf', 'Images to PDF', 'Turn photos or screenshots into one PDF', 'pdf', 'PDF', True),
  ('sign-pdf', 'Sign PDF', 'Draw your signature and place it', 'pdf', 'PDF', True),
  ('fill-pdf-form', 'Fill in a PDF form', 'Type into a form’s boxes and save', 'pdf', 'PDF', True),
  ('organize-pdf', 'Organize pages', 'Drag pages into order, turn or delete them', 'pdf', 'PDF', True),
  ('watermark-pdf', 'Watermark PDF', 'DRAFT or CONFIDENTIAL on every page', 'pdf', 'PDF', True),
  ('protect-pdf', 'Lock PDF', 'Add a password (AES-256)', 'pdf', 'PDF', True),
  ('unlock-pdf', 'Unlock PDF', 'Remove a password you know', 'pdf', 'PDF', True),
  ('flatten-pdf', 'Flatten PDF', 'Lock answers and notes into the page', 'pdf', 'PDF', True),
  ('pdf-page-numbers', 'Add page numbers', 'Number every page of a PDF', 'pdf', 'PDF', True),
  ('resize-image', 'Resize image', 'Change the size of a photo by pixels or percent', 'img', 'IMG', True),
  ('compress-image', 'Compress image', 'Make photos smaller without changing their size', 'img', 'IMG', True),
  ('convert-image', 'Convert image', 'JPG, PNG and WebP, any way round', 'img', 'IMG', True),
  ('crop-image', 'Crop image', 'Cut a photo to the part you want', 'img', 'IMG', True),
  ('passport-photo', 'Passport photo', 'A sized photo for forms and IDs', 'img', 'IMG', True),
  ('redact-image', 'Hide parts of a picture', 'Black out names and numbers before sharing', 'img', 'IMG', True),
  ('remove-photo-info', 'Remove photo location', 'Strip GPS, camera and date details', 'img', 'IMG', True),
  ('text-on-image', 'Add text to a photo', 'Captions, names or a watermark', 'img', 'IMG', True),
  ('collage-maker', 'Collage maker', 'Up to 9 photos in one picture', 'img', 'IMG', True),
  ('icon-maker', 'Icon maker', 'favicon.ico and app icons in every size', 'img', 'IMG', True),
  ('color-picker', 'Colour picker', 'Colour codes and a palette from a photo', 'img', 'IMG', True),
  ('remove-background', 'Remove background', 'Cut a person or object out of a photo', 'img', 'IMG', True),
  ('resume-pdf-smaller', 'Make a resume PDF smaller', 'For job sites with a 2–5 MB limit', 'job', 'JOB', True),
  ('combine-resume-cover-letter', 'Combine resume and cover letter', 'One PDF to attach', 'job', 'JOB', True),
  ('application-photo', 'Photo for an application', 'Resize a headshot for a form', 'job', 'JOB', True),
  ('resume-keyword-checker', 'Resume word checker', 'Which words from the job ad you already use', 'job', 'JOB', True),
  ('cover-letter-maker', 'Cover letter starter', 'Your own words, laid out and saved as a PDF', 'job', 'JOB', True),
  ('character-counter', 'Character counter', 'Room left on X, Instagram, TikTok and more', 'txt', 'TXT', True),
  ('word-counter', 'Word counter', 'Words, characters and reading time', 'txt', 'TXT', True),
  ('case-converter', 'Case converter', 'UPPER, lower, Title and Sentence case', 'txt', 'TXT', True),
  ('clean-text', 'Clean up text', 'Remove extra spaces and line breaks', 'txt', 'TXT', True),
  ('compare-text', 'Compare text', 'See what changed between two versions', 'txt', 'TXT', True),
  ('qr-code-maker', 'QR code maker', 'A QR code for a link or text', 'util', 'QR', True),
  ('password-generator', 'Password generator', 'Strong passwords, made on your device', 'util', '***', True),
  ('invoice-maker', 'Invoice maker', 'A clean PDF invoice in a minute', 'util', 'INV', True),
  ('date-calculator', 'Date calculator', 'Days between dates, or a date from today', 'util', 'DAY', True),
  ('unit-converter', 'Unit converter', 'Length, weight, temperature and more', 'util', 'UNIT', True),
  ('timer', 'Timer and stopwatch', 'With a chime, laps and a date countdown', 'util', '0:00', True),
  ('time-zone-converter', 'Time zone converter', 'One time in several cities', 'util', 'TZ', True),
  ('random-picker', 'Random picker', 'Names, teams, dice and coin flips', 'util', '?', True),
  ('barcode-maker', 'Barcode maker', 'Code 128, EAN-13 and UPC-A', 'util', '|||', True),
  ('claim-checklist', 'Claim document checklist', 'Track the papers for an insurance claim', 'util', '✓', True),
  ('split-bill', 'Split a bill', 'Evenly or by what each person had', 'money', '$', True),
  ('subscription-cost', 'Subscription cost adder', 'What they cost per month and year', 'money', '$', True),
  ('percentage-calculator', 'Percentage calculator', 'Discounts, tax and percent change', 'money', '%', True),
  ('pace-calculator', 'Pace calculator', 'Running pace, finish time and splits', 'fit', 'RUN', True),
  ('one-rep-max', 'One-rep max and plates', 'Estimate a 1RM, load the bar', 'fit', 'KG', True),
  ('json-formatter', 'JSON formatter', 'Tidy and check JSON', 'util', '{ }', True),
]
# job-hunting shortcuts open the general tool with a preset
ALIAS = {'resume-pdf-smaller': 'compress-pdf', 'combine-resume-cover-letter': 'merge-pdf', 'application-photo': 'resize-image'}
CATS = [('job', 'For job hunting'), ('pdf', 'PDF'), ('img', 'Images'), ('txt', 'Text'), ('money', 'Money'), ('fit', 'Fitness'), ('util', 'Everyday')]
E = html.escape

def page(path, title, desc, body, scripts):
    depth = '/tools/' + (path + '/' if path else '')
    out = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="https://drakiverse.studio{depth}">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="https://drakiverse.studio/og-v2.png">
<meta name="theme-color" content="#05070d">
<link rel="stylesheet" href="/css/tools.css">
</head>
<body>
<header class="tnav"><div class="wrap"><a class="b" href="/"><img src="/img/mark-small.svg" alt="" width="24" height="24">drakiverse.studio</a>
<nav aria-label="Main"><a href="/tools/"{' aria-current="page"' if not path else ''}>Tools</a><a class="opt2" href="/#apps">Apps</a><a href="/#privacy">Privacy</a></nav></div></header>
<main class="wrap">
{body}
</main>
<footer class="tfoot"><div class="wrap">Drakiverse Tools run in your browser. Your files are never uploaded, stored or seen by us. Made in Canada · <a href="/">drakiverse.studio</a> · <a href="mailto:hello@drakiverse.studio">hello@drakiverse.studio</a></div></footer>
{''.join(f'<script type="module" src="{s}"></script>' for s in scripts)}
</body>
</html>
'''
    d = os.path.join(ROOT, path) if path else ROOT
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w').write(out)

SAFE = '''<section class="panel safe"><i class="dot"></i><div><b>Your files stay on this device.</b><br><span class="note">This tool runs inside your browser tab. Nothing is uploaded, nothing is stored, and it keeps working without internet once the page has loaded.</span></div></section>'''
DRAKIO = '''<a class="panel promo" href="/#app-drakio"><img src="/drakio/icon.png" alt=""><div><b>Applying for jobs?</b><span>Drakio fits your resume to each job ad, using only what is true. Coming soon to Google Play.</span></div></a>'''

def hub():
    cards = []
    for cid, cname in CATS:
        items = [t for t in TOOLS if t[3] == cid]
        g = []
        for t in items:
            href = '/tools/' + ALIAS.get(t[0], t[0]) + '/' + ({'resume-pdf-smaller': '#resume', 'combine-resume-cover-letter': '#resume', 'application-photo': '#photo'}.get(t[0], ''))
            inner = f'<i class="ic {t[3]}">{E(t[4])}</i><div><b>{E(t[1])}</b><span>{E(t[2])}</span>{"" if t[5] else "<em class=soon>Coming soon</em>"}</div>'
            words = E((t[1] + ' ' + t[2] + ' ' + cname).lower())
            g.append(f'<a class="tool" href="{href}" data-q="{words}">{inner}</a>' if t[5] else f'<div class="tool off" data-q="{words}">{inner}</div>')
        live = sum(1 for t in items if t[5])
        cards.append(f'<section class="cat"><h2>{E(cname)} <small>{len(items)} tools{" · " + str(live) + " ready" if live else ""}</small></h2><div class="grid">{"".join(g)}</div></section>')
    body = f'''<section class="head"><p class="kick">Drakiverse Tools</p><h1>Free tools.<br>Nothing uploaded.</h1>
<p class="lede">PDF, image and everyday tools that work right in your browser. Your files never leave your device, there's no sign-up and no limit.</p>
<div class="pills"><span>Runs on your device</span><span>No sign-up</span><span>No upload limits</span><span>Free</span></div></section>
<label class="search"><span aria-hidden="true">⌕</span><span class="sr">Search tools</span><input id="q" type="search" placeholder="Search tools, like “compress pdf”" autocomplete="off"></label>
{"".join(cards)}
<p class="empty" id="empty">No tool matches that yet. More are on the way.</p>
{SAFE}'''
    page('', 'Free PDF and image tools, nothing uploaded · Drakiverse Tools',
         'Compress, merge, sign and lock PDFs, edit images, and everyday calculators, right in your browser. Your files never leave your device. Free, no sign-up.', body, ['/js/tools/hub.js'])

def tool(path, kick, title, lede, pills, panel, desc, script, extra=''):
    body = f'''<section class="head"><p class="kick">{E(kick)}</p><h1>{E(title)}</h1><p class="lede">{E(lede)}</p>
<div class="pills">{"".join("<span>" + E(p) + "</span>" for p in pills)}</div></section>
{panel}
{SAFE}
{extra}
<p><a class="btn ghost" href="/tools/">← All tools</a></p>'''
    page(path, title + ' · free, nothing uploaded · Drakiverse Tools', desc, body, [script])

hub()
tool('compress-pdf', 'PDF tool', 'Compress PDF', 'Make a PDF smaller so it fits an email or a job site’s upload limit.',
     ['Runs on your device', 'No sign-up', 'Free'],
     '''<section class="panel"><div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose a PDF"><input id="file" type="file" accept="application/pdf,.pdf"><strong>Drop a PDF here</strong><small>or tap to choose one · up to 150 MB</small></div>
<ul class="files" id="files"></ul>
<div class="opts" id="opts" hidden>
<label class="opt"><input type="radio" name="lvl" value="balanced" checked><div><b>Balanced</b><span>Much smaller, still sharp to read and print.</span></div></label>
<label class="opt"><input type="radio" name="lvl" value="strong"><div><b>Smallest</b><span>For strict limits like 2 MB. Pictures get softer.</span></div></label>
<label class="opt"><input type="radio" name="lvl" value="light"><div><b>Light, keeps text selectable</b><span>Tidies the file without touching pictures. Saves less.</span></div></label>
</div>
<div class="row"><button class="btn" id="go" disabled>Compress PDF</button></div>
<p class="status" id="status" aria-live="polite"></p><div class="bar" id="bar"><i></i></div>
<div class="result" id="result"><div class="big" id="saved"></div><p class="note" id="sizes"></p><button class="btn" id="dl">Download PDF</button></div></section>''',
     'Compress a PDF in your browser. Balanced, smallest or text-keeping modes. Your file is never uploaded. Free, no sign-up.',
     '/js/tools/compress-pdf.js', DRAKIO)
tool('merge-pdf', 'PDF tool', 'Merge PDF', 'Join PDFs into one file, in the order you choose. Handy for a resume and cover letter.',
     ['Runs on your device', 'No sign-up', 'Free'],
     '''<section class="panel"><div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose PDFs"><input id="file" type="file" accept="application/pdf,.pdf" multiple><strong>Drop PDFs here</strong><small>or tap to choose · add as many as you like</small></div>
<ul class="files" id="files"></ul>
<div class="row" style="margin-top:16px"><button class="btn" id="go" disabled>Merge PDFs</button><span class="note" id="count"></span></div>
<p class="status" id="status" aria-live="polite"></p><div class="bar" id="bar"><i></i></div>
<div class="result" id="result"><div class="big" id="saved"></div><p class="note" id="sizes"></p><button class="btn" id="dl">Download merged PDF</button></div></section>''',
     'Merge PDF files into one, in any order, right in your browser. Nothing is uploaded. Free, no sign-up.',
     '/js/tools/merge-pdf.js', DRAKIO)
tool('resize-image', 'Image tool', 'Resize image', 'Change a photo’s size by pixels or percent, and save it as JPG, PNG or WebP.',
     ['Runs on your device', 'No sign-up', 'Free'],
     '''<section class="panel"><div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose an image"><input id="file" type="file" accept="image/jpeg,image/png,image/webp"><strong>Drop an image here</strong><small>JPG, PNG or WebP · or tap to choose</small></div>
<div id="opts" hidden>
<img class="preview" id="preview" alt="Your image">
<p class="note" id="orig"></p>
<div class="opts" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">
<label class="f">Width (px)<input id="w" type="number" min="1" max="12000" inputmode="numeric"></label>
<label class="f">Height (px)<input id="h" type="number" min="1" max="12000" inputmode="numeric"></label>
<label class="f">Format<select id="fmt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
<label class="f">Quality <span id="qv">85%</span><input id="qual" type="range" min="40" max="100" value="85"></label>
</div>
<div class="row"><label class="opt" style="padding:8px 12px"><input type="checkbox" id="lock" checked><div><b>Keep proportions</b></div></label>
<button class="btn ghost" data-pct="50">50%</button><button class="btn ghost" data-pct="25">25%</button><button class="btn ghost" data-px="600">600 px wide</button></div>
<div class="row" style="margin-top:16px"><button class="btn" id="go">Resize image</button></div></div>
<p class="status" id="status" aria-live="polite"></p>
<div class="result" id="result"><div class="big" id="saved"></div><p class="note" id="sizes"></p><button class="btn" id="dl">Download image</button></div></section>''',
     'Resize an image by pixels or percent and save as JPG, PNG or WebP, right in your browser. Nothing is uploaded. Free.',
     '/js/tools/resize-image.js')
exec(open(os.path.join(ROOT, '_pages.py')).read())
exec(open(os.path.join(ROOT, '_pages3.py')).read())
print('built')
