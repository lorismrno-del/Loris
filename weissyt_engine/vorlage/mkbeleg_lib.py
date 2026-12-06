import json
from PIL import Image, ImageDraw, ImageFont
import arabic_reshaper
from bidi.algorithm import get_display
SER="/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"; AMI="/root/.fonts/Amiri.ttf"
W=1300; PAD=24
def wrap(words,font,maxw,d):
    lines=[[]]; 
    for w in words:
        cand=" ".join(lines[-1]+[w])
        if d.textlength(cand,font=font)>maxw and lines[-1]: lines.append([w])
        else: lines[-1].append(w)
    return lines
def make(name,german,phrases,arabic=None,size=40,rfont=None,lang="ar"):
    f=ImageFont.truetype(SER,size); fa=ImageFont.truetype(rfont or AMI,int(size*1.05),layout_engine=ImageFont.Layout.RAQM)
    tmp=ImageDraw.Draw(Image.new("RGB",(10,10)))
    lh=int(size*1.5); y=PAD; ops=[]
    if arabic:
        aw=arabic.split()
        lines_a=[[]]
        for w in aw:
            c=" ".join(lines_a[-1]+[w])
            if tmp.textlength(c,font=fa,direction="rtl",language=lang)>W-2*PAD and lines_a[-1]: lines_a.append([w])
            else: lines_a[-1].append(w)
        for ln in lines_a:
            t=" ".join(ln)
            ops.append(("a",W-PAD-tmp.textlength(t,font=fa,direction="rtl",language=lang),y,t)); y+=int(size*1.9)
        y+=int(size*0.4)
    words=german.split(); lines=wrap(words,f,W-2*PAD,tmp)
    # char offsets per word
    pos=[]; ci=0
    for w in words:
        i=german.index(w,ci); pos.append((i,i+len(w))); ci=i+len(w)
    wb=[]; k=0
    for ln in lines:
        x=PAD
        for w in ln:
            wd=tmp.textlength(w,font=ImageFont.truetype(AMI,int(size*1.1))) if "ﷺ" in w else tmp.textlength(w,font=f); wb.append((x,y,x+wd,y+lh,pos[k])); ops.append(("g",x,y,w)); x+=wd+tmp.textlength(" ",font=f); k+=1
        y+=lh
    Hh=y+PAD
    im=Image.new("RGB",(W,Hh),"white"); d=ImageDraw.Draw(im)
    for kind,x,yy,t in ops:
        if kind=="a": d.text((x,yy),t,font=fa,fill=(20,20,20),direction="rtl",language=lang)
        elif "ﷺ" in t: d.text((x,yy-int(size*0.25)),t,font=ImageFont.truetype(AMI,int(size*1.1)),fill=(26,26,26))
        else: d.text((x,yy+int(size*0.18)),t,font=f,fill=(26,26,26))
    linien=[]; phr=[]
    for ph in phrases:
        n0=len(linien)
        s=german.index(ph); e=s+len(ph)
        rows={}
        for x0,y0,x1,y1,(a,b) in wb:
            if a<e and b>s: rows.setdefault(y0,[]).append((x0,y0,x1,y1))
        for yy in sorted(rows):
            r=rows[yy]; linien.append([int(min(q[0] for q in r)),int(yy+size*0.12),int(max(q[2] for q in r)),int(yy+lh-size*0.12)])
        phr.append(list(range(n0,len(linien))))
    im.save(f"belege/{name}.png"); return linien,phr
