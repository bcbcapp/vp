/* App VP: mở nhanh nhờ nhớ sẵn trang, và hiện thông báo. Chỉ nhớ giao diện, không nhớ số liệu. */
const KHO = 'vp1', TEP = ['./', 'link.js', 'manifest.json', 'icon-180.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(KHO).then(c => c.addAll(TEP.map(t => new Request(t, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^vp\d/.test(x) && x !== KHO).map(x => caches.delete(x)))).then(() => self.clients.claim())));

/* Hiện ngay bản đã nhớ, đồng thời tải bản mới để dùng cho lần mở sau. */
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const khoa = e.request.mode === 'navigate' ? './' : e.request;
  const moi = fetch(e.request.mode === 'navigate' ? './' : e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(KHO)).put(khoa, r.clone());
    return r;
  });
  e.waitUntil(moi.catch(() => {}));
  e.respondWith(caches.open(KHO).then(c => c.match(khoa)).then(c => c || moi));
});

const trang = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.filter(c => c.url.startsWith(self.registration.scope)));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) {}
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.t || 'App VP', { body: d.b || 'Có tin mới, mở app để xem.', icon: 'icon-180.png', tag: 'vp-' + (d.k || 'moi') }),
    d.n && self.navigator.setAppBadge ? self.navigator.setAppBadge(d.n).catch(() => {}) : null,
    trang().then(l => l.forEach(c => c.postMessage('moi')))
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(trang().then(l => l.length ? (l[0].postMessage('mo'), l[0].focus()) : self.clients.openWindow('./?tab=tr')));
});
