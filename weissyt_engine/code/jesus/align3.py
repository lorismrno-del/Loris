import json,re
from align import speech_segs, sentences
def align(f,text,offset):
    segs,sil,dur=speech_segs(f,-40,0.12)
    sents=sentences(text)
    Ls=[sum(len(w)+1 for w in s) for s in sents]
    G=[(segs[i][1],segs[i+1][0]) for i in range(len(segs)-1)]
    t0=segs[0][0]; tE=segs[-1][1]
    speech=lambda a,b: sum(max(0,min(e,b)-max(s,a)) for s,e in segs)
    rate=speech(t0,tE)/sum(Ls)
    n=len(sents); m=len(G); INF=1e18
    def cc(k,a,b):
        exp=Ls[k]*rate; d=speech(a,b)
        return ((d-exp)/max(0.5,exp*0.25))**2
    def gapbonus(j): return min(1.2,G[j][1]-G[j][0])*3
    # dp[k][j]: sentences 0..k-1 done, boundary after sentence k-1 at gap j
    dp=[[INF]*m for _ in range(n)]; bp=[[-1]*m for _ in range(n)]
    for j in range(m): dp[1][j]=cc(0,t0,G[j][0])-gapbonus(j)
    for k in range(2,n):
        for j in range(m):
            best=INF;arg=-1
            for i in range(j):
                v=dp[k-1][i]
                if v>=INF: continue
                c=v+cc(k-1,G[i][1],G[j][0])
                if c<best: best=c;arg=i
            if arg>=0: dp[k][j]=best-gapbonus(j); bp[k][j]=arg
    best=INF;arg=-1
    for j in range(m):
        if dp[n-1][j]<INF:
            c=dp[n-1][j]+cc(n-1,G[j][1],tE)
            if c<best: best=c;arg=j
    bj=[0]*n; bj[n-1]=arg
    for k in range(n-1,1,-1): bj[k-1]=bp[k][bj[k]]
    st=[t0]+[G[bj[k]][1] for k in range(1,n)]; en=[G[bj[k]][0] for k in range(1,n)]+[tE]
    words=[]
    for si,s in enumerate(sents):
        a,b=st[si],en[si]
        inner=[g for g in G if a<g[0] and g[1]<b]
        # chunks inside sentence
        chunks=[];cur=[]
        for w in s:
            cur.append(w)
            if re.search(r'[,:;]["“”]?$',w): chunks.append(cur);cur=[]
        if cur: chunks.append(cur)
        Lc=[sum(len(w)+1 for w in c) for c in chunks]; tot=sum(Lc)
        tspeech=speech(a,b)
        def at(frac):
            target=frac*tspeech;acc=0
            for s0,e0 in segs:
                s1,e1=max(s0,a),min(e0,b)
                if e1<=s1: continue
                if acc+(e1-s1)>=target: return s1+(target-acc)
                acc+=e1-s1
            return b
        cum=0; bounds=[a]
        for k in range(1,len(chunks)):
            cum+=Lc[k-1]; t=at(cum/tot)
            g=min(inner,key=lambda g:min(abs(t-g[0]),abs(t-g[1])),default=None)
            if g and min(abs(t-g[0]),abs(t-g[1]))<0.7 and g[1]>bounds[-1]: bounds.append(g[1]); 
            else: bounds.append(max(t,bounds[-1]+0.1))
        bounds.append(b)
        for k,c in enumerate(chunks):
            ca,cb=bounds[k],bounds[k+1]
            g=[x for x in inner if abs(x[1]-cb)<0.01]
            if g: cb=g[0][0]
            cl=[len(w)+1 for w in c]; tl=sum(cl); x=ca
            for w,l in zip(c,cl):
                d=(cb-ca)*l/tl; words.append({"w":w,"s":round(x+offset,3),"e":round(x+d*0.95+offset,3),"satz":si}); x+=d
    return words,n,dur
if __name__=="__main__":
    t=open("spoken.txt").read(); i=t.find("Dass auch Erwachsene")
    w1,n1,d1=align("teil1.mp3",t[:i],0.0)
    w2,n2,d2=align("teil2.mp3",t[i:],d1+0.6)
    for w in w2: w["satz"]+=n1
    W=w1+w2; sat=[]
    for si in range(n1+n2):
        ws=[w for w in W if w["satz"]==si]; sat.append({"s":ws[0]["s"],"e":ws[-1]["e"],"t":" ".join(x["w"] for x in ws)})
    json.dump({"dauer":d1+0.6+d2,"woerter":W,"saetze":sat},open("timing.json","w"),ensure_ascii=False,indent=0)
    for i,s in enumerate(sat): print(i,round(s["s"],2),round(s["e"],2),round((s["e"]-s["s"])/max(1,len(s["t"])),3),s["t"][:45])
