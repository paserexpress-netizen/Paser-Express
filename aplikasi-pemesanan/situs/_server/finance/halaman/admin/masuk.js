/* Halaman masuk admin, investor, dan mitra. Sandinya diperiksa di server; di HP hanya ada kue sesi yang tidak bisa dibaca skrip. */
(() => {
  const f = document.querySelector('form'), kabar = document.getElementById('kabar'), lihat = document.getElementById('lihat'), kirim = f.querySelector('[type=submit]');
  const bilang = (t) => { kabar.textContent = t; };
  lihat.addEventListener('click', () => { const x = f.sandi.type === 'password'; f.sandi.type = x ? 'text' : 'password'; lihat.textContent = x ? 'Sembunyikan sandi' : 'Tampilkan sandi'; lihat.setAttribute('aria-pressed', x); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); bilang('');
    const nama = f.nama.value.trim(), sandi = f.sandi.value.trim();
    if (!nama || !sandi) { bilang('Isi nama akun dan sandinya dulu.'); (nama ? f.sandi : f.nama).focus(); return; }
    kirim.disabled = true; kirim.textContent = 'Memeriksa…';
    try {
      const r = await fetch('masuk', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Mitra': '1' }, body: JSON.stringify({ nama, sandi }) });
      if (r.ok) { location.reload(); return; }
      if (r.status === 409) { const lain = location.pathname.startsWith('/admin') ? 'mitra' : 'admin'; bilang('Akun ini masuknya lewat paserexpress.web.id/' + lain); kirim.disabled = false; kirim.textContent = 'Masuk'; return; }
      bilang(r.status === 401 || r.status === 400 ? 'Nama akun atau sandinya belum cocok.' : r.status === 503 || r.status === 429 ? 'Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi.' : 'Server sedang gangguan, coba lagi sebentar.');
    } catch (x) { bilang('Tidak ada sambungan internet, coba lagi.'); }
    kirim.disabled = false; kirim.textContent = 'Masuk';
  });
})();
