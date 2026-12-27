# Aplikasi pemesanan Paser Express (rancangan tampilan)

![Sembilan layar utama](pratinjau.jpg)

Prototipe yang bisa ditekan: pilih kota, jam, kursi, titik jemput dan antar, data penumpang, cek dan bayar, lalu tiket dan pantau perjalanan. Belum ada pesanan yang tersimpan di server; langkah terakhir membuka WhatsApp admin dengan rincian pesanan yang sudah terisi.

Kanvas: https://claude.ai/artifact/4CVfvkzCb3zY7dwJ8KLiyw

## Arah tampilan

- Tiap kota tujuan punya satu warna penuh dan satu miniatur 3D: Balikpapan biru, Samarinda merah muda, Penajam oranye, Banjarmasin kuning, Grogot hijau, Batu Kajang ungu.
- Montserrat. Tombol utama biru tua `#0B2A5B`, aksen kuning `#FFC53D`.
- Kemajuan pesanan ditunjukkan Innova putih yang maju di jalan, bukan titik-titik langkah.
- Tokoh tanpa wajah, tanpa logo merek mobil, tanpa nomor pelat.
- Harga selalu ditulis "mulai".

## Isi yang masih contoh

| Bagian | Isi sekarang |
|---|---|
| Susunan kursi | 1A, 2A sampai 2C, 3A sampai 3C (7 penumpang) |
| Kursi yang sudah terisi | contoh |
| Nama, nomor, alamat | Alvar, Citra, 0812 0000 0000, "Jl. Contoh" |
| Promo Januari | "3 dari 5 tiket terkumpul" |
| Nominal DP dan rekening | "dikirim admin lewat WhatsApp" |
| Peta dan posisi mobil | gambar dan simulasi, bukan GPS |

Jadwal dan tarif ada di `ui/sumber/Main.dc.html`: `JADWAL` (reguler) dan `LIBUR` (18 Desember 2026 sampai 5 Januari 2027). Tanggalnya mengikuti hari saat aplikasi dibuka.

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

`galeri.py` membuat 14 layar lain di kanvas; semuanya memakai `Main`, jadi ikut berubah sendiri. `blob.json` memetakan nama gambar ke alamatnya di kanvas.

Gambar 3D dibuat di `studio/` dengan three.js. Contoh merender ulang satu benda dari folder itu:

```bash
node render.js hasil 440 400 48 '[{"a":"mes"}]'
```
