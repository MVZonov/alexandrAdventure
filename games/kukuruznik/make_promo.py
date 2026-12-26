from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
import os

root = os.path.dirname(os.path.abspath(__file__))
promo = os.path.join(root, 'promo')
raw = os.path.join(promo, 'raw')
os.makedirs(promo, exist_ok=True)

FD = r'C:\Windows\Fonts'
def font_path(name):
    for cand in (name,):
        p = os.path.join(FD, cand)
        if os.path.exists(p):
            return p
    return os.path.join(FD, 'arialbd.ttf')

BLACK = font_path('ariblk.ttf')
BOLD = font_path('arialbd.ttf')
REG = font_path('arial.ttf')

W, H = 1600, 900
GOLD = (255, 210, 63, 255)
GOLD_TXT = (255, 224, 138, 255)
WHITE = (255, 255, 255, 255)
BODY = (214, 229, 243, 255)
MUTED = (143, 169, 192, 255)
BROWN = (138, 58, 18, 255)
LINE = (46, 76, 102, 255)
CHIP_BG = (14, 36, 60, 255)
KICK_BG = (9, 24, 40, 255)
FOOTER = 'СЕРИЯ ПРО САНЬКА · ANDROID APK · ОФЛАЙН'


def make_bg(w, h, glow_center=None):
    bg = Image.new('RGBA', (w, h), (9, 22, 37, 255))
    d = ImageDraw.Draw(bg)
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(13 + (6 - 13) * t)
        g = int(36 + (18 - 36) * t)
        b = int(64 + (34 - 64) * t)
        d.line([(0, y), (w, y)], fill=(r, g, b, 255))
    glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([w - 560, -260, w - 20, 280], fill=(255, 210, 63, 24))
    gd.ellipse([w - 340, -100, w - 140, 100], fill=(255, 230, 140, 52))
    if glow_center:
        cx, cy = glow_center
        gd.ellipse([cx - 460, cy - 460, cx + 460, cy + 460], fill=(255, 200, 80, 32))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    return Image.alpha_composite(bg, glow)


def fit_font(path, text, max_size, max_width, min_size=28):
    m = ImageDraw.Draw(Image.new('RGB', (10, 10)))
    size = max_size
    while size > min_size:
        f = ImageFont.truetype(path, size)
        if m.textlength(text, font=f) <= max_width:
            return f
        size -= 2
    return ImageFont.truetype(path, min_size)


def paste_phone(canvas, filename, x, y, h):
    im = Image.open(os.path.join(raw, filename)).convert('RGB')
    w = round(h * im.width / im.height)
    im = im.resize((w, h), Image.LANCZOS)
    rad = int(w * 0.105)
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([x - 16, y + 12, x + w + 16, y + h + 26], radius=rad + 16, fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(20))
    canvas.alpha_composite(sh)
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle([x - 5, y - 5, x + w + 5, y + h + 5], radius=rad + 5, fill=GOLD)
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=rad, fill=255)
    canvas.paste(im, (x, y), mask)
    return w, h


def paste_wide(canvas, filename, x, y, w, radius=22, border=5):
    im = Image.open(os.path.join(raw, filename)).convert('RGB')
    h = round(w * im.height / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([x - 12, y + 10, x + w + 12, y + h + 20], radius=radius + 12, fill=(0, 0, 0, 160))
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    canvas.alpha_composite(sh)
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle([x - border, y - border, x + w + border, y + h + border], radius=radius + border, fill=GOLD)
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=radius, fill=255)
    canvas.paste(im, (x, y), mask)
    return w, h


def paste_photo(canvas, filename, crop, x, y, w, h, radius=28, border=5):
    im = Image.open(os.path.join(raw, filename)).convert('RGB')
    if crop:
        im = im.crop(crop)
    im = ImageOps.fit(im, (w, h), Image.LANCZOS)
    sh = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([x - 12, y + 10, x + w + 12, y + h + 20], radius=radius + 12, fill=(0, 0, 0, 160))
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    canvas.alpha_composite(sh)
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle([x - border, y - border, x + w + border, y + h + border], radius=radius + border, fill=GOLD)
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=radius, fill=255)
    canvas.paste(im, (x, y), mask)
    return w, h


def make_card(filename, kicker, headline, body, chips, visual, hl_color=WHITE, hl_max=92, hl_maxw=740):
    canvas = make_bg(W, H, glow_center=(1210, 450))
    d = ImageDraw.Draw(canvas)
    hl_fonts = [fit_font(BLACK, ln, hl_max, hl_maxw, 40) for ln in headline]
    hl_h = [int(f.size * 1.1) for f in hl_fonts]
    k_h = 52
    total = k_h + 34 + sum(hl_h)
    if body:
        total += 10 + len(body) * 46 + 10
    if chips:
        total += 8 + 54
    y = max(54, (H - total) // 2 - 6)
    x = 84

    fk = ImageFont.truetype(BOLD, 25)
    kw = d.textlength(kicker, font=fk)
    d.rounded_rectangle([x, y, x + kw + 46, y + k_h], radius=26, fill=KICK_BG, outline=GOLD, width=2)
    d.text((x + 23, y + 12), kicker, font=fk, fill=GOLD)
    y += k_h + 34

    for f, hh, ln in zip(hl_fonts, hl_h, headline):
        if hl_color == GOLD:
            d.text((x, y + 7), ln, font=f, fill=BROWN)
        d.text((x, y), ln, font=f, fill=hl_color)
        y += hh

    if body:
        y += 10
        fb = ImageFont.truetype(REG, 33)
        for ln in body:
            d.text((x, y), ln, font=fb, fill=BODY)
            y += 46
        y += 10

    if chips:
        y += 8
        fc = ImageFont.truetype(BOLD, 26)
        cx = x
        for ch in chips:
            tw = d.textlength(ch, font=fc)
            cw = tw + 44
            d.rounded_rectangle([cx, y, cx + cw, y + 54], radius=27, fill=CHIP_BG, outline=GOLD, width=2)
            d.text((cx + 22, y + 13), ch, font=fc, fill=GOLD_TXT)
            cx += cw + 14

    ff = ImageFont.truetype(BOLD, 22)
    d.line([(84, 822), (W - 84, 822)], fill=LINE, width=2)
    d.text((84, 838), FOOTER, font=ff, fill=MUTED)

    if visual[0] == 'phone':
        paste_phone(canvas, visual[1], 1024, 46, 808)
    elif visual[0] == 'photo':
        paste_photo(canvas, visual[1], visual[2], 800, 136, 730, 628)
    elif visual[0] == 'wide':
        paste_wide(canvas, visual[1], 822, None, visual[2]) if False else None
        im0 = Image.open(os.path.join(raw, visual[1]))
        hh = round(visual[2] * im0.height / im0.width)
        paste_wide(canvas, visual[1], 830, (H - hh) // 2, visual[2])

    canvas.convert('RGB').save(os.path.join(promo, filename), quality=88, optimize=True)
    print('card', filename, canvas.size)


def chips_row(d, chips, x, y, size=26):
    fc = ImageFont.truetype(BOLD, size)
    cx = x
    for ch in chips:
        tw = d.textlength(ch, font=fc)
        cw = tw + 44
        d.rounded_rectangle([cx, y, cx + cw, y + 54], radius=27, fill=CHIP_BG, outline=GOLD, width=2)
        d.text((cx + 22, y + 13), ch, font=fc, fill=GOLD_TXT)
        cx += cw + 14


def make_afisha_vertical():
    w, h = 1080, 1350
    canvas = make_bg(w, h, glow_center=(850, 820))
    d = ImageDraw.Draw(canvas)
    x = 64
    fk = ImageFont.truetype(BOLD, 24)
    kicker = 'ДОЛГОЖДАННАЯ АРКАДА · ВЫПУСК 5'
    kw = d.textlength(kicker, font=fk)
    d.rounded_rectangle([x, 54, x + kw + 44, 104], radius=25, fill=KICK_BG, outline=GOLD, width=2)
    d.text((x + 22, 64), kicker, font=fk, fill=GOLD)

    title_f = fit_font(BLACK, 'КУКУРУЗНИК', 150, w - 128, 60)
    d.text((x, 128 + 9), 'КУКУРУЗНИК', font=title_f, fill=BROWN)
    d.text((x, 128), 'КУКУРУЗНИК', font=title_f, fill=GOLD)
    ty = 128 + int(title_f.size * 1.08)

    fs = ImageFont.truetype(BOLD, 36)
    d.text((x, ty + 14), 'Санёк летит в BeerMug', font=fs, fill=(217, 241, 255, 255))
    d.text((x, ty + 60), 'на пивном кукурузнике «Пиволёт»', font=fs, fill=(217, 241, 255, 255))

    fl = ImageFont.truetype(BOLD, 28)
    by = 500
    lines = [
        '• Одна рука — один палец',
        '• Просветы то сверху, то снизу,',
        '  то посередине — каждый раз новые',
        '• Пиво +10, чипсы +7, орешки +5',
        '• Медали от бронзы до платины',
        '• Чем дальше — тем быстрее и теснее',
        '• Твой рекорд ждёт в BeerMug',
    ]
    for ln in lines:
        d.text((x, by), ln, font=fl, fill=BODY)
        by += 50

    paste_phone(canvas, 'raw-flight-items.png', 668, 470, 730)

    ff = ImageFont.truetype(BOLD, 23)
    d.line([(64, 1252), (w - 64, 1252)], fill=LINE, width=2)
    d.text((64, 1268), FOOTER, font=ff, fill=MUTED)
    canvas.convert('RGB').save(os.path.join(promo, 'afisha-kukuruznik-1080x1350.png'), optimize=True)
    print('afisha vertical', canvas.size)


def make_afisha_wide():
    w, h = 1920, 1080
    canvas = make_bg(w, h, glow_center=(1580, 540))
    d = ImageDraw.Draw(canvas)
    x = 96
    fk = ImageFont.truetype(BOLD, 28)
    kicker = 'ДОЛГОЖДАННАЯ АРКАДА · ВЫПУСК 5'
    kw = d.textlength(kicker, font=fk)
    d.rounded_rectangle([x, 78, x + kw + 48, 134], radius=28, fill=KICK_BG, outline=GOLD, width=2)
    d.text((x + 24, 89), kicker, font=fk, fill=GOLD)

    title_f = fit_font(BLACK, 'КУКУРУЗНИК', 170, 940, 70)
    d.text((x, 162 + 10), 'КУКУРУЗНИК', font=title_f, fill=BROWN)
    d.text((x, 162), 'КУКУРУЗНИК', font=title_f, fill=GOLD)
    ty = 162 + int(title_f.size * 1.1)

    fs = ImageFont.truetype(BOLD, 40)
    d.text((x, ty + 16), 'Санёк летит в BeerMug', font=fs, fill=(217, 241, 255, 255))
    d.text((x, ty + 70), 'на пивном кукурузнике «Пиволёт»', font=fs, fill=(217, 241, 255, 255))

    chips_row(d, ['Пиво +10', 'Чипсы +7', 'Орешки +5'], x, ty + 162, size=28)
    chips_row(d, ['Просветы каждый раз новые', 'Четыре медали', 'Одна рука — один палец'], x, ty + 236, size=26)

    fb = ImageFont.truetype(REG, 30)
    d.text((x, ty + 320), 'Одна рука, один палец: держишь экран — вверх, отпустил — вниз.', font=fb, fill=BODY)
    d.text((x, ty + 362), 'Лети к BeerMug, собирай призы и бей свой рекорд!', font=fb, fill=BODY)

    paste_phone(canvas, 'raw-start-phone.png', 1372, 58, 964)

    ff = ImageFont.truetype(BOLD, 24)
    d.line([(96, 992), (w - 96, 992)], fill=LINE, width=2)
    d.text((96, 1008), FOOTER, font=ff, fill=MUTED)
    canvas.convert('RGB').save(os.path.join(promo, 'afisha-kukuruznik-1920x1080.png'), optimize=True)
    print('afisha wide', canvas.size)


if __name__ == '__main__':
    make_card('01-sanek-letit-v-beermug.jpg', 'ДОЛГОЖДАННАЯ АРКАДА · СЕРИЯ ПРО САНЬКА', ['КУКУРУЗНИК'],
              ['Пятница. BeerMug уже рядом.', 'Санёк жмёт на газ «Пиволёта» —', 'уворачивайся, собирай, лети!'],
              ['Пиво +10', 'Чипсы +7', 'Орешки +5'], ('phone', 'raw-start-phone.png'), hl_color=GOLD, hl_max=100)
    make_card('02-pivolet.jpg', 'ЗНАКОМЬСЯ', ['ПИВОЛЁТ'],
              ['Пивной кукурузник Санька —', 'быстрый, дерзкий и с характером'],
              ['Летит в BeerMug'], ('photo', 'raw-flight-phone.png', (10, 460, 650, 1010)), hl_color=GOLD)
    make_card('03-prizy.jpg', 'ДОБЫЧА В ПРОСВЕТАХ', ['ПИВО +10', 'ЧИПСЫ +7', 'ОРЕШКИ +5'],
              ['Собирай всё, что успеваешь:', 'каждый приз — шаг к медали'],
              ['+1 за каждую колонну'], ('phone', 'raw-flight-items.png'))
    make_card('04-variativnye-kolony.jpg', 'ТРАССА НЕ ПОВТОРЯЕТСЯ', ['ТО СВЕРХУ,', 'ТО СНИЗУ,', 'ТО ПОСЕРЕДИНЕ'],
              ['Просветы и расстояние между', 'колоннами каждый раз новые —', 'скучать не придётся'],
              ['Верх · середина · низ'], ('phone', 'raw-flight-gaps.png'))
    make_card('05-odna-ruka.jpg', 'ОДНО ДВИЖЕНИЕ', ['ОДНА РУКА —', 'ОДИН ПАЛЕЦ'],
              ['Держишь экран — взлетаешь,', 'отпустил — ныряешь вниз. Всё!'],
              ['На ПК — Пробел или ↑'], ('phone', 'raw-flight-phone.png'))
    make_card('06-medali.jpg', 'ТВОЯ НАГРАДА', ['БРОНЗА · СЕРЕБРО', 'ЗОЛОТО · ПЛАТИНА'],
              ['25 · 60 · 110 · 180 очков —', 'от первой медали до легенды неба'],
              ['Платина — 180+'], ('phone', 'raw-over-medal.png'))
    make_card('07-pauza.jpg', 'ПЕРЕВЕДИ ДУХ', ['ПАУЗА', 'В ОДИН ТАП'],
              ['Кнопка «II» — и можно выдохнуть,', 'когда колонны совсем рядом'],
              ['Продолжить полёт'], ('phone', 'raw-pause.png'))
    make_card('08-rekord.jpg', 'ТВОЙ РЕКОРД', ['РЕКОРД', 'ОСТАЁТСЯ С ТОБОЙ'],
              ['Лучший полёт и число вылетов', 'сохраняются на устройстве'],
              ['Побей свой рекорд'], ('phone', 'raw-over-phone.png'))
    make_card('09-i-na-pk.jpg', 'ДОМА И В ДОРОГЕ', ['ИГРАЕТСЯ', 'И НА ПК'],
              ['На телефоне — весь экран,', 'на компьютере — лента по центру'],
              ['Телефон и компьютер'], ('wide', 'raw-desktop.png', 680))
    make_card('10-vertikalno.jpg', 'ТЕЛЕФОН В РУКЕ', ['ТОЛЬКО', 'ВЕРТИКАЛЬНО'],
              ['Поверни телефон вертикально —', 'игра сама подскажет'],
              ['Погнали в небо'], ('wide', 'raw-rotate.png', 680), hl_maxw=660)
    make_afisha_vertical()
    make_afisha_wide()
