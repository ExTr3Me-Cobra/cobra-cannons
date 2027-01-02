// Who has the game, and inviting them. Each device writes a small file of its own to the branch `push` of the library. An invite is a file too:
// a job in the library (.github/workflows/invite.yml there) sends it on as a notification, which a page may not do by itself.
import { gh, enc, slugOf, who, device, signedIn, canOnline } from './net.js?v=2701020103';
import { note } from './diag.js?v=2701020103';
const BRANCH = 'push', get = k => { try { return localStorage[k] || ''; } catch (e) { return ''; } }, set = (k, v) => { try { localStorage[k] = v; } catch (e) {} };
export const bells = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const file = async path => { const r = await gh('/contents/' + path + '?ref=' + BRANCH, { ok: [404] }); if (!r.ok) return null; const f = await r.json(); return { sha: f.sha, doc: JSON.parse(decodeURIComponent(escape(atob(f.content.replace(/\s/g, ''))))) }; };
/** Writes a file, over what is there. The branch is busy at times: then once more. */
async function save(path, doc, message) { for (let n = 0; ; n++) { const old = n || path.startsWith('people/') ? await file(path) : null, r = await gh('/contents/' + path, { method: 'PUT', ok: [404, 409, 422], body: { message, branch: BRANCH, content: enc(doc), ...(old ? { sha: old.sha } : {}) } }); if (r.ok) return; if (r.status === 404 || n > 4) throw new Error(r.status === 404 ? 'the key cannot write to the library' : 'the library is busy, try again'); await new Promise(ok => setTimeout(ok, (300 + 300 * n) * (0.5 + Math.random()))); } }
async function subscribe() {
  if (!bells() || Notification.permission !== 'granted') return null; const { doc } = await file('key.json') || { doc: {} }; if (!doc.public) return null;
  const key = Uint8Array.from(atob(doc.public.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey && String(new Uint8Array(sub.options.applicationServerKey)) !== String(key)) { await sub.unsubscribe(); sub = null; }
  return (sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })).toJSON();
}
let busy = null;
/** Puts this player on the list, with where their notifications go if they allowed them. Written only when something changed, or after a week. */
export const enlist = () => busy ||= (async () => {
  if (!canOnline || !signedIn()) return; if (bells()) await navigator.serviceWorker.register('sw.js'); let sub = null, why = ''; try { sub = await subscribe(); } catch (e) { why = e.message; note('bell', e); }
  const path = `people/${slugOf(who())}~${device()}.json`, doc = { name: who(), sub }, now = JSON.stringify([path, doc]), old = get('cannonListed').split('\n'); if (old[0] !== now || Date.now() - (+old[1] || 0) > 7 * 86400000) {
    await save(path, { ...doc, at: Date.now() }, 'Player'); const last = old[0] && JSON.parse(old[0])[0]; if (last && last !== path) { const f = await file(last); if (f) await gh('/contents/' + last, { method: 'DELETE', ok: [404, 409, 422], body: { message: 'Player', branch: BRANCH, sha: f.sha } }); }
    set('cannonListed', now + '\n' + Date.now()); note('bell', sub ? 'listed, with notifications' : 'listed, without notifications'); }
  if (why) throw new Error(why); return !!sub;
})().finally(() => { busy = null; });
/** Everyone else who has the game: { slug, name, on }, one for all devices of a person. */
export async function people() {
  const r = await gh('/git/trees/' + BRANCH + '?recursive=1', { ok: [404, 409] }), tree = r.ok ? (await r.json()).tree || [] : [], mine = slugOf(who()), all = new Map();
  await Promise.all(tree.map(f => /^people\/([^~/]+)~[^/]+\.json$/.exec(f.path)).filter(m => m && m[1] !== mine).map(async ([path, slug]) => { const f = await file(path).catch(() => null); if (!f) return; const p = all.get(slug) || { slug, name: String(f.doc.name || slug).slice(0, 9), on: false }; p.on ||= !!f.doc.sub; all.set(slug, p); }));
  return [...all.values()].sort((a, b) => b.on - a.on || a.name.localeCompare(b.name));
}
export const send = (to, code, room) => save(`invites/${Date.now().toString(36)}~${device()}.json`, { from: who(), to, code, room, at: Date.now() }, 'Invite');
/** The question of the browser itself. It has to follow a tap at once. */
export async function allow() { const said = await Notification.requestPermission(); if (said !== 'granted') return said; const on = await enlist(); return on ? 'on' : 'off'; }
