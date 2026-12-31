/* node uji-satu.js : alur gabungan website -> pesan -> finance, lalu semua layar finance di HP dan laptop */
const {buka}=require('./uji.js');const cek=(n,a)=>console.log(a?'ok   ':'GAGAL',n);
const luap=pg=>pg.evaluate(()=>{const o=[];document.querySelectorAll('.satu *,.fin *,.web *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||e.closest('svg,.geser>.x'))return;const t=e.textContent.trim();if(!e.children.length&&t&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('.orang'))o.push('keluar: '+t.slice(0,30)+' '+Math.round(r.left)+'..'+Math.round(r.right));if(!e.children.length&&t&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'&&!e.closest('[aria-hidden=true]'))o.push('meluap: '+t.slice(0,30));if((e.tagName==='BUTTON'||e.classList.contains('tbl'))&&(r.width<43||r.height<43)&&!e.closest('.huruf,.kabin'))o.push('kecil: '+(e.getAttribute('aria-label')||t).slice(0,30)+' '+Math.round(r.width)+'x'+Math.round(r.height));});return[...new Set(o)].slice(0,12);});
(async()=>{
 if(process.argv[2]!=='layar'){const t=await buka({f:'Satu',s:1}),p=t.pg,B=n=>p.getByRole('button',{name:n,exact:true}).filter({visible:true}).first();
  await p.waitForTimeout(900);await t.foto('s-web');console.log('web',await luap(p));
  await p.locator('.web #jadwal a',{hasText:'Pesan ke Samarinda'}).first().click();await p.waitForTimeout(1500);await t.foto('s-pesan');
  cek('rute terbawa',await p.locator('main.app h1[aria-label=Samarinda]').isVisible());
  await p.locator('main.app button',{hasText:/Lihat \d/}).click();await p.waitForTimeout(600);await p.locator('main.app button:not([disabled])',{hasText:'Pilih kursi'}).first().click();await p.waitForTimeout(600);
  for(let i=0;i<2;i++){await p.locator('main.app button[aria-label*="kosong"]').first().click();await p.waitForTimeout(200);}
  await p.locator('main.app button',{hasText:'Lanjut ke titik jemput'}).click();await p.waitForTimeout(900);await p.locator('main.app button',{hasText:'Lanjut, atur'}).click();await p.waitForTimeout(500);await p.locator('main.app button',{hasText:'Lanjut ke data'}).click();await p.waitForTimeout(500);await p.locator('main.app button',{hasText:'Lanjut ke pembayaran'}).click();await p.waitForTimeout(500);await p.locator('main.app button',{hasText:'Pesan sekarang'}).click();await p.waitForTimeout(900);await t.foto('s-berhasil');cek('tiket ke Samarinda',await p.locator('main.app article',{hasText:'Grogot ke Samarinda'}).first().isVisible());
  await p.getByText('masuk ke Finance').click();await p.waitForTimeout(900);await t.foto('s-finance');console.log('finance',await luap(p));
  cek('belum lunas',await p.locator('.fin article',{hasText:'Alvar, Citra'}).filter({hasText:'Grogot ke Samarinda'}).first().isVisible());
  const inti=()=>p.locator('.fin b').first().textContent();const a=await inti();await B('Lunas').click();await p.waitForTimeout(400);const b=await inti();cek('sudah terhitung sebelum lunas, tidak dobel sesudahnya '+a+' -> '+b,a==='Rp750.000'&&a===b);
  await B('Urungkan').click();await p.waitForTimeout(300);cek('urungkan',await inti()===a);
  await p.locator('.fin article input').first().fill('200rb');await p.locator('.fin article input').first().blur();await p.waitForTimeout(400);cek('DP kurang',await p.getByText('Kurang Rp').first().isVisible());
  await B('Catat').click();await p.waitForTimeout(300);await B('Uang keluar').click();
  await p.locator('.fin [data-f=amt]').fill('325rb');await p.locator('.fin [data-f=name]').fill('Isi solar uji');await B('BBM').click();await p.waitForTimeout(300);cek('tersimpan sendiri',await p.getByText('Tersimpan ✓').isVisible());await t.foto('s-catat');console.log('catat',await luap(p));
  await p.locator('.fin textarea').first().evaluate((e)=>{const s=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;s.call(e,'2026-12-27\tA1\tSolar tempel\tBBM\t250.000\t\t\t\tuji\n27/12/2026\t\tTol\tTOL\t60000\nngawur\t\tx\ty\t1');e.dispatchEvent(new Event('input',{bubbles:true}));});await p.waitForTimeout(300);console.log(await p.getByText('baris masuk ke').textContent());
  await B('Catatan baru').click();await p.waitForTimeout(200);cek('form kosong',await p.locator('.fin [data-f=amt]').inputValue()==='');
  await B('Laporan').click();await p.waitForTimeout(500);await t.foto('s-laporan');console.log('laporan',await luap(p));
  for(const j of['Tahun','5 tahun','Tanggal']){await B(j).click();await p.waitForTimeout(400);await t.foto('s-lap-'+j[0]);console.log(j,await luap(p));}
  await B('Atur').click();await p.waitForTimeout(300);await t.foto('s-atur');console.log('atur',await luap(p));
  const T=p.locator('.fin input[placeholder="Belum ada"]').last();await T.fill('40jt');await T.blur();await B('Ringkas').click();await p.waitForTimeout(900);await t.foto('s-target');
  await B('Mulai kosong').click();await p.waitForTimeout(300);await t.foto('s-kosong');
  await p.reload();await p.waitForFunction('window.__akar');await B('Finance').click();await p.waitForTimeout(600);cek('ingat setelah muat ulang',await p.getByText('Isi solar uji').isVisible());cek('contoh tetap hilang',!await p.getByText('Angka ini data contoh').isVisible());
  await B('Pesan').click();await p.waitForTimeout(400);console.log(JSON.stringify(t.er),JSON.stringify(await t.tutup()));}
 if(process.argv[2]!=='alur')for(const [n,f,q,w,h] of[['l-satu','Satu','?buka=website',1366,820],['l-fin','Keuangan','',1366,820],['l-lap','Keuangan','?layar=laporan',1366,1100],['l-catat','Keuangan','?layar=catat',1366,900],['k-fin','Satu','?buka=finance',320,568],['k-pesan','Satu','?buka=pesan',360,640],['k-web','Satu','?buka=website',320,568]]){const t=await buka({f,q,w,h,s:1});await t.pg.waitForTimeout(1100);await t.foto(n);console.log(n,await luap(t.pg),JSON.stringify(t.er),JSON.stringify(await t.tutup()));}
})();
