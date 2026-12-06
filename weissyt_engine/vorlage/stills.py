import os,sys
os.environ.update(WBASE="/home/claude/islamisches_dilemma",WBEL="/home/claude/islamisches_dilemma/belege",WSCENES="scenes_dil",NOSUB="1")
sys.path.insert(0,"/home/claude/weissyt/lang"); sys.path.insert(0,"/home/claude/islamisches_dilemma")
import render as R
from PIL import Image, ImageDraw
SC=R.SC
sel=[int(a) for a in sys.argv[1:]] if len(sys.argv)>1 else range(len(SC.SCN))
os.makedirs("chk",exist_ok=True); ims=[]
for i in sel:
    s,e,fn,_=SC.SCN[i]; T=s+(e-s)*0.85
    im=R.frame(T).resize((640,360)); d=ImageDraw.Draw(im); d.text((6,4),f"{i} {fn.__name__} {T:.1f}",fill=(255,0,0)); ims.append(im)
for p in range(0,len(ims),12):
    sh=Image.new("RGB",(640*3,360*4),"white")
    for j,im in enumerate(ims[p:p+12]): sh.paste(im,((j%3)*640,(j//3)*360))
    sh.save(f"chk/sheet_{p//12:02d}.jpg",quality=80)
print("ok",len(ims), "END",SC.END)
