"""Share images (og:image) for the product pages: 1200 x 630, brand colours and fonts.

Run by hand when a product headline or screenshot changes:
    python3 site/og.py
Needs Pillow, rsvg-convert and the Archivo fonts (Archivo Expanded Bold, Archivo SemiExpanded SemiBold, Archivo Regular).
Writes public/img/og-<page>.jpg. The homepage keeps public/img/og.jpg.
"""
import os
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, '..', 'public', 'img')
FONTS = os.path.expanduser('~/.fonts')

INK, PANEL, CYAN, MIST, SLATE = (10, 17, 32), (20, 32, 54), (46, 212, 237), (244, 246, 250), (143, 156, 178)
W, H = 1200, 630

PAGES = {
    'studio': ('Anvai Studio · Robot cell simulation', 'Simulate before you build.', 'studio-sim.webp'),
    'factory-os': ('Anvai Factory OS · Robot cell deployment', 'Many robots. One platform.', 'fos-run.webp'),
    'analytics': ('Anvai Analytics · Robot cell monitoring', 'Every cell. One view.', 'analytics.webp'),
}


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def logo(width):
    with tempfile.TemporaryDirectory() as d:
        out = os.path.join(d, 'logo.png')
        subprocess.run(['rsvg-convert', '-w', str(width), os.path.join(IMG, 'logo-wordmark.svg'), '-o', out], check=True)
        return Image.open(out).convert('RGBA')


def wrap(draw, text, f, width):
    parts = [x if x.endswith('.') else x + '.' for x in text.rstrip('.').split('. ')]
    if len(parts) > 1 and all(draw.textlength(x, font=f) <= width for x in parts):
        return parts                             # "Every cell." / "One view." keeps each sentence on its own line
    lines, line = [], ''
    for word in text.split():
        test = (line + ' ' + word).strip()
        if draw.textlength(test, font=f) <= width:
            line = test
        else:
            lines.append(line)
            line = word
    return lines + [line]


def card(kicker, headline, shot):
    im = Image.new('RGB', (W, H), INK)
    # soft cyan glow behind the screenshot
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((700, 60, 1350, 600), fill=(14, 116, 144, 110))
    im.paste(glow.filter(ImageFilter.GaussianBlur(90)), (0, 0), glow.filter(ImageFilter.GaussianBlur(90)))

    # product screenshot, rounded, running off the right edge
    s = Image.open(os.path.join(IMG, shot)).convert('RGB')
    sw = 720
    s = s.resize((sw, round(s.height * sw / s.width)), Image.LANCZOS)
    mask = Image.new('L', s.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s.width - 1, s.height - 1), 18, fill=255)
    x, y = 650, (H - s.height) // 2
    border = Image.new('RGBA', (s.width + 4, s.height + 4), (0, 0, 0, 0))
    ImageDraw.Draw(border).rounded_rectangle((0, 0, s.width + 3, s.height + 3), 20, outline=(46, 212, 237, 90), width=2)
    im.paste(s, (x, y), mask)
    im.paste(border, (x - 2, y - 2), border)

    # fade the left edge of the screenshot into the text panel
    fade = Image.new('RGBA', (220, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fade)
    for i in range(220):
        fd.line([(i, 0), (i, H)], fill=INK + (round(255 * (1 - i / 220) ** 1.6),))
    im.paste(fade, (640, 0), fade)

    d = ImageDraw.Draw(im)
    lg = logo(300)
    im.paste(lg, (64, 62), lg)

    fk = font('ArchivoSemiExpanded-SemiBold.ttf', 21)
    ff = font('Archivo-Regular.ttf', 22)
    for size in range(60, 46, -2):              # largest headline that fits on two lines
        fh = font('ArchivoExpanded-Bold.ttf', size)
        lines = wrap(d, headline, fh, 540)
        if len(lines) <= 2:
            break
    lh = round(size * 1.18)
    block = 56 + len(lines) * lh
    top = 130 + (420 - block) // 2               # centred between the logo and the footer line
    d.ellipse((64, top + 8, 73, top + 17), fill=CYAN)
    d.text((86, top), kicker, font=fk, fill=CYAN)
    assert d.textlength(kicker, font=fk) < 570, kicker
    for i, ln in enumerate(lines):
        d.text((62, top + 56 + i * lh), ln, font=fh, fill=MIST)
    d.text((64, H - 78), 'Physical AI platform for robot cells  ·  anvailabs.com', font=ff, fill=SLATE)
    return im


if __name__ == '__main__':
    for page, (kicker, headline, shot) in PAGES.items():
        out = os.path.join(IMG, f'og-{page}.jpg')
        card(kicker, headline, shot).save(out, quality=88, optimize=True, progressive=True)
        print(out, os.path.getsize(out) // 1024, 'KB')
