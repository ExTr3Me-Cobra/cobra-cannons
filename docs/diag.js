// The play log: what happened on this device, kept so a problem can be looked into afterwards. It is loaded before everything else and
// stands on its own, so it still works when the game does not start. It goes to the "diag" branch of the game's private library, and is
// read with tools/diag.mjs. Never in it: the key, anything typed into a box (only a report the person sends), internet addresses.
// Most of it needs no help from the rest of the game: taps, screens, messages on screen, errors, every web request, every link between devices,
// speed and sound are picked up by themselves, for anything added later too. What only the game knows it says with note(kind, data).
const REPO = 'https://api.github.com/repos/ExTr3Me-Cobra/cobra-cannons-library', BRANCH = 'diag', MAX = 2500, KEPT = 180000, EVERY = 120000;
const box = (() => { try { localStorage.getItem('x'); return localStorage; } catch (e) { return {}; } })(), t0 = Date.now(), realFetch = window.fetch.bind(window);
export const BUILD = new URL(import.meta.url).searchParams.get('v') || 'unstamped';
const session = t0.toString(36) + Math.random().toString(36).slice(2, 5);
let lines = [], part = 0, dropped = 0, sending = false, lastSend = Date.now(), vital = () => ({}), stopUntil = 0;
let done = false; export const on = () => !done && box.cannonLog !== '0';
export function setOn(v) { box.cannonLog = v ? '1' : '0'; if (!v) { lines = []; try { box.removeItem('cannonDiag'); box.removeItem('cannonDiagOld'); } catch (e) {} } }

const scrub = s => { s = String(s); if (box.cannonKey) s = s.split(box.cannonKey).join('[key]'); if (box.libKey) s = s.split(box.libKey).join('[key]'); return s.replace(/(github_pat_|gh[a-z]_)\w+/g, '[key]').replace(/key=[^&\s"']+/g, 'key=[key]').replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, '[ip]'); };
/** Anything, made short enough to keep. */
const brief = (v, deep = 0) => { if (typeof v === 'number') return Math.round(v * 1000) / 1000; if (typeof v === 'string') return scrub(v.slice(0, 400)); if (v == null || typeof v === 'boolean') return v; if (v instanceof Error) return scrub((v.stack && v.stack.includes(v.message) ? v.stack : v.name + ': ' + v.message + '\n' + (v.stack || '')).slice(0, 1200));
  if (typeof v !== 'object') return String(v).slice(0, 80); if (deep > 5) return '...'; if (ArrayBuffer.isView(v)) return '[' + v.length + ' values]'; if (Array.isArray(v)) return v.length > 40 || (v.length > 12 && typeof v[0] === 'number') ? '[' + v.length + ' values]' : v.map(x => brief(x, deep + 1)); const o = {}; for (const k in v) if (!/^(key|sdp|token|authorization)$/i.test(k)) o[k] = brief(v[k], deep + 1); return o; };
export function note(kind, data) { if (kind === 'ready') ready = true; if (!on()) return; try { lines.push([Date.now() - t0, kind, brief(data)]); if (lines.length > MAX) { lines.splice(0, 500); dropped += 500; } if (kind === 'error' || kind === 'stuck') soon(); } catch (e) {} }
/** A small picture of the game, as a data address. Kept whole, and only until it is sent. */
export function pic(why, data) { if (on() && data && lines.filter(l => l[1] === 'pic').length < 30) lines.push([Date.now() - t0, 'pic', { why, data }]); }
/** The game gives a function that says how it is doing; it is asked every few seconds. */
export const vitals = f => { vital = f; };

// ---------------------------------------------------------------- picked up by itself
addEventListener('error', ev => { const el = ev.target, from = el && el !== window && (el.src || el.href || el.currentSrc || el.tagName); if (!from) note('error', ev.error || ev.message || 'an error without a description'); else if (el.tagName === 'SCRIPT') note('error', 'could not load ' + from); else note('web', ['GET ' + String(from).split(/[?#]/)[0], 'failed to load', 0]); }, true);
addEventListener('unhandledrejection', ev => note('error', ev.reason || 'a promise failed'));
for (const k of ['error', 'warn']) { const real = console[k]; console[k] = (...a) => { note('console', [k, ...a]); real.apply(console, a); }; }
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('button,a,[role=button],input,canvas'); if (b) note('tap', (b.id || '') + ' "' + (b.tagName === 'INPUT' ? '' : (b.innerText || '').slice(0, 40).replace(/\s+/g, ' ')) + '"'); }, true);
const said = el => { const t = (el.textContent || '').trim(); if (t && el.said_ !== t) { el.said_ = t; note('says', [el.id, t]); } }, SAYS = '[role=status],[aria-live],#banner,#feed,#mNote,#oText';
new MutationObserver(ms => { for (const m of ms) { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!el) continue; if (m.type === 'attributes') { if (el.hidden !== (m.oldValue !== null) && el.id && (el.classList.contains('screen') || el.id === 'hud')) note('screen', (el.hidden ? 'closed ' : 'open ') + el.id); } else { const s = el.closest(SAYS); if (s) said(s); } } }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['hidden'] });
window.fetch = async (what, opt = {}) => { const from = performance.now(), name = (opt.method || 'GET') + ' ' + String(what.url || what).split(/[?#]/)[0].replace(/^.*\/cobra-cannons-library/, 'library'), took = () => Math.round(performance.now() - from); try { const r = await realFetch(what, opt); if (r.status !== 304) note('web', [name, r.status, took()]); return r; } catch (e) { note('web', [name, 'failed: ' + e.message, took()]); throw e; } };
// Links between devices: how they come about, and every message. What the game plays through "game" notes is only counted here.
const seen = {}, GAME = /^(start|turn|aim|shot|over|ping|fire)$/, message = (way, s) => { let m; try { m = JSON.parse(s); } catch (e) { return; } if (!m) return; seen[way + m.t] = (seen[way + m.t] || 0) + 1; if (!GAME.test(m.t)) note(way, m); };
if (window.RTCDataChannel) { const send = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (s) { if (typeof s === 'string') message('out', s); return send.call(this, s); }; }
if (window.RTCPeerConnection) {
  let count = 0; const watch = (n, ch) => { ch.addEventListener('message', ev => typeof ev.data === 'string' && message('in', ev.data)); for (const k of ['open', 'close', 'error']) ch.addEventListener(k, ev => note('link', [n, 'channel ' + k, ev.error ? ev.error.message : ''])); return ch; };
  window.RTCPeerConnection = class extends RTCPeerConnection {
    constructor(...a) { super(...a); const n = ++count, kinds = {}; this.n_ = n; note('link', [n, 'new']); this.addEventListener('icecandidate', ev => { if (ev.candidate) { const k = (/ typ (\w+)/.exec(ev.candidate.candidate) || [])[1] || '?'; kinds[k] = (kinds[k] || 0) + 1; } else note('link', [n, 'ways found', kinds]); }); this.addEventListener('icecandidateerror', ev => note('link', [n, 'helper server error', ev.errorCode])); this.addEventListener('iceconnectionstatechange', () => note('link', [n, 'ice ' + this.iceConnectionState]));
      this.addEventListener('connectionstatechange', async () => { note('link', [n, this.connectionState]); if (this.connectionState === 'connected') try { const s = await this.getStats(), all = [...s.values()], p = all.find(x => x.type === 'candidate-pair' && x.nominated && x.state === 'succeeded'); if (p) note('link', [n, 'path', { mine: (s.get(p.localCandidateId) || {}).candidateType, theirs: (s.get(p.remoteCandidateId) || {}).candidateType, ms: Math.round((p.currentRoundTripTime || 0) * 1000) }]); } catch (e) {} }); this.addEventListener('datachannel', ev => watch(n, ev.channel)); }
    createDataChannel(...a) { return watch(this.n_, super.createDataChannel(...a)); }
  };
}
for (const t of ['online', 'offline', 'pageshow', 'pagehide', 'orientationchange']) addEventListener(t, () => note('phone', t));
document.addEventListener('webglcontextlost', () => { note('error', 'the 3D picture was lost (webglcontextlost)'); }, true);
document.addEventListener('visibilitychange', () => { note('phone', document.hidden ? 'hidden' : 'shown'); save(); if (document.hidden) send(); });
let frames = 0, worst = 0, before = 0; const beat = now => { const d = now - before; before = now; if (d < 5000) { frames++; worst = Math.max(worst, d); if (d > 400) note('slow', 'the picture stood still for ' + Math.round(d) + ' ms'); } requestAnimationFrame(beat); }; requestAnimationFrame(beat);
setInterval(() => { if (!document.hidden) { let v; try { v = vital(); } catch (e) { v = { broken: String(e) }; } note('pulse', { fps: Math.round(frames / 5), worst: Math.round(worst), ...v, msgs: { ...seen }, mem: performance.memory && Math.round(performance.memory.usedJSHeapSize / 1e6) }); for (const k in seen) delete seen[k]; } frames = worst = 0; save(); if (Date.now() - lastSend > EVERY && lines.length > 5) send(); }, 5000);

// ---------------------------------------------------------------- keeping and sending
const phone = () => ({ name: box.cannonWho || '', dev: box.cannonDev || '', build: BUILD, at: t0, session, app: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches, agent: navigator.userAgent, screen: innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio, whole: screen.width + 'x' + screen.height, cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory, net: navigator.connection && navigator.connection.effectiveType, lang: navigator.language, zone: new Date().getTimezoneOffset(), settings: { music: box.cannonMusic, mute: box.cannonMute } });
let old = null, ready = false; try { if (box.cannonDiag) { box.cannonDiagOld = box.cannonDiag; box.removeItem('cannonDiag'); } old = (window.LIVE && LIVE.hand.log) || JSON.parse(box.cannonDiagOld || 'null'); } catch (e) {}
/** What has not been sent yet is also kept on the device, without pictures: if the phone closes the game, the next start sends it. */
let moved; if (window.LIVE) LIVE.off(() => { moved = 1; save(); if (on()) LIVE.hand.log = { head: phone(), part, dropped, moved, lines: lines.slice() }; done = true; });      // a new version takes over: it sends the rest
function save() { if (!on()) return; try { let keep = lines.filter(l => l[1] !== 'pic'), s; while ((s = JSON.stringify({ head: phone(), part, dropped, moved, lines: keep })).length > KEPT && keep.length > 20) keep = keep.slice(keep.length >> 1); box.cannonDiag = s; } catch (e) {} }
const enc = o => { const u = new TextEncoder().encode(JSON.stringify(o)); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
const api = (path, method, body) => realFetch(REPO + path, { method, body: body && JSON.stringify(body), headers: { Authorization: 'Bearer ' + box.cannonKey, Accept: 'application/vnd.github+json' } });
async function branch() { const t = await (await api('/git/trees', 'POST', { tree: [{ path: 'README.md', mode: '100644', type: 'blob', content: 'Play logs of Cobra Cannon!, for looking into problems. Anything here may be deleted.\n' }] })).json(), c = await (await api('/git/commits', 'POST', { message: 'Play logs', tree: t.sha, parents: [] })).json(); await api('/git/refs', 'POST', { ref: 'refs/heads/' + BRANCH, sha: c.sha }); }
async function put(doc) {
  const h = doc.head, slug = (h.name || 'player').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20), path = `/contents/logs/${new Date(h.at).toISOString().slice(0, 10)}/${slug}~${h.dev || 'new'}~${h.session}~${String(doc.part).padStart(3, '0')}.json`, body = { message: 'Play log', branch: BRANCH, content: enc(doc) };
  for (let n = 0; n < 6; n++) { const r = await api(path, 'PUT', body); if (r.ok) return true; if (r.status === 422) return true; /* there already */ if (r.status === 404 && n < 2) await branch(); else if (r.status === 409) await new Promise(ok => setTimeout(ok, 400 + Math.random() * 1200 * (n + 1))); else { stopUntil = Date.now() + 300000; return false; } } return false;
}
/** Sends what is new. Without a key (only ever played alone) it waits on the device until there is one. */
export async function send() {
  if (sending || !on() || !box.cannonKey || Date.now() < stopUntil) return false; sending = true; lastSend = Date.now(); let ok = false;
  try { if (old) { old.head.name ||= box.cannonWho || ''; if (!old.moved) old.left = true; if (await put(old)) { old = null; box.removeItem('cannonDiagOld'); } }
    const n = lines.length, was = dropped; if (n) { ok = await put({ head: phone(), part, dropped, lines: lines.slice(0, n) }); if (ok) { lines.splice(0, Math.max(0, n - (dropped - was))); part++; save(); } } else ok = true; } catch (e) {} sending = false; return ok;
}
let timer = 0; function soon() { if (!timer) timer = setTimeout(() => { timer = 0; send(); }, Math.max(3000, 30000 - (Date.now() - lastSend))); }
export const peek = () => lines;      // for the tests
note('open', { from: document.referrer ? 'a link' : '', restored: !!old }); setTimeout(() => { if (old) send(); }, 6000);
// The game says "ready" when it has started. If it does not, that is worth knowing at once.
setTimeout(() => { if (!ready) note('error', 'the game did not start within 20 seconds'); }, 20000);
