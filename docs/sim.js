// The rules of the game, with no graphics and no network in them, so they can be tested on their own.
// The host's device works out every shot here and sends everyone the list of what happened; the others only show it.
/** A small map. Each World has its own N, SIZE and HALF (the squares of the ground stay as big): use those, these are only for a small one. */
export const N = 161, SIZE = 128, CELL = SIZE / (N - 1), HALF = SIZE / 2;
export const GRAVITY = 16, SPEED_MIN = 8, SPEED_MAX = 46, STEP = 1 / 60, MAX_PITCH = 1.45, MIN_PITCH = -1.25;
/** How high the bottom of the sea lies. */
export const BED = -2.3;
export const COLORS = ['#ff4d4d', '#2ea8ff', '#ffc52e', '#4fd662'];
export const MAPS = [['cove', 'Cobra Cove'], ['twins', 'Twin Fangs'], ['ring', 'The Coil'], ['isles', 'Broken Scales'], ['ridge', 'Serpent Spine'], ['volcano', 'Mount Venom'], ['desert', 'Sidewinder Dunes'], ['frost', 'Frostfang Peak']];
/** The maps that are bigger than small: how many squares to a side. medium: 264 across instead of 128. */
export const MEDIUM = { desert: 331 };
/** And the biggest: 336 across. */
export const LARGE = { frost: 421 };
/** How high the ice lies. It is thin: a hole in it opens the sea below. */
const ICE = 0.75;
/** How often someone comes to stand in the cave instead of anywhere else. */
export const CAVE = 0.1;
/** On a bigger map nobody is put further than this from anyone else, so a plain cannonball can always get there. */
export const REACH = 108;
export const SKIES = [['day', 'Sunny'], ['dusk', 'Sunset'], ['storm', 'Storm']];
export const TURN_MS = 45000;

// blast: how wide, hurt: damage at the centre, dig: how deep the hole is. kind says how it behaves (see fly below).
export const WEAPONS = [
  { id: 'ball', name: 'Cannonball', cost: 0, blast: 3.6, hurt: 60, dig: 1.6, tip: 'Free, and never runs out' },
  { id: 'mound', name: 'Dirt Mound', cost: 20, kind: 'mound', tip: 'Raises a hill where it lands' },
  { id: 'digger', name: 'Digger', cost: 20, blast: 4.5, hurt: 15, dig: 4, tip: 'A deep hole, little damage' },
  { id: 'tower', name: 'Tower', cost: 200, kind: 'tower', tip: 'Lifts your own cannon up high' },
  { id: 'bigdig', name: 'Mega Digger', cost: 200, blast: 8, hurt: 25, dig: 7, tip: 'Digs down to the sea' },
  { id: 'cross', name: 'Cross Shot', cost: 300, kind: 'cross', blast: 3.2, hurt: 45, dig: 1.2, tip: 'Splits into five at the top' },
  { id: 'bounce', name: 'Bouncer', cost: 300, kind: 'bounce', blast: 3.4, hurt: 45, dig: 1, tip: 'Explodes on every bounce' },
  { id: 'rocket', name: 'Rocket', cost: 400, kind: 'rocket', blast: 5, hurt: 80, dig: 2, tip: 'Flies flat and ignores wind' },
  { id: 'roller', name: 'Roller', cost: 400, kind: 'roller', blast: 5.5, hurt: 90, dig: 2, tip: 'Rolls downhill, then explodes' },
  { id: 'keg', name: 'Powder Keg', cost: 500, blast: 8.5, hurt: 110, dig: 3.5, tip: 'A very big explosion' },
  { id: 'drill', name: 'Drill Bomb', cost: 300, kind: 'drill', blast: 5, hurt: 75, dig: 6, tip: 'Burrows in, then blows a pit' },
  { id: 'broad', name: 'Broadside', cost: 700, kind: 'broad', blast: 3.2, hurt: 40, dig: 1.2, tip: 'Marks a spot for the ship to shell' },
  { id: 'rum', name: 'Barrel of Rum', cost: 250, kind: 'rum', tip: 'Heals you by 50' },
  { id: 'shield', name: 'Snakeskin', cost: 350, kind: 'shield', tip: 'Stops the next hit you take' },
  { id: 'hop', name: 'Lucky Hop', cost: 500, kind: 'hop', tip: 'Moves you somewhere random' },
  { id: 'warp', name: 'Warp Shot', cost: 800, kind: 'warp', tip: 'Moves you to where it lands, even into the sea' },
];
/** Used on the spot, with nothing to aim. */
export const INSTANT = new Set(['tower', 'hop', 'rum', 'shield']);
export const weapon = id => WEAPONS.find(w => w.id === id) || WEAPONS[0];

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const round = v => Math.round(v * 100) / 100;

export class World {
  constructor(seed, map, sky = 'day') {
    const N = this.N = MEDIUM[map] || LARGE[map] || 161; this.ice = map === 'frost' ? new Uint8Array(N * N) : null; this.SIZE = (N - 1) * CELL; this.HALF = this.SIZE / 2; this.sky = sky; this.lava = map === 'volcano' ? { x: 0, z: 0, r: 8.5, y: 14 } : null; this.seed = seed >>> 0; this.map = map; this.h = new Float32Array(N * N); this.dirt = new Float32Array(N * N); this.ash = new Float32Array(N * N); this.molten = new Uint8Array(N * N); this.burning = 0;
    this.edits = []; this.players = []; this.chests = []; this.wind = { x: 0, z: 0 };
    this.over = null; this.#raise(); if (map === 'frost') this.#cave(); this.#plant();
  }
  #raise() {
    const { N, HALF } = this;
    const salt = this.seed;
    const dot = (x, z) => { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(salt, 974634777) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const noise = (x, z) => { const a = Math.floor(x), b = Math.floor(z), u = smooth(0, 1, x - a), v = smooth(0, 1, z - b); return (dot(a, b) * (1 - u) + dot(a + 1, b) * u) * (1 - v) + (dot(a, b + 1) * (1 - u) + dot(a + 1, b + 1) * u) * v; };
    const hump = (x, z, cx, cz, r) => 1 - smooth(0, 1, Math.sqrt((x - cx) ** 2 + (z - cz) ** 2) / r);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, far = Math.sqrt(x * x + z * z) / HALF;
      const wob = (noise(x * 0.05 + 9, z * 0.05 + 9) - 0.5) * 0.3, rough = noise(x * 0.06, z * 0.06) * 0.65 + noise(x * 0.14 + 40, z * 0.14) * 0.35;
      let land, hill;
      if (this.map === 'ring') { land = smooth(0.94, 0.78, far + wob) * smooth(0.2, 0.36, far + wob * 0.6); hill = rough * 9; }
      else if (this.map === 'twins') { land = Math.max(hump(x, z * 0.8, -26, 0, 34), hump(x, z * 0.8, 26, 0, 34), 0.75 * hump(x, z, 0, 0, 22)); land = smooth(0.12, 0.5, land + wob * 0.6); hill = rough * 5 + 13 * Math.max(hump(x, z, -27, 4, 20), hump(x, z, 27, -4, 20)); }
      else if (this.map === 'isles') { land = 0; for (const [cx, cz, r] of [[0, 0, 19], [38, 4, 20], [20, 36, 18], [-19, 35, 20], [-39, 0, 18], [-20, -36, 20], [21, -35, 18]]) land = Math.max(land, hump(x, z, cx, cz, r)); land = smooth(0.08, 0.45, land + wob * 0.5); hill = rough * 8; }
      else if (this.map === 'ridge') { const q = x / 54, s = Math.abs(z - 44 * q * (1 - q * q)) + wob * 14; land = smooth(25, 13, s) * smooth(60, 48, Math.abs(x)); hill = rough * 5 + 11 * smooth(11, 0, s); }
      else if (this.map === 'volcano') { const d = Math.sqrt(x * x + z * z); land = smooth(0.95, 0.72, far + wob); hill = rough * 4 * smooth(6, 20, d) + 17 * smooth(32, 10, d) - 23 * smooth(8.5, 5, d); }      // the middle is a shaft full of lava, down to below the sea
      else if (this.map === 'desert') {      // long dunes with a steep side, flat-topped rocks, and a pool in the middle
        const d = Math.sqrt(x * x + z * z), u = (x * 0.9 + z * 0.42) / 23 + noise(x * 0.03 + 5, z * 0.03) * 1.7, f = u - Math.floor(u), open = smooth(18, 36, d); let top = 0;
        for (const [cx, cz, r, up] of [[-50, -34, 18, 12], [56, 30, 16, 15], [16, -72, 14, 10], [-32, 66, 15, 12], [78, -44, 13, 11], [-88, 22, 14, 13], [34, 88, 11, 9], [-62, -80, 12, 10]]) top = Math.max(top, up * smooth(r, r - 5, Math.sqrt((x - cx) ** 2 + (z - cz) ** 2) + (noise(x * 0.16, z * 0.16) - 0.5) * 5));
        land = smooth(0.95, 0.78, far + wob * 0.6); hill = 0.5 + open * (rough * 3 + (2 + rough * 4) * (f < 0.68 ? smooth(0, 0.68, f) : smooth(1, 0.68, f)) * (1 - Math.min(1, top / 6))) + top;
      }
      else if (this.map === 'frost') {      // one big mountain with sharp ribs, two shoulders and a smaller brother, low hills around it, and frozen lakes
        const mx = x + 6, mz = z - 4, d = Math.sqrt(mx * mx + mz * mz), a = Math.atan2(mz, mx), rib = Math.abs(noise(x * 0.075 + 20, z * 0.075 + 3) * 2 - 1), up = Math.max(0, 1 - d / (58 + 9 * Math.sin(a * 3 + 1) + (rough - 0.5) * 10));
        land = smooth(0.96, 0.8, far + wob * 0.7); hill = 0.8 + rough * 6 + 4 * smooth(0.55, 0.85, noise(x * 0.035 + 3, z * 0.035 + 8)) + 42 * up ** 1.25 + 9 * (1 - rib) * smooth(0, 0.45, up) + 10 * hump(x, z, 42, 38, 23) + 9 * hump(x, z, -50, -35, 21) + 19 * hump(x, z, 92, 62, 30) * (1.25 - rib * 0.5) + 11 * hump(x, z, -104, -52, 24);
      }
      else { land = smooth(0.92, 0.62, far + wob); hill = rough * 11 + 5 * hump(x, z, 4, -4, 26); }
      land *= smooth(0.98, 0.85, far);
      const y = -5 + land * (6.3 + hill * land); this.h[j * N + i] = y < 0 && !(this.map === 'volcano' && x * x + z * z < 100) ? y * BED / -5 : y;      // the sea is shallow: there is ground a little below it everywhere
      if (this.map === 'desert') { const k = j * N + i, f = smooth(17, 8, Math.sqrt(x * x + z * z) + wob * 14); this.h[k] += (-1.5 - this.h[k]) * f; }
      if (this.ice) {      // the lakes, and floes in the sea around
        const k = j * N + i; let f = 0; for (const [cx, cz, r] of [[88, -48, 27], [-86, 60, 30], [6, 108, 20]]) f = Math.max(f, smooth(r, r - 7, Math.sqrt((x - cx) ** 2 + (z - cz) ** 2) + wob * 22)); this.h[k] += (ICE - this.h[k]) * f; if (f > 0.97) this.ice[k] = 1;
        if (this.h[k] < -0.6 && far > 0.8 && far < 0.99 && noise(x * 0.11 + 60, z * 0.11 + 60) > 0.63) { this.h[k] = ICE; this.ice[k] = 1; }
      }
    }
  }
  /** The cave in the big mountain: a hall with three ways out. In there the ground (h) is the floor of the cave, and the mountain above it is a roof
   *  of its own: from `under` up to `over`, where `roof` is 1. Whoever asks for the ground gives a height, to get the floor or the top of the roof. */
  #cave() {
    const { N, HALF, h } = this, cx = -6, cz = 4, R = 17, up = (x, z) => this.at(x, z), ways = []; this.over = new Float32Array(N * N); this.under = new Float32Array(N * N); this.roof = new Uint8Array(N * N);
    const all = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.28318, s = Math.sin(a), c = Math.cos(a); let top = 0; for (let d = 52; d < 80; d += 3) top = Math.max(top, up(cx + s * d, cz + c * d)); return { a, s, c, top }; }).sort((p, q) => p.top - q.top);      // where the land outside is lowest
    for (const w of all) if (ways.length < 3 && ways.every(q => q.s * w.s + q.c * w.c < 0.1)) ways.push(w);
    const floor = Math.max(4.5, Math.min(8.5, ways.reduce((s, w) => s + up(cx + w.s * 62, cz + w.c * 62), 0) / ways.length)); this.den = { x: cx, z: cz, r: R, y: floor, ways: ways.map(w => Math.atan2(w.s, w.c)) };
    for (const w of ways) { w.end = 78; for (let d = 30; d < 78; d += 1) if (up(cx + w.s * d, cz + w.c * d) < floor + 0.6) { w.end = d; break; } }
    const was = h.slice();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = i * CELL - HALF - cx, z = j * CELL - HALF - cz, d = Math.sqrt(x * x + z * z); if (d > 86) continue; const wave = Math.sin(x * 0.55 + z * 0.2) * Math.cos(z * 0.47 - x * 0.13); let top = 0;
      const e = d / (R + wave * 1.3); if (e < 1) top = 5 + 10 * Math.sqrt(1 - e * e) + wave * 0.5;
      for (const w of ways) { const along = x * w.s + z * w.c, off = Math.abs(x * w.c - z * w.s) / (5.4 + wave * 0.5 + Math.max(0, along - 34) * 0.06); if (along > 0 && along < w.end && off < 1) top = Math.max(top, 3.4 + 4.6 * Math.sqrt(1 - off * off) + wave * 0.3); }
      if (!top) continue; const y = floor + wave * 0.12, t = floor + top; if (was[k] <= y) continue;
      h[k] = y; if (was[k] > t + 0.9) { this.roof[k] = 1; this.over[k] = was[k]; this.under[k] = t; }
    }
  }
  /** The roof over this spot: { u, o }, its under side and its top. null in the open. Towards the walls it goes on into the rock. */
  slab(x, z) {
    if (!this.over) return null; const { N, HALF, roof } = this, u = (x + HALF) / CELL, v = (z + HALF) / CELL; if (!(u >= 0 && v >= 0 && u < N - 1 && v < N - 1)) return null; const i = Math.floor(u), j = Math.floor(v), k = j * N + i; if (!roof[k] && !roof[k + 1] && !roof[k + N] && !roof[k + N + 1]) return null;
    const q = this.lid(k); if (!q) return null; const a = u - i, b = v - j, m = n => (q[n] * (1 - a) + q[n + 1] * a) * (1 - b) + (q[n + 2] * (1 - a) + q[n + 3] * a) * b; return { u: m(0), o: m(4) };
  }
  /** The roof over the square that begins at spot k: its under side at the four corners, then its top. null where a corner is open. */
  lid(k) {
    const { N, roof, under, over, h } = this, c = [k, k + 1, k + N, k + N + 1]; let low = Infinity; for (const n of c) if (roof[n] && under[n] < low) low = under[n]; if (low === Infinity) return null; const q = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let n = 0; n < 4; n++) { const g = c[n]; if (roof[g]) { q[n] = under[g]; q[n + 4] = over[g]; } else if (h[g] > low - 0.5) { q[n] = Math.min(h[g], low); q[n + 4] = h[g]; } else return null; } return q;
  }
  /** What is in the way at this spot, for someone who is at height y: the ground there, or the top or the under side (c) of the roof. */
  ground(x, z, y) { const s = this.slab(x, z); if (s && y > (s.u + s.o) / 2) return { y: s.o, s }; return { y: this.at(x, z), c: s ? s.u : Infinity, s }; }
  /** Whether rock is here, with so much room around it. */
  solid(x, y, z, room = 0) { const g = this.ground(x, z, y); return y < g.y + room || y > g.c - room; }
  /** The nearest spot to this one, at about this height, with room for a cannon. */
  room(x, z, y) {
    const fits = (x, z) => { const g = this.ground(x, z, y); return g.y < y + 1.5 && g.c - g.y > 4 && this.normal(x, z, y).y > 0.6; }; if (fits(x, z)) return { x, z, y: this.ground(x, z, y).y + 0.1 };
    for (let d = 0.8; d < 9; d += 0.8) for (let i = 0; i < 16; i++) { const a = x + Math.sin(i * 0.3927) * d, b = z + Math.cos(i * 0.3927) * d; if (fits(a, b)) return { x: a, z: b, y: this.ground(a, b, y).y + 0.1 }; } return { x, z, y: this.ground(x, z, y).y + 0.1 };
  }
  /** Whether this spot is inside the cave. */
  inside(x, z, y) { const s = this.slab(x, z); return !!s && !(y > (s.u + s.o) / 2); }
  #plant() {
    const r = rng(this.seed ^ 0x5bd1e995); this.palms = []; const { SIZE } = this;
    if (this.map === 'desert') {      // palms around the water, cacti everywhere else (c)
      for (let n = 0; n < 2500 && this.palms.length < 190; n++) { const wet = n < 400, a = r() * 6.283, d = 12 + r() * 16, x = wet ? Math.cos(a) * d : (r() - 0.5) * SIZE, z = wet ? Math.sin(a) * d : (r() - 0.5) * SIZE, y = this.at(x, z), s = 0.75 + r() * 0.6, turn = r() * 6.28; if (y > (wet ? 0.5 : 1.4) && this.normal(x, z).y > 0.86 && (wet ? this.palms.length < 36 : x * x + z * z > 1100)) this.palms.push({ x, z, s, turn, up: true, ...(wet ? {} : { c: true }) }); }
      return;
    }
    if (this.map === 'frost') { for (let n = 0; n < 7000 && this.palms.length < 340; n++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, y = this.at(x, z), s = 0.7 + r() * 0.75, turn = r() * 6.28; if (y > 1.3 && y < 17 && !(this.den && Math.hypot(x - this.den.x, z - this.den.z) < 80 && (this.slab(x, z) || this.#way(x, z))) && this.normal(x, z).y > 0.82 && Math.sin(x * 0.07 + 1) + Math.cos(z * 0.06) > r() * 2 - 1.2) this.palms.push({ x, z, s, turn, up: true, f: true }); } return; }      // firs (f), in woods
    for (let n = 0; n < 900 && this.palms.length < 75; n++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, y = this.at(x, z), s = 0.8 + r() * 0.6, turn = r() * 6.28; if (y > 1 && y < 9 && this.normal(x, z).y > 0.85) this.palms.push({ x, z, s, turn, up: true }); }
  }
  /** Whether there is ice here, and not a hole in it. */
  slick(x, z) { const { N, HALF } = this; if (!this.ice) return false; const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL), k = j * N + i; return i >= 0 && j >= 0 && i < N && j < N && this.ice[k] === 1 && Math.abs(this.h[k] - ICE) < 0.3; }
  /** How high the liquid stands here: the sea or the lava. null on dry ground. */
  liquid(x, z) { const { HALF } = this, y = this.at(x, z), l = this.lava; if (l && y < l.y && (x - l.x) ** 2 + (z - l.z) ** 2 < l.r * l.r) return l.y; if (this.burning && y > 0 && this.spotOf(x, z, 0)) return y; return y < 0 || Math.abs(x) > HALF || Math.abs(z) > HALF ? 0 : null; }
  /** Whether lava lies on the ground here, or within so many steps of the ground's grid. */
  spotOf(x, z, near) { const { N, HALF } = this, i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); for (let q = -near; q <= near; q++) for (let o = -near; o <= near; o++) { const a = i + o, b = j + q; if (a >= 0 && b >= 0 && a < N && b < N && this.molten[b * N + a]) return true; } return false; }
  /** Whether this is in front of one of the cave's ways out. */
  #way(x, z) { const d = this.den; return d.ways.some(a => { const s = Math.sin(a), c = Math.cos(a), along = (x - d.x) * s + (z - d.z) * c; return along > 0 && along < 88 && Math.abs((x - d.x) * c - (z - d.z) * s) < 9; }); }
  /** How high the ground is. y: seen from this height, where there is a cave; without it the floor of the cave. */
  at(x, z, y) {
    if (y !== undefined && this.over) { const s = this.slab(x, z); if (s && y > (s.u + s.o) / 2) return s.o; }
    const { N, HALF } = this, u = Math.max(0, Math.min(N - 1.001, (x + HALF) / CELL)), v = Math.max(0, Math.min(N - 1.001, (z + HALF) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i, h = this.h;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + N] * (1 - a) + h[k + N + 1] * a) * b;
  }
  normal(x, z, y) { const e = 0.6, nx = this.at(x - e, z, y) - this.at(x + e, z, y), nz = this.at(x, z - e, y) - this.at(x, z + e, y), l = Math.sqrt(nx * nx + nz * nz + 4 * e * e); return { x: nx / l, y: 2 * e / l, z: nz / l }; }
  /** Changes the ground. shape: hole, mound, column (steep sides) or level (flat, at height d). */
  edit(e) {
    const { N, HALF } = this;
    if (e.k === 'rock' || e.k === 'lava') {      // lava that has run out: it lies there from now on, with the ground singed around it, and there is less of it in the crater. In the sea it goes hard (rock, everywhere: matches from before it stayed)
      this.edits.push(e); if (this.lava) this.lava.y = e.y;
      for (const k of e.c) { const wet = this.h[k] < 0.1; this.h[k] += wet ? 0.8 : e.d; this.ash[k] = 1; if (e.k === 'rock' || wet) continue; if (!this.molten[k]) { this.molten[k] = 1; this.burning++; }
        for (let q = -2; q <= 2; q++) for (let o = -2; o <= 2; o++) { const n = k + q * N + o; if (n >= 0 && n < N * N) this.ash[n] = Math.max(this.ash[n], 1.1 - 0.35 * Math.hypot(q, o)); } }
      const hot = new Set(e.c); for (const p of this.palms) if (p.up && hot.has(Math.round((p.z + HALF) / CELL) * N + Math.round((p.x + HALF) / CELL))) p.up = false; return;
    }
    this.edits.push(e); const lo = v => Math.max(0, Math.floor((v - e.r + HALF) / CELL)), hi = v => Math.min(N - 1, Math.ceil((v + e.r + HALF) / CELL));
    for (let j = lo(e.z); j <= hi(e.z); j++) for (let i = lo(e.x); i <= hi(e.x); i++) {
      const x = i * CELL - HALF - e.x, z = j * CELL - HALF - e.z, f = Math.sqrt(x * x + z * z) / e.r; if (f >= 1) continue; const k = j * N + i;
      if (this.over && e.y !== undefined && this.#dig(e, k, f)) continue;
      if (e.k === 'hole') this.h[k] = Math.max(-5, this.h[k] - e.d * (1 - f * f)); else if (e.k === 'mound') this.h[k] += e.d * smooth(1, 0, f);
      else if (e.k === 'column') this.h[k] += e.d * smooth(1, 0.7, f); else this.h[k] += (e.d - this.h[k]) * smooth(1, 0.6, f);
      if ((e.k === 'mound' || e.k === 'column') && f < 0.75) { this.ash[k] = 0; if (this.molten[k]) { this.molten[k] = 0; this.burning--; } }      // earth on top puts it out
      if (e.k !== 'level') this.dirt[k] = Math.max(this.dirt[k], smooth(1, 0.6, f));
    }
    if (e.k !== 'level' || e.d) for (const p of this.palms) if (p.up && (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < e.r * e.r) p.up = false;
  }
  /** A change to the ground (at height e.y; u: inside the cave) where there is a roof, or in the wall of the cave. true: that was all for this spot. */
  #dig(e, k, f) {
    const { roof, over, under, h } = this, thin = 0.8, fall = () => { roof[k] = 0; h[k] = Math.min(h[k] + 0.6, Math.max(h[k], under[k] - 1)); this.dirt[k] = 1; };
    if (roof[k]) {
      const top = e.y > (under[k] + over[k]) / 2;
      if (e.k === 'hole') {
        const a = e.d * (1 - f * f); if (top) over[k] -= a; else { under[k] += a * smooth(e.r + 2.5, e.r * 0.5, under[k] - e.y); h[k] -= a * smooth(e.r + 2, e.r * 0.5, e.y - h[k]); this.dirt[k] = Math.max(this.dirt[k], smooth(1, 0.6, f)); } if (over[k] - under[k] < thin) fall(); return true;
      }
      const a = e.k === 'mound' ? e.d * smooth(1, 0, f) : e.k === 'column' ? e.d * smooth(1, 0.7, f) : (e.d - (top ? over[k] : h[k])) * smooth(1, 0.6, f); if (top) over[k] = Math.max(under[k] + thin, over[k] + a); else h[k] = a > 0 ? Math.max(h[k], Math.min(h[k] + a, under[k] - 3.4)) : h[k] + a;      // under a roof there has to be room for a cannon
      if (e.k !== 'level') this.dirt[k] = Math.max(this.dirt[k], smooth(1, 0.6, f)); return true;
    }
    if (!e.u || h[k] < e.y + 1.5) return false; if (e.k !== 'hole') return true;      // the wall of the cave
    const b = Math.sqrt(1 - f * f) * Math.min(e.r, e.d * 1.5), low = Math.max(0.5, e.y - b * 0.6); if (b < 0.6) return true; this.dirt[k] = Math.max(this.dirt[k], 0.6);
    if (h[k] > e.y + b + thin) { roof[k] = 1; over[k] = h[k]; under[k] = e.y + b; } h[k] = low; return true;
  }
  /** Where the lava runs if the wall of the crater is broken: the spots of the ground in the order it reaches them, and when (in hundredths of
   *  a second, 3 seconds in all). Steep ways go first, it never runs up, and it stops in the sea or when enough has run out. null: the wall holds.
   *  Only the host works this out, once after a shot; everyone else gets the list. */
  spill(most = 600) {
    const { N, HALF, lava: l, h } = this; if (!l || l.y < 2) return null; const best = new Map(), done = new Set(), pool = new Set(), edge = [], c = [], s = [];
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (h[k] < l.y && (i * CELL - HALF - l.x) ** 2 + (j * CELL - HALF - l.z) ** 2 < l.r * l.r) { pool.add(k); edge.push([0, k, l.y]); } }
    while (edge.length && c.length < most) {
      let a = 0; for (let n = 1; n < edge.length; n++) if (edge[n][0] < edge[a][0]) a = n; const [t, k, top] = edge[a]; edge[a] = edge[edge.length - 1]; edge.pop(); if (done.has(k)) continue; done.add(k);
      const inside = pool.has(k), i = k % N, j = (k - i) / N; if (!inside) { c.push(k); s.push(t); if (h[k] < -0.5) continue; } if (i < 2 || j < 2 || i > N - 3 || j > N - 3) continue;
      for (let q = -1; q <= 1; q++) for (let o = -1; o <= 1; o++) {
        const n = k + q * N + o; if ((!q && !o) || done.has(n) || pool.has(n) || h[n] > top - (inside ? 0.3 : 0.1)) continue;
        const far = CELL * (q && o ? 1.414 : 1), at = t + far / (1.5 + 9 * (top - h[n]) / far); if (best.has(n) && best.get(n) <= at) continue; best.set(n, at); edge.push([at, n, Math.min(top, h[n] + 0.5)]);
      }
    }
    if (c.length < 12) return null; const all = s[s.length - 1] || 1; return { c, s: s.map(t => Math.round(t / all * 300)) };
  }
  /** Everyone with lives left, also those who wait for their next turn to come back. */
  alive() { return this.players.filter(p => p.lives > 0); }
  /** Everyone who stands on the map right now. */
  up() { return this.players.filter(p => p.lives > 0 && !p.down); }
  /** Puts someone who lost a life back on the map, at the start of their own turn. */
  spawn(p, r = Math.random) { const s = (this.den && r() < CAVE && this.lair(r, 14)) || this.hidden(r); delete p.down; Object.assign(p, s, { hp: 100, y: this.at(s.x, s.z) }); return { x: p.x, y: round(p.y), z: p.z }; }
  /** Whether a cannon here and one there would see each other, over the ground as it is now. */
  sees(a, b) { const y1 = this.at(a.x, a.z, a.y) + 1.8, y2 = this.at(b.x, b.z, b.y) + 1.8, d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d); for (let i = 1; i < n; i++) { const t = i / n; if (this.solid(a.x + (b.x - a.x) * t, y1 + (y2 - y1) * t, a.z + (b.z - a.z) * t)) return false; } return true; }
  /** A spot to come back at that nobody has in direct sight, or as few as possible. */
  hidden(r = Math.random) { const all = this.up(); let best, least = Infinity; for (let n = 0; n < 60 && least; n++) { const s = this.spot(r, 28), seen = all.filter(p => p.x != null && this.sees(p, s)).length; if (seen < least) { least = seen; best = s; } } return best; }
  /** The sides still in it. Without teams everyone is a side of their own. */
  sides() { return [...new Set(this.alive().map(p => p.team))]; }
  /** A spot in the hall of the cave, with so much distance to the others and everyone in reach. null: no room. */
  lair(r, apart) {
    const d = this.den; for (let n = 0; n < 50; n++) { const a = r() * 6.283, q = Math.sqrt(r()) * (d.r - 6), x = d.x + Math.sin(a) * q, z = d.z + Math.cos(a) * q, s = this.slab(x, z), y = this.at(x, z); if (s && y > 1.2 && s.u - y > 5 && this.normal(x, z).y > 0.85 && this.up().every(p => { if (p.x == null) return true; const g = Math.hypot(p.x - x, p.z - z); return g > apart && g < REACH; })) return { x: round(x), z: round(z) }; } return null;
  }
  /** Dry, fairly level ground with nobody near. Never in the cave: see lair. */
  spot(r = Math.random, apart = 30) {
    const { SIZE } = this, most = SIZE > 130 ? REACH * REACH : 1e9; apart *= Math.min(1.5, SIZE / 128);      // everyone has to fit within reach of each other
    for (let n = 0; n < 4000; n++) { const x = (r() - 0.5) * SIZE * 0.95, z = (r() - 0.5) * SIZE * 0.95, y = this.at(x, z), gap = apart * (1 - n / 4000);
      if (y > 1.2 && (!this.lava || x * x + z * z > 196) && !(this.burning && this.spotOf(x, z, 4)) && this.normal(x, z).y > 0.8 && !this.slab(x, z) && this.up().every(p => { if (p.x == null) return true; const d = (p.x - x) ** 2 + (p.z - z) ** 2; return d > gap * gap && d < most; })) return { x: round(x), z: round(z) }; }
    return { x: 0, z: 0 };
  }
  blow(r = Math.random) { const a = r() * 6.283, f = r() * r() * (this.sky === 'storm' ? 7 : 4); this.wind = { x: round(Math.cos(a) * f), z: round(Math.sin(a) * f) }; }
  chest(r = Math.random) { const s = (this.den && r() < CAVE && this.lair(r, 4)) || this.spot(r, 9); return { ...s, gold: 100 * (1 + Math.floor(r() * 4)) }; }
}

export const heading = (yaw, pitch) => ({ x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
/** The way a shot would fly without wind, for the dotted aim guide: points along it until it comes down or [secs] have passed. */
export const GUIDES = [[0, 'Off'], [1, 'Short'], [2, 'Full']];
export function path(w, p, yaw, pitch, power, weaponId, secs) {
  const d = points(w, p, yaw, pitch), m = muzzle(w, p, yaw, pitch), v = SPEED_MIN + (SPEED_MAX - SPEED_MIN) * power, g = GRAVITY * (weapon(weaponId).kind === 'rocket' ? 0.45 : 1), out = []; let { x, y, z } = m, vy = d.y * v;
  for (let n = 1; n <= secs * 60; n++) { vy -= g * STEP; x += d.x * v * STEP; y += vy * STEP; z += d.z * v * STEP; if (w.solid(x, y, z, 0.2)) { out.push([x, y, z]); break; } if (n % 4 === 0) out.push([x, y, z]); }
  return out;
}
/** The moment a shot takes a life: just before the explosion that does it. null if it takes none, or not by an explosion. Every screen stops
 *  time there for KILL_S seconds, and the host waits that much longer with the next turn. */
export const KILL_S = 2.8;
export function kill(o) {
  const end = o.ev.find(e => e.k === 'lost' && o.ev.some(b => b.k === 'boom' && Math.abs(b.t - e.t) < 0.02)); if (!end) return null; const booms = o.ev.filter(e => e.k === 'boom' && Math.abs(e.t - end.t) < 0.02), b = booms[booms.length - 1];
  return b.t < 0.3 ? null : { p: end.p, at: b.t - 0.15, x: b.x, y: b.y, z: b.z };
}
/** A cannon stands on the ground and tilts with it, and all that is aimed is aimed from there: yaw and pitch count from its own base, not
 *  from the horizon. This is the way its own "up" points (not further over than about 45 degrees). */
export function seat(w, x, z, y) {
  const e = 1, nx = w.at(x - e, z, y) - w.at(x + e, z, y), nz = w.at(x, z - e, y) - w.at(x, z + e, y), flat = Math.hypot(nx, nz); if (flat < 1e-6) return { x: 0, y: 1, z: 0 };
  const a = Math.min(0.8, Math.atan2(flat, 2 * e)), s = Math.sin(a) / flat; return { x: nx * s, y: Math.cos(a), z: nz * s };
}
/** Turns a direction or spot of the cannon's own into one of the world ([back]: the other way round). */
const tilt = (u, v, back = 1) => { const a = u.z * back, b = -u.x * back, k = (a * v.x + b * v.z) / (1 + u.y); return { x: v.x * u.y - b * v.y + a * k, y: v.y * u.y + b * v.x - a * v.z, z: v.z * u.y + a * v.y + b * k }; };
/** The way a shot leaves, in the world, for this aim on this spot. And the other way round: the aim that shoots that way. */
export const points = (w, p, yaw, pitch) => tilt(seat(w, p.x, p.z, p.y), heading(yaw, pitch));
export function aimFor(w, p, yaw, pitch) { const d = tilt(seat(w, p.x, p.z, p.y), heading(yaw, pitch), -1), y = Math.atan2(d.x, d.z); return { yaw: y, pitch: Math.max(lowest(w, p, y), Math.min(MAX_PITCH, Math.asin(Math.max(-1, Math.min(1, d.y))))) }; }
/** Where the ball leaves the barrel. */
export function muzzle(w, p, yaw, pitch) { const u = seat(w, p.x, p.z, p.y), d = tilt(u, heading(yaw, pitch)); return { x: p.x + u.x * 1.3 + d.x * 2.2, y: p.y + u.y * 1.3 + d.y * 2.2, z: p.z + u.z * 1.3 + d.z * 2.2 }; }
/** How far down the barrel goes this way round, before it touches the ground (or, at MIN_PITCH, its own carriage). */
const RIM = [[0.8, 0.5], [1.2, 0.46], [1.55, 0.43], [1.92, 0.56]];
export function lowest(w, p, yaw) {
  const u = seat(w, p.x, p.z, p.y), y = w.at(p.x, p.z, p.y), side = tilt(u, heading(yaw + Math.PI / 2, 0));
  const free = pitch => { const d = tilt(u, heading(yaw, pitch)), n = tilt(u, heading(yaw, pitch - Math.PI / 2)); for (const [s, r] of RIM) for (const q of [-0.7, 0, 0.7]) { const o = q ? 0.7 : 1, x = p.x + u.x * 1.3 + d.x * s + (n.x * o + side.x * q) * r, z = p.z + u.z * 1.3 + d.z * s + (n.z * o + side.z * q) * r; if (y + u.y * 1.3 + d.y * s + (n.y * o + side.y * q) * r < w.at(x, z, p.y) + 0.03) return false; } return true; };
  if (free(MIN_PITCH)) return MIN_PITCH; let no = MIN_PITCH, yes = MAX_PITCH; for (let i = 0; i < 9; i++) { const m = (no + yes) / 2; if (free(m)) yes = m; else no = m; } return yes;
}

/** Where a cannon's barrel is, as it is drawn: the spot it turns on, and the way it points. */
export function barrel(w, p) { const u = seat(w, p.x, p.z, p.y), d = tilt(u, heading(p.yaw || 0, Math.max(p.pitch || 0, lowest(w, p, p.yaw || 0)))); return { x: p.x + u.x * 1.3, y: p.y + u.y * 1.3, z: p.z + u.z * 1.3, dx: d.x, dy: d.y, dz: d.z }; }
/** Whether a ball at this spot touches the cannon: its body, or the barrel, which counts as solid, so nothing flies through it or into its mouth. */
export function touches(w, p, x, y, z) {
  const far = (p.x - x) ** 2 + (p.y + 0.9 - y) ** 2 + (p.z - z) ** 2; if (far < 2.4) return true; if (far > 16) return false;
  const b = barrel(w, p), along = Math.max(-0.5, Math.min(1.75, (x - b.x) * b.dx + (y - b.y) * b.dy + (z - b.z) * b.dz));
  return (b.x + b.dx * along - x) ** 2 + (b.y + b.dy * along - y) ** 2 + (b.z + b.dz * along - z) ** 2 < 0.85;      // the barrel is about 0.56 thick from its middle, the ball 0.36
}

/** Sets up a fresh match: seats is [{ id, name, bot }]. */
export function newMatch(seed, map, seats, { lives = 2, gold = 1000, teams = false, sky = 'day' } = {}) {
  const w = new World(seed, map, sky), r = rng(seed ^ 77);
  w.players = seats.map((s, i) => ({ ...s, color: i, team: teams ? i % 2 : i, lives, hp: 100, gold, x: null, y: 0, z: null, yaw: 0, pitch: 0.7, hits: 0, shots: 0, good: 0, hurt: 0, found: 0, shield: false }));
  for (const p of w.players) { const den = w.den && r() < CAVE && w.lair(r, 14); Object.assign(p, den || w.spot(r, 50)); if (!den) w.edit({ k: 'level', x: p.x, z: p.z, r: 4, d: round(w.at(p.x, p.z)), ...(w.over ? { y: round(w.at(p.x, p.z)) } : {}) }); p.y = w.at(p.x, p.z); p.yaw = round(Math.atan2(-p.x, -p.z)); }
  if (w.den) { const s = w.lair(r, 4); if (s) w.chests.push({ ...s, gold: 400 }); }      // there is always something in the cave
  for (let i = w.chests.length; i < (w.N > 331 ? 18 : w.N > 161 ? 14 : 6); i++) w.chests.push(w.chest(r));
  w.blow(r); return w;
}
/** What a device that joins needs to build the same match, and the way back. */
export const pack = w => JSON.parse(JSON.stringify({ n: w.N, cave: w.den ? 1 : undefined, seed: w.seed, map: w.map, sky: w.sky, edits: w.edits, players: w.players, chests: w.chests, wind: w.wind }));
export function unpack(d) {
  const w = new World(d.seed, d.map, d.sky);
  if (((w.N > 161 || d.n) && d.n !== w.N) || (w.den && !d.cave)) {      // a match from before this map got its present size, or its cave: the same people and gold, on new spots, the same ones on every device
    const r = rng(d.seed ^ 77); w.players = d.players.map(p => ({ ...p, x: null, z: null })); for (const p of w.players) { Object.assign(p, w.spot(r, 50)); w.edit({ k: 'level', x: p.x, z: p.z, r: 4, d: round(w.at(p.x, p.z)), ...(w.over ? { y: round(w.at(p.x, p.z)) } : {}) }); p.y = w.at(p.x, p.z); } for (let i = 0; i < d.chests.length; i++) w.chests.push(w.chest(r)); w.wind = d.wind; return w;
  }
  for (const e of d.edits) w.edit(e); w.players = d.players; w.chests = d.chests; w.wind = d.wind; return w; }
export const standing = w => JSON.parse(JSON.stringify({ players: w.players, chests: w.chests, wind: w.wind }));

/**
 * Fires, changes the world, and gives the list of what happened with the time of each: the balls' paths (30 spots a second), explosions,
 * changes to the ground, damage, gold, lives. [dry] (for the computer's aiming): only follows the ball and says where it came down.
 */
export function fire(w, id, yaw, pitch, power, weaponId, r = Math.random, dry = false) {
  const me = w.players.find(p => p.id === id), arm = weapon(weaponId), ev = [], balls = [], later = []; let scored = false, t = 0, down = null, last = 0;
  const say = (k, more) => { ev.push({ t: round(t), k, ...more }); last = t; };
  const pay = (p, gold, why) => { p.gold += gold; say('gold', { p: p.id, gold, why }); };
  if (!dry) { if (!INSTANT.has(arm.kind)) me.shots++; me.gold -= arm.cost; me.yaw = yaw; me.pitch = pitch; }
  const change = e => { e = { ...e, x: round(e.x), z: round(e.z) }; if (w.over) { e.y = round(e.y); if (w.inside(e.x, e.z, e.y)) e.u = 1; } else delete e.y; w.edit(e); say('edit', { e }); settle(); };
  const lose = (p, why) => {
    if (p.lives <= 0 || p.lost) return; p.lost = true; p.hp = 0; p.shield = false; p.lives--; say('lost', { p: p.id, lives: p.lives, why });
    if (p.team !== me.team) { me.hits++; pay(me, 300, 'sunk'); }
  };
  const harm = (p, n, why = 'hit') => { if (p.lives <= 0 || p.lost) return; n = Math.round(Math.min(n, p.hp)); if (n < 1) return; if (p.shield) { p.shield = false; return say('shield', { p: p.id, on: false }); } p.hp -= n; say('hurt', { p: p.id, n, hp: p.hp }); if (p.team !== me.team) { me.hurt += n; if (!scored) { scored = true; me.good++; } pay(me, n * 2, 'hit'); } if (p.hp <= 0) lose(p, why); };
  // A Warp Shot takes you where it lands, also into the sea or the lava: there you are for a moment, and then you are lost.
  const drown = (b, top) => { me.x = round(b.x); me.z = round(b.z); me.y = round(top - 0.5); say('puff', { x: me.x, y: me.y, z: me.z }); say('move', { p: me.id, x: me.x, y: me.y, z: me.z }); later.push({ at: t + 0.9, run() { say('splash', { x: me.x, y: top, z: me.z }); lose(me, top > 0 ? 'lava' : 'sea'); } }); };
  // The cannons stand on the ground: when it goes, they fall, and in the sea they are lost.
  function settle() { for (const p of w.up()) { const y = w.at(p.x, p.z, p.y), fell = p.y - y; if (Math.abs(fell) < 0.02) continue; p.y = y; say('drop', { p: p.id, y: round(y) }); const wet = w.liquid(p.x, p.z); if (wet != null || y < 0.1) lose(p, wet > 0 ? 'lava' : 'sea'); else if (fell > 2.5) harm(p, (fell - 2.5) * 9); } }
  function blast(x, y, z, arm, direct = null) {
    say('boom', { x: round(x), y: round(y), z: round(z), r: arm.blast });
    for (const p of w.up()) { const d = p === direct ? 0 : Math.sqrt((p.x - x) ** 2 + (p.y + 0.8 - y) ** 2 + (p.z - z) ** 2); if (d < arm.blast + 1.2 && (p === direct || w.inside(p.x, p.z, p.y) === w.inside(p.x, p.z, y))) harm(p, arm.hurt * (d < 2 ? 1 : 1 - 0.75 * (d - 2) / (arm.blast - 0.8))); }
    w.chests.forEach((c, i) => { if ((c.x - x) ** 2 + (c.z - z) ** 2 < (arm.blast + 0.6) ** 2 && Math.abs(w.at(c.x, c.z) - y) < arm.blast + 2) { say('chest', { i, x: c.x, z: c.z }); me.found += c.gold; pay(me, c.gold, 'treasure'); w.chests[i] = w.chest(r); say('hide', { i, c: w.chests[i] }); } });
    if (w.at(x, z, y) > -4.5 && Math.abs(x) < w.HALF && Math.abs(z) < w.HALF) change({ k: 'hole', x, y, z, r: arm.blast * 0.95, d: arm.dig });
  }
  const move = (p, to) => { p.x = to.x; p.z = to.z; p.y = w.at(p.x, p.z, to.y); say('move', { p: p.id, x: p.x, y: round(p.y), z: p.z }); };

  if (arm.kind === 'tower' && !dry) { t = 0.3; say('puff', { x: me.x, y: me.y, z: me.z }); change({ k: 'column', x: me.x, y: me.y, z: me.z, r: 3.4, d: 7 }); }
  else if (arm.kind === 'hop' && !dry) { t = 0.3; say('puff', { x: me.x, y: me.y, z: me.z }); t = 0.9; move(me, (w.den && r() < CAVE && w.lair(r, 14)) || w.spot(r, 25)); }
  else if (arm.kind === 'rum' && !dry) { t = 0.4; me.hp = Math.min(100, me.hp + 50); say('heal', { p: id, hp: me.hp }); }
  else if (arm.kind === 'shield' && !dry) { t = 0.4; me.shield = true; say('shield', { p: id, on: true }); }
  else {
    const d = points(w, me, yaw, pitch), m = muzzle(w, me, yaw, pitch), v = (SPEED_MIN + (SPEED_MAX - SPEED_MIN) * Math.max(0, Math.min(1, power)));
    balls.push({ kind: arm.kind || 'ball', x: m.x, y: m.y, z: m.z, vx: d.x * v, vy: d.y * v, vz: d.z * v, t0: 0, pts: [], left: 4 }); if (!dry) say('shot', { p: id, w: arm.id });
  }
  /** Water and lava do not stop a shot: it goes in with a splash, and on to the ground below. */
  const dip = b => { const top = dry ? null : w.liquid(b.x, b.z); if (top == null) b.dipped = false; else if (!b.dipped && b.y < top + (top > 0 ? 0.6 : 0)) { b.dipped = true; say('splash', { x: round(b.x), y: round(top), z: round(b.z) }); } };
  const tracks = balls.slice();
  for (let n = 0; (balls.length || later.length) && n < 60 * 25; n++) {
    for (const l of later.slice()) if (t >= l.at) { later.splice(later.indexOf(l), 1); if (l.run) { l.run(); continue; } const k = { kind: 'shell', t0: round(t), pts: [], ...l.b }; balls.push(k); tracks.push(k); }
    for (const b of balls.slice()) {
      if (n % 2 === 0 && !dry) b.pts.push(round(b.x), round(b.y), round(b.z));
      const end = () => { b.pts.push(round(b.x), round(b.y), round(b.z)); b.over = true; balls.splice(balls.indexOf(b), 1); };
      if (b.rolling) {
        const g = w.normal(b.x, b.z, b.y); b.vx += g.x * GRAVITY * STEP; b.vz += g.z * GRAVITY * STEP; const drag = w.slick(b.x, b.z) ? 0.9985 : 0.993; b.vx *= drag; b.vz *= drag;
        b.x += b.vx * STEP; b.z += b.vz * STEP; b.y = w.at(b.x, b.z, b.y) + 0.5; b.rolling += STEP; b.slow = Math.sqrt(b.vx * b.vx + b.vz * b.vz) < 1.2 ? (b.slow || 0) + STEP : 0;
        const touch = w.up().some(p => (p !== me || b.rolling > 0.6) && (p.x - b.x) ** 2 + (p.z - b.z) ** 2 < 4 && Math.abs(p.y - b.y) < 4);
        dip(b); if (touch || b.slow > 0.4 || b.rolling > 7) { end(); blast(b.x, b.y, b.z, arm); }
        continue;
      }
      if (b.dug) { if ((b.dug += STEP) > 0.8) { end(); blast(b.x, w.at(b.x, b.z, b.through ? undefined : b.y + 1) + (b.through ? 0.5 : -0.3), b.z, arm); } continue; }
      const light = b.kind === 'rocket';
      b.vy -= GRAVITY * (light ? 0.45 : 1) * STEP; if (!light && b.kind !== 'shell') { b.vx += w.wind.x * STEP; b.vz += w.wind.z * STEP; }
      b.x += b.vx * STEP; b.y += b.vy * STEP; b.z += b.vz * STEP;
      if (b.kind === 'cross' && !b.split && b.vy <= 0 && !dry) {
        b.split = true; const l = Math.hypot(b.vx, b.vz) || 1, fx = b.vx / l * 4.5, fz = b.vz / l * 4.5;
        for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = { ...b, vx: b.vx + fx * a + fz * c, vz: b.vz + fz * a - fx * c, t0: round(t), pts: [round(b.x), round(b.y), round(b.z)] }; balls.push(k); tracks.push(k); }
        say('puff', { x: round(b.x), y: round(b.y), z: round(b.z) });
      }
      let hit = null; for (let q = 2; q >= 0 && !hit; q--) {      // also between two steps: a fast ball moves further than a barrel is thick
        const x = b.x - b.vx * STEP * q / 3, y = b.y - b.vy * STEP * q / 3, z = b.z - b.vz * STEP * q / 3; hit = w.up().find(p => (p !== me || n > 40) && touches(w, p, x, y, z)); if (hit) { b.x = x; b.y = y; b.z = z; } }
      const spot = w.ground(b.x, b.z, b.y), ceiling = b.y > spot.c - 0.2, ground = spot.y, pool = w.liquid(b.x, b.z), lava = pool > 0 ? pool : null;
      dip(b);
      if (!hit && !ceiling && b.y > ground + 0.2) { if (b.y < -20) end(); continue; }
      if (dry) { down = { x: b.x, y: b.y, z: b.z, t }; end(); continue; }
      if (ceiling && !hit && (b.kind === 'roller' || b.kind === 'mound' || b.kind === 'warp')) { b.y = spot.c - 0.3; b.vy = Math.min(0, -b.vy * 0.3); b.vx *= 0.7; b.vz *= 0.7; continue; }      // these come down again and work on the floor
      if (b.kind === 'broad') {      // the ship's seven guns, one after the other, along the way the marker flew
        end(); const l = Math.hypot(b.vx, b.vz) || 1, ux = b.vx / l, uz = b.vz / l; say('broad', { x: round(b.x), y: round(Math.max(ground, 0)), z: round(b.z) });
        for (let i = 0; i < 7; i++) { const a = (i - 3) * 3.4 + r() * 2 - 1, c = r() * 5 - 2.5; later.push({ at: t + 1.1 + i * 0.22, b: { x: b.x + ux * (a - 22) - uz * c, y: Math.max(ground, 0) + 45, z: b.z + uz * (a - 22) + ux * c, vx: ux * 12, vy: -10, vz: uz * 12 } }); } continue; }
      if (b.kind === 'mound') { end(); change({ k: 'mound', x: b.x, y: ground + 0.1, z: b.z, r: 6.5, d: 4.5 }); say('puff', { x: round(b.x), y: round(b.y), z: round(b.z) }); }
      else if (b.kind === 'warp') { end(); say('puff', { x: me.x, y: me.y, z: me.z }); if (lava != null) drown(b, lava); else if (ground < 0.1) drown(b, 0); else if (w.den && (spot.s || ground > b.y + 1.5)) { const to = w.room(b.x, b.z, b.y); move(me, { x: round(to.x), y: to.y, z: round(to.z) }); } else move(me, { x: round(b.x), y: ground + 0.1, z: round(b.z) }); }
      else if (b.kind === 'drill' && !hit && !ceiling) { b.dug = STEP; b.through = !!spot.s && spot.y === spot.s.o;      /* through the roof, into the cave */ b.y = ground - 1; say('puff', { x: round(b.x), y: round(ground), z: round(b.z) }); }
      else if (b.kind === 'roller' && !hit) { b.rolling = STEP; b.vx *= 0.6; b.vz *= 0.6; b.y = ground + 0.5; }
      else if (b.kind === 'bounce' && !hit && b.left-- > 0) {
        const g = ceiling ? { x: 0, y: -1, z: 0 } : w.normal(b.x, b.z, b.y), s = b.vx * g.x + b.vy * g.y + b.vz * g.z; blast(b.x, b.y, b.z, arm);
        b.vx = (b.vx - 1.7 * s * g.x) * 0.75; b.vy = ceiling ? -Math.abs(b.vy) * 0.6 : Math.max(6, (b.vy - 1.7 * s * g.y) * 0.85); b.vz = (b.vz - 1.7 * s * g.z) * 0.75; b.y = ceiling ? spot.c - 0.6 : Math.max(b.y, w.at(b.x, b.z, b.y) + 0.6);
      } else { end(); blast(b.x, b.y, b.z, arm, hit); }
    }
    t += STEP;
  }
  if (dry) return down;
  const run = INSTANT.has(arm.kind) ? null : w.spill();
  if (run) {      // the crater is open: lava runs down, burns who stands in its way, and stays there
    const from = t = Math.max(t, last) + 0.5; say('flow', run); const { N, HALF } = w;
    const met = w.up().filter(p => !p.lost).map(p => ({ p, n: run.c.findIndex(k => ((k % N) * CELL - HALF - p.x) ** 2 + (Math.floor(k / N) * CELL - HALF - p.z) ** 2 < 2.9) })).filter(m => m.n >= 0).sort((a, b) => a.n - b.n);
    for (const { p, n } of met) { t = from + run.s[n] / 100; harm(p, 70, 'burn'); }
    t = from + 3.1; const dry = w.up().filter(p => !p.lost), e = { k: 'lava', c: run.c.filter(k => !dry.some(p => ((k % N) * CELL - HALF - p.x) ** 2 + (Math.floor(k / N) * CELL - HALF - p.z) ** 2 < 4.4)), d: 0.5, /* whoever lives through it keeps the spot they stand on */ y: round(Math.max(1.5, w.lava.y - Math.min(2, run.c.length / 250))) }; w.edit(e); say('edit', { e }); settle(); w.chests.forEach((c, i) => { if (w.liquid(c.x, c.z) != null) { w.chests[i] = w.chest(r); say('hide', { i, c: w.chests[i] }); } }); last = t + 1.2;
  }
  let fell = 0; for (const p of w.players) if (p.lost) { delete p.lost; if (p.lives > 0) p.down = true; fell = 1; }      // off the map until their own turn
  for (const b of tracks) ev.push({ t: b.t0, k: 'ball', kind: b.kind, pts: b.pts });
  ev.sort((a, b) => a.t - b.t);      // (a stable sort: things at the same moment stay in the order they happened)
  return { by: id, w: arm.id, ev, end: round(Math.max(last, ...ev.map(e => e.k === 'ball' ? e.t + e.pts.length / 90 : e.t)) + (INSTANT.has(arm.kind) ? 1.9 : 0.8) + fell) };
}

/** How the three computers differ. off: how far a shot goes astray at first, learn: how fast that gets less, arms: how often it takes something better than a
 *  cannonball, wall: how often it throws up a hill when someone has it in plain sight, lazy: how often it just lets a turn go by. */
export const BOTS = [{ off: 0.34, learn: 0.1, arms: 0.08, wall: 0.08, lazy: 0.1 }, { off: 0.16, learn: 0.5, arms: 0.35, wall: 0.12, lazy: 0 }, { off: 0.08, learn: 0.5, arms: 0.35, wall: 0.2, lazy: 0 }];
/** The computer's turn. It looks for a shot that lands on someone, and then misses a little, less every time. It may also heal, build a hill in
 *  front of itself, get out of the cave, go for treasure, or pass with a shot at nothing when no shot is any good. skill 0 to 2. */
export function think(w, id, skill = 1, tries = 0, r = Math.random) {
  const me = w.players.find(p => p.id === id), up = w.up(), foes = up.filter(p => p.team !== me.team), bot = BOTS[skill], within = p => w.inside(p.x, p.z, p.y), far = (a, b = me) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b = me) => Math.atan2(a.x - b.x, a.z - b.z); if (!foes.length) return null;
  const aim = (yaw, pitch, power, arm) => { const a = aimFor(w, me, yaw, pitch), q = fire(w, id, a.yaw, a.pitch, power, arm.id, r, true); return q && { yaw: a.yaw, pitch: a.pitch, power, x: q.x, y: q.y, z: q.z }; }, does = (a, arm) => ({ yaw: round(a.yaw), pitch: round(a.pitch), power: Math.round((a.power || 0) * 1000) / 1000, w: arm });
  const has = id => me.gold >= weapon(id).cost, BALL = WEAPONS[0], near = foes.slice().sort((a, b) => far(a) - far(b)), caved = within(me);
  /** Whether a shot that lands there would hurt its own side more than it is worth. */
  const own = (q, arm) => up.some(p => p.team === me.team && Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < (arm.blast || 4) + 1);
  /** Lets the turn go by: a cannonball to where nobody is. */
  const pass = () => { let best = null, room = -1; for (let n = 0; n < 14; n++) { const a = aim(r() * 6.283, 0.2 + r() * 0.8, 0.2 + r() * 0.8, BALL); if (!a) continue; const d = Math.min(...up.map(p => Math.hypot(p.x - a.x, p.z - a.z))); if (d > room) { room = d; best = a; } } return best && room > 6 ? does(best, 'ball') : null; };
  if (me.hp < 45 && has('rum') && r() < (skill ? 0.6 : 0.25)) return does(me, 'rum');
  if (r() < bot.lazy) { const a = pass(); if (a) return a; }
  // Someone has it in plain sight: a hill in between, close by.
  const eye = near.find(p => w.sees(p, me)); if (eye && far(eye) > 24 && has('mound') && r() < bot.wall * (me.hp < 60 ? 2.5 : 1)) { let best = null; for (const pitch of [-0.3, -0.15, 0, 0.9, 1.2, 1.35]) for (const power of [0, 0.08, 0.16]) { const a = aim(to(eye), pitch, power, weapon('mound')); if (!a) continue; const off = Math.abs(far(a) - 10); if (w.liquid(a.x, a.z) == null && off < 3 && (!best || off < best.off)) best = { ...a, off }; } if (best) return does(best, 'mound'); }
  let foe = r() < 0.7 ? near[0] : near[Math.floor(r() * near.length)];
  const rich = WEAPONS.filter(a => ['cross', 'bounce', 'keg', 'rocket', 'drill', 'broad'].includes(a.id) && a.cost <= me.gold), apart = within(foe) && !caved; let arm = rich.length && r() < bot.arms ? rich[Math.floor(r() * rich.length)] : BALL, best = null; const good = 14, goal = foe;
  if (apart && has('drill')) arm = weapon('drill');      // goes through the roof of the cave
  else if (apart) { const c = w.chests.filter(c => !w.slab(c.x, c.z) && far(c) > 8).sort((a, b) => far(a) - far(b))[0]; if (c) foe = c; arm = BALL; }      // gold for a drill first
  const keep = a => { if (!a || own(a, arm)) return; const miss = far(a, foe); if (!best || miss < best.miss) best = { ...a, miss }; };
  if (caved) {      // straight at someone, or out of one of the ways. If nothing comes near: away from here
    const d = w.den, out = d.ways.map(a => to({ x: d.x + Math.sin(a) * 50, z: d.z + Math.cos(a) * 50 }));
    for (const yaw of [to(foe), ...out, ...out.map(a => a - 0.06), ...out.map(a => a + 0.06)]) for (const pitch of [0, 0.06, 0.13, 0.2]) for (const power of [0.3, 0.5, 0.7, 0.85, 1]) keep(aim(yaw, pitch, power, arm));
    if (!best || best.miss > good) {
      if (has('warp') && (!has('hop') || r() < 0.7)) {      // rides its own ball out of the cave, the way that ends nearest to someone
        let way = null; for (const yaw of out) for (const pitch of [0.03, 0.09, 0.15, 0.21]) for (const power of [0.5, 0.65, 0.8, 1]) { const a = aim(yaw, pitch, power, weapon('warp')); if (!a || w.slab(a.x, a.z) || w.liquid(a.x, a.z) != null || w.at(a.x, a.z) < 1.5 || w.normal(a.x, a.z).y < 0.75 || far(a) < 30) continue; const n = Math.abs(far(a, goal) - 40); if (!way || n < way.n) way = { ...a, n }; } if (way) return does(way, 'warp');
      }
      if (has('hop')) return does(me, 'hop');
      const gold = w.chests.filter(c => w.inside(c.x, c.z, w.at(c.x, c.z)) && far(c) > 5).sort((a, b) => far(a) - far(b))[0]; best = null; arm = BALL;      // no gold to get away: the treasure in here
      if (gold) { foe = gold; for (const pitch of [-0.2, -0.05, 0.1, 0.25]) for (let power = 0; power < 0.5; power += 0.05) keep(aim(to(gold), pitch, power, arm)); }
    }
  } else for (const pitch of arm.kind === 'rocket' ? [0.15, 0.35, 0.6] : [0.75, 1, 0.5, 1.2]) {
    let yaw = to(foe), power = 0.5, step = 0.25; const want = far(foe);
    for (let n = 0; n < 14; n++) { const a = aim(yaw, pitch, power, arm); if (!a) break; keep(a); const turn = to(foe) - to(a); yaw += Math.atan2(Math.sin(turn), Math.cos(turn)); power = Math.max(0, Math.min(1, power + (far(a) < want ? step : -step))); step *= 0.62; }
    if (best && best.miss < 2) break;
  }
  if (!caved && (!best || best.miss > good)) {      // a mountain in between: to somewhere better, or the nearest treasure to pay for that
    if (has('warp') && (!has('hop') || r() < 0.5)) { let way = null; for (let n = 0; n < 30; n++) { const a = aim(r() * 6.283, 0.3 + r() * 0.7, 0.4 + r() * 0.6, weapon('warp')); if (!a || w.slab(a.x, a.z) || w.liquid(a.x, a.z) != null || w.at(a.x, a.z) < 1.5 || w.normal(a.x, a.z).y < 0.75 || far(a) < 20 || Math.abs(a.x) > w.HALF - 8 || Math.abs(a.z) > w.HALF - 8) continue; const d = Math.abs(far(a, goal) - 45) + (w.sees({ x: a.x, z: a.z, y: w.at(a.x, a.z) }, goal) ? 0 : 20); if (!way || d < way.d) way = { ...a, d }; } if (way) return does(way, 'warp'); }
    if (has('hop')) return does(me, 'hop');
    best = null; arm = BALL; for (const c of w.chests.filter(c => !w.slab(c.x, c.z) && far(c) > 8).sort((a, b) => far(a) - far(b)).slice(0, 2)) { foe = c; for (const pitch of [0.4, 0.8]) for (let power = 0; power < 0.9; power += 0.06) keep(aim(to(c), pitch, power, arm)); if (best && best.miss < 3) break; best = null; }
  }
  if (!best || best.miss > good) { const a = pass(); if (a) return a; if (!best) return null; }      // nothing comes near anyone: better to keep the gold
  const off = bot.off / (1 + tries * bot.learn), g = () => (r() + r() + r() - 1.5) / 1.5;
  return does({ yaw: best.yaw + g() * off, pitch: best.pitch, power: Math.max(0, Math.min(1, best.power + g() * off * 0.7)) }, arm.id);
}

// The slot machine for whoever is watching, played with the gold of the match.
/** The symbols: name, how many of the 20 stops on a reel it has, what three pay and what two pay, times the bet. */
export const SYMBOLS = [['cobra', 1, 50, 6], ['skull', 2, 25, 3], ['chest', 3, 12, 2], ['rum', 4, 8, 2], ['anchor', 5, 5, 1], ['swords', 5, 4, 1]], STOPS = SYMBOLS.flatMap(([, n], i) => Array(n).fill(i));
export const spin = (r = Math.random) => [0, 1, 2].map(() => STOPS[Math.floor(r() * STOPS.length)]);
/** How big a show a result gets: 0 nothing, 1 the bet back, 2 a small win, 3 a big one, 4 a huge one, 5 the jackpot. */
export const tier = times => times >= 50 ? 5 : times >= 12 ? 4 : times >= 4 ? 3 : times > 1 ? 2 : times ? 1 : 0;
/** How many times the bet comes back: all three alike, two alike anywhere, or nothing. */
export function pays([a, b, c]) { if (a === b && b === c) return SYMBOLS[a][2]; const two = a === b || a === c ? a : b === c ? b : null; return two == null ? 0 : SYMBOLS[two][3]; }
