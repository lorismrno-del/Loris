exec(open("/home/claude/islamisches_dilemma/helpers_w.py").read())
core.URLS.update({"b_mt23":"Matthäus 23:2-3 (Luther 1912)","b_mt5":"Matthäus 5:31-32 (Luther 1912)","b_mk2":"Markus 2:23-27 (Luther 1912)",
 "b_dtn24":"Deuteronomium 24:1-2 (Luther 1912)","b_gittin":"sefaria.org/Mishnah_Gittin.9.10"})
def SY(cv,name,x,y,h,st): put_st(cv,"symbole",name,x,y+h//2,h,T_[0],st,zone=False,float_amp=3)
def JESUS(cv,x,y,st,lbl=True):
    orb(x,y,80,T_[0],st)
    return W_("Jesus",x,y+150,44,st+0.2,"head",INK) if lbl else ""

