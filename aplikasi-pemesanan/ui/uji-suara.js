/* node uji-suara.js [ukur|pesan|web] : ukur tiap bunyi, lalu cek tiap ketukan memanggil bunyi yang benar */
const {chromium}=require('playwright'),path=require('path'),{layani}=require('./banding-situs.js');
const cek=(n,ok,k)=>{console.log((ok?'ok    ':'SALAH ')+n+(ok?'':' → '+JSON.stringify(k)));if(!ok)process.exitCode=1;};
/* catat bunyi yang sungguh dibuat: jumlah sumber suara per ketukan, dan namanya */
const sadap=()=>{window.__n=0;for(const K of ['OscillatorNode','AudioBufferSourceNode']){const a=window[K].prototype,s=(K==='OscillatorNode'?AudioScheduledSourceNode.prototype:a).start;a.start=function(...q){window.__n++;return s.apply(this,q);};}
 let v;Object.defineProperty(window,'PASER_SUARA',{configurable:true,get:()=>v,set:(x)=>{if(x===v)return;const m=x.main;window.__b=[];x.main=(n,i)=>{const a=window.__n;m(n,i);window.__b.push(n+(window.__n>a?'':'(bisu)'));};v=x;}});};
(async()=>{const S=await layani(path.join(__dirname,process.argv[2]==='web'||process.argv[2]==='gabung'?'../daring':'../situs/pesan'),'/'),b=await chromium.launch({args:['--autoplay-policy=user-gesture-required']});
 const buka=async(w=390,h=844)=>{const cx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:w<700,locale:'id-ID'}),p=await cx.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&!/(pesan-masuk|jadwal-dadakan)$/.test(m.location().url)&&er.push(m.text()));await cx.route('https://wa.me/**',r=>r.fulfill({body:'wa'}));await p.addInitScript(sadap);await p.goto(S.url);await p.waitForTimeout(1300);
  return{p,cx,er,b:async()=>{const r=await p.evaluate(()=>window.__b.splice(0));return r.join(' ');}};};
 const jenis=process.argv[2]||'semua';
 if(jenis==='ukur'||jenis==='semua'){const t=await buka(),r=await t.p.evaluate(async()=>{const o=[];for(const n of PASER_SUARA.nama){const a=(await PASER_SUARA.rekam(n,/^kota$/.test(n)?'grogot':2,3)),c=a.getChannelData(0);let k=0,e=0,j=0;for(let i=0;i<c.length;i++){const v=Math.abs(c[i]);if(i<23900)continue;if(v>k)k=v;if(v>.003)j=i;}for(let i=24000;i<j;i++)e+=c[i]*c[i];o.push([n,+(20*Math.log10(k)).toFixed(1),+(20*Math.log10(Math.sqrt(e/(j-24000)))).toFixed(1),+(j/48000-.5).toFixed(2)]);}return o;});
  for(const x of r)console.log(x[0].padEnd(10),'puncak',x[1],'rata',x[2],'lama',x[3]);cek('semua bunyi aman dan terdengar',r.every(x=>x[1]<-1&&x[1]>-26&&x[3]<2.7),r.filter(x=>!(x[1]<-1&&x[1]>-26&&x[3]<2.7)));}
 if(jenis==='pesan'||jenis==='semua'){const t=await buka(),{p}=t,k=async(n,tunggu,mau,e)=>{await p.getByRole('button',{name:n,exact:!!e}).first().click({timeout:4000});await p.waitForTimeout(tunggu);const h=await t.b();cek(String(n)+' → '+h,h===mau,'harusnya '+mau);};
  cek('diam sebelum disentuh',await t.b()===''&&await p.evaluate(()=>window.__n)===0);
  await k(/Diantar sampai|Tujuan, |Balikpapan/,300,'buka');await p.getByRole('dialog').getByRole('button',{name:/Samarinda/}).click();await p.waitForTimeout(400);cek('pilih kota',await t.b()==='kota');
  await k('Tambah penumpang',150,'tambah');
  await k(/^Tukar/,500,'tukar kota');await k(/^Tukar/,500,'tukar kota');
  await k(/^(Senin|Rabu)/,300,'hari');
  await k(/Lihat \d|Cek/,600,'maju');await k('Pilih kursi',700,'maju',true);await k('Kursi 1A, kosong',150,'duduk');await k('Kursi 1A, dipilih',150,'bangun');await k('Kursi 2A, kosong',150,'duduk');await k('Kursi 2B, kosong',150,'duduk penuh');
  await k(/Lanjut ke titik/,900,'laju maju');await k('Isi alamat jemput',200,'gagal');await k('Mes',300,'pintu',true);
  await p.getByLabel('Alamat').fill('Jl. Jenderal Sudirman 10');await p.waitForTimeout(100);cek('mengetik tidak berbunyi',await t.b()==='');
  await k(/Lanjut, atur/,500,'maju');await k('Bandara',300,'bandara',true);await k(/Lanjut ke data/,500,'maju');await k(/Isi nama/,200,'gagal');await k('Tambah Koper',150,'barang');await k('Tambah Kardus',150,'barang');await k('Kurangi Koper',150,'angkat');
  await p.getByLabel(/Nama untuk kursi/).first().fill('Rahma');await p.getByLabel(/WhatsApp/).fill('081234567890');await k(/Lanjut ke pemb/,500,'maju');await k(/DP dulu/,200,'koin');await k('Kembali',500,'mundur');await k(/Lanjut ke pemb/,500,'maju');await k('Pesan sekarang',900,'berhasil',true);await p.screenshot({path:path.join(__dirname,'potret/bunyi-berhasil.png')});
  const [w]=await Promise.all([t.cx.waitForEvent('page'),p.getByRole('link',{name:/Kirim ke WhatsApp/}).click()]);await w.close();await p.waitForTimeout(200);cek('kirim WA',await t.b()==='kirim');
  await k('Lihat semua tiket',600,'pilih');await k('Perjalanan',600,'pilih',true);await k(/Jalankan simulasi/,300,'klakson');await p.waitForTimeout(16000);console.log('sepanjang rute:',await t.b());
  await k('Travel',500,'pilih',true);await p.screenshot({path:path.join(__dirname,'potret/bunyi-beranda.png')});
  await k('Suara',200,'');await k(/^Tukar/,400,'tukar(bisu) kota(bisu)');cek('tombol suara mati',await p.getByRole('button',{name:'Suara'}).getAttribute('aria-pressed')==='false');await p.reload();await p.waitForTimeout(1200);cek('ingat bisu',await p.getByRole('button',{name:'Suara'}).getAttribute('aria-pressed')==='false');
  await k('Suara',300,'');await k(/^Tukar/,500,'tukar kota');cek('tanpa kesalahan',!t.er.length,t.er);}
 if(jenis==='web'||jenis==='gabung'){const t=await buka(),{p}=t,W=p.locator('.web'),k=async(s,tunggu,mau,n=0)=>{await W.locator(s).nth(n).click({timeout:4000});await p.waitForTimeout(tunggu);const h=await t.b();cek(s+' '+n+' → '+h,h===mau,'harusnya '+mau);};
  cek('web diam sebelum disentuh',await t.b()==='');await p.screenshot({path:path.join(__dirname,'potret/bunyi-web.png')});
  await k('nav a',900,'buka',1);await k('.huruf button',150,'huruf',3);await k('.orang button',150,'pilih',2);await k('.titik button',800,'lewat lewat lewat',3);await k('.pilih button',200,'speed',0);await k('.pilih button',200,'ferry',1);await k('.pilih button',200,'jembatan',2);await k('.pilih button',200,'darat',3);await k('.titik button',800,'sampai',4);
  await k('.kabin button',200,'duduk',2);await k('.kabin button',200,'bangun',2);for(let i=1;i<5;i++){await W.locator('.kabin button').nth(i).click();await p.waitForTimeout(60);}await t.b();await k('.kabin button',400,'duduk penuh',5);
  await k('.kota button',900,'kota',4);const r=await W.locator('.putar').boundingBox();await p.mouse.move(r.x+60,r.y+150);await p.mouse.down();for(let i=0;i<12;i++){await p.mouse.move(r.x+60+i*12,r.y+150);await p.waitForTimeout(40);}await p.mouse.up();const g=await t.b();cek('putar miniatur → '+g,/^geser( geser)+$/.test(g));
  await k('.perlu button',200,'pilih',1);await p.screenshot({path:path.join(__dirname,'potret/bunyi-kontak.png')});await k('.bunyi',200,'');cek('web bisu',await W.locator('.bunyi').getAttribute('aria-pressed')==='false');
  await W.evaluate(e=>e.scrollTo(0,0));await k('.aksi .kuning',500,'maju(bisu)');cek('tombol di aplikasi ikut bisu',await p.locator('main.app').getByRole('button',{name:'Suara'}).getAttribute('aria-pressed')==='false');await p.locator('main.app').getByRole('button',{name:'Suara'}).click();await p.waitForTimeout(200);cek('nyala lagi di keduanya',await W.locator('.bunyi').getAttribute('aria-pressed')==='true');
  const q=await buka(1280,800);await q.p.screenshot({path:path.join(__dirname,'potret/bunyi-web-lebar.png')});cek('tanpa kesalahan',!t.er.length&&!q.er.length,[t.er,q.er]);}
 await b.close();S.s.close();setTimeout(()=>process.exit(),200);
})();
