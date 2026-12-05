"""Makes the app icons and the share pictures (1200 × 630) for every tool page. Run after _build.py: python3 tools/_assets.py"""
import os, asyncio
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(ROOT)
ns = {'__file__': os.path.join(ROOT, '_build.py')}; src = open(os.path.join(ROOT, '_build.py')).read(); exec(src[:src.index('E = html.escape')], ns); exec(open(os.path.join(ROOT, '_ko.py')).read(), ns)
TOOLS, ALIAS, KO, KO_CATS = ns['TOOLS'], ns['ALIAS'], ns['KO'], ns['KO_CATS']
CATN = dict(ns['CATS'])
F = '/usr/share/fonts/opentype/inter/'; KOF = '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'; KOL = '/usr/share/fonts/opentype/noto/NotoSansCJK-Light.ttc'

async def render_mark():
    from playwright.async_api import async_playwright
    svg = open(os.path.join(SITE, 'img', 'mark.svg')).read()
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1024, 'height': 1024})
        await pg.set_content(f'<html><body style="margin:0;background:transparent"><div style="width:1024px;height:1024px;display:grid;place-items:center">{svg.replace("<svg", "<svg width=1024 height=1024", 1)}</div></body></html>')
        await pg.screenshot(path='/tmp/mark1024.png', omit_background=True); await b.close()
asyncio.run(render_mark())
mark = Image.open('/tmp/mark1024.png').convert('RGBA')

def bg(W, H):
    im = Image.new('RGB', (W, H), (5, 7, 13)); glow = Image.new('RGB', (W, H), (0, 0, 0)); d = ImageDraw.Draw(glow)
    d.ellipse([-W * 0.3, -H * 0.6, W * 0.6, H * 0.9], fill=(10, 70, 72)); d.ellipse([W * 0.55, H * 0.2, W * 1.4, H * 1.6], fill=(14, 36, 92))
    glow = glow.filter(ImageFilter.GaussianBlur(W // 9)); return Image.blend(im, glow, 0.85)

# app icons: the mark on the dark background, with room around it so round "maskable" crops keep it whole
for s in (180, 192, 512):
    ic = bg(s, s); m = mark.resize((int(s * 0.62),) * 2, Image.LANCZOS); ic.paste(m, ((s - m.width) // 2, (s - m.height) // 2), m)
    ic.save(os.path.join(SITE, 'img', f'tools-icon-{s}.png'), optimize=True)

def wrap(d, text, font, maxw):
    words, lines, cur = text.split(' '), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) > maxw and cur: lines.append(cur); cur = w
        else: cur = t
    return lines + [cur]

def card(name, line, out, ko=False, kick='Drakiverse Tools'):
    W, H = 1200, 630; im = bg(W, H); d = ImageDraw.Draw(im)
    m = mark.resize((64, 64), Image.LANCZOS); im.paste(m, (72, 64), m)
    small = ImageFont.truetype(KOF if ko else F + 'Inter-Medium.otf', 26)
    d.text((152, 80), kick, font=small, fill=(127, 227, 208))
    big = ImageFont.truetype(KOF if ko else F + 'InterDisplay-Light.otf', 84 if len(name) < 22 else 70)
    sub = ImageFont.truetype(KOL if ko else F + 'Inter-Regular.otf', 34)
    y = 210
    for l in wrap(d, name, big, W - 144)[:2]: d.text((72, y), l, font=big, fill=(238, 242, 246)); y += int(big.size * 1.12)
    y += 18
    for l in wrap(d, line, sub, W - 144)[:2]: d.text((72, y), l, font=sub, fill=(178, 190, 202)); y += 46
    pills = ['무료', '업로드 없음', '가입 없음'] if ko else ['Free', 'Nothing uploaded', 'No sign-up']
    x = 72; pf = ImageFont.truetype(KOF if ko else F + 'Inter-Medium.otf', 24)
    for p in pills:
        w = d.textlength(p, font=pf) + 40; d.rounded_rectangle([x, 520, x + w, 566], radius=23, outline=(127, 227, 208), width=2); d.text((x + 20, 529), p, font=pf, fill=(127, 227, 208)); x += w + 14
    d.text((W - 72, 532), 'drakiverse.studio/tools', font=ImageFont.truetype(F + 'Inter-Regular.otf', 24), fill=(150, 162, 175), anchor='ra')
    im.save(out, quality=86, optimize=True, progressive=True)

od = os.path.join(SITE, 'img', 'og', 'tools'); os.makedirs(od, exist_ok=True)
n = len([t for t in TOOLS if t[0] not in ALIAS])
card('Free tools. Nothing uploaded.', f'{n} PDF, image, video and everyday tools that work right in your browser.', os.path.join(od, 'index.jpg'))
card('무료 도구. 업로드 없음.', f'PDF, 이미지, 동영상, 생활 도구 {n}가지를 브라우저에서 바로.', os.path.join(od, 'ko-index.jpg'), ko=True)
for t in TOOLS:
    if t[0] in ALIAS: continue
    card(t[1], t[2] + '. Free, right in your browser.', os.path.join(od, t[0] + '.jpg'), kick='Drakiverse Tools · ' + CATN[t[3]])
print('icons and', len(os.listdir(od)), 'share pictures')
