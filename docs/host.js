// Runs a match: whose turn it is, what a shot does, who has won. It runs on one device, the host's (also when playing alone against
// the computer), and tells every device, its own included, through [tell].
import { nature, blaze, cost, kill, KILL_S, QUICK, TANK_S, FOOT, newMatch, unpack, pack, standing, fire, think, weapon, SKIES, TURN_MS, MAX_PITCH, MIN_PITCH, lowest, wager, prize, deal } from './sim.js?v=2701020552';
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : null;
/** How long a match waits for someone who went to another app on their own turn. */
export const PAUSE = 120000;
/** The devil's deal: how long the reels of it turn (nobody hears how it went before they stop), and how long a match that is decided waits for whoever can still make one. */
export const FATE = 4800, LAST = 15000;
export class Host {
  constructor(seats, { map, lives, skill = 1, teams = false, sky = 'any', free = false, endless = false, quick = false, seed = null, blind = true }, tell, from = null) { this.tell = tell; this.quick = free && quick; this.skills = Object.fromEntries(seats.map(s => [s.id, s.skill ?? skill])); this.w = from ? unpack(from.d) : newMatch(seed ?? Math.random() * 4294967296 >>> 0, map, seats, { free, endless, blind, lives, teams: teams && seats.length > 2 && new Set(seats.map((s, i) => s.team ?? i % 2)).size > 1, sky: map === 'glitch' ? 'day' : sky === 'any' ? SKIES[Math.random() * SKIES.length | 0][0] : sky }); this.away = new Set(); this.tries = {}; this.n = from ? from.n : 0; if (from) { this.last = from.last; this.tries = from.tries; } this.since = from ? from.since || 0 : 0; this.turn = null; this.timers = new Set(); this.fates = 0; for (const p of this.w.players) if (p.rise) this.#rise(p); }
  after(ms, f) { const t = setTimeout(() => { this.timers.delete(t); if (!this.shut) f(); }, ms); this.timers.add(t); }
  calm() { for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.burning = false; }
  start() { this.tell({ t: 'start', d: pack(this.w) }); this.last = Math.floor(Math.random() * this.w.players.length); this.after(2600, () => this.next()); }
  /** Everything needed to go on with this match after the page has loaded again: new Host(seats, options, tell, saved), then resume(). */
  save() { return { d: pack(this.w), n: this.n, last: this.last, tries: this.tries, since: this.since }; }
  /** Goes on as soon as everyone is back, and after [ms] without those who are not. */
  resume(ms = 30000) { const until = Date.now() + ms, look = () => { if (!this.away.size || Date.now() > until) this.after(600, () => this.next()); else this.after(150, look); }; look(); }
  /** For a device that comes in while the match is going. */
  again() { return [{ t: 'start', d: pack(this.w) }, ...(this.turn ? [{ ...this.said, gold: this.w.players.find(p => p.id === this.turn).gold, left: Math.max(0, this.ends - Date.now()) }] : []), ...(this.turn && this.odo ? [this.#drove(this.w.players.find(p => p.id === this.turn))] : []), ...(this.turn && this.paused ? [{ t: 'pause', p: this.turn, on: true }] : []), ...(this.call ? [{ ...this.call, left: Math.max(0, this.until - Date.now()) }] : [])]; }
  next() {
    this.calm(); this.paused = false; this.feet = this.odo = 0; this.parked = false; if (this.hold && this.hold()) return;
    if (!this.cooled) { this.cooled = true; const o = blaze(this.w); if (o) { this.turn = null; this.tell({ t: 'burn', o, now: standing(this.w) }); if (o.ev.some(e => e.k === 'lost')) return this.after(1500, () => this.next()); } }      // fire, once after every turn
    const all = this.w.players, up = this.w.alive();
    const sides = this.w.sides(), out = all.filter(p => p.lives <= 0), someone = all.some(p => !p.bot && !this.away.has(p.id));
    if (someone) { for (const p of out) if (p.bot && !p.soul) this.deal(p.id); if (this.fates) { this.due = true; return; } }
    for (const p of out) { const pal = p.bot && p.gold > 0 && all.filter(q => q.team === p.team && q.lives > 0)[0]; if (pal) this.give(p.id, { to: pal.id, n: p.gold }); }      // a computer that is out leaves its gold to its own side
    const alone = all.length === 1;      // all the time in the world, and nobody to beat
    if (sides.length < (alone ? 1 : 2) && someone) {      // decided, unless someone gets a life back from the devil
      const may = out.filter(p => !p.bot && !p.soul && !this.away.has(p.id) && p.team !== sides[0]);
      if (may.length && !this.call) { this.until = Date.now() + LAST; this.turn = null; this.call = { t: 'last', ids: may.map(p => p.id), left: LAST }; this.tell(this.call); }
      if (may.length && Date.now() < this.until - 20) return this.after(this.until - Date.now(), () => this.next());
    } else this.call = null;
    if (sides.length < (alone ? 1 : 2) || !all.some(p => !p.bot && !this.away.has(p.id))) { this.over = true; this.turn = null; return this.tell({ t: 'over', team: sides.length === 1 ? sides[0] : null }); }
    if (this.w.env && this.since >= up.length) { this.since = 0; this.turn = null; if (this.w.props) this.w.roll(1); const tanks = this.w.tanks(), o = nature(this.w); if (o && tanks) o.tanks = tanks; if (o) return this.#show(o, 0, 0); }
    const tanks = this.w.march() || undefined; this.rolled = Date.now(); this.since++; do this.last = (this.last + 1) % all.length; while (all[this.last].lives <= 0);
    const p = all[this.last], spawn = p.down ? this.w.spawn(p) : undefined; this.turn = p.id; this.cooled = false; if (this.n++ >= all.length) p.gold += 50; if (this.n % all.length === 1) this.w.blow();
    this.ends = Date.now() + TURN_MS; this.said = { t: 'turn', p: p.id, n: this.n, gold: p.gold, wind: this.w.wind, left: alone ? undefined : TURN_MS, free: alone || undefined, spawn, env: this.w.env ? up.length - this.since : undefined, calm: this.w.env && !this.w.tide ? this.w.calm : undefined, blizzard: this.w.blizzard || undefined, front: this.w.front || undefined, boil: this.w.lava ? this.w.boil : undefined, still: this.w.twist && this.w.twist.off ? 1 : undefined, tanks }; this.tell(this.said);
    if (alone) return; if (p.bot) this.after(this.quick ? 400 : 900, () => this.#bot(p)); else if (this.#waits(p.id)) this.#pause(p.id); else this.after(this.away.has(p.id) ? 2500 : TURN_MS + 1500, () => this.next());
  }
  #bot(p) {
    this.tries[p.id] = (this.tries[p.id] || 0) + 1; const a = think(this.w, p.id, this.skills[p.id] ?? 1, this.tries[p.id]); if (!a) return this.next();
    this.tell({ t: 'aim', p: p.id, yaw: a.yaw, pitch: a.pitch, q: a.power, w: a.w }); this.after(this.quick ? 600 : 1500, () => { this.shoot(p.id, a); if (this.turn === p.id && !this.over) this.shoot(p.id, { ...a, w: 'ball' }); /* its gold may be gone by now */ });
  }
  /** The Terrain Laser: on until it is turned off, the gold or the time is gone. Every step is a little shot of its own, and the barrel may move meanwhile. */
  beam(id, m) { if (id !== this.turn || this.over || this.paused) return; if (!m.on) { if (this.burning) this.#dark(); return; } const arm = weapon(m.w); if (this.burning || !arm.rate) return; this.aim(id, m); this.arm = arm; this.burning = true; if (this.w.props) this.w.roll(Math.min(1, (Date.now() - this.rolled) / TANK_S / 1000)); this.w.ways.clear(); this.tanks = this.w.tanks(); this.#burn(this.w.players.find(p => p.id === id)); }
  #burn(p) {
    if (!this.burning || this.turn !== p.id) return; if (cost(this.w, this.arm) > p.gold || (this.w.players.length > 1 && Date.now() > this.ends)) return this.#dark();
    this.w.ways.clear(); const o = fire(this.w, p.id, p.yaw, p.pitch, (this.steps = (this.steps || 0) + 1) % 4 ? 0 : 1, this.arm.id); if (this.tanks) { o.tanks = this.tanks; this.tanks = null; } this.tell({ t: 'beam', p: p.id, o, now: standing(this.w) }); if (p.down || p.lives <= 0) return this.#dark(); this.after(250, () => this.#burn(p));
  }
  #dark() { const p = this.turn; this.calm(); this.turn = null; const q = this.w.players.find(q => q.id === p), o = fire(this.w, p, q.yaw, q.pitch, 2, 'carve'); this.tell({ t: 'beam', p, off: true, o, now: standing(this.w) }); this.after(900, () => this.next()); }
  aim(id, m) { if (id !== this.turn) return; const yaw = num(m.yaw, -1e4, 1e4); let pitch = num(m.pitch, MIN_PITCH, MAX_PITCH); if (yaw != null && pitch != null) { const p = this.w.players.find(p => p.id === id); p.yaw = yaw; p.pitch = pitch = Math.max(pitch, lowest(this.w, p, yaw)); /* the barrel can be hit where it points now */ this.tell({ t: 'aim', p: id, yaw, pitch, s: m.s === true, q: num(m.q, 0, 1), w: weapon(m.w).id, v: m.v === true, z: num(m.z, 0.4, 4) || 1 }); } }
  #drove(p, more) { return { t: 'drove', p: p.id, x: p.x, y: p.y, z: p.z, n: this.feet, gold: p.gold, ...more }; }
  /** A bit of driving, d steps, on the own turn and as often as the player likes, as long as there is gold and time. Every foot is paid for as it begins. The shot is still to come after it. */
  drive(id, m) {
    if (id !== this.turn || this.over || this.paused || this.burning) return; const p = this.w.players.find(p => p.id === id);
    const d = num(m.d, -1, 1), yaw = num(m.yaw, -1e4, 1e4), each = cost(this.w, weapon('drive')); if (!d || yaw == null) return; const far = each ? (this.feet + Math.floor(p.gold / each)) * FOOT - this.odo : Infinity; if (far < 0.01) return;
    let tanks; if (this.w.props && !this.parked) { this.parked = true; this.w.roll(Math.min(1, (Date.now() - this.rolled) / TANK_S / 1000)); this.w.ways.clear(); tanks = this.w.tanks(); }      // the tanks let them pass
    const first = !this.odo, got = this.w.creep(p, yaw, Math.max(-far, Math.min(far, d))); if (got) { this.odo += got; const n = Math.ceil(this.odo / FOOT - 0.005); p.gold -= (n - this.feet) * each; this.feet = n; p.yaw = yaw; p.pitch = Math.max(p.pitch, lowest(this.w, p, yaw)); }
    const hot = got && !p.fire && this.w.amid(p), lit = hot && this.w.light(p, hot.by) ? p.fire : undefined;      // through a fire
    this.tell(this.#drove(p, { ...(lit ? { lit } : {}), ...(first && got ? { first: 1 } : {}), ...(got < Math.min(far, Math.abs(d)) - 0.01 ? { stop: 1 } : {}), ...(far - got < 0.01 ? { broke: 1 } : {}), ...(tanks ? { tanks } : {}) }));
  }
  shoot(id, m) {
    if (id !== this.turn || this.over || this.burning || weapon(m.w).rate || weapon(m.w).kind === 'drive') return; const yaw = num(m.yaw, -1e4, 1e4), low = num(m.pitch, MIN_PITCH, MAX_PITCH), power = num(m.power, 0, 1), arm = weapon(m.w), p = this.w.players.find(p => p.id === id);
    if (yaw == null || low == null || power == null || cost(this.w, arm) > p.gold) return; const pitch = Math.max(low, lowest(this.w, p, yaw));
    if (this.w.props) this.w.roll(Math.min(1, (Date.now() - this.rolled) / TANK_S / 1000)); this.w.ways.clear(); 
    const tanks = this.w.tanks(); this.turn = null; this.calm(); const o = fire(this.w, id, yaw, pitch, power, arm.id); if (tanks) o.tanks = tanks; this.#show(o, yaw, pitch);
  }
  /** Everyone sees what happens, and when it is over the next turn comes. */
  #show(o, yaw, pitch) { const quick = this.quick || undefined; this.tell({ t: 'shot', yaw, pitch, o, quick, now: standing(this.w) }); this.after(quick ? o.end * 1000 / QUICK + 350 : o.end * 1000 + 700 + (kill(o) ? KILL_S * 1000 : 0), () => this.next()); }
  /** Someone puts gold into the slot machine, while watching or with the machine still open on the own turn. Everyone is told, so every screen has the same gold. */
  bet(id, m) {
    const p = this.w.players.find(p => p.id === id), now = Date.now(), n = m.n; if (!p) return; if (this.over || !Number.isInteger(n) || n < 1 || n > p.gold || now - (this.spun?.[id] || 0) < 900) return this.tell({ t: 'slot', p: id });
    (this.spun ||= {})[id] = now; const r = wager(n, p.gold), win = prize(n, r); p.gold += win - n; const gift = p.gold < 1 ? 1 : undefined; if (gift) p.gold = 1; this.tell({ t: 'slot', p: id, r, bet: n, win, gift });      // whoever has lost everything gets a single coin
  }
  /** The devil's deal of someone who is out. */
  deal(id) {
    const p = this.w.players.find(p => p.id === id); if (!p || this.over || p.lives > 0 || p.soul) return; const { won, r } = deal(); p.soul = true; if (won) p.rise = true; this.tell({ t: 'deal', p: id, r, won }); this.fates++;
    setTimeout(() => { if (this.shut) return; this.fates--; if (p.rise) this.#rise(p); if ((this.due || this.call) && !this.fates) { this.due = false; this.next(); } }, p.bot ? 900 : FATE);      // (not one of the timers that end with a turn)
  }
  #rise(p) { delete p.rise; p.lives = 1; p.hp = 0; p.down = true; p.shield = false; this.tell({ t: 'risen', p: p.id }); }
  /** Gold from someone who is out to someone who is not. */
  give(id, m) { const p = this.w.players.find(p => p.id === id), q = this.w.players.find(p => p.id === m.to), n = m.n; if (!p || !q || this.over || p.lives > 0 || q.lives <= 0 || !Number.isInteger(n) || n < 1 || n > p.gold) return; p.gold -= n; q.gold += n; this.tell({ t: 'gave', p: id, to: q.id, n }); }
  /** Someone left for another app (on), or is back. Their turn waits for them, and then starts afresh. */
  nap(id, on) { if (this.w.players.length === 1) return; this.naps ||= new Map(); if (on) { if (!this.naps.has(id)) this.naps.set(id, Date.now()); if (this.turn === id && !this.paused) this.#pause(id); } else { this.naps.delete(id); if (this.turn === id && this.paused && !this.away.has(id)) this.#go(id); } }
  #waits(id) { return this.naps && this.naps.has(id) ? Math.max(0, PAUSE - Date.now() + this.naps.get(id)) : 0; }
  #pause(id) { this.calm(); this.paused = true; this.tell({ t: 'pause', p: id, on: true }); this.after(this.#waits(id), () => this.next()); }
  #go(id) { this.calm(); this.paused = false; this.ends = Date.now() + TURN_MS; this.tell({ t: 'pause', p: id, on: false, left: TURN_MS }); this.after(TURN_MS + 1500, () => this.next()); }
  gone(id) { this.away.add(id); if (this.turn === id && this.#waits(id)) { if (!this.paused) this.#pause(id); } else if (this.turn === id) { this.calm(); this.after(2500, () => this.next()); } }
  /** Back in time for the own turn: it goes on, for as long as it still had. */
  back(id) { this.away.delete(id); if (this.naps) this.naps.delete(id); if (this.turn === id && this.paused) this.#go(id); else if (this.turn === id) { this.calm(); this.after(Math.max(0, this.ends - Date.now()) + 1500, () => this.next()); } }
  stop() { this.shut = true; this.calm(); }
}
