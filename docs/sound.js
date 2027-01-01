// Every sound but the song is made here, so there are no other sound files. Nothing plays before the first tap: browsers do not allow it.
import { note } from './diag.js?v=2701011936';
// Songs (tools/song.js): one for the menu and one for each map, loaded when needed. Each file holds half a second of itself before and after one
// full round, so the jump back is never heard. Here: the seconds of one round.
export const ROUNDS = { menu: 69.888, cove: 47.52, twins: 51.2, ring: 53.76, isles: 55.2, ridge: 51.2, volcano: 52.8, desert: 60.8, frost: 57.6, tide: 48, wreck: 57.6, fort: 57.6, twister: 66.304, trench: 76.8, glitch: 576 / 7 }; const LEAD = 0.5;
let startAt = 0, startName = '', began = 0, want = 'menu', playing = '', heard = -1, heardAt = 0, song = null, songName = '', ctx = null, tune = null, tuneOut = null, calm = false, making = false, out = null, hiss = null;
export let muted = false; try { muted = localStorage.cannonMute === '1'; } catch (e) {}
export function setMuted(on) { muted = on; try { localStorage.cannonMute = on ? '1' : ''; } catch (e) {} if (out) out.gain.value = on ? 0 : 0.7; }
export function wake() {
  try {
    // An iPhone can say the sound is running while its clock stands still: then start again with a fresh one.
    const now = performance.now(); if (ctx && broken) afresh('it was interrupted'); if (ctx && ctx.state === 'running' && now - heardAt > 700) { if (ctx.currentTime === heard) afresh('its clock stood still'); else { heard = ctx.currentTime; heardAt = now; } }
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); { const c = ctx; note('sound', 'made, ' + c.state); listen(c); } out = ctx.createGain(); out.gain.value = muted ? 0 : 0.7; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state !== 'running') { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); ctx.resume().catch(e => note('sound', 'the phone refused: ' + e.message)); } startTune();
  } catch (e) { note('sound', e); }
}
export let music = true; try { music = localStorage.cannonMusic !== '0'; } catch (e) {}
let hush = 0;
const level = () => music ? performance.now() < hush ? 0.05 : calm ? 0.2 : 0.4 : 0;
// A number for each song's file, written by tools/stamp.sh: a new song gets a new address, or a phone would go on with the old one it has kept.
const FILES = { menu: 2920977764, cove: 3475798637, desert: 568773014, fort: 313994271, frost: 1055443412, glitch: 563211316, isles: 3695285530, ridge: 3400654939, ring: 2112161380, tide: 2324043088, trench: 2538723362, twins: 3100074221, twister: 2476914048, volcano: 3950352560, wreck: 3277059544 };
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
function noise(long, loud, from, to, kind = 'lowpass') { if (!ctx || muted) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = hiss; f.type = kind; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + long); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + long); }
function tone(from, to, long, loud, shape = 'sine', wait = 0) { if (!ctx || muted) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait; o.type = shape; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + long); o.connect(g); g.connect(out); o.start(t); o.stop(t + long + 0.02); }
export const play = {
  shot() { noise(0.5, 0.9, 2400, 120); tone(150, 38, 0.4, 0.9); },
  boom(r) { noise(0.6 + r * 0.1, 1, 1400, 50); tone(95, 26, 0.5 + r * 0.06, 1); },
  splash() { noise(0.7, 0.5, 3500, 500, 'bandpass'); tone(420, 120, 0.2, 0.2); },
  puff() { noise(0.35, 0.3, 900, 200); tone(260, 620, 0.25, 0.2, 'triangle'); },
  /** Rifles, big guns and a whistle on No Man's Land; v: how near, 0 to 1. */
  crack(v) { if (v > 0.03) { noise(0.09, 0.34 * v, 5200, 900); noise(0.25, 0.1 * v, 900, 200); } }, thump(v) { if (v > 0.03) { noise(0.7, 0.5 * v, 700, 45); tone(80, 28, 0.5, 0.5 * v); } }, pipe(v) { if (v > 0.03) for (let i = 0; i < 5; i++) tone(2350 + i % 2 * 130, 2300 + i % 2 * 130, 0.16, 0.05 * v, 'triangle', i * 0.13); },
  coin() { [880, 1175, 1568].forEach((f, i) => tone(f, f, 0.22, 0.22, 'triangle', i * 0.07)); },
  lost() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.3, 0.25, 'sawtooth', i * 0.14)); },
  turn() { tone(523, 523, 0.16, 0.3, 'triangle'); tone(784, 784, 0.3, 0.3, 'triangle', 0.13); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 0.3, 'triangle', i * 0.13)); },
  sizzle() { noise(1.1, 0.6, 5000, 700, 'bandpass'); noise(0.5, 0.6, 500, 90); },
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
