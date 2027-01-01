// Computer players that try to break the game: node tools/break.mjs [seconds] [first seed] [map]. LAB=1 before it: only the experimental attacks, the Terrain Laser among them. Each match runs on a clock of its own, as fast as it goes, on every processor.
// Some dig under themselves, some bury people, some stack towers or shoot one spot for ever, some send the host nonsense, leave and come back. After every shot the world has to
// keep to the rules in check(); what does not is printed with the seed, and node tools/break.mjs 0 <seed> plays that match again.
import os from 'node:os'; import { spawn } from 'node:child_process'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const [secs = 60, first = 1, only = ''] = process.argv.slice(2), lab = !!process.env.LAB /* only the experimental attacks */, one = process.env.BREAK, root = path.join(import.meta.dirname, '..');
if (one === undefined && +secs) {
  const all = Math.min(4, os.cpus().length), out = await Promise.all(Array.from({ length: all }, (_, i) => new Promise(ok => { let s = ''; const c = spawn(process.execPath, [import.meta.filename, secs, first, only], { env: { ...process.env, BREAK: `${i}/${all}` } }); c.stdout.on('data', d => s += d); c.stderr.on('data', d => s += d); c.on('close', () => ok(s)); })));
  const kinds = new Map(); let matches = 0, shots = 0, turns = 0; for (const l of out.join('\n').split('\n')) { if (l.startsWith('{"kind"')) { const e = JSON.parse(l); if (!kinds.has(e.kind)) kinds.set(e.kind, []); kinds.get(e.kind).push(e); } else if (l.startsWith('done')) { const [, a, b, c] = l.split(' ').map(Number); matches += a; shots += b; turns += c; } else if (l.trim()) console.log(l); }
  for (const [k, l] of [...kinds].sort((a, b) => b[1].length - a[1].length)) { console.log(`${l.length} x ${k}`); for (const e of l.slice(0, 4)) console.log(`     seed ${e.seed} ${e.map} turn ${e.n}: ${e.what}`.slice(0, 400)); }
  console.log(`${matches} matches, ${shots} shots, ${turns} turns, ${[...kinds.values()].reduce((a, l) => a + l.length, 0)} breaks of ${kinds.size} kinds`); process.exit(kinds.size ? 1 : 0);
}
let clock = 1e12, queue = [], ids = 0; const real = performance.now.bind(performance); Date.now = () => clock; globalThis.setTimeout = (f, ms = 0) => { queue.push({ at: clock + Math.max(0, ms), f, id: ++ids }); return ids; }; globalThis.clearTimeout = id => { queue = queue.filter(t => t.id !== id); };
const S = await import(pathToFileURL(path.join(root, 'docs/sim.js'))), { Host } = await import(pathToFileURL(path.join(root, 'docs/host.js')));
const HABITS = ['aimer', 'digger', 'burier', 'tower', 'spot', 'wild', 'down', 'edge', 'warper', 'smart', 'sides'];
let shots = 0, turns = 0, beams = 0;
export function match(seed) {
  const r = S.rng(seed * 9973 + 5), pick = l => l[Math.floor(r() * l.length)], map = only || pick(S.MAPS)[0], many = 1 + Math.floor(r() * 4), bad = [], seen = new Set(); Math.random = r; queue = []; let n = 0, h = null, v = null, was = null, over = false;
  const say = (kind, what) => { if (seen.has(kind)) return; seen.add(kind); bad.push({ kind, seed, map, n, what: String(what) }); };
  const near = (a, b) => Math.abs(a - b) < 0.06;
  const check = (w, why) => {
    const { N, h: H } = w; let roofs = 0; for (let k = 0; k < N * N; k++) { if (!(H[k] > -60 && H[k] < 400)) { say('ground off the scale', `${why} h ${H[k]}`); break; } if (w.roof && w.roof[k]) { roofs++; if (!(w.under[k] < w.over[k])) { say('roof upside down', `${why} ${w.under[k]} ${w.over[k]}`); break; } if (w.under[k] < H[k] - 0.01) { say('roof in the floor', `${why} k ${k} floor ${H[k]} under ${w.under[k]} kind ${w.roof[k]} stuff ${w.stuff && w.stuff[k]}`); break; } } }
    if (w.roof && roofs !== w.roofs) say('roofs miscounted', `${why} ${w.roofs} but ${roofs}`);
    if (w.roofs) { const ok = new Uint8Array(N * N), todo = [], D = [1, -1, N, -N], ship = k => w.hull && w.stuff[k] === 2; for (let k = 0; k < N * N; k++) if (w.roof[k] && !ship(k) && D.some(d => !w.roof[k + d] && H[k + d] > w.under[k] - 0.5)) { ok[k] = 1; todo.push(k); } while (todo.length) { const k = todo.pop(); for (const d of D) if (w.roof[k + d] && !ok[k + d]) { ok[k + d] = 1; todo.push(k + d); } } for (let k = 0; k < N * N; k++) if (w.roof[k] && !ok[k] && !ship(k)) { say('hangs in the air', `${why} k ${k} ${w.under[k]}-${w.over[k]}`); break; } }
    for (const p of w.players) {
      if (!Number.isFinite(p.gold) || p.gold < 0 || !Number.isInteger(p.gold)) say('gold', `${why} ${p.gold}`); if (!(p.hp >= 0 && p.hp <= 100)) say('health', `${why} ${p.hp}`); if (!Number.isInteger(p.lives) || p.lives < 0) say('lives', `${why} ${p.lives}`); if (p.lost) say('left marked as lost', why);
      if (p.lives <= 0 || p.down) continue; if (p.hp <= 0) say('alive with no health', why); if (!(Math.abs(p.x) < w.HALF && Math.abs(p.z) < w.HALF)) { say('off the map', `${why} ${p.x} ${p.z}`); continue; }
      const y = w.at(p.x, p.z, p.y); if (!near(p.y, y)) say('not on the ground', `${why} ${p.id} y ${p.y} ground ${y} at ${p.x} ${p.z}`); if (p.y < 0.05) say('stands in the sea', `${why} ${p.y}`); if (w.liquid(p.x, p.z, p.y) != null) say('stands in water or lava', `${why} ${p.y}`);
      if (w.props) for (const q of w.props) if (q.up && Math.hypot(q.x - p.x, q.z - p.z) < 2.2) say('inside a thing of the armies', `${why} ${q.k} ${p.x} ${p.z}`);
      const g = w.ground(p.x, p.z, p.y + 0.3); if (g.c - p.y < 1.5) say('head in the roof', `${why} ${p.id} y ${p.y} roof ${g.c} floor ${g.y} at ${p.x} ${p.z}`); if (g.y > p.y + 1.2) say('stuck in a wall', `${why} ${p.id} y ${p.y} wall ${g.y} at ${p.x} ${p.z}`);
    }
  };
  const hear = m => {      // as a guest's screen does
    let s; try { s = JSON.stringify(m); } catch (e) { return say('cannot be sent', e.message); } if (/[:[,]null/.test(s.replace(/"(q|v|s|z|calm|team|by|off|x|z|still)":null/g, ''))) say('empty number in a message', m.t + ' ' + s.match(/.{40}[:[,]null.{20}/)?.[0]); if (s.length > 200000) say('message too big', `${m.t} ${s.length}`); m = JSON.parse(s);
    if (m.t === 'start') { v = S.unpack(m.d); return; } if (!v) return;
    if (m.t === 'turn') { turns++; const p = v.players.find(p => p.id === m.p); p.gold = m.gold; if (v.props) { v.roll(1); v.drive(m.tanks); } if (m.spawn) { if (m.spawn.e) v.edit(m.spawn.e); Object.assign(p, { x: m.spawn.x, z: m.spawn.z, hp: 100, down: false }); } if (h) check(h.w, 'at a turn'); same('at a turn'); }
    if (m.t === 'shot') {
      shots++; n++; const o = m.o; if (!(o.end > 0 && o.end < 34)) say('shot without an end', `${o.w} ${o.end}`); try { S.kill(o); } catch (e) { say('kill', e.stack); }
      const edit = o.ev.find(e => e.k === 'edit'), first = o.ev.find(e => e.k === 'ball'); if (first && o.w !== 'roller' && o.w !== 'bounce' && o.w !== 'drill' && o.w !== 'warp') { const q = first.pts; for (let i = 3; i < q.length - 9; i += 3) { if (edit && first.t + (i + 3) / 90 > edit.t) break; for (const f of [0.25, 0.5, 0.75, 1]) { const x = q[i] + (q[i + 3] - q[i]) * f, y = q[i + 1] + (q[i + 4] - q[i + 1]) * f, z = q[i + 2] + (q[i + 5] - q[i + 2]) * f, g = v.ground(x, z, y, q[i + 1]); if (y < g.y - 1 && y > -2) { say('flew through the ground', `${o.w} at ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}, ground ${g.y.toFixed(1)}`); i = 1e9; break; } } } }
      if (o.tanks) { v.ways.clear(); for (const [i, x, z, a] of o.tanks) Object.assign(v.props[i], { x, z, a }); } for (const e of o.ev) { if (e.k === 'edit') v.edit(e.e); } v.players = m.now.players; v.chests = m.now.chests; v.wind = m.now.wind; if (m.now.kegs) v.kegs = m.now.kegs; check(h.w, 'after ' + o.w + (o.env ? ' (nature)' : '')); same('after ' + o.w);
    }
    if (m.t === 'beam') { v.ways.clear(); if (m.o.tanks && v.props) for (const [i, x, z, a] of m.o.tanks) Object.assign(v.props[i], { x, z, a }); for (const e of m.o.ev) if (e.k === 'edit') v.edit(e.e); if (m.now.players) v.players = m.now.players; if (m.now.chests) v.chests = m.now.chests; if (m.now.wind) v.wind = m.now.wind; if (m.now.kegs) v.kegs = m.now.kegs; if (h) { if (m.off) { check(h.w, 'after a beam'); same('after a beam'); } /* (between two steps something may hang in the air) */ } }
    if (m.t === 'over') over = true;
  };
  const same = why => { if (!h) return; if (v.props) for (let i = 0; i < v.props.length; i++) { const a = v.props[i], b = h.w.props[i]; if (a.up !== b.up || a.hp !== b.hp || a.x !== b.x || a.z !== b.z || Math.abs(a.a - b.a) > 0.011) { say('two different armies', `${why} ${i} ${JSON.stringify(a)} ${JSON.stringify(b)}`); v = S.unpack(S.pack(h.w)); return; } }  for (const k of ['h', 'roof', 'under', 'over', 'sand']) if (v[k]) for (let i = 0; i < v[k].length; i++) if (!Object.is(v[k][i], h.w[k][i]) && !(k !== 'h' && k !== 'sand' && !v.roof[i] && !h.w.roof[i])) { say('two different worlds', `${why} ${k} ${i}: ${h.w[k][i]} here, ${v[k][i]} there`); v = S.unpack(S.pack(h.w)); return; } };
  const ids_ = Array.from({ length: many }, (_, i) => 'p' + i), habit = {}, aim0 = {}; const seats = ids_.map((id, i) => { const bot = i > 0 && r() < 0.35; habit[id] = bot ? null : pick(HABITS); return { id, name: id, bot: bot || undefined, skill: Math.floor(r() * 3), team: Math.floor(r() * 2) }; });
  const opts = { map, lives: 1 + Math.floor(r() * 5), teams: r() < 0.4, free: r() < 0.5, endless: r() < 0.3, quick: r() < 0.3, blind: r() < 0.8, seed: seed * 7919 % 4294967296, sky: 'any' };
  const junk = () => pick([NaN, Infinity, -1, 1e9, '5', null, undefined, {}, [], 0, 0.5, '__proto__', true]);
  const shoot = id => {
    const w = h.w, p = w.players.find(p => p.id === id); if (r() < 0.06) { h.shoot(id, { yaw: junk(), pitch: junk(), power: junk(), w: junk() }); h.aim(id, { yaw: junk(), pitch: junk(), q: junk(), z: junk(), w: junk() }); } if (h.turn !== id) return; if (lab && r() < 0.12) { p.gold += 2000; h.beam(id, { on: true, w: 'carve', yaw: r() * 6.28, pitch: r() * 1.6 - 1.1, q: 0.5 }); beams++; for (let i = 0; i < 12 && h.burning; i++) { h.aim(id, { yaw: p.yaw + r() * 0.3 - 0.15, pitch: p.pitch + r() * 0.2 - 0.1, q: 0.5, w: 'carve' }); queue.sort((a, b) => a.at - b.at || a.id - b.id); const t = queue.shift(); if (!t) break; clock = Math.max(clock, t.at); t.f(); } if (h.burning) h.beam(id, { on: false }); return; } if (w.free) p.gold = Math.max(p.gold, 0); else if (r() < 0.5) p.gold += 800;
    const arms = S.WEAPONS.filter(a => !a.rate && (!lab || a.x)).map(a => a.id), foes = w.players.filter(q => q !== p && q.lives > 0 && !q.down), f = foes.length ? pick(foes) : null, to = f ? Math.atan2(f.x - p.x, f.z - p.z) : r() * 6.28; let a = { yaw: to, pitch: 0.2 + r() * 0.8, power: r(), w: pick(arms) };
    const k = habit[id]; if (k === 'smart' || (k === 'aimer' && r() < 0.6)) { const t = real(), b = S.think(w, id, 2, 2, r); if (real() - t > 2500) say('slow to think', `${Math.round(real() - t)} ms`); if (b) a = b; if (k === 'aimer') a.w = pick(arms); }
    else if (k === 'digger') a = { yaw: r() * 6.28, pitch: -1.25, power: r(), w: pick(['digger', 'bigdig', 'drill', 'keg', 'ball']) }; else if (k === 'burier') a.w = pick(['mound', 'mound', 'tower', 'mound', 'digger']); else if (k === 'tower') a = { yaw: to, pitch: 1.45, power: r() * 0.3, w: pick(['tower', 'tower', 'mound', 'drill']) };
    else if (k === 'spot') { a = aim0[id] ||= { yaw: r() * 6.28, pitch: r() * 0.6, power: 0.3 + r() * 0.7, w: pick(['bigdig', 'digger', 'ball', 'keg']) }; if (r() < 0.05) delete aim0[id]; } else if (k === 'down') a = { yaw: to, pitch: r() * -1.2, power: 1, w: pick(arms) }; else if (k === 'edge') a = { yaw: Math.atan2(p.x, p.z), pitch: pick([0.1, 0.7, 1.45, -0.3]), power: pick([0, 1, 1, 0.5]), w: pick(arms) }; else if (k === 'warper') a.w = pick(['warp', 'hop', 'warp', 'digger', 'tower']); else if (k === 'sides') a = { yaw: to, pitch: r() * 0.25 - 0.1, power: 0.7 + r() * 0.3, w: pick(['ball', 'rocket', 'bounce', 'roller', 'digger', 'cross']) };
    if (S.cost(w, S.weapon(a.w)) > p.gold) a.w = 'ball'; const t = real(); h.aim(id, { ...a, q: a.power }); h.shoot(id, a); if (real() - t > 1500) say('slow shot', `${a.w} ${Math.round(real() - t)} ms`); if (h.turn === id) { say('shot not taken', JSON.stringify(a)); h.next(); }
  };
  try {
    h = new Host(seats, opts, hear); h.start(); check(h.w, 'at the start'); let quiet = 0, lastN = -1, since = clock; const people = ids_.filter(i => habit[i]), out = new Set();
    for (let step = 0; step < 900 && !over && n < 45; step++) {
      if (h.turn && habit[h.turn] && !out.has(h.turn) && !h.paused && (r() < 0.9 || !queue.length)) { shoot(h.turn); }
      else if (!queue.length) { say('the match stands still', `turn ${h.turn} paused ${h.paused} call ${!!h.call} due ${!!h.due} fates ${h.fates} alone ${many === 1}`); break; }
      else { queue.sort((a, b) => a.at - b.at || a.id - b.id); const t = queue.shift(); clock = Math.max(clock, t.at); t.f(); }
      const id = pick(ids_), q = h.w.players.find(p => p.id === id), e = r();
      if (e < 0.05) h.bet(id, { n: pick([1, q.gold, Math.ceil(q.gold / 2), junk()]) }); else if (e < 0.08) h.deal(id); else if (e < 0.11) h.give(id, { to: pick(ids_), n: pick([1, q.gold, junk()]) }); else if (e < 0.125 && people.length) { const d = pick(people); if (out.has(d)) { out.delete(d); hear(h.again()[0]); h.back(d); } else if (out.size < people.length - 1) { out.add(d); h.gone(d); } } else if (e < 0.14 && people.length) h.nap(pick(people), r() < 0.5);
      else if (e < 0.15 && n && !over) { const s = JSON.parse(JSON.stringify(h.save())); h.stop(); queue = []; h = new Host(seats, opts, hear, s); v = S.unpack(s.d); same('after loading again'); h.resume(); out.clear(); }
      if (n !== lastN) { lastN = n; since = clock; } else if (clock - since > 9e5 && many > 1) { say('nothing happens for a quarter of an hour', `turn ${h.turn}`); break; }
    }
    if (h) { const u = S.unpack(JSON.parse(JSON.stringify(S.pack(h.w)))); v = u; same('a device that joins at the end'); h.stop(); }
  } catch (e) { say('crash: ' + e.message.slice(0, 80), e.stack.split('\n').slice(0, 4).join(' | ') + ' habits ' + Object.values(habit)); }
  return bad;
}
const print = l => { for (const e of l) console.log(JSON.stringify(e)); };
if (!+secs) print(match(+first)); else { const [i, all] = one.split('/').map(Number), end = real() + secs * 1000; let m = 0; for (let s = +first + i; real() < end; s += all) { print(match(s)); m++; } console.log('done', m, shots, turns); } process.exit(0);
