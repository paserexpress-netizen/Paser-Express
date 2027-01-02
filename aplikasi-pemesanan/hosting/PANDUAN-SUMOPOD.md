# Menayangkan website pemesanan di Sumopod dengan aman

Berlaku untuk isi `paser-express-domain.zip` (website profil di alamat utama dan aplikasi pemesanan di `/pesan`). Finance ikut di dalam zip, tapi dipasang di luar folder website dan dikunci kata sandi. Jangan membagikan zip ini.
Menu Sumopod di bawah mengikuti dokumentasi resminya per 24 Desember 2026. Nama menu aaPanel bisa sedikit beda antar versi.

## 1. Amankan akun
- Login Sumopod memakai Google atau kode ke email, jadi yang harus dikunci adalah email itu: nyalakan verifikasi 2 langkah.
- Simpan semua kata sandi di aplikasi pengelola kata sandi. Jangan kirim lewat chat, termasuk ke AI.

## 2. Beli VPS dan domain
1. Dashboard > Billing > Topup.
2. VPS > Create. Root Password: tekan Generate, lalu simpan (Sumopod tidak bisa menampilkannya lagi). Region: Jakarta. Operating System: aaPanel. Pilih paket terkecil yang memenuhi syarat aaPanel.
3. Domains > + Domain, cari nama, Register.
4. Domains > Manage > DNS Management > Add Record: tipe A, nama @, Select VPS. Ulangi untuk nama www.

## 3. Tutup pintu yang tidak dipakai
Bawaan Sumopod membuka semua port untuk semua orang. Di VPS > Manage > Firewall:
1. Tambah aturan TCP 80 dan 443, sumber 0.0.0.0/0.
2. Tambah aturan TCP 22 dan port aaPanel, sumber: IP internetmu sendiri diakhiri /32.
3. Baru hapus aturan "ALL".
IP internet rumah atau HP bisa berganti. Kalau tidak bisa masuk, ubah aturan ini dari dashboard.

## 4. Masuk dan amankan aaPanel
1. VPS > Manage > Web Console, masuk, jalankan `sudo bt default` untuk melihat alamat, nama pengguna, dan port panel.
2. Di aaPanel > Settings: ganti nama pengguna dan kata sandi, nyalakan Panel SSL dan Google Authenticator, biarkan Security Entrance menyala.
3. Pasang Nginx saja. MySQL, PHP, FTP, dan phpMyAdmin tidak diperlukan.

## 5. Unggah website
1. Website > Add site, isi domain dan www. PHP: Static. Database dan FTP: tidak dibuat.
2. Buka folder situsnya di Files, hapus index.html bawaan, unggah zip, lalu Unzip. `index.html` harus langsung di folder itu.
3. Hapus file zip-nya dari server.

## 6. HTTPS dan pengaman
1. Pengaturan situs > SSL > Let's Encrypt, pilih domain dan www, pasang, lalu nyalakan Force HTTPS.
2. Pengaturan situs > Config: tempel isi `keamanan-nginx.txt` tepat sebelum tanda } terakhir, lalu Save.

## 7. Rawat
- Auto Renewal menyala (VPS > Renew) dan saldo cukup.
- Perbarui aaPanel dan sistemnya sebulan sekali.
- Paket berkuota: VPS dimatikan otomatis kalau kuotanya habis. Cek di tab Usage.
- Kalau panel sedang tidak dipakai, hapus aturan port panelnya di Firewall.
- Kalau server bermasalah: unduh dulu cadangan Finance (Atur > Unduh cadangan), baru Reset VPS dan unggah zip lagi. Reset menghapus catatan Finance dan statistik.

Sumber: docs.sumopod.com (vps/buy, vps/manage-firewall, vps/web-console, vps/monitor-bandwidth, domain/use-domain), aapanel.com/docs/Function/Settings.html

## Memperbarui website
1. Unggah zip terbaru ke folder situs lewat aaPanel > Files. Tidak perlu di-Unzip.
2. Tempel isi `perbarui-website.sh` di Termius. Versi lama dipindah ke `/root/situs-lama-<tanggal>` dan dikembalikan otomatis kalau versi baru tidak terbuka.
3. Hapus lagi aturan port panel di Firewall.

## Perintah siap tempel

- `kunci-panel.sh`: ganti username dan password panel, HTTPS panel, alamat masuk rahasia.
- `pengaman-website.sh`: paksa HTTPS dan pasang pengaman website, setelah sertifikat jadi. Konfigurasi lama disimpan di `/root` dan dikembalikan kalau gagal. Dengan ini, `keamanan-nginx.txt` tidak perlu ditempel lagi.
- Statistik pengunjung ikut terpasang lewat `perbarui-website.sh`. Halamannya di `/statistik/`; kata sandinya muncul sekali di Termius. Kata sandi baru: `bash /root/paser-statistik/pasang.sh sandi`.
- Finance ikut terpasang lewat perintah yang sama, di `/finance/`. Akun: `bash /root/akun.sh finance NAMA`.
