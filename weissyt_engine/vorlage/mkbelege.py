import json
from PIL import Image, ImageDraw, ImageFont
from mkbeleg_lib import make
HEF="/usr/share/fonts/truetype/freefont/FreeSerif.ttf"
m={}
m["b_mt23"]=make("b_mt23","2 und sprach: Auf Mose's Stuhl sitzen die Schriftgelehrten und Pharisäer. 3 Alles nun, was sie euch sagen, daß ihr halten sollt, das haltet und tut's; aber nach ihren Werken sollt ihr nicht tun: sie sagen's wohl, und tun's nicht. (Matthäus 23:2 bis 3, Luther 1912)",
 ["Auf Mose's Stuhl sitzen die Schriftgelehrten und Pharisäer.","Alles nun, was sie euch sagen, daß ihr halten sollt, das haltet und tut's;"])
m["b_mt5"]=make("b_mt5","31 Es ist auch gesagt: 'Wer sich von seinem Weibe scheidet, der soll ihr geben einen Scheidebrief.' 32 Ich aber sage euch: Wer sich von seinem Weibe scheidet (es sei denn um Ehebruch), der macht, daß sie die Ehe bricht; und wer eine Abgeschiedene freit, der bricht die Ehe. (Matthäus 5:31 bis 32, Luther 1912)",
 ["der soll ihr geben einen Scheidebrief.'","Ich aber sage euch:","der macht, daß sie die Ehe bricht;","und wer eine Abgeschiedene freit, der bricht die Ehe."])
m["b_gittin"]=make("b_gittin","Bet-Schammai sagen: Man darf sich von seiner Frau nur scheiden lassen, wenn man an ihr etwas Schändliches gefunden hat. Bet-Hillel aber sagen: Auch wenn sie seine Speise anbrennen ließ. R. Akiba sagt: Auch wenn er eine andere gefunden hat, die schöner ist als sie, denn es heißt: „so sei es, wenn sie keine Gunst findet in seinen Augen“. (Mischna Gittin 9:10, Talmud Gittin 90a, dt. Übers. Berlin 1887 bis 1933)",
 ["R. Akiba sagt: Auch wenn er eine andere gefunden hat, die schöner ist als sie,","„so sei es, wenn sie keine Gunst findet in seinen Augen“."],
 arabic="רבי עקיבא אומר אפילו מצא אחרת נאה הימנה. שנאמר והיה אם לא תמצא חן בעיניו",rfont=HEF,lang="he")
m["b_dtn24"]=make("b_dtn24","1 Wenn jemand ein Weib nimmt und ehelicht sie, und sie nicht Gnade findet vor seinen Augen, weil er etwas schändliches an ihr gefunden hat, so soll er einen Scheidebrief schreiben und ihr in die Hand geben und sie aus seinem Haus entlassen. 2 Wenn sie dann aus seinem Hause gegangen ist und hingeht und wird eines andern Weib, ... (Deuteronomium 24:1 bis 2, Luther 1912)",
 ["so soll er einen Scheidebrief schreiben","und wird eines andern Weib,"])
m["b_mk2"]=make("b_mk2","23 Und es begab sich, daß er wandelte am Sabbat durch die Saat; und seine Jünger fingen an, indem sie gingen, Ähren auszuraufen. 24 Und die Pharisäer sprachen zu ihm: Siehe zu, was tun deine Jünger am Sabbat, das nicht recht ist? ... 27 Und er sprach zu ihnen: Der Sabbat ist um des Menschen willen gemacht, und nicht der Mensch um des Sabbat willen. (Markus 2:23 bis 27, Luther 1912)",
 ["was tun deine Jünger am Sabbat, das nicht recht ist?","Der Sabbat ist um des Menschen willen gemacht,"])
json.dump({k:{"linien":v[0],"phr":v[1]} for k,v in m.items()},open("belege/marker.json","w"))
print("ok")
