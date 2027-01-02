// The screens, the controls, and what each device does with what the host tells it.
import { machine, party } from './slots.js?v=2701020431';
import { cost, GROUPS, group, seat, DRIVE_FAST, reach, PUSH, WORLD, resettle, WEAPONS, INSTANT, weapon, MAPS, MEDIUM, LARGE, SKIES, COLORS, color, PUFFY, PUFFY_GOLD, path, newMatch, decoy, unpack, MAX_PITCH, lowest, points, sandstorm } from './sim.js?v=2701020431';
import { note, pic, vitals, send as sendLog, on as logOn, setOn as setLog, BUILD } from './diag.js?v=2701020431';
import { keepAwake, awakeState } from './awake.js?v=2701020431';
import { freshen, newer, fetched, moveTo, settled, carry, carried } from './update.js?v=2701020431';
import { View } from './view.js?v=2701020431';
import { Host } from './host.js?v=2701020431';
import { isPrivate, roomName, opens, HostRoom, joinRoom, takeLink, openRooms, sweepLeft, signIn, signedIn, who, invite, hasKey, canOnline, device, VERSION } from './net.js?v=2701020431';
import { bells, enlist, people as crewOf, send as sendInvite, allow } from './invite.js?v=2701020431';
import { skinStart } from './skin.js?v=2701020431';
import { fill, inApp, ios, needsHome, addHome, keepInvite, keptInvite, tall } from './home.js?v=2701020431';
import { play as sound, wake, muted, setMuted, music, setMusic, theme, inMatch, tuneState } from './sound.js?v=2701020431';

const $ = id => document.getElementById(id), el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const SCREENS = ['home', 'menu', 'sign', 'online', 'list', 'lobby', 'hud', 'over', 'ask'], show = id => { for (const s of SCREENS) $(s).hidden = s !== id; $('arms').hidden = $('locked').hidden = $('alms').hidden = $('guests').hidden = $('bell').hidden = true; };
const keep = (k, v) => { try { localStorage[k] = v; } catch (e) {} }, had = k => { try { return localStorage[k]; } catch (e) { return undefined; } };
const view = new View($('sea')); let screenAt = performance.now();
let G = null;          // the match on this screen: { w, me, turn, ends, ... }
let room = null;       // where the players gather: { host, seats, map, lives, skill, net, link, engine, me }
const tell = m => { if (m.t !== 'aim') note('do', m); if (room.host) act(room.me, m); else room.link.send(m); };

// ---------------------------------------------------------------- menu and signing in
let back = '';         // the room this device dropped out of, if its match may still be going
const musicText = () => { for (const b of document.querySelectorAll('[data-music]')) b.textContent = music ? 'Music on' : 'Music off'; }; musicText(); for (const b of document.querySelectorAll('[data-music]')) b.onclick = () => { setMusic(!music); musicText(); };
$('mBack').onclick = () => { const code = back; online(); join(code); };
let joining = 0, menus = 0;
function menu(note = '') { menus++; joining++; $('mNote').textContent = note; $('mNote').hidden = !note; $('mBack').hidden = !back; inMatch(false); view.mode = 'spin'; view.focus = null; view.above = false; if (view.w && view.w.N > 161) { shownMap = 'coveday'; view.open(newMatch(7, 'cove', [])); }      /* a big map is a lot for the phone to hold behind a menu */ show('menu'); theme('menu'); ring(); freshen(() => !$('menu').hidden && $('report').hidden && !room); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('menu').hidden) freshen(() => !$('menu').hidden && $('report').hidden && !room); });
// ---- a report: the person's own words, a picture, and the log
let shotNow = '';
for (const b of document.querySelectorAll('[data-report]')) b.onclick = async () => { shotNow = ''; view.photo(480, d => { shotNow = d; }); $('rNote').textContent = ''; $('report').hidden = false; };
$('rBack').onclick = () => { $('report').hidden = true; };
$('rSend').onclick = async () => { const t = $('rText').value.trim(); if (!t) { $('rNote').textContent = 'Write a few words first.'; return; } const kept = logOn(); if (!kept) setLog(true); $('rSend').disabled = true; $('rNote').textContent = 'Sending'; note('report', t); pic('report', shotNow); const ok = await sendLog(); if (!kept && ok) setLog(false);      // only this report was meant to go
  $('rNote').textContent = ok ? 'Sent. Thank you!' : signedIn() ? 'Kept on this device. It is sent by itself when there is a connection.' : 'Kept on this device. It is sent once you sign in under Play.'; $('rText').value = ''; $('rSend').disabled = false; };
for (const t of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(t, wake, true);      // an iPhone allows sound when the finger lifts, not when it lands
for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => { if (!$('sign').hidden) keepInvite(null); menu(); };
/** A match without a room, a key or the internet. Only the tests start it: for the players a room with a computer player does the same. */
/** This map, or the first one if it is gone. */
const known = map => MAPS.some(m => m[0] === map) ? map : 'cove';
const solo = () => { leave(); room = { host: true, solo: true, map: known(had('cannonMap')), lives: 2, skill: 1, sky: 'any', seats: [{ id: 'p0', name: who() }, newBot([])], me: 'p0' }; lobby(); };
$('mPlay').onclick = () => { if (!canOnline) return menu('The game works on its own site, not in this preview.'); if (signedIn()) online(); else signUp(); };
/** Comes up by itself when it is needed: the first time, and when the key does not work any more (badKey). */
function signUp(name, key = '') { roomLook++; $('nameIn').value = name || (who() === 'You' ? '' : who()); $('keyIn').value = key; $('signNote').textContent = ''; show('sign'); }
const badKey = e => { if (e.status !== 401) return false; signUp(); $('signNote').textContent = 'The key does not work any more. Enter the new one.'; return true; };
$('signGo').onclick = async () => { $('signGo').disabled = true; $('signNote').textContent = 'Checking'; try { await signIn($('nameIn').value, $('keyIn').value); $('keyIn').value = ''; keepInvite(null); online(); ring(); } catch (e) { $('signNote').textContent = 'Could not sign in: ' + e.message + '.'; } $('signGo').disabled = false; };
let roomLook = 0;
/** What is going on, under both lists. */
const tellAll = t => { $('onNote').textContent = $('listNote').textContent = t; };
function online() {
  roomLook++; $('hello').textContent = 'Ahoy, ' + who(); tellAll(''); show('online');
  const code = new URLSearchParams(location.search).get('room'); if (code) { history.replaceState(null, '', location.pathname); join(code); }
}
$('oFind').onclick = () => { tellAll('Looking for rooms'); $('rooms').replaceChildren(); show('list'); lookForRooms(true); };
$('listBack').onclick = () => { joining++; busy(false); online(); };
/** The open rooms, looked up again every few seconds while the list is on the screen. */
async function lookForRooms(first) {
  const turn = ++roomLook;
  while (turn === roomLook && !$('list').hidden) {
    if (!document.hidden) try {
      const all = await openRooms(); if (turn !== roomLook) return;
      $('rooms').replaceChildren(...all.map(r => { const s = el('div', null, 'seat'), b = el('button', 'Join'); s.dataset.code = r.code; { const n = el('span', roomName(r.dir)); n.append(el('small', r.host)); s.append(n); } if (r.lock) { s.append($('lockPic').content.cloneNode(true)); b.setAttribute('aria-label', 'Join with a code'); s.onclick = () => askCode(r); } else b.onclick = () => join(r.code); s.append(b); return s; }));
      if (first || !all.length) tellAll(all.length ? '' : 'No rooms are open right now. New ones show up here by themselves.'); first = !all.length;
    } catch (e) { if (turn !== roomLook || badKey(e)) return; tellAll('Could not look for rooms: ' + e.message + '.'); first = true; } await new Promise(ok => setTimeout(ok, 5000));
  }
}
const busy = on => { for (const b of document.querySelectorAll('#online button:not([data-back]), #rooms button')) b.disabled = on; };
// ---- invites
/** Puts this device on the list of players; asks once a day, in the menu, whether notifications may come, for as long as nobody has said yes or no. */
function ring() { if (!canOnline || !signedIn()) return; enlist().catch(e => note('bell', e)); if (!bells() || Notification.permission !== 'default' || !$('knock').hidden || new URLSearchParams(location.search).get('room') || Date.now() - (+had('cannonBell') || 0) < 86400000) return; $('bNote').textContent = 'Allow notifications, so your friends can invite you to a match while the game is closed.'; $('bYes').hidden = false; $('bNo').textContent = 'Not now'; $('bell').hidden = false; }
$('bNo').onclick = () => { keep('cannonBell', Date.now()); $('bell').hidden = true; };
$('bYes').onclick = async () => { keep('cannonBell', Date.now()); let said; try { said = await allow(); } catch (e) { said = e.message; } note('bell', said); if (said === 'on') { $('bell').hidden = true; return; } $('bYes').hidden = true; $('bNo').textContent = 'OK'; $('bNote').textContent = said === 'denied' ? 'Notifications are blocked. You can allow them in the settings of your phone, under Cobra Cannon!' : said === 'default' ? 'Nothing was changed. The game asks again tomorrow.' : 'They are allowed, but this phone did not finish setting them up. The game tries again the next time you open it.'; };
/** Everyone with the game, to pick from. */
let crew = [], picked = new Set(), crewLook = 0;
function crewNow() { const r = room, here = new Set(r ? r.seats.filter(s => !s.bot).map(s => s.name.toLowerCase()) : []); $('crew').replaceChildren(...crew.filter(p => !here.has(p.name.toLowerCase())).map(p => { const b = el('button'), on = picked.has(p.slug); b.append(el('span', p.name), el('em', p.on ? on ? '✓' : '' : 'Notifications are off')); b.disabled = !p.on; b.setAttribute('aria-pressed', on); b.onclick = () => { if (on) picked.delete(p.slug); else picked.add(p.slug); crewNow(); }; return b; })); $('gGo').disabled = !picked.size; $('gGo').textContent = picked.size > 1 ? 'Invite ' + picked.size : 'Invite'; }
async function guests() { const look = ++crewLook; crew = []; picked = new Set(); $('gNote').textContent = 'Looking who has the game'; $('guests').hidden = false; crewNow(); try { const all = await crewOf(); if (look !== crewLook) return; crew = all; $('gNote').textContent = !all.length ? 'Nobody else is on the list yet. Someone shows up here once they have opened the newest version of the game.' : all.some(p => !p.on) ? 'Someone with notifications off gets asked to turn them on when they open the game.' : ''; crewNow(); if (!$('crew').children.length && all.length) $('gNote').textContent = 'Everyone on the list is here already.'; } catch (e) { if (look === crewLook) $('gNote').textContent = 'Could not look: ' + e.message + '.'; } }
$('gBack').onclick = () => { crewLook++; $('guests').hidden = true; };
$('gGo').onclick = async () => { const r = room, look = ++crewLook, names = crew.filter(p => picked.has(p.slug)).map(p => p.name); if (!r || !r.net || !names.length) return; $('gGo').disabled = true; $('gNote').textContent = 'Sending'; try { await sendInvite([...picked], r.code, roomName(r.net.dir)); note('invited', names.join()); if (room === r && look === crewLook) { $('guests').hidden = true; $('lNote').textContent = 'Invited ' + names.join(', ') + '. It takes a few seconds to reach them.'; } } catch (e) { if (look === crewLook) { $('gNote').textContent = 'Could not send it: ' + e.message + '.'; $('gGo').disabled = false; } } };
/** An invite reached this device while the game is open, or its notification was tapped. */
let knocked = null;
function knock(m, tapped) { if (!m || !/^(\d{4}|[A-Z]{4})$/.test(m.code) || Date.now() - m.at > 45 * 60000 || (room && room.code === m.code)) return; note('knock', m.code + (tapped ? ' tapped' : '')); knocked = String(m.code); if (!signedIn()) return; if (tapped && !room) return accept(); $('nTitle').textContent = String(m.from || 'A friend').slice(0, 9) + ' invites you'; $('nNote').textContent = 'To ' + String(m.room || 'a room').slice(0, 40) + '.' + (room ? ' You leave this ' + (G ? 'match' : 'room') + ' if you join.' : ''); $('knock').hidden = false; sound.coin(); }
const accept = () => { $('knock').hidden = true; if (room) leave(); back = ''; online(); join(knocked); };
$('nNo').onclick = () => { $('knock').hidden = true; }; $('nYes').onclick = accept;
if (navigator.serviceWorker) navigator.serviceWorker.onmessage = ev => { if (ev.data && ev.data.invite) knock(ev.data.invite, ev.data.tapped === true); };

let asked = null;
function askCode(r) { asked = r; $('kTitle').textContent = roomName(r.dir); $('kNote').textContent = ''; $('codeIn').value = ''; $('locked').hidden = false; $('codeIn').focus(); }
$('kBack').onclick = () => { $('locked').hidden = true; };
$('kGo').onclick = () => { const code = $('codeIn').value.trim(); if (!isPrivate(code)) $('kNote').textContent = 'The code is four digits.'; else if (!opens(asked, code)) { $('kNote').textContent = 'That is not the code of this room.'; $('codeIn').value = ''; $('codeIn').focus(); } else { $('locked').hidden = true; join(code); } };
$('codeIn').oninput = () => { if ($('codeIn').value.trim().length === 4) $('kGo').click(); }; $('codeIn').onkeydown = ev => { if (ev.key === 'Enter') $('kGo').click(); };

// ---------------------------------------------------------------- the room
const MOST = 4, NAMES = 'Barnacle Cutlass Squid Kraken Saltbeard Bilge Scurvy Grog Plunder Driftwood Gunpowder Doubloon Pegleg Hook Anchor Rusty Parrot Flint Galleon Seadog Scallywag Gangplank Riptide Crabby Powder Mutiny Keelhaul Seagull Stormy Brine Sharkbait Tarpot Patches Lockjaw Marlin Jolly Bosun Cinder Crowsnest Shipwreck'.split(' ');
/** A new bot: a name nobody here has, and as good as the one before it. */
const LEVELS = [[0, 'Easy'], [1, 'Medium'], [2, 'Hard']], newBot = seats => { const free = NAMES.filter(n => !seats.some(s => s.name === n)), last = seats.filter(s => s.bot).at(-1); return { id: ['p1', 'p2', 'p3'].find(id => !seats.some(s => s.id === id)), name: free[Math.random() * free.length | 0], bot: true, skill: last ? last.skill ?? 1 : 1 }; };
$('oHost').onclick = async () => {
  leave(); busy(true); tellAll('Opening a room');
  const r = { host: true, map: known(had('cannonMap')), lives: 2, skill: 1, sky: 'any', blind: true, free: false, seats: [{ id: 'p0', name: who(), dev: device() }], me: 'p0' };
  r.net = hostNet(r);
  try { r.code = await r.net.open($('oLock').checked); room = r; lobby(); } catch (e) { note('noroom', e); if (!badKey(e)) tellAll('Could not open a room: ' + e.message + '.'); } busy(false);
};
const hostNet = r => new HostRoom({ join() {}, message: (m, l) => fromGuest(r, m, l), leave: l => guestGone(r, l), trouble: t => { note('trouble', t); if (room === r) $('lNote').textContent = 'Trouble reaching the library: ' + t + '.'; } });
function fromGuest(r, m, link) {
  if (r !== room) return;
  if (m.t === 'hi') {
    if (link.seat) return; if (m.v !== VERSION) return link.send({ t: 'no', why: 'One of you has an older version. Close the game on both devices and open it again.' });
    const dev = String(m.dev || '').slice(0, 20); let s = r.seats.find(s => s.dev === dev && s.id !== 'p0');      // also before this phone has noticed that the old link is dead
    if (!s) {
      if (isPrivate(r.code) && String(m.code) !== r.code) return link.send({ t: 'no', why: 'This room is private. Ask the host for the code.' });
      if (r.engine && !r.engine.over) return link.send({ t: 'no', why: 'That match has already started.' });
      if (r.seats.length >= MOST) { const i = r.seats.findIndex(s => s.bot); if (i < 0) return link.send({ t: 'no', why: 'The room is full.' }); r.seats.splice(i, 1); }
      let name = String(m.name || 'Guest').trim().slice(0, 9) || 'Guest'; for (let n = 2; r.seats.some(s => s.name === name); n++) name = String(m.name).slice(0, 8) + n;
      const id = ['p1', 'p2', 'p3'].find(id => !r.seats.some(s => s.id === id)); s = { id, name, dev }; r.seats.push(s); r.seats.sort((a, b) => a.id < b.id ? -1 : 1);
    }
    const was = s.link; s.away = false; s.link = link; link.seat = s; if (was && was !== link) was.close(); link.send({ t: 'you', id: s.id, code: r.code }); sound.puff();
    if (r.engine && !r.engine.over) { r.engine.back(s.id); for (const x of r.engine.again()) link.send(x); } seatsNow();
  } else if (m.t === 'ready') link.ready = String(m.build); else if (link.seat) act(link.seat.id, m);
}
function guestGone(r, link) { const s = link.seat; if (moving || r !== room || !s || s.link !== link) return; s.link = null; if (r.engine && !r.engine.over) { s.away = true; r.engine.gone(s.id); feed(s.name + ' lost the connection'); } else r.seats.splice(r.seats.indexOf(s), 1); seatsNow(); }
/** What a player does reaches the engine of the match, on the host's device only. */
function act(id, m) { const e = room.engine; if (!e) return; if (m.t === 'aim') e.aim(id, m); else if (m.t === 'fire') e.shoot(id, m); else if (m.t === 'beam') e.beam(id, m); else if (m.t === 'drive') e.drive(id, m); else if (m.t === 'bet') e.bet(id, m); else if (m.t === 'deal') e.deal(id); else if (m.t === 'give') e.give(id, m); else if (m.t === 'nap') e.nap(id, m.on === true); }
/** Home, or another app for a moment: the others are told, so nobody hangs up and the match waits. */
document.addEventListener('visibilitychange', () => { const r = room, m = { t: 'nap', on: document.hidden }; if (!r || moving) return; if (r.host) { if (r.net) r.net.send(m); act('p0', m); } else if (r.link) r.link.send(m); });
const plain = r => ({ t: 'room', seats: r.seats.map(({ id, name, bot, away, team }) => ({ id, name, bot, away, team })), map: r.map, lives: r.lives, skill: r.skill, sky: r.sky, teams: r.teams, free: r.free, code: r.code, title: r.net ? roomName(r.net.dir) : '' });
function seatsNow() { if (room.net) room.net.send(plain(room)); if (!$('lobby').hidden) lobby(); if (G) people(); }
async function join(code) {
  leave(); busy(true); const turn = ++joining, r = { seats: [], me: null }, say = t => { if (turn === joining) tellAll(t); };
  try { r.link = await joinRoom(code, { message: m => fromHost(r, m), close: () => lost(r) }, say); if (turn !== joining) { r.link.close(); return false; } room = r; r.link.send({ t: 'hi', name: who(), dev: device(), v: VERSION, code: code.trim() }); back = ''; say('Waiting for the host'); } catch (e) { note('nojoin', e); if (turn !== joining || !badKey(e)) say('Could not join: ' + e.message + '.'); }
  if (turn === joining) { busy(false); if (room !== r && !$('list').hidden) lookForRooms(false); } return room === r;
}
/** After a break in the connection, such as a phone call or another app for a moment: back into the same room without a tap. The button in the menu stays for when that does not work. */
async function getBack(code, why, nap = false) {
  back = code; online(); const from = menus, gone = () => menus !== from || !!room; tellAll('Getting you back in');
  for (let n = 0; n < (nap ? 12 : 4); n++) {
    while (document.hidden) await new Promise(ok => setTimeout(ok, 300)); if (gone()) return; if (await join(code)) return; if (gone()) return;
    if (n > 1 && /no open room/.test($('onNote').textContent)) { back = ''; return menu('The host closed the room.'); } await new Promise(ok => setTimeout(ok, 2000)); if (gone()) return;
  }
  menu(why);
}
function lost(r, why = 'The connection was lost. If the match is still going, you can rejoin it.', going = true) { if (moving || room !== r) return; if (r.soon) return guestMoves(r); note('lost', why); const again = going && r.me && r.code; if (again && G) mine = { ...own(), seed: G.w.seed }; leave(); back = ''; if (again) getBack(r.code, why, r.nap); else menu(why); }
function fromHost(r, m) { if (r !== room) { if (!room) room = r; else return; } if (m.t === 'no') return lost(r, String(m.why), false); if (m.t === 'bye') return lost(r, 'The host closed the room.', false); if (m.t === 'you') { r.me = m.id; r.code = m.code; } else if (m.t === 'soon') fetched(String(m.build)).then(ok => { if (ok && r.link) r.link.send({ t: 'ready', build: m.build }); }); else if (m.t === 'update') { r.soon = String(m.build); fetched(r.soon); setTimeout(() => guestMoves(r), 9000); } else if (m.t === 'now') guestMoves(r); else if (m.t === 'nap') { r.nap = m.on === true; } else if (m.t === 'lobby') { G = null; queue = []; lobby(); } else if (m.t === 'room') { Object.assign(r, { seats: m.seats, map: m.map, lives: m.lives, skill: m.skill, sky: m.sky, teams: m.teams, free: m.free, title: m.title }); if (G && !$('hud').hidden) people(); else if ($('over').hidden) lobby(); } else hear(m); }
function leave() { roomLook++; const r = room; room = null; G = null; queue = []; if (!r) return; if (r.engine) r.engine.stop(); if (r.net) r.net.close(); if (r.link) r.link.close(); }
function picks(id, list, now, set) { $(id).replaceChildren(...list.map(([v, name]) => { const b = el('button', name); b.dataset.v = v; b.setAttribute('aria-pressed', v === now); b.disabled = !room.host; b.onclick = () => { set(v); seatsNow(); lobby(); }; return b; })); }
let shownMap = '';
/** The eye in the room: hides everything but itself, so the island can be seen. For the host and for guests, each on their own screen. */
const peek = on => { $('lobby').classList.toggle('peek', on); $('eye').setAttribute('aria-pressed', on); $('eye').setAttribute('aria-label', on ? 'Show the room again' : 'Hide this and look at the island'); };
$('eye').onclick = () => peek(!$('lobby').classList.contains('peek'));
/** The maps, by size: three buttons that each open a list below them. Closed to begin with; the one the chosen map is in shows its name. */
let size = '';
const SIZES = [['small', 'Small', ([id]) => !MEDIUM[id] && !LARGE[id]], ['medium', 'Medium', ([id]) => MEDIUM[id]], ['large', 'Large', ([id]) => LARGE[id]]];
function sizes(r) {
  $('oSizes').replaceChildren(...SIZES.map(([id, name, fits]) => { const maps = MAPS.filter(fits), on = maps.find(([m]) => m === r.map), b = el('button'); b.append(el('span', name + (maps.length ? size === id ? ' ▴' : ' ▾' : '')), el('small', on ? on[1] : maps.length ? maps.length + (maps.length > 1 ? ' maps' : ' map') : 'None yet')); b.setAttribute('aria-pressed', !!on); b.setAttribute('aria-expanded', size === id); b.setAttribute('aria-controls', 'oMap'); b.disabled = !maps.length; b.onclick = () => { size = size === id ? '' : id; sizes(r); }; return b; }));
  const now = SIZES.find(([id]) => id === size); $('oMap').hidden = !now; if (now) picks('oMap', MAPS.filter(now[2]), r.map, v => { r.map = v; keep('cannonMap', v); size = ''; });
}
$('lobby').addEventListener('pointerdown', e => { if (size && room && !e.target.closest('#mapBox')) { size = ''; sizes(room); } });
/** Looking at the map in the room: a finger turns it, each on their own screen. Let go, and it goes round by itself again. */
{ const l = $('lobby'); let id = null, x = 0, y = 0; const off = ev => { if (ev.pointerId === id) { id = null; view.hand = false; } };
  l.addEventListener('pointerdown', ev => { if (id != null || !/peek|guest/.test(l.className) || ev.target.closest('button,#mapBox,input')) return; id = ev.pointerId; x = ev.clientX; y = ev.clientY; view.hand = true; try { l.setPointerCapture(id); } catch (e) {} });
  l.addEventListener('pointermove', ev => { if (ev.pointerId !== id) return; view.turned -= (ev.clientX - x) * 0.007; view.lift = Math.max(0.35, Math.min(2.2, view.lift + (ev.clientY - y) * 0.006)); x = ev.clientX; y = ev.clientY; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) l.addEventListener(t, off); }
/** With three or four, the host can put each on the red or the blue side. Whoever is new goes to the smaller one. */
/** Lives without end: in Creative Mode, which begins with them (r.endless undefined), or picked alone in the room. */
const mayEndless = r => !!r.free || r.seats.length === 1, endless = r => mayEndless(r) && (r.endless ?? !!r.free);
const sided = r => r.teams && r.seats.length > 2, fair = r => !sided(r) || new Set(r.seats.map(s => s.team)).size > 1;
function lobby() {
  const r = room; if (r.host) for (const s of r.seats) if (s.team == null) s.team = r.seats.filter(q => q.team === 0).length <= r.seats.filter(q => q.team === 1).length ? 0 : 1; if ($('lobby').hidden) { peek(false); size = ''; } show('lobby'); $('lobby').classList.toggle('guest', !r.host); $('wait').hidden = r.host; theme(r.map); $('lTitle').textContent = r.solo ? 'You against a bot' : r.host ? roomName(r.net.dir) : r.title || 'Waiting for the host'; $('wFree').hidden = !r.free; $('codeBox').hidden = !isPrivate(r.code); $('code').textContent = r.code || '';
  const seats = r.seats.map((s, i) => { const d = el('div', null, 'seat'), dot = el('i'); dot.style.background = COLORS[sided(r) ? s.team : i]; d.append(dot, el('span', s.name + (s.id === r.me && s.name !== 'You' ? ' (you)' : ''))); if (r.host && sided(r)) { const t = el('button', s.team ? 'Blue' : 'Red', 'side' + (s.team ? ' blue' : '')); t.setAttribute('aria-label', s.name + ' is on the ' + t.textContent.toLowerCase() + ' team. Change it'); t.onclick = () => { s.team = s.team ? 0 : 1; seatsNow(); lobby(); }; d.append(t); } if (r.host && s.bot) { const k = el('div', null, 'pick level'); k.setAttribute('role', 'group'); k.setAttribute('aria-label', 'How good ' + s.name + ' is'); k.append(...LEVELS.map(([v, name]) => { const b = el('button', name); b.setAttribute('aria-pressed', (s.skill ?? 1) === v); b.onclick = () => { s.skill = v; seatsNow(); lobby(); }; return b; })); d.append(k); } if (r.host && s.bot) { const x = el('button', '×'); x.setAttribute('aria-label', 'Remove ' + s.name); x.onclick = () => { r.seats.splice(r.seats.indexOf(s), 1); seatsNow(); lobby(); }; d.append(x); } return d; });
  if (r.host && r.seats.length < MOST) { const d = el('div', null, 'seat add'), b = el('button', 'Add bot'); b.onclick = () => { r.seats.push(newBot(r.seats)); r.seats.sort((a, b) => a.id < b.id ? -1 : 1); seatsNow(); lobby(); }; d.append(b); if (r.net) { const g = el('button', 'Invite'); g.onclick = guests; d.append(g); } seats.push(d); }
  $('seats').replaceChildren(...seats); sizes(r); picks('oSky', [['any', 'Any'], ...SKIES], r.sky, v => r.sky = v); $('skyBox').hidden = r.map === 'glitch' || r.map === 'twister'; picks('oBlind', [[true, 'On'], [false, 'Off']], r.blind !== false, v => r.blind = v); $('teamBox').hidden = r.seats.length < 3; picks('oTeams', [[false, 'Free for all'], [true, 'Teams']], !!r.teams, v => r.teams = v); picks('oFree', [[false, 'Normal'], [true, 'Creative']], !!r.free, v => { r.free = v; r.endless = undefined; }); picks('oLives', [[1, '1'], [2, '2'], [3, '3'], ...(mayEndless(r) ? [[0, '∞']] : [])], endless(r) ? 0 : r.lives, v => { r.endless = !v; if (v) r.lives = v; });
  $('lStart').hidden = !r.host; $('lStart').disabled = !fair(r); $('lNote').textContent = r.host ? r.seats.length < 2 ? (isPrivate(r.code) ? 'Give the code to your friends, add a bot,' : 'Your friends see this room in their list. Add a bot,') + ' or start alone, with no time limit.' : !fair(r) ? 'Everyone is on the same team. Tap a team to change it.' : sided(r) ? 'Tap a team to change it.' : r.free ? 'Creative Mode: everything is free.' : '' : 'The match starts when the host presses Start.';
  const glitch = r.map === 'glitch'; if (glitch && r.host) r.seed ??= dice(); $('reroll').hidden = !glitch || !r.host;
  const sky = !glitch && r.sky && r.sky !== 'any' ? r.sky : 'day', shows = r.map + sky + (glitch ? r.seed : ''); if (shownMap !== shows) { shownMap = shows; view.open(glitch && !r.host ? decoy() : newMatch(glitch ? r.seed : 7, r.map, [], { sky })); } view.mode = 'spin'; view.focus = null;
}
$('wLeave').onclick = $('lLeave').onclick = () => { leave(); menu(); };
/** The Glitch: the island the host sees is the one that will be played, until they roll another (or a match has begun on it). */
const dice = () => Math.random() * 4294967296 >>> 0;
$('reroll').onclick = () => { if (!room || !room.host) return; room.seed = dice(); lobby(); };
$('lStart').onclick = start;
function start() { const r = room; if (r.engine) r.engine.stop(); r.seats = r.seats.filter(s => !s.away); r.engine = new Host(r.seats.map(({ id, name, bot, skill, team }) => ({ id, name, bot: !!bot, skill, team })), { ...r, endless: endless(r), seed: r.map === 'glitch' ? r.seed : null }, m => { if (r.net) r.net.send(m); hear(m); }); r.seed = null; r.engine.hold = hold; r.engine.start(); }

// ---------------------------------------------------------------- a new version in the middle of a match
let moving = false, fresh = '', mine = null;
let freshAt = 0;
/** The host's device looks for a new version and has everyone fetch it first. */
async function prepare(build) { if (!build || !await fetched(build)) return; if (fresh !== build) { fresh = build; freshAt = Date.now(); } if (room && room.net) room.net.send({ t: 'soon', build }); }
setInterval(async () => { if (G && room && room.host && !moving && !document.hidden) prepare(fresh || await newer()); }, 20000);
const own = () => ({ power: G.power, last: G.last, aimed: G.aimed, arm: G.arm, flag: view.flagged, cam: [view.eye.toArray(), view.look.toArray()] });
/** What is still flying on this screen may land first. */
const idle = async () => { for (const from = Date.now(); G && (view.run || queue.length) && Date.now() - from < 5000; ) await new Promise(ok => setTimeout(ok, 60)); };
async function carryOn(build, o, hand) { moving = true; await idle(); carry({ ...o, my: G && own() }); moveTo(build, hand()); }
/** A guest changes over once the host has (the host says "now"), so it finds the match waiting and its picture never goes away. */
function guestMoves(r) { if (moving || room !== r || !r.soon) return; carryOn(r.soon, { join: r.code }, () => ({ link: r.link && r.link.hand() })); }
/** All of a match that its host needs to go on with it. */
const all = r => { const { solo, map, lives, skill, sky, blind, teams, free, endless, quick, code } = r; return { room: { solo, map, lives, skill, sky, blind, teams, free, endless, quick, code, seats: r.seats.map(({ id, name, bot, dev, skill, team }) => ({ id, name, bot, dev, skill, team })) }, engine: r.engine.save(), world: WORLD, net: r.net && r.net.leaveOpen() }; };
// After a long time in the background a phone may not draw the game any more, though it still runs: the picture stands still and the phone
// calls the page unresponsive. So on the menu a long time away starts the page afresh, and anywhere else it does if no picture comes.
let drawnAt = performance.now(), hiddenAt = 0, shownAt = 0, tickAt = 0;
const AWAY = 180000, DEAD = 5000;
function afresh(why) {
  if (moving) return; try { if (Date.now() - (+sessionStorage.cannonAfresh || 0) < 60000) return; sessionStorage.cannonAfresh = Date.now(); } catch (e) { return; }
  note('afresh', why); const r = room; try { if (r && r.host && r.engine && !r.engine.over) { carry({ ...all(r), my: G && own() }); moving = true; } else if (r && !r.host && r.code) carry({ join: r.code }); } catch (e) { note('error', e); } location.reload();
}
document.addEventListener('visibilitychange', () => { const now = Date.now(); if (document.hidden) { hiddenAt = now; shownAt = 0; return; } if (hiddenAt && now - hiddenAt > AWAY && !room && !$('menu').hidden) return afresh('back after ' + Math.round((now - hiddenAt) / 1000) + ' s'); shownAt = tickAt = performance.now(); drawnAt = shownAt; });
setInterval(() => { const now = performance.now(), busy = now - tickAt > 2500; tickAt = now; if (!shownAt || document.hidden) return; if (busy) { drawnAt = Math.max(drawnAt, now - 1000); return; } if (now - drawnAt > DEAD) afresh('no picture for ' + Math.round(now - drawnAt) + ' ms'); else if (now - shownAt > 60000) shownAt = 0; }, 1000);
/** Asked by the match before every turn, on the host's device. true: the match is saved and the new version is about to take over. */
function hold() {
  if (!fresh || moving) return false; const r = room, build = fresh; if (r.net && Date.now() - freshAt < 90000 && r.seats.some(s => s.link && !s.away && s.link.ready !== build)) return false; fresh = '';      // not before everyone has it, but not for ever
  try { const o = all(r); if (r.net) r.net.send({ t: 'update', build }); const links = r.net ? r.net.hands() : []; carryOn(build, o, () => ({ links })); return true; }
  catch (e) { moving = false; note('error', e); return false; }
}
/** After the loading: back to where it was. */
async function takeUp(c) {
  const hand = (window.LIVE && LIVE.hand) || {}; note('update', 'taking the match up again'); mine = c.my;
  if (c.engine) {
    const r = room = { ...c.room, map: known(c.room.map), host: true, me: 'p0' }; for (const s of r.seats) if (!s.bot && s.id !== 'p0') s.away = true; if (c.net) { r.net = hostNet(r); r.net.reopen(c.net); }
    const other = c.world != null && c.world !== WORLD; if (other) c.engine.d = resettle(c.engine.d);      // the new version builds this map in another way
    r.engine = new Host(r.seats.map(({ id, name, bot, skill, team }) => ({ id, name, bot: !!bot, skill, team })), r, m => { if (r.net) r.net.send(m); hear(m); }, c.engine); r.engine.hold = hold; for (const s of r.seats) if (s.away) r.engine.away.add(s.id);
    hear({ t: 'start', d: r.engine.save().d }); feed(other ? 'The update changed this map. Everyone has a safe spot' : 'New version, the match goes on'); if (r.net) r.net.adopt(hand.links || []); r.engine.resume();
  } else {
    const r = { seats: [], me: null, code: c.join }; r.link = takeLink(hand.link, { message: m => fromHost(r, m), close: () => lost(r) }); if (r.link) { room = r; r.link.send({ t: 'hi', name: who(), dev: device(), v: VERSION, code: c.join }); await new Promise(ok => setTimeout(ok, 8000)); if (room !== r || G) return; leave(); }
    settled(); getBack(c.join, 'The game was updated, but this device could not get back in. Tap Rejoin your match.');
  }
}

// ---------------------------------------------------------------- the match on this screen
let queue = [];
keepAwake(() => !!room);      // in the lobby, in a match, and while the others play
/** Things happen on the screen one after the other, so what comes while a shot is still being shown waits for it. */
function hear(m) { if (m.t !== 'aim' && (m.t !== 'drove' || m.first || m.broke) && (m.t !== 'beam' || m.off)) note('game', m.t === 'start' ? { t: 'start', seed: m.d.seed, map: m.d.map, sky: m.d.sky, players: m.d.players, edits: (m.d.edits || []).length } : m); if (m.t === 'start') { queue = []; return begin(m); } if (!G) return; if (m.t === 'slot') return luck(m); if (m.t === 'deal') return deals(m); if (m.t === 'gave') return gave(m); queue.push(m); next(); }
const gild = (p, by) => { p.gold += by; for (const q of [G.shown, ...queue]) { if (!q || !by) continue; if (q.t === 'turn' && q.p === p.id) q.gold += by; if (q.t === 'shot') q.now.players.find(x => x.id === p.id).gold += by; } };
const myself = () => G && G.w.players.find(p => p.id === room.me), news = (text, kind) => { const d = el('div', text, kind); $('news').append(d); setTimeout(() => d.remove(), 5000); }, coinsOf = n => n + (n === 1 ? ' coin' : ' coins');
/** Someone who is out spins with the devil. Only their own screen shows the reels; everyone hears of it if it works (risen). */
function deals(m) { const p = G.w.players.find(p => p.id === m.p); p.soul = true; if (m.p === room.me) slots.fate(m); }
/** Gold from someone who is out. */
function gave(m) { const [p, q] = [m.p, m.to].map(id => G.w.players.find(p => p.id === id)); gild(p, -m.n); gild(q, m.n); news(p.name + ' gave ' + (m.to === room.me ? 'you' : q.name) + ' ' + coinsOf(m.n) + ' from the grave', 'gift'); if (m.to === room.me) slots.treat(m.n); people(); }
/** More than 2000 coins in a single spin, also if that is just what was bet: everyone hears of it. */
const jackpot = (name, m) => m.r[0] === PUFFY ? party(name + ' won The Golden Puffy gambling and got an additional ' + PUFFY_GOLD.toLocaleString('en') + ' coins!') : news(name + ' won ' + coinsOf(m.win) + ' gambling!', 'gift');
/** The slot machine paid or took. It does not wait for the shot that is being shown, so what is still to come gets it added too: those numbers were written down before. */
function luck(m) {
  const p = G.w.players.find(p => p.id === m.p); gild(p, m.r ? m.win - m.bet + (m.gift || 0) : 0);
  const big = m.win > 2000 && m.win >= m.bet, g = G; if (big && m.p !== room.me) setTimeout(() => { if (G === g) jackpot(p.name, m); }, 2800);      // once the reels of whoever won have stopped
  if (big && m.p === room.me && m.r[0] === PUFFY) setTimeout(() => { if (G === g) jackpot(p.name, m); }, 2950);
  if (m.p !== room.me && m.r && m.win) { const h = G.hold ||= {}; h[p.id] = (h[p.id] || 0) + m.win; setTimeout(() => { h[p.id] -= m.win; if (G === g) people(); }, 2800); }
  if (m.p === room.me) { G.unseen = (m.win || 0) + (m.gift || 0); slots.result(m); } else if (!big && m.r && m.win >= m.bet * 8) feed(p.name + ' wins ' + m.win + ' gold at the slots!'); people();
}
const slots = machine({ gold: () => { const p = G && G.w.players.find(p => p.id === room.me); return p ? Math.max(0, p.gold - (G.unseen || 0)) : 0; }, bet: n => tell({ t: 'bet', n }), deal: () => tell({ t: 'deal' }), dealt: () => {}, shown: (m, seen) => { if (!G) return; G.unseen = 0; people(); const me = G.w.players.find(p => p.id === room.me); if (me && cost(G.w, weapon(G.arm)) > me.gold) { G.arm = 'ball'; controls(); } if (m && m.win > 2000 && m.win >= m.bet) { if (m.r[0] !== PUFFY) jackpot('You', m); } else if (m && !seen) feed('Slots: ' + (m.win ? '+' + m.win : '-' + m.bet) + ' gold'); } });
/** The devil's button: there for whoever is out and has not had their spin. It fades away once the machine is down again. */
let fading = 0; function devil(on) { const b = $('devil'), busy = slots.hell && (slots.open || slots.busy); if (on || busy) { clearTimeout(fading); fading = 0; if (b.hidden || b.classList.contains('gone')) { b.hidden = false; b.classList.remove('gone'); } } else if (!b.hidden && !fading) { void b.offsetWidth; b.classList.add('gone'); fading = setTimeout(() => { b.hidden = true; fading = 0; }, 700); } }
$('devil').onclick = () => { slots.toggle(!slots.open, true); note('devil', slots.open ? 'open' : 'closed'); };
// Out of the match, but not out of gold: some of it for someone who still plays.
let heir = '', alms = 0; const almsSet = n => { const me = myself(), most = me ? Math.max(0, me.gold - (G.unseen || 0)) : 0; alms = Math.max(Math.min(1, most), Math.min(most, Math.round(n))); $('almsBar').max = Math.max(1, most); $('almsBar').value = alms; $('almsGo').textContent = 'Give ' + coinsOf(alms); $('almsGo').disabled = !alms || !heir; };
function heirs() { if ($('alms').hidden) return; const me = myself(), up = G ? G.w.players.filter(p => p.lives > 0) : []; if (!me || me.lives > 0 || !up.length) { $('alms').hidden = true; return; } if (!up.some(p => p.id === heir)) heir = up.length === 1 ? up[0].id : (up.find(p => p.team === me.team) || { id: '' }).id; $('heirs').replaceChildren(...up.map(p => { const b = el('button'), i = el('i'); i.style.background = color(p, G.w.players); b.append(i, el('span', p.name), el('em', coinsOf(p.gold))); b.setAttribute('aria-pressed', p.id === heir); b.onclick = () => { heir = p.id; heirs(); }; return b; })); almsSet(alms); }
$('give').onclick = () => { heir = ''; $('alms').hidden = false; const me = myself(); alms = me ? Math.max(1, Math.round(me.gold / 20) * 10) : 0; heirs(); }; $('almsNo').onclick = () => { $('alms').hidden = true; }; $('alms').onclick = ev => { if (ev.target === $('alms')) $('alms').hidden = true; };
$('almsBar').oninput = () => almsSet(+$('almsBar').value); $('almsLess').onclick = () => almsSet(alms - 10); $('almsMore').onclick = () => almsSet(alms + 10); $('almsAll').onclick = () => almsSet(1e9); $('almsGo').onclick = () => { if (!alms || !heir) return; tell({ t: 'give', to: heir, n: alms }); $('alms').hidden = true; };
$('gamble').onclick = () => { slots.toggle(); note('slots', slots.open ? 'open' : 'closed'); };
function next() {
  while (queue.length && G) {
    if (view.run) { if (queue.filter(m => m.t === 'shot').length > 1) view.run.t = 1e6; return; }      // this screen was away for a while: catch up
    const m = queue.shift(), p = m.p && G.w.players.find(p => p.id === m.p);
    if (m.t === 'aim') { if (!(m.p === room.me && G.turn === room.me)) { view.aim(m.p, m.yaw, m.pitch); G.theirs = { q: m.q, w: m.w, s: m.s === true }; G.near = m.z || 1; view.above = G.high = !!m.v; /* the island from above and the zoom too */ } }
    else if (m.t === 'turn') {
      G.paused = false; G.call = 0; G.high = false; G.near = 1; G.turn = m.p; G.fare = { n: 0, paid: 0 }; park(); G.ends = m.free ? Infinity : Date.now() + m.left; G.w.wind = m.wind; G.env = m.env; if (m.calm != null) G.w.calm = m.calm; G.w.blizzard = m.blizzard || false; if (m.front) G.w.front = m.front; if (m.boil) G.w.boil = m.boil; if (G.w.props) { G.w.roll(1); G.w.drive(m.tanks); } if (G.w.twist) G.w.twist.off = !!m.still;      /* what the host says counts, so no screen keeps either a turn too long */ p.gold = m.gold; if (m.spawn) { Object.assign(p, { hp: 100 }); delete p.down; const e = m.spawn.e; if (e && !G.w.edits.some(q => q.k === 'level' && q.x === e.x && q.z === e.z && q.d === e.d)) { G.w.edit(e); view.ground(e); } view.arrive(p, m.spawn); } G.state = m.p === room.me ? 'aim' : 'wait'; view.mode = 'aim'; view.focus = m.p; view.above = false; view.seen = null; G.theirs = null; sentAs = '';
      if (G.state === 'aim') { const c = view.cannons.get(room.me); G.yaw = c.yaw; G.pitch = c.pitch; turnBy(0, 0); if (cost(G.w, weapon(G.arm)) > p.gold) G.arm = 'ball'; sound.turn(); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} if (!slots.open) banner('Your turn'); } else banner(p.name + '\'s turn'); people(); controls();
    } else if (m.t === 'shot') {
      park(); G.state = 'show'; G.by = m.o.by; G.shown = m; G.turn = null;
      if (m.o.tanks && G.w.props) { G.w.ways.clear(); for (const [i, x, z, a] of m.o.tanks) Object.assign(G.w.props[i], { x, z, a }); }      // where the host had them when it was fired
      if (m.o.env) {      // the turn of the sea, of the blizzard, of the twister, of the bombers or of the volcano
        G.env = 0; controls(); people(); view.above = false; const t = m.o.ev.find(e => e.k === 'tide'), z = m.o.ev.find(e => e.k === 'blizzard'), y = m.o.ev.find(e => e.k === 'twister'); banner(m.o.env === 'erupt' ? 'The volcano erupts!' : m.o.env === 'raid' ? 'Bombers overhead!' : y ? y.on ? 'The twister is back!' : 'The twister dies down' : z ? (z.on ? z.on === 'sand' : sandstorm(G.w)) ? z.on ? 'A sandstorm blows in!' : 'The sandstorm clears' : z.on ? 'A blizzard blows in!' : 'The blizzard clears' : 'The tide rises');
        view.show(m.o, told, m.quick); view.run.done = () => { if (!G) return; G.shown = null; settle(m.now); note('sum', sum()); next(); }; continue;
      }
      const by = G.w.players.find(p => p.id === m.o.by), c = view.cannons.get(by.id); view.aim(by.id, m.yaw, m.pitch); c.yaw = m.yaw; c.pitch = m.pitch; by.gold -= cost(G.w, weapon(m.o.w)); people(); controls(); if (m.o.w !== 'ball') feed(by.name + (by.name === 'You' ? ' use ' : ' uses ') + weapon(m.o.w).name);
      view.above = false; if (by.id === room.me) { const b = m.o.ev.find(e => e.k === 'ball'); if (b) { const q = b.pts, n = q.length; view.flag({ x: q[n - 3], y: q[n - 2], z: q[n - 1] }); } } view.show(m.o, told, m.quick); view.photo(180, d => pic('shot ' + m.o.w, d), 1); view.run.done = () => { if (!G) return; G.shown = null; settle(m.now); note('sum', sum()); next(); };
    } else if (m.t === 'drove') {
      if (m.tanks && G.w.props) { G.w.ways.clear(); for (const [i, x, z, a] of m.tanks) Object.assign(G.w.props[i], { x, z, a }); } const went = p.x !== m.x || p.z !== m.z; Object.assign(p, { x: m.x, y: m.y, z: m.z }); if (went) { view.drove(p); sound.roll(); } { const paid = p.gold - m.gold; if (paid) { p.gold = m.gold; people(); } if (p.id === room.me && G.fare && paid > 0) G.fare.paid += paid; } if (m.first) feed(p.name + (p.name === 'You' ? ' drive' : ' drives')); if (m.lit) told({ k: 'lit' }, (p.fire = m.lit, p));
      if (p.id === room.me && G.fare) { G.fare.n = m.n; if (m.stop) wheels.stuck = performance.now(); if (went) { G.last = G.aimed = null; view.flag(null); } if (G.state === 'aim') { turnBy(0, 0); if (m.broke && wheels.on) { halt(); banner('Out of gold'); } else $('again').disabled = !still(); } }
    } else if (m.t === 'burn') { G.turn = null; if (G.state === 'aim') G.state = 'wait'; view.burn(m.o, told); settle(m.now); controls();
    } else if (m.t === 'beam') {      // the Terrain Laser: a step of it, or its end
      if (m.off) { G.lit = 0; view.burn(m.o, told); settle(m.now); view.shots.dark(); G.turn = null; if (G.state === 'aim') G.state = 'wait'; note('sum', sum()); controls(); people(); continue; }
      const first = !lit(); if (first) { feed(p.name + (p.name === 'You' ? ' fire up the laser' : ' fires up the laser')); G.steps = 0; } G.lit = Date.now(); G.w.ways.clear(); if (m.o.tanks && G.w.props) for (const [i, x, z, a] of m.o.tanks) Object.assign(G.w.props[i], { x, z, a }); view.burn(m.o, told);
      if (first || G.steps++ % 4 === 3 || m.o.ev.some(e => e.k !== 'beam' && e.k !== 'edit')) settle(m.now); else { p.gold = m.now.players.find(q => q.id === p.id).gold; const g = $('who').querySelector(`[data-p="${CSS.escape(p.id)}"] span`); if (g) g.textContent = purse(p); if (p.id === room.me) $('gold').lastChild.textContent = p.gold - (G.unseen || 0); } if (first) controls();      // (all the names and bars only now and then)
    } else if (m.t === 'pause') {
      if (G.turn !== m.p) continue; G.paused = m.on; if (m.on) { if (m.p !== room.me) banner(p.name + ' stepped away. The match waits'); } else { G.ends = Date.now() + m.left; if (m.p === room.me && G.state === 'wait') { G.state = 'aim'; controls(); } banner(m.p === room.me ? 'Your turn' : p.name + ' is back'); }
    } else if (m.t === 'risen') { Object.assign(p, { lives: 1, hp: 0, down: true, shield: false }); G.call = 0; news(p.name + ' made a deal with the devil', 'devil'); sound.broadside(); sound.howl(); people(); }
    else if (m.t === 'last') {      // the match is decided, but for the devil's deal
      G.turn = null; G.state = 'wait'; G.call = Date.now() + m.left; controls(); people(); banner(m.ids.includes(room.me) ? 'One last chance!' : G.w.players.filter(p => m.ids.includes(p.id)).map(p => p.name).join(' and ') + (m.ids.length > 1 ? ' have' : ' has') + ' one last chance');
    } else if (m.t === 'over') finish(m.team);
  }
}
/** After a shot everything is set to what the host has, so no two screens can ever differ for longer than one shot. */
/** The state of this screen in a few numbers. After the same shot they must be the same on every device. */
function sum() { let t = 0; for (const y of G.w.h) t += y; return { ground: Math.round(t), edits: (G.w.edits || []).length, players: G.w.players.map(p => [p.id, Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, p.hp, p.lives]) }; }
function settle(now) { if (!G) return; now.players.forEach((q, i) => Object.assign(G.w.players[i], q)); G.w.chests = now.chests; if (now.fires) G.w.fires = now.fires; if (now.kegs) { G.w.kegs = now.kegs; view.setKegs(); } view.setChests(); for (const p of G.w.players) { const c = view.cannons.get(p.id); c.x = p.x; c.z = p.z; c.goal = null; view.tag(p); } people(); }
function begin(m) { slots.reset(); G = { w: unpack(m.d), state: 'wait', arm: 'ball', turn: null, power: 0.6, last: null }; view.open(G.w); shownMap = ''; view.mode = 'aim'; view.focus = room.me; view.above = false; show('hud'); $('feed').replaceChildren(); banner(MAPS.find(x => x[0] === G.w.map)[1]); if (mine && mine.seed && mine.seed !== G.w.seed) mine = null; const was = mine; if (mine) { G.power = mine.power ?? 0.6; G.last = mine.last; G.aimed = mine.aimed; G.arm = mine.arm || 'ball'; view.flag(mine.flag); mine = null; } people(); controls(); theme(G.w.map); inMatch(true); if (was && was.cam) { view.eye.fromArray(was.cam[0]); view.look.fromArray(was.cam[1]); } view.frame(0.001); settled(); }
function told(e, p) {
  if (!G || !room) return;      // the person left while the shot was still being shown
  if (p && p.id === room.me && (e.k === 'move' || e.k === 'lost')) { view.flag(null); G.last = G.aimed = null; }      // from a new place the last shot says nothing
  if (e.k === 'gold') { if (p.id === room.me) feed('+' + e.gold + ' gold' + (e.why === 'treasure' ? ', treasure!' : '')); people(); } else if (e.k === 'hurt') { if (e.why === 'fire') feed(p.name + (p.name === 'You' ? ' burn' : ' burns') + ' -' + e.n); else if (e.n > 4 || G.w.blizzard) feed(p.name + ' -' + e.n); people(); }
  else if (e.k === 'lit') { feed(p.name + (p.name === 'You' ? ' are' : ' is') + ' on fire!'); people(); }
  else if (e.k === 'heal') { feed(p.name + (p.name === 'You' ? ' drink up' : ' drinks up')); people(); } else if (e.k === 'shield') { feed(e.on ? p.name + (p.name === 'You' ? ' put up a Plasma Shield' : ' puts up a Plasma Shield') : (p.name === 'You' ? 'Your' : p.name + '\'s') + ' Plasma Shield took the hit'); people(); }
  else if (e.k === 'nuke') banner('The Big One!');
  else if (e.k === 'quake') banner('Earthquake!');
  else if (e.k === 'breach') banner('The dam breaks!');
  else if (e.k === 'lost') { feed(e.why === 'sea' ? p.name + ' fell into the sea!' : e.why === 'tide' ? p.name + ' was swept away by the tide!' : e.why === 'lava' ? p.name + ' fell into the lava!' : e.why === 'sand' ? p.name + ' was buried by the sandstorm!' : e.why === 'crush' ? p.name + ' was crushed against the ceiling!' : e.why === 'flood' ? p.name + ' was swept away by the flood!' : e.why === 'burn' ? p.name + ' was caught by the lava!' : e.why === 'chunk' ? p.name + ' was hit by lava rock!' : e.why === 'fire' ? p.name + ' burned up!' : G.shown && G.shown.o.env === 'raid' ? p.name + ' was bombed!' : p.name + ' was blown up!'); if (!e.lives) banner(p.name + ' is out'); else if (p.id === room.me) feed('You come back on your next turn'); people(); }
}
let bannerOff = 0; function banner(t) { $('banner').textContent = t; $('banner').classList.add('on'); clearTimeout(bannerOff); bannerOff = setTimeout(() => $('banner').classList.remove('on'), 1700); }
function feed(t) { const d = el('div', t); $('feed').append(d); while ($('feed').children.length > 4) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 2200); }
/** What nature does next and when, under the names. Red if it means you. */
function omen() {
  const w = G.w; if (!w.env || G.env == null) return []; const me = w.players.find(p => p.id === room.me), here = me && me.lives > 0 && !me.down, when = G.env > 0 ? ' in ' + G.env + (G.env > 1 ? ' turns' : ' turn') : G.turn ? ' next' : ' now'; let text, bad = false;
  const f = w.front, name = (w.blizzard ? sandstorm(w) : f ? f.k === 'sand' : w.map === 'desert') ? 'Sandstorm' : 'Blizzard'; if (w.full && w.boil === 1 && !w.blizzard && !(w.twist && w.twist.off)) { text = 'Volcano erupts' + when; bad = true; } else if (w.blizzard) text = name + ', clears' + when; else if (f && f.n === 1 && !(w.twist && w.twist.off)) text = name + when;
  else if (w.map === 'frost' || w.map === 'desert') { if (w.calm === 1) text = name + when; else return []; }
  else if (w.map === 'trench') { if (w.calm === 1) text = 'Bombers' + when; else return []; }
  else if (w.twist) { if (w.twist.off) text = 'Twister returns' + when; else if (w.calm === 1) text = 'Twister dies down' + when; else return []; }
  else if (!w.tide) return []; else { const up = w.swell(); if (!up) return []; text = 'Tide rises' + when; if (here && me.y - up < 0.1) { bad = true; text += '. Get higher!'; } }
  const d = el('div', text, 'plate omen' + (bad ? ' bad' : '')); return [d];
}
/** The gold of everyone, under their name. What somebody has just won at the slots waits until their reels have stopped. */
const purse = p => String(Math.max(0, p.gold - (p.id === room.me ? G.unseen || 0 : (G.hold && G.hold[p.id]) || 0)));
function people() {
  if (!G) return; $('who').replaceChildren(...G.w.players.map(p => { const s = room.seats.find(s => s.id === p.id), d = el('div', null, 'p plate' + (p.id === G.turn ? ' now' : '') + (p.lives <= 0 ? ' out' : '')), i = el('i'), hp = el('s'); hp.append(el('em')); i.style.background = color(p, G.w.players); hp.style.setProperty('--hp', p.hp + '%'); const hearts = el('u', G.w.endless ? '∞' : '♥'.repeat(Math.max(0, p.lives))); hearts.setAttribute('aria-label', p.lives + ' lives'); d.append(i, el('b', p.name + (s && s.away ? ' (away)' : '')), hearts); if (p.fire && p.lives > 0) { d.classList.add('lit'); d.setAttribute('aria-description', 'On fire'); } if (p.shield) { const s = el('s', null, 'sh'); s.append(el('em')); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Plasma Shield'); d.append(s); } d.append(hp); const g = el('small'); g.append(el('i'), el('span', purse(p))); g.setAttribute('aria-label', purse(p) + ' gold'); g.dataset.p = p.id; d.append(g); return d; }), ...omen());
  const me = G.w.players.find(p => p.id === room.me); $('gold').replaceChildren(el('i'), String(me ? me.gold - (G.unseen || 0) : '')); $('arm').disabled = !me || me.lives <= 0; heirs();
}
/** The host's switch in Creative Mode: whether the camera goes with every attack, on all screens. Without it they are over sooner (QUICK). */
function chaser() { const b = $('chase'), on = !room.quick; b.hidden = !(room.host && G && G.w.free); b.setAttribute('aria-pressed', on); b.lastChild.textContent = on ? 'On' : 'Off'; }
$('chase').onclick = () => { if (!room || !room.engine) return; room.quick = !room.quick; room.engine.quick = room.quick; chaser(); };
function controls() { chaser();  const a = weapon(G.arm), mine = G.state === 'aim'; $('ctl').style.visibility = mine ? '' : 'hidden'; $('sights').hidden = $('again').hidden = !mine; if (!mine) park(); $('again').disabled = !still(); $('arm').children[0].textContent = a.name; $('arm').children[1].textContent = cost(G.w, a) ? a.rate ? a.rate + ' a second' : a.kind === 'drive' ? cost(G.w, a) * 10 + ' per 10 ft' : cost(G.w, a) + ' gold' : 'Free'; $('pow').style.visibility = INSTANT.has(a.kind) || a.kind === 'rocket' ? 'hidden' : ''; $('fire').textContent = a.rate ? lit() ? 'Stop' : 'Fire' : a.kind === 'drive' ? 'Drive' : INSTANT.has(a.kind) ? 'Use' : 'Fire'; $('mark').hidden = G.last == null; $('mark').style.left = (G.last ?? 0) * 100 + '%'; showPower(); if (!mine) $('arms').hidden = true; }
/** The Terrain Laser burns (the last step of it was just now). */
const lit = () => !!G && !!G.lit && Date.now() - G.lit < 1200;
function trigger() { if (wheels.on) return halt();
  if (!G || slots.open || !$('arms').hidden || !$('ask').hidden) return; const a = weapon(G.arm);
  if (G.state === 'aim' && (a.rate || lit())) { view.above = false; return tell({ t: 'beam', on: !lit(), yaw: G.yaw, pitch: G.pitch, q: G.power, w: G.arm, z: Math.round(pinched * 100) / 100, s: view.sights }); }
  if (G.state === 'aim' && a.kind === 'drive') return roll();
  if (G.state === 'aim') { view.above = false; if (INSTANT.has(a.kind)) return send(0); const me = myself(); G.last = G.power; G.aimed = { yaw: G.yaw, pitch: G.pitch, power: G.power, on: spotOf(me) }; send(G.power); }
}
/** Where a cannon stands and how it leans. Last Aim is only there while that is as it was when the shot was fired: whatever moves the cannon, or the ground under it, ends it. */
const spotOf = p => { const u = seat(G.w, p.x, p.z, p.y); return [p.x, p.y, p.z, u.x * 20, u.z * 20]; };
function still() { const me = G.aimed && myself(); if (me && me.lives > 0 && !me.down && spotOf(me).every((v, i) => Math.abs(v - G.aimed.on[i]) < 0.05)) return true; if (G.state === 'aim') G.aimed = null; return false; }
$('again').onclick = () => { if (!G || G.state !== 'aim' || lit() || wheels.on || !still()) return controls(); const a = G.aimed; G.yaw = a.yaw; G.pitch = a.pitch; turnBy(0, 0); setPower(a.power); };
function send(power) { G.state = 'sent'; controls(); tell({ t: 'fire', yaw: G.yaw, pitch: G.pitch, power, w: G.arm }); }
/** The power is set by sliding on the bar, in steps of 1%, and stays where it was left. The dots follow it. */
function setPower(p) { if (!G || G.state !== 'aim') return; G.power = Math.round(Math.max(0, Math.min(1, p)) * 100) / 100; showPower(); }
function showPower() { const p = Math.round(G.power * 100); $('fill').style.transform = `scaleX(${G.power})`; $('knob').style.left = p + '%'; $('bar').setAttribute('aria-valuenow', p); }
let slide = null; const slideTo = ev => { const b = $('bar').getBoundingClientRect(); setPower((ev.clientX - b.left - 14) / (b.width - 28)); };
$('bar').addEventListener('pointerdown', ev => { if (slide != null) return; ev.preventDefault(); slide = ev.pointerId; try { $('bar').setPointerCapture(slide); } catch (e) {} slideTo(ev); }); $('bar').addEventListener('pointermove', ev => { if (ev.pointerId === slide) slideTo(ev); });
for (const t of ['pointerup', 'pointercancel']) $('bar').addEventListener(t, ev => { if (ev.pointerId === slide) slide = null; });
for (const [id, d] of [['less', -0.01], ['more', 0.01]]) { let t = 0; const stop = () => { clearInterval(t); t = 0; }; $(id).addEventListener('pointerdown', ev => { ev.preventDefault(); stop(); setPower(G.power + d); const from = Date.now(); t = setInterval(() => { if (Date.now() - from > 350) setPower(G.power + d); }, 60); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(k, stop); $(id).addEventListener('click', ev => { if (ev.detail === 0) setPower(G.power + d); }); }
$('sea').addEventListener('wheel', ev => { if (ev.ctrlKey) return ev.preventDefault(), zoomBy(Math.exp(-ev.deltaY * 0.01)); if (G && G.state === 'aim') setPower(G.power - Math.sign(ev.deltaY) * 0.01); }, { passive: false });      // (with Ctrl: also what a pinch on a touchpad sends)
$('fire').onclick = trigger;
let lab = false;      // the page of experimental attacks
const unfolded = new Set();      // the parts of the list that are open. All of them are closed each time the list opens: the user wants it so
function armory() { if (!G || G.state !== 'aim') return; const me = G.w.players.find(p => p.id === room.me); $('armLab').textContent = lab ? 'Back to the classics' : 'Experimental attacks'; $('armLab').setAttribute('aria-pressed', lab); const all = WEAPONS.filter(a => !!a.x === lab).sort((a, b) => cost(G.w, a) * (a.kind === 'drive' ? 10 : 1) - cost(G.w, b) * (b.kind === 'drive' ? 10 : 1));
  $('armList').replaceChildren(...GROUPS.flatMap(([id, name]) => { const list = all.filter(a => group(a) === id); if (!list.length) return []; const open = unfolded.has(id), h = el('button', null, 'fold'); h.append(el('span', name), el('em', list.length + (open ? ' ▴' : ' ▾'))); h.dataset.fold = id; h.setAttribute('aria-expanded', open); h.onclick = () => { unfolded[open ? 'delete' : 'add'](id); const y = $('armList').scrollTop; armory(); $('armList').scrollTop = y; };
    return [h, ...(open ? list : []).map(a => { const b = el('button'), i = el('img'); i.src = view.shots.icon(a.id); i.alt = ''; b.append(i, el('span', a.name), el('em', cost(G.w, a) ? a.rate ? a.rate + '/s' : a.kind === 'drive' ? cost(G.w, a) * 10 + '/10 ft' : cost(G.w, a) : 'Free'), el('small', a.tip)); b.dataset.arm = a.id; b.setAttribute('aria-pressed', a.id === G.arm); b.disabled = cost(G.w, a) > me.gold; b.onclick = () => { if (G.arm !== 'drive') G.before = G.arm; G.arm = a.id; $('arms').hidden = true; controls(); }; return b; })]; })); $('armList').scrollTop = 0; $('arms').hidden = false; }
$('arm').onclick = () => { if (G.state !== 'aim' || lit()) return; lab = !!weapon(G.arm).x; unfolded.clear(); armory(); }; $('armLab').onclick = () => { lab = !lab; unfolded.clear(); armory(); };
$('arms').onclick = ev => { if (ev.target === $('arms')) $('arms').hidden = true; };
$('map').onclick = () => { if (G && G.state === 'aim') view.above = !view.above; };      // whoever watches sees what the player sees
let sights = false; $('sights').onclick = () => { sights = !sights; view.above = false; $('sights').setAttribute('aria-pressed', sights); };      // looking along the barrel, on your own turn
const muteText = () => { $('mute').textContent = muted ? 'Sound off' : 'Sound on'; }; muteText(); $('mute').onclick = () => { setMuted(!muted); muteText(); };
$('quit').onclick = () => { $('askNote').textContent = room.solo ? 'This match will be over.' : room.host ? 'You are the host, so it ends for everyone.' : 'You can join again with the same code while it is going.'; $('ask').hidden = false; };
$('askNo').onclick = () => { $('ask').hidden = true; }; $('askYes').onclick = () => { leave(); menu(); };

// Driving, before the shot: two sticks as on a controller. Left: forward and back. Right: the same as dragging on the picture. W and S drive too. It goes on until Stop, or until the gold or the time is gone; the turn is not over with it.
const wheels = { on: false, go: 0, x: 0, y: 0, owed: 0, sent: 0, stuck: 0, was: '' };
function park() { wheels.on = false; wheels.go = wheels.x = wheels.y = wheels.owed = 0; $('hud').classList.remove('driving'); $('sticks').hidden = true; for (const s of ['stickL', 'stickR']) $(s).firstElementChild.style.transform = ''; }
function roll() { if (!G || G.state !== 'aim' || lit()) return; const me = myself(); if (cost(G.w, weapon('drive')) > me.gold) return banner('Not enough gold'); wheels.on = true; view.above = false; $('arms').hidden = true; $('hud').classList.add('driving'); $('sticks').hidden = false; }
/** Done driving: back to the attack from before, for the shot. */
function halt() { park(); if (!G) return; const was = G.before || 'ball'; G.arm = was === 'drive' || cost(G.w, weapon(was)) > myself().gold ? 'ball' : was; controls(); } $('driven').onclick = halt;
for (const [id, set] of [['stickL', (x, y) => { wheels.go = -y; }], ['stickR', (x, y) => { wheels.x = x; wheels.y = y; }]]) {
  const s = $(id), knob = s.firstElementChild, left = id === 'stickL'; let held = null; const at = ev => { const b = s.getBoundingClientRect(), R = b.width * 0.36; let x = left ? 0 : (ev.clientX - b.left - b.width / 2) / R, y = (ev.clientY - b.top - b.height / 2) / R; const f = Math.hypot(x, y); if (f > 1) { x /= f; y /= f; } knob.style.transform = `translate(${x * R}px,${y * R}px)`; const soft = v => { const a = Math.hypot(x, y); return a < 0.12 ? 0 : v; }; set(soft(x), soft(y)); };
  s.addEventListener('pointerdown', ev => { if (held != null) return; ev.preventDefault(); held = ev.pointerId; try { s.setPointerCapture(held); } catch (e) {} at(ev); }); s.addEventListener('pointermove', ev => { if (ev.pointerId === held) at(ev); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(t, ev => { if (ev.pointerId !== held) return; held = null; knob.style.transform = ''; set(0, 0); });
}
/** Each picture while the sticks are there. */
function steer(dt, now) {
  const k = Math.min(dt, 0.05), c = v => v * Math.abs(v); if (wheels.x || wheels.y) turnBy(c(wheels.x) * 1.6 * k, -c(wheels.y) * 1.1 * k); const go = Math.max(-1, Math.min(1, wheels.go + keys.has('KeyW') - keys.has('KeyS'))); wheels.owed = go ? wheels.owed + go * DRIVE_FAST * k : 0;
  if (now - wheels.sent > 80 && Math.abs(wheels.owed) > 0.004) { tell({ t: 'drive', d: wheels.owed, yaw: G.yaw }); wheels.owed = 0; wheels.sent = now; }
  const t = now - wheels.stuck < 500 ? 'Blocked' : G.fare.n + ' ft' + (cost(G.w, weapon('drive')) ? '\n' + G.fare.paid + ' gold' : ''); if (t !== wheels.was) $('fuel').textContent = wheels.was = t;
}

// Aiming: a finger or the mouse anywhere on the picture, or the arrow keys.
let drag = null; const sea = $('sea'), keys = new Set(); let sentAim = 0, sentAs = '';
function turnBy(dx, dy) { if (!G || G.state !== 'aim') return; G.yaw -= dx; G.pitch = Math.max(lowest(G.w, G.w.players.find(p => p.id === room.me), G.yaw), Math.min(MAX_PITCH, G.pitch + dy)); view.aim(room.me, G.yaw, G.pitch); }
// One finger aims. Two fingers pinch: nearer and further, on the own turn; it stays as it was left for the next one.
const fingers = new Map(); let pinched = 1, apart = 0; const gap = () => { const [a, b] = fingers.values(); return Math.hypot(a.x - b.x, a.y - b.y); };
function zoomBy(f) { if (!G || G.state !== 'aim' || view.above || view.sights) return; pinched = Math.max(0.4, Math.min(4, pinched * f)); }
sea.addEventListener('pointerdown', ev => {
  if (fingers.size > 1) return; fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); try { sea.setPointerCapture(ev.pointerId); } catch (e) {}
  if (fingers.size === 2) { if (drag && G && G.state === 'aim' && drag.turn === G.turn && performance.now() - drag.at < 300) { G.yaw = drag.yaw; G.pitch = drag.pitch; turnBy(0, 0); } drag = null; apart = gap(); return; }      // what the first finger moved before the second came down was no aiming
  drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: performance.now(), yaw: G && G.yaw, pitch: G && G.pitch, turn: G && G.turn };
});
sea.addEventListener('pointermove', ev => {
  const f = fingers.get(ev.pointerId); if (!f) return; f.x = ev.clientX; f.y = ev.clientY; if (fingers.size === 2) { const now = gap(); if (apart > 20 && now > 20) zoomBy(now / apart); apart = now; return; }
  if (!drag || ev.pointerId !== drag.id) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.x = ev.clientX; drag.y = ev.clientY; const fine = (view.sights ? 0.6 : 1) / Math.max(1, view.magnify); turnBy(dx * 0.0042 * fine, -dy * 0.0036 * fine);
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) sea.addEventListener(t, ev => { fingers.delete(ev.pointerId); if (fingers.size) { const [[id, f]] = fingers; drag = { id, ...f, at: 0 }; } else drag = null; });
addEventListener('keydown', ev => { if (/^(INPUT|TEXTAREA)$/.test(ev.target.tagName) || !G || $('hud').hidden) return; if (/^Arrow/.test(ev.key)) { keys.add(ev.key); ev.preventDefault(); } if (/^Key[QE]$/.test(ev.code) || (wheels.on && /^Key[WS]$/.test(ev.code))) keys.add(ev.code); keys[ev.shiftKey ? 'add' : 'delete']('Shift'); if (ev.code === 'Space' && !ev.repeat) { ev.preventDefault(); trigger(); } if (ev.key === 'Escape') $('arms').hidden = $('ask').hidden = true; if (ev.key === 'm') $('map').click(); if (ev.key === 'v' && G.state === 'aim') $('sights').click(); if (ev.key === 'w' && !wheels.on) $('arm').click(); if (ev.key === 'r') $('again').click(); });
addEventListener('keyup', ev => { keys.delete(ev.key); keys.delete(ev.code); }); addEventListener('blur', () => keys.clear());
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, ev => ev.preventDefault());

function finish(team) {
  const won = G.w.players.filter(p => p.team === team), me = won.some(p => p.id === room.me); $('oText').textContent = !won.length ? G.w.players.length === 1 ? 'Out of lives' : 'Nobody wins' : won.length > 1 ? me ? 'Your side wins!' : won.map(p => p.name).join(' and ') + ' win' : me ? 'You win!' : won[0].name + ' wins'; if (me) sound.win(); inMatch(false);
  $('oList').replaceChildren(...G.w.players.slice().sort((a, b) => (b.team === team) - (a.team === team) || b.hits - a.hits).map(p => { const d = el('div', null, 'seat'), i = el('i'); i.style.background = color(p, G.w.players); const t = el('span'); t.append(el('div', p.name)); d.append(i, t); return d; }));
  $('oOut').textContent = room.solo ? 'Leave' : room.host ? 'Close the room' : 'Leave the room'; view.mode = 'spin'; view.focus = null; view.above = false; $('ask').hidden = true; show('over');
}
$('oAgain').onclick = () => { G = null; queue = []; if (!room.host) return lobby();      // stays in the room, and waits there for the host
  if (room.engine) { room.engine.stop(); room.engine = null; } room.seats = room.seats.filter(s => !s.away); if (room.net) { room.net.send({ t: 'lobby' }); room.net.send(plain(room)); } lobby(); };
$('oOut').onclick = () => { leave(); menu(); };

let cine = false, clockWas = -1, stepped = 0;
/** The dots in front of your own cannon. They follow the aim and the power, and leave out the wind: that part is yours to judge. */
const line = (p, yaw, pitch) => { const q = reach(G.w, p, yaw, pitch), f = q.from, n = Math.max(2, Math.min(200, Math.hypot(q.x - f.x, q.y - f.y, q.z - f.z) | 0)); return Array.from({ length: n }, (_, i) => [f.x + (q.x - f.x) * (i + 1) / n, f.y + (q.y - f.y) * (i + 1) / n, f.z + (q.z - f.z) * (i + 1) / n]); };
/** How far an Almighty Push reaches: along its end over the ground, and back along its sides. */
const fan = (p, yaw) => { const d = points(G.w, p, yaw, 0), a = Math.atan2(d.x, d.z), at = (b, r) => { const x = p.x + Math.sin(a + b) * r, z = p.z + Math.cos(a + b) * r; return [x, Math.max(0, G.w.at(x, z, 99)) + 0.6, z]; }, side = s => Array.from({ length: 22 }, (_, i) => at(s * 0.69, (i + 1) * PUSH / 22)); const l = side(-1).concat(Array.from({ length: 50 }, (_, i) => at(-0.69 + 1.38 * i / 49, PUSH)), side(1)); return [...l, ...l]; };      // (twice: the first half of any list is drawn faintly)
function guide() {
  const a = weapon(G.arm), mine = G.state === 'aim', me = mine && G.w.players.find(p => p.id === room.me);
  if (G.state === 'wait' && G.turn && G.theirs && typeof G.theirs.q === 'number') {      // watching someone: their dots too, however they look at it
    const t = G.theirs, c = view.cannons.get(G.turn), by = G.w.players.find(p => p.id === G.turn); G.saw = G.saw == null ? t.q : G.saw + (t.q - G.saw) * 0.25;
    if (by && t.w === 'carve') return view.dots(lit() ? [] : line(by, c.yaw, c.tilt ?? c.pitch));
    if (by && t.w === 'push') return view.dots(fan(by, c.yaw));
    return view.dots(!by || INSTANT.has(weapon(t.w).kind) ? [] : path(G.w, by, c.yaw, c.tilt ?? c.pitch, G.saw, t.w, 14));
  }
  G.saw = null; if (me && a.kind === 'carve') return view.dots(lit() ? [] : line(me, G.yaw, G.pitch)); if (me && a.kind === 'push') return view.dots(fan(me, G.yaw)); view.dots(!me || INSTANT.has(a.kind) ? [] : path(G.w, me, G.yaw, G.pitch, G.power, G.arm, 14));
}
function frame(now) {
  requestAnimationFrame(frame); drawnAt = performance.now(); const dt = (now - screenAt) / 1000; screenAt = now;
  if (G && !$('hud').hidden) {
    { const on = !view.above && (G.state === 'aim' ? sights : G.state === 'wait' && !!G.turn && !!G.theirs && G.theirs.s); /* whoever watches looks along with them */ if (on !== view.sights) { view.sights = on; $('sight').hidden = !on; } }
    if (G.state === 'aim' && keys.size) { const s = (keys.has('Shift') ? 0.12 : 0.75) * Math.min(dt, 0.05); turnBy((keys.has('ArrowRight') - keys.has('ArrowLeft')) * s, (keys.has('ArrowUp') - keys.has('ArrowDown')) * s); } const more = keys.has('KeyE') - keys.has('KeyQ'); if (G.state === 'aim' && more && now - stepped > (keys.has('Shift') ? 160 : 40)) { stepped = now; setPower(G.power + more * 0.01); }
    if (wheels.on && G.state === 'aim') steer(dt, now);
    if (G.state === 'aim' && now - sentAim > 130) { const as = G.yaw.toFixed(3) + G.pitch.toFixed(3) + (view.sights ? 's' : '') + G.power + G.arm + (view.above ? 'v' : '') + 'z' + pinched.toFixed(2); if (as !== sentAs || now - sentAim > 2500 /* for whoever has just come back */) { sentAs = as; sentAim = now; tell({ t: 'aim', yaw: G.yaw, pitch: G.pitch, s: view.sights, q: G.power, w: G.arm, v: view.above, z: Math.round(pinched * 100) / 100 }); } }
    guide();
    const left = G.paused ? Infinity : G.turn ? Math.max(0, Math.ceil((G.ends - Date.now()) / 1000)) : G.call ? Math.max(0, Math.ceil((G.call - Date.now()) / 1000)) : -1; if (left !== clockWas) { clockWas = left; $('clock').textContent = G.paused ? 'Paused' : left + ' s'; $('clock').style.visibility = left < 0 || (left === Infinity && !G.paused) ? 'hidden' : ''; $('clock').style.color = left < 11 ? '#ff9a8a' : ''; if (G.state === 'aim' && left < 6 && left > 0) sound.tick(); if (left === 0 && G.state === 'aim') { G.state = 'wait'; controls(); banner('Too slow!'); } }
    const { x, z } = view.windHere(); $('wind').querySelector('span').textContent = Math.round(Math.hypot(x, z) * 10); view.drawMap($('map').firstChild, G.turn);
  }
  const live = !!G && !!room && !$('hud').hidden; const me_ = live && myself(), dead = !!me_ && me_.lives <= 0; devil(dead && !me_.soul); { const on = dead && me_.gold - (G.unseen || 0) > 0 && G.w.players.some(p => p.lives > 0); if ($('give').hidden === on) $('give').hidden = !on; } slots.frame(live && (dead || G.state === 'wait' && !!G.turn && G.turn !== room.me || G.state === 'show' && G.by !== room.me), live); { const on = live && slots.open && G.state === 'aim'; if ($('yours').hidden === on) $('yours').hidden = !on; }
  view.magnify = G && G.state === 'aim' && !view.sights ? pinched : G && G.state === 'wait' && G.turn && !view.sights ? G.near || 1 : 1;      /* or whoever is being watched */
  view.frame(dt); if (G && !$('hud').hidden) { $('arrow').style.visibility = (w => Math.hypot(w.x, w.z) < 0.05)(view.windHere()) ? 'hidden' : ''; $('arrow').setAttribute('transform', `rotate(${(view.windTurn() * 57.3).toFixed(1)})`); } if (view.frozen !== cine) { cine = view.frozen; $('hud').classList.toggle('cine', cine); note('kill', cine ? 'time stops' : 'time goes on'); }
}
addEventListener('pagehide', () => { if (!moving && room && room.net) room.net.close(); });
document.fonts && document.fonts.load('30px "Lilita One"').then(() => { if (G) G.w.players.forEach(p => view.tag(p)); }).catch(() => {});

const whole = () => { const d = fill(); if (d !== (view.more || 0)) { view.more = d; note('phone', 'the page is ' + d + ' shorter than the screen (' + [innerHeight, tall(), screen.height] + ')'); dispatchEvent(new Event('resize')); } if (view.high !== $('sea').clientHeight) view.fit(); }; setInterval(whole, 400); whole(); for (const t of ['resize', 'pageshow', 'orientationchange']) addEventListener(t, whole);
skinStart(); shownMap = 'coveday'; view.open(newMatch(7, 'cove', [])); requestAnimationFrame(frame);
if (/^(localhost|127\.)/.test(location.hostname)) window.game = { view, slots, solo, prepare, get G() { return G; }, get room() { return room; }, tuneState };      // for the tests
if (inApp() && !ios) wake();      // on Android a game on the Home Screen may play at once; an iPhone wants a tap first
const left = carried(); note('ready', BUILD); sweepLeft(left && left.net ? left.net.dir : '').catch(e => note('room', e)); let quiet = 0, quietSaid = false; vitals(() => { const g = G, k = g && g.state; if (g && !$('hud').hidden && (k === 'wait' || k === 'show' || k === 'sent')) { if ((quiet += 5) >= 70 && !quietSaid) { quietSaid = true; note('stuck', 'nothing to do for ' + quiet + ' s in state ' + k); } } else { quiet = 0; quietSaid = false; } return { state: k, turn: g && g.turn, cam: view.mode, run: view.run && Math.round(view.run.t * 10) / 10, queue: queue.length, calls: view.gl.info.render.calls, sharp: view.sharp, shadow: view.sun.castShadow, awake: awakeState(), sound: tuneState(), muted, music, room: room && room.code }; });
// A phone stays upright. Android can hold the screen; an iPhone cannot be told, so lying down it shows a picture to turn it back (#upright).
if (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600 && screen.orientation && screen.orientation.lock) { const hold = () => { try { screen.orientation.lock('portrait').then(() => removeEventListener('pointerup', hold), () => {}); } catch (e) {} }; hold(); addEventListener('pointerup', hold); if (window.LIVE) LIVE.off(() => removeEventListener('pointerup', hold)); }
let inv = canOnline && invite(); if (inv && !hasKey(inv.key)) keepInvite(inv);
if (canOnline && needsHome()) { show('home'); await addHome(inv, (new URLSearchParams(location.search).get('room') || '').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()); }
if (!inv && canOnline && !signedIn()) inv = keptInvite(); if (inv && !hasKey(inv.key)) signUp(inv.name, inv.key); else if (left) takeUp(left).catch(e => { note('error', e); leave(); menu('The game was updated, but the match could not go on.'); }); else if (canOnline && new URLSearchParams(location.search).get('room')) { if (signedIn()) online(); else signUp(); } else menu();
if (!left) { view.frame(0.016); settled(); }
if (window.LIVE) LIVE.off(() => { view.gl.dispose(); view.gl.forceContextLoss(); });
