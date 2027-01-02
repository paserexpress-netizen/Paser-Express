{
const $ = (i) => document.getElementById(i), tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
const gbr = (n) => `aset/${n}.webp`;
/* satu kelompok tombol, satu yang terpilih */
const kelompok = (e, isi, tekan, awal = 0) => {
  e.innerHTML = isi;
  const B = [...e.querySelectorAll('button')];
  const pilih = (i) => { B.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); tekan(i); };
  B.forEach((b, i) => b.addEventListener('click', () => pilih(i)));
  pilih(awal);
};

/* ---- arti nama ---- */
const NAMA = [['P','Pelayanan','Layanan yang tulus dan profesional.'],['A','Amanah','Menjaga setiap kepercayaan pelanggan.'],['S','Solutif','Solusi untuk mobilitas dan pengiriman.'],['E','Efisien','Mudah, tepat, dan efektif.'],['R','Reliable','Penghubung perjalanan yang bisa diandalkan.'],['E','Excellence','Kualitas layanan yang terbaik.'],['X','Xperience','Pengalaman perjalanan yang berkesan.'],['P','Precision','Tepat waktu, tepat proses.'],['R','Responsiveness','Cepat tanggap pada kebutuhan pelanggan.'],['E','Empathy','Memahami kebutuhan dan kerinduan pelanggan.'],['S','Safety','Keamanan dan keselamatan nomor satu.'],['S','Service','Melayani dengan sepenuh hati.']];
kelompok($('huruf'), NAMA.map(([h, k], i) => `<button${i === 5 ? ' class="spasi"' : ''} aria-label="${h}, ${k}">${h}</button>`).join(''),
  (i) => { $('arti').innerHTML = `<b>${NAMA[i][1]}</b>${NAMA[i][2]}`; });

/* ---- model bisnis dari sisi pelanggan ---- */
const ORANG = [
  { n: 'Warga Paser', p: 1, k: [['rumah', 'Ke kota tanpa repot', 'Urusan di Balikpapan atau Samarinda, berangkat langsung dari rumah.'], ['serong', 'Travel antar jemput', 'Dijemput di rumah, kursinya bisa pilih sendiri, diantar sampai alamat tujuan.'], ['potret-2', 'Cukup satu chat', 'Kirim tanggal, tujuan, dan titik jemput. Admin bantu pilihkan jadwalnya.'], ['via-darat', 'Diingatkan jadwalnya', 'Admin mengabari lagi menjelang berangkat.']] },
  { n: 'Penumpang bandara', p: 5, k: [['pesawat', 'Tidak mau telat terbang', 'Jam pesawat sudah pasti, jadi jam sampainya juga harus pas.'], ['koper', 'Antar jemput bandara', 'Turun di bandara, atau dijemput di sana waktu pulang.'], ['potret-2', 'Kirim jam terbangmu', 'Admin mencocokkan jadwal berangkat dengan jam pesawat.'], ['serong', 'Barangnya ikut diurus', 'Koper dimuat dari rumah dan diturunkan di tujuan.']] },
  { n: 'Perantau', p: 3, k: [['kota-grogot', 'Pulang kampung', 'Kangen rumah, bawaannya juga banyak.'], ['kardus', 'Pulang bareng oleh-oleh', 'Kamu dan bawaanmu sampai di depan pintu rumah.'], ['potret-2', 'Pesan dari perantauan', 'Tanya jadwal pulang lewat WhatsApp, Instagram, atau Facebook.'], ['rumah', 'Dilayani seperti keluarga', 'Titik jemput dan antarnya mengikuti alamatmu.']] },
  { n: 'Keluarga', p: 4, k: [['koper', 'Berangkat bersama', 'Ada anak, ada orang tua, semua ingin duduk nyaman.'], ['serong', 'Duduk berdekatan', 'Pilih beberapa kursi sekaligus dalam satu mobil.'], ['potret-2', 'Satu orang yang pesan', 'Sebutkan jumlah penumpang dan bawaannya, admin yang atur.'], ['rumah', 'Tidak perlu jalan jauh', 'Naik di depan rumah, turun di depan pintu.']] },
  { n: 'Pelanggan jastip', p: 6, k: [['kardus', 'Barangnya ada di kota', 'Ingin jajanan atau belanjaan dari Balikpapan tanpa ikut pergi.'], ['serong', 'Jasa titip', 'Belanjaan dibawa dari Balikpapan ke Grogot.'], ['potret-2', 'Kirim daftar titipan', 'Tulis barang yang kamu mau ke admin.'], ['potret-1', 'Dikabari soal titipan', 'Tanya kabar barangnya lewat chat yang sama.']] }
];
const JUDUL = ['Yang dibutuhkan', 'Yang kami siapkan', 'Cara pesannya', 'Cara kami melayani'];
kelompok($('orang'), ORANG.map((o) => `<button><img src="${gbr('potret-' + o.p)}" alt="" width="240" height="240">${o.n}</button>`).join(''), (i) => {
  $('papan').innerHTML = ORANG[i].k.map(([g, j, t], q) => `<div><img src="${gbr(g)}" alt="" loading="lazy"><p class="ket">${JUDUL[q]}</p><b>${j}</b><p>${t}</p></div>`).join('');
});

/* ---- perjalanan: mobil digeser ---- */
const VIA = [['Speedboat', 'via-speed', 'Mobil mengantar ke Pelabuhan Chevron di Penajam. Kamu menyeberang naik speedboat ke Pelabuhan Semayang, lalu mobil lain sudah menunggu di Balikpapan.'], ['Ferry', 'via-ferry', 'Mobil ikut naik ferry dari Penajam ke Kariangau, jadi kamu dan bawaanmu tetap satu mobil.'], ['Jembatan', 'via-jembatan', 'Lewat Jembatan Pulau Balang. Tidak ada penyeberangan, mobil jalan terus.'], ['Darat', 'via-darat', 'Untuk Penajam dan Banjarmasin, perjalanannya lewat jalur darat.']];
const LANGKAH = [['Pesan', 'potret-2', 'Chat admin', 'Sebutkan tujuan, tanggal, dan jumlah penumpang. Admin menunjukkan jadwal yang cocok.'], ['Kursi', 'koper', 'Kursimu dikunci', 'Setelah pesanan dikonfirmasi admin, kursinya jadi milikmu. Tinggal siapkan koper.'], ['Jemput', 'rumah', 'Dijemput di rumah', 'Mobil datang ke alamatmu dan bawaanmu dimuat. Tidak ada acara cari terminal.'], ['Jalan', '', 'Pilih jalur yang pas', ''], ['Sampai', 'serong', 'Sampai depan pintu', 'Rumah, kantor, atau bandara. Turun di tempat yang memang kamu tuju.']];
let langkah = -1, via = 0;
const g = $('geser'), mobil = $('mobilGeser');
$('titik').innerHTML = LANGKAH.map((l) => `<button>${l[0]}</button>`).join('');
const T = [...$('titik').children];
const cerita = () => {
  const [, gambar, judul, teks] = LANGKAH[langkah], v = langkah === 3;
  $('cerita').innerHTML = `<img src="${gbr(v ? VIA[via][1] : gambar)}" alt=""><div><b>${judul}</b><p class="besar">${v ? VIA[via][2] : teks}</p>${v ? `<div class="pilih">${VIA.map((a, i) => `<button aria-pressed="${i === via}">${a[0]}</button>`).join('')}</div>` : ''}</div>`;
  $('cerita').querySelectorAll('.pilih button').forEach((b, i) => b.addEventListener('click', () => { via = i; cerita(); $('cerita').querySelectorAll('.pilih button')[i].focus({ preventScroll: true }); }));
};
const maju = () => {
  const v = +g.value, n = Math.round(v);
  mobil.style.transform = `translateX(${v / 4 * (g.clientWidth - mobil.clientWidth)}px)`;
  if (n !== langkah) { langkah = n; cerita(); T.forEach((b, i) => i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); g.setAttribute('aria-valuetext', LANGKAH[n][2]); }
};
let jalan = 0;
const menuju = (n) => {
  cancelAnimationFrame(jalan);
  const a = +g.value, t0 = performance.now(), d = tenang ? 1 : 450;
  const f = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / d)); g.value = a + (n - a) * (1 - (1 - k) ** 3); maju(); if (k < 1) jalan = requestAnimationFrame(f); };
  jalan = requestAnimationFrame(f);
};
g.addEventListener('pointerdown', () => cancelAnimationFrame(jalan));
g.addEventListener('input', maju);
g.addEventListener('change', () => menuju(Math.round(+g.value)));
g.addEventListener('keydown', (e) => {
  const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (n) { e.preventDefault(); menuju(Math.max(0, Math.min(4, langkah + n))); }
});
T.forEach((b, i) => b.addEventListener('click', () => menuju(i)));

/* ---- kursi ---- */
const KURSI = [['1A', 34.99, 42.8], ['2A', 31.79, 60.09], ['2B', 50, 60.09], ['2C', 68.21, 60.09], ['3A', 32.43, 76.81], ['3B', 50, 76.81], ['3C', 67.57, 76.81]], duduk = new Set();
const status = () => { const n = duduk.size; $('status').textContent = n === 0 ? 'Mobilnya masih kosong. Pilih satu kursi.' : n === 1 ? 'Baru satu penumpang. Tetap berangkat!' : n === 7 ? 'Penuh! Jamnya tetap sama.' : `${n} penumpang. Berangkat di jam yang sama.`; };
KURSI.forEach(([n, x, y], i) => {
  const b = document.createElement('button');
  b.style.cssText = `left:${x}%;top:${y}%`; b.setAttribute('aria-label', 'Kursi ' + n); b.innerHTML = `<span>${n}</span>`;
  const ubah = () => { const ada = duduk.has(n); if (ada) { duduk.delete(n); b.querySelector('img').remove(); } else { duduk.add(n); b.insertAdjacentHTML('beforeend', `<img src="${gbr('duduk-' + (i + 1))}" alt="">`); } b.setAttribute('aria-pressed', !ada); status(); };
  b.setAttribute('aria-pressed', false); b.addEventListener('click', ubah); $('kabin').append(b); if (i === 0) ubah();
});

/* ---- rute dan miniatur ---- */
const KOTA = { grogot: ['Tanah Grogot', '#0B7D5C', '#fff'], batukajang: ['Batu Kajang', '#5B35D6', '#fff'], penajam: ['Penajam', '#FF8A3D', '#0B2A5B'], balikpapan: ['Balikpapan', '#1E6FE0', '#fff'], samarinda: ['Samarinda', '#C92F63', '#fff'], banjarmasin: ['Banjarmasin', '#FFC02E', '#0B2A5B'] };
const JADWAL = [['grogot', ['balikpapan', 'samarinda'], '09.00', '', 'speed'], ['grogot', ['penajam'], '09.00', '', 'darat'], ['grogot', ['banjarmasin'], '20.00', '', 'darat'], ['grogot', ['balikpapan', 'samarinda'], '21.00', '', 'ferry'], ['balikpapan', ['batukajang'], '12.00', '13.00', 'speed'], ['balikpapan', ['grogot'], '13.00', '', 'speed'], ['balikpapan', ['grogot'], '17.00', '', 'ferry'], ['samarinda', ['grogot'], '13.00', '', 'ferry'], ['banjarmasin', ['grogot'], '20.00', '', 'darat'], ['penajam', ['grogot'], '14.00', '', 'darat'], ['batukajang', ['balikpapan', 'samarinda'], '09.00', '', 'speed'], ['batukajang', ['penajam'], '12.00', '13.00', 'darat'], ['batukajang', ['penajam'], '16.00', '17.00', 'darat'], ['batukajang', ['balikpapan', 'samarinda'], '20.00', '21.00', 'darat']];
const LEWAT = { speed: 'Nyeberang naik speedboat', ferry: 'Nyeberang naik ferry', darat: 'Jalur darat' };
let sudut = 0, tarik = null, balik = 0;
const putar = (s) => { sudut = Math.max(-40, Math.min(40, s)); const n = Math.round((sudut + 40) / 5); $('lembar').style.transform = `translate(${-(n % 6) * 16.66667}%,${-Math.floor(n / 6) * 33.33333}%)`; $('putar').setAttribute('aria-valuenow', Math.round(sudut)); };
const ayun = (dari) => { cancelAnimationFrame(balik); if (tenang) return putar(0); const t0 = performance.now(), f = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 700)); putar(dari * (1 - k) ** 3); if (k < 1) balik = requestAnimationFrame(f); }; balik = requestAnimationFrame(f); };
const M = $('putar');
M.addEventListener('pointerdown', (e) => { cancelAnimationFrame(balik); tarik = [e.clientX, sudut]; M.setPointerCapture(e.pointerId); });
M.addEventListener('pointermove', (e) => tarik && putar(tarik[1] + (e.clientX - tarik[0]) * .3));
['pointerup', 'pointercancel'].forEach((n) => M.addEventListener(n, () => { tarik = null; }));
M.addEventListener('keydown', (e) => { const n = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (n) { e.preventDefault(); putar(sudut + n); } });
const KK = Object.keys(KOTA);
kelompok($('kota'), KK.map((k) => `<button>${KOTA[k][0]}</button>`).join(''), (i) => {
  const k = KK[i], [nama, w, t] = KOTA[k], R = $('rute').style;
  R.setProperty('--w', w); R.setProperty('--t', t); R.setProperty('--k', t === '#fff' ? 'rgba(11,42,91,.28)' : 'rgba(255,255,255,.4)');
  $('nama').textContent = nama; $('lembar').src = gbr('putar-' + k); ayun(38);
  $('jadwal').innerHTML = JADWAL.filter((j) => j[0] === k).map(([, ke, jam, jam2, l]) => `<li><time>${jam}${jam2 ? `<small>atau ${jam2}</small>` : ''}</time><div><b>Ke ${ke.map((q) => KOTA[q][0]).join(' dan ')}</b><span>${LEWAT[l]}</span></div><img src="${gbr('via-' + l)}" alt="" loading="lazy"></li>`).join('');
});

/* ---- pesan WhatsApp ---- */
const PERLU = [['Pesan kursi', 'Halo Paser Express, saya mau pesan kursi. Boleh dibantu jadwal dan titik jemputnya?'], ['Antar jemput bandara', 'Halo Paser Express, saya perlu antar jemput bandara. Boleh dicocokkan dengan jam terbang saya?'], ['Jasa titip', 'Halo Paser Express, saya mau titip belanjaan dari Balikpapan. Bagaimana caranya?'], ['Kerja sama', 'Halo Paser Express, saya sudah lihat profil perusahaannya dan ingin bicara soal kerja sama.']];
kelompok($('perlu'), PERLU.map((p) => `<button>${p[0]}</button>`).join(''), (i) => { $('pesan').textContent = PERLU[i][1]; $('kirim').href = 'https://wa.me/6281255947557?text=' + encodeURIComponent(PERLU[i][1]); });

/* ---- mobil di atas ikut jalan saat halaman digulir ---- */
const L = [...document.querySelectorAll('nav a')], S = L.map((a) => document.querySelector(a.getAttribute('href'))), N = $('mobilNav');
let antre = false;
const gulir = () => { antre = false; const D = document.documentElement, k = D.scrollHeight > innerHeight ? scrollY / (D.scrollHeight - innerHeight) : 0; N.style.transform = `translateX(${Math.min(1, Math.max(0, k)) * (D.clientWidth - 64)}px)`; let kini = -1; S.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) kini = i; }); L.forEach((a, i) => i === kini ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
addEventListener('scroll', () => { if (!antre) { antre = true; requestAnimationFrame(gulir); } }, { passive: true });
addEventListener('resize', () => { gulir(); maju(); });
mobil.addEventListener('load', maju); maju(); gulir();
}
