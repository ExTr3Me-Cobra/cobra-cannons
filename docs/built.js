// What someone built: the wrecks of the Shipwreck Graveyard, and the forts of Blackpowder Fort, board by board and stone by stone. Their shape is that of
// the ground in sim.js (#ships, #forts), which is what balls hit and cannons stand on. A piece is gone once the ground under it has been shot away.
import * as T from './lib/three.js?h=865732442';
const BANDS = [[0.6, 0.2, 0.15], [0.17, 0.34, 0.44], [0.24, 0.38, 0.24], [0.7, 0.52, 0.22], [0.2, 0.19, 0.2]], GOLD = [0.86, 0.64, 0.24], BLACK = [0.09, 0.08, 0.08], mix = (a, b, f) => a + (b - a) * f;
let skin = null, rock = null;
/** Planks: seams, butts, grain and nails, pale, so that every board can have its own color. 8 planks high. */
function planks() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let p = 0; p < 8; p++) {
    const y = p * 32; let x = -r() * 200; while (x < 512) { const l = 150 + r() * 160, v = 198 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 9})`; g.fillRect(x, y, l, 32); g.fillStyle = 'rgba(40,26,16,.85)'; g.fillRect(x, y, 2.5, 32); for (const q of [7, l - 7]) for (const o of [8, 23]) { g.beginPath(); g.arc(x + q, y + o, 1.8, 0, 7); g.fill(); } x += l; }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,45,28,${0.08 + r() * 0.16})`; g.fillRect(r() * 512, y + 3 + r() * 27, 30 + r() * 130, 1 + r()); } g.fillStyle = 'rgba(30,19,11,.95)'; g.fillRect(0, y, 512, 3); g.fillStyle = 'rgba(255,245,225,.28)'; g.fillRect(0, y + 3, 512, 1.5);
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshLambertMaterial({ map: t, vertexColors: true, side: T.DoubleSide });
}
/** All the boards of a ship: { p: corners, t: where on the planks, c: color, k: the spot of the ground that holds it, y: how high it is }. */
function boards(s, w, n) {
  let q = Math.abs(s.x * 73 + s.z * 179) * 97 + 9999 | 0; const r = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r();
  const out = [], { long, gap } = s, sin = Math.sin(s.a), cos = Math.cos(s.a), band = BANDS[n % BANDS.length], old = 0.84 + r() * 0.26, WOOD = [0.56 * old, 0.41 * old, 0.28 * old], DECK = [0.72 * old, 0.58 * old, 0.42 * old], DARK = [0.34 * old, 0.23 * old, 0.16 * old];
  const tier = u => u < -0.56 ? 2.3 : u > 0.66 ? 1.2 : 0, wide = u => s.wide * (u > 0 ? 1 - Math.min(1, u) ** 2.4 : 1 - 0.4 * u ** 4), slim = y => y > -0.8 ? 1 : 1 - 0.5 * ((-0.8 - y) / 6.7) ** 1.8, split = u => gap != null && u > gap ? -1.3 : 0;
  /** A spot of the ship in the world. half: which part it belongs to, when it broke. */
  const at = (u, v, y, half) => { const a = u * long - s.lean * y, b = v - s.roll * y; return [s.x + sin * a + cos * b, s.y + s.roll * v + s.lean * u * long + half + y, s.z + cos * a - sin * b]; };
  const spot = (x, z) => Math.round((z + w.HALF) / 0.8) * w.N + Math.round((x + w.HALF) / 0.8), base = (u, v) => spot(s.x + sin * u * long + cos * v, s.z + cos * u * long - sin * v);
  const put = (p, c, t, k, hold = 0) => { const f = 0.93 + r() * 0.14; out.push({ p, t, k, y: (p[0][1] + p[2][1]) / 2 - hold, c: c.map((v, i) => { let x = v * f; const wet = Math.max(0, Math.min(0.75, (1.3 - (p[0][1] + p[2][1]) / 2) / 2.4)); return mix(x, [0.2, 0.27, 0.16][i], wet); }) }); };
  const plain = [[0.1, 0.1], [0.2, 0.1], [0.2, 0.105], [0.1, 0.105]], box = (a, b, e, f, c, k) => put([a, b, e, f], c, plain, k);      // a corner each
  // Where the boards meet along the ship; closer together at the bow, where it gets round, and at a break
  const marks = [-1, -0.9, -0.79, -0.68, -0.56, -0.46, -0.36, -0.26, -0.16, -0.06, 0.04, 0.14, 0.24, 0.34, 0.44, 0.55, 0.66, 0.74, 0.81, 0.87, 0.92, 0.96, 0.985, 1]; const us = (gap == null ? marks : [...marks.filter(u => Math.abs(u - gap) > 0.2 || Math.abs(u) > 0.5), gap - 0.19, gap - 0.145, gap - 0.1, gap + 0.1, gap + 0.145, gap + 0.19]).sort((a, b) => a - b);
  const torn = new Map(), broke = (u, row) => { if (gap == null) return false; const side = u > gap ? 1 : 0, id = row + '_' + side; if (!torn.has(id)) torn.set(id, 0.1 + [0, 0.045, 0.09][Math.floor(r() * 3)]); return Math.abs(u - gap) < torn.get(id); };
  for (let i = 0; i + 1 < us.length; i++) {
    const u0 = us[i], u1 = us[i + 1], um = (u0 + u1) / 2, h = split(um), top = tier(um), b0 = wide(u0), b1 = wide(u1), hole = gap != null && Math.abs(um - gap) < 0.1;
    for (const e of [-1, 1]) {
      const k = base(um, e * Math.max(0, (b0 + b1) / 2 - 1)), rows = [...(top === 2.3 ? [3.2, 2.1] : top ? [2.1] : []), 0.9, 0.1, -0.8, -1.75, -2.8, -4, -5.5, -7.5], side = (u, b, y, o = 0) => at(u, e * (b * slim(y) + o), y, h);
      for (let j = 0; j + 1 < rows.length; j++) { const a = rows[j], d = rows[j + 1]; if (broke(um, e + ' ' + j) || (a < -0.5 && r() < 0.035)) continue;      // here and there one has come off
        put([side(u0, b0, a), side(u1, b1, a), side(u1, b1, d), side(u0, b0, d)], a <= 0.9 && a > 0 ? band : a === 0.1 ? band : a < -5 ? DARK : WOOD, [[u0 * long / 6.4, a / 3.2], [u1 * long / 6.4, a / 3.2], [u1 * long / 6.4, d / 3.2], [u0 * long / 6.4, d / 3.2]], k); }
      if (hole) continue;
      for (const [y, c, o, t] of [[top + 0.98, DARK, 0.14, 0.24], [0.02, top ? GOLD : DARK, 0.13, 0.16], [-0.8, GOLD, 0.12, 0.14], [-1.9, DARK, 0.16, 0.3]]) { if (broke(um, e + ' w' + y)) continue; const A = side(u0, b0, y, o), B = side(u1, b1, y, o), C = side(u1, b1, y - t, o), D = side(u0, b0, y - t, o); box(A, B, C, D, c, k); box(side(u0, b0, y, -0.02), side(u1, b1, y, -0.02), B, A, c, k); }      // rails and wales, standing out a little
      // the bulwark: its top and its inner side
      const i0 = Math.max(0, b0 - 0.5), i1 = Math.max(0, b1 - 0.5), y = top + 0.98; box(at(u0, e * b0, y, h), at(u1, e * b1, y, h), at(u1, e * i1, y, h), at(u0, e * i0, y, h), DARK, k); put([at(u0, e * i0, y, h), at(u1, e * i1, y, h), at(u1, e * i1, top, h), at(u0, e * i0, top, h)], WOOD, [[u0 * long / 6.4, 0.3], [u1 * long / 6.4, 0.3], [u1 * long / 6.4, 0], [u0 * long / 6.4, 0]], k);
    }
    for (let j = 0; j < 10; j++) { const f = j / 5 - 1, g = f + 1 / 5; if (broke(um, 'd' + j)) continue; put([at(u0, b0 * f, top + 0.03, h), at(u1, b1 * f, top + 0.03, h), at(u1, b1 * g, top + 0.03, h), at(u0, b0 * g, top + 0.03, h)], DECK, [[u0 * long / 6.4, b0 * f / 3.2], [u1 * long / 6.4, b1 * f / 3.2], [u1 * long / 6.4, b1 * g / 3.2], [u0 * long / 6.4, b0 * g / 3.2]], base(um, (b0 + b1) * (f + g) / 4 * 0.9)); }
  }
  // the ribs, seen where boards are gone
  for (let u = -0.93; u < 0.95; u += 0.085) { const near = gap != null && Math.abs(u - gap) < 0.1; if (near) continue; const h = split(u), b = wide(u) - 0.18, tall = tier(u) - 0.1, d = 0.17 / long; if (b < 0.6) continue; for (const e of [-1, 1]) { const ys = [tall, mix(tall, -6.5, 0.3), mix(tall, -6.5, 0.6), mix(tall, -6.5, 0.82), -6.5], k = base(u, e * Math.max(0, b - 1)); for (let j = 0; j < 4; j++) { const a = ys[j], c = ys[j + 1], p = (y, du, o) => at(u + du, e * (b * slim(y) - o), y, h); box(p(a, -d, 0.3), p(a, d, 0.3), p(c, d, 0.3), p(c, -d, 0.3), DARK, k); box(p(a, d, 0), p(a, d, 0.3), p(c, d, 0.3), p(c, d, 0), DARK, k); box(p(a, -d, 0), p(a, -d, 0.3), p(c, -d, 0.3), p(c, -d, 0), DARK, k); } } }
  const sh = u => split(u), flat = (u, v0, v1, y0, y1, c, k) => box(at(u, v0, y1, sh(u)), at(u, v1, y1, sh(u)), at(u, v1, y0, sh(u)), at(u, v0, y0, sh(u)), c, k);
  // the stern: boards, two rows of windows with gold around them, and the cabin under the poop with a door
  const bs = wide(-1); for (const [a, d] of [[3.2, 2.1], [2.1, 0.9], [0.9, -0.8], [-0.8, -2.8], [-2.8, -5], [-5, -7.5]]) for (let j = 0; j < 4; j++) { const f = j / 2 - 1, g = f + 0.5; put([at(-1, bs * f * slim(a), a, 0), at(-1, bs * g * slim(a), a, 0), at(-1, bs * g * slim(d), d, 0), at(-1, bs * f * slim(d), d, 0)], a > 2.5 ? band : WOOD, [[f * 0.6, a / 3.2], [g * 0.6, a / 3.2], [g * 0.6, d / 3.2], [f * 0.6, d / 3.2]], base(-0.97, bs * (f + g) / 2 * 0.8)); }
  const o = 0.1 / long; for (const [y, h] of [[1.05, 0.95], [-0.55, 0.85]]) for (let j = -2; j <= 2; j++) { const v = j * bs * 0.36, k = base(-0.97, v * 0.85); flat(-1 - o, v - 0.47, v + 0.47, y - 0.12, y + h + 0.12, GOLD, k); flat(-1 - o * 1.6, v - 0.35, v + 0.35, y, y + h, [0.16, 0.27, 0.34], k); flat(-1 - o * 2, v - 0.04, v + 0.04, y, y + h, GOLD, k); flat(-1 - o * 2, v - 0.35, v + 0.35, y + h / 2 - 0.04, y + h / 2 + 0.04, GOLD, k); }
  flat(-1 - o * 1.2, -bs, bs, 2.35, 2.55, GOLD, base(-0.97, 0)); flat(-1 - o * 1.2, -bs, bs, 0.4, 0.62, GOLD, base(-0.97, 0));
  for (const [u, tall, e] of [[-0.56, 2.33, 1], [0.66, 1.23, -1]]) { const b = wide(u), c = o * e; for (let j = 0; j < 6; j++) { const f = j / 3 - 1, g = f + 1 / 3; put([at(u, b * f, tall, sh(u)), at(u, b * g, tall, sh(u)), at(u, b * g, 0, sh(u)), at(u, b * f, 0, sh(u))], WOOD, [[f, tall / 3.2], [g, tall / 3.2], [g, 0], [f, 0]], base(u - 0.03 * e, b * (f + g) / 2 * 0.85)); }
    const k = base(u - 0.03 * e, 0); flat(u + c * 0.8, -b, b, tall - 0.16, tall + 0.04, GOLD, k); if (e > 0) { flat(u + c, -0.7, 0.7, 0, 1.95, GOLD, k); flat(u + c * 1.5, -0.56, 0.56, 0, 1.82, DARK, k); flat(u + c * 2, 0.3, 0.42, 0.85, 0.97, GOLD, k); for (const v of [-2.1, 2.1]) { const q = base(u - 0.03, v); flat(u + c, v - 0.5, v + 0.5, 0.8, 1.7, GOLD, q); flat(u + c * 1.5, v - 0.38, v + 0.38, 0.92, 1.58, [0.16, 0.27, 0.34], q); } for (const v of [-3.6, 3.6]) for (let j = 0; j < 5; j++) { const y = 2.3 * (1 - (j + 1) / 6), a = u + (j + 1) * 0.32 / long, q = base(a, v); box(at(a - 0.32 / long, v - 0.55, y, sh(u)), at(a - 0.32 / long, v + 0.55, y, sh(u)), at(a, v + 0.55, y, sh(u)), at(a, v - 0.55, y, sh(u)), DECK, q); flat(a, v - 0.55, v + 0.55, y - 0.38, y, DARK, q); } } }
  // gun ports with their lids up, a hatch in the deck
  for (const u of [-0.44, -0.3, -0.16, -0.02, 0.12, 0.26, 0.4, 0.54]) { if (gap != null && Math.abs(u - gap) < 0.24) continue; const d = 0.42 / long, b = wide(u); for (const e of [-1, 1]) { const k = base(u, e * (b - 1)), p = (du, y, o) => at(u + du, e * (wide(u + du) * slim(y) + o), y, sh(u)); box(p(-d * 1.25, -0.88, 0.05), p(d * 1.25, -0.88, 0.05), p(d * 1.25, -1.8, 0.05), p(-d * 1.25, -1.8, 0.05), band, k); box(p(-d, -0.98, 0.09), p(d, -0.98, 0.09), p(d, -1.7, 0.09), p(-d, -1.7, 0.09), BLACK, k); if (r() < 0.8) box(p(-d, -0.96, 0.1), p(d, -0.96, 0.1), p(d, -0.7, 0.75), p(-d, -0.7, 0.75), band, k); } }
  if (gap == null || Math.abs(gap) > 0.2) { const k = base(0.03, 0), deck = (u0, u1, v0, v1, y, c) => box(at(u0, v0, y, sh(0.03)), at(u1, v0, y, sh(0.03)), at(u1, v1, y, sh(0.03)), at(u0, v1, y, sh(0.03)), c, k); deck(-0.06, 0.12, -1.6, 1.6, 0.06, DARK); deck(-0.045, 0.105, -1.35, 1.35, 0.08, BLACK); for (let j = -2; j <= 2; j++) deck(-0.045, 0.105, j * 0.5 - 0.09, j * 0.5 + 0.09, 0.1, WOOD); for (let j = 0; j < 5; j++) deck(-0.02 + j * 0.028, -0.011 + j * 0.028, -1.35, 1.35, 0.11, WOOD); }
  // the stem and the bowsprit
  const beam = (A, B, a, b, c, k) => { const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), x = [d[2] / l, 0, -d[0] / l], xl = Math.hypot(x[0], x[2]) || 1, X = [x[0] / xl, 0, x[2] / xl], Y = [d[1] * X[2] / l, (d[2] * X[0] - d[0] * X[2]) / l, -d[1] * X[0] / l]; for (let i = 0; i < 6; i++) { const p = (P, t, R) => P.map((v, n) => v + (X[n] * Math.cos(t) + Y[n] * Math.sin(t)) * R), t = i / 6 * 6.2832, u = (i + 1) / 6 * 6.2832; box(p(A, t, a), p(B, t, b), p(B, u, b), p(A, u, a), c, k); } };
  const bow = base(0.9, 0), hb = sh(1), m = 1 / long; beam(at(1, 0, -7, hb), at(1 + m * 0.5, 0, 0.5, hb), 0.3, 0.34, DARK, bow); beam(at(1 + m * 0.5, 0, 0.4, hb), at(1 + m * 1.5, 0, 2.5, hb), 0.34, 0.3, GOLD, bow); beam(at(0.84, 0, 1.5, hb), at(1 + m * 7.5, 0, 4.7, hb), 0.3, 0.13, DARK, bow);
  for (const e of [-1, 1]) beam(at(-1, e * (bs - 0.1), 3.1, 0), at(-1, e * (bs - 0.1), 4, 0), 0.16, 0.2, GOLD, base(-0.96, e * (bs - 1)));
  return out;
}
/** Stone blocks: 6 rows, each block a little different. */
function blocks() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d'); let n = 11; const r = () => (n = n * 16807 % 2147483647) / 2147483647; g.fillStyle = '#77726c'; g.fillRect(0, 0, 512, 384);
  for (let p = 0; p < 6; p++) { const y = p * 64, x0 = p % 2 * 40; let x = 0; while (x < 512) { let l = 70 + r() * 62; if (512 - x - l < 60) l = 512 - x; const v = 176 + r() * 62 | 0, X = (x + x0) % 512; for (const o of [0, -512]) { g.fillStyle = `rgb(${v},${v - 4},${v - 11})`; g.beginPath(); g.roundRect(X + o + 3, y + 3, l - 6, 58, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(X + o + 9, y + 5, l - 18, 4); g.fillStyle = 'rgba(40,36,34,.3)'; g.fillRect(X + o + 9, y + 54, l - 18, 5); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(60,55,50,${0.06 + r() * 0.16})`; g.beginPath(); g.arc(X + o + 8 + r() * (l - 16), y + 8 + r() * 46, 1.5 + r() * 5, 0, 7); g.fill(); } } x += l; } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshLambertMaterial({ map: t, vertexColors: true, side: T.DoubleSide });
}
/** The forts and the tower between them: stone below, timber above, and wood to walk on. Gives { s: where, stone, wood } for each of the three. */
function forts(w) {
  let q = 4711; const r = () => (q = q * 16807 % 2147483647) / 2147483647, F = 4.4, LOW = F - 2.2, out = [], STONE = [0.72, 0.7, 0.66], PALE = [0.82, 0.79, 0.73], LOG = [0.55, 0.39, 0.25], FLOOR = [0.7, 0.55, 0.38], DARK = [0.33, 0.22, 0.15], IRON = [0.16, 0.16, 0.18];
  const fort = (cx, cz, side, color) => {
    const stone = [], wood = [], spot = (x, z) => Math.round((z + w.HALF) / 0.8) * w.N + Math.round((x + w.HALF) / 0.8), P = ([x, z], y) => [cx + side * x, y, cz + z], at = ([x, z]) => spot(cx + side * x, cz + z);
    const put = (to, p, c, t, k) => { const f = 0.9 + r() * 0.16; to.push({ p, t, k, y: p.reduce((a, v) => a + v[1], 0) / 4, c: c.map(v => v * f) }); };
    /** An upright piece from a to b (each [x, z]); hold: the spot that carries it. */
    const wall = (to, a, b, y0, y1, c, hold, up = false) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = a[0] + a[1], m = to === wood ? 6.4 : 3.4, n = 3.2; put(to, [P(a, y1), P(b, y1), P(b, y0), P(a, y0)], c, up ? [[y1 / 6.4, u / n], [y1 / 6.4, (u + l) / n], [y0 / 6.4, (u + l) / n], [y0 / 6.4, u / n]] : [[u / m, y1 / n], [(u + l) / m, y1 / n], [(u + l) / m, y0 / n], [u / m, y0 / n]], at(hold)); };
    const flat = (to, a, b, c, d, y, col, hold) => put(to, [a, b, c, d].map(v => P(v, y)), col, [a, b, c, d].map(v => [v[0] / (to === wood ? 6.4 : 3.4), v[1] / 3.2]), at(hold));
    const box = (to, x0, x1, z0, z1, y0, y1, c, hold) => { const A = [x0, z0], B = [x1, z0], C = [x1, z1], D = [x0, z1]; for (const [a, b] of [[A, B], [B, C], [C, D], [D, A]]) wall(to, a, b, y0, y1, c, hold, to === wood); flat(to, A, B, C, D, y1, c, hold); };
    const round = (x, z, R, y0, y1, c, rows, n, skip = () => false, inn = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, p = [x + Math.cos(a) * R, z + Math.sin(a) * R], e = [x + Math.cos(b) * R, z + Math.sin(b) * R], m = (a + b) / 2, hold = [x + Math.cos(m) * (R - 0.7 + inn), z + Math.sin(m) * (R - 0.7 + inn)]; if (skip(hold)) continue; for (let j = 0; j < rows; j++) { const t = y0 + (y1 - y0) * j / rows, o = y0 + (y1 - y0) * (j + 1) / rows, u = R * 6.28319 / n / 3.4; put(stone, [P(p, o), P(e, o), P(e, t), P(p, t)], c, [[i * u, o / 3.2], [(i + 1) * u, o / 3.2], [(i + 1) * u, t / 3.2], [i * u, t / 3.2]], at(hold)); } } };
    const ring = (to, x, z, R0, R1, y, c, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, p = (t, R) => [x + Math.cos(t) * R, z + Math.sin(t) * R]; flat(to, p(a, R0), p(b, R0), p(b, R1), p(a, R1), y, c, p((a + b) / 2, (R0 + R1) / 2)); } };
    /** A round tower with a wooden floor; teeth: merlons, otherwise a wall all around. */
    const tower = (x, z, R, lip, top, teeth) => { round(x, z, R + 0.35, LOW, F + 0.7, STONE, 1, 24, undefined, -0.4); ring(stone, x, z, R - 0.1, R + 0.35, F + 0.7, PALE, 24); round(x, z, R, LOW, F + top, STONE, 5, 24); round(x, z, R + 0.16, F + top - 0.75, F + top - 0.4, PALE, 1, 24, undefined, -0.2); ring(wood, x, z, 0, lip * 0.5, F + top + 0.03, FLOOR, 12); ring(wood, x, z, lip * 0.5, lip, F + top + 0.03, FLOOR, 16);
      for (let i = 0; i < 16; i++) { if (teeth && i % 2 === 0) { const a = i * 0.392699, p = (t, v) => [x + Math.cos(t) * v, z + Math.sin(t) * v]; flat(stone, p(a, lip), p(a + 0.3927, lip), p(a + 0.3927, R), p(a, R), F + top + 0.02, PALE, p(a + 0.196, R - 0.6)); continue; } const a = i * 0.392699, b = a + 0.392699, p = (t, v) => [x + Math.cos(t) * v, z + Math.sin(t) * v], hold = p((a + b) / 2, (R + lip) / 2), y = F + top + 1; wall(stone, p(a, R), p(b, R), F + top, y, STONE, hold); wall(stone, p(a, lip), p(b, lip), F + top, y, STONE, hold); if (teeth) { wall(stone, p(a, lip), p(a, R), F + top, y, STONE, hold); wall(stone, p(b, lip), p(b, R), F + top, y, STONE, hold); } flat(stone, p(a, lip), p(b, lip), p(b, R), p(a, R), y, PALE, hold); } };
    if (!side) { side = 1; round(0, 0, 10.5, LOW, F + 3, STONE, 3, 28); ring(stone, 0, 0, 7.9, 10.5, F + 3, PALE, 28); tower(0, 0, 8, 6.9, 9, false); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39, c = [Math.cos(a) * 8.1, Math.sin(a) * 8.1], t = [-Math.sin(a) * 0.3, Math.cos(a) * 0.3]; wall(stone, [c[0] - t[0], c[1] - t[1]], [c[0] + t[0], c[1] + t[1]], F + 5.2, F + 6.9, IRON, [c[0] * 0.9, c[1] * 0.9]); } out.push({ s: { x: cx, z: cz, long: 12 }, stone, wood }); return; }
    for (const x of [-22, 22]) for (const z of [-22, 22]) { tower(x, z, 6.4, 5.3, 7.4, true); const e = [x * 1.19, z * 1.19], k = [x * 1.1, z * 1.1]; box(wood, e[0] - 0.13, e[0] + 0.13, e[1] - 0.13, e[1] + 0.13, F + 7, F + 13, DARK, k); const f = e[1] > 0 ? -1 : 1; put(wood, [P([e[0], e[1]], F + 12.9), P([e[0], e[1] + f * 2.7], F + 12.5), P([e[0], e[1] + f * 2.7], F + 11.2), P([e[0], e[1]], F + 11.4)], color, [[0.1, 0.1], [0.2, 0.1], [0.2, 0.105], [0.1, 0.105]], at(k)); }
    // The four walls. t: along, d: outward. Stone, then logs; merlons of stakes where the ground has them
    for (const [along, s] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
      const p = (t, d) => along ? [s * d, t] : [t, s * d], gate = along === 1;
      for (let n = -8; n < 8; n++) {
        let t0 = n * 2.4, t1 = t0 + 2.4; if (Math.max(Math.abs(t0), Math.abs(t1)) > 19.3) continue; if (gate) { if (Math.abs(t0 + 1.2) < 3.6) continue; if (t0 > 0) t0 = Math.max(t0, 4.2); else t1 = Math.min(t1, -4.2); } const m = (t0 + t1) / 2, hold = p(m, 22.2), inner = p(m, 20.9);
        for (const [y0, y1] of [[LOW, F + 0.6], [F + 0.6, F + 2.1], [F + 2.1, F + 3.6]]) { wall(stone, p(t0, 23.4), p(t1, 23.4), y0, y1, STONE, hold); wall(stone, p(t0, 20), p(t1, 20), y0, y1, STONE, inner); } wall(wood, p(t0, 23.35), p(t1, 23.35), F + 3.6, F + 5.6, LOG, hold, true); wall(wood, p(t0, 20.05), p(t1, 20.05), F + 3.6, F + 5.6, LOG, inner, true);
        for (const [y, h, c] of [[3.5, 0.34, DARK], [5.2, 0.28, DARK]]) for (const [d, e] of [[23.35, 0.22], [20.05, -0.22]]) { const a = p(t0, d + e), b = p(t1, d + e), o = d > 21 ? hold : inner; wall(wood, a, b, F + y, F + y + h, c, o); flat(wood, a, b, p(t1, d), p(t0, d), F + y + h, c, o); }      // beams along it
        flat(wood, p(t0, 20), p(t1, 20), p(t1, 21.2), p(t0, 21.2), F + 5.62, FLOOR, inner); flat(wood, p(t0, 21.2), p(t1, 21.2), p(t1, 23.4), p(t0, 23.4), F + 5.62, FLOOR, hold);
        { const a = p(m - 0.14, 20), b = p(m + 0.14, 20), c = p(m - 0.14, 18.9), e = p(m + 0.14, 18.9); put(wood, [P(a, F + 3.4), P(b, F + 3.4), P(e, F - 0.1), P(c, F - 0.1)], DARK, [[0.1, 0.1], [0.2, 0.1], [0.2, 0.105], [0.1, 0.105]], at(inner)); }      // a prop
        if (((n % 2) + 2) % 2) for (let j = 0; j < 4; j++) { const a = t0 + (t1 - t0) * j / 4, b = t0 + (t1 - t0) * (j + 1) / 4 - 0.05, c = p((a + b) / 2, 22.9), A = p(a, 23.3), B = p(b, 23.3), C = p(b, 22.5), D = p(a, 22.5); for (const [u, v] of [[A, B], [B, C], [C, D], [D, A]]) { wall(wood, u, v, F + 5.6, F + 6.5, LOG, hold, true); put(wood, [P(u, F + 6.5), P(c, F + 7.05), P(c, F + 7.05), P(v, F + 6.5)], FLOOR, [[0.1, 0.1], [0.2, 0.1], [0.2, 0.105], [0.1, 0.105]], at(hold)); } }      // pointed stakes
      }
      if (gate) for (const e of [-1, 1]) { const z = e * 4.2, hold = p(e * 5, 21.6); wall(stone, p(z, 20), p(z, 23.4), LOW, F + 3.6, PALE, hold); wall(wood, p(z, 20), p(z, 23.4), F + 3.6, F + 5.6, LOG, hold, true); for (const d of [20.2, 23.2]) { const a = p(e * 4.45, d); box(wood, a[0] - 0.38, a[0] + 0.38, a[1] - 0.38, a[1] + 0.38, LOW, F + 6.3, DARK, hold); }
        // the gate stands open, against the inside of the wall
        for (let j = 0; j < 4; j++) { const a = p(z + e * j * 0.95 + e * 0.3, 19.7), b = p(z + e * (j + 1) * 0.95 + e * 0.27, 19.7); wall(wood, a, b, F, F + 4, LOG, hold, true); } for (const y of [0.7, 2.9]) wall(wood, p(z + e * 0.3, 19.6), p(z + e * 4.1, 19.6), F + y, F + y + 0.3, IRON, hold); }
    }
    out.push({ s: { x: cx, z: cz, long: 40 }, stone, wood });
  };
  for (const t of w.towers) fort(t.x, t.z, t.side, t.side < 0 ? [0.72, 0.16, 0.14] : [0.14, 0.3, 0.62]); return out;
}
export class Built {
  constructor(w, stage) {
    skin ||= planks(); rock ||= blocks(); this.w = w; const one = (s, b, look) => { const m = new T.Mesh(new T.BufferGeometry(), look); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; stage.add(m); return { s, m, b }; };
    this.all = [...(w.fleet || []).map((s, n) => one(s, boards(s, w, n), skin)), ...(w.towers ? forts(w).flatMap(f => [one(f.s, f.stone, rock), one(f.s, f.wood, skin)]) : [])];
  }
  /** The ground as it is drawn: under what is whole, the land as it was before; where it is broken open, rubble or splinters, and that a little way under the top around it. */
  under(h) {
    const { N, stuff, deck, hold } = this.w, whole = n => Math.abs(h[n] - deck[n]) < 0.12, core = this.core ||= stuff.map((v, n) => { if (!v) return 0; const t = this.w.sand && !Number.isNaN(this.w.sand[n]) ? 2 : 1; for (let b = -t; b <= t; b++) for (let a = -t; a <= t; a++) if (!stuff[n + a + b * N]) return 0; return 1; });
    const { sand } = this.w;
    return n => { if (!stuff[n]) return h[n]; if (sand && !Number.isNaN(sand[n])) return whole(n) ? sand[n] : h[n];      /* a ship is hollow, with sand in it */
       if (!whole(n)) return h[n]; if (core[n]) { let y = Infinity; for (const d of [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N]) y = Math.min(y, deck[n + d]); return y - 0.3; }      /* it is solid: behind stones that are gone there is rubble, up to just under the top */ return Math.min(hold[n] - 0.05, deck[n] - 0.7); };
  }
  /** After a change to the ground: whatever it touches, without what is gone. Without [e]: all of them. */
  set(e) { for (const q of this.all) if (!e || !e.r || Math.hypot(e.x - q.s.x, e.z - q.s.z) < q.s.long + e.r + 2) this.#make(q); }
  /** The boards that are still there and hang on to the ground, by way of one another. Each knows the small cubes of space it runs through. */
  #held(q, left, h) {
    const { N, HALF } = this.w, sand = this.w.sand && this.w.sand[q.b[0].k] === this.w.sand[q.b[0].k], D = 0.6, n = left.length, at = new Map(), ground = this.under(h), todo = [], seen = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const o = left[i]; if (!o.in) { o.in = []; const lo = [0, 1, 2].map(a => Math.min(...o.p.map(p => p[a]))), hi = [0, 1, 2].map(a => Math.max(...o.p.map(p => p[a]))), [A, B, E, F] = o.p, had = new Set(), su = Math.max(1, Math.ceil(Math.max(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), Math.hypot(E[0] - F[0], E[1] - F[1], E[2] - F[2])) / 0.35)), sv = Math.max(1, Math.ceil(Math.max(Math.hypot(F[0] - A[0], F[1] - A[1], F[2] - A[2]), Math.hypot(E[0] - B[0], E[1] - B[1], E[2] - B[2])) / 0.35));
        for (let u = 0; u <= su; u++) for (let v = 0; v <= sv; v++) { const c = [0, 1, 2].map(a => (A[a] * (1 - u / su) + B[a] * u / su) * (1 - v / sv) + (F[a] * (1 - u / su) + E[a] * u / su) * v / sv); for (const e of [-0.2, 0.2]) for (let a = 0; a < 3; a++) { const d = [0, 0, 0]; d[a] = e; had.add(((Math.floor((c[0] + d[0] + 200) / D) * 800 + Math.floor((c[2] + d[2] + 200) / D)) * 200) + Math.floor((c[1] + d[1] + 20) / D)); } }
        o.in = [...had]; o.low = lo[1]; o.mid = Math.round(((lo[2] + hi[2]) / 2 + HALF) / 0.8) * N + Math.round(((lo[0] + hi[0]) / 2 + HALF) / 0.8); }
      for (const c of o.in) { const l = at.get(c); if (l) l.push(i); else at.set(c, [i]); } if (o.low < ground(o.mid) + 0.25 || (!sand && o.low < h[o.k] + 0.6)) {      /* (a fort is solid: what its stones carry stands) */ seen[i] = 1; todo.push(i); }
    }
    while (todo.length) for (const c of left[todo.pop()].in) { const l = at.get(c); if (!l) continue; at.delete(c); for (const i of l) if (!seen[i]) { seen[i] = 1; todo.push(i); } }
    const loose = left.filter((o, i) => !seen[i]); if (!q.free) { q.free = new Set(loose); return; }
    return loose.length ? left.filter((o, i) => seen[i] || q.free.has(o)) : left;
  }
  /** All the spots of the ground that hold a piece: it goes as soon as one of them does (what is left beside it: #stubs). */
  #spots(o) {
    if (o.on) return o.on; const { N, HALF, stuff } = this.w, on = new Set([o.k]), [A, B, E, F] = o.p; for (const u of [0.12, 0.5, 0.88]) for (const v of [0.12, 0.5, 0.88]) { const [x, z] = [0, 2].map(a => (A[a] * (1 - u) + B[a] * u) * (1 - v) + (F[a] * (1 - u) + E[a] * u) * v), k = Math.round((z + HALF) / 0.8) * N + Math.round((x + HALF) / 0.8); if (stuff[k]) on.add(k); } return o.on = [...on];
  }
  /** Beside a hole: what still stands there spot by spot, as balls find it, where the board or the stone over it is gone. It lies just under those that are left. */
  #stubs(q, P, C, U) {
    const { N, HALF, h, deck, stuff, sand, hull, hold } = this.w, ship = q.s.wide != null, kind = ship ? 2 : 1; if (!ship && q !== this.all.find(o => o.s === q.s)) return;      /* (a fort is two meshes: the stones have these) */
    const R = q.s.long + 2, i0 = Math.max(4, Math.floor((q.s.x - R + HALF) / 0.8)), i1 = Math.min(N - 5, Math.ceil((q.s.x + R + HALF) / 0.8)), j0 = Math.max(4, Math.floor((q.s.z - R + HALF) / 0.8)), j1 = Math.min(N - 5, Math.ceil((q.s.z + R + HALF) / 0.8)), gone = n => stuff[n] === kind && h[n] < deck[n] - 0.12, near = new Set();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * N + i; if (gone(k)) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const n = k + a + b * N; if (stuff[n] === kind && !gone(n)) near.add(n); } }
    const quad = (a, b, c, d, col, u) => { for (const p of [a, d, c, a, c, b]) { P.push(...p); C.push(...col); U.push((u ? p[0] + p[2] : p[0]) / 3.3, (u ? p[1] : p[2]) / 3.2); } };
    for (const k of near) {
      if (!ship && [1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N].every(d => stuff[k + d])) continue; const x = (k % N) * 0.8 - HALF, z = Math.floor(k / N) * 0.8 - HALF, e = 0.4, v = 0.85 + ((k * 7919) % 31) / 200, top = ship ? [0.42 * v, 0.27 * v, 0.14 * v] : [0.5 * v, 0.47 * v, 0.4 * v], side = top.map(c => c * 0.55), y = h[k] - 0.04, low = ship ? hull[k] & 2 ? sand[k] : y - 0.5 : hold[k];
      quad([x - e, y, z - e], [x + e, y, z - e], [x + e, y, z + e], [x - e, y, z + e], top); if (ship && !(hull[k] & 2)) quad([x - e, low, z - e], [x + e, low, z - e], [x + e, low, z + e], [x - e, low, z + e], side);
      for (const [d, a, b] of [[1, [e, -e], [e, e]], [-1, [-e, -e], [-e, e]], [N, [-e, e], [e, e]], [-N, [-e, -e], [e, -e]]]) { const n = k + d; if (!stuff[n] || (!gone(n) && !(ship && hull[k] & 2 && !(hull[n] & 2)))) continue; quad([x + a[0], y, z + a[1]], [x + b[0], y, z + b[1]], [x + b[0], low, z + b[1]], [x + a[0], low, z + a[1]], side, true); }
    }
  }
  #make(q) {
    const { m, b } = q, { h, deck, stuff } = this.w, P = [], C = [], U = [], left = b.filter(o => this.#spots(o).every(k => !(stuff[k] && h[k] < deck[k] - 0.12 && o.y > h[k] + 0.1))); if (!q.free && left.length < b.length) this.#held(q, b, deck);      /* as it was built nothing hangs in the air: what this finds then it cannot judge */ for (const o of left.length < b.length ? this.#held(q, left, h) : left) { for (const i of [0, 3, 2, 0, 2, 1]) { P.push(...o.p[i]); U.push(...o.t[i]); for (const c of o.c) C.push(c * c); } } this.#stubs(q, P, C, U);
    m.geometry.dispose(); const g = m.geometry = new T.BufferGeometry(); for (const [name, a, n] of [['position', P, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(a), n)); g.computeVertexNormals();
  }
}
/** A mast as it stands on them: with a top to look out from, two yards, torn sails and the ropes that hold it. Puts triangles [a, b, c, color] into [to]. */
export function mast(to) {
  const tri = (a, b, c, k) => to.push([a, b, c, k]), wood = [0.45, 0.31, 0.2], rope = [0.2, 0.15, 0.1], cloth = [0.88, 0.84, 0.73], old = [0.74, 0.69, 0.57];
  const beam = (a, b, r, c, r2 = r * 0.7) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], flat = Math.abs(d[1]) < Math.abs(d[0]), q = (p, t, r) => flat ? [p[0], p[1] + Math.cos(t) * r, p[2] + Math.sin(t) * r] : [p[0] + Math.cos(t) * r, p[1], p[2] + Math.sin(t) * r]; for (let s = 0; s < 7; s++) { const t = s / 7 * 6.283, u = (s + 1) / 7 * 6.283, k = c.map(v => v * (s % 2 ? 1 : 0.86)); tri(q(a, t, r), q(b, t, r2), q(b, u, r2), k); tri(q(a, t, r), q(b, u, r2), q(a, u, r), k); } };
  beam([0, -1, 0], [0, 15, 0], 0.36, wood, 0.16); beam([-4.4, 12.2, 0.3], [4.4, 12.5, 0.3], 0.17, wood, 0.12); beam([-3.8, 6.6, 0.3], [3.8, 6.4, 0.3], 0.19, wood, 0.15); beam([0, 8.1, 0], [0, 8.9, 0], 0.55, wood, 1.15); beam([0, 8.9, 0], [0, 9.6, 0], 1.15, wood, 1.2);
  const sag = (x, y) => [x, y, 0.42 + 1.25 * Math.sin((12.3 - y) / 5.8 * 3.1) * Math.cos(x * 0.3)]; for (const [x0, x1, y1] of [[-4.1, -3, 8.6], [-3, -1.9, 6.9], [-1.9, -0.8, 7.4], [0.3, 1.4, 9.7], [1.4, 2.6, 7.1], [2.6, 4.1, 6.8]]) { let t = 12.3; for (let j = 1; j <= 4; j++) { const y = 12.3 + (y1 - 12.3) * j / 4, k = j % 2 ? cloth : old; if (j < 4) { tri(sag(x0, t), sag(x1, t), sag(x1, y), k); tri(sag(x0, t), sag(x1, y), sag(x0, y), k); } else tri(sag(x0, t), sag(x1, t), sag((x0 + x1) / 2 + 0.2, y), k); t = y; } }
  for (const e of [-1, 1]) { const foot = [-1.1, 0, 1.1].map(z => [e * 4.6, 0.5, z - 0.6]), head = [e * 0.5, 8.5, 0], line = (a, b, w = 0.05) => { tri([a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w], rope); tri([a[0], a[1], a[2] - w], [b[0], b[1], b[2] + w], [a[0], a[1], a[2] + w], rope); }; for (const f of foot) line(f, head); for (let j = 1; j < 9; j++) { const f = j / 10, p = n => foot[n].map((v, i) => mix(v, head[i], f)), a = p(0), b = p(2); tri(a, b, [b[0], b[1] + 0.07, b[2]], rope); tri(a, [b[0], b[1] + 0.07, b[2]], [a[0], a[1] + 0.07, a[2]], rope); } }      // shrouds, with steps to climb
}
