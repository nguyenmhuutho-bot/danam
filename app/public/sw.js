// Service worker: mở app tức thì (lưu khung app trên máy, tải bản mới ngầm), nhận thông báo đẩy, cập nhật số trên icon.
// Khung app: dùng bản đã lưu ngay, đồng thời tải bản mới; có bản mới thì báo trang để lần mở sau dùng bản mới.
// Dữ liệu (/api/*) luôn lấy từ máy chủ.
const C = 'shell-v2';   // 4.30.1: đổi tên để mọi máy bỏ bản lưu cũ đang kẹt
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C && !k.startsWith('doc-chu')) await caches.delete(k);   // doc-chu-*: bộ đọc chữ của Bảo hành khách (~3 MB)
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin === location.origin) {
    if (u.pathname.startsWith('/api/') || u.pathname === '/sw.js' || /^\/(pgs|cai)(\.html)?$/.test(u.pathname) || u.search.includes('google=')) return;
  } else if (!font) return;
  const key = u.origin === location.origin && (u.pathname === '/' || u.pathname === '/index.html') ? '/' : r;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(key), cu = hit && key === '/' ? hit.clone() : null;   // chép TRƯỚC khi trả về: trả rồi thì hit đã bị đọc, clone lỗi, trang cũ kẹt mãi
    if (hit && u.searchParams.has('v') && Date.now() - Date.parse(hit.headers.get('date')) < 864e5) return hit;   // tệp có ?v=: dùng bản trên máy, 1 ngày mới hỏi lại 1 lần (đổi VERSION thì verCheck xoá hết)
    const net = (font ? fetch(r) : fetch(r.url, { cache: 'no-cache' })).then(async res => {
      if (res && (res.ok || res.type === 'opaque')) {
        if (cu) {
          const [a, b] = await Promise.all([cu.text(), res.clone().text()]);
          if (a !== b) (await self.clients.matchAll({ type: 'window' })).forEach(cl => cl.postMessage({ t: 'upd' }));
        }
        await c.put(key, res.clone());
      }
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});

// 4.82: báo máy chủ "điện thoại đã hiện tin" / "đã bấm vào tin" để quản lý theo dõi. d.r = mã riêng của tin gửi cho người này
const bao = (r, b) => r ? fetch('/api/ntheo/hien', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ r, b: b ? 1 : 0 }), keepalive: true }).catch(() => {}) : Promise.resolve();
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: '58250', body: e.data ? e.data.text() : '' }; }
  const jobs = [
    self.registration.showNotification(d.title || '58250', {
      body: d.body || '',
      icon: '/icon-192.png?v=4161',
      badge: '/icon-192.png?v=4161',
      tag: 'n' + (d.id || Date.now()),
      renotify: !!d.urgent,
      requireInteraction: !!d.urgent,
      vibrate: d.urgent ? [200, 100, 200, 100, 400] : undefined,
      data: { url: d.url || '', id: d.id || 0, r: d.r || '' }
    }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage({ t: 'push', id: d.id, urgent: d.urgent, title: d.title, body: d.body })))
  ];
  jobs.push(jobs[0].then(() => bao(d.r)));
  if (typeof d.badge === 'number' && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(d.badge).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '';
  e.waitUntil(bao(e.notification.data && e.notification.data.r, 1));
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) { if ('focus' in c) { c.postMessage({ t: 'open', url: url || '/#tb' }); return c.focus(); } }
    return self.clients.openWindow(url && url !== '/' ? url : '/#tb');
  })());
});
