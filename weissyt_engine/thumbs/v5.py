import sys
import numpy as np
from PIL import Image
from v3 import fit, text, label, save, YEL
from v4 import person, vignette, W, H

y, x = np.mgrid[0:H, 0:W]


def burst(cx, cy, c1, c2, n=22, glow=(255, 120, 60)):
    ang = np.arctan2(y - cy, x - cx)
    s = (np.sin(ang * n) > 0).astype(float)
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / 1400
    a, b = np.array(c1, float), np.array(c2, float)
    im = a * s[..., None] + b * (1 - s[..., None])
    g = np.clip(1 - d * 1.6, 0, 1)[..., None] ** 2
    im = im * (1 - g * 0.6) + np.array(glow, float) * g * 0.6
    return Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))


def split(col, edge_x=900, slope=0.35):
    base = np.zeros((H, W, 3)) + 12
    rng = np.random.default_rng(1)
    base += rng.normal(0, 5, (H, W, 1))
    ex = edge_x + (H - y) * slope
    m = (x > ex)
    d = np.sqrt((x - 1450) ** 2 + (y - 380) ** 2) / 1100
    c = np.array(col, float) * np.clip(1.15 - d, 0.35, 1)[..., None]
    base[m] = c[m]
    # thin white stripe on edge
    st = (np.abs(x - ex) < 9)
    base[st] = 255
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))


def halftone(c_bg, c_dot, cx=1450, cy=420):
    im = np.zeros((H, W, 3)) + np.array(c_bg, float)
    step = 26
    gx, gy = (x % step) - step / 2, (y % step) - step / 2
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / 1300
    r = np.clip(1 - d, 0, 1) * step * 0.55
    dot = (np.sqrt(gx ** 2 + gy ** 2) < r).astype(float)[..., None]
    im = im * (1 - dot) + np.array(c_dot, float) * dot
    g = np.clip(1 - d * 1.4, 0, 1)[..., None] ** 2
    im = im * (1 - g * 0.5) + np.array(c_dot, float) * g * 0.5
    return Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))


def sonne_text(im, key):
    f1 = fit("SONNE", 900, 250)
    f2 = fit("UNTER DEM", 1000, 210)
    f3 = fit("THRON?!", 1120, 280)
    text(im, (50, 430), "SONNE", f1, (255, 255, 255))
    text(im, (50, 645), "UNTER DEM", f2, (255, 255, 255))
    text(im, (50, 800), "THRON?!", f3, key)
    label(im, 1555, 930, "WISSENSCHAFTLICH\nFALSCH?!", size=64, angle=-3)


def sonne(var):
    if var == "a":
        im = burst(1450, 300, (150, 15, 15), (95, 5, 8), glow=(255, 110, 40)); key = YEL; rim = (255, 200, 120)
    elif var == "b":
        im = split((200, 25, 30)); key = YEL; rim = (255, 255, 255)
    else:
        im = halftone((14, 14, 22), (235, 110, 20)); key = YEL; rim = (255, 170, 80)
    im = vignette(im, 0.45)
    person(im, "sonne_cut.png", 1130, 690, 40, rim=rim)
    sonne_text(im, key)
    save(im, f"sonne_v5{var}")


def tage(var):
    if var == "a":
        im = burst(1500, 330, (20, 60, 150), (10, 30, 90), glow=(80, 160, 255)); rim = (160, 210, 255)
    elif var == "b":
        im = split((25, 80, 200), edge_x=1000); rim = (255, 255, 255)
    else:
        im = halftone((10, 12, 26), (40, 120, 240), cx=1500); rim = (150, 200, 255)
    im = vignette(im, 0.45)
    person(im, "tage_cut.png", 1130, 860, 50, rim=rim)
    f1 = fit("2+4+2", 780, 300)
    f2 = fit("= 8?!", 760, 330)
    text(im, (45, 200), "2+4+2", f1, (255, 255, 255))
    text(im, (45, 490), "= 8?!", f2, YEL)
    f0 = fit("6 ODER 8 TAGE?", 840, 120)
    text(im, (50, 870), "6 ODER 8 TAGE?", f0, (255, 255, 255), stroke=10)
    label(im, 1500, 975, "WIDERSPRUCH?!", size=92, angle=-3)
    save(im, f"tage_v5{var}")


if __name__ == "__main__":
    for v in "abc":
        sonne(v); tage(v)
    c = Image.new("RGB", (1280 * 2 + 20, 720 * 3 + 40), "white")
    for i, v in enumerate("abc"):
        c.paste(Image.open(f"sonne_v5{v}.jpg"), (0, i * 740))
        c.paste(Image.open(f"tage_v5{v}.jpg"), (1300, i * 740))
    c.save("v5_sheet.jpg", quality=85)
