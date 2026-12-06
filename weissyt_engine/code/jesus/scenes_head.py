from core import *
import core
MARK=MK
core.URLS.update({"joh10_30":"bibelkommentare.de/bibel/luther1912/johannes/10","joh10_31":"bibelkommentare.de/bibel/luther1912/johannes/10","joh10_34":"bibelkommentare.de/bibel/luther1912/johannes/10","ps82":"bibelkommentare.de/bibel/luther1912/psalm/82","joh17":"bibelkommentare.de/bibel/luther1912/johannes/17","kor9":"bibelkommentare.de/bibel/luther1912/1-korinther/9","kor3":"bibelkommentare.de/bibel/luther1912/1-korinther/3"})
T_=[0]; RIGHT=[None]
def lay(side):
    MAXW[0]=1040
    RIGHT[0]=(120 if side=="L" else 760)+1060
    if side=="L":
        FIG_ZONE[0]=(1250,1890); return dict(TX=120, FX=1570, TC=640, fl=True)
    FIG_ZONE[0]=(30,670); return dict(TX=760, FX=350, TC=1280, fl=False)
def s(si): return SS0(si)
def e_(si): return SE(si)
def k(si,tok,nth=0):
    try: return TT(si,tok,nth)
    except KeyError: return SS0(si)
def HL(name,pi,st,du):
    ls=MARK[name]["phr"][pi]; n=len(ls); return [(l,st+du*j/n,du/n) for j,l in enumerate(ls)]
def fig(cv,L,name,start,h=760,side="L"):
    put_st(cv,"posen",name,L["FX"],1010,h,T_[0],start-0.2,slide=160 if side=="L" else -160,flip=L["fl"])
def obj(cv,name,cx,cy,h,start,**kw): put_st(cv,"objekte",name,cx,0,h,T_[0],start,anchor="center",cy=cy,zone=False,**kw)
def sym(cv,name,cx,cy,h,start,**kw): put_st(cv,"symbole",name,cx,0,h,T_[0],start,anchor="center",cy=cy,zone=False,**kw)
def lab(text,x,y,size,start,fill=RED,anchor="start"): return label_box(text,x,y,size,T_[0],start,anchor=anchor,fill=fill)
_AR={}
def ar_img(text,size,col=(17,20,23)):
    key=(text,size,col)
    if key not in _AR:
        f=ImageFont.truetype("/root/.fonts/Amiri.ttf",S(size),layout_engine=ImageFont.Layout.RAQM)
        d=ImageDraw.Draw(Image.new("RGBA",(10,10)))
        bb=d.textbbox((0,0),text,font=f,direction="rtl",language="ar")
        im=Image.new("RGBA",(bb[2]-bb[0]+S(20),bb[3]-bb[1]+S(30)),(0,0,0,0))
        ImageDraw.Draw(im).text((S(10)-bb[0],S(10)-bb[1]),text,font=f,fill=col+(255,),direction="rtl",language="ar")
        _AR[key]=im
    return _AR[key]
def ar(cv,text,x,y,size,start,anchor="start",col=(17,20,23)):
    p=cl((T_[0]-start)/0.35)
    if p<=0: return ""
    im=ar_img(text,size,col)
    if p<1: im=im.copy(); im.putalpha(im.split()[3].point(lambda v:int(v*eo(p))))
    X=S(x)-(im.width if anchor=="end" else (im.width//2 if anchor=="middle" else 0))
    cv.alpha_composite(im,(X,S(y)-im.height//2))
    return ""
def words_at(text,x,y,size,start,kind="head",fill=INK,anchor="start",step=0.09,maxw=None):
    ws=text.split(); toks=[]
    for i,w in enumerate(ws): toks.append(("  " if w=="ﷺ" else w,start+i*step))
    if maxw is None and anchor=="start" and RIGHT[0]: maxw=RIGHT[0]-x
    out,pos,_=tline(toks,x,y,size,T_[0],kind,fill,anchor=anchor,maxw=maxw)
    col=(214,40,40) if fill==RED else (17,20,23)
    for i,w in enumerate(ws):
        if w=="ﷺ" and T_[0]>=start+i*step:
            px,pw=pos[i]; ar(CUR_CV[0],"ﷺ",px+pw/2,y-size*0.3,size*1.05,start+i*step,"middle",col)
    return out
def check(cv,x,y,h,start): obj(cv,"obj_gruener_haken",x,y,h,start,float_amp=1)
def cross(cv,x,y,h,start): obj(cv,"obj_rotes_x",x,y,h,start,float_amp=1)

