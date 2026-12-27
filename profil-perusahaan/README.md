# Website profil Paser Express

Company profile dan model bisnis dalam bentuk interaktif, dilihat dari sisi pelanggan. Folder `situs/` siap diunggah apa adanya ke Cloudflare Pages atau hosting lain, tanpa build.

| Bagian | Yang bisa dimainkan |
|---|---|
| Profil | tekan 12 huruf PASER EXPRESS untuk membaca artinya |
| Model | pilih satu dari 5 jenis pelanggan, empat kotaknya ikut berubah |
| Perjalanan | geser mobil lewat 5 langkah, pilih jalur penyeberangan |
| Janji | isi 7 kursi mobil |
| Rute | pilih daerah asal, putar miniatur kota, lihat 14 jadwal |
| Kontak | pilih keperluan, pesan WhatsApp tersusun |

**Tidak ditampilkan:** pendapatan, biaya, mitra, sumber daya, kegiatan internal, dan harga.

**Belum ada karena perlu data pemilik:** tahun berdiri, legalitas, visi dan misi, alamat kantor, foto asli.

Jadwalnya ada di `situs/situs.js` (`JADWAL`), sama dengan aplikasi pemesanan. Catatan jadwal liburan di `situs/index.html` dihapus setelah 5 Januari 2027.

Uji semua interaksi di empat ukuran layar: `node uji.js <folder gambar>`
