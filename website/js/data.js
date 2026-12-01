/* =========================================================
   DATA PASER EXPRESS
   Ubah jadwal, harga, dan kontak di file ini saja.
   Website otomatis ikut berubah.
   ========================================================= */

const KONTAK = {
  whatsapp: "6281255947557",          // format internasional, tanpa + dan tanpa 0 di depan
  whatsappTampil: "0812-5594-7557",
  instagram: "paserexpress.id",
};

/* grup: dipakai untuk tab filter di halaman jadwal */
const GRUP = {
  "bpn-smd": { nama: "Balikpapan · Samarinda", ket: "Via speedboat, ferry & tol" },
  "bjm":     { nama: "Banjarmasin",            ket: "Via darat" },
  "pnj":     { nama: "Penajam",                ket: "Via darat · wisata" },
};

/* harga = harga "mulai", dalam rupiah */
const JADWAL = [
  { grup: "bpn-smd", dari: "Grogot",      ke: "Balikpapan / Samarinda", jam: "09.00", via: "Speedboat",   harga: 400000 },
  { grup: "bpn-smd", dari: "Grogot",      ke: "Balikpapan / Samarinda", jam: "21.00", via: "Ferry + Tol", harga: 300000 },
  { grup: "bpn-smd", dari: "Balikpapan",  ke: "Grogot",                 jam: "13.00", via: "Speedboat",   harga: 400000 },
  { grup: "bpn-smd", dari: "Balikpapan",  ke: "Grogot",                 jam: "17.00", via: "Ferry",       harga: 300000 },
  { grup: "bpn-smd", dari: "Samarinda",   ke: "Grogot",                 jam: "13.00", via: "Tol + Ferry", harga: 300000 },
  { grup: "bjm",     dari: "Grogot",      ke: "Banjarmasin",            jam: "20.00", via: "Darat",       harga: 300000 },
  { grup: "bjm",     dari: "Banjarmasin", ke: "Grogot",                 jam: "20.00", via: "Darat",       harga: 300000 },
  { grup: "pnj",     dari: "Grogot",      ke: "Penajam",                jam: "09.00", via: "Darat",       harga: 150000 },
  { grup: "pnj",     dari: "Penajam",     ke: "Grogot",                 jam: "14.00", via: "Darat",       harga: 150000 },
];
