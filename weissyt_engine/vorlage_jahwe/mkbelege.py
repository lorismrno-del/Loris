import json,re
from mkbeleg_lib import make
HEF="/usr/share/fonts/truetype/freefont/FreeSerif.ttf"
def nocant(s): return re.sub(r'[֑-ֽ֯׀׃]','',s).replace('־','־')
m={}
ex15=nocant("וַיֹּ֩אמֶר֩ ע֨וֹד אֱלֹהִ֜ים אֶל־מֹשֶׁ֗ה כֹּֽה־תֹאמַר֮ אֶל־בְּנֵ֣י יִשְׂרָאֵל֒ יְהֹוָ֞ה אֱלֹהֵ֣י אֲבֹתֵיכֶ֗ם אֱלֹהֵ֨י אַבְרָהָ֜ם אֱלֹהֵ֥י יִצְחָ֛ק וֵאלֹהֵ֥י יַעֲקֹ֖ב שְׁלָחַ֣נִי אֲלֵיכֶ֑ם זֶה־שְּׁמִ֣י לְעֹלָ֔ם וְזֶ֥ה זִכְרִ֖י לְדֹ֥ר דֹּֽר׃")
ex14=nocant("וַיֹּ֤אמֶר אֱלֹהִים֙ אֶל־מֹשֶׁ֔ה אֶֽהְיֶ֖ה אֲשֶׁ֣ר אֶֽהְיֶ֑ה וַיֹּ֗אמֶר כֹּ֤ה תֹאמַר֙ לִבְנֵ֣י יִשְׂרָאֵ֔ל אֶֽהְיֶ֖ה שְׁלָחַ֥נִי אֲלֵיכֶֽם׃")
m["b_ex14"]=make("b_ex14","14 Gott sprach zu Mose: ICH WERDE SEIN, DER ICH SEIN WERDE. Und sprach: Also sollst du den Kindern Israel sagen: ICH WERDE SEIN hat mich zu euch gesandt. (2. Mose 3:14, Luther 1912)",
 ["ICH WERDE SEIN, DER ICH SEIN WERDE."],arabic=ex14,rfont=HEF,lang="he")
m["b_ex15"]=make("b_ex15","15 Und Gott sprach weiter zu Mose: Also sollst du den Kindern Israel sagen: Der HERR, eurer Väter Gott, der Gott Abrahams, der Gott Isaaks, der Gott Jakobs, hat mich zu euch gesandt. Das ist mein Name ewiglich, dabei soll man mein Gedenken für und für. (2. Mose 3:15, Luther 1912)",
 ["Der HERR, eurer Väter Gott,","der Gott Abrahams, der Gott Isaaks, der Gott Jakobs,","Das ist mein Name ewiglich,"],arabic=ex15,rfont=HEF,lang="he")
m["b_ibnezra"]=make("b_ibnezra","„Ein anderer Name, und er hat die Bedeutung des ersten. Nur steht der eine in der Sprache des Sprechenden [Ehje: erste Person], und dieser in der Sprache eines Einzelnen, der nicht spricht [JHWH: dritte Person].“ (Ibn Esra zu 2. Mose 3:15, sefaria.org, eigene Übersetzung)",
 ["der eine in der Sprache des Sprechenden [Ehje: erste Person],","in der Sprache eines Einzelnen, der nicht spricht [JHWH: dritte Person].“"],
 arabic="ויאמר עוד. שם אחר והיא מטעם הראשון רק האחד על לשון המדבר, וזה לשון יחיד שאינו מדבר",rfont=HEF,lang="he")
m["b_qurtubi"]=make("b_qurtubi","Und Aischa, radiyallahu anha, sagte: Der Prophet ﷺ sagte: „Der grösste Name Allahs, mit dem Asif ibn Barchiya Bittgebet machte, ist: Ya Hayyu ya Qayyum.“ Es wurde gesagt: Und in ihrer Sprache ist das: Ahya scharahiya. (al Qurtubi, Tafsir zu Surah An Naml 27:40, eigene Übersetzung)",
 ["Ya Hayyu ya Qayyum.“","in ihrer Sprache ist das: Ahya scharahiya."],
 arabic="وقالت عائشة رضي الله عنها قال النبي ﷺ إن اسم الله الأعظم الذي دعا به آصف بن برخيا يا حي يا قيوم، قيل وهو بلسانهم، أهيا شراهيا")
m["b_an85"]=make("b_an85","und Zakariyya, Yahya, ’Isa und Ilyas: jeder (von ihnen) gehört zu den Rechtschaffenen; (Surah Al An'am 6:85, Übers. Bubenheim)",
 ["Zakariyya, Yahya, ’Isa und Ilyas:"],arabic="وَزَكَرِيَّا وَيَحۡيَىٰ وَعِيسَىٰ وَإِلۡيَاسَۖ كُلّٞ مِّنَ ٱلصَّٰلِحِينَ")
m["b_m2"]=make("b_m2","Kaf-Ha-Ya-’Ayn-Sad. (Diese Verse sind) zum Gedenken an die Barmherzigkeit deines Herrn zu Seinem Diener Zakariyya. (Surah Maryam 19:1 bis 2, Übers. Bubenheim)",
 ["zum Gedenken","Zakariyya."],arabic="كٓهيعٓصٓ ، ذِكۡرُ رَحۡمَتِ رَبِّكَ عَبۡدَهُۥ زَكَرِيَّآ")
m["b_m7"]=make("b_m7","„O Zakariyya, Wir verkünden dir einen Jungen, dessen Name Yahya ist, wie Wir zuvor noch niemandem Kennzeichen gleich den seinen gegeben haben.“ (Surah Maryam 19:7, Übers. Bubenheim)",
 ["dessen Name Yahya ist,"],arabic="يَٰزَكَرِيَّآ إِنَّا نُبَشِّرُكَ بِغُلَٰمٍ ٱسۡمُهُۥ يَحۡيَىٰ لَمۡ نَجۡعَل لَّهُۥ مِن قَبۡلُ سَمِيّٗا")
m["b_m12"]=make("b_m12","„O Yahya, nimm die Schrift mit (aller) Kraft. Und Wir gaben ihm schon als Kind die Urteilskraft und Mitgefühl von Uns aus und Lauterkeit. Er war gottesfürchtig (Surah Maryam 19:12 bis 13, Übers. Bubenheim)",
 ["„O Yahya,","und Mitgefühl von Uns aus"],arabic="يَٰيَحۡيَىٰ خُذِ ٱلۡكِتَٰبَ بِقُوَّةٖۖ وَءَاتَيۡنَٰهُ ٱلۡحُكۡمَ صَبِيّٗا ، وَحَنَانٗا مِّن لَّدُنَّا وَزَكَوٰةٗۖ وَكَانَ تَقِيّٗا")
m["b_tirm"]=make("b_tirm","Asma bint Yazid berichtet, dass der Prophet ﷺ sagte: „Der grösste Name Allahs ist in diesen zwei Versen: (Euer Gott ist ein einziger Gott, es gibt keinen Gott ausser Ihm, dem Allerbarmer, dem Barmherzigen) und im Anfang von Al Imran (Alif Lam Mim. Allah, es gibt keinen Gott ausser Ihm, dem Lebendigen, dem Beständigen).“ Abu Isa sagt: Dieser Hadith ist hasan sahih. (Sunan at Tirmidhi 3478, eigene Übersetzung)",
 ["Der grösste Name Allahs ist in diesen zwei Versen:","es gibt keinen Gott ausser Ihm,","es gibt keinen Gott ausser Ihm, dem Lebendigen,"],
 arabic="اسْمُ اللَّهِ الأَعْظَمُ فِي هَاتَيْنِ الآيَتَيْنِ (وَإِلَهُكُمْ إِلَهٌ وَاحِدٌ لاَ إِلَهَ إِلاَّ هُوَ الرَّحْمَنُ الرَّحِيمُ) وَفَاتِحَةِ آلِ عِمْرَانَ (الم ، اللَّهُ لاَ إِلَهَ إِلاَّ هُوَ الْحَىُّ الْقَيُّومُ)")
json.dump({k:{"linien":v[0],"phr":v[1]} for k,v in m.items()},open("belege/marker.json","w"))
print("ok")
