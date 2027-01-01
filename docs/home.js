// Opened in a phone's browser instead of from the Home Screen: a page that says how to put it there, for the phone and browser it is on,
// the way Cobra Keys does it. A computer never sees it.
const $ = id => document.getElementById(id), ua = navigator.userAgent, SITE = location.origin + location.pathname.replace(/index\.html$/, '');
export const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const inApp = () => navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches);
/** From the Home Screen an iPhone (iOS 26 and later) says the page is shorter than the screen by the height of its status bar, and leaves a bar empty at
 *  the bottom (WebKit bug 313800). This is how much is missing: everything is made that much longer (--gap). It also blurs what is right under the status bar, so there the top starts lower (--down).
 *  A moment later the phone may make the page as long as the screen after all, without a word (no resize), so this is measured again and again, and on a real element: innerHeight is not always what the page gets. */
const rod = document.createElement('div'); rod.style.cssText = 'position:fixed;top:0;bottom:0;left:0;width:0;visibility:hidden;pointer-events:none'; document.body.append(rod);
export const tall = () => rod.offsetHeight;
export function missing() { if (!ios || !inApp() || innerWidth > innerHeight) return 0; const d = Math.max(screen.width, screen.height) - tall(); return d > 15 && d < 80 ? d : 0; }
export const fill = () => { const d = missing(), s = document.documentElement.style; s.setProperty('--gap', d + 'px'); if (d) s.setProperty('--full', Math.max(screen.width, screen.height) + 'px');      /* this stays: it is what makes the phone give the page its full length */ s.setProperty('--down', d ? '20px' : '0px'); return d; };
const get = (box, k) => { try { return box[k] || ''; } catch (e) { return ''; } }, set = (box, k, v) => { try { if (v) box[k] = v; else box.removeItem(k); } catch (e) {} };
let ask = null;      // the browser's own question, where it has one
addEventListener('beforeinstallprompt', ev => { if (!/Android/.test(ua)) return; ev.preventDefault(); ask = ev; $('hNow').hidden = false; });
addEventListener('appinstalled', () => { $('hNow').hidden = true; $('hNote').textContent = 'Added! Close this tab and open Cobra Cannon! from your Home Screen.'; });
const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PIC = { share: line('<path d="M12 15V3M8.500 6.300L12 2.800l3.500 3.500M8 9.500H5.500v11.700h13V9.500H16"/>'), plus: line('<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'), dots: line('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="4"/>'), bars: line('<path d="M4 6.500h16M4 12h16M4 17.500h16"/>') };
/** An invite opened in the browser is kept, so the game still knows it when it is opened from the Home Screen (Android shares this; an iPhone does not). */
export const keepInvite = inv => set(localStorage, 'cannonInvite', inv ? JSON.stringify(inv) : '');
export const keptInvite = () => { try { return JSON.parse(localStorage.cannonInvite || 'null'); } catch (e) { return null; } };
export const needsHome = () => (ios || /Android/.test(ua)) && !inApp() && !get(sessionStorage, 'cannonInBrowser');
/** Shows the page. What it gives back is done only when someone chooses to stay in the browser. */
export function addHome(inv, room) {
  const key = (inv && inv.key) || get(localStorage, 'cannonKey'), name = (inv && inv.name) || get(localStorage, 'cannonWho'), link = SITE + (key ? '#' + (name ? 'name=' + encodeURIComponent(name) + '&' : '') + 'key=' + encodeURIComponent(key) : '');
  const inside = /FBAN|FBAV|Instagram|Snapchat|musical_ly|BytedanceWebview|TikTok|Line\/|MicroMessenger|Messenger|Discord|; wv\)/i.test(ua) || (ios && !/Safari\//.test(ua)), copy = t => `<button class="soft" data-copy>${t}</button>`, steps = [];
  if (inside) steps.push([`Copy the link.${copy('Copy the link')}`], [`Open <b>${ios ? 'Safari' : 'Chrome'}</b>, paste the link at the top and go there.`], ['This page comes up again and shows you the rest.']);
  else if (ios) {
    if (key) steps.push([`Copy your sign-in. You need it one time, in step 5.${copy('Copy my sign-in')}`]);
    steps.push([`Tap <b>Share</b>, the square with the arrow.${/CriOS|FxiOS|EdgiOS/.test(ua) ? ' It is at the top, next to the address.' : ' Not there? Tap <b>•••</b> first, then Share.'}`, PIC.share], ['Scroll down and tap <b>Add to Home Screen</b>.', PIC.plus], ['Tap <b>Add</b> in the top corner, then open Cobra Cannon! from your Home Screen.']);
    if (key) steps.push(['Tap <b>Play</b>. Hold your finger on the <b>Key</b> box, tap <b>Paste</b>, then <b>Sign in</b>.']);
  } else {
    if (/SamsungBrowser/.test(ua)) steps.push(['Tap the <b>three lines</b> in the bottom corner.', PIC.bars], ['Tap <b>Add page to</b> (or <b>Add to</b>), then <b>Home screen</b>.', PIC.plus], ['Tap <b>Add</b> or <b>Install</b>.']);
    else steps.push([`Tap the <b>three dots</b> in the ${/Firefox|EdgA|OPR/.test(ua) ? '' : 'top '}corner of the browser.`, PIC.dots], ['Tap <b>Add to Home screen</b> (some phones say <b>Install app</b>).', PIC.plus], ['Tap <b>Install</b> or <b>Add</b>.']);
    steps.push(['Close this tab and open Cobra Cannon! from your Home Screen.']);
  }
  $('hSteps').innerHTML = steps.map(([t, pic], i) => `<div class="step"><i>${i + 1}</i><div>${t}</div>${pic || ''}</div>`).join('');      // (only the words above, nothing from the link)
  $('hRoom').hidden = !room; $('hRoom').textContent = room ? `You were invited to a room. Open the game from your Home Screen, tap Play and pick the room${/^\d/.test(room) ? '. The code is ' + room : ''}. Already added it? Then just open it.` : ''; $('hNow').hidden = !ask;
  for (const b of $('hSteps').querySelectorAll('[data-copy]')) b.onclick = async () => { const was = b.textContent; try { await navigator.clipboard.writeText(link); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Could not copy. Hold the address bar to copy the link.'; } setTimeout(() => { b.textContent = was; }, 2500); };
  $('hNow').onclick = async () => { const a = ask; if (!a) return; ask = null; $('hNow').hidden = true; try { a.prompt(); if ((await a.userChoice).outcome === 'accepted') $('hNote').textContent = 'It is being added. That takes a few seconds. Then close this tab and open Cobra Cannon! from your Home Screen.'; } catch (e) {} };
  return new Promise(ok => { $('hStay').onclick = () => { set(sessionStorage, 'cannonInBrowser', '1'); ok(); }; });
}
