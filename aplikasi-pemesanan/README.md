# Aplikasi pemesanan Paser Express

![Sembilan layar utama](pratinjau.jpg)

Pilih kota, jam, kursi, titik jemput dan antar, data penumpang, cek dan bayar, lalu tiket dan pantau perjalanan. Langkah terakhir membuka WhatsApp admin dengan rincian pesanan yang sudah terisi; tidak ada pesanan yang tersimpan di server.

## Satu aplikasi: website, pemesanan, finance

Di [kanvas](https://claude.ai/artifact/4CVfvkzCb3zY7dwJ8KLiyw), `Satu` menyatukan tiga bagian dengan pilihan di atas layar:

- **Website** (`ui/sumber/Website.dc.html`): isi profil perusahaan. Tombol "Pesan ke ..." membuka aplikasi dengan rute yang sama.
- **Pesan** (`ui/sumber/Main.dc.html`): aplikasi pemesanan.
- **Finance** (`ui/sumber/Keuangan.dc.html`): pesanan yang selesai masuk sendiri ke "Belum lunas". Catatan tersimpan begitu lengkap, tanpa tombol simpan. Untuk COD, kolom biaya diisi nilai barang yang disetor, jadi hanya selisihnya yang dihitung.

### Versi online

[Paser Express online](https://claude.ai/artifact/DhExHaKfzxyE7CvJbn5ev8) berisi tiga bagian yang sama, dan catatan Finance-nya tersimpan online: dibuka dari HP atau laptop mana pun dengan akun pemilik, isinya sama. Hanya pemilik dan orang yang diberi hak edit yang bisa membaca pembukuannya.

- Rakit: `node daring.mjs` (hasil di `daring/`, tidak ikut disimpan di sini). Uji dua perangkat: `node ui/uji-daring.js`.
- Data: `catatan/<hari>-<kode>` berisi baris per id (baris terhapus bernilai `null`), `atur/utama` berisi kategori dan target.
- Yang belum terkirim dititipkan di perangkat, lalu dikirim saat tersambung lagi.

Finance di kanvas desain tetap contoh dan hanya tersimpan di perangkat. Pembukuan di [Finance lama](https://claude.ai/artifact/38MjwfY9MK6MAU5zAXPPBu) terpisah dan tidak diubah. Di folder `situs/`, Finance hanya ada di `_server/` yang tidak pernah ditayangkan.

Menyusun ulang kanvas dari folder `ui/`: `python3 susun.py terbit`, lalu `python3 gabung.py <canvas.json terbaru>`. Uji: `python3 susun.py lokal`, lalu `node uji-satu.js`.

Aplikasi pemesanannya sendiri ada dua bentuk dari satu sumber (`ui/sumber/Main.dc.html`):

| Bentuk | Isi | Letak |
|---|---|---|
| Aplikasi pemesanan | untuk pelanggan, tanpa isian contoh | folder `situs/pesan/` |
| Prototipe | untuk melihat rancangan, dengan isian contoh | [kanvas](https://claude.ai/artifact/4CVfvkzCb3zY7dwJ8KLiyw) |

## Menayangkan website

![Website di laptop dan HP](pratinjau-website.jpg)

Dua halaman di satu domain: website profil di `paserexpress.web.id`, aplikasi pemesanan di `paserexpress.web.id/pesan`. Tombol pesan di website membawa rute yang dipilih, dan logo di aplikasi kembali ke website.

Isi folder `situs/` sudah lengkap: HTML, skrip, gambar, dan huruf. Tidak perlu server, database, atau perintah build. Paling cepat lewat Cloudflare Pages (gratis, jumlah kunjungan ke halaman statis tidak dibatasi):

1. Masuk ke dash.cloudflare.com, buka **Workers & Pages**, lalu **Create application**.
2. Di bagian Pages pilih **Get started**, lalu **Drag and drop your files**.
3. Isi nama proyek. Nama itu jadi alamatnya: `nama-proyek.pages.dev`.
4. Masukkan zip atau folder `situs/`, tekan **Deploy site**, lalu **Save and Deploy** setelah unggahan selesai.

Versi baru: buka proyeknya, **Create a new deployment**, pilih production, masukkan zip yang baru.

Hosting sendiri (cPanel dan sejenisnya): unggah isi `situs/` ke `public_html` atau ke subfolder mana pun. Pakai https, karena tombol lokasi hanya jalan di https.

Domain sendiri dipasang dari proyeknya: **Custom domains**, **Set up a custom domain**.

Tautan bisa langsung menuju satu rute, misalnya `/pesan/?asal=samarinda&tujuan=grogot`. Nama kotanya: `grogot`, `balikpapan`, `samarinda`, `penajam`, `batukajang`, `banjarmasin`.

Di VPS sendiri (misalnya Sumopod dengan aaPanel): langkahnya di `hosting/PANDUAN-SUMOPOD.md`, pengaman nginx-nya di `hosting/keamanan-nginx.txt`.

### Membuat ulang isi `situs/`

```bash
npm install
```

```bash
node situs.mjs https://paserexpress.web.id
```

Alamatnya dipakai untuk gambar pratinjau saat tautan dibagikan. Zip untuk diunggah:

```bash
python3 -c "import shutil; shutil.make_archive('paser-express-domain', 'zip', 'situs')"
```

### Menambah video di menu Konten

Taruh `nama.mp4` (720×1280) dan gambar depannya `nama.webp` (540×960) di folder `konten/`, jalankan `python3 konten/lama.py`, lalu tambah satu baris di `KONTEN` dalam `ui/sumber/Website.dc.html`: nama berkas, judul, tulisan tombol, tujuan, dan kalau perlu tanggal terakhir tampil. Setelah itu rakit ulang dengan `node situs.mjs`.

### Beda website dengan prototipe

- Semua isian mulai kosong, 1 orang, tanpa bagasi. Nama dan nomor terisi sendiri dari tiket terakhir di perangkat yang sama.
- Kursi belum tersambung ke data penjualan, jadi tertulis "Kursi dicek admin" dan semua kursi bisa dipilih. Admin yang mengunci.
- Tiket disimpan di perangkat pemesan, tanggalnya tetap, dan hilang sebulan setelah berangkat.
- "Pakai lokasi saya" menambahkan tautan peta ke pesan WhatsApp.
- Perjalanan ditulis sebagai simulasi rute. Kartu promo Januari hilang sendiri mulai 1 Februari 2027.
- Tombol kembali di HP mundur satu layar.

## Arah tampilan

- Tiap kota tujuan punya satu warna penuh dan satu miniatur 3D: Balikpapan biru, Samarinda merah muda, Penajam oranye, Banjarmasin kuning, Grogot hijau, Batu Kajang ungu.
- Montserrat. Tombol utama biru tua `#0B2A5B`, aksen kuning `#FFC53D`.
- Kemajuan pesanan ditunjukkan Innova putih yang maju di jalan, bukan titik-titik langkah.
- Tokoh tanpa wajah, tanpa logo merek mobil, tanpa nomor pelat.
- Harga selalu ditulis "mulai".

## Isi yang masih contoh di prototipe

| Bagian | Isi sekarang |
|---|---|
| Susunan kursi (juga di website) | 1A, 2A sampai 2C, 3A dan 3B (6 penumpang, belakang hanya berdua) |
| Kursi yang sudah terisi | contoh |
| Nama, nomor, alamat | Alvar, Citra, 0812 0000 0000, "Jl. Contoh" |
| Promo Januari | "3 dari 5 tiket terkumpul" |
| Nominal DP dan rekening | "dikirim admin lewat WhatsApp" |
| Peta dan posisi mobil | gambar dan simulasi, bukan GPS |

Jadwal dan tarif ada di `ui/sumber/Main.dc.html`: `JADWAL` (rutin) dan `LIBUR` (khusus, hanya di tanggal `MASA`, sekarang 18 Desember 2026 sampai 5 Januari 2027). Selama `MASA` keduanya tampil bersama; kalau jam dan jalurnya sama, yang dipakai tarif khusus. Tambahan kursi depan ada di `DEPAN` (50 = Rp50.000). `Website.dc.html` punya daftar yang sama tanpa tarif, jadi ubah keduanya. Tanggalnya mengikuti hari saat aplikasi dibuka.

## Bunyi interaktif

Semua bunyi ada di `ui/sumber/suara.js` dan dibuat langsung oleh browser, jadi tidak ada berkas suara dan tidak menambah kuota selain skripnya. `susun.py`, `situs.mjs`, dan `daring.mjs` menyisipkannya sendiri ke website dan aplikasi.

- Tiap kota punya tiga nada sendiri. Kursi, bagasi, tempat jemput, jalur speedboat/ferry/jembatan, isian yang kurang, dan pesanan jadi juga punya bunyi masing-masing.
- Di aplikasi, bunyi mengikuti perubahan layar (`bunyikan` di `Main.dc.html`). Di website, bunyi dipanggil di tombolnya.
- Belum ada bunyi sebelum layar disentuh, dan mengetik tidak berbunyi. Tombol pengeras suara mematikan semuanya; pilihannya diingat di HP itu.
- Di iPhone, bunyi dibuat tetap terdengar walau mode senyap aktif (sesi audio `playback` dan satu putaran hening yang berhenti sendiri). Musik lain yang sedang diputar bisa ikut berhenti.
- Uji: `node ui/uji-suara.js ukur`, `pesan`, `web`.

## Mengubah tampilan

```bash
sh siapkan.sh
```

Setelah itu ubah `ui/sumber/Main.dc.html`, lalu dari folder `ui/`:

| Perintah | Guna |
|---|---|
| `python3 susun.py lokal` | menyusun pratinjau lokal |
| `node alur.js`, `node uji2.js`, `node uji3.js` | menekan seluruh alur, interaksi, dan semua kursi di 11 ukuran layar |
| `node potret.js nama 'layar=kursi@390x844'` | memotret satu layar dan mencari teks yang meluap |
| `node kontras.js 'layar=bayar'` | memeriksa keterbacaan teks |
| `node ukur.js` | jarak tombol utama di 18 ukuran layar |
| `python3 susun.py terbit` | menulis `project/Main.dc.html` untuk kanvas |
| `node banding-situs.js` | membandingkan `situs/pesan/` dengan prototipe, 14 layar |
| `node uji-domain.js` | website dan pemesanan di satu domain, dengan pengaman yang sama seperti di server |
| `node uji-jadwal.js` | mencocokkan semua rute, jam, tarif, dan tambahan kursi depan dengan dua poster |
| `node uji-game.js` | memainkan ketiga game sampai selesai; mesinnya di `sumber/game.js`, tautan langsung `/pesan/?main=menu` |
| `node uji-konten.js [folder]` | menu Konten di website: daftar video, pemutar, tombol kembali HP, Esc, dan promo yang hilang setelah masanya |
| `node uji-statistik.js [folder]` | penghitung pengunjung, pencatat di website dan aplikasi, dan halaman `/statistik/` |
| `node uji-scan-tiba.js [folder] [resi]` | Scan paket tiba: kamera palsu berisi enam resi, status pindah sendiri, yang perlu dicek menunggu, kabar sekali tekan |
| `node uji-antrean.js [folder]` | Antrean HP yang rusak atau ditolak tidak menyembunyikan catatan, hapus dari versi lama diabaikan, dan Catatan terhapus bisa dikembalikan |
| `node uji-finance-paket.js [folder]` | Menu Paket dari tempel pesan sampai selesai, termasuk isi pesan WhatsApp |
| `node uji-finance-suara.js` | Bunyi di Finance: tiap tindakan, tombol bisu, dan catatan dari perangkat lain yang diam |
| `node uji-finance-laporan.js [folder]` | Laba rugi, arus kas, neraca, modal, penjualan, customer, unduhan, dan hasil cetak |
| `node uji-catat.js [folder]` | Catat cara Form dan Tabel, laporan per bagian |
| `node uji-meja.js [folder] [owner\|admin]` | Memesankan customer dari menu Order |
| `node uji-admin.js [folder]` | Akun admin input: batas yang boleh dilihat dan diubah, permintaan hapus ke owner, hitungan KPI, dan halaman rusak tidak menghapus catatan |
| `node uji-tamu.js [folder]` | Akun investor dan mitra: login, isi yang boleh dilihat, semua pintu tulis tertutup, hapus akun |
| `node uji-promo.js [folder]` | Izin info promo, isian yang diingat di HP pemesan, saringan Customer, hitungan 5 tiket gratis 1 |
| `node uji-finance.js [folder]` | Finance di server sendiri: penyimpan data, dua perangkat, pesanan WhatsApp, sambungan putus |
| `node uji-situs.js` | memakai `situs/pesan/` seperti pemesan: isian kosong, tombol kembali, tiket di hari lain, lokasi, laptop |
| `node kuota.js` | kuota dan waktu buka pertama di 4G lambat |
| `node ikon.js`, `node pratinjau-situs.js` | ikon aplikasi, gambar pratinjau tautan, dan gambar tampilan website |

`galeri.py` membuat 14 layar lain di kanvas; semuanya memakai `Main`, jadi ikut berubah sendiri. `blob.json` memetakan nama gambar ke alamatnya di kanvas.

Gambar 3D dibuat di `studio/` dengan three.js. Contoh merender ulang satu benda dari folder itu:

```bash
node render.js hasil 440 400 48 '[{"a":"mes"}]'
```

## Statistik pengunjung

- `statistik/jejak.js` masuk ke skrip website dan aplikasi. Ia mengambil `/jejak.txt?e=...` di server sendiri, hanya kalau alamatnya sama dengan domain yang dipakai saat merakit. Yang dikirim: buka halaman, rute yang jadwalnya dibuka, game, tekan chat, dan kirim pesanan. Data pemesan tidak ikut.
- `statistik/hitung.py` membaca catatan Nginx tiap 5 menit dan menulis angka per hari ke `/var/lib/paser-statistik/data.json`. Alamat IP tidak disimpan di sana. Hari dihitung menurut WITA.
- `statistik/index.html` dan `statistik.js` jadi halaman `/statistik/`, dikunci kata sandi (nama: `paser`).
- `statistik/pasang.sh` ikut di zip dalam `_server/` dan dijalankan sendiri oleh `hosting/perbarui-website.sh`. Lupa kata sandi: `bash /root/paser-statistik/pasang.sh sandi`.
- Tautan di bio bisa diberi tanda asal: `https://paserexpress.web.id/?dari=tiktok`.

## Finance di domain sendiri

- Alamatnya `/finance/`, dikunci kata sandi, dengan daftar akun yang terpisah dari statistik. Berkasnya ada di `_server/finance/` dalam zip dan dipasang di luar folder situs, jadi tidak pernah terbuka untuk umum.
- `finance/layanan.py` menyimpan catatan di `/var/lib/paser-finance/data/buku.db` (SQLite). Layanan `paser-finance` hanya bisa dihubungi Nginx lewat soket. Tiap perubahan dicatat beserta nama akunnya selama setahun, dan salinan harian disimpan 30 hari di `data/cadangan/`.
- `finance/awan.js` menyambungkan halaman Finance ke layanan itu; tampilannya tetap dari `ui/sumber/Keuangan.dc.html`.
- `finance/akun.sh` dipasang sebagai `/root/akun.sh`: `bash /root/akun.sh finance NAMA` (buat akun atau ganti sandi), tambah `hapus` untuk menghapus. `statistik` juga bisa.
- **Pesanan langsung masuk**: aplikasi pemesanan mengirim ke `/pesan-masuk`, satu-satunya pintu umum ke layanan Finance. Isinya diperiksa ketat, dan jumlahnya dibatasi (Nginx 6 per menit per alamat; 6 per nomor dan 200 total per hari). Pintu ini hanya bisa menambah, tidak bisa membaca apa pun. Pesanan disimpan sebagai baris `kas: 'web'` dan belum dihitung di laporan sampai ditekan **Terima dan buat tiket** di menu Order. Kalau pintunya gagal, pemesan diarahkan mengirim lewat WhatsApp seperti semula. Pesan WhatsApp yang ditempel memakai id yang sama, jadi tidak dobel.
- **Notifikasi HP**: Web Push tanpa isi (nama dan nomor pemesan tidak lewat server Apple atau Google). Kuncinya dibuat sendiri di server, `finance/sw.js` menampilkan pemberitahuannya setelah menanyakan jenisnya ke `/kabar-hp` (pesanan baru, atau permintaan hapus yang hanya dikirim ke HP owner; jawabannya cuma jenis, dikunci alamat HP itu), dan tiap HP menyalakannya di menu Order. iPhone perlu iOS 16.4 ke atas dan Finance dibuka dari ikon di Layar Utama. Tes: `uji-pesan.js` (perlu Nginx dan OpenSSL di komputer penguji).
- **Order**: isi dari foto atau screenshot data penumpang, tempelan, atau diketik. Hasil baca selalu diperiksa dulu. Sesudah disimpan muncul tiket sekaligus nota: gambar untuk dibagikan, dan teks ke nomor penumpangnya.
- **Akun admin input** (`/admin/`): mengisi order, paket, dan catatan uangnya sendiri. `untuk_admin()` di `layanan.py` menyaring laba, persen bagi hasil, kas, modal, dan target; `tulis_admin()` mengabaikan perubahan yang bukan haknya, memasang persen dari pengaturan, dan mengabaikan hapus: admin hanya bisa minta (`mh` waktu, `mha` alasan), owner menyetujui atau menolaknya di Ringkas. Yang boleh dibuang admin hanya pesanan aplikasi yang ditolak. Tiap baris diberi `oleh`.
- **KPI admin**: tiap pekerjaan dicatat server di tabel `kerja`, dihitung `kpi()`, dan targetnya diisi owner di Atur. Pesanan aplikasi yang datang jam 21.00 sampai 07.00 dihitung menunggu sejak 07.00.
- **Wilayah paket**: `WILAYAH` di `Keuangan.dc.html`. Ongkir per kg per resi, tarifnya di Atur (`ong`, `ong_random`, `ong_kec`). Kelebihan sampai 0,3 kg belum menambah hitungan (`hitungKg`). Antar opsional hanya untuk Grogot. Tagihan = COD dibulatkan ke atas ke ribuan, lalu ditambah ongkir dan antar (`tagihanPaket`); menandai status tidak menghitung ulang. Paket lama tanpa `wil` tetap memakai harga lamanya.
- **Kurir antar** (`/kurir/`, beda dari rekening kurir ekspedisi): halaman kecil sendiri (`finance/kurir.js`, `kurir.css`). Paket membawa `alm` (alamat), `kra` (akun kurir), `srh` (waktu diserahkan). Paket yang diminta diantar (`ant`, atau kecamatan yang sudah tiba) langsung tampil di semua akun kurir sebagai "Menunggu diambil" (`paket_tunggu()`, tanpa nomor HP) dan bisa diambil sendiri begitu `tiba`; admin tetap bisa menyerahkan langsung. Selain itu `baca_kurir()` hanya mengirim paket milik akun itu: nama, nomor, alamat, resi, dan tagihan. Foto paket (`ft`, atau `fb`) tampil di kurir lewat `/kurir/api/foto/<kode>`. "Sudah sampai" wajib membawa foto bukti baru (`fa`): kurir mengunggahnya dulu ke `/kurir/api/foto`, dan server menolak (`tanpa_foto`) bila kosong atau fotonya sudah dipakai. `fa` tidak punya link umum dan tidak bisa diubah admin. `tulis_kurir()` mengisi `smp`, `bcr`, `tn`, `ggt`, `gga`; tunai langsung melunasi paket dan dihitung sebagai uang di kurir sampai kantor menekan sudah disetor (`tns`), QRIS atau transfer menunggu dicek kantor. Kurir bisa mengurungkan 15 menit. Uji: `uji-antar.js`.
- **Rekening kurir**: `paket.kurir` = daftar `{id, nama, rek, mati}` di Atur (owner). Paket menyimpan `kur` (id kurir, atau `kantor` kalau dibayar setelah tiba), `trf` (uang yang masuk ke kurir), dan `setor` (waktu disetor). Setoran = `trf` dikurangi COD asli (`setoran`). `paket.rek` lama otomatis jadi kurir pertama `k1`. Uji: `uji-finance-kurir.js`.
- **Biaya transit non COD**: ditagih saat berangkat (`teksTransit`) ke `paket.rek_pe` atau `paket.qris` (`{teks, nama, sisi, bit}`). Gambar QRIS diperiksa CRC-nya lalu digambar ulang per tagihan (`lukisQris`); fotonya sendiri tidak disimpan. QRIS bawaan ada di `QRIS` dan `ui/qris-paser-express.jpg`, juga dipakai tiket di aplikasi pemesanan (`ui/aset/qris.webp`); kalau QRIS-nya berganti, ketiganya diganti bersama. Uji: `uji-finance-transit.js`.
- **Paket tiba dan tanggal**: `teksTiba()` hanya menyebut biaya yang belum dibayar dan menawarkan antar sekali untuk semua paket yang tiba bersamaan (`calonTiba()`: tanggal sama langsung ikut, tanggal lain dipilih sendiri). `layarJalan()` mengumpulkan non COD yang belum ditagih saat berangkat dari Banjarmasin. Tanggal paket (paling jauh besok, `tglSah()`) diisi di Paket baru dan bisa diubah di Rincian.
- **Menghapus catatan**: hanya baris yang ditandai di `niat` (lewat `buangkan()`) yang dikirim sebagai hapus. Baris yang sekadar hilang dari layar tidak dianggap dihapus.
- **Akun investor dan mitra** (`/mitra/`): dibuat di Finance, Atur, dan hanya bisa melihat. Pintunya terpisah dari `/finance/`; `layanan.py` hanya menerima masuk dan keluar di sana, tanpa jalur tulis. Yang dikirim disaring di `saring()`: tanpa nama, nomor, alamat, atau resi; mitra hanya menerima baris unitnya, investor semua angka. Sandi dibuat server (scrypt, tampil sekali), sesi 30 hari, dan ganti sandi atau hapus akun mengeluarkan semua HP akun itu. Halaman masuk: `finance/masuk.css` dan `finance/masuk.js`.
- **Customer dan promo**: izin info promo (`promo` 1 atau 0) berasal dari centang di aplikasi pemesanan yang awalnya kosong, atau diisi di Ubah customer; yang terbaru yang dipakai. Tiket gratis dihitung dari order lunas Januari 2027 per nomor, rute, dan jam (`PROMO` dan `tiketPromo` di `Keuangan.dc.html`). Aplikasi pemesanan mengingat nama, nomor, dan alamat tiap kota di HP pemesan saja (kunci `data`).
- **Scan tiba** (menu Paket): tiap resi yang di-scan langsung pindah ke Tiba (`sct` = waktu scan), lalu menunggu dikabari di "Sudah tiba, belum dikabari" (`kbt` = waktu dikabari). COD belum lunas, di atas 1 kg yang belum ditimbang, dan resi yang belum terdaftar menunggu di "Sudah di-scan, perlu dicek" (disimpan di HP yang men-scan) dan pindah sendiri setelah beres. Tombol Foto di tiap hasil memotret dari kamera yang sedang menyala (jadi foto tiba `ft`); foto resi yang belum terdaftar menunggu di HP itu (`w:<resi>`) sampai paketnya diinput. Isian dari Scan resi juga bisa ditambah foto.
- **Foto dan scan** (`finance/baca.js`): tulisan dibaca Tesseract, barcode dibaca ZXing, semuanya di HP dari folder `baca/` milik server sendiri. Foto order tidak dikirim dan tidak disimpan. Kamera hanya diizinkan di `/finance/` (lihat header di `finance/pasang.sh`).
- **Foto massal dan link foto**: banyak foto paket (paling banyak 80 sekali pilih) diperiksa dalam satu daftar. Resi yang sudah ada hanya dipasangi foto, sisanya jadi paket baru. Foto dikecilkan di HP (sisi 1400 px, tanpa EXIF), dikirim ke `api/foto`, dan disimpan di `data/foto/<kode acak 128 bit>`. Kolom `fb` = foto berangkat, `ft` = foto tiba; link umum `/foto/<kode>` ikut di pesan biaya transit dan pesan tiba, dan hanya terbuka selama kodenya terpasang di paket. Link dipakai 90 hari, berkasnya dibuang sesudah 100 hari; yang tidak terpasang dibuang sesudah 2 hari. Batas ruang 3 GB. Foto tidak ikut di `cadangan/`. Tangkapan layar chat tidak bisa dilampirkan. Tes: `ui/uji-foto.js`.
- **Satu nama, banyak foto dan resi**: foto massal yang resinya sama, atau nama dan wilayahnya sama dan nomornya tidak bertentangan, langsung jadi satu isian (`satukanSama`); sisanya dipilih lewat "Satukan foto satu nama". Kolom resi menerima banyak baris, tiap resi jadi satu paket dengan berat dan COD sendiri (`per`). Foto yang resinya terbaca (`rf`) hanya dipasang ke paket itu, yang lain ke semua paket di isian itu. Foto pertama di `fb`, berikutnya di `fbx` (kode dipisah spasi, paling banyak 20 foto). Link fotonya ikut di tagihan COD, biaya transit, dan pesan tiba. Tes: `ui/uji-satukan.js`.
- **Satu kartu untuk paket kembar**: customer, tanggal, wilayah, dan tahap yang sama tampil satu kartu (`kunciKembar`), lengkap dengan "Scan tiba" untuk resi di kartu itu. COD dan non COD yang belum dibayar tetap terpisah karena tujuan transfernya beda; kalau sebenarnya satu COD, tekan "Jadikan satu COD dengan …" (`gabungkan`, bisa diurungkan atau dipisah lagi di Rincian). Kolom cari ada di paling atas halaman Paket.
- **Menu Paket ringkas**: satu status sekaligus (kotak Baru, Ditagih, Di jalan, Tiba, Diantar, Selesai), dikelompokkan per tanggal dan wilayah, satu baris per customer; tombolnya muncul saat baris ditekan. Isian paket baru dan daftar pekerjaan (setoran, berangkat, foto bukti) dibuka lewat tombol. "Tampilkan semua terbuka" mengembalikan tampilan lama, diingat per HP. Tes alur lama memakai tampilan itu lewat `ui/lengkap.js`, tampilan ringkas diuji di `ui/uji-ringkas.js`.
- **Beberapa resi, satu harga COD**: pesan ekspedisi yang memuat beberapa resi dalam satu kurung (`uraiPaket`), "Scan 2 resi atau lebih, satu COD" (kamera tetap menyala, `dapatBanyak`), dan kolom resi berisi lebih dari satu jadi satu paket per resi. Harganya dibagi dalam ribuan bulat (`pecahCod`), jadi jumlahnya persis dan pembulatannya sekali; `gab` = penanda satu tagihan, `gbc` = harga gabungan dari ekspedisi. Tagihan, pelunasan, pilihan kurir, rekap setoran, dan ubah COD berlaku untuk semua resi sekaligus. Di isian, "COD satu harga untuk N resi" bisa dimatikan. Sesudah menempel pesan, "Tambah foto paket tadi" mencocokkan foto ke resinya; yang tidak terbaca dipasang ke semua resi di pesan itu, yang resinya beda ditolak. Tes: `ui/uji-gabung.js`.
- **Diskon ongkir**: hanya owner, di Rincian paket. `dis` = potongan, `dsp` = persennya kalau diisi persen, dihitung ulang saat ongkir berubah. Paling besar seharga ongkirnya.
- **Jastip antar kota**: pelanggan mengisi di `/pesan/` (tombol Jastip di beranda), dikirim bersama fotonya ke `/jastip-masuk` → `jastip()` di `layanan.py`. Barisnya `ord:1, jst:1`: pengirim di `name/hp/jpt`, penerima di `pnm/phn/trn`, barang di `brg`, foto di `fb`. Harganya 0 sampai admin mengisinya (paling murah Rp100.000, `JASTIP`), jadi belum masuk laporan. Format Pengirim/Penerima dari chat dibaca `bacaJastip`.
- **Hapus harus disebut**: kiriman owner yang mengosongkan baris wajib menyertakan `hapus: [id]`; tanpa itu server mengabaikannya dan mengirim balik isinya (halaman lama yang masih terbuka di HP mengira baris yang tidak tampil sudah dihapus). Catatan yang terhapus 60 hari terakhir disusun ulang dari riwayat dan bisa dikembalikan di Atur, Catatan terhapus (`/terhapus`, `/pulihkan`).
- **Cadangan lengkap** (Atur): buku.db, foto, dan kunci notifikasi dalam satu tar bersandi (openssl aes-256-cbc, pbkdf2 600 ribu putaran). Sandinya hanya dipegang di memori server 15 menit. Memulihkan: `bash /root/pulihkan.sh BERKAS`, data yang sekarang dipindahkan ke `data-sebelum-<waktu>`, tidak dihapus. Ringkas mengingatkan kalau 7 hari belum diunduh.
- **Versi baru** (`finance/segar.js`): server menyebut versi halamannya di kepala `X-Versi`; halaman yang masih terbuka dari versi lama memuat ulang sendiri kalau tidak ada isian, lembar, kamera, atau kiriman yang sedang jalan.
- **Banyak terhapus**: 5 catatan dalam 10 menit membunyikan HP owner, paling sering sekali per 10 menit. Uji ketiganya: `node ui/uji-pengaman.js [folder-foto] [server|web]`.
- **Foto sementara** (`finance/titip.js`): foto yang belum disimpan dititipkan di IndexedDB HP itu sendiri, terpisah per akun, tanpa batas waktu. Refresh = lembarnya terbuka lagi; ditutup = ada di kartu Foto belum disimpan (menu Paket atau Order). Hilang hanya kalau disimpan, dibuang, atau keluar akun (ditanya dulu). Foto yang sedang dikirim ke server dan foto bukti kurir juga dilanjutkan. Jastip di halaman pemesanan memakai sessionStorage, bertahan selama tabnya belum ditutup. Uji: `node uji-titip.js`.
- **Nomor otomatis**: `nomorNama` mencari nomor untuk nama yang sama persis. Satu nomor langsung terisi, lebih dari satu ditampilkan sebagai pilihan, dan nomor yang diketik sendiri tidak ditimpa. Untuk paket, nomor yang diisi di satu paket atau satu foto ikut mengisi paket lain bernama sama yang masih kosong (`samaNomor`, `samaCek`).
- **Melihat foto** memakai lapisan sendiri (`bukaFoto`): tombol tutup, Escape, dan tombol kembali HP hanya menutup fotonya.
- **Riwayat dan KPI kurir**: `/kurir/api/riwayat?bln=2027-01`, hanya paket akun itu, tanpa nomor dan alamat customer.
- **Paket sudah diterima**: diantar kurir (`smp`, foto `fa`) atau diambil di kantor (`amb`, foto `fk`, tombol "Foto diambil di kantor" di kartu paket yang sudah tiba). Keduanya muncul di kartu "Kirim foto bukti" paling atas layar Paket, berisi link foto dan ucapan terima kasih; `bks` = waktu diteruskan. HP owner dan admin berbunyi (`bukti`) tiap kurir selesai mengantar.
- **Timbang ulang**: paket di atas 1 kg (`kg > 1`) harganya perkiraan sampai ditimbang di kantor Tanah Grogot (`tbg`). Pesan tagihan menyebutnya; tombol "Timbang ulang" menghitung lagi ongkirnya. Sakelar "Ongkir perkiraan": `paket.kira` di Atur untuk semua paket, `kir` di kartu paket (0 ikut Atur, 1 mati, 2 nyala).
- **Mitra lepas** (`/lepas/`, peran akun `lepas`): halaman kecil sendiri (`finance/lepas.js`, `lepas.css`, memakai dasar `kurir.css` dan `notif.js`). Stand by disimpan di tabel `lepas`: kota, tujuan, tanggal, jam, kursi, TNKB, dan foto unit yang wajib diambil langsung dari kamera (paling lama 6 jam). Mati sendiri setelah jam berangkat.
- **Jadwal dadakan, charter, private**: `GET /jadwal-dadakan` hanya berisi rute, waktu, sisa kursi, dan jenis unit, tanpa identitas mitra. `POST /sewa-masuk` masuk ke Pesanan baru tanpa harga (`sew`, `lma`, `ctt`, `dad`); harganya diisi owner atau admin.
- **Mengalihkan order**: mitra lepas tidak pernah menerima pesanan langsung. Owner atau admin menekan "Unit utama tidak bisa? Alihkan" di kartu order: `lps` = akun mitra, `lpa` = waktu, `lpv` = stand by yang mana, `lpb` = pembukuan sebelumnya. Jawaban mitra di `lpj`, `lpw`, `lpk`, sah hanya kalau `lpw >= lpa`. Nomor customer baru terlihat mitra setelah menjawab Siap. Ditarik kembali = pembukuan lama dipulihkan.
- Tes keempatnya: `node ui/uji-jastip.js [folder-foto] [jastip|riwayat]`.
- Tes mitra lepas, dadakan, charter, private, timbang ulang, dan foto bukti: `node ui/uji-lepas.js [folder-foto] [server|alur|paket]`.
- **Akun pelanggan dan koin** (`/akun/`): halaman terbuka (`finance/akun.js`, `akun.css`), datanya baru dikirim setelah masuk dengan nomor WhatsApp dan PIN 6 angka. Mendaftar menghasilkan kode `PE-xxxxx` yang dikirim pelanggan dari WhatsApp-nya; admin atau owner menyetujui di layar Order kalau kodenya memang datang dari nomor itu. Lupa PIN = daftar ulang dengan nomor yang sama, saldonya tetap. Tabelnya `pelanggan`, `pendaftar`, `sesip`, `topup`, dan `koin` (buku mutasi, saldo selalu dijumlahkan dari sini).
- **Aturan koin**: 1 koin = Rp1, hanya untuk bayar layanan. Top up Rp20.000 sampai Rp2.000.000 masuk setelah bukti transfernya disetujui. Bonus `koin_persen` (bawaan 1%, owner mengubahnya di Atur) dari baris lunas yang sudah selesai sejak akun dibuat, tanpa harga barang COD, sekali per transaksi. Yang dibayar koin tercatat di `kn` pada barisnya dan ikut dalam `amt`; `jaga_koin` dan `selaras_koin` menjaga supaya kiriman Finance yang usang tidak menimpanya, dan koinnya kembali kalau barisnya dihapus. Tidak bisa untuk paket COD, paket yang ongkirnya masih perkiraan, dan baris `mt`.
- **Koin di laporan**: server menulis satu baris per hari di `catatan/koin` (`tp` top up, `bn` bonus dan koreksi, `pk` terpakai). Top up adalah uang masuk tetapi bukan pendapatan; saldo yang belum dipakai tampil di Neraca sebagai kewajiban "Koin pelanggan", dan bonus jadi beban saat diberikan.
- **Menu Travel dan Transit Paket**: terpisah di menu bawah `/pesan/` dan di website; `/pesan/?main=paket` langsung membuka paket. Tarifnya ikut Atur lewat `/jadwal-dadakan` (`tarif`).
- Tes akun, koin, laporannya, dan menu paket: `node ui/uji-koin.js [folder-foto] [server|alur|kantor|web]`.
- **Potongan harga** (`dis`): hanya di layar nota owner; server mengabaikan `dis` dari admin. `total` selalu harga sesudah potongan, jadi laporan tidak perlu menghitung lagi. Isian Harga total di Ubah order menampilkan harga sebelum potongan.
- **Bagian usaha** (`bk` di tiap baris): `paket`, `hitam`, `silver`, `fee`, atau kosong untuk umum. Baris unit menyimpan persen kas (`sk`) dan persen mitra (`sm`) saat dicatat, jadi mengubah persen di Atur tidak mengubah catatan lama. `mt` = uang masuk dipegang mitra atau pengeluaran dibayar mitra. Baris `kas` (tambah, pakai, mitra, saya, tf, tr) hanya menggerakkan kas atau hutang transfer, bukan pemasukan usaha.
- Laba gabungan = umum + paket + fee + bagian Paser Express dari tiap unit. Kas unit dan bagian mitra tidak ikut dihitung sebagai laba.
- Rekap harian WhatsApp bisa ditempel utuh di Catat; total di pesan dicocokkan dengan jumlah barisnya. Tes: `uji-finance-mitra.js` dan `uji-finance-order.js`.
- **Laporan keuangan** (menu Laporan): Ringkasan, Laba rugi, Arus kas, Neraca, Modal, Penjualan, Customer. Order dan paket dihitung penuh (`hasil`) begitu tercatat walau belum dibayar, dan ditaruh di tanggal berangkat; uangnya dicatat pada tanggal diterima (`by`), selisihnya jadi uang muka atau piutang. Saldo kas unit dan hutang ke mitra hanya memakai uang yang sudah diterima (`terima`). Order yang berangkat sesudah periode yang dibuka disebut di kartu "order berangkat di …". Unit mitra tetap hanya dihitung bagian Paser Express; kas unit dan hak mitra tampil sebagai kewajiban.
- Modal, aset, dan pinjaman disimpan sebagai baris `kas: 'modal'` dengan `mod` (kasawal, asetawal, hutangawal, setor, prive, aset, susut, pinjam, cicil). Customer dikumpulkan dari order dan paket menurut nomor WhatsApp; alamat dan catatannya di baris `kas: 'kontak'`. Tes: `uji-finance-laporan.js` (angka hitungan tangan dan 500 catatan acak yang harus saling cocok).
- Menu Paket: tempel pesan konfirmasi kurir (nama, resi, nomor, COD terbaca sendiri), lalu tagih, kabari tiba, dan tandai lunas atau selesai. Pesan WhatsApp dibuka lewat tautan `wa.me`, jadi tetap dikirim dengan tangan dan foto tidak bisa ikut. Rekening kurir, batas transfer, dan biaya diisi di Atur, bukan di kode.
- Uang COD dicatat sebagai setoran (`fee`), jadi hanya biaya transit dan antar yang masuk laba.
- Reset VPS menghapus catatan. Unduh cadangan dari Atur sebelum itu.
- **Laporan berpola spreadsheet** (menu Laporan, owner): tab Setup, Income, Expenses, Comparison, Custom, Laba Rugi, 5-Year, Annual, Sales Tax, Balance Sheet, urutannya sama dengan spreadsheet pemilik (`layarLb` dan metode berakhiran `Lb`/`lb…`). `hitungLb` menghitung kotor per kategori; bagian mitra unit jadi satu baris pengeluaran "Bagi hasil …", jadi labanya selalu sama dengan `jumlah()`. Laporan lama (`layarLapor`) hanya dipakai login investor/mitra dan daftar customer. Berkas .xlsx dibaca di peramban (`bacaXlsx`), baris yang sama tidak dobel (`siapkanImpor`). "Mulai dari kosong" menghapus lewat `buangkan()` sesudah cadangan diunduh, bisa dikembalikan dari Catatan terhapus. Bulan dan tahun mulai, tujuan, dan catatan disimpan di `atur/utama.paket` (`bulan_mulai`, `tahun_mulai`, `tujuan`, `catatan_lb`). Tes: `ui/uji-finance-laporan.js`.
- **Input seperti spreadsheet** (menu Catat serta tab Income dan Expenses): satu tabel yang sama (`tabelLb`). Baris `+` untuk catatan baru (`lb.dr`, disimpan sementara di sessionStorage), baris lain diubah langsung di selnya dan tersimpan saat selnya ditinggalkan (`lepasSel`). Arti kolom, saran sekali tekan, dan akibatnya ke laba muncul di bawah baris yang dipegang (`petunjukLb`, `saranLb`). Paket dan order tetap dibuka di menunya sendiri. "Ganti semua data lama" (`gantiSemua`) ada di Laporan, Setup, Ambil dari spreadsheet.
- **Laporan per bagian** (`state.lapBg`): Gabungan, Paket, Travel, lalu Reborn Hitam, Reborn Silver, dan Travel umum (`BAGIAN_LB`: umum dan mitra fee). Gabungan dan Semua travel memakai bagian Paser Express dari unit mitra; laporan unitnya sendiri dihitung penuh. Tabel LABA PER BAGIAN (`pecahLb`) selalu menjumlah ke laba di atasnya.
- **Catat** punya dua cara, Form (bawaan) dan Tabel, diingat per HP (`paser-catat-cara`). Isian Form yang belum lengkap bertahan di sessionStorage.
- **Pesankan customer** (menu Order, owner dan admin): bingkai `pesankan.html`, yaitu aplikasi pemesanan yang sama dengan tanda `data-kantor` (dibuat `situs.mjs`). Hubungannya lewat `window.PASER_MEJA` di Keuangan. Elemen `data-umum` disembunyikan, kunjungannya tidak masuk statistik. Bingkai ini butuh `frame-ancestors 'self'` di `pasang.sh`.
