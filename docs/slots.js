// The slot machine for whoever is watching. The host's device draws the symbols and does the sums (spin and pays in sim.js); every screen only shows them.
// It is played with the gold of the match and nothing else.
import { SYMBOLS, tier } from './sim.js?v=2701011819';
import { play as sound } from './sound.js?v=2701011819';
const PICS = [      // in the order of SYMBOLS
  '<path d="M14 50c-8-4-6-13 3-13h17c7 0 7-8 0-9-8-1-13-5-13-12C21 7 28 3 35 3c9 0 15 6 15 13 0 5-3 8-7 9 9 2 13 7 13 13 0 9-8 13-17 13Z" fill="#37c65a"/><path d="M26 15h6M40 15h6" stroke-width="4"/><path d="M36 23v8m0 0-4 5m4-5 4 5" stroke="#ff3d2e" stroke-width="2.500" fill="none"/>',
  '<path d="m7 41 46 14M53 41 7 55" stroke="#1b2136" stroke-width="9" stroke-linecap="round"/><path d="m7 41 46 14M53 41 7 55" stroke="#f4ecd8" stroke-width="6" stroke-linecap="round"/><path d="M15 25c0-22 30-22 30 0 0 8-2 11-5 13v8H20v-8c-3-2-5-5-5-13Z" fill="#fffaf0"/><path d="M4 21C14 19 13 4 30 4s16 15 26 17c-8 6-44 6-52 0Z" fill="#2b3350"/><circle cx="23.500" cy="30" r="4" fill="#1b2136"/><path d="M33 28h9v5c-2 3-7 3-9 0Z" fill="#1b2136"/><path d="M26 41v5m4-5v5m4-5v5" fill="none"/><circle cx="30" cy="13" r="3.500" fill="#ffc52e"/>',
  '<path d="M8 27C8 8 52 8 52 27Z" fill="#a8652c"/><path d="M12 27c2-8 9-9 12-4 3-6 10-6 13 0 4-5 10-3 11 4Z" fill="#ffd23e"/><path d="M6 27h48v25H6Z" fill="#8a4f20"/><path d="M6 27h48v6H6ZM13 27h6v25h-6ZM41 27h6v25h-6Z" fill="#ffc52e"/><path d="M25 29h10v11H25Z" fill="#ffe28a"/><circle cx="30" cy="34" r="2" fill="#1b2136"/>',
  '<path d="M25 3h10v6h-1v9c9 4 11 9 11 16v20H15V34c0-7 2-12 11-16V9h-1Z" fill="#2f8f5b"/><path d="M25 3h10v6H25Z" fill="#c98b4a"/><path d="M15 32h30v16H15Z" fill="#fff1c9"/><path d="M21 44v-8h4c3 0 3 4 0 4h-4m4 0 2 4M30 36v6c0 3 5 3 5 0v-6M38 44v-8l2 4 2-4v8" fill="none" stroke-width="1.800"/>',
  '<path d="M30 16v38M18 25h24M7 36c2 12 12 18 23 18s21-6 23-18" fill="none" stroke="#1b2136" stroke-width="9" stroke-linecap="round"/><circle cx="30" cy="10" r="6" fill="none" stroke="#1b2136" stroke-width="8"/><path d="M30 16v38M18 25h24M7 36c2 12 12 18 23 18s21-6 23-18" fill="none" stroke="#6f8fc0" stroke-width="5.500" stroke-linecap="round"/><circle cx="30" cy="10" r="6" fill="none" stroke="#6f8fc0" stroke-width="4.500"/>',
  '<g id="c"><path d="M6 5c20 4 32 16 37 33l-6 4C30 27 19 16 6 5Z" fill="#dfe6f5"/><path d="m32 45 13-11c4 4 3 9-1 11s-9 3-12 0Z" fill="#ffc52e"/><path d="m43 43 9 10" stroke="#1b2136" stroke-width="7" stroke-linecap="round"/><path d="m43 43 9 10" stroke="#a8652c" stroke-width="4" stroke-linecap="round"/></g>'];
PICS[5] = PICS[5].replace(' id="c"', '') + PICS[5].replace(' id="c"', ' transform="matrix(-1 0 0 1 60 0)"');      // two cutlasses, crossed
/** The devil's own symbols: horned skull, flame, trident, star, bat, candle. */
const HELL = [
  '<path d="M13 21C5 17 4 9 6 3c5 7 10 8 15 9M47 21c8-4 9-12 7-18-5 7-10 8-15 9" fill="#d8262c"/><path d="M12 27c0-21 36-21 36 0 0 8-3 12-6 14v9H18v-9c-3-2-6-6-6-14Z" fill="#f4ecd8"/><path d="m17 25 10 4c-1 7-10 6-10-4ZM43 25l-10 4c1 7 10 6 10-4Z" fill="#ff2a1a"/><path d="m30 34-3 5h6Z" fill="#1b0508"/><path d="M24 44v6m6-6v6m6-6v6" fill="none"/>',
  '<path d="M30 3c3 11 19 16 17 34-1 11-8 19-17 19S14 49 13 38c0-7 4-11 7-16 1 4 2 6 5 7 1-9-1-16 5-26Z" fill="#ff3d1a"/><path d="M30 26c2 7 9 10 8 19-1 6-4 9-8 9s-8-3-8-9c0-7 6-10 8-19Z" fill="#ffc52e"/>',
  '<path d="M27 24h6v33h-6Z" fill="#7a1018"/><path d="M8 5c5 2 7 6 7 12 0 5 4 8 12 8V9l-4 1 7-9 7 9-4-1v16c8 0 12-3 12-8 0-6 2-10 7-12 3 16-3 28-22 28S5 21 8 5Z" fill="#e0281f"/>',
  '<circle cx="30" cy="30" r="25" fill="#2a060b"/><circle cx="30" cy="30" r="25" fill="none" stroke="#ff2a1a" stroke-width="3.500"/><path d="M30 53 16 11l36 26H8l36-26Z" fill="none" stroke="#ff2a1a" stroke-width="3.500"/>',
  '<path d="M30 22c2-4 3-6 5-7l1 5c6-7 14-8 22-6-4 4-5 8-4 13-5-1-9 1-11 6-3-3-7-2-9 1l-4 8-4-8c-2-3-6-4-9-1-2-5-6-7-11-6 1-5 0-9-4-13 8-2 16-1 22 6l1-5c2 1 3 3 5 7Z" fill="#3a1626"/><circle cx="27" cy="26" r="1.800" fill="#ff2a1a"/><circle cx="33" cy="26" r="1.800" fill="#ff2a1a"/>',
  '<path d="M19 27h22v29H19Z" fill="#8d0f18"/><path d="M19 27h22v8c-3 6-5 0-7 0s-3 10-6 5-5-3-9-3Z" fill="#d8262c"/><path d="M30 27v-5" stroke-width="2.500"/><path d="M30 4c6 7 7 10 5 15-2 4-8 4-10 0-2-5 2-8 5-15Z" fill="#ffc52e"/>'];
const ART = PICS.map(paint_), FIRES = HELL.map(paint_); function paint_(p) { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 60 60"><g stroke="#1b2136" stroke-width="1.500" stroke-linejoin="round">${p}</g></svg>`); return i; }
/** One reel, painted anew for every picture of the screen: a strip that slides along as an element of the page went blank on real phones. at: which symbol is in the middle; it only grows. */
class Reel {
  constructor(box, first, own) { this.box = box; this.art = ART; this.paper = '#fffaf0'; this.own = own; /* its own order of symbols */ this.c = document.createElement('canvas'); box.append(this.c); this.at = 0; this.set = new Map([[0, first]]); this.speed = 0; this.to = null; }
  is(n) { return this.set.get(n) ?? (((n * 5 + this.own * 2 + (n % 3 ? 0 : this.own)) % 6) + 6) % 6; }
  spin() { this.to = null; this.speed = 15; const n = Math.round(this.at); this.set = new Map([[n, this.is(n)]]); }
  /** Rolls on past a few more, slower and slower, and stops on [s]. */
  stop(s) { this.from = this.at; this.to = Math.ceil(this.at) + 5; this.t = 0; this.speed = 0; this.set.set(this.to, s); }
  draw(dt, hit) {
    if (this.speed) this.at += this.speed * dt; else if (this.to != null) { this.t = Math.min(1, this.t + dt / 0.8); const u = 1 - this.t; this.at = this.from + (this.to - this.from) * (1 - u * u * u + Math.sin(this.t * 3.1416) * 0.03 * this.t); if (this.t >= 1) { this.at = this.to; this.to = null; } }
    const { c, box } = this, d = Math.min(3, devicePixelRatio || 1), w = box.clientWidth, h = box.clientHeight, W = Math.round(w * d), H = Math.round(h * d); if (!W || !H) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.fillStyle = this.paper; g.fillRect(0, 0, w, h); const mid = Math.round(this.at);
    for (let n = mid - 2; n <= mid + 2; n++) { const i = this.art[this.is(n)]; if (!i.complete || !i.naturalWidth) continue; const z = w * 0.82 * (hit && n === mid ? 1.06 + 0.07 * Math.sin(performance.now() / 50) : 1), y = h / 2 + (this.at - n) * w - z / 2; if (y > h || y < -z) continue; for (const o of this.speed ? [-0.12, 0, 0.12] : [0]) { g.globalAlpha = this.speed ? 0.45 : 1; g.drawImage(i, (w - z) / 2, y + o * w, z, z); } }
    g.globalAlpha = 1; const s = g.createLinearGradient(0, 0, 0, h); for (const [a, b] of [[0, 0.72], [0.3, 0], [0.7, 0], [1, 0.72]]) s.addColorStop(a, `rgba(20,10,30,${b})`); g.fillStyle = s; g.fillRect(0, 0, w, h);
  }
}
const $ = id => document.getElementById(id);
/** The game's own gold coins, flying over everything: [n] of them from a spot, or falling from the top as rain. Some of them go to the gold counter. */
const coins = (() => {
  let list = [], on = false, was = 0; const c = () => $('coins');
  const size = () => { const k = c(), d = Math.min(2, devicePixelRatio || 1), w = k.clientWidth, h = k.clientHeight; if (k.width !== Math.round(w * d) || k.height !== Math.round(h * d)) { k.width = Math.round(w * d); k.height = Math.round(h * d); } const g = k.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; };
  const draw = (g, p) => { const w = Math.abs(Math.cos(p.spin)), r = p.r; g.save(); g.translate(p.x, p.y); g.rotate(p.lean); g.scale(Math.max(0.12, w), 1); g.fillStyle = '#b9811a'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(0, 0, r * 0.62, 0, 7); g.fill(); g.strokeStyle = '#1b2136'; g.lineWidth = Math.max(1, r * 0.14); g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); if (w > 0.85) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(-r * 0.25, -r * 0.28, r * 0.16, 0, 7); g.fill(); } g.restore(); };
  const go = now => {
    const dt = Math.min(0.04, (now - was) / 1000), [g, , h] = size(), to = $('gold').getBoundingClientRect(), tx = to.left + 19, ty = to.top + to.height / 2; was = now;
    for (const p of list) {
      if ((p.wait -= dt) > 0) continue; p.age += dt; p.spin += p.turn * dt;
      if (p.home && p.age > p.home) { const f = Math.min(1, (p.age - p.home) / 0.55), e = f * f; p.hx ??= p.x; p.hy ??= p.y; p.x = p.hx + (tx - p.hx) * e; p.y = p.hy + (ty - p.hy) * e - Math.sin(f * 3.14) * 30; if (f >= 1) { p.gone = true; const b = $('gold'); b.classList.remove('more'); void b.offsetWidth; b.classList.add('more'); } }
      else { p.vy += 1100 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > h + 40) p.gone = true; }
      draw(g, p);
    }
    list = list.filter(p => !p.gone); if (list.length) requestAnimationFrame(go); else { on = false; c().hidden = true; }
  };
  return {
    get n() { return list.length; }, stop() { list = []; },
    burst(n, { x, y, power = 520, long = 0.25, big = 11, home = 0.5, rain = false }) {
      c().hidden = false; for (let i = 0; i < n && list.length < 260; i++) { const a = (Math.random() - 0.5) * 1.5, v = power * (0.55 + Math.random() * 0.6); list.push({ x: rain ? Math.random() * innerWidth : x + (Math.random() - 0.5) * 60, y: rain ? -20 : y, vx: rain ? (Math.random() - 0.5) * 60 : Math.sin(a) * v * 0.8, vy: rain ? 60 + Math.random() * 160 : -Math.cos(a) * v, r: big * (0.75 + Math.random() * 0.5), spin: Math.random() * 6, turn: 6 + Math.random() * 9, lean: (Math.random() - 0.5) * 0.9, age: 0, wait: Math.random() * long, home: !rain && Math.random() < home ? 0.55 + Math.random() * 0.35 : 0 }); }
      if (!on) { on = true; was = performance.now(); requestAnimationFrame(go); }
    },
  };
})();
/** The show for each size of win. */
const SHOWS = [null, null, ['Winner!', 16], ['Big win!', 42], ['Huge win!', 80], ['Jackpot!', 130]];
/** [gold]: how much the player has now. [bet]: asks the host for a spin. [shown]: the reels have stopped, so the gold may be shown. */
export function machine({ gold, bet, shown, deal, dealt }) {
  let hell = false, open = false, part = 0.25, busy = false, began = 0, due = [], lastGold = -1; const reels = [...$('reels').children], rolls = reels.map((r, i) => new Reel(r, [0, 2, 1][i], i)); let seen = 0;
  /** The reels are as big as the room that is left for them, whatever the phone. */
  const fit = () => { const cab = $('cab'), box = $('reels'); if (innerWidth > innerHeight && innerHeight <= 480) { cab.style.removeProperty('--s'); return; } const s = getComputedStyle(cab), n = v => parseFloat(v) || 0, tall = n(s.getPropertyValue('--w')) || 1.85, rest = [...cab.children].filter(e => e !== box && !e.hidden && getComputedStyle(e).position !== 'absolute').reduce((a, e) => a + e.offsetHeight + n(getComputedStyle(e).marginTop) + n(s.rowGap), 0), high = cab.clientHeight - n(s.paddingTop) - n(s.paddingBottom) - rest - 30, wide = cab.clientWidth - n(s.paddingLeft) - n(s.paddingRight) - 38; cab.style.setProperty('--s', Math.floor(Math.max(34, Math.min(92, wide / 3, high / tall))) + 'px'); };
  addEventListener('resize', () => { if (open) fit(); });
  const stake = () => { const g = gold(); return part >= 1 ? g : Math.max(Math.min(10, g), Math.round(g * part / 10) * 10); };
  const label = () => { const g = gold(), n = stake(); $('stake').value = Math.round(part * 1000); $('lever').setAttribute('aria-disabled', busy || dry()); $('bet').textContent = 'BET ' + n; $('stakeAll').setAttribute('aria-pressed', part >= 1); lastGold = g; };
  /** Nothing to play with. The devil does not want gold, only the one spin. */
  let soul = false; const dry = () => hell ? soul : gold() < 1;
  const later = (ms, f) => due.push(setTimeout(f, ms)), calm = () => { due.forEach(clearTimeout); due = []; };
  const stop = (i, s) => { const r = reels[i]; r.classList.remove('turning'); rolls[i].stop(s); r.classList.add('landed'); r.dataset.is = SYMBOLS[s][0]; if (began && open) later(560, () => sound.tick()); };
  reels.forEach((r, i) => stop(i, [0, 2, 1][i]));
  const say = (t, win = false) => { $('luck').textContent = t; $('slots').classList.toggle('won', win); };
  let after = []; const clear = () => { after.forEach(clearTimeout); after = []; $('slots').dataset.show = ''; $('prize').hidden = true; for (const r of reels) r.classList.remove('hit', 'tease'); };
  const celebrate = m => {
    const t = tier(m.win / m.bet), then = (ms, f) => after.push(setTimeout(f, ms)), b = $('reels').getBoundingClientRect(), at = { x: b.left + b.width / 2, y: b.top + b.height * 0.4 }; $('slots').dataset.show = t;
    if (m.gift) { coins.burst(1, { ...at, power: 420, home: 1, big: 16 }); sound.dud(); return then(700, () => { sound.coin(); clear(); }); } if (!t) return sound.dud(); const best = m.r.find((s, i) => m.r.indexOf(s) !== i || m.r.lastIndexOf(s) !== i); m.r.forEach((s, i) => { if (s === best) reels[i].classList.add('hit'); });
    if (t === 1) { coins.burst(4, { ...at, power: 380, home: 1 }); sound.coin(); return then(1400, clear); }
    const [words, n] = SHOWS[t]; $('prize').hidden = false; $('prize').firstChild.textContent = words; $('prize').querySelector('b').textContent = '+' + m.win; coins.burst(n, { ...at, power: 480 + t * 70, long: t * 0.25, big: 9 + t });
    if (t === 2) sound.coin(); else sound.win(); for (let i = 1; i < t; i++) then(i * 260, () => sound.coin()); if (navigator.vibrate) try { navigator.vibrate(Array(t).fill([60, 40]).flat()); } catch (e) {}
    if (t >= 4) for (let i = 0; i < (t === 5 ? 7 : 3); i++) then(300 + i * 480, () => { coins.burst(26, { rain: true, long: 0.5, big: 13 }); sound.coin(); });
    if (t === 5) for (const ms of [1300, 2600]) then(ms, () => { sound.win(); sound.broadside(); coins.burst(50, { ...at, power: 820, long: 0.4, big: 13 }); });
    then([0, 0, 1700, 2500, 3400, 5200][t], clear);
  };
  const set = v => { part = Math.max(0, Math.min(1, v)); label(); };
  $('stake').oninput = () => set($('stake').value / 1000); $('stakeAll').onclick = () => set(1); $('stakeHalf').onclick = () => set(0.5);
  for (const [id, by] of [['stakeLess', -10], ['stakeMore', 10]]) $(id).onclick = () => { const g = gold(); if (g > 0) set((Math.min(g, Math.max(10, Math.ceil((stake() + by) / 10) * 10))) / g); };
  // The crank: it goes down with the finger, starts the reels when it is nearly at the bottom, and swings back up when it is let go.
  const crank = $('lever'); let pull = null, at = 0, back = 0; const put = p => { at = p; crank.style.setProperty('--p', p.toFixed(3)); };
  const swing = () => { cancelAnimationFrame(back); let v = 0, was = performance.now(); const go = now => { const dt = Math.min(0.03, (now - was) / 1000); was = now; v += (-260 * at - 17 * v) * dt; put(Math.max(0, at + v * dt)); if (at > 0.002 || Math.abs(v) > 0.05) back = requestAnimationFrame(go); else put(0); }; back = requestAnimationFrame(go); };
  crank.onpointerdown = ev => { if (pull) return; cancelAnimationFrame(back); pull = { id: ev.pointerId, y: ev.clientY, from: at, done: false }; crank.classList.remove('hint'); try { crank.setPointerCapture(ev.pointerId); } catch (e) {} };
  crank.onpointermove = ev => { if (!pull || ev.pointerId !== pull.id) return; const p = Math.max(0, pull.from + (ev.clientY - pull.y) / (crank.clientHeight - 38)), stiff = !pull.done && (busy || dry()); put(stiff ? Math.min(0.12, p * 0.2) : Math.min(1, p)); if (!stiff && !pull.done && at > 0.75) { pull.done = true; go(); } };
  const let_go = ev => { if (!pull || ev.pointerId !== pull.id) return; if (!pull.done && !busy) { say(dry() ? hell ? 'The deal is done.' : 'No gold left.' : 'Pull it all the way down!'); crank.classList.add('hint'); } pull = null; swing(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) crank.addEventListener(t, let_go);
  crank.onclick = ev => { if (ev.detail === 0 && !busy) { go(); put(1); swing(); } };      // from the keyboard
  const over = () => { busy = false; calm(); label(); };
  const go = () => { const n = stake(); if (busy || (hell ? soul : n < 1)) return; busy = true; if (hell) soul = true; clear(); began = performance.now(); say(hell ? 'Your soul is at stake' : 'Good luck!'); label(); sound.clang(); if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) {} reels.forEach((r, i) => { r.classList.remove('landed'); r.classList.add('turning'); rolls[i].spin(); }); if (hell) { sound.rumble(); deal(); } else bet(n);
    later(hell ? 9000 : 6000, () => { if (hell) { reels.forEach((r, i) => stop(i, [1, 2, 3][i])); say('No answer from below.'); over(); return dealt(null); } reels.forEach((r, i) => stop(i, [0, 2, 1][i])); say('No answer. Nothing was bet.'); shown(); over(); }); };
  return {
    /** Each picture: [can] is whether the player is watching right now, [live] whether a match is on the screen. An open machine stays until the player closes it, also on the own turn. */
    frame(can, live) { const now = performance.now(), dt = Math.min(0.5, (now - seen) / 1000); seen = now; if (open || $('slots').getBoundingClientRect().top < innerHeight) rolls.forEach((r, i) => r.draw(dt, reels[i].classList.contains('hit'))); if (!live && open) this.toggle(false); const see = can || (open && !hell); if ($('gamble').hidden === see) $('gamble').hidden = !see; if (open && !busy && gold() !== lastGold) label(); },
    toggle(on = !open, devil = false) { if (on && devil !== hell && !busy) { hell = devil; rolls.forEach((r, i) => { r.art = hell ? FIRES : ART; r.paper = hell ? '#1c0509' : '#fffaf0'; stop(i, hell ? [1, 0, 3][i] : [0, 2, 1][i]); }); document.body.classList.toggle('hell', hell); $('marquee').textContent = hell ? 'Devil\'s Deal' : 'Lucky Cobra'; } devil = hell; if (on && hell) soul = false; open = on; if (!on) clear(); document.body.classList.toggle('bets', on); $('slots').inert = !on; for (const [id, is] of [['gamble', on && !hell], ['devil', on && hell]]) { $(id).setAttribute('aria-expanded', is); $(id).querySelector('span').textContent = is ? 'Close' : 'Gamble'; } if (on) { fit(); if (!busy) { say(hell ? 'One spin. One soul.' : 'Pull the crank!'); crank.classList.add('hint'); } label(); } },
    celebrate, get coins() { return coins.n; }, get open() { return open; }, get busy() { return busy; }, get hell() { return hell; },
    /** Coins from nowhere: a gift. */
    treat(n) { coins.burst(Math.min(40, 6 + Math.round(n / 25)), { x: innerWidth / 2, y: innerHeight * 0.34, home: 1, power: 420 }); sound.coin(); },
    /** What the host drew. */
    result(m) { calm(); if (!m.r) { reels.forEach((r, i) => stop(i, [0, 2, 1][i])); say('That bet did not count.'); shown(); return over(); }
      const wait = Math.max(0, 700 - (performance.now() - began)); const near = m.r[0] === m.r[1] ? 1100 : 0; m.r.forEach((s, i) => later(wait + i * 380 + (i === 2 ? near : 0), () => { if (i === 2) reels[2].classList.remove('tease'); stop(i, s); }));
      if (near) later(wait + 1150, () => { reels[2].classList.add('tease'); if (open) sound.tease(); });      // two alike already: the last one takes its time
      later(wait + 1700 + near, () => { const up = m.win - m.bet; say(up > 0 ? 'You win ' + m.win + ' gold!' : m.win ? 'You get your ' + m.win + ' back.' : m.gift ? 'All gone! Here, have one coin.' : 'Nothing this time.', up > 0); if (open) celebrate(m); shown(m, open); over(); }); },
    /** How the devil decided. Then the machine goes down by itself. */
    fate(m) {
      calm(); const wait = Math.max(0, 900 - (performance.now() - began)), near = m.r[0] === 0 && m.r[1] === 0 ? 1000 : 0; m.r.forEach((s, i) => later(wait + i * 420 + (i === 2 ? near : 0), () => { if (i === 2) reels[2].classList.remove('tease'); stop(i, s); }));
      if (near) later(wait + 1150, () => { reels[2].classList.add('tease'); if (open) sound.tease(); });
      later(wait + 1700 + near, () => {
        say(m.won ? 'You live again!' : 'Your soul is his now.', m.won); $('slots').dataset.show = m.won ? 4 : 0; if (m.won) { reels.forEach(r => r.classList.add('hit')); $('prize').hidden = false; $('prize').firstChild.textContent = 'Reborn!'; $('prize').querySelector('b').textContent = '1 life'; sound.win(); sound.broadside(); } else { sound.dud(); sound.howl(); }
        if (navigator.vibrate) try { navigator.vibrate(m.won ? [60, 40, 60, 40, 200] : 120); } catch (e) {} later(m.won ? 2400 : 1700, () => { over(); if (open && hell) this.toggle(false); dealt(m); });
      });
    },
    /** A new match, or none any more. */
    reset() { calm(); clear(); coins.stop(); if (busy) { reels.forEach((r, i) => stop(i, [0, 2, 1][i])); busy = false; } this.toggle(false); },
  };
}
