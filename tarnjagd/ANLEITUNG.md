# Tarnjagd – Anleitung

Ein 3D-Versteckspiel für 2 bis 10 Spieler, auf PC und Handy, direkt im Browser.
Das Spiel ist **nicht öffentlich**: Es läuft auf deinem eigenen PC, und nur wer deinen Link hat, kann mitspielen.

Es gibt zwei Spielarten:

- **🌐 Online mit Freunden:** läuft über den Server auf deinem PC (Schritte 1–3 unten). Freie Plätze kann der Host mit COM-Gegnern (Bots) auffüllen.
- **🤖 Gegen COM spielen:** läuft komplett im Browser, ohne Server. Du spielst allein gegen bis zu 9 Bots. Das geht auch über den Handy-Link (siehe „Offline-Version“ unten).

## 1. Einmalig einrichten (auf deinem PC)

1. **Node.js** installieren: https://nodejs.org (die „LTS“-Version)
2. Diesen Ordner `tarnjagd` auf deinen PC holen (z. B. das Repository herunterladen)
3. Im Ordner `tarnjagd` ein Terminal öffnen (Windows: in der Adresszeile vom Explorer `cmd` eintippen) und einmal ausführen:

   ```
   npm install
   ```

## 2. Spiel starten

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

## 3. Mit Freunden über das Internet spielen

Deine Freunde sind nicht in deinem WLAN? Dann brauchst du einen privaten Tunnel. Zwei kostenlose Wege:

### Weg A: Cloudflare Tunnel (am schnellsten)
1. `cloudflared` installieren: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
2. Während das Spiel läuft, in einem **zweiten** Terminal:
   ```
   cloudflared tunnel --url http://localhost:3000
   ```
3. Es erscheint ein Link wie `https://irgendwas-zufaellig.trycloudflare.com`. Diesen Link schickst du deinen Freunden.
   Er ist zufällig und nicht auffindbar. Wenn du das Terminal schließt, ist er weg.

### Weg B: Tailscale (privates Netzwerk, nur für eingeladene Leute)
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
| Runde | 8 Minuten |
| Versteckzeit | 3 Minuten. In dieser Zeit sehen die Sucher nichts und warten im Spawn |
| Teams | zufällig, die Hälfte Sucher und die Hälfte Verstecker (bei 10 Spielern 5 gegen 5) |
| Verstecker | 100 Leben, verwandeln sich in Objekte der Map |
| Sucher | 56 Schuss, 3 Schaden pro Treffer. Nachladen nur im **gelben Kreis** am Spawn |
| Sieg | Sucher: alle Verstecker gefunden. Verstecker: mindestens einer überlebt die 8 Minuten |
| Items | alle 2:30 Minuten bekommt jeder ein zufälliges Item (max. 3 im Inventar) |

**Sucher-Items**
- ∞ **Unendliche Munition** – 20 Sekunden ohne Munitionsverbrauch
- ⚡ **Schnelligkeit** – 15 Sekunden 60 % schneller
- 👁 **Versteck-Visier** – 15 Sekunden leuchten alle getarnten Spieler rot

**Verstecker-Items**
- 🛡 **Immunitäts-Trank** – 10 Sekunden kein Schaden. Treffer zeigen dem Sucher keine Rückmeldung, als wärst du ein normales Objekt
- 🎭 **Sucher-Trank** – 30 Sekunden siehst du aus wie ein Sucher (sogar mit dem Namen eines echten Suchers). Du kannst aber trotzdem getroffen werden
- 🌀 **Teleport-Tausch** – tauscht deine Position mit einem zufälligen anderen Spieler

## Steuerung

**PC:** WASD laufen · Maus schauen · Linksklick schießen · Leertaste springen · **E** verwandeln (auf ein Objekt zielen) · **F** Drehung sperren · **1/2/3** oder **Q** Items · **Tab** Punktestand · **ESC** Maus freigeben

**Handy:** links ziehen = laufen · rechts wischen = schauen · 🔫 schießen (beim Halten auch zielen) · ⤒ springen · 🎭 verwandeln · 🔓 Drehung sperren · Item-Felder antippen · ⛶ Vollbild. Am besten im **Querformat** spielen.

## Grafik

In der Lobby (und im Startbildschirm) kannst du die **Grafik-Stufe** wählen. Jeder Spieler stellt das für sein eigenes Gerät ein:

| Stufe | Für | Was drin ist |
|---|---|---|
| **Hoch** | Gaming-PC (z. B. GTX 1080) | scharfe Schatten, Umgebungsschatten (AO), Leuchten, 16.000 Grasbüschel, Tiefen-Texturen |
| **Mittel** | Laptop, starkes Handy | Schatten, 8.000 Grasbüschel, Tiefen-Texturen |
| **Niedrig** | ältere Handys | ohne Schatten und Effekte, weniger Gras |

Standard: PC = Hoch, Handy = Niedrig. Unten links siehst du die FPS. Ruckelt es, stell eine Stufe runter.

## Spielregeln ändern

Alle Zahlen (Zeiten, Schaden, Munition, Item-Dauer …) stehen in `public/shared/config.js`.
Die Maps stehen in `public/shared/maps.js`, die Objekte in `public/shared/props.js`.
Die Charaktere stehen in `public/shared/characters.js`, die Bots und ihre Stärke-Stufen in `public/shared/bots.js`.
Die Spielregeln selbst (Runden, Treffer, Items) stecken in `public/shared/game.js`. Sie laufen online auf dem Server und offline im Browser.
