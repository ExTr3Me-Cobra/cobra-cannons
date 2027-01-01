// Only for invites: shows one that comes in, and opens its room when it is tapped. It keeps nothing of the page, so it never stands between the game and a new version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (err) {} if (!m || typeof m !== 'object') m = {};
  const tag = 'room-' + m.code, show = () => self.registration.showNotification((m.from || 'A friend') + ' invites you', { body: 'Tap to join ' + (m.room || 'the room') + '.', tag, renotify: true, icon: 'icon-192.png', badge: 'badge.png', data: { invite: m } });
  e.waitUntil(windows().then(async all => {
    const open = all.filter(c => c.visibilityState === 'visible'); if (!open.length) return show();
    for (const c of open) c.postMessage({ invite: m });      // the game is open: it asks by itself
    if (!/iPhone|iPad|iPod|Macintosh/.test(self.navigator.userAgent)) return;
    await show(); for (const n of await self.registration.getNotifications({ tag })) n.close();      // an iPhone wants a notification for each one
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const invite = (e.notification.data || {}).invite || {};
  e.waitUntil(windows().then(all => { const c = all.find(c => 'focus' in c); if (c) { c.postMessage({ invite, tapped: true }); return c.focus(); } return self.clients.openWindow('./' + (/^[A-Z0-9]{4}$/.test(invite.code) ? '?room=' + invite.code : '')); }));
});
