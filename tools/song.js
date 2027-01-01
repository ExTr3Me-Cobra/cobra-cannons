// "Venom on the Tide": the game's own shanty, in 6/8 and D minor. It is written down here as notes for drums,
// bass, plucked strings, squeezebox, whistle and a low choir. tools/music.mjs plays it into docs/music.mp3, which the game loops.
export const RATE = 44100, EIGHTH = 0.182, BAR = EIGHTH * 6;
// One bar a word list: note, a colon, how many eighths. "r" is a rest.
const TUNE = {
  A: ['D5:2 A4:1 D5:1 E5:1 F5:1', 'E5:2 C5:1 G4:2 C5:1', 'F5:2 D5:1 A5:2 F5:1', 'E5:3 C#5:2 A4:1', 'D5:2 A4:1 D5:1 E5:1 F5:1', 'G5:2 E5:1 C5:2 E5:1', 'F5:1 D5:1 A#4:1 E5:1 C#5:1 A4:1', 'D5:3 D5:2 r:1'],
  B: ['A5:2 F5:1 A5:2 C6:1', 'G5:2 E5:1 C5:3', 'A#5:2 G5:1 D5:1 G5:1 A#5:1', 'A5:3 F5:2 D5:1', 'A5:1 A#5:1 A5:1 F5:2 A5:1', 'G5:1 A5:1 G5:1 E5:2 G5:1', 'F5:1 E5:1 D5:1 E5:1 C#5:1 A4:1', 'D5:5 r:1'],
  C: ['D4:3 F4:3', 'A4:5 r:1', 'A#4:3 A4:2 G4:1', 'F4:5 r:1', 'G4:3 A#4:3', 'D5:3 A#4:2 G4:1', 'A4:3 C#5:3', 'E5:4 C#5:1 A4:1'] };
const CHORDS = { A: 'Dm C Dm A Dm C A#/A Dm', B: 'F C Gm Dm F C A Dm', C: 'Dm Dm A# A# Gm Gm A A' };
const FORM = [['A', 'box'], ['A', 'whistle'], ['B', 'both'], ['B', 'both'], ['C', 'choir'], ['C', 'choirbox'], ['A', 'whistle'], ['B', 'both']];
const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = (name, up = 0) => { const m = /^([A-G]#?)(\d)$/.exec(name); return 440 * 2 ** ((SEMI[m[1]] - 9 + (m[2] - 4 + up) * 12) / 12); };
const chord = c => { const root = SEMI[c.replace('m', '')], low = 440 * 2 ** ((root - 9 - (root > 4 ? 24 : 12)) / 12); return { low, notes: [0, c.endsWith('m') ? 3 : 4, 7].map(n => low * 2 ** ((n + (root > 4 ? 24 : 12)) / 12)) }; };
export const LENGTH = FORM.length * 8 * BAR;

/** Plays the whole tune into memory. What still sounds at the end is laid over the beginning, so the loop has no seam. */
export async function record() {
  const tail = 3, Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new Off(2, Math.ceil((LENGTH + tail) * RATE), RATE), out = c.createGain(), wet = c.createGain(), room = c.createConvolver(), press = c.createDynamicsCompressor();
  const ir = c.createBuffer(2, RATE * 1.4, RATE); for (const ch of [0, 1]) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } room.buffer = ir; wet.gain.value = 0.22; out.connect(press); out.connect(room); room.connect(wet); wet.connect(press); press.connect(c.destination);
  const hiss = c.createBuffer(1, RATE, RATE), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  const bus = (type, freq, gain, pan = 0, q = 0.7) => { const f = c.createBiquadFilter(), g = c.createGain(), s = c.createStereoPanner(); s.pan.value = pan; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; f.connect(g); g.connect(s); s.connect(out); return f; };
  const to = { box: bus('lowpass', 2100, 0.15, -0.3), whistle: bus('lowpass', 5000, 0.17, 0.35), pluck: bus('lowpass', 2600, 0.2, 0.45), bass: bus('lowpass', 700, 0.5), choir: bus('bandpass', 620, 0.42, -0.15, 0.9) };
  const note = (bus, shape, f, at, long, { attack = 0.01, hold = 0.8, off = 0.08, loud = 1, cents = 0, wobble = 0 } = {}) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = shape; o.frequency.value = f; o.detune.value = cents; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + attack); g.gain.linearRampToValueAtTime(loud * hold, at + Math.max(attack + 0.01, long - 0.02)); g.gain.linearRampToValueAtTime(0, at + long + off);
    if (wobble) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = 5.4; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(wobble, at + Math.min(0.35, long)); l.connect(a); a.connect(o.detune); l.start(at); l.stop(at + long + off); } o.connect(g); g.connect(bus); o.start(at); o.stop(at + long + off + 0.02); };
  const pluck = (bus, f, at, loud, long = 0.32) => { for (const [shape, k, v] of [['triangle', 1, 1], ['sawtooth', 1.003, 0.28]]) { const o = c.createOscillator(), g = c.createGain(); o.type = shape; o.frequency.value = f * k; g.gain.setValueAtTime(loud * v, at); g.gain.exponentialRampToValueAtTime(0.001, at + long); o.connect(g); g.connect(bus); o.start(at); o.stop(at + long); } };
  const thump = (at, loud) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(46, at + 0.12); g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.24); o.connect(g); g.connect(out); o.start(at); o.stop(at + 0.25); };
  const shake = (at, loud, freq, long) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; f.type = freq > 3000 ? 'highpass' : 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.001, at + long); s.connect(f); f.connect(g); g.connect(out); s.start(at, (at * 7.3) % 0.8); s.stop(at + long); };
  FORM.forEach(([part, who], turn) => TUNE[part].forEach((bar, n) => {
    const at = (turn * 8 + n) * BAR, calm = part === 'C', names = CHORDS[part].split(' ')[n].split('/'), half = [chord(names[0]), chord(names[1] || names[0])];
    let t = at; for (const word of bar.split(' ')) {
      const [name, len] = word.split(':'), long = len * EIGHTH * 0.9; if (name !== 'r') {
        if (/box|both/.test(who)) for (const [cents, v, shape] of [[-7, 0.6, 'sawtooth'], [7, 0.6, 'sawtooth'], [0, 0.35, 'square']]) note(to.box, shape, hz(name), t, long, { attack: 0.03, loud: v, cents });
        if (/whistle|both/.test(who)) { note(to.whistle, 'sine', hz(name, who === 'both' ? 0 : 1), t, long, { attack: 0.025, wobble: 14, loud: 0.8 }); note(to.whistle, 'triangle', hz(name, who === 'both' ? 0 : 1), t, long, { attack: 0.02, wobble: 14, loud: 0.25 }); }
        if (/choir/.test(who)) for (const [cents, up] of [[-9, 0], [8, 0], [3, -1]]) note(to.choir, 'sawtooth', hz(name, up), t, long * 1.05, { attack: 0.09, off: 0.2, cents, wobble: 10, loud: 0.5 }); }
      t += len * EIGHTH; }
    half.forEach(({ low, notes }, i) => { const s = at + i * 3 * EIGHTH; if (!calm || i === 0) note(to.bass, 'triangle', i && names.length === 1 ? low * 1.5 : low, s, EIGHTH * (calm ? 4.5 : 1.7), { hold: 0.5, loud: 0.75 }); for (const k of calm ? [2] : [1, 2]) notes.forEach((f, j) => pluck(to.pluck, f, s + k * EIGHTH + j * 0.008, k === 1 ? 0.55 : 0.4)); });
    thump(at, calm ? 0.35 : 0.5); if (!calm) { thump(at + 3 * EIGHTH, 0.28); shake(at + 3 * EIGHTH, 0.16, 1700, 0.09); for (const k of [2, 5]) shake(at + k * EIGHTH, 0.05, 6500, 0.06); if (n === 7) for (const k of [3, 4, 4.5, 5, 5.5]) shake(at + k * EIGHTH, 0.05 + k * 0.014, 1500, 0.07); } else if (n % 2) shake(at + 3 * EIGHTH, 0.09, 1500, 0.1);
  }));
  const got = await new Promise((ok, no) => { c.oncomplete = e => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, no); }), n = Math.round(LENGTH * RATE), sides = [0, 1].map(ch => { const all = got.getChannelData(ch), L = all.slice(0, n); for (let i = n; i < all.length; i++) L[i - n] += all[i]; return L; });
  let top = 0; for (const L of sides) for (const v of L) top = Math.max(top, Math.abs(v)); for (const L of sides) for (let i = 0; i < n; i++) L[i] *= 0.85 / top; return sides;
}
