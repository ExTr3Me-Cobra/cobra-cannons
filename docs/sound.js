// Every sound but the song is made here, so there are no other sound files. Nothing plays before the first tap: browsers do not allow it.
import { note } from './diag.js?v=2701012132';
// Songs (tools/song.js): one for the menu and one for each map, loaded when needed. Each file holds half a second of itself before and after one
// full round, so the jump back is never heard. Here: the seconds of one round.
export const ROUNDS = { menu: 69.888, cove: 47.52, twins: 51.2, ring: 53.76, isles: 55.2, ridge: 51.2, volcano: 52.8, desert: 60.8, frost: 57.6, tide: 48, wreck: 57.6, fort: 57.6, twister: 66.304, trench: 104.34782608695653, glitch: 576 / 7 }; const LEAD = 0.5;
let startAt = 0, startName = '', began = 0, want = 'menu', playing = '', heard = -1, heardAt = 0, song = null, songName = '', ctx = null, tune = null, tuneOut = null, calm = false, making = false, out = null, hiss = null;
export let muted = false; try { muted = localStorage.cannonMute === '1'; } catch (e) {}
export function setMuted(on) { muted = on; try { localStorage.cannonMute = on ? '1' : ''; } catch (e) {} if (out) out.gain.value = on ? 0 : 0.7; }
export function wake() {
  try {
    // An iPhone can say the sound is running while its clock stands still: then start again with a fresh one.
    const now = performance.now(); if (ctx && broken) renew('it was interrupted'); else if (ctx && ctx.state === 'running' && now - heardAt > 700) { if (ctx.currentTime === heard) renew('its clock stood still'); else { heard = ctx.currentTime; heardAt = now; } }
    if (!ctx) begin(new (window.AudioContext || window.webkitAudioContext)());
    if (ctx.state !== 'running') { nudge(ctx); ctx.resume().catch(e => note('sound', 'the phone refused: ' + e.message)); } startTune();
  } catch (e) { note('sound', e); }
}
function begin(made) { ctx = made; note('sound', 'made, ' + ctx.state); listen(ctx); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.7; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const nudge = c => { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); };
// A fresh sound takes over only once it really runs: an iPhone may refuse it (after a pull at the lever, say), and then the old one goes on until the next tap.
let spare = null;
function renew(why) { const c = spare ||= new (window.AudioContext || window.webkitAudioContext)(), take = () => { if (spare !== c || c.state !== 'running') return; spare = null; c.removeEventListener('statechange', take); afresh(why); begin(c); startTune(); }; c.addEventListener('statechange', take); nudge(c); c.resume().catch(() => {}); take(); }
export let music = true; try { music = localStorage.cannonMusic !== '0'; } catch (e) {}
let hush = 0;
const level = () => music ? performance.now() < hush ? 0.05 : calm ? 0.2 : 0.4 : 0;
// A number for each song's file, written by tools/stamp.sh: a new song gets a new address, or a phone would go on with the old one it has kept.
const FILES = { menu: 2920977764, cove: 3475798637, desert: 568773014, fort: 313994271, frost: 1055443412, glitch: 563211316, isles: 3695285530, ridge: 3400654939, ring: 2112161380, tide: 2324043088, trench: 4291492170, twins: 3100074221, twister: 2476914048, volcano: 3950352560, wreck: 3277059544 };
const address = name => (name === 'menu' ? 'music.mp3' : 'music/' + name + '.mp3') + '?v=' + FILES[name];
/** The song for a map, or 'menu'. The one before goes on until the new one is loaded, and then fades out under it. */
export function theme(name) { const to = ROUNDS[name] ? name : 'menu'; if (to === want) return; want = to; startTune(); }
async function startTune() {
  if (!ctx || making || !music || (tune && playing === want && songName === address(want))) return; making = true; const name = want, file = address(name), c = ctx; let ok = false;
  try {
    if (songName !== file) { const r = await fetch(file); if (!r.ok) throw new Error('status ' + r.status); const got = await r.arrayBuffer(), buf = await new Promise((yes, no) => c.decodeAudioData(got, yes, no)); song = buf; songName = file; }      // only one is kept: they are big once unpacked
    if (c === ctx && name === want) {
      if (tune) { const old = tune; tuneOut.gain.setTargetAtTime(0, c.currentTime, 0.45); old.stop(c.currentTime + 3); }
      tuneOut = c.createGain(); tuneOut.gain.value = 0; tuneOut.connect(c.destination); tune = c.createBufferSource(); tune.buffer = song; tune.loop = true; tune.loopStart = LEAD; tune.loopEnd = LEAD + ROUNDS[name]; tune.connect(tuneOut); if (file !== startName) { startName = file; startAt = 0; } began = c.currentTime; tune.start(0, LEAD + startAt); playing = name; fade(); note('sound', 'music started: ' + name); } ok = true;
  } catch (e) { note('sound', 'no music: ' + name + ', ' + e.message); } making = false; if (ok && (name !== want || c !== ctx)) startTune();
}
function fade() { if (tuneOut) tuneOut.gain.setTargetAtTime(level(), ctx.currentTime, 0.4); }
export function setMusic(on) { music = on; try { localStorage.cannonMusic = on ? '1' : '0'; } catch (e) {} startTune(); fade(); }
/** Quieter during a match, so the cannons are heard. */
export function inMatch(on) { calm = on; fade(); }
// Away and back. A phone may refuse to go on at the first moment, so it is asked a few times. An iPhone can also come back saying that it plays
// while nothing is heard: after a break the first tap therefore starts the sound afresh, at the same place in the song.
let broken = false;
const go = () => { if (ctx && !document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { if (ctx.state === 'interrupted') broken = true; ctx.suspend().catch(() => {}); } else for (const ms of [0, 250, 800, 2000, 4000]) setTimeout(go, ms); });
for (const t of ['pageshow', 'focus']) addEventListener(t, go);
function afresh(why) { note('sound', why + ', so it starts again'); if (tune) startAt = (startAt + ctx.currentTime - began) % ROUNDS[playing]; const old = ctx; ctx = tune = tuneOut = null; playing = ''; broken = false; old.close().catch(() => {}); }
function listen(c) { c.addEventListener('statechange', () => { if (c !== ctx) return; note('sound', c.state); if (c.state === 'interrupted') broken = true; }); }
// The next version of the game goes on with the same sound, so the song does not stop.
const L = window.LIVE, was = L && L.hand.sound; if (was && was.is === 1 && was.ctx) { ({ ctx, tune, tuneOut, out, hiss, song, songName, startName, startAt, began, playing, want, calm, broken } = was); listen(ctx); startTune(); }
if (L) L.off(() => { L.hand.sound = { is: 1, ctx, tune, tuneOut, out, hiss, song, songName, startName, startAt, began, playing, want, calm, broken }; ctx = null; });
export const tuneState = () => ({ ready: !!tune, song: playing, running: ctx && ctx.state, clock: ctx && Math.round(ctx.currentTime), level: tuneOut && tuneOut.gain.value });
function noise(long, loud, from, to, kind = 'lowpass') { if (!ctx || muted) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = hiss; f.type = kind; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + long); s.connect(f); f.connect(g); g.connect(into || out); s.start(t, Math.random()); s.stop(t + long); }
function tone(from, to, long, loud, shape = 'sine', wait = 0) { if (!ctx || muted) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait; o.type = shape; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g); g.connect(into || out); o.start(t); o.stop(t + long + 0.02); }
/** Where sounds go while the battle makes one: a place to the left or right, quieter than the match itself. */
let into = null, places = null; function war(v, make) { if (v < 0.04 || !ctx || muted || document.hidden) return; if (!places || places.ctx !== ctx) { places = { ctx, l: [-0.8, -0.4, 0, 0.4, 0.8].map(p => { const g = ctx.createGain(); g.connect(out); if (!ctx.createStereoPanner) return g; const s = ctx.createStereoPanner(); s.pan.value = p; s.connect(g); return { in: s, g }; }) }; } const q = places.l[Math.round(((war.to || 0) + 0.8) / 0.4)] || places.l[2]; (q.g || q).gain.value = calm ? 0.62 : 0.12; into = q.in || q; try { make(); } finally { into = null; } }
/** The Terrain Laser: one sound that winds up, holds for as long as it burns, and winds down. */
let held = null;
function humOn(hit) {
  if (held && held.c !== ctx) { clearTimeout(held.dog); held = null; } if (!ctx) return;
  if (!held) {
    const c = ctx, t = c.currentTime, all = c.createGain(), low = c.createBiquadFilter(), tones = [], srcs = []; all.gain.setValueAtTime(0.0001, t); all.gain.exponentialRampToValueAtTime(0.2, t + 0.18); all.connect(out); low.type = 'lowpass'; low.Q.value = 5; low.frequency.setValueAtTime(220, t); low.frequency.exponentialRampToValueAtTime(1500, t + 0.45); low.connect(all);
    const osc = (shape, f, loud, to) => { const o = c.createOscillator(), g = c.createGain(); o.type = shape; o.frequency.setValueAtTime(f * 0.3, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.4); g.gain.value = loud; o.connect(g); g.connect(to); o.start(t); tones.push([o, f]); srcs.push(o); };
    osc('sawtooth', 98, 0.3, low); osc('sawtooth', 98.9, 0.3, low); osc('sawtooth', 147.4, 0.16, low); osc('sine', 49, 0.6, all); osc('triangle', 784, 0.05, all); osc('triangle', 789, 0.05, all);
    const swing = (f, much, where) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = much; o.connect(g); g.connect(where); o.start(t); srcs.push(o); }; swing(7.3, 380, low.frequency); swing(0.9, 260, low.frequency);
    const s = c.createBufferSource(), band = c.createBiquadFilter(), sizzle = c.createGain(); s.buffer = hiss; s.loop = true; band.type = 'bandpass'; band.frequency.value = 2400; band.Q.value = 0.8; sizzle.gain.setValueAtTime(0.0001, t); s.connect(band); band.connect(sizzle); sizzle.connect(all); s.start(t); srcs.push(s); swing(23, 500, band.frequency);
    held = { c, all, low, tones, srcs, sizzle, dog: 0 }; noise(0.2, 0.16, 600, 5000, 'bandpass');
  }
  held.sizzle.gain.setTargetAtTime(hit ? 0.42 : 0.07, ctx.currentTime, 0.08); clearTimeout(held.dog); held.dog = setTimeout(humOff, 1500);      // (also goes out if nobody says so)
}
function humOff() {
  const q = held; if (!q) return; held = null; clearTimeout(q.dog); const t = q.c.currentTime, set = (p, to, long) => { const v = Math.max(0.0001, p.value); p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.exponentialRampToValueAtTime(to, t + long); };
  for (const [o, f] of q.tones) set(o.frequency, f * 0.12, 1.15); set(q.low.frequency, 90, 1.1); set(q.sizzle.gain, 0.0001, 0.18); set(q.all.gain, 0.0001, 1.25); for (const s of q.srcs) s.stop(t + 1.3); q.srcs[0].onended = () => q.all.disconnect();
  if (q.c === ctx) { noise(0.9, 0.07, 3200, 200, 'bandpass'); tone(140, 45, 0.16, 0.14, 'square', 0.95); }      // steam, and the clunk at the end
}
export const play = {
  laser: humOn, laserOff: humOff,
  shot() { noise(0.5, 0.9, 2400, 120); tone(150, 38, 0.4, 0.9); },
  boom(r) { noise(0.6 + r * 0.1, 1, 1400, 50); tone(95, 26, 0.5 + r * 0.06, 1); },
  splash() { noise(0.7, 0.5, 3500, 500, 'bandpass'); tone(420, 120, 0.2, 0.2); },
  puff() { noise(0.35, 0.3, 900, 200); tone(260, 620, 0.25, 0.2, 'triangle'); },
  /** The battle on No Man's Land. side: where the next ones come from, -1 left to 1 right; v: how near, 0 to 1. From afar only the low part of a shot is left. In the waiting room all of it is faint. */
  side(to) { war.to = to; },
  crack(v) { war(v, () => { noise(0.05, 0.75 * v, 2600 + 5000 * v, 1100); noise(0.16, 0.4 * v, 900 + 1500 * v, 240); tone(210, 70, 0.07, 0.3 * v); noise(0.55, 0.07 * v, 700, 160); }); },
  thump(v) { war(v, () => { noise(0.12, 0.7 * v, 500 + 3000 * v, 300); noise(1.3, 0.75 * v, 420 + 500 * v, 42); tone(88, 27, 0.8, 0.8 * v); }); },
  burst(v) { war(v, () => { noise(0.9, 0.8 * v, 700 + 1600 * v, 50); tone(70, 24, 0.7, 0.7 * v); noise(1.1, 0.12 * v, 4200, 1400, 'bandpass'); }); },
  whistle(v) { war(v, () => { tone(1750, 520, 1.1, 0.075 * v, 'sine'); noise(1.1, 0.1 * v, 2600, 700, 'bandpass'); }); },
  rattle(v, n) { for (let i = 0; i < n; i++) setTimeout(() => war(v, () => { noise(0.06, 0.6 * v, 1500, 500); tone(150, 70, 0.05, 0.3 * v); }), i * 92); },
  /** The air raid: a siren that is wound up by hand, and a bomb on its way down. */
  siren() { war(0.8, () => { tone(190, 540, 1.5, 0.11, 'sawtooth'); tone(193, 546, 1.5, 0.08, 'triangle'); tone(540, 250, 1.6, 0.1, 'sawtooth', 1.4); }); },
  fall() { war(0.7, () => { const f = 0.85 + Math.random() * 0.3; tone(1900 * f, 480 * f, 2.3, 0.045); }); },
  far(v) { war(v, () => { noise(2.2, 0.26 * v, 210, 38); tone(52, 26, 1.5, 0.22 * v); }); },
  motor(v, f) { war(v, () => { for (let i = 0; i < 6; i++) tone(f * (1 + Math.random() * 0.05), f * 0.82, 0.075, 0.13 * v, 'sawtooth', i * 0.078); }); },
  yell(v, wait) { setTimeout(() => war(v, () => { for (let i = 0; i < 7; i++) tone(210 + Math.random() * 150, 190 + Math.random() * 60, 0.7 + Math.random() * 0.6, 0.05 * v, 'sawtooth', Math.random() * 0.5); noise(1.3, 0.3 * v, 800, 1100, 'bandpass'); }), wait * 1000); },
  pipe(v) { war(v, () => { for (let i = 0; i < 11; i++) tone(2350 + i % 2 * 140, 2310 + i % 2 * 140, 0.09, 0.13 * v, 'triangle', i * 0.085); }); },
  coin() { [880, 1175, 1568].forEach((f, i) => tone(f, f, 0.22, 0.22, 'triangle', i * 0.07)); },
  lost() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.3, 0.25, 'sawtooth', i * 0.14)); },
  turn() { tone(523, 523, 0.16, 0.3, 'triangle'); tone(784, 784, 0.3, 0.3, 'triangle', 0.13); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 0.3, 'triangle', i * 0.13)); },
  sizzle() { noise(1.1, 0.6, 5000, 700, 'bandpass'); noise(0.5, 0.6, 500, 90); },
  // The experimental attacks
  quack() { const f = 0.9 + Math.random() * 0.25; tone(620 * f, 400 * f, 0.13, 0.3, 'sawtooth'); tone(930 * f, 560 * f, 0.11, 0.16, 'square'); tone(560 * f, 360 * f, 0.14, 0.26, 'sawtooth', 0.16); },
  hole(d) { for (let i = 0; i < d - 0.5; i += 0.5) { tone(34 + i * 7, 52 + i * 9, 0.7, 0.5, 'sawtooth', i); tone(300 + i * 60, 60, 0.6, 0.09, 'triangle', i + 0.1); } tone(70, 24, d + 0.2, 0.9); tone(220, 34, d, 0.25, 'sawtooth'); noise(d, 0.4, 180, 2600, 'bandpass'); },
  charge() { tone(180, 1500, 1.15, 0.12, 'sawtooth'); tone(90, 750, 1.15, 0.16, 'square'); [0, 0.3, 0.6, 0.85].forEach(w => tone(1400, 1400, 0.07, 0.14, 'square', w)); },
  beam() { tone(880, 190, 1.7, 0.16, 'sawtooth'); tone(886, 196, 1.7, 0.14, 'sawtooth'); tone(55, 42, 1.7, 0.6); noise(1.7, 0.45, 5200, 1500, 'bandpass'); },
  jet() { noise(1.4, 0.5, 500, 3200, 'bandpass'); tone(120, 420, 1.1, 0.14, 'sawtooth'); },
  meteor() { noise(1.3, 0.22, 3200, 300, 'bandpass'); tone(900, 180, 1.2, 0.05); },
  zap() { noise(0.28, 0.8, 9000, 900, 'highpass'); tone(2400, 90, 0.22, 0.3, 'sawtooth'); tone(1700, 60, 0.3, 0.2, 'square'); },
  chord() { [110, 131, 156, 185, 220, 233, 311, 392, 466, 622].forEach((f, i) => tone(f, f * 0.995, 2.2 - i * 0.1, 0.17, i % 2 ? 'triangle' : 'sawtooth', i * 0.008)); noise(0.5, 0.6, 3000, 200); },
  push() { tone(60, 190, 0.22, 0.5, 'triangle'); noise(1.5, 1, 260, 2600, 'bandpass'); noise(0.9, 0.7, 900, 60); tone(150, 24, 1.3, 1); tone(75, 20, 1.5, 0.8, 'triangle', 0.05); },
  quake() { for (let i = 0; i < 5; i++) { tone(30 + i * 4, 24, 1, 0.9, 'sawtooth', i * 0.7); tone(58, 30, 0.8, 0.7, 'triangle', i * 0.7 + 0.3); } noise(3.6, 0.8, 240, 60); noise(1.2, 0.5, 1800, 200, 'bandpass'); },
  erupt() { noise(2.4, 1, 1600, 50); tone(70, 22, 2.2, 1); tone(120, 30, 1.2, 0.5, 'sawtooth'); },
  rod() { noise(0.25, 1, 9000, 300); noise(3.4, 1, 700, 30); tone(70, 18, 3, 1); [523, 1187, 1871, 2793].forEach((f, i) => tone(f, f * 0.995, 2.8 - i * 0.5, 0.14 / (i + 1), 'sine', 0.05)); },
  shock() { noise(0.7, 1, 400, 4000, 'bandpass'); tone(210, 30, 0.7, 1); },
  squeak() { [0, 0.12, 0.22, 0.42, 0.52].forEach(w => tone(3100 + Math.random() * 900, 2300, 0.07, 0.1, 'sine', w)); noise(0.5, 0.18, 900, 500, 'bandpass'); },
  finale() { noise(0.5, 0.8, 2600, 120); tone(120, 40, 0.4, 0.7); for (let i = 0; i < 14; i++) tone(1500 + Math.random() * 1800, 700, 0.06, 0.09, 'square', 0.15 + Math.random() * 0.7); },
  swap() { tone(300, 1400, 0.3, 0.25, 'triangle'); tone(1400, 300, 0.3, 0.25, 'triangle', 0.22); },
  nuke() { noise(4.2, 1, 900, 30); noise(0.5, 1, 7000, 200); tone(64, 18, 3.8, 1); tone(40, 22, 4, 0.8, 'triangle', 0.2); },
  /** Lava in the water. */
  hiss() { noise(1.1, 0.34, 6500, 2400, 'bandpass'); noise(0.9, 0.22, 380, 120); },
  gulp() { [0, 0.16, 0.32].forEach((w, i) => tone(190 + i * 40, 320 + i * 60, 0.11, 0.35, 'sine', w)); tone(660, 990, 0.3, 0.2, 'triangle', 0.5); },
  clang() { [1210, 1730, 2590].forEach(f => tone(f, f * 0.99, 0.5, 0.16, 'triangle')); noise(0.1, 0.4, 6000, 2000); },
  broadside() { for (let i = 0; i < 7; i++) setTimeout(() => { noise(0.4, 0.35, 900, 80); tone(85, 32, 0.35, 0.35); }, i * 130); },
  thunder() { setTimeout(() => noise(1.9, 0.5, 420, 40), 500 + Math.random() * 900); },
  /** Time stands still: the music sinks away, a long breath, and a rise into the hit. */
  slowmo(long) { hush = performance.now() + long * 1000; fade(); setTimeout(fade, long * 1000 + 60); noise(0.9, 0.5, 2600, 90); tone(210, 42, 0.9, 0.5); setTimeout(() => noise(0.7, 0.35, 120, 3200), Math.max(0, long - 0.7) * 1000); },
  howl() { noise(2.6, 0.28, 500, 1100, 'bandpass'); tone(310, 250, 2.2, 0.035, 'sine'); tone(210, 330, 2.4, 0.03, 'sine', 0.3); },
  whirl() { noise(0.9, 0.7, 300, 2600, 'bandpass'); tone(140, 520, 0.8, 0.18, 'triangle'); },
  rumble() { noise(1.3, 0.9, 260, 60); tone(48, 70, 1.1, 0.5); },
  dud() { tone(190, 120, 0.22, 0.25, 'triangle'); tone(140, 80, 0.3, 0.25, 'triangle', 0.16); },
  tease() { for (let i = 0; i < 8; i++) tone(420 + i * 55, 440 + i * 55, 0.07, 0.14, 'square', i * 0.13); },
  tick() { tone(1200, 900, 0.03, 0.08, 'square'); },
};
