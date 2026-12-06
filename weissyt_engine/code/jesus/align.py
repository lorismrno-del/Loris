import json,re,subprocess
def speech_segs(f,noise=-38,d=0.16):
    out=subprocess.run(["ffmpeg","-hide_banner","-i",f,"-af",f"silencedetect=noise={noise}dB:d={d}","-f","null","-"],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r"silence_start: ([\d.]+)",out)]; en=[float(x) for x in re.findall(r"silence_end: ([\d.]+)",out)]
    dur=float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f],capture_output=True,text=True).stdout)
    sil=sorted(zip(st,en)); segs=[];cur=0.0
    for s,e in sil:
        if s>cur+0.05: segs.append((cur,s))
        cur=e
    if dur>cur+0.1: segs.append((cur,dur))
    return [s for s in segs if s[1]-s[0]>0.12],sil,dur
def sentences(text):
    out=[]
    for para in [p.strip() for p in text.split("\n\n") if p.strip()]:
        parts=re.split(r'(?<=[.?!])"?\s+(?=["A-ZÄÖÜ])',para)
        # re.split drops closing quote attached; redo manually
        buf=""; toks=para.split()
        cur=[]
        for w in toks:
            cur.append(w)
            if re.search(r'[.?!]["“”]?$',w): out.append(cur); cur=[]
        if cur: out.append(cur)
    return out
def align(f,text,offset):
    segs,sil,dur=speech_segs(f)
    sents=sentences(text)
    # chunks = comma-level pieces inside sentences
    chunks=[]
    for si,s in enumerate(sents):
        cur=[]
        for w in s:
            cur.append(w)
            if re.search(r'[.,?!:;]["“”]?$',w): chunks.append((si,cur)); cur=[]
        if cur: chunks.append((si,cur))
    L=[sum(len(w) for w in c)+len(c) for _,c in chunks]; tot=sum(L)
    S=[e-s for s,e in segs]; totS=sum(S)
    def at(frac):
        target=frac*totS; acc=0
        for s,e in segs:
            if acc+(e-s)>=target: return s+(target-acc)
            acc+=e-s
        return segs[-1][1]
    gaps=[(s,e) for s,e in sil]
    cum=[0]
    for x in L: cum.append(cum[-1]+x)
    bounds=[segs[0][0]]
    for k in range(1,len(chunks)):
        t=at(cum[k]/tot)
        # snap to the nearest silence gap (end of gap = next speech start)
        best=None
        for s,e in gaps:
            if e<=bounds[-1]+0.2: continue
            dd=min(abs(t-s),abs(t-e))
            w=2.0 if chunks[k][0]!=chunks[k-1][0] else 1.0
            if dd<0.9*w and (best is None or dd<best[0]): best=(dd,s,e)
        bounds.append(best[2] if best else max(t,bounds[-1]+0.2))
    bounds.append(segs[-1][1])
    words=[]
    for k,(si,c) in enumerate(chunks):
        a=bounds[k]; b=bounds[k+1]
        # chunk end: the silence start before b if any
        for s,e in gaps:
            if a<s<b and abs(e-b)<0.05: b=s
        cl=[len(w)+1 for w in c]; tl=sum(cl); x=a
        for w,l in zip(c,cl):
            d=(b-a)*l/tl; words.append({"w":w,"s":round(x+offset,3),"e":round(x+d*0.95+offset,3),"satz":si}); x+=d
    return words,len(sents),dur
if __name__=="__main__":
    t=open("spoken.txt").read(); i=t.find("Dass auch Erwachsene")
    w1,n1,d1=align("teil1.mp3",t[:i],0.0)
    w2,n2,d2=align("teil2.mp3",t[i:],d1+0.6)
    for w in w2: w["satz"]+=n1
    W=w1+w2
    sat=[]
    for si in range(n1+n2):
        ws=[w for w in W if w["satz"]==si]; sat.append({"s":ws[0]["s"],"e":ws[-1]["e"],"t":" ".join(x["w"] for x in ws)})
    json.dump({"dauer":d1+0.6+d2,"woerter":W,"saetze":sat},open("timing.json","w"),ensure_ascii=False,indent=0)
    for i,s in enumerate(sat): print(i,round(s["s"],2),round(s["e"],2),s["t"][:70])
