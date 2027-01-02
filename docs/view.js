// Draws the island, the sea, the cannons and the explosions, and shows the list of events the host sends (see sim.js).
import { Stones } from './stones.js?v=2701021412';
import { Herd, fuse, free } from './herd.js?v=2701021412';
import * as T from './lib/three.js?h=865732442';
import { Shots } from './shots.js?v=2701021412';
import { Built, mast as rig } from './built.js?v=2701021412';
import { gear } from './adrift.js?v=2701021412';
import { laid } from './isle.js?v=2701021412';
import { War } from './war.js?v=2701021412';
import { Lava } from './lava.js?v=2701021412';
import { N, SIZE, CELL, HALF, color, sides, BED, seat, points, muzzle, lowest, rng, INSTANT, weapon, kill, KILL_S, QUICK, THUUMP, REAL_TWISTER, sandstorm } from './sim.js?v=2701021412';
import { play as sound } from './sound.js?v=2701021412';

// The three kinds of weather: the sky from top to horizon, the three layers of a cloud, the haze, the light, and the sea (shallow, deep).
const LOOKS = {
  day: { sky: ['#2f6fd6', '#62b4ee', '#bfe3f3', '#ffe2b8'], cloud: ['#c9b6dd', '#ffd9cf', '#ffffff'], haze: 0xbfd8ea, sun: 0xfff0d0, bright: 2.6, at: [60, 85, 35], top: 0xdcecff, low: 0x6f7f52, all: 1.7, sea: [[0.17, 0.79, 0.77], [0.03, 0.34, 0.66], [0.55, 0.8, 0.9]] },
  // The Shipwreck Graveyard has weather of its own: a pale, dead day, and an evening like embers
  bleak: { sky: ['#66757c', '#8d9a9c', '#b3bab4', '#cfcdbd'], cloud: ['#7b868a', '#949d9e', '#aeb4b0'], haze: 0xa9b1ab, sun: 0xf0ead6, bright: 1.55, at: [70, 62, 25], top: 0xc3cdd0, low: 0x5d5a50, all: 1.6, sea: [[0.33, 0.46, 0.43], [0.1, 0.19, 0.21], [0.6, 0.64, 0.61]] },
  ember: { sky: ['#1d1a26', '#4b2a33', '#8f4031', '#c8743c'], cloud: ['#221b25', '#492733', '#7c3a33'], haze: 0x7d4a3c, sun: 0xff8a4a, bright: 2.3, at: [85, 30, 30], top: 0x9a7f8a, low: 0x54433a, all: 1.6, sea: [[0.3, 0.33, 0.34], [0.09, 0.09, 0.14], [0.55, 0.33, 0.27]] },
  glitch: { sky: ['#000400', '#010a04', '#021208', '#04200e'], cloud: ['#010a04', '#010a04', '#010a04'], haze: 0x04160b, sun: 0xd8ffe2, bright: 2.1, at: [60, 85, 35], top: 0xa8e8bc, low: 0x1c4a2c, all: 1.35, sea: [[0.03, 0.24, 0.12], [0.005, 0.06, 0.03], [0.01, 0.07, 0.035]] },
  dusk: { sky: ['#3b2a78', '#a8489a', '#ff8a5c', '#ffd27a'], cloud: ['#6d3f8f', '#e0608a', '#ffb87a'], haze: 0xe9a27c, sun: 0xffa45c, bright: 2.9, at: [85, 34, 30], top: 0xd9a8d8, low: 0x6a5548, all: 1.35, sea: [[0.3, 0.66, 0.7], [0.16, 0.2, 0.48], [0.9, 0.58, 0.47]] },
  storm: { sky: ['#232b3c', '#3d4a60', '#62738a', '#8fa0ae'], cloud: ['#252c3a', '#3a4456', '#566276'], haze: 0x7b8a99, sun: 0xc6d4e6, bright: 1.1, at: [40, 90, -30], top: 0xb4c4d8, low: 0x4d5a4a, all: 1.5, sea: [[0.2, 0.52, 0.55], [0.05, 0.19, 0.31], [0.46, 0.53, 0.6]] } };
const V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const turnTo = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;

/** The middle of where the bombs come down. */
/** The wind for rain and streaks: near the twister it is too hard to draw. */
const gentle = a => { const f = Math.hypot(a.x, a.z); return f > 14 ? { x: a.x / f * 14, z: a.z / f * 14 } : a; };
const over = o => { const l = o.ev.filter(e => e.k === 'boom'), sum = k => l.reduce((a, e) => a + e[k], 0) / (l.length || 1); return { x: sum('x'), z: sum('z') }; };
/** Which look a map has in this weather. */
const lookOf = w => w.map === 'glitch' || w.mask ? 'glitch' : w.map === 'wreck' ? { day: 'bleak', dusk: 'ember' }[w.sky] || w.sky : w.sky, GLOOM = new Set(['bleak', 'ember']);
const ODD = new Set(['tide', 'wreck', 'fort', 'twister', 'trench', 'isle', 'dam']);
/** What lies on the ground of Epstein's Island, by the numbers of laid in isle.js. */
const NEAR = [[0, 0], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]], LAID = [null, [0.74, 0.69, 0.6], [0.72, 0.62, 0.45], [0.96, 0.89, 0.7], [0.44, 0.7, 0.24], [0.2, 0.74, 0.88], [0.92, 0.88, 0.8], [0.16, 0.45, 0.38], [0.97, 0.98, 0.97], [0.42, 0.43, 0.45], [0.97, 0.97, 0.95], [0.86, 0.79, 0.66], [0.55, 0.3, 0.24], [0.9, 0.84, 0.74], [0.68, 0.36, 0.28]];
/** The colors of the snowy map: snow, bluer in the low places, grey rock where it is too steep for it, shingle by the sea. And of the cave in it. */
const paint3 = [0, 0, 0], LAYER = [0.04, -0.04, 0, -0.07], tone = [0, 0, 0];
function snowy(y, up, v, d) {
  const shore = clamp((y - 0.5 - v * 0.5) / 0.9, 0, 1), cold = clamp((y - 1) / 9, 0, 1), steep = clamp((0.73 + v * 0.05 - up) / 0.09, 0, 1), layer = LAYER[((Math.floor(y * 0.8 + v) % 4) + 4) % 4];
  tone[0] = mix(mix(mix(0.52, mix(0.84, 0.97, cold), shore), 0.40 + layer, steep), 0.45, d); tone[1] = mix(mix(mix(0.56, mix(0.91, 0.98, cold), shore), 0.43 + layer, steep), 0.36, d); tone[2] = mix(mix(mix(0.62, 1, shore), 0.52 + layer, steep), 0.33, d); return tone;
}
function cave(y, v, d) { const l = LAYER[((Math.floor(y * 1.3 + v * 0.6) % 4) + 4) % 4] * 1.3; tone[0] = mix(0.56 + l + v * 0.05, 0.4, d); tone[1] = mix(0.74 + l + v * 0.04, 0.42, d); tone[2] = mix(0.9 + l * 0.6, 0.5, d); return tone; }
/** The colors of the maps people or the sea had a hand in. k: the spot, y: its height as it was before any tide. */
function strange(w, map, k, x, z, y, up, v, d) {
  const sandy = w.sand && !Number.isNaN(w.sand[k]), s = w.stuff && !(sandy && y < w.deck[k] - 0.5) && !(w.deck && y <= w.hold[k] + 0.01 && w.h[k] > w.hold[k] + 0.3) ? w.stuff[k] : 0, grass = clamp((y - 1 - v * 0.5) / 0.7, 0, 1), rock = clamp((0.8 - up) / 0.12, 0, 1); let r, g, b;
  if (s === 1 && map === 'dam') { const c = v * 0.045 - ((y % 3.2) < 0.35 ? 0.07 : 0) - clamp((29 - y) / 26, 0, 1) * 0.09 - clamp(Math.sin(x * 2.9) * 0.5 - 0.2, 0, 0.3) * clamp((y - 8) / 10, 0, 1) * 0.28; r = 0.7 + c; g = 0.69 + c; b = 0.66 + c; }      // concrete, poured in layers, with streaks down it
  else if (s === 1) { const c = -0.16 + ((Math.floor(y * 1.3) + Math.floor((x + z) * 0.55 + (Math.floor(y * 1.3) % 2) * 0.5)) % 2 ? 0.05 : -0.03) + v * 0.05; r = 0.63 + c; g = 0.6 + c; b = 0.57 + c; }
  else if (s === 2 && w.deck) { const c = Math.sin(x * 2.3 + z * 1.1) * 0.05 + v * 0.07; r = 0.27 + c; g = 0.18 + c * 0.8; b = 0.12 + c * 0.6; d *= 0.3; }      // the splintered inside of a ship
  else if (s === 2) { const c = (Math.floor(x * 0.9 + z * 0.5) % 2 ? 0.05 : -0.03) + v * 0.06, old = clamp((1.2 - y) / 1.5, 0, 1); r = mix(0.56 + c, 0.34, old); g = mix(0.4 + c, 0.38, old); b = mix(0.27 + c, 0.24, old); }
  else if (map === 'tide') { const wet = clamp((3.9 - y) / 2.2, 0, 1), green = clamp((y - 4.5 - v * 0.6) / 0.8, 0, 1); r = mix(mix(0.95, 0.77, wet), 0.38 + v * 0.06, green); g = mix(mix(0.83, 0.66, wet), 0.64, green); b = mix(mix(0.56, 0.47, wet), 0.24, green); r = mix(r, 0.5, rock * 0.8); g = mix(g, 0.44, rock * 0.8); b = mix(b, 0.38, rock * 0.8); }
  else if (map === 'wreck') {      // ashen sand, dark where the sea has been, lines of weed along the tide, straw on the dunes, and black rock
    const wet = clamp((1.5 + Math.sin(x * 0.13) * 0.3 - y) / 0.9, 0, 1), line = Math.max(0, 1 - Math.abs(y - 1.75 - Math.sin(x * 0.4 + z * 0.3) * 0.22) / 0.2) * clamp(Math.sin(x * 0.9 + z * 0.7) + 0.5, 0, 1), straw = clamp((Math.sin(x * 0.19 + 2) * Math.cos(z * 0.16) + v * 0.4 - 0.15) * 1.8, 0, 0.75) * clamp((y - 2.6) / 1, 0, 1), by = w.stuff && (w.stuff[k - 1] || w.stuff[k + 1] || w.stuff[k - w.N] || w.stuff[k + w.N]), crag = Math.max(by ? 0 : rock, clamp((y - 8.5 - v * 2) / 2, 0, 0.9));
    r = mix(0.7 + v * 0.05, 0.47 + v * 0.03, wet); g = mix(0.66 + v * 0.05, 0.445 + v * 0.03, wet); b = mix(0.575 + v * 0.05, 0.4 + v * 0.03, wet); r = mix(r, 0.25, line * 0.8); g = mix(g, 0.27, line * 0.8); b = mix(b, 0.18, line * 0.8); r = mix(r, 0.5, straw); g = mix(g, 0.46, straw); b = mix(b, 0.3, straw); const dull = 0.2 + v * 0.06 + (Math.floor(y * 1.1 + v) % 2 ? 0.03 : 0); r = mix(r, dull + 0.01, crag); g = mix(g, dull + 0.01, crag); b = mix(b, dull + 0.025, crag); }
  else if (map === 'trench') {      // mud, with grass left only behind the lines; boards hold up the sides of the trenches
    const green = clamp((Math.abs(x) - 62 + Math.sin(z * 0.13) * 9 + v * 10) / 26, 0, 1) * clamp((y - 3) / 2, 0, 1), sand = clamp((3 - y) / 2, 0, 1) * clamp((Math.hypot(x, z) - 128) / 8, 0, 1), wall = clamp((0.66 - up) / 0.1, 0, 1) * (d < 0.15 ? 1 : 0.15) * (1 - sand), line = (Math.floor((x + z) * 1.9) % 2 ? 0.05 : -0.04) + (v - 0.5) * 0.06, wet = clamp((5 - y) / 2, 0, 0.6) * (Math.abs(x) < 26 ? 1 : 0.4); r = mix(0.44 + v * 0.05, 0.36 + v * 0.05, green); g = mix(0.35 + v * 0.04, 0.44 + v * 0.05, green); b = mix(0.235 + v * 0.02, 0.17, green); r = mix(r, 0.29, wet); g = mix(g, 0.25, wet); b = mix(b, 0.2, wet); const dug = w.soil ? w.soil[k] * (1 - wall) * (0.75 + v * 0.35) : 0; r = mix(r, 0.72, dug); g = mix(g, 0.64, dug); b = mix(b, 0.5, dug); r = mix(r, 0.8, sand); g = mix(g, 0.7, sand); b = mix(b, 0.48, sand); r = mix(r, 0.37 + line, wall); g = mix(g, 0.25 + line * 0.8, wall); b = mix(b, 0.15 + line * 0.6, wall);
  }
  else if (map === 'isle') {      // dry scrub, brown rock along the sea and on the cliffs, sand where there is a beach
    const wild = clamp(Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * 0.5 + 0.5, 0, 1) * 0.1, shore = clamp((1.7 + v * 0.8 - y) / 0.8, 0, 1), bare = y < 0.15 || up < 0.6; let n = 0; r = 0.3 + wild + v * 0.05; g = 0.5 + wild * 0.5 + v * 0.05; b = 0.2 + wild * 0.3; r = mix(r, 0.55 + v * 0.08, Math.max(shore, rock)); g = mix(g, 0.47 + v * 0.07, Math.max(shore, rock)); b = mix(b, 0.38 + v * 0.06, Math.max(shore, rock)); if (y < -0.2) { r = mix(r, 0.85, 0.6); g = mix(g, 0.8, 0.6); b = mix(b, 0.62, 0.6); }
    let R = 0, G = 0, B = 0; for (const [a, e] of NEAR) { const q = laid(x + a, z + e), c = bare && q !== 3 ? null : LAID[q]; if (c) { n++; R += c[0]; G += c[1]; B += c[2]; } } if (n) { const f = n / 5; r = mix(r, R / n + (v - 0.5) * 0.03, f); g = mix(g, G / n + (v - 0.5) * 0.03, f); b = mix(b, B / n, f); }
  }
  else if (map === 'dam') {      // dry yellow grass and pines, grey rock in layers on everything steep, pale mud where water stood
    const c = [0.03, -0.045, 0.01, -0.07][((Math.floor(y * 0.7 + x * 0.04 + v * 0.6) % 4) + 4) % 4] + v * 0.05, steep = clamp((0.84 - up) / 0.1, 0, 1), lush = clamp((11 - y) / 6, 0, 1) * clamp((z + 26) / 10, 0, 1), shore = clamp((1.9 - y) / 0.8, 0, 1); r = mix(0.55 + v * 0.06, 0.37 + v * 0.05, lush); g = mix(0.57 + v * 0.05, 0.56 + v * 0.05, lush); b = mix(0.27, 0.22, lush); r = mix(r, 0.53 + c, steep); g = mix(g, 0.475 + c, steep); b = mix(b, 0.42 + c, steep); r = mix(r, 0.8, shore); g = mix(g, 0.73, shore); b = mix(b, 0.55, shore); if (z < -30 && y < 27.5 && Math.hypot(x / 82, (z + 84) / 54) < 1) { r = 0.56 + c; g = 0.5 + c; b = 0.4 + c; }
  }
  else if (map === 'twister') { r = mix(0.55, 0.28 + v * 0.05, grass); g = mix(0.54, 0.5 + v * 0.05, grass); b = mix(0.5, 0.3, grass); r = mix(r, 0.3 + v * 0.04, rock); g = mix(g, 0.3 + v * 0.04, rock); b = mix(b, 0.35 + v * 0.03, rock); }
  else { const yard = w.kegs.length && clamp((33 - Math.hypot(Math.abs(x) - 48, z)) / 6, 0, 1) || clamp((20 - Math.hypot(x, z)) / 5, 0, 1); r = mix(0.9, 0.44 + v * 0.06, grass); g = mix(0.78, 0.62 + v * 0.04, grass); b = mix(0.5, 0.22, grass); r = mix(r, 0.7, yard); g = mix(g, 0.6, yard); b = mix(b, 0.42, yard); r = mix(r, 0.5, rock); g = mix(g, 0.43, rock); b = mix(b, 0.35, rock); if (map === 'fort') { const bare = Math.max(clamp((y - 11 - v * 3) / 5, 0, 1), clamp((y - 5) / 4, 0, 1) * clamp((0.86 - up) / 0.1, 0, 1)), c = [0.03, -0.05, 0, -0.08][((Math.floor(y * 0.8 + x * 0.05 + v * 0.5) % 4) + 4) % 4] + v * 0.05 + clamp((y - 22) / 26, 0, 1) * 0.12; r = mix(r, 0.5 + c, bare); g = mix(g, 0.465 + c, bare); b = mix(b, 0.425 + c, bare); } }      // bare rock in layers, up in the mountains
  if (sandy && !s || w.sand && map === 'wreck' && !s) { const wet = d * (y < w.hold[k] + 0.05 || !w.stuff[k] ? 0.8 : 0.3); tone[0] = mix(r, 0.68, wet); tone[1] = mix(g, 0.58, wet); tone[2] = mix(b, 0.41, wet); if (w.stuff[k] && y < w.deck[k] - 0.5) { const low = 0.55 + 0.25 * clamp((w.sand[k] - y) * 0.5, 0, 1); tone[0] *= low; tone[1] *= low; tone[2] *= low; } return tone; }      // below the sand there is more of it
  const dug = s ? d * 0.6 : d; tone[0] = mix(r, s === 1 ? 0.35 : 0.4, dug); tone[1] = mix(g, s === 1 ? 0.33 : 0.28, dug); tone[2] = mix(b, s === 1 ? 0.32 : 0.17, dug); return tone;
}
/** What comes down from above: the camera does not go with it. */
const FALLS = new Set(['shell', 'ember']);
/** What is left of a shot that came apart: Scattershot's slivers, the ship's seven, the sparks of a Firework, what a Meteor throws. */
const piece = b => b.e.kind === 'sliver' || b.e.kind === 'shell' || b.e.kind === 'ember' || b.e.kind.startsWith('star');
export class View {
  constructor(canvas) {
    this.canvas = canvas; this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = T.PCFShadowMap; this.gl.shadowMap.autoUpdate = false; /* see #shade */ this.cast = true; this.shaded = ''; this.age = 0; this.sharp = Math.min(devicePixelRatio || 1, 2);
    this.scene = new T.Scene(); this.scene.fog = new T.Fog(0xbfd8ea, 130, 420); this.cam = new T.PerspectiveCamera(60, 1, 0.3, 900);
    this.time = 0; this.veil = 0; this.shake = 0; this.sights = false; this.zoom = 1; this.near = 0; this.magnify = 1; /* what the player pinched: above 1 nearer, below 1 further */ this.eye = V(0, 40, 80); this.look = V(0, 0, 0); this.mode = 'spin'; /* how far round it is then and how high up, and whether a finger holds it */ this.turned = 0; this.lift = 1; this.hand = false; this.focus = null; this.bits = []; this.cannons = new Map(); this.balls = []; this.slow = 0;
    this.scene.add(this.air = new T.HemisphereLight(0xdcecff, 0x6f7f52, 1.7));
    const sun = this.sun = new T.DirectionalLight(0xfff0d0, 2.6); sun.position.set(60, 85, 35); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 10, far: 230 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.5; this.scene.add(sun);
    this.#sky(); this.#sea(); this.molten = new Lava(this); this.#puffs(); this.#life(); this.weather('day'); this.fit(); addEventListener('resize', () => this.fit());
  }
  fit() { const w = innerWidth, h = this.high = this.canvas.clientHeight || innerHeight; this.gl.setPixelRatio(this.sharp); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.wide = w < h ? 72 : 55; this.cam.fov = this.wide * this.zoom; this.cam.updateProjectionMatrix(); }
  #sky() {
    this.skies = {}; this.sky = new T.Mesh(new T.SphereGeometry(700, 40, 24), new T.MeshBasicMaterial({ color: 0xffffff, side: T.BackSide, fog: false, depthWrite: false })); this.sky.renderOrder = 9; /* last of what is solid: then only what is open to the sky is painted */ this.scene.add(this.sky);
    const far = new T.MeshLambertMaterial({ color: 0x5d8fa8 });
    for (const [a, d, s] of [[0.6, 330, 34], [0.8, 350, 22], [2.7, 340, 30], [4.4, 320, 26], [4.6, 335, 40]]) { const m = new T.Mesh(new T.ConeGeometry(s * 1.7, s, 7, 2), far); m.position.set(Math.sin(a) * d, s * 0.3, Math.cos(a) * d); m.rotation.y = a * 9; (this.far ||= new T.Group()).add(m); } this.scene.add(this.far);
  }
  /** The sky of The Glitch: signs that run down a black dome in columns, dim and slow. The signs are made up, cut from squares. */
  #code() {
    const r = rng(77), signs = paint(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; for (let n = 0; n < 64; n++) { const x = n % 8 * 32, y = (n >> 3) * 32, on = (a, b, w = 1, h = 1) => g.fillRect(x + 6 + a * 4, y + 3 + b * 4, w * 4 - 0.5, h * 4 - 0.5); for (let q = 0; q < 3 + r() * 2; q++) { const a = Math.floor(r() * 4), b = Math.floor(r() * 6); if (r() < 0.55) on(a, b, 5 - a, 1); else on(a, b, 1, 6 - b); } if (r() < 0.5) on(Math.floor(r() * 5), Math.floor(r() * 6)); } }), t = new T.CanvasTexture(signs); t.wrapS = t.wrapT = T.RepeatWrapping;
    const m = this.code = new T.Mesh(new T.SphereGeometry(640, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { signs: { value: t }, time: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `precision highp float; varying vec3 p; uniform sampler2D signs; uniform float time;
        float h(vec2 a){ return fract(sin(dot(mod(a,311.),vec2(12.9898,78.233)))*43758.5453); }
        vec3 rain(vec2 u,float n,float s){
          vec2 c=floor(u), f=fract(u); float a=h(vec2(c.x,n)), run=c.y+floor(time*(s+a*s)*8.)/8.*3.+a*90., len=18.+a*22., tail=fract(run/len);
          float lit=pow(1.-tail,3.)*step(.35,h(vec2(c.x,n+5.))), head=step(1.-1.2/len,1.-tail); float q=floor(h(c+floor(time*(.3+h(c)*.5)+a*9.))*64.);
          float ink=texture2D(signs,(vec2(mod(q,8.),floor(q/8.))+vec2(f.x,f.y))/8.).r; return ink*(lit*vec3(.03,.42,.13)+head*lit*vec3(.18,.4,.25)); }
        void main(){ vec3 d=normalize(p); float a=atan(d.x,d.z)/6.28318, e=asin(clamp(d.y,-1.,1.))/1.5708; vec3 c=mix(vec3(.004,.045,.02),vec3(0.,.008,.003),smoothstep(0.,.45,e));
          float fade=smoothstep(.98,.7,e)*smoothstep(-.06,.05,e); c+=rain(vec2(a*250.,e*60.),1.,.32)*fade*.9; c+=rain(vec2(a*150.+.5,e*36.),2.,.2)*fade*.5; gl_FragColor=vec4(c,1.); }` }));
    m.renderOrder = 9; this.scene.add(m);
  }
  #paintSky(look) {
    const r = rng(12), c = paint(2048, 1024, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h * 0.52); [0, 0.55, 0.85, 1].forEach((f, i) => s.addColorStop(f, look.sky[i])); g.fillStyle = s; g.fillRect(0, 0, w, h);
      for (let n = 0; n < (look === LOOKS.storm ? 60 : 24); n++) {
        const cx = r() * w, cy = h * (0.2 + 0.25 * r()), size = 26 + r() * 50 * (1.2 - cy / h * 1.4), blobs = [];
        for (let i = 0; i < 16; i++) { const a = (r() - 0.5) * 2; blobs.push([cx + a * size * 2.6, cy - (1 - a * a) * size * (0.3 + r() * 0.8), size * (0.35 + 0.6 * (1 - a * a)) * (0.7 + r() * 0.5)]); }
        for (const [tint, dy, k] of [[look.cloud[0], 8, 1.04], [look.cloud[1], 2, 0.98], [look.cloud[2], -6, 0.86]]) { g.fillStyle = tint; for (const [x, y, q] of blobs) for (const o of [0, -w, w]) { g.beginPath(); g.ellipse(x + o, y + dy, q * k, q * k * 0.62, 0, 0, 7); g.fill(); } }
      }
    });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  weather(name) {
    if (!LOOKS[name]) name = 'day'; if (this.now === name) return; const coded = name === 'glitch'; if (coded && !this.code) this.#code(); if (this.code) this.code.visible = coded; this.sky.visible = !coded; this.far.visible = !coded && !GLOOM.has(name);      /* nothing but sea, as far as one can see */ this.water.material.uniforms.grid.value = coded ? 1 : 0; this.now = name; const k = LOOKS[name], u = this.water.material.uniforms; this.sky.material.map = this.skies[name] || (this.skies[name] = this.#paintSky(k)); this.sky.material.needsUpdate = true;
    this.scene.fog.color.set(k.haze); this.scene.fog.near = name === 'storm' ? 70 : 130; this.scene.fog.far = name === 'storm' ? 330 : 420; this.sun.color.set(k.sun); this.sun.intensity = k.bright; this.sun.position.set(...k.at); this.air.color.set(k.top); this.air.groundColor.set(k.low); this.air.intensity = k.all;
    u.near.value.set(...k.sea[0]); u.off.value.set(...k.sea[1]); u.haze.value.set(...k.sea[2]); this.#falls(); this.flash = 0; this.nextFlash = this.time + 4;
  }
  /** Rain in a storm; on the snowy map snow, in any weather, and more of it in a storm. */
  /** What is in the air: 'snow' (always on Frostfang Peak), 'sand' or nothing. */
  #air() { const w = this.w; if (!w) return ''; if (w.blizzard) this.dusty = sandstorm(w); return w.blizzard || this.veil > 0 ? this.dusty ? 'sand' : 'snow' : w.map === 'frost' ? 'snow' : ''; }
  #falls() { const air = this.aloft = this.#air(), sand = this.sandy = air === 'sand', snow = this.snowing = !!air; this.rain.visible = this.now === 'storm' || snow; this.rain.material.color.set(sand ? 0xf0cf96 : snow ? 0xffffff : 0xb9cbdc); this.rain.material.opacity = snow ? 0.9 : 0.45; }
  /** On a big map the shadows are drawn around what is on the screen, so they stay sharp; seen from afar, for all of it. The haze makes room in the same way. */
  #near() {
    const far = this.above || (this.mode === 'spin' && !this.run), q = this.big || 1, k = this.now === 'storm' ? [70, 330] : GLOOM.has(this.now) ? [55, 300] : [130, 420], h = far ? Math.max(1, q * 0.85) : 1; this.scene.fog.near = k[0] * h; this.scene.fog.far = k[1] * h; if (this.veil > 0) this.#veiled(); if (q <= 1) { if (this.sunned) { this.sunned = false; this.sun.target.position.set(0, 0, 0); this.sun.target.updateMatrixWorld(); } return; } this.sunned = true;
    const r = far ? 72 * q : 90, c = this.sun.shadow.camera, [x, y, z] = LOOKS[this.now].at; if (c.right !== r) { Object.assign(c, { left: -r, right: r, top: r, bottom: -r }); c.updateProjectionMatrix(); }
    const dx = this.look.x - this.eye.x, dz = this.look.z - this.eye.z, l = Math.hypot(dx, dz) || 1, snap = v => Math.round(v / 6) * 6, cx = far ? 0 : snap(this.eye.x + dx / l * 45), cz = far ? 0 : snap(this.eye.z + dz / l * 45); this.sun.target.position.set(cx, 0, cz); this.sun.target.updateMatrixWorld(); this.sun.position.set(cx + x * q, y * q, cz + z * q);
  }
  /** The blizzard: nothing but white beyond a few steps, and a little more to see inside the cave. */
  #veiled() {
    const v = this.veil, k = v * v * (3 - 2 * v), deep = this.w && this.w.inside(this.eye.x, this.eye.z, this.eye.y), f = this.scene.fog, near = deep ? 14 : 6, far = deep ? 58 : 46; f.near = mix(Math.min(f.near, 70), near, k); f.far = mix(f.far, far, Math.sqrt(k)); this.pale.opacity = k; this.water.material.uniforms.veil.value = k;
    f.color.set(LOOKS[this.now].haze).lerp(this.white, k);
  }
  #storm(dt) {
    const on = !!(this.w && this.w.blizzard), was = this.veil; if (!this.pale) { const c = this.white = new T.Color(0xc3ccd6), m = new T.Mesh(new T.SphereGeometry(650, 20, 12), this.pale = new T.MeshBasicMaterial({ color: 0xc3ccd6, side: T.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false })); m.renderOrder = -1; this.scene.add(this.shroud = m); this.water.material.uniforms.pale.value.set(c.r, c.g, c.b); }
    { const k = this.#air() === 'sand' ? 0xb98d55 : 0xc3ccd6; if (this.whiteIs !== k) { this.whiteIs = k; this.white.set(k); this.pale.color.set(k); this.water.material.uniforms.pale.value.set(this.white.r, this.white.g, this.white.b); } }
    this.veil = on ? Math.min(1, was + dt / 2.6) : Math.max(0, was - dt / 2.6); this.shroud.visible = this.veil > 0; this.shroud.position.copy(this.cam.position); if (was > 0 && !this.veil) { this.scene.fog.color.set(LOOKS[this.now].haze); this.water.material.uniforms.veil.value = 0; } if (this.aloft !== this.#air()) this.#falls(); this.#howl(dt);
  }
  #howl(dt) { if (this.veil > 0.5 && (this.gust = (this.gust || 0) - dt) < 0) { this.gust = 2.2 + Math.random() * 2.5; sound.howl(); } }
  /** What moves around the island: the ship that fires a Broadside, gulls, and the rain. */
  #life() {
    const wood = new T.MeshLambertMaterial({ color: 0x5b3519 }), trim = new T.MeshLambertMaterial({ color: 0xd9a22b }), sail = new T.MeshLambertMaterial({ color: 0xf3ead2, side: T.DoubleSide }), black = new T.MeshLambertMaterial({ color: 0x17171d, side: T.DoubleSide }), s = this.ship = new T.Group(), add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); s.add(m); return m; };
    const hull = add(new T.CylinderGeometry(2.7, 1.5, 3.4, 4, 1).rotateY(Math.PI / 4), wood, 0, 1, 0); hull.scale.set(1, 1, 3.4); add(new T.BoxGeometry(3.9, 0.35, 13.2), trim, 0, 2.7, 0); add(new T.BoxGeometry(3.7, 2.2, 3.4), wood, 0, 3.6, -4.9); add(new T.BoxGeometry(3.9, 0.3, 3.6), trim, 0, 4.8, -4.9);
    for (const [z, h] of [[3.4, 9], [-1, 11], [-5, 8]]) { add(new T.CylinderGeometry(0.16, 0.24, h, 7), wood, 0, 2.6 + h / 2, z); for (const [f, w] of [[0.38, 5.4], [0.74, 3.8]]) { const g = new T.PlaneGeometry(w, h * 0.33, 8, 3), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, 0.9 * Math.cos(a.getX(i) / w * 3) * (1 - 0.5 * Math.abs(a.getY(i) / h))); g.computeVertexNormals(); add(g, sail, 0, 2.6 + h * f, z + 0.1).rotation.y = 0.75; } }
    add(new T.PlaneGeometry(1.9, 1.1), black, 0, 14.2, -2).rotation.y = Math.PI / 2; for (const side of [-1, 1]) for (let i = 0; i < 4; i++) add(new T.CylinderGeometry(0.22, 0.22, 1, 8).rotateZ(Math.PI / 2), black, side * 2, 1.9, i * 2 - 3); s.scale.setScalar(1.25); this.scene.add(s);
    const white = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }); this.gulls = Array.from({ length: 7 }, (_, i) => { const g = new T.Group(), wings = [-1, 1].map(k => { const p = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(1.1, 0.34).rotateX(-Math.PI / 2), white); m.position.x = k * 0.55; p.add(m); g.add(p); return p; }); g.add(new T.Mesh(new T.ConeGeometry(0.13, 0.9, 5).rotateX(Math.PI / 2), white)); this.scene.add(g); return { g, wings, a: i * 0.9, r: 22 + i * 7, h: 20 + (i * 5) % 11, v: 0.1 + (i % 3) * 0.03 }; });
    this.dotted = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), 220); this.dotted.frustumCulled = false; this.dotted.visible = false; this.scene.add(this.dotted);
    this.faint = new T.InstancedMesh(this.dotted.geometry, new T.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.22, depthWrite: false }), 110); this.faint.frustumCulled = false; this.faint.visible = false; this.scene.add(this.faint);
    const f = this.pole = new T.Group(), cloth = new T.Mesh(new T.PlaneGeometry(2, 1.2), new T.MeshBasicMaterial({ color: 0xffd23e, side: T.DoubleSide })), ring = new T.Mesh(new T.TorusGeometry(1.3, 0.14, 6, 28).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd23e })), stick = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 5, 6), black); stick.position.y = 2.5; cloth.position.set(1, 4.3, 0); ring.position.y = 0.3; f.add(stick, cloth, ring); f.visible = false; this.scene.add(f);
    this.wisps = new T.InstancedMesh(new T.BoxGeometry(0.035, 0.035, 1.4), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, fog: false, depthWrite: false }), 46); this.wisps.frustumCulled = false; this.wisps.visible = false; this.scene.add(this.wisps); { const r = rng(5); this.airs = Array.from({ length: 46 }, () => [r() * 50, 1.2 + r() * 7, r() * 50]); }
    this.rain = new T.InstancedMesh(new T.BoxGeometry(0.025, 1.1, 0.025), new T.MeshBasicMaterial({ color: 0xb9cbdc, transparent: true, opacity: 0.45, fog: false }), 420); this.rain.frustumCulled = false; this.rain.visible = false; this.scene.add(this.rain); const r = rng(8); this.drops = Array.from({ length: 420 }, () => [(r() - 0.5) * 44, r() * 24, (r() - 0.5) * 44]); this.tmp = new T.Object3D();
  }
  /** Where the wind blows on the screen: 0 is away from you, a quarter turn is to the right. Turns as the camera does. */
  windTurn() { const m = this.cam.matrixWorld.elements, { x, z } = this.windHere(), l = Math.hypot(m[0], m[2]) || 1, rx = m[0] / l, rz = m[2] / l; return Math.atan2(x * rx + z * rz, x * rz - z * rx); }
  /** The wind where the cannon stands whose turn it is, or else where the camera is. */
  windHere() { const c = (this.focus && this.cannons.get(this.focus)) || this.eye; return this.w.windAt(c.x, c.z); }
  /** The wind in the world: streaks that blow past. */
  #wind(dt) {
    const w = this.w && this.w.players.length ? gentle(this.w.windAt(this.eye.x, this.eye.z)) : { x: 0, z: 0 }, force = Math.hypot(w.x, w.z), yaw = Math.atan2(w.x, w.z);
    this.wisps.visible = force > 0.3 && !(this.w.den && this.w.inside(this.eye.x, this.eye.z, this.eye.y)); if (!this.wisps.visible) return; const o = this.tmp, e = this.eye; o.rotation.set(0, yaw, 0); const wrap = v => ((v % 50) + 50) % 50 - 25, slow = 2 + force * 2.2;
    this.airs.forEach((p, i) => { p[0] += w.x / force * slow * dt; p[2] += w.z / force * slow * dt; const x = wrap(p[0] - e.x), z = wrap(p[2] - e.z), y = Math.max(this.w.at(e.x + x, e.z + z, 99), 0) + p[1], near = Math.hypot(x, z); o.position.set(e.x + x, y + Math.sin(this.time + i) * 0.2, e.z + z); o.scale.set(1, 1, near < 6 || near > 24 ? 0 : 0.6 + force * 0.35); o.updateMatrix(); this.wisps.setMatrixAt(i, o.matrix); }); this.wisps.instanceMatrix.needsUpdate = true;
  }
  #alive(dt) {
    const f = this.flagged; this.pole.visible = !!f && !this.run && this.mode === 'aim'; if (this.pole.visible) { this.pole.position.set(f.x, Math.max(this.w.at(f.x, f.z, f.y), this.w.liquid(f.x, f.z) || 0), f.z); const a = this.w.windAt(f.x, f.z); this.pole.rotation.y = Math.atan2(-a.z, a.x); }
    this.#wind(dt);
    const a = this.time * 0.035, R = 92 * (this.big || 1), s = this.ship; s.position.set(Math.sin(a) * R, Math.sin(this.time * 0.9) * 0.25 - 0.2, Math.cos(a) * R); s.rotation.set(Math.sin(this.time * 0.7) * 0.03, a + Math.PI / 2, Math.sin(this.time * 0.8) * 0.05);
    for (const b of this.gulls) { const q = b.a + this.time * b.v; b.g.visible = this.now !== 'storm' && this.now !== 'glitch'; b.g.position.set(Math.sin(q) * b.r, b.h + Math.sin(this.time + b.a) * 1.5, Math.cos(q) * b.r); b.g.rotation.y = q + Math.PI / 2; const f = Math.sin(this.time * 7 + b.a * 5) * 0.5 * (Math.sin(this.time * 0.6 + b.a) > -0.2 ? 1 : 0.1); b.wings[0].rotation.z = -f; b.wings[1].rotation.z = f; }
    if (this.now === 'storm' || this.snowing) {
      const o = this.tmp, e = this.eye, w = this.w ? gentle(this.w.windAt(e.x, e.z)) : { x: 0, z: 0 }; o.rotation.set(w.z * 0.05, 0, -w.x * 0.05); if (this.snowing) { const covered = this.w.inside(e.x, e.z, e.y), mad = this.veil > 0.3 || this.sandy, heavy = mad || this.now === 'storm'; o.rotation.set(0, 0, 0); this.drops.forEach((d, i) => { d[1] -= (mad ? 9 : heavy ? 5 : 2.4) * dt; if (mad) { d[0] += 26 * dt; d[2] += 9 * dt; } d[0] += (w.x * 0.5 + Math.sin(this.time + i) * 0.4) * dt; d[2] += w.z * 0.5 * dt; if (d[1] < -8) d[1] += 24; for (const q of [0, 2]) if (Math.abs(d[q]) > 22) d[q] -= Math.sign(d[q]) * 44; o.position.set(e.x + d[0], e.y + d[1], e.z + d[2]); const near = covered || Math.hypot(d[0], d[2]) < 5 || (!heavy && i % 2); o.scale.set(near ? 0 : 6.5, near ? 0 : 0.15, near ? 0 : 6.5); o.updateMatrix(); this.rain.setMatrixAt(i, o.matrix); }); } else this.drops.forEach((d, i) => { d[1] -= 30 * dt; if (d[1] < -8) d[1] += 24; o.position.set(e.x + d[0], e.y + d[1], e.z + d[2]); o.scale.setScalar(Math.hypot(d[0], d[2]) < 8 ? 0 : 1); o.updateMatrix(); this.rain.setMatrixAt(i, o.matrix); }); this.rain.instanceMatrix.needsUpdate = true;
    }
    if (this.now === 'storm') {
      if (this.time > this.nextFlash) { this.nextFlash = this.time + 7 + Math.random() * 12; this.flash = 1; if (this.w && this.w.players.length) sound.thunder(); } this.flash = Math.max(0, this.flash - dt * 2.2); this.air.intensity = LOOKS.storm.all + this.flash * 2.4; this.sky.material.color.setScalar(1 + this.flash * 0.9);
    } else this.sky.material.color.setScalar(1);
  }
  #sea() {
    this.deep = new T.DataTexture(new Float32Array(N * N), N, N, T.RedFormat, T.FloatType); this.deep.minFilter = this.deep.magFilter = T.NearestFilter;
    this.water = new T.Mesh(new T.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { cells: { value: N }, half_: { value: HALF }, time: { value: 0 }, deep: { value: this.deep }, eye: { value: V(0, 0, 0) }, near: { value: V(0, 0, 0) }, off: { value: V(0, 0, 0) }, haze: { value: V(0, 0, 0) }, veil: { value: 0 }, grid: { value: 0 }, open: { value: null }, near0: { value: V(...LOOKS.day.sea[0]) }, off0: { value: V(...LOOKS.day.sea[1]) }, floor_: { value: -BED }, pale: { value: V(0.75, 0.8, 0.85) }, rings: { value: this.rings = Array.from({ length: 4 }, () => V(0, 0, -99)) } },
      vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      // The depth is mixed by hand between four spots: phones do not all smooth this kind of picture themselves.
      fragmentShader: `precision highp float; varying vec3 p; uniform float time; uniform sampler2D deep; uniform sampler2D open; uniform vec3 eye,near,off,haze,pale,near0,off0; uniform float veil,grid; uniform float floor_; uniform float cells,half_; uniform vec3 rings[4];
        float h(vec2 a){ return fract(sin(dot(mod(a,289.),vec2(12.9898,78.233)))*43758.5453); }
        float n(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
        float g(vec2 i){ return texture2D(deep,(i+.5)/cells).r; }
        float q(vec2 i){ return texture2D(open,(i+.5)/cells).r; }
        void main(){
          vec2 u=(p.xz+half_)/${CELL.toFixed(4)}; float d=floor_, sea=1.;
          if(u.x>0.&&u.y>0.&&u.x<cells-1.&&u.y<cells-1.){ vec2 i=floor(u),f=fract(u); d=-mix(mix(g(i),g(i+vec2(1,0)),f.x),mix(g(i+vec2(0,1)),g(i+1.),f.x),f.y); if(grid>0.) sea=mix(mix(q(i),q(i+vec2(1,0)),f.x),mix(q(i+vec2(0,1)),q(i+1.),f.x),f.y); }
          float far=length(p-eye), calm=exp(-far*.012), w=n(p.xz*.35+time*vec2(.5,.3))+.5*n(p.xz*.9-time*vec2(.4,.6));
          vec3 c=mix(mix(near0,near,sea),mix(off0,off,sea),smoothstep(0.,3.4,d+(w-.75)*.8)); c+=(w-.75)*.14*calm;
          c+=smoothstep(.80,.92,n(p.xz*1.3+time*vec2(.7,-.4))*n(p.xz*.7-time*.35)*1.5)*.5*calm;
          float edge=d+.22*sin(time*1.1+p.x*.25+p.z*.2)+(n(p.xz*1.1+time*.3)-.5)*.5; c=mix(c,vec3(1.),smoothstep(.55,.2,edge)*.85);
          // Rings that run out from where something hit the water: the middle, and the time it happened.
          for(int i=0;i<4;i++){ float a=time-rings[i].z, q=length(p.xz-rings[i].xy); if(a>0.&&a<4.) c+=(1.-a*.25)*(1.-smoothstep(0.,2.2,abs(q-a*7.)))*(.3+.15*sin(q*3.-a*16.)); }
          if(grid>0.){ vec2 q=abs(fract(p.xz/8.+.5)-.5)*8.; float t=.05+far*.0022; c=mix(c,mix(c*vec3(.55,1.,.7),vec3(.05,.6,.24),smoothstep(t*2.,t,min(q.x,q.y))*.55*exp(-far*.008)),sea); }
          c=mix(c,haze,1.-exp(-far*.0035)); c=mix(c,pale,veil*smoothstep(6.,46.,far)); gl_FragColor=vec4(c,max(mix(.6,.9,smoothstep(0.,2.6,d)),veil*smoothstep(6.,46.,far)));
        }` }));
    this.water.renderOrder = 1; this.scene.add(this.water);
  }
  /** Everything that has to be as big as the map: the bottom of the sea around it, the depth of the water, and how far the sun's shadows go. */
  #span(w) {
    const { N, SIZE, HALF } = w; this.big = SIZE / 128; const u = this.water.material.uniforms, sun = this.sun;
    sun.position.set(...LOOKS[this.now].at).multiplyScalar(this.big); const r = 72 * this.big; if (sun.shadow.camera.right !== r) { Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 10, far: 230 * this.big }); sun.shadow.camera.updateProjectionMatrix(); }
    if (this.spanned === N) return; this.spanned = N; if (this.bed) { this.scene.remove(this.bed); this.bed.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
    this.deep.dispose(); this.deep = new T.DataTexture(new Float32Array(N * N), N, N, T.RedFormat, T.FloatType); this.deep.minFilter = this.deep.magFilter = T.NearestFilter; u.deep.value = this.deep; u.cells.value = N; u.half_.value = HALF;
    const far = 700, mid = (far + HALF) / 2, long = far - HALF, sand = this.bottom ||= new T.MeshLambertMaterial({ color: 0xedc778 }); this.bed = new T.Group(); this.scene.add(this.bed);
    for (const [x, z, wide, d] of [[0, mid, far * 2, long], [0, -mid, far * 2, long], [mid, 0, long, SIZE], [-mid, 0, long, SIZE]]) { const m = new T.Mesh(new T.PlaneGeometry(wide, d).rotateX(-Math.PI / 2), sand); m.position.set(x, BED, z); this.bed.add(m); }
  }
  /** A wave runs out from here. */
  ripple(x, z) { this.rings[this.ringNext = ((this.ringNext || 0) + 1) % 4].set(x, z, this.time); }
  #puffs() {
    const dot = (stops) => new T.CanvasTexture(paint(64, 64, g => { const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([a, c]) => s.addColorStop(a, c)); g.fillStyle = s; g.fillRect(0, 0, 64, 64); }));
    this.shots = new Shots(this); this.looks = { soft: dot([[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]), hard: dot([[0, '#fff'], [0.8, '#fff'], [0.9, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]) };
    this.pool = Array.from({ length: 260 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: this.looks.soft, transparent: true, depthWrite: false })); s.visible = false; s.renderOrder = 3; this.scene.add(s); return s; });
  }
  bit(x, y, z, o) { const s = this.pool.find(s => !s.visible); if (!s) return; s.visible = true; s.position.set(x, y, z); s.material.map = this.looks[o.look || 'soft']; s.material.color.set(o.c); s.material.opacity = 1; s.scale.setScalar(o.a); this.bits.push({ s, vx: 0, vy: 0, vz: 0, g: 0, b: o.a, age: 0, life: 1, c: o.c, c2: o.c, ...o }); }

  // ------------------------------------------------ a match
  /** Shows [w], this device's own copy of the match. */
  open(w) { this.flagged = this.chips = this.flying = null; this.owed = false; this.roofsWas = -1; this.dotted.visible = this.faint.visible = false;
    if (this.stage) { this.scene.remove(this.stage); free(this.stage, new Set(Object.values(this.looks))); } this.stage = new T.Group(); this.scene.add(this.stage); this.w = w; this.slides = null; this.stones = new Stones(w, this.stage); this.teams = sides(w.players); this.cannons.clear(); this.balls = []; this.run = null; this.focus = null;
    const { N, SIZE } = w, geo = this.geo = new T.BufferGeometry(), at = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2); for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { at[k * 3] = i * CELL - SIZE / 2; at[k * 3 + 2] = j * CELL - SIZE / 2; uv[k * 2] = i / (N - 1); uv[k * 2 + 1] = 1 - j / (N - 1); }
    for (const [name, a, n] of [['position', at, 3], ['normal', new Float32Array(N * N * 3), 3], ['color', new Float32Array(N * N * 3), 3], ['uv', uv, 2]]) geo.setAttribute(name, new T.BufferAttribute(a, n));
    const grain = new T.CanvasTexture(paint(128, 128, g => { const r = rng(4); g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { const v = 200 + r() * 55 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1 + r() * 5); } })); grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(26 * SIZE / 128, 26 * SIZE / 128); grain.colorSpace = T.SRGBColorSpace;
    // In square pieces that share the same points, so what is out of sight is not drawn: the biggest map has 350,000 triangles.
    const skinOf = new T.MeshLambertMaterial({ vertexColors: true, map: grain }), both = this.both = new T.MeshLambertMaterial({ vertexColors: true, map: grain, side: T.DoubleSide }), PART = 60; this.land = new T.Group(); this.stage.add(this.land);
    for (let z = 0; z < N - 1; z += PART) for (let x = 0; x < N - 1; x += PART) {
      const w1 = Math.min(PART, N - 1 - x), h1 = Math.min(PART, N - 1 - z), list = new Uint32Array(w1 * h1 * 6); let q = 0; for (let j = z; j < z + h1; j++) for (let i = x; i < x + w1; i++) { const a = j * N + i, b = a + N; list[q++] = a; list[q++] = b; list[q++] = a + 1; list[q++] = b; list[q++] = b + 1; list[q++] = a + 1; }
      const g = new T.BufferGeometry(); for (const name of ['position', 'normal', 'color', 'uv']) g.setAttribute(name, geo.attributes[name]); g.setIndex(new T.BufferAttribute(list, 1)); g.boundingSphere = { center: V((x + w1 / 2) * CELL - SIZE / 2, 18, (z + h1 / 2) * CELL - SIZE / 2), radius: Math.hypot(PART * CELL * 0.71, 55) }; const m = new T.Mesh(g, skinOf); m.receiveShadow = m.castShadow = true; m.part = [x, z, w1, h1]; this.land.add(m);
    }
    for (const p of w.players) this.#clear(p.x, p.z); this.#palms(); this.weather(lookOf(w)); this.#falls(); this.#span(w); this.bottom.color.set(w.map === 'frost' ? 0x8fa3b5 : w.map === 'wreck' ? 0x77746a : 0xedc778); this.lid = null; for (const p of w.players) this.#cannon(p); this.chests = []; this.stage.position.y = 0; this.swell = 0; this.veil = w.blizzard ? 1 : 0; this.#extras(); this.molten.open(w); this.ground(); this.setChests();
  }
  /** The Glitch: which water is the sea or joined to it. That has the grid on it, all other water looks like water. When the ground between them breaks, the grid runs in from there. */
  #ocean() {
    const { N, h } = this.w, was = this.mere, goal = new Uint8Array(N * N), dry = new Uint8Array(N * N), todo = new Int32Array(N * N), near = [1, -1, N, -N]; let end = 0;
    const add = (k, d) => { if (goal[k] || d > 2) return; goal[k] = 255; dry[k] = d; todo[end++] = k; }; for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (h[k] < 0) add(k, 0);
    const on = (k, i, f) => { if (i) f(k - 1); if (i < N - 1) f(k + 1); if (k >= N) f(k - N); if (k < N * N - N) f(k + N); };
    for (let n = 0; n < end; n++) { const k = todo[n], d = dry[k]; on(k, k % N, m => { if (h[m] < 0) { if (!d) { if (goal[m] && dry[m]) dry[m] = 0; else add(m, 0); } } else add(m, d + 1); }); }      // and two steps onto the shore, for a clean edge
    if (!was || was.w !== this.w) { const t = this.water.material.uniforms.open; if (t.value) t.value.dispose(); t.value = new T.DataTexture(goal.slice(), N, N, T.RedFormat, T.UnsignedByteType); t.value.unpackAlignment = 1; t.value.minFilter = t.value.magFilter = T.NearestFilter; t.value.needsUpdate = true; this.mere = { w: this.w, goal, pic: t.value, live: [] }; return; }
    const old = was.goal, when = new Map(); end = 0; for (let k = 0; k < goal.length; k++) { if (old[k] && !goal[k]) when.set(k, 0); else if (goal[k] && !old[k]) on(k, k % N, m => { if (old[m] && goal[m] && !when.has(k)) { when.set(k, 0); todo[end++] = k; } }); }
    for (let n = 0; n < end; n++) { const k = todo[n], at = when.get(k) + CELL / 14; on(k, k % N, m => { if (goal[m] && !old[m] && !when.has(m)) { when.set(m, at); todo[end++] = m; } }); } was.goal = goal; for (let k = 0; k < goal.length; k++) if (goal[k] && !old[k] && !when.has(k)) when.set(k, 0);
    if (when.size) { const busy = new Map(was.live); for (const [k, s] of when) busy.set(k, this.time + 0.4 + s); was.live = [...busy]; }
  }
  /** The grid on its way over the water. */
  #seep(dt) {
    const m = this.mere, a = m.pic.image.data, by = Math.max(1, Math.round(dt * 320)); m.live = m.live.filter(([k, at]) => { if (this.time < at) return true; const to = m.goal[k]; a[k] = a[k] < to ? Math.min(to, a[k] + by) : Math.max(to, a[k] - by); return a[k] !== to; }); m.pic.needsUpdate = true;
  }

  /** What only some maps have: powder barrels, the twister. */
  #extras() {
    const w = this.w; this.kegs = null; this.funnel = null; this.built = w.deck ? new Built(w, this.stage) : null;
    if (w.kegs.length) { const wood = new T.MeshLambertMaterial({ color: 0x8c2f22 }), band = new T.MeshLambertMaterial({ color: 0x25242b }), one = geo => { const m = new T.InstancedMesh(geo, geo.band ? band : wood, w.kegs.length); m.castShadow = true; m.frustumCulled = false; this.stage.add(m); return m; }, rings = new T.CylinderGeometry(0.8, 0.8, 0.22, 12); rings.band = true; const low = new T.CylinderGeometry(0.8, 0.8, 0.22, 12).translate(0, -0.95, 0); low.band = true; this.kegs = [one(new T.LatheGeometry([[0, 0], [0.62, 0], [0.82, 0.85], [0.62, 1.7], [0, 1.7]].map(([x, y]) => new T.Vector2(x, y)), 12).translate(0, -0.85, 0)), one(rings.translate(0, 0.45, 0)), one(low.translate(0, 0.5, 0))]; }
    if (w.twist) this.#twister(w.twist); this.war = w.props ? new War(w, this) : null;
  }
  /** The twister: rings of torn cloud one on top of the other, each a little to the side and turning at its own speed, spray at the foot, and things it has picked up. */
  #twister({ x: X, z: Z, r, top, off }) {
    const g = this.funnel = new T.Group(); g.position.set(X, 0, Z); g.fade = off ? 0 : 1; g.parts = []; const cloud = seed => { const t = new T.CanvasTexture(paint(256, 64, (c, W, H) => { const q = rng(seed); for (let i = 0; i < 90; i++) { const x = q() * W, y = q() * H, l = 30 + q() * 90, a = 0.1 + q() * 0.3; for (const o of [0, -W, W]) { const s = c.createLinearGradient(x + o, 0, x + o + l, 0), v = 205 + q() * 50 | 0; s.addColorStop(0, `rgba(${v},${v},${v},0)`); s.addColorStop(0.5, `rgba(${v},${v},${v},${a})`); s.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = s; c.fillRect(x + o, y, l, 2 + q() * 7); } } })); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t; }, skins = [cloud(3), cloud(8)], n = 13, tall = top / n;
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n; i++) { const y = i * tall, wide = h => (r + h * 0.16) * (layer ? 0.72 : 0.95) * (1 + 0.45 * Math.max(0, h / top - 0.7)), m = new T.Mesh(new T.CylinderGeometry(wide(y + tall * 1.15), wide(y), tall * 1.15, 28, 1, true), new T.MeshBasicMaterial({ map: skins[layer], color: layer ? 0x6d7686 : 0xa4adba, transparent: true, opacity: layer ? 0.95 : 0.8, side: T.DoubleSide, depthWrite: false })); m.position.y = y + tall / 2; m.renderOrder = 1; g.add(m); g.parts.push({ m, i, turn: (layer ? 5.2 : 3.6) * (1.25 - i / n * 0.6) }); }
    const junk = g.junk = new T.InstancedMesh(new T.BoxGeometry(0.35, 0.2, 1.6), new T.MeshLambertMaterial({ color: 0x6b4526 }), 46); junk.frustumCulled = false; g.add(junk); const q = rng(6); g.bits = Array.from({ length: 46 }, () => [q() * 6.283, 1 + q() * top * 0.8, 0.9 + q() * 0.7, q() * 9]); this.stage.add(g);
  }
  #whirl(dt) {
    const g = this.funnel, t = this.time, to = this.w.twist.off ? 0 : 1; g.fade += Math.max(-dt / 2.6, Math.min(dt / 2.6, to - g.fade)); g.visible = g.fade > 0.01; if (!g.visible) return; const thin = 0.35 + 0.65 * g.fade; g.scale.set(thin, 1, thin);      // it dies down and comes back bit by bit
    const lean = i => [Math.sin(t * 0.7 + i * 0.35) * i * 0.16, Math.cos(t * 0.53 + i * 0.3) * i * 0.16]; for (const p of g.parts) { const [x, z] = lean(p.i); p.m.position.x = x; p.m.position.z = z; p.m.rotation.y -= p.turn * dt; p.m.material.opacity = g.fade * (p.m.material.color.r < 0.3 ? 0.95 : 0.8); }
    const o = this.tmp, { x: X, z: Z, r, top } = this.w.twist; g.bits.forEach((b, i) => { b[0] += dt * 3.4 / b[2]; b[1] += dt * 2.2; if (b[1] > top * 0.85) b[1] = 1; const R = (r + b[1] * 0.16) * b[2] * 1.05, [x, z] = lean(b[1] / top * 13); o.position.set(Math.cos(b[0]) * R + x, b[1], Math.sin(b[0]) * R + z); o.rotation.set(t * 2 + b[3], b[0], t * 1.7 + b[3]); o.scale.setScalar((0.6 + b[2] * 0.6) * g.fade); o.updateMatrix(); g.junk.setMatrixAt(i, o.matrix); }); g.junk.instanceMatrix.needsUpdate = true;
    if ((this.spray = (this.spray || 0) - dt) < 0) { this.spray = 0.09; const a = Math.random() * 6.283, R = r * (0.8 + Math.random() * 0.5); if (g.fade > 0.6) this.bit(X + Math.cos(a) * R, 0.3, Z + Math.sin(a) * R, { c: '#eaf6ff', a: 1.6, b: 5, life: 1.3, vx: -Math.sin(a) * 9, vy: 2, vz: Math.cos(a) * 9 }); }
  }
  setKegs() { const o = new T.Object3D(), w = this.w; if (!this.kegs) return; w.kegs.forEach((k, i) => { const y = w.at(k.x, k.z); o.position.set(k.x, y + 0.85, k.z); o.rotation.y = i * 2.1; o.scale.setScalar(k.up && y > -0.5 ? 1 : 0); o.updateMatrix(); for (const m of this.kegs) m.setMatrixAt(i, o.matrix); }); for (const m of this.kegs) m.instanceMatrix.needsUpdate = true; }

  /** What had nothing left to stand on comes down: splinters, or rock and snow. */
  #crash(fell) { sound.rumble(); this.#dust(fell, Math.min(60, fell.length * 2)); this.#spill(fell, Math.min(24, fell.length)); }
  #dust(fell, n) { for (let i = 0; i < n; i++) { const f = fell[Math.random() * fell.length | 0], k = i % 3; this.bit(f.x + Math.random() - 0.5, f.y - Math.random() * 0.6, f.z + Math.random() - 0.5, { c: f.wood ? ['#8a6240', '#5f4029', '#b58a5c'][k] : (f.stone || this.w.map === 'frost' ? ['#8b97a5', '#eef6ff', '#6d7884'] : ['#7a5334', '#b99a72', '#5c3d25'])[k], look: k ? 'hard' : 'soft', a: 0.35 + Math.random() * 0.5, b: k ? 0.3 : 1.8, life: 1.2, g: 14, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 2, vz: (Math.random() - 0.5) * 4 }); } }
  /** The color of the land at spot k, at height y, up: how level it is there; inn: in the cave; d: how much it is dug up. */
  #tone(own, k, i, j, y, up, inn, d) {
    const w = this.w, v = ((i * 7919 + j * 104729) % 13) / 13, grass = clamp((y - 1 - v * 0.5) / 0.7, 0, 1), rock = clamp((0.8 - up) / 0.12, 0, 1), high = clamp((y - 6) / 8, 0, 1);
      let r = mix(0.93, mix(0.30, 0.52, high) + v * 0.05, grass), g = mix(0.78, mix(0.62, 0.66, high) + v * 0.05, grass), b = mix(0.47, mix(0.14, 0.2, high), grass);
      if (own.desert && !inn) {      // sand, darker up the dunes, green only by the water, and red rock in layers
        const x = i * CELL - w.HALF - own.x, z = j * CELL - w.HALF - own.z, green = clamp((26 - Math.sqrt(x * x + z * z) + v * 3) / 5, 0, 1) * clamp((y - 0.5) / 0.4, 0, 1), dune = clamp((y - 1.5) / 6, 0, 1), mesa = clamp((y - 9.5) / 2, 0, 1), layer = [0.06, -0.05, 0.02, -0.09][((Math.floor(y * 1.15 + v * 0.35) % 4) + 4) % 4], steep = clamp((0.74 - up) / 0.12, 0, 1);
        r = mix(mix(0.95, 0.93, dune), 0.84, mesa); g = mix(mix(0.81, 0.69, dune) + v * 0.02, 0.58, mesa); b = mix(mix(0.52, 0.38, dune), 0.38, mesa); r = mix(r, 0.36 + v * 0.05, green); g = mix(g, 0.62, green); b = mix(b, 0.2, green);
        r = mix(r, 0.74 + layer, steep); g = mix(g, 0.43 + layer, steep); b = mix(b, 0.28 + layer * 0.7, steep); r = mix(r, 0.66, d); g = mix(g, 0.44, d); b = mix(b, 0.25, d);
      } else if (own.frost || inn) {      // snow, bluer in the low places, grey rock where it is too steep for snow, shingle by the sea, and ice
        [r, g, b] = inn ? cave(y, v, d) : snowy(y, up, v, d);
        if (w.ice[k] && !inn) { const x = i * CELL, z = j * CELL, crack = Math.min(Math.abs(Math.sin(x * 0.31 + Math.sin(z * 0.23) * 1.7)), Math.abs(Math.sin(z * 0.27 + Math.sin(x * 0.19 + 2) * 2))) < 0.07, hole = clamp((0.6 - y) / 0.5, 0, 1); r = mix(crack ? 0.9 : 0.55 + v * 0.05, 0.25, hole); g = mix(crack ? 0.97 : 0.82 + v * 0.03, 0.55, hole); b = mix(crack ? 1 : 0.94, 0.75, hole); }
      } else if (own.odd) { [r, g, b] = strange(w, own.map, k, i * CELL - w.HALF - own.x, j * CELL - w.HALF - own.z, y + w.sunk, up, v, d); } else { r = mix(r, 0.50 + v * 0.05, rock); g = mix(g, 0.42 + v * 0.04, rock); b = mix(b, 0.34, rock); r = mix(r, 0.42, d); g = mix(g, 0.27, d); b = mix(b, 0.15, d); } if (w.ash[k]) { const a = Math.min(1, w.ash[k]); r = mix(r, 0.2 + v * 0.07, a); g = mix(g, 0.17 + v * 0.05, a); b = mix(b, 0.18 + v * 0.05, a); }
    if (w.brick && w.brick[k] && !(w.ash[k] > 0.5)) { const c = ((i + j) % 2 ? 0.05 : 0) + v * 0.09; r = mix(0.56 + c, 0.42, d * 0.7); g = mix(0.53 + c, 0.33, d * 0.7); b = mix(0.48 + c, 0.24, d * 0.7); }      // a Great Wall
    paint3[0] = r; paint3[1] = g; paint3[2] = b; return paint3;
  }
  /** The ground as it is now. e: only what this change to it touched. */
  ground(e) {
    const part = e && e.r && !this.rise && this.w.N > 161; this.rise = null;
    const w = this.w, { N, parts, from } = w, kind = (parts || [{ map: w.map, x: 0, z: 0 }]).map(p => ({ ...p, desert: p.map === 'desert', frost: p.map === 'frost', odd: ODD.has(p.map) })), pos = this.geo.attributes.position, nor = this.geo.attributes.normal, col = this.geo.attributes.color, h = w.h;
    const lo = v => part ? Math.max(0, Math.floor((v - e.r + w.HALF) / CELL) - 4) : 0, hi = v => part ? Math.min(N, Math.ceil((v + e.r + w.HALF) / CELL) + 5) : N, j0 = lo(part && e.z), j1 = hi(part && e.z), i0 = lo(part && e.x), i1 = hi(part && e.x);
    const roof = w.roof, seen = w.deck ? this.built.under(h) : null;      /* under a whole ship: the sea floor, as the ship itself is made of boards */
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const k = j * N + i, y = seen ? seen(k) : h[k]; pos.array[k * 3 + 1] = y;
      const inn = roof && roof[k] === 1, tall = roof && !roof[k] ? n => roof[n] && y > w.under[n] - 1 ? w.over[n] : h[n] : seen || (n => h[n]); const nx = tall(i ? k - 1 : k) - tall(i < N - 1 ? k + 1 : k), nz = tall(j ? k - N : k) - tall(j < N - 1 ? k + N : k), l = 1 / Math.sqrt(nx * nx + nz * nz + 4 * CELL * CELL), up = 2 * CELL * l; nor.array[k * 3] = nx * l; nor.array[k * 3 + 1] = up; nor.array[k * 3 + 2] = nz * l;
      const d = w.dirt[k], own = kind[parts ? from[k] : 0];
      let [r, g, b] = this.#tone(own, k, i, j, y, up, inn, d);
      if (w.mask) { const line = i % 5 === 0 || j % 5 === 0 ? 1 : 0, lit = 0.06 + clamp(y / 22, 0, 0.3); r = mix(0.03, 0.12, line); g = mix(lit + 0.08, 0.75, line); b = mix(0.06, 0.3, line); }      // what a guest sees of it in the room
      if (parts) {      // The Glitch: the seams between the pieces glow
        const n = from[k], seam = !inn && i && j && i < N - 1 && j < N - 1 && (from[k + 1] !== n || from[k + N] !== n), f = seam ? 0.75 : 0; r = mix(r * 0.9, 0.12, f); g = mix(g * 0.95, 1, f); b = mix(b * 0.9, 0.32, f);
      }
      col.array[k * 3] = r * r; col.array[k * 3 + 1] = g * g; col.array[k * 3 + 2] = b * b;
    }
    this.#reach(i0, i1, j0, j1); this.cast = true; const frame = this.gl.info.render.frame; if (!part) this.whole = frame; for (const a of [pos, nor, col]) { if (!part) a.clearUpdateRanges(); else if (this.whole !== frame) a.addUpdateRange(j0 * N * 3, (j1 - j0) * N * 3); a.needsUpdate = true; } if (this.cutting) this.owed = true; else this.rest(); const near = this.cutting && this.#roofed(e);
    if (this.built) { if (!this.cutting) this.built.set(e); else { const q = this.chips ||= { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; q.x0 = Math.min(q.x0, e.x - e.r); q.x1 = Math.max(q.x1, e.x + e.r); q.z0 = Math.min(q.z0, e.z - e.r); q.z1 = Math.max(q.z1, e.z + e.r); } }
    if (this.batch) { if (near & 1) this.batch.roof = e; if (near & 2) this.batch.shelf = true; } else { if (!this.cutting || near & 1) this.#roof(e); if (!this.cutting || near & 2) this.#shelf(); } this.roofsWas = w.roofs;
  }
  /** How high and how low each square of the land reaches, so that what is out of sight is known for sure and no more than that is drawn. */
  #reach(i0, i1, j0, j1) {
    const { N, SIZE, h } = this.w, y = this.geo.attributes.position.array; for (const m of this.land.children) { const [x, z, a, b] = m.part; if (x > i1 || x + a < i0 || z > j1 || z + b < j0) continue; let lo = Infinity, hi = -Infinity; for (let j = z; j <= z + b; j++) for (let i = x, k = j * N + x; i <= x + a; i++, k++) { const p = y[k * 3 + 1], q = h[k]; if (p < lo) lo = p; if (p > hi) hi = p; if (q < lo) lo = q; if (q > hi) hi = q; }
      const s = m.geometry.boundingSphere; s.center.set((x + a / 2) * CELL - SIZE / 2, (lo + hi) / 2, (z + b / 2) * CELL - SIZE / 2); s.radius = Math.hypot(a * CELL / 2, b * CELL / 2, (hi - lo) / 2) + 0.5; }
  }
  /** While the Terrain Laser burns: whether this cut was at a roof of the cave (1) or an overhang (2), which are made anew as a whole. */
  #roofed(e) { const w = this.w, { N, HALF, roof } = w; if (!roof) return 0; if (w.roofs !== this.roofsWas) return 3; if (!w.roofs) return 0; const R = e.r + 2, lo = v => Math.max(0, Math.floor((v - R + HALF) / CELL)), hi = v => Math.min(N - 1, Math.ceil((v + R + HALF) / CELL)); let is = 0; for (let j = lo(e.z); j <= hi(e.z); j++) for (let i = lo(e.x); i <= hi(e.x); i++) is |= roof[j * N + i]; return is; }
  /** The walls and boards the laser has cut, in one go. */
  #chip() { const q = this.chips; this.chips = null; this.chipped = performance.now(); if (q && this.built) this.built.set({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, r: Math.hypot(q.x1 - q.x0, q.z1 - q.z0) / 2 }); }
  /** What goes over the whole map after a change. While the Terrain Laser burns it waits, for a second at most. */
  rest() { const w = this.w; if (this.chips) this.#chip(); this.owed = false; this.rested = performance.now(); this.deep.image.data.set(w.h); this.deep.needsUpdate = true; if (w.parts) this.#ocean(); this.molten.sync(); this.setPalms(); this.setKegs(); this.mapOld = true; this.setChests(); this.shots.rods(); }
  /** The mountain over the cave: its top, its under side, and the edge where it ends in the open. Made anew when a change touches it. */
  #roof(e) {
    const w = this.w; if (!w.den) return; const { N, HALF, h, roof, over, den } = w; if (e && Math.hypot(e.x - den.x, e.z - den.z) > 90) return;
    const lo = v => Math.max(1, Math.floor((v - 88 + HALF) / CELL)), hi = v => Math.min(N - 2, Math.ceil((v + 88 + HALF) / CELL)), P = [], Q = [], C = [], U = [], at = n => [(n % N) * CELL - HALF, Math.floor(n / N) * CELL - HALF], top = n => roof[n] ? over[n] : h[n], uv = 26 / 128;
    const put = (n, y, up, nx, ny, nz) => { const [x, z] = at(n), i = n % N, j = (n - i) / N, v = ((i * 7919 + j * 104729) % 13) / 13, c = up ? snowy(y, ny, v, w.dirt[n] && y < over[n] + 0.1 && roof[n] === 1 && w.dirt[n] > 0 ? w.dirt[n] * 0.5 : 0) : cave(y, v, 0); if (!up) { c[0] *= 1.25; c[1] *= 1.02; c[2] *= 1.5; }      /* the light from below is greenish */ P.push(x, y, z); Q.push(nx, ny, nz); C.push(c[0] * c[0], c[1] * c[1], c[2] * c[2]); U.push((x + HALF) * uv, -(z + HALF) * uv + y * 0.07); };
    const face = (n, y, up, f) => { const a = f(n - 1) - f(n + 1), b = f(n - N) - f(n + N), l = 1 / Math.sqrt(a * a + b * b + 4 * CELL * CELL) * (up ? 1 : -1); put(n, y, up, a * l, 2 * CELL * l, b * l); }, edge = new Map();
    for (let j = lo(den.z); j < hi(den.z); j++) for (let i = lo(den.x); i < hi(den.x); i++) {
      const k = j * N + i; if (roof[k] !== 1 && roof[k + 1] !== 1 && roof[k + N] !== 1 && roof[k + N + 1] !== 1) continue; const q = w.lid(k), c = [k, k + 1, k + N, k + N + 1]; if (!q) continue;
      for (const n of [0, 2, 1, 2, 3, 1]) face(c[n], q[n + 4], true, top); const low = n => roof[n] ? w.under[n] : Math.min(...q.slice(0, 4)); for (const n of [0, 1, 2, 2, 1, 3]) face(c[n], q[n], false, low);
      for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { const s = c[a] < c[b] ? c[a] + '_' + c[b] : c[b] + '_' + c[a]; if (edge.has(s)) edge.delete(s); else edge.set(s, [c[a], c[b], q[a], q[b], q[a + 4], q[b + 4]]); }
    }
    for (const [a, b, ua, ub, oa, ob] of edge.values()) if (oa - ua > 0.05 || ob - ub > 0.05) { const [x, z] = at(a), [x2, z2] = at(b), nx = (z2 - z) / CELL, nz = -(x2 - x) / CELL; for (const [n, y] of [[a, oa], [b, ob], [a, ua], [a, ua], [b, ob], [b, ub]]) put(n, y, true, nx, 0.2, nz); }
    if (this.lid) { this.stage.remove(this.lid); this.lid.geometry.dispose(); } const g = new T.BufferGeometry(); for (const [name, a, n] of [['position', P, 3], ['normal', Q, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(a), n));
    const m = this.lid = new T.Mesh(g, this.crust ||= new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; this.stage.add(m);
    if (!this.ices || this.ices.parent !== this.stage) this.#crystals(); else this.#icesAt();
  }
  /** What stands over the gaps that were shot into the land: its top in the colors of the land, earth and stone on its sides and below. */
  #shelf() {
    const w = this.w, { N, HALF, h, roof, under, over, stuff, top, from, parts } = w; if (this.ledge) { this.stage.remove(this.ledge); this.ledge.geometry.dispose(); this.ledge = null; } if (!w.roofs || (w.den && !roof.includes(2))) return;
    const P = [], Q = [], C = [], U = [], kind = (parts || [{ map: w.map, x: 0, z: 0 }]).map(p => ({ ...p, desert: p.map === 'desert', frost: p.map === 'frost', odd: ODD.has(p.map) })), crown = n => roof[n] ? over[n] : h[n], edge = new Map(), dam = n => stuff && stuff[n] && (parts ? parts[from[n]].map : w.map) === 'dam', built = n => stuff && roof[n] && stuff[n] && !dam(n) /* (stones and boards are drawn by Built, but the dam is one piece with the land) */;
    const put = (n, y, side, nx, ny, nz) => { const i = n % N, j = (n - i) / N; let r, g, b; if (side) { const v = ((i * 7919 + j * 104729) % 13) / 13, l = LAYER[((Math.floor(y * 1.1 + v) % 4) + 4) % 4] * 1.2, own = kind[parts ? from[n] : 0], f = side === 2 ? 0.72 : 1; [r, g, b] = dam(n) ? [0.5, 0.49, 0.47] : own.desert ? [0.72, 0.46, 0.28] : own.frost ? [0.47, 0.46, 0.5] : [0.46, 0.33, 0.21]; r = (r + l) * f; g = (g + l) * f; b = (b + l * 0.8) * f; } else [r, g, b] = this.#tone(kind[parts ? from[n] : 0], n, i, j, y, ny, false, roof[n] ? top[n] : w.dirt[n]);
      P.push(i * CELL - HALF, y, j * CELL - HALF); Q.push(nx, ny, nz); C.push(r * r, g * g, b * b); U.push(side === 1 ? (i + j) / (N - 1) : i / (N - 1), side === 1 ? y / CELL / (N - 1) : 1 - j / (N - 1)); };
    const face = (n, y, side, f) => { const a = f(n - 1) - f(n + 1), b = f(n - N) - f(n + N), l = 1 / Math.sqrt(a * a + b * b + 4 * CELL * CELL) * (side ? -1 : 1); put(n, y, side, a * l, 2 * CELL * l, b * l); };
    for (let j = 1; j < N - 2; j++) for (let i = 1, k = j * N + 1; i < N - 2; i++, k++) {
      if (!roof[k] && !roof[k + 1] && !roof[k + N] && !roof[k + N + 1]) continue; const c = [k, k + 1, k + N, k + N + 1]; if (c.some(n => roof[n] === 1 || built(n))) continue; const q = w.lid(k); if (!q) continue; const low = Math.min(q[0], q[1], q[2], q[3]), below = n => roof[n] ? under[n] : low;
      for (const n of [0, 2, 1, 2, 3, 1]) face(c[n], q[n + 4], 0, crown); for (const n of [0, 1, 2, 2, 1, 3]) face(c[n], q[n], 2, below);
      for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { const s = Math.min(c[a], c[b]) * 2 + (Math.abs(c[a] - c[b]) === 1 ? 0 : 1); if (edge.has(s)) edge.delete(s); else edge.set(s, [c[a], c[b], q[a], q[b], q[a + 4], q[b + 4]]); }
    }
    for (const [a, b, ua, ub, oa, ob] of edge.values()) if (oa - ua > 0.05 || ob - ub > 0.05) { const along = Math.abs(a - b) === 1, s = b > a ? 1 : -1, nx = along ? 0 : s, nz = along ? -s : 0; for (const [n, y] of [[a, oa], [b, ob], [a, ua], [a, ua], [b, ob], [b, ub]]) put(n, y, 1, nx, 0.2, nz); }
    this.ledge = this.#solidOf(P, Q, C, U, this.both); this.stage.add(this.ledge);
  }
  #solidOf(P, Q, C, U, look) { const g = new T.BufferGeometry(); for (const [name, a, n] of [['position', P, 3], ['normal', Q, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(a), n)); const m = new T.Mesh(g, look); m.castShadow = m.receiveShadow = true; return m; }
  /** What was cut off breaks into lumps that fall one after another, turn a little on the way, and are part of the ground where they land. Until the last one is down the ground is drawn as it is below. */
  #topple(fell, wide) {
    const w = this.w, { N, HALF } = w, set = new Map(fell.map(f => [f.k, f])), own = (w.parts || [{ map: w.map, x: 0, z: 0 }]).map(p => ({ ...p, desert: p.map === 'desert', frost: p.map === 'frost', odd: ODD.has(p.map) })), big = clamp(Math.sqrt(fell.length / 9), 2.6, 6), lumps = new Map(), fine = fell.length < 500;
    for (const f of fell) { const i = f.k % N, j = (f.k - i) / N, a = Math.floor((i + Math.sin(j * 1.3) * 0.9) / big), b = Math.floor((j + Math.sin(i * 1.1) * 0.9) / big), n = a * 1000 + b; f.n = n; { const g = d => { const q = set.get(f.k + d); return q && Math.abs(q.o - f.o) < 4 ? q.o : null; }, run = d => { const a = g(-d), b = g(d); return a != null && b != null ? (a - b) / 2 : a != null ? a - f.o : b != null ? f.o - b : 0; }, nx = f.wood || f.stone ? 0 : run(1) / CELL, nz = f.wood || f.stone ? 0 : run(N) / CELL, l = Math.hypot(nx, 1, nz); f.up = [nx / l, 1 / l, nz / l]; const v = ((i * 7919 + j * 104729) % 13) / 13; f.paint = f.wood ? [0.52 + v * 0.1, 0.38 + v * 0.07, 0.24] : f.stone ? [0.68, 0.65, 0.6] : [...this.#tone(own[w.parts ? w.from[f.k] : 0], f.k, i, j, f.o, 1 / l, false, 0)]; } if (!lumps.has(n)) lumps.set(n, []); lumps.get(n).push(f); }
    const noise = k => ((k * 7919) % 97) / 97, corner = (f, a, b, top) => {      // where four spots meet: in the middle of them, so the top is as smooth as the land was; below it is torn
      if (f.wood || f.stone) return top ? f.o : f.u; let y = 0, n = 0; const own = top ? f.o : f.u; for (const d of [0, a, b * N, a + b * N]) { const q = set.get(f.k + d); if (!q) continue; const v = top ? q.o : q.u; if (Math.abs(v - own) < (top ? 4 : 2)) { y += v; n++; } } return y / n + (top ? 0 : (noise(f.k + (a + 1) / 2 + (b + 1) / 2 * N) - 0.5) * 0.9); };
    const skin = (f, a, b, what) => { if (f.wood || f.stone) return f[what]; const t = [0, 0, 0]; let n = 0; for (const d of [0, a, b * N, a + b * N]) { const q = set.get(f.k + d); if (q && Math.abs(q.o - f.o) < 4) { n++; for (let i = 0; i < 3; i++) t[i] += q[what][i]; } } return t.map(v => v / n); };      // the land's own shading and color, blended from spot to spot
    const list = []; for (const [n, lump] of lumps) {
      const P = [], Q = [], C = [], U = [], mx = lump.reduce((v, f) => v + f.x, 0) / lump.length, mz = lump.reduce((v, f) => v + f.z, 0) / lump.length, my = lump.reduce((v, f) => v + f.u + f.o, 0) / lump.length / 2;
      const quad = (pts, c, ups, tints) => { const [a, b, , d] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = (Math.hypot(nx, ny, nz) || 1); nx /= l; ny /= l; nz /= l; for (const i of [0, 1, 2, 0, 2, 3]) { const q = pts[i]; P.push(q[0] - mx, q[1] - my, q[2] - mz); if (ups) Q.push(...ups[i]); else Q.push(nx, ny, nz); const t = tints ? tints[i] : c; C.push(t[0] * t[0], t[1] * t[1], t[2] * t[2]); U.push((q[0] + q[1] + HALF) / w.SIZE, (q[2] + q[1] + HALF) / w.SIZE); } };
      for (const f of lump) {
        const i = f.k % N, j = (f.k - i) / N, v = ((i * 7919 + j * 104729) % 13) / 13, kind = own[w.parts ? w.from[f.k] : 0], side = f.wood ? [0.36 + v * 0.1, 0.24 + v * 0.06, 0.14] : f.stone ? [0.56 + v * 0.1, 0.53 + v * 0.1, 0.48 + v * 0.1] : kind.desert ? [0.72, 0.46, 0.28] : kind.frost ? [0.47, 0.46, 0.5] : [0.46, 0.33, 0.21], e = 0.4, around = [[-1, -1], [-1, 1], [1, 1], [1, -1]], { x, z } = f, T_ = {}, B = {}; for (const a of [-1, 1]) for (const b of [-1, 1]) { const t = corner(f, a, b, true); T_[a + ',' + b] = t; B[a + ',' + b] = Math.min(t - 0.15, corner(f, a, b, false)); } const at = (m, a, b) => [x + a * e, m[a + ',' + b], z + b * e];
        quad([at(T_, -1, -1), at(T_, -1, 1), at(T_, 1, 1), at(T_, 1, -1)], null, around.map(([a, b]) => skin(f, a, b, 'up')), around.map(([a, b]) => skin(f, a, b, 'paint'))); quad([at(B, -1, -1), at(B, 1, -1), at(B, 1, 1), at(B, -1, 1)], side.map(c => c * 0.6));
        for (const [d, a0, b0, a1, b1] of [[1, 1, 1, 1, -1], [-1, -1, -1, -1, 1], [N, -1, 1, 1, 1], [-N, 1, -1, -1, -1]]) {
          const q = set.get(f.k + d); if (q && q.n === n && q.u < f.u + 0.3 && q.o > f.o - 0.3) continue; const s0 = at(B, a0, b0), s1 = at(B, a1, b1), t0 = at(T_, a0, b0), t1 = at(T_, a1, b1), parts = f.wood || f.stone ? 1 : clamp(Math.round((f.o - f.u) / 1.1), 1, fine ? 6 : 2);      // earth in layers
          for (let m = 0; m < parts; m++) { const lift = (s, t, g) => [s[0], s[1] + (t[1] - s[1]) * g, s[2]], lo = m / parts, hi = (m + 1) / parts, l = f.wood || f.stone ? 0 : LAYER[((Math.floor(mix(s0[1], t0[1], (lo + hi) / 2) * 1.1 + v) % 4) + 4) % 4] * 1.5; quad([lift(s0, t0, lo), lift(s1, t1, lo), lift(s1, t1, hi), lift(s0, t0, hi)], side.map(c => c + l)); } }
      }
      const m = this.#solidOf(P, Q, C, U, this.both), way = lump.map(f => f.way).sort((a, b) => a - b)[lump.length >> 1], a = Math.random() * 6.283; m.position.set(mx, my, mz); this.stage.add(m); list.push({ m, y: my, way, fell: lump, late: Math.random() * Math.min(0.28, way * 0.05), ax: Math.cos(a), az: Math.sin(a), lean: Math.min(0.5, way * 0.07) * (0.4 + Math.random() * 0.6) });
    }
    (this.slides ||= []).push({ list, t: 0, n: fell.length, wide, w }); sound.rumble();
  }
  /** Lets them fall, each ends in dust and stones, and the last one makes the ground anew. */
  #slide(dt) {
    for (const s of this.slides || []) {
      s.t += dt; let left = 0; for (const q of s.list) { if (q.down) continue; const t = Math.max(0, s.t - q.late), y = Math.min(q.way, 9 * t * t), f = q.way ? y / q.way : 1, a = q.lean * Math.sin(f * 3.1416); q.m.position.y = q.y - y; q.m.rotation.set(q.ax * a, a * 0.4, q.az * a); if (y < q.way && s.t < 3) { left++; continue; } q.down = true; q.m.position.y = q.y - q.way; q.m.rotation.set(0, 0, 0); if (s.w !== this.w) continue; if (!s.hit) { s.hit = true; sound.rumble(); } this.shake = Math.max(this.shake, Math.min(1, 0.2 + q.fell.length / 60)); const on = q.fell.map(f => ({ ...f, y: f.o - q.way })); this.#dust(on, Math.ceil(50 / s.list.length) + 2); this.#spill(on, Math.min(8, 2 + Math.ceil(40 / s.list.length))); }
      if (left) continue; s.done = true; for (const q of s.list) { this.stage.remove(q.m); q.m.geometry.dispose(); } if (s.w === this.w) this.ground(s.wide);
    }
    if (this.slides) this.slides = this.slides.filter(s => !s.done);
  }
  /** Stones that roll off what has just come down. */
  #spill(fell, n) { if (this.sharp < 1.2) n >>= 1; for (let i = 0; i < n; i++) { const f = fell[Math.random() * fell.length | 0], a = Math.random() * 6.283, v = 1.5 + Math.random() * 3.5, b = 0.7 + Math.random() * 0.4; this.stones.add(f.x, Math.max(f.y, this.w.at(f.x, f.z)) + 0.3, f.z, Math.cos(a) * v, 2 + Math.random() * 3, Math.sin(a) * v, 0.25 + Math.random() * 0.55, (f.wood ? [0.16, 0.08, 0.03] : f.stone ? [0.33, 0.3, 0.25] : this.#earth(f.k)).map(c => c * b)); } }
  /** The color of the stones in the ground at spot k. */
  #earth(k) { const w = this.w, m = w.parts ? w.parts[w.from[k]].map : w.map; return m === 'desert' ? [0.5, 0.21, 0.08] : m === 'frost' ? [0.34, 0.38, 0.46] : w.stuff && w.stuff[k] === 1 ? [0.33, 0.3, 0.25] : w.stuff && w.stuff[k] === 2 ? [0.17, 0.09, 0.04] : m === 'volcano' ? [0.1, 0.08, 0.08] : [0.2, 0.11, 0.05]; }
  /** What an explosion throws out of its hole. [few]: under the laser. */
  #hurl(e, few) { const w = this.w, k = clamp(Math.round((e.z + w.HALF) / CELL), 0, w.N - 1) * w.N + clamp(Math.round((e.x + w.HALF) / CELL), 0, w.N - 1), c = this.#earth(k); let n = few ? 1 : Math.min(34, Math.round(e.r * 2.6)); if (this.sharp < 1.2) n >>= 1; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.random() * e.r * 0.5, v = (few ? 2 : 3 + e.r * 0.5) * (0.5 + Math.random()), b = 0.65 + Math.random() * 0.5; this.stones.add(e.x + Math.cos(a) * d, e.y + 0.6, e.z + Math.sin(a) * d, Math.cos(a) * v, (few ? 3 : 6 + e.r * 0.4) * (0.6 + Math.random() * 0.7), Math.sin(a) * v, few ? 0.15 + Math.random() * 0.2 : 0.2 + Math.random() * Math.min(0.8, e.r * 0.09), c.map(x => x * b)); } }
  /** Clusters of ice crystals that glow along the walls of the cave. Only for the eye. */
  #crystals() {
    const { den } = this.w, r = rng(this.w.seed ^ 991), list = []; for (let n = 0; n < 400 && list.length < 90; n++) { const a = r() * 6.283, d = n < 260 ? den.r - 3.2 + r() * 2.4 : 20 + r() * 20, x = den.x + Math.sin(a) * d, z = den.z + Math.cos(a) * d; if (!this.w.inside(x, z, den.y + 1)) continue; if (d > den.r && !den.ways.some(q => { const off = Math.abs(Math.sin(a - q) * d); return Math.cos(a - q) > 0 && off > 3.6 && off < 5; })) continue; for (let i = 0; i < 3; i++) list.push([x + (r() - 0.5) * 1.4, z + (r() - 0.5) * 1.4, 0.6 + r() * 1.5, r() * 6.283, (r() - 0.5) * 0.7]); }
    const m = this.ices = new T.InstancedMesh(new T.ConeGeometry(0.3, 2, 5), new T.MeshBasicMaterial({ color: 0x86e4ff, fog: false }), Math.max(1, list.length)); m.frustumCulled = false; this.icy = list; this.stage.add(m); this.#icesAt();
  }
  #icesAt() { const o = this.tmp; this.icy.forEach(([x, z, s, turn, lean], i) => { o.position.set(x, this.w.at(x, z) + s * 0.8, z); o.rotation.set(lean, turn, lean * 0.6); o.scale.setScalar(this.w.inside(x, z, this.w.at(x, z)) ? s : 0); o.updateMatrix(); this.ices.setMatrixAt(i, o.matrix); }); this.ices.instanceMatrix.needsUpdate = true; }
  #palms() {
    const trunk = [], leaf = [], tri = (to, a, b, c, tint) => to.push([a, b, c, tint]);
    for (let i = 0; i < 6; i++) { const at = f => { const y = f * 5, x = f * f * 0.9; return [x, y, 0.26 - f * 0.12]; }, [x0, y0, r0] = at(i / 6), [x1, y1, r1] = at((i + 1) / 6); for (let s = 0; s < 6; s++) { const a = s / 6 * 6.283, b = (s + 1) / 6 * 6.283, q = (x, y, r, a) => [x + Math.cos(a) * r, y, Math.sin(a) * r], c = i % 2 ? [0.42, 0.27, 0.13] : [0.52, 0.35, 0.18]; tri(trunk, q(x0, y0, r0 * 1.15, a), q(x1, y1, r1, a), q(x1, y1, r1, b), c); tri(trunk, q(x0, y0, r0 * 1.15, a), q(x1, y1, r1, b), q(x0, y0, r0 * 1.15, b), c); } }
    for (let n = 0; n < 9; n++) { const a = n / 9 * 6.283 + (n % 2) * 0.2, dx = Math.cos(a), dz = Math.sin(a), at = (f, s) => { const w = Math.sin(Math.min(1, f * 1.15 + 0.12) * 3.05) * 0.42 * s; return [0.9 + dx * f * 2.7 - dz * w, 5 + f * 1.1 - f * f * 2.5 - Math.abs(w) * 0.45, dz * f * 2.7 + dx * w]; };
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const f = i / 5, e = (i + 1) / 5, c = s > 0 ? [0.12, 0.45, 0.1] : [0.2, 0.58, 0.14]; tri(leaf, at(f, 0), at(e, 0), at(e, s), c); tri(leaf, at(f, 0), at(e, s), at(f, s), c); } }
    const make = (list, side, is) => { const g = new T.BufferGeometry(), p = [], c = []; for (const [a, b, d, tint] of list) { p.push(...a, ...b, ...d); c.push(...tint, ...tint, ...tint); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(c.map(v => v * v)), 3)); g.computeVertexNormals(); let n = 0; const of = this.w.palms.map(p => is(p) ? n++ : -1), m = new Herd(g, new T.MeshLambertMaterial({ vertexColors: true, side }), this.w.palms.filter(is).map(p => [p.x, p.z])); m.of = of;      /* of: which place a palm has in it, if it is of this kind */ m.castShadow = true; this.stage.add(m.group); return m; };
    this.trees = [...[trunk, leaf].map(l => make(l, T.DoubleSide, p => !(p.c || p.f || p.m || p.b || p.sh || p.q)))]; this.cacti = []; this.firs = []; this.masts = []; this.stumps = []; this.bushes = [];
    if (this.w.palms.some(p => p.b)) {      // burnt trunks with a few broken branches
      const t = [], limb = (a, b, r0, r1) => { for (let s = 0; s < 5; s++) { const u = s / 5 * 6.283, v = (s + 1) / 5 * 6.283, flat = Math.abs(b[1] - a[1]) < Math.abs(b[0] - a[0]) + Math.abs(b[2] - a[2]), q = (p, u, r) => flat ? [p[0], p[1] + Math.cos(u) * r, p[2] + Math.sin(u) * r] : [p[0] + Math.cos(u) * r, p[1], p[2] + Math.sin(u) * r], c = s % 2 ? [0.2, 0.16, 0.13] : [0.28, 0.22, 0.17]; tri(t, q(a, u, r0), q(b, u, r1), q(b, v, r1), c); tri(t, q(a, u, r0), q(b, v, r1), q(a, v, r0), c); } };
      limb([0, -0.5, 0], [0.15, 2.4, 0.05], 0.34, 0.24); limb([0.15, 2.4, 0.05], [-0.05, 4.9, 0.1], 0.24, 0.07); limb([0.12, 2.2, 0], [1.3, 3.1, 0.3], 0.13, 0.03); limb([0.05, 3.1, 0.05], [-1, 3.8, -0.4], 0.11, 0.02); limb([0, 3.9, 0.1], [0.5, 4.5, 0.8], 0.08, 0.02); this.stumps = [make(t, T.DoubleSide, p => p.b)];
    }
    if (this.w.palms.some(p => p.m)) {      // a mast: a pole, two yards across, and what is left of a sail
      const mast = []; rig(mast);
      this.masts = [make(mast, T.DoubleSide, p => p.m && !p.q)];
    }
    this.gear = [...new Set(this.w.palms.map(p => p.q).filter(Boolean))].map(q => { const t = []; gear(q, t); return make(t, T.DoubleSide, p => p.q === q); });      // what the castaways left behind
    if (this.w.palms.some(p => p.f)) {      // a fir: four skirts on a trunk, each with snow on it
      const fir = [], skirt = (y0, r0, y1, r1, c, n = 9) => { for (let s = 0; s < n; s++) { const a = s / n * 6.283, b = (s + 1) / n * 6.283, k = s % 2 ? 1 : 0.86, l = s % 2 ? 0.86 : 1, q = (y, r, a) => [Math.cos(a) * r, y, Math.sin(a) * r], t = c.map(v => v * (s % 2 ? 1 : 0.9)); tri(fir, q(y0, r0 * k, a), q(y1, r1, a), q(y0, r0 * l, b), t); if (r1 > 0.01) tri(fir, q(y1, r1, a), q(y1, r1, b), q(y0, r0 * l, b), t); } };
      skirt(0, 0.26, 1.3, 0.2, [0.4, 0.27, 0.17], 6); for (let i = 0; i < 4; i++) { const y = 1 + i * 1.15, r = 1.75 - i * 0.4; skirt(y, r, y + 1.9, i === 3 ? 0 : 0.2, [0.13, 0.36 + i * 0.02, 0.27]); skirt(y + 0.62, r * 0.74, y + 1.96, i === 3 ? 0 : 0.2, [0.93, 0.97, 1]); }
      this.firs = [make(fir, T.DoubleSide, p => p.f)];
    }
    if (this.w.palms.some(p => p.sh)) {      // scrub: a low lump of leaves
      const lump = [], ball = (x, y, z, R, c) => { const q = (a, e) => { const k = R * (0.9 + 0.2 * Math.sin(a * 3 + e * 5 + x)); return [x + Math.cos(a) * Math.cos(e) * k, y + Math.sin(e) * k * 0.8, z + Math.sin(a) * Math.cos(e) * k]; }; for (let s = 0; s < 7; s++) { const a = s / 7 * 6.283, b = (s + 1) / 7 * 6.283; for (const [e, f] of [[-0.35, 0.5], [0.5, 1.571]]) { const t = c.map(v => v * (s % 2 ? 1 : 0.88) * (e > 0 ? 1.12 : 1)); tri(lump, q(a, e), q(a, f), q(b, e), t); if (f < 1.5) tri(lump, q(a, f), q(b, f), q(b, e), t); } } };
      ball(0, 0.5, 0, 1.1, [0.25, 0.46, 0.17]); ball(0.9, 0.35, 0.5, 0.75, [0.33, 0.53, 0.2]); ball(-0.6, 0.3, -0.7, 0.7, [0.3, 0.5, 0.18]); this.bushes = [make(lump, T.DoubleSide, p => p.sh)];
    }
    if (!this.w.palms.some(p => p.c)) return;
    // A cactus: a ribbed trunk with two arms that bend up. Each limb is a row of rings through [x, y, how thick].
    const green = [], limb = pts => { const ring = (i, a) => { const [x, y, r] = pts[i], p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, k = Math.cos(a) * r; return [x - dy / l * k, y + dx / l * k, Math.sin(a) * r]; }; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 8; s++) { const a = s / 8 * 6.283, b = (s + 1) / 8 * 6.283, c = s % 2 ? [0.2, 0.47, 0.2] : [0.3, 0.6, 0.27]; tri(green, ring(i, a), ring(i + 1, a), ring(i + 1, b), c); tri(green, ring(i, a), ring(i + 1, b), ring(i, b), c); } };
    limb([[0, 0, 0.4], [0, 1.6, 0.46], [0, 3.3, 0.42], [0, 3.7, 0.28], [0, 3.85, 0.02]]); limb([[0.2, 1.5, 0.24], [0.8, 1.55, 0.27], [1.1, 1.85, 0.27], [1.12, 2.8, 0.25], [1.12, 3.02, 0.02]]); limb([[-0.2, 1.1, 0.22], [-0.7, 1.15, 0.24], [-0.95, 1.4, 0.24], [-0.97, 2.1, 0.22], [-0.97, 2.3, 0.02]]);
    this.cacti = [make(green, T.DoubleSide, p => p.c)];
  }
  /** No palm stands between a cannon and whoever looks over it. Only for the eye: palms do not matter to the rules. */
  #clear(x, z) { for (const t of this.w.palms) if ((!t.q || t.q === 'dead') && (t.x - x) ** 2 + (t.z - z) ** 2 < 100) t.up = false; }
  setPalms() { const o = new T.Object3D(), all = [...this.trees, ...this.cacti, ...this.firs, ...this.stumps, ...this.bushes, ...this.gear], blown = p => { if (!p.fly) return 0; const f = clamp((this.flying - p.late) / 1.3, 0, 1); if (p.to) { const q = f * f; o.position.set(mix(p.fly[0], p.to[0], q), mix(p.fly[1], p.to[1], q), mix(p.fly[2], p.to[2], q)); o.rotation.set(q * 5, p.turn + q * 4, 0); return f < 1; } o.position.set(mix(p.fly[0], p.x, f), mix(p.fly[1], Math.max(-3, this.w.at(p.x, p.z)), f) - 0.15 + Math.sin(f * Math.PI) * 9, mix(p.fly[2], p.z, f)); o.rotation.set(f * 6.283, p.turn, 0); return 1; }; this.w.palms.forEach((p, i) => { o.position.set(p.x, this.w.at(p.x, p.z) - 0.15, p.z); o.rotation.set(0, p.turn, p.tip || 0); const size = blown(p) || p.up ? p.s : 0; o.scale.setScalar(size); o.updateMatrix(); for (const t of all) if (t.of[i] >= 0) t.setMatrixAt(t.of[i], o.matrix); }); if (this.masts.length) { this.w.palms.forEach((p, i) => { o.position.set(p.x, Math.max(this.w.at(p.x, p.z), -2) - 0.2, p.z); o.rotation.set(0, p.turn, p.tip || 0); o.scale.setScalar(p.m && (blown(p) || p.up) ? p.s : 0); o.updateMatrix(); if (this.masts[0].of[i] >= 0) this.masts[0].setMatrixAt(this.masts[0].of[i], o.matrix); }); this.masts[0].instanceMatrix.needsUpdate = true; }
    for (const t of all) t.instanceMatrix.needsUpdate = true; }
  #cannon(p) {
    const g = new T.Group(), base = new T.Group(), arm = new T.Group(), add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; to.add(m); return m; };
    const wood = new T.MeshLambertMaterial({ color: 0x7a4a22 }), dark = new T.MeshLambertMaterial({ color: 0x3c2614 }), gold = new T.MeshPhongMaterial({ color: 0xe0a92b, shininess: 90, specular: 0xfff0b0 }), body = new T.MeshPhongMaterial({ color: color(p, this.w.players), shininess: 70, specular: 0x99a0aa }), black = new T.MeshLambertMaterial({ color: 0x101010 });
    for (const s of [-1, 1]) { add(base, new T.BoxGeometry(0.2, 0.75, 2), wood, s * 0.72, 0.72, -0.1); add(base, new T.BoxGeometry(0.22, 0.4, 0.8), wood, s * 0.72, 1.15, 0.05); for (const z of [0.6, -0.8]) { const w = add(base, new T.CylinderGeometry(0.42, 0.42, 0.18, 14), dark, s * 0.92, 0.42, z); w.rotation.z = Math.PI / 2; const c = add(base, new T.CylinderGeometry(0.13, 0.13, 0.24, 8), gold, s * 0.92, 0.42, z); c.rotation.z = Math.PI / 2; } }
    add(base, new T.BoxGeometry(1.4, 0.16, 0.3), wood, 0, 0.14, -0.35);      // open in the middle, so the barrel can swing all the way up and down between the sides
    const shape = [[0, -0.85], [0.2, -0.82], [0.24, -0.74], [0.5, -0.68], [0.6, -0.5], [0.58, 0], [0.46, 1], [0.42, 1.55], [0.55, 1.65], [0.56, 1.9], [0.36, 1.92], [0.3, 1.5]].map(([x, y]) => new T.Vector2(x, y));
    add(arm, new T.LatheGeometry(shape, 22).rotateX(Math.PI / 2), body); add(arm, new T.CylinderGeometry(0.31, 0.31, 0.1, 16).rotateX(Math.PI / 2), black, 0, 0, 1.6);
    for (const [z, r] of [[-0.42, 0.59], [0.15, 0.57], [1.05, 0.46]]) add(arm, new T.TorusGeometry(r, 0.065, 8, 22), gold, 0, 0, z); add(arm, new T.SphereGeometry(0.15, 10, 8), gold, 0, 0, -0.9); const pin = add(arm, new T.CylinderGeometry(0.17, 0.17, 1.7, 10), gold); pin.rotation.z = Math.PI / 2;
    arm.position.y = 1.3; fuse(arm); fuse(base); base.add(arm); g.add(base);
    const shell = new T.Mesh(new T.SphereGeometry(2.3, 20, 14), new T.MeshPhongMaterial({ color: 0x3fa4ff, transparent: true, opacity: 0.28, shininess: 120, depthWrite: false })); shell.position.y = 1; shell.visible = !!p.shield; shell.renderOrder = 2; g.add(shell);
    const tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(paint(256, 80, () => {})), transparent: true, depthTest: false, fog: false, sizeAttenuation: false })); tag.material.map.colorSpace = T.SRGBColorSpace; tag.position.y = 3.6; tag.scale.set(0.2, 0.0625, 1); tag.renderOrder = 5; g.add(tag);
    this.stage.add(g); const c = { g, base, arm, tag, shell, yaw: p.yaw, pitch: p.pitch, x: p.x, y: p.y, z: p.z, kick: 0, gone: p.lives <= 0 }; this.cannons.set(p.id, c); this.tag(p); return c;
  }
  tag(p) {
    const c = this.cannons.get(p.id); if (!c) return; const m = c.tag.material.map, g = m.image.getContext('2d'); g.clearRect(0, 0, 256, 80);
    g.font = '700 34px "Lilita One", system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = 'rgba(20,24,40,.9)'; g.lineJoin = 'round'; g.strokeText(p.name, 128, 36, 240); g.fillStyle = this.teams ? p.team ? '#a9d8ff' : '#ffb3b3' : '#fff'; g.fillText(p.name, 128, 36, 240);
    const low = p.shield ? 7 : 0; if (low) { g.fillStyle = 'rgba(20,24,40,.9)'; g.fillRect(48, 43, 160, 16); }
    g.fillStyle = 'rgba(20,24,40,.9)'; g.fillRect(48, 50 + low * 1.2, 160, 18); if (low) { g.fillStyle = '#3fa9ff'; g.fillRect(51, 46, 154, 9); } g.fillStyle = p.hp > 50 ? '#5fe36b' : p.hp > 25 ? '#ffc52e' : '#ff4d4d'; g.fillRect(51, 53 + low * 1.2, 154 * p.hp / 100, 12); m.needsUpdate = true; c.shell.visible = !!p.shield; c.gone = p.lives <= 0 || !!p.down;
  }
  /** Name and health turn almost invisible while the middle of the screen points at them, so they do not hide where a shot goes. */
  #fade(c, dt) {
    const at = c.tag.getWorldPosition(V(0, 0, 0)).project(this.cam), half = Math.tan(this.cam.fov * Math.PI / 360), x = Math.max(0, Math.abs(at.x) * this.cam.aspect - 0.1 / half), y = Math.max(0, Math.abs(at.y) - 0.031 / half);
    const want = this.mode !== 'aim' ? 1 : Math.min(1, Math.max(0.12, (Math.hypot(x, y) - 0.06) / 0.12)), m = c.tag.material; m.opacity += (want - m.opacity) * Math.min(1, dt * 10);
  }
  setChests() {
    const w = this.w; if (!this.chests) return;
    w.chests.forEach((t, i) => { let m = this.chests[i]; if (!m) { m = this.chests[i] = new T.Group(); const red = new T.MeshLambertMaterial({ color: 0xd8262c }); for (const s of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(3, 0.25, 0.65), red); b.rotation.y = s * Math.PI / 4; m.add(b); } this.stage.add(m); }
      const n = w.normal(t.x, t.z); m.position.set(t.x, w.at(t.x, t.z) + 0.12, t.z); m.rotation.set(Math.atan2(n.z, n.y), 0, -Math.atan2(n.x, n.y)); });
  }
  /** A cannon appears in a new place. */
  arrive(p, e) { const c = this.cannons.get(p.id); sound.puff(); p.x = e.x; p.y = e.y; p.z = e.z; c.x = e.x; c.y = e.y; c.z = e.z; c.fall = 0; this.#clear(e.x, e.z); this.setPalms(); this.tag(p); this.mapOld = true; for (let i = 0; i < 14; i++) this.bit(e.x, e.y + 1, e.z, { c: '#e9dcff', a: 0.6, b: 2, life: 0.8, vx: (Math.random() - 0.5) * 6, vy: Math.random() * 4, vz: (Math.random() - 0.5) * 6 }); }
  /** A cannon that was thrown or dragged has come to rest. */
  settled(c) { this.#clear(c.x, c.z); this.setPalms(); this.mapOld = true; }
  /** The dotted aim guide. The half nearer to the cannon is see-through, so it does not cover what you aim at. */
  dots(list) { if (this.veil > 0.5 && list.length) { const [x, , z] = list[0], i = list.findIndex(p => Math.hypot(p[0] - x, p[2] - z) > 30); if (i > 0) list = list.slice(0, i); } const n = Math.min(list.length, 220), half = n >> 1; this.#dotsIn(this.faint, list, 0, half); this.#dotsIn(this.dotted, list, half, n); }
  #dotsIn(d, list, from, to) { const o = this.tmp; o.rotation.set(0, 0, 0); d.count = to - from; for (let i = from; i < to; i++) { o.position.set(...list[i]); o.scale.setScalar((0.17 + 0.006 * Math.min(i, 120)) * (this.above ? Math.max(1, this.w.SIZE / 90) : 1)); o.updateMatrix(); d.setMatrixAt(i - from, o.matrix); } d.instanceMatrix.needsUpdate = true; d.visible = to > from; }
  /** A small picture of what is on the screen, [after] seconds from now. */
  photo(wide, tell, after = 0) { this.snap = { wide, tell, at: this.time + after }; }
  /** Where your last shot came down. */
  flag(at) { this.flagged = at; }
  /** Somebody drove a bit: the cannon rolls after where the host has it. */
  drove(p) { const c = this.cannons.get(p.id); c.goal = { x: p.x, z: p.z }; this.#clear(p.x, p.z); this.mapOld = true; const u = Math.random() * 2 - 1; if (Math.random() < 0.6) this.bit(c.x + u, c.y + 0.2, c.z - u, { c: '#d8c49a', a: 0.3, b: 1.1, life: 0.6, vy: 0.7, vx: u }); }
  aim(id, yaw, pitch) { const c = this.cannons.get(id); if (c) { c.toYaw = yaw; c.toPitch = pitch; } }

  // ------------------------------------------------ showing a shot
  /** Which way over the ground a cannon points: on a slope that is not just its yaw. */
  #way(c) { const d = points(this.w, c, c.yaw, 0), l = Math.hypot(d.x, d.z) || 1; return [d.x / l, d.z / l]; }
  /** One step of the Terrain Laser: everything in it happens at once, and the camera stays with the cannon. */
  burn(o, told) { const seen = this.seen; this.run = { ...o, t: 0, at: 0, told, quick: true, kill: null }; this.cutting = true; const all = this.batch = {}; try { for (const e of o.ev) this.#event(e); } finally { this.batch = null; if (all.roof) this.#roof(all.roof); if (all.shelf) this.#shelf(); /* (once, after all the bites) */ this.cutting = false; this.run = null; this.seen = seen; } const now = performance.now(); if (this.owed && now - this.rested > 1000) this.rest(); else if (this.chips && now - (this.chipped || 0) > 450) this.#chip(); }
  show(shot, told, quick) { for (const c of this.cannons.values()) if (c.goal) { c.x = c.goal.x; c.z = c.goal.z; c.goal = null; } this.run = { ...shot, t: 0, at: 0, told, quick, kill: quick ? null : kill(shot) }; this.balls = []; this.seen = this.lead = null; if (!quick) { this.mode = 'shot'; this.focus = null; } else if (shot.by) this.focus = shot.by; this.track = null; this.boring = this.exit = this.pack = null; const from = this.cannons.get(shot.by); if (from) this.way = this.#way(from); this.watch = INSTANT.has(weapon(shot.w).kind) && shot.w !== 'push' ? shot.by : null; this.wide_ = shot.env === 'tide' ? { x: 0, z: 0, r: 66, y: 34, at: 0 } : shot.env === 'twister' ? { x: this.w.twist.x, z: this.w.twist.z, r: 88, y: 30, at: 22 } : shot.env === 'erupt' ? { x: this.w.lava.x, z: this.w.lava.z, r: 82, y: 44, at: 9 } : shot.env === 'raid' ? { ...over(shot), r: 100, y: 64, at: 6 } : null; if (shot.env === 'frost' || shot.env === 'desert') this.seen = V(this.look.x, this.look.y, this.look.z); }      // with nothing flying, the camera stays with the cannon
  #event(e) {
    const w = this.w, p = e.p && w.players.find(p => p.id === e.p), c = e.p && this.cannons.get(e.p); if (this.shots.event(e, p, c)) { this.run.told(e, p); return; }
    if (e.k === 'ball') { const raid = this.run.env === 'raid', b = this.shots.ball(e, raid ? 'bomb' : this.run.w, this.count = (this.count || 0) + 1); if (raid) { b.m.scale.setScalar(1.5); sound.gun('bomb', 0.8); } this.stage.add(b.m); this.balls.push({ ...b, e, from: this.run.t, puff: 0 }); }
    else if (e.k === 'load') { const r = this.run; r.thuump = sound.launcher((THUUMP - r.t) / (r.quick ? QUICK : 1)); }      // so many seconds from now it has to be at its loudest
    else if (e.k === 'shot') { if (!this.run.thuump) sound.shot(); c.kick = 1; this.shake = Math.max(this.shake, 0.25); const d = points(w, c, c.yaw, c.pitch), m = muzzle(w, c, c.yaw, c.pitch), a = V(m.x + d.x * 0.2, m.y + d.y * 0.2, m.z + d.z * 0.2); this.gunner = c; if (this.run.w === 'keg') this.shots.blast(a, d); else for (let i = 0; i < 14; i++) this.bit(a.x, a.y, a.z, { c: i < 5 ? '#ffd060' : '#f1ede6', a: 0.5, b: 2.2, life: 0.4 + Math.random() * 0.7, vx: d.x * 5 * Math.random() + Math.random() - 0.5, vy: d.y * 5 * Math.random() + 0.6, vz: d.z * 5 * Math.random() + Math.random() - 0.5 }); }
    else if (e.k === 'plane') { if (this.war) this.war.raid(e); }
    else if (e.k === 'boom') {
      const top = w.liquid(e.x, e.z); if (top != null && top > e.y) e = { ...e, y: top };      // deep in the lava or the sea: it is seen where it breaks the surface
      if (this.war) this.war.blast(e.x, e.y, e.z, e.r); sound.boom(e.r); if (navigator.vibrate) try { navigator.vibrate(e.r * 12 | 0); } catch (x) {} this.shake = Math.max(this.shake, 0.12 * e.r); this.seen = V(e.x, e.y, e.z); const n = 10 + e.r * 3, rnd = () => (Math.random() - 0.5) * 2;
      this.bit(e.x, e.y + 0.5, e.z, { c: '#fff6c8', a: e.r, b: e.r * 2.6, life: 0.18 });
      for (let i = 0; i < n; i++) this.bit(e.x + rnd() * e.r * 0.3, e.y + 0.4, e.z + rnd() * e.r * 0.3, { c: ['#ffd84a', '#ff9a1f', '#ff5a1f'][i % 3], c2: '#4a4040', a: e.r * 0.35, b: e.r * 0.9, life: 0.5 + Math.random() * 0.8, vx: rnd() * e.r, vy: 1 + Math.random() * e.r * 1.2, vz: rnd() * e.r });
      for (let i = 0; i < n; i++) this.bit(e.x, e.y + 0.4, e.z, { look: 'hard', c: ['#5a3a1c', '#7a5226', '#3d2812'][i % 3], a: 0.15 + Math.random() * 0.35, life: 1.4, g: 18, vx: rnd() * e.r * 1.8, vy: 6 + Math.random() * e.r * 2, vz: rnd() * e.r * 1.8 });
    } else if (e.k === 'splash') { const hot = e.y > 0 && !w.water; if (hot) sound.sizzle(); else { sound.splash(); if (!hot) this.ripple(e.x, e.z); } this.seen = V(e.x, e.y, e.z); for (let i = 0; i < 26; i++) this.bit(e.x, e.y + 0.1, e.z, { c: hot ? i % 3 ? '#ffb02e' : '#ff5a1f' : i % 3 ? '#eafcff' : '#8fdcf0', a: 0.4, b: 0.9, life: 1.1, g: 16, vx: (Math.random() - 0.5) * 5, vy: 5 + Math.random() * 8, vz: (Math.random() - 0.5) * 5 }); }
    else if (e.k === 'puff' && e.s) { sound.puff(); for (let i = 0; i < 9; i++) this.bit(e.x, e.y, e.z, { c: i % 2 ? '#ffe9a8' : '#ffb84a', a: 0.22, b: 0.5, life: 0.35, vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 9, vz: (Math.random() - 0.5) * 9 }); }
    else if (e.k === 'puff') { sound.puff(); for (let i = 0; i < 14; i++) this.bit(e.x, e.y + 1, e.z, { c: i % 2 ? '#e9dcff' : '#ffffff', a: 0.6, b: 2.4, life: 0.8, vx: (Math.random() - 0.5) * 7, vy: Math.random() * 4, vz: (Math.random() - 0.5) * 7 }); }
    else if (e.k === 'edit' && e.e.k === 'gust') {      // trees fly to where they stand now
      const was = w.palms.map(p => p.up && [p.x, w.at(p.x, p.z), p.z]); w.edit(e.e); w.palms.forEach((p, i) => { delete p.to; if (e.e.in) { if (was[i] && !p.up) { p.fly = was[i]; p.to = [e.e.x, e.e.y + 5, e.e.z]; p.late = Math.hypot(was[i][0] - e.e.x, was[i][2] - e.e.z) / 32; } } else if (was[i] && (p.x !== was[i][0] || p.z !== was[i][2])) { p.fly = was[i]; p.late = Math.hypot(was[i][0] - e.e.x, was[i][2] - e.e.z) / 70; } }); this.flying = 0; this.mapOld = true; if (this.war && e.e.in) this.war.blast(e.e.x, e.e.y, e.e.z, e.e.r); else if (this.war) for (const d of [12, 26, 40]) this.war.blast(e.e.x + e.e.dx * d, w.at(e.e.x + e.e.dx * d, e.e.z + e.e.dz * d), e.e.z + e.e.dz * d, d * 0.5); }
    else if (e.k === 'edit') { if (e.e.k === 'rod') { w.edit(e.e); this.shots.rods(); return; } const old = (e.e.k === 'column' || e.e.k === 'wall' || e.e.k === 'cone') && w.h.slice(), was = old && w.players.map(p => w.at(p.x, p.z, p.y)); if (e.e.k === 'tide') { w.edit(e.e); for (const q of w.players) { q.y += e.e.d; const a = this.cannons.get(q.id); a.y += e.e.d; } this.ground(); this.swell = -e.e.d; this.stage.position.y = this.swell; this.run.told(e, p); return; }
      const dry = e.e.k === 'hole' && w.at(e.e.x, e.e.z) > 0; if (e.e.k === 'pour' && this.molten.land(e.e)) { this.run.told(e, p); return; } this.molten.end(); w.edit(e.e); if (dry && e.e.y != null) this.#hurl(e.e, this.cutting || !!e.e.s); if (this.war) this.war.dug(e.e); if (e.e.k === 'clear') { this.run.told(e, p); return; } const wide = w.fell.length ? { ...e.e, r: Math.max(e.e.r, ...w.fell.map(f => Math.hypot(f.x - e.e.x, f.z - e.e.z) + 1)) } : e.e; const cut = w.fell.filter(f => f.way > 0.3), now = cut.map(f => w.h[f.k]); cut.forEach(f => { w.h[f.k] = f.from; }); const laser = this.cutting; this.cutting = laser || !!e.e.s; this.ground(wide); this.cutting = laser; if (!laser && e.e.s && this.owed && performance.now() - this.rested > 1000) this.rest(); cut.forEach((f, i) => { w.h[f.k] = now[i]; }); if (cut.length) this.#topple(cut, wide); else if (w.fell.length > 2) this.#crash(w.fell);
      if (dry && w.at(e.e.x, e.e.z) < 0) { this.ripple(e.e.x, e.e.z); for (let i = 0; i < 16; i++) { const a = i * 0.39, r = e.e.r * 0.8; this.bit(e.e.x + Math.sin(a) * r, 0.2, e.e.z + Math.cos(a) * r, { c: i % 2 ? '#eafcff' : '#8fdcf0', a: 0.5, b: 1.1, life: 0.9, g: 9, vx: -Math.sin(a) * 4, vy: 3 + Math.random() * 2, vz: -Math.cos(a) * 4 }); } }      // the sea rushes in
      if (old) { sound.rumble(); this.rise = { f: 0, at: e.e, spots: [], gain: w.players.map((p, i) => w.at(p.x, p.z, p.y) - was[i]) }; for (let k = 0; k < old.length; k++) if (old[k] !== w.h[k]) this.rise.spots.push([k, old[k]]); this.#grow(0); } }
    else if (e.k === 'tide') { sound.rumble(); sound.splash(); }
    else if (e.k === 'held') sound.howl();
    else if (e.k === 'twister') { w.twist.off = !e.on; w.calm = e.on ? 9 : 0; w.wind = e.wind; sound.howl(); if (e.on) sound.rumble(); }
    else if (e.k === 'blizzard') { w.blizzard = e.on; w.calm = e.on ? 0 : 9; sound.howl(); if (e.on) sound.rumble(); }
    else if (e.k === 'keg') { w.kegs[e.i].up = 0; this.setKegs(); }
    else if (e.k === 'fling') { sound.whirl(); for (let i = 0; i < 12; i++) this.bit(e.x, e.y, e.z, { c: '#f1f6fa', a: 0.6, b: 2.4, life: 0.8, vx: (Math.random() - 0.5) * 12, vy: 3 + Math.random() * 6, vz: (Math.random() - 0.5) * 12 }); }
    else if (e.k === 'flow') this.#pour(e);
    else if (e.k === 'breach') { this.shake = 1.4; sound.impact(); sound.rumble(); for (let i = 0; i < 26; i++) this.bit(e.x + Math.random() * 8 - 4, e.y + Math.random() * 5, e.z + 6 + Math.random() * 6, { look: 'hard', c: i % 2 ? '#a8a49c' : '#7d7a74', a: 0.5 + Math.random() * 1.1, life: 2.6, g: 14, vx: Math.random() * 14 - 7, vy: 4 + Math.random() * 12, vz: 6 + Math.random() * 16 }); for (let i = 0; i < 8; i++) this.bit(e.x + Math.random() * 8 - 4, e.y + Math.random() * 6, e.z + 9, { c: '#d9d5cc', a: 3, b: 10, life: 2.4, vx: Math.random() * 6 - 3, vy: 2, vz: 4 + Math.random() * 6 }); }
    else if (e.k === 'flood') { this.molten.rush(e); if (e.b) { this.shake = Math.max(this.shake, 1); if (!this.run.quick) this.wide_ = { x: e.x * 0.5, z: (e.z + 50) / 2, r: 112, y: 62, at: 8 }; } }
    else if (e.k === 'erupt') { this.molten.erupt(e); this.shake = 1.1; sound.impact(); }
    else if (e.k === 'drop') { p.y = e.y; }
    else if (e.k === 'heal') { sound.gulp(); p.hp = e.hp; this.tag(p); for (let i = 0; i < 16; i++) this.bit(c.x + Math.random() * 3 - 1.5, c.y + 0.5, c.z + Math.random() * 3 - 1.5, { look: 'hard', c: i % 2 ? '#7dff9a' : '#ffe08a', a: 0.28, life: 1.3, vy: 2 + Math.random() * 3 }); }
    else if (e.k === 'shield') { if (e.on) sound.puff(); else { sound.clang(); for (let i = 0; i < 20; i++) this.bit(c.x, c.y + 1, c.z, { look: 'hard', c: i % 2 ? '#8fe0ff' : '#3f9bff', a: 0.3, life: 0.9, g: 9, vx: (Math.random() - 0.5) * 12, vy: Math.random() * 8, vz: (Math.random() - 0.5) * 12 }); } p.shield = e.on; this.tag(p); }
    else if (e.k === 'broad') { sound.broadside(); this.seen = V(e.x, e.y, e.z); const s = this.ship.position; for (let i = 0; i < 24; i++) this.bit(s.x + Math.random() * 8 - 4, 3 + Math.random() * 2, s.z + Math.random() * 8 - 4, { c: i % 4 ? '#f1ede6' : '#ffb040', a: 1.2, b: 5, life: 1.6, vy: 1.5 }); for (let i = 0; i < 12; i++) this.bit(e.x, e.y + 0.5, e.z, { c: '#ff4a3a', a: 0.6, b: 1.8, life: 1.6, vx: Math.random() - 0.5, vy: 4 + Math.random() * 5, vz: Math.random() - 0.5 }); }
    else if (e.k === 'hurt') { p.hp = e.hp; this.tag(p); }
    else if (e.k === 'gold') { p.gold += e.gold; }
    else if (e.k === 'lost') { sound.lost(); p.hp = 0; p.shield = false; p.lives = e.lives; this.tag(p); c.gone = true; for (let i = 0; i < 24; i++) this.bit(c.x, c.y + 1, c.z, { look: 'hard', c: i % 3 ? color(p, this.w.players) : '#e0a92b', a: 0.4, life: 1.5, g: 14, vx: (Math.random() - 0.5) * 12, vy: 5 + Math.random() * 9, vz: (Math.random() - 0.5) * 12 }); }
    else if (e.k === 'move') { this.arrive(p, e); this.seen = V(e.x, e.y + 1, e.z); }
    else if (e.k === 'chest') { sound.coin(); for (let i = 0; i < 22; i++) this.bit(e.x, w.at(e.x, e.z) + 0.5, e.z, { look: 'hard', c: i % 2 ? '#ffd23e' : '#fff0a0', a: 0.35, life: 1.4, g: 15, vx: (Math.random() - 0.5) * 7, vy: 6 + Math.random() * 7, vz: (Math.random() - 0.5) * 7 }); }
    else if (e.k === 'hide') { w.chests[e.i] = e.c; this.setChests(); this.mapOld = true; }
    this.run.told(e, p);
  }
  #play(dt) {
    const r = this.run; r.t += dt; while (r.at < r.ev.length && r.ev[r.at].t <= r.t) this.#event(r.ev[r.at++]);
    let lead = null;
    for (const b of this.balls.slice()) {
      const f = (r.t - b.e.t) * (b.e.rate || 30), i = Math.floor(f), q = b.e.pts, last = q.length / 3 - 1, a = Math.min(i, last) * 3, c = Math.min(i + 1, last) * 3, k = Math.min(1, f - i); b.m.position.set(mix(q[a], q[c], k), mix(q[a + 1], q[c + 1], k), mix(q[a + 2], q[c + 2], k)); if (f > 0) this.shots.turn(b, f, { x: q[c] - q[a], y: q[c + 1] - q[a + 1], z: q[c + 2] - q[a + 2] }, dt);
      if (b.trail && (b.puff -= dt) < 0) { b.puff = this.balls.length > 24 ? 0.16 : this.balls.length > 6 ? 0.09 : 0.035; const s = b.m.position, [c, c2, a, z] = b.trail; this.bit(s.x, s.y, s.z, { c, c2, a, b: z, life: 0.7 }); }
      if (f >= last) { this.stage.remove(b.m); this.balls.splice(this.balls.indexOf(b), 1); this.seen = b.m.position.clone(); if (this.pack && piece(b)) this.pack.down.push({ p: this.seen, left: 1 }); } else if (!lead && !FALLS.has(b.e.kind) && !b.e.kind.startsWith('star')) lead = { rod: b.kind === 'rod' || b.kind === 'rock', p: b.m.position, d: V(q[c] - q[a], q[c + 1] - q[a + 1], q[c + 2] - q[a + 2]) };
    }
    this.lead = lead; if (r.t >= r.end) { for (const b of this.balls) this.stage.remove(b.m); this.balls = []; this.run = null; this.lead = this.seen = null; if (r.done) r.done(); }
  }

  /** What flies is heard: how far it is from the eye, how fast, and whether it comes or goes. */
  #whoosh(pace) {
    const list = [], e = this.eye, a = this.look, l = Math.hypot(a.x - e.x, a.z - e.z) || 1, rx = -(a.z - e.z) / l, rz = (a.x - e.x) / l;
    for (const b of this.balls) { const p = b.m.position, q = b.e.pts, k = b.e.rate || 30, n = q.length / 3 - 1; if (n < 1) continue; const i = Math.max(0, Math.min(n - 1, Math.floor((this.run.t - b.e.t) * k))) * 3, vx = (q[i + 3] - q[i]) * k, vy = (q[i + 4] - q[i + 1]) * k, vz = (q[i + 5] - q[i + 2]) * k, dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, far = Math.hypot(dx, dy, dz) || 1; list.push({ id: b.n, kind: b.open != null ? 'shovels' : b.kind.split('/')[0], far, speed: Math.hypot(vx, vy, vz), near: b === this.led ? 0 : -(vx * dx + vy * dy + vz * dz) / far, down: -vy, side: (dx * rx + dz * rz) / far }); }
    const r = this.lead && this.balls.find(b => b.m.position === this.lead.p); this.led = r || null; this.airy = list.length > 0; sound.air(list, pace);      // (the camera flies along with one of them: that one neither comes nor goes)
  }

  // ------------------------------------------------ every picture
  /** True while time stands still before a killing shot lands. */
  get frozen() { const k = this.run && this.run.kill; return !!k && k.f != null && k.f < 1; }
  /** How fast time goes: almost not at all while the camera goes once around the ball and the cannon it is about to hit. */
  #pace(raw) {
    const r = this.run, k = r && r.kill; if (r && r.quick) return QUICK; if (!k || k.f >= 1) return 1;
    if (k.f == null) {
      if (r.t >= k.at || r.t + raw < k.at) return 1; this.#play(Math.max(0, k.at - r.t)); if (this.run !== r) return 1; const c = this.cannons.get(k.p); if (k.x == null) { k.x = c.x; k.y = c.y + 1; k.z = c.z; } const ball = k.lava ? [k.x, k.y, k.z] : r.ev.filter(e => e.k === 'ball' && e.pts.length > 5).map(e => e.pts.slice(Math.max(0, Math.min(e.pts.length / 3 - 1, Math.round((k.at - e.t) * (e.rate || 30)))) * 3).slice(0, 3)).sort((a, b) => Math.hypot(a[0] - k.x, a[2] - k.z) - Math.hypot(b[0] - k.x, b[2] - k.z))[0] || [k.x, k.y, k.z];
      k.mid = V((ball[0] + c.x) / 2, Math.max((ball[1] + c.y + 1) / 2, c.y + 0.8), (ball[2] + c.z) / 2); k.wide = Math.max(7.5, Math.hypot(ball[0] - c.x, ball[2] - c.z) * 1.1 + 5); k.f = 0; k.from = Math.atan2(this.eye.x - k.mid.x, this.eye.z - k.mid.z); k.far = Math.hypot(this.eye.x - k.mid.x, this.eye.z - k.mid.z); k.high = this.eye.y; k.look = this.look.clone(); sound.slowmo(KILL_S);
    }
    k.f = Math.min(1, k.f + Math.min(raw, 0.25) / KILL_S); return 0.035;
  }
  /** Once around, then it stays there and watches what happens. */
  #killCamera(k, dt) {
    const f = k.f, turn = f * f * (3 - 2 * f), near = Math.min(1, f * 5), a = k.from + turn * Math.PI * 2, away = mix(k.far, k.wide, near * near * (3 - 2 * near)), m = k.mid; k.a = a; const den = this.w.inside(m.x, m.z, m.y); let far = away; if (den) for (let d = 1; d <= away; d += 0.5) if (this.w.solid(m.x + Math.sin(a) * d, m.y + 2, m.z + Math.cos(a) * d, 0.5)) { far = Math.max(1, d - 0.5); break; } k.reach = Math.min(far, mix(k.reach ?? far, far, 0.15)); if (den) far = k.reach; const x = m.x + Math.sin(a) * far, z = m.z + Math.cos(a) * far; let y = m.y + 2.6;
    for (const q of den ? [] : [0.35, 0.65, 1]) y = Math.max(y, m.y + (this.w.at(mix(m.x, x, q), mix(m.z, z, q), 99) + 1.4 - m.y) / q);      // over a hill that would stand in the way
    y = Math.min(y, m.y + 14); k.high = f < 1 ? mix(k.high, y, 1 - Math.exp(-7 * dt)) : mix(k.high, y + 2, 1 - Math.exp(-2 * dt)); this.eye.set(x, den ? Math.min(Math.max(m.y + 2, this.w.at(x, z, m.y) + 1.2), this.w.ground(x, z, m.y).c - 0.6) : Math.max(k.high, this.w.at(x, z, 99) + 1.2), z); k.look.lerp(m, 1 - Math.exp(-9 * dt)); this.look.copy(k.look);
  }
  frame(dt) {
    const raw = dt, pace = this.#pace(raw); dt = Math.min(dt, 0.05) * pace; this.time += dt; if (this.run) this.#play(Math.min(raw, 0.25) * pace); if (this.run || this.airy) this.#whoosh(pace);      // keeps to real time on a slow phone too, or its replays fall behind the match
   
    // A phone that cannot keep up gets a less sharp picture, then no shadows.
    this.slow = raw > 0.03 && raw < 0.5 ? this.slow + 1 : Math.max(0, this.slow - 2); if (this.slow > 60) { this.slow = 0; if (this.sharp > 1) { this.sharp = Math.max(1, this.sharp - 0.4); this.fit(); } else if (this.sun.castShadow) this.sun.castShadow = false; }
    this.shots.frame(Math.min(raw, 0.25) * pace, raw); if (this.flying != null && this.w) { this.flying += dt; if (this.flying > 2.2) { this.flying = null; for (const p of this.w.palms) delete p.fly; } this.setPalms(); } this.#slide(dt); if (this.stones) this.stones.step(dt); if (this.war) this.war.step(dt); this.#storm(dt); if (this.swell) { const v = 0.62 * dt * (1 + 0.5 * Math.sin(this.time * 2)); this.swell = Math.abs(this.swell) <= v ? 0 : this.swell - Math.sign(this.swell) * v; this.stage.position.y = this.swell; } { const d = (this.w ? this.w.sunk : 0) - this.swell; this.bed.position.y = -d; this.water.material.uniforms.floor_.value = d - BED; }      /* on High Tide the bottom of the sea sinks with the land */ if (this.funnel) this.#whirl(dt);
    if (this.rise) this.#grow(Math.min(raw, 0.25)); if (this.w) this.molten.frame(dt, Math.min(raw, 0.25) * pace); if (this.w && this.w.parts && this.mere && this.mere.live.length) this.#seep(dt);
    if (this.w) for (const p of this.w.players) {
      const c = this.cannons.get(p.id); if (c.toYaw != null) { c.yaw = turnTo(c.yaw, c.toYaw, Math.min(1, dt * 14)); c.pitch = mix(c.pitch, c.toPitch, Math.min(1, dt * 14)); }
      if (c.goal) { const k = Math.min(1, dt * 11); c.x = mix(c.x, c.goal.x, k); c.z = mix(c.z, c.goal.z, k); if (Math.hypot(c.x - c.goal.x, c.z - c.goal.z) < 0.004) { c.x = c.goal.x; c.z = c.goal.z; c.goal = null; } }
      if (this.shots.glides.has(p.id)) c.kick = 0; else if (c.y > p.y + 0.02) { c.fall = (c.fall || 0) + 22 * dt; c.y = Math.max(p.y, c.y - c.fall * dt); } else { c.fall = 0; c.y = mix(c.y, p.y, Math.min(1, dt * 8)); } c.kick = Math.max(0, c.kick - dt * 3); c.g.visible = !c.gone; if (p.lives > 0 && p.hp > 0) c.gone = false;
      const u = seat(this.w, c.x, c.z, c.y); c.tilt = Math.max(c.pitch, lowest(this.w, c, c.yaw)); c.g.position.set(c.x, c.y, c.z); c.g.quaternion.setFromUnitVectors(V(0, 1, 0), V(u.x, u.y, u.z)); if (c.spin) c.g.rotateX(c.spin); c.base.rotation.y = c.yaw; c.arm.rotation.x = -c.tilt; c.arm.position.set(0, 1.3 - 0.55 * c.kick * c.kick * Math.sin(c.tilt), -0.55 * c.kick * c.kick * Math.cos(c.tilt));      // the whole cannon tilts with the ground, and the shot with it
      c.tag.visible = !(this.mode === 'aim' && this.focus === p.id); if (c.tag.visible) this.#fade(c, dt);
    }
    for (const b of this.bits) { b.age += dt; const f = b.age / b.life, s = b.s; if (f >= 1) { s.visible = false; continue; } b.vy -= b.g * dt; if (!b.g) { const k = 1 - 1.8 * dt; b.vx *= k; b.vy *= k; b.vz *= k; } s.position.x += b.vx * dt; s.position.y += b.vy * dt; s.position.z += b.vz * dt; s.scale.setScalar(mix(b.a, b.b, Math.sqrt(f))); s.material.opacity = (b.g ? Math.min(1, 3 - 3 * f) : 1 - f * f) * Math.max(0, Math.min(1, (s.position.distanceTo(this.eye) - s.scale.x * 0.6) / 7));      // thin right at the camera, so smoke never fills the screen
      if (b.c2 !== b.c) s.material.color.set(b.c).lerp((this.tint ||= new T.Color()).set(b.c2), Math.min(1, f * 1.6)); }
    this.bits = this.bits.filter(b => b.s.visible);
    this.#alive(dt); this.#camera(Math.min(raw, pace < 1 ? 0.25 : 0.05)); this.#near(); this.water.material.uniforms.time.value = this.time; if (this.code && this.code.visible) { this.code.material.uniforms.time.value = this.time; this.code.position.copy(this.cam.position); } this.water.material.uniforms.eye.value.copy(this.cam.position); this.sky.position.copy(this.cam.position); this.#shade(raw); this.gl.render(this.scene, this.cam);
    if (this.snap && this.time >= this.snap.at) { const { wide, tell } = this.snap, from = this.gl.domElement, c = document.createElement('canvas'); this.snap = null; try { c.width = wide; c.height = Math.round(wide * from.height / from.width); c.getContext('2d').drawImage(from, 0, 0, c.width, c.height); tell(c.toDataURL('image/jpeg', 0.55)); } catch (e) {} }
  }
  /** The shadows are as much to draw as the whole picture, and most of the time nothing moves that has one. So they are drawn anew when something does, or the light goes along with the camera, and every quarter of a second anyway. */
  #shade(raw) {
    const s = this.sun, t = s.target.position, f = v => Math.round(v * 500); this.age += raw; let now = [t.x, t.z, s.position.x, s.position.y, s.shadow.camera.right, s.castShadow].join(); for (const c of this.cannons.values()) now += '|' + [f(c.x), f(c.y), f(c.z), f(c.yaw), f(c.tilt || 0), f(c.kick), f(c.spin || 0), c.g.visible].join();
    const busy = this.run || this.cast || this.flying != null || this.rise || this.swell || this.slides && this.slides.length || this.shots.fx.length || this.molten.wave || this.stones && this.stones.moving; if (busy || now !== this.shaded || this.age > (this.war ? 0.045 : 0.25)) { this.gl.shadowMap.needsUpdate = true; this.shaded = now; this.cast = false; this.age = 0; }
  }
  /** The lava runs. The camera stays where it is: no show of it. */
  #pour(e) {
    this.molten.pour(e); sound.sizzle();
  }
  /** A tower comes up out of the ground instead of just being there. Only the picture: the rules have it at full height at once. */
  #grow(dt) {
    const r = this.rise, pos = this.geo.attributes.position; r.f = Math.min(1, r.f + dt / 1.1); const f = r.f * r.f * (3 - 2 * r.f); for (const [k, y] of r.spots) pos.array[k * 3 + 1] = mix(y, this.w.h[k], f); pos.needsUpdate = true;
    this.w.players.forEach((p, i) => { if (r.gain[i] > 0.05) this.cannons.get(p.id).y = p.y = this.w.at(p.x, p.z, p.y) - r.gain[i] * (1 - f); }); this.shake = Math.max(this.shake, 0.2);
    for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, x = r.at.x + Math.sin(a) * 3.6, z = r.at.z + Math.cos(a) * 3.6; this.bit(x, this.w.at(x, z) + 0.3, z, { c: '#a98a5c', a: 0.6, b: 2, life: 0.8, vx: Math.sin(a) * 2, vy: 1.5, vz: Math.cos(a) * 2 }); }
    if (r.f >= 1) this.rise = null;
  }
  /** Behind a cannon, as far away as it goes with nothing but air in between: in a hole or against a hill it comes nearer and looks from higher up. */
  #behind(c, d, u, away) {
    const free = e => { for (let f = 0.15; f <= 1; f += 0.085) { const x = mix(c.x, e.x, f), z = mix(c.z, e.z, f); if (this.w.solid(x, mix(c.y + 1.6, e.y, f), z, 0.6 * f)) return false; } return true; };
    let e; for (let f = 1; f > 0.25; f -= 0.125) for (const up of this.w.inside(c.x, c.z, c.y) ? [5, 3, 8] : [5, 8]) { const back = 8.2 * away * f, high = up * (away * f + (1 - f) * 0.8); e = V(c.x - d.x * back + u.x * high, c.y - d.y * back + u.y * high, c.z - d.z * back + u.z * high); if (free(e)) return e; } if (this.w.inside(c.x, c.z, c.y)) return V(c.x - d.x * 2.5, c.y + 3, c.z - d.z * 2.5); return V(c.x - d.x * 2.2 + u.x * 9, c.y - d.y * 2.2 + u.y * 9, c.z - d.z * 2.2 + u.z * 9);
  }
  /** Whether nothing of the mountain is between two spots. */
  #open(a, b) { const n = Math.ceil(a.distanceTo(b) / 1.2); for (let i = 1; i < n; i++) { const f = i / n; if (this.w.solid(mix(a.x, b.x, f), mix(a.y, b.y, f), mix(a.z, b.z, f))) return false; } return true; }
  /** In the cave the camera comes as close to what it looks at as the walls make it. */
  #clearWay(from, eye) { const w = this.w; if (!w.roofs || !w.inside(from.x, from.z, from.y)) return; const d = Math.hypot(eye.x - from.x, eye.y - from.y, eye.z - from.z); let good = 0.5; for (let s = 1; s <= d; s += 0.5) { const f = s / d; if (w.solid(mix(from.x, eye.x, f), mix(from.y, eye.y, f), mix(from.z, eye.z, f), 0.6)) break; good = s; } if (good + 0.5 < d) { const f = good / d; eye.set(mix(from.x, eye.x, f), mix(from.y, eye.y, f), mix(from.z, eye.z, f)); } }
  /** From where the camera is to behind the next cannon, in one move: over the hills between, turning the short way round. */
  #glide(dt, eye, look) {
    let g = this.going; const turn = (a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; return { yaw: Math.atan2(x, z), up: Math.asin(y / l) }; };
    if (!g) { const a = this.eye.clone(), d = a.distanceTo(eye); let lift = Math.min(9, d * 0.09); for (let i = 1; i < 20; i++) { const f = i / 20; lift = Math.max(lift, (Math.max(0, this.w.at(mix(a.x, eye.x, f), mix(a.z, eye.z, f), 99)) + 4 - mix(a.y, eye.y, f)) / (4 * f * (1 - f))); } const from = turn(a, this.look), swing = Math.abs(turnTo(0, turn(eye, look).yaw - from.yaw, 1)); g = this.going = { a, t: 0, long: clamp(0.8 + d / 110 + swing * 0.32, 1, 2.3), lift: Math.min(lift, 60), from }; }
    g.t += dt; const u = Math.min(1, g.t / g.long), f = u * u * u * (u * (u * 6 - 15) + 10), to = turn(eye, look), yaw = turnTo(g.from.yaw, to.yaw, f), up = mix(g.from.up, to.up, f); if (u >= 1) this.going = null; if (u >= 1) return f;
    eye.set(mix(g.a.x, eye.x, f), mix(g.a.y, eye.y, f) + g.lift * 4 * f * (1 - f), mix(g.a.z, eye.z, f)); look.set(eye.x + Math.sin(yaw) * Math.cos(up) * 18, eye.y + Math.sin(up) * 18, eye.z + Math.cos(yaw) * Math.cos(up) * 18); return f;
  }
  /** A shot that has come apart: the camera goes back until all of its pieces are in the picture, those too that came down a moment ago, and goes along with them. When the last one is down it stays where it is. */
  #pieces(run, dt) {
    const w = this.w, list = run.env ? [] : this.balls.filter(piece); if (!list.length) return !!this.pack; if (w.roofs && list.some(b => w.inside(b.m.position.x, b.m.position.z, b.m.position.y))) return !!this.pack;      // (in the cave there is no room to go back)
    const k = this.pack ||= { down: [], e: 0.3 }; k.down = k.down.filter(q => (q.left -= dt) > 0); const go = V(0, 0, 0); for (const b of list) { const p = b.m.position; if (b.was) { go.x += (p.x - b.was.x) / list.length; go.y += (p.y - b.was.y) / list.length; go.z += (p.z - b.was.z) / list.length; } b.was = p.clone(); } for (const v of [this.eye, this.look]) v.add(go);
    const spots = [...list.map(b => b.m.position), ...k.down.map(q => q.p)], [a, b] = this.way || [0, 1], tall = Math.tan(this.cam.fov * Math.PI / 360) * 0.72, side = tall * this.cam.aspect * 1.1, mid = V(0, 0, 0); for (const q of 'xyz') { let lo = Infinity, hi = -Infinity; for (const p of spots) { lo = Math.min(lo, p[q]); hi = Math.max(hi, p[q]); } mid[q] = (lo + hi) / 2; }
    const view = e => { const c = Math.cos(e), s = Math.sin(e), f = V(a * c, -s, b * c), up = V(a * s, c, b * s); let far = this.wide_ ? Math.max(13, this.wide_.r * 0.8) : 13; for (const p of spots) { const x = p.x - mid.x, y = p.y - mid.y, z = p.z - mid.z, in_ = x * f.x + y * f.y + z * f.z; far = Math.max(far, Math.abs(x * b - z * a) / side - in_, Math.abs(x * up.x + y * up.y + z * up.z) / tall - in_); } far = Math.min(far, 320); return V(mid.x - f.x * far, mid.y - f.y * far, mid.z - f.z * far); };
    const open = eye => { for (let n = 1; n < 12; n++) { const t = n / 12; if (w.solid(mix(mid.x, eye.x, t), mix(mid.y, eye.y, t) + 0.5, mix(mid.z, eye.z, t))) return false; } return true; }; let eye = null; for (const e of [0.3, 0.55, 0.85, 1.15]) { eye = view(e); if (open(eye)) break; }      // over a hill that stands in the way
    k.eye = eye; k.look = mid; return true;
  }
  #camera(dt) {
    const run = this.run && !this.run.quick ? this.run : null;      // (a quick one is not followed: the camera stays behind the cannon, as while aiming)
    let eye, look, pace = 4, head = null; const c = this.focus && this.cannons.get(this.focus), down = this.sights && c && !run && !this.above && this.mode === 'aim', big = this.magnify, zoom = down ? 0.72 : 1 / Math.max(1, big), away = 1 / Math.min(1, big);
    if (this.zoom !== zoom) { this.zoom = Math.abs(this.zoom - zoom) < 0.002 ? zoom : mix(this.zoom, zoom, 1 - Math.exp(-9 * dt)); this.cam.fov = this.wide * this.zoom; this.cam.updateProjectionMatrix(); }
    if (!down) this.near = 0; const fresh = c && !run && this.went !== this.focus; this.went = run ? null : this.focus; if (run || this.above || down || !c) this.going = null;
    if (down) {      // iron sights: a camera just over the barrel, so its end shows at the bottom, in the very direction the ball leaves, as tilted as the cannon is. It is fixed there once it has arrived
      const d = points(this.w, c, c.yaw, c.tilt), u = points(this.w, c, c.yaw, c.tilt + Math.PI / 2), at = muzzle(this.w, c, c.yaw, c.tilt); for (const q of 'xyz') at[q] += u[q] * 1.15 - d[q] * 2.4;
      this.near = Math.min(1, this.near + dt * 2.5); const k = this.near >= 1 ? 1 : 1 - Math.exp(-20 * dt); this.eye.lerp(at, k); this.look.lerp(V(at.x + d.x * 40, at.y + d.y * 40, at.z + d.z * 40), k); this.cam.up.lerp(V(u.x, u.y, u.z), k).normalize(); this.cam.position.copy(this.eye); this.cam.lookAt(this.look); return;
    }
    if (this.above && this.w) { const [a, b] = c ? this.#way(c) : [0, 1], x = c ? c.x * 0.35 : 0, z = c ? c.z * 0.35 : 0, far = (innerWidth < innerHeight ? 95 : 72) * this.big; eye = V(x - a * far * 0.62, far, z - b * far * 0.62); look = V(x, 0, z); }
    else if (run && this.#pieces(run, dt)) { ({ eye, look } = this.pack); pace = 6; }
    else if (run && this.wide_ && this.w) { const q = this.wide_, a = Math.atan2(this.eye.x - q.x, this.eye.z - q.z) + 0.12; eye = V(q.x + Math.sin(a) * q.r, q.y, q.z + Math.cos(a) * q.r); look = V(q.x, q.at, q.z); pace = 1.6; }      // the sea comes or goes, or the twister: seen from above the shore
    else if (run && this.watch) { const q = this.cannons.get(this.watch), a = q.yaw + 2.3, y = this.w.at(q.x, q.z, q.y), far = this.w.inside(q.x, q.z, q.y) ? 8 : 15; eye = V(q.x + Math.sin(a) * far, y + 5, q.z + Math.cos(a) * far); look = V(q.x, q.y - 0.5, q.z); pace = 5; this.#clearWay(V(q.x, q.y + 1.5, q.z), eye); }
    else if (run && this.boring && (this.boring.left -= dt) > -0.2) { const q = this.boring, [a, b] = this.way || [q.dx, q.dz]; eye = V(q.x - a * 10 + b * 4.5, q.y + 3.2, q.z - b * 10 - a * 4.5); look = V(q.x, q.y + 0.3, q.z); pace = 5; this.track = null; this.#clearWay(V(q.x - q.dx * 1.5, q.y - q.dy * 1.5 + 0.5, q.z - q.dz * 1.5), eye); }      // a drill at work: stays outside and looks on
    else if (run && this.lead && this.lead.rod) {      // down with the rod or the meteor: beside it and a little over it, so the land rushes up below
      const { p } = this.lead, t = this.track, [a, b] = this.way || [0, 1], low = this.w.at(p.x, p.z), near = clamp((p.y - low) / 60, 0, 1); eye = V(p.x - a * 29 + b * 12, p.y + 10 + 10 * near, p.z - b * 29 - a * 12); look = V(p.x, p.y - 2 - 3 * near, p.z); pace = 9;
      if (!t || t.p !== p) { this.eye.copy(eye); this.look.copy(look); this.track = { p, a: t ? t.a : 0, x: p.x, y: p.y, z: p.z }; } else for (const q of 'xyz') { this.eye[q] += p[q] - t[q]; this.look[q] += p[q] - t[q]; t[q] = p[q]; } this.shake = Math.max(this.shake, 0.3); }
    else if (run && this.lead && run.w === 'keg' && run.t < THUUMP + 0.5 && this.gunner && !this.w.roofs && !(run.kill && run.t > run.kill.at - 0.3)) {      // a grenade: stays at the cannon for a moment, where the case drops and the gas drifts off
      const c = this.gunner, [a, b] = this.way = this.#way(c); eye = V(c.x - a * 6.5 + b * 5, c.y + 3.4, c.z - b * 6.5 - a * 5); look = V(c.x + a * 5, c.y + 1.4, c.z + b * 5); pace = 7; this.track = null; this.#clearWay(V(c.x, c.y + 1.5, c.z), eye); }
    else if (run && this.lead) {       // straight behind the ball on its way, at its height and level with the world, however the cannon leaned
      const { p, d } = this.lead, t = this.track, flat = Math.hypot(d.x, d.z), to = flat > 0.05 ? Math.atan2(d.x, d.z) : t ? t.a : Math.atan2(...this.way);
      if (!t || t.p !== p) this.track = { p, a: t ? t.a : to, x: p.x, y: p.y, z: p.z }; else { const x = p.x - t.x, y = p.y - t.y, z = p.z - t.z; for (const v of [this.eye, this.look]) { v.x += x; v.y += y; v.z += z; } t.x = p.x; t.y = p.y; t.z = p.z; }      // goes along with the ball, so it never lags behind or beside it
      const a = this.track.a = turnTo(this.track.a, to, 1 - Math.exp(-14 * dt)), sin = Math.sin(a), cos = Math.cos(a); this.way = [sin, cos]; const o = this.exit, back = o ? clamp(Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) + 1, 1.5, 9) : 9 /* not back into the wall it came out of */; eye = V(p.x - sin * back, p.y + 1.3 * back / 9, p.z - cos * back); look = V(p.x + sin * 9, p.y + 1.3, p.z + cos * 9); pace = 7; this.#clearWay(p, eye); }
    else if (run && this.seen) { const [a, b] = this.way || [0, 1]; eye = V(this.seen.x - a * 17, Math.max(this.seen.y, 0) + 10, this.seen.z - b * 17); look = this.seen; pace = 2.5; this.#clearWay(V(this.seen.x, this.seen.y + 1, this.seen.z), eye); }
    else if (c && this.mode !== 'spin') {       // behind the cannon, and as tilted as the ground it stands on: the cannon is always straight on the screen, and the world leans
      const d = points(this.w, c, c.yaw, 0), u = head = seat(this.w, c.x, c.z, c.y), rise = c.tilt ?? c.pitch, high = 1 + rise * (rise > 0 ? 5 : 9); eye = this.#behind(c, d, u, away); look = V(c.x + d.x * 18 + u.x * high, c.y + d.y * 18 + u.y * high, c.z + d.z * 18 + u.z * high); pace = 7;
      if (this.going || (fresh && !this.above && this.eye.distanceTo(eye) > 3 && !(this.w.roofs && (this.w.inside(eye.x, eye.z, eye.y) || this.w.inside(this.eye.x, this.eye.z, this.eye.y))))) { const f = this.#glide(dt, eye, look); head = { x: u.x * f, y: mix(1, u.y, f), z: u.z * f }; pace = 1e4; } }
    else if (this.mode === 'shot') { eye = this.eye.clone(); look = this.look.clone(); }      // between two turns: stays where the shot came down
    else { if (!this.hand) this.turned += dt * 0.07; const a = this.turned, q = this.big || 1, up = this.lift, out = 84 * q * Math.max(0.3, Math.sqrt(1.25 - up * up * 0.22)); eye = V(Math.sin(a) * out, 30 * q * up * (this.w && this.w.water ? 1.25 : 1), Math.cos(a) * out); look = V(0, 2, 0); pace = this.hand ? 14 : 2; }
    if (this.w) { const g = this.w.ground(eye.x, eye.z, eye.y); eye.y = Math.max(Math.min(eye.y, (g.c ?? Infinity) - 0.7), g.y + 1.8, 1.6); }
    const kc = run && run.kill; if (kc && kc.f != null && !(kc.f >= 1 && this.wide_) && !this.pack /* time stands still, and all the pieces stay in the picture */) { this.#killCamera(kc, dt); eye = this.eye.clone(); look = this.look.clone(); }
    if (this.w && this.w.roofs && (this.w.inside(eye.x, eye.z, eye.y) || this.w.inside(this.eye.x, this.eye.z, this.eye.y)) && !this.#open(this.eye, eye)) { this.eye.copy(eye); this.look.copy(look); }      // into the cave or out of it, not through the rock
    const k = 1 - Math.exp(-pace * dt); this.eye.lerp(eye, k); this.look.lerp(look, k); if (this.w) { const g = this.w.ground(this.eye.x, this.eye.z, this.eye.y); this.eye.y = Math.max(Math.min(this.eye.y, (g.c ?? Infinity) - 0.6), g.y + 1.2); }
    if (run && this.pack && !this.above && this.balls.length) {      // whatever bolts off: back at once, as far as it takes, or at least very fast
      const f = this.look.clone().sub(this.eye).normalize(), l = Math.hypot(f.x, f.z) || 1, r = V(-f.z / l, 0, f.x / l), u = V(r.y * f.z - r.z * f.y, r.z * f.x - r.x * f.z, r.x * f.y - r.y * f.x), tall = Math.tan(this.cam.fov * Math.PI / 360) * 0.9, side = tall * this.cam.aspect; let back = 0;
      for (const b of this.balls) if (piece(b)) { const q = b.m.position.clone().sub(this.eye), d = q.dot(f); back = Math.max(back, Math.abs(q.dot(r)) / side - d, Math.abs(q.dot(u)) / tall - d); } back = Math.min(back, 220 * dt); if (back > 0) { this.eye.x -= f.x * back; this.eye.y -= f.y * back; this.eye.z -= f.z * back; } }
    this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake * 0.5; this.cam.up.lerp(head ? V(head.x, head.y, head.z) : V(0, 1, 0), 1 - Math.exp(-9 * dt)).normalize(); this.cam.position.copy(this.eye).add(V((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s)); this.cam.lookAt(this.look);
  }
  /** The little map: north is up. [mine]: whose turn it is, shown with the way the barrel points. */
  drawMap(canvas, mine) {
    const w = this.w; if (!w) return; const { N, SIZE, HALF, parts } = w, g = canvas.getContext('2d'), S = canvas.width, at = v => (v + HALF) / SIZE * S;
    if (this.mapOld || !this.mapPic) { this.mapOld = false; const M = (N - 1) / 2; this.mapPic = paint(M, M, g => { const d = g.createImageData(M, M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const n = j * 2 * N + i * 2, own = parts && parts[w.from[n]], map = own ? own.map : w.map, desert = map === 'desert', frost = map === 'frost', odd = ODD.has(map), X = i * 2 * CELL - HALF - (own ? own.x : 0), Z = j * 2 * CELL - HALF - (own ? own.z : 0), y = w.roof && w.roof[n] ? w.over[n] : w.h[n], k = (j * M + i) * 4, s = Math.floor(clamp(y, 0, 14) / 2) * 7, lava = w.melt[n] > 0.03 && !(w.roof && w.roof[n]); const c = lava ? w.water ? [52, 128, 176] : [255, 98, 24] : w.ash[Math.floor(j * 2) * N + Math.floor(i * 2)] > 0.5 && y > 0 ? [62, 54, 58] : y < -1.5 ? [38, 116, 176] : y < 0 ? [72, 170, 200] : odd ? (w.stuff && w.stuff[n] ? w.stuff[n] === 1 ? [188, 182, 176] : [134, 88, 50] : map === 'wreck' ? y > 8 ? [84, 84, 88] : y < 1.2 ? [132, 126, 112] : [164 + s * 0.5, 154 + s * 0.5, 130] : map === 'isle' ? (c => c ? c.map(v => v * 255) : y < 1.4 ? [150, 130, 104] : [82 + s, 132 + s, 58 + s * 0.6])(LAID[laid(X, Z)]) : map === 'twister' ? [70 + s, 118 + s, 84 + s] : map === 'fort' ? y > 11 ? [Math.min(178, 96 + y * 2), Math.min(168, 88 + y * 2), Math.min(156, 78 + y * 2)] : [96 + s, 142 + s, 72 + s * 0.6] : map === 'tide' ? y + w.sunk > 4.6 ? [104, 160, 70] : y + w.sunk > 3.2 ? [238, 212, 146] : [212, 184, 126] : [226 + s * 0.3, 206, 152]) : frost ? w.ice[Math.floor(j * 2) * N + Math.floor(i * 2)] ? [140, 205, 236] : y < 1.3 ? [150, 160, 175] : y > 30 ? [255, 255, 255] : y > 12 ? [176, 188, 208] : [214 + s, 226 + s, 240] : y < 1.3 ? [240, 214, 150] : desert ? Math.hypot(X, Z) < 26 ? [104, 160, 62] : y > 9.5 ? [196, 120, 76] : [238 - s * 0.5, 196 - s, 118 - s] : [70 + s, 140 + s, 60 + s * 0.6]; d.data.set(own && !lava ? y < 0 ? [3, y < -1.5 ? 22 : 54, y < -1.5 ? 12 : 30, 255] : [c[0] * 0.62, c[1] * 0.8 + 18, c[2] * 0.6, 255] : [...c, 255], k); } g.putImageData(d, 0, 0); }); }
    g.imageSmoothingEnabled = true; g.drawImage(this.mapPic, 0, 0, S, S); g.lineCap = 'round';
    if (w.twist && REAL_TWISTER) {      // the wind: arrows that go round with it, longer where it blows harder
      for (const [R, n] of [[34, 4], [78, 7], [126, 10]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + this.time * 9 / R, X = w.twist.x + Math.cos(a) * R, Z = w.twist.z + Math.sin(a) * R, v = w.windAt(X, Z), f = Math.hypot(v.x, v.z), l = S * (0.035 + Math.min(0.11, f * 0.011)), ux = v.x / f, uz = v.z / f, x = at(X) + ux * l / 2, z = at(Z) + uz * l / 2, q = S * 0.028; if (!f) continue; for (const [c, b] of [['#1b2136', 0.034], ['#fff', 0.015]]) { g.strokeStyle = c; g.lineWidth = S * b; g.beginPath(); g.moveTo(x - ux * l, z - uz * l); g.lineTo(x, z); g.moveTo(x - (ux - uz * 0.8) * q, z - (uz + ux * 0.8) * q); g.lineTo(x, z); g.lineTo(x - (ux + uz * 0.8) * q, z - (uz - ux * 0.8) * q); g.stroke(); } }
    }
    for (const t of w.chests) { if (w.at(t.x, t.z) < 0) continue; const x = at(t.x), z = at(t.z), q = S * 0.022; g.strokeStyle = '#d8262c'; g.lineWidth = S * 0.016; g.beginPath(); g.moveTo(x - q, z - q); g.lineTo(x + q, z + q); g.moveTo(x + q, z - q); g.lineTo(x - q, z + q); g.stroke(); }
    if (this.flagged && !this.run) { const x = at(this.flagged.x), z = at(this.flagged.z), a = S * 0.03; g.fillStyle = '#ffd23e'; g.strokeStyle = '#1b2136'; g.lineWidth = S * 0.012; g.beginPath(); g.moveTo(x, z); g.lineTo(x, z - a * 3); g.lineTo(x + a * 2.2, z - a * 2); g.lineTo(x, z - a); g.stroke(); g.fill(); }
    for (const p of w.players) if (p.lives > 0 && p.hp > 0) { const c = this.cannons.get(p.id), x = at(c.x), z = at(c.z); if (p.id === mine) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = S * 0.014; g.beginPath(); g.moveTo(x, z); const [a, b] = this.#way(c); g.lineTo(x + a * S * 0.2, z + b * S * 0.2); g.stroke(); } g.fillStyle = color(p, w.players); g.strokeStyle = '#fff'; g.lineWidth = S * 0.012; g.beginPath(); g.arc(x, z, S * 0.034, 0, 7); g.fill(); g.stroke(); }
  }
}
