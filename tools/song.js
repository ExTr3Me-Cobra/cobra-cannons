// The game's own songs, written down as notes. "Venom on the Tide" is for the menu, and every map has one of its own.
// tools/music.mjs plays them into docs/music.mp3 and docs/music/<map>.mp3, which the game loops. The lengths stand in docs/sound.js too.
export const RATE = 44100;
// One bar a word list: note, a colon, how many eighths. "r" is a rest. beat: eighths in a bar, e: seconds for one. A chord pair (C/G) shares a bar.
// form: part, who plays the tune, and "calm" for a quiet round.
export const SONGS = {
  menu: { title: 'Venom on the Tide', beat: 6, e: 0.182, style: 'jig', parts: {
    A: ['D5:2 A4:1 D5:1 E5:1 F5:1', 'E5:2 C5:1 G4:2 C5:1', 'F5:2 D5:1 A5:2 F5:1', 'E5:3 C#5:2 A4:1', 'D5:2 A4:1 D5:1 E5:1 F5:1', 'G5:2 E5:1 C5:2 E5:1', 'F5:1 D5:1 A#4:1 E5:1 C#5:1 A4:1', 'D5:3 D5:2 r:1'],
    B: ['A5:2 F5:1 A5:2 C6:1', 'G5:2 E5:1 C5:3', 'A#5:2 G5:1 D5:1 G5:1 A#5:1', 'A5:3 F5:2 D5:1', 'A5:1 A#5:1 A5:1 F5:2 A5:1', 'G5:1 A5:1 G5:1 E5:2 G5:1', 'F5:1 E5:1 D5:1 E5:1 C#5:1 A4:1', 'D5:5 r:1'],
    C: ['D4:3 F4:3', 'A4:5 r:1', 'A#4:3 A4:2 G4:1', 'F4:5 r:1', 'G4:3 A#4:3', 'D5:3 A#4:2 G4:1', 'A4:3 C#5:3', 'E5:4 C#5:1 A4:1'] },
    chords: { A: 'Dm C Dm A Dm C A#/A Dm', B: 'F C Gm Dm F C A Dm', C: 'Dm Dm A# A# Gm Gm A A' },
    form: [['A', 'box'], ['A', 'whistle'], ['B', 'box whistle'], ['B', 'box whistle'], ['C', 'choir', 'calm'], ['C', 'choir box', 'calm'], ['A', 'whistle'], ['B', 'box whistle']] },
  cove: { title: 'Sun on the Scales', beat: 6, e: 0.165, style: 'jig', parts: {
    A: ['G4:1 A4:1 B4:1 D5:2 B4:1', 'C5:2 E5:1 D5:2 B4:1', 'A4:1 B4:1 C5:1 B4:2 G4:1', 'A4:3 D4:2 r:1', 'G4:1 A4:1 B4:1 D5:2 G5:1', 'E5:2 C5:1 D5:2 B4:1', 'C5:1 B4:1 A4:1 F#4:2 A4:1', 'G4:5 r:1'],
    B: ['G5:2 D5:1 B4:2 D5:1', 'E5:2 G5:1 E5:2 C5:1', 'F#5:2 D5:1 A4:2 D5:1', 'G5:3 D5:3', 'E5:1 F#5:1 G5:1 B5:2 G5:1', 'A5:2 F#5:1 D5:2 F#5:1', 'E5:1 D5:1 C5:1 A4:1 B4:1 F#4:1', 'G4:5 r:1'],
    C: ['B4:3 D5:3', 'E5:5 r:1', 'D5:3 B4:3', 'A4:5 r:1', 'C5:3 E5:3', 'D5:3 B4:3', 'A4:3 F#4:2 A4:1', 'G4:5 r:1'] },
    chords: { A: 'G C/G Am/G D G C/G D G', B: 'G C D G Em D C/D G', C: 'G C G D C G D G' },
    form: [['A', 'whistle'], ['A', 'box whistle'], ['B', 'box whistle'], ['C', 'choir bell', 'calm'], ['A', 'box'], ['B', 'box whistle']] },
  twins: { title: 'Two Fangs, One Bite', beat: 8, e: 0.2, style: 'drive', parts: {
    A: ['E5:3 D5:1 B4:2 G4:2', 'E4:2 G4:2 B4:3 r:1', 'G5:3 F#5:1 D5:2 B4:2', 'D4:2 F#4:2 A4:3 r:1', 'C5:3 D5:1 E5:2 G5:2', 'F#5:2 E5:2 D5:3 r:1', 'F#5:2 D#5:1 E5:1 F#5:2 B4:2', 'E5:6 r:2'],
    B: ['B5:2 A5:1 G5:1 E5:2 G5:2', 'A5:2 G5:1 F#5:1 D5:4', 'G5:2 F#5:1 E5:1 C5:2 E5:2', 'F#5:4 D#5:3 r:1', 'E5:1 F#5:1 G5:2 B5:2 G5:2', 'A5:2 F#5:2 D5:2 F#5:2', 'G5:1 F#5:1 E5:2 F#5:1 E5:1 D#5:2', 'E5:6 r:2'] },
    chords: { A: 'Em Em G D C D B Em', B: 'Em D C B Em D C/B Em' }, form: [['A', 'duel'], ['B', 'duel'], ['A', 'box whistle'], ['B', 'box whistle']] },
  ring: { title: 'The Coil Tightens', beat: 8, e: 0.21, style: 'hand', parts: {
    A: ['D5:2 D#5:1 D5:1 C5:1 D5:1 A4:2', 'A4:1 A#4:1 G4:1 A4:1 F#4:3 r:1', 'G4:2 A4:1 A#4:1 D5:1 C5:1 A#4:1 G4:1', 'A4:6 r:2', 'D5:2 D#5:1 F#5:1 A5:1 G5:1 F#5:1 D#5:1', 'D#5:2 D5:1 D#5:1 C5:1 D5:1 D#5:1 C5:1', 'A#4:1 C5:1 D5:1 A#4:1 A4:1 G4:1 F#4:1 A4:1', 'D5:6 r:2'],
    B: ['A5:3 A#5:1 A5:2 F#5:2', 'G5:1 A5:1 G5:1 F#5:1 D#5:4', 'F#5:2 G5:1 A5:1 F#5:1 D#5:1 C5:1 D#5:1', 'D5:6 r:2', 'A#5:2 A5:1 G5:1 D5:1 G5:1 F#5:1 G5:1', 'G5:2 F#5:1 D#5:1 C5:2 D#5:2', 'D5:1 D#5:1 F#5:1 D#5:1 D5:1 C5:1 A4:2', 'D5:6 r:2'] },
    chords: { A: 'D D Gm D D Cm Gm/D D', B: 'D Cm D D Gm Cm D D' }, form: [['A', 'reed'], ['A', 'reed bell'], ['B', 'reed'], ['B', 'reed box']] },
  isles: { title: 'Adrift', beat: 6, e: 0.23, style: 'waltz', parts: {
    A: ['A4:2 C5:2 E5:2', 'D5:4 B4:2', 'C5:2 E5:2 G5:2', 'F5:4 C5:2', 'D5:2 F5:2 A5:2', 'G5:2 E5:2 C5:2', 'B4:2 G#4:2 E5:2', 'A4:5 r:1'],
    B: ['E5:4 A5:2', 'G5:2 E5:2 C5:2', 'F5:4 A5:2', 'E5:5 r:1', 'F5:2 E5:1 D5:1 F5:2', 'E5:2 C5:2 A4:2', 'B4:2 D5:2 G#4:2', 'A4:5 r:1'] },
    chords: { A: 'Am G C F Dm C E Am', B: 'Am C F C Dm Am E Am' }, form: [['A', 'bell'], ['A', 'whistle bell'], ['B', 'choir bell', 'calm'], ['B', 'whistle box'], ['A', 'bell box']] },
  ridge: { title: 'March of the Serpent Spine', beat: 8, e: 0.2, style: 'march', parts: {
    A: ['C4:3 D#4:1 G4:4', 'G#4:3 G4:1 D#4:4', 'F4:3 G4:1 G#4:2 F4:2', 'G4:6 r:2', 'C5:3 A#4:1 G4:2 D#4:2', 'G#4:3 A#4:1 C5:2 G#4:2', 'B4:2 G4:2 D5:2 B4:2', 'C5:6 r:2'],
    B: ['D#5:3 D5:1 C5:2 G4:2', 'D5:3 C5:1 A#4:2 F4:2', 'C5:3 A#4:1 G#4:2 C5:2', 'B4:4 G4:3 r:1', 'D#5:2 F5:2 G5:4', 'F5:2 D#5:2 D5:2 A#4:2', 'G4:2 B4:2 D5:2 F5:2', 'C5:6 r:2'] },
    chords: { A: 'Cm G# Fm G Cm G# G Cm', B: 'Cm A# G# G D# A# G Cm' }, form: [['A', 'horn'], ['A', 'horn box'], ['B', 'horn whistle'], ['B', 'horn box whistle']] },
  volcano: { title: 'Venom Rising', beat: 8, e: 0.165, style: 'heavy', parts: {
    A: ['F4:1 F4:1 G#4:1 F4:1 C5:2 B4:1 A#4:1', 'G#4:2 F4:2 C4:3 r:1', 'F#4:1 F#4:1 A#4:1 F#4:1 C#5:2 A#4:2', 'F4:6 r:2', 'C#5:2 C5:1 A#4:1 G#4:2 F4:2', 'D#5:2 C#5:1 C5:1 A#4:2 G4:2', 'E4:2 G4:2 C5:2 E5:2', 'F5:6 r:2'],
    B: ['F5:2 G5:1 G#5:1 C6:2 G#5:2', 'A#5:2 G#5:1 G5:1 D#5:4', 'G#5:2 G5:1 F5:1 C#5:2 F5:2', 'E5:4 C5:3 r:1', 'F5:1 F5:1 F5:1 G#5:1 C5:2 F5:2', 'F#5:2 F5:1 D#5:1 C#5:2 A#4:2', 'C5:1 C#5:1 E5:1 G5:1 G5:2 E5:2', 'F5:6 r:2'] },
    chords: { A: 'Fm Fm F# Fm C# D# C Fm', B: 'Fm D# C# C Fm F# C Fm' }, form: [['A', 'horn'], ['A', 'horn choir'], ['B', 'reed horn'], ['A', 'choir', 'calm'], ['B', 'box whistle horn']] },
  desert: { title: 'Sidewinder', beat: 8, e: 0.19, style: 'hand', parts: {
    A: ['E5:2 F5:1 E5:1 D5:1 C5:1 B4:2', 'C5:1 B4:1 A4:1 G#4:1 A4:1 B4:1 G#4:2', 'A4:2 C5:1 E5:1 F5:2 E5:1 D5:1', 'E5:6 r:2', 'G#5:2 A5:1 G#5:1 F5:1 E5:1 F5:2', 'E5:1 F5:1 E5:1 D5:1 C5:2 D5:2', 'D5:1 C5:1 B4:1 A4:1 G#4:1 A4:1 F4:2', 'E4:6 r:2'],
    B: ['B5:3 C6:1 B5:2 G#5:2', 'A5:1 B5:1 A5:1 G#5:1 F5:4', 'G#5:2 F5:1 E5:1 D5:1 E5:1 F5:1 D5:1', 'E5:6 r:2', 'A5:2 E5:1 C5:1 A4:2 C5:1 E5:1', 'F5:2 A5:1 G#5:1 F5:2 E5:1 D5:1', 'C5:1 D5:1 E5:1 D5:1 C5:1 B4:1 G#4:2', 'E5:6 r:2'] },
    chords: { A: 'E E Am E F Am/F F E', B: 'E Dm E/Dm E Am F Am/E E' }, form: [['A', 'bell reed'], ['A', 'whistle box'], ['B', 'reed whistle'], ['B', 'choir bell', 'calm'], ['A', 'box reed']] },
  frost: { title: 'Frostfang', beat: 6, e: 0.24, style: 'waltz', parts: {
    A: ['B4:2 E5:2 F#5:2', 'G5:3 F#5:1 E5:2', 'D5:2 F#5:2 A5:2', 'G5:4 r:2', 'E5:2 G5:2 C6:2', 'B5:3 A5:1 G5:2', 'F#5:2 D#5:2 B4:2', 'E5:5 r:1'],
    B: ['B5:3 C6:1 B5:2', 'A5:2 F#5:2 D5:2', 'G5:3 A5:1 B5:2', 'E5:4 r:2', 'C5:2 E5:2 A5:2', 'G5:2 F#5:2 E5:2', 'D#5:2 F#5:2 A5:2', 'B5:4 r:2'] },
    chords: { A: 'Em Em D G C Em B Em', B: 'G D G Em Am C B B' }, form: [['A', 'bell', 'calm'], ['A', 'bell choir'], ['B', 'whistle bell'], ['B', 'horn choir bell'], ['A', 'box bell']] },
  tide: { title: 'Ebb and Venom', beat: 6, e: 0.2, style: 'waltz', parts: {
    A: ['D5:2 F#5:2 A5:2', 'B5:3 A5:1 F#5:2', 'G5:2 E5:2 C#5:2', 'D5:4 r:2', 'F#5:2 A5:2 D5:2', 'E5:3 F#5:1 G5:2', 'F#5:2 E5:2 C#5:2', 'D5:5 r:1'],
    B: ['B4:2 D5:2 F#5:2', 'G5:3 F#5:1 E5:2', 'A5:2 F#5:2 D5:2', 'E5:4 r:2', 'B5:2 A5:2 G5:2', 'F#5:2 D5:2 B4:2', 'C#5:2 E5:2 G5:2', 'A5:4 r:2'] },
    chords: { A: 'D G A D D Em A D', B: 'Bm G D A G Bm A A' }, form: [['A', 'box'], ['A', 'whistle bell'], ['B', 'choir bell', 'calm'], ['B', 'box whistle'], ['A', 'box bell']] },
  wreck: { title: 'The Drowned Fleet', beat: 8, e: 0.225, style: 'drive', parts: {
    A: ['A4:3 B4:1 C5:2 E5:2', 'D5:2 C5:1 B4:1 A4:4', 'F4:3 G4:1 A4:2 C5:2', 'B4:6 r:2', 'E5:3 D5:1 C5:2 A4:2', 'G4:2 B4:2 D5:3 r:1', 'F5:2 E5:1 D5:1 B4:2 G#4:2', 'A4:6 r:2'],
    B: ['C5:2 E5:2 A5:3 G5:1', 'F5:2 E5:1 D5:1 C5:4', 'D5:2 F5:2 A5:2 F5:2', 'E5:6 r:2', 'C5:1 D5:1 E5:2 G5:2 E5:2', 'D5:2 B4:2 G4:3 r:1', 'B4:1 C5:1 D5:2 G#4:2 B4:2', 'A4:6 r:2'] },
    chords: { A: 'Am Dm F E Am G Dm/E Am', B: 'Am F Dm E C G E Am' }, form: [['A', 'choir', 'calm'], ['A', 'horn box'], ['B', 'whistle bell'], ['B', 'box whistle choir']] },
  fort: { title: 'Powder and Scales', beat: 8, e: 0.18, style: 'march', parts: {
    A: ['G4:2 D5:3 C5:1 A#4:2', 'A4:2 A#4:1 C5:1 D5:4', 'D#5:3 D5:1 C5:2 A#4:2', 'A4:6 r:2', 'A#4:2 D5:2 G5:3 F5:1', 'D#5:2 D5:1 C5:1 A#4:2 G4:2', 'C5:2 A4:2 F#4:2 A4:2', 'G4:6 r:2'],
    B: ['G5:3 A5:1 A#5:2 G5:2', 'F5:3 D#5:1 D5:4', 'D#5:2 F5:2 G5:2 C5:2', 'D5:6 r:2', 'A#5:2 A5:1 G5:1 F5:2 D5:2', 'D#5:3 D5:1 C5:2 D#5:2', 'D5:1 D5:1 D5:2 F#5:2 A5:2', 'G5:6 r:2'] },
    chords: { A: 'Gm D Cm D Gm Cm D Gm', B: 'Gm A# Cm D A# Cm D Gm' }, form: [['A', 'horn'], ['A', 'whistle'], ['B', 'horn whistle'], ['A', 'horn box'], ['B', 'horn box whistle']] },
  twister: { title: 'In the Serpent\'s Coils', beat: 8, e: 0.148, style: 'storm', parts: {
    A: ['D4:2 D4:1 F4:1 A4:2 G#4:2', 'A4:3 G#4:1 F4:2 D4:2', 'D#4:2 D#4:1 G4:1 A#4:2 A4:2', 'A4:6 r:2', 'D5:2 C5:1 A4:1 F4:2 A4:2', 'A#4:3 A4:1 G4:2 D4:2', 'C#4:2 E4:2 G4:2 A#4:2', 'A4:4 C#5:3 r:1'],
    B: ['D5:3 E5:1 F5:2 D5:2', 'G#5:3 F5:1 D5:4', 'A#5:2 A5:1 F5:1 D5:2 F5:2', 'E5:4 C#5:3 r:1', 'F5:1 E5:1 D5:1 F5:1 A5:2 F5:2', 'D#5:1 D5:1 C5:1 D#5:1 G5:2 D#5:2', 'E5:1 G5:1 A#5:1 G5:1 E5:1 C#5:1 A4:2', 'D5:6 r:2'],
    C: ['D4:8', 'D#4:8', 'F4:6 E4:2', 'D#4:6 r:2', 'G4:8', 'G#4:8', 'A4:4 A#4:4', 'C#5:8'] },
    chords: { A: 'Dm Dm D# A Dm Gm C# A', B: 'Dm G# A# A Dm Cm A Dm', C: 'Dm D# F D# Gm G# A A' }, form: [['A', 'horn'], ['A', 'horn choir'], ['B', 'reed horn'], ['C', 'choir horn'], ['B', 'reed horn choir'], ['A', 'horn box choir'], ['B', 'whistle reed horn choir']] },
  trench: { title: 'Over the Top', beat: 8, e: 60 / 92 / 2, style: 'war', form: ['dawn', 'wait', 'climb', 'over2', 'after'] },
  glitch: { title: 'Dead Signal', beat: 8, e: 60 / 140 / 2, style: 'dub', form: ['in', 'drop', 'hook', 'low', 'drop', 'both'] } };
// What goes on under the tune, in eighths from the start of the bar: bass notes, plucked chords, and drums (when, how loud; lo: big drum, mid: hand or snare, hi: shaker).
const STYLES = {
  jig: { bass: [0, 3], pluck: [1, 2, 4, 5], lo: [[0, 0.5], [3, 0.28]], mid: [[3, 0.16]], hi: [2, 5], fill: [3, 4, 4.5, 5, 5.5] },
  drive: { bass: [0, 3, 4, 7], pluck: [1, 2, 5, 6], lo: [[0, 0.5], [3, 0.25], [4, 0.42]], mid: [[2, 0.15], [6, 0.17]], hi: [1, 3, 5, 7], fill: [4, 5, 6, 6.5, 7, 7.5] },
  hand: { bass: [0, 3, 6], pluck: [2, 5, 7], lo: [[0, 0.48], [3, 0.3], [6, 0.22]], mid: [[2, 0.08], [4, 0.17], [7, 0.1]], hi: [1, 3, 5, 7], fill: [4, 4.5, 5, 6, 6.5, 7, 7.5] },
  waltz: { bass: [0], pluck: [2, 4], lo: [[0, 0.32]], mid: [], hi: [2, 4], fill: [] },
  march: { bass: [0, 4], pluck: [2, 6], lo: [[0, 0.55], [4, 0.45]], mid: [[2, 0.16], [3, 0.07], [3.5, 0.07], [6, 0.16], [7, 0.1]], hi: [], fill: [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5] },
  storm: { bass: [0, 1, 2, 3, 4, 5, 6, 7], pluck: [3, 7], lo: [[0, 0.75], [1.5, 0.4], [3, 0.55], [4, 0.7], [5.5, 0.4], [6, 0.5], [7, 0.45]], mid: [[2, 0.3], [6, 0.34], [6.5, 0.14]], hi: [0, 0.5, 1, 2, 2.5, 3, 4, 4.5, 5, 6, 6.5, 7], fill: [4, 4.5, 5, 5.5, 6, 6.25, 6.5, 6.75, 7, 7.25, 7.5, 7.75] },
  dub: {}, war: {},
  heavy: { bass: [0, 1, 3, 4, 6], pluck: [2, 5], lo: [[0, 0.6], [1.5, 0.35], [3, 0.45], [4, 0.55], [6, 0.45]], mid: [[2, 0.16], [6, 0.2]], hi: [0, 1, 2, 3, 4, 5, 6, 7], fill: [4, 5, 5.5, 6, 6.5, 7, 7.5] } };
const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = (name, up = 0) => { const m = /^([A-G]#?)(\d)$/.exec(name); return 440 * 2 ** ((SEMI[m[1]] - 9 + (m[2] - 4 + up) * 12) / 12); };
const chord = c => { const root = SEMI[c.replace('m', '')], low = 440 * 2 ** ((root - 9 - (root > 4 ? 24 : 12)) / 12); return { low, notes: [0, c.endsWith('m') ? 3 : 4, 7].map(n => low * 2 ** ((n + (root > 4 ? 24 : 12)) / 12)) }; };
export const lengthOf = s => s.form.length * 8 * s.beat * s.e;

/** Plays a whole song into memory. What still sounds at the end is laid over the beginning, so the loop has no seam. */
export async function record(name) {      // (each round by itself and all at once: everything in one go takes a browser many minutes)
  const song = SONGS[name], parts = await Promise.all(song.form.map((_, turn) => section(name, turn))), n = Math.round(lengthOf(song) * RATE), sides = [0, 1].map(ch => { const L = new Float32Array(n); parts.forEach((got, turn) => { const all = got.getChannelData(ch), from = Math.round(turn * lengthOf(song) / song.form.length * RATE); for (let i = 0; i < all.length; i++) L[(from + i) % n] += all[i]; }); return L; });
  let top = 0; for (const L of sides) for (const v of L) top = Math.max(top, Math.abs(v)); for (const L of sides) for (let i = 0; i < n; i++) L[i] *= 0.85 / top; return sides;
}
async function section(name, only) {
  const song = SONGS[name], LENGTH = lengthOf(song) / song.form.length, EIGHTH = song.e, BAR = song.beat * EIGHTH, style = STYLES[song.style], mid = song.beat / 2;
  const tail = 3, Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new Off(2, Math.ceil((LENGTH + tail) * RATE), RATE), out = c.createGain(), wet = c.createGain(), room = c.createConvolver(), press = c.createDynamicsCompressor();
  const ir = c.createBuffer(2, RATE * 1.4, RATE); for (const ch of [0, 1]) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } room.buffer = ir; wet.gain.value = 0.22; out.connect(press); out.connect(room); room.connect(wet); wet.connect(press); press.connect(c.destination);
  const hiss = c.createBuffer(1, RATE, RATE), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  const bus = (type, freq, gain, pan = 0, q = 0.7) => { const f = c.createBiquadFilter(), g = c.createGain(), s = c.createStereoPanner(); s.pan.value = pan; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; f.connect(g); g.connect(s); s.connect(out); return f; };
  const to = { box: bus('lowpass', 2100, 0.15, -0.3), whistle: bus('lowpass', 5000, 0.17, 0.35), pluck: bus('lowpass', 2600, 0.2, 0.45), bass: bus('lowpass', 700, 0.5), choir: bus('bandpass', 620, 0.42, -0.15, 0.9), reed: bus('bandpass', 1250, 0.34, 0.1, 1.3), horn: bus('lowpass', 950, 0.3, -0.1), bell: bus('lowpass', 4200, 0.3, 0.25), saw: bus('lowpass', 900, 0.3, -0.05, 2) };
  const note = (bus, shape, f, at, long, { attack = 0.01, hold = 0.8, off = 0.08, loud = 1, cents = 0, wobble = 0 } = {}) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = shape; o.frequency.value = f; o.detune.value = cents; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + attack); g.gain.linearRampToValueAtTime(loud * hold, at + Math.max(attack + 0.01, long - 0.02)); g.gain.linearRampToValueAtTime(0, at + long + off);
    if (wobble) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = 5.4; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(wobble, at + Math.min(0.35, long)); l.connect(a); a.connect(o.detune); l.start(at); l.stop(at + long + off); } o.connect(g); g.connect(bus); o.start(at); o.stop(at + long + off + 0.02); };
  const pluck = (bus, f, at, loud, long = 0.32) => { for (const [shape, k, v] of [['triangle', 1, 1], ['sawtooth', 1.003, 0.28]]) { const o = c.createOscillator(), g = c.createGain(); o.type = shape; o.frequency.value = f * k; g.gain.setValueAtTime(loud * v, at); g.gain.exponentialRampToValueAtTime(0.001, at + long); o.connect(g); g.connect(bus); o.start(at); o.stop(at + long); } };
  const thump = (at, loud) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(46, at + 0.12); g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.24); o.connect(g); g.connect(out); o.start(at); o.stop(at + 0.25); };
  /** Wind that rises or falls. */
  const sweep = (at, long, from, to_, loud) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to_, at + long); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + long * 0.85); g.gain.linearRampToValueAtTime(0, at + long); s.connect(f); f.connect(g); g.connect(out); s.start(at); s.stop(at + long); };
  const shake = (at, loud, freq, long) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; f.type = freq > 3000 ? 'highpass' : 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.001, at + long); s.connect(f); f.connect(g); g.connect(out); s.start(at, (at * 7.3) % 0.8); s.stop(at + long); };
  if (song.style === 'dub') dub(); else if (song.style === 'war') war(); else [song.form[only]].forEach(([part, players, mood]) => song.parts[part].forEach((bar, n) => {
    const at = n * BAR, calm = mood === 'calm', names = song.chords[part].split(' ')[n].split('/'), half = [chord(names[0]), chord(names[1] || names[0])];
    const who = new Set(players === 'duel' ? [n % 4 < 2 ? 'box' : 'whistle'] : players.split(' ')), high = who.has('whistle') && (who.size === 1 && players !== 'duel') ? 1 : 0;
    let t = at; for (const word of bar.split(' ')) {
      const [name, len] = word.split(':'), long = len * EIGHTH * 0.9; if (name !== 'r') {
        if (who.has('box')) for (const [cents, v, shape] of [[-7, 0.6, 'sawtooth'], [7, 0.6, 'sawtooth'], [0, 0.35, 'square']]) note(to.box, shape, hz(name), t, long, { attack: 0.03, loud: v, cents });
        if (who.has('whistle')) { note(to.whistle, 'sine', hz(name, high), t, long, { attack: 0.025, wobble: 14, loud: 0.8 }); note(to.whistle, 'triangle', hz(name, high), t, long, { attack: 0.02, wobble: 14, loud: 0.25 }); }
        if (who.has('choir')) for (const [cents, up] of [[-9, 0], [8, 0], [3, -1]]) note(to.choir, 'sawtooth', hz(name, up), t, long * 1.05, { attack: 0.09, off: 0.2, cents, wobble: 10, loud: 0.5 });
        if (who.has('reed')) { note(to.reed, 'square', hz(name), t, long, { attack: 0.035, wobble: 26, loud: 0.5 }); note(to.reed, 'sawtooth', hz(name), t, long, { attack: 0.035, wobble: 26, loud: 0.5, cents: 5 }); }
        if (who.has('horn')) for (const [cents, up, v] of [[-5, 0, 0.55], [5, 0, 0.55], [0, -1, 0.45]]) note(to.horn, 'sawtooth', hz(name, up), t, long, { attack: 0.05, off: 0.12, loud: v, cents });
        if (who.has('bell')) { pluck(to.bell, hz(name, 1), t, 0.5, 0.9); pluck(to.bell, hz(name), t, 0.4, 0.6); } }
      t += len * EIGHTH; }
    const under = k => half[k < mid ? 0 : 1];
    if (song.style === 'storm') { for (let k = 0; k < 16; k++) note(to.saw, 'sawtooth', under(k / 2).low * [1, 2, 1, 1, 2, 1, 1, 1.5][k % 8] * 2, at + k * EIGHTH / 2, EIGHTH * 0.38, { attack: 0.004, hold: 0.5, off: 0.02, loud: k % 4 ? 0.5 : 0.85, cents: k % 2 ? 6 : -6 }); if (!n) { shake(at, 0.4, 4200, 1.9); thump(at, 0.9); } if (n === 6) sweep(at, BAR * 2, 300, 3600, 0.13); if (n === 2) sweep(at, BAR * 3, 1900, 260, 0.07); }
    for (const k of calm ? [0] : style.bass) note(to.bass, 'triangle', k >= mid && names.length === 1 && song.style !== 'heavy' ? under(k).low * 1.5 : under(k).low, at + k * EIGHTH, EIGHTH * (calm ? song.beat * 0.75 : song.style === 'heavy' ? 0.8 : 1.7), { hold: 0.5, loud: 0.75 });
    for (const k of calm ? [2, 2 + mid] : style.pluck) under(k).notes.forEach((f, j) => pluck(to.pluck, f, at + k * EIGHTH + j * 0.008, k % mid === 1 ? 0.55 : 0.4));
    if (calm) { thump(at, 0.35); if (n % 2) shake(at + mid * EIGHTH, 0.09, 1500, 0.1); }
    else { for (const [k, v] of style.lo) thump(at + k * EIGHTH, v); for (const [k, v] of style.mid) shake(at + k * EIGHTH, v, 1700, 0.09); for (const k of style.hi) shake(at + k * EIGHTH, 0.05, 6500, 0.06); if (n === 7) for (const k of style.fill) shake(at + k * EIGHTH, 0.05 + k / song.beat * 0.084, 1500, 0.07); }
  }));
  /** The Great War: guns far off, a lone bugle at dawn, a clock that ticks in the strings while everybody waits, the climb, the charge with drums and brass, and a piano for those who stay there. D minor, 92 beats a minute. */
  function war() {
    const S16 = EIGHTH / 2, B = BAR, part = song.form[only], m = n => 440 * 2 ** ((n - 69) / 12), rnd = (q => () => (q = q * 16807 % 2147483647) / 2147483647)(1914 + only * 733);
    const low = bus('lowpass', 1500, 0.2, 0.25), mid = bus('lowpass', 2300, 0.15, -0.3), high = bus('lowpass', 3600, 0.085, -0.15), brass = bus('lowpass', 1500, 0.17, 0.1), bugle = bus('bandpass', 1300, 0.55, 0.3, 0.6), piano = bus('lowpass', 2600, 0.34, -0.1), voices = bus('bandpass', 560, 0.3, 0, 0.8), far = c.createGain(); far.gain.value = 0.5; far.connect(room); far.connect(out);
    // Many bows at once: each a little out of tune and a little late
    const bow = (to_, n, at, long, v = 1, attack = 0.22) => { for (const [cents, late] of [[-11, 0.012], [-4, 0], [5, 0.02], [12, 0.008]]) note(to_, 'sawtooth', m(n), at + late, long, { attack, off: 0.28, hold: 0.9, loud: v * 0.42, cents, wobble: long > 0.8 ? 9 : 0 }); };
    const spic = (to_, n, at, v) => { for (const cents of [-7, 6]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = m(n); o.detune.value = cents; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.008); g.gain.exponentialRampToValueAtTime(0.001, at + 0.13); o.connect(g); g.connect(to_); o.start(at); o.stop(at + 0.14); } };
    const horn = (n, at, long, v = 1) => { for (const [cents, up, w] of [[-7, 0, 0.5], [6, 0, 0.5], [0, -12, 0.45]]) note(brass, 'sawtooth', m(n + up), at, long, { attack: 0.06, off: 0.16, hold: 0.85, loud: v * w, cents, wobble: long > 0.9 ? 7 : 0 }); };
    const call = (n, at, long, v = 1) => { note(bugle, 'sawtooth', m(n), at, long, { attack: 0.045, off: 0.18, hold: 0.9, loud: 0.5 * v, wobble: long > 0.9 ? 11 : 0 }); note(bugle, 'triangle', m(n), at, long, { attack: 0.05, off: 0.2, loud: 0.45 * v }); };
    const key = (n, at, long, v = 1) => { for (const [k, w, l] of [[1, 1, 1], [2.001, 0.35, 0.6], [3.003, 0.12, 0.35]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = m(n) * k; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * w, at + 0.006); g.gain.exponentialRampToValueAtTime(0.001, at + Math.max(0.5, long * 1.7) * l); o.connect(g); g.connect(piano); o.start(at); o.stop(at + Math.max(0.5, long * 1.7) * l + 0.02); } shake(at, 0.012 * v, 1900, 0.02); };
    const snare = (at, v) => { shake(at, 0.42 * v, 2100, 0.13); shake(at, 0.2 * v, 5400, 0.16); note(out, 'triangle', 205, at, 0.02, { attack: 0.002, off: 0.06, loud: 0.22 * v, hold: 0.3 }); };
    const roll = (at, long, from, to_) => { const n = Math.round(long / (S16 / 2)); for (let i = 0; i < n; i++) snare(at + i * S16 / 2, (from + (to_ - from) * i / n) * (i % 2 ? 0.75 : 1)); };
    const drum = (at, v) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(82, at); o.frequency.exponentialRampToValueAtTime(36, at + 0.3); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.75); o.connect(g); g.connect(out); g.connect(room); o.start(at); o.stop(at + 0.76); shake(at, 0.2 * v, 320, 0.16); };
    const guns = (at, v) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, at); f.frequency.exponentialRampToValueAtTime(45, at + 1.9); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.03); g.gain.exponentialRampToValueAtTime(0.001, at + 2); s.connect(f); f.connect(g); g.connect(far); s.start(at, rnd()); s.stop(at + 2); };
    const say = (who, line, at, step, v) => { let q = at; for (const word of line.split(' ')) { const [n, l] = word.split(':'); if (n !== 'r') who(Math.round(69 + 12 * Math.log2(hz(n) / 440)), q, l * step * 0.94, v); q += l * step; } };
    // The tune, in eighths; what goes under it, a chord a bar
    const TUNE = ['D4:3 E4:1 F4:2 A4:2', 'G4:3 F4:1 E4:4', 'F4:3 G4:1 A4:2 D5:2', 'C5:3 A#4:1 A4:4', 'A#4:3 A4:1 G4:2 A#4:2', 'A4:3 G4:1 F4:2 D4:2', 'E4:2 F4:2 G4:2 C#4:2', 'D4:6 r:2'], REPLY = ['A4:3 A4:1 D5:2 F5:2', 'E5:3 D5:1 C5:4', 'D5:3 E5:1 F5:2 D5:2', 'A5:5 G5:1 F5:2', 'G5:3 F5:1 D5:2 A#4:2', 'F5:3 E5:1 D5:2 A4:2', 'A4:2 C#5:2 E5:2 C#5:2', 'D5:6 r:2'];
    const UNDER = [[38, 62, 65, 69], [36, 60, 64, 67], [38, 62, 65, 69], [41, 60, 65, 69], [43, 62, 67, 70], [38, 62, 65, 69], [45, 61, 64, 69], [38, 62, 65, 69]], REPLYUNDER = [[38, 62, 65, 69], [36, 60, 64, 67], [34, 62, 65, 70], [41, 60, 65, 69], [43, 62, 67, 70], [38, 62, 65, 69], [45, 61, 64, 69], [38, 62, 65, 69]];
    const pads = (v, soft, chords = UNDER) => chords.forEach(([root, ...up], b) => { bow(low, root, b * B, B * 0.98, v, 0.3); bow(low, root - 12, b * B, B * 0.98, v * 0.8, 0.3); for (const n of up) bow(mid, n, b * B, B * 0.98, v * (soft ? 0.5 : 0.75), 0.35); }), tick = (v0, v1, notes) => { for (let k = 0; k < 128; k++) { const b = k >> 4, u = notes[b], v = v0 + (v1 - v0) * k / 128; spic(mid, [u[1], u[1], u[2], u[1], u[3], u[1], u[2], u[1]][k % 8], k * S16, v * (k % 4 ? 0.62 : 1)); } };
    const march = (b, v) => { const at = b * B; for (const [k, w] of [[0, 1], [3, 0.35], [4, 0.7], [6, 0.45], [7, 0.45], [8, 1], [10, 0.4], [11, 0.4], [12, 0.8], [14, 0.5], [15, 0.5]]) snare(at + k * S16, v * w); };
    if (part === 'dawn') {
      bow(low, 38, 0, B * 8, 0.55, 2); bow(low, 26, 0, B * 8, 0.6, 2); bow(mid, 57, B * 2, B * 6, 0.25, 2.5); for (const [b, v] of [[0.1, 0.5], [0.9, 0.3], [1.7, 0.6], [2.6, 0.35], [3.4, 0.5], [4.55, 0.6], [5.5, 0.4], [6.3, 0.55], [7.2, 0.7]]) guns(b * B, v);
      say(call, 'D4:3 D4:1 A4:4 F4:3 D4:1 A4:4 A4:2 D5:6 A4:2 F4:2 D4:4', B * 1, EIGHTH, 0.8); say(call, 'D4:3 D4:1 A4:4 D5:2 F5:6 E5:2 D5:2 A4:4', B * 5, EIGHTH, 0.9);
      for (let b = 4; b < 8; b++) { drum(b * B, 0.3 + b * 0.04); drum((b + 0.5) * B, 0.22); } sweep(6 * B, 2 * B, 180, 1900, 0.06);
    } else if (part === 'wait') {
      tick(0.16, 0.34, UNDER); UNDER.forEach(([root], b) => { bow(low, root, b * B, B * 0.98, 0.55, 0.25); bow(low, root - 12, b * B, B * 0.98, 0.5, 0.25); drum(b * B, 0.55); drum((b + 0.75) * B, 0.3); if (b > 3) march(b, 0.16 + (b - 4) * 0.05); }); say((n, at, l, v) => bow(low, n - 12, at, l, v, 0.12), TUNE.join(' '), 0, EIGHTH, 1); guns(1.4 * B, 0.5); guns(3.8 * B, 0.5); guns(5.6 * B, 0.6);
    } else if (part === 'climb') {
      pads(0.5, true); tick(0.3, 0.5, UNDER); say((n, at, l, v) => { bow(mid, n, at, l, v, 0.1); horn(n, at, l, 0.5 * v); }, TUNE.join(' '), 0, EIGHTH, 0.95); for (let b = 0; b < 8; b++) { drum(b * B, 0.65); drum((b + 0.375) * B, 0.35); drum((b + 0.5) * B, 0.5); if (b < 7) march(b, 0.3 + b * 0.04); } roll(7 * B, B, 0.12, 0.85); sweep(6 * B, 2 * B, 260, 4200, 0.13); guns(4.1 * B, 0.7);
    } else if (part === 'over' || part === 'over2') {
      const more = part === 'over2', u = more ? REPLYUNDER : UNDER; pads(0.75, false, u); tick(0.5, 0.55, u); say((n, at, l, v) => { horn(n, at, l, v); bow(high, n + 12, at, l, 0.9, 0.06); }, (more ? REPLY : TUNE).join(' '), 0, EIGHTH, 1); if (more) say((n, at, l, v) => bow(mid, n, at, l, v, 0.08), TUNE.join(' '), 0, EIGHTH, 0.6); shake(0, 0.34, 4300, 2.2); if (more) shake(4 * B, 0.26, 4300, 2);
      for (let b = 0; b < 8; b++) { for (const [k, v] of [[0, 0.95], [1.5, 0.4], [3, 0.5], [4, 0.8], [6, 0.5], [7, 0.45]]) drum(b * B + k * EIGHTH, v); if (b % 4 < 3) march(b, 0.72); else { march(b, 0.4); roll((b + 0.5) * B, B / 2, 0.3, 0.9); } } for (const b of [1.3, 3.1, 4.9, 6.4]) guns(b * B, 0.8);
    } else {
      [[38, 62, 65, 69], [34, 62, 65, 70], [41, 60, 65, 69], [36, 60, 64, 67], [43, 62, 67, 70], [38, 62, 65, 69], [45, 61, 64, 69], [38, 62, 65, 69]].forEach(([root, ...up], b) => { const at = b * B; key(root, at, B * 0.5, 0.55); up.forEach((n, i) => { key(n - 12, at + (2 + i * 2) * EIGHTH, EIGHTH * 2, 0.3); note(voices, 'sawtooth', m(n), at, B * 0.98, { attack: 0.6, off: 0.5, loud: 0.3, cents: i * 7 - 7, wobble: 10 }); }); bow(low, root - (root > 40 ? 12 : 0), at, B, 0.38, 0.6); });
      say(key, 'A4:3 G4:1 F4:2 E4:2 F4:5 D4:1 D4:2 F4:3 G4:1 A4:2 C5:2 G4:6 r:2 A#4:3 A4:1 G4:2 F4:2 A4:5 F4:1 D4:2 E4:3 F4:1 E4:2 C#4:2 D4:8', 0, EIGHTH, 0.95); for (const [b, v] of [[1.6, 0.4], [3.7, 0.3], [5.4, 0.45], [7.1, 0.35]]) guns(b * B, v);
    }
  }
  /** Low and slow: half-time drums, a bass that wobbles, a small dark tune on a worn key, and the crackle of an old record. F minor.
   *  Everything keeps to the sixteenths, straight: each wobble opens on one of them, and the echo is a whole beat. Anything in between sounds out of time. */
  function dub() {
    const S16 = EIGHTH / 2, m = n => 440 * 2 ** ((n - 69) / 12), rnd = (q => () => (q = q * 16807 % 2147483647) / 2147483647)(77 + only * 991);
    const duck = c.createGain(), grit = c.createWaveShaper(), mass = c.createGain(), echo = c.createDelay(1), back = c.createGain(), keys = bus('lowpass', 2300, 0.5, 0.18), pads = c.createBiquadFilter(); duck.connect(out); grit.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * 2.6)); grit.oversample = '2x'; grit.connect(mass); mass.gain.value = 0.3; mass.connect(duck); echo.delayTime.value = EIGHTH * 2; back.gain.value = 0.25; keys.connect(echo); echo.connect(back); back.connect(echo); { const g = c.createGain(); g.gain.value = 0.12; echo.connect(g); g.connect(out); } pads.type = 'lowpass'; pads.frequency.value = 800; { const g = c.createGain(); g.gain.value = 0.1; pads.connect(g); g.connect(duck); }
    for (let n = 0; n < LENGTH * 9; n++) { const at = rnd() * LENGTH; shake(at, 0.01 + rnd() ** 6 * 0.1, 2400 + rnd() * 500, 0.006 + rnd() * 0.01); } sweep(0, LENGTH, 1500, 1501, 0.006);
    const kick = (at, v = 1) => { thump(at, 0.85 * v); shake(at, 0.1 * v, 2500, 0.02); duck.gain.setValueAtTime(0.35, at); duck.gain.linearRampToValueAtTime(1, at + 0.2); }, snare = (at, v = 1) => { shake(at, 0.5 * v, 1900, 0.19); shake(at, 0.16 * v, 5200, 0.13); note(out, 'triangle', 190, at, 0.05, { attack: 0.002, off: 0.08, loud: 0.34 * v, hold: 0.3 }); };
    /** One bass note. The filter snaps open [times] times while it lasts and closes again after each, the first right at its start. */
    const wub = (key, at, long, times, bright = 1) => { const f = c.createBiquadFilter(), g = c.createGain(), N = Math.max(40, Math.round(long * 400)), curve = new Float32Array(N); for (let i = 0; i < N; i++) { const q = i * times / N % 1, w = Math.min(1, q / 0.1) * (1 - q) ** 1.3; curve[i] = 90 + w * 1250 * bright; } f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueCurveAtTime(curve, at, long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.34, at + 0.012); g.gain.setValueAtTime(0.34, at + long - 0.03); g.gain.linearRampToValueAtTime(0, at + long); f.connect(g); g.connect(grit); for (const [shape, cents, v] of [['sawtooth', -9, 0.5], ['sawtooth', 9, 0.5], ['square', 0, 0.35]]) { const o = c.createOscillator(), a = c.createGain(); o.type = shape; o.detune.value = cents; o.frequency.setValueAtTime(m(key) * 0.98, at); o.frequency.exponentialRampToValueAtTime(m(key), at + 0.03); a.gain.value = v; o.connect(a); a.connect(f); o.start(at); o.stop(at + long); } note(duck, 'sine', m(key - 12 < 27 ? key : key - 12), at, long - 0.04, { attack: 0.01, off: 0.04, loud: 0.34 }); };
    const key = (n, at, long, v = 1) => { for (const [shape, up, loud, cents] of [['square', 0, 0.16, -6], ['triangle', 0, 0.5, 5], ['sine', 12, 0.14, 0]]) note(keys, shape, m(n + up), at, long, { attack: 0.006, hold: 0.45, off: 0.09, loud: loud * v, cents }); };
    // [sixteenth, key, how many sixteenths, wobbles] and [sixteenth, key, how many]; four bars each, played twice with another ending
    const BASS = [[[0, 41, 4, 1], [4, 41, 4, 2], [8, 41, 4, 2], [12, 44, 4, 4]], [[0, 41, 4, 1], [4, 41, 2, 1], [6, 41, 2, 1], [8, 39, 8, 4]], [[0, 37, 4, 1], [4, 37, 4, 2], [8, 37, 4, 2], [12, 37, 4, 4]], [[0, 39, 4, 1], [4, 39, 4, 2], [8, 36, 8, 8]]], LAST = [[0, 36, 4, 2], [4, 36, 4, 2], [8, 41, 8, 2]];
    const TUNE = [[[0, 68, 2], [2, 72, 2], [4, 65, 4], [10, 68, 2], [12, 67, 4]], [[0, 65, 6], [8, 63, 2], [10, 65, 2], [12, 60, 4]], [[0, 65, 2], [2, 68, 2], [4, 73, 4], [10, 72, 2], [12, 68, 4]], [[0, 67, 4], [4, 70, 4], [8, 67, 8]]], TAIL = [[0, 67, 2], [2, 68, 2], [4, 67, 4], [8, 65, 8]], PADS = [[53, 60, 68], [53, 60, 68], [49, 56, 65], [51, 58, 67]];
    [song.form[only]].forEach(part => { for (let b = 0; b < 8; b++) {
      const at = b * BAR, q = b % 4, end = b === 7, hit = k => at + k * S16, full = part === 'drop' || part === 'both' || part === 'hook', bare = part === 'in' && b < 4;
      if (!bare) { kick(hit(0)); if (full) { kick(hit(q % 2 ? 6 : 10), 0.8); if (q === 3) kick(hit(3), 0.6); } if (part !== 'low' || b > 3) snare(hit(8), full ? 1 : 0.6); if (full && q === 1) snare(hit(15), 0.25); }
      for (let k = 0; k < 16; k++) if (full ? k % 2 === 0 : k % 4 === 2) shake(hit(k), (k % 4 === 2 ? 0.075 : 0.04) * (full ? 1 : 0.7), 7600, k % 8 === 6 ? 0.11 : 0.035);
      if (full) for (const [k, n, l, w] of end ? LAST : BASS[q]) wub(n, hit(k), l * S16, w, part === 'hook' ? 0.5 : 1); else if (!bare) note(duck, 'sine', m([41, 41, 37, 39][q]), at, BAR * 0.9, { attack: 0.03, loud: 0.34, hold: 0.7 });
      if (part !== 'drop' || b > 3) for (const [k, n, l] of end ? TAIL : TUNE[q]) { key(n, hit(k), l * S16 * 0.9, part === 'drop' ? 0.55 : 1); if (part === 'both') key(n - 12, hit(k), l * S16 * 0.9, 0.5); }
      if (part !== 'drop') for (const n of PADS[q]) for (const cents of [-8, 8]) note(pads, 'sawtooth', m(n), at, BAR * 0.96, { attack: 0.25, off: 0.3, loud: 0.4, cents });
      if (end) { if (!full) sweep(at - BAR, BAR * 2, 250, 5200, 0.1); }
    } });
  }
  return new Promise((ok, no) => { c.oncomplete = e => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, no); });
}
