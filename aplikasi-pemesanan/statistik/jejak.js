/* Pencatat kunjungan. Mengambil /jejak.txt supaya tercatat di log server sendiri; tidak ada layanan luar dan tidak ada cookie.
   Yang dikirim hanya jenis kejadian, rute, dan asal kunjungan. Nama, nomor, alamat, dan isi pesan tidak pernah ikut. */
export function pasangJejak(halaman, akar, tuan) {
  const sini = location.hostname;
  let saya = false; try { saya = localStorage.getItem('paser-express-saya') === '1'; } catch (e) { /* mode privat */ }
  if (!tuan || (sini !== tuan && sini !== 'www.' + tuan) || saya) return () => {};
  const catat = (e, isi) => { try { fetch(akar + 'jejak.txt?' + new URLSearchParams(Object.assign({ e }, isi)), { cache: 'no-store', keepalive: true, credentials: 'omit' }).catch(() => {}); } catch (x) { /* hitungan boleh gagal */ } };
  let dari = new URLSearchParams(location.search).get('dari') || '';
  if (!dari && document.referrer) { try { const h = new URL(document.referrer).hostname; if (h !== tuan && h !== 'www.' + tuan) dari = h; } catch (e) { /* alamat aneh */ } }
  catat('buka', { h: halaman, d: dari.slice(0, 60) });
  addEventListener('click', (k) => {
    const a = k.target.closest && k.target.closest('a[href^="https://wa.me/6281255947557"]');
    if (a) catat(/[?&]text=.*Kursi%3A/.test(a.href) && !/sudah%20masuk/.test(a.href) ? 'pesan' : 'chat');
  }, true);
  return catat;
}
