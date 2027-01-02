// A liquid that lies on the land as a real amount, flows down, fills what is hollow and drains to its lowest hole. No graphics in here.
// The host lets it run to the end after a shot and sends only where it came to lie; every device runs the same steps again, bit by bit, as the picture.
// Only what moves costs anything: a lake at rest is skipped, however big it is.

/** How a liquid behaves. film: what stays lying on every spot it ran over, and how much more at random; pull: how fast it levels off (0.17 at most); rush: how much of it can leave a spot in one step;
 *  hard: how much of it turns to rock in water with each step; keep: how much of what leaves its spring is still there outside (the rest cools and is gone), so that a full crater does not bury the map. */
export const LAVA = { film: 0.2, rough: 0.22, pull: 0.15, rush: 0.6, hard: 0.06, keep: 0.34, well: 0.05 };
const MOST = 14000, WORK = 4.5e6 /* spots times steps, so that no phone is held up for long */, SLANT = 0.7;
const noise = k => (Math.imul(k ^ (k >>> 7), 2654435761) >>> 0) / 4294967296;

export class Flow {
  /** On the land h, with the liquid d on it (both are copied). up: [x, z, how much, ...], where more of it wells up out of the ground. */
  constructor(w, up = [], is = LAVA) {
    const { N, HALF } = w, cell = this.cell = w.SIZE / (N - 1), A = N * N; this.N = N; this.is = is; this.h = w.h.slice(); this.d = w.melt.slice(); this.from = w.melt; this.land = w.h; this.top = w.roofs ? w.under : null; this.roof = w.roof;
    this.add = new Float32Array(A); this.shut = new Uint8Array(A); this.mark = new Uint8Array(A); this.sea = new Uint8Array(A); this.came = new Int32Array(A).fill(-1); this.all = []; /* the spots that move now, and how many */ this.live = new Int32Array(A); this.count = 0; this.hit = new Int32Array(A * 2); this.thin = new Float32Array(A); this.own = new Uint8Array(A); for (let k = 0; k < A; k++) this.thin[k] = is.film + is.rough * noise(k); this.steps = 0; this.work = 0; this.moved = 0; this.spring = w.lava ? { i: (w.lava.x + HALF) / cell, j: (w.lava.z + HALF) / cell, r: (w.lava.r / cell) ** 2 } : null;
    for (let k = 0; k < A; k++) if (this.h[k] < 0.05 && !this.d[k]) this.sea[k] = 1; for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) this.shut[k] = 1;
    this.wells = []; for (let n = 0; n < up.length; n += 3) { const ci = (up[n] + HALF) / cell, cj = (up[n + 1] + HALF) / cell, R = 1.4 / cell, at = []; for (let j = Math.max(0, Math.ceil(cj - R)); j <= Math.min(N - 1, cj + R); j++) for (let i = Math.max(0, Math.ceil(ci - R)); i <= Math.min(N - 1, ci + R); i++) if ((i - ci) ** 2 + (j - cj) ** 2 <= R * R && !this.shut[j * N + i]) at.push(j * N + i); if (at.length) this.wells.push({ at, left: up[n + 2] }); }
    this.near = Int32Array.of(1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N); { const s = this.spring; if (s) for (let k = 0; k < A; k++) if ((k % N - s.i) ** 2 + (Math.floor(k / N) - s.j) ** 2 < s.r) { this.own[k] = 1; this.thin[k] = 0; /* nothing stays on the walls of the crater */ } } for (let k = 0; k < A; k++) if (this.d[k] > 0 && !this.shut[k] && this.#falls(k)) { this.mark[k] = 1; this.live[this.count++] = k; }
  }
  /** How high it stands on a spot. Under a roof it cannot stand higher than that. */
  high(k) { const y = this.h[k] + this.d[k]; return this.top && this.roof[k] && y > this.top[k] ? this.top[k] : y; }
  /** Whether hardly anything lies around this spot. */
  lone(k) { const { d, near } = this; let n = 0; for (let q = 0; q < 8; q++) if (d[k + near[q]] > 0.03) n++; return n < 4; }
  /** Whether it would run on from here: only if it clearly stands too high, so that what came to rest stays at rest. */
  #falls(k) { const { h, d } = this, y = this.high(k); if (d[k] < this.thin[k] + 0.08 || y < 0.45) return false; for (let q = 0; q < 4; q++) { const n = k + this.near[q]; if (!this.shut[n] && y - Math.max(this.sea[n] ? 0 : -99, this.high(n)) > 0.12) return true; } return false; }
  /** One step for all that moves. false: nothing does any more. */
  step() {
    const { h, d, add, shut, sea, mark, N, top, roof, own, thin, from, came, all } = this, { pull, rush, hard, film, keep } = this.is, live = this.live, hit = this.hit, NEAR = this.near; let hits = 0, sum = this.wells.length ? this.#well() : 0; const count = this.count; this.work += count; this.steps++;
    for (let a = 0; a < count; a++) {
      const k = live[a]; mark[k] = 0; let y = h[k] + d[k], spare = d[k] - thin[k]; if (top && roof[k] && y > top[k]) y = top[k]; if (h[k] < 0.3 && y - 0.3 < spare) spare = y - 0.3; /* the sea stands beside it */ if (spare < 0.004) continue;
      let want = 0; for (let q = 0; q < 8; q++) {
        const n = k + NEAR[q]; W[q] = 0; if (shut[n]) continue; let t = h[n] + d[n]; if (top && roof[n] && t > top[n] - 0.02) continue; if (t < 0 && sea[n]) t = 0; const g = y - t; if (g < 0.006) continue;
        if (q < 4) want += W[q] = g * pull; else { const v = q < 6 ? N : -N; if (h[k + v] > y && h[n - v] > y) continue; want += W[q] = g * pull * SLANT * 0.5; }
      }
      if (want < 1e-4) continue; const mine = own[k], f = Math.min(1, spare * rush / want); let paid = 0;
      for (let q = 0; q < 8; q++) { const v = W[q]; if (!v) continue; const n = k + NEAR[q]; let g = v * f; if (mine && !own[n]) { paid += g / keep; } else paid += g; if (!add[n]) hit[hits++] = n; add[n] += g; sum += g; }
      if (!add[k]) hit[hits++] = k; add[k] -= Math.min(paid, d[k]);
    }
    let next = 0; for (let a = 0; a < hits; a++) {
      const k = hit[a], g = add[k]; add[k] = 0; if (!g) continue; d[k] = d[k] + g > 0 ? d[k] + g : 0; if (came[k] < 0) { came[k] = from[k] ? 0 : this.steps; all.push(k); }
      if (sea[k] && d[k] > 0 && top && roof[k] && h[k] + hard > top[k] - 0.6) d[k] = 0; /* no room for more rock under a roof */ else if (sea[k] && d[k] > 0) { const s = Math.min(d[k], hard); h[k] += s; d[k] -= s; if (h[k] > thin[k] * 1.6 - 0.2) sea[k] = 0; }
      if (!mark[k] && !shut[k]) { mark[k] = 1; live[next++] = k; } if (g > 0.0015 || g < -0.0015) for (let q = 0; q < 8; q++) { const n = k + NEAR[q]; if (!mark[n] && !shut[n] && d[n] > film) { mark[n] = 1; live[next++] = n; } }
    }
    this.count = next; this.moved += sum; return (next > 0 && sum > 0.02) || this.wells.length > 0;
  }
  /** A little more out of every well. */
  #well() {
    const { d, mark, live, came, all, from, is } = this; let sum = 0; for (const q of this.wells) { const g = Math.min(is.well, q.left / q.at.length); q.left -= g * q.at.length; sum += g * q.at.length; for (const k of q.at) { d[k] += g; if (came[k] < 0) { came[k] = from[k] ? 0 : this.steps + 1; all.push(k); } if (!mark[k]) { mark[k] = 1; live[this.count++] = k; } } }
    this.wells = this.wells.filter(q => q.left > 1e-6); return sum;
  }
  /** To the end, for the host. false: nothing to speak of happened. */
  run() { if (!this.count && !this.wells.length) return false; while (this.step() && this.steps < MOST && this.work < WORK); if (this.moved < 4) return false; this.#level(); return true; }
  /** What stands still is as flat as water, and single threads left hanging on a wall fall off it. */
  #level() {
    for (let n = 0; n < 3; n++) { const off = this.all.filter(k => this.d[k] > 0 && this.d[k] < this.is.film + this.is.rough + 0.1 && this.lone(k)); for (const k of off) this.d[k] = 0; }
    const { d, h, near } = this, done = new Uint8Array(d.length), deep = k => d[k] > (this.own[k] ? 0.1 : this.is.film + this.is.rough + 0.1);
    for (const a of this.all) { if (done[a] || !deep(a)) continue; const pool = [a]; done[a] = 1; let sum = 0; for (let i = 0; i < pool.length; i++) { const k = pool[i], y = this.high(k); sum += y; for (let q = 0; q < 4; q++) { const n = k + near[q]; if (!done[n] && deep(n) && Math.abs(this.high(n) - y) < 0.05) { done[n] = 1; pool.push(n); } } } const y = Math.round(sum / pool.length * 100) / 100; for (const k of pool) { if (this.came[k] < 0) { this.came[k] = 0; this.all.push(k); } d[k] = Math.max(0.1, y - h[k]); } }
  }
  /** How long it is shown, in seconds, and which step that is at each moment: a quick rush first, and then ever more steps for the slow rest. */
  get time() { return Math.round(Math.min(6.5, 1.4 + this.moved / 260 + this.steps / 420) * 10) / 10; }
  /** What is different now, as text: m the liquid, o the new rock. */
  told() { const { N, h, d, land, from, all } = this, wet = [], rock = []; for (const k of all) { if (Math.abs(d[k] - from[k]) > 0.004 || h[k] !== land[k]) wet.push(k); if (h[k] > land[k] + 0.004) rock.push(k); } return { m: pack(wet, k => d[k] > 0.03 ? h[k] + d[k] : null), ...(rock.length ? { o: pack(rock, k => h[k]) } : {}) }; }
}
const W = new Float64Array(8);
export const stepAt = (t, T, steps) => t >= T ? steps : Math.floor(steps * (Math.max(0, t) / T) ** 1.7);
export const momentOf = (step, T, steps) => T * (Math.max(0, step) / steps) ** (1 / 1.7);
/** Heights of spots as short text: runs of neighbours, each with its first spot (4 signs) and the heights in centimetres (3 signs each; 000: none). */
export const pack = (spots, high) => { spots.sort((a, b) => a - b); let s = '', was = -9; for (const k of spots) { if (k !== was + 1) s += (s ? ',' : '') + k.toString(36).padStart(4, '0'); was = k; const y = high(k); s += (y == null ? 0 : Math.max(1, Math.min(46655, Math.round((y + 20) * 100)))).toString(36).padStart(3, '0'); } return s; };
export const unpack = (s, each) => { if (s) for (const run of String(s).split(',')) { let k = parseInt(run.slice(0, 4), 36); for (let i = 4; i + 3 <= run.length; i += 3) { const v = parseInt(run.slice(i, i + 3), 36); each(k++, v ? v / 100 - 20 : null); } } };
