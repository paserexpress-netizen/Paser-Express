/* Halaman akun pelanggan: daftar, masuk, tiket travel dan jastip, status paket, promo, dan koin. Satu saldo untuk semuanya. Pemeriksaannya ada di layanan.py. */
export function akun(S) {
  const $ = (id) => document.getElementById(id), angka = (n) => Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+$)/g, '.'), rp = (n) => 'Rp' + angka(n), ADMIN = '6281255947557';
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const WIL = { grogot: 'Tanah Grogot', random: 'Random', longikis: 'Longikis', longkali: 'Longkali', kuaro: 'Kuaro', batuengau: 'Batu Engau', batusopang: 'Batu Sopang' };
  const TAHAP = { jalan: ['Dalam perjalanan', ''], tiba: ['Tiba di kantor Tanah Grogot', 'biru'], diantar: ['Sedang diantar kurir', 'biru'], sampai: ['Sudah sampai', 'hijau'], diambil: ['Sudah diambil di kantor', 'hijau'], selesai: ['Selesai', 'hijau'] };
  const ALIR = { topup: 'Top up', bonus: 'Bonus', pakai: 'Dipakai bayar', kembali: 'Dikembalikan', koreksi: 'Disesuaikan kantor' }, PILIHAN = [20000, 50000, 100000, 200000];
  /* D = data akun dari server, M = yang sedang diisi di layar masuk dan daftar, T = top up yang sedang disiapkan */
  let D = null, luar = false, menu = 'travel', sub = 'masuk', salah = '', sibuk = false, putus = false, yakin = '', buka = '', semua = {}, jeda, jamKabar, tanda = '';
  const M = { nama: '', hp: '', pin: '', pin2: '', lihat: false }, T = { n: 0, ketik: '', foto: '', no: '' };
  const simpan = (k, v, sesi) => { try { const L = sesi ? sessionStorage : localStorage; if (v) L.setItem(k, v); else L.removeItem(k); } catch (e) { /* mode privat atau penuh */ } }, ingat = (k, sesi) => { try { return (sesi ? sessionStorage : localStorage).getItem(k) || ''; } catch (e) { return ''; } };
  const bacaJson = (t) => { try { return JSON.parse(t) || null; } catch (e) { return null; } };
  let W = bacaJson(ingat('paser-akun-daftar')); if (W) { sub = 'daftar'; M.hp = W.hp; } else { M.hp = ingat('paser-akun-hp'); } Object.assign(T, bacaJson(ingat('paser-akun-topup', 1))); if (/^#(travel|paket|koin)$/.test(location.hash)) menu = location.hash.slice(1); else if (/^(travel|paket|koin)$/.test(ingat('paser-akun-menu'))) menu = ingat('paser-akun-menu');
  const simpanT = () => simpan('paser-akun-topup', T.n || T.ketik || T.foto ? JSON.stringify(T) : '', 1);
  /* isinya selalu dipasang sebagai teks, jadi tulisan orang tidak pernah jadi kode */
  const h = (n, a, ...isi) => { const e = document.createElement(n); Object.keys(a || {}).forEach((k) => { if (k.startsWith('on')) e.addEventListener(k.slice(2), a[k]); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); }); isi.flat(9).forEach((x) => { if (x || x === 0) e.append(x.nodeType ? x : document.createTextNode(x)); }); return e; };
  const tombol = (nama, f, kelas, a) => h('button', Object.assign({ type: 'button', class: kelas || '', onclick: f }, a), nama), tautan = (nama, ke, kelas, a) => h('a', Object.assign({ href: ke, class: kelas || 'biru', onclick: () => S.main('kirim') }, a), nama), wa = (teks) => 'https://wa.me/' + ADMIN + '?text=' + encodeURIComponent(teks), LUAR = { target: '_blank', rel: 'noopener' };
  const kabari = (teks) => { clearTimeout(jamKabar); $('kabar').replaceChildren(h('span', {}, teks)); $('kabar').hidden = false; jamKabar = setTimeout(() => { $('kabar').hidden = true; }, 5000); };
  const tgl = (d) => { const x = new Date(d + 'T00:00:00Z'); return HARI[x.getUTCDay()] + ', ' + x.getUTCDate() + ' ' + BULAN[x.getUTCMonth()] + (d.slice(0, 4) === hariIni().slice(0, 4) ? '' : ' ' + d.slice(0, 4)); }, hariIni = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10), waktu = (t) => { const i = new Date(t + 288e5).toISOString(); return tgl(i.slice(0, 10)) + ' jam ' + i.slice(11, 16).replace(':', '.'); };
  const minta = async (jalan, isi) => { const r = await fetch(jalan, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Akun': '1' }, body: JSON.stringify(isi || {}) }); return { k: r.status, ok: r.ok, d: await r.json().catch(() => ({})) }; };
  const rapiHp = (v) => v.replace(/\D/g, '').replace(/^62/, '0').replace(/^8/, '08');
  async function jalankan(f) { if (sibuk) return; sibuk = true; document.body.classList.add('sibuk'); try { await f(); } catch (e) { S.main('gagal'); salah = 'Sinyalnya putus. Tekan sekali lagi.'; } finally { sibuk = false; document.body.classList.remove('sibuk'); gambar(); } }
  const tolak = (teks, k) => { S.main('gagal'); salah = teks; gambar(); const e = k && document.querySelector('[data-k=' + k + ']'); if (e) e.focus(); };

  /* ---- masuk dan daftar ---- */
  function kirimMasuk() {
    const hp = rapiHp(M.hp); if (!/^08\d{7,12}$/.test(hp)) { tolak('Nomor WhatsApp belum benar', 'hp'); return; } if (!/^\d{6}$/.test(M.pin)) { tolak('PIN-nya 6 angka', 'pin'); return; }
    jalankan(async () => {
      const r = await minta('masuk', { hp, pin: M.pin });
      if (r.ok) { salah = ''; M.pin = M.pin2 = ''; W = null; simpan('paser-akun-daftar', ''); simpan('paser-akun-hp', hp); simpan('paser-akun', '1'); S.main('berhasil'); $('kabar').hidden = true; await ambil(); scrollTo(0, 0); return; }
      S.main('gagal'); salah = r.k === 423 ? 'Terlalu banyak PIN salah. Coba lagi ' + (r.d.menit > 90 ? Math.ceil(r.d.menit / 60) + ' jam' : (r.d.menit || 15) + ' menit') + ' lagi.' : r.k === 429 || r.k === 503 ? 'Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi.' : 'Nomor atau PIN belum cocok. Kalau baru mendaftar, tunggu disetujui admin dulu.';
    });
  }
  function kirimDaftar() {
    const hp = rapiHp(M.hp), nama = M.nama.trim(); if (nama.length < 2) { tolak('Isi namamu dulu', 'nama'); return; } if (!/^08\d{7,12}$/.test(hp)) { tolak('Nomor WhatsApp belum benar', 'hp'); return; } if (!/^\d{6}$/.test(M.pin)) { tolak('Buat PIN 6 angka', 'pin'); return; } if (M.pin !== M.pin2) { tolak('Ulangan PIN-nya belum sama', 'pin2'); return; }
    jalankan(async () => {
      const r = await minta('daftar', { nama, hp, pin: M.pin });
      if (r.ok) { salah = ''; M.pin = M.pin2 = ''; W = { id: r.d.id, kode: r.d.kode, hp, nama, buka: 0 }; simpan('paser-akun-daftar', JSON.stringify(W)); S.main('tiket'); tunggu(); return; }
      S.main('gagal'); salah = r.d.kode === 'pin_mudah' ? 'PIN itu terlalu mudah ditebak. Jangan angka berurutan atau kembar.' : r.d.kode === 'quota_exceeded' ? 'Nomor ini sudah beberapa kali mendaftar hari ini. Chat admin saja ya.' : r.k === 429 || r.k === 503 ? 'Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi.' : 'Ada isian yang belum benar. Cek lagi ya.';
    });
  }
  let jamTunggu;
  async function tunggu() {
    clearTimeout(jamTunggu); if (!W || D || document.hidden) return;
    try {
      const r = await minta('api/status', { id: W.id }); if (!W || D) return;
      if (r.ok && r.d.status !== 'tunggu') { const s = r.d.status; if (s === 'setuju') { sub = 'masuk'; M.hp = W.hp; simpan('paser-akun-hp', W.hp); S.main('berhasil'); kabari('Akunmu sudah disetujui. Masuk dengan PIN-mu.'); } else { S.main('mundur'); salah = s === 'habis' ? 'Kodenya sudah lewat dua hari. Daftar sekali lagi ya.' : 'Pendaftaran tadi belum disetujui. Pastikan kodenya dikirim dari nomor yang didaftarkan.'; M.hp = W.hp; M.nama = W.nama; } W = null; simpan('paser-akun-daftar', ''); gambar(); return; }
    } catch (e) { /* sinyal putus: dicoba lagi */ }
    jamTunggu = setTimeout(tunggu, 7000);
  }
  const isian = (k, nama, a) => { const i = h('input', Object.assign({ type: 'text', 'data-k': k }, a)); i.value = M[k]; i.addEventListener('input', () => { if (/^pin/.test(k)) i.value = i.value.replace(/\D/g, '').slice(0, 6); M[k] = i.value; }); return h('label', { class: 'isian' }, h('span', {}, nama), i); };
  const pin = (k, nama, baru) => isian(k, nama, { type: M.lihat ? 'text' : 'password', inputmode: 'numeric', maxlength: 6, autocomplete: baru ? 'new-password' : 'current-password' });
  function pintuLuar() {
    if (W && sub === 'daftar') return [h('section', { class: 'form' }, h('h2', {}, 'Kirim kode ini ke admin'), h('p', { class: 'kode', 'aria-label': 'Kode ' + W.kode }, W.kode), h('p', { class: 'ket' }, 'Kirim dari WhatsApp nomor ', h('b', {}, W.hp), '. Dari situ admin tahu nomornya memang punyamu.'),
      tautan('Kirim kode lewat WhatsApp', wa('Halo admin Paser Express, saya mendaftar akun pelanggan.\nNama: ' + W.nama + '\nNomor: ' + W.hp + '\nKode: ' + W.kode), 'utama', LUAR), h('p', { class: 'putar', role: 'status' }, 'Menunggu disetujui admin. Halaman ini boleh ditutup, nanti tinggal masuk.'), tombol('Ganti nomor atau daftar ulang', () => { S.main('mundur'); M.hp = W.hp; M.nama = W.nama; W = null; simpan('paser-akun-daftar', ''); gambar(); }, 'teks'))];
    const d = sub === 'daftar', kirim = d ? kirimDaftar : kirimMasuk;
    return [h('section', { class: 'sambut' }, h('h1', {}, 'Satu akun, satu saldo'), h('p', {}, 'Untuk travel, jastip, dan transit paket.')),
      h('form', { class: 'form', novalidate: '', onsubmit: (e) => { e.preventDefault(); kirim(); } }, h('div', { class: 'segmen', role: 'group', 'aria-label': 'Masuk atau daftar' }, [['masuk', 'Masuk'], ['daftar', 'Daftar']].map(([k, nama]) => tombol(nama, () => { S.main('pilih', 3); sub = k; salah = ''; gambar(); }, '', { 'aria-pressed': sub === k }))),
        d && isian('nama', 'Nama', { autocomplete: 'name', maxlength: 60 }), isian('hp', 'Nomor WhatsApp', { type: 'tel', inputmode: 'tel', autocomplete: 'username', maxlength: 20, placeholder: '08' }), pin('pin', d ? 'Buat PIN, 6 angka' : 'PIN, 6 angka', d), d && pin('pin2', 'Ulangi PIN', true),
        tombol(M.lihat ? 'Sembunyikan PIN' : 'Tampilkan PIN', () => { M.lihat = !M.lihat; S.main('ketuk'); gambar(); }, 'teks', { 'aria-pressed': M.lihat }), salah && h('p', { class: 'salah', role: 'alert' }, salah), h('button', { type: 'submit', class: 'utama' }, d ? 'Daftar' : 'Masuk'),
        h('p', { class: 'ket' }, d ? 'Sudah punya akun tapi lupa PIN? Daftar lagi dengan nomor yang sama. Saldo koinnya tetap.' : 'Lupa PIN? Pilih Daftar dan pakai nomor yang sama. Saldo koinnya tetap.')),
      h('section', {}, h('h2', {}, 'Yang kamu dapat'), h('ul', { class: 'poin' }, ['Cek resi dan foto paketmu sendiri', 'Tiket travel dan jastip tersimpan di satu tempat', 'Bonus koin dari transaksi yang selesai', 'Koin bisa dipakai bayar perjalanan atau ongkir'].map((x) => h('li', {}, x)))), h('div', { class: 'baris' }, tautan('Pesan travel', '/pesan/'), tautan('Transit paket', '/pesan/?main=paket'))];
  }

  /* ---- bayar sisa dengan koin ---- */
  function bayarKoin(q) {
    if (!q.sisa || q.web) return '';
    if (!q.bisa) return h('p', { class: 'ket' }, q.kira ? 'Ongkirnya masih perkiraan. Bisa dibayar koin setelah ditimbang di kantor.' : q.cod ? 'Paket COD dibayar lewat rekening yang dikirim admin.' : 'Pembayarannya lewat admin ya.');
    const n = Math.min(q.sisa, D.saldo); if (!n) return tombol('Top up untuk bayar pakai koin', () => pindah('koin'), 'biru lebar');
    return yakin === q.id ? h('div', { class: 'yakin', role: 'group', 'aria-label': 'Pastikan bayar pakai koin' }, h('p', {}, 'Pakai ', h('b', {}, angka(n) + ' koin'), n < q.sisa ? '? Sisanya ' + rp(q.sisa - n) + ' dibayar seperti biasa.' : '? Tagihannya langsung lunas.'), h('div', { class: 'baris' }, tombol('Tidak jadi', () => { S.main('mundur'); yakin = ''; gambar(); }, 'biru'), tombol('Bayar sekarang', () => jalankan(async () => {
      const r = await minta('api/bayar', { id: q.id, jumlah: n }); if (r.k === 401) { keluarkan(); return; } yakin = ''; if (r.ok) { terima(r.d); S.main('lunas'); kabari(angka(n) + ' koin terpakai'); } else { S.main('gagal'); kabari('Tagihannya baru saja berubah. Cek lagi ya.'); await ambil(); }
    }), 'utama'))) : tombol('Bayar ' + angka(n) + ' pakai koin', () => { S.main('ketuk'); yakin = q.id; gambar(); }, 'utama lebar');
  }
  const uang = (q) => (q.total ? h('div', { class: q.sisa ? 'tagih' : 'lunas' }, h('span', {}, q.sisa ? 'Belum dibayar' : 'Lunas', q.kn ? h('small', {}, (q.sisa ? 'Sudah dipotong ' : 'Termasuk ') + angka(q.kn) + ' koin') : ''), h('b', {}, rp(q.sisa || q.total))) : ''), rinci = (L) => h('dl', {}, L.filter((x) => x[1]).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
  const foto = (q, nama) => { if (!q.foto.length) return ''; const x = buka === q.id; return h('div', { class: 'foto' + (x ? ' besar' : '') }, (x ? q.foto : q.foto.slice(0, 4)).map((k, i) => h('button', { type: 'button', 'aria-label': (x ? 'Kecilkan foto ' : 'Lihat foto ') + (i + 1) + ' ' + nama, onclick: () => { S.main('ketuk'); buka = x ? '' : q.id; gambar(); } }, h('img', { src: '/foto/' + k, alt: '', loading: 'lazy' }))), !x && q.foto.length > 4 && h('span', {}, '+' + (q.foto.length - 4))); };
  const bagian = (kunci, L, kartu, kosong) => { const n = semua[kunci] ? 99 : 5; return L.length ? [...L.slice(0, n).map(kartu), L.length > n && tombol('Tampilkan semua, ' + L.length, () => { S.main('ketuk'); semua[kunci] = 1; gambar(); }, 'biru lebar')] : kosong; };

  function kartuTiket(q) {
    const judul = (q.jst ? 'Jastip ' : '') + q.asal + ' ke ' + q.tuj, st = q.web ? ['Menunggu admin', 'baru'] : q.lewat ? ['Selesai', 'oke'] : q.sisa ? ['Belum lunas', 'baru'] : ['Siap', 'oke'];
    return h('article', { 'aria-label': judul + ', ' + tgl(q.d) }, h('div', { class: 'atas' }, h('h2', {}, judul), h('span', { class: st[1] }, st[0])), h('p', { class: 'waktu' }, tgl(q.d) + (q.jam ? ' jam ' + q.jam : '')),
      rinci([['Nomor', q.ref], [q.jst ? 'Barang' : 'Kursi', q.jst ? q.brg : q.krs || (q.org > 1 ? q.org + ' orang' : '')], [q.jst ? 'Penerima' : 'Penumpang', q.jst ? q.pnm : q.nama], ['Jemput', q.jpt], ['Antar', q.trn]]), foto(q, judul), uang(q), q.web ? h('p', { class: 'ket' }, 'Admin sedang mengecek pesanan ini.') : '', bayarKoin(q));
  }
  function kartuPaket(q) {
    const s = TAHAP[q.tahap], i = ['jalan', 'tiba', 'diantar'].indexOf(q.tahap);
    return h('article', { 'aria-label': 'Paket ' + (q.ref || q.nama) + ', ' + s[0] }, h('div', { class: 'atas' }, h('h2', {}, s[0]), h('span', {}, tgl(q.d))), h('div', { class: 'jalur', 'aria-hidden': 'true' }, [0, 1, 2].map((n) => h('i', { class: i < 0 || n <= (i === 2 ? 1 : i) ? 'isi' : '' }))), q.w ? h('p', { class: 'ket' }, waktu(q.w)) : '',
      rinci([['Resi', q.ref], ['Atas nama', q.nama], ['Tujuan', WIL[q.wil] || ''], ['Berat', q.kg ? String(q.kg).replace('.', ',') + ' kg' : '']]), foto(q, 'paket ' + (q.ref || q.nama)), uang(q), bayarKoin(q));
  }
  function promo() {
    if (!D.promo.length && !D.info) return h('section', {}, h('h2', {}, 'Promo'), h('p', {}, 'Lima tiket lunas di rute dan jam yang sama selama Januari 2027, dapat satu tiket gratis. Hitungannya muncul di sini.'));
    return h('section', {}, h('h2', {}, 'Promo'), D.info && h('p', { class: 'info' }, D.info), D.promo.map((q) => h('div', { class: 'kumpul' }, h('h3', {}, q.batas ? 'Dapat 1 tiket gratis' : q.n + ' dari ' + q.perlu + ' tiket'), h('div', { class: 'titik', role: 'img', 'aria-label': Math.min(q.n, q.perlu) + ' dari ' + q.perlu + ' tiket terkumpul' }, Array.from({ length: q.perlu }, (_, i) => h('i', { class: i < q.n ? 'isi' : '' }))), h('p', {}, q.rute + (q.batas ? '. Dipakai paling lambat ' + tgl(q.batas) + ', kabari admin.' : '') + (q.belum ? '. ' + q.belum + ' tiket belum lunas, belum dihitung.' : '')))));
  }

  /* ---- top up ---- */
  function qris() {
    const q = D.qris; if (q === false) return ''; if (!q || !q.bit) return h('img', { src: '/pesan/qris-paser-express.jpg', alt: 'QRIS Paser Express' });
    const u = 8, c = h('canvas', { role: 'img', 'aria-label': 'QRIS ' + q.nama }), x = c.getContext('2d'); c.width = c.height = q.sisi * u + 64; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.width); x.fillStyle = '#000';
    for (let n = 0; n < q.sisi * q.sisi; n++) if (parseInt(q.bit[n >> 2], 16) >> 3 - n % 4 & 1) x.fillRect(32 + n % q.sisi * u, 32 + Math.floor(n / q.sisi) * u, u, u); return h('div', {}, c, h('p', {}, 'QRIS ' + q.nama));
  }
  async function ambilFoto(f) {
    if (!f) return; try {
      const url = URL.createObjectURL(f), g = await new Promise((ya, no) => { const i = new Image(); i.onload = () => ya(i); i.onerror = no; i.src = url; }); const s = Math.min(1, 1600 / Math.max(g.naturalWidth, g.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(g.naturalWidth * s)); c.height = Math.max(1, Math.round(g.naturalHeight * s)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let m = .82, d = c.toDataURL('image/jpeg', m); while (d.length > 12e5 && m > .3) { m -= .13; d = c.toDataURL('image/jpeg', m); } T.foto = d; salah = ''; simpanT(); S.main('tambah', 3); gambar();
    } catch (e) { tolak('Gambar itu tidak bisa dibuka. Pilih foto lain.'); }
  }
  function kirimTopup() {
    if (!T.n) { tolak('Pilih atau isi jumlahnya dulu'); return; } if (T.n < D.min || T.n > D.maks) { tolak('Top up mulai ' + rp(D.min) + ' sampai ' + rp(D.maks)); return; } if (!T.foto) { tolak('Pilih foto bukti transfernya dulu'); return; }
    if (!T.no) { T.no = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghijklmnopqrstuvwxyz012345'[b & 31]).join(''); simpanT(); }
    jalankan(async () => {
      const r = await minta('api/topup', { jumlah: T.n, no: T.no, foto: T.foto.split(',')[1] }); if (r.k === 401) { keluarkan(); return; }
      if (r.ok) { Object.assign(T, { n: 0, ketik: '', foto: '', no: '' }); simpanT(); salah = ''; terima(r.d); S.main('lunas'); kabari('Terkirim. Koinnya masuk setelah admin mengecek.'); scrollTo({ top: 0, behavior: 'smooth' }); }
      else { S.main('gagal'); salah = r.d.kode === 'quota_exceeded' ? 'Top up sebelumnya masih dicek. Tunggu itu dulu ya.' : 'Belum terkirim. Cek jumlah dan fotonya, lalu coba lagi.'; }
    });
  }
  function topup() {
    const I = h('input', { type: 'text', inputmode: 'numeric', 'data-k': 'jumlah', maxlength: 11, placeholder: 'Mulai ' + angka(D.min) }), F = h('input', { type: 'file', accept: 'image/*', 'data-k': 'bukti' }), ada = T.n >= D.min, bayar = [D.rek, D.qris !== false].filter(Boolean).length; I.value = T.ketik; F.addEventListener('change', () => ambilFoto(F.files[0]));
    I.addEventListener('input', () => { const n = +I.value.replace(/\D/g, ''), lama = T.n >= D.min; T.n = n; T.ketik = n ? angka(n) : ''; I.value = T.ketik; T.no = ''; simpanT(); if ((n >= D.min) !== lama || n >= D.min) gambar(); });
    return h('section', { class: 'form', 'aria-label': 'Top up koin' }, h('h2', {}, 'Top up koin'), h('p', { class: 'ket' }, '1 koin = Rp1. Hanya untuk bayar layanan Paser Express, tidak bisa diuangkan.'),
      h('div', { class: 'chip', role: 'group', 'aria-label': 'Jumlah top up' }, PILIHAN.map((n) => tombol(angka(n), () => { S.main('pilih', 3); T.n = n; T.ketik = angka(n); T.no = ''; salah = ''; simpanT(); gambar(); }, T.n === n ? 'nyala' : 'biru', { 'aria-pressed': T.n === n }))), h('label', { class: 'isian' }, h('span', {}, 'Jumlah lain, rupiah'), I),
      ada && h('div', { class: 'qris' }, h('h3', {}, 'Bayar ' + rp(T.n) + ' lewat ' + (bayar > 1 ? 'salah satu' : D.rek ? 'transfer' : 'QRIS')), D.rek && h('p', { class: 'rek' }, D.rek), qris(), !bayar && h('p', {}, 'Tanya admin rekeningnya dulu.')),
      ada && h('label', { class: 'pilihfoto' }, T.foto ? h('img', { src: T.foto, alt: 'Bukti transfer yang dipilih' }) : '', h('span', {}, T.foto ? 'Ganti foto bukti' : 'Pilih foto bukti transfer'), F), salah && h('p', { class: 'salah', role: 'alert' }, salah), ada && tombol('Kirim bukti transfer', kirimTopup, 'utama'));
  }
  function koin() {
    const K = D.topup.filter((q) => q.status !== 'masuk');
    return [K.length ? h('section', {}, h('h2', {}, 'Top up terakhir'), h('ul', { class: 'selesai' }, K.map((q) => h('li', { class: 'dua' }, h('div', {}, h('b', {}, q.status ? 'Ditolak' : 'Sedang dicek admin'), h('span', {}, waktu(q.w * 1000) + (q.ket ? '. ' + q.ket : ''))), h('b', {}, rp(q.n)))))) : '', topup(), D.persen ? h('section', {}, h('h2', {}, 'Bonus koin ' + String(D.persen).replace('.', ',') + '%'), h('p', {}, 'Dari transaksi yang sudah lunas, masuk sendiri setelah perjalanan atau paketnya selesai. Harga barang COD tidak dihitung.')) : '',
      h('section', {}, h('h2', {}, 'Riwayat koin'), D.riwayat.length ? h('ul', { class: 'selesai' }, D.riwayat.slice(0, semua.koin ? 99 : 8).map((q) => h('li', { class: 'dua' }, h('div', {}, h('b', {}, ALIR[q.jenis] || q.jenis), h('span', {}, tgl(q.w.slice(0, 10)) + (q.ket ? ', ' + q.ket : ''))), h('b', { class: q.n < 0 ? '' : 'plus' }, (q.n < 0 ? '−' : '+') + angka(q.n)))), D.riwayat.length > 8 && !semua.koin && tombol('Tampilkan semua', () => { S.main('ketuk'); semua.koin = 1; gambar(); }, 'teks')) : h('p', {}, 'Belum ada. Koin pertama datang dari top up atau bonus transaksi.'))];
  }
  function pindah(k) { S.main('pilih', 3); menu = k; salah = ''; yakin = ''; simpan('paser-akun-menu', k); history.replaceState(null, '', '#' + k); gambar(); scrollTo(0, 0); }

  function gambar() {
    const e = document.activeElement, dlm = e && $('isi').contains(e), fk = dlm && e.dataset.k, fl = dlm && e.getAttribute('aria-label') || '', ft = dlm && e.textContent, pos = fk && /text|tel|password/.test(e.type) ? e.selectionStart : null, diM = e && $('menu').contains(e) && e.textContent;
    document.body.classList.toggle('luar', !D); $('keluar').hidden = !D; $('menu').hidden = !D; $('siapa').textContent = D ? D.nama : '';
    if (!D) { if (luar) $('isi').replaceChildren(...pintuLuar().filter(Boolean)); } else {
      $('menu').replaceChildren(...[['travel', 'Travel'], ['paket', 'Paket'], ['koin', 'Koin']].map(([k, n]) => tombol(n, () => pindah(k), '', { 'aria-pressed': menu === k })));
      const A = D.tiket.filter((q) => !q.lewat), B = D.tiket.filter((q) => q.lewat), kosong = (judul, teks, nama, ke) => h('section', { class: 'kosong' }, h('h2', {}, judul), h('p', {}, teks), tautan(nama, ke, 'utama lebar'));
      $('isi').replaceChildren(...[putus && h('p', { class: 'putus', role: 'status' }, 'Sinyal putus. Yang tampil ini data terakhir.'), h('section', { class: 'saldo' }, h('div', {}, h('span', {}, 'Saldo koin'), h('b', {}, angka(D.saldo))), menu !== 'koin' && tombol('Top up', () => pindah('koin'))),
        ...(menu === 'travel' ? [bagian('tiket', A, kartuTiket, kosong('Belum ada tiket aktif', 'Tiket travel dan jastip yang dipesan dengan nomor ' + D.hp + ' muncul di sini.', 'Pesan travel', '/pesan/')), A.length && tautan('Pesan travel lagi', '/pesan/', 'biru lebar'), promo(), B.length && h('h2', { class: 'judul' }, 'Yang sudah lewat'), B.length && bagian('lewat', B, kartuTiket)]
          : menu === 'paket' ? [bagian('paket', D.paket, kartuPaket, kosong('Belum ada paket', 'Paket yang dicatat admin dengan nomor ' + D.hp + ' muncul di sini, lengkap dengan statusnya.', 'Cara kirim lewat transit', '/pesan/?main=paket')), D.paket.length && tautan('Kirim paket lagi', '/pesan/?main=paket', 'biru lebar'), D.info && h('section', {}, h('h2', {}, 'Promo'), h('p', { class: 'info' }, D.info))] : koin())].flat(3).filter(Boolean));
    }
    /* yang sedang diketik atau ditekan tetap terpilih */
    const L = [...document.querySelectorAll('#isi button,#isi input,#menu button')], q = fk ? L.filter((x) => x.dataset.k === fk)[0] : fl ? L.filter((x) => x.getAttribute('aria-label') === fl)[0] : ft || diM ? L.filter((x) => x.textContent === (ft || diM))[0] : null; if (q) { q.focus({ preventScroll: true }); if (pos !== null) try { q.setSelectionRange(pos, pos); } catch (x) { /* bukan isian teks */ } }
  }
  function terima(d) {
    const lama = D; D = d; luar = false; const t = JSON.stringify(d) + hariIni(), beda = t !== tanda || putus; tanda = t; putus = false; simpan('paser-akun', '1');
    if (lama && !sibuk && d.saldo > lama.saldo) { S.main('koin'); kabari('+' + angka(d.saldo - lama.saldo) + ' koin masuk'); } if (beda) gambar();
  }
  function keluarkan() { D = null; luar = true; tanda = ''; simpan('paser-akun', ''); gambar(); tunggu(); }
  async function ambil() {
    clearTimeout(jeda);
    try { const r = await fetch('api/data', { cache: 'no-store' }); if (r.status === 401) { if (D || !luar) keluarkan(); return; } if (!r.ok) throw 0; terima(await r.json()); }
    catch (e) { if (D && !putus) { putus = true; gambar(); } else if (!D && !luar) document.querySelector('.tunggu').textContent = 'Belum tersambung, mencoba lagi…'; }
    clearTimeout(jeda); if (!document.hidden) jeda = setTimeout(ambil, D ? 15000 : 5000);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (D || !luar) ambil(); else tunggu(); }); addEventListener('online', () => (D || !luar ? ambil() : tunggu()));
  $('keluar').addEventListener('click', async () => { S.main('mundur'); try { await minta('keluar'); } catch (e) { kabari('Sinyal putus, belum keluar. Coba lagi.'); return; } Object.assign(T, { n: 0, ketik: '', foto: '', no: '' }); simpanT(); sub = 'masuk'; salah = ''; keluarkan(); });
  /* yang belum pernah masuk tidak perlu bertanya ke server dulu */
  if (ingat('paser-akun')) ambil(); else keluarkan();
}
