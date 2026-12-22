import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

FONT = "/root/.fonts/PopHead.ttf"
RED = (230, 30, 35)
YEL = (255, 212, 59)
W, H = 1920, 1080


def base(path, shift=0, grad=0.75, gw=0.62):
    im = Image.open(path).convert("RGB").resize((W, H), Image.LANCZOS)
    if shift:
        bg = Image.new("RGB", (W, H), im.getpixel((5, H // 2)))
        bg.paste(im, (shift, 0))
        # soften seam
        strip = im.crop((0, 0, 60, H)).resize((shift + 60, H))
        bg.paste(strip, (0, 0))
        im = bg
    im = ImageEnhance.Contrast(im).enhance(1.12)
    im = ImageEnhance.Color(im).enhance(1.15)
    # dark gradient from left for text
    g = Image.new("L", (W, 1))
    for x in range(W):
        f = max(0.0, 1 - x / (W * gw))
        g.putpixel((x, 0), int(255 * grad * f ** 1.3))
    g = g.resize((W, H))
    black = Image.new("RGB", (W, H), (0, 0, 0))
    return Image.composite(black, im, g)


def fit(txt, maxw, maxh):
    s = maxh
    while s > 40:
        f = ImageFont.truetype(FONT, s)
        b = f.getbbox(txt)
        if b[2] - b[0] <= maxw:
            return f
        s -= 4
    return ImageFont.truetype(FONT, s)


def text(im, xy, txt, font, fill, stroke=14, shadow=True):
    x, y = xy
    if shadow:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(sh)
        d.text((x + 10, y + 14), txt, font=font, fill=(0, 0, 0, 230), stroke_width=stroke, stroke_fill=(0, 0, 0, 230))
        sh = sh.filter(ImageFilter.GaussianBlur(14))
        im.paste(sh, (0, 0), sh)
    d = ImageDraw.Draw(im)
    d.text((x, y), txt, font=font, fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0))
    b = font.getbbox(txt)
    return b


def label(im, cx, cy, txt, size=64, angle=-4, bg=RED, fg=(255, 255, 255)):
    f = ImageFont.truetype(FONT, size)
    tmp = ImageDraw.Draw(Image.new("L", (10, 10)))
    b = tmp.multiline_textbbox((0, 0), txt, font=f, align="center", spacing=8)
    tw, th = int(b[2] - b[0]), int(b[3] - b[1])
    pad_x, pad_y = 34, 22
    lw, lh = tw + 2 * pad_x, th + 2 * pad_y
    L = Image.new("RGBA", (lw + 40, lh + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    d.rounded_rectangle((20, 20, 20 + lw, 20 + lh), 14, fill=bg + (255,), outline=(255, 255, 255, 255), width=7)
    d.multiline_text((20 + pad_x - b[0], 20 + pad_y - b[1]), txt, font=f, fill=fg, align="center", spacing=8)
    L = L.rotate(angle, expand=True, resample=Image.BICUBIC)
    sh = Image.new("RGBA", L.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 200), (0, 0), L.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(12))
    x, y = cx - L.width // 2, cy - L.height // 2
    im.paste(sh, (x + 8, y + 12), sh)
    im.paste(L, (x, y), L)


def save(im, name):
    im.save(f"{name}_1920.jpg", quality=93)
    im.resize((1280, 720), Image.LANCZOS).save(f"{name}.jpg", quality=92)


def sonne():
    im = base("sonne_raw2.jpg", grad=0.7, gw=0.55)
    f1 = fit("SONNE", 820, 270)
    f2 = fit("UNTER DEM", 1000, 230)
    f3 = fit("THRON?!", 1120, 290)
    text(im, (55, 330), "SONNE", f1, (255, 255, 255))
    text(im, (55, 560), "UNTER DEM", f2, (255, 255, 255))
    text(im, (55, 720), "THRON?!", f3, YEL)
    label(im, 1440, 92, "WISSENSCHAFTLICH FALSCH?!", size=52, angle=3)
    save(im, "sonne_v3")


def tage():
    im = base("tage_raw.jpg", shift=170, grad=0.6, gw=0.5)
    f1 = fit("2+4+2", 860, 300)
    f2 = fit("= 8?!", 900, 330)
    text(im, (50, 200), "2+4+2", f1, (255, 255, 255))
    text(im, (50, 490), "= 8?!", f2, YEL)
    f0 = fit("6 ODER 8 TAGE?", 860, 120)
    text(im, (55, 870), "6 ODER 8 TAGE?", f0, (255, 255, 255), stroke=10)
    label(im, 1520, 90, "WIDERSPRUCH?!", size=72, angle=-3)
    save(im, "tage_v3")


if __name__ == "__main__":
    for n in sys.argv[1:]:
        globals()[n]()
