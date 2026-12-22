import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
from v3 import fit, text, label, save, YEL

W, H = 1920, 1080
WHITE = (255, 255, 255)
y, x = np.mgrid[0:H, 0:W]


def load(p):
    im = Image.open(p).convert("RGB").resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.1)
    return ImageEnhance.Color(im).enhance(1.12)


def shade(im, mask, k):
    a = np.asarray(im).astype(float) * (1 - np.clip(mask, 0, 1)[..., None] * k)
    return Image.fromarray(a.astype(np.uint8))


def sulayman():
    im = load("sul_raw.jpg")
    s = W / 1344
    # keep the face area in shadow
    fx, fy = 945 * s, 265 * s
    m = np.exp(-(((x - fx) / 55) ** 2 + ((y - fy) / 75) ** 2))
    im = shade(im, m, 0.85)
    # dark bottom left for text
    g = np.clip((y - 430) / 520, 0, 1) * np.clip(1 - x / 1300, 0, 1) ** 0.8
    im = shade(im, g, 0.88)
    text(im, (45, 560), "ER STARB", fit("ER STARB", 960, 230), WHITE)
    text(im, (45, 780), "IM STEHEN?!", fit("IM STEHEN?!", 1060, 230), YEL)
    label(im, 520, 110, "DIE DSCHINN\nMERKTEN NICHTS", size=70, angle=-3)
    save(im, "f_sulayman")


def bibel():
    im = load("bibel_raw.jpg")
    g = np.clip(1 - x / 1150, 0, 1) ** 1.2
    im = shade(im, g, 0.75)
    # golden name floating in the light beam
    f = ImageFont.truetype("/root/.fonts/ar/Amiri-Bold.ttf", 230, layout_engine=ImageFont.Layout.RAQM)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    d.text((1360, 230), "محمد ﷺ", font=f, fill=(255, 200, 70, 255), anchor="mm", direction="rtl", language="ar")
    gl = glow.filter(ImageFilter.GaussianBlur(30))
    im.paste(gl, (0, 0), gl); im.paste(gl, (0, 0), gl)
    tx = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(tx)
    d.text((1360, 230), "محمد ﷺ", font=f, fill=(255, 214, 90, 255), anchor="mm", direction="rtl", language="ar",
           stroke_width=4, stroke_fill=(120, 70, 0, 255))
    im.paste(tx, (0, 0), tx)
    text(im, (45, 330), "STEHT ER", fit("STEHT ER", 760, 220), WHITE)
    text(im, (45, 560), "IN DER", fit("IN DER", 760, 200), WHITE)
    text(im, (45, 750), "BIBEL?!", fit("BIBEL?!", 760, 250), YEL)
    label(im, 1430, 965, "5. MOSE 18:18", size=96, angle=-3)
    save(im, "f_bibel")


def baqillani():
    im = load("baq_raw.jpg")
    g = np.clip(1 - x / 1100, 0, 1) ** 1.2
    im = shade(im, g, 0.6)
    text(im, (45, 230), "KOPIER", fit("KOPIER", 820, 250), WHITE)
    text(im, (45, 470), "DEN", fit("DEN", 820, 200), WHITE)
    text(im, (45, 650), "KORAN!", fit("KORAN!", 860, 270), YEL)
    label(im, 1400, 120, "SEIT 1400 JAHREN\nSCHAFFT ES KEINER", size=66, angle=3)
    save(im, "f_baqillani")


if __name__ == "__main__":
    sulayman(); bibel(); baqillani()
    c = Image.new("RGB", (1280 * 2 + 20, 720 * 2 + 20), "white")
    for i, f in enumerate(["f_sulayman", "f_bibel", "f_baqillani"]):
        c.paste(Image.open(f + ".jpg"), ((i % 2) * 1300, (i // 2) * 740))
    c.save("v8_sheet.jpg", quality=85)
