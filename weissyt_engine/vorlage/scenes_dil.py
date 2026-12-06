exec(open("/home/claude/islamisches_dilemma/helpers_w.py").read())
core.URLS.update({"b_mt23":"Matthäus 23:2-3 (Luther 1912)","b_mt5":"Matthäus 5:31-32 (Luther 1912)","b_mk2":"Markus 2:23-27 (Luther 1912)",
 "b_dtn24":"Deuteronomium 24:1-2 (Luther 1912)","b_gittin":"sefaria.org/Mishnah_Gittin.9.10"})
def SY(cv,name,x,y,h,st): put_st(cv,"symbole",name,x,y+h//2,h,T_[0],st,zone=False,float_amp=3)
def JESUS(cv,x,y,st,lbl=True):
    orb(x,y,80,T_[0],st)
    return W_("Jesus",x,y+150,44,st+0.2,"head",INK) if lbl else ""

def TL(T,txt_,st,y=150): return lab(txt_,960,y,48,st,anchor="middle")
# ===== HOOK =====
def h01(cv,T,t,d,side):
    C(T)
    P(cv,"apologet_schild",500,1010,760,s(0))
    g=W_("Christliche Apologeten",1330,330,62,s(0))
    g+=W_("klammern sich verzweifelt an das",1330,430,46,k(0,"klammern")-0.2,"sans",GREY)
    g+=W_("„ISLAMISCHE",1330,580,96,k(0,"dilemma")-0.8,"head",RED)
    g+=W_("DILEMMA“",1330,700,96,k(0,"dilemma")-0.5,"head",RED)
    return g,"none"
def h02(cv,T,t,d,side):
    C(T)
    O(cv,"obj_quran_buch_gold",560,500,420,s(1))
    O(cv,"obj_bibel",1360,500,400,k(1,"bibel")-0.3)
    O(cv,"obj_gruener_haken",960,470,170,k(1,"bestätigt")-0.2)
    g=W_("„Der Quran bestätigt die Bibel“",960,880,62,s(1),"marker",INK)
    return g,"none"
def h03a(cv,T,t,d,side):
    C(T)
    O(cv,"obj_quran_buch_gold",620,480,380,s(2)); O(cv,"obj_bibel",1300,480,380,k(2,"bibel")-0.2)
    g=W_("Der Quran widerspricht",960,820,64,k(2,"widerspricht")-0.8)
    g+=W_("manchen Aussagen der Bibel ...",960,910,56,k(2,"widerspricht")-0.4,"sans",GREY)
    return g,"none"
def h03b(cv,T,t,d,side):
    C(T)
    orb(960,380,110,T,k(2,"prophet")-0.3)
    g=W_("„Dann muss der Prophet Muhammad",960,700,60,k(2,"prophet")-0.2)
    ar(cv,"ﷺ",1585,682,70,k(2,"sallallahu")-0.2)
    g+=W_("ein falscher Prophet sein.“",960,810,72,k(2,"falscher")-0.3,"head",RED)
    g+=W_("So sagen sie.",960,930,40,k(2,"falscher")+0.4,"sans",GREY)
    return g,"none"
# ===== PHARISÄER =====
def j01a(cv,T,t,d,side):
    C(T)
    g=TL(T,"JESUS BESTÄTIGT DIE PHARISÄER",s(3)-1.2,170)
    O(cv,"obj_bibel",960,520,360,s(3))
    g+=W_("Neues Testament",960,800,64,k(3,"neuen")-0.2)
    g+=W_("Matthäus Kapitel 23",960,890,56,k(3,"matthäusevangelium")-0.2,"head",RED)
    return g,"none"
def j01b(cv,T,t,d,side):
    C(T)
    P(cv,"pharisaeer_thron",470,1010,600,k(3,"sitzen")-0.3)
    g=W_("Die Pharisäer sitzen",1400,420,64,k(3,"pharisäer")-0.5)
    g+=W_("auf dem Stuhl des Mose.",1400,520,64,k(3,"stuhl")-0.6,"head",RED)
    return g,"none"
def j02(cv,T,t,d,side):
    C(T)
    g=TL(T,"MATTHÄUS 23:2 BIS 3",s(4),130)
    BL(cv,"b_mt23",210,230,1500,s(4),HLs("b_mt23",0,s(4)-0.2,s(4)+1.0)+HLs("b_mt23",1,s(4)+0.8,end_(4)+0.5))
    return g,"none"
def j03(cv,T,t,d,side):
    C(T)
    O(cv,"obj_torarolle",560,460,380,k(5,"schriftliche")-0.3)
    O(cv,"obj_buecher_stapel_alt",1360,460,400,k(5,"mündliche")-0.3)
    g=W_("Schriftliches Gesetz",560,780,58,k(5,"schriftliche")-0.2)
    g+=W_("Mündliches Gesetz",1360,780,58,k(5,"mündliche")-0.2)
    g+=W_("Das lehrten die Pharisäer.",960,180,56,s(5),"sans",GREY)
    return g,"none"
def j04a(cv,T,t,d,side):
    L=lay(side); T_[0]=T; tx=L["TX"]
    fig(cv,L,"gk_zeigefinger_hoch",s(6),side=side)
    g=words_at("Daraus können",tx,430,80,s(6))
    g+=words_at("wir ableiten:",tx,540,80,k(6,"ableiten")-0.4,"head",RED)
    return g,"light"
def j04b(cv,T,t,d,side):
    C(T)
    g=W_("Daraus können wir ableiten:",960,170,56,s(6),"sans",GREY)
    g+=JESUS(cv,400,420,k(6,"jesus")-0.3)
    O(cv,"obj_gruener_haken",760,420,150,k(6,"bestätigt")-0.3)
    O(cv,"obj_torarolle",1150,420,280,k(6,"schriftliche")-0.2)
    O(cv,"obj_buecher_stapel_alt",1550,420,300,k(6,"mündlichen")-0.2)
    g+=W_("Jesus bestätigt die schriftliche",960,800,60,k(6,"schriftliche")-0.4)
    g+=W_("UND die mündliche Tora.",960,890,64,k(6,"mündlichen")-0.3,"head",RED)
    return g,"none"
# ===== BEISPIEL 1 =====
def b01(cv,T,t,d,side):
    C(T)
    g=lab("BEISPIEL 1",960,250,56,s(7)-1.1,anchor="middle")
    g+=W_("Das christliche Dilemma",960,430,90,s(7)-0.9)
    g+=W_("DIE SCHEIDUNG",960,560,96,s(7)-0.7,"head",RED)
    O(cv,"obj_schriftrolle_feder",960,800,220,s(7)-0.4)
    return g,"none"
def b02a(cv,T,t,d,side):
    C(T)
    g=TL(T,"MATTHÄUS 5:31",s(8),170)
    g+=JESUS(cv,600,520,k(8,"jesus")-0.3)
    O(cv,"obj_torarolle",1340,500,320,k(8,"gesetz")-0.3)
    g+=W_("„Das Gesetz des Mose sagt ...“",1340,780,52,k(8,"gesetz")-0.4,"marker",INK)
    return g,"none"
def b02b(cv,T,t,d,side):
    C(T)
    P(cv,"scheidebrief_frau",560,1010,720,k(8,"wenn")-0.3)
    g=W_("Wer seine Frau",1380,380,64,k(8,"wenn")-0.2)
    g+=W_("entlassen will,",1380,480,64,k(8,"loswerden")-0.2)
    g+=W_("gibt ihr einen",1380,620,60,k(8,"einfach")-0.3,"sans",GREY)
    g+=W_("SCHEIDEBRIEF.",1380,740,90,k(8,"scheidebrief")-0.6,"head",RED)
    return g,"none"
def b02c(cv,T,t,d,side):
    C(T)
    g=TL(T,"MATTHÄUS 5:31 BIS 32",s(9)-0.3,130)
    BL(cv,"b_mt5",210,210,1500,s(9)-0.3,HLs("b_mt5",0,s(9)-0.3,s(9)+0.2)+HLs("b_mt5",1,s(9),s(9)+1.0)+HLs("b_mt5",2,k(9,"bringt")-0.2,end_(9)))
    return g,"none"
def b02d(cv,T,t,d,side):
    C(T)
    O(cv,"obj_rotes_x",960,430,260,s(10))
    g=W_("Und wer sie heiratet,",960,720,72,s(10))
    g+=W_("BEGEHT EHEBRUCH.",960,840,90,k(10,"ehebruch")-0.4,"head",RED)
    return g,"none"
def b03(cv,T,t,d,side):
    C(T)
    O(cv,"obj_torarolle",560,460,360,s(11)); O(cv,"obj_buecher_stapel_alt",1360,460,380,s(11)+0.3)
    g=W_("Tora und Talmud sagen",960,780,60,s(11))
    g+=W_("GENAU DAS GEGENTEIL.",960,890,80,k(11,"gegenteil")-0.3,"head",RED)
    return g,"none"
def b04a(cv,T,t,d,side):
    C(T)
    O(cv,"obj_buecher_stapel_alt",560,520,460,s(12))
    g=W_("TALMUD",1340,380,96,s(12),"head",RED)
    g+=W_("Gittin 90a",1340,490,64,k(12,"gittin")-0.2)
    g+=W_("Rabbi Akiva",1340,650,60,k(12,"rabbi")-0.2,"head",INK)
    g+=W_("jüdischer Gelehrter, 1. Jahrhundert",1340,730,40,k(12,"jüdischer")-0.2,"sans",GREY)
    return g,"none"
def b04b(cv,T,t,d,side):
    C(T)
    g=TL(T,"MISCHNA GITTIN 9:10 / TALMUD GITTIN 90a",k(12,"darf")-0.6,130)
    BL(cv,"b_gittin",210,200,1500,k(12,"darf")-0.6,HLs("b_gittin",0,k(12,"sogar")-0.2,end_(12)+0.3))
    return g,"none"
def b04c(cv,T,t,d,side):
    C(T)
    O(cv,"obj_tora_rolle_offen",960,330,300,s(13))
    g=W_("„... dass sie keine Gunst",960,620,64,s(13),"marker",INK)
    g+=W_("in seinen Augen findet.“",960,710,64,k(13,"augen")-0.6,"marker",INK)
    g+=W_("Zitat aus dem Deuteronomium",960,870,56,s(14),"head",RED)
    return g,"none"
def b05a(cv,T,t,d,side):
    C(T)
    g=TL(T,"DEUTERONOMIUM 24",s(15),150)
    BL(cv,"b_dtn24",210,230,1500,s(15),HLs("b_dtn24",0,k(15,"deuteronomium")+0.3,k(15,"kann")-0.2)+HLs("b_dtn24",1,k(15,"kann")-0.2,end_(15)))
    return g,"none"
def b05b(cv,T,t,d,side):
    C(T)
    items=[("heiraten","heiraten",1),("scheiden","scheiden",1),("wieder heiraten","wieder",1)]
    g=""
    for i,(tx_,tok,n) in enumerate(items):
        x=420+i*540; st=k(15,tok,n)-0.3
        O(cv,"obj_gruener_haken",x,420,170,st)
        g+=W_(tx_,x,640,60,st)
    g+=W_("OHNE PROBLEM.",960,860,90,k(15,"problem")-0.5,"head",RED)
    return g,"none"
# ===== BEISPIEL 2 =====
def c01a(cv,T,t,d,side):
    C(T)
    P(cv,"pharisaeer_sabbat",1460,1010,560,s(16)-0.6)
    g=lab("BEISPIEL 2",620,280,56,s(16)-1.1,anchor="middle")
    g+=W_("DER SABBAT",620,460,110,s(16)-0.9,"head",RED)
    g+=W_("Markus 2: Die Pharisäer",620,640,52,k(16,"markus")-0.2)
    g+=W_("stellen Jesus zur Rede.",620,720,52,k(16,"pharisäern")-0.2)
    return g,"none"
def c01b(cv,T,t,d,side):
    C(T)
    P(cv,"fig_hohepriester",500,1010,660,s(17))
    g=W_("Dieselben Pharisäer,",1340,380,66,s(17))
    g+=W_("deren Lehre laut Jesus",1340,490,58,k(17,"lehre")-0.3,"sans",GREY)
    g+=W_("„komplett richtig“ ist.",1340,610,74,k(17,"komplett")-0.3,"head",RED)
    O(cv,"obj_gruener_haken",1340,800,140,k(17,"richtig")-0.2)
    return g,"none"
def c02a(cv,T,t,d,side):
    C(T)
    g=TL(T,"MARKUS 2:23 BIS 27",s(18),130)
    BL(cv,"b_mk2",210,200,1500,s(18),HLs("b_mk2",0,s(18)+0.2,end_(18)+0.5))
    return g,"none"
def c02b(cv,T,t,d,side):
    C(T)
    g=JESUS(cv,460,440,s(19))
    g+=W_("lehnt ihr Verständnis ab",1250,330,58,k(19,"lehnt")-0.3)
    g+=W_("weist ihre Lehre zurück",1250,450,58,k(19,"weist")-0.3)
    g+=W_("SIE LIEGEN FALSCH.",1250,600,80,k(19,"falsch")-0.6,"head",RED)
    g+=W_("„Der Sabbat ist um des Menschen willen gemacht“ (Mk 2:27)",960,900,36,k(19,"falsch")-0.2,"sans",GREY)
    return g,"none"
# ===== GRÖSSTES DILEMMA =====
def d01a(cv,T,t,d,side):
    C(T)
    g=lab("DAS GRÖSSTE DILEMMA",960,170,56,s(20)-1.1,anchor="middle")
    SY(cv,"trinitaet_dreieck",960,500,380,k(20,"christentum")-0.3)
    g+=W_("Christentum: Jesus lehrte",960,780,56,k(20,"christentum")-0.2)
    g+=W_("eine DREIEINIGKEIT.",960,880,72,k(20,"dreieinigkeit")-0.4,"head",RED)
    return g,"none"
def d01b(cv,T,t,d,side):
    C(T)
    O(cv,"obj_bibel",560,500,380,s(21))
    g=W_("So die christliche Lehre:",1340,330,52,s(21),"sans",GREY)
    g+=W_("Jesus sei selbst Gott,",1340,470,66,k(21,"gott")-0.5)
    g+=W_("selbst Jahwe.",1340,580,80,k(21,"jahwe")-0.5,"head",RED)
    return g,"none"
def d02a(cv,T,t,d,side):
    C(T)
    P(cv,"fig_schriftgelehrter",520,1010,660,s(22))
    g=W_("Die Pharisäer,",1340,360,70,s(22))
    g+=W_("die laut Jesus",1340,470,58,k(22,"laut")-0.2,"sans",GREY)
    g+=W_("in allem recht haben ...",1340,570,66,k(22,"allem")-0.3,"head",RED)
    O(cv,"obj_gruener_haken",1340,760,140,k(22,"recht")-0.2)
    return g,"none"
def d02b(cv,T,t,d,side):
    C(T)
    P(cv,"pharisaeer_dreieck",1440,1010,720,k(22,"klar")-0.5)
    g=W_("... lehrten klar:",600,300,56,k(22,"klar")-0.5,"sans",GREY)
    g+=W_("Gott ist",600,450,96,k(22,"gott")-0.4,"head",RED)
    g+=W_("EINE Person.",600,570,96,k(22,"einzige")-0.6,"head",RED)
    g+=W_("Keine Dreieinigkeit.",600,720,66,k(22,"keine")-0.3)
    return g,"none"
def d03a(cv,T,t,d,side):
    C(T)
    P(cv,"apologet_spiegel",500,1010,560,s(23))
    g=W_("Wenn man so argumentiert:",1430,330,52,s(23),"sans",GREY)
    g+=W_("Jesus hat bestätigt,",1430,470,70,k(23,"jesus")-0.3)
    g+=W_("was die Pharisäer",1430,580,66,k(23,"pharisäer")-0.4,"head",RED)
    g+=W_("lehren.",1430,680,66,k(23,"lehren")-0.4,"head",RED)
    return g,"none"
def d03b(cv,T,t,d,side):
    C(T)
    g=W_("Pharisäer",560,260,62,s(24),"head",INK)+W_("1",560,560,300,k(24,"person")-0.3,"head",INK)
    g+=W_("Person ist Gott",560,700,52,k(24,"person")-0.1,"sans",GREY)
    g+=W_("Jesus (laut Christentum)",1360,260,52,s(25),"head",INK)+W_("3",1360,560,300,k(25,"drei")-0.3,"head",RED)
    g+=W_("Personen sind Gott",1360,700,52,k(25,"personen")-0.1,"sans",GREY)
    g+=W_("vs.",960,520,90,s(25)+0.3,"head",GREY)
    return g,"none"
def d04(cv,T,t,d,side):
    C(T)
    O(cv,"obj_waage",600,480,420,s(26))
    g=W_("Nach christlichem Massstab:",1300,380,54,s(26),"sans",GREY)
    g+=W_("ein FALSCHER",1300,520,90,k(26,"falscher")-0.3,"head",RED)
    g+=W_("PROPHET.",1300,640,90,k(26,"prophet")-0.3,"head",RED)
    return g,"none"
# ===== MISSION =====
def e01a(cv,T,t,d,side):
    C(T)
    P(cv,"missionar_tuer",1380,1010,700,s(27)-1.0)
    g=W_("Wenn Christen",560,420,86,s(27)-0.8)
    g+=W_("Juden",560,540,96,k(27,"juden")-0.3,"head",RED)
    g+=W_("missionieren ...",560,650,86,k(27,"missionieren")-0.3,"head",RED)
    return g,"none"
def e01b(cv,T,t,d,side):
    C(T)
    O(cv,"obj_kreuz_holz",960,400,380,k(27,"dass")-0.3)
    g=W_("„Jesus starb für unsere Sünden.“",960,730,62,k(27,"jesus")-0.4,"marker",INK)
    g+=W_("... sollten sie Folgendes bedenken:",960,860,56,k(27,"sollten")-0.3,"head",RED)
    return g,"none"
def e02a(cv,T,t,d,side):
    C(T)
    P(cv,"fig_schriftgelehrter",480,1010,640,s(28))
    g=W_("Der Jude antwortet:",1340,260,58,s(28),"sans",GREY)
    O(cv,"obj_torarolle",1170,520,240,k(28,"tora")-0.3); O(cv,"obj_buecher_stapel_alt",1520,520,260,k(28,"talmud")-0.3)
    g+=W_("Jesus hat Tora und Talmud",1340,760,56,k(28,"jesus")-0.3)
    g+=W_("BESTÄTIGT.",1340,850,72,k(28,"bestätigt")-0.4,"head",RED)
    return g,"none"
def e02b(cv,T,t,d,side):
    C(T)
    O(cv,"obj_tora_rolle_offen",960,280,260,s(29))
    g=W_("Tora und Talmud sagen:",960,520,56,s(29),"sans",GREY)
    g+=W_("Gott ist kein Mensch.",960,640,76,k(29,"mensch")-0.5)
    g+=W_("Gott ist keine Dreieinigkeit.",960,760,76,k(29,"dreieinigkeit")-0.6,"head",RED)
    return g,"none"
def e02c(cv,T,t,d,side):
    C(T)
    P(cv,"apologet_grube",620,960,560,s(30))
    g=W_("Also beweist Jesus selbst:",1400,380,54,s(30))
    g+=W_("ein FALSCHER",1400,510,84,k(30,"falscher")-0.4,"head",RED)
    g+=W_("PROPHET.",1400,620,84,k(30,"prophet")-0.4,"head",RED)
    g+=W_("(nach ihrer eigenen Logik)",1400,730,38,k(30,"prophet"),"sans",GREY)
    return g,"none"
# ===== ANTWORT =====
def f01a(cv,T,t,d,side):
    L=lay(side); T_[0]=T; tx=L["TX"]
    fig(cv,L,"gk2_bibel_lesen",s(31)-1.0,side=side)
    g=words_at("Ein Christ könnte sagen:",tx,330,56,s(31)-0.8,"sans",GREY)
    g+=words_at("Nur eine ALLGEMEINE",tx,470,76,k(31,"allgemeine")-0.4,"head",RED)
    g+=words_at("Bestätigung.",tx,570,76,k(31,"bestätigung",1)-0.3)
    return g,"light"
def f01b(cv,T,t,d,side):
    C(T)
    O(cv,"obj_torarolle",560,380,280,s(32)); O(cv,"obj_buecher_stapel_alt",960,380,300,k(32,"talmud")-0.3)
    O(cv,"obj_gruener_haken",1360,380,160,k(32,"allgemeinen")-0.3)
    g=W_("im Allgemeinen bestätigt",960,640,64,k(32,"allgemeinen")-0.3)
    g+=W_("falsche Dinge korrigiert",960,760,64,k(32,"korrigiert")-0.3,"head",RED)
    g+=W_("+ menschliche Traditionen",960,860,54,k(32,"menschliche")-0.3,"sans",GREY)
    return g,"none"
def f02(cv,T,t,d,side):
    C(T)
    P(cv,"apologet_bumerang",620,960,560,s(33))
    g=W_("Wenn das so ist ...",1390,300,56,s(33),"sans",GREY)
    g+=W_("beantwortet er sein",1390,420,62,k(33,"beantwortet")-0.2)
    g+=W_("eigenes",1390,510,62,k(33,"eigene")-0.2)
    g+=W_("„ISLAMISCHES",1390,640,84,k(33,"dilemma")-0.8,"head",RED)
    g+=W_("DILEMMA“.",1390,750,84,k(33,"dilemma")-0.5,"head",RED)
    return g,"none"
def f03a(cv,T,t,d,side):
    C(T)
    O(cv,"obj_quran_buch_gold",420,470,400,s(34))
    O(cv,"obj_gruener_haken",860,440,140,k(34,"bestätigt")-0.2)
    O(cv,"obj_torarolle",1230,420,260,k(34,"tora")-0.2); O(cv,"obj_bibel",1600,420,260,k(34,"evangelium")-0.2)
    g=W_("Der Quran bestätigt Tora und Evangelium",960,780,58,k(34,"bestätigt")-0.3)
    g+=W_("IM ALLGEMEINEN.",960,880,72,k(34,"allgemeinen")-0.4,"head",RED)
    return g,"none"
def f03b(cv,T,t,d,side):
    C(T)
    O(cv,"obj_quran_buch_gold",960,380,380,k(34,"korrigiert")-0.4)
    g=W_("... und korrigiert",960,700,70,k(34,"korrigiert")-0.3)
    g+=W_("die falschen Details darin.",960,810,76,k(34,"falsche")-0.4,"head",RED)
    return g,"none"
def sEND(cv,T,t,d,side):
    C(T)
    g=label_box("QUELLEN",160,140,58,T,END_S+0.2,fill=RED)
    src=[("Matthäus 23:2 bis 3 / Matthäus 5:31 bis 32","Lutherbibel 1912"),("Markus 2:23 bis 28 / Deuteronomium 24:1 bis 5","Lutherbibel 1912"),("Talmud Gittin 90a / Mischna Gittin 9:10","sefaria.org, dt. Übersetzung Berlin 1887 bis 1933")]
    for i,(a,b) in enumerate(src):
        y=290+i*150
        g+=fade(txt(f"{i+1}",160,y+10,48,"head",RED),T,END_S+0.5+i*0.2)
        g+=fade(txt(a,230,y,36,"head",INK)+txt(b,230,y+50,28,"sans",GREY),T,END_S+0.5+i*0.2)
    g+=fade(txt("Figuren sind symbolisch. Propheten werden nicht gezeigt, nur Licht.",160,800,28,"sans",GREY),T,END_S+1.2)
    g+=fade(txt("As-salamu alaykum wa rahmatullahi wa barakatuh",160,870,34,"head",RED),T,END_S+0.4)
    g+=fade(label_box("einfach.dawah",160,940,54,T,END_S+1.5),T,END_S+1.5)
    return g,"none"

PLAN=[(0,h01),(1,h02),(2,h03a),((2,"müsse"),h03b),(3,j01a),((3,"sitzen"),j01b),(4,j02),(5,j03),(6,j04b),
 (7,b01),(8,b02a),((8,"wenn"),b02b),(9,b02c),(10,b02d),(11,b03),(12,b04a),((12,"er"),b04b),(13,b04c),(15,b05a),((15,"kann"),b05b),
 (16,c01a),(17,c01b),(18,c02a),(19,c02b),(20,d01a),(21,d01b),(22,d02a),((22,"klar"),d02b),(23,d03a),(24,d03b),(26,d04),
 (27,e01a),((27,"dass"),e01b),(28,e02a),(29,e02b),(30,e02c),(31,f01a),(32,f01b),(33,f02),(34,f03a),((34,"korrigiert"),f03b)]
def _st(i):
    p=PLAN[i][0]
    if isinstance(p,tuple): return k(*p)-0.4
    return (SAT[p-1]["e"]+SAT[p]["s"])/2
sides=["L" if i%2==0 else "R" for i in range(len(PLAN))]
starts=[0.0]+[_st(i) for i in range(1,len(PLAN))]
END_S=SAT[-1]["e"]+0.8
SCN=[(starts[i], starts[i+1] if i+1<len(PLAN) else END_S, PLAN[i][1], sides[i]) for i in range(len(PLAN))]
SCN.append((END_S, END_S+5.0, sEND, "C"))
END=END_S+5.0
HARDCUT=set(); NOZOOM=set()
