/* notifikasi HP untuk halaman kurir dan mitra lepas; memakai jalur yang sama dengan Finance. teks = [saat nyala, saat mati] */
export function notifikasi({ S, h, tombol, kabari, gambar, teks }) {
  let notif = '';
  const langganan = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription(), aturNotif = async (aksi, alamat) => { const r = await fetch('api/notif', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Finance': '1' }, body: JSON.stringify({ aksi, alamat }) }); if (!r.ok) throw 0; return r.json(); };
  async function siapNotif() {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), ikon = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    if (!navigator.serviceWorker || !window.PushManager || !window.Notification) notif = ios && !ikon ? 'ikon' : 'tanpa';
    else { notif = Notification.permission === 'denied' ? 'tolak' : 'mati'; try { const q = await (await navigator.serviceWorker.register('sw.js')).pushManager.getSubscription(); if (q && Notification.permission === 'granted') { await aturNotif('tambah', q.endpoint); notif = 'nyala'; } } catch (e) { /* belum pernah dinyalakan */ } }
    gambar();
  }
  async function nyalakan() {
    S.main('ketuk'); notif = 'tunggu'; gambar();
    try {
      const boleh = await Notification.requestPermission(); if (boleh !== 'granted') { notif = boleh === 'denied' ? 'tolak' : 'mati'; gambar(); return; }
      await navigator.serviceWorker.register('sw.js'); const w = await navigator.serviceWorker.ready, { kunci } = await (await fetch('api/notif', { cache: 'no-store' })).json(), b = atob(kunci.replace(/-/g, '+').replace(/_/g, '/')), q = await w.pushManager.getSubscription() || await w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(b, (c) => c.charCodeAt(0)) });
      await aturNotif('tambah', q.endpoint); notif = 'nyala'; S.main('lunas'); kabari('Notifikasi HP ini sudah nyala');
    } catch (e) { notif = 'mati'; S.main('gagal'); kabari('Notifikasi belum bisa dinyalakan, coba lagi'); }
    gambar();
  }
  async function coba() { try { const x = await aturNotif('coba', (await langganan()).endpoint); if (!x.sampai) throw 0; kabari('Contoh notifikasi dikirim ke HP ini'); } catch (e) { S.main('gagal'); kabari('Contohnya belum terkirim, coba lagi'); } }
  async function matikan(diam) { try { const q = await langganan(); if (q) { await aturNotif('hapus', q.endpoint).catch(() => {}); await q.unsubscribe(); } } catch (e) { /* sudah mati */ } notif = 'mati'; if (diam !== true) { gambar(); kabari('Notifikasi HP ini dimatikan'); } }
  const panel = () => (notif && notif !== 'tanpa' ? h('section', {}, h('h2', {}, 'Notifikasi HP'), h('p', {}, { nyala: teks[0], mati: teks[1], tunggu: 'Tekan Izinkan di pertanyaan yang muncul.', tolak: 'Notifikasi diblokir di HP ini. Izinkan lewat pengaturan browser, lalu buka ulang halaman ini.', ikon: 'Di iPhone, tekan Bagikan lalu Tambah ke Layar Utama. Setelah itu buka dari ikonnya untuk menyalakan notifikasi.' }[notif]),
    notif === 'mati' ? tombol('Nyalakan notifikasi', nyalakan, 'utama lebar') : notif === 'nyala' ? h('div', { class: 'baris' }, tombol('Kirim contoh', coba, 'biru'), tombol('Matikan', matikan, 'biru')) : '') : '');
  return { siap: siapNotif, panel, keluar: async () => { if (notif === 'nyala') await matikan(true); } };
}
