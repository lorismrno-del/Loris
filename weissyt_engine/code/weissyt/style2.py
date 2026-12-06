import math, io, random
import numpy as np, cv2, cairosvg
from PIL import Image, ImageFilter, ImageFont

RED="#D62828"; INK="#111417"; YEL="#FFD43B"; GREY="#6B7076"
FONTS={"head":"/root/.fonts/PopHead.ttf","marker":"/root/.fonts/PopEmph.ttf",
       "hand":"/root/.fonts/PopEmph.ttf","sans":"/root/.fonts/PopBody.ttf","sub":"/root/.fonts/PopSub.ttf"}
FAM={"head":"PopHead","marker":"PopEmph","hand":"PopEmph","sans":"PopBody","sub":"PopSub"}
_fc={}
def font(kind,size):
    k=(kind,int(size))
    if k not in _fc: _fc[k]=ImageFont.truetype(FONTS[kind],int(size))
    return _fc[k]
def tw(s,kind,size): return font(kind,size).getlength(s)

def cl(v,a=0.,b=1.): return max(a,min(b,v))
def eo(t,p=3): return 1-(1-cl(t))**p
def eio(t):
    t=cl(t); return 4*t*t*t if t<.5 else 1-(-2*t+2)**3/2
def eb(t,k=1.9):
    t=cl(t); c3=k+1; return 1+c3*(t-1)**3+k*(t-1)**2
def esc(s): return s.replace("&","&amp;").replace("<","&lt;")

# ---------------- Raster: Sticker und Fotokarte ----------------
def sticker(img, outline=10, shadow=14):
    """Freisteller mit weissem Rand und weichem Schatten, wie ein Aufkleber."""
    a=np.array(img.split()[3])
    pad=outline+shadow*2
    A=np.pad(a,pad); rgb=np.pad(np.array(img.convert("RGB")),((pad,pad),(pad,pad),(0,0)),constant_values=255)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*outline+1,2*outline+1))
    dil=cv2.dilate((A>40).astype(np.uint8)*255,k)
    dil=cv2.GaussianBlur(dil,(3,3),0)
    sh=cv2.GaussianBlur(dil,(0,0),shadow*0.6)
    H,W=A.shape
    out=np.zeros((H,W,4),np.uint8)
    # Schatten leicht nach unten versetzt
    M=np.float32([[1,0,0],[0,1,shadow*0.45]])
    sh=cv2.warpAffine(sh,M,(W,H))
    out[...,:3]=0; out[...,3]=(sh*0.22).astype(np.uint8)
    base=Image.fromarray(out,"RGBA")
    white=np.zeros((H,W,4),np.uint8); white[...,:3]=255; white[...,3]=dil
    base.alpha_composite(Image.fromarray(white,"RGBA"))
    fig=np.dstack([rgb,A])
    base.alpha_composite(Image.fromarray(fig,"RGBA"))
    return base

def photo_card(img, w, border=14, shadow=22):
    """Foto mit weissem Rahmen und Schatten."""
    h=int(img.height*w/img.width)
    ph=img.convert("RGB").resize((w,h),Image.LANCZOS)
    cw,ch=w+2*border, h+2*border
    pad=shadow*2
    card=Image.new("RGBA",(cw+2*pad,ch+2*pad),(0,0,0,0))
    m=Image.new("L",(cw+2*pad,ch+2*pad),0)
    m.paste(255,(pad,pad+int(shadow*0.4),pad+cw,pad+ch+int(shadow*0.4)))
    m=m.filter(ImageFilter.GaussianBlur(shadow*0.55))
    sh=Image.new("RGBA",card.size,(0,0,0,0)); sh.putalpha(m.point(lambda v:int(v*0.30)))
    card.alpha_composite(sh)
    fr=Image.new("RGBA",(cw,ch),(255,255,255,255)); fr.paste(ph,(border,border))
    card.alpha_composite(fr,(pad,pad))
    return card

# ---------------- Vektor: neue Zeichen ----------------
def label_box(text, x, y, size, t, start, anchor="start", fill="#111417", fg="#FFFFFF", bar=RED):
    """Schwarzes Label mit weisser Schrift und rotem Balken drunter."""
    p=cl((t-start)/0.45)
    if p<=0: return ""
    w=tw(text,"head",size); padx=size*0.45; pady=size*0.30
    bw=w+2*padx; bh=size*1.05+2*pady
    x0 = x if anchor=="start" else x-bw/2
    e=eb(p); sx=0.6+0.4*e
    cx=x0+bw/2; cy=y-bh/2
    g=(f'<g transform="translate({cx:.1f},{cy:.1f}) scale({sx:.3f}) rotate({(1-e)*-6:.2f}) translate({-cx:.1f},{-cy:.1f})" opacity="{eo(p*1.6):.3f}">'
       f'<rect x="{x0:.1f}" y="{y-bh:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{size*0.16:.1f}" fill="{fill}"/>'
       f'<text x="{x0+padx:.1f}" y="{y-pady-size*0.18:.1f}" font-family="PopHead" font-size="{size}" fill="{fg}">{esc(text)}</text>')
    bp=cl((t-start-0.25)/0.35)
    if bp>0:
        g+=f'<rect x="{x0+bw*0.06:.1f}" y="{y+size*0.10:.1f}" width="{bw*0.88*eio(bp):.1f}" height="{size*0.16:.1f}" rx="{size*0.08:.1f}" fill="{bar}"/>'
    return g+'</g>'

def highlight(x,y,w,size,t,start,dur=0.45,color=YEL,op=0.75,seed=1):
    """Leuchtstift Wisch hinter einem Wort, zieht sich von links nach rechts."""
    p=cl((t-start)/dur)
    if p<=0: return ""
    r=random.Random(seed)
    h=size*0.62; yy=y-size*0.36
    ww=w*eio(p)
    j=[r.uniform(-4,4) for _ in range(6)]
    d=(f"M{x-8},{yy-h/2+j[0]} L{x-8+ww},{yy-h/2+j[1]} L{x-2+ww},{yy+h/2+j[2]} "
       f"L{x-12},{yy+h/2+j[3]} Z")
    return f'<path d="{d}" fill="{color}" opacity="{op}"/>'

def scribble_circle(cx,cy,rx,ry,t,start,dur=0.6,w=7,color=RED,seed=2):
    """Hand gezeichneter Kreis, eineinhalb Runden, leicht schief."""
    p=cl((t-start)/dur)
    if p<=0: return ""
    r=random.Random(seed)
    pts=[]; N=80; turns=1.35
    for i in range(int(N*eio(p))+1):
        a=-math.pi*0.65 + 2*math.pi*turns*i/N
        k=1+0.06*math.sin(i*0.35)+r.uniform(-0.01,0.01)
        sc=1+0.08*(i/N)
        pts.append((cx+rx*k*sc*math.cos(a), cy+ry*k*sc*math.sin(a)))
    if len(pts)<2: return ""
    d="M"+" L".join(f"{x:.1f},{y:.1f}" for x,y in pts)
    return f'<path d="{d}" stroke="{color}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'

def marker_arrow(x1,y1,x2,y2,t,start,dur=0.4,bend=60,w=7,color=RED):
    """Marker Pfeil mit offener Spitze aus zwei Strichen."""
    p=cl((t-start)/dur)
    if p<=0: return ""
    mx,my=(x1+x2)/2+bend*0.3,(y1+y2)/2-bend
    L=math.hypot(x2-x1,y2-y1)*1.3
    g=(f'<path d="M{x1},{y1} Q{mx},{my} {x2},{y2}" stroke="{color}" stroke-width="{w}" fill="none" '
       f'stroke-linecap="round" stroke-dasharray="{L:.0f}" stroke-dashoffset="{L*(1-eio(p)):.1f}"/>')
    hp=cl((t-start-dur*0.75)/0.18)
    if hp>0:
        a=math.atan2(y2-my,x2-mx); s=30*eo(hp)
        for da in (2.6,-2.6):
            g+=(f'<path d="M{x2},{y2} L{x2+s*math.cos(a+da):.1f},{y2+s*math.sin(a+da):.1f}" '
                f'stroke="{color}" stroke-width="{w}" stroke-linecap="round"/>')
    return g

def strike(x,y,w,size,t,start,dur=0.3,color=RED,wid=8):
    p=cl((t-start)/dur)
    if p<=0: return ""
    yy=y-size*0.33
    return (f'<path d="M{x-6},{yy+6} L{x-6+(w+12)*eio(p):.1f},{yy-6}" stroke="{color}" '
            f'stroke-width="{wid}" stroke-linecap="round"/>')

def words(line,x,y,size,t,start,kind="head",step=0.10,fill=INK,hl=None,hlfill=RED,anchor="start",rise=0.4):
    hl=hl or []
    ws=line.split(" ")
    widths=[tw(w,kind,size) for w in ws]; gap=tw(" ",kind,size)*1.05
    total=sum(widths)+gap*(len(ws)-1)
    cx=x if anchor=="start" else (x-total/2 if anchor=="middle" else x-total)
    out=""; pos=[]
    for i,w in enumerate(ws):
        pos.append((cx,widths[i]))
        st=start+i*step; p=cl((t-st)/0.32)
        if p>0:
            e=eb(p,1.4); dy=(1-e)*size*rise
            f=hlfill if i in hl else fill
            out+=(f'<text x="{cx:.1f}" y="{y+dy:.1f}" font-family="{FAM[kind]}" font-size="{size}" '
                  f'fill="{f}" opacity="{eo(p*1.4):.3f}">{esc(w)}</text>')
        cx+=widths[i]+gap
    return out,pos,total

def svg_layer(inner,W,H,VW,VH):
    s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {VW} {VH}">{inner}</svg>'
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=W,output_height=H))).convert("RGBA")
