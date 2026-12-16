import numpy as np, random, math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 720
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "assets", "img")
FONT_BLACK = r"C:\Windows\Fonts\ariblk.ttf"
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.startswith("bg-"):
        os.remove(os.path.join(OUT, f))
        print("removed old", f)


def base_img(top, mid, bot, midpos=0.55):
    ys = np.linspace(0.0, 1.0, H)
    arr = np.zeros((H, W, 3), np.float32)
    top = np.array(top, np.float32); mid = np.array(mid, np.float32); bot = np.array(bot, np.float32)
    for y in range(H):
        k = ys[y]
        if k < midpos:
            t = k / midpos; c = top * (1 - t) + mid * t
        else:
            t = (k - midpos) / (1 - midpos); c = mid * (1 - t) + bot * t
        arr[y, :, :] = c
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def glow(img, cx, cy, r, color, strength=0.7, power=2.0):
    arr = np.asarray(img).astype(np.float32)
    x0 = max(0, int(cx - r)); x1 = min(W, int(cx + r) + 1)
    y0 = max(0, int(cy - r)); y1 = min(H, int(cy + r) + 1)
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    a = np.clip(1 - d, 0, 1) ** power * strength
    for i in range(3):
        arr[y0:y1, x0:x1, i] += color[i] * a
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def glow_text(img, xy, text, font, fill, glow_col=(255, 170, 70), glow_r=10, anchor="mm"):
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).text(xy, text, font=font, fill=255, anchor=anchor)
    blurred = mask.filter(ImageFilter.GaussianBlur(glow_r))
    arr = np.asarray(img).astype(np.float32)
    ba = np.asarray(blurred).astype(np.float32) / 255.0
    for i in range(3):
        arr[..., i] += glow_col[i] * ba * 0.85
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    col_layer = Image.new("RGB", (W, H), fill)
    img.paste(col_layer, (0, 0), mask)
    return img


def stars(d, n, ymax, seed=1):
    rnd = random.Random(seed)
    for _ in range(n):
        x = rnd.randint(0, W - 1); y = rnd.randint(0, ymax - 1)
        s = rnd.choice([1, 1, 1, 2, 2, 3])
        c = rnd.choice([(255, 255, 255), (255, 232, 205), (210, 220, 255), (255, 214, 235)])
        d.ellipse([x - s, y - s, x + s, y + s], fill=c)


def skyline(img, base, color, seed, hmin=60, hmax=170, win_density=0.4):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    x = -24
    while x < W + 40:
        bw = rnd.randint(58, 116); bh = rnd.randint(hmin, hmax)
        top = base - bh
        d.rectangle([x, top, x + bw, base + 40], fill=color)
        if rnd.random() < 0.22:
            ax = x + bw // 2
            d.rectangle([ax - 2, top - rnd.randint(14, 34), ax + 2, top], fill=color)
        for wy in range(top + 12, base - 8, 22):
            for wx in range(x + 8, x + bw - 12, 18):
                if rnd.random() < win_density:
                    col = rnd.choice([(255, 205, 120), (255, 180, 90), (255, 230, 170), (150, 210, 255), (255, 160, 190)])
                    d.rectangle([wx, wy, wx + 8, wy + 11], fill=col)
        x += bw + rnd.randint(2, 14)
    return img


def heart_pts(cx, cy, s, n=90):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * s, cy + y * s))
    return pts


def rrect(d, box, r, **kw):
    d.rounded_rectangle([int(box[0]), int(box[1]), int(box[2]), int(box[3])], radius=int(r), **kw)


def mug(d, x, y, s=1.0):
    w = 40 * s; h = 46 * s
    rrect(d, [x, y, x + w, y + h], 7 * s, fill=(255, 186, 72), outline=(120, 62, 20), width=max(2, int(3 * s)))
    d.arc([x + w - 10 * s, y + 10 * s, x + w + 18 * s, y + 36 * s], -90, 90, fill=(255, 186, 72), width=int(6 * s))
    for fx in (0.18, 0.42, 0.66, 0.86):
        cx = x + w * fx; r = 9 * s
        d.ellipse([cx - r, y - r + 3 * s, cx + r, y + r + 3 * s], fill=(255, 247, 232))
    d.rectangle([x + 3 * s, y + 4 * s, x + w - 3 * s, y + 12 * s], fill=(255, 247, 232))


def save(img, name):
    arr = np.asarray(img.convert("RGB")).astype(np.float32)
    rnd = np.random.default_rng(11)
    arr += rnd.normal(0, 1.5, (H, W, 1))
    out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    p = os.path.join(OUT, name)
    out.save(p, "JPEG", quality=88, optimize=True, progressive=True)
    print(name, out.size, os.path.getsize(p))


def scene_birmag():
    img = base_img((16, 9, 40), (48, 20, 82), (118, 42, 96), 0.5)
    img = glow(img, 1040, 520, 600, (95, 28, 74), 0.75, 1.7)
    img = glow(img, 1070, 120, 200, (255, 222, 175), 0.30, 2.2)
    d = ImageDraw.Draw(img)
    stars(d, 120, 330, 3)
    d.ellipse([1032, 78, 1112, 158], fill=(255, 240, 205))
    d.ellipse([1054, 98, 1072, 116], fill=(232, 214, 180))
    d.ellipse([1084, 126, 1096, 138], fill=(232, 214, 180))
    skyline(img, 486, (31, 14, 58), 11, 60, 170, 0.42)
    d = ImageDraw.Draw(img)
    d.rectangle([-24, 200, 336, 580], fill=(25, 12, 46))
    d.rectangle([-24, 200, 336, 214], fill=(38, 20, 66))
    rnd = random.Random(5)
    for wy in range(232, 470, 46):
        for wx in range(16, 290, 42):
            if rnd.random() < 0.55:
                d.rectangle([wx, wy, wx + 20, wy + 26], fill=(255, 200, 115) if rnd.random() < 0.8 else (150, 205, 255))
    d.rectangle([1124, 150, 1304, 580], fill=(23, 11, 44))
    for wy in range(180, 470, 46):
        for wx in range(1148, 1280, 40):
            if rnd.random() < 0.5:
                d.rectangle([wx, wy, wx + 20, wy + 26], fill=(255, 205, 120))
    d.rectangle([0, 486, W, H], fill=(20, 11, 34))
    d.rectangle([0, 486, W, 500], fill=(42, 24, 64))
    for i in range(-20, W, 130):
        d.rectangle([i + 30, 608, i + 92, 616], fill=(64, 44, 86))
    d.rectangle([686, 236, 1142, 580], fill=(44, 20, 48))
    d.rectangle([670, 220, 1158, 244], fill=(62, 27, 60))
    d.rectangle([686, 236, 1142, 252], fill=(54, 24, 56))
    rrect(d, [722, 262, 1102, 358], 18, fill=(24, 9, 26), outline=(120, 50, 90), width=3)
    for bx in ([712, 396, 788, 520], [1028, 396, 1104, 520]):
        d.rectangle(bx, fill=(255, 190, 96))
        d.rectangle([(bx[0] + bx[2]) // 2 - 2, bx[1], (bx[0] + bx[2]) // 2 + 2, bx[3]], fill=(70, 30, 36))
        d.rectangle([bx[0], (bx[1] + bx[3]) // 2 - 2, bx[2], (bx[1] + bx[3]) // 2 + 2], fill=(70, 30, 36))
    d.rectangle([848, 400, 974, 580], fill=(255, 178, 84))
    d.rectangle([856, 410, 966, 580], fill=(255, 205, 118))
    d.rectangle([856, 410, 966, 426], fill=(120, 52, 34))
    for i in range(8):
        x0 = 830 + i * 20
        col = (255, 110, 150) if i % 2 == 0 else (255, 240, 226)
        d.polygon([(x0, 384), (x0 + 20, 384), (x0 + 24, 406), (x0 - 4, 406)], fill=col)
    img = glow(img, 912, 310, 260, (255, 95, 155), 0.24, 2.0)
    img = glow(img, 912, 520, 230, (255, 160, 76), 0.34, 2.0)
    img = glow(img, 752, 460, 130, (255, 160, 76), 0.30, 2.0)
    img = glow(img, 1066, 460, 130, (255, 160, 76), 0.30, 2.0)
    d = ImageDraw.Draw(img)
    rrect(d, [722, 262, 1102, 358], 18, outline=(255, 122, 170), width=5)
    rrect(d, [722, 262, 1102, 358], 18, outline=(255, 190, 215), width=2)
    mug(d, 746, 288, 1.05)
    img = glow_text(img, (900, 311), "БИРМАГ", ImageFont.truetype(FONT_BLACK, 58), (255, 220, 135), (255, 160, 70), 9, anchor="mm")
    d = ImageDraw.Draw(img)
    d.rectangle([848, 400, 974, 580], outline=(74, 34, 32), width=6)
    for lx in (196, 612):
        d.rectangle([lx - 4, 300, lx + 4, 540], fill=(18, 10, 28))
        d.rectangle([lx - 26, 286, lx + 26, 302], fill=(30, 16, 44))
        d.ellipse([lx - 16, 296, lx + 16, 318], fill=(255, 226, 160))
    img = glow(img, 196, 310, 150, (255, 200, 120), 0.42, 2.0)
    img = glow(img, 612, 310, 150, (255, 200, 120), 0.42, 2.0)
    img = glow(img, 196, 520, 150, (255, 190, 110), 0.22, 2.2)
    img = glow(img, 612, 520, 150, (255, 190, 110), 0.22, 2.2)
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(41):
        t = i / 40
        x = int(t * 700)
        y = int(70 + 90 * t + 46 * math.sin(math.pi * t))
        pts.append((x, y))
    d.line(pts, fill=(28, 14, 40), width=3)
    cols = [(255, 214, 120), (255, 120, 160), (130, 230, 255), (190, 150, 255)]
    bulbs = pts[3:-1:3]
    for i, (x, y) in enumerate(bulbs):
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=cols[i % 4])
    for i, (x, y) in enumerate(bulbs):
        img = glow(img, x, y, 34, cols[i % 4], 0.32, 2.0)
    d = ImageDraw.Draw(img)
    for bx in (60, 124, 720, 784):
        d.rectangle([bx - 6, 548, bx + 6, 592], fill=(16, 9, 26))
        d.ellipse([bx - 8, 540, bx + 8, 556], fill=(26, 14, 40))
    save(img, "bg-birmag.jpg")


def scene_workshop():
    img = base_img((12, 18, 36), (22, 32, 58), (14, 20, 36), 0.5)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 56):
        d.rectangle([x, 0, x + 26, 600], fill=(26, 38, 64))
        d.line([(x + 27, 0), (x + 27, 600)], fill=(12, 18, 34), width=3)
    d.rectangle([0, 560, W, H], fill=(13, 18, 32))
    d.line([(0, 560), (W, 560)], fill=(34, 46, 72), width=4)
    wx0, wy0, wx1, wy1 = 850, 84, 1210, 356
    d.rectangle([wx0, wy0, wx1, wy1], fill=(26, 20, 58))
    d.ellipse([1120, 120, 1166, 166], fill=(255, 240, 205))
    rnd = random.Random(4)
    for _ in range(24):
        sx = rnd.randint(wx0 + 10, wx1 - 10); sy = rnd.randint(wy0 + 10, wy0 + 150)
        d.point((sx, sy), fill=(255, 255, 255))
    for i in range(6):
        bx = wx0 + 16 + i * 58
        bh = rnd.randint(30, 80)
        d.rectangle([bx, wy1 - bh, bx + 48, wy1], fill=(18, 12, 40))
        for k in range(3):
            if rnd.random() < 0.5:
                d.rectangle([bx + 8 + (k % 2) * 18, wy1 - bh + 10 + k * 16, bx + 16 + (k % 2) * 18, wy1 - bh + 20 + k * 16], fill=(255, 205, 120))
    d.rectangle([wx0, wy0, wx1, wy1], outline=(12, 16, 28), width=10)
    d.line([((wx0 + wx1) // 2, wy0), ((wx0 + wx1) // 2, wy1)], fill=(12, 16, 28), width=8)
    d.line([(wx0, (wy0 + wy1) // 2), (wx1, (wy0 + wy1) // 2)], fill=(12, 16, 28), width=8)
    for sy in (190, 300, 410):
        d.rectangle([40, sy, 300, sy + 10], fill=(42, 54, 84))
    rnd = random.Random(8)
    for sy in (190, 300, 410):
        x = 52
        while x < 282:
            w = rnd.randint(18, 30); h = rnd.randint(22, 48)
            col = rnd.choice([(72, 96, 132), (96, 74, 60), (58, 102, 96), (110, 88, 120), (150, 104, 66)])
            d.rectangle([x, sy - h, x + w, sy], fill=col)
            d.rectangle([x, sy - h, x + w, sy - h + 5], fill=(120, 140, 170))
            x += w + rnd.randint(4, 12)
    d.rectangle([320, 470, 1280, 500], fill=(74, 50, 40))
    d.rectangle([320, 470, 1280, 478], fill=(104, 72, 54))
    d.rectangle([380, 500, 400, 610], fill=(40, 30, 28))
    d.rectangle([760, 500, 780, 610], fill=(40, 30, 28))
    d.rectangle([1010, 388, 1130, 470], fill=(56, 78, 110))
    d.rectangle([1010, 388, 1130, 402], fill=(86, 112, 150))
    d.rectangle([1024, 416, 1062, 444], fill=(18, 24, 38))
    d.ellipse([1078, 418, 1106, 446], fill=(255, 190, 90))
    d.arc([1120, 400, 1190, 500], -60, 80, fill=(20, 20, 22), width=6)
    hx, hy, hs = 620, 436, 2.6
    hp = heart_pts(hx, hy, hs)
    d.polygon(hp, fill=(124, 136, 154))
    d.line(hp + [hp[0]], fill=(210, 220, 235), width=4, joint="curve")
    d.ellipse([hx - 30, hy - 34, hx - 12, hy - 18], fill=(178, 190, 208))
    for lx in (420, 780, 1120):
        d.line([(lx, 0), (lx, 122)], fill=(16, 20, 32), width=4)
        d.polygon([(lx - 44, 152), (lx + 44, 152), (lx + 20, 122), (lx - 20, 122)], fill=(190, 140, 70))
        d.ellipse([lx - 14, 146, lx + 14, 166], fill=(255, 232, 170))
    spx, spy = 700, 420
    rnd = random.Random(21)
    for _ in range(95):
        ang = rnd.uniform(-1.35, 0.55)
        dist = rnd.uniform(20, 190)
        x = spx + math.cos(ang) * dist
        y = spy + math.sin(ang) * dist + dist * 0.22
        col = rnd.choice([(255, 214, 130), (255, 170, 70), (255, 240, 190)])
        d.line([(spx + (x - spx) * 0.72, spy + (y - spy) * 0.72), (x, y)], fill=col, width=rnd.choice([1, 1, 2, 2, 3]))
    d.rectangle([0, 640, W, H], fill=(10, 14, 26))
    for i in range(-40, W, 160):
        d.rectangle([i + 40, 650, i + 120, 662], fill=(46, 40, 30))
    for lx in (420, 780, 1120):
        img = glow(img, lx, 156, 190, (255, 196, 110), 0.34, 2.0)
    img = glow(img, spx, spy, 200, (255, 170, 70), 0.45, 2.2)
    img = glow(img, 1080, 120, 160, (150, 180, 255), 0.16, 2.4)
    img = glow(img, 860, 470, 150, (255, 170, 80), 0.18, 2.2)
    save(img, "bg-workshop.jpg")


def scene_street():
    img = base_img((14, 10, 38), (40, 20, 78), (84, 36, 96), 0.5)
    img = glow(img, 640, 520, 560, (70, 28, 90), 0.6, 1.8)
    d = ImageDraw.Draw(img)
    stars(d, 110, 320, 5)
    img = glow(img, 170, 110, 170, (255, 225, 180), 0.26, 2.2)
    d = ImageDraw.Draw(img)
    d.ellipse([134, 74, 206, 146], fill=(255, 240, 205))
    d.ellipse([154, 92, 170, 108], fill=(232, 214, 180))
    skyline(img, 486, (32, 15, 60), 31, 70, 160, 0.36)
    d = ImageDraw.Draw(img)

    def block(x0, x1, top, col, win_col, seed):
        d.rectangle([x0, top, x1, 580], fill=col)
        d.rectangle([x0, top, x1, top + 14], fill=tuple(min(255, c + 18) for c in col))
        rnd = random.Random(seed)
        for wy in range(top + 34, 470, 48):
            for wx in range(x0 + 18, x1 - 34, 46):
                lit = rnd.random() < 0.55
                c = win_col if lit else (22, 14, 44)
                d.rectangle([wx, wy, wx + 26, wy + 30], fill=c)
                if lit and rnd.random() < 0.3:
                    d.rectangle([wx, wy + 15, wx + 26, wy + 17], fill=(60, 40, 60))
                d.rectangle([wx - 3, wy + 30, wx + 29, wy + 34], fill=tuple(min(255, c + 15) for c in col))

    block(-20, 300, 170, (26, 13, 48), (255, 200, 116), 12)
    block(980, 1300, 200, (25, 12, 46), (255, 204, 122), 17)
    block(420, 640, 300, (30, 16, 54), (255, 190, 110), 19)
    d.rectangle([0, 486, W, H], fill=(20, 12, 34))
    d.rectangle([0, 486, W, 500], fill=(38, 22, 60))
    d.rectangle([430, 500, 650, H], fill=(28, 18, 46))
    for fx in range(0, W, 54):
        if 440 < fx < 640:
            continue
        d.rectangle([fx, 440, fx + 8, 500], fill=(33, 22, 58))
    d.rectangle([0, 452, 440, 460], fill=(33, 22, 58))
    d.rectangle([640, 452, W, 460], fill=(33, 22, 58))
    for tx, ts in ((340, 1.0), (940, 1.15)):
        d.rectangle([tx - 8, 380, tx + 8, 500], fill=(16, 9, 28))
        for (dx, dy, r) in [(-40, -50, 46), (36, -44, 42), (0, -96, 54), (-28, -130, 36), (30, -120, 38)]:
            d.ellipse([tx + (dx - r) * ts, 380 + (dy - r) * ts, tx + (dx + r) * ts, 380 + (dy + r) * ts], fill=(18, 11, 32))
    d.rectangle([700, 240, 708, 540], fill=(16, 10, 30))
    d.rectangle([700, 240, 760, 248], fill=(16, 10, 30))
    d.rectangle([746, 248, 786, 262], fill=(24, 14, 42))
    d.ellipse([752, 260, 780, 280], fill=(255, 230, 170))
    d.rectangle([1080, 520, 1220, 534], fill=(58, 36, 56))
    d.rectangle([1080, 500, 1220, 512], fill=(66, 42, 62))
    d.rectangle([1090, 534, 1100, 580], fill=(38, 24, 44))
    d.rectangle([1200, 534, 1210, 580], fill=(38, 24, 44))
    d.ellipse([480, 600, 660, 640], fill=(36, 24, 64))
    d.ellipse([180, 640, 340, 672], fill=(32, 22, 58))
    d.ellipse([900, 610, 1040, 644], fill=(34, 22, 60))
    img = glow(img, 766, 290, 220, (255, 205, 130), 0.5, 2.0)
    img = glow(img, 766, 560, 260, (255, 190, 110), 0.16, 2.2)
    img = glow(img, 560, 620, 120, (255, 120, 170), 0.12, 2.2)
    img = glow(img, 260, 656, 110, (130, 180, 255), 0.12, 2.2)
    save(img, "bg-street.jpg")


def scene_glamour():
    img = base_img((18, 8, 44), (72, 18, 96), (160, 48, 112), 0.52)
    img = glow(img, 900, 470, 640, (170, 40, 120), 0.55, 1.6)
    img = glow(img, 300, 300, 380, (110, 40, 190), 0.35, 1.8)
    d = ImageDraw.Draw(img)
    stars(d, 80, 280, 9)
    skyline(img, 500, (48, 14, 74), 44, 70, 190, 0.35)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 500, W, H], fill=(30, 10, 42))
    for (rx, rw, col) in [(880, 120, (255, 110, 170)), (1040, 80, (255, 180, 230)), (240, 90, (150, 120, 255)), (560, 70, (255, 140, 180))]:
        rrect(d, [rx, 540, rx + rw, 720], 18, fill=tuple(int(c * 0.45) for c in col))
    d.rectangle([700, 190, 1210, 570], fill=(42, 14, 54))
    d.rectangle([682, 172, 1228, 200], fill=(70, 24, 84))
    rrect(d, [730, 340, 980, 540], 10, fill=(255, 214, 236))
    rrect(d, [730, 340, 980, 540], 10, outline=(255, 150, 205), width=5)
    mx, my = 855, 448
    d.ellipse([mx - 16, my - 86, mx + 16, my - 54], fill=(66, 20, 64))
    d.polygon([(mx - 26, my - 56), (mx + 26, my - 56), (mx + 20, my - 14), (mx - 20, my - 14)], fill=(66, 20, 64))
    d.polygon([(mx - 20, my - 14), (mx + 20, my - 14), (mx + 58, my + 54), (mx - 58, my + 54)], fill=(255, 90, 150))
    d.rectangle([mx - 4, my + 54, mx + 4, my + 78], fill=(66, 20, 64))
    d.ellipse([mx - 34, my + 74, mx + 34, my + 86], fill=(66, 20, 64))
    rrect(d, [1000, 360, 1180, 540], 10, fill=(120, 236, 255))
    rrect(d, [1050, 430, 1120, 500], 10, fill=(40, 16, 70))
    d.arc([1062, 402, 1108, 448], 180, 360, fill=(40, 16, 70), width=8)
    rrect(d, [392, 352, 512, 570], 8, fill=(255, 180, 220))
    d.rectangle([60, 300, 360, 570], fill=(38, 14, 56))
    rrect(d, [92, 360, 330, 520], 10, fill=(255, 140, 200))
    hp = heart_pts(196, 250, 2.4)
    d.line(hp + [hp[0]], fill=(255, 90, 160), width=8, joint="curve")
    cx, cy = 782, 246
    d.polygon([(cx - 38, cy + 20), (cx - 44, cy - 16), (cx - 18, cy + 4), (cx, cy - 28), (cx + 18, cy + 4), (cx + 44, cy - 16), (cx + 38, cy + 20)], fill=(255, 214, 110))
    for (dx, dy) in ((-44, -18), (0, -32), (44, -18)):
        d.ellipse([cx + dx - 6, cy + dy - 6, cx + dx + 6, cy + dy + 6], fill=(255, 240, 190))
    d.rectangle([cx - 40, cy + 16, cx + 40, cy + 26], fill=(255, 190, 90))
    for px in (560, 660):
        rrect(d, [px - 8, 520, px + 8, 600], 4, fill=(255, 205, 120))
        d.ellipse([px - 14, 506, px + 14, 528], fill=(255, 224, 150))
    d.line([(572, 532), (600, 566), (636, 556), (652, 532)], fill=(255, 80, 140), width=7, joint="curve")
    img = glow(img, 855, 440, 260, (255, 150, 205), 0.34, 2.0)
    img = glow(img, 450, 460, 170, (255, 170, 220), 0.26, 2.0)
    img = glow(img, 900, 250, 240, (255, 90, 160), 0.26, 2.0)
    img = glow(img, 196, 250, 150, (255, 80, 150), 0.38, 2.0)
    img = glow(img, 1090, 440, 150, (120, 220, 255), 0.3, 2.0)
    img = glow(img, 196, 560, 170, (255, 110, 170), 0.16, 2.2)
    img = glow_text(img, (990, 256), "ГЛАМУР", ImageFont.truetype(FONT_BLACK, 54), (255, 190, 235), (255, 90, 170), 10, anchor="mm")
    save(img, "bg-glamour.jpg")


def scene_rap():
    img = base_img((14, 9, 44), (40, 20, 96), (86, 34, 138), 0.55)
    img = glow(img, 640, 430, 560, (120, 70, 220), 0.5, 1.8)
    d = ImageDraw.Draw(img)
    stars(d, 100, 300, 14)
    for (bx, tx, col) in ((80, 420, (120, 220, 255)), (1200, 860, (255, 120, 200))):
        d.polygon([(bx, 620), (tx - 140, 40), (tx + 140, 40)], fill=tuple(int(c * 0.22) for c in col))
    cx, cy = 640, 420
    cols = [(111, 231, 255), (255, 120, 190), (180, 140, 255)]
    for i, r in enumerate(range(150, 690, 74)):
        col = cols[i % 3]
        d.arc([cx - r, cy - int(r * 0.62), cx + r, cy + int(r * 0.62)], 188, 352, fill=tuple(int(c * 0.75) for c in col), width=5)
    d.rectangle([0, 520, W, H], fill=(24, 12, 52))
    d.rectangle([0, 520, W, 528], fill=(120, 80, 210))
    for sx in (60, 1100):
        d.rectangle([sx, 300, sx + 120, 520], fill=(18, 10, 38))
        d.rectangle([sx, 300, sx + 120, 316], fill=(44, 28, 84))
        for (cyc, r) in ((356, 30), (444, 38)):
            d.ellipse([sx + 60 - r, cyc - r, sx + 60 + r, cyc + r], fill=(34, 22, 66), outline=(84, 60, 140), width=4)
            d.ellipse([sx + 60 - r // 2, cyc - r // 2, sx + 60 + r // 2, cyc + r // 2], fill=(14, 8, 30))
    rnd = random.Random(6)
    x = 40; i = 0
    while x < W - 40:
        bh = 26 + int(60 * abs(math.sin(i * 0.7)) + rnd.randint(8, 60))
        col = [(111, 231, 255), (255, 120, 190), (180, 140, 255), (255, 190, 110)][i % 4]
        rrect(d, [x, 690 - bh, x + 20, 694], 7, fill=tuple(int(c * 0.8) for c in col))
        x += 30; i += 1
    for (nx, ny, col) in ((300, 210, (255, 150, 200)), (960, 180, (140, 225, 255)), (420, 150, (255, 220, 140))):
        d.ellipse([nx - 12, ny - 8, nx + 12, ny + 12], fill=col)
        d.rectangle([nx + 10, ny - 42, nx + 15, ny + 4], fill=col)
        d.polygon([(nx + 15, ny - 42), (nx + 40, ny - 30), (nx + 40, ny - 20), (nx + 15, ny - 32)], fill=col)
    img = glow(img, cx, cy - 40, 420, (130, 90, 255), 0.22, 2.0)
    img = glow(img, 500, 470, 340, (255, 110, 190), 0.14, 2.0)
    save(img, "bg-rap.jpg")


def scene_market():
    img = base_img((14, 9, 38), (44, 20, 78), (96, 36, 92), 0.5)
    img = glow(img, 1000, 520, 520, (120, 40, 90), 0.55, 1.8)
    d = ImageDraw.Draw(img)
    stars(d, 100, 280, 19)
    skyline(img, 484, (30, 14, 56), 52, 60, 170, 0.4)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 484, W, H], fill=(20, 12, 34))
    d.rectangle([0, 484, W, 498], fill=(40, 22, 62))
    for i in range(-20, W, 150):
        d.rectangle([i + 30, 600, i + 96, 608], fill=(60, 40, 84))
    d.rectangle([-20, 180, 360, 560], fill=(25, 12, 46))
    rrect(d, [70, 330, 300, 470], 8, fill=(255, 194, 104))
    rrect(d, [70, 330, 300, 470], 8, outline=(70, 32, 34), width=6)
    d.rectangle([184, 330, 188, 470], fill=(70, 32, 34))
    d.rectangle([700, 300, 1240, 560], fill=(40, 18, 38))
    for i in range(14):
        x0 = 676 + i * 42
        col = (255, 110, 150) if i % 2 == 0 else (255, 242, 228)
        d.polygon([(x0, 270), (x0 + 42, 270), (x0 + 54, 322), (x0 - 12, 322)], fill=col)
    d.rectangle([676, 322, 1246, 336], fill=(92, 42, 54))
    for px in (706, 1220):
        d.rectangle([px, 334, px + 14, 570], fill=(60, 30, 36))
    d.rectangle([724, 486, 1220, 502], fill=(74, 38, 44))
    rnd = random.Random(23)
    bucket_cols = [(255, 90, 130), (255, 200, 90), (190, 130, 255), (255, 140, 190), (120, 220, 255), (255, 240, 170)]
    for i, bx in enumerate(range(748, 1200, 92)):
        d.polygon([(bx, 470), (bx + 68, 470), (bx + 58, 522), (bx + 10, 522)], fill=(86, 62, 70))
        d.rectangle([bx - 2, 462, bx + 70, 474], fill=(110, 80, 84))
        for k in range(7):
            fx = bx + 8 + rnd.randint(0, 52); fy = 404 + rnd.randint(0, 36)
            col = bucket_cols[(i + k) % len(bucket_cols)]
            d.line([(fx, fy + 8), (bx + 34, 466)], fill=(50, 120, 70), width=3)
            d.ellipse([fx - 11, fy - 11, fx + 11, fy + 11], fill=col)
            d.ellipse([fx - 4, fy - 4, fx + 4, fy + 4], fill=(255, 240, 180))
    for i, hx in enumerate((760, 880, 1000, 1120)):
        hy = 360 + (i % 2) * 26
        d.line([(hx, 338), (hx, hy - 18)], fill=(255, 220, 230), width=2)
        d.polygon(heart_pts(hx, hy, 1.15), fill=(255, 90, 140))
    pts = []
    for i in range(49):
        t = i / 48
        x = int(t * W)
        y = int(96 + 36 * math.sin(math.pi * t) + 40 * math.sin(math.pi * 2 * t) * 0.3)
        pts.append((x, y))
    d.line(pts, fill=(30, 14, 40), width=3)
    for i, (x, y) in enumerate(pts[2:-1:4]):
        d.ellipse([x - 6, y + 2, x + 6, y + 16], fill=(255, 214, 130))
        d.rectangle([x - 4, y, x + 4, y + 4], fill=(60, 30, 44))
    d.rectangle([420, 240, 428, 540], fill=(16, 10, 30))
    d.rectangle([420, 240, 470, 248], fill=(16, 10, 30))
    d.ellipse([452, 246, 486, 268], fill=(255, 230, 170))
    for i, (x, y) in enumerate(pts[2:-1:4]):
        img = glow(img, x, y + 6, 44, (255, 200, 120), 0.3, 2.0)
    img = glow(img, 900, 450, 320, (255, 120, 150), 0.2, 2.0)
    img = glow(img, 184, 400, 220, (255, 180, 90), 0.32, 2.0)
    img = glow(img, 468, 262, 190, (255, 205, 130), 0.44, 2.0)
    save(img, "bg-market.jpg")


def scene_bar():
    img = base_img((22, 10, 20), (54, 26, 32), (38, 18, 20), 0.55)
    img = glow(img, 640, 230, 560, (140, 70, 40), 0.5, 1.8)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 90):
        d.rectangle([x, 0, x + 44, 430], fill=(52, 26, 30))
        d.line([(x + 45, 0), (x + 45, 430)], fill=(32, 14, 18), width=3)
    for sy in (150, 230, 310):
        d.rectangle([210, sy, 1070, sy + 12], fill=(104, 60, 36))
    rnd = random.Random(31)
    bottle_cols = [(44, 96, 70), (120, 50, 36), (70, 74, 130), (130, 104, 40), (88, 40, 66), (40, 90, 100)]
    for sy in (150, 230, 310):
        x = 232
        while x < 1040:
            w = rnd.randint(18, 28); h = rnd.randint(44, 66)
            col = rnd.choice(bottle_cols)
            rrect(d, [x, sy - h + 16, x + w, sy], 5, fill=col)
            d.rectangle([x + w // 2 - 4, sy - h, x + w // 2 + 4, sy - h + 20], fill=col)
            d.rectangle([x + 4, sy - h + 26, x + 7, sy - h + 48], fill=tuple(min(255, c + 60) for c in col))
            d.rectangle([x + 3, sy - 12, x + w - 3, sy - 3], fill=(236, 220, 190))
            x += w + rnd.randint(10, 28)
    hp = heart_pts(120, 190, 2.2)
    d.line(hp + [hp[0]], fill=(255, 92, 150), width=7, joint="curve")
    for lx in (300, 640, 980):
        d.line([(lx, 0), (lx, 112)], fill=(20, 10, 12), width=4)
        d.polygon([(lx - 46, 136), (lx + 46, 136), (lx + 20, 104), (lx - 20, 104)], fill=(176, 116, 56))
        d.ellipse([lx - 15, 128, lx + 15, 152], fill=(255, 220, 150))
    d.rectangle([0, 420, W, 470], fill=(120, 72, 42))
    d.rectangle([0, 420, W, 432], fill=(164, 106, 62))
    d.rectangle([0, 470, W, H], fill=(44, 22, 18))
    for x in range(0, W, 140):
        d.line([(x, 470), (x, H)], fill=(28, 12, 10), width=4)
    d.rectangle([0, 470, W, 482], fill=(66, 34, 26))
    for gx in (170, 480, 880, 1120):
        d.polygon([(gx - 16, 400), (gx + 16, 400), (gx + 11, 444), (gx - 11, 444)], fill=(255, 196, 110))
        d.rectangle([gx - 18, 392, gx + 18, 404], fill=(255, 246, 230))
    for sx in (140, 420, 700, 980, 1180):
        d.ellipse([sx - 46, 548, sx + 46, 574], fill=(40, 18, 16))
        d.rectangle([sx - 8, 570, sx + 8, 690], fill=(30, 14, 12))
    for lx in (300, 640, 980):
        img = glow(img, lx, 150, 220, (255, 190, 110), 0.4, 2.0)
    img = glow(img, 120, 190, 130, (255, 80, 140), 0.36, 2.0)
    img = glow(img, 640, 470, 520, (255, 150, 70), 0.2, 2.2)
    save(img, "bg-bar.jpg")


scene_birmag()
scene_workshop()
scene_street()
scene_glamour()
scene_rap()
scene_market()
scene_bar()
print("ALL BACKGROUNDS DONE")
