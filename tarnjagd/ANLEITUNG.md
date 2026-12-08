# Tarnjagd – Anleitung

Ein 3D-Versteckspiel für 2 bis 10 Spieler, auf PC und Handy, direkt im Browser.
Das Spiel ist **nicht öffentlich**: Es läuft auf deinem eigenen PC, und nur wer deinen Link hat, kann mitspielen.

Es gibt zwei Spielarten:

- **🌐 Online mit Freunden:** läuft über den Server auf deinem PC (Schritte 1–3 unten). Mit „Online starten“ bekommst du sogar einen Internet-Link für Freunde. Freie Plätze kann der Host mit COM-Gegnern (Bots) auffüllen.
- **🤖 Gegen COM spielen:** läuft komplett im Browser, ohne Server. Du spielst allein gegen bis zu 9 Bots. Das geht auch über den Handy-Link (siehe „Offline-Version“ unten).

## 1. Einmalig einrichten (auf deinem PC)

1. **Node.js** installieren: https://nodejs.org (die „LTS“-Version)
2. Diesen Ordner `tarnjagd` auf deinen PC holen (z. B. das Repository herunterladen)
3. Im Ordner `tarnjagd` ein Terminal öffnen (Windows: in der Adresszeile vom Explorer `cmd` eintippen) und einmal ausführen:

   ```
   npm install
   ```

## 2. Spiel starten

**Am einfachsten:** im Ordner `tarnjagd` doppelt auf **`Tarnjagd starten.bat`** klicken (Windows) bzw. **`Tarnjagd starten.command`** (Mac).
Beim ersten Mal lädt das die nötigen Dateien, dann öffnet sich das Spiel im Browser. Das schwarze Fenster offen lassen, solange ihr spielt.

Oder im Terminal:

```
npm start
```

Dann siehst du:

```
  Auf diesem PC:      http://localhost:3000
  Im gleichen WLAN:   http://192.168.x.x:3000
```

- **Du selbst:** `http://localhost:3000` im Browser öffnen
- **Freunde im gleichen WLAN** (zu Hause): die `192.168…`-Adresse am Handy oder PC öffnen

Im Menü wählst du deinen Namen und einen von **10 Charakteren**, dann „🌐 Online mit Freunden“.
Der Erste, der beitritt, ist der **Host** 👑. Er wählt die Map, stellt die Zahl der **COM-Gegner** (− / +) und deren Stärke ein (Leicht, Normal, Schwer) und startet die Runde.
Tritt ein Freund bei und das Spiel ist voll, macht automatisch ein Bot Platz.

## Zu zweit im gleichen WLAN (z. B. mit deinem Bruder, auch 1 gegen 1)

1. Auf **einem** Gerät das Spiel starten (Schritt 2). Das kann dein PC oder ein Laptop sein.
2. **Windows-Firewall:** Beim ersten Start fragt Windows, ob Node.js ins Netzwerk darf. **„Private Netzwerke“ anhaken und „Zugriff zulassen“** klicken. Ohne das kann der andere nicht beitreten.
   (Falls du es weggeklickt hast: Windows-Suche → „Firewall“ → „App durch die Firewall zulassen“ → bei „Node.js“ den Haken bei „Privat“ setzen.)
3. Das Fenster zeigt eine Adresse wie `http://192.168.1.23:3000` („Im gleichen WLAN“). Die steht auch unten in der Lobby.
   Diese Adresse öffnet dein Mitspieler am **Laptop oder Handy** im Browser (Chrome, Edge, Firefox oder Safari).
4. Beide geben einen Namen ein, wählen einen Charakter und drücken **🌐 Online mit Freunden**.
5. In der Lobby wählt der Host den Modus **⚔️ 1 gegen 1** und startet.

**1 gegen 1:** Einer sucht, einer versteckt sich. Nach jeder Runde wird getauscht, und der Punktestand zählt mit.
Eine Runde dauert 5 Minuten, davon 1:30 Verstecken, und alle 1:15 gibt es ein Item. Wer sonst noch beitritt, schaut zu.
Bist du allein, spielst du im 1 gegen 1 gegen einen COM-Gegner.

Beide Geräte müssen im **selben WLAN** sein. Gäste-WLANs blockieren oft die Verbindung zwischen Geräten. Dann ins normale WLAN wechseln.

## 3. Mit Freunden über das Internet spielen

### Am einfachsten: „Online starten“
1. Doppelklick auf **`Online starten.bat`** (Windows) bzw. **`Online starten.command`** (Mac).
2. Beim ersten Mal fehlt evtl. das kostenlose Programm **cloudflared**. Das Fenster fragt, ob es installiert werden soll (Windows: mit „J“ bestätigen).
   Alternativ: `cloudflared.exe` von https://github.com/cloudflare/cloudflared/releases herunterladen und in den Ordner `tarnjagd` legen. Mac: `brew install cloudflared`.
3. Im Fenster erscheint **🌐 INTERNET-LINK für Freunde: `https://…trycloudflare.com`**.
   Der Link steht auch in der **Lobby unter „Freunde einladen“**, mit 📋 Kopieren und 💬 WhatsApp-Knopf.
4. Freunde öffnen den Link am Handy oder PC und drücken „🌐 Online mit Freunden“.

Der Link ist zufällig und nicht auffindbar. Er gilt, solange das Fenster offen ist. Beim nächsten Start gibt es einen neuen.

### Alternative: Tailscale (privates Netzwerk, nur für eingeladene Leute)
1. Du und deine Freunde installieren Tailscale (PC und Handy): https://tailscale.com
2. Du lädst sie in dein Tailscale-Netz ein.
3. Sie öffnen `http://<deine-Tailscale-IP>:3000` (die IP steht in der Tailscale-App).

## Offline-Version (gegen COM, z. B. fürs Handy)

```
npm run build:offline
```

Das erzeugt den Ordner `dist/` mit `index.html`, `style.css` und `game.js`. Diese drei Dateien kannst du überall hinlegen, wo statische Webseiten laufen. Dort gibt es nur den Modus „Gegen COM“, weil kein Server dabei ist.

## Regeln

| | |
|---|---|
| Modus | **👥 Teams** (2–10 Spieler, mit COM auffüllbar) oder **⚔️ 1 gegen 1** (siehe oben) |
| Runde | 8 Minuten (1 gegen 1: 5 Minuten) |
| Versteckzeit | 3 Minuten (1 gegen 1: 1:30). In dieser Zeit sehen die Sucher nichts und warten im Spawn |
| Teams | Die Hälfte Sucher, die Hälfte Verstecker. In der Lobby kannst du dir unter **„Dein Team“** Sucher 🔫 oder Verstecker 🎭 wünschen (🎲 Zufall = egal) |
| Verstecker | 100 Leben, verwandeln sich in Objekte der Map, etwas schneller als die Sucher |
| Sucher | 56 Schuss, **2 Schaden** pro Treffer. Nachladen nur im **gelben Kreis** am Spawn |
| Aufgaben | Auf der Map stehen Stationen mit **gelber Lichtsäule** (Sicherung reparieren, Funkspruch senden, Schatz ausgraben, Daten hacken, Ventil aufdrehen). Verstecker gehen hin und halten **E** (Handy: 🔧) gedrückt, ca. 12 Sekunden, zu zweit doppelt so schnell. Beim Arbeiten ist man als Mensch sichtbar, und ein Treffer unterbricht kurz |
| Wiederbeleben | Wer gefunden wird, hinterlässt einen **Geist 👻**. Ein Verstecker hält dort 5 Sekunden **E** gedrückt und holt ihn zurück (mit 50 Leben, einmal pro Runde und Spieler) |
| Sieg | Sucher: alle Verstecker gefunden. Verstecker: **alle Aufgaben erledigt** (sofort), oder bei Zeitende noch jemand am Leben **und** genug Aufgaben geschafft (z. B. 2 von 5, steht oben im Bild) |
| Rennen | **Shift** (Handy: Joystick ganz nach außen). Kostet Ausdauer (blauer Balken), lädt sich beim Gehen wieder auf |
| Items | alle 2:30 Minuten (1 gegen 1: alle 1:15) bekommt jeder ein zufälliges Item (max. 3 im Inventar) |

**Sucher-Items**
- ∞ **Unendliche Munition** – 20 Sekunden ohne Munitionsverbrauch
- ⚡ **Schnelligkeit** – 15 Sekunden 60 % schneller
- 👁 **Versteck-Visier** – 15 Sekunden leuchten alle getarnten Spieler rot

**Verstecker-Items**
- 🛡 **Immunitäts-Trank** – 10 Sekunden kein Schaden. Treffer zeigen dem Sucher keine Rückmeldung, als wärst du ein normales Objekt
- 🎭 **Sucher-Trank** – 30 Sekunden siehst du aus wie ein Sucher (sogar mit dem Namen eines echten Suchers). Du kannst aber trotzdem getroffen werden
- 🌀 **Teleport-Tausch** – tauscht deine Position mit einem zufälligen anderen Spieler

## Steuerung

**PC und Laptop:** WASD laufen · **Shift** rennen · Maus schauen · Linksklick schießen · Leertaste springen · **E** verwandeln (auf ein Objekt zielen) bzw. an Aufgaben/Geistern **gedrückt halten** · **F** Drehung sperren · **Mausrad** Item auswählen · **Rechtsklick** (oder Mausrad-Klick / Q) ausgewähltes Item einsetzen · **1/2/3** Item direkt · **V** Sucher-Ansicht wechseln (Ich-Ansicht ↔ von hinten) · **Tab** Punktestand · **ESC** Pause-Menü mit **„Spiel verlassen“**

**Handy:** links ziehen = laufen (ganz nach außen = rennen) · rechts wischen = schauen · 🔫 schießen · ⤒ springen · 🎭 verwandeln (an Aufgaben wird er zu 🔧 – gedrückt halten) · 🔓 Drehung sperren · **gelber Item-Knopf** setzt dein Item ein (Auswahl unten in der Leiste) · 🎥 Sucher-Ansicht wechseln · ⏸ Pause / Spiel verlassen · ⛶ Vollbild. Am besten im **Querformat** spielen.

Die Kamera ist als Verstecker (und als Sucher in der Ansicht „von hinten“) nah über der Schulter.

## COM-Gegner lernen dazu

Die Bots laufen über eine Wegsuche um Wände herum, hören, wenn jemand an einer Aufgabe arbeitet, bewachen Aufgaben und Geister, machen selbst Aufgaben und holen Mitspieler zurück.
Sie merken sich pro Map, wo Verstecker gefunden wurden und wo sie überlebt haben, und nutzen das in den nächsten Runden.
Gespeichert wird das im Browser (gegen COM) bzw. in der Datei `bot-gedaechtnis.json` neben dem Spiel (Online). Zum Zurücksetzen die Datei löschen.

## Grafik

In der Lobby (und im Startbildschirm) kannst du die **Grafik-Stufe** wählen. Jeder Spieler stellt das für sein eigenes Gerät ein.
Standard ist **Auto**: Das Spiel erkennt die Grafikkarte und wählt die passende Stufe.

| Stufe | Für | Was drin ist |
|---|---|---|
| **Ultra** | Gaming-PC (z. B. GTX 1080) | sehr scharfe Schatten, Umgebungsschatten (AO), Leuchten, Kantenglättung, 16.000 Grasbüschel |
| **Hoch** | guter Laptop | scharfe Schatten, Kantenglättung, 10.000 Grasbüschel, Tiefen-Texturen |
| **Mittel** | einfacher Laptop, gutes Handy (iPhone, neuere Android) | Schatten, Tiefen-Texturen, 5.000 Grasbüschel |
| **Niedrig** | ältere Handys | ohne Schatten und Effekte, weniger Gras |

**Automatische Auflösung:** Fallen die FPS unter das Ziel der Stufe, rechnet das Spiel intern mit kleinerer Auflösung (bis 60 %) und geht wieder hoch, sobald es flüssig läuft.
Unten links siehst du FPS, Stufe und gegebenenfalls die Auflösung. Ist es dir dann zu unscharf, stell eine Stufe runter.

**Tipp für Laptops:** Netzteil anschließen und im Energiemodus „Höchstleistung“ wählen. Im Akku-Betrieb drosseln viele Laptops die Grafik stark.

## Spielregeln ändern

Alle Zahlen (Zeiten, Schaden, Munition, Item-Dauer …) stehen in `public/shared/config.js`.
Die Maps stehen in `public/shared/maps.js`, die Objekte in `public/shared/props.js`.
Die Charaktere stehen in `public/shared/characters.js`, die Bots und ihre Stärke-Stufen in `public/shared/bots.js`.
Die Spielregeln selbst (Runden, Treffer, Items) stecken in `public/shared/game.js`. Sie laufen online auf dem Server und offline im Browser.
