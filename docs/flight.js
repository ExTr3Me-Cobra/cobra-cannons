// What a shot sounds like on its way: wind for most, fire and rockets for what burns. One voice for each thing in the air, for as long as it flies:
// louder when near, brighter when fast, higher when it comes and lower when it goes.
const MOST = 5;      // voices at once: a phone has other things to do, and more than that is only noise
/** wind: [loudness, pitch in Hz, how narrow]; chop: [times a second, how deep], for what turns or flaps; fire: [loudness, pitch], a roar; jet: [loudness, pitch], the hiss of a nozzle; hum: [shape, pitch, loudness]; fizz: crackle. */
const AIR = {
  ball: { wind: [0.5, 520, 1.1], hum: ['sine', 210, 0.035] }, mound: { wind: [0.46, 340, 0.7], chop: [9, 0.5] }, digger: { wind: [0.55, 620, 1.3], chop: [7, 0.75] }, shovels: { wind: [0.6, 760, 1.2], chop: [13, 0.7] },
  cross: { wind: [0.5, 1150, 2.2] }, sliver: { wind: [0.4, 2300, 3.5] }, bounce: { wind: [0.46, 420, 0.8], chop: [5, 0.3] }, keg: { wind: [0.5, 640, 1.6], chop: [16, 0.4], hum: ['sine', 330, 0.03] },
  charge: { wind: [0.45, 800, 1.6], chop: [6, 0.3] }, drill: { wind: [0.45, 900, 1.8], chop: [24, 0.45], hum: ['triangle', 178, 0.05] }, shell: { wind: [0.42, 950, 2.5], hum: ['sine', 980, 0.03], drop: 1 }, bomb: { wind: [0.5, 600, 1.4], hum: ['sine', 1250, 0.05], drop: 1 }, nuke: { wind: [0.65, 260, 0.9], hum: ['sine', 760, 0.05], drop: 1 },
  warp: { wind: [0.34, 1400, 2.5], chop: [6, 0.5], hum: ['sine', 540, 0.06] }, void: { wind: [0.5, 190, 1.5], chop: [3.2, 0.7], hum: ['sine', 62, 0.14] }, push: { wind: [0.65, 380, 0.7], chop: [4, 0.4] }, quake: { wind: [0.45, 430, 1], fire: [0.35, 170] },
  rod: { wind: [0.9, 480, 0.8], fire: [0.5, 260] }, thor: { wind: [0.42, 800, 1.8], jet: [0.16, 3000], fizz: 0.6 },
  rocket: { fire: [0.75, 420], jet: [0.34, 2100] }, bigdig: { fire: [0.65, 340], jet: [0.24, 1700] }, seek: { fire: [0.5, 620], jet: [0.34, 3000], hum: ['sawtooth', 236, 0.03] }, firework: { fire: [0.25, 800], jet: [0.3, 3600], fizz: 0.8 },
  broad: { wind: [0.26, 620, 1], jet: [0.24, 3900], fizz: 0.7 }, laser: { wind: [0.28, 700, 1.2], jet: [0.16, 4400], hum: ['sine', 660, 0.035] }, wall: { wind: [0.28, 560, 1], jet: [0.2, 3700], fizz: 0.6 },
  meteor: { fire: [0.7, 360], wind: [0.25, 500, 0.9], fizz: 0.5 }, rock: { fire: [1.1, 210], wind: [0.4, 340, 0.7], fizz: 0.5 }, chunk: { fire: [0.55, 380], fizz: 0.6 }, ember: { fire: [0.3, 900], fizz: 0.9 }, star: { jet: [0.14, 4200], fizz: 1 },
};
const voices = new Map(); let dog = 0;
export const sounding = () => [...voices.values()].map(v => v.kind);
/** Every frame. list: what is in the air, each { id, kind, far (from the ear), speed, near (how fast it comes closer), down (how fast it falls), side (-1 left to 1 right) }; pace: how fast time goes. Empty: silence. */
export function air(c, out, hiss, list, pace = 1, always = true) {
  for (const [id, v] of voices) if (v.c !== c) voices.delete(id); else if (!list.some(e => e.id === id)) { hush(v); voices.delete(id); }
  const t = c.currentTime, few = 1 / Math.sqrt(Math.max(1, Math.min(MOST, list.length))), slow = pace < 0.5;
  for (const e of list) {
    let v = voices.get(e.id); if (v && v.kind !== e.kind) { hush(v); voices.delete(e.id); v = null; } if (!v) { if (voices.size >= MOST) continue; v = begin(c, out, hiss, e.kind); voices.set(e.id, v); }
    const fast = Math.min(1.5, e.speed / 40), come = Math.max(0.72, Math.min(1.4, 1 + e.near / 130)), rate = come * (slow ? 0.45 : 1), to = (p, x, s = 0.07) => p.setTargetAtTime(x, t, s), h = v.how;
    to(v.all.gain, LOUD * few * (slow ? 0.4 : 1) / (1 + (e.far / 26) ** 2) ** 0.8); if (v.pan) to(v.pan.pan, Math.max(-0.8, Math.min(0.8, e.side)));
    if (v.wind) { to(v.wind.f.frequency, h.wind[1] * (0.55 + 0.6 * fast) * rate); to(v.wind.g.gain, h.wind[0] * 1.3 * (0.35 + 0.75 * fast)); }
    if (v.fire) to(v.fire.f.frequency, h.fire[1] * (0.8 + 0.3 * fast) * rate); if (v.jet) to(v.jet.f.frequency, h.jet[1] * rate);
    if (v.hum) to(v.hum.frequency, h.hum[1] * rate * (h.drop ? Math.max(0.5, 1 - 0.008 * e.down) : 1));
  }
  if (always) { clearTimeout(dog); dog = setTimeout(() => { for (const v of voices.values()) hush(v); voices.clear(); }, 700); }      // the picture stopped, or the match is over
}
const LOUD = 1.5;
function begin(c, out, hiss, kind) {
  const h = AIR[kind] || AIR.ball, t = c.currentTime, all = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null, srcs = [], v = { c, kind, how: h, all, pan, srcs }; all.gain.value = 0.0001; if (pan) { all.connect(pan); pan.connect(out); } else all.connect(out);
  const src = c.createBufferSource(); src.buffer = hiss; src.loop = true; srcs.push(src);
  const band = (type, f, q, loud, twice) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = loud; src.connect(b); if (twice) { const a = c.createBiquadFilter(), x = c.createConstantSource(); a.type = type; a.Q.value = q; a.frequency.value = b.frequency.value = 0; x.offset.value = f; x.connect(a.frequency); x.connect(b.frequency); srcs.push(x); b.connect(a); a.connect(g); g.connect(all); return { f: { frequency: x.offset }, g }; } b.connect(g); g.connect(all); return { f: b, g }; };      // twice: the same filter again, or every wind has the same hiss above it
  const swing = (f, deep, where, shape = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = shape; o.frequency.value = f; g.gain.value = deep; o.connect(g); g.connect(where); srcs.push(o); };
  if (h.wind) { v.wind = band('bandpass', h.wind[1], h.wind[2], h.wind[0] * 0.5, true); swing(0.7 + Math.random() * 0.5, h.wind[1] * 0.1, v.wind.f.frequency); if (h.chop) swing(h.chop[0], h.chop[1] * h.wind[0] * 0.5, v.wind.g.gain); }
  // A fire does not burn evenly: two swings that never meet make it flap
  if (h.fire) { v.fire = band('lowpass', h.fire[1], 0.8, h.fire[0]); swing(11.3, h.fire[0] * 0.2, v.fire.g.gain); swing(17.9, h.fire[0] * 0.16, v.fire.g.gain); swing(3.1, h.fire[1] * 0.14, v.fire.f.frequency); }
  if (h.jet) { v.jet = band('bandpass', h.jet[1], 0.7, h.jet[0]); swing(27, h.jet[0] * 0.18, v.jet.g.gain); }
  if (h.fizz) { const g = c.createGain(), b = c.createBiquadFilter(), s = c.createBufferSource(); s.buffer = crackle(c); s.loop = true; s.playbackRate.value = 0.85 + Math.random() * 0.3; b.type = 'highpass'; b.frequency.value = 900; g.gain.value = h.fizz * 0.5; s.connect(b); b.connect(g); g.connect(all); srcs.push(s); }
  if (h.hum) { const o = c.createOscillator(), g = c.createGain(); o.type = h.hum[0]; o.frequency.value = h.hum[1]; g.gain.value = h.hum[2]; o.connect(g); g.connect(all); srcs.push(o); v.hum = o; }
  for (const s of srcs) if (s === src) s.start(t, Math.random()); else s.start(t); return v;
}
function hush(v) { const t = v.c.currentTime; v.all.gain.cancelScheduledValues(t); v.all.gain.setTargetAtTime(0.0001, t, 0.035); for (const s of v.srcs) s.stop(t + 0.25); v.srcs[0].onended = () => { v.all.disconnect(); if (v.pan) v.pan.disconnect(); }; }
/** Sparks: short snaps at any moment, one and a half seconds that go round. */
let snaps = null;
function crackle(c) {
  if (snaps && snaps.sampleRate === c.sampleRate) return snaps; snaps = c.createBuffer(1, Math.round(c.sampleRate * 1.5), c.sampleRate); const d = snaps.getChannelData(0);
  for (let n = 0; n < 46; n++) { const at = Math.floor(Math.random() * (d.length - 900)), loud = 0.25 + Math.random() ** 3 * 0.75, long = 60 + Math.random() * 380; for (let i = 0; i < 900; i++) d[at + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / long); }
  return snaps;
}
