/* notifikasi pesanan baru. Tidak menyimpan halaman atau data apa pun. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => e.waitUntil(self.registration.showNotification('Pesanan baru masuk', { body: 'Ketuk untuk cek dan kirim tiketnya.', icon: 'ikon/ikon-192.png', badge: 'ikon/ikon-192.png', tag: 'pesanan', renotify: true, lang: 'id' })));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => { const c = L.filter((q) => q.url.indexOf(self.registration.scope) === 0)[0]; if (!c) return self.clients.openWindow('./#order'); c.postMessage('order'); return c.focus(); }));
});
E
