exec(open("/home/claude/hebraeisch/scenes_head_h.py").read())

def C(T): T_[0]=T; RIGHT[0]=None
def P(cv,name,x,bottom,h,st,**kw): put_st(cv,"posen",name,x,bottom,h,T_[0],st,zone=False,float_amp=kw.pop("fa",1),**kw)
def O(cv,name,x,y,h,st,fa=4): obj(cv,name,x,y,h,st,float_amp=fa)
def W_(t,x,y,sz,st,kind="head",col=INK,anc="middle"): return words_at(t,x,y,sz,st,kind,col,anc)
def end_(si): return SAT[si]["e"]
def tail(si,d=1.8): e=end_(si); return (max(s(si),e-d),e)
def BL(cv,name,x,y,w,st,hls):
    hh=Image.open(f"{BEL}/{name}.png").height*w/1300
    y=max(y,int((1080-hh-72)/2)-10)
    beleg_layer(cv,name,x,y,w,T_[0],st,hls)
def BOOK(cv,name,x,y,w,st): beleg_layer(cv,name,x,y,w,T_[0],st,[])

def SEC(cv,n,tot,l1,l2,sub,st,sub_st,ob=None):
    st=st-1.1
    g=lab(f"PUNKT {n} VON {tot}" if tot else n,960,170,50,st,anchor="middle")
    g+=W_(l1,960,330,86,st+0.25)
    if l2: g+=W_(l2,960,440,86,st+0.45,"head",RED)
    if ob: O(cv,ob,960,650,300,st+0.5)
    if sub: g+=W_(sub,960,900,50,sub_st,"marker",INK)
    return g

