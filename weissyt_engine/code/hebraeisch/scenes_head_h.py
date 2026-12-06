import sys
sys.path.insert(0,"/home/claude/jesus")
from scenes_head import *
import scenes_head as SH
import core
import unicodedata
def get_display(t):
    cl=[]
    for c in t:
        if cl and unicodedata.category(c)=="Mn": cl[-1]+=c
        else: cl.append(c)
    return "".join(reversed(cl))
core.URLS.update({"k_2_93":"quranenc.com/de/browse/german_bubenheim/2/93","k_19_2":"quranenc.com/de/browse/german_bubenheim/19/2",
  "b_dtn5":"bibelkommentare.de/bibel/luther1912/5-mose/5","b_jes28":"bibelkommentare.de/bibel/luther1912/jesaja/28"})

# ---------------- Hebraeisch ----------------
HEF="/usr/share/fonts/truetype/freefont/FreeSerif.ttf"; HEI="/usr/share/fonts/truetype/freefont/FreeSerifItalic.ttf"
_HE={}
def he_img(text,size,col=(17,20,23)):
    key=(text,size,col)
    if key not in _HE:
        f=ImageFont.truetype(HEF,S(size),layout_engine=ImageFont.Layout.RAQM)
        vis=text; d=ImageDraw.Draw(Image.new("RGBA",(10,10)))
        bb=d.textbbox((0,0),vis,font=f,direction="rtl")
        im=Image.new("RGBA",(bb[2]-bb[0]+S(20),bb[3]-bb[1]+S(30)),(0,0,0,0))
        ImageDraw.Draw(im).text((S(10)-bb[0],S(10)-bb[1]),vis,font=f,fill=col+(255,),direction="rtl")
        _HE[key]=im
    return _HE[key]
def he(cv,text,x,y,size,start,anchor="middle",col=(17,20,23)):
    p=cl((T_[0]-start)/0.35)
    if p<=0: return ""
    im=he_img(text,size,col)
    if p<1: im=im.copy(); im.putalpha(im.split()[3].point(lambda v:int(v*eo(p))))
    X=S(x)-(im.width if anchor=="end" else (im.width//2 if anchor=="middle" else 0))
    cv.alpha_composite(im,(X,S(y+(1-eo(p))*20)-im.height//2))
    return ""
RED_=(214,40,40)

# ---------------- Interlinear Karte (wie Biblehub) ----------------
DTN=[("כָּל","kāl","alles","3605"),("אֲשֶׁר","ʾă·šer","was","834"),("יְדַבֵּר","yə·ḏab·bêr","redet","1696"),("יְהוָה","YHWH","der HERR","3068"),
     ("אֱלֹהֵינוּ","ʾĕ·lō·hê·nū","unser Gott","430"),("אֵלֶיךָ","ʾê·le·ḵā","zu dir","413"),("וְשָׁמַעְנוּ","wə·šā·maʿ·nū","und wir hören","8085"),("וְעָשִׂינוּ","wə·ʿā·śî·nū","und wir tun","6213")]
ISA=[("כִּי","kî","denn","3588"),("צַו","ṣaw","Gebot","6673"),("לָצָו","lā·ṣāw","auf Gebot","6673"),("צַו","ṣaw","Gebot","6673"),("לָצָו","lā·ṣāw","auf Gebot","6673"),
     ("קַו","qaw","Schnur","6957"),("לָקָו","lā·qāw","auf Schnur","6957"),("קַו","qaw","Schnur","6957"),("לָקָו","lā·qāw","auf Schnur","6957"),
     ("זְעֵיר","zə·ʿêr","ein wenig","2191"),("שָׁם","šām","hier","8033"),("זְעֵיר","zə·ʿêr","ein wenig","2191"),("שָׁם","šām","dort","8033")]
_IL={}
def il_build(rows,w,hs=60):
    key=(id(rows),w)
    if key in _IL: return _IL[key]
    fh=ImageFont.truetype(HEF,S(hs),layout_engine=ImageFont.Layout.RAQM)
    ft=ImageFont.truetype(HEI,S(hs*0.46)); fg=ImageFont.truetype(FONTS["sans"],S(hs*0.44)); fs=ImageFont.truetype(FONTS["sans"],S(hs*0.32))
    d=ImageDraw.Draw(Image.new("RGBA",(10,10)))
    cw=[max(d.textlength(h,font=fh,direction="rtl"),d.textlength(t,font=ft),d.textlength(g,font=fg))+S(36) for h,t,g,n in rows]
    tot=sum(cw); sc=min(1.0,S(w)/tot)
    Wd=int(tot); Hd=int(S(hs)*3.6)
    im=Image.new("RGBA",(Wd,Hd),(0,0,0,0)); dd=ImageDraw.Draw(im)
    boxes=[]; x=Wd
    for (h,t,g,n),c in zip(rows,cw):   # erstes Wort ganz rechts
        x0=x-c; cx=x0+c/2
        dd.text((cx,S(hs*0.25)),n,font=fs,fill=(150,156,164,255),anchor="mm")
        dd.text((cx,S(hs*0.80)),t,font=ft,fill=(42,110,187,255),anchor="mm")
        dd.text((cx,S(hs*1.75)),h,font=fh,fill=(17,20,23,255),anchor="mm",direction="rtl")
        dd.text((cx,S(hs*2.85)),g,font=fg,fill=(40,44,50,255),anchor="mm")
        if x0>1: dd.line([x0,S(hs*0.1),x0,Hd-S(hs*0.1)],fill=(225,228,232,255),width=S(2))
        boxes.append((x0,x)); x=x0
    if sc<1:
        im=im.resize((int(Wd*sc),int(Hd*sc)),Image.LANCZOS); boxes=[(a*sc,b*sc) for a,b in boxes]
    _IL[key]=(im,boxes); return _IL[key]
def interlin(cv,rows,url,x,y,w,T,start,hls):
    p=cl((T-start)/0.45)
    if p<=0: return
    im,boxes=il_build(rows,w)
    hh=im.height/SS; ww=im.width/SS
    xo=x+(w-ww)/2
    beleg_card(cv,x,y+72,w,hh,url,T,start)
    X0,Y0=S(xo),S(y+72+(1-eo(p))*30)
    lay=Image.new("RGBA",(W,H),(0,0,0,0)); dr=ImageDraw.Draw(lay)
    for ci,st,du in hls:
        q=eio(cl((T-st)/du))
        if q>0:
            a,b=boxes[ci]; dr.rectangle([X0+a+S(4),Y0,X0+a+S(4)+(b-a-S(8))*q,Y0+im.height],fill=(255,214,60,int(220*eo(p))))
    cv.alpha_composite(lay)
    if p<1: im=im.copy(); im.putalpha(im.split()[3].point(lambda v:int(v*eo(p))))
    cv.alpha_composite(im,(X0,Y0))

def rows_ck(cv,g,tx,y0,items,dy=120,size=56):
    for i,(a,st,ok) in enumerate(items):
        y=y0+i*dy
        (check if ok else cross)(cv,tx+50,y-18,90,st)
        g+=words_at(a,tx+120,y,size,st,"head",INK if ok else GREY)
    return g

# ---------------- Wortgenaue Markierung ----------------
import re as _re
def SWs(si): return [w for w in WD if w["satz"]==si]
def wsp(si,a,b=None):
    ws=SWs(si); b=a if b is None else b; return (ws[a]["s"],ws[b]["e"])
def sat(si): return (SAT[si]["s"],SAT[si]["e"])
def tsp(si,tok):
    for i,w in enumerate(SWs(si)):
        if clean(w["w"])==tok: return i
    raise KeyError((si,tok))
def arsp(si):
    return [(w["s"],w["e"]) for w in SWs(si) if _re.search(r"[\u0600-\u06FF]",w["w"])]
def HLs(name,pi,a,b): return HL(name,pi,a,max(0.3,b-a))
def kara(cv,words,x,y,size,start,spans,script="ar",anchor="middle"):
    """Schrift auf dem Bild, jedes Wort wird markiert, sobald es gesprochen wird (rechts nach links)."""
    p=cl((T_[0]-start)/0.35)
    if p<=0: return ""
    T=T_[0]; mk=he_img if script=="he" else ar_img
    ims=[(mk(w,size,(17,20,23)),mk(w,size,(214,40,40))) for w in words]
    gap=S(size*0.32); tot=sum(a.width for a,_ in ims)+gap*(len(ims)-1)
    X0=S(x)-(tot//2 if anchor=="middle" else (tot if anchor=="end" else 0))
    xr=X0+tot; lay=Image.new("RGBA",(W,H),(0,0,0,0)); dr=ImageDraw.Draw(lay)
    pos=[]
    for (a,b),sp in zip(ims,spans+[None]*(len(ims)-len(spans))):
        x1=xr; x0=xr-a.width; xr=x0-gap; pos.append((x0,x1,a,b,sp))
    hh=S(size*1.05)
    for x0,x1,a,b,sp in pos:
        if sp is None: continue
        q=eio(cl((T-sp[0])/max(0.15,sp[1]-sp[0])))
        if q>0:
            yc=S(y); dr.rounded_rectangle([x1-(x1-x0)*q-S(6),yc-hh//2,x1+S(6),yc+hh//2],radius=S(14),fill=(255,214,60,int(210*eo(p))))
    cv.alpha_composite(lay)
    for x0,x1,a,b,sp in pos:
        act=sp is not None and T>=sp[0]
        im=b if act else a
        if p<1: im=im.copy(); im.putalpha(im.split()[3].point(lambda v:int(v*eo(p))))
        cv.alpha_composite(im,(int(x0),S(y)-im.height//2))
    return ""
def mid(): T_[0]; RIGHT[0]=None
AR_SW="سَمِعْنَا وَعَصَيْنَا"; HE_SW="וְשָׁמַעְנוּ וְעָשִׂינוּ"

