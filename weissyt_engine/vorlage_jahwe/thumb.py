import sys,os
os.environ["WBASE"]="/home/claude/jahwe"; os.environ["WBEL"]="/home/claude/jahwe/belege"; os.environ["NOSUB"]="1"
sys.path.insert(0,"/home/claude/weissyt/lang"); sys.path.insert(0,"/home/claude/jahwe")
exec(open("/home/claude/jahwe/helpers_w.py").read())
V=sys.argv[1]
cv=Image.new("RGBA",(W,H),(255,255,255,255)); CUR_CV[0]=cv; T_[0]=10
if V=="a":
    put_st(cv,"posen","goldtafel_leer",1520,960,600,10,0,float_amp=0,zone=False)
    he(cv,"יהוה",1520,660,260,0,"middle",(110,60,5))
    g=txt("IST JAHWE",70,230,140,"head",INK)+txt("EIN NAME",70,390,140,"head",INK)+txt("ALLAHS?",70,560,170,"head",RED)+txt("Die Antwort aus Koran und Sunna",76,690,50,"marker",INK)
else:
    put_st(cv,"posen","rabbi_pssst",1500,1080,820,10,0,float_amp=0,zone=False)
    he(cv,"יהוה",560,330,260,0,"middle",(110,60,5))
    g=txt("DER NAME,",70,600,130,"head",INK)+txt("DEN KEINER",70,750,130,"head",INK)+txt("AUSSPRICHT",70,900,130,"head",RED)
cv.alpha_composite(svg_layer(g,W,H,VW,VH))
cv.convert("RGB").resize((1280,720),Image.LANCZOS).save(f"thumb/thumb_{V}.jpg",quality=92)
print("ok")
