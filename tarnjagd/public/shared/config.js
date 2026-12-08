// Alle Spielregeln an einem Ort. Zahlen hier ändern = Spiel ändert sich.
export const CONFIG = {
  maxPlayers: 10,
  roundTime: 480,        // 8 Minuten pro Runde
  hideTime: 180,         // 3 Minuten Versteckzeit
  itemInterval: 150,     // alle 2:30 ein Item
  endTime: 12,           // Sekunden Ergebnis-Bildschirm
  maxHp: 100,
  damage: 3,             // Schaden pro Schuss
  maxAmmo: 56,
  fireInterval: 0.12,    // Sekunden zwischen Schüssen (Dauerfeuer)
  maxItems: 3,
  shootRange: 120,
  transformRange: 7,
  transformCooldown: 1.5,
  seekerSpeed: 6,
  hiderSpeed: 5.5,
  jumpSpeed: 7.5,
  gravity: 22,
  netRate: 15,           // Netzwerk-Updates pro Sekunde
};

export const ITEMS = {
  ammo:     { team: 'seeker', name: 'Unendliche Munition', icon: '∞',  duration: 20, desc: '20 Sek. Munition ohne Ende' },
  speed:    { team: 'seeker', name: 'Schnelligkeit',       icon: '⚡', duration: 15, desc: '15 Sek. viel schneller' },
  vision:   { team: 'seeker', name: 'Versteck-Visier',     icon: '👁', duration: 15, desc: '15 Sek. getarnte Spieler leuchten rot' },
  immune:   { team: 'hider',  name: 'Immunitäts-Trank',    icon: '🛡', duration: 10, desc: '10 Sek. kein Schaden, kein Treffer-Signal' },
  disguise: { team: 'hider',  name: 'Sucher-Trank',        icon: '🎭', duration: 30, desc: '30 Sek. siehst du aus wie ein Sucher' },
  swap:     { team: 'hider',  name: 'Teleport-Tausch',     icon: '🌀', duration: 0,  desc: 'Tauscht deine Position mit einem anderen Spieler' },
};

export const SEEKER_ITEMS = Object.keys(ITEMS).filter(k => ITEMS[k].team === 'seeker');
export const HIDER_ITEMS = Object.keys(ITEMS).filter(k => ITEMS[k].team === 'hider');

export const HUMAN = { radius: 0.35, height: 1.8, eye: 1.6 };
