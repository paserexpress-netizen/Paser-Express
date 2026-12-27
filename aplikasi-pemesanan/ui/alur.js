/* menekan seluruh alur seperti orang, satu foto per layar */
const {buka}=require('./uji.js');
(async()=>{const t=await buka(),{pg,foto}=t,jeda=ms=>pg.waitForTimeout(ms),tekan=async(n,x)=>{await pg.getByRole('button',{name:n,exact:!!x}).first().click({timeout:4000});};
 try{await jeda(1500);await foto('01-beranda');
 await tekan(/Lihat \d keberangkatan/);await jeda(1300);await foto('02-jadwal');
 await tekan('Pilih kursi',true);await jeda(700);await foto('03a-kursi');await jeda(900);
 const kosong=await pg.locator('button[aria-label^="Kursi"]:not([disabled])').all();await kosong[0].click();await jeda(300);await kosong[2].click();await jeda(700);await foto('03b-kursi');
 await tekan(/Lanjut ke titik jemput/);await jeda(1300);await foto('04a-jemput');
 await tekan('Mes',true);await jeda(1000);await foto('04b-mes');await tekan('Rumah',true);await jeda(900);
 await tekan(/Lanjut, atur/);await jeda(1000);await foto('04c-antar');await tekan(/Lanjut ke data/);await jeda(1300);await foto('05-data');
 await tekan(/Lanjut ke pembayaran/);await jeda(1300);await foto('06-bayar');
 await tekan('Pesan sekarang',true);await jeda(1500);await foto('07-berhasil');console.log(await pg.locator('a[href*="text="]').getAttribute('href').then(decodeURIComponent));
 await tekan('Lihat semua tiket',true);await jeda(1200);await foto('08-tiket');
 await tekan('Perjalanan',true);await jeda(900);await foto('09a-perjalanan');await tekan('Jalankan simulasi',true);await jeda(6500);await foto('09b-perjalanan');await jeda(5000);await foto('09c-perjalanan');
 }catch(e){console.log('GAGAL',String(e).slice(0,500));await foto('gagal');}
 console.log(JSON.stringify(t.er.filter(e=>!/attribute/.test(e))),JSON.stringify(await t.tutup()));})();
