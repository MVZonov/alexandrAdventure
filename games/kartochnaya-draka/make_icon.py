from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, math, random

root = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(root, 'assets')
os.makedirs(os.path.join(assets, 'icons'), exist_ok=True)

S = 512
random.seed(13)
img = Image.new('RGBA', (S, S), (12, 4, 20, 255))
px = img.load()
for y in range(S):
    for x in range(S):
        k = y / S
        r = int(46 * (1 - k) + 14 * k)
        g = int(8 * (1 - k) + 4 * k)
        b = int(64 * (1 - k) + 30 * k)
        px[x, y] = (r, g, b, 255)

# violet stage glow
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
cx, cy = 256, 250
for i in range(140, 0, -1):
    rad = int(12 + i * 2.4)
    a = int(3 + (140 - i) * 0.85)
    gd.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(150, 60, 240, a))
glow = glow.filter(ImageFilter.GaussianBlur(14))
img = Image.alpha_composite(img, glow)

d = ImageDraw.Draw(img)

# spotlight cone from top
cone = Image.new('RGBA', (S, S), (0, 0, 0, 0))
cd = ImageDraw.Draw(cone)
cd.polygon([(206, 0), (306, 0), (430, 430), (82, 430)], fill=(190, 160, 255, 46))
cone = cone.filter(ImageFilter.GaussianBlur(12))
img = Image.alpha_composite(img, cone)
d = ImageDraw.Draw(img)

# triple card stack (back cards) with rounded corners
def rrect(draw, box, rad, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, radius=rad, fill=fill, outline=outline, width=width)

rrect(d, (126, 110, 300, 392), 26, fill=(40, 16, 74, 255), outline=(180, 120, 255, 255), width=6)
rrect(d, (168, 126, 342, 408), 26, fill=(58, 22, 100, 255), outline=(220, 150, 255, 255), width=6)
rrect(d, (206, 146, 388, 436), 28, fill=(24, 10, 46, 255), outline=(255, 200, 90, 255), width=8)

# gold clock at 01:30 (hour hand between 1 and 2, minute hand at 6)
ccx, ccy, cr = 297, 292, 62
d.ellipse([ccx - cr, ccy - cr, ccx + cr, ccy + cr], fill=(255, 236, 180, 255), outline=(120, 60, 10, 255), width=8)
d.ellipse([ccx - cr + 10, ccy - cr + 10, ccx + cr - 10, ccy + cr - 10], fill=(252, 246, 226, 255))
def hand(angle_deg, length, width, col):
    a = math.radians(angle_deg - 90)
    d.line([(ccx, ccy), (ccx + math.cos(a) * length, ccy + math.sin(a) * length)], fill=col, width=width)
    d.ellipse([ccx - width, ccy - width, ccx + width, ccy + width], fill=col)
# 1:30am => hour at 45deg (1.5 hours = 45 from 12), minute at 180
hand(45, 34, 9, (60, 20, 90, 255))
hand(180, 48, 5, (60, 20, 90, 255))
d.ellipse([ccx - 9, ccy - 9, ccx + 9, ccy + 9], fill=(255, 200, 90, 255), outline=(120, 60, 10, 255), width=3)
# tick marks
for i in range(12):
    a = math.radians(i * 30 - 90)
    x1 = ccx + math.cos(a) * (cr - 16); y1 = ccy + math.sin(a) * (cr - 16)
    x2 = ccx + math.cos(a) * (cr - 8); y2 = ccy + math.sin(a) * (cr - 8)
    d.line([(x1, y1), (x2, y2)], fill=(90, 40, 120, 255), width=3)

# REC dot
d.ellipse([70, 62, 116, 108], fill=(255, 50, 70, 255), outline=(255, 255, 255, 255), width=5)

# base text
font_path = None
for fp in [r'C:\Windows\Fonts\ariblk.ttf', r'C:\Windows\Fonts\arialbd.ttf', r'C:\Windows\Fonts\impact.ttf']:
    if os.path.exists(fp):
        font_path = fp
        break
try:
    f_big = ImageFont.truetype(font_path, 70)
    f_small = ImageFont.truetype(font_path, 34)
except Exception:
    f_big = f_small = ImageFont.load_default()

txt = Image.new('RGBA', (S, S), (0, 0, 0, 0))
td = ImageDraw.Draw(txt)
td.text((256, 468), 'ПОЛВТОРОГО', font=f_big, fill=(255, 240, 200, 255), anchor='mm', stroke_width=6, stroke_fill=(50, 16, 80, 255))
try:
    td.text((256, 34), 'БИТВА ЭКСТРАСЕНСОВ', font=f_small, fill=(255, 200, 90, 255), anchor='mm', stroke_width=4, stroke_fill=(30, 10, 50, 255))
except Exception:
    pass
img = Image.alpha_composite(img, txt)

master = img.convert('RGB')
master.save(os.path.join(assets, 'icons', 'icon-polvtorogo-512.png'), optimize=True)
for name, sz in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    out = os.path.join(root, 'android', 'res', 'mipmap-' + name)
    os.makedirs(out, exist_ok=True)
    master.resize((sz, sz), Image.LANCZOS).save(os.path.join(out, 'ic_launcher.png'))
    out2 = os.path.join(assets, 'icons', 'mipmap-' + name)
    os.makedirs(out2, exist_ok=True)
    master.resize((sz, sz), Image.LANCZOS).save(os.path.join(out2, 'ic_launcher.png'))
print('icon saved', master.size)
