// Keeps the screen on while someone is in a room or a match, also when they only watch.
// The phone's own way (wakeLock) is asked for again at every tap, as an iPhone may refuse it at any other moment. On an iPhone before iOS 18.4
// it has no effect in an app on the Home Screen; there, and wherever it is missing or refused, a tiny silent film plays instead, which does.
import { note } from './diag.js?v=2701020552';
const os = /(?:iPhone|iPad|iPod).* OS (\d+)_(\d+)/.exec(navigator.userAgent), old = !!os && navigator.standalone === true && (+os[1] < 18 || (+os[1] === 18 && +os[2] < 4));
let want = () => false, lock = null, asking = false, film = null, refused = !navigator.wakeLock || old, said = '';
const say = s => { if (s !== said) { said = s; note('awake', s); } };
export const awakeState = () => lock ? 'lock' : film && !film.paused ? 'film' : 'no';
export const keepAwake = f => { want = f; };
function play() {
  if (!film) { film = document.createElement('video'); film.src = 'awake.mp4'; film.playsInline = true; film.setAttribute('playsinline', ''); film.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none'; film.addEventListener('timeupdate', () => { if (film.currentTime > 6) film.currentTime = Math.random(); }); /* not "loop": a looping film lets the screen go dark */ document.body.append(film); }
  if (film.paused) film.play().then(() => say('film'), e => { if (e.name !== 'AbortError') say('the film was refused: ' + e.message); });
}
/** tap: called while the finger lifts, the only moment an iPhone may allow it. */
async function look(tap) {
  if (!want()) { if (lock) { lock.release().catch(() => {}); lock = null; } if (film && !film.paused) film.pause(); if (said) say('off'); return; }
  if (document.hidden || lock) return; if (refused) { if (tap || (film && film.paused && film.currentTime > 0)) play(); if (old || !navigator.wakeLock) return; }
  if (asking) return; asking = true;
  try { const l = await navigator.wakeLock.request('screen'); lock = l; refused = old; if (film && !old) film.pause(); say('lock'); l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch (e) { refused = true; say('lock refused: ' + e.name); } asking = false; if (!want()) look();
}
// The next version of the game takes the lock, or the film that is allowed to play, as it is.
const L = window.LIVE, was = L && L.hand.awake; if (was) { if (was.lock) { lock = was.lock; lock.addEventListener('release', () => { if (lock === was.lock) lock = null; }); } if (was.film) { film = was.film; refused = true; document.body.append(film); if (was.on) film.play().catch(() => {}); } }
if (L) L.off(() => { L.hand.awake = { lock, film, on: !!film && !film.paused }; });
for (const t of ['touchend', 'click', 'keydown']) document.addEventListener(t, () => look(true), true);
document.addEventListener('visibilitychange', () => look()); setInterval(() => look(), 3000);
