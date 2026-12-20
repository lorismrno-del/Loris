# Vertikale Reel Engine: Szenen werden neu angeordnet (Stapeln/Zoomen), Ken Burns, Karaoke Untertitel
import sys, os, math
import json as _j
CFG=_j.load(open(os.environ["RCFG"]))
P=CFG["p"]
os.environ.update(WBASE=f"/home/claude/{P}",WBEL=f"/home/claude/{P}/belege",WSCENES=CFG["mod"],NOSUB="1")
sys.path.insert(0,"/home/claude/weissyt/lang"); sys.path.insert(0,f"/home/claude/{P}")
import render as R
from render import *
import numpy as np
SC=R.SC
RW,RH=1080,1920; CARD=4.8
_T=_j.load(open(f"/home/claude/{P}/timing.json"))["saetze"]
SEGS=[(_T[a]["s"]-0.25,_T[b]["e"]+0.35) for a,b in CFG["segs"]]
DUR=[b-a for a,b in SEGS]; MAIN=sum(DUR)
# Safe Zone Instagram/TikTok: Seiten ca. 60 px werden auf dem Handy abgeschnitten, rechts unten liegen die Icons, unten Name und Text
CX=505
ZX0,ZY0,ZW,ZH=105,360,800,960   # Bildzone x 105..905
CAPY=1430
def raw_scene(i,T):
    s,e,fn,side=SC.SCN[i]
    cv=Image.new("RGBA",(W,H),(0,0,0,0))
    MAXW[0]=1180 if side=="C" else 1040
    FIG_ZONE[0]=None; CUR_CV[0]=cv
    g,theme=fn(cv,T,T-s,e-s,side)
    cv.alpha_composite(svg_layer(g,W,H,VW,VH))
    return cv
LAY={}
def runs(prof,mingap):
    idx=np.where(prof)[0]
    if len(idx)==0: return []
    out=[[idx[0],idx[0]]]
    for x in idx[1:]:
        if x-out[-1][1]>mingap: out.append([x,x])
        else: out[-1][1]=x
    return out
def bbox(m,x0,x1):
    sub=m[:,x0:x1+1]; r=np.where(sub.any(1))[0]; c=np.where(sub.any(0))[0]
    return (x0+c[0],r[0],x0+c[-1],r[-1])
def layout(i,segend):
    if i in LAY: return LAY[i]
    import scipy.ndimage as ndi
    s,e,_,_=SC.SCN[i]; Tr=min(e,segend)-0.12
    a=np.asarray(raw_scene(i,Tr))[:,:,3]>25
    if not a.any(): a=np.asarray(raw_scene(i,e-0.12))[:,:,3]>25
    if not a.any():
        LAY[i]=("zoom",[(0,0,W-1,H-1)],min(ZW/W,ZH/H)); return LAY[i]
    full=bbox(a,0,W-1); pad=24
    bw=full[2]-full[0]+2*pad; bh=full[3]-full[1]+2*pad
    sz=min(ZW/bw,ZH/bh,1.0)
    best=("zoom",[full],sz)
    lab,nl=ndi.label(ndi.binary_dilation(a,iterations=18))
    comps=[]
    for k,sl in enumerate(ndi.find_objects(lab)):
        ys,xs=sl; m=(lab[sl]==k+1)&a[sl]
        if m.sum()<400: continue
        comps.append([xs.start,ys.start,xs.stop-1,ys.stop-1])
    fw=full[2]-full[0]
    tops=[c for c in comps if len(comps)>2 and all(c[3]<d[1] for d in comps if d is not c)]
    core=[c for c in comps if (c[2]-c[0])<0.62*fw and c not in tops]
    if len(core)>=2:
        iv=sorted((c[0],c[2]) for c in core); merged=[list(iv[0])]
        for x0,x1 in iv[1:]:
            if x0<=merged[-1][1]: merged[-1][1]=max(merged[-1][1],x1)
            else: merged.append([x0,x1])
        if len(merged)>=2:
            gaps=[(merged[k+1][0]-merged[k][1],k) for k in range(len(merged)-1)]
            g,k=max(gaps); gx0,gx1=merged[k][1],merged[k+1][0]
            span=[c for c in comps if c[0]<gx1 and c[2]>gx0]
            left=[c for c in comps if c[2]<=gx0+1]; right=[c for c in comps if c[0]>=gx1-1]
            ok=g>8 and left and right
            if ok and span:
                ymin=min(c[1] for c in left+right)
                ok=all(c[3]<ymin+10 for c in span)
            if ok:
                U=lambda cs:(min(c[0] for c in cs),min(c[1] for c in cs),max(c[2] for c in cs),max(c[3] for c in cs))
                blocks=([U(span)] if span else [])+[U(left),U(right)]
                wmax=max(b[2]-b[0]+2*pad for b in blocks); hsum=sum(b[3]-b[1]+2*pad for b in blocks)
                ss=min(ZW/wmax,(ZH-40*(len(blocks)-1))/hsum,1.0)
                if ss>sz*1.2: best=("stack",blocks,ss)
    LAY[i]=best; return best
def place(out,cv,lay,k,dy,alpha):
    mode,blocks,sc=lay; pad=24
    sc2=sc*k
    hs=[(b[3]-b[1]+2*pad)*sc2 for b in blocks]
    tot=sum(hs)+40*k*(len(blocks)-1)
    y=ZY0+ZH/2-tot/2+dy
    for b,hh in zip(blocks,hs):
        crop=cv.crop((b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad))
        ww=int(crop.width*sc2); h2=int(crop.height*sc2)
        im=crop.resize((max(1,ww),max(1,h2)),Image.LANCZOS)
        if alpha<1:
            al=im.getchannel("A").point(lambda v:int(v*alpha)); im.putalpha(al)
        out.alpha_composite(im,(int(CX-ww/2),int(y)))
        y+=hh+40*k
# Hintergrund: warmes Weiss mit langsam drehendem Stern
def star(cx,cy,r,rot):
    pts=[]
    for j in range(16):
        rr=r if j%2==0 else r*0.72; a=rot+j*math.pi/8
        pts.append(f"{cx+rr*math.cos(a):.1f},{cy+rr*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="none" stroke="#C9A24A" stroke-width="3" opacity="0.10"/>'
def bg(t):
    g=f'<rect width="{RW}" height="{RH}" fill="#FFFFFF"/>'
    g+=star(RW/2,ZY0+ZH/2,620,t*0.05)+star(RW/2,ZY0+ZH/2,470,-t*0.07)
    return svg_layer(g,RW,RH,RW,RH)
def header(t):
    p=cl(t/0.45); e=eb(p,1.7) if p<1 else 1
    f1=min(1,800/max(1,tw(CFG["h1"],"head",70))); f2=min(1,800/max(1,tw(CFG["h2"],"head",84)))
    s1=70*f1*(0.85+0.15*e); s2=84*f2*(0.85+0.15*e)
    return txt(CFG["h1"],RW/2,185,s1,"head",INK,anchor="middle")+txt(CFG["h2"],RW/2,285,s2,"head",RED,anchor="middle")
def caption(T,lo,hi):
    ch=None
    for c in CHUNKS:
        if c[0]["s"]-0.05<=T<c[-1]["e"]+0.25 and c[0]["s"]>=lo-0.3 and c[-1]["e"]<=hi+0.3: ch=c; break
    if ch is None: return ""
    size=68; lines=[[]]; maxw=760
    for tk in ch:
        cand=" ".join(x["w"] for x in lines[-1]+[tk])
        if tw(cand,"head",size)>maxw and lines[-1]: lines.append([tk])
        else: lines[-1].append(tk)
    out=""; y0=CAPY
    for li,ln in enumerate(lines):
        gap=tw(" ","head",size)*1.45; wds=[tw(t["w"],"head",size) for t in ln]
        x=CX-(sum(wds)+gap*(len(ln)-1))/2; y=y0+li*size*1.28
        for t,wd in zip(ln,wds):
            if T>=t["s"]-0.04:
                act=t["s"]-0.02<=T<t["e"]
                a=f'x="{x:.1f}" y="{y:.1f}" font-family="PopHead" font-size="{size}"'
                if act:
                    pp=cl((T-t["s"]+0.02)/0.12); sc=1+0.10*(1-abs(1-2*min(pp,1)))
                    out+=f'<rect x="{x-9:.1f}" y="{y-size*0.86:.1f}" width="{wd+18:.1f}" height="{size*1.12:.1f}" rx="18" fill="{RED}" transform="rotate(-2 {x+wd/2:.1f} {y-size*0.3:.1f})"/>'
                    out+=f'<text {a} fill="#FFFFFF">{esc(t["w"])}</text>'
                else:
                    out+=f'<text {a} fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linejoin="round">{esc(t["w"])}</text><text {a} fill="{INK}">{esc(t["w"])}</text>'
            x+=wd+gap
    return out
def endcard(t):
    cv=Image.new("RGBA",(int(RW*1.3),int(RH*1.3)),(255,255,255,255))
    S0=lambda v:int(v*1.3)
    base=stk(CFG["ec_dir"],CFG["ec_img"],False)
    p=cl(t/0.5); e=eb(p,1.6) if p<1 else 1
    ww=S0(CFG["ec_w"]*(0.85+0.15*e)); hh=int(base.height*ww/base.width); im=base.resize((ww,hh),Image.LANCZOS)
    cv.alpha_composite(im,(S0(CX)-ww//2,S0(1580)-hh))
    g=fade(txt(CFG["e1"],RW/2,270,52,"head",INK,anchor="middle")+txt(CFG["e2"],RW/2,340,52,"head",INK,anchor="middle"),t,0.1)
    g+=fade(txt("DIE GANZE ANTWORT",RW/2,480,70,"head",RED,anchor="middle"),t,0.45)
    g+=fade(txt("IM VOLLEN VIDEO",RW/2,565,70,"head",RED,anchor="middle"),t,0.6)
    g+=label_box("Volles Video auf YouTube",RW/2,700,50,t,0.9,anchor="middle")
    g+=fade(txt("@EinfachDawah",RW/2,800,42,"sans",GREY,anchor="middle"),t,1.1)
    cv.alpha_composite(svg_layer(g,cv.width,cv.height,RW,RH))
    return cv.convert("RGB").resize((RW,RH),Image.LANCZOS)
def tmap(t):
    for (a,b),dd in zip(SEGS,DUR):
        if t<dd: return a+t,a,b
        t-=dd
    return None,None,None
def scene_at(T):
    for i,(s,e,_,_) in enumerate(SC.SCN):
        if s<=T<e: return i
    return len(SC.SCN)-1
TRN=0.32
def rframe(n):
    t=n/FPS
    if t>=MAIN:
        ec=endcard(t-MAIN)
        if t-MAIN<0.25: ec=Image.blend(rframe_main(MAIN-0.01),ec,eo((t-MAIN)/0.25))
        return ec
    return rframe_main(t)
def rframe_main(t):
    T,lo,hi=tmap(t)
    out=bg(t).copy()
    if t<1.0:
        Ts=max(T,SEGS[0][0]+0.21); i=scene_at(Ts); s,e,_,_=SC.SCN[i]
        p=cl((Ts-s)/(e-s)); kb=1.0+0.055*eio(p)
        place(out,raw_scene(i,Ts),layout(i,hi),kb*(0.97+0.03*eo(cl(t/0.5))),0,eo(cl(0.5+t/0.35)))
        g=header(t)+caption(T,lo,hi)
        out.alpha_composite(svg_layer(g,RW,RH,RW,RH))
        return out.convert("RGB")
    i=scene_at(T); s,e,_,_=SC.SCN[i]
    s_eff=max(s,lo); e_eff=min(e,hi)
    p=cl((T-s_eff)/max(e_eff-s_eff,0.01)); kb=1.0+0.055*eio(p)
    q=cl((T-s_eff)/TRN)
    if q<1 and T-s_eff<TRN:
        # Ausgehende Szene
        j=scene_at(s_eff-0.01) if s_eff>lo+0.01 else None
        if j is not None and j!=i:
            sj,ej,_,_=SC.SCN[j]
            cvj=raw_scene(j,min(ej,hi)-0.02)
            place(out,cvj,layout(j,hi),1.055+0.04*eo(q),-90*eo(q),1-eo(q))
        cvi=raw_scene(i,T)
        place(out,cvi,layout(i,hi),kb*(0.94+0.06*eb(q,1.5)),110*(1-eo(q)),eo(q))
    else:
        place(out,raw_scene(i,T),layout(i,hi),kb,0,1)
    g=header(t)
    g+=caption(T,lo,hi)
    out.alpha_composite(svg_layer(g,RW,RH,RW,RH))
    cb=[sum(DUR[:k+1]) for k in range(len(DUR)-1)]
    dd=min([abs(t-c) for c in cb] or [9])
    if dd<0.12:
        fl=1-dd/0.12
        out=Image.blend(out,Image.new("RGBA",(RW,RH),(255,255,255,255)),0.85*fl)
    return out.convert("RGB")
def work(a):
    lo,hi,od=a
    for n in range(lo,hi):
        if os.path.exists(f"{od}/r_{n:05d}.jpg"): continue
        rframe(n).save(f"{od}/r_{n:05d}.jpg",quality=94)
    return hi-lo
if __name__=="__main__":
    from multiprocessing import Pool
    od=f"/home/claude/{P}/rframes"; os.makedirs(od,exist_ok=True)
    if sys.argv[1]=="test":
        ts=[float(x) for x in sys.argv[2:]] or [1,6,12,16,22,30,40,44.3,47,52,58,64,72,80,84,88]
        for tt in ts: rframe(int(tt*FPS)).save(f"/tmp/rv_{P}_{tt}.png")
        sys.exit()
    lo,hi=int(sys.argv[1]),int(sys.argv[2])
    ch=[(lo+k*(hi-lo)//8,lo+(k+1)*(hi-lo)//8,od) for k in range(8)]
    with Pool(2) as p:
        for r in p.imap_unordered(work,ch): pass
    print("ok",lo,hi)
