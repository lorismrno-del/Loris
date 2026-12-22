import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from v3 import fit, text, label, save, YEL

W, H = 1920, 1080
y, x = np.mgrid[0:H, 0:W]
SERIF = "/usr/share/fonts/truetype/google-fonts/ofl/crimsontext/CrimsonText-SemiBold.ttf"
AMIRI = "/root/.fonts/ar/Amiri-Bold.ttf"
rng = np.random.default_rng(3)

# parchment
base = np.array([226, 205, 160.0])
n = rng.normal(0, 1, (H // 8, W // 8))
n = np.asarray(Image.fromarray(((n - n.min()) / (n.max() - n.min()) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)) / 255.0
img = base * (0.9 + 0.12 * n[..., None]) + rng.normal(0, 4, (H, W, 1))
d = np.sqrt(((x - 1000) / 1100) ** 2 + ((y - 640) / 700) ** 2)
img *= np.clip(1.15 - 0.55 * d, 0.35, 1.05)[..., None]
# warm light from top right
img += (np.clip(1 - np.sqrt((x - 1500) ** 2 + (y - 300) ** 2) / 900, 0, 1) ** 2)[..., None] * np.array([40, 28, 0.0])
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))

# verse
lines = ["Gott kam vom Mittag und der Heilige", "vom Gebirge Pharan. Seines Lobes", "war der Himmel voll, und seiner", "Ehre war die Erde voll."]
f = ImageFont.truetype(SERIF, 100)
lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dl = ImageDraw.Draw(lay)
x0, y0, lh = 110, 480, 140
marks = {"Lobes": (255, 196, 40, 200), "Pharan.": (255, 220, 110, 130)}
boxes = {}
for i, ln in enumerate(lines):
    yy = y0 + i * lh
    for word, col in marks.items():
        if word in ln:
            pre = ln.split(word)[0]
            a = dl.textlength(pre, font=f)
            w = dl.textlength(word, font=f)
            boxes[word] = (x0 + a, yy, w)
hl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dh = ImageDraw.Draw(hl)
for word, (bx, by, bw) in boxes.items():
    dh.rounded_rectangle((bx - 10, by + 24, bx + bw + 10, by + 118), 12, fill=marks[word])
glow = hl.filter(ImageFilter.GaussianBlur(18))
im.paste(glow, (0, 0), glow)
im.paste(hl, (0, 0), hl)
dt = ImageDraw.Draw(im)
dt.text((x0 - 62, y0 + 18), "3", font=ImageFont.truetype(SERIF, 56), fill=(170, 30, 30))
for i, ln in enumerate(lines):
    dt.text((x0, y0 + i * lh), ln, font=f, fill=(38, 26, 16))

# slight depth of field at edges
blur = im.filter(ImageFilter.GaussianBlur(3))
m = Image.fromarray((np.clip((d - 0.75) * 2.5, 0, 1) * 255).astype(np.uint8))
im = Image.composite(blur, im, m)

# top dark band for title
top = np.clip(1 - y / 430, 0, 1) ** 1.3
im = Image.fromarray((np.asarray(im) * (1 - 0.8 * top[..., None])).astype(np.uint8))

# hand
h = Image.open("hand_raw.jpg").convert("RGB")
ha = np.asarray(h).astype(int)
bg = (ha[..., 1] > 150) & (ha[..., 1] - ha[..., 0] > 60) & (ha[..., 1] - ha[..., 2] > 60)
alpha = Image.fromarray(((~bg) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
hh = ha.copy(); g = hh[..., 1]; lim = np.maximum(hh[..., 0], hh[..., 2]); hh[..., 1] = np.minimum(g, lim + 10)
hand = Image.fromarray(hh.astype(np.uint8)); hand.putalpha(alpha)
hand = hand.crop(alpha.getbbox())
s = 1050 / hand.width
hand = hand.resize((int(hand.width * s), int(hand.height * s)), Image.LANCZOS)
# fingertip = leftmost opaque point
aa = np.asarray(hand.split()[3])
cols = np.where(aa.max(0) > 128)[0]; tipx = cols[0]; tipy = int(np.mean(np.where(aa[:, tipx + 5] > 128)[0]))
bx, by, bw = boxes["Lobes"]
tx, ty = int(bx + bw + 14), int(by + 78)
px, py = tx - tipx, ty - tipy
sh = Image.new("RGBA", hand.size, (0, 0, 0, 0)); sh.putalpha(hand.split()[3].point(lambda v: int(v * 0.55)))
sh = sh.filter(ImageFilter.GaussianBlur(16))
im.paste(sh, (px + 25, py + 35), sh)
im.paste(hand, (px, py), hand)

# title
text(im, (45, 25), "STEHT ER IN", fit("STEHT ER IN", 1250, 190), (255, 255, 255))
text(im, (45, 215), "DER BIBEL?!", fit("DER BIBEL?!", 1250, 200), YEL)
label(im, 1620, 130, "HABAKUK 3:3", size=80, angle=4)

# gold note: Lob = Muhammad
fa = ImageFont.truetype(AMIRI, 190, layout_engine=ImageFont.Layout.RAQM)
note = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dn = ImageDraw.Draw(note)
dn.text((1620, 380), "محمد ﷺ", font=fa, anchor="mm", direction="rtl", language="ar", fill=(255, 205, 70, 255),
        stroke_width=5, stroke_fill=(90, 50, 0, 255))
ng = note.filter(ImageFilter.GaussianBlur(20))
im.paste(ng, (0, 0), ng); im.paste(note, (0, 0), note)
save(im, "f_bibel2")
