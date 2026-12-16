from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
import os, random, math

root = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(root, 'assets')
random.seed(7)
S = 512
img = Image.new('RGBA', (S, S), (18, 4, 6, 255))

# --- background gradient ---
px = img.load()
for y in range(S):
    for x in range(S):
        k = y / S
        r = int(52 * (1 - k) + 16 * k)
        g = int(8 * (1 - k) + 3 * k)
        b = int(10 * (1 - k) + 5 * k)
        px[x, y] = (r, g, b, 255)

# diagonal energy rays from emblem center
rays = Image.new('RGBA', (S, S), (0, 0, 0, 0))
rd = ImageDraw.Draw(rays)
cx, cy = 256, 244
for ang, wd, col in [(25, 46, (255, 120, 30, 60)), (155, 40, (255, 150, 40, 45)), (210, 60, (255, 90, 30, 42)), (330, 52, (255, 170, 60, 46)), (60, 28, (255, 200, 90, 40)), (120, 24, (255, 100, 40, 40))]:
    a = math.radians(ang)
    x2 = cx + math.cos(a) * 520
    y2 = cy + math.sin(a) * 520
    x1 = cx - math.cos(a) * 520
    y1 = cy - math.sin(a) * 520
    rd.line([(x1, y1), (x2, y2)], fill=col, width=wd)
rays = rays.filter(ImageFilter.GaussianBlur(10))
img = Image.alpha_composite(img, rays)

# radial glow
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for i in range(120, 0, -1):
    rad = int(14 + i * 2.6)
    a = int(4 + (120 - i) * 0.9)
    gd.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(255, 110 + int(i * 0.6), 30, a))
glow = glow.filter(ImageFilter.GaussianBlur(12))
img = Image.alpha_composite(img, glow)

# embers
emb = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ed = ImageDraw.Draw(emb)
for i in range(90):
    x = random.randint(0, S); y = random.randint(0, S)
    rr = random.choice([1, 1, 2, 2, 3])
    col = random.choice([(255, 190, 80, 180), (255, 140, 50, 160), (255, 220, 140, 150)])
    ed.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col)
emb = emb.filter(ImageFilter.GaussianBlur(0.8))
img = Image.alpha_composite(img, emb)

# --- emblem ---
R = 206
# shadow under emblem
sh = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(sh)
sd.ellipse([cx - R - 8, cy - R - 4, cx + R + 8, cy + R + 12], fill=(0, 0, 0, 170))
sh = sh.filter(ImageFilter.GaussianBlur(10))
img = Image.alpha_composite(img, sh)

# outer gold ring
ring = Image.new('RGBA', (S, S), (0, 0, 0, 0))
rd = ImageDraw.Draw(ring)
rd.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(60, 12, 10, 255))
rd.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(120, 80, 20, 255), width=22)
rd.ellipse([cx - R + 2, cy - R + 2, cx + R - 2, cy + R - 2], outline=(255, 209, 102, 255), width=14)
rd.ellipse([cx - R + 10, cy - R + 10, cx + R - 10, cy + R - 10], outline=(255, 244, 190, 210), width=4)
img = Image.alpha_composite(img, ring)

# inner disc gradient
inner = Image.new('RGBA', (S, S), (0, 0, 0, 0))
idr = ImageDraw.Draw(inner)
Ri = R - 20
idr.ellipse([cx - Ri, cy - Ri, cx + Ri, cy + Ri], fill=(40, 8, 10, 255))
img = Image.alpha_composite(img, inner)
# inner warm glow behind head
ig = Image.new('RGBA', (S, S), (0, 0, 0, 0))
igd = ImageDraw.Draw(ig)
for i in range(70, 0, -1):
    rad = i * 2.8
    a = int(10 + (70 - i) * 2.6)
    igd.ellipse([cx - rad, cy - 20 - rad, cx + rad, cy - 20 + rad], fill=(255, 120, 40, a))
ig = ig.filter(ImageFilter.GaussianBlur(8))
# clip inner glow to disc
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).ellipse([cx - Ri, cy - Ri, cx + Ri, cy + Ri], fill=255)
ig.putalpha(Image.composite(ig.getchannel('A'), Image.new('L', (S, S), 0), mask))
img = Image.alpha_composite(img, ig)

# --- Sanya cutout ---
sanya = Image.open(os.path.join(assets, 'sanya-head.png')).convert('RGBA')
bbox = sanya.getbbox()
sanya = sanya.crop(bbox)
target_h = 408
w = int(sanya.width * target_h / sanya.height)
sanya = sanya.resize((w, target_h), Image.LANCZOS)
sanya = ImageEnhance.Contrast(sanya).enhance(1.08)
sanya = ImageEnhance.Color(sanya).enhance(1.08)
sanya = ImageEnhance.Sharpness(sanya).enhance(1.25)
sx = cx - w // 2 + 4
sy = 44
# gold halo silhouette
alpha = sanya.getchannel('A')
halo_a = alpha.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(7))
halo = Image.new('RGBA', (w, target_h), (255, 170, 60, 0))
halo.putalpha(halo_a.point(lambda v: int(v * 0.95)))
halo_layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
halo_layer.paste(halo, (sx, sy), halo)
# clip to inner disc
halo_layer.putalpha(ImageChops.multiply(halo_layer.getchannel('A'), mask))
img = Image.alpha_composite(img, halo_layer)

face_layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
face_layer.paste(sanya, (sx, sy), sanya)
face_layer.putalpha(ImageChops.multiply(face_layer.getchannel('A'), mask))
img = Image.alpha_composite(img, face_layer)

# --- lightning bolts ---
def draw_bolt(points, width=14):
    glow_l = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow_l)
    d.line(points, fill=(255, 120, 30, 220), width=width + 12, joint='curve')
    glow_l = glow_l.filter(ImageFilter.GaussianBlur(7))
    core = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(core)
    d2.line(points, fill=(255, 243, 168, 255), width=width, joint='curve')
    d2.line(points, fill=(255, 253, 225, 255), width=max(3, width // 3), joint='curve')
    return Image.alpha_composite(glow_l, core)

bolt1 = draw_bolt([(22, 44), (104, 96), (70, 150), (152, 196), (124, 232)], 15)
bolt2 = draw_bolt([(492, 120), (426, 170), (458, 216), (392, 264), (420, 310)], 14)
bolt3 = draw_bolt([(438, 30), (404, 78), (428, 96), (386, 136)], 8)
img = Image.alpha_composite(img, bolt1)
img = Image.alpha_composite(img, bolt2)
img = Image.alpha_composite(img, bolt3)

# sparks near bolts
sp = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd2 = ImageDraw.Draw(sp)
for (x, y, r) in [(62, 78, 5), (122, 74, 4), (92, 170, 4), (30, 140, 3), (466, 150, 5), (420, 236, 4), (468, 250, 3), (360, 70, 3), (120, 258, 3)]:
    sd2.ellipse([x - r, y - r, x + r, y + r], fill=(255, 245, 190, 240))
sp = sp.filter(ImageFilter.GaussianBlur(1.2))
img = Image.alpha_composite(img, sp)

# re-stroke ring top edge over cutout borders for crispness
overlay_ring = Image.new('RGBA', (S, S), (0, 0, 0, 0))
od = ImageDraw.Draw(overlay_ring)
od.ellipse([cx - Ri, cy - Ri, cx + Ri, cy + Ri], outline=(20, 4, 6, 255), width=5)
od.ellipse([cx - R + 12, cy - R + 12, cx + R - 12, cy + R - 12], outline=(255, 226, 150, 140), width=3)
img = Image.alpha_composite(img, overlay_ring)

# --- bottom banner ---
banner = Image.new('RGBA', (S, S), (0, 0, 0, 0))
bd = ImageDraw.Draw(banner)
poly = [(0, 404), (S, 376), (S, 456), (0, 484)]
bd.polygon(poly, fill=(22, 5, 8, 245))
bd.line([(0, 404), (S, 376)], fill=(255, 209, 102, 255), width=6)
bd.line([(0, 478), (S, 450)], fill=(190, 130, 40, 255), width=5)
bd.line([(0, 414), (S, 386)], fill=(120, 60, 20, 200), width=2)
img = Image.alpha_composite(img, banner)

# text with shadow & stroke
try:
    font = ImageFont.truetype(r'C:\Windows\Fonts\impact.ttf', 78)
except Exception:
    font = ImageFont.load_default()

def draw_banner_text(layer, dx, dy, fill, stroke=None, sw=0):
    d = ImageDraw.Draw(layer)
    txt = 'ДРАКА'
    bb = d.textbbox((0, 0), txt, font=font, stroke_width=sw)
    tw = bb[2] - bb[0]; th = bb[3] - bb[1]
    tx = (S - tw) // 2 - bb[0] + dx
    ty = 412 - bb[1] + dy
    d.text((tx, ty), txt, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke)

shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
draw_banner_text(shadow, 3, 4, (0, 0, 0, 200), (0, 0, 0, 200), 7)
shadow = shadow.filter(ImageFilter.GaussianBlur(2))
img = Image.alpha_composite(img, shadow)
txt_layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
draw_banner_text(txt_layer, 0, 0, (255, 214, 102, 255), (58, 12, 8, 255), 6)
# top highlight
hi_layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
draw_banner_text(hi_layer, 0, -3, (255, 248, 214, 170), None, 0)
img = Image.alpha_composite(img, txt_layer)
img = Image.alpha_composite(img, hi_layer)

# outer vignette frame
vg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
vd = ImageDraw.Draw(vg)
for i in range(26):
    a = int(120 * (1 - i / 26))
    vd.rectangle([i, i, S - 1 - i, S - 1 - i], outline=(0, 0, 0, a), width=1)
img = Image.alpha_composite(img, vg)

master = img.convert('RGB')
master.save(os.path.join(assets, 'icon-brawl-512.png'))
print('master saved', master.size)

sizes = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for d, sz in sizes.items():
    folder = os.path.join(assets, 'icons', 'mipmap-' + d)
    os.makedirs(folder, exist_ok=True)
    master.resize((sz, sz), Image.LANCZOS).save(os.path.join(folder, 'ic_launcher.png'))
print('mipmaps saved')
