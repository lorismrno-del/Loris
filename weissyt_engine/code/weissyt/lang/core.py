import sys, os, math, json, re, io
sys.path.insert(0,"/home/claude/weissyt")
from style2 import *
from PIL import Image, ImageFilter, ImageDraw, ImageOps, ImageChops
import numpy as np

VW,VH=1920,1080; SS=1.3; W,H=int(VW*SS),int(VH*SS); FPS=50
LIB="/home/claude/weissyt/lib"
BASE=os.environ.get("WBASE","/home/claude/weissyt/lang"); BEL=os.environ.get("WBEL","/home/claude/weissyt/belege")
TM=json.load(open(f"{BASE}/timing.json"))
WD=TM["woerter"]; SAT=TM["saetze"]
MK=json.load(open(f"{BEL}/marker.json"))
def clean(w): return re.sub(r"[^\wäöüÄÖÜß0-9]","",w).lower()
def TT(si,token,nth=0,end=False):
    k=0
    for w in WD:
        if w["satz"]==si and clean(w["w"])==token.lower():
            if k==nth: return w["e"] if end else w["s"]
            k+=1
    raise KeyError((si,token))
def SS0(si): return SAT[si]["s"]
def SE(si): return SAT[si]["e"]
def SW(si,a=0,b=None):
    ws=[w for w in WD if w["satz"]==si][a:b]
    return [(w["w"],w["s"]) for w in ws]
S=lambda v:int(round(v*SS))

# ---------------- Raster Helfer ----------------
_st={}; _bg={}; _img={}
def stk(folder,name,flip=False,href=1000):
    k=(folder,name,flip)
    if k not in _st:
        im=Image.open(f"{LIB}/{folder}/{name}.png").convert("RGBA")
        h=S(href); im=im.resize((int(im.width*h/im.height),h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(3,60,3))
        if flip: im=ImageOps.mirror(im)
        _st[k]=sticker(im,outline=max(6,int(h*0.013)),shadow=max(8,int(h*0.018)))
    return _st[k]
FIG_ZONE=[None]
FACE_LEFT={"zeigt_auf_zuschauer","em_bestimmt","em_dua_dankbar","kopf_in_hand_gewitterwolke","em_verzweifelt"}
def put_st(cv,folder,name,cx,bottom,h,T,start,dur=.5,slide=0,float_amp=6,rot=0.0,anchor="bottom",cy=None,flip=False,op_mul=1.0,zone=True):
    p=(T-start)/dur
    if p<=0: return
    e=eb(p,1.6) if p<1 else 1.0
    if name in FACE_LEFT: flip=not flip
    if name.startswith("gk_"): h=max(h,880); bottom=max(bottom,1020)
    base=stk(folder,name,flip)
    if zone and folder=="posen" and FIG_ZONE[0]:
        z0,z1=FIG_ZONE[0]; wmax=z1-z0
        wnat=base.width/base.height*h
        if wnat>wmax: h=h*wmax/wnat; wnat=wmax
        cx=min(max(cx,z0+wnat/2),z1-wnat/2)
    hh=max(2,int(S(h)*(0.82+0.18*e)*base.height/S(1000))); ww=max(2,int(base.width*hh/base.height))
    im=base.resize((ww,hh),Image.LANCZOS)
    if abs(rot)>0.01: im=im.rotate(rot,resample=Image.BICUBIC,expand=True); ww,hh=im.size
    op=(eo(p*1.6) if p<1 else 1.0)*op_mul
    if op<1: im=im.copy(); im.putalpha(im.split()[3].point(lambda v:int(v*op)))
    fl=math.sin(T*1.3+cx*0.01)*float_amp
    xf=(cx+(1-e)*slide)*SS-ww/2
    yf=((bottom+fl)*SS-hh) if anchor=="bottom" else (((cy or 0)+fl)*SS-hh/2)
    x=math.floor(xf); y=math.floor(yf); fx=xf-x; fy=yf-y
    if fx>0.02 or fy>0.02:
        # Subpixel Verschiebung (sonst ruckelt langsame Bewegung in 1 px Stufen)
        im=im.convert("RGBa").transform((ww+2,hh+2),Image.AFFINE,(1,0,-fx,0,1,-fy),resample=Image.BICUBIC).convert("RGBA")
    if x<0 or y<0 or x+im.width>cv.width or y+im.height>cv.height:
        cx0,cy0=max(0,-x),max(0,-y); im=im.crop((cx0,cy0,min(im.width,cv.width-x),min(im.height,cv.height-y))); x+=cx0; y+=cy0
        if im.width<=0 or im.height<=0: return
    cv.alpha_composite(im,(x,y))
NO_PHOTO=[True]   # alte Fotos sind zu schlecht, bis neue Hintergruende da sind: weiss
def bg_full(cv,name,t,d,dark=0.30,zoom=(1.0,1.08),pan=(-25,25)):
    if NO_PHOTO[0]: return
    if name not in _bg:
        im=Image.open(f"{LIB}/szenen/{name}.jpg").convert("RGB")
        _bg[name]=im.resize((int(W*1.12),int(H*1.12)),Image.LANCZOS)
    big=_bg[name]; p=eio(cl(t/max(d,0.01))); z=zoom[0]+(zoom[1]-zoom[0])*p
    cw,ch=int(big.width/1.12/z),int(big.height/1.12/z)
    cx=big.width/2+S(pan[0]+(pan[1]-pan[0])*p); cy=big.height/2
    im=big.crop((int(cx-cw/2),int(cy-ch/2),int(cx+cw/2),int(cy+ch/2))).resize((W,H),Image.LANCZOS).convert("RGBA")
    if dark>0: im.alpha_composite(Image.new("RGBA",(W,H),(10,12,20,int(255*dark))))
    cv.alpha_composite(im)

URLS={"k_5_48":"quranenc.com/de/browse/german_bubenheim/5/48","k_4_157":"quranenc.com/de/browse/german_bubenheim/4/157","k_37_102":"quranenc.com/de/browse/german_bubenheim/37/102","k_20_90":"quranenc.com/de/browse/german_bubenheim/20/90","k_2_102":"quranenc.com/de/browse/german_bubenheim/2/102","b_gen_22":"bibelkommentare.de/bibel/luther1912/1-mose/22","b_ex_32":"bibelkommentare.de/bibel/luther1912/2-mose/32","b_1kg_11":"bibelkommentare.de/bibel/luther1912/1-koenige/11","gregor":"newadvent.org/fathers/2905.htm","koran_4_171":"quranenc.com/de/browse/german_bubenheim/4/171",
      "koran_112":"quranenc.com/de/browse/german_bubenheim/112"}
def url_for(name):
    for k,v in URLS.items():
        if name.startswith(k): return v
    return ""
_card={}
def beleg_card(cv,x,y,w,h,url,T,start):
    """Screenshot Karte: weisses Blatt mit Schatten, Adressleiste oben mit der Quelle"""
    p=cl((T-start)/0.45)
    if p<=0: return
    bar=46; pad=22
    key=(int(w),int(h),url)
    if key not in _card:
        cw,ch=S(w+2*pad),S(h+2*pad+bar); m=S(40)
        im=Image.new("RGBA",(cw+2*m,ch+2*m),(0,0,0,0)); d=ImageDraw.Draw(im)
        d.rounded_rectangle([m+S(4),m+S(10),m+cw+S(4),m+ch+S(10)],S(18),fill=(0,0,0,70))
        im=im.filter(ImageFilter.GaussianBlur(S(16))); d=ImageDraw.Draw(im)
        d.rounded_rectangle([m,m,m+cw,m+ch],S(18),fill=(255,255,255,255),outline=(214,218,224,255),width=S(2))
        d.rounded_rectangle([m,m,m+cw,m+S(bar)],S(18),fill=(241,243,245,255))
        d.rectangle([m,m+S(bar-18),m+cw,m+S(bar)],fill=(241,243,245,255))
        d.line([m,m+S(bar),m+cw,m+S(bar)],fill=(214,218,224,255),width=S(2))
        for i,col in enumerate([(237,106,94),(245,191,79),(98,197,84)]):
            cx=m+S(26+i*24); cy=m+S(bar/2); r=S(7); d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=col)
        ux=m+S(110); d.rounded_rectangle([ux,m+S(9),m+cw-S(20),m+S(bar-9)],S(14),fill=(255,255,255,255))
        f=ImageFont.truetype(FONTS["sans"],S(20)); d.text((ux+S(18),m+S(bar/2)),"🔒 "[:0]+url,font=f,fill=(90,96,104,255),anchor="lm")
        _card[key]=(im,m)
    im,m=_card[key]
    if p<1: im=im.copy(); im.putalpha(im.split()[3].point(lambda v:int(v*eo(p))))
    cv.alpha_composite(im,(S(x-pad)-m,S(y-pad-bar+(1-eo(p))*30)-m))
def beleg_layer(cv,name,x,y,w,T,start,hls,trim_icon=False,card=True):
    """Screenshot nur als Text: Weiss transparent, Leuchtstift hinter Text, hls=[(linienindex,start,dauer)]"""
    if name not in _img:
        im=Image.open(f"{BEL}/{name}.png").convert("RGB")
        a=np.array(im).astype(np.int16)
        if trim_icon:  # Warn Icon der Seite rechts neben dem Text entfernen
            L=MK[name]["linien"]
            if L:
                x1=L[-1][2]+6; a[L[-1][1]-4:L[-1][3]+8, x1:]=255
        al=np.clip((255-a.min(2))*1.8,0,255).astype(np.uint8)
        _img[name]=Image.fromarray(np.dstack([a.astype(np.uint8),al]),"RGBA")
    src=_img[name]
    p=cl((T-start)/0.45)
    if p<=0: return None
    k=S(w)/src.width
    if card:
        y+=72  # Platz fuer Adressleiste, damit Labels darueber frei bleiben
        beleg_card(cv,x,y,w,src.height*k/SS,url_for(name),T,start)
    X0,Y0=S(x),S(y+(1-eo(p))*30)
    lay=Image.new("RGBA",(W,H),(0,0,0,0)); dr=ImageDraw.Draw(lay)
    L=MK[name]["linien"]
    for li,st,du in hls:
        q=eio(cl((T-st)/du))
        if q>0 and li<len(L):
            x0,y0,x1,y1=L[li]
            a0=X0+(x0-6)*k; b0=Y0+y0*k; a1=X0+(x1+6)*k; b1=Y0+y1*k
            dr.rectangle([a0,b0,a0+(a1-a0)*q,b1],fill=(255,214,60,int(235*eo(p))))
    cv.alpha_composite(lay)
    im=src.resize((S(w),int(src.height*k)),Image.LANCZOS)
    if p<1: im=im.copy(); im.putalpha(im.split()[3].point(lambda v:int(v*eo(p))))
    cv.alpha_composite(im,(X0,Y0))
    return (x,y,w,src.height*k/SS)

# ---------------- Vektor Helfer ----------------
def txt(s,x,y,size,kind="sans",fill=INK,anchor="start",op=1.0,extra=""):
    fam=FAM.get(kind,kind)
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{fam}" font-size="{size}" fill="{fill}" '
            f'text-anchor="{anchor}" opacity="{op:.3f}" {extra}>{esc(s)}</text>')
def fade(inner,T,start,dur=.35):
    p=cl((T-start)/dur); return "" if p<=0 else f'<g opacity="{eo(p):.3f}">{inner}</g>'
def tword(text,x,y,size,T,start,kind="sans",fill=INK,anchor="start"):
    p=cl((T-start)/0.3)
    if p<=0: return ""
    e=eb(p,1.4); return txt(text,x,y+(1-e)*size*0.4,size,kind,fill,anchor,op=eo(p*1.4))
MAXW=[None]
def tline(tokens,x,y,size,T,kind="sans",fill=INK,hl=None,hlcol=None,anchor="start",maxw=None):
    hl=hl or []; hlcol=hlcol or RED
    mw=maxw or (MAXW[0] if anchor=="start" else 1720)
    ws=[w for w,_ in tokens]; widths=[tw(w,kind,size) for w in ws]; gap=tw(" ",kind,size)*1.05
    total=sum(widths)+gap*(len(ws)-1)
    if mw and total>mw:
        size=int(size*mw/total); widths=[tw(w,kind,size) for w in ws]; gap=tw(" ",kind,size)*1.05; total=sum(widths)+gap*(len(ws)-1)
    cx=x if anchor=="start" else (x-total/2 if anchor=="middle" else x-total)
    out=""; pos=[]
    for i,(w,st) in enumerate(tokens):
        pos.append((cx,widths[i]))
        out+=tword(w,cx,y,size,T,st,kind,hlcol if i in hl else fill)
        cx+=widths[i]+gap
    return out,pos,total
def span(pos,i,j,kind,size):
    x=pos[i][0]; return x, pos[j][0]+pos[j][1]-x
def glow(cx,cy,r,op,col="#F4C55A",gid="g"):
    return (f'<defs><radialGradient id="{gid}{int(cx)}{int(cy)}"><stop offset="0" stop-color="{col}" stop-opacity="{op:.3f}"/>'
            f'<stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient></defs>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#{gid}{int(cx)}{int(cy)})"/>')
CUR_CV=[None]
def _obj(name,cx,cy,h,T,start,**kw):
    put_st(CUR_CV[0],"objekte",name,cx,0,h,T,start,anchor="center",cy=cy,zone=False,**kw)
def orb(cx,cy,r,T,start,col=None,label=None,lcol=INK):
    if T<start: return ""
    _obj("obj_lichtkugel",cx,cy,r*2.6,T,start,float_amp=3)
    return fade(txt(label,cx,cy+r+70,40,"head",lcol,"middle"),T,start+0.15) if label else ""
_MEN=["obj_mann_jung","obj_mann_mittel","obj_mann_alt"]
def person(cx,cy,s,T,start,label=None,col=None,idx=0):
    if T<start: return ""
    _obj(_MEN[idx%3],cx,cy-20*s,330*s,T,start,float_amp=2)
    return fade(txt(label,cx,cy+175*s,30,"head",INK,"middle"),T,start+0.15) if label else ""
def apple(cx,cy,s,T,start):
    if T<start: return ""
    _obj("obj_apfel",cx,cy,160*s,T,start,float_amp=3); return ""
def hand_num(n,x,y,size,T,start,col=None):
    if col in (None,RED):
        if T<start: return ""
        _obj(f"obj_ziffer_{n}",x,y-size*0.35,size*1.25,T,start,float_amp=2); return ""
    return tword(str(n),x,y,size,T,start,"marker",col,"middle")
def cross_x(cx,cy,r,T,start,col=None,w=10):
    if T<start: return ""
    _obj("obj_rotes_x",cx,cy,r*2.2,T,start,float_amp=0); return ""
def stroke_(d,T,start,dur,length,w=9,color=None):
    p=cl((T-start)/dur)
    if p<=0: return ""
    return (f'<path d="{d}" stroke="{color or RED}" stroke-width="{w}" fill="none" stroke-linecap="round" '
            f'stroke-dasharray="{length:.0f}" stroke-dashoffset="{length*(1-eio(p)):.1f}"/>')

# ---------------- Untertitel ----------------
def build_chunks():
    chunks=[]; cur=[]
    for k,tk in enumerate(WD):
        cur.append(tk)
        nxt=WD[k+1] if k+1<len(WD) else None
        if tk["w"].endswith((",",".",":","?")) and len(cur)>=2 or len(cur)>=7 or nxt is None or nxt["satz"]!=tk["satz"]:
            chunks.append(cur); cur=[]
    return chunks
CHUNKS=build_chunks()
def subtitle(T,theme="light"):
    ch=None
    for c in CHUNKS:
        if c[0]["s"]-0.05<=T<c[-1]["e"]+0.25: ch=c; break
    if ch is None: return ""
    size=40; y=1030
    parts=[(tk["w"],tw(tk["w"],"sub",size),tk) for tk in ch]
    gap=tw(" ","sub",size)*1.1; total=sum(p[1] for p in parts)+gap*(len(parts)-1)
    x=VW/2-total/2; out=""
    base="#FFFFFF" if theme=="dark" else INK; act=YEL if theme=="dark" else RED
    sc,so,sw=("#000000",0.45,7) if theme=="dark" else ("#FFFFFF",1.0,10)
    for w,wd,tk in parts:
        if T>=tk["s"]-0.04:
            col=act if tk["s"]-0.02<=T<tk["e"] else base
            a=f'x="{x:.1f}" y="{y}" font-family="PopSub" font-size="{size}"'
            out+=f'<text {a} fill="none" stroke="{sc}" stroke-opacity="{so}" stroke-width="{sw}" stroke-linejoin="round">{esc(w)}</text>'
            out+=f'<text {a} fill="{col}">{esc(w)}</text>'
        x+=wd+gap
    return out

# ---- keine Handkritzeleien mehr: gleicher dicker Balken wie beim Durchstreichen ----
def underline_bar(x0,x1,y,T,start,dur=0.3,wid=12,color=RED):
    p=cl((T-start)/dur)
    if p<=0: return ""
    return (f'<path d="M{x0:.1f},{y+4:.1f} L{x0+(x1-x0)*eio(p):.1f},{y-4:.1f}" stroke="{color}" '
            f'stroke-width="{wid}" stroke-linecap="round"/>')
def scribble_circle(cx,cy,rx,ry,t,start,dur=0.6,w=7,color=RED,seed=2):
    return underline_bar(cx-rx+22,cx+rx-22,cy+ry*0.72,t,start,wid=max(10,ry*0.2),color=color)
def marker_arrow(x1,y1,x2,y2,t,start,dur=0.4,bend=60,w=7,color=RED):
    if t<start: return ""
    L=abs(x2-x1); _obj("obj_pfeil_rechts",(x1+x2)/2,(y1+y2)/2+10,L*0.24,t,start,float_amp=0); return ""
