import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from v3 import fit, text, label, save, YEL

W, H = 1920, 1080


def radial(c1, c2, cx, cy, r):
    y, x = np.mgrid[0:H, 0:W]
    d = np.clip(np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r, 0, 1)[..., None]
    a = np.array(c1, float); b = np.array(c2, float)
    return Image.fromarray((a * (1 - d) + b * d).astype(np.uint8))


def sun(im, cx, cy, r):
    y, x = np.mgrid[0:H, 0:W]
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
    glow = np.clip(1 - (d - r) / (r * 2.2), 0, 1) ** 2.2
    glow[d < r] = 1
    core = np.clip((r - d) / 6, 0, 1)
    base = np.asarray(im).astype(float)
    gcol = np.array([255, 200, 80.0])
    out = base * (1 - glow[..., None] * 0.85) + gcol * glow[..., None] * 0.85
    inner = np.clip(1 - d / r, 0, 1)[..., None]
    scol = np.array([255, 236, 150.0]) * (1 - inner) + np.array([255, 255, 240.0]) * inner
    out = out * (1 - core[..., None]) + scol * core[..., None]
    # soft rays
    ang = np.arctan2(y - cy, x - cx)
    rays = (0.5 + 0.5 * np.cos(ang * 14)) ** 6 * np.clip(1 - (d - r) / (r * 4), 0, 1) * (d > r)
    out = out + rays[..., None] * np.array([255, 190, 70.0]) * 0.35
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def person(im, cut, height, x, y, rim=(255, 220, 140), flip=False):
    p = Image.open(cut)
    al = p.split()[3].point(lambda v: 0 if v < 40 else v)
    p.putalpha(al)
    p = p.crop(al.getbbox())
    s = height / p.height
    p = p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS)
    if flip:
        from PIL import ImageOps
        p = ImageOps.mirror(p)
        x = W - x - p.width
    P = 60
    pp = Image.new("RGBA", (p.width + 2 * P, p.height + 2 * P), (0, 0, 0, 0)); pp.paste(p, (P, P)); p = pp
    x -= P; y -= P
    a = p.split()[3]
    # rim glow
    g = a.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(16))
    glow = Image.new("RGBA", p.size, rim + (0,))
    glow.putalpha(g.point(lambda v: int(v * 0.9)))
    # drop shadow
    sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(a.point(lambda v: int(v * 0.6)))
    sh = sh.filter(ImageFilter.GaussianBlur(20))
    im.paste(sh, (x - 25, y + 20), sh)
    im.paste(glow, (x, y), glow)
    im.paste(p, (x, y), p)
    return p.size


def vignette(im, k=0.55):
    y, x = np.mgrid[0:H, 0:W]
    d = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    m = np.clip(1 - (d - 0.75) * k, 0.45, 1)[..., None]
    return Image.fromarray((np.asarray(im) * m).astype(np.uint8))


def sonne():
    im = radial((255, 150, 30), (120, 20, 5), 470, 260, 1700)
    im = sun(im, 470, 250, 165)
    im = vignette(im)
    person(im, "sonne_cut.png", 1130, 690, 40)
    f1 = fit("SONNE", 900, 250)
    f2 = fit("UNTER DEM", 1000, 210)
    f3 = fit("THRON?!", 1120, 280)
    text(im, (50, 430), "SONNE", f1, (255, 255, 255))
    text(im, (50, 645), "UNTER DEM", f2, (255, 255, 255))
    text(im, (50, 800), "THRON?!", f3, YEL)
    label(im, 1490, 995, "WISSENSCHAFTLICH FALSCH?!", size=46, angle=-3)
    save(im, "sonne_v4")


def tage():
    im = radial((40, 90, 190), (5, 10, 40), 1450, 420, 1500)
    im = vignette(im)
    person(im, "tage_cut.png", 1130, 860, 50, rim=(150, 200, 255))
    f1 = fit("2+4+2", 780, 300)
    f2 = fit("= 8?!", 760, 330)
    text(im, (45, 200), "2+4+2", f1, (255, 255, 255))
    text(im, (45, 490), "= 8?!", f2, YEL)
    f0 = fit("6 ODER 8 TAGE?", 840, 120)
    text(im, (50, 870), "6 ODER 8 TAGE?", f0, (255, 255, 255), stroke=10)
    label(im, 1560, 990, "WIDERSPRUCH?!", size=72, angle=-3)
    save(im, "tage_v4")


if __name__ == "__main__":
    for n in sys.argv[1:]:
        globals()[n]()
