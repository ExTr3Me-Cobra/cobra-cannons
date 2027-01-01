// Whole matches, run by the real host with a clock that jumps ahead: hours of play in under a minute. Finds matches that hang, and counts what happened in them.
// node tests/fast.mjs [matches=24] [map,map,... or all]
import { mock } from 'node:test'; import { performance } from 'node:perf_hooks'; const real = performance.now.bind(performance); mock.timers.enable({ apis: ['setTimeout', 'Date'] });
const { Host } = await import('../docs/host.js'), { MAPS } = await import('../docs/sim.js'), many = +process.argv[2] || 24, maps = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : MAPS.map(m => m[0]), t0 = real(), seen = {}; let hung = 0, played = 0, turns = 0;
for (let n = 0; n < many; n++) {
  const map = maps[n % maps.length], count = 2 + n % 3, teams = n % 2 === 1; let over = false;      // p0 is a person who shoots badly, and takes the devil's deal half of the time
  const h = new Host(Array.from({ length: count }, (_, i) => ({ id: 'p' + i, name: 'N' + i, bot: i > 0, skill: n % 3 })), { map, lives: 1 + n % 2, sky: 'day', teams }, m => { seen[m.t] = (seen[m.t] || 0) + 1; if (m.t === 'over') over = true; if (m.t === 'turn') { turns++; if (m.p === 'p0') queueMicrotask(() => h.shoot('p0', { yaw: n, pitch: 1, power: 0.5, w: 'ball' })); } if (m.t === 'last' && n % 2) queueMicrotask(() => h.deal('p0')); });
  h.start(); for (let s = 0; s < 20000 && !over; s++) { mock.timers.tick(1000); played++; await 0; } if (!over) { hung++; console.log('NEVER ENDED', map, count, teams, h.turn, h.w.players.map(p => p.lives).join()); } h.stop();
}
const took = (real() - t0) / 1000; console.log(`${many} matches, ${turns} turns, ${(played / 3600).toFixed(1)} hours of play in ${took.toFixed(0)} s: ${Math.round(played / took)} times as fast. Never ended: ${hung}.`, JSON.stringify(seen)); process.exit(hung ? 1 : 0);
