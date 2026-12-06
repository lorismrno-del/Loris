import sys,os
os.environ["WBASE"]="/home/claude/islamisches_dilemma"; os.environ["WBEL"]="/home/claude/islamisches_dilemma/belege"; os.environ["NOSUB"]="1"
sys.path.insert(0,"/home/claude/weissyt/lang")
from core import *
V=sys.argv[1]
cv=Image.new("RGBA",(W,H),(255,255,255,255))
if V=="a":
    put_st(cv,"objekte","obj_bibel",1480,1060,560,10,0,float_amp=0,zone=False)
    put_st(cv,"symbole","trinitaet_dreieck_verboten",1700,420,340,10,0,float_amp=0,zone=False)
    g=txt("DAS",70,230,150,"head",INK)+txt("DILEMMA",70,400,170,"head",INK)+txt("DER CHRISTEN",70,560,150,"head",RED)+txt("Ihr Argument fällt auf sie zurück",70,690,60,"marker",INK)
else:
    put_st(cv,"posen","fig_schriftgelehrter",1520,1080,820,10,0,float_amp=0,zone=False)
    CUR_CV[0]=cv; og=orb(1080,700,120,10,0)
    g=txt("JESUS",70,220,150,"head",INK)+txt("BESTÄTIGT DIE",70,370,110,"head",INK)+txt("PHARISÄER?",70,520,150,"head",RED)+(og or "")
cv.alpha_composite(svg_layer(g,W,H,VW,VH))
cv.convert("RGB").resize((1280,720),Image.LANCZOS).save(f"thumb/thumb_{V}.jpg",quality=92)
print("ok")
