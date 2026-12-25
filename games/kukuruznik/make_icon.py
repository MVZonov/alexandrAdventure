from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, math

root = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(root, 'assets')
os.makedirs(os.path.join(assets, 'icons'), exist_ok=True)

S = 512
img = Image.new('RGBA', (S, S), (60, 150, 220, 255))
px = img.load()
for y in range(S):
    k = y / S
    if k < 0.7:
        t = k / 0.7
        r = int(56 + (200 - 56) * t)
        g = int(146 + (232 - 146) * t)
        b = int(222 + (250 - 222) * t)
    else:
        t = (k - 0.7) / 0.3
        r = int(200 + (255 - 200) * t)
        g = int(232 + (232 - 232) * t)
        b = int(250 + (184 - 250) * t)
    for x in range(S):
        px[x, y] = (r, g, b, 255)

# солнце
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
sx, sy = 408, 96
for i in range(90, 0, -1):
    rad = int(22 + i * 1.5)
    a = int(2 + (90 - i) * 0.55)
    gd.ellipse([sx - rad, sy - rad, sx + rad, sy + rad], fill=(255, 236, 150, a))
glow = glow.filter(ImageFilter.GaussianBlur(10))
img = Image.alpha_composite(img, glow)
d = ImageDraw.Draw(img)
d.ellipse([sx - 46, sy - 46, sx + 46, sy + 46], fill=(255, 246, 190, 255))

# облака
cloud = Image.new('RGBA', (S, S), (0, 0, 0, 0))
cd = ImageDraw.Draw(cloud)
def puff(cx, cy, s, alpha):
    for dx, dy, r in [(-30, 4, 24), (0, -10, 30), (32, 0, 26), (56, 8, 18)]:
        rr = r * s
        cd.ellipse([cx + dx * s - rr, cy + dy * s - rr, cx + dx * s + rr, cy + dy * s + rr], fill=(255, 255, 255, alpha))
    cd.rectangle([cx - 52 * s, cy + 4 * s, cx + 72 * s, cy + 30 * s], fill=(255, 255, 255, alpha))
puff(96, 118, 1.0, 200)
puff(330, 60, 0.72, 150)
puff(462, 190, 0.62, 140)
img = Image.alpha_composite(img, cloud.filter(ImageFilter.GaussianBlur(1.2)))
d = ImageDraw.Draw(img)

# дальние холмы и кремль
hil = Image.new('RGBA', (S, S), (0, 0, 0, 0))
hd = ImageDraw.Draw(hil)
hd.polygon([(0, 402), (70, 362), (150, 384), (230, 350), (320, 378), (400, 344), (512, 392), (512, 420), (0, 420)], fill=(126, 178, 214, 150))
# башни
for tx, th in [(92, 62), (150, 78), (232, 56), (356, 70), (430, 58)]:
    hd.rectangle([tx - 13, 402 - th, tx + 13, 404], fill=(96, 150, 190, 215))
    hd.polygon([(tx - 17, 402 - th), (tx, 402 - th - 30), (tx + 17, 402 - th)], fill=(96, 150, 190, 215))
    hd.rectangle([tx - 1, 402 - th - 44, tx + 1, 402 - th - 22], fill=(96, 150, 190, 215))
hd.rectangle([0, 392, 512, 404], fill=(96, 150, 190, 215))
img = Image.alpha_composite(img, hil)
d = ImageDraw.Draw(img)

# земля и кукуруза
for y in range(388, S):
    t = (y - 388) / (S - 388)
    col = (int(120 - 46 * t), int(190 - 78 * t), int(78 - 38 * t), 255)
    d.line([(0, y), (S, y)], fill=col)
d.rectangle([0, 388, S, 398], fill=(150, 220, 100, 255))
d.rectangle([0, 398, S, 402], fill=(46, 104, 38, 255))
import random
random.seed(7)
for i in range(17):
    x = 14 + i * 30 + random.randint(-5, 5)
    tall = random.randint(30, 46)
    base = 402
    top = base - tall
    d.line([(x, base), (x + random.randint(-3, 3), top)], fill=random.choice([(47, 125, 43), (58, 138, 50)]), width=4)
    leaf = random.choice([-1, 1])
    d.line([(x, base - tall * 0.4), (x + leaf * 16, base - tall * 0.62)], fill=(76, 162, 63), width=4)
    cxx = x + random.randint(-4, 6)
    cyy = base - tall * 0.66
    d.ellipse([cxx - 5, cyy - 10, cxx + 5, cyy + 10], fill=(255, 210, 63, 255), outline=(168, 111, 18, 255), width=2)

# ---------- кукурузник ----------
CX, CY, K = 236, 236, 2.35
def P(x, y):
    return (CX + x * K, CY + y * K)
def poly(pts, fill, outline=None, width=0):
    d.polygon([P(*p) for p in pts], fill=fill, outline=outline)
    if outline and width:
        d.line([P(*pts[0]), P(*pts[1]), P(*pts[2])] if len(pts) == 3 else [P(*p) for p in pts] + [P(*pts[0])], fill=outline, width=width)

outline = (107, 58, 10, 255)
# шасси
for wx in (-10, 12):
    d.line([P(wx, 15), P(wx, 28)], fill=(90, 58, 18, 255), width=7)
    cxw, cyw = P(wx, 31)
    r = 6.5 * K
    d.ellipse([cxw - r, cyw - r, cxw + r, cyw + r], fill=(38, 38, 46, 255), outline=(20, 20, 26, 255), width=4)
    r2 = 2.2 * K
    d.ellipse([cxw - r2, cyw - r2, cxw + r2, cyw + r2], fill=(255, 209, 102, 255))

# киль
poly([(-44, -2), (-52, -30), (-38, -30), (-30, -6)], (239, 143, 28, 255), outline, 5)
# стабилизатор
poly([(-58, 0), (-34, -4), (-34, 6), (-56, 7)], (255, 201, 60, 255), outline, 5)

# фюзеляж — скруглённый многоугольник
def rrect_pts(x0, y0, x1, y1, rad, n=4):
    pts = []
    cs = [
        (x1 - rad, y0 + rad, -90, 0), (x1 - rad, y1 - rad, 0, 90),
        (x0 + rad, y1 - rad, 90, 180), (x0 + rad, y0 + rad, 180, 270),
    ]
    for cx, cy, a0, a1 in cs:
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n)
            pts.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad))
    return pts

fus = [(-48, 2), (-47, -10), (-40, -16), (-28, -16), (30, -17), (42, -15), (48, -8), (48, 8), (42, 14), (30, 16), (-30, 15), (-44, 12)]
poly(fus, (255, 201, 60, 255), outline, 6)
# блик сверху
d.line([P(-34, -11), P(28, -12)], fill=(255, 232, 130, 255), width=5)
# красная полоса
d.line([P(-36, 7), P(34, 7)], fill=(230, 72, 46, 255), width=int(5.5 * K * 0.75))

# заднее окно
wx0, wy0 = P(-28, -11)
wx1, wy1 = P(-13, 1)
d.rounded_rectangle([wx0, wy0, wx1, wy1], radius=10, fill=(191, 234, 255, 255), outline=outline, width=5)

# кабина + портрет Санька
cxk, cyk = P(10, -10)
r_out = 17 * K
d.ellipse([cxk - r_out, cyk - r_out, cxk + r_out, cyk + r_out], fill=(29, 58, 34, 255))
r_in = 15.5 * K
try:
    sanya = Image.open(os.path.join(assets, 'img', 'sanya.png')).convert('RGBA')
    sw, sh = sanya.size
    # берём верхнюю часть (голова), чтобы лицо крупнее
    crop = sanya.crop((0, int(sh * 0.02), sw, int(sh * 0.78)))
    target_h = int(r_in * 2 * 1.28)
    target_w = int(target_h * crop.width / crop.height)
    face = crop.resize((target_w, target_h), Image.LANCZOS)
    mask = Image.new('L', (target_w, target_h), 0)
    md = ImageDraw.Draw(mask)
    md.ellipse([0, 0, target_w - 1, target_h - 1], fill=255)
    fx = int(cxk - target_w / 2)
    fy = int(cyk - target_h * 0.52)
    img.paste(face, (fx, fy), mask)
    d = ImageDraw.Draw(img)
except Exception as e:
    d.ellipse([cxk - r_in, cyk - r_in, cxk + r_in, cyk + r_in], fill=(255, 178, 63, 255))
d.ellipse([cxk - r_in, cyk - r_in, cxk + r_in, cyk + r_in], outline=(122, 74, 20, 255), width=6)

# верхнее крыло
w0 = P(-46, -39); w1 = P(50, -29)
d.rounded_rectangle([w0[0], w0[1], w1[0], w1[1]], radius=10, fill=(255, 210, 63, 255), outline=outline, width=6)
d.rounded_rectangle([w0[0], w0[1], w0[0] + 10 * K, w1[1]], radius=9, fill=(230, 72, 46, 255))
d.rounded_rectangle([w1[0] - 10 * K, w0[1], w1[0], w1[1]], radius=9, fill=(230, 72, 46, 255))
d.rounded_rectangle([w0[0], w0[1], w1[0], w1[1]], radius=10, outline=outline, width=6)
# стойки
d.line([P(-30, -29), P(-22, -15)], fill=outline, width=5)
d.line([P(32, -29), P(26, -15)], fill=outline, width=5)

# капот
ex, ey = P(47, 0)
d.ellipse([ex - 12 * K, ey - 16 * K, ex + 12 * K, ey + 16 * K], fill=(59, 59, 70, 255), outline=(28, 28, 36, 255), width=6)
for dy in (-9, 0, 9):
    px_, py_ = P(45, dy)
    rr = 2.4 * K
    d.ellipse([px_ - rr, py_ - rr, px_ + rr, py_ + rr], fill=(125, 125, 140, 255))

# винт
px_, py_ = P(58, 0)
d.ellipse([px_ - 5 * K, py_ - 34 * K, px_ + 5 * K, py_ + 34 * K], fill=(235, 240, 250, 70))
d.line([P(58, -32), P(58, 32)], fill=(40, 40, 52, 160), width=9)
r_h = 4.5 * K
d.ellipse([px_ - r_h, py_ - r_h, px_ + r_h, py_ + r_h], fill=(255, 209, 102, 255), outline=outline, width=4)

img = img.convert('RGB')
img.save(os.path.join(assets, 'icons', 'icon-kukuruznik-512.png'), optimize=True)
for name, sz in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    out = os.path.join(root, 'android', 'res', 'mipmap-' + name)
    os.makedirs(out, exist_ok=True)
    img.resize((sz, sz), Image.LANCZOS).save(os.path.join(out, 'ic_launcher.png'))
    out2 = os.path.join(assets, 'icons', 'mipmap-' + name)
    os.makedirs(out2, exist_ok=True)
    img.resize((sz, sz), Image.LANCZOS).save(os.path.join(out2, 'ic_launcher.png'))
print('icon saved', img.size)
