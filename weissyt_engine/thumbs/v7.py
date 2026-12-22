from PIL import Image, ImageOps
from v3 import fit, text as _text, label as _label, save, YEL
from v4 import person, vignette, W
from v5 import burst, split

WHITE = (255, 255, 255)
FLIP = False

def T(im, xy, txt, f, col, **k):
    x, y = xy
    if FLIP:
        b = f.getbbox(txt); x = W - x - (b[2] - b[0]) - b[0]
    _text(im, (x, y), txt, f, col, **k)

def L(im, cx, cy, txt, **k):
    _label(im, W - cx if FLIP else cx, cy, txt, **k)

def BG(im):
    return ImageOps.mirror(im) if FLIP else im

def P(im, cut, h, x, y, rim):
    person(im, cut, h, x, y, rim=rim, flip=FLIP)

def sonne():
    im = BG(split((200, 25, 30))); im = vignette(im, 0.45)
    P(im, "sonne_cut.png", 1130, 690, 40, (255, 255, 255))
    T(im, (50, 430), "SONNE", fit("SONNE", 900, 250), WHITE)
    T(im, (50, 645), "UNTER DEM", fit("UNTER DEM", 1000, 210), WHITE)
    T(im, (50, 800), "THRON?!", fit("THRON?!", 1120, 280), YEL)
    L(im, 1555, 930, "WISSENSCHAFTLICH\nFALSCH?!", size=64, angle=-3)
    save(im, "f_sonne")

def tage():
    im = BG(burst(1500, 330, (20, 60, 150), (10, 30, 90), glow=(80, 160, 255))); im = vignette(im, 0.45)
    P(im, "tage_cut.png", 1130, 860, 50, (160, 210, 255))
    T(im, (45, 120), "2+4+2", fit("2+4+2", 800, 290), WHITE)
    T(im, (45, 400), "= 8?!", fit("= 8?!", 780, 320), YEL)
    T(im, (45, 790), "ODER 6?", fit("ODER 6?", 840, 210), WHITE)
    L(im, 1500, 975, "WIDERSPRUCH?!", size=92, angle=3 if FLIP else -3)
    save(im, "f_tage")

def mushaf():
    im = BG(burst(1450, 330, (10, 110, 80), (5, 60, 45), glow=(90, 230, 170))); im = vignette(im, 0.45)
    P(im, "mushaf_cut.png", 1110, 880, 40, (170, 255, 210))
    T(im, (45, 170), "UTHMANS", fit("UTHMANS", 820, 200), WHITE)
    T(im, (45, 360), "KORAN", fit("KORAN", 820, 260), WHITE)
    T(im, (45, 600), "VERLOREN?!", fit("VERLOREN?!", 860, 260), YEL)
    L(im, 1480, 960, "ORIGINAL WEG?!", size=92, angle=-3)
    save(im, "f_mushaf")

def volk():
    im = BG(split((225, 95, 15), edge_x=950)); im = vignette(im, 0.45)
    P(im, "volk_cut.png", 1000, 760, 110, (255, 255, 255))
    T(im, (45, 70), "VOR DER", fit("VOR DER", 820, 150), WHITE)
    T(im, (45, 230), "OFFENBARUNG", fit("OFFENBARUNG", 840, 170), WHITE)
    T(im, (45, 450), "GÖTZEN", fit("GÖTZEN", 840, 260), YEL)
    T(im, (45, 690), "DIENER?!", fit("DIENER?!", 840, 260), YEL)
    L(im, 1450, 950, "„RELIGION\nSEINES VOLKES“", size=74, angle=3 if FLIP else -3)
    save(im, "f_volk")

if __name__ == "__main__":
    for fn, fl in [(sonne, False), (tage, True), (mushaf, False), (volk, True)]:
        FLIP = fl; fn()
    c = Image.new("RGB", (1280 * 2 + 20, 720 * 2 + 20), "white")
    for i, f in enumerate(["f_sonne", "f_tage", "f_mushaf", "f_volk"]):
        c.paste(Image.open(f + ".jpg"), ((i % 2) * 1300, (i // 2) * 740))
    c.save("v7_sheet.jpg", quality=85)
