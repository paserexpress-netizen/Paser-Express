# Website Paser Express

Website statis (HTML + CSS + JS), tanpa proses build. Siap PWA (bisa di-install di HP).

## Mengubah jadwal / harga / kontak
Edit **`js/data.js`** saja. Setelah itu naikkan angka `VERSI` di `sw.js`
(misal `paser-v1` → `paser-v2`) supaya HP pelanggan mengambil data terbaru.

## Coba di komputer
```bash
cd website
python3 -m http.server 8000
```
Buka http://localhost:8000

## Online-kan di Vercel (gratis)
1. Login ke vercel.com pakai akun GitHub.
2. **Add New → Project** → pilih repo `Paser-Express`.
3. Di **Root Directory** pilih folder `website`. Framework: **Other**.
4. Klik **Deploy**. Setiap ada perubahan di GitHub, website otomatis ikut diperbarui.
