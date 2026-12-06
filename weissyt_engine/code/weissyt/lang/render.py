import os
import sys, os
sys.path.insert(0,"/home/claude/weissyt/lang")
from core import *
import importlib
sys.path.insert(0,BASE)
SC=importlib.import_module(os.environ.get("WSCENES","scenes"))
TR=0.42
def render_scene(i,T):
    s,e,fn,side=SC.SCN[i]
    cv=Image.new("RGBA",(W,H),(255,255,255,255))
    MAXW[0]=1180 if side=="C" else 1040
    FIG_ZONE[0]=None; CUR_CV[0]=cv
    g,theme=fn(cv,T,T-s,e-s,side)
    if theme=="dark" and NO_PHOTO[0]:
        g=g.replace("#FFFFFF","#TMPW").replace("#111417","#FFFFFF").replace("#TMPW","#111417")
        g=g.replace("#E6E9EE",GREY).replace(YEL,RED); theme="light"
    if theme!="none" and not os.environ.get("NOSUB"): g+=subtitle(T,theme)
    cv.alpha_composite(svg_layer(g,W,H,VW,VH))
    p=cl((T-s)/max(e-s,0.01)); z=1.0 if i in getattr(SC,'NOZOOM',()) else 1.0+0.035*eio(p)
    # Zoom mit Kommazahlen (Affine), damit er nicht in Pixelstufen ruckelt
    dirx=1 if i%2==0 else -1
    px=(W*z-W)*(0.5+0.35*(p-0.5)*dirx); py=(H*z-H)*0.5
    import cv2 as _cv2
    arr=np.asarray(cv.convert("RGB"))
    M=np.array([[z,0,-px],[0,z,-py]],dtype=np.float64)
    out=_cv2.warpAffine(arr,M,(W,H),flags=_cv2.INTER_CUBIC,borderMode=_cv2.BORDER_REPLICATE)
    return Image.fromarray(out).convert("RGBA")
def frame(T):
    cur=[i for i,(s,e,_,_) in enumerate(SC.SCN) if s-TR/2<=T<e+TR/2]
    if not cur: cur=[len(SC.SCN)-1]
    if len(cur)==1 or T<TR/2:
        im=render_scene(cur[0],T)
    else:
        a,b=cur[0],cur[1]; edge=SC.SCN[b][0]
        if b in getattr(SC,'HARDCUT',()):
            out=render_scene(a if T<edge else b,T).convert("RGB").resize((VW,VH),Image.LANCZOS)
            return out
        pr=eio(cl((T-(edge-TR/2))/TR))
        A_=render_scene(a,T); B_=render_scene(b,T)
        im=Image.new("RGBA",(W,H),(255,255,255,255))
        im.alpha_composite(A_,(-int(W*pr*0.35),0))
        x=int(W*(1-pr))
        bar=Image.new("RGBA",(S(40),H),(0,0,0,70)).filter(ImageFilter.GaussianBlur(S(14)))
        im.alpha_composite(bar,(max(0,x-S(30)),0)); im.alpha_composite(B_,(x,0))
    out=im.convert("RGB").resize((VW,VH),Image.LANCZOS)
    if T<0.2: out=Image.blend(Image.new("RGB",(VW,VH),"white"),out,eo(T/0.2))
    return out
def work(args):
    lo,hi,outdir=args
    for i in range(lo,hi):
        fp=f"{outdir}/f_{i:05d}.png"
        frame(i/FPS).save(fp,compress_level=1)
    return hi-lo
if __name__=="__main__":
    import time
    from multiprocessing import Pool
    out=f"{BASE}/frames"; os.makedirs(out,exist_ok=True)
    lo=int(sys.argv[1]) if len(sys.argv)>1 else 0
    hi=int(sys.argv[2]) if len(sys.argv)>2 else int(SC.END*FPS)
    n=hi-lo; t0=time.time()
    chunks=[(lo+k*n//8, lo+(k+1)*n//8, out) for k in range(8)]
    with Pool(2) as p:
        for r in p.imap_unordered(work,chunks): print("chunk",r,round(time.time()-t0,1),flush=True)
    print("fertig",lo,hi,round(time.time()-t0,1))
