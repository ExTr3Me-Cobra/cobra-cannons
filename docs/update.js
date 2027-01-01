// New versions come in by themselves, without loading the page again. While the old version goes on, everything the new one needs is fetched.
// Then, on the menu or between two turns, the old one is stopped and the new one starts in its place (the script "live" in index.html), and
// gets what must not break: the links to the other devices, the song, the screen lock. The picture stands still for that moment. If
// anything goes wrong on the way the page loads again, and everyone meets in the same room as after a lost connection.
import { BUILD, note } from './diag.js?v=2701012054';
const S = (() => { try { sessionStorage.getItem('x'); return sessionStorage; } catch (e) { return null; } })(), wait = ms => new Promise(ok => setTimeout(ok, ms)), L = window.LIVE;
const front = async () => (await fetch(location.pathname, { cache: 'no-cache' })).text(), stampOf = html => (/main\.js\?v=(\d+)/.exec(html) || [])[1];
/** The number of a newer version, if there is one this page has not tried yet. */
export async function newer() { if (BUILD === 'unstamped' || !S) return ''; try { const now = stampOf(await front()); return now && now !== BUILD && S.cannonUp !== now ? now : ''; } catch (e) { return ''; } }
let got = null, getting = null;
/** Fetches a version completely, without using it yet. true: it is all there. The site may not hand it to every device at the same moment, so this tries for a while. */
export const fetched = build => got && got.build === build ? Promise.resolve(true) : getting ||= (async () => {
  for (let n = 0; n < 12; n++) { try { const html = await front(); if (stampOf(html) === build) { const seen = new Set(), get = async f => { if (seen.has(f)) return; seen.add(f); const r = await fetch(f); if (!r.ok) throw new Error(f + ' ' + r.status); const dir = f.slice(0, f.lastIndexOf('/') + 1); await Promise.all([...(await r.text()).matchAll(/from '\.\/([^']+)'/g)].map(m => get(dir + m[1]))); };
    await Promise.all([...html.matchAll(/<script[^>]* src="([^"]+)"/g)].map(m => get(m[1]))); got = { build, html }; note('update', [build, 'is here', seen.size]); return true; } } catch (e) { note('update', e); } await wait(1500 + n * 500); } return false;
})().finally(() => { getting = null; });
/** Changes over to that version. hand: living things for it, as they are. */
export async function moveTo(build, hand = {}) {
  note('update', [BUILD, build]); S.cannonUp = build; const ok = await fetched(build), again = () => location.reload(); let doc = null;
  try { doc = ok && new DOMParser().parseFromString(got.html, 'text/html'); } catch (e) {} const same = doc && doc.getElementById('live'), here = document.getElementById('live');
  if (!L || L.times > 7 || !same || !here || same.textContent !== here.textContent) return again();
  let up; const started = new Promise(ok => { up = ok; }), dog = L.later(again, 12000);
  const change = async () => {
    L.hand = hand; L.done = () => { clearTimeout(dog); L.done = null; L.hand = {}; up(); }; L.retire();
    document.head.querySelector('style').replaceWith(doc.head.querySelector('style')); document.body.replaceChildren(...doc.body.childNodes);
    await import(new URL('main.js?v=' + build, document.baseURI).href); await Promise.race([started, new Promise(ok => L.later(ok, 2500))]);
  };
  try { if (document.startViewTransition && !document.hidden) { const t = document.startViewTransition(change); t.ready.catch(() => {}); t.finished.catch(() => {}); await t.updateCallbackDone; } else await change(); } catch (e) { console.error(e); again(); }
}
/** The new version is on the screen. */
export const settled = () => { if (L && L.done) { S.removeItem('cannonCarry'); L.done(); } };
let last = 0;
/** On the menu. still(): whether the menu is still the screen when the answer comes. */
export async function freshen(still) { if (Date.now() - last < 20000) return; last = Date.now(); const b = await newer(); if (b && await fetched(b) && still()) moveTo(b); }
/** What has to survive, also if the page has to load again. */
export const carry = o => { S.cannonCarry = JSON.stringify({ ...o, at: Date.now() }); };
export function carried() { try { const o = JSON.parse(S.cannonCarry || 'null'); if (!L || !L.done) S.removeItem('cannonCarry'); return o && Date.now() - o.at < 180000 ? o : null; } catch (e) { return null; } }
