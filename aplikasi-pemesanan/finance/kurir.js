/* Halaman kurir antar. Yang tampil: paket yang menunggu diambil kurir, dan paket yang dibawa akun ini; penyaringan dan pemeriksaannya ada di layanan.py. */
import { titip } from './titip.js';
export function kurir(S) {
  const $ = (id) => document.getElementById(id), rp = (n) => 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '.');
  const WIL = { grogot: 'Tanah Grogot', random: 'Random', longikis: 'Longikis', longkali: 'Longkali', kuaro: 'Kuaro', batuengau: 'Batu Engau', batusopang: 'Batu Sopang' };
  const ALASAN = ['Tidak ada orang di rumah', 'Alamat tidak ketemu', 'Nomor tidak bisa dihubungi', 'Minta diantar lain waktu', 'Belum bisa bayar'];
  const TAUTAN = /https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com|(?:www\.)?google\.(?:com|co\.id)\/maps)[^\s<>"]*/i;
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], CARA = { tf: 'QRIS atau transfer', belum: 'belum bayar' }, kini = () => new Date(Date.now() + 288e5).toISOString().slice(0, 7);
  /* R = riwayat satu bulan dari server, hariR = tanggal yang dipilih di grafik */
  let menu = 'antar', bln = kini(), R = null, hariR = '', cariR = '', gagalR = false, banyakR = 30, mintaR = 0;
  let D = null, buka = '', sibuk = false, putus = false, notif = '', jeda, jamKabar;
  /* foto bukti antar per tujuan, dipegang di sini sampai terkirim */
  const BUKTI = {}; let T9 = null; const kunciBukti = (t) => t.P.map((p) => p.id).join('|');
  /* isinya selalu dipasang sebagai teks, jadi tulisan customer tidak pernah jadi kode */
  const h = (n, a, ...isi) => { const e = document.createElement(n); Object.keys(a || {}).forEach((k) => { if (k.startsWith('on')) e.addEventListener(k.slice(2), a[k]); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); }); isi.flat(9).forEach((x) => { if (x || x === 0) e.append(x.nodeType ? x : document.createTextNode(x)); }); return e; };
  const tombol = (nama, f, kelas, a) => h('button', Object.assign({ type: 'button', class: kelas || '', onclick: f }, a), nama);
  const tautan = (nama, ke, kelas, a) => h('a', Object.assign({ href: ke, class: kelas || '', onclick: () => S.main('kirim') }, a), nama);
  const jam = (t) => new Date(t + 288e5).toISOString().slice(11, 16).replace(':', '.'), hariIni = (t) => new Date(t + 288e5).toISOString().slice(0, 10) === new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  const kabari = (teks, batal) => { clearTimeout(jamKabar); $('kabar').replaceChildren(h('span', {}, teks), batal ? tombol('Urungkan', batal) : ''); $('kabar').hidden = false; jamKabar = setTimeout(() => { $('kabar').hidden = true; }, batal ? 9000 : 4500); };

  /* paket untuk nomor dan alamat yang sama jadi satu tujuan */
  const tujuan = () => { const T = {}, L = []; D.antar.forEach((p) => { const k = (p.hp || p.id) + '|' + p.alm; if (!T[k]) L.push(T[k] = { k, P: [] }); T[k].P.push(p); }); L.forEach((t) => { t.sisa = t.P.reduce((a, p) => a + p.sisa, 0); t.gagal = (t.P.filter((p) => p.gga)[0] || {}).gga || ''; }); return L.sort((a, b) => !!a.gagal - !!b.gagal); };
  /* minta diantar tapi belum dibawa siapa pun: tampil di semua kurir sampai ada yang mengambil */
  const menunggu = () => { const T = {}, L = []; (D.tunggu || []).forEach((p) => { const k = p.grup + p.siap; if (!T[k]) L.push(T[k] = { k, P: [], siap: p.siap }); T[k].P.push(p); }); return L.sort((a, b) => b.siap - a.siap); };
  const kartuTunggu = (t) => { const p = t.P[0], alm = (t.P.filter((q) => q.alm)[0] || {}).alm || '', ids = t.P.map((q) => q.id), sisa = t.P.reduce((a, q) => a + q.sisa, 0);
    return h('article', { 'aria-label': 'Menunggu diambil, ' + p.nama }, h('div', { class: 'atas' }, h('h2', {}, p.nama || 'Tanpa nama'), h('span', {}, WIL[p.wil] || '')),
      h('p', { class: 'alamat' }, alm.replace(TAUTAN, '').trim() || (alm ? 'Lokasinya ada di peta.' : 'Alamat belum ada. Setelah diambil, tanya customer lewat Chat.')),
      h('ul', {}, t.P.map((q) => h('li', {}, (q.resi || 'Tanpa resi') + (q.kg > 1 ? ', ' + String(q.kg).replace('.', ',') + ' kg' : ''))), sisa ? h('li', {}, 'Tagih ke customer ' + rp(sisa)) : h('li', {}, 'Sudah lunas')),
      fotoPaket(t.P, 't' + t.k),
      t.siap ? tombol('Ambil, saya yang antar', () => kirim({ ids, aksi: 'ambil' }, 'Masuk ke daftar antarmu', 'sampai', () => kirim({ ids, aksi: 'lepas' }, 'Dilepas, kurir lain bisa mengambil', 'mundur')), 'utama lebar') : h('p', { class: 'awas' }, 'Belum tiba di kantor. Bisa diambil setelah tiba.')); };
  const peta = (p) => { const m = (p.alm || '').match(TAUTAN); return m ? m[0] : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.alm.replace(/\s+/g, ' ').trim(), p.wil === 'random' ? '' : WIL[p.wil], 'Kabupaten Paser'].filter(Boolean).join(', ')); };
  const nomor = (hp) => hp.replace(/\D/g, '').replace(/^0/, '62');
  const chat = (t) => { const p = t.P[0], n = t.P.length; return 'https://wa.me/' + nomor(p.hp) + '?text=' + encodeURIComponent(['Halo Kak ' + p.nama + ',', 'Saya kurir Paser Express. ' + (n > 1 ? n + ' paket' : 'Paket') + (p.alm ? ' Kakak saya antar sekarang.' : ' Kakak akan saya antar. Boleh kirim alamat lengkap dan lokasi Google Maps-nya, Kak?'), '', t.P.map((q) => (n > 1 ? '- ' : 'Nomor resi: ') + (q.resi || 'tanpa resi')).join('\n')].concat(t.sisa ? ['', 'Yang belum dibayar: *' + rp(t.sisa) + '*. Bisa tunai atau QRIS.'] : [], ['', p.alm ? 'Mohon ditunggu ya Kak.' : 'Terima kasih Kak.']).join('\n')); };

  /* satu isian berkas di luar daftar, supaya tidak ikut hilang saat daftarnya diperbarui selagi kamera terbuka */
  const berkas = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: '', 'aria-label': 'Foto bukti antar' }); let untuk = ''; document.body.append(berkas);
  const potret = (t) => { S.main('ketuk'); untuk = kunciBukti(t); berkas.value = ''; berkas.click(); };
  /* digambar ulang di HP: lebih kecil, dan lokasi di dalam fotonya tidak ikut */
  const kecilkan = (f) => new Promise((ya, tidak) => { const u = URL.createObjectURL(f), g = new Image(); g.onerror = () => { URL.revokeObjectURL(u); tidak(Error('gambar')); }; g.onload = () => {
    const k = Math.min(1, 1400 / Math.max(g.naturalWidth, g.naturalHeight)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(g.naturalWidth * k); c.height = Math.round(g.naturalHeight * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    const coba = (m) => c.toBlob((b) => { if (!b) tidak(Error('gambar')); else if (b.size > 9e5 && m > .4) coba(m - .18); else ya(b); }, 'image/jpeg', m); coba(.78); }; g.src = u; });
  berkas.addEventListener('change', async () => { const f = berkas.files[0], k = untuk; if (!f) return; try { const b = await kecilkan(f); if (BUKTI[k]) URL.revokeObjectURL(BUKTI[k].url); BUKTI[k] = { b, url: URL.createObjectURL(b), kode: '' }; T9.simpan('b:' + k, b); S.main('tambah'); gambar(); } catch (e) { S.main('gagal'); kabari('Fotonya tidak bisa dibuka. Coba foto lagi.'); } });
  /* foto dikirim dulu, baru paketnya ditandai sampai; kalau sinyal putus, fotonya masih dipegang */
  async function kirimBukti(q) {
    if (q.kode) return true; kabari('Mengirim foto bukti…');
    for (let i = 0; i < 3; i++) {
      if (i) await new Promise((ya) => setTimeout(ya, 1200 * i));
      try { const r = await fetch('api/foto', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'image/jpeg', 'X-Finance': '1' }, body: q.b }); if (r.status === 401) { location.reload(); return false; } const d = await r.json().catch(() => ({})); if (r.ok && d.kode) { q.kode = d.kode; return true; } if (r.status < 500 && r.status !== 429) { S.main('gagal'); kabari(d.kode === 'quota_exceeded' ? 'Ruang foto di server penuh. Hubungi kantor.' : 'Fotonya ditolak. Foto ulang, lalu coba lagi.'); return false; } } catch (e) { /* dicoba lagi */ }
    }
    S.main('gagal'); kabari('Fotonya belum terkirim, sinyalnya putus. Tekan sekali lagi.'); return false;
  }

  async function kirim(isi, teks, bunyi, batal) {
    if (sibuk) return; sibuk = true; document.body.classList.add('sibuk');
    try {
      const r = await fetch('api/antar', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Finance': '1' }, body: JSON.stringify(isi) });
      if (r.status === 401) { location.reload(); return; }
      if (r.status === 409) { S.main('gagal'); kabari(isi.aksi === 'batal' ? 'Sudah tidak bisa diurungkan. Hubungi kantor.' : 'Data paket ini baru berubah. Cek lagi, lalu ulangi.'); } else if (!r.ok) throw 0; else { buka = ''; S.main(bunyi); kabari(teks, batal); }
    } catch (e) { S.main('gagal'); kabari('Belum terkirim, sinyalnya putus. Tekan sekali lagi.'); } finally { sibuk = false; document.body.classList.remove('sibuk'); }
    await ambil(true);
  }
  const sampai = async (t, bayar) => {
    const ids = t.P.map((p) => p.id), k = kunciBukti(t), q = BUKTI[k]; if (!q || sibuk) return;
    sibuk = true; document.body.classList.add('sibuk'); const ada = await kirimBukti(q); sibuk = false; document.body.classList.remove('sibuk'); if (!ada) return;
    await kirim({ ids, aksi: 'sampai', bayar, sisa: t.sisa, foto: q.kode }, 'Paket ' + t.P[0].nama + ' sudah sampai' + (bayar === 'tunai' ? ', tunai ' + rp(t.sisa) : ''), 'sampai', () => kirim({ ids, aksi: 'batal' }, 'Diurungkan, paketnya kembali ke daftar', 'mundur'));
    if (D && !D.antar.some((p) => ids.indexOf(p.id) >= 0)) { URL.revokeObjectURL(q.url); delete BUKTI[k]; T9.hapus('b:' + k); }
  };
  /* foto bukti yang belum terkirim saat halaman termuat ulang dipasang lagi ke tujuannya; yang paketnya sudah tidak ada dibuang */
  async function pulihkan() {
    T9 = titip('kurir-' + D.nama); await T9.rapikan(); let ada = '';
    for (const n of await T9.nama()) { const k = n.slice(2), t = tujuan().filter((x) => kunciBukti(x) === k)[0], b = t && !BUKTI[k] && await T9.baca(n); if (b) { BUKTI[k] = { b, url: URL.createObjectURL(b), kode: '' }; ada = 's' + t.k; } else if (!t) T9.hapus(n); }
    if (ada) { buka = ada; if (menu === 'antar') gambar(); kabari('Foto buktinya masih ada, tinggal disimpan'); }
  }
  const ganti = (k) => { S.main('ketuk'); buka = buka === k ? '' : k; gambar(); };

  /* foto paket dari kantor: kecil dulu, ditekan jadi besar */
  const fotoPaket = (P, k) => { const F = P.filter((p, i) => p.foto && P.findIndex((q) => q.foto === p.foto) === i); return F.length ? h('div', { class: 'foto' }, F.map((p) => { const x = buka === 'f' + k + p.foto; return h('button', { type: 'button', class: x ? 'besar' : '', 'aria-expanded': x, 'aria-label': (x ? 'Kecilkan' : 'Besarkan') + ' foto paket ' + (p.resi || p.nama), onclick: () => ganti('f' + k + p.foto) }, h('img', { src: 'api/foto/' + p.foto, alt: '' })); })) : ''; };
  function panelSampai(t) {
    const q = BUKTI[kunciBukti(t)];
    return h('div', { class: 'pilih', role: 'group', 'aria-label': 'Paket sampai' }, h('h3', {}, 'Foto bukti antar'), q ? h('img', { class: 'bukti', src: q.url, alt: 'Foto bukti antar' }) : h('p', { class: 'ket' }, 'Wajib. Foto paketnya di tangan penerima atau di depan rumahnya.'), tombol(q ? 'Foto ulang' : 'Ambil foto bukti', () => potret(t), q ? 'biru' : 'utama'),
      !q ? '' : t.sisa ? [h('h3', {}, 'Customer bayar ' + rp(t.sisa) + ' pakai apa?'), tombol('Tunai, uangnya sudah kuterima', () => sampai(t, 'tunai'), 'utama'), tombol('QRIS atau transfer', () => sampai(t, 'tf'), 'biru'), tombol('Belum bayar', () => sampai(t, 'belum'), 'biru')] : tombol('Simpan, paket sudah sampai', () => sampai(t, ''), 'utama'));
  }
  function qris() {
    const q = D.qris; if (q === false) return h('p', {}, 'QRIS belum dipasang owner. Terima tunai, atau minta customer transfer.');
    if (!q || !q.bit) return h('img', { src: '/pesan/qris-paser-express.jpg', alt: 'QRIS Paser Express' });
    const u = 8, c = h('canvas', { role: 'img', 'aria-label': 'QRIS ' + q.nama }), x = c.getContext('2d'); c.width = c.height = q.sisi * u + 64; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.width); x.fillStyle = '#000';
    for (let n = 0; n < q.sisi * q.sisi; n++) if (parseInt(q.bit[n >> 2], 16) >> 3 - n % 4 & 1) x.fillRect(32 + n % q.sisi * u, 32 + Math.floor(n / q.sisi) * u, u, u);
    return h('div', {}, c, h('p', {}, 'QRIS ' + q.nama));
  }
  function kartu(t) {
    const p = t.P[0], teks = p.alm.replace(TAUTAN, '').trim(), n = t.P.length, b = (x) => buka === x + t.k;
    return h('article', { 'aria-label': 'Antar ke ' + p.nama },
      h('div', { class: 'atas' }, h('h2', {}, p.nama || 'Tanpa nama'), h('span', {}, WIL[p.wil] || '')),
      t.gagal && h('p', { class: 'awas' }, 'Tadi belum berhasil: ' + t.gagal),
      h('p', { class: 'alamat' }, teks || (TAUTAN.test(p.alm) ? 'Buka peta untuk melihat lokasinya.' : 'Alamat belum ada. Tanya customer lewat Chat.')),
      h('ul', {}, t.P.map((q) => h('li', {}, (q.resi || 'Tanpa resi') + (q.kg > 1 ? ', ' + String(q.kg).replace('.', ',') + ' kg' : '')))),
      fotoPaket(t.P, t.k),
      h('div', { class: t.sisa ? 'tagih' : 'lunas' }, t.sisa ? [h('span', {}, 'Tagih ke customer'), h('b', {}, rp(t.sisa))] : h('span', {}, 'Sudah lunas, jangan ditagih lagi')),
      h('div', { class: 'baris' }, p.alm && tautan('Buka peta', peta(p), 'biru', { target: '_blank', rel: 'noopener' }), p.hp && tautan('Chat', chat(t), 'biru', { target: '_blank', rel: 'noopener' }), p.hp && tautan('Telepon', 'tel:+' + nomor(p.hp), 'biru')),
      h('div', { class: 'baris' }, tombol('Sudah sampai', () => ganti('s' + t.k), 'utama', { 'aria-expanded': b('s') }), tombol('Belum berhasil', () => ganti('g' + t.k), 'biru', { 'aria-expanded': b('g') })),
      b('s') && panelSampai(t),
      b('g') && h('div', { class: 'pilih', role: 'group', 'aria-label': 'Alasan belum berhasil' }, h('h3', {}, 'Kenapa belum berhasil?'), ALASAN.map((a) => tombol(a, () => kirim({ ids: t.P.map((q) => q.id), aksi: 'gagal', ket: a }, 'Kantor sudah dikabari', 'kurang'), 'biru'))),
      t.sisa > 0 && tombol(b('q') ? 'Tutup QRIS' : 'Tampilkan QRIS', () => ganti('q' + t.k), 'teks', { 'aria-expanded': b('q') }), b('q') && h('div', { class: 'qris' }, qris(), h('p', {}, 'Isi nominal ', h('b', {}, rp(t.sisa)))));
  }
  const geser = (b, n) => { const d = new Date(Date.UTC(+b.slice(0, 4), +b.slice(5) - 1 + n, 1)); return d.toISOString().slice(0, 7); }, namaBln = (b) => BULAN[+b.slice(5) - 1] + ' ' + b.slice(0, 4), namaHari = (d) => { const x = new Date(d + 'T00:00:00Z'); return HARI[x.getUTCDay()] + ', ' + x.getUTCDate() + ' ' + BULAN[x.getUTCMonth()]; };
  async function muatRiwayat() {
    const ke = ++mintaR; try { const r = await fetch('api/riwayat?bln=' + bln, { cache: 'no-store' }); if (r.status === 401) { location.reload(); return; } if (!r.ok) throw 0; const x = await r.json(); if (ke !== mintaR) return; R = x; gagalR = false; } catch (e) { if (ke !== mintaR) return; gagalR = true; }
    if (menu === 'riwayat') gambarRiwayat();
  }
  const pindahBln = (n) => { S.main(n < 0 ? 'mundur' : 'maju', 2); bln = geser(bln, n); R = null; hariR = cariR = ''; banyakR = 30; gambarRiwayat(); muatRiwayat(); };
  /* batang per hari; satu batang ditekan = daftarnya hanya hari itu */
  function grafik() {
    const n = new Date(Date.UTC(+bln.slice(0, 4), +bln.slice(5), 0)).getUTCDate(), J = Array(n).fill(0); R.daftar.forEach((p) => { J[+p.d.slice(8) - 1]++; }); const maks = Math.max(...J), puncak = J.indexOf(maks);
    return h('section', {}, h('h2', {}, 'Paket sampai per hari'), h('div', { class: 'grafik', role: 'group', 'aria-label': 'Paket per hari, tekan satu hari untuk melihat daftarnya' }, J.map((x, i) => { const d = bln + '-' + String(i + 1).padStart(2, '0'), a = hariR === d; return h('button', { type: 'button', disabled: x ? false : '', 'aria-pressed': a, 'aria-label': namaHari(d) + ', ' + x + ' paket', title: (i + 1) + ' ' + BULAN[+bln.slice(5) - 1] + ': ' + x + ' paket', class: hariR && !a ? 'redup' : '', onclick: () => { S.main('ketuk'); hariR = a ? '' : d; banyakR = 30; gambarRiwayat(); } }, h('b', {}, a || (!hariR && i === puncak) ? x : ''), h('i', { style: 'height:' + (x ? Math.max(4, Math.round(x / maks * 92)) : 0) + 'px' }), h('span', {}, i % 7 === 0 ? i + 1 : '')); })));
  }
  function daftarRiwayat() {
    const q = cariR.trim().toLowerCase(), L = R.daftar.filter((p) => (!hariR || p.d === hariR) && (!q || (p.nama + ' ' + p.resi).toLowerCase().indexOf(q) >= 0)), G = []; L.slice(0, banyakR).forEach((p) => { const g = G[G.length - 1]; if (g && g.d === p.d) g.P.push(p); else G.push({ d: p.d, P: [p] }); });
    return [L.length ? '' : h('p', {}, 'Tidak ada yang cocok.'), ...G.map((g) => h('div', { class: 'hari' }, h('h3', {}, namaHari(g.d)), h('ul', { class: 'selesai' }, g.P.map((p) => h('li', {}, h('b', {}, p.nama || p.resi), h('span', {}, [p.resi, WIL[p.wil], 'jam ' + jam(p.smp)].filter(Boolean).join(', ')), h('span', {}, p.tn ? 'Tunai ' + rp(p.tn) + (p.tns ? ', sudah disetor' : ', belum disetor') : p.bcr ? (CARA[p.bcr] || p.bcr).replace(/^b/, 'B') : 'Sudah lunas sebelum diantar', p.ulang ? '. Sempat belum berhasil' : ''), p.bukti ? fotoPaket([{ foto: p.bukti, nama: 'bukti antar ' + p.nama }], 'r' + p.id) : ''))))), L.length > banyakR ? tombol('Lihat ' + Math.min(30, L.length - banyakR) + ' lagi', () => { S.main('ketuk'); banyakR += 30; gambarRiwayat(); }, 'biru lebar') : ''];
  }
  function gambarRiwayat() {
    const persen = (n) => Math.round(n / R.paket * 100) + '%', K = (nilai, nama, ket) => h('div', {}, h('b', {}, nilai), h('span', {}, nama), ket ? h('small', {}, ket) : ''), isi = $('isi'), fok = document.activeElement && document.activeElement.id === 'cariR';
    const awal = R ? R.awal : bln, pilih = h('section', { class: 'bulan' }, tombol('‹', () => pindahBln(-1), 'biru', { 'aria-label': 'Bulan sebelumnya', disabled: bln <= awal ? '' : false }), h('h2', {}, namaBln(bln)), tombol('›', () => pindahBln(1), 'biru', { 'aria-label': 'Bulan berikutnya', disabled: bln >= kini() ? '' : false }));
    if (!R) { isi.replaceChildren(pilih, h('section', { class: 'kosong' }, h('p', {}, gagalR ? 'Riwayatnya belum terbuka, sinyalnya putus.' : 'Membuka riwayat…'), gagalR ? tombol('Coba lagi', () => { gagalR = false; gambarRiwayat(); muatRiwayat(); }, 'utama lebar') : '')); return; }
    if (!R.paket) { isi.replaceChildren(pilih, h('section', { class: 'kosong' }, h('h2', {}, 'Belum ada antaran di bulan ini'), h('p', {}, 'Tiap paket yang kamu tandai sampai tercatat di sini sendiri.'))); return; }
    const cari = h('input', { id: 'cariR', type: 'search', placeholder: 'Cari nama atau resi', 'aria-label': 'Cari nama atau resi', autocomplete: 'off' }), wadah = h('div', {}, daftarRiwayat()); cari.value = cariR; cari.addEventListener('input', () => { cariR = cari.value; banyakR = 30; wadah.replaceChildren(...daftarRiwayat().flat(9).filter(Boolean)); });
    isi.replaceChildren(pilih, h('section', { class: 'kpi' }, K(R.paket, 'paket diantar', R.tujuan + ' tujuan'), K(String(Math.round(R.paket / R.hari * 10) / 10).replace('.', ','), 'paket per hari kerja', R.hari + ' hari mengantar'), K(persen(R.langsung), 'sekali jalan langsung berhasil', R.paket - R.langsung ? R.paket - R.langsung + ' paket perlu diulang' : 'Tidak ada yang diulang'), K(persen(R.sehari), 'sampai di hari yang sama', 'Dihitung sejak kamu ambil'), h('div', { class: 'uang' }, h('b', {}, rp(R.tunai)), h('span', {}, 'tunai yang kamu terima'), h('small', {}, R.pegang ? rp(R.pegang) + ' belum disetor ke kantor' : R.tunai ? 'Semua sudah disetor' : 'Tidak ada tunai'))), grafik(),
      h('section', {}, h('div', { class: 'atas' }, h('h2', {}, hariR ? namaHari(hariR) : 'Riwayat pengantaran'), hariR ? tombol('Semua hari', () => { S.main('ketuk'); hariR = ''; gambarRiwayat(); }, 'teks rapat') : ''), cari, wadah));
    if (fok) cari.focus();
  }
  function pilihMenu(m) { S.main('ketuk'); if (menu === m) return; menu = m; buka = ''; scrollTo(0, 0); if (m === 'riwayat') { bln = kini(); R = null; hariR = cariR = ''; banyakR = 30; muatRiwayat(); } gambar(); }
  $('menu').addEventListener('click', (e) => { const m = e.target.closest('button'); if (m) pilihMenu(m.dataset.t); });
  function gambar() {
    if (!D) return;
    $('menu').hidden = false; $('menu').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === menu)); if (menu === 'riwayat') { gambarRiwayat(); return; }
    const T = tujuan(), M = menunggu(), tunai = D.selesai.reduce((a, p) => a + (p.tns ? 0 : p.tn), 0), H = D.selesai.filter((p) => hariIni(p.smp)), tagih = T.reduce((a, t) => a + t.sisa, 0);
    const CARA = { tf: 'lewat QRIS atau transfer, menunggu dicek kantor', belum: 'belum bayar' };
    $('isi').replaceChildren(
      putus ? h('p', { class: 'putus', role: 'status' }, 'Sinyal putus. Daftar ini yang terakhir kebuka.') : '',
      h('section', { class: 'ringkas' }, h('div', {}, h('b', {}, T.length), h('span', {}, 'alamat')), h('div', {}, h('b', {}, D.antar.length), h('span', {}, 'paket')), h('div', {}, h('b', {}, rp(tagih)), h('span', {}, 'ditagih di jalan'))),
      M.length ? h('h2', { class: 'judul' }, 'Menunggu diambil') : '', ...M.map(kartuTunggu), M.length && T.length ? h('h2', { class: 'judul' }, 'Kamu bawa') : '',
      ...(T.length ? T.map(kartu) : M.length ? [] : [h('section', { class: 'kosong' }, h('h2', {}, 'Belum ada paket untuk diantar'), h('p', {}, 'Begitu ada customer minta diantar, paketnya muncul di sini sendiri.'))]),
      tunai ? h('section', { class: 'tunai' }, h('div', {}, h('h2', {}, 'Tunai yang kamu pegang'), h('p', {}, 'Setor ke kantor. Angkanya hilang setelah kantor menerimanya.')), h('b', {}, rp(tunai))) : '',
      H.length ? h('section', {}, h('h2', {}, 'Sudah diantar hari ini'), h('ul', { class: 'selesai' }, H.map((p) => h('li', {}, h('b', {}, p.nama || p.resi), h('span', {}, 'Jam ' + jam(p.smp) + (p.tn ? ', tunai ' + rp(p.tn) + (p.tns ? ' sudah disetor' : '') : CARA[p.bcr] ? ', ' + CARA[p.bcr] : '')), p.bukti ? fotoPaket([{ foto: p.bukti, nama: 'bukti antar ' + p.nama }], 'b' + p.id) : '')))) : '',
      notif && notif !== 'tanpa' ? h('section', {}, h('h2', {}, 'Notifikasi HP'), h('p', {}, { nyala: 'HP ini berbunyi tiap ada paket baru untuk kamu, walau halaman ini ditutup.', mati: 'Supaya HP ini berbunyi tiap ada paket baru untuk kamu.', tunggu: 'Tekan Izinkan di pertanyaan yang muncul.', tolak: 'Notifikasi diblokir di HP ini. Izinkan lewat pengaturan browser, lalu buka ulang halaman ini.', ikon: 'Di iPhone, tekan Bagikan lalu Tambah ke Layar Utama. Setelah itu buka dari ikonnya untuk menyalakan notifikasi.' }[notif]),
        notif === 'mati' ? tombol('Nyalakan notifikasi', nyalakan, 'utama lebar') : notif === 'nyala' ? h('div', { class: 'baris' }, tombol('Kirim contoh', coba, 'biru'), tombol('Matikan', matikan, 'biru')) : '') : '');
  }

  /* notifikasi memakai jalur yang sama dengan Finance */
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

  /* sendiri = perubahan dari tombolnya sendiri, tidak perlu dikabari lagi */
  async function ambil(sendiri) {
    clearTimeout(jeda);
    try {
      const r = await fetch('api/data?v=' + (D ? D.v : -1) + '&lahir=' + (D ? D.lahir : ''), { cache: 'no-store' }); if (r.status === 401) { location.reload(); return; } if (!r.ok) throw 0;
      const d = await r.json(), dulu = putus; putus = false;
      if (d.antar) { const pertama = !D; const tanda = (x) => x.antar.map((p) => p.id + p.srh).concat((x.tunggu || []).map((p) => p.id + 't' + p.siap)), lama = D && (sendiri ? tanda(d) : tanda(D)); D = d; if (menu === 'riwayat') muatRiwayat(); $('siapa').textContent = d.nama; if (lama && tanda(d).some((k) => lama.indexOf(k) < 0)) { S.main('sampai'); kabari('Ada paket baru untuk diantar'); } if (pertama) await pulihkan(); if (menu !== 'riwayat') gambar(); } else if (dulu) gambar();
    } catch (e) { if (D && !putus) { putus = true; gambar(); } else if (!D) document.querySelector('.tunggu').textContent = 'Belum tersambung, mencoba lagi…'; }
    clearTimeout(jeda); if (!document.hidden) jeda = setTimeout(() => ambil(), 5000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ambil(); }); addEventListener('online', () => ambil());
  $('keluar').addEventListener('click', async () => { if (T9 && (await T9.nama()).length && !confirm('Masih ada foto bukti yang belum disimpan. Kalau keluar, fotonya ikut terhapus dari HP ini. Tetap keluar?')) return; if (notif === 'nyala') await matikan(true); if (T9) await T9.kosongkan(); try { await fetch('keluar', { method: 'POST', headers: { 'X-Mitra': '1' } }); } catch (e) { /* sinyal putus */ } location.reload(); });
  ambil().then(siapNotif);
}
