// The rules of the game, with no graphics and no network in them, so they can be tested on their own.
// The host's device works out every shot here and sends everyone the list of what happened; the others only show it.
import { isle, laid, HOUSES, PIER, TOWER, TREES, LEVEL } from './isle.js?v=2701021412';
import { KINDS, vessel, holed, stove, bare, strand } from './adrift.js?v=2701021412';
import { Flow, momentOf, unpack as lay } from './liquid.js?v=2701021412';
import { ARC, LAKE, TOP, FOOT as TOE, wall, rocks, land as vale, settle as level, fill } from './dam.js?v=2701021412';
/** A small map. Each World has its own N, SIZE and HALF (the squares of the ground stay as big): use those, these are only for a small one. */
export const N = 161, SIZE = 128, CELL = SIZE / (N - 1), HALF = SIZE / 2;
/** The wind on The Maelstrom. true: like a real twister, strongest near it, with a pull toward it and arrows on the little map. false: as it was first, the same everywhere. */
export const REAL_TWISTER = true;
/** How thick the deck of a ship is, for a ball. */
const DECK = 0.6;
export const GRAVITY = 16, SPEED_MIN = 8, SPEED_MAX = 46, STEP = 1 / 60, ROCKET = 58 /* how fast a Rocket flies, always: it has no power to choose */, MAX_PITCH = 1.45, MIN_PITCH = -1.25;
/** How high the bottom of the sea lies. */
export const BED = -2.3;
export const COLORS = ['#ff4d4d', '#2ea8ff', '#ffc52e', '#4fd662'];
/** Whether a match is played in teams, and the color of a player: in teams that of the side, red or blue. */
export const sides = all => new Set(all.map(p => p.team)).size < all.length, color = (p, all) => COLORS[sides(all) ? p.team : p.color];
export const MAPS = [['cove', 'Cobra Cove'], ['isles', 'Broken Scales'], ['ridge', 'Serpent Spine'], ['volcano', 'Mount Venom'], ['desert', 'Sidewinder Dunes'], ['frost', 'Frostfang Peak'], ['tide', 'High Tide'], ['wreck', 'Shipwreck Graveyard'], ['fort', 'Blackpowder Fort'], ['twister', 'The Maelstrom'], ['trench', 'Trench'], ['isle', 'Epstein\'s Island'], ['dam', 'The Broken Dam'], ['glitch', 'The Glitch']];
/** The maps that are bigger than small: how many squares to a side. medium: 264 across instead of 128. */
export const MEDIUM = { desert: 331, wreck: 331, fort: 331 };
/** And the biggest: 336 across. */
export const LARGE = { frost: 421, twister: 421, trench: 421, isle: 421, dam: 421, glitch: 421 };
/** What stands on Trench, and how big it is (half its width, half its length, its height): balls stop at it, and a hole dug under it destroys it. hp: how many it takes. Tanks drive (see World.march); their guns, like everything the two armies do, harm no cannon. */
export const PROPS = { gun: [0.9, 1.9, 1.5], nest: [0.8, 0.9, 1.1], box: [3, 2.5, 2.7, 2], tank: [1.5, 3.7, 2.5], wall: [0.4, 2.6, 3.6], tent: [1.9, 2.6, 2.1], truck: [1.2, 2.9, 2.4], crates: [1.1, 0.9, 1.2] }, TANK_S = 8;
/** The Glitch is sewn together from pieces of all other maps in MAPS, also of those that are added later. A piece is cut out around a random spot of its map.
 *  Whatever should rather be cut out around something special says so here: at, where that is; r, how wide it has to be; often, 0 to 1. */
const PIECES = { dam: { at: [[0, -24]], r: 78, often: 0.6 /* the wall, with no water behind it any more */ }, volcano: { at: [[0, 0]], r: 76, often: 1 /* whole, or there is a crater without lava */ }, fort: { at: [[-48, 0], [48, 0], [0, 0]], r: 106, often: 0.75 }, twister: { at: [[0, 0]], r: 70, often: 0.35 }, frost: { at: [[-6, 4]], r: 112, often: 0.5 }, desert: { at: [[0, 0], [-50, -34], [56, 30]], r: 66, often: 0.5 }, wreck: { at: [[0, 0]], r: 66, often: 0.8 /* one of the ships lies there */ }, isle: { at: [[-115, 90]], r: 52, often: 0.85, only: 1 /* just the temple, or nothing of it */ } };
/** High Tide: how much higher the sea stands, one step for every turn it takes. (In the rules the sea stays at 0 and the land goes down.) */
/** What a sandstorm takes from everyone. */
export const SAND = 5;
export const TIDES = [0, 1.6, 2.6, 3.4, 4.2, 5, 5.8];      // High Tide: how high the sea stands after each step. It only ever rises, and after the last of these by MORE a round, for as long as the match goes on
export const MORE = 0.8;
/** High Tide: how far a pillar for someone who comes back stands out of the water after the next rise, and how near to someone else the land may be before they get one. */
export const PILLAR = 2.4, APART = 36;
/** Blackpowder Fort: what a barrel does when it goes up. */
/** Seconds from the start of docs/launcher.wav to its loudest sample: a grenade leaves the barrel right then. A new recording has to keep to it. */
export const THUUMP = 0.11;
const KEG = { blast: 5.5, hurt: 65, dig: 2 };
/** What the bombers on Trench drop, how many of them come, and how many bombs each has. */
/** An eruption: the burning rocks it throws, and how far from its middle the wall of the crater is at its highest. */
const CHUNK = { id: 'chunk', blast: 3.6, hurt: 40, dig: 1.3 }, CREST = 14;
const BOMB = { id: 'bomb', blast: 4.4, hurt: 50, dig: 1.7 }, BOMBERS = 4, BOMBS = 9;
/** What a weapon costs here: nothing in Creative Mode; on High Tide whatever gets you up or away is a quarter of the price. */
export const cost = (w, arm) => w.free ? 0 : w.tide && (arm.id === 'tower' || arm.id === 'hop' || arm.id === 'warp') ? arm.cost / 4 : arm.cost;
/** How high the ice lies. It is thin: a hole in it opens the sea below. */
const ICE = 0.75;
/** How often someone comes to stand in the cave instead of anywhere else. */
export const CAVE = 0.1;
/** On a bigger map nobody is put further than this from anyone else, so a plain cannonball can always get there. */
export const REACH = 108;
export const SKIES = [['day', 'Sunny'], ['dusk', 'Sunset'], ['storm', 'Storm']];
export const TURN_MS = 45000;
/** One foot. Whatever is said in feet in this game is measured with it. */
export const FOOT = 1.525;
/** How fast a cannon drives with the stick all the way up. */
export const DRIVE_FAST = 6;

// blast: how wide, hurt: damage at the centre, dig: how deep the hole is. kind says how it behaves (see fly below).
// g: where it is in the list, an attack if it does not say.
export const WEAPONS = [
  { id: 'ball', name: 'Cannonball', cost: 0, blast: 3.6, hurt: 60, dig: 1.6, tip: 'Free, and never runs out' },
  { id: 'mound', g: 'use', name: 'Dirt Mound', cost: 20, kind: 'mound', tip: 'Raises a hill where it lands' },
  { id: 'digger', g: 'use', name: 'Digger', cost: 20, blast: 4.5, hurt: 15, dig: 4, tip: 'A deep hole, little damage' },
  { id: 'tower', g: 'use', name: 'Tower', cost: 200, kind: 'tower', tip: 'Lifts your own cannon up high' },
  { id: 'bigdig', g: 'use', name: 'Mega Digger', cost: 200, blast: 8, hurt: 25, dig: 7, tip: 'Digs down to the sea' },
  { id: 'cross', name: 'Scattershot', cost: 300, kind: 'cross', blast: 2.2, hurt: 15, dig: 0.8, tip: 'Splits into eight slivers halfway to where it lands' },
  { id: 'bounce', name: 'Bouncer', cost: 300, kind: 'bounce', blast: 3.4, hurt: 45, dig: 1, tip: 'Explodes on every bounce' },
  { id: 'rocket', name: 'Rocket', cost: 400, kind: 'rocket', blast: 5, hurt: 80, dig: 2, tip: 'Flies dead straight, whatever the wind' },
  { id: 'keg', name: 'Grenade Launcher', cost: 500, blast: 8.5, hurt: 110, dig: 3.5, tip: 'A very big explosion' },
  { id: 'drill', name: 'Drill Charge', cost: 300, kind: 'drill', blast: 5.4, hurt: 60, dig: 2.4, tip: 'Flies flat, drills through up to 10 ft, then blows up' },
  { id: 'broad', name: 'Broadside', cost: 700, kind: 'broad', blast: 3.2, hurt: 40, dig: 1.2, tip: 'A flare shows the ship where to fire its seven guns' },
  { id: 'rum', g: 'use', name: 'Barrel of Rum', cost: 250, kind: 'rum', tip: 'Heals you by 50' },
  { id: 'shield', g: 'use', name: 'Plasma Shield', cost: 350, kind: 'shield', tip: 'Stops the next hit you take' },
  { id: 'hop', g: 'move', name: 'Lucky Hop', cost: 500, kind: 'hop', tip: 'Moves you somewhere random' },
  { id: 'drive', g: 'move', name: 'Drive', cost: 25 /* for each foot */, kind: 'drive', tip: 'Roll as far as your gold and time go. Doesn\'t use your turn' },
  { id: 'warp', g: 'move', name: 'Warp Shot', cost: 800, kind: 'warp', tip: 'Moves you to where it lands, even into the sea' },
  // (x: these have nothing to do with pirates. In the list they stand among the others)
  { id: 'void', x: 1, name: 'Black Hole', cost: 2500, kind: 'void', blast: 15, hurt: 140, dig: 4, tip: 'Swallows the land and everyone near, then collapses' },
  { id: 'laser', x: 1, name: 'Space Laser', cost: 900, kind: 'laser', blast: 3.2, hurt: 75, dig: 5.5, tip: 'Burns a trench from orbit, the way you shot' },
  { id: 'seek', x: 1, name: 'Homing Missile', cost: 800, kind: 'seek', blast: 4.5, hurt: 65, dig: 1.8, tip: 'Turns toward the nearest enemy in flight' },
  { id: 'firework', x: 1, name: 'Firework', cost: 600, kind: 'firework', blast: 3.5, hurt: 30, dig: 1, tip: 'A direct hit kills. Its sparks set you on fire' },
  { id: 'meteor', x: 1, name: 'Meteor', cost: 700, kind: 'meteor', blast: 13, hurt: 95, dig: 6, tip: 'A burning rock from space that scatters fire' },
  { id: 'push', x: 1, name: 'Almighty Push', cost: 800, kind: 'push', hurt: 20, tip: 'Blows players and trees away in front of you' },
  { id: 'carve', g: 'use', x: 1, name: 'Terrain Laser', cost: 250 /* for each step, four in a second */, rate: 1000, kind: 'carve', tip: 'Cuts ground from your barrel. Aim while it burns' },
  { id: 'quake', x: 1, name: 'Earthquake', cost: 1500, kind: 'quake', hurt: 18, tip: 'Rips the land open from you to where it lands, and on' },
  { id: 'wall', g: 'use', x: 1, name: 'Great Wall', cost: 500, kind: 'wall', tip: 'A long stone wall where it lands' },
  { id: 'thor', x: 1, name: 'Rod from God', cost: 2200, kind: 'thor', blast: 12, hurt: 130, dig: 8, tip: 'A tungsten rod from orbit. It stays there' },
  { id: 'nuke', x: 1, name: 'The Big One', cost: 2500, kind: 'nuke', blast: 15, hurt: 140, dig: 9, tip: 'Stand very, very far away' },
];
/** Goes up by one when the same seed and the same changes give other ground than before: then a match that is going on gets the new ground, whole again, and everyone a safe spot on it: resettle (a test in tests/sim.test.mjs notices the change). */
export const WORLD = 7;
/** A packed match for a version that builds its map in another way: see WORLD. */
export function resettle(d) {
  if (!MAPS.some(m => m[0] === d.map)) d = { ...d, map: 'cove', edits: [] };      // a map that is gone
  const w = unpack({ ...d, kegs: undefined, props: undefined, edits: (d.edits || []).filter(e => e.k === 'tide') }); for (const p of w.players) { const q = w.at(p.x, p.z) > 1 && w.liquid(p.x, p.z) == null && !w.slab(p.x, p.z) && w.normal(p.x, p.z).y > 0.97 ? p : (p.x = null, w.spot(Math.random, 18)); p.x = q.x; p.z = q.z; const e = q !== p && w.low(w.at(p.x, p.z)) && w.bed(q, true); if (e) w.edit(e); p.y = w.at(p.x, p.z); } w.chests = w.chests.map(() => w.chest(Math.random)); return pack(w);
}
/** What falls from above, and no wind moves. */
const tenth = v => Math.round(v * 10) / 10;      // sparks are many: less to send
/** How much of the usual weight these have: they fly flatter. */
const FLAT = { drill: 0.35, charge: 0.35 }, pull = kind => GRAVITY * (FLAT[kind] || 1);
/** How wide the circle is that a Broadside's shells come down in. */
const SALVO = 10;
/** A Drill Charge: how long it sits on what it hit before it goes in, how fast it goes, and how far at most. */
const BITE = 0.5, BORE = 13, DEEP = 10 * FOOT;
const STILL = new Set(['shell', 'rock', 'bomb', 'rod', 'chunk']);
/** Scattershot: twenty feet before someone, or before what it is about to hit, it splits. */
const SPLIT = 20 * FOOT, STEER = 0.4 /* how much of a miss the slivers make up for */, SPREAD = [0.95, 3.2] /* how far from the middle they come down: three, and five around them */;
/** How far from its landing an Earthquake leans towards the nearest enemy: right through them, if they are in that circle of ten feet. */
export const QUAKE_LOCK = 5 * FOOT;
export const INSTANT = new Set(['tower', 'hop', 'rum', 'shield', 'carve', 'push', 'drive']);
/** The parts of the list of attacks, in this order. */
export const GROUPS = [['move', 'Movement'], ['hit', 'Attack'], ['use', 'Utility']], group = a => a.g || 'hit';
export const weapon = id => WEAPONS.find(w => w.id === id) || WEAPONS[0];

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const round = v => Math.round(v * 100) / 100 + 0;      // (+ 0: never minus zero, which does not survive the way to another device)

/** How much of a rod stands out of the ground. */
export const ROD = 13;
/** The land of the last two matches as it was at the start. Making it takes up to half a second, and it is needed again whenever someone joins, comes back or looks at the map that is then played. */
const kept = new Map(), copies = typeof structuredClone === 'function';
export class World {
  /** [cut]: only this part of it is needed, { x, z, r }, as a piece of The Glitch. */
  constructor(seed, map, sky = 'day', cut = null) {
    const name = copies && !cut && (seed >>> 0) + map, was = name && kept.get(name); if (was) { Object.assign(this, structuredClone(was)); this.sky = map === 'twister' ? 'storm' : sky; kept.delete(name); kept.set(name, was); return; }
    this.#make(seed, map, sky, cut); if (name) { kept.set(name, structuredClone({ ...this })); if (kept.size > 2) kept.delete(kept.keys().next().value); }
  }
  #make(seed, map, sky, cut) {
    const N = this.N = MEDIUM[map] || LARGE[map] || 161; this.ice = map === 'frost' ? new Uint8Array(N * N) : null; this.SIZE = (N - 1) * CELL; this.HALF = this.SIZE / 2; this.sky = map === 'twister' ? 'storm' /* always */ : sky; this.lava = map === 'volcano' ? { x: 0, z: 0, r: 8.5, y: 14, full: 14 } : null; this.seed = seed >>> 0; this.map = map; this.h = new Float32Array(N * N); this.dirt = new Float32Array(N * N); this.ash = new Float32Array(N * N); /** Lava on the ground, in the crater too: how deep it is on every spot, and how many spots have some. See liquid.js. */ this.melt = new Float32Array(N * N); this.burning = 0;
    this.stuff = map === 'wreck' || map === 'fort' || map === 'isle' || map === 'dam' ? new Uint8Array(N * N) : null;      /* what someone built: 1 stone, 2 wood */ this.kegs = []; this.posts = null; this.tide = map === 'tide' ? { step: 0 } : null; this.sunk = 0; this.twist = map === 'twister' ? { x: 0, z: 0, r: 7, top: 66, off: false } : null;      /* off: it has died down for a round */
    /** Whether something other than the players gets a turn here: see nature. */ this.env = map === 'volcano' || map === 'tide' || map === 'frost' || map === 'desert' || map === 'twister' || map === 'trench'; /** Frostfang Peak and Sidewinder Dunes: whether a blizzard (there it is a sandstorm) blows, and how many rounds there are until the next one (on The Maelstrom: until the twister dies down). */ this.blizzard = false; this.calm = map === 'frost' || map === 'desert' || map === 'twister' || map === 'trench' ? 5 : 0;
    /** How many more rounds until the volcano erupts, if it can. */ this.boil = 5;
    this.fires = []; /* what a meteor has left burning: x, z, n (how many more turns), by */ this.rods = []; /* left standing by a Rod from God */ this.brick = null; this.edits = []; this.players = []; this.chests = []; this.wind = { x: 0, z: 0 }; this.fell = [];
    /** Ground with a gap under it, for every spot: whether (roof: 1 the cave, 2 shot open), from where (under) to where (over), and how much its top is dug up. Then h is the floor of the gap. */ this.roof = null; this.roofs = 0;
    this.over = null; if (!cut) { this.over = new Float32Array(N * N); this.under = new Float32Array(N * N); this.top = new Float32Array(N * N); this.roof = new Uint8Array(N * N); } this.towers = null; this.houses = null; this.props = null; this.ways = new Map(); this.parts = null; if (map === 'glitch') { this.#sew(); this.#brew(); this.#shore(); return; } this.#raise(cut); if (map === 'frost' && !cut) this.#cave(-6, 4); if (map === 'wreck') this.#ships(); if (map === 'fort') this.#forts(); if (map === 'isle') this.#village(); if (map === 'trench') this.#trenches(cut); /** What lies in melt is water, not lava. */ this.water = map === 'dam'; if (map === 'dam') this.#dam(cut); this.#plant(); this.#brew(); this.#shore();
  }
  /** The crater is full of lava, all the way down. */
  #brew() { const { N, HALF, h, lava: l } = this; if (!l) return; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (h[k] < l.y && (i * CELL - HALF - l.x) ** 2 + (j * CELL - HALF - l.z) ** 2 < l.r * l.r) this.melt[k] = l.y - h[k]; } this.#count(); }
  #count() { let n = 0; for (const d of this.melt) if (d) n++; this.burning = n; }
  /** Trench: an army on each bank of a river, never the same on both sides; half the matches are mirrored. Where things go, and the hills: [x, z] as it is before the mirror. */
  #front() {
    if (this.lay) return this.lay; const r = rng(this.seed ^ 1916), fx = r() < 0.5 ? -1 : 1, fz = r() < 0.5 ? -1 : 1, j = () => (r() - 0.5) * 12, move = l => l.map(([x, z, ...q]) => [fx * (x + j()), fz * (z + j()), ...q]), line = l => { l = l.map(([x, z]) => [fx * (x + j() * 0.8), fz * (z + j() * 0.5)]); return fz < 0 ? l.reverse() : l; }; const mid = z => this.#course(fx, fz, z), bank = l => l.map(([x, z]) => { const o = x - mid(z), far = 25 + 2 * Math.sin(z * 0.05 * fz); return Math.abs(o) < far ? [mid(z) + Math.sign(o) * far, z] : [x, z]; });      // (no front trench falls into the river)
    const w = { at: -fx, front: bank(line([[-42, -130], [-34, -102], [-46, -72], [-32, -44], [-36, -12], [-52, 18], [-44, 48], [-34, 78], [-44, 130]])), back: [line([[-68, -110], [-60, -78], [-72, -46], [-58, -16], [-78, 16], [-68, 50], [-60, 84], [-70, 112]]), line([[-96, -74], [-88, -40], [-98, -4], [-104, 30], [-92, 70]])], guns: [[-96, -88], [-88, -70], [-106, -6], [-92, 14], [-74, 92]], box: [[-62, -96]], tank: [[-82, -36], [-70, 58], [-100, 34]], tent: [[-116, -34], [-122, -22], [-112, -16], [-118, 8]], truck: [[-104, 52], [-112, -60]], crates: [[-98, -80], [-96, 2], [-70, 84], [-110, 20]], nests: [0.18, 0.46, 0.63, 0.9] };
    const e = { at: fx, front: bank(line([[40, -130], [52, -98], [38, -68], [50, -38], [38, -8], [30, 24], [42, 56], [54, 88], [44, 130]])), back: [line([[70, -108], [78, -74], [64, -46], [76, -14], [62, 16], [58, 46], [72, 74], [80, 108]]), line([[98, -78], [92, -44], [104, -10], [90, 24], [100, 64]])], guns: [[108, 14], [112, 92], [90, -104]], box: [[62, -84], [74, -14], [54, 46], [72, 112]], tank: [[92, 2], [104, 50]], tent: [[122, -22], [126, 34]], truck: [[118, -4]], crates: [[106, 24], [116, 84], [88, -94]], nests: [0.1, 0.33, 0.4, 0.58, 0.79] };
    // [x, z, x, z, half width, height]: ridges, hills and hollows
    const hills = [[-62, -100, -56, -66, 30, 20], [-66, 20, -72, 60, 32, 24], [62, -54, 62, -18, 30, 24], [60, 50, 70, 88, 32, 21], [-114, -46, -110, -6, 30, 15], [110, -88, 114, -46, 30, 15], [112, 24, 108, 62, 28, 13], [-104, 98, -88, 112, 28, 13], [0, 20, 2, 30, 11, 9]].map(([a, b, c, d, q, t]) => { const x = j(), z = j(); return [fx * (a + x), fz * (b + z), fx * (c + x), fz * (d + z), q * (0.92 + r() * 0.16), t * (0.88 + r() * 0.26)]; });
    return this.lay = { fx, fz, hills, sides: [w, e], town: [fx * 24, fz * -58], farm: [fx * -24, fz * 86], isle: [mid(fz * 24), fz * 24] };
  }
  /** The middle of the river at this z. */
  lane(z) { const { fx, fz } = this.#front(); return this.#course(fx, fz, z); }
  #course(fx, fz, z) { z *= fz; return fx * (Math.sin(z * 0.034) * 11 + Math.sin(z * 0.081 + 1) * 3); }
  /** The trenches, what stands there, and the holes from shells. digs: every trench as a line (k: front, back, way or ramp; nx, nz: towards the enemy), for the picture. */
  #trenches(cut) {
    const { N, HALF, h } = this, lay = this.#front(), r = rng(this.seed ^ 1914), was = h.slice(), D = 3, digs = this.digs = [], dig = (k, s, x0, z0, x1, z1, d0 = D, d1 = D) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1; let nx = (z1 - z0) / l, nz = -(x1 - x0) / l; if (nx * s > 0) { nx = -nx; nz = -nz; } const d = { k, s, x0, z0, x1, z1, d0, d1, nx, nz }; digs.push(d); return d; };
    // As on the photographs of the time: bays and traverses like the teeth of a comb, two or three such lines behind each other, and crooked ways between them, so that it is a web
    const line = (k, s, pts) => { const bays = [], way = []; let on = 0; for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; let nx = -uz, nz = ux; if (nx * s < 0) { nx = -nx; nz = -nz; } let t = 0; while (t < l - 2) { const deep = on++ % 2 ? 3.3 + r() * 0.9 : 0, e = Math.min(l, t + (deep ? 4 + r() * 1.4 : 6.5 + r() * 3)), w = (r() - 0.5) * 1.2; way.push([ax + ux * t + nx * deep, az + uz * t + nz * deep, deep], [ax + ux * e + nx * (deep + w), az + uz * e + nz * (deep + w), deep]); t = e; } } for (let i = 0; i + 1 < way.length; i++) { const d = dig(k, s, way[i][0], way[i][1], way[i + 1][0], way[i + 1][1]); if (i % 2 === 0 && !way[i][2]) bays.push(d); } return bays; };
    const wind = (k, s, ax, az, bx, bz, d0 = D, d1 = D) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(l / (4 + r() * 2))), nx = -(bz - az) / l, nz = (bx - ax) / l, bow = (r() - 0.5) * l * 0.35; let px = ax, pz = az; for (let i = 1; i <= n; i++) { const f = i / n, o = i === n ? 0 : Math.sin(f * 3.14159) * bow + (i % 2 ? 1 : -1) * (1 + r() * 1.1), x = ax + (bx - ax) * f + nx * o, z = az + (bz - az) * f + nz * o; dig(k, s, px, pz, x, z, d0 + (d1 - d0) * (i - 1) / n, d0 + (d1 - d0) * f); px = x; pz = z; } };
    const mid = d => [(d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2], nearest = (l, x, z) => l.reduce((a, b) => Math.hypot(mid(a)[0] - x, mid(a)[1] - z) < Math.hypot(mid(b)[0] - x, mid(b)[1] - z) ? a : b), fronts = [];
    for (const q of lay.sides) {
      const s = q.at, rows = [q.front, ...q.back].map((l, i) => line(i ? 'back' : 'front', s, l)); fronts.push(rows[0]);
      for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1]; for (let n = 1 + Math.floor(r() * 2); n < a.length; n += 2 + Math.floor(r() * 2)) { const [x, z] = mid(a[n]), to = b[Math.max(0, Math.min(b.length - 1, b.indexOf(nearest(b, x, z)) + Math.floor(r() * 5) - 2))], [X, Z] = mid(to); if (Math.hypot(X - x, Z - z) < 46) wind('way', s, x, z, X, Z); } }
      for (let i = 2; i < rows[0].length; i += 3 + Math.floor(r() * 3)) { const d = rows[0][i], [x, z] = mid(d), l = 8 + r() * 8; wind(r() < 0.5 ? 'ramp' : 'way', s, x, z, x + d.nx * l + (r() - 0.5) * 6, z + d.nz * l + (r() - 0.5) * 6, D, 0.4); }      // saps, out toward the others
      const last = rows[rows.length - 1]; for (let i = 1; i < last.length; i += 4) { const d = last[i], [x, z] = mid(d); wind('ramp', s, x, z, x - d.nx * 16, z - d.nz * 16 + (r() - 0.5) * 12, D, 0); }
    }
    // Pits for a cannon, dug beside the trenches: the only places where a player begins. Far from each other, and a short way to the trench
    let dens = [], apart = (x, z) => { let m = 1e9; for (const d of digs) { const ax = d.x1 - d.x0, az = d.z1 - d.z0, t = Math.max(0, Math.min(1, ((x - d.x0) * ax + (z - d.z0) * az) / (ax * ax + az * az || 1))); m = Math.min(m, Math.hypot(x - d.x0 - ax * t, z - d.z0 - az * t)); } return m; }, sites = [], R = 3.5;
    for (const d of digs) if (d.k !== 'ramp') for (const e of [-1, 1]) { const [X, Z] = mid(d), x = X + e * d.nx * 6.6, z = Z + e * d.nz * 6.6; if (Math.hypot(x, z) > 116 || apart(x, z) < 5.4 || Math.abs(x - this.lane(z)) < 27) continue; let low = 99, top = -99; for (let a = 0; a < 6.28; a += 0.5) { const y = this.at(x + Math.sin(a) * 5, z + Math.cos(a) * 5); low = Math.min(low, y); top = Math.max(top, y); } if (low < 5 || top - low > 4.5) continue; sites.push({ x, z, d, low, X, Z }); }
    while (dens.length < 22) { let best = null, top = 21; for (const o of sites) { const m = dens.length ? Math.min(...dens.map(q => Math.hypot(q.x - o.x, q.z - o.z))) : 60 - Math.abs(Math.hypot(o.x, o.z) - 90); if (m > top) { top = m; best = o; } } if (!best) break; dens.push(best); dig('way', best.d.s, best.X, best.Z, best.x, best.z, D, 1.8); } this.dens = dens.map(({ x, z, low }) => ({ x: round(x), z: round(z), low, y: round(Math.max(1.6, low - 2.3)) }));
    dens = this.dens; const off = (x, z) => { let m = 9801; for (const d of digs) { const ax = d.x1 - d.x0, az = d.z1 - d.z0, t = Math.max(0, Math.min(1, ((x - d.x0) * ax + (z - d.z0) * az) / (ax * ax + az * az || 1))); const px = x - d.x0 - ax * t, pz = z - d.z0 - az * t; m = Math.min(m, px * px + pz * pz); } return Math.sqrt(m); };
    const pits = this.pits = []; for (let n = 0; n < 620; n++) { const z = (r() - 0.5) * 250, belt = n < 430, x = belt ? this.lane(z) + (r() + r() - 1) * 74 : (r() - 0.5) * 250, q = belt ? 1.3 + r() ** 4 * 5.5 : 1.2 + r() * 1.4; if (off(x, z) > q + 2 && !dens.some(o => Math.hypot(o.x - x, o.z - z) < q + 6)) pits.push([x, z, q]); }
    const near = (x0, z0, x1, z1, e, f) => { const lo = v => Math.max(0, Math.floor((v + HALF) / CELL)), hi = v => Math.min(N - 1, Math.ceil((v + HALF) / CELL)); for (let j = lo(Math.min(z0, z1) - e); j <= hi(Math.max(z0, z1) + e); j++) for (let i = lo(Math.min(x0, x1) - e); i <= hi(Math.max(x0, x1) + e); i++) { const k = j * N + i; if (was[k] > 0) f(k, i * CELL - HALF, j * CELL - HALF); } };
    for (const [x, z, q] of pits) near(x, z, x, z, q * 1.7, (k, a, b) => { const f = Math.hypot(a - x, b - z) / q; h[k] = Math.max(Math.min(h[k], 1.2), h[k] + (f < 1 ? -q * 0.5 * (1 - f * f) + 0.13 * q * f * f : 0.13 * q * smooth(1.7, 1, f))); });
    const bank = new Float32Array(N * N), dug = new Float32Array(N * N); for (const d of digs) { const ax = d.x1 - d.x0, az = d.z1 - d.z0, l = ax * ax + az * az || 1; near(d.x0, d.z0, d.x1, d.z1, 3.8, (k, x, z) => { const t = Math.max(0, Math.min(1, ((x - d.x0) * ax + (z - d.z0) * az) / l)), far = Math.hypot(x - d.x0 - ax * t, z - d.z0 - az * t); dug[k] = Math.max(dug[k], (d.d0 + (d.d1 - d.d0) * t) * smooth(1.75, 0.8, far)); if (d.k === 'front' || d.k === 'back') bank[k] = Math.max(bank[k], 0.7 * smooth(3.3, 2.1, far)); else if (d.k === 'ramp') bank[k] = -9; }); }
    /** How much of the chalk from below lies here, for the picture: pale along every trench and around every hole. */
    this.soil = new Float32Array(N * N); for (const d of digs) { const ax = d.x1 - d.x0, az = d.z1 - d.z0, l = ax * ax + az * az || 1; near(d.x0, d.z0, d.x1, d.z1, 6.5, (k, x, z) => { const t = Math.max(0, Math.min(1, ((x - d.x0) * ax + (z - d.z0) * az) / l)); this.soil[k] = Math.max(this.soil[k], smooth(6, 2, Math.hypot(x - d.x0 - ax * t, z - d.z0 - az * t) + Math.sin(x * 0.9) * Math.cos(z * 0.8) * 1.1)); }); } for (const [x, z, q] of pits) near(x, z, x, z, q * 2, (k, a, b) => { this.soil[k] = Math.max(this.soil[k], 0.55 * smooth(q * 1.8, q * 0.9, Math.hypot(a - x, b - z))); });
    const flat = (x, z, e) => { const y = this.at(x, z); near(x, z, x, z, e, (k, a, b) => { h[k] += (y - h[k]) * smooth(e, e * 0.65, Math.hypot(a - x, b - z)); }); };
    for (let k = 0; k < N * N; k++) if (dug[k] > 0.02) h[k] = Math.max(1.4, Math.min(h[k], was[k] + Math.max(0, bank[k]) * 0.4 * smooth(0.4, 0, dug[k]) - dug[k])); else if (bank[k] > 0) h[k] = Math.max(h[k], was[k] + bank[k]);
    for (const o of dens) { near(o.x, o.z, o.x, o.z, 7.5, (k, a, b) => { const f = Math.hypot(a - o.x, b - o.z); if (f < R + 1) h[k] = Math.min(h[k], o.y + (h[k] - o.y) * smooth(R, R + 1, f)); else if (dug[k] < 0.02) h[k] += 0.5 * smooth(R + 3, R + 1.3, f); this.soil[k] = Math.max(this.soil[k], smooth(7, 5, f)); }); }
    const [ix, iz] = lay.isle; for (let k = 0; k < N * N; k++) { const x = (k % N) * CELL - HALF, z = Math.floor(k / N) * CELL - HALF, q = Math.abs(x - this.#course(lay.fx, lay.fz, z)), broad = 8 + 3 * Math.sin(z * lay.fz * 0.05); if (h[k] > -3 && q < broad + 9 && Math.hypot(x - ix, z - iz) > 8) h[k] += (BED - h[k]) * smooth(broad + 9, broad - 2, q); }
    if (cut) { this.dens = null; return; } this.props = []; const put = (k, s, x, z, a, e) => { if (e) flat(x, z, e); this.props.push({ k, s, x: round(x), z: round(z), a: round(a), up: true, ...(PROPS[k][3] ? { hp: PROPS[k][3] } : {}) }); };
    // The flattest place near here that is clear of trenches and of everything else
    const site = (x, z, e) => { let best = null, top = -99; for (let n = 0; n < 60; n++) { const q = n * 0.35, a = n * 2.4, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; if (this.at(X, Z) < 2.4 || dens.some(o => Math.hypot(o.x - X, o.z - Z) < e + 6) || off(X, Z) < e + 2.5 || this.props.some(p => Math.hypot(p.x - X, p.z - Z) < e + 4)) continue; const v = this.normal(X, Z).y * 12 - q * 0.12; if (v > top) { top = v; best = [X, Z]; } } return best; };
    lay.sides.forEach((q, n) => { const s = q.at, face = (x, z) => Math.atan2(this.lane(z) - x, (r() - 0.5) * 24), all = (k, l, e, turn) => { for (const [x, z] of l) { const o = site(x, z, e); if (o) put(k, s, ...o, turn ? r() * 6.2 : face(...o), e); } };
      const to = l => l.map(([x, z]) => [Math.abs(x) * s, z * lay.fz]); for (const f of q.nests) { const d = fronts[n][Math.floor(f * fronts[n].length)], [x, z] = mid(d); put('nest', s, x + d.nx * 3, z + d.nz * 3, Math.atan2(d.nx, d.nz), 0); }
      all('box', to(q.box), 6); all('gun', to(q.guns), 4.5); all('tank', to(q.tank), 5); all('tent', to(q.tent), 4, 1); all('truck', to(q.truck), 4.5, 1); all('crates', to(q.crates), 3, 1); });
    // A village that was shot to pieces on one bank, a farm, and a ruin on the island
    const house = (x, z, a, size) => { const o = site(x, z, 5); if (!o) return; flat(...o, 7); const s = Math.sin(a), c = Math.cos(a); for (const [dx, dz, b] of [[-size, 0, 0], [size, -1, 0], [-1.6, size + 0.8, 1.57], [1.9, -size - 0.8, 1.57]]) if (r() < 0.85) put('wall', 0, o[0] + dx * c + dz * s, o[1] - dx * s + dz * c, a + b, 0); };
    const [x, z] = lay.town; for (const [dx, dz, q] of [[0, 0, 4.4], [-13, 8, 3.2], [13, -7, 3.4], [6, 14, 3], [-9, -12, 3]]) house(x + dx, z + dz, r() * 1.2 - 0.6, q); house(...lay.farm, r() * 3, 3.6); house(...lay.isle, r() * 3, 3.4); this.#grid();
  }
  /** Which thing of the armies is at this spot: its number in props, or -1. */
  propAt(x, y, z, room = 0) {
    const all = this.props; for (let i = 0; i < all.length; i++) { const p = all[i]; if (!p.up) continue; const dx = x - p.x, dz = z - p.z; if (dx > 5 || dx < -5 || dz > 5 || dz < -5) continue; const s = Math.sin(p.a), c = Math.cos(p.a), [w, l, t] = PROPS[p.k]; if (Math.abs(dx * c - dz * s) > w + room || Math.abs(dx * s + dz * c) > l + room) continue; const g = this.high(p); if (y < g + t + room && y > g - 2) return i; } return -1;
  }
  /** Drives a cannon d metres on (below 0: back), the way it looks, along the ground. It stops before water, lava, cliffs, walls and whatever stands there. How far it got. */
  creep(p, yaw, d) {
    const q = points(this, p, yaw, 0), l = (Math.hypot(q.x, q.z) || 1) * Math.sign(d || 1), ux = q.x / l, uz = q.z / l, E = this.HALF - 2, all = Math.abs(d); let gone = 0;
    const near = (o, r, x, z) => { const a = (o.x - x) ** 2 + (o.z - z) ** 2; return a < r * r && a < (o.x - p.x) ** 2 + (o.z - p.z) ** 2; };      // (away from something it may always go)
    while (gone < all - 1e-6) {
      const s = Math.min(0.1, all - gone), x = p.x + ux * s, z = p.z + uz * s, y = this.at(x, z, p.y + 0.3), g = this.ground(x, z, p.y + 0.3);
      if (Math.abs(x) > E || Math.abs(z) > E || y < 0.3 || this.liquid(x, z, y) != null || Math.abs(y - p.y) > s * 1.9 + 0.02 || g.y > y + 0.5 || g.c - y < 1.8 || this.solid(x + ux, y + 2.1, z + uz)) break;
      if (this.up().some(o => o !== p && near(o, 2.6, x, z)) || this.kegs.some(o => o.up && near(o, 1.8, x, z)) || this.palms.some(o => o.up && !o.q && near(o, 1.4, x, z)) || this.rods.some(o => near(o, 2, x, z)) || (this.props && this.props.some(o => o.up && near(o, 3.4, x, z)))) break;
      p.x = x; p.z = z; p.y = y; gone += s;
    }
    if (gone) { p.x = round(p.x); p.z = round(p.z); p.y = this.at(p.x, p.z, p.y + 0.3); } return gone;
  }
  /** What a tank or a gun stands on: a trench is narrower than a tank is long. */
  high(p) { if (p.k !== 'tank') return this.at(p.x, p.z); const s = Math.sin(p.a) * 2.4, c = Math.cos(p.a) * 2.4; return Math.max(this.at(p.x, p.z), (this.at(p.x + s, p.z + c) + this.at(p.x - s, p.z - c)) / 2); }
  /** The land in big squares for the tanks, 2.4 wide: the highest spot of each, so a trench is no hindrance and a deep hole is one. Worked out again where something was dug. */
  #grid() { this.squares = null; }
  #land() {
    if (this.squares) return this.squares; const { N, h, roof, over } = this, M = Math.floor(N / 3), q = new Float32Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { let top = -9; for (let b = -1; b < 4; b++) for (let a = -1; a < 4; a++) { const k = Math.min(N - 1, Math.max(0, j * 3 + b)) * N + Math.min(N - 1, Math.max(0, i * 3 + a)), y = roof[k] ? over[k] : h[k]; if (y > top) top = y; } q[j * M + i] = top; } return this.squares = { M, q };
  }
  /** Before every turn: the tanks go a bit further towards the river and back again, around cannons, holes and whatever stands there. One that was destroyed is replaced after a while. The way of each, for every screen: [[number, x, z, x, z ...] ...]. */
  march(r = Math.random) {
    if (!this.props) return null; this.roll(1); const { M, q } = this.#land(), { HALF } = this, W = CELL * 3, cell = v => Math.max(0, Math.min(M - 1, Math.round((v + HALF - CELL) / W))), mid = i => i * W + CELL - HALF, out = [], people = this.players.filter(p => p.lives > 0 && !p.down);
    this.props.forEach((p, n) => {
      if (p.k !== 'tank') return; if (!p.up) { if ((p.wait = (p.wait || 0) + 1) < 5) return; const z = (r() - 0.5) * 170, x = this.lane(z) + p.s * 84; if (people.some(c => Math.hypot(c.x - x, c.z - z) < 9) || this.at(x, z) < 2 || this.props.some(o => o !== p && o.up && Math.hypot(o.x - x, o.z - z) < 8)) return; Object.assign(p, { x: round(x), z: round(z), a: round(-p.s * Math.PI / 2), up: true }); delete p.wait; delete p.home; out.push([n, p.x, p.z]); return; }
      const over = (x, z) => p.s * (x - this.lane(z)), there = (x, z) => p.home ? over(x, z) > 62 : over(x, z) < 27; if (there(p.x, p.z)) { if (p.home) delete p.home; else p.home = 1; }
      const shut = new Uint8Array(M * M), ban = (x, z, e) => { for (let j = cell(z - e); j <= cell(z + e); j++) for (let i = cell(x - e); i <= cell(x + e); i++) if (Math.hypot(mid(i) - x, mid(j) - z) < e) shut[j * M + i] = 1; }; for (const c of people) ban(c.x, c.z, 6); for (const o of this.props) if (o !== p && o.up) ban(o.x, o.z, o.k === 'tank' ? 7 : 4.6);
      const from = cell(p.z) * M + cell(p.x), on = p.home ? p.s : -p.s, lanes = Float32Array.from({ length: M }, (_, j) => this.lane(mid(j))), D = new Int16Array(M * M).fill(-1), prev = new Int32Array(M * M), todo = [from]; D[from] = 0; let end = -1;
      for (let t = 0; t < todo.length; t++) { const k = todo[t], i = k % M, j = (k - i) / M; const ahead = p.s * (mid(i) - lanes[j]); if (p.home ? ahead > 62 : ahead < 27) { end = k; break; } for (const [a, b] of [[on, 0], [0, 1], [0, -1], [-on, 0]]) { const e = (j + b) * M + i + a; if (i + a < 1 || j + b < 1 || i + a > M - 2 || j + b > M - 2 || D[e] >= 0 || shut[e] || q[e] < 1.5 || Math.abs(q[e] - q[k]) > 1.7) continue; D[e] = D[k] + 1; prev[e] = k; todo.push(e); } }
      if (end < 0) return; const way = []; for (let k = end; k !== from; k = prev[k]) way.push(k); way.reverse(); const go = way.slice(0, 5 + Math.floor(r() * 3)).map(k => [round(mid(k % M)), round(mid(Math.floor(k / M)))]); if (go.length > 1) out.push([n, p.x, p.z, ...go.flat()]);
    }); this.drive(out); return out;
  }
  /** Where the tanks are right now, for the other screens. */
  tanks() { return this.props ? this.props.flatMap((p, i) => p.k === 'tank' && p.up ? [[i, p.x, p.z, p.a]] : []) : undefined; }
  /** Sends the tanks on these ways; roll puts them where they are after that part of it (0 to 1). */
  drive(list) { this.ways.clear(); for (const [n, ...w] of list || []) { const p = this.props[n]; if (!p.up) p.a = round(-p.s * Math.PI / 2); p.up = true; p.x = w[0]; p.z = w[1]; if (w.length > 2) this.ways.set(n, w); } }
  roll(f) { for (const [n, w] of this.ways) { const p = this.props[n]; if (!p.up) { this.ways.delete(n); continue; } const many = w.length / 2 - 1, at = Math.min(many - 1e-6, f * many), i = Math.floor(at), t = at - i; p.x = round(w[i * 2] + (w[i * 2 + 2] - w[i * 2]) * t); p.z = round(w[i * 2 + 1] + (w[i * 2 + 3] - w[i * 2 + 1]) * t); const to = Math.atan2(w[i * 2 + 2] - w[i * 2], w[i * 2 + 3] - w[i * 2 + 1]), old = i ? Math.atan2(w[i * 2] - w[i * 2 - 2], w[i * 2 + 1] - w[i * 2 - 1]) : w.a ??= p.a, by = Math.atan2(Math.sin(to - old), Math.cos(to - old)); p.a = round(old + by * Math.min(1, t * 2)); } if (f >= 1) this.ways.clear(); }
  #raise(cut) {
    const { N, HALF } = this;
    const salt = this.seed;
    const dot = (x, z) => { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(salt, 974634777) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const noise = (x, z) => { let u = x - Math.floor(x), v = z - Math.floor(z); const a = x - u | 0, b = z - v | 0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (dot(a, b) * (1 - u) + dot(a + 1, b) * u) * (1 - v) + (dot(a, b + 1) * (1 - u) + dot(a + 1, b + 1) * u) * v; };
    const high = this.map === 'dam' && rocks(rng(this.seed ^ 4242));
    const hump = (x, z, cx, cz, r) => { const a = x - cx, b = z - cz, d = a * a + b * b; if (d >= r * r) return 0; const f = Math.sqrt(d) / r; return 1 - f * f * (3 - 2 * f); };
    // (lists that are the same for every spot, made once)
    const ISLES = [[0, 0, 19], [38, 4, 20], [20, 36, 18], [-19, 35, 20], [-39, 0, 18], [-20, -36, 20], [21, -35, 18]], ROCKS = [[-50, -34, 18, 12], [56, 30, 16, 15], [16, -72, 14, 10], [-32, 66, 15, 12], [78, -44, 13, 11], [-88, 22, 14, 13], [34, 88, 11, 9], [-62, -80, 12, 10]], HILLS = [[-34, -24, 19, 9], [30, -32, 18, 8], [36, 22, 19, 10], [-20, 34, 20, 8], [3, 0, 15, 7]], LAKES = [[88, -48, 27], [-86, 60, 30], [6, 108, 20]], RINGS = Array.from({ length: 15 }, (_, n) => { const inner = n < 6, a = (inner ? n / 6 : (n - 6) / 9 + 0.05) * 6.28318, d = inner ? 55 : 112; return [Math.sin(a) * d, Math.cos(a) * d, (inner ? 28 : 41) + Math.sin(n * 2.4) * 3]; }), ridges = this.map === 'trench' ? this.#front().hills : [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, far = Math.sqrt(x * x + z * z) / HALF; if (cut && (x - cut.x) ** 2 + (z - cut.z) ** 2 > cut.r * cut.r) { this.h[j * N + i] = BED; continue; }
      const wob = (noise(x * 0.05 + 9, z * 0.05 + 9) - 0.5) * 0.3, rough = noise(x * 0.06, z * 0.06) * 0.65 + noise(x * 0.14 + 40, z * 0.14) * 0.35;
      if (this.map === 'isle') { this.h[j * N + i] = isle(x, z); continue; }      // a real island: see isle.js
      if (this.map === 'dam') { const shore = smooth(0.985, 0.87, far + wob * 0.25); this.h[j * N + i] = BED + (vale(x, z, far, rough, wob, noise, high) - BED) * shore; continue; }
      let land, hill, teeth = 0;
      if (this.map === 'isles') { land = 0; for (const [cx, cz, r] of ISLES) land = Math.max(land, hump(x, z, cx, cz, r)); land = smooth(0.08, 0.45, land + wob * 0.5); hill = rough * 8; }
      else if (this.map === 'ridge') { const q = x / 54, s = Math.abs(z - 44 * q * (1 - q * q)) + wob * 14; land = smooth(25, 13, s) * smooth(60, 48, Math.abs(x)); hill = rough * 5 + 11 * smooth(11, 0, s); }
      else if (this.map === 'volcano') { const d = Math.sqrt(x * x + z * z); land = smooth(0.95, 0.72, far + wob); hill = rough * 4 * smooth(6, 20, d) + 17 * smooth(32, 10, d) - 23 * smooth(8.5, 5, d); }      // the middle is a shaft full of lava, down to below the sea
      else if (this.map === 'desert') {      // long dunes with a steep side, flat-topped rocks, and a pool in the middle
        const d = Math.sqrt(x * x + z * z), u = (x * 0.9 + z * 0.42) / 23 + noise(x * 0.03 + 5, z * 0.03) * 1.7, f = u - Math.floor(u), open = smooth(18, 36, d), edge = (noise(x * 0.16, z * 0.16) - 0.5) * 5; let top = 0;
        for (const [cx, cz, r, up] of ROCKS) top = Math.max(top, up * smooth(r, r - 5, Math.sqrt((x - cx) ** 2 + (z - cz) ** 2) + edge));
        land = smooth(0.95, 0.78, far + wob * 0.6); hill = 0.5 + open * (rough * 3 + (2 + rough * 4) * (f < 0.68 ? smooth(0, 0.68, f) : smooth(1, 0.68, f)) * (1 - Math.min(1, top / 6))) + top;
      }
      else if (this.map === 'frost') {      // one big mountain with sharp ribs, two shoulders and a smaller brother, low hills around it, and frozen lakes
        const mx = x + 6, mz = z - 4, d = Math.sqrt(mx * mx + mz * mz), a = Math.atan2(mz, mx), rib = Math.abs(noise(x * 0.075 + 20, z * 0.075 + 3) * 2 - 1), up = Math.max(0, 1 - d / (58 + 9 * Math.sin(a * 3 + 1) + (rough - 0.5) * 10));
        land = smooth(0.96, 0.8, far + wob * 0.7); hill = 0.8 + rough * 6 + 4 * smooth(0.55, 0.85, noise(x * 0.035 + 3, z * 0.035 + 8)) + 42 * up ** 1.25 + 9 * (1 - rib) * smooth(0, 0.45, up) + 10 * hump(x, z, 42, 38, 23) + 9 * hump(x, z, -50, -35, 21) + 19 * hump(x, z, 92, 62, 30) * (1.25 - rib * 0.5) + 11 * hump(x, z, -104, -52, 24);
      }
      else if (this.map === 'tide') {      // a few hills far enough apart, and between them flats the sea takes
        let up = 0; for (const [cx, cz, r, t] of HILLS) up = Math.max(up, t * hump(x, z, cx, cz, r)); land = smooth(0.98, 0.72, far + wob * 0.8); hill = rough * 3.4 + up;
      }
      else if (this.map === 'wreck') {      // a bare shore around a bay full of reefs, tide pools behind it, and a broken ridge of black rock that shuts it in
        const d = far * HALF, bank = smooth(0.52, 0.72, noise(x * 0.04 + 12, z * 0.04 + 31) * 0.8 + noise(x * 0.1, z * 0.1 + 7) * 0.2), bay = 1 - smooth(0.6, 1, Math.sqrt((x / 70) ** 2 + ((z - 70) / 62) ** 2) + wob), pool = smooth(0.34, 0.5, noise(x * 0.03 + 77, z * 0.03 + 5)); land = smooth(0.97, 0.82, far + wob * 0.9) * (1 - bay * (1 - 0.5 - 0.44 * bank)) * (0.68 + 0.32 * Math.max(pool, bank));
        const crag = 1 - Math.abs(noise(x * 0.11 + 7, z * 0.11 + 50) * 2 - 1), off = Math.abs(d - 76 - (noise(x * 0.035 + 70, z * 0.035) - 0.5) * 34), back = Math.max(0, 1 - off / 19) * smooth(-0.35, 0.3, -z / (d || 1)) * smooth(0.25, 0.5, noise(x * 0.05 + 30, z * 0.05 + 60)), lone = Math.max(hump(x, z, 42, -14, 17), hump(x, z, -46, 4, 18), 0.8 * hump(x, z, 8, 36, 13)); hill = 1 + rough * 4 + (back ** 1.1 * 15 + lone * 11) * (0.45 + 0.75 * crag * crag); if (back + lone > 0.1) land = Math.max(land, smooth(0, 0.35, back + lone) * smooth(0.97, 0.82, far));
        teeth = smooth(0.66, 0.76, noise(x * 0.15 + 80, z * 0.15 + 5)) * Math.max(bay, smooth(0.8, 0.88, far) * smooth(0.99, 0.93, far));
      }
      else if (this.map === 'fort') {      // a wall of rocky mountains on either side of the two forts, from one end to the other, each in a bow around them: peaks and saddles, and sharp ribs down their sides
        const d = far * HALF, side = Math.abs(z) / (d || 1), rib = Math.abs(noise(x * 0.085 + 20, z * 0.085 + 3) * 2 - 1), crag = Math.abs(noise(x * 0.19 + 7, z * 0.19 + 50) * 2 - 1), off = Math.abs(d - 85 - (noise(x * 0.04 + 70, z * 0.04) - 0.5) * 14), up = Math.max(0, 1 - off / (31 + (rough - 0.5) * 12)) * smooth(0.5, 0.78, side);
        const peak = 0.62 + 0.75 * smooth(0.25, 0.75, noise(x * 0.045 + 30, z * 0.02 + 60)); land = smooth(0.96, 0.84, far + wob * 0.5); hill = 1.6 + rough * 5 + 6 * Math.max(hump(x, z, 102, 22, 22), hump(x, z, -102, -20, 22)) + up ** 1.15 * (20 * peak + 10 * (1 - rib) * smooth(0, 0.4, up) + 4 * (1 - crag));
      }
      else if (this.map === 'twister') {      // two rings of islands around the middle, where nothing stands
        land = 0; for (const [cx, cz, r] of RINGS) land = Math.max(land, hump(x, z, cx, cz, r)); land = smooth(0.08, 0.45, land + wob * 0.5) * smooth(20, 34, far * HALF); hill = rough * 12;
      }
      else if (this.map === 'trench') {      // crooked ridges between the lines with a gap for the village, heights behind them, and gullies everywhere
        let up = 0, all = 0; for (const [ax, az, bx, bz, q, t] of ridges) { const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = x - ax - dx * f, pz = z - az - dz * f; if (px * px + pz * pz > q * q * 1.35) continue; const d = Math.sqrt(px * px + pz * pz) / q + (rough - 0.5) * 0.3; if (d < 1) { const v = t * (1 - smooth(0, 1, Math.max(0, d))); all += v; if (v > up) up = v; } }
        const gully = Math.abs(noise(x * 0.032 + 50, z * 0.032 + 11) * 2 - 1); land = smooth(0.96, 0.84, far + wob * 0.5); hill = 3 + rough * 5 + up + (all - up) * 0.35 + 6.5 * smooth(0, 0.55, gully) * smooth(16, 5, up);
      }
      else { land = smooth(0.92, 0.62, far + wob); hill = rough * 11 + 5 * hump(x, z, 4, -4, 26); }
      land *= smooth(0.98, 0.85, far);
      const y = -5 + land * (6.3 + hill * land); this.h[j * N + i] = y < 0 && !(this.map === 'volcano' && x * x + z * z < 100) ? y * BED / -5 : y;      // the sea is shallow: there is ground a little below it everywhere
      if (teeth) { const k = j * N + i; this.h[k] = Math.max(this.h[k], BED + teeth * (4.5 + 2.5 * rough)); }      /* what they ran onto */
      if (this.map === 'desert') { const k = j * N + i, f = smooth(17, 8, Math.sqrt(x * x + z * z) + wob * 14); this.h[k] += (-1.5 - this.h[k]) * f; }
      if (this.ice) {      // the lakes, and floes in the sea around
        const k = j * N + i; let f = 0; for (const [cx, cz, r] of LAKES) f = Math.max(f, smooth(r, r - 7, Math.sqrt((x - cx) ** 2 + (z - cz) ** 2) + wob * 22)); this.h[k] += (ICE - this.h[k]) * f; if (f > 0.97) this.ice[k] = 1;
        if (this.h[k] < -0.6 && far > 0.8 && far < 0.99 && noise(x * 0.11 + 60, z * 0.11 + 60) > 0.63) { this.h[k] = ICE; this.ice[k] = 1; }
      }
    }
  }
  /** The cave in the big mountain: a hall with three ways out. In there the ground (h) is the floor of the cave, and the mountain above it is a roof
   *  of its own: from `under` up to `over`, where `roof` is 1. Whoever asks for the ground gives a height, to get the floor or the top of the roof. */
  #cave(cx, cz) {
    const { N, HALF, h, stuff } = this, R = 17, up = (x, z) => this.at(x, z), ways = [];
    const all = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.28318, s = Math.sin(a), c = Math.cos(a); let top = 0; for (let d = 52; d < 80; d += 3) top = Math.max(top, up(cx + s * d, cz + c * d)); return { a, s, c, top }; }).sort((p, q) => p.top - q.top);      // where the land outside is lowest
    for (const w of all) if (ways.length < 3 && ways.every(q => q.s * w.s + q.c * w.c < 0.1)) ways.push(w);
    const floor = Math.max(4.5, Math.min(8.5, ways.reduce((s, w) => s + up(cx + w.s * 62, cz + w.c * 62), 0) / ways.length)); this.den = { x: cx, z: cz, r: R, y: floor, ways: ways.map(w => Math.atan2(w.s, w.c)) };
    for (const w of ways) { w.end = 78; for (let d = 30; d < 78; d += 1) if (up(cx + w.s * d, cz + w.c * d) < floor + 0.6) { w.end = d; break; } }
    const was = h.slice();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = i * CELL - HALF - cx, z = j * CELL - HALF - cz, d = Math.sqrt(x * x + z * z); if (d > 86 || (stuff && stuff[k])) continue; const wave = Math.sin(x * 0.55 + z * 0.2) * Math.cos(z * 0.47 - x * 0.13); let top = 0;
      const e = d / (R + wave * 1.3); if (e < 1) top = 5 + 10 * Math.sqrt(1 - e * e) + wave * 0.5;
      for (const w of ways) { const along = x * w.s + z * w.c, off = Math.abs(x * w.c - z * w.s) / (5.4 + wave * 0.5 + Math.max(0, along - 34) * 0.06); if (along > 0 && along < w.end && off < 1) top = Math.max(top, 3.4 + 4.6 * Math.sqrt(1 - off * off) + wave * 0.3); }
      if (!top) continue; const y = floor + wave * 0.12, t = floor + top; if (was[k] <= y) continue;
      h[k] = y; if (was[k] > t + 0.9) { this.roof[k] = 1; this.roofs++; this.over[k] = was[k]; this.under[k] = t; }
    }
  }
  /** Whether someone built what is here: a wall, a tower, a ship, a Great Wall. */
  built(x, z) { const { N, HALF } = this, k = Math.round((z + HALF) / CELL) * N + Math.round((x + HALF) / CELL); return !!((this.stuff && this.stuff[k]) || (this.brick && this.brick[k])); }
  /** The roof over this spot: { u, o }, its under side and its top. null in the open. Towards the walls it goes on into the rock. */
  slab(x, z) {
    if (!this.roofs) return null; const { N, HALF, roof } = this, u = (x + HALF) / CELL, v = (z + HALF) / CELL; if (!(u >= 0 && v >= 0 && u < N - 1 && v < N - 1)) return null; const i = Math.floor(u), j = Math.floor(v), k = j * N + i; if (!roof[k] && !roof[k + 1] && !roof[k + N] && !roof[k + N + 1]) return null;
    const q = this.lid(k); if (!q) return null; const a = u - i, b = v - j, m = n => (q[n] * (1 - a) + q[n + 1] * a) * (1 - b) + (q[n + 2] * (1 - a) + q[n + 3] * a) * b; return { u: m(0), o: m(4), dug: roof[k] !== 1 && roof[k + 1] !== 1 && roof[k + N] !== 1 && roof[k + N + 1] !== 1 };
  }
  /** The roof over the square that begins at spot k: its under side at the four corners, then its top. null where a corner is open. */
  lid(k) {
    const { N, roof, under, over, h } = this, c = [k, k + 1, k + N, k + N + 1]; let low = Infinity; for (const n of c) if (roof[n] && under[n] < low) low = under[n]; if (low === Infinity) return null; const q = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let n = 0; n < 4; n++) { const g = c[n]; if (roof[g]) { q[n] = under[g]; q[n + 4] = over[g]; } else if (h[g] > low - 0.5) { q[n] = Math.min(h[g], low); q[n + 4] = h[g]; } else return null; } return q;
  }
  /** What is in the way at this spot, for someone who is at height y: the ground there, or the top or the under side (c) of the roof. */
  ground(x, z, y, from = y) {
    const b = this.broken && this.#block(x, z, y, from); if (b) return b; const s = this.slab(x, z); if (s && y > (s.u + s.o) / 2) return { y: s.o, s };
    if (this.sand) { const { N, HALF, h, sand, stuff, hull } = this, u = (x + HALF) / CELL, v = (z + HALF) / CELL; if (u >= 0 && v >= 0 && u < N - 1 && v < N - 1) {      // in a ship, under its deck: the sand, the sides and the boards overhead. from: how high it was a moment ago, so nothing slips through the deck
      const i = Math.floor(u), j = Math.floor(v), k = j * N + i, a = u - i, b = v - j, open = n => stuff[n] === 2 && !(hull[n] & 2) && h[n] > sand[n] + 0.1 && from < h[n] - DECK; if (open(k) || open(k + 1) || open(k + N) || open(k + N + 1)) {
        const near = k + (a > 0.5 ? 1 : 0) + (b > 0.5 ? N : 0), low = open(near), q = n => low ? sand[open(n) ? n : near] : h[near]; /* the sides stand straight up, as they are drawn */ return { y: (q(k) * (1 - a) + q(k + 1) * a) * (1 - b) + (q(k + N) * (1 - a) + q(k + N + 1) * a) * b, c: Math.min(low ? h[near] - DECK : Infinity, s ? s.u : Infinity), s, low }; } } }
    return { y: this.at(x, z, -99), c: s ? s.u : Infinity, s }; }
  /** Where a wall, a tower or the side of a ship has been shot at, it stops a ball block by block, as what is left of it is drawn (Built). null: nothing broken here. */
  #block(x, z, y, from) {
    const { N, HALF, stuff, h, roof, under, over, deck, sand, hull } = this, i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL), k = j * N + i; if (!(i > 0 && j > 0 && i < N - 1 && j < N - 1) || !stuff[k]) return null;
    let hit = false; for (const d of [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1]) if (stuff[k + d] && h[k + d] < deck[k + d] - 0.12) { hit = true; break; } if (!hit) return null;
    if (sand && stuff[k] === 2 && !(hull[k] & 2) && !roof[k] && h[k] > sand[k] + 0.1 && from < h[k] - DECK) return { y: sand[k], c: h[k] - DECK, s: null, low: true };      // under what is left of a deck
    if (!roof[k]) return { y: h[k], c: Infinity, s: null }; const s = { u: under[k], o: over[k], dug: true }; return y > (s.u + s.o) / 2 ? { y: s.o, s } : { y: h[k], c: s.u, s };
  }
  /** Whether one of the rods stands here: 13 over the ground, whatever becomes of it. */
  rodAt(x, y, z, room = 0) { return this.rods.some(r => (r.x - x) ** 2 + (r.z - z) ** 2 < (0.9 + room) ** 2 && y < this.at(r.x, r.z) + ROD + room); }
  /** Whether rock is here, with so much room around it. */
  solid(x, y, z, room = 0, from = y) { if (this.rods.length && this.rodAt(x, y, z, room)) return true; if (this.props && this.propAt(x, y, z, room) >= 0) return true; const g = this.ground(x, z, y, from); return y < g.y + room || y > g.c - room; }
  /** The nearest spot to this one, at about this height, with room for a cannon. */
  room(x, z, y) {
    const fits = (x, z) => { const g = this.ground(x, z, y); return g.y < y + 1.5 && g.y > 0.3 && g.c - g.y > 4 && (even ? seat(this, x, z, g.y).y > 0.9848 : this.normal(x, z, y).y > 0.6); }; let even = true;      /* level, if there is such a place */
    for (const e of [true, false]) { even = e; if (fits(x, z)) return { x, z, y: this.ground(x, z, y).y + 0.1 }; for (let d = 0.8; d < 9; d += 0.8) for (let i = 0; i < 16; i++) { const a = x + Math.sin(i * 0.3927) * d, b = z + Math.cos(i * 0.3927) * d; if (fits(a, b)) return { x: a, z: b, y: this.ground(a, b, y).y + 0.1 }; } } return { x, z, y: this.ground(x, z, y).y + 0.1 };
  }
  /** Whether this spot is inside the cave. */
  inside(x, z, y) { const s = this.slab(x, z); return !!s && !(y > (s.u + s.o) / 2); }
  /** Old ships that ran aground: a hull with a deck to stand on, higher at both ends, a rim around it, and all of it a little aslant. What each of them is, and what of it is gone: adrift.js. */
  #ships() {
    const { N, HALF, h, stuff } = this, r = rng(this.seed ^ 4242), fleet = []; this.masts = [];
    for (let n = 0, tries = 0; n < 4000 && fleet.length < KINDS.length; n++) {      // (each kind tries for a while, then its turn is over and the next one looks)
      const kind = KINDS[fleet.length], sunk = kind === 'sunk', a = r() * 6.283, d = !fleet.length ? r() * 12 : sunk ? 92 + r() * 20 : 30 + Math.sqrt(r()) * 72, x = Math.sin(a) * d, z = Math.cos(a) * d, y = this.at(x, z), ease = tries / 400; tries++; if (!fleet.every(s => Math.hypot(s.x - x, s.z - z) > 41 - 3 * Math.min(1, ease)) || (fleet.length && ease < 2 && (sunk ? y > -0.8 : y > 4.2 + ease))) continue; fleet.push(vessel(kind, x, z, r)); tries = 0;
    }
    this.fleet = fleet; this.hold = h.slice();      /* the sea floor under them */ this.hull = new Uint8Array(N * N);      /* where a side of the ship carries the deck */ this.sand = h.slice();      /* and the sand that has gathered in them: they are hollow above it */ this.deck = h.slice();      /* how high they were built; where h is lower, that part is gone */ for (const s of fleet) {
      s.y += Math.max(0, this.at(s.x, s.z)) * (s.kind === 'bones' ? 0.95 : 0.7); const sin = Math.sin(s.a), cos = Math.cos(s.a), R = s.long + 1, lo = v => Math.max(0, Math.floor((v - R + HALF) / CELL)), hi = v => Math.min(N - 1, Math.ceil((v + R + HALF) / CELL));
      for (let j = lo(s.z); j <= hi(s.z); j++) for (let i = lo(s.x); i <= hi(s.x); i++) {
        const x = i * CELL - HALF - s.x, z = j * CELL - HALF - s.z, u = (x * sin + z * cos) / s.long, v = x * cos - z * sin; if (Math.abs(u) >= 1) continue; const b = s.wide * (u > 0 ? 1 - u ** 2.4 : 1 - 0.4 * u ** 4), edge = b - Math.abs(v); if (edge < 0) continue;
        if (s.kind === 'bones') { const k = j * N + i, top = bare(s, u, v, edge), y = top == null ? -9 : s.y + s.roll * v + s.lean * u * s.long + top; if (y > h[k] + 0.3) { this.deck[k] = h[k] = y; stuff[k] = 2; this.hull[k] = 3; } continue; }
        if (s.gap != null && Math.abs(u - s.gap + Math.sin(v * 1.7) * 0.03) < 0.1) continue; const half = s.gap != null && u > s.gap ? -1.3 : 0, k = j * N + i;
        const y = s.y + s.roll * v + s.lean * u * s.long + half + (u < -0.56 ? 2.3 : u > 0.66 ? 1.2 : 0) + (edge < 0.9 ? 0.9 : 0); if (y > h[k]) { const deep = smooth(0.7, 3, s.gap == null ? edge : Math.min(edge, (Math.abs(u - s.gap + Math.sin(v * 1.7) * 0.03) - 0.1) * s.long)), fill = Math.max(0.8 + Math.sin(x * 0.5 + s.x) * Math.cos(z * 0.45) * 0.35, Math.min(h[k], y - 2.4)); this.sand[k] = Math.min(y - 0.6, h[k] + (fill - h[k]) * deep); this.deck[k] = h[k] = y; stuff[k] = 2; this.hull[k] = (edge < 1.7 || u < -0.94 || u > 0.93 ? 1 : 0) + (edge < 2 || u < -0.94 || u > 0.95 || (u < -0.56 && u > -0.56 - 1.1 / s.long) || (u > 0.66 && u < 0.66 + 1.1 / s.long) ? 2 : 0);      /* 1: it carries the deck, 2: solid from top to bottom (the sides, and the walls of the cabins) */ if (!(this.hull[k] & 2)) { if (holed(s, u, v)) h[k] = this.sand[k]; } else if (Math.abs(u) < 0.85) { const low = stove(s, u, v < 0 ? -1 : 1); if (low) h[k] = Math.max(this.sand[k], y - low - 0.9); } }
      }
      if (s.kind !== 'bones') for (const [n, u] of [-0.28, 0.32].entries()) { const snap = r() < (s.kind === 'home' ? n : 0.62), size = 0.85 + r() * 0.3, tip = (r() - 0.5) * 0.24; if ((s.gap == null || Math.abs(u - s.gap) > 0.2) && !holed(s, u, 0)) this.masts.push({ x: s.x + sin * u * s.long, z: s.z + cos * u * s.long, s: size, turn: s.a + (snap ? r() * 6.283 : 0), up: true, m: true, tip, ...(snap ? { q: 'stub' } : {}) }); }
    }
    for (let k = 0; k < N * N; k++) if (!stuff[k]) this.deck[k] = h[k]; for (let n = 0, c = 0; n < 400 && c < 14; n++) { const x = (r() - 0.5) * 190, z = (r() - 0.5) * 190; if (this.at(x, z) < 0 && fleet.every(s => Math.hypot(s.x - x, s.z - z) > 24)) { c++; this.masts.push({ x, z, s: 0.4 + r() * 0.35, turn: r() * 6.28, up: true, m: true, tip: (r() - 0.5) * 0.8 }); } }
  }
  /** Two forts that face each other, each with a yard, walls, round towers at the corners and a gate at both ends; a round tower between them; and powder. What is seen of them is in built.js. */
  #forts() {
    const { N, HALF, h, stuff } = this, r = rng(this.seed ^ 1717), FLOOR = 4.4; this.hold = h.slice(); this.posts = [{ x: -48, z: 0, r: 15 }, { x: 48, z: 0, r: 15 }]; this.towers = [{ x: -48, z: 0, side: -1, r: 38 }, { x: 48, z: 0, side: 1, r: 38 }, { x: 0, z: 0, side: 0, r: 12 }];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF, side = x < 0 ? -1 : 1, fx = (x - side * 48) * side, far = Math.sqrt(fx * fx + z * z), mid = Math.sqrt(x * x + z * z); if (far > 46 && mid > 24) continue;
      const flat = Math.max(smooth(44, 33, far), smooth(23, 14, mid)); h[k] += (FLOOR - h[k]) * flat; this.hold[k] = h[k]; const d = Math.max(Math.abs(fx), Math.abs(z)), corner = Math.hypot(Math.abs(fx) - 22, Math.abs(z) - 22); let top = 0;
      if (d > 20 && d < 23.4 && !(Math.abs(z) < 4.2)) top = 5.6 + (d > 22.4 && ((Math.floor((Math.abs(fx) > Math.abs(z) ? z : fx) / 2.4) % 2) + 2) % 2 ? 1.1 : 0);
      if (corner < 6.4) top = 7.4 + (corner > 5.3 && Math.floor((Math.atan2(Math.abs(z) - 22, Math.abs(fx) - 22) + 6.28319) / 0.392699) % 2 ? 1 : 0);
      if (mid < 8) top = 9 + (mid > 6.9 ? 1 : 0); else if (mid < 10.5) top = 3; if (top) { h[k] = FLOOR + top; stuff[k] = 1; }
    }
    this.deck = h.slice(); const put = (x, z) => this.kegs.push({ x: round(x), z: round(z), up: 1 }); for (const s of [-1, 1]) for (const [x, z] of [[-16, 15], [-13.6, 16], [-16, -15], [16, 15], [16, -15], [13.5, -16.2], [-27, 9], [-27, -9], [-4, 17]]) put(s * (48 + x) + r() - 0.5, z + r() - 0.5);
    for (let n = 0; n < 6; n++) { const a = n / 6 * 6.283 + r() * 0.5; put(Math.sin(a) * 14, Math.cos(a) * 14); } for (let n = 0; n < 200 && this.kegs.length < 32; n++) { const x = (r() - 0.5) * 190, z = (r() - 0.5) * 190; if (this.at(x, z) > 1.5 && Math.hypot(Math.abs(x) - 48, z) > 42 && this.normal(x, z).y > 0.85) { put(x, z); if (r() < 0.6) put(x + 2, z + 1); } }
  }
  /** The dam across the gorge: a wall with a road on it that gets thicker toward its foot, ribs down its front, gates where the water would run over, towers in the lake, a house for the turbines at its foot, and powder for whoever is in a hurry. */
  #dam(cut) {
    const { N, HALF, h, stuff } = this, r = rng(this.seed ^ 626), put = (x, z) => { const y = this.at(x, z); if (y > 1.5) this.kegs.push({ x: round(x), z: round(z), up: 1 }); }; this.hold = h.slice();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF; if (Math.abs(x) > 70 || z < -66 || z > 4 || h[k] < 0) continue; const { out, along } = wall(x, z); if (Math.abs(along) > 64) continue; let top = 0; const rib = Math.abs(((along + 400) % 9) - 4.5) > 3.6;
      if (out > -2.8 && out < 10.5) { const gate = Math.abs(along) < 11; top = out < 2.6 ? gate ? Math.abs(Math.abs(along) % 7.3 - 3.65) > 2.9 ? TOP + 2.2 : TOP - 3 : TOP + (out < -2 || (out > 1.9 && Math.floor(along / 1.7) % 2) ? 0.9 : 0) : TOP - 2 - Math.min(1, (out - 2.6) / (rib ? 7.9 : 6.4)) ** 0.8 * (TOP - 2 - TOE - (rib ? 7 : 0)); }
      for (const a of [-22, 22]) { const q = Math.sqrt((along - a) ** 2 + (out + 7.5) ** 2); if (q < 3.4) top = Math.max(top, TOP + 1.5 + (q > 2.6 ? 0.8 : 0)); if (Math.abs(along - a) < 1.1 && out > -7.5 && out < -2) top = Math.max(top, TOP); }
      if (Math.abs(x) < 15 && z > -24 && z < -13) top = Math.max(top, 11 + (Math.abs(x) > 14 || z < -23 || z > -14 ? 0.8 : 0));
      if (top > h[k] + 0.3) { h[k] = top; stuff[k] = 1; }
    }
    this.deck = h.slice(); for (const x of [-27, -24.5, -19, 19, 24, 27]) put(x + r() - 0.5, -14 + r() * 2 - Math.abs(x) * 0.05); for (let n = 0; n < 200 && this.kegs.length < 20; n++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.8, x = Math.sin(a) * d * 96, z = 50 + Math.cos(a) * d * 78; if (this.normal(x, z).y > 0.85 && z > 0) { put(x, z); if (r() < 0.5) put(x + 2, z + 1); } }
    if (!cut) { let low = -1; for (let k = 0; k < N * N; k++) { const x = k % N * CELL - HALF, z = Math.floor(k / N) * CELL - HALF; if (Math.abs(x) < 50 && z > -110 && z < -60 && (low < 0 || h[k] < h[low])) low = k; } fill(this, [[low, LAKE]]); /** Whether it still holds. */ this.holds = true; this.#count(); }
  }
  /** Whether any of the water lies this near. */
  wetNear(x, z, r) { const { N, HALF, melt } = this, lo = v => Math.max(0, Math.floor((v - r + HALF) / CELL)), hi = v => Math.min(N - 1, Math.ceil((v + r + HALF) / CELL)); for (let j = lo(z); j <= hi(z); j++) for (let i = lo(x); i <= hi(x); i++) if (melt[j * N + i] > 0) return true; return false; }
  /** Water finds its level: where it lies now (see settle in dam.js), or null if nothing has changed. Only the host works this out. */
  drain() {
    const o = level(this), big = o.from.reduce((a, [was, now]) => Math.max(a, was - now), 0); if (o.lost || big > 0.04 || o.from.some(([was, now]) => now - was > 0.04)) return { ...o, big };
    const { h, melt } = this, now = fill(this, o.pools, new Float32Array(h.length)); let off = 0; for (let k = 0; k < h.length; k++) if (now[k] > 0.15 ? !(melt[k] > 0) : melt[k] > 0.15 && !now[k]) off++; return off > 2 ? { ...o, big } : null;      // a hollow next to the water, still dry
  }
  /** What stands on Epstein's Island, each thing where it really is: level ground under it, and a block as high as its roof. What is seen of it is in built.js.
   *  houses: x, z, half as long (w), half as wide (d), turned (a), on ground f, walls so high (t), the roof so much more in the middle (up). */
  #village() {
    const { N, HALF, h, stuff } = this, TALL = { villa: [2.7, 1.5], flat: [2.5, 0], hut: [1.8, 1], shed: [1.8, 0], temple: [4.2, 0], tower: [5.6, 0.8], ruin: [1.2, 0], pier: [0, 0] }, all = this.houses = [], spots = (q, e, f) => { const R = Math.hypot(q.w, q.d) + e, sin = Math.sin(q.a), cos = Math.cos(q.a), lo = v => Math.max(0, Math.floor((v - R + HALF) / CELL)), hi = v => Math.min(N - 1, Math.ceil((v + R + HALF) / CELL)); for (let j = lo(q.z); j <= hi(q.z); j++) for (let i = lo(q.x); i <= hi(q.x); i++) { const x = i * CELL - HALF - q.x, z = j * CELL - HALF - q.z; f(j * N + i, Math.abs(x * cos + z * sin), Math.abs(z * cos - x * sin)); } };
    for (const [x, z, w, d, a, kind] of [...HOUSES, [TOWER[0], TOWER[1], 1.5, 1.5, 0.3, 'tower'], ...PIER.map(p => [...p, 'pier'])]) { const [t, up] = TALL[kind]; all.push({ x, z, w, d, a, kind, t, up: Math.min(up, Math.min(w, d) * 0.6), f: kind === 'pier' ? 0.95 : round(Math.max(1.3, this.at(x, z))) }); }
    const level = (q, e) => spots(q, e, (k, u, v) => { const far = Math.hypot(Math.max(0, u - q.w), Math.max(0, v - q.d)); h[k] += (q.f - h[k]) * smooth(e, e * 0.3, far); });
    for (const [x, z, r] of LEVEL) level({ x, z, w: r, d: r, a: 0, f: this.at(x, z) }, 3); for (const q of all) if (q.kind !== 'pier') level(q, 2.4); this.hold = h.slice();
    for (const q of all) spots(q, 0, (k, u, v) => { if (u > q.w || v > q.d) return; const inn = Math.min(q.w - u, q.d - v); if (q.kind === 'ruin' && inn > 0.9) return; h[k] = Math.max(h[k], q.f + q.t + q.up * Math.min(1, inn / Math.min(q.w, q.d))); stuff[k] = 1; }); this.deck = h.slice();
  }
  /** The Glitch: about a dozen pieces of other maps side by side, other ones every time. Each keeps its shape in its own middle and runs into the next at its edge; what stands on it
   *  (forts, ships, palms, lava, ice) comes along if it fits whole. parts: { map, x, z } for each, where x and z are how far it has moved; from: which of them a spot belongs to. */
  #sew() {
    const { N, HALF, h } = this, r = rng(this.seed ^ 31337), pick = a => a[Math.floor(r() * a.length)], all = MAPS.map(m => m[0]).filter(m => m !== 'glitch'), deck = []; for (const m of all) deck.splice(Math.floor(r() * (deck.length + 1)), 0, m);
    // Where the pieces go: four around the middle and eight around those, and then the big ones push the others aside
    const turn = r() * 6.283, spots = []; for (let n = 0; n < 12; n++) { const inn = n < 4, a = turn + (inn ? n / 4 : (n - 3.5) / 8) * 6.283 + (r() - 0.5) * 0.3, d = (inn ? 46 : 112) + (r() - 0.5) * 16; spots.push([Math.sin(a) * d, Math.cos(a) * d]); }
    const list = []; for (const map of deck) { const p = PIECES[map], special = p && r() < p.often; if (p && p.only && !special) continue; const half = ((MEDIUM[map] || LARGE[map] || 161) - 1) * CELL / 2, a = r() * 6.283, d = Math.sqrt(r()) * half * 0.55; list.push({ map, special, R: special ? p.r : 66, at: special ? pick(p.at) : [Math.sin(a) * d, Math.cos(a) * d] }); } list.sort((a, b) => b.R - a.R);
    const parts = []; for (const slack of [0, 22, 45]) { if (parts.length >= (slack ? 5 : 1)) break; for (const q of list) {      // closer together if the big ones leave room for too few
      if (parts.some(p => p.map === q.map)) continue;
      let best = null, room = -Infinity; for (const [x, z] of spots) { const far = Math.hypot(x, z), to = Math.min(1, (168 - Math.min(88, q.R * 0.8)) / far), X = x * to, Z = z * to; let free = Infinity; for (const o of parts) free = Math.min(free, Math.hypot(o.X - X, o.Z - Z) - (q.R > 100 || o.R > 100 ? 104 : (q.R + o.R) * 0.42)); if (!parts.length) free = r(); if (free > room) { room = free; best = [X, Z]; } }
      if (!best || room < -slack) continue; parts.push({ map: q.map, special: q.special, R: q.R, X: best[0], Z: best[1], x: best[0] - q.at[0], z: best[1] - q.at[1], at: q.at });
    } }
    for (const p of parts) p.w = new World(Math.floor(r() * 4294967296), p.map, 'day', { x: p.at[0], z: p.at[1], r: p.R });
    this.parts = parts.map(p => ({ map: p.map, x: p.x, z: p.z })); const from = this.from = new Uint8Array(N * N), whole = new Uint8Array(N * N), T = new Float64Array(parts.length), idx = (w, x, z) => { const i = Math.round((x + w.HALF) / CELL), j = Math.round((z + w.HALF) / CELL); return i >= 0 && j >= 0 && i < w.N && j < w.N ? j * w.N + i : -1; };
    for (const p of parts) { p.x = Math.round(p.x / CELL) * CELL + (p.w.HALF - HALF) % CELL; p.z = Math.round(p.z / CELL) * CELL + (p.w.HALF - HALF) % CELL; } this.parts.forEach((q, n) => { q.x = parts[n].x; q.z = parts[n].z; });      // onto the same squares
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF, wob = (Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + Math.sin(z * 0.29 + x * 0.17) * 0.5) * 0.035; let top = -Infinity, own = 0;
      for (let n = 0; n < parts.length; n++) { const p = parts[n], t = T[n] = 1 - Math.sqrt((x - p.X) ** 2 + (z - p.Z) ** 2) / p.R + (n % 2 ? wob : -wob); if (t > top) { top = t; own = n; } }
      let sum = 0, y = 0, many = 0; for (let n = 0; n < parts.length; n++) { const s = T[n] - top + 0.2; if (s <= 0) continue; const w = parts[n].w, g = idx(w, x - parts[n].x, z - parts[n].z), q = s * s; many++; sum += q; y += q * (g < 0 ? BED : w.stuff && w.stuff[g] ? w.hold[g] : w.h[g]); }
      const shore = smooth(0.985, 0.86, Math.sqrt(x * x + z * z) / HALF), edge = smooth(-0.06, 0.12, top); h[k] = Math.max(BED, BED + (y / sum - BED) * shore * edge); from[k] = own; whole[k] = many === 1 && shore === 1 && edge === 1 ? 1 : 0;
    }
    // What comes along: the squares as they are, and the things on them
    const clear = (n, x, z, R) => { for (let a = 0; a < 16; a++) for (const f of [1, 0.6]) { const i = Math.round((x + Math.sin(a * 0.3927) * R * f + HALF) / CELL), j = Math.round((z + Math.cos(a * 0.3927) * R * f + HALF) / CELL); if (!(i >= 0 && j >= 0 && i < N && j < N) || !whole[j * N + i] || from[j * N + i] !== n) return false; } return true; };
    this.ice = new Uint8Array(N * N); this.stuff = new Uint8Array(N * N); this.hull = new Uint8Array(N * N); this.hold = h.slice(); this.sand = new Float32Array(N * N).fill(NaN); this.fleet = []; this.towers = []; this.houses = []; this.masts = []; this.palms = []; const trees = [], broken = [];
    parts.forEach((p, n) => {
      const { w } = p, built = []; for (const s of w.fleet || []) if (clear(n, s.x + p.x, s.z + p.z, s.long + 1)) { this.fleet.push({ ...s, x: s.x + p.x, z: s.z + p.z }); built.push([s.x, s.z, s.long + 1]); } for (const s of w.towers || []) if (clear(n, s.x + p.x, s.z + p.z, s.r)) { this.towers.push({ ...s, x: s.x + p.x, z: s.z + p.z }); built.push([s.x, s.z, s.r]); } for (const s of (w.houses || []).filter(s => s.kind === 'temple')) { const R = Math.hypot(s.w, s.d) + 0.6; if (clear(n, s.x + p.x, s.z + p.z, R)) { this.houses.push({ ...s, x: s.x + p.x, z: s.z + p.z }); built.push([s.x, s.z, R]); } }
      for (let j = 0; j < w.N; j++) for (let i = 0; i < w.N; i++) {
        const g = j * w.N + i, ice = w.ice && w.ice[g], st = w.stuff && w.stuff[g]; if (!ice && !st) continue; const x = i * CELL - w.HALF, z = j * CELL - w.HALF, a = Math.round((x + p.x + HALF) / CELL), b = Math.round((z + p.z + HALF) / CELL), k = b * N + a; if (a < 0 || b < 0 || a >= N || b >= N || from[k] !== n || !whole[k]) continue;
        if (ice) this.ice[k] = 1; else if (built.some(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 < s[2] * s[2])) { h[k] = w.h[g]; this.stuff[k] = st; if (w.sand) { this.sand[k] = w.sand[g]; this.hull[k] = w.hull[g]; if (w.deck[g] > w.h[g] + 0.01) broken.push(k, w.deck[g]); } }
      }
      const on = (x, z) => { const k = idx(this, x + p.x, z + p.z); return k >= 0 && from[k] === n; }, held = (x, z) => built.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2]);
      for (const t of w.palms) if (on(t.x, t.z)) { const y = this.at(t.x + p.x, t.z + p.z), g = idx(w, t.x, t.z), deck = w.stuff && w.stuff[g]; if (deck ? held(t.x, t.z) : t.m ? y < 0 : y > 0.9) trees.push({ ...t, x: t.x + p.x, z: t.z + p.z }); }
      for (const c of w.kegs) if (on(c.x, c.z) && this.at(c.x + p.x, c.z + p.z) > 1.2) this.kegs.push({ ...c, x: round(c.x + p.x), z: round(c.z + p.z) });
      if (w.lava && p.special) { this.lava = { ...w.lava, x: p.x, z: p.z }; this.env = true; } if (w.twist && p.special) { this.twist = { ...w.twist, x: round(p.x), z: round(p.z) }; this.env = true; this.calm = 5; }
      if (p.map === 'frost' && p.special) this.peak = [p.X, p.Z];
    });
    this.deck = h.slice(); for (let n = 0; n < broken.length; n += 2) this.deck[broken[n]] = broken[n + 1]; if (this.peak) { const was = h.slice(); this.#cave(...this.peak); this.palms = trees.filter(t => { const k = idx(this, t.x, t.z); return Math.abs(was[k] - h[k]) < 0.05 && !this.slab(t.x, t.z); }); } else this.palms = trees;
    if (!this.fleet.length) this.fleet = null; delete this.peak;
  }
  #plant() {
    const r = rng(this.seed ^ 0x5bd1e995); this.palms = []; const { SIZE, HALF } = this;
    if (this.map === 'trench') { for (let n = 0; n < 2500 && this.palms.length < 120; n++) { const x = (r() - 0.5) * SIZE * (n % 3 ? 1 : 0.35), z = (r() - 0.5) * SIZE, s = 0.7 + r() * 0.7, turn = r() * 6.28; if (this.at(x, z) > 3 && this.normal(x, z).y > 0.9 && !this.digs.some(d => Math.abs((d.x0 + d.x1) / 2 - x) < 8 && Math.abs((d.z0 + d.z1) / 2 - z) < 8) && !(this.props || []).some(p => Math.hypot(p.x - x, p.z - z) < 6)) this.palms.push({ x, z, s, turn, up: true, b: true }); } return; }      // what is left of the trees (b: burnt)
    if (this.map === 'desert') {      // palms around the water, cacti everywhere else (c)
      for (let n = 0; n < 2500 && this.palms.length < 190; n++) { const wet = n < 400, a = r() * 6.283, d = 12 + r() * 16, x = wet ? Math.cos(a) * d : (r() - 0.5) * SIZE, z = wet ? Math.sin(a) * d : (r() - 0.5) * SIZE, y = this.at(x, z), s = 0.75 + r() * 0.6, turn = r() * 6.28; if (y > (wet ? 0.5 : 1.4) && this.normal(x, z).y > 0.86 && (wet ? this.palms.length < 36 : x * x + z * z > 1100)) this.palms.push({ x, z, s, turn, up: true, ...(wet ? {} : { c: true }) }); }
      return;
    }
    if (this.map === 'frost') { for (let n = 0; n < 7000 && this.palms.length < 340; n++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, y = this.at(x, z), s = 0.7 + r() * 0.75, turn = r() * 6.28; if (y > 1.3 && y < 17 && !(this.den && Math.hypot(x - this.den.x, z - this.den.z) < 80 && (this.slab(x, z) || this.#way(x, z))) && this.normal(x, z).y > 0.82 && Math.sin(x * 0.07 + 1) + Math.cos(z * 0.06) > r() * 2 - 1.2) this.palms.push({ x, z, s, turn, up: true, f: true }); } return; }      // firs (f), in woods
    if (this.map === 'isle') {      // the palms stand where they do there; the scrub between them (sh) is everywhere that nothing else is
      const free = (x, z) => { const k = Math.round((z + HALF) / CELL) * this.N + Math.round((x + HALF) / CELL); return !this.stuff[k] && this.at(x, z) > 0.7; }; for (let i = 0; i < TREES.length; i += 2) { const s = 0.5 + r() * 0.3, turn = r() * 6.28; if (free(TREES[i], TREES[i + 1])) this.palms.push({ x: TREES[i], z: TREES[i + 1], s, turn, up: true }); }
      const most = this.palms.length + 260; for (let n = 0; n < 6000 && this.palms.length < most; n++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, s = 0.6 + r() * 0.7, turn = r() * 6.28; if (this.at(x, z) > 1.6 && free(x, z) && this.normal(x, z).y > 0.75 && [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([a, b]) => !laid(x + a, z + b)) && Math.sin(x * 0.09 + 2) + Math.cos(z * 0.08) > r() * 2.4 - 1.5) this.palms.push({ x, z, s, turn, up: true, sh: true }); } return;
    }
    if (this.map === 'wreck') { this.palms = [...strand(this, r), ...this.masts]; return; }      // nothing grows here any more
    for (let n = 0; n < 900 && this.palms.length < (this.map === 'dam' ? 190 : 75); n++) { const x = (r() - 0.5) * SIZE, z = (r() - 0.5) * SIZE, y = this.at(x, z), s = 0.8 + r() * 0.6, turn = r() * 6.28; if (y > (this.tide ? 4.3 : 1) && y < (this.map === 'dam' ? 44 : 9) && !(this.map === 'dam' && this.melt[Math.round((z + HALF) / CELL) * this.N + Math.round((x + HALF) / CELL)]) && this.normal(x, z).y > 0.85 && !(this.map === 'fort' && (Math.hypot(Math.abs(x) - 48, z) < 40 || Math.hypot(x, z) < 22))) this.palms.push({ x, z, s, turn, up: true }); } if (this.stuff) this.palms = this.palms.filter(p => !this.stuff[Math.round((p.z + HALF) / CELL) * this.N + Math.round((p.x + HALF) / CELL)]); 
  }
  /** Whether there is ice here, and not a hole in it. */
  slick(x, z) { const { N, HALF } = this; if (!this.ice) return false; const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL), k = j * N + i; return i >= 0 && j >= 0 && i < N && j < N && this.ice[k] === 1 && Math.abs(this.h[k] - ICE) < 0.3; }
  /** How high the liquid stands here: the sea or the lava. null on dry ground. */
  liquid(x, z, from) {
    const { HALF, N, melt } = this, y = this.at(x, z, from);
    if (this.burning && Math.abs(x) < HALF && Math.abs(z) < HALF) { const k = Math.round((z + HALF) / CELL) * N + Math.round((x + HALF) / CELL); if (melt[k] > 0.05 && !(this.roofs && this.roof[k] && y > this.under[k])) return Math.max(y, Math.round((this.h[k] + melt[k]) * 100) / 100, 0.1); }
    return y < 0 || Math.abs(x) > HALF || Math.abs(z) > HALF ? 0 : null;
  }
  /** Whether lava lies on the ground here, or within so many steps of the ground's grid. */
  spotOf(x, z, near) { const { N, HALF } = this, i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); for (let q = -near; q <= near; q++) for (let o = -near; o <= near; o++) { const a = i + o, b = j + q; if (a >= 0 && b >= 0 && a < N && b < N && this.melt[b * N + a]) return true; } return false; }
  /** The lava runs wherever it can now: the whole run (see Flow), or null if it lies still. up: where more of it wells up. Only the host works this out. */
  pour(up = []) { if (!this.burning && !up.length) return null; const f = new Flow(this, up); return f.run() ? f : null; }
  /** Whether a Rocket, which never comes down, is out of sight here. */
  beyond(x, y, z) { const E = this.HALF + 50; return Math.abs(x) > E || Math.abs(z) > E || y > 130; }
  /** Whether there is enough left in the volcano for it to erupt: not once it is drained past the half. */
  get full() { const l = this.lava; return !!l && l.y >= l.full / 2; }
  /** Where the wall of the crater has been shot open, or tunnelled through, so that there is a way out of it: one spot on the far side of each opening, four at most. */
  mouths() {
    const l = this.lava, { N, HALF, h } = this, out = [], seen = new Set(), todo = [], far = k => Math.hypot((k % N) * CELL - HALF - l.x, Math.floor(k / N) * CELL - HALF - l.z), add = k => { if (!seen.has(k) && h[k] < 16.5) { seen.add(k); if (far(k) > CREST) out.push(k); else todo.push(k); } };
    add(Math.round((l.z + HALF) / CELL) * N + Math.round((l.x + HALF) / CELL)); while (todo.length) { const k = todo.pop(); add(k + 1); add(k - 1); add(k + N); add(k - N); }
    const at = []; for (const k of out.sort((a, b) => h[a] - h[b])) { const x = round((k % N) * CELL - HALF), z = round(Math.floor(k / N) * CELL - HALF); if (at.length < 4 && at.every(q => Math.hypot(q.x - x, q.z - z) > 9)) at.push({ x, z }); } return at;
  }
  /** Whether this is in front of one of the cave's ways out. */
  #way(x, z) { const d = this.den; return d.ways.some(a => { const s = Math.sin(a), c = Math.cos(a), along = (x - d.x) * s + (z - d.z) * c; return along > 0 && along < 88 && Math.abs((x - d.x) * c - (z - d.z) * s) < 9; }); }
  /** How high the ground is. y: seen from this height, where there is a roof; without it the floor of the cave, and the top of anything else. */
  at(x, z, y) {
    if (this.roofs) { const s = this.slab(x, z); if (s && (y === undefined ? s.dug : y > (s.u + s.o) / 2)) return s.o; }
    const { N, HALF } = this, u = Math.max(0, Math.min(N - 1.001, (x + HALF) / CELL)), v = Math.max(0, Math.min(N - 1.001, (z + HALF) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i, h = this.h;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + N] * (1 - a) + h[k + N + 1] * a) * b;
  }
  normal(x, z, y) { const e = 0.6, nx = this.at(x - e, z, y) - this.at(x + e, z, y), nz = this.at(x, z - e, y) - this.at(x, z + e, y), l = Math.sqrt(nx * nx + nz * nz + 4 * e * e); return { x: nx / l, y: 2 * e / l, z: nz / l }; }
  /** Changes the ground. shape: hole, mound, column (steep sides) or level (flat, at height d). */
  edit(e) { if (!this.edits.length) this.#uproot(); this.fell = []; const bed = this.water && e.k !== 'flood' && this.h.slice(); const was = this.burning && !this.water && e.k !== 'pour' && e.k !== 'flood' && e.k !== 'tide' && this.h.slice(); this.#edit(e); if ((e.k === 'hole' && !e.s /* more of it is coming: what floats comes down a little later */) || (e.k === 'crack' && !e.s) || (e.k === 'level' && this.roofs)) this.#loose(); this.squares = null; if (bed) { const { h, melt } = this; for (let k = 0; k < h.length; k++) if (melt[k] > 0 && h[k] !== bed[k]) melt[k] = Math.max(0, melt[k] + bed[k] - h[k]); /* water stays as high as it was, whatever happens to the ground under it */ this.#count(); } if (was) this.#sunk(was, e); if (e.k !== 'clear') this.#uproot(); }
  /** Earth that comes up in lava, or falls into it, takes its place: a thin layer is put out, in a deep one the top stays as high. */
  #sunk(was, e) {
    const { h, melt, N, HALF } = this, near = e.k === 'hole' || e.k === 'mound' || e.k === 'column' || e.k === 'level', lo = v => near ? Math.max(0, Math.floor((v - e.r + HALF) / CELL) - 2) : 0, hi = v => near ? Math.min(N - 1, Math.ceil((v + e.r + HALF) / CELL) + 2) : N - 1, j1 = hi(e.z), i0 = lo(e.x), i1 = hi(e.x); let drop = 0;
    const one = k => { if (!melt[k] || h[k] === was[k]) return; if (h[k] > was[k]) { const d = melt[k] - (h[k] - was[k]); melt[k] = d > 0.05 ? d : 0; if (!melt[k]) { this.ash[k] = 0; drop++; } } else if (h[k] + melt[k] < 0.1) { h[k] += melt[k]; melt[k] = 0; drop++; /* the sea comes over it */ } };
    for (let j = lo(e.z); j <= j1; j++) for (let i = i0; i <= i1; i++) one(j * N + i); if (near) { const had = new Set(); for (const f of this.fell) if (!had.has(f.k)) { had.add(f.k); const i = f.k % N, j = (f.k - i) / N; if (j < lo(e.z) || j > j1 || i < i0 || i > i1) one(f.k); } } this.burning -= drop;
  }
  /** Trees go with the ground they stand on, also if it went from below or slid away. */
  #uproot() { for (const p of this.palms) { if (!p.up) continue; const y = this.at(p.x, p.z) - this.sunk; if (p.g == null) p.g = y; else if (y < p.g - 0.6) p.up = false; } }
  #edit(e) {
    if (e.k === 'crack') { this.edits.push(e); const n = this.edits.length; for (let i = 0; i < e.p.length; i += 2) this.#edit({ k: 'hole', x: e.p[i], y: this.at(e.p[i], e.p[i + 1], 99), z: e.p[i + 1], r: e.q, d: e.d }); this.edits.length = n; return; }      // an Earthquake: deep holes in a row
    if (e.k === 'flood') { this.edits.push(e); fill(this, e.w); for (const p of this.palms) if (p.up && this.melt[Math.round((p.z + this.HALF) / CELL) * this.N + Math.round((p.x + this.HALF) / CELL)] > 2.5) p.up = false; this.#count(); return; }
    if (e.k === 'burst') {      // (the whole wall torn open: no longer done, but matches from before may hold one)
      this.edits.push(e); this.holds = false; const { N, HALF, h, hold, stuff, roof, over, dirt } = this, lo = v => Math.max(1, Math.floor((v - e.r + HALF) / CELL)), hi = v => Math.min(N - 2, Math.ceil((v + e.r + HALF) / CELL)); this.broken = true;
      for (let j = lo(e.z); j <= hi(e.z); j++) for (let i = lo(e.x); i <= hi(e.x); i++) { const k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF; if (stuff[k] !== 1) continue; const a = Math.abs(wall(x, z).along - e.a) + Math.sin(x * 1.9 + z * 1.3) * 0.9 + Math.sin(z * 2.7 - x) * 0.6, top = hold[k] + Math.max(0, Math.sin(x * 2.1) * Math.cos(z * 1.7)) * 1.2 + Math.max(0, a - 9) * 3.4; const y = roof[k] ? over[k] : h[k]; if (top >= y) continue; if (roof[k]) { roof[k] = 0; this.roofs--; } h[k] = Math.min(h[k], top); dirt[k] = 1; }
      for (const q of this.kegs) if (q.up && Math.hypot(q.x - e.x, q.z - e.z) < e.r) q.up = 0; return;
    }
    if (e.k === 'rod') { this.edits.push(e); this.rods.push({ x: e.x, z: e.z }); return; }
    if (e.k === 'wall' || e.k === 'cone') {      // a Great Wall, l long, or a volcano with lava in its crater (no attack makes one any more; matches from before may hold some)
      const { N, HALF, h, roof, over } = this, lo = v => Math.max(1, Math.floor((v - e.r + HALF) / CELL)), hi = v => Math.min(N - 2, Math.ceil((v + e.r + HALF) / CELL)), had = new Set(); this.edits.push(e); if (e.k === 'wall') this.brick ||= new Uint8Array(N * N);
      for (let j = lo(e.z); j <= hi(e.z); j++) for (let i = lo(e.x); i <= hi(e.x); i++) {
        const k = j * N + i, x = i * CELL - HALF - e.x, z = j * CELL - HALF - e.z; let up = 0, low = -99;
        if (e.k === 'wall') { const a = x * e.dx + z * e.dz, b = Math.abs(x * e.dz - z * e.dx); if (Math.abs(a) > e.l / 2 || b > 2.6) continue; this.brick[k] = 1; if (b > 1.7) continue; up = e.d + (b > 0.8 && ((Math.floor(a / 2) % 2) + 2) % 2 ? 1.3 : 0); low = -1.5; this.dirt[k] = 0; }
        else { const f = Math.hypot(x, z) / e.r; if (f >= 1) continue; up = e.d * (f < 0.24 ? 0.72 : smooth(1, 0.2, f)); this.ash[k] = Math.max(this.ash[k], smooth(1, 0.75, f)); if (this.brick) this.brick[k] = 0; if (f < 0.24) this.melt[k] = 0.5; }
        had.add(k); if (e.k === 'wall') this.ash[k] = 0; if (roof && roof[k]) over[k] += up; else h[k] = Math.max(h[k], low) + up; }
      const on = p => had.has(Math.round((p.z + HALF) / CELL) * N + Math.round((p.x + HALF) / CELL)); for (const p of this.palms) if (p.up && on(p)) p.up = false; if (this.props) for (const p of this.props) if (p.up && on(p)) p.up = false; return; }
    if (e.k === 'gust') {      // an Almighty Push: trees are blown away and stand again where they come down, if that is on land
      this.edits.push(e); for (const p of this.palms) { const f = p.up && gusted(e, p.x, p.z); if (!f) continue; if (e.in) { p.up = false; continue; }      /* (into a Black Hole) */ const n = Math.hypot(p.x - e.x, p.z - e.z), go = 16 + 48 * f; p.x += (p.x - e.x) / n * go; p.z += (p.z - e.z) / n * go; p.g = null; if (Math.abs(p.x) > this.HALF - 3 || Math.abs(p.z) > this.HALF - 3 || this.at(p.x, p.z) < 0.9 || this.slab(p.x, p.z) || this.liquid(p.x, p.z) != null) p.up = false; }
      if (this.props) for (const p of this.props) if (p.up && gusted(e, p.x, p.z)) p.up = false; return; }
    const { N, HALF } = this; if (this.props && (e.k !== 'level' || e.d)) for (const p of this.props) if (p.up && Math.hypot(p.x - e.x, p.z - e.z) < (e.k === 'level' ? 5.5 : e.r + PROPS[p.k][1] * 0.45) && (e.k === 'clear' || e.y === undefined || Math.abs(e.y - this.high(p)) < e.r * 0.5 + PROPS[p.k][2] + 1)) { if (p.hp > 1 && e.k === 'hole') p.hp--; else p.up = false; }
    if (e.k === 'clear') { this.edits.push(e); return; } if (e.k === 'tide') { this.edits.push(e); this.tide.step = e.step; this.sunk -= e.d; for (let k = 0; k < this.h.length; k++) { this.h[k] += e.d; this.over[k] += e.d; this.under[k] += e.d; } return; }
    if (e.k === 'pour') {      // lava that has run: where it lies now (m), and the rock it became in water (o). The ground around it is singed
      this.edits.push(e); const { h, melt, ash } = this, hot = new Set(); lay(e.o, (k, y) => { h[k] = y; ash[k] = 1; }); lay(e.m, (k, y) => { const d = y == null ? 0 : Math.max(0, y - h[k]); if (!melt[k] && d) hot.add(k); melt[k] = d; }); this.#count(); if (this.lava) this.lava.y = e.y; this.#singe(hot); return;
    }
    if (e.k === 'rock' || e.k === 'lava') {      // (matches from before lava was a real amount of something)
      this.edits.push(e); const { h, melt } = this; (e.sea || []).forEach((k, i) => { h[k] = Math.max(h[k], 0.3 + (e.t - 0.3) * (1 - i / e.sea.length) ** 2); this.ash[k] = 1; }); if (this.lava) { const l = this.lava; l.y = e.y; for (let k = 0; k < N * N; k++) if (melt[k] && (k % N * CELL - HALF - l.x) ** 2 + (Math.floor(k / N) * CELL - HALF - l.z) ** 2 < l.r * l.r) melt[k] = Math.max(0, l.y - h[k]); }
      for (const k of e.c) if (h[k] < 0.1) h[k] += 0.8; else if (e.k === 'lava') melt[k] = Math.max(melt[k], 0.4); this.#count(); this.#singe(new Set(e.c)); return;
    }
    this.edits.push(e); const lo = v => Math.max(0, Math.floor((v - e.r + HALF) / CELL)), hi = v => Math.min(N - 1, Math.ceil((v + e.r + HALF) / CELL));
    const hurt = e.k !== 'level' || e.d ? this.palms.filter(p => { if (!p.up || (p.x - e.x) ** 2 + (p.z - e.z) ** 2 >= e.r * e.r) return false; if (e.k !== 'hole' || e.y === undefined) return true; const y = this.at(p.x, p.z); return e.y > y - 2.5 && e.y < y + 9; }) : [];      // (not a tree high up on a cliff, when it is shot at its foot)
    for (let j = lo(e.z); j <= hi(e.z); j++) for (let i = lo(e.x); i <= hi(e.x); i++) {
      const x = i * CELL - HALF - e.x, z = j * CELL - HALF - e.z, f = Math.sqrt(x * x + z * z) / e.r; if (f >= 1) continue; const k = j * N + i;
      if (e.k === 'hole') { const was = this.h[k]; this.#carve(this.holds && this.stuff[k] === 1 ? { ...e, d: e.d * 1.35 } : e, k, f); if (e.f != null && this.h[k] < e.f) this.h[k] = Math.min(was, e.f); continue; }      /* (f: no deeper than this) */ if (e.y !== undefined && this.#heap(e, k, f)) continue;
      if (e.k === 'mound') this.h[k] += e.d * smooth(1, 0, f);
      else if (e.k === 'column') this.h[k] += e.d * smooth(1, 0.7, f); else this.h[k] += (e.d - this.h[k]) * smooth(1, 0.6, f);
      if ((e.k === 'mound' || e.k === 'column') && f < 0.75) this.ash[k] = 0;
      if (e.k !== 'level' || e.m /* a pillar */) this.dirt[k] = Math.max(this.dirt[k], smooth(1, 0.6, f));
    }
    for (const p of hurt) p.up = false;
  }
  /** The ground around fresh lava goes black, and the trees in it burn. */
  #singe(hot) { const { N, HALF, ash, h, melt, roof } = this; for (const k of hot) { if (roof && roof[k]) continue; ash[k] = 1; const top = h[k] + melt[k] + 1.6; for (let q = -2; q <= 2; q++) for (let o = -2; o <= 2; o++) { const n = k + q * N + o; if (n >= 0 && n < N * N && h[n] < top && !(roof && roof[n])) ash[n] = Math.max(ash[n], 1.1 - 0.35 * Math.hypot(q, o)); } } for (const p of this.palms) if (p.up && hot.has(Math.round((p.z + HALF) / CELL) * N + Math.round((p.x + HALF) / CELL))) p.up = false; }
  /** A shot takes away what is where it hit, and nothing above that: from every column of the ground the piece between B and A. What is left over a gap stays up as a roof
   *  (roof 2; 1 is that of the cave), if it is thick enough; otherwise it crumbles into the gap. An edit without a height (y) hit the top. */
  #carve(e, k, f) {
    const { h, roof, over, under, dirt, top, sand, stuff, hull, deck } = this, made = !!stuff && stuff[k] > 0 /* walls and boards hold together where earth would crumble */, ship = made && sand && stuff[k] === 2 && sand[k] === sand[k], g = 1 - f * f, thin = made ? 0.5 : 1.6, wide = made ? 0.8 : 1.2, y = e.y ?? (roof[k] ? over[k] : h[k]), A = e.v === 1 /* from above: nothing stays over it */ ? 999 : y + Math.sqrt(g) * (made && e.v !== 2 /* a very big blast */ ? Math.min(e.r * 0.55, 3) : Math.min(e.r, Math.max(2, e.d * 1.5))), mark = smooth(1, 0.6, f); let B = Math.max(-5, y - e.d * g); if (A - B < 0.05) return; if (made) this.broken = true;
    if (ship && !(hull[k] & 2) && h[k] > sand[k] + 0.1) {      // a deck with room under it: through the boards, or into the sand in the ship
      if (A > h[k] - DECK - 0.1 && B < h[k]) { const to = h[k] - e.d * 1.9 * g; if (to < deck[k] - 0.5) h[k] = sand[k]; else if (h[k] > deck[k]) h[k] = Math.max(deck[k], to); } if (B < sand[k] && y < deck[k] - DECK) { const was = h[k] === sand[k]; sand[k] = B; if (was) h[k] = B; } dirt[k] = Math.max(dirt[k], mark); return; }
    if (ship && h[k] > sand[k] && y > sand[k]) B = Math.max(B, sand[k]); let fresh = false;
    if (h[k] > B) {
      const thick = h[k] - A, gap = A - B; if (thick < thin || gap >= wide) dirt[k] = Math.max(dirt[k], mark); if (thick <= 0) h[k] = B;
      else if (thick < thin || (roof[k] && gap >= wide)) h[k] = Math.max(B, h[k] - gap); else if (gap >= wide) { roof[k] = e.u ? 1 : 2; over[k] = h[k]; under[k] = A; top[k] = 0; h[k] = B; this.roofs++; fresh = true; }
    }
    if (roof[k] && !fresh && B < over[k] && A > under[k]) {
      let u = under[k], o = over[k], rest = 0; if (B <= u) u = A; else if (A >= o) { o = B; top[k] = Math.max(top[k], mark); } else { rest = B - u; u = A; }      // (in two: the lower half comes down)
      if (o - u < Math.min(thin, 0.8)) { rest += Math.max(0, o - u); roof[k] = 0; this.roofs--; this.#rubble(k, u, o); } else { under[k] = u; over[k] = o; } h[k] += rest; dirt[k] = 1;
    }
    this.#fill(k); if (ship && h[k] < sand[k]) sand[k] = h[k];
  }
  /** A gap that has been filled up is none any more. */
  #fill(k) { if (this.roof[k] && this.h[k] >= this.under[k] - 0.3) { this.h[k] = this.over[k]; this.roof[k] = 0; this.roofs--; } }
  #rubble(k, u, o, way = 0) { const { N, HALF } = this; this.fell.push({ k, x: (k % N) * CELL - HALF, z: Math.floor(k / N) * CELL - HALF, y: o, u, o, way, from: this.h[k], wood: !!this.stuff && this.stuff[k] === 2, stone: !!this.stuff && this.stuff[k] === 1 }); }
  /** Whatever is not joined to the ground any more comes down, and is part of the ground where it lands: pieces of a deck or of a ship's side with no way to what carries them, and every roof or overhang that touches no wall. */
  #loose() {
    const { N, HALF, h, stuff, sand, hull, roof, under, over, dirt } = this, near = [1, -1, N, -N], flood = (is, firm) => { const seen = new Uint8Array(N * N), todo = []; for (let k = 0; k < seen.length; k++) if (is(k) && firm(k)) { seen[k] = 1; todo.push(k); } while (todo.length) { const k = todo.pop(); for (const d of near) { const n = k + d; if (n >= 0 && n < seen.length && !seen[n] && is(n)) { seen[n] = 1; todo.push(n); } } } const out = []; for (let k = 0; k < seen.length; k++) if (is(k) && !seen[k]) out.push(k); return out; }, gone = new Set();
    const down = k => { const u = under[k], o = over[k]; this.#rubble(k, u, o, Math.max(0, u - h[k])); gone.add(k); roof[k] = 0; this.roofs--; h[k] += o - u; dirt[k] = 1; }, ship = k => !!hull && stuff[k] === 2 && sand[k] === sand[k];
    if (hull) for (const k of flood(k => ship(k) && (roof[k] > 0 || h[k] > sand[k] + 0.1), k => (hull[k] & 1) && !roof[k])) { if (roof[k]) { down(k); continue; } if (hull[k] & 2) continue; const o = h[k]; h[k] = sand[k]; this.#rubble(k, o - DECK, o, Math.max(0, o - DECK - sand[k])); gone.add(k); dirt[k] = 1; h[k] = sand[k] += 0.35; }
    if (this.roofs > 0) for (const k of flood(k => roof[k] > 0 && !ship(k), k => near.some(d => !roof[k + d] && h[k + d] > under[k] - 0.5))) down(k);
    if (gone.size) for (const p of this.palms) if (p.up && gone.has(Math.round((p.z + HALF) / CELL) * N + Math.round((p.x + HALF) / CELL))) p.up = false;
  }
  /** Earth on top of or under a roof, or a level platform (at height e.y; u: inside): where there is a roof, or in the wall of the cave. true: that was all for this spot. */
  #heap(e, k, f) {
    const { roof, over, under, h, top } = this; if (!roof[k]) return !!e.u && h[k] >= e.y + 1.5;
    const up = e.y > (under[k] + over[k]) / 2, a = e.k === 'mound' ? e.d * smooth(1, 0, f) : e.k === 'column' ? e.d * smooth(1, 0.7, f) : (e.d - (up ? over[k] : h[k])) * smooth(1, 0.6, f);
    if (up) { over[k] = Math.max(under[k] + 0.8, over[k] + a); if (e.k !== 'level') top[k] = Math.max(top[k], smooth(1, 0.6, f)); return true; }
    if (roof[k] === 2) { h[k] += a; this.#fill(k); } else h[k] = a > 0 ? Math.max(h[k], Math.min(h[k] + a, under[k] - 3.4)) : h[k] + a;      // under the roof of the cave there has to be room for a cannon
    if (e.k !== 'level') this.dirt[k] = Math.max(this.dirt[k], smooth(1, 0.6, f)); return true;
  }
  /** A match without blizzards and sandstorms: the host's switch. */
  clearSky() { this.bright = true; if (this.map === 'frost' || this.map === 'desert') this.env = false; }
  /** Everyone with lives left, also those who wait for their next turn to come back. */
  alive() { return this.players.filter(p => p.lives > 0); }
  /** Everyone who stands on the map right now. */
  up() { return this.players.filter(p => p.lives > 0 && !p.down); }
  /** Puts someone who lost a life back on the map, at the start of their own turn. */
  spawn(p, r = Math.random) { const s = (this.den && r() < CAVE && this.lair(r, 14)) || this.hidden(r, p), e = this.bed(s, true); if (e) this.edit(e); delete p.down; Object.assign(p, s, { hp: 100, y: this.at(s.x, s.z) }); return { x: p.x, y: round(p.y), z: p.z, ...(e ? { e } : {}) }; }
  /** Where a cannon would lean more than 10 degrees: a flat platform in the ground, just big enough for it and its barrel. Otherwise null. */
  bed(s, back) { const y = this.at(s.x, s.z, s.y), d = round(y); if (back && this.low(y)) { const t = round(PILLAR + this.swell()); return { k: 'level', x: s.x, z: s.z, r: 5, d: t, y: t, m: 1 }; }      /* High Tide: a pillar of earth comes up for whoever comes back */ return seat(this, s.x, s.z, y).y > 0.9848 ? null : { k: 'level', x: s.x, z: s.z, r: 4, d, y: d, ...(this.inside(s.x, s.z, y) ? { u: 1 } : {}) }; }
  /** Whether a cannon here and one there would see each other, over the ground as it is now. */
  sees(a, b) { const y1 = this.at(a.x, a.z, a.y) + 1.8, y2 = this.at(b.x, b.z, b.y) + 1.8, d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d); for (let i = 1; i < n; i++) { const t = i / n; if (this.solid(a.x + (b.x - a.x) * t, y1 + (y2 - y1) * t, a.z + (b.z - a.z) * t)) return false; } return true; }
  /** Whether a cannon can come down here. */
  fits(x, z, dry) { const y = this.at(x, z); return y > dry && !(this.houses && this.stuff[Math.round((z + this.HALF) / CELL) * this.N + Math.round((x + this.HALF) / CELL)]) && (!this.lava || ((x - this.lava.x) ** 2 + (z - this.lava.z) ** 2 > 196 && this.liquid(x, z) == null)) && !(this.burning && this.spotOf(x, z, 4)) && this.normal(x, z).y > 0.8 && !this.slab(x, z) && !this.kegs.some(k => k.up && (k.x - x) ** 2 + (k.z - z) ** 2 < 50) && !(this.props && this.props.some(k => k.up && (k.x - x) ** 2 + (k.z - z) ** 2 < 64)) && !this.palms.some(t => t.up && (t.x - x) ** 2 + (t.z - z) ** 2 < 5) && !this.walled(x, z, y); }
  /** Trench: players begin and come back only in the pits beside the trenches, or, where those are buried or under water, in a trench itself. */
  pitted() {
    const ok = (o, y) => { const now = this.at(o.x, o.z); return now > 1.2 && now < y + 1.5 && !this.slab(o.x, o.z) && !this.kegs.some(k => k.up && (k.x - o.x) ** 2 + (k.z - o.z) ** 2 < 50) && !this.props.some(k => k.up && (k.x - o.x) ** 2 + (k.z - o.z) ** 2 < 36); }, l = this.dens.filter(o => ok(o, o.y)).map(({ x, z }) => ({ x, z }));
    const free = l.filter(o => this.up().every(p => p.x == null || Math.hypot(p.x - o.x, p.z - o.z) > 8)); if (free.length > 5) return free;
    return [...free, ...this.digs.filter(d => d.k !== 'ramp').map(d => ({ x: round((d.x0 + d.x1) / 2), z: round((d.z0 + d.z1) / 2) })).filter(o => ok(o, 99))];
  }
  /** Places all over the map, to choose from. post: only around there. */
  havens(r, post = null) { if (this.dens) { const l = this.pitted(); if (l.length) return l; } const { SIZE } = this, dry = 1.2 + (this.tide ? Math.max(0, this.swell()) : 0), list = []; for (let n = 0; n < 3000 && list.length < 260; n++) { const x = post ? post.x + (r() - 0.5) * 2 * post.r : (r() - 0.5) * SIZE * 0.95, z = post ? post.z + (r() - 0.5) * 2 * post.r : (r() - 0.5) * SIZE * 0.95; if (this.fits(x, z, dry)) list.push({ x: round(x), z: round(z) }); } return list; }
  /** How bad a place is, with the others where they are (0: as far as one could wish). Near to anyone is worst, and it gets better up to FAR; then whoever is further than a shot goes away from the nearest one;
   *  then being where one has just been lost (was). What can be seen from there is added by haven, as it takes longer. */
  cramped(s, others, was) {
    const far = Math.min(this.SIZE * 0.55, 84); let near = Infinity, n = 0; for (const p of others) { const d = Math.hypot(p.x - s.x, p.z - s.z); near = Math.min(near, d); n += Math.max(0, 1 - d / far); }
    if (others.length) n = 2.5 * n / others.length + 3 * Math.max(0, 1 - near / far); if (near < 25) n += 3; if (others.length && near > 90) n += 0.6 + (near - 90) / 20; if (was) { const d = Math.hypot(was.x - s.x, was.z - s.z); n += 0.9 * Math.max(0, 1 - d / (far * 0.6)) + (d < 20 ? 2.5 : 0); } return n;
  }
  /** The best of these places: far from everyone and out of everyone's sight, or as nearly so as there is. A little luck is in it, so nobody can know where someone will be. */
  haven(list, others, r, was = null) {
    const all = list.map(s => ({ s, n: this.cramped(s, others, was) + r() * 0.3 })).sort((a, b) => a.n - b.n); let best = null, least = Infinity;
    for (const { s, n } of all) { if (n >= least) break; let bad = n, seen = 0; for (const p of others) if (this.sees(p, s)) seen++; if (seen) bad += 1.5 + seen; if (bad < least) { least = bad; best = s; } } return best && { x: best.x, z: best.z };
  }
  /** Where someone comes back, or a Random Teleport goes. */
  hidden(r = Math.random, me = null) { let q = this.haven(this.havens(r), this.up().filter(p => p !== me && p.x != null), r, me && me.x != null ? me : null), near = s => Math.min(...this.up().filter(p => p !== me && p.x != null).map(p => Math.hypot(p.x - s.x, p.z - s.z))); if (this.tide && (!q || near(q) < APART)) { const s = this.adrift(r, me); if (s && (!q || near(s) > near(q) + 5)) q = s; } q ||= this.spot(r, 42); return { x: q.x, z: q.z }; }
  /** Puts everyone on the map for the start of a match: one after the other, several times over, and the best of these is kept. */
  place(r) {
    const all = this.players, forts = all.length < 3 && this.posts, lists = forts ? this.posts.map(p => this.havens(r, p)) : [this.havens(r)]; let best = null, least = Infinity;
    for (let n = 0; n < (all.length < 3 ? 6 : 10); n++) {
      const put = []; for (const p of all) { const list = forts ? lists[p.color % 2] : lists[0], lair = this.den && r() < CAVE && this.lair(r, 14), s = lair || (put.length ? this.haven(list, put, r) : list[Math.floor(r() * list.length)]) || this.spot(r, 42); put.push({ x: s.x, z: s.z, lair }); }
      if (!forts) for (let k = 0; k < (all.length > 2 ? 2 : 1); k++) put.forEach((p, i) => { if (!p.lair) Object.assign(p, this.haven([...lists[0], p], put.filter(q => q !== p), r)); });      // now that all of them stand somewhere, each may find better
      let bad = 0; put.forEach((p, i) => { bad += this.cramped(p, put.filter(q => q !== p)); put.forEach((q, k) => { if (k > i && this.sees(p, q)) bad += 2; }); }); if (bad < least) { least = bad; best = put; } }
    all.forEach((p, i) => { p.x = best[i].x; p.z = best[i].z; p.y = this.at(p.x, p.z); const e = this.bed(p); if (e) this.edit(e); p.y = this.at(p.x, p.z); });
  }
  /** The sides still in it. Without teams everyone is a side of their own. */
  /** One life less, unless there is no end of them (w.endless). */
  one(p) { p.fire = 0; if (!this.endless) p.lives--; }
  /** Sets a cannon alight, for one round from now: as many turns as there are players left. by: whose fire it is. */
  light(p, by) { if (p.shield || p.lives <= 0 || p.down || p.lost) return false; p.fire = this.alive().length; p.lit = by ?? undefined; return true; }
  /** The fire on the ground that someone stands in. Nobody is burned by that of their own side, but by their own. */
  amid(p) { return this.fires.find(f => { const q = f.by !== p.id && this.players.find(q => q.id === f.by); return !(q && q.team === p.team) && Math.hypot(f.x - p.x, f.z - p.z) < FLAMES && !this.inside(p.x, p.z, p.y); }); }
  sides() { return [...new Set(this.alive().map(p => p.team))]; }
  /** A spot in the hall of the cave, with so much distance to the others and everyone in reach. null: no room. */
  lair(r, apart) {
    const d = this.den; for (let n = 0; n < 50; n++) { const a = r() * 6.283, q = Math.sqrt(r()) * (d.r - 6), x = d.x + Math.sin(a) * q, z = d.z + Math.cos(a) * q, s = this.slab(x, z), y = this.at(x, z); if (s && y > 1.2 && s.u - y > 5 && this.normal(x, z).y > 0.85 && this.up().every(p => { if (p.x == null) return true; const g = Math.hypot(p.x - x, p.z - z); return g > apart; })) return { x: round(x), z: round(z) }; } return null;
  }
  /** Dry, fairly level ground with nobody near. Never in the cave: see lair. */
  /** Whether a wall or a cliff stands so close that a barrel could not point that way. */
  walled(x, z, y) { for (let i = 0; i < 12; i++) { const a = i * 0.5236; if (this.at(x + Math.sin(a) * 2.9, z + Math.cos(a) * 2.9) > y + 2.3 || this.at(x + Math.sin(a) * 1.9, z + Math.cos(a) * 1.9) > y + 1.9) return true; } return false; }
  spot(r = Math.random, apart = 30, post = null) {
    if (this.dens && apart > 20) { const q = this.haven(this.pitted(), this.up().filter(p => p.x != null), r); if (q) return q; }
    const { SIZE } = this, most = SIZE > 130 ? REACH * REACH : 1e9; apart *= Math.min(1.5, SIZE / 128); const dry = 1.2 + (this.tide ? Math.max(0, this.swell()) : 0);      // everyone has to fit within reach of each other
    if (!this.tide || this.h.some(y => y > dry)) for (let n = 0; n < 4000; n++) { const near = post && n < 2000, x = near ? post.x + (r() - 0.5) * 2 * post.r : (r() - 0.5) * SIZE * 0.95, z = near ? post.z + (r() - 0.5) * 2 * post.r : (r() - 0.5) * SIZE * 0.95, gap = apart * (1 - n / 4000);
      if (this.fits(x, z, dry) && this.up().every(p => { if (p.x == null) return true; const d = (p.x - x) ** 2 + (p.z - z) ** 2; return d > gap * gap && d < most; })) return { x: round(x), z: round(z) }; }
    const wet = this.adrift(r); if (wet) return wet; for (let n = 0; n < 4000; n++) { const x = (r() - 0.5) * SIZE * 0.95, z = (r() - 0.5) * SIZE * 0.95; if (this.fits(x, z, dry)) return { x: round(x), z: round(z) }; } return { x: 0, z: 0 };      // (better near somebody than in the sea)
  }
  /** High Tide, with no land left, or only some right beside somebody: a place the sea has or is about to get, as good as any other way off from everyone. A pillar of earth comes up there, see bed. */
  adrift(r, me = null) {
    if (!this.tide) return null; const { SIZE } = this, list = [], others = this.up().filter(p => p !== me && p.x != null);
    for (let n = 0; n < 1500 && list.length < 160; n++) { const x = (r() - 0.5) * SIZE * 0.8, z = (r() - 0.5) * SIZE * 0.8; if ([[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => this.low(this.at(x + a, z + b)))) list.push({ x: round(x), z: round(z) }); }
    let best = null, least = Infinity; for (const s of list) { const n = this.cramped(s, others, me && me.x != null ? me : null); if (n < least) { least = n; best = s; } } return best;      // (a pillar in the sea is in sight of everyone anyway, so only the distance counts)
  }
  /** How much the sea rises on its next turn (below 0: falls). */
  swell() { const s = this.tide.step; return s + 1 < TIDES.length ? round(TIDES[s + 1] - TIDES[s]) : MORE; }
  /** On High Tide: too low to come back at, as the next tide would take it. */
  low(y) { return !!this.tide && y <= 1.2 + this.swell(); }
  /** The wind at this spot. Around the twister it always goes round and round, clockwise seen from above. */
  windAt(x, z, mild = false) {
    const { s } = this.wind, t = this.twist; if (!s) return this.wind; if (t) { x -= t.x; z -= t.z; } const l = Math.sqrt(x * x + z * z) || 1; if (!REAL_TWISTER) { const f = s * Math.min(1, l / 25) / l; return { x: -z * f, z: x * f }; }
    const more = t && !mild && l < t.hold ? Math.exp(3 * (t.hold - Math.max(l, t.r)) / (t.hold - t.r)) : 1;      // past the last land it gets harder and harder, up to twenty times at the twister. mild: for what it has thrown out
    const f = s * Math.min(2, Math.pow(50 / l, 0.7)) / l * more, pull = 0.12 + 0.4 * smooth(60, 12, l); return { x: -z * f - x * f * pull, z: x * f - z * f * pull };      // stronger the nearer, and a pull toward it
  }
  /** Whether this is past the land nearest to the twister: from there nothing gets away from it. */
  held(x, z) { const t = this.twist; return !!t && REAL_TWISTER && !t.off && (x - t.x) ** 2 + (z - t.z) ** 2 < t.hold * t.hold; }
  /** One step of something the twister holds: round and round and inward, ever faster, whatever it weighs and however fast it came. b: x, y, z, vx, vy, vz. */
  suck(b) {
    const t = this.twist, x = b.x - t.x, z = b.z - t.z, l = Math.hypot(x, z) || 1, ux = x / l, uz = z / l, f = Math.max(0, Math.min(1, (t.hold - l) / (t.hold - t.r))), k = 1 - Math.exp(-2.4 * Math.exp(1.6 * f) * STEP);
    let out = b.vx * ux + b.vz * uz, round_ = b.vz * ux - b.vx * uz; out += (-7 * Math.exp(1.7 * f) - out) * k; if (out > -2) out += (-2 - out) * 0.25; round_ += (11 * Math.exp(1.4 * f) - round_) * k;
    b.vx = ux * out - uz * round_; b.vz = uz * out + ux * round_; b.vy += ((Math.max(6, Math.min(30, b.y)) - b.y) * 2 - b.vy) * k; if (b.y < 2 && b.vy < 1) b.vy = 1;
  }
  /** How far the land nearest to the twister is from it. */
  #shore() { const t = this.twist, { N, HALF, h } = this; if (!t) return; let r = 36; for (let k = 0; k < N * N; k++) if (h[k] > 0) r = Math.min(r, Math.hypot((k % N) * CELL - HALF - t.x, Math.floor(k / N) * CELL - HALF - t.z)); t.hold = Math.max(18, r - 1); }
  /** Whether the twister is here. */
  caught(x, y, z) { const t = this.twist; return !!t && !t.off && y < t.top && Math.sqrt((x - t.x) ** 2 + (z - t.z) ** 2) < t.r + Math.max(0, y) * 0.16; }
  /** How hard the twister blows: the same for the whole match, harder in a storm. None while it has died down. */
  gale() { return this.twist.off ? 0 : round(3.6 + rng(this.seed ^ 909)() * 1.8 + (this.sky === 'storm' ? 1.4 : 0)); }
  blow(r = Math.random) { if (this.twist) { this.wind = { x: 0, z: 0, s: this.gale() }; return; } const a = r() * 6.283, f = r() * r() * (this.sky === 'storm' ? 7 : 4); this.wind = { x: round(Math.cos(a) * f), z: round(Math.sin(a) * f) }; }
  /** Treasure lies all over the map, wherever the players are: of some places, the one furthest from all other treasure. */
  chest(r = Math.random) {
    const { SIZE } = this, dry = 1.2 + (this.tide ? Math.max(0, this.swell()) : 0); let s = this.den && r() < CAVE && this.lair(r, 4), least = -1;
    if (!s) for (let n = 0, had = 0; n < 1500 && had < 14; n++) { const x = (r() - 0.5) * SIZE * 0.95, z = (r() - 0.5) * SIZE * 0.95; if (!this.fits(x, z, dry) || this.up().some(p => p.x != null && Math.hypot(p.x - x, p.z - z) < 9)) continue; had++; const d = Math.min(1e6, ...this.chests.map(c => Math.hypot(c.x - x, c.z - z))); if (d > least) { least = d; s = { x: round(x), z: round(z) }; } }
    s ||= this.spot(r, 9); return { ...s, gold: 100 * (1 + Math.floor(r() * 4)) }; }
}

export const heading = (yaw, pitch) => ({ x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
/** The way a shot would fly without wind, for the dotted aim guide: points along it until it comes down or [secs] have passed. */
/** The Terrain Laser: straight from the barrel to what it meets (hit), or out of the map. */
export const BED_LEFT = 1.2;
/** How many bites the Terrain Laser takes at each step, and the short way round from one direction to another. */
const BITES = 5, turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** How far an Almighty Push goes, and how hard it hits a place: from 1 close by to 0.35 at the end, 0 outside. */
export const PUSH = 48;
export const gusted = (e, x, z) => { const a = x - e.x, b = z - e.z, d = Math.hypot(a, b); return d < 0.5 || d > e.r || (!e.in && (a * e.dx + b * e.dz) / d < 0.77) ? 0 : 1 - 0.65 * d / e.r; };
export function reach(w, p, yaw, pitch) {
  const d = points(w, p, yaw, pitch), m = muzzle(w, p, yaw, pitch); let { x, y, z } = m, hit = false; while (!hit && y > -4 && y < 200 && Math.abs(x) < w.HALF && Math.abs(z) < w.HALF) { x += d.x * 0.4; y += d.y * 0.4; z += d.z * 0.4; hit = w.solid(x, y, z, 0, y - d.y * 0.4); } if (!hit && y > -4) { x += d.x * 600; y += d.y * 600; z += d.z * 600; } return { from: m, x, y, z, hit };
}
export function path(w, p, yaw, pitch, power, weaponId, secs) {
  const d = points(w, p, yaw, pitch), m = muzzle(w, p, yaw, pitch), straight = weapon(weaponId).kind === 'rocket', v = straight ? ROCKET : SPEED_MIN + (SPEED_MAX - SPEED_MIN) * power, g = straight ? 0 : pull(weapon(weaponId).kind), out = [], b = { x: m.x, y: m.y, z: m.z, vx: d.x * v, vy: d.y * v, vz: d.z * v }; let held = false;
  for (let n = 1; n <= secs * 60; n++) { if (held ||= w.held(b.x, b.z)) w.suck(b); else b.vy -= g * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.z += b.vz * STEP; const { x, y, z } = b; if (w.caught(x, y, z)) { out.push([x, y, z]); break; } if (w.solid(x, y, z, 0.2, y - b.vy * STEP)) { out.push([x, y, z]); break; } if (straight && w.beyond(x, y, z)) break; if (n % 4 === 0) out.push([x, y, z]); }
  return out;
}
/** The moment a shot takes a life, whoever's and however (one's own too: blown up, drowned, burned or crushed): just before it happens. null if it takes none, or if
 *  nature did it. Every screen stops time there for KILL_S seconds, and the host waits that much longer with the next turn. x, y, z: where; missing when it is the cannon itself. */
export const KILL_S = 2.8;
/** Fire: what it takes each turn, what one spark of a firework does, how near a flame burns, and how many burning pieces a meteor throws. */
export const FIRE = 5, FLAMES = 3, EMBERS = 64; const SPARK = 4;
/** How many times faster a shot goes that no camera follows: the host's switch in Creative Mode. */
export const QUICK = 3;
export function kill(o) {
  const end = !o.env && o.ev.find(e => e.k === 'lost'); if (!end) return null; const at = end.why !== 'burn' && end.why !== 'flood' && o.ev.filter(e => (e.k === 'boom' || e.k === 'splash') && Math.abs(e.t - end.t) < 0.02).pop();
  return { p: end.p, at: Math.max(0.01, end.t - 0.15), ...(at ? { x: at.x, y: at.y, z: at.z } : {}), ...(end.why === 'burn' || end.why === 'flood' ? { lava: 1 } : {}) };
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
/** In which order the water gets to every spot, 0 to 1, from where it broke out (k). at: -1 where it never comes. far: how many steps away that is. */
export function course(w, was, now, k) {
  const { N, h } = w, at = new Float32Array(N * N).fill(-1), far = new Int32Array(N * N).fill(-1); if (k < 0) return { at, far }; let list = [k], n = 0; far[k] = 0; const top = was.reduce((a, d, i) => d && h[i] + d > a ? h[i] + d : a, 0);
  while (list.length) { const next = []; n++; for (const k of list) for (const d of [1, -1, N, -N]) { const q = k + d; if (q < 0 || q >= N * N || far[q] >= 0) continue; if (was[q] || now[q] || (n < 46 && h[q] < top && h[q] <= Math.max(h[k], 0) + 0.1 && h[k] > -1)) { far[q] = n; next.push(q); } } list = next; }
  for (let q = 0; q < far.length; q++) if (far[q] >= 0) at[q] = far[q] / n; return { at, far };
}
export const points = (w, p, yaw, pitch) => tilt(seat(w, p.x, p.z, p.y), heading(yaw, pitch));
export function aimFor(w, p, yaw, pitch) { const d = tilt(seat(w, p.x, p.z, p.y), heading(yaw, pitch), -1), y = Math.atan2(d.x, d.z); return { yaw: y, pitch: Math.max(lowest(w, p, y), Math.min(MAX_PITCH, Math.asin(Math.max(-1, Math.min(1, d.y))))) }; }
/** Where the ball leaves the barrel. */
export function muzzle(w, p, yaw, pitch) { const u = seat(w, p.x, p.z, p.y), d = tilt(u, heading(yaw, pitch)); return { x: p.x + u.x * 1.3 + d.x * 2.2, y: p.y + u.y * 1.3 + d.y * 2.2, z: p.z + u.z * 1.3 + d.z * 2.2 }; }
/** How far down the barrel goes this way round, before it touches the ground (or, at MIN_PITCH, its own carriage). */
const RIM = [[0.8, 0.5], [1.2, 0.46], [1.55, 0.43], [1.92, 0.56]];
export function lowest(w, p, yaw) {
  const u = seat(w, p.x, p.z, p.y), y = w.at(p.x, p.z, p.y), side = tilt(u, heading(yaw + Math.PI / 2, 0));
  const free = pitch => { const d = tilt(u, heading(yaw, pitch)), n = tilt(u, heading(yaw, pitch - Math.PI / 2)); for (const [s, r] of RIM) for (const q of [-0.7, 0, 0.7]) { const o = q ? 0.7 : 1, x = p.x + u.x * 1.3 + d.x * s + (n.x * o + side.x * q) * r, z = p.z + u.z * 1.3 + d.z * s + (n.z * o + side.z * q) * r; if (y + u.y * 1.3 + d.y * s + (n.y * o + side.y * q) * r < w.at(x, z, p.y) + 0.03) return false; } const x = p.x + u.x * 1.3 + d.x * 2.2, z = p.z + u.z * 1.3 + d.z * 2.2; return y + u.y * 1.3 + d.y * 2.2 > w.at(x, z, p.y) + 0.24; };      // nor does the ball start in the ground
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
/** What a guest sees in the room in place of The Glitch: always the same made-up terraces, so nobody knows the real one before it starts. Only to look at. */
export function decoy() {
  const w = newMatch(7, 'cove', []), { N, HALF } = w; w.mask = true; w.palms = []; w.chests = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, a = Math.max(Math.abs(x), Math.abs(z)), d = Math.hypot(x, z), up = 7 * Math.cos(x * 0.13) * Math.cos(z * 0.13) + 9 * smooth(26, 4, d) + 3; w.h[j * N + i] = mixed(a, Math.round(Math.max(0.5, up) / 1.6) * 1.6 + 0.8); }
  return w;
}
const mixed = (a, y) => a > 50 ? BED : a > 47 ? 0.8 : y;
export function newMatch(seed, map, seats, { lives = 2, gold = 500, teams = false, sky = 'day', free = false, endless = false, blind = true } = {}) {
  const w = new World(seed, map, sky), r = rng(seed ^ 77); if (!blind) w.clearSky(); w.free = free; w.endless = endless;
  w.players = seats.map((s, i) => ({ ...s, color: i, team: teams ? s.team ?? i % 2 : i, lives, hp: 100, gold, x: null, y: 0, z: null, yaw: 0, pitch: 0.7, hits: 0, shots: 0, good: 0, hurt: 0, found: 0, shield: false, fire: 0 }));
  w.place(r); for (const p of w.players) { p.yaw = round(Math.atan2(-p.x, -p.z)); }
  if (w.den) { const s = w.lair(r, 4); if (s) w.chests.push({ ...s, gold: 400 }); }      // there is always something in the cave
  for (let i = w.chests.length; i < (w.N > 331 ? 18 : w.N > 161 ? 14 : 6); i++) w.chests.push(w.chest(r));
  w.blow(r); if (map === 'frost' || map === 'desert') w.calm = lull(r); if (w.twist || map === 'trench') w.calm = rest(r); if (map === 'glitch' && blind) { w.env = true; w.front = ahead(r); } if (w.lava) w.boil = simmer(w, r); return w;
}
/** The Glitch: which storm comes next, and in how many rounds. Like those of the other maps, only less often. */
const ahead = r => ({ n: 8 + Math.floor(r() * 6), k: r() < 0.5 ? 'sand' : 'snow' });
/** Whether the storm that blows is one of sand. w.blizzard: false, 'snow' or 'sand' (true: a match from before there were two kinds). */
export const sandstorm = w => w.blizzard === 'sand' || (w.blizzard === true && w.map === 'desert');
/** Rounds without a blizzard before the next: it blows in every fifth to eighth round. */
const lull = r => 4 + Math.floor(r() * 4);
/** And before the twister dies down for a round: three to five. */
/** How many rounds a volcano is quiet. */
const simmer = (w, r) => (w.map === 'glitch' ? 6 : 4) + Math.floor(r() * 3);
/** How near a cannon lava has to come to touch it. */
const TOUCH = 1.9;
const rest = r => 3 + Math.floor(r() * 3);
/** What a device that joins needs to build the same match, and the way back. */
export const pack = w => JSON.parse(JSON.stringify({ n: w.N, free: w.free || undefined, endless: w.endless || undefined, bright: w.bright || undefined, front: w.front || undefined, cave: w.den ? 1 : undefined, boil: w.lava ? w.boil : undefined, seed: w.seed, map: w.map, sky: w.sky, edits: w.edits, players: w.players, chests: w.chests, wind: w.wind, kegs: w.kegs.length ? w.kegs : undefined, fires: w.fires.length ? w.fires : undefined, props: w.props || undefined, ...(w.calm || w.blizzard || w.twist ? { calm: w.calm, blizzard: w.blizzard, still: w.twist && w.twist.off ? 1 : undefined } : {}) }));
export function unpack(d) {
  const w = new World(d.seed, d.map, d.sky); w.free = !!d.free; w.endless = !!d.endless; if (d.boil) w.boil = d.boil; if (d.bright) w.clearSky(); if (d.front) { w.front = d.front; w.env = true; }
  if (((w.N > 161 || d.n) && d.n !== w.N) || (w.den && !d.cave)) {      // a match from before this map got its present size, or its cave: the same people and gold, on new spots, the same ones on every device
    const r = rng(d.seed ^ 77); w.players = d.players.map(p => ({ ...p, x: null, z: null })); for (const p of w.players) { Object.assign(p, w.spot(r, 50)); const e = w.bed(p); if (e) w.edit(e); p.y = w.at(p.x, p.z); } for (let i = 0; i < d.chests.length; i++) w.chests.push(w.chest(r)); w.wind = d.wind; return w;
  }
  for (const e of d.edits) w.edit(e); w.players = d.players; w.chests = d.chests; w.wind = d.wind; if (d.kegs) w.kegs = d.kegs; if (d.fires) w.fires = d.fires; if (d.props && w.props) w.props = d.props; if (d.calm != null) { w.calm = d.calm; w.blizzard = d.blizzard || false; if (w.twist) w.twist.off = !!d.still; } return w; }
export const standing = w => JSON.parse(JSON.stringify({ players: w.players, chests: w.chests, wind: w.wind, kegs: w.kegs.length ? w.kegs : undefined, fires: w.fires }));

/**
 * Fires, changes the world, and gives the list of what happened with the time of each: the balls' paths (30 spots a second), explosions,
 * changes to the ground, damage, gold, lives. [raid]: nobody fires, but something falls: arm: what it does where it lands, later: [{ at, b: where from and how fast }], up: where lava wells up after that. [dry] (for the computer's aiming): only follows the ball and says where it came down.
 */
export function fire(w, id, yaw, pitch, power, weaponId, r = Math.random, dry = false, raid = null) {
  const me = raid ? { team: -1, gold: 0, hits: 0, hurt: 0, good: 0, found: 0 } : w.players.find(p => p.id === id), arm = raid ? raid.arm : weapon(weaponId), ev = [], balls = [], later = []; let scored = false, t = 0, down = null, last = 0; const before = w.edits.length;
  const say = (k, more) => { ev.push({ t: round(t), k, ...more }); last = t; };
  const pay = (p, gold, why) => { if (raid) return; p.gold += gold; say('gold', { p: p.id, gold, why }); };
  if (raid) later.push(...raid.later); else if (!dry) { if (!INSTANT.has(arm.kind)) me.shots++; if (!arm.rate || power < 2) me.gold -= cost(w, arm); me.yaw = yaw; me.pitch = pitch; }
  const under = [];
  const change = e => { e = { ...e, x: round(e.x), z: round(e.z) }; if (e.k === 'hole') { const g = w.at(e.x, e.z, e.y); if (e.y > g && e.y < g + 1.7) e.y = g; }      /* on someone who stands here, or just over the ground: it takes as much of the ground as if it hit that */ e.y = round(e.y); { const s = w.slab(e.x, e.z); if (s && e.y <= (s.u + s.o) / 2 && (e.k !== 'hole' || !s.dug)) e.u = 1; }
    const flat = (e.k !== 'mound' && e.k !== 'column') ? [] : w.up().filter(p => { const s = !p.lost && w.slab(p.x, p.z), f = Math.hypot(p.x - e.x, p.z - e.z) / e.r; return s && f < 1 && p.y < (s.u + s.o) / 2 && e.y < (s.u + s.o) / 2 && p.y + e.d * smooth(1, e.k === 'mound' ? 0 : 0.7, f) > s.u - 2; });      // lifted into the roof of the cave: crushed
    const low = w.up().map(p => [p, p.y]); w.edit(e); say('edit', { e }); for (const [p, y] of low) { const f = w.fell.find(f => f.way > 0.3 && Math.abs(f.x - p.x) < 0.9 && Math.abs(f.z - p.z) < 0.9 && f.u > y); if (f) under.push([p, 35 * (f.o - f.u) + 6 * f.way]); }
    settle(); for (const p of flat) lose(p, 'crush'); for (const [p, n] of under.splice(0)) harm(p, n, 'crush'); };      // whoever stands under what comes down
  const lose = (p, why) => {
    if (p.lives <= 0 || p.lost) return; p.lost = true; if ((why === 'burn' || why === 'lava' || why === 'flood') && p.team !== me.team) { me.hurt += p.hp; if (!scored) { scored = true; me.good++; } pay(me, p.hp * 2, 'hit'); }      /* lava somebody let out pays like a shot that hit */ p.hp = 0; p.shield = false; w.one(p); say('lost', { p: p.id, lives: p.lives, why });
    if (p.team !== me.team) { me.hits++; pay(me, 300, 'sunk'); }
  };
  const harm = (p, n, why = 'hit') => { if (p.lives <= 0 || p.lost) return; n = Math.round(Math.min(n, p.hp)); if (n < 1) return; if (p.shield) { p.shield = false; return say('shield', { p: p.id, on: false }); } p.hp -= n; say('hurt', { p: p.id, n, hp: p.hp }); if (p.team !== me.team) { me.hurt += n; if (!scored) { scored = true; me.good++; } pay(me, n * 2, 'hit'); } if (p.hp <= 0) lose(p, why); };
  const light = p => { if (!p.lost && w.light(p, me.id)) say('lit', { p: p.id, n: p.fire }); };
  // A Warp Shot takes you where it lands, also into the sea or the lava: there you are for a moment, and then you are lost.
  const drown = (b, top) => { me.x = round(b.x); me.z = round(b.z); me.y = round(top - 0.5); say('puff', { x: me.x, y: me.y, z: me.z }); say('move', { p: me.id, x: me.x, y: me.y, z: me.z }); later.push({ at: t + 0.9, run() { say('splash', { x: me.x, y: top, z: me.z }); lose(me, top > 0 && !w.water ? 'lava' : 'sea'); } }); };
  // The cannons stand on the ground: when it goes, they fall, and in the sea they are lost.
  function settle() { for (const p of w.up()) { const y = w.at(p.x, p.z, p.y), fell = p.y - y; if (Math.abs(fell) < 0.02) continue; { const s = w.slab(p.x, p.z); if (s && ((fell < -0.3 && p.y <= (s.u + s.o) / 2 && s.u - y < 2) || (y <= (s.u + s.o) / 2 && s.u - y < 1.5))) { p.y = y; lose(p, 'crush'); continue; } }      /* squeezed between what came down and the roof */ p.y = y; say('drop', { p: p.id, y: round(y) }); const wet = w.liquid(p.x, p.z, p.y); if (wet != null || y < 0.1) lose(p, wet > 0 && !w.water ? 'lava' : 'sea'); else if (fell > 2.5) harm(p, (fell - 2.5) * 9); } }
  function blast(x, y, z, arm, direct = null) {
    say('boom', { x: round(x), y: round(y), z: round(z), r: arm.blast });
    for (const p of w.up()) { if (p !== me && p.team === me.team) continue;      // no friendly fire; only what the ground does can still get them
      const d = p === direct ? 0 : Math.sqrt((p.x - x) ** 2 + (p.y + 0.8 - y) ** 2 + (p.z - z) ** 2); if (d < arm.blast + 1.2 && (p === direct || w.inside(p.x, p.z, p.y) === w.inside(p.x, p.z, y))) harm(p, arm.hurt * (d < 2 ? 1 : 1 - 0.75 * (d - 2) / (arm.blast - 0.8))); }
    w.kegs.forEach((c, i) => { if (!c.up || (c.x - x) ** 2 + (c.z - z) ** 2 > (arm.blast + 0.8) ** 2 || Math.abs(w.at(c.x, c.z) - y) > arm.blast + 2) return; c.up = 0; later.push({ at: t + 0.16 + r() * 0.2, run() { say('keg', { i }); blast(c.x, w.at(c.x, c.z) + 0.6, c.z, KEG); } }); });      // one barrel sets off the next
    w.chests.forEach((c, i) => { if ((c.x - x) ** 2 + (c.z - z) ** 2 < (arm.blast + 0.6) ** 2 && Math.abs(w.at(c.x, c.z) - y) < arm.blast + 2) { say('chest', { i, x: c.x, z: c.z }); me.found += c.gold; pay(me, c.gold, 'treasure'); w.chests[i] = w.chest(r); say('hide', { i, c: w.chests[i] }); } });
    if (w.at(x, z, y) > -4.5 && Math.abs(x) < w.HALF && Math.abs(z) < w.HALF) change({ k: 'hole', x, y, z, r: arm.blast * 0.95, d: arm.dig, ...(arm.blast >= 12 ? { v: 2 } : {}) });
  }
  /** A Warp Shot: where it comes down, on level ground. */
  const arrive = to => { const e = w.bed(to); if (e) change(e); if (w.props && w.props.some(p => p.up && Math.hypot(p.x - to.x, p.z - to.z) < 4.5)) change({ k: 'clear', x: to.x, y: to.y, z: to.z, r: 4 }); move(me, to); };
  const move = (p, to) => { p.x = to.x; p.z = to.z; p.y = w.at(p.x, p.z, to.y); say('move', { p: p.id, x: p.x, y: round(p.y), z: p.z }); };

  // For the experimental ones
  const prey = (x, z, far = Infinity, not = null) => { let best = null; for (const p of w.up()) { if (p === me || p.team === me.team || p.lost || (not && not.has(p))) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < far) { far = d; best = p; } } return best; };
  const near = (x, y, z, R) => w.up().filter(p => (p === me || p.team !== me.team) && !p.lost && Math.hypot(p.x - x, p.z - z) < R && Math.abs(p.y - y) < R && w.inside(p.x, p.z, p.y) === w.inside(p.x, p.z, y));
  /** Someone is moved over the ground (drag) or through the air (toss) in d seconds, and has to live with where that is. */
  const shove = (p, k, x, z, d, hurt) => {
    const E = w.HALF - 2, inn = w.inside(p.x, p.z, p.y); x = round(Math.max(-E, Math.min(E, x))); z = round(Math.max(-E, Math.min(E, z))); const y = round(w.at(x, z, inn ? p.y + 1 : 99)); say(k, { p: p.id, x, y, z, d }); p.x = x; p.y = y; p.z = z;
    later.push({ at: t + d, run() { if (p.lost || p.lives <= 0) return; const wet = w.liquid(p.x, p.z, p.y); if (wet != null || p.y < 0.1) { say('splash', { x: p.x, y: wet || 0, z: p.z }); return lose(p, wet > 0 && !w.water ? 'lava' : 'sea'); } if (w.props && w.props.some(q => q.up && Math.hypot(q.x - p.x, q.z - p.z) < 3.5)) change({ k: 'clear', x: p.x, y: p.y, z: p.z, r: 3.5 }); if (hurt) harm(p, hurt); } }); };
  /** What the experimental ones do where they land. True: nothing else happens to the ball. */
  const odd = (b, end, hit, ground, pool) => {
    const x = round(b.x), y = round(Math.max(b.y, ground)), z = round(b.z), l = Math.hypot(b.vx, b.vz) || 1, ux = b.vx / l, uz = b.vz / l;
    if (b.spark) { if (hit && hit.lost && b.y > ground + 0.2) return true; end(); if (hit && hit.id && (hit === me || hit.team !== me.team)) { if (hit.shield) harm(hit, SPARK, 'fire'); else { harm(hit, SPARK, 'fire'); light(hit); } }      // one of the bits of a firework, or of a meteor: those go on burning where they come down
      else if (b.kind === 'ember' && pool == null && ground > 0.1 && !w.inside(b.x, b.z, b.y) && Math.abs(x) < w.HALF - 1 && Math.abs(z) < w.HALF - 1) { const f = { x, z, n: 2, by: me.id }; w.fires.push(f); say('blaze', { f }); for (const p of w.up()) if (!p.lost && !p.fire && w.amid(p)) light(p); } return true; }
    if (b.kind === 'firework') {      // straight into someone it kills; then a dome of sparks in rings, all in one colour, another one every time
      const c = Math.floor(r() * 8); end(); if (hit && hit.id && hit.team !== me.team) harm(hit, 999); say('burst', { x, y: round(y + 1.5), z, c: [c, c, c] }); blast(x, y, z, arm);
      const Y = Math.max(y, w.at(x, z, y)) + 1.6, turn = r() * 6.283; [[18, 0.3, 13], [16, 0.75, 14], [14, 1, 11], [12, 1.25, 14]].forEach(([n, up, v]) => { for (let i = 0; i < n; i++) { const a = turn + i / n * 6.283 + (r() - 0.5) * 0.25, q = v * (0.55 + r() * 0.6); later.push({ at: t, b: { kind: 'star/' + c, spark: true, free: 1e9 /* no twister holds it */, x, y: Y, z, vx: Math.sin(a) * Math.cos(up) * q, vy: Math.sin(up) * q, vz: Math.cos(a) * Math.cos(up) * q } }); } }); return true; }
    if (b.kind === 'void') {      // it eats its way down in a bowl that gets wider, with everyone and every tree around it, and then blows up
      end(); const D = 4.2, R = 30; say('void', { x, y, z, r: R, d: D }); later.push({ at: t + 0.4, run() { change({ k: 'gust', in: 1, x, y, z, r: 26 }); for (const p of near(x, y, z, R)) { const d = Math.hypot(p.x - x, p.z - z); if (d > 2.6) shove(p, 'drag', x + (p.x - x) / d * 2.4, z + (p.z - z) / d * 2.4, round(1 + d / 18)); } } }, { at: t + D, run() { say('shock', { x, y, z, r: 24 }); blast(x, Math.max(-4, w.at(x, z, y)), z, arm); } });
      for (let i = 0; i < 7; i++) later.push({ at: t + 0.7 + i * 0.45, run() { const Y = w.at(x, z, y); if (Y > -4.5 || i > 3) change({ k: 'hole', x, y: Math.max(Y, -3) + 6, z, r: 5 + i * 1.8, d: 7.6, ...(i < 6 ? { s: 1 } : {}) }); } }); return true; }
    if (b.kind === 'laser') {      // a trench along the way of the shot. It digs as the Terrain Laser does: few big bites, and what floats comes down at the end
      end(); say('laser', { x, y, z }); const burnt = new Set(); for (let i = 0; i < 14; i++) later.push({ at: t + 1.2 + i * 0.1, run() {
        const X = round(x + ux * (i - 6.5) * 2.1), Z = round(z + uz * (i - 6.5) * 2.1); if (Math.abs(X) > w.HALF - 2 || Math.abs(Z) > w.HALF - 2) return; const Y = round(w.at(X, Z, 99)); say('ray', { x: X, y: Math.max(Y, 0), z: Z });
        for (const p of w.up()) if ((p === me || p.team !== me.team) && !p.lost && !burnt.has(p) && !w.inside(p.x, p.z, p.y) && Math.hypot(p.x - X, p.z - Z) < 3) { burnt.add(p); harm(p, arm.hurt); } if (i % 2 && Y > -4.5) { let y = Y; if (w.built(X, Z)) for (let q = 0; q < 8; q++) y = Math.min(y, w.at(X + Math.sin(q * 0.785) * 6, Z + Math.cos(q * 0.785) * 6, 99) + 1); change({ k: 'hole', x: X, y: round(Math.max(y, 0)), z: Z, r: 5, d: arm.dig, s: 1, v: 1 }); } } });      // (a wall, a tower or a ship: all of it, down to the ground beside it)
      later.push({ at: t + 2.6, run() { change({ k: 'hole', x, y: -99, z, r: 0.01, d: 0 }); } }); return true; }
    if (b.kind === 'quake') {      // a crack from in front of the cannon to where the shot came down, right through that spot, and on past it, with side cracks, piece by piece
      end(); say('puff', { x, y, z }); const foe = prey(x, z), gap = foe ? Math.hypot(foe.x - x, foe.z - z) : 0, near = gap ? Math.min(1, QUAKE_LOCK / gap) : 0 /* through whoever is nearest if that is within five feet, else through the spot five feet from the landing that is nearest to them */, tx = foe ? x + (foe.x - x) * near : x, tz = foe ? z + (foe.z - z) * near : z, D = Math.hypot(tx - me.x, tz - me.z), dx = D > 1 ? (tx - me.x) / D : ux, dz = D > 1 ? (tz - me.z) / D : uz, E = w.HALF - 4, way = [], felt = new Set(), from = D < 12 ? D : 9 + (D - 9) % 3.4; let off = 0, lean = 0;
      for (let s = from; s < Math.max(125, D + 40); s += 3.4) { lean = Math.max(-1, Math.min(1, lean + (r() - 0.5) * 1.5)); off = Math.max(-9, Math.min(9, off + lean * 2.4)); const o = off * Math.min(1, Math.abs(s - D) / 14) /* it bends, but not away from there */, X = me.x + dx * s - dz * o, Z = me.z + dz * s + dx * o; if (Math.abs(X) > E || Math.abs(Z) > E) break; way.push([X, Z]); }
      const t0 = t + 0.7, n = Math.ceil(way.length / 4); later.push({ at: t + 0.25, run() { say('quake', { p: id, x: round(me.x), y: round(me.y), z: round(me.z) }); } });
      for (let i = 0; i < n; i++) later.push({ at: t0 + 0.4 + i * 0.16, run() {
        const q = way.slice(i * 4, i * 4 + 4), [X, Z] = q[0]; if (i % 2) { const s = i % 4 === 1 ? 1 : -1; for (let m = 1; m < 5; m++) q.push([X + (-dz * s + dx * 0.5) * m * 3, Z + (dx * s + dz * 0.5) * m * 3]); } const land = q.filter(([a, b]) => Math.abs(a) < E && Math.abs(b) < E && w.at(a, b, 99) > -2);
        say('rip', { x: round(X), y: round(Math.max(0, w.at(X, Z, 99))), z: round(Z) }); if (land.length) change({ k: 'crack', x: X, y: 0, z: Z, r: round(5 + Math.max(...land.map(([a, b]) => Math.hypot(a - X, b - Z)))), q: 4, d: 11, p: land.flat().map(round), ...(i < n - 1 ? { s: 1 } : {}) });
        for (const p of w.up()) if (p !== me && p.team !== me.team && !p.lost && !felt.has(p) && q.some(([a, b]) => Math.hypot(a - p.x, b - p.z) < 9)) { felt.add(p); harm(p, arm.hurt); } } });
      later.push({ at: t0 + 0.4 + n * 0.16, run() { change({ k: 'hole', x: me.x, y: -99, z: me.z, r: 0.01, d: 0 }); last = t + 1.1; } }); return true; }
    if (b.kind === 'wall') { end(); say('wall', { x, y, z }); change({ k: 'wall', x, y, z, dx: round(-uz), dz: round(ux), l: 72, d: 11, r: 38 }); return true; }      // across the way of the shot
    if (b.kind === 'thor') { end(); say('mark', { x, y, z }); later.push({ at: t + 1.2, b: { kind: 'rod', x, y: y + 270, z, vx: 0, vy: -105, vz: 0, free: 1e9 /* no twister holds it */ } }); return true; }
    if (b.kind === 'rod') {
      end(); say('rod', { x, y, z }); blast(x, y, z, arm, hit); change({ k: 'hole', x, y: w.at(x, z, y), z, r: 4.5, d: 14 }); change({ k: 'rod', x, y, z, r: 2 });
      for (const p of near(x, y, z, 20)) { const d = Math.hypot(p.x - x, p.z - z) || 1, go = 14 - d * 0.5; shove(p, 'toss', p.x + (p.x - x) / d * go, p.z + (p.z - z) / d * go, 1.2, 10); } return true; }
    if (b.kind === 'meteor') { end(); say('mark', { x, y, z }); const T = 3, h = 190, v = 24; later.push({ at: t + 0.9, b: { kind: 'rock', x: x - ux * v * T, y: Math.max(0, w.at(x, z)) + h, z: z - uz * v * T, vx: ux * v, vy: -(h - GRAVITY * T * T / 2) / T, vz: uz * v, free: 1e9 } }); return true; }
    if (b.kind === 'chunk') {      // out of the volcano: whoever it hits is dead, and where it lands it goes on burning
      end(); if (pool != null) return true; if (hit && hit.id) harm(hit, 999, 'chunk'); blast(x, y, z, arm); const g = w.at(x, z, y); if (g > 0.1 && !w.inside(x, z, y) && Math.abs(x) < w.HALF - 1 && Math.abs(z) < w.HALF - 1) { const f = { x, z, n: 2 }; w.fires.push(f); say('blaze', { f }); for (const p of w.up()) if (!p.lost && !p.fire && w.amid(p)) light(p); } return true; }
    if (b.kind === 'rock') {      // whoever lives through it is on fire, and burning pieces fly all around
      end(); say('impact', { x, y, z, r: arm.blast }); blast(x, y, z, arm, hit); for (const p of near(x, y, z, arm.blast + 1.2)) light(p);
      const Y = Math.max(y, w.at(x, z, y), 0) + 3, turn = r() * 6.283; for (let i = 0; i < EMBERS; i++) { const a = turn + (i + r() * 0.7) / EMBERS * 6.283, q = 5 + r() * 18, up = 8 + r() * 9; later.push({ at: t + 0.05, b: { kind: 'ember', spark: true, few: 1, age: 0 /* only ten points a second of these, there are so many */, free: 1e9, x: x + Math.sin(a) * 2, y: Y, z: z + Math.cos(a) * 2, vx: Math.sin(a) * q, vy: up, vz: Math.cos(a) * q } }); } return true; }
    if (b.kind === 'nuke') { end(); say('nuke', { x, y, z }); blast(x, y, z, arm, hit); last = t + 3; return true; }
    return false;
  };
  if (raid) ; else if (arm.kind === 'tower' && !dry) { t = 0.3; say('puff', { x: me.x, y: me.y, z: me.z }); change({ k: 'column', x: me.x, y: me.y, z: me.z, r: 3.4, d: 7 }); }
  else if (arm.kind === 'hop' && !dry) { t = 0.3; say('puff', { x: me.x, y: me.y, z: me.z }); t = 0.9; const to = (w.den && r() < CAVE && w.lair(r, 14)) || w.hidden(r, me), e = w.bed(to, true); if (e) change(e); move(me, to); }
  else if (arm.rate && power === 2) { if (!dry) delete w.swept; if (!dry) change({ k: 'hole', x: me.x, y: -99, z: me.z, r: 0.01, d: 0 }); }      // it is over: takes nothing, but whatever floats now comes down
  else if (arm.kind === 'carve') {      // one step of it: small bites, one behind the other along the way the barrel went since the last step. The bottom layer stays, so nobody drowns
    if (!dry) {
      const was = w.swept && w.swept.id === id && Math.abs(turned(w.swept.yaw, yaw)) < 0.7 ? w.swept : { yaw, pitch }; w.swept = { id, yaw, pitch }; let q = reach(w, me, yaw, pitch); say('beam', { p: id, x: round(q.x), y: round(q.y), z: round(q.z), hit: q.hit });
      for (let n = 1; n <= BITES; n++) { const f = n / BITES; q = reach(w, me, was.yaw + turned(was.yaw, yaw) * f, was.pitch + (pitch - was.pitch) * f); if (q.hit && (q.y > BED_LEFT + 0.1 || w.at(q.x, q.z, q.y) > BED_LEFT + 0.1)) change({ k: 'hole', x: q.x, y: q.y, z: q.z, r: 2.8, d: 3.5, f: BED_LEFT, ...(power && n === BITES ? {} : { s: 1 }) }); }
    } }
  else if (arm.kind === 'drive') ;      // (no shot, and no end of the turn: the host moves the cannon, see drive in host.js)
  else if (arm.kind === 'push') {      // over the ground, the way the cannon looks. How high the barrel points does not matter
    const d = points(w, me, yaw, 0), l = Math.hypot(d.x, d.z) || 1, g = { k: 'gust', x: me.x, y: me.y, z: me.z, r: PUSH, dx: round(d.x / l), dz: round(d.z / l) }; if (!dry) { t = 0.35; say('gust', { p: id, x: round(me.x), y: round(me.y), z: round(me.z), dx: g.dx, dz: g.dz, r: PUSH }); change(g);
      for (const c of w.kegs) { const f = c.up && gusted(g, c.x, c.z); if (!f) continue; const n = Math.hypot(c.x - me.x, c.z - me.z), go = 12 + 32 * f; c.x = round(c.x + (c.x - me.x) / n * go); c.z = round(c.z + (c.z - me.z) / n * go); if (Math.abs(c.x) > w.HALF - 2 || Math.abs(c.z) > w.HALF - 2 || w.at(c.x, c.z) < 0.3) c.up = 0; }
      for (const p of near(me.x, me.y, me.z, PUSH)) { const f = p !== me && gusted(g, p.x, p.z); if (!f) continue; const n = Math.hypot(p.x - me.x, p.z - me.z), x = (p.x - me.x) / n, z = (p.z - me.z) / n, go = 20 + 52 * f; later.push({ at: t + n / 70, run() { if (!p.lost) shove(p, 'toss', p.x + x * go, p.z + z * go, 1.3, arm.hurt); } }); } } }
  else if (arm.kind === 'rum' && !dry) { t = 0.4; me.hp = Math.min(100, me.hp + 50); say('heal', { p: id, hp: me.hp }); }
  else if (arm.kind === 'shield' && !dry) { t = 0.4; me.shield = true; say('shield', { p: id, on: true }); }
  else {
    const d = points(w, me, yaw, pitch), m = muzzle(w, me, yaw, pitch), v = arm.kind === 'rocket' ? ROCKET : SPEED_MIN + (SPEED_MAX - SPEED_MIN) * Math.max(0, Math.min(1, power));
    if (arm.id === 'keg') { if (!dry) say('load', { p: id, w: arm.id }); t = THUUMP; }      // its sound swells first, and the grenade leaves at its loudest
    balls.push({ kind: arm.kind || 'ball', x: m.x, y: m.y, z: m.z, vx: d.x * v, vy: d.y * v, vz: d.z * v, t0: t, pts: [], left: 4, ...(arm.kind === 'cross' && !dry ? { to: fire(w, id, yaw, pitch, power, weaponId, r, true) } : {}) /* where it will end, known before it flies */ }); if (!dry) say('shot', { p: id, w: arm.id });
  }
  /** Water and lava do not stop a shot: it goes in with a splash, and on to the ground below. */
  const dip = b => { const top = dry || b.spark ? null : w.liquid(b.x, b.z, b.y); if (top == null) b.dipped = false; else if (!b.dipped && b.y < top + (top > 0 && !w.water ? 0.6 : 0)) { b.dipped = true; say('splash', { x: round(b.x), y: round(top - b.y > 1.5 ? b.y : top) /* into the side of the lava */, z: round(b.z) }); } };
  const tracks = balls.slice();
  for (let n = 0; (balls.length || later.length) && n < 60 * 25; n++) {
    for (const l of later.slice()) if (t >= l.at) { later.splice(later.indexOf(l), 1); if (l.run) { l.run(); continue; } const k = { kind: 'shell', t0: round(t), pts: [], ...l.b }; balls.push(k); tracks.push(k); }
    for (const b of balls.slice()) {
      if (!dry && (b.few ? b.age++ % 6 === 0 : n % 2 === 0)) { if (b.spark) b.pts.push(tenth(b.x), tenth(b.y), tenth(b.z)); else b.pts.push(round(b.x), round(b.y), round(b.z)); }
      const end = () => { b.pts.push(round(b.x), round(b.y), round(b.z)); b.over = true; balls.splice(balls.indexOf(b), 1); };
      if (!b.held && !(b.free > n) && !b.whirl && !b.dug && w.held(b.x, b.z)) { b.held = true; if (!dry && !b.one /* eight slivers, one howl */) say('held', { x: round(b.x), y: round(b.y), z: round(b.z) }); }
      if (b.dug) {      // a Drill Charge: holds on, then goes straight on through the rock until it is out again, or ten feet in. What comes out is only the charge
        if ((b.dug += STEP) < BITE) continue; const { x, y, z } = b.way, was = b.y, go = BORE * STEP; b.x += x * go; b.y += y * go; b.z += z * go; b.deep += go; const full = w.solid(b.x, b.y, b.z, 0, was); b.in ||= full || b.deep > 2.4; b.open = full || !b.in /* still in the dent it made */ ? 0 : (b.open || 0) + go;
        const out = b.open > 0.5 && b.deep > 1.4, floor = b.y < -2; if (!out && !floor && b.deep < DEEP) continue; end(); if (b.bore) b.bore.d = round(t - b.bore.t);
        if (out) { const k = { ...b, kind: 'charge', over: false, dug: 0, deep: 0, open: 0, in: false, bore: null, t0: round(t), pts: [round(b.x), round(b.y), round(b.z)] }; if (!dry) { change({ k: 'hole', x: b.x - x * 0.8, y: b.y - y * 0.8, z: b.z - z * 0.8, r: 1.7, d: 1.2 }); say('bored', { x: round(b.x), y: round(b.y), z: round(b.z), dx: round(x), dy: round(y), dz: round(z) }); } balls.push(k); tracks.push(k); continue; }
        if (dry) { down = { x: b.x, y: b.y, z: b.z, t }; continue; } const top = w.at(b.x, b.z), far = top - b.y > 16; say('gush', far ? { x: b.bore.x, y: b.bore.y, z: b.bore.z } : { x: round(b.x), y: round(top), z: round(b.z) }); blast(b.x, b.y, b.z, arm); if (!far && top - b.y > 4 && !(w.stuff && w.stuff[Math.round((b.z + w.HALF) / CELL) * w.N + Math.round((b.x + w.HALF) / CELL)])) change({ k: 'hole', x: b.x, y: w.at(b.x, b.z), z: b.z, r: 4.6, d: 2.2 });      /* the ground over it sinks in */ continue; }
      if (b.whirl) {      // the twister has it: round and up, and out again wherever that ends
        const q = b.whirl; q.a += 8 * STEP; b.y += 11 * STEP; const R = w.twist.r + b.y * 0.16; b.x = w.twist.x + Math.cos(q.a) * R; b.z = w.twist.z + Math.sin(q.a) * R; if ((q.t -= STEP) > 0) continue;
        let a = q.a + (r() - 0.5) * 2.6, v = 20 + r() * 26, e = -0.1 + r() * 0.9;
        if (b.kind === 'rocket') {      // it never comes down by itself: thrown where there is land in its way, another piece of it every time
          v = ROCKET; const lands = (a, e) => { for (let d = 2; d < w.SIZE; d += 0.8) { const x = b.x + Math.cos(a) * Math.cos(e) * d, y = b.y + Math.sin(e) * d, z = b.z + Math.sin(a) * Math.cos(e) * d; if (y < 0.3 || Math.abs(x) > w.HALF || Math.abs(z) > w.HALF) return false; if (w.solid(x, y, z)) return true; } return false; };
          let n = 0; do { a = r() * 6.28318; e = -0.02 - r() * 0.75; } while (!lands(a, e) && ++n < 400); }
        b.vx = Math.cos(a) * Math.cos(e) * v; b.vz = Math.sin(a) * Math.cos(e) * v; b.vy = Math.sin(e) * v; b.whirl = null; b.held = false; b.free = 1e9 /* out it goes, and not in again */; continue;
      }
      if (!(b.free > n) && w.caught(b.x, b.y, b.z)) { if (dry) { down = { x: b.x, y: b.y, z: b.z, t, caught: true }; end(); continue; } b.whirl = { a: Math.atan2(b.z - w.twist.z, b.x - w.twist.x), t: 0.5 + r() * 0.9 }; say('fling', { x: round(b.x), y: round(b.y), z: round(b.z) }); continue; }
      if (b.held) w.suck(b); else if (b.kind === 'seek' && !dry && t - b.t0 > 0.7) {      // steers, for a while, and has no weight then
        const p = prey(b.x, b.z); if (t - b.t0 > 8) { end(); blast(b.x, b.y, b.z, arm); continue; }
        if (p) { const v = Math.max(22, Math.min(34, Math.hypot(b.vx, b.vy, b.vz))), dx = p.x - b.x, dy = p.y + 1 - b.y, dz = p.z - b.z, d = Math.hypot(dx, dy, dz) || 1, f = 0.055, lift = d > 18 && w.at(b.x + dx / d * 7, b.z + dz / d * 7) > b.y - 2 ? 0.9 : 0; let X = b.vx / v * (1 - f) + dx / d * f, Y = b.vy / v * (1 - f) + (dy / d + lift) * f, Z = b.vz / v * (1 - f) + dz / d * f; const q = v / (Math.hypot(X, Y, Z) || 1); b.vx = X * q; b.vy = Y * q; b.vz = Z * q; b.led = true; } }
      const light = b.kind === 'rocket';
      if (b.held) ; else if (!b.led && !light) b.vy -= pull(b.kind) * (b.spark ? 0.8 : 1) * STEP; if (!light && !b.held && !b.led && !STILL.has(b.kind)) { const a = w.windAt(b.x, b.z, b.free > n); b.vx += a.x * STEP; b.vz += a.z * STEP; }
      b.x += b.vx * STEP; b.y += b.vy * STEP; b.z += b.vz * STEP;
      if (b.kind === 'cross' && !dry && b.to && t >= b.to.t / 2) {      // halfway to where it comes down, or to where the twister gets it: three slivers close together and five around them, and a little toward whoever is near that place
        const { to } = b, left = Math.max(0.3, to.t - t), foe = to.caught ? null : w.up().filter(p => p !== me && p.team !== me.team && !p.lost && Math.hypot(p.x - to.x, p.y + 0.9 - to.y, p.z - to.z) < SPLIT && w.inside(p.x, p.z, p.y) === w.inside(to.x, to.z, to.y)).sort((p, q) => Math.hypot(p.x - to.x, p.z - to.z) - Math.hypot(q.x - to.x, q.z - to.z))[0];
        const VX = b.vx + (foe ? (foe.x - to.x) / left * STEER : 0), VY = b.vy, VZ = b.vz + (foe ? (foe.z - to.z) / left * STEER : 0);
        const fast = Math.hypot(VX, VY, VZ) || 1, X = VX / fast, Y = VY / fast, Z = VZ / fast, flat = Math.hypot(X, Z), ax = flat > 0.01 ? Z / flat : 1, az = flat > 0.01 ? -X / flat : 0, ux = Y * az, uy = Z * ax - X * az, uz = -Y * ax, turn = r() * 6.283; end(); say('puff', { x: round(b.x), y: round(b.y), z: round(b.z), s: 1 });
        for (let i = 0; i < 8; i++) { const a = turn + (i < 3 ? i / 3 : (i - 3) / 5) * 6.283, o = (i < 3 ? SPREAD[0] : SPREAD[1]) * (0.85 + r() * 0.3) / left, c = Math.cos(a) * o, e = Math.sin(a) * o, k = { ...b, kind: 'sliver', over: false, one: i, vx: VX + ax * c + ux * e, vy: VY + uy * e, vz: VZ + az * c + uz * e, t0: round(t), pts: [round(b.x), round(b.y), round(b.z)] }; balls.push(k); tracks.push(k); }
        continue; }
      let hit = null; for (let q = 2; q >= 0 && !hit; q--) {      // also between two steps: a fast ball moves further than a barrel is thick
        const x = b.x - b.vx * STEP * q / 3, y = b.y - b.vy * STEP * q / 3, z = b.z - b.vz * STEP * q / 3; hit = w.up().find(p => (p !== me || n > 40) && (touches(w, p, x, y, z) || (b.spark && !p.lost && (p.x - x) ** 2 + (p.y + 0.9 - y) ** 2 + (p.z - z) ** 2 < 3.2))); if (hit) { b.x = x; b.y = y; b.z = z; } }
      if (!hit && w.props && w.propAt(b.x, b.y, b.z, 0.25) >= 0) hit = { thing: true };
      if (!hit && w.rods.length && w.rodAt(b.x, b.y, b.z, 0.25)) hit = { thing: true };
      const spot = w.ground(b.x, b.z, b.y, b.y - b.vy * STEP), ceiling = b.y > spot.c - 0.2, ground = spot.y, pool = w.liquid(b.x, b.z, b.y), lava = pool > 0 ? pool : null;
      dip(b);
      if (!hit && !ceiling && b.y > ground + 0.2) { if (b.y < -20 || (light && w.beyond(b.x, b.y, b.z))) end(); continue; }
      if (b.kind === 'drill' && (!hit || hit.thing)) {      // holds on to whatever it is, its point in it
        const v = Math.hypot(b.vx, b.vy, b.vz) || 1, x = b.vx / v, y = b.vy / v, z = b.vz / v, e = { x: round(b.x), y: round(b.y), z: round(b.z) }; b.dug = STEP; b.deep = 0; b.way = { x, y, z }; if (!dry) { say('bore', { ...e, dx: round(x), dy: round(y), dz: round(z), d: 1 }); b.bore = ev[ev.length - 1]; change({ k: 'hole', ...e, r: 1.7, d: 1.2 }); } b.x -= x * 0.7; b.y -= y * 0.7; b.z -= z * 0.7; b.deep = -0.7; continue; }
      if (dry) { down = { x: b.x, y: b.y, z: b.z, t }; end(); continue; }
      if (ceiling && !hit && b.y < spot.c + 1.3 /* not into the side of it */ && (b.kind === 'mound' || b.kind === 'warp')) { b.y = spot.c - 0.3; b.vy = Math.min(0, -b.vy * 0.3); b.vx *= 0.7; b.vz *= 0.7; continue; }      // these come down again and work on the floor
      if (odd(b, end, hit, ground, pool)) continue;
      if (b.kind === 'broad') {      // the ship's seven guns, one after the other, anywhere in a circle around the marker. If that hit someone, the first one comes down right on them
        end(); const l = Math.hypot(b.vx, b.vz) || 1, ux = b.vx / l, uz = b.vz / l; say('broad', { x: round(b.x), y: round(Math.max(ground, 0)), z: round(b.z) });
        const fall = 45, T = (Math.sqrt(100 + 2 * GRAVITY * fall) - 10) / GRAVITY, on = hit && hit.id ? hit : null;
        for (let i = 0; i < 7; i++) { const a = r() * 6.28318, R = on && !i ? 0 : SALVO * Math.sqrt(r()), X = (R ? b.x : on.x) + Math.cos(a) * R, Z = (R ? b.z : on.z) + Math.sin(a) * R, y = R ? Math.max(ground, 0) : on.y + 1; later.push({ at: t + 1.1 + i * 0.22, b: { x: X - ux * 12 * T, y: y + fall, z: Z - uz * 12 * T, vx: ux * 12, vy: -10, vz: uz * 12 } }); } continue; }
      if (b.kind === 'mound') { end(); change({ k: 'mound', x: b.x, y: ground + 0.1, z: b.z, r: 6.5, d: 4.5 }); say('puff', { x: round(b.x), y: round(b.y), z: round(b.z) }); }
      else if (b.kind === 'warp') { end(); say('puff', { x: me.x, y: me.y, z: me.z }); if (lava != null) drown(b, lava); else if (ground < 0.1) drown(b, 0); else if (spot.s || (w.den && ground > b.y + 1.5)) { const to = w.room(b.x, b.z, b.y); if (w.liquid(to.x, to.z, to.y) != null || w.at(to.x, to.z, to.y) < 0.1) drown(to, Math.max(0, w.liquid(to.x, to.z, to.y) || 0)); else arrive({ x: round(to.x), y: to.y, z: round(to.z) }); } else arrive({ x: round(b.x), y: (spot.low ? w.at(b.x, b.z) : ground) + 0.1, z: round(b.z) }); }
      else if (b.kind === 'bounce' && !hit && b.left-- > 0) {
        const g = ceiling ? { x: 0, y: -1, z: 0 } : w.normal(b.x, b.z, b.y), s = b.vx * g.x + b.vy * g.y + b.vz * g.z; blast(b.x, b.y, b.z, arm);
        b.vx = (b.vx - 1.7 * s * g.x) * 0.75; b.vy = ceiling ? -Math.abs(b.vy) * 0.6 : Math.max(6, (b.vy - 1.7 * s * g.y) * 0.85); b.vz = (b.vz - 1.7 * s * g.z) * 0.75; b.y = ceiling ? spot.c - 0.6 : Math.max(b.y, (spot.low ? ground : w.at(b.x, b.z, b.y)) + 0.6);
      } else { end(); blast(b.x, b.y, b.z, arm, hit); }
    }
    t += STEP;
  }
  /** A hole in the dam, or in the bank of any water: the water runs out down to the lowest hole, fills what lies below, and takes whoever it reaches. */
  function flood() {
    if (w.edits.slice(before).every(e => e.r && !w.wetNear(e.x, e.z, e.r + 2))) return; let run = w.drain(); if (!run) return; const { N, HALF } = w, spot = k => [(k % N) * CELL - HALF, Math.floor(k / N) * CELL - HALF]; t = Math.max(t, last) + 0.3;
    const was = w.melt, now = fill(w, run.pools, new Float32Array(N * N)), big = run.big > 1.5, T = big ? 9 : 2.6, from = t, came = course(w, was, now, run.out), [x, z] = run.out < 0 ? [0, 0] : spot(run.out), s = { s: T, w: run.pools, o: run.out, x: round(x), z: round(z), y: round(run.out < 0 ? 0 : w.h[run.out]), ...(big ? { b: 1 } : {}) };
    if (big && run.out >= 0) { const q = wall(x, z); if (Math.abs(q.out) < 14 && Math.abs(q.along) < 64) say('breach', { x: s.x, y: s.y, z: s.z }); }      // only what was shot away is gone: the rest of the dam stays up, as any wall does
    say('flood', s); const hit = w.up().filter(p => !p.lost).map(p => { const i = Math.round((p.x + HALF) / CELL), j = Math.round((p.z + HALF) / CELL), k = j * N + i; return { p, s: now[k] > 0.05 && now[k] + w.h[k] > p.y + 0.05 || (!was[k] && came.at[k] >= 0 && !now[k] && big && w.h[k] < 12) ? came.at[k] < 0 ? 0.5 : came.at[k] : -1 }; }).filter(m => m.s >= 0).sort((a, b) => a.s - b.s);
    for (const { p, s } of hit) { t = from + 0.4 + s * T * 0.6; lose(p, 'flood'); } t = big ? from + T : Math.max(t, from + 0.6); const e = { k: 'flood', w: run.pools }; w.edit(e); say('edit', { e }); w.chests.forEach((c, i) => { if (w.liquid(c.x, c.z) != null) { w.chests[i] = w.chest(r); say('hide', { i, c: w.chests[i] }); } }); settle(); last = t + 0.3;
  }
  if (dry) return down;
  const run = !(arm.rate && !power) /* (the Terrain Laser cuts on) */ && !w.water && w.pour(raid ? raid.up : undefined);
  if (w.water && w.edits.length > before && !(arm.rate && !power)) flood();
  if (run) {      // lava finds a way: it runs, kills whoever it touches, and stays where it comes to rest
    const from = t = Math.max(t, last) + 0.4, T = raid ? Math.min(4.8, run.time) : run.time, S = run.steps, { N, HALF } = w, who = w.up().filter(p => !p.lost), spot = k => [(k % N) * CELL - HALF, Math.floor(k / N) * CELL - HALF], fresh = run.all.filter(k => run.came[k] > 0 && run.d[k] + run.h[k] > w.h[k] + 0.05).sort((a, b) => run.came[a] - run.came[b]), far = fresh[Math.floor(fresh.length * 0.6)] ?? run.all[0], [x, z] = spot(far);
    say('flow', { n: S, s: T, x: round(x), z: round(z), y: round(Math.max(0.5, run.high(far))), ...(raid && raid.up ? { up: raid.up } : {}) });
    const met = who.map(p => { const at = run.all.filter(k => { const [x, z] = spot(k); return run.d[k] > 0.08 && run.high(k) > p.y - 1 && (x - p.x) ** 2 + (z - p.z) ** 2 < TOUCH * TOUCH; }), when = at.map(k => run.came[k]).sort((a, b) => a - b); return { p, n: when.length, s: when[1] }; }).filter(m => m.n > 1).sort((a, b) => a.s - b.s);
    for (const { p, s } of met) { t = from + momentOf(s || S / 2, T, S); lose(p, 'burn'); }
    t = raid ? from + T : Math.min(from + T, Math.max(t + 0.5, from + 0.9));      /* nobody waits for it to come to rest, only for whom it gets: the rest of the way is a picture (see Lava) */ let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const k of run.all) { const [x, z] = spot(k); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const l = w.lava, e = { k: 'pour', ...run.told(), x: round((x0 + x1) / 2), z: round((z0 + z1) / 2), r: round(Math.hypot(x1 - x0, z1 - z0) / 2 + 2), y: l ? round(Math.max(0, run.high(Math.round((l.z + HALF) / CELL) * N + Math.round((l.x + HALF) / CELL)))) : 0 };
    w.edit(e); say('edit', { e }); settle(); w.chests.forEach((c, i) => { if (w.liquid(c.x, c.z) != null) { w.chests[i] = w.chest(r); say('hide', { i, c: w.chests[i] }); } }); last = t + (raid ? 0.9 : 0.3);
  }
  let fell = 0; for (const p of w.players) if (p.lost) { delete p.lost; if (p.lives > 0) p.down = true; fell = 1; }      // off the map until their own turn
  for (const b of tracks) ev.push({ t: b.t0, k: 'ball', kind: b.kind, pts: b.pts, ...(b.few ? { rate: 10 } : {}) /* points a second, 30 if it does not say */ });
  ev.sort((a, b) => a.t - b.t);      // (a stable sort: things at the same moment stay in the order they happened)
  return { by: id, w: arm.id, ev, end: round(Math.max(last, ...ev.map(e => e.k === 'ball' ? e.t + e.pts.length / 90 : e.t)) + (INSTANT.has(arm.kind) ? 1.9 : 0.8) + fell) };
}

/** The volcano throws burning rocks all over the place, out of the top and out of every opening somebody has made in it; then rivers of lava run down from there. */
export function erupt(w, r = Math.random) {
  const l = w.lava, holes = w.mouths(), later = [], up = [], at = [[l.x, l.y, l.z]], E = w.HALF - 3;
  const toss = (x, y, z, a, near, wide) => { let X, Z, far; for (let n = 0; n < 7; n++) { far = near + Math.sqrt(r()) * wide; const b = a + (r() - 0.5) * 0.5; X = Math.max(-E, Math.min(E, l.x + Math.sin(b) * far)); Z = Math.max(-E, Math.min(E, l.z + Math.cos(b) * far)); if (w.at(X, Z) > 0.3) break; /* mostly on land */ } const T = 2.5 + far / 75; later.push({ at: 0.8 + r() * 1.1, b: { kind: 'chunk', free: 1e9 /* no twister holds it */, x, y, z, vx: (X - x) / T, vy: (Math.max(0, w.at(X, Z)) - y) / T + GRAVITY * T / 2, vz: (Z - z) / T } }); };
  for (let i = 0; i < 13; i++) toss(l.x + r() * 4 - 2, Math.max(l.y, 14) + 4, l.z + r() * 4 - 2, (i + r()) / 13 * 6.28318, 20, 58);
  const turn = r() * 6.28318, n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const a = turn + (i + r() * 0.6) / n * 6.28318; up.push(round(l.x + Math.sin(a) * CREST), round(l.z + Math.cos(a) * CREST), Math.round(90 + r() * 80)); }
  for (const { x, z } of holes) { const a = Math.atan2(x - l.x, z - l.z); let q = CREST; while (q < 40 && w.slab(l.x + Math.sin(a) * q, l.z + Math.cos(a) * q)) q++; const X = l.x + Math.sin(a) * q, Z = l.z + Math.cos(a) * q, Y = w.at(X, Z) + 2.5; at.push([round(X), round(Y - 2), round(Z)]); up.push(x, z, Math.round(120 + r() * 80)); for (let i = 0; i < 3; i++) toss(X, Y, Z, a + r() * 1.4 - 0.7, q + 12, 46); }
  const o = fire(w, null, 0, 0, 0, 'ball', r, false, { arm: CHUNK, later, up }); o.ev.push({ t: 0.1, k: 'erupt', at }); o.ev.sort((a, b) => a.t - b.t); return { ...o, by: null, env: 'erupt', w: 'ball' };
}

/** Where there is one, the turn of nature itself, after everyone had theirs: the same list of what happens as for a shot, or null.
 *  Frostfang Peak: now and then a blizzard blows in, stays for a round, and clears.
 *  Sidewinder Dunes: the same with a sandstorm, which also takes SAND health from everyone as it arrives, shield or not.
 *  The Maelstrom: now and then the twister dies down for a round, and the wind with it, and comes back.
 *  Trench: every third to fifth round bombers fly over, each in its own direction, and drop a line of bombs.
 *  High Tide: the sea goes up a step, until it is as high as it gets.
 *  A volcano, on Mount Venom and The Glitch: now and then it erupts, see erupt. */
export function nature(w, r = Math.random) {
  const own = w.map === 'frost' || w.map === 'desert', f = w.front; if (own && w.bright) return null;
  if (w.full && !w.blizzard && !(w.twist && w.twist.off) && --w.boil <= 0) { w.boil = simmer(w, r); return erupt(w, r); }
  if (own || (f && (w.blizzard || ((!w.twist || !w.twist.off) && --f.n <= 0)))) {      // (on The Glitch not while the twister is down: one thing at a time)
    if (w.blizzard) { w.blizzard = false; if (own) w.calm = lull(r); else w.front = ahead(r); } else if (own && --w.calm > 0) return null; else { if (own) w.calm = 0; w.blizzard = own ? w.map === 'desert' ? 'sand' : 'snow' : f.k; } const sand = sandstorm(w), ev = [{ t: 0.1, k: 'blizzard', on: w.blizzard }];
    if (sand) for (const p of w.up()) { const n = Math.min(SAND, p.hp); p.hp -= n; ev.push({ t: 2, k: 'hurt', p: p.id, n, hp: p.hp }); if (p.hp <= 0) { p.shield = false; w.one(p); if (p.lives > 0) p.down = true; ev.push({ t: 2, k: 'lost', p: p.id, lives: p.lives, why: 'sand' }); } }
    return { by: null, env: w.map, w: 'ball', ev, end: 3.4 }; }
  if (w.map === 'trench') {
    if (--w.calm > 0) return null; w.calm = rest(r); const V = 42, UP = 56, raid = [], planes = [];
    for (let n = 0; n < BOMBERS; n++) {
      const a = r() * 6.28318, s = Math.sin(a), c = Math.cos(a), q = Math.sqrt(r()) * w.HALF * 0.72, b = r() * 6.28318, x = Math.sin(b) * q, z = Math.cos(b) * q, from = 0.3 + n * 1.15 + r() * 0.5, way = 125; planes.push({ t: round(from), k: 'plane', x: round(x - s * way), y: UP, z: round(z - c * way), a: round(a), v: V, l: 6.5, s: n % 2 ? 1 : -1 });
      for (let i = 0; i < BOMBS; i++) { const on = (i - (BOMBS - 1) / 2) * 7.5 + r() * 3 - 1.5, off = r() * 5 - 2.5, X = x + s * on + c * off, Z = z + c * on - s * off, falls = Math.sqrt(2 * (UP - Math.max(0, w.at(X, Z))) / GRAVITY); raid.push({ at: Math.max(0, from + (way + on) / V - falls), b: { x: X - s * V * falls, y: UP - 1, z: Z - c * V * falls, vx: s * V, vy: 0, vz: c * V } }); }
    }
    const o = fire(w, null, 0, 0, 0, 'bomb', r, false, { arm: BOMB, later: raid }); o.ev.push(...planes); o.ev.sort((a, b) => a.t - b.t); return { ...o, by: null, env: 'raid', w: 'ball' };
  }
  if (w.twist) { if (w.twist.off) { w.twist.off = false; w.calm = rest(r); } else if (--w.calm > 0) return null; else { w.calm = 0; w.twist.off = true; } w.blow(r); return { by: null, env: 'twister', w: 'ball', ev: [{ t: 0.1, k: 'twister', on: !w.twist.off, wind: w.wind }], end: 3.6 }; }
  if (w.tide) {
    const ev = [], say = (t, k, more) => ev.push({ t, k, ...more }), rise = w.swell(), step = w.tide.step + 1, e = { k: 'tide', step, d: round(-rise) }; w.edit(e); for (const p of w.up()) p.y = round(w.at(p.x, p.z, p.y - rise)); say(0.5, 'tide', { rise: rise > 0 ? 1 : 0 }); say(0.5, 'edit', { e }); let end = 4.2;
    const under = w.up().filter(p => p.y < 0.1), last = w.sides().length > 1 && !w.endless && w.alive().every(p => p.lives === 1 && under.includes(p)) ? under.reduce((a, p) => p.y > a.y ? p : a) : null;      // it takes the last ones all at once: whoever stood highest has won
    for (const p of under) { if (p === last) { p.down = true; continue; } const t = round(3.1 + r() * 0.6); say(t, 'splash', { x: p.x, y: 0, z: p.z }); p.hp = 0; p.shield = false; w.one(p); if (p.lives > 0) p.down = true; say(t, 'lost', { p: p.id, lives: p.lives, why: 'tide' }); end = 5.4; }
    w.chests.forEach((c, i) => { let to = null; if (w.at(c.x, c.z) < 0.3) to = w.chest(r); if (to && w.at(to.x, to.z) >= 0.3) { w.chests[i] = to; say(3, 'hide', { i, c: to }); } });
    ev.sort((a, b) => a.t - b.t); return { by: null, env: 'tide', w: 'ball', ev, end };
  }
  return null;
}

/** Between two turns: everyone who burns loses FIRE health, and whoever stands in a fire on the ground catches it. null if nothing burns. */
export function blaze(w) {
  if (!w.fires.length && !w.players.some(p => p.fire)) return null; const ev = [], say = (k, more) => ev.push({ t: 0, k, ...more });
  w.fires = w.fires.filter(f => w.at(f.x, f.z) > 0.1 && w.liquid(f.x, f.z) == null);
  for (const p of w.up()) { const f = w.amid(p); if (f && !p.fire && w.light(p, f.by)) say('lit', { p: p.id, n: p.fire }); }
  for (const p of w.up()) {
    if (!p.fire) continue; p.fire--; if (p.shield) continue; const n = Math.min(FIRE, p.hp), by = w.players.find(q => q.id === p.lit && q.team !== p.team), pay = (gold, why) => { if (by) { by.gold += gold; say('gold', { p: by.id, gold, why }); } };
    p.hp -= n; say('hurt', { p: p.id, n, hp: p.hp, why: 'fire' }); if (by) by.hurt += n; pay(n * 2, 'hit'); if (p.hp > 0) continue;
    w.one(p); if (p.lives > 0) p.down = true; say('lost', { p: p.id, lives: p.lives, why: 'fire' }); if (by) by.hits++; pay(300, 'sunk'); }
  w.fires = w.fires.filter(f => --f.n > 0); return { by: null, w: 'ball', ev, end: 1 };
}

/** How the three computers differ. off: how far a shot goes astray at first, learn: how fast that gets less, wild: how many steps beside its mark a shot may
 *  come down at most, blind: how much worse both are when it cannot see its target, arms: how often it takes something better than a cannonball, wall: how often it throws up a hill when someone has it in plain sight. */
/** The computers. see, blind: how many of a hundred shots hit from a middling distance (MIDDLE steps), at someone in sight or behind something. wild: how far off a miss is at most; learn: how fast that gets less. */
export const BOTS = [{ see: 35, blind: 35, learn: 0.04, wild: 12, arms: 0.1, wall: 0.06 }, { see: 65, blind: 50, learn: 0.1, wild: 8, arms: 0.35, wall: 0.1 }, { see: 93, blind: 68, learn: 0.15, wild: 6, arms: 0.45, wall: 0.14 }], MIDDLE = 55;
/** How likely a computer hits, 0 to 1: BOTS at a middling distance, more and more as it gets nearer and less and less further away. In a blizzard it is a lot harder. */
export function chance(skill, far, blind = false, storm = false) { const c = BOTS[skill][blind ? 'blind' : 'see'] / 100, n = Math.log(c / (1 - c)) + Math.max(-1.7, 1.1 * (1 - far / MIDDLE)) - (storm ? 2 : 0); return 1 / (1 + Math.exp(-n)); }
/** The computer's turn. It looks for a shot that really hurts someone, tries everyone before it gives up, and then misses a little, less every time, but never
 *  wildly and never into the sea when its mark is on land. It may also heal, build a hill in front of itself, get out of the cave or go for treasure. Only when
 *  nothing of all that helps does it pass, with a shot at nothing. skill 0 to 2. */
/** How wide an attack does harm, for a computer that weighs it up: the eight of a Scattershot count together. */
const wide = arm => arm.id === 'cross' ? 3.8 : arm.blast || 4;
export function think(w, id, skill = 1, tries = 0, r = Math.random) {
  const me = w.players.find(p => p.id === id), up = w.up(), foes = up.filter(p => p.team !== me.team), bot = BOTS[skill], within = p => !!w.den && w.inside(p.x, p.z, p.y) && !w.slab(p.x, p.z).dug, far = (a, b = me) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b = me) => Math.atan2(a.x - b.x, a.z - b.z); if (!foes.length) return null;
  const aim = (yaw, pitch, power, arm) => { const a = aimFor(w, me, yaw, pitch), q = fire(w, id, a.yaw, a.pitch, power, arm.id, r, true); return q && { yaw: a.yaw, pitch: a.pitch, power, x: q.x, y: q.y, z: q.z }; }, does = (a, arm) => ({ yaw: Math.round(a.yaw * 1000) / 1000, pitch: round(a.pitch), power: Math.round((a.power || 0) * 1000) / 1000, w: arm });
  const has = id => me.gold >= cost(w, weapon(id)), BALL = WEAPONS[0], near = foes.slice().sort((a, b) => far(a) - far(b)), caved = within(me);
  /** Whether a shot that lands there would hurt its own side more than it is worth. */
  const own = (q, arm) => up.some(p => p.team === me.team && Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < (p === me ? wide(arm) + 1 : 2.5));
  /** Lets the turn go by: a cannonball to where nobody is. */
  const pass = () => { let best = null, room = -1; for (let n = 0; n < 14; n++) { const a = aim(r() * 6.283, 0.2 + r() * 0.8, 0.2 + r() * 0.8, BALL); if (!a) continue; const d = Math.min(...up.map(p => Math.hypot(p.x - a.x, p.z - a.z))); if (d > room) { room = d; best = a; } } return best && room > 6 ? does(best, 'ball') : null; };
  if (w.tide && w.swell() > 0 && me.y - w.swell() < 0.3 && r() < [0.5, 0.85, 1][skill]) { const up = has('tower') ? 'tower' : has('hop') ? 'hop' : null; if (up) return does(me, up); }      // the sea is coming
  /** Someone has it in plain sight: a hill in between, close by. */
  const hide = () => { const eye = near.find(p => w.sees(p, me)); if (!eye || far(eye) <= 24 || !has('mound') || r() >= bot.wall * (me.hp < 60 ? 2.5 : 1)) return null; let best = null; for (const pitch of [-0.3, -0.15, 0, 0.9, 1.2, 1.35]) for (const power of [0, 0.08, 0.16]) { const a = aim(to(eye), pitch, power, weapon('mound')); if (!a) continue; const off = Math.abs(far(a) - 10); if (w.liquid(a.x, a.z) == null && off < 3 && (!best || off < best.off)) best = { ...a, off }; } return best && does(best, 'mound'); };
  const heal = () => me.hp < 45 && has('rum') && r() < (skill ? 0.6 : 0.3) ? does(me, 'rum') : null;
  // Who first: near, weak and not under a roof. The easy one just takes someone.
  const order = foes.map(p => ({ p, n: far(p) + p.hp * 0.3 * skill + (within(p) !== caved ? 200 : 0) + (p.shield ? 25 : 0) + r() * [40, 15, 8][skill] })).sort((a, b) => a.n - b.n).map(o => o.p); let foe = order[0];
  const rich = WEAPONS.filter(a => ['cross', 'bounce', 'keg', 'rocket', 'drill', 'broad', 'meteor', 'firework'].includes(a.id) && cost(w, a) <= me.gold), apart = within(foe) && !caved; let arm = caved && rich.length && r() < bot.arms ? rich[Math.floor(r() * rich.length)] : BALL, best = null; const good = 9, goal = foe;
  if (apart && has('drill')) arm = weapon('drill');      // goes through the roof of the cave
  else if (apart) { const c = w.chests.filter(c => w.at(c.x, c.z) > 0 && !w.slab(c.x, c.z) && far(c) > 8).sort((a, b) => far(a) - far(b))[0]; if (c) foe = c; arm = BALL; }      // gold for a drill first
  /** Out of reach: rides its own Warp Shot to where it can get at [goal]. For someone in the cave that is in there with them, or a spot that looks in through one of the ways. */
  const ride = () => {
    if (!has('warp')) return null; const warp = weapon('warp'), deep = within(goal), list = [], seen = a => { if (!a || w.at(a.x, a.z, a.y) < 1.5 || w.liquid(a.x, a.z) != null || Math.abs(a.x) > w.HALF - 8 || Math.abs(a.z) > w.HALF - 8 || far(a) < 8) return; const s = { x: a.x, z: a.z, y: w.at(a.x, a.z, a.y) }, inn = w.inside(a.x, a.z, a.y), d = far(s, goal); if (d < 9 || (inn && !deep) || (w.slab(a.x, a.z) && !inn)) return; list.push({ a, n: deep ? (w.sees(s, goal) ? 0 : inn ? 15 : 60) + (inn ? 0 : 10) + Math.abs(d - 30) * 0.3 : Math.abs(d - 45) + (w.sees(s, goal) ? 0 : 20) }); };
    const at = (x, z, pitches) => { for (const pitch of pitches) { let power = 0.5, step = 0.25, a; for (let n = 0; n < 7; n++) { a = aim(to({ x, z }), pitch, power, warp); if (!a) break; seen(a); power = Math.max(0, Math.min(1, power + (far(a) < Math.hypot(x - me.x, z - me.z) ? step : -step))); step *= 0.6; } } };
    if (deep) for (const q of w.den.ways) for (const d of [84, 66, 50, 36]) at(w.den.x + Math.sin(q) * d, w.den.z + Math.cos(q) * d, [0.3, 0.9]); else for (let n = 0; n < 30; n++) seen(aim(r() * 6.283, 0.3 + r() * 0.7, 0.4 + r() * 0.6, warp));
    const way = list.sort((p, q) => p.n - q.n)[0]; return way && (!deep || way.n < 60 || far(way.a, goal) < far(goal) - 15) ? does(way.a, 'warp') : null;
  };
  /** Out of reach behind a wall or a roof that is not too thick: shoots its way through. Takes the thinner way, straight on or from above, and gives null if that takes more than [most] shots. */
  const breach = most => {
    const s = w.slab(goal.x, goal.z), deep = s && within(goal), L = far(goal), at = f => [me.x + (goal.x - me.x) * f, me.y + 1.8 + (goal.y - me.y) * f, me.z + (goal.z - me.z) * f]; let rock = 0, first = null; for (let n = 2; n < L - 2; n++) { const [x, y, z] = at(n / L); if (w.solid(x, y, z)) { rock++; first ||= { x, y, z }; } }
    const ways = []; for (const a of WEAPONS) if (a.dig >= 1.5 && wide(a) && !a.kind && has(a.id)) { if (first) ways.push({ a, p: first, n: Math.ceil(rock / (Math.min(wide(a), a.dig * 1.5) * 1.4)) }); if (deep) ways.push({ a, p: { x: goal.x, y: s.o, z: goal.z }, n: Math.ceil((s.o - s.u - 0.8) / a.dig) + 1 }); }
    for (const { a, p, n } of ways.sort((p, q) => p.n - q.n || p.a.cost - q.a.cost).slice(0, 3)) { if (n > most) break; const yaw = to(p), up = Math.atan2(p.y - me.y - 1.8, Math.max(1, far(p))); let hit = null; for (const pitch of p === first ? [up, up + 0.05, up + 0.12, up + 0.2] : [0.8, 1, 1.2, 0.5]) { let power = p === first ? 1 : 0.5, step = 0.25; for (let i = 0; i < (p === first ? 1 : 8); i++) { const q = aim(yaw, pitch, power, a); if (!q) break; const miss = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (!own(q, a) && (!hit || miss < hit.miss)) hit = { ...q, miss }; power = Math.max(0, Math.min(1, power + (far(q) < far(p) ? step : -step))); step *= 0.62; } } if (hit && hit.miss < 3) return does(hit, a.id); }
    return null;
  };
  const keep = a => { if (!a || own(a, arm)) return; const miss = Math.hypot(a.x - foe.x, a.z - foe.z, (a.y - (foe.y ?? w.at(foe.x, foe.z))) * 0.8); if (!best || miss < best.miss) best = { ...a, miss }; };
  if (caved) {      // straight at someone, or out of one of the ways. If nothing comes near: away from here
    const d = w.den, out = d.ways.map(a => to({ x: d.x + Math.sin(a) * 50, z: d.z + Math.cos(a) * 50 }));
    for (const yaw of [to(foe), ...out, ...out.map(a => a - 0.06), ...out.map(a => a + 0.06)]) for (const pitch of [0, 0.06, 0.13, 0.2]) for (const power of [0.3, 0.5, 0.7, 0.85, 1]) keep(aim(yaw, pitch, power, arm));
    if (!best || best.miss > good) { const q = breach(2); if (q) return q;
      if (has('warp')) {      // rides its own ball out of the cave, the way that ends nearest to someone
        let way = null; for (const yaw of out) for (const pitch of [0.03, 0.09, 0.15, 0.21]) for (const power of [0.5, 0.65, 0.8, 1]) { const a = aim(yaw, pitch, power, weapon('warp')); if (!a || w.slab(a.x, a.z) || w.liquid(a.x, a.z) != null || w.at(a.x, a.z) < 1.5 || w.normal(a.x, a.z).y < 0.75 || far(a) < 30) continue; const n = Math.abs(far(a, goal) - 40); if (!way || n < way.n) way = { ...a, n }; } if (way) return does(way, 'warp');
      }
      if (has('hop')) return does(me, 'hop');
      const gold = w.chests.filter(c => w.at(c.x, c.z) > 0 && w.inside(c.x, c.z, w.at(c.x, c.z)) && far(c) > 5).sort((a, b) => far(a) - far(b))[0]; best = null; arm = BALL;      // no gold to get away: the treasure in here
      if (gold) { foe = gold; for (const pitch of [-0.2, -0.05, 0.1, 0.25]) for (let power = 0; power < 0.5; power += 0.05) keep(aim(to(gold), pitch, power, arm)); }
    }
  } else {
    /** The best way to land something right there: several angles, each time closer. */
    const search = (who, what) => { foe = who; arm = what; best = null; if (arm.kind === 'rocket') { const up = Math.atan2((foe.y ?? w.at(foe.x, foe.z)) - me.y - 0.6, Math.max(1, far(foe))); for (let n = -4; n < 8; n++) { keep(aim(to(foe), up + n * 0.015, 1, arm)); if (best && best.miss < 1) break; } return best; }      /* straight at them, or not at all */ for (const pitch of [0.75, 1, 0.5, 1.2, 0.28]) {
      let yaw = to(foe), power = 0.5, step = 0.25; const want = far(foe);
      for (let n = 0; n < 13; n++) { const a = aim(yaw, pitch, power, arm); if (!a) break; keep(a); if (best && best.miss < 1) break; if (far(a) > 4) { const turn = to(foe) - to(a); yaw += Math.atan2(Math.sin(turn), Math.cos(turn)); } power = Math.max(0, Math.min(1, power + (far(a) < want ? step : -step))); step *= 0.62; }
      if (best && best.miss < 2) break; } return best; }, hits = (a, what) => a && a.miss < wide(what) * 0.75;
    let pick = null; const take = (who, what) => { const a = search(who, what); if (a && (!pick || a.miss < pick.best.miss)) pick = { best: a, arm: what, foe: who }; return hits(a, what); };
    if (apart) take(foe, arm); else {
      let sure = false; for (const p of order) { if (within(p)) continue; sure = take(p, BALL); if (!sure && skill) for (const k of w.kegs) if (!sure && k.up && Math.hypot(k.x - p.x, k.z - p.z) < 4.5) sure = take({ x: k.x, z: k.z }, BALL); if (sure) break; }      // powder next to someone is as good
      // Nobody can be hit with a ball: with something that goes another way or reaches further around. Or, with a sure shot and some gold, something that hurts more.
      const better = rich.slice().sort(() => r() - 0.5), mark = pick ? pick.foe : foe; if (!sure) { for (const a of better) if (['drill', 'keg', 'rocket'].includes(a.id) && take(mark, a)) break; }
      else if (mark.hp > 30 && r() < bot.arms) for (const a of better.slice(0, 2)) { const q = search(mark, a); if (hits(q, a)) { pick = { best: q, arm: a, foe: mark }; break; } }
    }
    ({ best, arm, foe } = pick || { best: null, arm: BALL, foe }); const stuck = apart ? !(pick && foes.includes(pick.foe) && hits(pick.best, pick.arm)) : !best || best.miss > good; if (stuck) { const a = heal() || breach(2) || ride() || (apart && breach(4)); if (a) return a; }      // nobody within reach: through the wall if that is quick, or else over there
    const ends = best && best.miss < 2 && foe.hp <= 30; if (!ends) { const a = heal() || hide(); if (a) return a; }
  }
  if (caved) { const a = heal(); if (a) return a; }
  if (!caved && (!best || best.miss > good)) {      // a mountain in between, and no gold to ride over it: to somewhere else, or the nearest treasure to pay for that
    if (has('hop')) return does(me, 'hop');
    best = null; arm = BALL; for (const c of w.chests.filter(c => w.at(c.x, c.z) > 0 && !w.slab(c.x, c.z) && far(c) > 8).sort((a, b) => far(a) - far(b)).slice(0, 2)) { foe = c; for (const pitch of [0.4, 0.8]) for (let power = 0; power < 0.9; power += 0.06) keep(aim(to(c), pitch, power, arm)); if (best && best.miss < 3) break; best = null; }
  }
  if (!best || best.miss > 25) { const a = pass(); if (a) return a; if (!best) return null; }      // nothing comes near anyone: better to keep the gold
  // And now: a hit or a miss, as good as this one is from here. A hit is not dead center either; a miss lands near, but hurts nobody, and nearer every time.
  const blind = !w.sees(me, { x: foe.x, z: foe.z, y: foe.y ?? w.at(foe.x, foe.z) }), wet = a => w.at(a.x, a.z) < 0 || w.liquid(a.x, a.z) != null, dry = !wet(best), blast = wide(arm), sure = best.miss < blast * 0.75, hit = r() < chance(skill, far(foe), blind, w.blizzard), g = () => (r() + r() + r() - 1.5) / 1.5;
  const wild = bot.wild * (w.blizzard ? 2.4 : blind ? 1.5 : 1) / (1 + tries * bot.learn) + blast + 2; let off = hit ? 0.03 : 0.5 * wild / Math.max(12, far(foe)), spare = null;
  for (let n = 0; n < 24; n++) { const a = does({ yaw: best.yaw + g() * off, pitch: best.pitch, power: Math.max(0, Math.min(1, best.power + g() * off * 0.7)) }, arm.id), q = fire(w, id, a.yaw, a.pitch, a.power, a.w, r, true); if (!q || (dry && wet(q)) || own(q, arm)) { off *= 0.9; continue; }
    if (hit) { if (!sure || Math.hypot(q.x - foe.x, q.z - foe.z, (q.y - (foe.y ?? w.at(foe.x, foe.z))) * 0.8) < blast * 0.75) return a; off *= 0.7; continue; }
    if (far(q, best) > wild) { off *= 0.85; continue; } spare = a; if (foes.some(p => Math.hypot(p.x - q.x, p.y + 0.8 - q.y, p.z - q.z) < blast + 1.6)) { off *= 1.2; continue; } return a; }
  if (spare) return spare;
  return does(best, arm.id);
}

// The slot machine for whoever is watching, played with the gold of the match.
/** The symbols: name, how many of the 20 stops on a reel it has, what three pay and what two pay, times the bet. */
export const SYMBOLS = [['cobra', 1, 50, 6], ['skull', 2, 25, 3], ['chest', 3, 12, 2], ['rum', 4, 8, 2], ['anchor', 5, 5, 1], ['swords', 5, 4, 1]], STOPS = SYMBOLS.flatMap(([, n], i) => Array(n).fill(i));
/** The devil's deal: one spin for whoever is out of the match, free, once. One in ten comes back with one life. Gives { won, r }: three devils, or anything else. */
export const DEVIL = 0.1;
export function deal(r = Math.random) { const won = r() < DEVIL; let s = [0, 0, 0]; if (!won) do s = [0, 1, 2].map(() => Math.floor(r() * 6)); while (s[0] === s[1] && s[1] === s[2]); return { won, r: s }; }
export const spin = (r = Math.random) => [0, 1, 2].map(() => STOPS[Math.floor(r() * STOPS.length)]);
/** The Golden Puffy: never among the stops. Whoever bets half of their gold or more gets three of it once in two hundred spins: the bet back and 10,000 on top. */
export const PUFFY = 6, PUFFY_ODDS = 0.005, PUFFY_GOLD = 10000;
export const wager = (n, gold, r = Math.random) => n * 2 >= gold && r() < PUFFY_ODDS ? [PUFFY, PUFFY, PUFFY] : spin(r);
/** What comes back for a bet. */
export const prize = (n, r) => r[0] === PUFFY ? n + PUFFY_GOLD : n * pays(r);
/** How big a show a result gets: 0 nothing, 1 the bet back, 2 a small win, 3 a big one, 4 a huge one, 5 the jackpot. */
export const tier = times => times >= 50 ? 5 : times >= 12 ? 4 : times >= 4 ? 3 : times > 1 ? 2 : times ? 1 : 0;
/** How many times the bet comes back: all three alike, two alike anywhere, or nothing. */
export function pays([a, b, c]) { if (a === b && b === c) return SYMBOLS[a][2]; const two = a === b || a === c ? a : b === c ? b : null; return two == null ? 0 : SYMBOLS[two][3]; }
