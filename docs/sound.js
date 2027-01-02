// Every sound but the songs and the Grenade Launcher (launcher.wav) is made here. Nothing plays before the first tap: browsers do not allow it.
import { fire, keep } from './guns.js?v=2701021307';
import { THUUMP } from './sim.js?v=2701021307';
import { note } from './diag.js?v=2701021307';
import { air, sounding } from './flight.js?v=2701021307';
// Songs (tools/song.js): one for the menu and one for each map, loaded when needed. Each file holds half a second of itself before and after one
// full round, so the jump back is never heard. Here: the seconds of one round.
export const ROUNDS = { menu: 69.888, cove: 47.52, isles: 55.2, ridge: 51.2, volcano: 52.8, desert: 1200 / 13, frost: 69.12, tide: 74.88, wreck: 96, fort: 58.8, twister: 66.304, trench: 104.34782608695653, isle: 75.2, dam: 80, glitch: 9600 / 94 }; const LEAD = 0.5;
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
let grenade = null, fetching = false;
/** The one recording, fetched once and kept unpacked. */
async function load() { if (grenade || fetching || !ctx) return; fetching = true; const c = ctx; try { const r = await fetch('launcher.wav?v=3'); if (!r.ok) throw new Error('status ' + r.status); const got = await r.arrayBuffer(); grenade = await new Promise((yes, no) => c.decodeAudioData(got, yes, no)); } catch (e) { note('sound', 'no launcher: ' + e.message); } fetching = false; }
function begin(made) { ctx = made; load(); note('sound', 'made, ' + ctx.state); listen(ctx); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.7; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination);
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
const FILES = { menu: 2920977764, cove: 3475798637, dam: 2788866009, desert: 1840761770, fort: 4267359070, frost: 2480532200, glitch: 4278361728, isle: 469922240, isles: 3695285530, ridge: 3400654939, tide: 599317591, trench: 4291492170, twister: 2476914048, volcano: 3950352560, wreck: 3436415197 };
const address = name => (name === 'menu' ? 'music.mp3' : 'music/' + name + '.mp3') + '?v=2701020412' + FILES[name];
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
const L = window.LIVE, was = L && L.hand.sound; if (was && was.is === 1 && was.ctx) { ({ ctx, tune, tuneOut, out, hiss, song, songName, startName, startAt, began, playing, want, calm, broken } = was); listen(ctx); startTune(); load(); }
if (L) L.off(() => { L.hand.sound = { is: 1, ctx, tune, tuneOut, out, hiss, song, songName, startName, startAt, began, playing, want, calm, broken }; ctx = null; });
export const tuneState = () => ({ ready: !!tune, song: playing, running: ctx && ctx.state, clock: ctx && Math.round(ctx.currentTime), level: tuneOut && tuneOut.gain.value });
function noise(long, loud, from, to, kind = 'lowpass') { if (!ctx || muted) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = hiss; f.type = kind; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + long); s.connect(f); f.connect(g); g.connect(into || out); s.start(t, Math.random()); s.stop(t + long); }
function tone(from, to, long, loud, shape = 'sine', wait = 0) { if (!ctx || muted) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait; o.type = shape; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g); g.connect(into || out); o.start(t); o.stop(t + long + 0.02); }
/** The armies' guns: none while nobody can hear them. */
function battle(how, ...rest) { if (!ctx || muted || document.hidden || ctx.state !== 'running') return; const o = rest.at(-1); o.pan = war.to || 0; o.loud = calm ? 1 : 0.2; how(ctx, out, ...rest); }
/** Where sounds go while the battle makes one: a place to the left or right, quieter than the match itself. */
let into = null, places = null; function war(v, make) { if (v < 0.04 || !ctx || muted || document.hidden) return; if (!places || places.ctx !== ctx) { places = { ctx, l: [-0.8, -0.4, 0, 0.4, 0.8].map(p => { const g = ctx.createGain(); g.connect(out); if (!ctx.createStereoPanner) return g; const s = ctx.createStereoPanner(); s.pan.value = p; s.connect(g); return { in: s, g }; }) }; } const q = places.l[Math.round(((war.to || 0) + 0.8) / 0.4)] || places.l[2]; (q.g || q).gain.value = calm ? 0.62 : 0.12; into = q.in || q; try { make(); } finally { into = null; } }
/** Thunder. far 0: right overhead, a tearing crack of many little ones and a blow in the chest; 1: a long way off, only the roll of it. Either way it rolls on in waves that come back from all sides, ever lower. */
function thunder(far) {
  if (!ctx || muted || document.hidden) return; const c = ctx, t = c.currentTime + 0.02, near = 1 - far, R = Math.random, long = 4.2 + R() * 2.2, all = c.createGain(); all.gain.value = 0.5 + near * 0.45; all.connect(out);
  const layer = (kind, from, to, q, side, shape, secs, rate = 1) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; s.loop = true; s.playbackRate.value = rate; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + secs); g.gain.setValueAtTime(0.0001, t); shape(g.gain); s.connect(f); f.connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = side; g.connect(p); p.connect(all); } else g.connect(all); s.start(t, R()); s.stop(t + secs + 0.1); return s; };
  if (near > 0.3) {      // the crack: it tears open in a few quick snaps, and then the blow
    const snaps = [0]; while (snaps.at(-1) < 0.34) snaps.push(snaps.at(-1) + 0.018 + R() * 0.06); layer('highpass', 1500, 500, 0.5, R() * 0.8 - 0.4, g => { for (const a of snaps) { g.setTargetAtTime((0.35 + R() * 0.65) * near, t + a, 0.002); g.setTargetAtTime(0.02, t + a + 0.012, 0.016); } g.setTargetAtTime(0.0001, t + 0.42, 0.06); }, 0.9);
    layer('lowpass', 5200, 180, 0.6, 0, g => { g.setTargetAtTime(0.95 * near, t + 0.28, 0.006); g.setTargetAtTime(0.0001, t + 0.33, 0.2); }, 1.4); const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(92, t + 0.28); o.frequency.exponentialRampToValueAtTime(27, t + 1.3); g.gain.setValueAtTime(0.0001, t + 0.27); g.gain.exponentialRampToValueAtTime(0.85 * near, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); o.connect(g); g.connect(all); o.start(t + 0.27); o.stop(t + 1.55);
  }
  const roll = (loud, side, from, rate) => layer('lowpass', from, 55, 0.9, side, g => { let a = near > 0.3 ? 0.3 : 0.02; while (a < long - 0.7) { const fade = (1 - a / long) ** 1.5; g.setTargetAtTime(loud * fade * (0.45 + R() * 0.75), t + a, 0.05 + R() * 0.1); a += 0.16 + R() * 0.42; g.setTargetAtTime(loud * fade * (0.12 + R() * 0.2), t + a, 0.14); a += 0.1 + R() * 0.25; } g.setTargetAtTime(0.0001, t + long - 0.7, 0.2); }, long, rate);
  roll(0.95, -0.55, 330 + near * 420, 0.55); roll(0.95, 0.55, 260 + near * 380, 0.45); roll(0.9, 0, 130, 0.3).onended = () => all.disconnect();
}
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
  /** The Grenade Launcher, at its loudest [peak] seconds from now: starts later, or a little way in, and allows for the time a phone takes to let it out. false: cannot, so the usual shot has to do. */
  launcher(peak) { if (!ctx || muted || !grenade) { load(); return false; } const late = Math.min(0.09, ctx.outputLatency || ctx.baseLatency || 0), s = ctx.createBufferSource(), g = ctx.createGain(), wait = peak - THUUMP - late; s.buffer = grenade; g.gain.value = 1.4; s.connect(g); g.connect(out); s.start(ctx.currentTime + Math.max(0, wait), Math.max(0, -wait)); return true; },
  /** Everything in the air, every frame: see flight.js. */
  air(list, pace) { if (ctx && hiss && !document.hidden && ctx.state === 'running') air(ctx, out, hiss, list, pace); },
  airs: sounding,
  shot() { noise(0.5, 0.9, 2400, 120); tone(150, 38, 0.4, 0.9); },
  boom(r) { noise(0.6 + r * 0.1, 1, 1400, 50); tone(95, 26, 0.5 + r * 0.06, 1); },
  splash() { noise(0.7, 0.5, 3500, 500, 'bandpass'); tone(420, 120, 0.2, 0.2); },
  puff() { noise(0.35, 0.3, 900, 200); tone(260, 620, 0.25, 0.2, 'triangle'); },
  /** The battle on No Man's Land, see guns.js. side: where the next ones come from, -1 left to 1 right; v: how near, 0 to 1. In the waiting room all of it is faint. */
  side(to) { war.to = to; },
  gun(kind, v, late) { battle(fire, kind, { near: Math.min(1, v), late }); },
  /** An engine: to be said again and again for as long as it runs. */
  engine(id, kind, v, speed) { battle(keep, id, kind, { near: Math.min(1, v), speed }); },
  /** Something heavy on its way down. */
  fall() { war(0.7, () => { const f = 0.85 + Math.random() * 0.3; tone(1900 * f, 480 * f, 2.3, 0.045); }); },
  yell(v, wait) { setTimeout(() => war(v, () => { for (let i = 0; i < 7; i++) tone(210 + Math.random() * 150, 190 + Math.random() * 60, 0.7 + Math.random() * 0.6, 0.05 * v, 'sawtooth', Math.random() * 0.5); noise(1.3, 0.3 * v, 800, 1100, 'bandpass'); }), wait * 1000); },
  pipe(v) { war(v, () => { for (let i = 0; i < 11; i++) tone(2350 + i % 2 * 140, 2310 + i % 2 * 140, 0.09, 0.13 * v, 'triangle', i * 0.085); }); },
  coin() { [880, 1175, 1568].forEach((f, i) => tone(f, f, 0.22, 0.22, 'triangle', i * 0.07)); },
  lost() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.3, 0.25, 'sawtooth', i * 0.14)); },
  turn() { tone(523, 523, 0.16, 0.3, 'triangle'); tone(784, 784, 0.3, 0.3, 'triangle', 0.13); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 0.3, 'triangle', i * 0.13)); },
  /** A great mass of water. loud: 0 to 1. */
  torrent(loud) { noise(1.5, 0.5 * loud, 420, 900, 'bandpass'); noise(1.5, 0.35 * loud, 2600, 1500, 'bandpass'); noise(1.4, 0.7 * loud, 140, 60); },
  sizzle() { noise(1.1, 0.6, 5000, 700, 'bandpass'); noise(0.5, 0.6, 500, 90); },
  // The experimental attacks
  hole(d) { for (let i = 0; i < d - 0.5; i += 0.5) { tone(34 + i * 7, 52 + i * 9, 0.7, 0.5, 'sawtooth', i); tone(300 + i * 60, 60, 0.6, 0.09, 'triangle', i + 0.1); } tone(70, 24, d + 0.2, 0.9); tone(220, 34, d, 0.25, 'sawtooth'); noise(d, 0.4, 180, 2600, 'bandpass'); },
  charge() { tone(180, 1500, 1.15, 0.12, 'sawtooth'); tone(90, 750, 1.15, 0.16, 'square'); [0, 0.3, 0.6, 0.85].forEach(w => tone(1400, 1400, 0.07, 0.14, 'square', w)); },
  beam() { tone(880, 190, 1.7, 0.16, 'sawtooth'); tone(886, 196, 1.7, 0.14, 'sawtooth'); tone(55, 42, 1.7, 0.6); noise(1.7, 0.45, 5200, 1500, 'bandpass'); },
  jet() { noise(1.4, 0.5, 500, 3200, 'bandpass'); tone(120, 420, 1.1, 0.14, 'sawtooth'); },
  meteor() { noise(3.2, 0.5, 300, 1500); noise(3.2, 0.2, 3600, 260, 'bandpass'); tone(520, 60, 3.1, 0.12, 'sawtooth'); },
  impact() { noise(3.4, 1, 1100, 35); noise(0.4, 1, 7000, 300); noise(2.6, 0.5, 420, 2200, 'bandpass'); tone(78, 20, 2.8, 1); tone(44, 22, 3, 0.7, 'triangle', 0.1); },
  /** Something catches fire. */
  catch() { const now = performance.now(); if (now - (this.caught || 0) < 90) return; this.caught = now; noise(0.7, 0.45, 500, 2600, 'bandpass'); for (let i = 0; i < 4; i++) setTimeout(() => noise(0.05, 0.5, 4200, 1500), 120 + i * 90 + Math.random() * 60); },
  push() { tone(60, 190, 0.22, 0.5, 'triangle'); noise(1.5, 1, 260, 2600, 'bandpass'); noise(0.9, 0.7, 900, 60); tone(150, 24, 1.3, 1); tone(75, 20, 1.5, 0.8, 'triangle', 0.05); },
  /** A drill that bites into rock for that long, and the clank as the bit falls off the charge. */
  drill(d = 1) { tone(90, 210, 0.45, 0.25, 'sawtooth'); noise(0.45, 0.3, 900, 2600, 'bandpass'); const q = Math.max(0.1, d - 0.4); tone(210, 150, q, 0.3, 'sawtooth', 0.4); tone(317, 240, q, 0.16, 'square', 0.4); for (let i = 0; i < q / 0.07; i++) tone(70 + Math.random() * 40, 50, 0.06, 0.4, 'square', 0.4 + i * 0.07); noise(d, 0.35, 2200, 700, 'bandpass'); },
  clank() { tone(1250, 880, 0.18, 0.3, 'triangle'); tone(2130, 1700, 0.12, 0.2, 'square'); noise(0.35, 0.5, 1600, 300); },
  quake() { for (let i = 0; i < 5; i++) { tone(30 + i * 4, 24, 1, 0.9, 'sawtooth', i * 0.7); tone(58, 30, 0.8, 0.7, 'triangle', i * 0.7 + 0.3); } noise(3.6, 0.8, 240, 60); noise(1.2, 0.5, 1800, 200, 'bandpass'); },
  rod() { noise(0.25, 1, 9000, 300); noise(3.4, 1, 700, 30); tone(70, 18, 3, 1); [523, 1187, 1871, 2793].forEach((f, i) => tone(f, f * 0.995, 2.8 - i * 0.5, 0.14 / (i + 1), 'sine', 0.05)); },
  shock() { noise(0.7, 1, 400, 4000, 'bandpass'); tone(210, 30, 0.7, 1); },
  whistle() { tone(700, 3200, 1.3, 0.13); tone(715, 3260, 1.3, 0.06, 'triangle'); noise(0.9, 0.2, 5000, 2000, 'bandpass'); },      /* a firework goes up */
  finale() { noise(0.5, 0.8, 2600, 120); tone(120, 40, 0.4, 0.7); for (let i = 0; i < 14; i++) tone(1500 + Math.random() * 1800, 700, 0.06, 0.09, 'square', 0.15 + Math.random() * 0.7); },
  nuke() { noise(4.2, 1, 900, 30); noise(0.5, 1, 7000, 200); tone(64, 18, 3.8, 1); tone(40, 22, 4, 0.8, 'triangle', 0.2); },
  /** Lava in the water. */
  hiss() { noise(1.1, 0.34, 6500, 2400, 'bandpass'); noise(0.9, 0.22, 380, 120); },
  gulp() { [0, 0.16, 0.32].forEach((w, i) => tone(190 + i * 40, 320 + i * 60, 0.11, 0.35, 'sine', w)); tone(660, 990, 0.3, 0.2, 'triangle', 0.5); },
  clang(k = 1) { [1210, 1730, 2590].forEach(f => tone(f, f * 0.99, 0.5, 0.16 * k, 'triangle')); noise(0.1, 0.4 * k, 6000, 2000); },
  broadside() { for (let i = 0; i < 7; i++) setTimeout(() => { noise(0.4, 0.35, 900, 80); tone(85, 32, 0.35, 0.35); }, i * 130); },
  thunder() { const far = Math.random(); setTimeout(() => thunder(far), 120 + far * 1500); },
  /** Time stands still: the music sinks away, a long breath, and a rise into the hit. */
  slowmo(long) { hush = performance.now() + long * 1000; fade(); setTimeout(fade, long * 1000 + 60); noise(0.9, 0.5, 2600, 90); tone(210, 42, 0.9, 0.5); setTimeout(() => noise(0.7, 0.35, 120, 3200), Math.max(0, long - 0.7) * 1000); },
  howl() { noise(2.6, 0.28, 500, 1100, 'bandpass'); tone(310, 250, 2.2, 0.035, 'sine'); tone(210, 330, 2.4, 0.03, 'sine', 0.3); },
  whirl() { noise(0.9, 0.7, 300, 2600, 'bandpass'); tone(140, 520, 0.8, 0.18, 'triangle'); },
  rumble() { noise(1.3, 0.9, 260, 60); tone(48, 70, 1.1, 0.5); },
  dud() { tone(190, 120, 0.22, 0.25, 'triangle'); tone(140, 80, 0.3, 0.25, 'triangle', 0.16); },
  tease() { for (let i = 0; i < 8; i++) tone(420 + i * 55, 440 + i * 55, 0.07, 0.14, 'square', i * 0.13); },
  roll() { noise(0.16, 0.16, 300 + Math.random() * 160, 110); if (Math.random() < 0.3) tone(330 + Math.random() * 120, 240, 0.09, 0.03, 'sawtooth'); },      /* wooden wheels */
  tick() { tone(1200, 900, 0.03, 0.08, 'square'); },
};
