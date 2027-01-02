// The Broken Dam: a lake high up behind a wall of concrete, and a valley below it that fills when the wall gives way. The shape of the land, and the water. No graphics in here.
// Water lies as flat as a table, so unlike lava it is not followed drop by drop: what runs out of one hollow fills the next one, up to the height where the sums come out. That costs next to nothing, however much there is.

const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
/** How high the water stands behind the dam, how high the dam is, and the ground at its foot. The wall is part of a circle, its back to the lake. */
export const LAKE = 28, TOP = 32, FOOT = 4, ARC = { x: 0, z: 30, r: 70 };
/** Where the dam is from here: how far from the middle of its wall, toward the valley above 0, and how far along it. */
export const wall = (x, z) => { const d = Math.sqrt(x * x + (z - ARC.z) ** 2); return { out: ARC.r - d, along: Math.atan2(x, ARC.z - z) * ARC.r }; };
/** The places in the valley that stay dry: rocks with a flat top, other ones in every match. x, z, r, how high. */
export function rocks(r) {
  const list = []; for (let n = 0; n < 400 && list.length < 8; n++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.82, x = Math.sin(a) * d * 96, z = 52 + Math.cos(a) * d * 76, size = 6 + r() * 8; if (z > 6 && list.every(q => Math.hypot(q.x - x, q.z - z) > 24 + q.r)) { const t = r() * 3.14, long = 1 + r() * 0.7; list.push({ x, z, r: size, y: 17 + r() * 9, c: Math.cos(t) / long, s: Math.sin(t) / long, C: Math.cos(t), S: Math.sin(t) }); } } return list;
}
/** How high the land is. noise: see World; rough, wob: its slow and its fine waves; high: the rocks. */
export function land(x, z, far, rough, wob, noise, high) {
  const lake = Math.sqrt((x / 78) ** 2 + ((z + 84) / 50) ** 2), vale = Math.sqrt((x / 100) ** 2 + ((z - 50) / 82) ** 2), gorge = z > -74 && z < 8 ? Math.abs(x) / 42 : 9, crag = Math.abs(noise(x * 0.11 + 7, z * 0.11 + 50) * 2 - 1);
  const near = Math.abs(z + 30) < 34 ? 0.4 : 1, into = Math.min(lake, vale, gorge) + (wob * 0.45 + (crag - 0.5) * 0.07) * near, north = smooth(70, -14, z), rim = 15.5 + north * 22 + rough * 8 + crag * 3 * north, down = smooth(-34, -24, z);
  const floor = (7 + rough * 4) * (1 - down) + down * (FOOT - 1 + rough * 4.5 * smooth(-24, 20, z) + smooth(0.3, 0.9, vale) * 2), step = 0.48 * smooth(0.83, 0.93, into) + 0.52 * smooth(0.985, 1.08, into);      // a ledge half way up
  let y = floor + (rim - floor) * step; const edge = (noise(x * 0.16, z * 0.16) - 0.5) * 6; for (const q of high) { const X = x - q.x, Z = z - q.z, d = Math.sqrt((X * q.c + Z * q.s) ** 2 + (Z * q.C - X * q.S) ** 2) + edge; y = Math.max(y, floor + (q.y + rough * 1.2 - floor) * (0.3 * smooth(q.r + 11, q.r + 5, d) + 0.7 * smooth(q.r + 4, q.r, d))); }
  return y;
}

/** The smallest first. */
class Heap {
  constructor() { this.k = []; this.y = []; }
  get size() { return this.k.length; }
  push(k, y) { const { k: K, y: Y } = this; let i = K.length; K.push(k); Y.push(y); while (i) { const p = (i - 1) >> 1; if (Y[p] <= y) break; K[i] = K[p]; Y[i] = Y[p]; i = p; } K[i] = k; Y[i] = y; }
  pop() { const { k: K, y: Y } = this, top = K[0], k = K.pop(), y = Y.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && Y[c + 1] < Y[c]) c++; if (Y[c] >= y) break; K[i] = K[c]; Y[i] = Y[c]; i = c; } K[i] = k; Y[i] = y; } return top; }
}

/** Where the water comes to lie on the land as it is now. w: h, melt (how deep it is), N. Gives pools: [a spot at the bottom, the height of the water], lost: whether some of it ran into the sea,
 *  from: for each pool of before its height then and now, and out: where it first ran over. */
export function settle(w) {
  const { N, h, melt } = w, A = N * N, NEAR = [1, -1, N, -N], sea = new Uint8Array(A), todo = []; for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (!sea[k]) { sea[k] = 1; todo.push(k); } while (todo.length) { const k = todo.pop(); for (const d of NEAR) { const n = k + d; if (n >= 0 && n < A && !sea[n] && h[n] < 0.05) { sea[n] = 1; todo.push(n); } } }
  const old = [], seen = new Uint8Array(A); for (let a = 0; a < A; a++) { if (seen[a] || !(melt[a] > 0.02)) continue; const at = [a]; seen[a] = 1; let sum = 0, low = a, top = 0; for (let i = 0; i < at.length; i++) { const k = at[i]; sum += melt[k]; if (h[k] < h[low]) low = k; for (const d of NEAR) { const n = k + d; if (!seen[n] && melt[n] > 0.02) { seen[n] = 1; at.push(n); } } } for (const k of at) top += h[k] + melt[k]; old.push({ k: low, sum, was: top / at.length }); }
  old.sort((a, b) => b.was - a.was); const owner = new Int32Array(A).fill(-1), all = [], into = []; let lost = false, out = -1;
  const root = n => { while (into[n] !== n) n = into[n]; return n; }, level = k => owner[k] < 0 ? h[k] : Math.max(h[k], all[root(owner[k])].y);
  const fresh = k => { const b = { n: all.length, y: h[k], many: 1, heap: new Heap(), low: k, sum: 0 }; all.push(b); into.push(b.n); owner[k] = b.n; spread(b, k); return b; }, spread = (b, k) => { for (const d of NEAR) { const n = k + d; if (n >= 0 && n < A && (owner[n] < 0 || root(owner[n]) !== b.n)) b.heap.push(n, level(n)); } };
  for (const p of old) {
    let b = owner[p.k] < 0 ? fresh(p.k) : all[root(owner[p.k])], left = p.sum;
    while (left > 1e-7) {
      if (!b.heap.size) break; const c = b.heap.k[0]; if (owner[c] >= 0 && root(owner[c]) === b.n) { b.heap.pop(); continue; } const y = sea[c] ? Math.max(0, h[c]) : level(c); if (y > b.heap.y[0] + 1e-9) { b.heap.pop(); b.heap.push(c, y); continue; }
      if (y < b.y - 1e-9) { if (out < 0 && !(melt[c] > 0.02)) out = c; if (sea[c]) { lost = true; break; } b = owner[c] < 0 ? fresh(c) : all[root(owner[c])]; continue; }      // it runs over, into what lies lower
      const need = (y - b.y) * b.many; if (left <= need) { b.y += left / b.many; left = 0; break; } left -= need; b.y = y; if (sea[c]) { lost = true; break; } b.heap.pop();
      if (owner[c] < 0) { owner[c] = b.n; b.many++; spread(b, c); } else { let q = all[root(owner[c])]; if (q.heap.size > b.heap.size) { const s = b; b = q; q = s; } into[q.n] = b.n; b.many += q.many; b.y = y; if (h[q.low] < h[b.low]) b.low = q.low; for (let i = 0; i < q.heap.size; i++) b.heap.push(q.heap.k[i], q.heap.y[i]); }      // two become one
    }
    p.pool = p.k;
  }
  const way = []; for (let k = 0; k < A; k++) if (owner[k] >= 0) way.push(k);
  const pools = all.filter((b, n) => into[n] === n && b.many > 3 && b.y - h[b.low] > 0.15).map(b => [b.low, Math.round(b.y * 100) / 100]);
  return { pools, lost, out, way, from: old.map(p => [p.was, level(p.k)]) };
}
/** Lays the water down: every spot that can be reached from the bottom of a pool and lies lower than its water. */
export function fill(w, pools, melt = w.melt) {
  const { N, h } = w; melt.fill(0); for (const [a, y] of pools) { const todo = [a]; if (!(h[a] < y)) continue; melt[a] = y - h[a]; while (todo.length) { const k = todo.pop(), i = k % N; if (i < 2 || i > N - 3 || k < 2 * N || k >= N * (N - 2)) continue; for (const n of [k + 1, k - 1, k + N, k - N]) if (!melt[n] && h[n] < y - 0.02) { melt[n] = y - h[n]; todo.push(n); } } } return melt;
}
