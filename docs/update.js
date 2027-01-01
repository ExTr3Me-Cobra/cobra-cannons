// New versions come in by themselves. On the menu the page simply loads again. In a match the host's device does it between two turns:
// everyone saves their place (carry), loads the new version, and meets again in the same room, where the match goes on.
import { BUILD, note } from './diag.js?v=2701010239';
const S = (() => { try { sessionStorage.getItem('x'); return sessionStorage; } catch (e) { return null; } })(), wait = ms => new Promise(ok => setTimeout(ok, ms));
const served = async () => (/main\.js\?v=(\d+)/.exec(await (await fetch(location.pathname, { cache: 'reload' })).text()) || [])[1];
/** The number of a newer version, if there is one this page has not tried yet. */
export async function newer() { if (BUILD === 'unstamped' || !S) return ''; try { const now = await served(); return now && now !== BUILD && S.cannonUp !== now ? now : ''; } catch (e) { return ''; } }
/** Loads that version. It waits a little for it, as the site may not hand it to every device at the same moment. */
export async function moveTo(build) { note('update', [BUILD, build]); S.cannonUp = build; for (let n = 0; n < 8; n++) { try { if (await served() === build) break; } catch (e) {} await wait(1000); } location.reload(); }
let last = 0;
/** On the menu. still(): whether the menu is still the screen when the answer comes. */
export async function freshen(still) { if (Date.now() - last < 20000) return; last = Date.now(); const b = await newer(); if (b && still()) moveTo(b); }
/** What has to survive the loading. */
export const carry = o => { S.cannonCarry = JSON.stringify({ ...o, at: Date.now() }); };
export function carried() { try { const o = JSON.parse(S.cannonCarry || 'null'); S.removeItem('cannonCarry'); return o && Date.now() - o.at < 180000 ? o : null; } catch (e) { return null; } }
