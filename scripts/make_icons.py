"""Erzeugt das App-Icon von „Ziel bedeuten“ in allen Größen (python scripts/make_icons.py)."""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'icons'
OUT.mkdir(exist_ok=True)
S = 2048  # Arbeitsgröße (wird für Kantenglättung verkleinert)

BG_TOP = (66, 33, 78)      # helles Pflaume
BG_BOT = (24, 15, 31)      # #180f1f
PINK = (255, 143, 171)     # #ff8fab
PINK_HOT = (255, 104, 150)
TRACK = (52, 36, 62)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def background(size):
    img = Image.new('RGB', (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = min(1, max(0, (x * 0.35 + y * 0.9) / (size * 1.25)))
            px[x, y] = lerp(BG_TOP, BG_BOT, t)
    # weiches rosa Leuchten oben links
    glow = Image.new('L', (size, size), 0)
    ImageDraw.Draw(glow).ellipse([-size * .25, -size * .3, size * .7, size * .55], fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(size * .12))
    img = Image.composite(Image.new('RGB', (size, size), (120, 50, 110)), img, glow)
    return img


def gradient_layer(size, c1, c2):
    g = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(g)
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(c1, c2, y / size))
    return g


def symbol(size, scale, pink=PINK, light=(255, 176, 198), hot=PINK_HOT, spark=(255, 214, 226)):
    """Fortschrittsring (3/4) + Haken + Funkeln, zentriert. scale = Anteil der Fläche."""
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c = size / 2
    r = size * 0.30 * scale
    w = int(size * 0.085 * scale)
    box = [c - r, c - r, c + r, c + r]

    # Leuchten hinter dem Ring
    glow = Image.new('L', (size, size), 0)
    ImageDraw.Draw(glow).ellipse([c - r * 1.05, c - r * 1.05, c + r * 1.05, c + r * 1.05], outline=150, width=w)
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.04 * scale))
    layer.paste(Image.new('RGBA', (size, size), pink + (255,)), (0, 0), glow.point(lambda v: int(v * .55)))

    d = ImageDraw.Draw(layer)
    d.ellipse(box, outline=TRACK + (255,), width=w)

    # Ring-Bogen mit Farbverlauf (Maske)
    mask = Image.new('L', (size, size), 0)
    md = ImageDraw.Draw(mask)
    start, end = -90, 200
    md.arc(box, start, end, fill=255, width=w)
    for ang in (start, end):  # runde Enden
        a = math.radians(ang)
        px, py = c + (r - w / 2) * math.cos(a), c + (r - w / 2) * math.sin(a)
        md.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=255)
    layer.paste(gradient_layer(size, light, hot).convert('RGBA'), (0, 0), mask)

    # Haken
    cm = Image.new('L', (size, size), 0)
    cd = ImageDraw.Draw(cm)
    k = r * 0.95
    pts = [(c - k * .42, c + k * .02), (c - k * .1, c + k * .34), (c + k * .46, c - k * .3)]
    lw = int(w * 1.05)
    cd.line(pts, fill=255, width=lw, joint='curve')
    for p in (pts[0], pts[2]):
        cd.ellipse([p[0] - lw / 2, p[1] - lw / 2, p[0] + lw / 2, p[1] + lw / 2], fill=255)
    layer.paste(Image.new('RGBA', (size, size), (255, 255, 255, 255)), (0, 0), cm)

    # Funkeln oben rechts
    sx, sy, sr = c + r * 1.02, c - r * 1.0, r * 0.2
    star = [(sx, sy - sr), (sx + sr * .25, sy - sr * .25), (sx + sr, sy), (sx + sr * .25, sy + sr * .25),
            (sx, sy + sr), (sx - sr * .25, sy + sr * .25), (sx - sr, sy), (sx - sr * .25, sy - sr * .25)]
    d.polygon(star, fill=spark + (255,))
    return layer


BG_SMALL = None

def make(scale, rounded, **colors):
    global BG_SMALL
    if BG_SMALL is None: BG_SMALL = background(S // 4)
    img = BG_SMALL.resize((S, S), Image.BICUBIC).convert('RGBA')
    img.alpha_composite(symbol(S, scale, **colors))
    if rounded:
        m = Image.new('L', (S, S), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .225), fill=255)
        img.putalpha(m)
    return img


full = make(1.0, rounded=False)     # iPhone rundet selbst ab
rounded = make(1.0, rounded=True)   # Android / Browser
mask = make(0.80, rounded=False)    # Android „maskable“: Inhalt in der sicheren Zone

full.convert('RGB').resize((180, 180), Image.LANCZOS).save(OUT / 'apple-touch-icon.png')
full.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(OUT / 'icon-1024.png')
rounded.resize((192, 192), Image.LANCZOS).save(OUT / 'icon-192.png')
rounded.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-512.png')
rounded.resize((64, 64), Image.LANCZOS).save(OUT / 'favicon-64.png')
mask.convert('RGB').resize((512, 512), Image.LANCZOS).save(OUT / 'icon-maskable-512.png')
print('Icons erstellt in', OUT)

# Farbvarianten für die Einstellung „App-Icon“ (icons/farben/<farbe>-<größe>.png)
h = lambda x: tuple(int(x[i:i + 2], 16) for i in (1, 3, 5))
ACC = {
    'rosa': ('#ff8fab', '#ffb0c6', '#ff6896'), 'lila': ('#b794f6', '#d4bdfb', '#9466ee'),
    'blau': ('#6fa8ff', '#a3c8ff', '#4a86f0'), 'tuerkis': ('#4fd1c5', '#8be5dc', '#2eb3a6'),
    'gruen': ('#68d391', '#9ce4b6', '#43b871'), 'gold': ('#f6c95d', '#fadf98', '#eeae2c'),
    'orange': ('#fba65d', '#fdc596', '#f5852c'), 'rot': ('#ff6b6b', '#ff9a9a', '#ef4444'),
}
(OUT / 'farben').mkdir(exist_ok=True)
for key, (c, li, ho) in ACC.items():
    spark = tuple(min(255, v + (255 - v) * 2 // 3) for v in h(c))
    im = make(1.0, rounded=False, pink=h(c), light=h(li), hot=h(ho), spark=spark)
    im.convert('RGB').resize((180, 180), Image.LANCZOS).save(OUT / 'farben' / f'{key}-180.png')
    m = Image.new('L', (S, S), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .225), fill=255)
    r = im.copy(); r.putalpha(m)
    r.resize((192, 192), Image.LANCZOS).save(OUT / 'farben' / f'{key}-192.png')
    r.resize((512, 512), Image.LANCZOS).save(OUT / 'farben' / f'{key}-512.png')
    print('Farbe', key)
