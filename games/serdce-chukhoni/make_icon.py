from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont
import os, math, random

root = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(root, 'assets')
random.seed(11)
S = 512
img = Image.new('RGBA', (S, S), (16, 6, 22, 255))
px = img.load()
for y in range(S):
    for x in range(S):
        k = y / S
        r = int(52 * (1 - k) + 20 * k)
        g = int(10 * (1 - k) + 5 * k)
        b = int(42 * (1 - k) + 22 * k)
        px[x, y] = (r, g, b, 255)

# warm glow behind heart
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
cx, cy = S // 2, 236
for i in range(130, 0, -1):
    rad = int(10 + i * 2.2)
    a = int(3 + (130 - i) * 1.0)
    gd.ellipse([cx - rad, cy - rad + 10, cx + rad, cy + rad + 10], fill=(255, 70, 120, a))
glow = glow.filter(ImageFilter.GaussianBlur(12))
img = Image.alpha_composite(img, glow)


def heart_points(cx, cy, scale, n=240):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * scale, cy + y * scale))
    return pts


# soft outer pink glow
pts = heart_points(cx, cy, 9.2)
halo = Image.new('RGBA', (S, S), (0, 0, 0, 0))
hd = ImageDraw.Draw(halo)
hd.polygon(pts, fill=(255, 70, 130, 220))
halo = halo.filter(ImageFilter.GaussianBlur(22))
img = Image.alpha_composite(img, halo)

# heart gradient
hmask = Image.new('L', (S, S), 0)
ImageDraw.Draw(hmask).polygon(pts, fill=255)
grad = Image.new('RGBA', (S, S), (0, 0, 0, 0))
gp = grad.load()
for y in range(S):
    for x in range(S):
        k = max(0.0, min(1.0, (y - 80) / 340.0))
        r = int(255 * (1 - k) + 176 * k)
        g = int(92 * (1 - k) + 22 * k)
        b = int(140 * (1 - k) + 66 * k)
        gp[x, y] = (r, g, b, 255)
heart = Image.composite(grad, Image.new('RGBA', (S, S), (0, 0, 0, 0)), hmask)

# heart outline (dark) + highlight
outline = Image.new('RGBA', (S, S), (0, 0, 0, 0))
od = ImageDraw.Draw(outline)
od.line(pts + [pts[0]], fill=(60, 8, 30, 255), width=10, joint='curve')
inner_pts = heart_points(cx, cy, 8.5)
od.line(inner_pts + [inner_pts[0]], fill=(255, 168, 196, 150), width=4, joint='curve')
img = Image.alpha_composite(img, heart)
img = Image.alpha_composite(img, outline)

# highlight
hl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
hld = ImageDraw.Draw(hl)
hld.ellipse([150, 112, 214, 158], fill=(255, 255, 255, 120))
hld.ellipse([132, 148, 156, 178], fill=(255, 255, 255, 90))
hl = hl.filter(ImageFilter.GaussianBlur(7))
img = Image.alpha_composite(img, hl)

# welding seam across heart (dashed stitches + glow)
seam = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(seam)
for i in range(9):
    t = i / 8.0
    x = 150 + t * 212
    y = 236 + math.sin(t * math.pi) * 26 - 14
    sd.line([(x - 9, y - 2), (x + 9, y + 2)], fill=(255, 226, 140, 235), width=8)
seam = seam.filter(ImageFilter.GaussianBlur(1.2))
img = Image.alpha_composite(img, seam)

# sparks around the seam ends
sp = Image.new('RGBA', (S, S), (0, 0, 0, 0))
spd = ImageDraw.Draw(sp)
for i in range(70):
    ang = random.uniform(0, 2 * math.pi)
    dist = random.uniform(120, 240)
    x = cx + math.cos(ang) * dist
    y = cy + 12 + math.sin(ang) * dist * 0.82
    rr = random.choice([1, 1, 2, 2, 3])
    col = random.choice([(255, 200, 90, 200), (255, 150, 60, 180), (255, 230, 160, 170), (255, 120, 170, 170)])
    spd.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col)
for (x, y, dx, dy) in [(150, 222, -34, -16), (150, 222, -22, 14), (362, 240, 36, -18), (362, 240, 26, 14), (256, 150, 0, -30)]:
    spd.line([(x, y), (x + dx, y + dy)], fill=(255, 224, 140, 220), width=4)
sp = sp.filter(ImageFilter.GaussianBlur(0.8))
img = Image.alpha_composite(img, sp)

# bottom banner
banner = Image.new('RGBA', (S, S), (0, 0, 0, 0))
bd = ImageDraw.Draw(banner)
poly = [(0, 402), (S, 378), (S, 452), (0, 476)]
bd.polygon(poly, fill=(20, 5, 18, 246))
bd.line([(0, 402), (S, 378)], fill=(255, 150, 190, 255), width=6)
bd.line([(0, 470), (S, 446)], fill=(140, 70, 100, 255), width=5)
img = Image.alpha_composite(img, banner)

font = None
for fp in [r'C:\Windows\Fonts\impact.ttf', r'C:\Windows\Fonts\ariblk.ttf']:
    try:
        font = ImageFont.truetype(fp, 70)
        break
    except Exception:
        pass
if font is None:
    font = ImageFont.load_default()

txt = 'ЧУХОНЯ'


def draw_txt(layer, dx, dy, fill, stroke=None, sw=0):
    d = ImageDraw.Draw(layer)
    bb = d.textbbox((0, 0), txt, font=font, stroke_width=sw)
    tw = bb[2] - bb[0]; th = bb[3] - bb[1]
    tx = (S - tw) // 2 - bb[0] + dx
    ty = 395 - bb[1] + dy
    d.text((tx, ty), txt, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke)


sh = Image.new('RGBA', (S, S), (0, 0, 0, 0))
draw_txt(sh, 3, 4, (0, 0, 0, 210), (0, 0, 0, 210), 7)
sh = sh.filter(ImageFilter.GaussianBlur(2))
img = Image.alpha_composite(img, sh)
tl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
draw_txt(tl, 0, 0, (255, 196, 220, 255), (60, 8, 32, 255), 6)
img = Image.alpha_composite(img, tl)

# vignette
vg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
vd = ImageDraw.Draw(vg)
for i in range(26):
    a = int(120 * (1 - i / 26))
    vd.rectangle([i, i, S - 1 - i, S - 1 - i], outline=(0, 0, 0, a), width=1)
img = Image.alpha_composite(img, vg)

master = img.convert('RGB')
os.makedirs(os.path.join(assets, 'icons'), exist_ok=True)
master.save(os.path.join(assets, 'icons', 'icon-chukhonya-512.png'))
print('master saved')
sizes = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for d, sz in sizes.items():
    folder = os.path.join(root, 'android', 'res', 'mipmap-' + d)
    os.makedirs(folder, exist_ok=True)
    master.resize((sz, sz), Image.LANCZOS).save(os.path.join(folder, 'ic_launcher.png'))
    folder2 = os.path.join(assets, 'icons', 'mipmap-' + d)
    os.makedirs(folder2, exist_ok=True)
    master.resize((sz, sz), Image.LANCZOS).save(os.path.join(folder2, 'ic_launcher.png'))
print('mipmaps saved')
