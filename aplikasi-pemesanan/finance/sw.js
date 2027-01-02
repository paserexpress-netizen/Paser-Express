/* notifikasi HP. Tidak menyimpan halaman atau data apa pun.
   Dorongannya kosong, jadi jenisnya ditanyakan ke server sendiri; jawabannya hanya jenis, tanpa nama atau nomor siapa pun. */
const TEKS = {
  pesanan: ['Pesanan baru masuk', 'Ketuk untuk cek dan kirim tiketnya.', 'order'],
  daftar: ['Ada pelanggan baru mendaftar', 'Ketuk untuk mencocokkan kode WhatsApp-nya.', 'order'],
  topup: ['Ada top up koin', 'Ketuk untuk mengecek bukti transfernya.', 'order'],
  hapus: ['Admin minta hapus catatan', 'Ketuk untuk menyetujui atau menolaknya.', 'ringkas'],
  terhapus: ['Banyak catatan terhapus', 'Ketuk untuk mengecek. Kalau tidak sengaja, bisa dikembalikan.', 'atur'],
  antar: ['Ada paket untuk diantar', 'Ketuk untuk melihat alamatnya.', ''],
  lepas: ['Ada order untuk kamu', 'Ketuk untuk melihat rutenya, lalu jawab Siap atau Tidak bisa.', ''],
  tarik: ['Ordermu ditarik kantor', 'Ketuk untuk cek sebelum berangkat.', ''],
  sanggup: ['Mitra lepas siap berangkat', 'Ketuk untuk mengabari penumpangnya.', 'order'],
  takbisa: ['Mitra lepas tidak bisa', 'Ketuk untuk mencari unit lain.', 'order'],
  gagal: ['Paket belum berhasil diantar', 'Ketuk untuk melihat alasannya.', 'paket'],
  bukti: ['Paket sudah diantar kurir', 'Ketuk untuk mengirim foto buktinya ke customer.', 'paket'],
  coba: ['Notifikasi HP ini sudah nyala', 'Ini hanya contoh.', ''],
  lain: ['Ada yang perlu dicek', 'Ketuk untuk membuka Paser Express.', '']
};
const jenisnya = async () => {
  try {
    const q = await self.registration.pushManager.getSubscription(), c = new AbortController(), j = setTimeout(() => c.abort(), 8000);
    const r = await fetch('/kabar-hp', { method: 'POST', cache: 'no-store', credentials: 'omit', signal: c.signal, headers: { 'Content-Type': 'application/json', 'X-Kabar': '1' }, body: JSON.stringify({ alamat: q.endpoint }) }), d = await r.json(); clearTimeout(j);
    const L = (d.jenis || []).filter((k) => TEKS[k]); if (L.length) return L;
  } catch (e) { /* sinyal putus: tetap berbunyi dengan teks umum */ }
  return ['lain'];
};
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => e.waitUntil(jenisnya().then((L) => Promise.all(L.map((k) => self.registration.showNotification(TEKS[k][0], { body: TEKS[k][1], icon: 'ikon/ikon-192.png', badge: 'ikon/ikon-192.png', tag: k, renotify: true, lang: 'id', data: TEKS[k][2] }))))));
self.addEventListener('notificationclick', (e) => {
  const ke = e.notification.data || ''; e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => { const c = L.filter((q) => q.url.indexOf(self.registration.scope) === 0)[0]; if (!c) return self.clients.openWindow('./' + (ke && '#' + ke)); if (ke) c.postMessage(ke); return c.focus(); }));
});
