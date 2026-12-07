core.URLS.update({"b_ex14":"sefaria.org/Exodus.3.14 · Lutherbibel 1912","b_ex15":"sefaria.org/Exodus.3.15 · Lutherbibel 1912",
 "b_ibnezra":"sefaria.org/Ibn_Ezra_on_Exodus.3.15","b_qurtubi":"tafsir.app/qurtubi/27/40",
 "b_an85":"quranenc.com/de/browse/german_bubenheim/6/85","b_m2":"quranenc.com/de/browse/german_bubenheim/19/2",
 "b_m7":"quranenc.com/de/browse/german_bubenheim/19/7","b_m12":"quranenc.com/de/browse/german_bubenheim/19/12",
 "b_tirm":"sunnah.com/tirmidhi:3478"})
def kk(si,tok,n=0,d=0.3):
    try: return k(si,tok,n)-d
    except Exception: return s(si)
def sec(i): return s(i)-1.1
ST={'h':("head",INK),'r':("head",RED),'g':("sans",GREY),'m':("marker",INK),'mr':("marker",RED)}
def Tx(t,x,y,sz,st,sty='h'): k_,c=ST[sty]; return lambda cv,L: W_(t,x,y,sz,st,k_,c)
def Fl(t,y,sz,st,sty='h'): k_,c=ST[sty]; return lambda cv,L: words_at(t,L["TX"],y,sz,st,k_,c)
def Ob(n,x,y,h,st,fa=4): return lambda cv,L: (O(cv,n,x,y,h,st,fa),"")[1]
def Sp(n,x,b,h,st,flip=False): return lambda cv,L: (P(cv,n,x,b,h,st,flip=flip),"")[1]
def Sy(n,x,y,h,st): return lambda cv,L: (SY(cv,n,x,y,h,st),"")[1]
def He(t,x,y,sz,st,col=(17,20,23)): return lambda cv,L: he(cv,t,x,y,sz,st,"middle",col)
def Ar(t,x,y,sz,st,col=(17,20,23)): return lambda cv,L: ar(cv,t,x,y,sz,st,"middle",col)
def Or(x,y,r,st,lbl=None): return lambda cv,L: (orb(x,y,r,T_[0],st), W_(lbl,x,y+r*1.9,40,st+0.2,"head",INK) if lbl else "")[1]
def Lb(t,y,st,x=960): return lambda cv,L: lab(t,x,y,48,st,anchor="middle")
def Bl(n,st,hls,y=210): return lambda cv,L: (BL(cv,n,210,y,1500,st,hls),"")[1]
def Fg(pose,st): return lambda cv,L: (fig(cv,L,pose,st,side=L["side"]),"")[1]
RD=(214,40,40)
def SCN_(*items,narr=False):
    def f(cv,T,t,d,side):
        if narr:
            L=lay(side); T_[0]=T; L=dict(L); L["side"]=side
        else:
            C(T); L={"TX":0,"side":side}
        g=""
        for it in items: g+=it(cv,L) or ""
        return g,("light" if narr else "none")
    return f
def SY(cv,name,x,y,h,st): put_st(cv,"symbole",name,x,y+h//2,h,T_[0],st,zone=False,float_amp=3)
YHWH="יהוה"; EHJE="אֶהְיֶה"
def TAFEL(x,y,h,st,txt=YHWH,col=(120,70,10)): return [Ob("goldtafel_leer",x,y,h,st,2) if False else (lambda cv,L: (put_st(cv,"posen","goldtafel_leer",x,y+h//2,h,T_[0],st,zone=False,float_amp=2),"")[1]), He(txt,x,y,int(h*0.42),st+0.35,col)]

P_=[]
def A(start,fn): P_.append((start,fn))
# ---------- BEGRUESSUNG ----------
A(0,SCN_(Ar("السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ",960,380,110,0.1),Tx("As-salamu alaykum",960,600,84,0.3),Tx("wa rahmatullahi wa barakatuh",960,710,62,0.5,'mr')))
# ---------- HOOK ----------
A(sec(1),SCN_(Fg("gk2_finger_erklaert",s(1)-1.0),Fl("Ein Video, auf das",330,70,s(1)-0.8),Fl("viele gewartet haben.",430,70,kk(1,"gewartet"),'r'),Fl("Viele sind verwirrt",600,56,s(2),'g'),Fl("und fragen danach.",680,56,kk(2,"fragen"),'g'),narr=True))
A(s(3),SCN_(Ob("obj_tora_rolle_offen",560,520,420,s(3)),Tx("Der Name Gottes",1340,380,72,kk(3,"namen")),Tx("in der Tora",1340,480,72,kk(3,"tora"),'r'),Tx("so wie Juden und Christen ihn kennen",1340,600,40,kk(3,"juden"),'g')))
def letters(cv,L):
    xs=[1360,1120,880,640]; nm=["Jod","He","Waw","He"]; toks=[("jod",0),("he",0),("waw",0),("he",1)]
    g=""
    for i,(x,n,(tk,nth)) in enumerate(zip(xs,nm,toks)):
        st=kk(3,tk,nth,0.2); he(cv,"יהוה"[i],x,470,230,st,"middle",(120,70,10)); g+=W_(n,x,720,56,st+0.1,"head",RED)
    return g
A(kk(3,"jod",0,0.6),SCN_(Tx("Die vier hebräischen Buchstaben",960,190,52,kk(3,"jod",0,0.6),'g'),letters,Tx("Das ist der Name: JHWH",960,890,56,s(4))))
A(s(5),SCN_(Sp("prediger_bibel",520,1010,760,s(5)),Tx("„JAHWE“",1380,430,130,kk(5,"jahwe"),'r'),Tx("so sagen es",1380,580,52,kk(5,"christen"),'g'),Tx("manche Christen",1380,650,60,kk(5,"christen"))))
A(s(6),SCN_(Sp("rabbi_pssst",560,1010,760,s(6)),Tx("Juden sprechen ihn",1380,380,66,s(6)),Tx("NICHT aus.",1380,480,90,kk(6,"nicht"),'r'),Tx("Er ist ihnen zu heilig.",1380,640,54,s(7),'g')))
A(s(8),SCN_(He(YHWH,960,380,260,s(8),(150,150,150)),Ob("obj_rotes_fragezeichen",1300,360,220,s(8)+0.3),Tx("Die genaue Aussprache",960,700,66,s(8)),Tx("ist verloren gegangen.",960,800,72,kk(8,"verloren"),'r')))
A(s(9),SCN_(*TAFEL(960,430,430,s(9)),Tx("TETRAGRAMMATON",960,800,96,kk(9,"tetragrammaton"),'r'),Tx("griechisch: die vier Buchstaben",960,900,44,kk(9,"tetragrammaton")+0.6,'g')))
A(s(10),SCN_(Fg("gk2_kinn_denkt",s(10)),Fl("Glauben wir als Muslime,",300,56,s(10),'g'),Fl("dass das der Name",420,72,kk(10,"name")),Fl("Gottes ist?",510,72,kk(10,"gottes"),'r'),Fl("Oder einer Seiner Namen?",660,54,kk(10,"einer"),'g'),narr=True))
def opts(cv,L):
    g=W_("Was machen wir damit?",960,200,56,s(11),"sans",GREY)
    for i,(n,t,si) in enumerate([("obj_gruener_haken","bestätigen",11),("obj_rotes_fragezeichen","offen lassen",12),("obj_rotes_x","ablehnen",13)]):
        x=420+i*540; O(cv,n,x,480,220,s(si)); g+=W_(t,x,720,66,s(si)+0.1,"head",RED if si==13 else INK)
    return g
A(s(11),SCN_(opts))
A(s(14),SCN_(Or(960,420,140,s(14)),Tx("Viele sind verwirrt.",960,720,60,s(14),'g'),Tx("Heute bringen wir Licht in diese Frage.",960,830,66,s(15),'r')))
# ---------- URSPRUNG ----------
A(sec(16),SCN_(Lb("TEIL 1: DER URSPRUNG",200,sec(16)),Tx("Woher kommt",960,400,96,sec(16)+0.2),Tx("der Name?",960,520,110,sec(16)+0.4,'r'),Ob("obj_hadithbuecher",560,820,220,kk(16,"hadithen")),Ob("manuskript_offen" if False else "obj_buecher_stapel_alt",1360,820,220,kk(16,"tafsir")),Tx("Hadith und Tafsir kommen später",960,1000,40,kk(16,"hadithen"),'g')))
A(kk(16,"erkläre"),SCN_(*TAFEL(560,520,480,kk(16,"erkläre")),Tx("Jod He Waw He",1380,380,66,kk(16,"jod")),Tx("Tetragrammaton",1380,480,60,kk(16,"tetragrammaton"),'g'),Tx("JAHWE",1380,600,96,kk(16,"jahwe"),'r')))
A(s(17),SCN_(Ob("obj_tora_rolle_offen",560,500,440,s(17)),Tx("Überall in der Tora",1380,400,64,s(17)),Tx("in fast jedem Buch",1380,520,58,s(18),'g'),Tx("des Tanach",1380,600,72,kk(18,"tanach"),'r')))
A(s(19),SCN_(*TAFEL(960,400,420,s(19)),Tx("DER HÄUFIGSTE NAME",960,760,90,kk(19,"häufigste"),'r'),Tx("für Gott in der Tora",960,860,52,kk(19,"gott"),'g')))
A(s(20),SCN_(He("אֲדֹנָי",560,430,200,kk(21,"adonai")),Tx("Ein Jude spricht ihn nicht aus.",960,180,52,s(20),'g'),Tx("Adonai",560,640,80,kk(21,"adonai"),'r'),Tx("= der Herr",560,730,52,kk(21,"adonai")+0.4,'g'),Tx("In Übersetzungen:",1380,400,52,kk(21,"übersetzungen"),'g'),Tx("HERR",1380,540,130,kk(21,"herr"),'r'),Tx("in Grossbuchstaben",1380,660,48,kk(21,"grossbuchstaben"),'g')))
A(s(22),SCN_(He("הָיָה",560,450,240,kk(22,"wurzel")),Tx("haya",560,660,72,kk(22,"wurzel")+0.2,'r'),Tx("Gleiche Wurzel",1380,380,66,kk(22,"gemeinsame")),Tx("wie das Verb",1380,470,56,kk(22,"verb"),'g'),Tx("SEIN",1380,600,110,kk(22,"sein"),'r'),Tx("existieren",1380,700,52,kk(22,"existieren"),'g')))
A(s(23),SCN_(Sp("dornbusch",620,980,620,s(23)),Or(1000,450,90,s(23)+0.3,"Mose"),Tx("Mose fragte:",1440,380,56,s(24),'g'),Tx("„Wer hat",1440,490,72,kk(24,"wer"),'m'),Tx("mich gesandt?“",1440,580,72,kk(24,"gesandt"),'mr')))
A(s(25),SCN_(He("אֶהְיֶה אֲשֶׁר אֶהְיֶה",960,330,150,s(25),(120,70,10)),Tx("„Ich bin, der ich bin.“",960,580,80,s(25),'r'),Tx("„Ich werde sein, der ich sein werde.“",960,700,60,s(26)),Tx("„Ich bin der ewig Lebende.“",960,820,60,s(27),'m')))
def arrow(x,y,h,st): return lambda cv,L: (O(cv,"obj_pfeil_rechts",x,y,h,st,1),"")[1]
A(s(28),SCN_(He(EHJE,520,430,190,s(28)),Tx("Ehje: Ich bin",520,620,52,s(28)),arrow(960,430,120,kk(28,"abgeleitet")),He(YHWH,1400,430,190,kk(28,"abgeleitet"),(120,70,10)),Tx("JHWH",1400,620,60,kk(28,"abgeleitet"),'r'),Tx("abgeleitet? Oder zumindest dieselbe Wurzel.",960,860,50,kk(28,"wurzel"),'g')))
# ---------- EXODUS ----------
A(sec(29),SCN_(Lb("TEIL 2: DIE TORA",200,sec(29)),Ob("obj_tora_rolle_offen",960,520,420,sec(29)+0.3),Tx("Schauen wir uns das an.",960,830,72,s(29)),Tx("2. Mose, Kapitel 3",960,930,52,s(30),'r')))
A(s(31),SCN_(Lb("2. MOSE 3:15",130,s(31)),Bl("b_ex15",s(31),HLs("b_ex15",0,kk(31,"jod",0,0.3),end_(31)+0.5))))
A(s(32),SCN_(*TAFEL(960,400,440,s(32)),Tx("Das Tetragrammaton.",960,780,72,s(32),'r'),Tx("„Der Gott eurer Väter.“",960,880,56,s(33),'m')))
A(s(34),SCN_(Tx("Im Kommentar:",960,190,52,s(34),'g'),He(YHWH,560,440,200,s(34)+0.3,(120,70,10)),Tx("JHWH",560,630,60,s(34)+0.3),Tx("Der göttliche Name",1380,420,60,kk(34,"göttliche")),Tx("Jod He Waw He",1380,520,66,kk(34,"jod"),'r')))
A(kk(34,"haya",0,0.8),SCN_(He("הָיָה",960,380,240,kk(34,"haya",0,0.6),(120,70,10)),Tx("verbunden mit haya",960,620,72,kk(34,"verbunden",0,0.6)),Tx("= SEIN",960,740,100,kk(34,"sein"),'r'),Tx("Genau wie ich gesagt habe.",960,880,48,s(35),'g')))
A(s(36),SCN_(Lb("2. MOSE 3:15",130,s(36)),Bl("b_ex15",s(36),HLs("b_ex15",1,kk(36,"abrahams",0,0.4),end_(36)))))
A(s(37),SCN_(*TAFEL(560,500,480,s(37)),Tx("„Das ist mein Name",1380,400,66,s(37),'m'),Tx("für alle Ewigkeit.“",1380,500,72,kk(37,"ewigkeit"),'mr'),Tx("Gottes Name für immer.",1380,660,52,s(38),'g')))
A(s(39),SCN_(Sp("ibn_esra_pult",620,980,560,s(39)),Tx("Ibn Esra",1420,380,96,s(39),'r'),Tx("rabbinischer Gelehrter",1420,490,50,kk(39,"rabbinischen"),'g'),Tx("ein langer Kommentar",1420,600,52,kk(39,"kommentar")),Tx("Wir schauen auf diesen Teil.",1420,700,40,s(40),'g')))
A(s(41),SCN_(Lb("IBN ESRA ZU 2. MOSE 3:15",130,s(41)),Bl("b_ibnezra",s(41),HLs("b_ibnezra",0,kk(41,"ehje"),kk(41,"und"))+HLs("b_ibnezra",1,kk(41,"und"),end_(41)+0.6))))
def table(cv,L):
    g=""
    he(cv,EHJE,560,380,200,s(42),"middle",(120,70,10)); g+=W_("Ehje",560,560,66,s(42),"head",INK); g+=W_("ICH bin",560,660,80,kk(42,"ich"),"head",RED); g+=W_("1. Person",560,750,44,kk(42,"ich"),"sans",GREY)
    he(cv,YHWH,1360,380,200,s(43),"middle",(120,70,10)); g+=W_("JHWH",1360,560,66,s(43),"head",INK); g+=W_("ER ist",1360,660,80,kk(43,"er"),"head",RED); g+=W_("3. Person",1360,750,44,kk(43,"er"),"sans",GREY)
    return g
A(s(42),SCN_(table))
A(s(44),SCN_(Fg("gk2_finger_erklaert",s(44)),Fl("Ibn Esra erklärt",300,56,s(44),'g'),Fl("Ehje = ich bin",440,80,s(45)),Fl("JHWH = er ist",560,80,s(46),'r'),Fl("oder: er wird sein",660,52,kk(46,"wird"),'g'),narr=True))
A(s(47),SCN_(Sy("gehirn",960,330,260,s(47)),Tx("Merk dir diesen Gedanken:",960,640,66,s(47)),Tx("JHWH = ER IST",960,780,110,s(48),'r')))
# ---------- IBN ASCHUR ----------
A(sec(49),SCN_(Lb("BELEG 1: IBN ASCHUR",180,sec(49)),Sp("gelehrter_tafsir",640,980,560,sec(49)+0.3),Tx("Ibn Aschur",1420,420,96,kk(49,"aschur"),'r'),Tx("at Tahrir wat Tanwir",1420,530,50,kk(49,"tafsir"),'m')))
A(s(50),SCN_(Sp("manuskript_offen",640,900,420,s(50)),Tx("einer der grössten Köpfe",1400,420,56,kk(50,"grössten")),Tx("der Umma",1400,520,80,kk(50,"umma"),'r'),Tx("ein grossartiger Tafsir",1400,660,52,s(51),'g')))
A(s(52),SCN_(Lb("IBN ASCHUR SAGT:",170,s(52)),Ar("الله",960,440,300,kk(52,"allah")),Tx("ALLAH",960,700,96,kk(52,"allah"),'r'),Tx("der Eigenname Gottes auf Arabisch",960,810,56,kk(52,"eigenname"),'g')))
A(s(53),SCN_(Lb("UND AUF HEBRÄISCH:",170,s(53)),He(YHWH,560,450,230,kk(53,"jod"),(120,70,10)),Tx("Jod He Waw He",560,660,56,kk(53,"jod")),Tx("Yahuwa",1360,400,90,kk(53,"yahuwa"),'r'),He(EHJE,1360,560,150,kk(53,"ehje")),Tx("Ehje",1360,690,56,kk(53,"ehje"))))
A(s(54),SCN_(*TAFEL(560,480,460,s(54)),Ob("obj_gruener_haken",900,330,150,kk(54,"ausdrücklich")),Tx("Ibn Aschur bestätigt:",1380,400,56,s(54),'g'),Tx("JHWH ist der",1380,510,72,kk(54,"name")),Tx("Name Gottes",1380,610,80,kk(54,"gottes"),'r'),Tx("auf Hebräisch",1380,700,56,kk(54,"hebräisch"),'g')))
A(s(55),SCN_(Sp("skeptiker_anzug",520,1010,800,s(55)),Tx("„Woher",1380,380,96,kk(55,"woher"),'m'),Tx("hast du das?“",1380,500,96,kk(55,"das",1),'mr'),Tx("Aus verfälschten Schriften?",1380,680,52,s(56),'g'),Ob("obj_rotes_fragezeichen",1380,840,150,kk(56,"verfälschten"))))
A(s(57),SCN_(Fg("gk2_koran_zeigt",s(57)),Fl("Die Namen Allahs sind",320,56,s(57),'g'),Fl("TAUQIFIYYA",440,96,kk(57,"tauqifiyya"),'r'),Fl("Wir spekulieren nicht",600,56,s(58)),Fl("über Seine Namen.",680,56,kk(58,"namen")),narr=True))
A(s(59),SCN_(Ob("obj_quran_buch_gold",560,480,420,s(59)),Tx("Wir bestätigen nur,",1380,420,62,s(59)),Tx("was Allah für sich",1380,520,62,kk(59,"allah"),'r'),Tx("selbst bestätigt hat.",1380,620,62,kk(59,"selbst"),'r')))
A(s(60),SCN_(Fg("denkt_fragezeichen",s(60)),Fl("Also: woher?",380,80,s(60)),Fl("Eine gute Frage.",500,64,s(61),'g'),Fl("Gehen wir die Belege durch.",640,60,s(62),'r'),narr=True))
A(s(63),SCN_(Fg("gk_hand_am_herz_zeigt",s(63)),Fl("Mein Ergebnis:",380,64,s(63),'g'),Fl("Ich stimme",500,80,kk(63,"übereinstimme",0,0.8)),Fl("Ibn Aschur zu.",600,80,kk(63,"aschur"),'r'),narr=True))
A(kk(63,"jahwe",0,0.5),SCN_(*TAFEL(560,480,460,kk(63,"jahwe",0,0.4)),Tx("JHWH war der Name,",1380,420,62,kk(63,"jahwe",0,0.3)),Tx("den Gott den Israeliten",1380,520,56,kk(63,"israeliten",0,0.6),'g'),Tx("offenbart hat.",1380,620,80,kk(63,"offenbart"),'r')))
A(s(64),SCN_(Ob("obj_buecher_stapel_alt",560,500,420,s(64)),Tx("Meine persönliche Meinung",1380,380,56,s(64)),Tx("und die von Ibn Aschur",1380,470,56,kk(64,"meinung",1),'g'),Tx("Jetzt die Belege",1380,640,80,s(65),'r'),Tx("aus unserer Literatur",1380,730,52,kk(65,"literatur"),'g')))
# ---------- QURTUBI ----------
A(sec(66),SCN_(Lb("BELEG 2: AL QURTUBI",180,sec(66)),Sp("manuskript_offen",640,860,420,sec(66)+0.3),Tx("Imam al Qurtubi",1400,440,80,kk(66,"qurtubi"),'r'),Tx("Tafsir zu Surah An Naml 27:40",1400,540,44,kk(66,"qurtubi")+0.4,'g')))
A(s(67),SCN_(Ar("عَائِشَةُ رَضِيَ اللهُ عَنْهَا",560,400,90,s(67)),Tx("Aischa, radiyallahu anha",560,540,48,kk(67,"aischa")),Tx("überliefert",560,620,44,kk(67,"überliefert"),'g'),Or(1360,400,110,kk(67,"prophet")),Tx("Der Prophet",1300,620,56,kk(67,"prophet")),Ar("ﷺ",1530,600,60,kk(67,"sallallahu")),Tx("sagte:",1360,700,48,kk(67,"sagte"),'g')))
A(kk(67,"asif",0,0.9),SCN_(Sp("thron_gold",560,1000,620,kk(67,"asif",0,0.8)),Tx("Asif ibn Barchiya",1380,300,60,kk(67,"asif")),Tx("rief Allah an mit:",1380,380,44,kk(67,"bittgebet"),'g'),Ar("يَا حَيُّ يَا قَيُّومُ",1380,540,110,kk(67,"ya"),(214,40,40)),Tx("Ya Hayyu ya Qayyum",1380,690,60,kk(67,"ya"),'r'),Tx("O Ewiglebender, o Beständiger",1380,780,44,s(68),'g')))
A(s(69),SCN_(Lb("AL QURTUBI ZU 27:40",130,s(69)),Bl("b_qurtubi",s(69),HLs("b_qurtubi",0,s(69),kk(69,"ehje"))+HLs("b_qurtubi",1,kk(69,"ehje"),end_(70)+0.5))))
A(s(71),SCN_(Lb("2. MOSE 3:14",130,s(71)),Bl("b_ex14",s(71),HLs("b_ex14",0,s(71),end_(72)+0.3))))
A(s(73),SCN_(Sp("dornbusch",640,980,640,s(73)),Or(1000,420,80,s(73)+0.3,"Mose"),Tx("2. Mose 3:14",1440,400,66,kk(73,"exodus"),'r'),Tx("Die Begegnung",1440,520,56,kk(73,"begegnung")),Tx("zwischen Allah und Mose",1440,600,48,kk(73,"allah"),'g')))
A(s(74),SCN_(Lb("WEITERE BERICHTE",180,s(74)),Sp("gelehrter_tafsir",560,980,520,s(74)),Tx("Sufyan ath Thauri",1380,400,56,kk(74,"sufyan")),Tx("al A'masch",1380,490,56,kk(74,"amasch")),Tx("Amr ibn Murra",1380,580,56,kk(74,"amr")),Tx("und andere",1380,670,48,kk(74,"anderen"),'g')))
A(s(75),SCN_(He("אֶהְיֶה אֲשֶׁר אֶהְיֶה",960,300,130,s(75),(120,70,10)),Tx("„Ich bin, der ich bin“",960,460,60,s(75)),Tx("=",960,580,100,s(76),'r'),Ar("يَا حَيُّ يَا قَيُّومُ",960,720,110,kk(76,"ya")),Tx("Ya Hayyu ya Qayyum",960,870,56,kk(76,"ya"),'r')))
A(s(77),SCN_(Sp("pharao_thron",1400,1000,640,kk(78,"pharao")),Or(500,420,100,kk(78,"musa"),"Musa"),Tx("Abdullah ibn Mas'ud",620,190,52,s(77)),Tx("radiyallahu anhu, berichtet:",620,260,40,s(77)+0.3,'g'),Tx("Allah schickte Musa zum Pharao.",620,720,48,kk(78,"pharao")),Tx("„Was soll ich sagen?“",620,820,56,kk(78,"herr"),'m')))
A(s(79),SCN_(Or(560,420,110,s(79),"Musa"),Tx("„Was soll ich ihm sagen,",1340,420,60,s(79),'m'),Tx("wer mich geschickt hat?“",1340,520,60,kk(79,"geschickt"),'m')))
A(s(80),SCN_(Sp("dornbusch",560,980,600,s(80)),Tx("Allah antwortete:",1380,300,52,s(80),'g'),Tx("„Ich bin, der ich bin,",1380,430,62,kk(80,"ich",0,0.3),'mr'),Tx("hat mich geschickt.“",1380,520,62,kk(80,"geschickt"),'m'),Tx("„Ich werde sein, der ich sein werde.“",1380,660,40,s(81),'m')))
A(s(82),SCN_(Ob("obj_bibel",560,480,360,s(82)),Ob("obj_gruener_haken",860,360,150,s(82)+0.4),Tx("bestätigt den Bericht",1380,420,60,kk(82,"bestätigt")),Tx("in 2. Mose 3:14",1380,520,72,kk(82,"exodus"),'r')))
def zeit(cv,L):
    g=W_("Al A'masch sagte:",960,190,52,s(84),"sans",GREY)
    orb(960,470,100,T_[0],s(84)+0.2)
    g+=W_("VOR",420,450,96,kk(84,"vor"),"head",RED)+W_("allen Dingen",420,550,52,kk(84,"vor")+0.2,"head",INK)
    g+=W_("NACH",1500,450,96,kk(84,"nach"),"head",RED)+W_("allen Dingen",1500,550,52,kk(84,"nach")+0.2,"head",INK)
    return g
A(s(84),SCN_(zeit))
A(s(85),SCN_(Ar("الْحَيُّ الْقَيُّومُ",560,420,110,s(85)),Tx("al Hayy al Qayyum",560,580,56,s(85)),Ar("الْأَوَّلُ وَالْآخِرُ",1360,420,110,kk(85,"awwal")),Tx("al Awwal wal Akhir",1360,580,56,kk(85,"awwal")),Tx("der Erste und der Letzte",1360,670,48,kk(85,"erste"),'g'),Tx("Dieselbe Bedeutung.",960,850,66,s(86),'r')))
A(s(87),SCN_(He("אֶהְיֶה אֲשֶׁר אֶהְיֶה",960,320,130,s(87),(120,70,10)),Ob("obj_gruener_haken",1500,320,130,kk(87,"bedeutet")),Tx("bedeutet",960,500,56,kk(87,"bedeutet"),'g'),Ar("الْحَيُّ الْقَيُّومُ",960,650,120,kk(87,"hayy")),Tx("Immer wieder dasselbe Thema.",960,850,52,s(87)+0.3,'g')))
# ---------- THEOPHORE NAMEN ----------
A(sec(88),SCN_(Lb("BELEG 3: IM KORAN SELBST",180,sec(88)),Ob("obj_koran_auf_rahl",960,560,440,sec(88)+0.3),Tx("Etwas sehr Spannendes",960,900,60,s(88),'r')))
A(s(89),SCN_(Fg("gk2_koran_zeigt",s(89)),Fl("Der Koran selbst",360,72,s(89)),Fl("weist auf den",460,64,kk(89,"hinweist",0,1.2),'g'),Fl("Namen Gottes hin.",550,72,kk(89,"namen"),'r'),Fl("Warum?",720,96,s(90),'r'),narr=True))
A(s(91),SCN_(Tx("THEOPHORE",960,330,120,s(91),'r'),Tx("NAMEN",960,460,120,s(91)+0.3),Tx("Namen, die den Namen",960,640,62,s(92),'g'),Tx("Gottes enthalten",960,730,62,kk(92,"gottes"))))
def split(word_a,word_b,mean_a,mean_b,st,col_b=RED):
    def f(cv,L):
        g=W_(word_a+word_b,960,440,120,st,"head",INK)
        g+=W_(word_a,700,600,72,st+0.4,"head",RED)+W_("= "+mean_a,700,690,50,st+0.6,"sans",GREY)
        g+=W_(word_b,1220,600,72,st+0.8,"head",col_b)+W_("= "+mean_b,1220,690,50,st+1.0,"sans",GREY)
        return g
    return f
A(s(93),SCN_(Tx("Griechisch",960,220,52,s(93),'g'),split("Theo","philus","Gott","Liebe",kk(93,"theophilus")),Tx("„Liebe Gottes“",960,880,66,s(94),'m')))
A(s(95),SCN_(Tx("Arabisch",960,190,52,s(95),'g'),Ar("حَبِيبُ اللهِ",560,430,120,kk(95,"habibullah")),Tx("Habibullah",560,590,62,kk(95,"habibullah"),'r'),Tx("der Geliebte Gottes",560,680,44,kk(96,"geliebte"),'g'),Ar("فَضْلُ اللهِ",1360,430,120,kk(95,"fadlullah")),Tx("Fadlullah",1360,590,62,kk(95,"fadlullah"),'r'),Tx("die Gunst Gottes",1360,680,44,kk(96,"gunst"),'g')))
A(s(97),SCN_(Ob("obj_tora_rolle_offen",560,500,400,s(97)),Tx("Im Hebräischen",1380,360,64,s(97)),Tx("Prophetennamen",1380,480,72,kk(98,"namen"),'r'),Tx("mit dem Namen Gottes",1380,570,52,kk(98,"tetragrammaton"),'g'),Tx("darin",1380,640,52,kk(98,"tetragrammaton")+0.3,'g')))
def name_scene(si_a,heb,parts,mean,lbl,tok,orb_=True):
    def f(cv,L):
        st=s(si_a); g=""
        if orb_: orb(300,440,80,T_[0],st)
        g+=W_(lbl,300,600,48,st,"head",INK)
        he(cv,heb,1000,380,180,st+0.2,"middle",(120,70,10))
        x=700
        for i,(a,b) in enumerate(parts):
            xx=760+i*520
            g+=W_(a,xx,600,66,kk(*tok)+i*0.6,"head",RED if i==0 else INK)+W_(b,xx,680,44,kk(*tok)+i*0.6+0.2,"sans",GREY)
        g+=W_(mean,1000,860,66,kk(*tok)+1.2,"marker",RED)
        return g
    return f
A(s(99),SCN_(name_scene(99,"יְהוֹשֻׁעַ",[("Jeho","= JHWH"),("schua","= Rettung")],"„Die Rettung JHWHs“","Jesus / Isa",(100,"rettung"))))
A(s(102),SCN_(name_scene(102,"אֵלִיָּהוּ",[("Eli","= mein Gott"),("jahu","= JHWH")],"„Mein Gott ist JHWH“","Elija / Ilyas",(103,"gott"))))
A(s(104),SCN_(name_scene(104,"זְכַרְיָה",[("Zachar","= gedenken"),("ja","= JHWH")],"„Das Gedenken JHWHs“","Zacharias",(104,"gedenken"))))
A(s(105),SCN_(name_scene(105,"יוֹחָנָן",[("Jo","= JHWH"),("chanan","= Gnade")],"„Die Gnade Gottes“","Jochanan / Yahya",(105,"gnade"))))
def four(si0,si1):
    def f(cv,L):
        g=W_("Alle im Koran bestätigt",960,170,56,s(si0),"head",INK)
        N=[("زَكَرِيَّا","Zakariyya"),("يَحْيَى","Yahya"),("عِيسَى","Isa"),("إِلْيَاس","Ilyas")]
        for i,(a,b) in enumerate(N):
            x=300+i*440; st=s(si0)+0.4+i*0.4; orb(x,360,60,T_[0],st); ar(cv,a,x,530,80,st,"middle"); g+=W_(b,x,640,48,st,"head",RED)
        g+=W_("in EINEM einzigen Vers",960,850,72,kk(si1,"einzigen"),"head",RED)
        return g
    return f
A(s(106),SCN_(four(106,107)))
A(s(108),SCN_(Sp("skeptiker_anzug",520,1010,800,s(108)),Tx("„Zufall?“",1380,420,110,kk(108,"zufall"),'mr'),Tx("Ich glaube:",1380,600,52,s(109),'g'),Tx("KEIN Zufall.",1380,700,90,kk(109,"kein"),'r')))
A(s(110),SCN_(Fg("gk_zeigefinger_hoch",s(110)),Fl("Allah bringt",380,72,s(110)),Fl("all diese Namen",480,72,kk(110,"namen")),Fl("zusammen.",580,80,kk(110,"zusammenbringt"),'r'),narr=True))
A(s(111),SCN_(Lb("SURAH AL AN'AM 6:85",130,s(111)),Bl("b_an85",s(111),HLs("b_an85",0,kk(111,"wa",0,0.3),end_(111)))))
def rows(items,si_end=None):
    def f(cv,L):
        g=""
        for i,(arn,dn,heb,mean,st) in enumerate(items):
            y=260+i*190
            orb(240,y,45,T_[0],st); ar(cv,arn,470,y,70,st,"middle"); g+=W_(dn,470,y+80,36,st,"head",INK)
            g+=W_("=",760,y+20,60,st+0.2,"head",GREY)
            he(cv,heb,1010,y,80,st+0.3,"middle",(120,70,10))
            g+=W_(mean,1450,y+20,52,st+0.4,"head",RED)
        return g
    return f
A(s(112),SCN_(rows([("زَكَرِيَّا","Zakariyya","זְכַרְיָה","Gedenken Gottes",s(112)),("يَحْيَى","Yahya","יוֹחָנָן","Gnade Gottes",s(113)),("عِيسَى","Isa","יְהוֹשֻׁעַ","Rettung JHWHs",s(114))])))
A(s(115),SCN_(rows([("إِلْيَاس","Ilyas","אֵלִיָּהוּ","Mein Gott ist JHWH",s(115))]),Ar("كُلٌّ مِّنَ الصَّالِحِينَ",960,620,110,s(117)),Tx("„Alle gehörten zu den Rechtschaffenen.“",960,790,56,s(118),'m')))
# ---------- WORTSPIEL ----------
A(sec(119),SCN_(Lb("BELEG 4: SURAH MARYAM",180,sec(119)),Ob("obj_quran_buch_gold",960,520,400,sec(119)+0.3),Tx("Das Wortspiel",960,850,96,s(119),'r')))
A(s(120),SCN_(Ob("obj_koran_auf_rahl",560,500,420,s(120)),Tx("Der Urheber des Korans",1380,400,60,kk(120,"urheber")),Tx("kennt das Hebräische.",1380,500,66,kk(120,"hebräische"),'r'),He("עִבְרִית",1380,660,110,kk(120,"hebräische"))))
A(s(121),SCN_(Sp("skeptiker_anzug",520,1010,800,s(121)),Tx("Die Skeptiker sagen:",1380,260,48,s(121),'g'),Tx("„Muhammad",1300,370,62,kk(121,"muhammad"),'m'),Ar("ﷺ",1600,355,56,kk(121,"sallallahu")),Tx("hat die Namen nur übernommen.“",1380,460,46,kk(121,"übernommen"),'m'),Tx("„Er wusste nicht,",1380,600,56,s(122),'mr'),Tx("was JHWH ist.“",1380,690,56,kk(123,"jahwe"),'mr')))
A(s(124),SCN_(Ob("obj_quran_buch_gold",960,420,360,s(124)),Tx("Wir glauben: Der Urheber ist Allah.",960,720,62,s(124)),Tx("Und Er weiss es.",960,820,62,kk(124,"weiss"),'r')))
A(s(125),SCN_(Sp("fig_spoetter_lacht",520,1010,720,s(125)),Tx("„Er hat nur etwas",1380,400,60,kk(125,"aufschnappt",0,1.0),'m'),Tx("aufgeschnappt.“",1380,490,66,kk(125,"aufschnappt"),'mr'),Tx("Dann schau dir das an:",1380,660,52,kk(125,"zeige"),'g')))
A(s(126),SCN_(Tx("EIN WORTSPIEL",960,220,90,s(126),'r'),Tx("mit dem Hebräischen",960,320,52,kk(126,"hebräischen"),'g'),Ar("ذِكْرُ",620,560,170,s(127)),Tx("dhikr",620,730,56,s(127)),He("זָכַר",1300,560,170,s(127)+0.5,(120,70,10)),Tx("zachar",1300,730,56,s(127)+0.5),Tx("klug, spannend, beeindruckend",960,880,48,s(128),'g')))
A(s(129),SCN_(Sp("mihrab_licht",560,1000,640,s(129)),Or(560,520,70,s(129)+0.5),Tx("Surah Maryam",1380,380,90,kk(129,"maryam"),'r'),Tx("Die frohe Botschaft",1380,520,52,kk(129,"ankündigung")),Tx("von Yahya an Zakariyya",1380,600,52,kk(129,"yahya"),'g')))
A(s(130),SCN_(Ar("كٓهيعٓصٓ",960,400,220,s(130)),Tx("Kaf Ha Ya Ain Sad",960,640,72,s(130),'r'),Tx("die abgetrennten Buchstaben",960,760,52,s(131),'g'),Tx("al huruf al muqatta'a",960,840,44,kk(131,"huruf"),'m')))
A(s(132),SCN_(Lb("SURAH MARYAM 19:1 BIS 2",130,s(132)),Bl("b_m2",s(132),HLs("b_m2",0,kk(132,"dhikru"),end_(134))+HLs("b_m2",1,kk(134,"zakariyya"),end_(134)+0.5))))
A(s(135),SCN_(Tx("Zakariyya auf Hebräisch?",960,180,56,s(135),'g'),He("זְכַרְיָה",960,400,200,s(135)+0.4,(120,70,10)),Tx("Zachar",760,620,72,s(136),'r'),Tx("= gedenken",760,700,44,s(136),'g'),Tx("ja",1180,620,72,s(137)),Tx("= JHWH",1180,700,44,s(137),'g'),Tx("„Das Gedenken JHWHs“",960,860,66,kk(137,"gedenken"),'mr')))
def vergleich(cv,L):
    g=W_("Der Vers:",560,200,48,s(138),"sans",GREY)
    ar(cv,"ذِكْرُ رَحْمَتِ رَبِّكَ",560,380,90,s(138),"middle"); g+=W_("„Gedenken an die",560,540,52,kk(138,"gedenken"),"marker",INK)+W_("Barmherzigkeit",560,610,52,kk(138,"barmherzigkeit"),"marker",INK)
    g+=W_("Der Name:",1360,200,48,s(139),"sans",GREY)
    ar(cv,"زَكَرِيَّا",1360,380,110,s(139),"middle",(214,40,40)); g+=W_("„Gedenken JHWHs“",1360,560,62,kk(139,"gedenken"),"marker",RED)
    return g
A(s(138),SCN_(vergleich))
A(s(140),SCN_(Fg("ueberrascht_ausrufezeichen",s(140)),Fl("Siehst du?",380,90,s(140)),Fl("Ein Wortspiel!",500,90,s(141),'r'),Fl("Der Urheber weiss, was",640,52,s(142),'g'),Fl("Zakariyya bedeutet.",710,52,kk(142,"zakariyya"),'g'),narr=True))
A(s(143),SCN_(Ar("ذِكْرُ رَحْمَتِ رَبِّكَ عَبْدَهُ زَكَرِيَّا",960,420,110,s(143)),Tx("Dhikru rahmati rabbika abdahu Zakariyya",960,610,52,s(143),'m'),Tx("Subhana rabbiyal a'la",960,780,72,s(144),'r')))
A(s(145),SCN_(Sp("skeptiker_anzug",520,1010,800,s(145)),Tx("Noch nicht fertig.",1380,400,72,s(145)),Tx("„Nur ein Zufall?“",1380,540,80,kk(146,"zufall",1),'mr')))
A(s(149),SCN_(Lb("SURAH MARYAM 19:12 BIS 13",130,s(149)),Bl("b_m12",s(149),HLs("b_m12",0,s(149)+1.0,kk(149,"khudhil",0,0))+HLs("b_m12",1,kk(149,"hananan"),end_(150)+0.4))))
A(s(151),SCN_(Ar("وَحَنَانًا مِّن لَّدُنَّا",960,380,150,s(151),(214,40,40)),Tx("wa hananan min ladunna",960,560,60,kk(151,"hananan")),Tx("Yahya ist eine Gnade von Ihm.",960,700,62,s(152)),Tx("Ein Hanan: Güte, Gnade",960,800,52,s(153),'g')))
A(s(155),SCN_(Tx("Und was bedeutet der Name Yahya?",960,180,52,s(155),'g'),Ar("يَحْيَى",560,420,170,s(155)+0.3),Tx("Yahya",560,600,62,s(155)+0.3),Tx("=",960,420,110,s(156),'r'),He("יוֹחָנָן",1360,420,170,s(156),(120,70,10)),Tx("Jochanan",1360,600,62,s(156)),Tx("„Die Gnade JHWHs“",960,820,72,kk(156,"gnade"),'mr')))
A(s(158),SCN_(Ar("حَنَانًا",560,420,170,s(158)),Tx("hanan = Gnade",560,600,56,kk(158,"gnade",0,0.3)),He("חָנַן",1360,420,170,s(158)+0.5,(120,70,10)),Tx("chanan = Gnade",1360,600,56,kk(158,"gnade",0,0.1)),Tx("Allah weiss, woraus der Name besteht.",960,800,52,kk(159,"allah"),'r'),Tx("Er kennt das Hebräische ganz genau.",960,890,48,s(160),'g')))
# ---------- GROESSTER NAME ----------
A(sec(161),SCN_(Lb("BELEG 5: DER GRÖSSTE NAME",180,sec(161)),Or(960,480,130,sec(161)+0.3),Tx("Die deutlichste Überlieferung",960,800,72,s(163),'r'),Ar("ﷺ",1180,470,70,kk(163,"sallallahu")),Tx("Bleib dran.",960,900,48,s(164),'g')))
A(s(165),SCN_(Ob("obj_hadithbuecher",560,480,400,s(165)),Tx("Sunan at Tirmidhi",1380,380,72,kk(165,"tirmidhi")),Tx("Nr. 3478",1380,480,80,kk(165,"tirmidhi")+0.5,'r'),Tx("„Der grösste Name Allahs",1380,640,52,kk(165,"grösste"),'m'),Tx("ist in diesen zwei Versen“",1380,720,52,kk(165,"versen"),'m')))
A(kk(165,"euer",0,0.6),SCN_(Lb("SUNAN AT TIRMIDHI 3478",130,kk(165,"euer",0,0.6)),Bl("b_tirm",kk(165,"euer",0,0.6),HLs("b_tirm",0,kk(165,"euer",0,0.6),kk(165,"euer",0,0.2))+HLs("b_tirm",1,kk(165,"keinen"),end_(165)+0.2)+HLs("b_tirm",2,s(166)+1.0,end_(166)+0.4))))
A(s(167),SCN_(Tx("Auf Deutsch:",560,360,60,s(167),'g'),Tx("nichts Besonderes",560,460,62,kk(167,"nichts")),Tx("Auf Arabisch:",1360,360,60,s(168),'g'),Tx("etwas Interessantes!",1360,460,62,kk(168,"interessantes"),'r'),Sy("lupe",960,640,200,s(169)),Tx("Was haben beide Verse gemeinsam?",960,900,56,s(169),'r')))
A(s(171),SCN_(Lb("SURAH AL BAQARA 2:163",170,s(171)),Ar("وَإِلَٰهُكُمْ إِلَٰهٌ وَاحِدٌ لَّا إِلَٰهَ إِلَّا هُوَ الرَّحْمَٰنُ الرَّحِيمُ",960,420,80,kk(171,"wa")),Tx("Wa ilahukum ilahun wahid, la ilaha illa huwar Rahmanur Rahim",960,600,36,kk(171,"wa"),'m'),Lb("SURAH AL IMRAN 3:2",720,s(172)),Ar("اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ",960,860,80,kk(172,"allahu"))))
A(s(173),SCN_(Tx("Was ist gemeinsam?",960,200,60,s(173),'g'),Ar("هُوَ",960,430,240,s(174),(214,40,40)),Tx("HUWA",960,700,110,s(174),'r'),Tx("= ER",960,850,72,s(175)),Tx("Er ist. In der 3. Person.",960,940,48,s(176),'g')))
A(s(178),SCN_(Ar("هُوَ",560,440,260,s(178),(214,40,40)),Tx("Huwa = Er ist",560,660,56,s(178)),Tx("=",960,440,120,kk(178,"esra"),'r'),He(YHWH,1360,440,220,kk(178,"esra"),(120,70,10)),Tx("JHWH = Er ist",1360,660,56,kk(178,"jahwe")),Tx("Genau wie Ibn Esra sagt.",960,860,56,kk(178,"esra"),'g')))
A(s(179),SCN_(Ar("لَا إِلَٰهَ إِلَّا هُوَ",960,380,150,s(179)),Tx("la ilaha illa huwa",960,560,62,kk(179,"la")),Tx("Der grösste Name Gottes:",960,720,60,s(180)),Tx("HUWA",960,840,110,kk(180,"huwa"),'r')))
A(s(181),SCN_(Sp("skeptiker_anzug",520,1010,800,s(181)),Tx("„Sagst du das nur selbst?“",1380,400,56,s(181),'m'),Tx("NEIN.",1380,540,110,s(182),'r'),Tx("Das sagen die Gelehrten.",1380,680,56,s(183))))
A(s(184),SCN_(Sp("manuskript_offen",600,880,400,s(184)),Tx("Ibn Hajar al Asqalani",1400,380,60,kk(184,"hajar")),Tx("Fath al Bari",1400,470,72,kk(184,"fath"),'r'),Tx("Die erste Meinung:",1400,620,48,s(185),'g'),Tx("Der grösste Name ist HUWA",1400,700,52,kk(185,"huwa"),'r')))
def liste(cv,L):
    g=W_("Vergleich die zwei Verse:",960,170,52,s(187),"sans",GREY)
    it=[("ar Rahman",188,"rahman"),("ar Rahim",188,"rahim"),("al Hayy",189,"hayy"),("al Qayyum",189,"qayyum")]
    for i,(t,si,tk) in enumerate(it):
        x=360+(i%2)*620; y=330+(i//2)*170; st=kk(si,tk)
        g+=W_(t,x+190,y+20,56,st,"head",INK); O(cv,"obj_rotes_x",x-60,y,90,st,1)
    st=s(190); ar(cv,"هُوَ",960,780,170,st,"middle",(214,40,40)); g+=W_("HUWA",1180,800,90,st,"head",RED); O(cv,"obj_gruener_haken",700,780,120,st,1)
    return g
A(s(186),SCN_(Tx("Sehr naheliegend.",960,900,48,s(186),'g'),liste))
A(s(191),SCN_(*TAFEL(560,480,460,s(191)),Tx("Und genau das",1380,400,60,s(191),'g'),Tx("bedeutet JHWH:",1380,490,66,kk(191,"jahwe")),Tx("ER IST",1380,630,110,kk(191,"bedeutet"),'r')))

# ---------- ZUSAETZLICHE SCHNITTE ----------
A(s(2),SCN_(Fg("gk2_schulterzucken",s(2)),Fl("Viele sind verwirrt",380,72,s(2)),Fl("und fragen danach.",480,72,kk(2,"fragen"),'r'),narr=True))
A(kk(21,"übersetzungen",0,0.6),SCN_(Ob("obj_bibel",560,500,400,kk(21,"übersetzungen",0,0.5)),Tx("In Übersetzungen:",1380,380,52,kk(21,"übersetzungen",0,0.4),'g'),Tx("HERR",1380,540,150,kk(21,"herr"),'r'),Tx("in Grossbuchstaben",1380,670,52,kk(21,"grossbuchstaben"),'g')))
A(s(27),SCN_(Sp("dornbusch",960,900,520,s(27)),Tx("„Ich bin der ewig Lebende.“",960,980,62,s(27),'mr')))
A(kk(34,"adonai",0,0.6),SCN_(He("אֲדֹנָי",960,380,220,kk(34,"adonai",0,0.5),(120,70,10)),Tx("traditionell gelesen als",960,600,52,kk(34,"adonai",0,0.4),'g'),Tx("ADONAI",960,710,110,kk(34,"adonai"),'r'),Tx("der Herrscher, der Herr",960,830,56,kk(34,"herrscher"),'g')))
A(s(56),SCN_(Ob("obj_bibel",560,480,380,s(56)),Ob("obj_rotes_fragezeichen",820,330,160,s(56)+0.3),Tx("Ein Name aus",1380,380,56,s(56),'g'),Tx("verfälschten Schriften?",1380,480,66,kk(56,"verfälschten"),'r'),Tx("Den Allah selbst",1380,620,52,kk(56,"selbst",0,1.0)),Tx("nicht bestätigt hat?",1380,700,52,kk(56,"bestätigt"))))
A(s(68),SCN_(Ar("يَا حَيُّ يَا قَيُّومُ",960,400,190,s(68),(214,40,40)),Tx("„O Ewiglebender,",960,640,80,s(68),'m'),Tx("o Beständiger.“",960,750,80,kk(68,"beständiger"),'mr')))
A(s(70),SCN_(Ar("يَا حَيُّ يَا قَيُّومُ",960,300,120,s(70)),Tx("Ya Hayyu ya Qayyum",960,440,52,s(70)),Tx("= auf Hebräisch",960,560,56,kk(70,"hebräisch"),'g'),He("אֶהְיֶה אֲשֶׁר אֶהְיֶה",960,720,140,kk(70,"ehje"),(120,70,10)),Tx("Ehje ascher ehje",960,880,62,kk(70,"ehje"),'r')))
A(s(76),SCN_(Tx("Die Bedeutung ist wieder:",960,240,56,s(76),'g'),Ar("يَا حَيُّ يَا قَيُّومُ",960,480,190,kk(76,"ya"),(214,40,40)),Tx("Ya Hayyu ya Qayyum",960,720,72,kk(76,"ya")),Tx("auf Arabisch",960,820,48,kk(76,"arabisch"),'g')))
A(s(81),SCN_(Or(960,380,120,s(81)),Tx("„Ich werde sein,",960,650,80,s(81),'m'),Tx("der ich sein werde,",960,750,80,kk(81,"werde",0,0.6),'m'),Tx("hat mich zu euch geschickt.“",960,860,62,kk(81,"geschickt"),'mr')))
A(s(83),SCN_(Sp("manuskript_offen",960,700,380,s(83)),Tx("Der Bericht geht weiter.",960,860,66,s(83),'g')))
A(s(107),SCN_(Ob("obj_koran_auf_rahl",560,480,420,s(107)),Tx("Alle diese Namen",1380,380,62,s(107)),Tx("in EINEM",1380,500,100,kk(107,"einzigen",0,0.6),'r'),Tx("einzigen Vers",1380,620,72,kk(107,"einzigen"),'r')))
A(s(114),SCN_(name_scene(114,"יְהוֹשֻׁעַ",[("Jeho","= JHWH"),("schua","= Rettung")],"„Die Rettung JHWHs“","Isa",(114,"rettung"))))
A(s(117),SCN_(Ar("كُلٌّ مِّنَ الصَّالِحِينَ",960,420,150,s(117)),Tx("kullun minas salihin",960,620,66,s(117),'r'),Tx("„Alle gehörten zu den Rechtschaffenen.“",960,760,56,s(118),'m')))
A(s(122),SCN_(Sp("fig_aeltester_spott",520,1010,760,s(122)),Tx("„Er wusste nicht,",1380,400,66,s(122),'mr'),Tx("was sie bedeuten.“",1380,500,66,kk(122,"bedeuten"),'mr'),Tx("„Und nicht, was JHWH ist.“",1380,660,56,s(123),'m')))
A(kk(125,"zeige",0,0.6),SCN_(Ob("obj_quran_buch_gold",960,400,360,kk(125,"zeige",0,0.5)),Tx("Ein sprachliches",960,680,80,kk(125,"zeige",0,0.3)),Tx("WUNDER",960,800,120,kk(125,"wunder"),'r')))
A(s(127),SCN_(Ar("ذِكْرُ",560,440,190,s(127)),Tx("dhikr = Gedenken",560,640,56,s(127)),He("זָכַר",1360,440,190,s(127)+0.5,(120,70,10)),Tx("zachar = gedenken",1360,640,56,s(127)+0.5),Tx("Er kennt das Hebräische so genau,",960,820,52,kk(127,"genau"),'g'),Tx("dass Er ein Wortspiel macht.",960,900,60,kk(127,"wortspiel"),'r')))
A(kk(129,"ankündigung",0,0.6),SCN_(Or(560,420,100,kk(129,"zakariyya",0,0.5),"Zakariyya"),Or(1360,420,70,kk(129,"yahya",0,0.4),"Yahya"),Tx("Die Ankündigung der Geburt",960,780,62,kk(129,"ankündigung",0,0.4)),Tx("von Yahya an seinen Vater",960,870,52,kk(129,"vater"),'r')))
A(s(134),SCN_(Ar("ذِكْرُ رَحْمَتِ رَبِّكَ عَبْدَهُ زَكَرِيَّا",960,380,100,s(134)),Tx("„Das Gedenken an die Barmherzigkeit",960,580,56,kk(134,"gedenken"),'m'),Tx("deines Herrn gegenüber Seinem Diener",960,660,52,kk(134,"herrn"),'m'),Tx("Zakariyya.“",960,760,80,kk(134,"zakariyya"),'mr')))
A(kk(147,"zakariyya",0,0.8),SCN_(Lb("SURAH MARYAM 19:7",130,kk(147,"zakariyya",0,0.7)),Bl("b_m7",kk(147,"zakariyya",0,0.7),HLs("b_m7",0,kk(147,"yahya",1),end_(148)))))
A(s(147),SCN_(Tx("Noch ein Zufall?",960,220,56,s(147),'g'),Or(960,450,110,s(147)+0.3),Tx("Die Ankündigung von Yahya",960,720,66,kk(147,"ankündigung"),'r')))
A(s(153),SCN_(Ar("حَنَانًا",960,420,240,s(153),(214,40,40)),Tx("Hanan",960,660,96,s(153)),Tx("= Güte, Gnade",960,770,62,s(154),'r')))
A(s(159),SCN_(Or(560,440,110,s(159),"Yahya"),Tx("Allah sagt:",1380,360,52,s(159),'g'),Tx("Yahya wird eine",1380,460,66,kk(159,"yahya")),Tx("Gnade von Ihm sein.",1380,560,66,kk(159,"gnade"),'r'),Ar("حَنَانًا مِّن لَّدُنَّا",1380,720,80,kk(159,"hananan"))))
A(s(160),SCN_(Ob("obj_quran_buch_gold",560,480,400,s(160)),He("עִבְרִית",1380,380,110,s(160)),Tx("Der Urheber des Korans",1380,540,56,kk(160,"urheber")),Tx("kennt das Hebräische",1380,630,62,kk(160,"hebräische"),'r'),Tx("ganz genau.",1380,720,62,kk(160,"genau"),'r')))
A(s(163),SCN_(Fg("gk_zeigefinger_hoch",s(163)),Fl("Eine Überlieferung",380,66,s(163)),Fl("des Propheten ﷺ",470,66,kk(163,"propheten"),'r'),Fl("die deutlichste.",600,60,kk(163,"deutlichste")),Fl("Bleib dran.",720,56,s(164),'g'),narr=True))
A(kk(165,"grösste",0,0.6),SCN_(Or(560,420,110,kk(165,"gesandte",0,0.5)),Ar("ﷺ",760,400,60,kk(165,"sallallahu")),Ar("اسْمُ اللَّهِ الأَعْظَمُ",1360,380,110,kk(165,"grösste",0,0.5)),Tx("„Der grösste Name Allahs",1360,560,56,kk(165,"grösste"),'m'),Tx("ist in diesen zwei Versen.“",1360,640,56,kk(165,"versen"),'mr')))
A(s(166),SCN_(Lb("SURAH AL IMRAN 3:1 BIS 2",170,s(166)),Ar("الٓمٓ ، اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ",960,460,100,s(166)+0.5),Tx("„Allah, es gibt keinen Gott ausser Ihm,",960,640,56,kk(166,"allah"),'m'),Tx("dem Lebendigen, dem Beständigen.“",960,720,56,kk(166,"lebendigen"),'m')))
A(s(169),SCN_(Sy("lupe",560,420,280,s(169)),Tx("Was haben beide Verse",1380,400,62,s(169)),Tx("gemeinsam?",1380,500,90,kk(169,"gemeinsam"),'r'),Tx("Der grösste Name steckt in beiden.",1380,660,44,s(170),'g')))
A(s(172),SCN_(Lb("SURAH AL IMRAN 3:2",170,s(172)),Ar("اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ",960,450,110,kk(172,"allahu")),Tx("Allahu la ilaha illa huwal Hayyul Qayyum",960,640,48,kk(172,"allahu"),'m')))
A(s(185),SCN_(Ar("هُوَ",560,440,260,s(185),(214,40,40)),Tx("Ibn Hajar nennt als",1380,380,52,s(185),'g'),Tx("erste Meinung:",1380,460,52,kk(185,"erste"),'g'),Tx("Der grösste Name",1380,580,66,kk(185,"grösste")),Tx("ist HUWA",1380,680,90,kk(185,"huwa"),'r')))

# ---------- ERGEBNIS ----------
def drei(cv,L):
    g=lab("DAS ERGEBNIS",960,180,48,sec(192),anchor="middle")
    for i,(n,t,st) in enumerate([("obj_quran_buch_gold","Koran",s(192)),("obj_hadithbuecher","Hadith",s(193)),("gelehrter_tafsir","Gelehrte",s(194))]):
        x=420+i*540
        if n=="gelehrter_tafsir": put_st(cv,"posen",n,x,640,300,T_[0],st,zone=False,float_amp=1)
        else: O(cv,n,x,470,280,st)
        g+=W_(t,x,740,66,st+0.1,"head",RED)
    g+=W_("kommen zum selben Ergebnis",960,880,56,kk(194,"ergebnis"),"head",INK)
    return g
A(sec(192),SCN_(drei))
A(s(195),SCN_(*TAFEL(560,480,460,s(195)),Tx("Ich glaube:",1380,360,56,s(195),'g'),Tx("Das war der Name,",1380,460,66,kk(195,"name")),Tx("den Gott den Kindern",1380,550,56,kk(195,"kindern"),'g'),Tx("Israels offenbart hat.",1380,640,66,kk(195,"offenbart"),'r')))
A(s(196),SCN_(Tx("Die wahre Aussprache?",960,300,72,s(196)),Ar("اللهُ أَعْلَمُ",960,500,170,kk(196,"allah")),Tx("Allah weiss es am besten.",960,690,66,kk(196,"allah"),'r'),Tx("Darauf gehen wir nicht ein.",960,820,48,s(197),'g')))
A(s(198),SCN_(Fg("gk_hand_am_herz_zeigt",s(198)),Fl("Du musst nicht",380,72,s(198)),Fl("zustimmen.",470,72,kk(198,"zustimmen"),'r'),Fl("Mein Ergebnis aus den Belegen,",620,48,s(199),'g'),Fl("die mich erreicht haben.",690,48,kk(199,"erreicht"),'g'),narr=True))
A(s(200),SCN_(Or(960,420,130,s(200)),Tx("Ich hoffe, du hast etwas gelernt.",960,700,62,s(200)),Tx("Danke fürs Zuschauen!",960,810,72,s(201),'r')))
A(s(202)-0.3,SCN_(Ar("وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ",960,380,100,s(202)-0.2),Tx("Wassalamu alaykum",960,600,84,s(202)),Tx("wa rahmatullahi wa barakatuh",960,710,62,s(202)+0.4,'mr')))
END_S=SAT[-1]["e"]+1.0
def sEND(cv,T,t,d,side):
    C(T)
    g=label_box("QUELLEN",160,120,58,T,END_S+0.2,fill=RED)
    src=[("2. Mose 3:14 bis 15","Lutherbibel 1912 / hebräisch: sefaria.org"),("Ibn Esra zu 2. Mose 3:15","sefaria.org (eigene Übersetzung)"),
         ("Ibn Aschur, at Tahrir wat Tanwir · al Qurtubi zu 27:40","tafsir.app"),("Surah Al An'am 6:85 · Surah Maryam 19:1 bis 13","Übersetzung Bubenheim, quranenc.com"),
         ("Sunan at Tirmidhi 3478 · Ibn Hajar, Fath al Bari","sunnah.com")]
    for i,(a,b) in enumerate(src):
        y=250+i*120
        g+=fade(txt(f"{i+1}",160,y+10,44,"head",RED),T,END_S+0.4+i*0.15)
        g+=fade(txt(a,220,y,34,"head",INK)+txt(b,220,y+44,26,"sans",GREY),T,END_S+0.4+i*0.15)
    g+=fade(txt("Figuren sind symbolisch. Propheten werden nicht gezeigt, nur Licht.",160,900,28,"sans",GREY),T,END_S+1.2)
    g+=fade(label_box("einfach.dawah",160,990,50,T,END_S+1.5),T,END_S+1.5)
    return g,"none"
P_.sort(key=lambda x:x[0])
starts=[0.0]+[p[0] for p in P_[1:]]
sides=["L" if i%3!=1 else "R" for i in range(len(P_))]
SCN=[(starts[i], starts[i+1] if i+1<len(P_) else END_S, P_[i][1], sides[i]) for i in range(len(P_))]
SCN.append((END_S,END_S+6.0,sEND,"C"))
END=END_S+6.0
PLAN=[(0,p[1]) for p in P_]
HARDCUT=set(); NOZOOM=set()
