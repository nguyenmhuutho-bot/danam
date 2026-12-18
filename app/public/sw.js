// Service worker: nhận thông báo đẩy, cập nhật số trên icon, mở app khi bấm.
// Không lưu bộ nhớ đệm → app luôn là bản mới nhất.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: '58250', body: e.data ? e.data.text() : '' }; }
  const jobs = [
    self.registration.showNotification(d.title || '58250', {
      body: d.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'n' + (d.id || Date.now()),
      renotify: !!d.urgent,
      requireInteraction: !!d.urgent,
      vibrate: d.urgent ? [200, 100, 200, 100, 400] : undefined,
      data: { url: d.url || '', id: d.id || 0 }
    }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage({ t: 'push', id: d.id, urgent: d.urgent, title: d.title, body: d.body })))
  ];
  if (typeof d.badge === 'number' && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(d.badge).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '';
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) { if ('focus' in c) { c.postMessage({ t: 'open', url: url || '/#tb' }); return c.focus(); } }
    return self.clients.openWindow(url && url !== '/' ? url : '/#tb');
  })());
});
