/* 296.325 - 300.000 + 170.000 = 166.325; di rekap aslinya tertulis 166,375 (salah hitung tangan) */
/* node uji-finance-mitra.js [folder-foto] : rekap harian mitra tetap, mitra fee, paket, kas, bagi hasil, dan laporannya */
const {chromium}=require('./lengkap.js'),http=require('http'),fs=require('fs'),path=require('path'),F=path.join(__dirname,'../situs/_server/finance/halaman');
let salah=0,v=0;const G={},cek=(n,ok,k)=>{if(!ok)salah++;console.log((ok?'ok    ':'SALAH ')+n+(ok?'':' → '+JSON.stringify(k)));};
const M={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png'},gabung=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&o[k]&&typeof o[k]==='object'?gabung(o[k],b[k]):b[k];return o;};
const tulis=(jalur,isi)=>{G[jalur]={jalur,isi:gabung(G[jalur]?G[jalur].isi:{},isi),v:++v};return G[jalur];};
const sv=http.createServer((q,r)=>{const u=q.url.split('?')[0],j=(o)=>{r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify(o));};if(u==='/api/data'){const s=+new URL(q.url,'http://x').searchParams.get('v');return j({lahir:'a',v,dok:Object.values(G).filter(d=>d.v>s)});}
 if(u==='/api/tulis'){let t='';q.on('data',c=>t+=c);return q.on('end',()=>{const m=JSON.parse(t),d=tulis(m.jalur,m.isi);j({v:d.v,isi:d.isi});});}
 fs.readFile(F+(u==='/'?'/index.html':u),(e,b)=>{r.writeHead(e?404:200,{'content-type':M[path.extname(u)]||M['.html']});r.end(e?'':b);});});


const foto=process.argv[2],SILVER=`[30/12/26 20.56] Admin: Rabu 30 Desember 2026

Rincian Pemasukan Travel:
1. Carter BK-BPN : 1.600.000
2. 1 CS BPN-KRO : 300.000

Total 1.600+300=1.900

Pengeluaran Travel :
1. Driver BK-BPN-TGT PP Om Contoh : 400.000
2. BBM 20 L Pertamax : 200.000
3. E Tol Semayang : 21.500
4. BBM 40L POM KM7 : 400.000
5. Fee Amang : 50.000
6. Wiper : 100.000
7. Cuci Mobil : 70.000

Total 400+21,5+200+400+50+100+70=1.241,5

1.900-1.241,5=658,5

658,5x10%=65,85 Kas Perawatan Mobil Bulanan
658,5x45%=296,325 Bagi Hasil

296,325-300=-3,675 + 70 Cuci Mobil + 100 Wiper = 166,375 Saya TF`,HITAM=`Rabu 30 Desember 2026

Rincian Pemasukan Travel:
1. Carter BK-BPN Contoh : 1.600.000
2. Carter BPN-IKN : 600.000
3. Carter IKN-TGT : 700.000

Total 1.600+600+700=2.900

Pengeluaran Travel :
1. Driver BK-BPN-IKN-TGT : 400.000
2. Driver Pelayanan IKN : 100.000
3. Tiket Pelabuhan Semayang : 10.000
4. Cuci Mobil : 50.000
5. BBM 40L Pom KM8 BPN : 400.000

Total 400+100+10+50+400=960

2.900-960=1.940

Kas 217,3+1.940=2.157,3`,BRAND=`Rabu 30 Desember 2026

Rincian Pemasukan Travel:
1. TGT-BPN Contoh : 300.000
2. TGT-SMD Jastip Dokumen Contoh : 120.000

Total 300+120=420

Pengeluaran Travel :
1. Mitra TGT-BPN Mega : 250.000
2. Mitra TGT-SMD : 100.000

Total 250+100=350

420-350=70

Pemasukan Paket :
Spread Sheet Tanggal 29/12/26
1. TGT : 190.000
2. Kuaro : 90.000
3. Random : 480.000

Total 190+90+480=760

Pengeluaran Paket :
1. Admin BJM : 50.000
2. Admin TGT : 60.000
3. Bensin Kurir : 17.000
4. Travel BJM 29Kg : 116.000
5. Kurir TGT : 83.000

Total 50+60+17+116+83=326

760-326=434

434+70=504 Net Profit Brand Paket & Fee Travel`;
(async()=>{sv.listen(0);const U='http://127.0.0.1:'+sv.address().port+'/',b=await chromium.launch(),er=[],W=[];
 const buka=async(w,h)=>{const cx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<800,isMobile:w<800,locale:'id-ID',timezoneId:'Asia/Makassar',deviceScaleFactor:2});await cx.route('https://wa.me/**',r=>{W.push(new URL(r.request().url()));return r.fulfill({body:'wa'});});const p=await cx.newPage();p.setDefaultTimeout(7000);p.on('pageerror',e=>er.push(e.message));await p.clock.setFixedTime(new Date('2026-12-31T04:00:00Z'));await p.goto(U);await p.locator('.fin').waitFor();await p.waitForTimeout(500);return p;};
 const p=await buka(390,844),B=(n,q=p)=>q.getByRole('button',{name:n,exact:typeof n==='string'}).first(),K=(n)=>p.locator('article',{hasText:n}).first(),T=(ms=900)=>p.waitForTimeout(ms),baris=()=>Object.values(Object.assign({},...Object.values(G).filter(d=>d.jalur.startsWith('catatan')).map(d=>d.isi.rows))).filter(Boolean),satu=(n)=>baris().find(r=>r.name===n);
 const tempel=async(t)=>{await p.locator('textarea').first().evaluate((e,t)=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,t);e.dispatchEvent(new Event('input',{bubbles:true}));},t);await T();};

 const W1=(l)=>l.getAttribute('href').then(h=>new URL(h).searchParams.get('text')),teks=()=>p.locator('.fin').innerText(),punya=async(n,...A)=>{const t=(await teks()).replace(/\s+/g,' '),k=A.filter(x=>!t.includes(x));cek(n,!k.length,k.concat(t.slice(0,900)));};
 await punya('dasbor kosong tetap rapi','Paket','Reborn Hitam','Reborn Silver','Mitra fee','Kas Rp0','0 perjalanan');if(foto)await p.screenshot({path:foto+'/m-kosong.png'});
 await B('Catat').click();await tempel(SILVER);cek('minta pilih unit dulu',baris().length===0&&await p.getByText(/Pilih dulu Reborn Hitam/).isVisible());
 await B('Reborn Silver').click();await T();let A=baris().filter(r=>r.bk==='silver');cek('silver: 9 baris',A.length===9&&A.every(r=>r.d==='2026-12-30'&&r.sk===10&&r.sm===45),A);cek('silver: tanda mitra terbaca',A.filter(r=>r.mt).map(r=>r.name).sort().join()==='1 CS BPN-KRO,Cuci Mobil,Wiper',A.filter(r=>r.mt));
 cek('kategori ditebak',['Carter','Driver','BBM','TOL','Mobil'].every(c=>A.some(r=>r.cat===c)),A.map(r=>r.name+'>'+r.cat));
 await punya('silver: hitungan sama dengan rekap','Rp1.900.000','Rp1.241.500','Rp658.500','Rp65.850','Rp296.325','Rp166.325');if(foto)await p.screenshot({path:foto+'/m-catat.png'}),await p.getByText('Rekap Reborn Silver').scrollIntoViewIfNeeded(),await p.screenshot({path:foto+'/m-rekap.png'});
 let w=await W1(p.getByRole('link',{name:'Kirim rekap ke WhatsApp'}));cek('teks rekap',/Transfer ke mitra : Rp166\.325/.test(w)&&/7\. Cuci Mobil : 70\.000/.test(w)&&/Kas unit 10% : Rp65\.850/.test(w),w);console.log('---\n'+w+'\n---');
 await tempel(SILVER);cek('rekap sama tidak dobel',baris().length===9&&await p.getByText(/9 sudah pernah dimasukkan/).isVisible());
 await B('Reborn Hitam').click();await tempel(HITAM);await punya('hitam: sisa masuk kas','Rp2.900.000','Rp960.000','Rp1.940.000');
 await B('Kas').click();await p.getByLabel('Jumlah kas').fill('217.300');await p.getByLabel('Keterangan kas').fill('Kas awal');await B('Simpan').click();await T();await punya('hitam: saldo kas','Rp2.157.300');if(foto)await p.screenshot({path:foto+'/m-kas.png'});
 await tempel(BRAND);A=baris();cek('rekap brand ke fee dan paket',A.filter(r=>r.bk==='fee').length===2&&A.filter(r=>r.bk==='paket').length===8,A.map(r=>r.bk+r.name));cek('fee per perjalanan',A.find(r=>r.name==='TGT-BPN Contoh').fee===250000&&A.find(r=>/Jastip/.test(r.name)).fee===100000);await punya('fee','Rp420.000','Rp350.000','Rp70.000');
 await tempel(BRAND.replace('Kurir TGT : 83.000','Kurir TGT : 80.000'));cek('total tidak cocok diberi tahu',await p.getByText(/Total pengeluaran paket di pesan tidak sama/).isVisible());await B('Urungkan').click();await T();cek('urungkan rekap',baris().filter(r=>r.bk==='paket').length===8);
 /* isi sendiri */
 await B('Mitra fee').click();const L=n=>p.getByLabel(n,{exact:true});await L('Amount').fill('350rb');await L('Product / service').fill('Contoh PNJ');await L('Fees').fill('300rb');cek('fee: arti potongannya',await p.getByText(/Yang dibayar ke mitranya/).isVisible());await L('Notes').fill('Contoh');await B('Simpan').click();await T();let r=satu('Contoh PNJ');cek('fee diisi sendiri',r&&r.amt===350000&&r.fee===300000&&r.cat==='Travel PNJ'&&r.bk==='fee',r);await B('Contoh PNJ').click();await B('Hapus baris').click();await T();
 await B('Laporan').click();await T(200);await punya('laporan semua','Rp5.630.000','Rp4.829.675','Rp800.325','14,2%','Bagi hasil Reborn Hitam','Bagi hasil Reborn Silver');if(foto)await p.screenshot({path:foto+'/m-lap.png'});
 const pilihLap=async(q,n)=>{const g=q.getByRole('group',{name:'Paket atau travel'});if(n==='Paket')return g.getByRole('button',{name:n}).click();await g.getByRole('button',{name:'Travel'}).click();await q.getByRole('group',{name:'Bagian travel'}).getByRole('button',{name:n}).click();},pilih=async(q,n)=>{await pilihLap(q,n);await q.waitForTimeout(200);};await pilih(p,'Reborn Silver');await punya('laporan silver','Rp658.500','Belum ditransfer ke mitra','Rp166.325','Rp65.850');if(foto)await p.screenshot({path:foto+'/m-silver.png'});await B('Sudah kutransfer').click();await T();cek('transfer tercatat, laba tetap',baris().some(r=>r.kas==='tf'&&r.amt===166325)&&/Rp658\.500/.test(await teks())&&await p.getByText('transfer dengan mitra beres').isVisible());
 w=await W1(p.getByRole('link',{name:'Kirim laporan ke WhatsApp'}));cek('laporan bulan',/Desember 2026/.test(w)&&/BBM : 600\.000/.test(w)&&/Rp658\.500/.test(w),w);
 await pilih(p,'Reborn Hitam');await punya('mutasi kas hitam','Rp2.157.300','Kas awal','hasil jalan');await pilih(p,'Paket');await B('Ringkas').click();
 await B('Atur').click();const at=async(i,v)=>{const l=p.getByLabel('Kas unit, persen').nth(i);await l.fill(v);await l.blur();await T();};await at(1,'60');cek('persen berlebih ditolak',G['atur/utama']===undefined||G['atur/utama'].isi.paket.silver_kas===10,G['atur/utama']);await at(1,'20');cek('persen baru tersimpan',G['atur/utama'].isi.paket.silver_kas===20);cek('catatan lama tetap',baris().filter(r=>r.bk==='silver'&&!r.kas).every(r=>r.sk===10));await punya('bagian saya ikut berubah','Bagian Paser Express 35%');if(foto)await p.getByRole('heading',{name:'Mitra tetap'}).scrollIntoViewIfNeeded(),await p.screenshot({path:foto+'/m-atur.png'});
 const l=await buka(1280,820);await l.waitForTimeout(300);if(foto)await l.screenshot({path:foto+'/m-laptop.png'});await B('Laporan',l).click();await pilih(l,'Reborn Silver');await l.waitForTimeout(300);if(foto)await l.screenshot({path:foto+'/m-laptop2.png'});
 const k=await buka(320,568);for(const n of ['Ringkas','Catat','Laporan','Atur']){await B(n,k).click();if(n==='Catat')await B('Reborn Silver',k).click();await k.waitForTimeout(150);cek('muat di HP kecil: '+n,await k.evaluate(()=>{const g=document.querySelector('.fin .geser');return g.scrollWidth<=g.clientWidth;}));}
 cek('tanpa kesalahan',!er.length,er);await b.close();console.log(salah+' salah');process.exit(salah?1:0);})().catch(e=>{console.log('SALAH berhenti: '+String(e.stack).slice(0,600));process.exit(1);});
