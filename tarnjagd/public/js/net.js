// Verbindung: online zum eigenen Server (Freunde) oder lokal im Browser (gegen COM, ohne Server).
import { CONFIG } from '../shared/config.js';
import { GameRoom } from '../shared/game.js';
import { store } from './storage.js';

export const ONLINE_AVAILABLE = typeof window.io === 'function';

export function onlineSocket() {
  return window.io({ transports: ['websocket', 'polling'] });
}

const clone = d => (d === undefined ? undefined : JSON.parse(JSON.stringify(d)));

// Gleiche Schnittstelle wie socket.io (on/emit), aber das Spiel läuft hier im Browser.
export class LocalSocket {
  constructor({ bots = 5, difficulty = 'normal' } = {}) {
    this.handlers = {};
    this.id = 'du';
    // Gedächtnis der COM-Spieler (wo Verstecker gefunden wurden / überlebt haben) bleibt im Browser gespeichert
    let memory = {};
    try { memory = JSON.parse(store.get('tj-botmem') || '{}') || {}; } catch { memory = {}; }
    let saveT = 0;
    const onLearn = mem => { clearTimeout(saveT); saveT = setTimeout(() => store.set('tj-botmem', JSON.stringify(mem)), 500); };
    this.room = new GameRoom({ bots, difficulty, memory, onLearn });
    this.conn = { id: this.id, emit: (ev, d) => { const c = clone(d); queueMicrotask(() => this.fire(ev, c)); } };
    this.timer = setInterval(() => this.room.tick(), 1000 / CONFIG.netRate);
    queueMicrotask(() => this.fire('connect'));
  }
  on(ev, fn) { (this.handlers[ev] ||= []).push(fn); return this; }
  fire(ev, d) { for (const fn of this.handlers[ev] || []) fn(d); }
  emit(ev, d) {
    const c = clone(d);
    if (ev === 'join') this.room.join(this.conn, c);
    else this.room.handle(this.id, ev, c);
  }
  disconnect() {
    clearInterval(this.timer);
    this.room.leave(this.id);
    this.handlers = {};
  }
}
