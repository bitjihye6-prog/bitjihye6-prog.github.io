"""Builds the static Drakiverse Tools pages (tools/index.html and one folder per live tool).
Run: python3 tools/_build.py   The output is plain HTML; no script is inline (the site's CSP allows scripts from this site only)."""
import os, html
ROOT = os.path.dirname(os.path.abspath(__file__))
CSP = ("default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; "
       "font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; "
       "base-uri 'self'; form-action 'none'; upgrade-insecure-requests")

# id, name, short line, category, icon letters, live?
TOOLS = [
  ('edit-pdf', 'PDF editor', 'Add or change text, highlight, draw, sign', 'pdf', 'EDIT', True),
  ('word-to-pdf', 'Word to PDF', 'Turn a .docx into a PDF', 'pdf', 'DOC', True),
  ('pdf-to-word', 'PDF to Word', 'Turn a PDF into an editable .docx', 'pdf', 'DOC', True),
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
  ('design-maker', 'Design maker', 'Posters, thumbnails, posts, cards and logos', 'img', 'DESIGN', True),
  ('photo-editor', 'Photo editor', 'Layers, curves, filters, clone, spot fix, text', 'img', 'EDIT', True),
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
  ('motion-maker', 'Motion maker', 'Animated text, intros and slideshows as MP4', 'vid', 'MOTION', True),
  ('music-maker', 'Music maker', 'Original background music by style and mood', 'vid', 'MUSIC', True),
  ('audio-editor', 'Audio editor', 'Tracks, noise reduction, voice and music split', 'vid', 'WAV', True),
  ('compress-video', 'Compress video', 'Smaller videos for WhatsApp and email', 'vid', 'VID', True),
  ('trim-video', 'Trim video', 'Keep only the part you want', 'vid', 'VID', True),
  ('video-to-gif', 'Video to GIF', 'A short clip as an animated GIF', 'vid', 'GIF', True),
  ('extract-audio', 'Extract audio', 'Save a video’s sound as WAV', 'vid', 'WAV', True),
  ('screenshot-frame', 'Screenshot frame', 'A phone or browser frame on a background', 'img', 'IMG', True),
  ('meme-maker', 'Meme maker', 'Bold text on the top and bottom', 'img', 'IMG', True),
  ('resume-pdf-smaller', 'Make a resume PDF smaller', 'For job sites with a 2–5 MB limit', 'job', 'JOB', True),
  ('combine-resume-cover-letter', 'Combine resume and cover letter', 'One PDF to attach', 'job', 'JOB', True),
  ('application-photo', 'Photo for an application', 'Resize a headshot for a form', 'job', 'JOB', True),
  ('resume-keyword-checker', 'Resume word checker', 'Which words from the job ad you already use', 'job', 'JOB', True),
  ('cover-letter-maker', 'Cover letter starter', 'Your own words, laid out and saved as a PDF', 'job', 'JOB', True),
  ('pay-converter', 'Pay converter', 'Hourly to yearly pay, and back', 'job', 'JOB', True),
  ('markdown-to-pdf', 'Markdown to PDF', 'Notes with headings and lists, as a PDF', 'txt', 'TXT', True),
  ('text-to-speech', 'Text to speech', 'Read text aloud with your device’s voices', 'txt', 'TXT', True),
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
  ('moving-checklist', 'Moving checklist', 'What to book, change and cancel, with dates', 'util', '✓', True),
  ('claim-checklist', 'Claim document checklist', 'Track the papers for an insurance claim', 'util', '✓', True),
  ('split-bill', 'Split a bill', 'Evenly or by what each person had', 'money', '$', True),
  ('subscription-cost', 'Subscription cost adder', 'What they cost per month and year', 'money', '$', True),
  ('percentage-calculator', 'Percentage calculator', 'Discounts, tax and percent change', 'money', '%', True),
  ('loan-calculator', 'Loan and mortgage calculator', 'Payments, interest and a yearly table', 'money', '$', True),
  ('meal-calculator', 'Meal calorie adder', 'Calories and protein from food labels', 'fit', 'KCAL', True),
  ('pace-calculator', 'Pace calculator', 'Running pace, finish time and splits', 'fit', 'RUN', True),
  ('one-rep-max', 'One-rep max and plates', 'Estimate a 1RM, load the bar', 'fit', 'KG', True),
  ('json-formatter', 'JSON formatter', 'Tidy and check JSON', 'util', '{ }', True),
  # fifth batch
  ('video-editor', 'Video editor', 'Timeline, text, music, filters and effects', 'vid', 'EDIT', True),
  ('3d-studio', '3D Studio', 'Easy 3D scenes and camera moves for AI video', 'd3', '3D', True),
  ('3d-viewer', '3D model viewer', 'Open GLB, OBJ, STL or PLY and look around', 'd3', '3D', True),
  ('3d-converter', '3D file converter', 'GLB, OBJ, STL and PLY', 'd3', '3D', True),
  ('3d-text', '3D text maker', '3D letters as a picture, video or file', 'd3', 'Aa', True),
  ('svg-to-3d', 'SVG to 3D', 'A logo as a 3D model to print', 'd3', 'SVG', True),
  ('3d-mockup', '3D phone mockup', 'Your screenshot on a 3D phone', 'd3', '📱', True),
  ('lithophane', 'Photo to lithophane', 'A 3D-printable light panel', 'd3', 'LITH', True),
  ('stl-checker', 'STL checker', 'Size, weight and holes before printing', 'd3', 'STL', True),
  ('turntable', '3D turntable video', 'A spinning video of a model', 'd3', '360', True),
  ('pdf-to-text', 'PDF to text', 'Copy or save every word in a PDF', 'pdf', 'TXT', True),
  ('ocr', 'Scan to text (OCR)', 'Read the words in a scan or photo', 'pdf', 'OCR', True),
  ('crop-pdf', 'Crop PDF', 'Trim the margins off every page', 'pdf', 'CROP', True),
  ('grayscale-pdf', 'Black and white PDF', 'Turn a colour PDF grey for printing', 'pdf', 'B/W', True),
  ('add-to-pdf', 'Add pages to a PDF', 'Put in a picture, a blank page or another PDF', 'pdf', '+PG', True),
  ('compare-pdf', 'Compare PDFs', 'See what changed between two versions', 'pdf', 'DIFF', True),
  ('heic-to-jpg', 'HEIC to JPG', 'Open iPhone photos anywhere', 'img', 'HEIC', True),
  ('photo-filters', 'Photo filters', 'Brightness, contrast, warmth and looks', 'img', 'FX', True),
  ('rotate-image', 'Rotate and flip image', 'Turn a sideways photo the right way', 'img', '↻', True),
  ('svg-to-png', 'SVG to PNG', 'Turn an SVG into a sharp picture', 'img', 'SVG', True),
  ('enlarge-image', 'Enlarge image', 'Make a small picture bigger and crisper', 'img', '2×', True),
  ('photo-to-sketch', 'Photo to sketch', 'A pencil-drawing look', 'img', '✎', True),
  ('blur-faces', 'Blur faces', 'Blur faces, plates or anything private', 'img', 'BLUR', True),
  ('mute-video', 'Mute video', 'Take the sound out of a video', 'vid', 'MUTE', True),
  ('rotate-video', 'Rotate or flip video', 'Turn a sideways video the right way', 'vid', '↻', True),
  ('video-speed', 'Video speed', 'Slow motion or fast forward', 'vid', '2×', True),
  ('join-videos', 'Join videos', 'Put several clips into one', 'vid', '+VID', True),
  ('add-music', 'Add music to a video', 'Put a song under your clip', 'vid', '♪', True),
  ('audio-cutter', 'Audio cutter', 'Cut a song or voice note, fade in and out', 'vid', 'CUT', True),
  ('voice-recorder', 'Voice recorder', 'Record your voice and save it', 'vid', 'MIC', True),
  ('screen-recorder', 'Screen recorder', 'Record your screen on a computer', 'vid', 'REC', True),
  ('subtitle-maker', 'Subtitle maker', 'Type captions and save SRT or VTT', 'vid', 'CC', True),
  ('image-to-text', 'Text from a picture', 'Copy the words out of a photo', 'txt', 'OCR', True),
  ('word-cloud', 'Word cloud', 'A picture of your most used words', 'txt', 'Aa', True),
  ('find-replace', 'Find and replace', 'Change a word everywhere at once', 'txt', 'A→B', True),
  ('sort-lines', 'Sort and dedupe lines', 'A–Z, shuffle, and remove repeats', 'txt', 'A–Z', True),
  ('fancy-text', 'Fancy fonts', 'Bold, script and more for bios and posts', 'txt', '𝓐', True),
  ('sales-tax', 'Sales tax calculator', 'GST, HST and PST for each province', 'money', 'TAX', True),
  ('tip-calculator', 'Tip calculator', 'The tip and each person’s share', 'money', 'TIP', True),
  ('discount-calculator', 'Discount and unit price', 'What you pay, and which size is cheaper', 'money', '%', True),
  ('savings-goal', 'Savings goal', 'How much to put away to get there', 'money', '$', True),
  ('take-home-pay', 'Take-home pay', 'Pay after tax in 10 countries', 'money', '$', True),
  ('fuel-cost', 'Trip fuel cost', 'What a drive costs in gas', 'money', 'GAS', True),
  ('age-calculator', 'Age calculator', 'Exact age and the next birthday', 'util', 'AGE', True),
  ('calendar-maker', 'Calendar maker', 'A month or a year to print', 'util', 'CAL', True),
  ('habit-tracker', 'Habit tracker', 'A printable month of checkboxes', 'util', '✓', True),
  ('typing-test', 'Typing speed test', 'Words a minute and accuracy', 'util', 'WPM', True),
  ('encode-decode', 'Base64 and URL encoder', 'Encode and decode text', 'util', '64', True),
  ('hash-checker', 'Hash checker', 'SHA-256 and MD5 of a file or text', 'util', '#', True),
  ('lorem-ipsum', 'Lorem ipsum', 'Placeholder text for designs', 'util', 'Lo', True),
  ('contrast-checker', 'Colour contrast checker', 'Is the text easy enough to read?', 'util', 'Aa', True),
  ('qr-reader', 'QR code reader', 'Read a QR code from a photo or the camera', 'util', 'QR', True),
]
# job-hunting shortcuts open the general tool with a preset
ALIAS = {'resume-pdf-smaller': 'compress-pdf', 'combine-resume-cover-letter': 'merge-pdf', 'application-photo': 'resize-image', 'image-to-text': 'ocr', 'blur-faces': 'redact-image'}
CATS = [('job', 'For job hunting'), ('pdf', 'PDF'), ('img', 'Images'), ('vid', 'Video and audio'), ('d3', '3D'), ('txt', 'Text'), ('money', 'Money'), ('fit', 'Fitness'), ('util', 'Everyday')]
E = html.escape

exec(open(os.path.join(ROOT, '_ko.py')).read())
START = ['video-editor', 'edit-pdf', 'compress-pdf', 'merge-pdf', 'sign-pdf', 'passport-photo', 'remove-photo-info']   # the "Start here" row
OGDIR = os.path.join(os.path.dirname(ROOT), 'img', 'og', 'tools')

def page(path, title, desc, body, scripts, ko=False):
    url = ('/ko/tools/' if ko else '/tools/') + (path + '/' if path else '')
    og = (('ko-' if ko else '') + (path or 'index')) if os.path.exists(os.path.join(OGDIR, (('ko-' if ko else '') + (path or 'index')) + '.jpg')) else None
    alt = ''
    nav = ('<a href="/ko/tools/" aria-current="page">도구</a><a class="opt2" href="/#apps">앱</a><a href="/tools/" lang="en">English</a>' if ko else
           f'<a href="/tools/"{" aria-current=page" if not path else ""}>Tools</a><a class="opt2" href="/#apps">Apps</a>' + '<a href="/#privacy">Privacy</a>')
    foot = ('Drakiverse Tools는 브라우저 안에서 작동합니다. 파일은 업로드되거나 저장되지 않으며, 저희도 볼 수 없습니다. 캐나다에서 만들었습니다' if ko else
            'Drakiverse Tools run in your browser. Your files are never uploaded, stored or seen by us. Made in Canada')
    out = f"""<!doctype html>
<html lang="{'ko' if ko else 'en'}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="https://drakiverse.studio{url}">{alt}
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/tools/manifest.webmanifest">
<link rel="apple-touch-icon" href="/img/tools-icon-180.png">
<meta property="og:type" content="website">
<meta property="og:url" content="https://drakiverse.studio{url}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="https://drakiverse.studio/{'img/og/tools/' + og + '.jpg' if og else 'og-v2.png'}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#05070d">
<link rel="stylesheet" href="/css/tools.css">
<link rel="stylesheet" href="/css/drip.css">
</head>
<body>
<header class="tnav"><div class="wrap"><a class="b" href="/"><img src="/img/mark-small.svg" alt="" width="24" height="24">drakiverse.studio</a>
<nav aria-label="{'메뉴' if ko else 'Main'}">{nav}</nav></div></header>
<main class="wrap">
{body}
</main>
<footer class="tfoot"><div class="wrap">{foot} · <a href="/">drakiverse.studio</a> · <a href="mailto:hello@drakiverse.studio">hello@drakiverse.studio</a></div></footer>
{''.join(f'<script type="module" src="{s}"></script>' for s in scripts + ['/js/tools/pwa.js'] + (['/js/tools/helper.js'] if path else []))}
</body>
</html>
"""
    d = os.path.join(os.path.dirname(ROOT), 'ko', 'tools', path) if ko else (os.path.join(ROOT, path) if path else ROOT)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w').write(out)

SAFE = """<section class="panel safe"><i class="dot"></i><div><b>Your files stay on this device.</b><br><span class="note">This tool runs inside your browser tab. Nothing is uploaded, nothing you open is stored, and it keeps working without internet once the page has loaded.</span></div></section>"""
SAFE_KO = """<section class="panel safe"><i class="dot"></i><div><b>파일은 이 기기 안에만 있습니다.</b><br><span class="note">모든 도구는 브라우저 탭 안에서 작동합니다. 아무것도 업로드되지 않고, 연 파일은 저장되지 않으며, 페이지를 한 번 열면 인터넷 없이도 작동합니다.</span></div></section>"""
DRAKIO = """<a class="panel promo" href="/#app-drakio"><img src="/drakio/icon.png" alt=""><div><b>Applying for jobs?</b><span>Drakio fits your resume to each job ad, using only what is true. Coming soon to Google Play.</span></div></a>"""
HASH = {'resume-pdf-smaller': '#resume', 'combine-resume-cover-letter': '#resume', 'application-photo': '#photo'}

def card(t, ko):
    href = '/tools/' + ALIAS.get(t[0], t[0]) + '/' + HASH.get(t[0], '')
    name, short = KO.get(t[0], (t[1], t[2])) if ko else (t[1], t[2])
    k = KO.get(t[0], ('', ''))
    words = E(' '.join([t[1], t[2], k[0], k[1], dict(CATS)[t[3]], KO_CATS[t[3]]]).lower())   # English and Korean words, so either language finds it
    return f'<a class="tool" href="{href}" data-q="{words}"><i class="ic {t[3]}">{E(t[4])}</i><div><b>{E(name)}</b><span>{E(short)}</span></div></a>'

def hub(ko=False):
    by = {t[0]: t for t in TOOLS}
    cards = []
    for cid, cname in CATS:
        items = [t for t in TOOLS if t[3] == cid]
        cards.append(f'<section class="cat" id="{cid}"><h2>{E(KO_CATS[cid] if ko else cname)} <small>{len(items)}{"개" if ko else " tools"}</small></h2><div class="grid">{"".join(card(t, ko) for t in items)}</div></section>')
    start = f'<section class="cat start"><h2>{"여기서 시작하세요" if ko else "Start here"}</h2><div class="grid">{"".join(card(by[i], ko) for i in START)}</div></section>'
    n = len([t for t in TOOLS if t[0] not in ALIAS])
    install = f'<button class="btn ghost sm install" id="install" type="button">{"홈 화면에 추가" if ko else "Add to home screen"}</button>'
    if ko:
        body = f"""<section class="head"><p class="kick">Drakiverse Tools</p><h1>무료 도구.<br>업로드 없음.</h1>
<p class="lede">PDF, 이미지, 동영상, 생활 도구 {n}가지를 브라우저에서 바로 쓰세요. 파일은 기기를 떠나지 않고, 가입도 제한도 없습니다.</p>
<div class="pills"><span>기기에서 작동</span><span>가입 없음</span><span>용량 제한 없음</span><span>무료</span>{install}</div>
<p class="note" style="margin-top:12px">도구 화면은 아직 영어로 되어 있습니다. 한국어 화면도 준비하고 있어요.</p></section>
<label class="search"><span aria-hidden="true">⌕</span><span class="sr">도구 검색</span><input id="q" type="search" placeholder="도구 검색, 예: “PDF 압축”" autocomplete="off" lang="ko"></label>
{start}{"".join(cards)}
<p class="empty" id="empty">맞는 도구가 없습니다. 다른 단어로 찾아보세요.</p>
{SAFE_KO}"""
        page('', '무료 PDF·이미지·동영상 도구, 업로드 없음 · Drakiverse Tools', 'PDF 압축·합치기·서명, 이미지 편집, 동영상 압축 등 무료 도구를 브라우저에서 바로. 파일은 업로드되지 않습니다. 가입 없음.', body, ['/js/tools/hub.js'], ko=True)
        return
    body = f"""<section class="head"><p class="kick">Drakiverse Tools</p><h1>Free tools.<br>Nothing uploaded.</h1>
<p class="lede">{n} PDF, image, video and everyday tools that work right in your browser. Your files never leave your device, there's no sign-up and no limit.</p>
<div class="pills"><span>Runs on your device</span><span>No sign-up</span><span>No upload limits</span><span>Free</span>{install}</div></section>
<label class="search"><span aria-hidden="true">⌕</span><span class="sr">Search tools</span><input id="q" type="search" placeholder="Search tools, like “compress pdf”" autocomplete="off"></label>
{start}{"".join(cards)}
<p class="empty" id="empty">No tool matches that yet. More are on the way.</p>
{SAFE}"""
    page('', 'Free PDF, image and video tools, nothing uploaded · Drakiverse Tools',
         'Compress, merge, sign and lock PDFs, edit images, compress videos, and everyday calculators, right in your browser. Your files never leave your device. Free, no sign-up.', body, ['/js/tools/hub.js'])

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
     '''<section class="panel"><label class="drop" id="drop" tabindex="0" aria-label="Choose a PDF"><input id="file" type="file" accept="application/pdf,.pdf"><strong>Drop a PDF here</strong><small>or tap to choose one · up to 150 MB</small></label>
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
     '''<section class="panel"><label class="drop" id="drop" tabindex="0" aria-label="Choose PDFs"><input id="file" type="file" accept="application/pdf,.pdf" multiple><strong>Drop PDFs here</strong><small>or tap to choose · add as many as you like</small></label>
<ul class="files" id="files"></ul>
<div class="row" style="margin-top:16px"><button class="btn" id="go" disabled>Merge PDFs</button><span class="note" id="count"></span></div>
<p class="status" id="status" aria-live="polite"></p><div class="bar" id="bar"><i></i></div>
<div class="result" id="result"><div class="big" id="saved"></div><p class="note" id="sizes"></p><button class="btn" id="dl">Download merged PDF</button></div></section>''',
     'Merge PDF files into one, in any order, right in your browser. Nothing is uploaded. Free, no sign-up.',
     '/js/tools/merge-pdf.js', DRAKIO)
tool('resize-image', 'Image tool', 'Resize image', 'Change a photo’s size by pixels or percent, and save it as JPG, PNG or WebP.',
     ['Runs on your device', 'No sign-up', 'Free'],
     '''<section class="panel"><label class="drop" id="drop" tabindex="0" aria-label="Choose an image"><input id="file" type="file" accept="image/jpeg,image/png,image/webp"><strong>Drop an image here</strong><small>JPG, PNG or WebP · or tap to choose</small></label>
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
exec(open(os.path.join(ROOT, '_pages4.py')).read())
exec(open(os.path.join(ROOT, '_pages5.py')).read())
exec(open(os.path.join(ROOT, '_pages6.py')).read())
exec(open(os.path.join(ROOT, '_pages7.py')).read())
exec(open(os.path.join(ROOT, '_pages8.py')).read())
# the install details, and the list of files saved for offline use once the tools are installed
import json
json.dump({'name': 'Drakiverse Tools', 'short_name': 'Tools', 'description': 'Free PDF, image, video and everyday tools. Nothing uploaded.',
           'start_url': '/tools/', 'scope': '/', 'display': 'standalone', 'background_color': '#05070d', 'theme_color': '#05070d', 'lang': 'en',
           'icons': [{'src': '/img/tools-icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any maskable'},
                     {'src': '/img/tools-icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}]},
          open(os.path.join(ROOT, 'manifest.webmanifest'), 'w'), indent=1)
SITE = os.path.dirname(ROOT); files = ['/tools/', '/css/tools.css', '/tools/manifest.webmanifest']
files += ['/tools/' + d + '/' for d in sorted(os.listdir(ROOT)) if os.path.isfile(os.path.join(ROOT, d, 'index.html'))]
for top in ('js/tools', 'js/lib'):
    for dp, dn, fn in os.walk(os.path.join(SITE, top)):
        files += ['/' + os.path.relpath(os.path.join(dp, f), SITE).replace(os.sep, '/') for f in sorted(fn) if not f.endswith(('.md', '.txt')) and 'LICENSE' not in f]
files += ['/img/mark-small.svg', '/img/favicon.svg', '/img/tools-icon-180.png', '/img/tools-icon-192.png'] + ['/' + a + '/icon.png' for a in ('drakio', 'lastly', 'renvo', 'folderoo', 'quadpace')]
json.dump(files, open(os.path.join(ROOT, 'offline.json'), 'w'))
print('built', len(files), 'offline files')
