/* Halaman mitra lepas: menyalakan stand by (wajib foto unit langsung dari kamera), dan menjawab order yang dialihkan kantor. Pemeriksaannya ada di layanan.py. */
import { notifikasi } from './notif.js';
export function lepas(S) {
  const $ = (id) => document.getElementById(id), rp = (n) => 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '.');
  const KOTA = { grogot: 'Grogot', balikpapan: 'Balikpapan', samarinda: 'Samarinda', penajam: 'Penajam', batukajang: 'Batu Kajang', banjarmasin: 'Banjarmasin' }, SEWA = { charter: 'Charter', private: 'Private' };
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], ALASAN = ['Unitnya bermasalah', 'Sudah ada penumpang lain', 'Rutenya tidak cocok', 'Jamnya tidak cocok', 'Sopir berhalangan'];
  /* D = jawaban server terakhir, F = isian stand by, ubah = formulirnya sedang terbuka walau sudah ON */
  let D = null, F = null, ubah = false, salah = '', sibuk = false, putus = false, tolak = '', jeda, jamKabar, tandaA = '', geser = 0;
  const h = (n, a, ...isi) => { const e = document.createElement(n); Object.keys(a || {}).forEach((k) => { if (k.startsWith('on')) e.addEventListener(k.slice(2), a[k]); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); }); isi.flat(9).forEach((x) => { if (x || x === 0) e.append(x.nodeType ? x : document.createTextNode(x)); }); return e; };
  const tombol = (nama, f, kelas, a) => h('button', Object.assign({ type: 'button', class: kelas || '', onclick: f }, a), nama), tautan = (nama, ke, a) => h('a', Object.assign({ href: ke, class: 'biru', onclick: () => S.main('kirim') }, a), nama);
  const kabari = (teks) => { clearTimeout(jamKabar); $('kabar').replaceChildren(h('span', {}, teks)); $('kabar').hidden = false; jamKabar = setTimeout(() => { $('kabar').hidden = true; }, 5000); };
  /* jam mengikuti server, dalam WITA */
  const kini = () => Date.now() + geser, tglKe = (n) => new Date(kini() + 288e5 + n * 864e5).toISOString().slice(0, 10), jamnya = (t) => new Date(t + 288e5).toISOString().slice(11, 16).replace(':', '.');
  const namaHari = (d) => { const x = new Date(d + 'T00:00:00Z'), i = [0, 1, 2].filter((n) => tglKe(n) === d)[0]; return (i === undefined ? HARI[x.getUTCDay()] : ['Hari ini', 'Besok', 'Lusa'][i]) + ', ' + x.getUTCDate() + ' ' + BULAN[x.getUTCMonth()]; };
  const KUNCI = 'paser-lepas-isian', simpanIsian = () => { try { localStorage.setItem(KUNCI, JSON.stringify(Object.assign({ akun: D.nama }, F))); } catch (e) { /* penyimpanan penuh */ } };
  const fotoBaru = () => { const a = D.aku; return !!a.foto && (a.on ? true : kini() - a.fat < D.foto_jam * 36e5); };
  function siapkanIsian() {
    const a = D.aku; let l = {}; try { l = JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch (e) { /* belum ada */ } if (l.akun !== D.nama) l = {};
    const v = (k, awal) => (a.on ? a[k] : l[k] !== undefined ? l[k] : a[k] !== undefined ? a[k] : awal);
    F = { nm: v('nm', ''), hp: v('hp', ''), unit: v('unit', 'Innova Reborn'), tnkb: v('tnkb', ''), kota: v('kota', ''), tuj: (v('tuj', []) || []).slice(), d: v('d', tglKe(0)), jam: v('jam', ''), krs: v('krs', 6) }; if (F.d < tglKe(0)) { F.d = tglKe(0); F.jam = ''; }
  }

  async function kirim(jalan, isi, bunyi, teks) {
    if (sibuk) return false; sibuk = true; document.body.classList.add('sibuk'); let ok = false;
    try {
      const r = await fetch('api/' + jalan, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Finance': '1' }, body: JSON.stringify(isi) }), d = await r.json().catch(() => ({}));
      if (r.status === 401) { location.reload(); return false; }
      if (r.ok) { ok = true; terima(d); S.main(bunyi); kabari(teks); }
      else { S.main('gagal'); salah = { tanpa_foto: 'Foto unitnya sudah lama. Foto lagi dulu ya.', jam_lewat: 'Jam berangkatnya sudah lewat. Pilih jam berikutnya.', ada_order: 'Sudah ada penumpang di jam ini, jadi kota, jam, dan kursinya tidak bisa dikurangi. Hubungi kantor dulu.', berubah: 'Order ini baru saja diubah kantor. Cek lagi ya.' }[d.kode] || 'Ada isian yang belum benar. Cek lagi ya.'; if (jalan === 'jawab') { kabari(salah); salah = ''; } }
    } catch (e) { S.main('gagal'); kabari('Belum terkirim, sinyalnya putus. Tekan sekali lagi.'); } finally { sibuk = false; document.body.classList.remove('sibuk'); }
    if (!ok) { gambar(); if (jalan === 'jawab') ambil(); } return ok;
  }
  async function nyalakan() {
    const hp = F.hp.replace(/\D/g, '').replace(/^62/, '0').replace(/^8/, '08'), s = [[!fotoBaru(), 'Foto unitnya dulu, langsung dari kamera'], [!F.nm.trim(), 'Isi nama sopir'], [!/^08\d{7,12}$/.test(hp), 'Nomor WhatsApp belum benar'], [!F.unit.trim(), 'Isi jenis mobilnya'], [!/^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$/.test(F.tnkb.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'Isi nomor TNKB persis seperti di platnya'], [!F.kota, 'Pilih kota tempatmu stand by'], [!F.tuj.length, 'Pilih daerah yang dituju'], [!F.jam, 'Isi jam berangkat']].filter((x) => x[0])[0];
    if (s) { salah = s[1]; S.main('gagal'); gambar(); return; } salah = '';
    const lama = D.aku.on; if (await kirim('siap', Object.assign({ aksi: 'on' }, F), lama ? 'pilih' : 'lunas', lama ? 'Perubahannya sudah tampil' : 'Kamu ON. Jadwalmu tampil di halaman pemesanan')) { ubah = false; gambar(); scrollTo({ top: 0, behavior: 'smooth' }); }
  }
  const matikan = () => kirim('siap', { aksi: 'off' }, 'mundur', 'Kamu OFF. Jadwalmu tidak tampil lagi');

  /* kamera: gambarnya diambil di sini, jadi tidak bisa memakai foto lama dari galeri */
  let aliran = null; const mati = () => { if (aliran) { aliran.getTracks().forEach((t) => t.stop()); aliran = null; } };
  async function kamera() {
    S.main('ketuk'); const k = $('kamera'), asal = document.activeElement, tutup = () => { mati(); k.hidden = true; k.replaceChildren(); document.body.style.overflow = ''; removeEventListener('keydown', esc); const b = document.querySelector('[data-foto]'); (b || asal).focus({ preventScroll: true }); }, esc = (e) => { if (e.key === 'Escape') tutup(); };
    addEventListener('keydown', esc); document.body.style.overflow = 'hidden'; k.hidden = false;
    const kepala = (t) => h('div', { class: 'kepala' }, h('h2', {}, t), tombol('Tutup', tutup, '', { 'aria-label': 'Tutup kamera' }));
    const buka = async () => {
      const v = h('video', { playsinline: '', muted: '', autoplay: '' }), jepret = tombol('Ambil foto', () => ambilGambar(v), 'utama', { disabled: '' }); v.muted = true;
      k.replaceChildren(kepala('Foto depan unit'), h('div', { class: 'layar' }, v, h('i', { 'aria-hidden': 'true' })), h('p', {}, 'Seluruh depan mobil masuk gambar, dan TNKB terbaca jelas di dalam kotak.'), jepret); jepret.focus();
      try {
        const a = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (k.hidden || !v.isConnected) { a.getTracks().forEach((t) => t.stop()); return; }
        aliran = a; v.srcObject = a; await v.play(); jepret.disabled = false;
      } catch (e) {
        if (k.hidden) return; mati(); S.main('gagal'); k.replaceChildren(kepala('Kamera belum terbuka'), h('p', { role: 'alert' }, /NotAllowed|Security/.test(e && e.name) ? 'Izin kameranya belum diberikan. Buka pengaturan browser, izinkan kamera untuk paserexpress.web.id, lalu coba lagi.' : 'Kameranya sedang dipakai aplikasi lain, atau HP ini tidak punya kamera. Tutup aplikasi lain, lalu coba lagi.'), tombol('Coba lagi', buka, 'utama'));
      }
    };
    const ambilGambar = (v) => {
      const w = v.videoWidth, t = v.videoHeight; if (!w) return; const s = Math.min(1, 1500 / Math.max(w, t)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(w * s); c.height = Math.round(t * s); x.drawImage(v, 0, 0, c.width, c.height); mati(); S.main('tambah', 3);
      /* waktu dicap di gambarnya; server juga mencatat jamnya sendiri */
      const u = Math.round(c.width / 26), cap = namaHari(tglKe(0)).replace(/^[^,]+, /, '') + ' ' + tglKe(0).slice(0, 4) + ', ' + jamnya(kini()) + ' WITA, ' + D.nama; x.font = '800 ' + u + 'px Montserrat, system-ui, sans-serif'; const l = x.measureText(cap).width; x.fillStyle = '#0B2A5B'; x.fillRect(0, c.height - u * 2, l + u * 1.6, u * 2); x.fillStyle = '#FFFFFF'; x.fillText(cap, u * .8, c.height - u * .7);
      const pakai = tombol('Pakai foto ini', async () => {
        pakai.disabled = true; pakai.textContent = 'Mengirim…'; const b = await new Promise((ya) => { const coba = (m) => c.toBlob((q) => (q && q.size > 9e5 && m > .4 ? coba(m - .16) : ya(q)), 'image/jpeg', m); coba(.8); });
        try { const r = await fetch('api/foto', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'image/jpeg', 'X-Finance': '1' }, body: b }); if (r.status === 401) { location.reload(); return; } if (!r.ok) throw 0; salah = ''; await ambil(); tutup(); S.main('berhasil'); kabari('Foto unitnya tersimpan'); } catch (e) { S.main('gagal'); pakai.disabled = false; pakai.textContent = 'Kirim lagi'; pesan.textContent = 'Belum terkirim, sinyalnya putus. Fotonya masih ada, tekan Kirim lagi.'; }
      }, 'utama'), pesan = h('p', { role: 'status' }, 'TNKB-nya terbaca? Kalau buram, foto ulang.');
      const g = h('img', { alt: 'Foto unit yang baru diambil', src: c.toDataURL('image/jpeg', .8) }); k.replaceChildren(kepala('Cek fotonya'), h('div', { class: 'layar' }, g), pesan, h('div', { class: 'baris' }, tombol('Foto ulang', () => { S.main('ketuk'); buka(); }, 'biru'), pakai)); pakai.focus();
    };
    await buka();
  }

  /* ---- formulir stand by ---- */
  const kotak = (nama, k, a) => { const i = h('input', Object.assign({ type: 'text', 'data-k': k, autocomplete: 'off' }, a)); i.value = F[k]; i.addEventListener('input', () => { F[k] = i.value; simpanIsian(); }); return h('label', { class: 'isian' + (a && a.lebar ? ' penuh' : '') }, h('span', {}, nama), i); };
  const pilihan = (label, L) => h('div', { class: 'chip', role: 'group', 'aria-label': label }, L.map(([nama, x, f, a]) => tombol(nama, () => { S.main('pilih', x ? 1 : 3); f(); simpanIsian(); salah = ''; gambar(); }, x ? 'nyala' : 'biru', Object.assign({ 'aria-pressed': x }, a))));
  function formulir() {
    const a = D.aku, segar = fotoBaru(), J = h('input', { type: 'time', 'data-k': 'jam', 'aria-label': 'Jam berangkat' }); J.value = F.jam.replace('.', ':'); J.addEventListener('input', () => { F.jam = J.value.replace(':', '.'); simpanIsian(); });
    const krs = (n) => { F.krs = Math.min(6, Math.max(1, F.krs + n)); S.main(n < 0 ? 'kurang' : 'tambah', F.krs); simpanIsian(); gambar(); };
    return h('section', { class: 'form', 'aria-label': 'Isi stand by' },
      h('h2', {}, a.on ? 'Ubah stand by' : 'Mau berangkat ke mana?'),
      h('h3', {}, 'Foto unit'), a.foto ? h('img', { class: 'unit' + (segar ? '' : ' lama'), src: 'api/foto/' + a.foto, alt: 'Foto unitmu' }) : '',
      h('p', { class: segar ? 'ket' : 'awas' }, segar ? 'Difoto ' + namaHari(new Date(a.fat + 288e5).toISOString().slice(0, 10)).toLowerCase() + ' jam ' + jamnya(a.fat) + '.' : (a.foto ? 'Foto ini sudah lebih dari ' + D.foto_jam + ' jam. ' : '') + 'Wajib foto langsung dari kamera, tampak depan, TNKB terbaca jelas.'), tombol(segar ? 'Foto ulang' : 'Foto unit sekarang', kamera, segar ? 'biru' : 'utama', { 'data-foto': '' }),
      h('div', { class: 'dua' }, kotak('Nomor TNKB (plat)', 'tnkb', { placeholder: 'KT 1234 AB', autocapitalize: 'characters', maxlength: 14 }), kotak('Jenis mobil', 'unit', { maxlength: 40 }), kotak('Nama sopir', 'nm', { maxlength: 40, autocomplete: 'name' }), kotak('WhatsApp', 'hp', { inputmode: 'tel', maxlength: 20, placeholder: '08', autocomplete: 'tel' })),
      h('h3', {}, 'Stand by di kota'), pilihan('Kota stand by', Object.keys(KOTA).map((k) => [KOTA[k], F.kota === k, () => { F.kota = k; F.tuj = F.tuj.filter((q) => q !== k); }])),
      h('h3', {}, 'Daerah yang dituju'), h('p', { class: 'ket' }, 'Boleh lebih dari satu. Yang dipakai mengikuti order pertama yang masuk ke kamu.'), pilihan('Daerah yang dituju', Object.keys(KOTA).filter((k) => k !== F.kota).map((k) => { const x = F.tuj.indexOf(k) >= 0; return [KOTA[k], x, () => { F.tuj = x ? F.tuj.filter((q) => q !== k) : F.tuj.concat(k); }]; })),
      h('h3', {}, 'Berangkat'), pilihan('Hari berangkat', [0, 1, 2].map((n) => [['Hari ini', 'Besok', 'Lusa'][n], F.d === tglKe(n), () => { F.d = tglKe(n); }])),
      h('div', { class: 'dua' }, h('label', { class: 'isian' }, h('span', {}, 'Jam berangkat (WITA)'), J), h('div', { class: 'isian kursi', role: 'group', 'aria-label': 'Kursi tersedia' }, h('span', {}, 'Kursi tersedia'), h('div', {}, tombol('−', () => krs(-1), '', { 'aria-label': 'Kurangi kursi', disabled: F.krs < 2 ? '' : false }), h('b', {}, F.krs), tombol('+', () => krs(1), '', { 'aria-label': 'Tambah kursi', disabled: F.krs > 5 ? '' : false })))),
      salah ? h('p', { class: 'salah', role: 'alert' }, salah) : '',
      a.on ? h('div', { class: 'baris' }, tombol('Tidak jadi', () => { S.main('ketuk'); ubah = false; salah = ''; siapkanIsian(); gambar(); }, 'biru'), tombol('Simpan perubahan', nyalakan, 'utama')) : tombol('Nyalakan, saya siap', nyalakan, 'utama lebar'));
  }
  function status() {
    const a = D.aku, rute = a.on && a.tuj.map((k) => KOTA[k]).join(', ');
    return h('section', { class: 'status' + (a.on ? ' on' : '') }, h('div', { class: 'atas' }, h('div', {}, h('b', {}, a.on ? 'ON' : 'OFF'), h('p', {}, a.on ? 'Stand by di ' + KOTA[a.kota] : 'Jadwalmu belum tampil ke penumpang')), h('button', { type: 'button', role: 'switch', 'aria-checked': !!a.on, 'aria-label': 'Stand by', class: 'saklar', onclick: () => { if (a.on) matikan(); else nyalakan(); } }, h('i', {}))),
      a.on ? [h('dl', {}, [['Tujuan', a.kunci ? KOTA[a.kunci] : rute], ['Berangkat', namaHari(a.d) + ' jam ' + a.jam], ['Kursi kosong', a.sisa + ' dari ' + a.krs], ['Unit', a.unit + ', ' + a.tnkb]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))), h('p', {}, 'Mati sendiri setelah jam berangkat lewat.'), !ubah && tombol('Ubah stand by', () => { S.main('ketuk'); siapkanIsian(); ubah = true; gambar(); }, 'lebar')] : '');
  }
  const nomor = (hp) => hp.replace(/\D/g, '').replace(/^0/, '62');
  function order(o) {
    const jemput = o.peta ? 'https://maps.google.com/?q=' + o.peta : (o.jpt.match(/https?:\/\/[^\s<>"]*(?:maps|goo\.gl)[^\s<>"]*/i) || [])[0], judul = o.asal + ' ke ' + o.tuj, jawab = (j, ket) => kirim('jawab', { id: o.id, lpa: o.lpa, jawab: j, ket: ket || '' }, j === 'siap' ? 'berhasil' : 'mundur', j === 'siap' ? 'Kantor sudah tahu kamu siap' : 'Kantor sudah dikabari');
    return h('article', { 'aria-label': 'Order ' + judul + ', ' + o.nama }, h('div', { class: 'atas' }, h('h2', {}, judul), h('span', { class: o.siap ? 'oke' : 'baru' }, o.siap ? 'Kamu siap' : 'Baru')), h('p', { class: 'waktu' }, namaHari(o.d) + (o.jam ? ' jam ' + o.jam : '')),
      h('dl', {}, [['Penumpang', o.nama + ', ' + o.org + ' orang'], ['Layanan', SEWA[o.sew] ? SEWA[o.sew] + (o.lma ? ', ' + o.lma.toLowerCase() : '') : ''], ['Kursi', o.krs], ['Jemput', o.jpt], ['Antar', o.trn], ['Bawaan', o.bwn], ['Catatan', o.ctt], ['Bagianmu', o.fee ? rp(o.fee) : ''], ['Bayar', o.sisa ? 'Belum lunas ' + rp(o.sisa) + '. Tanya kantor dulu sebelum menerima uang.' : 'Sudah lunas']].filter((x) => x[1]).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      o.siap ? h('div', { class: 'baris' }, jemput && tautan('Peta jemput', jemput, { target: '_blank', rel: 'noopener' }), o.hp && tautan('Chat', 'https://wa.me/' + nomor(o.hp) + '?text=' + encodeURIComponent('Halo Kak ' + o.nama.split(',')[0] + ', saya sopir dari Paser Express untuk ' + judul + ' ' + namaHari(o.d).toLowerCase() + ' jam ' + o.jam + '. Unitnya ' + (D.aku.unit || '') + ', ' + (D.aku.tnkb || '') + '.'), { target: '_blank', rel: 'noopener' }), o.hp && tautan('Telepon', 'tel:+' + nomor(o.hp))) : h('div', { class: 'baris' }, tombol('Siap, saya berangkat', () => jawab('siap'), 'utama'), tombol('Tidak bisa', () => { S.main('ketuk'); tolak = tolak === o.id ? '' : o.id; gambar(); }, 'biru', { 'aria-expanded': tolak === o.id })),
      !!o.siap && tombol('Batal berangkat', () => { S.main('ketuk'); tolak = tolak === o.id ? '' : o.id; gambar(); }, 'teks', { 'aria-expanded': tolak === o.id }), tolak === o.id && h('div', { class: 'pilih', role: 'group', 'aria-label': 'Alasan tidak bisa' }, h('h3', {}, 'Kenapa tidak bisa?'), ALASAN.map((x) => tombol(x, () => { tolak = ''; jawab('tolak', x); }, 'biru'))));
  }
  function gambar() {
    if (!D) return; const e = document.activeElement, fk = e && e.dataset && e.dataset.k, fl = e && $('isi').contains(e) && e.getAttribute('aria-label') || '', ft = e && $('isi').contains(e) && e.textContent, pos = fk && e.type === 'text' ? e.selectionStart : null, A = D.order, B = A.filter((o) => !o.siap), C = A.filter((o) => o.siap);
    $('isi').replaceChildren(...[putus ? h('p', { class: 'putus', role: 'status' }, 'Sinyal putus. Yang tampil ini data terakhir.') : '', B.length ? h('h2', { class: 'judul' }, 'Order untuk kamu') : '', ...B.map(order), status(), C.length ? h('h2', { class: 'judul' }, 'Yang kamu bawa') : '', ...C.map(order), !D.aku.on || ubah ? formulir() : '',
      D.aku.on && !A.length ? h('section', {}, h('h2', {}, 'Tunggu order dari kantor'), h('p', {}, 'Penumpang memesan lewat admin dulu. Kalau unitmu yang dipakai, ordernya muncul di sini.')) : '', N9.panel(),
      D.lewat.length ? h('section', {}, h('h2', {}, 'Perjalananmu'), h('ul', { class: 'selesai' }, D.lewat.map((o) => h('li', {}, h('b', {}, o.asal + ' ke ' + o.tuj), h('span', {}, namaHari(o.d) + ', ' + o.org + ' orang' + (o.fee ? ', ' + rp(o.fee) : '')))))) : ''].filter(Boolean));
    /* yang sedang diketik atau ditekan tetap terpilih */
    const L = [...$('isi').querySelectorAll('button,input')], q = fk ? L.filter((x) => x.dataset.k === fk)[0] : fl ? L.filter((x) => x.getAttribute('aria-label') === fl)[0] : ft ? L.filter((x) => x.textContent === ft)[0] : null; if (q) { q.focus({ preventScroll: true }); if (pos !== null) try { q.setSelectionRange(pos, pos); } catch (x) { /* bukan isian teks */ } }
  }
  const N9 = notifikasi({ S, h, tombol, kabari, gambar: () => gambar(), teks: ['HP ini berbunyi tiap ada order untuk kamu, walau halaman ini ditutup.', 'Supaya HP ini berbunyi tiap ada order untuk kamu.'] });

  function terima(d) {
    const lama = D, on = D && D.aku.on; geser = d.kini - Date.now(); D = d; if (!lama) { siapkanIsian(); $('siapa').textContent = d.nama; }
    const t = JSON.stringify([d.aku, d.order, d.lewat, tglKe(0), fotoBaru()]), beda = t !== tandaA || putus; tandaA = t; putus = false;
    if (on && !d.aku.on) { ubah = false; siapkanIsian(); }
    if (lama) { const k = (o) => o.id + '|' + o.lpa, L = lama.order.map(k), K = d.order.map(k); if (d.order.some((o) => !o.siap && L.indexOf(k(o)) < 0)) { S.main('sampai'); kabari('Ada order untuk kamu'); scrollTo({ top: 0, behavior: 'smooth' }); } else if (!sibuk && lama.order.some((o) => o.d >= tglKe(0) && K.indexOf(k(o)) < 0)) { S.main('mundur'); kabari('Satu order ditarik kantor. Cek lagi sebelum berangkat'); } }
    if (beda) gambar();
  }
  async function ambil() {
    clearTimeout(jeda);
    try { const r = await fetch('api/data', { cache: 'no-store' }); if (r.status === 401) { location.reload(); return; } if (!r.ok) throw 0; const d = await r.json(); if (!sibuk) terima(d); }
    catch (e) { if (D && !putus) { putus = true; gambar(); } else if (!D) document.querySelector('.tunggu').textContent = 'Belum tersambung, mencoba lagi…'; }
    clearTimeout(jeda); if (!document.hidden) jeda = setTimeout(ambil, 6000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ambil(); }); addEventListener('online', ambil);
  $('keluar').addEventListener('click', async () => { if (D && D.aku.on && !confirm('Kamu masih ON. Kalau keluar, jadwalmu tetap tampil sampai jam berangkat. Tetap keluar?')) return; await N9.keluar(); try { localStorage.removeItem(KUNCI); } catch (e) { /* sudah kosong */ } try { await fetch('keluar', { method: 'POST', headers: { 'X-Mitra': '1' } }); } catch (e) { /* sinyal putus */ } location.reload(); });
  ambil().then(N9.siap);
}
