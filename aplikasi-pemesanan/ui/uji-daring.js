/* node uji-daring.js : dua perangkat memakai penyimpanan online tiruan yang sama, termasuk saat sambungan putus */
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(__dirname,'../daring'),M={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2'};
let salah=0;const cek=(n,a)=>{if(!a)salah++;console.log(a?'ok   ':'GAGAL',n);};
const G={},H=new Set();let putus=false,tulis=0;const obj=(x)=>x&&typeof x==='object'&&!Array.isArray(x);
const gabung=(a,b)=>{const o={...a};for(const k in b)o[k]=obj(b[k])&&obj(o[k])?gabung(o[k],b[k]):b[k];return o;};
const sebar=()=>{for(const p of H)p.evaluate((g)=>window.__db&&window.__db(g),G).catch(()=>{});};
const tiruan=()=>{const L=[];let G=null;const snap=(id,d)=>({id,exists:!!d,data:()=>d&&JSON.parse(JSON.stringify(d)),metadata:{fromCache:false}});
 const kirim=(q)=>{if(!G)return;const a=q.p.split('/');if(a.length%2)q.f({docs:Object.keys(G).filter(k=>k.startsWith(q.p+'/')).map(k=>snap(k.slice(q.p.length+1),G[k])),metadata:{fromCache:false}});else q.f(snap(a.pop(),G[q.p]));};
 window.__db=(g)=>{G=g;L.forEach(kirim);};
 const dengar=(p)=>(f)=>{const q={p,f};L.push(q);window.__ambil().then(g=>{G=g;kirim(q);});return()=>L.splice(L.indexOf(q),1);};
 const w=async(j,p,d)=>{const e=await window.__tulis(j,p,JSON.stringify(d));if(e)throw{code:e,message:e};};
 const db={doc:p=>({onSnapshot:dengar(p),set:d=>w('set',p,d),update:d=>w('update',p,d)}),collection:p=>({onSnapshot:dengar(p)})};
 window.claude={use:async(n)=>n==='db'&&!location.search.includes('tanpa')?db:null};};
(async()=>{
 const sv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(D,p),(e,b)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':M[path.extname(p)]||'text/plain'});r.end(b);});}).listen(0);
 const b=await chromium.launch(),er=[],alamat=`http://127.0.0.1:${sv.address().port}/`;
 const hp=async(w,h)=>{const cx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1.5});return{cx,buka:async(q='')=>{const p=await cx.newPage();p.on('pageerror',e=>er.push(String(e.stack).slice(0,300)));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&er.push(m.text().slice(0,300)));
  await p.exposeFunction('__ambil',()=>G);await p.exposeFunction('__tulis',async(j,k,d)=>{await new Promise(r=>setTimeout(r,120));if(putus)return'unavailable';d=JSON.parse(d);if(j==='update'&&!G[k])return'invalid_argument';tulis++;G[k]=j==='set'?d:gabung(G[k],d);sebar();});
  await p.addInitScript(tiruan);await p.addInitScript(()=>{try{localStorage.setItem('paser-catat-cara','tabel');}catch(e){/* kosong */}});H.add(p);p.on('close',()=>H.delete(p));await p.goto(alamat+q);await p.waitForSelector('.satu');p.B=(n)=>p.getByRole('button',{name:n,exact:true}).filter({visible:true}).first();p.T=(ms)=>p.waitForTimeout(ms);p.F=async()=>{await p.locator('.pilihan button').nth(2).click();await p.T(300);};
  p.catat=async(jenis,amt,nama,kat)=>{await p.B('Catat').click();await p.B(jenis).click();const L=n=>p.getByLabel(n,{exact:true});await L(jenis==='Income'?'Product / service':'Item / product').fill(nama);await L('Category').selectOption(kat);await L('Amount').fill(amt);await p.B('Simpan').click();};return p;}};};
 const foto=(p,n)=>p.screenshot({path:path.join(__dirname,'potret',n+'.png')});
 const baris=()=>Object.keys(G).filter(k=>k.startsWith('catatan/')).flatMap(k=>Object.values(G[k].rows)).filter(Boolean);
 const A=await hp(390,844),B=await hp(1366,820);const a=await A.buka(),c=await B.buka();
 await a.F();await c.F();cek('mulai kosong, tanpa contoh',!await a.getByText('Angka ini data contoh').isVisible()&&await a.getByText('Belum ada catatan').isVisible());cek('tidak menulis apa pun saat dibuka',tulis===0);
 await a.catat('Expenses','325rb','Isi solar uji','BBM');cek('sebut menyimpan',await a.getByText('Menyimpan…').isVisible());await a.T(1300);cek('sebut tersimpan',await a.getByText('Tersimpan ✓').isVisible());cek('sampai di penyimpanan',baris().length===1&&baris()[0].amt===325000);
 cek('muncul di perangkat kedua',await c.getByText('Isi solar uji').isVisible());
 /* dua perangkat mencatat bersamaan */
 await Promise.all([a.catat('Income','450rb','Dari HP','Travel PNJ'),c.catat('Income','500rb','Dari laptop','Travel BJM')]);await a.T(1800);cek('bersamaan, tidak saling menimpa',baris().length===3);
 await a.B('Ringkas').click();await c.B('Ringkas').click();await a.T(300);for(const p of[a,c])cek('angka sama',(await p.locator('.fin b').first().textContent()).includes('950.000'));
 /* hapus dan urungkan */
 await c.B('Catat').click();await c.B('Dari HP').click();await c.B('Hapus baris').click();await c.T(1200);cek('hapus sampai ke perangkat lain',!await a.getByText('Dari HP').isVisible());await c.B('Urungkan').click();await c.T(1300);cek('urungkan sampai juga',await a.getByText('Dari HP').isVisible()&&baris().length===3);
 /* target dan kategori */
 await a.B('Laporan').click();await a.B('Setup').click();const T=a.locator('.fin input[placeholder="Belum ada"]').last();await T.fill('40jt');await T.blur();await a.T(1200);await c.B('Laporan').click();await c.B('Setup').click();cek('target ikut',await c.locator('.fin input[placeholder="Belum ada"]').last().inputValue()==='40.000.000');await foto(a,'d-atur');
 for(const x of[a,c])await x.getByRole('button',{name:/^Expense Categories/}).click();await c.B('Hapus kategori JNT').click();await c.T(1200);cek('kategori ikut',!await a.B('Hapus kategori JNT').isVisible()&&await a.B('Hapus kategori BBM').isVisible());
 /* sambungan putus, halaman ditutup, dibuka lagi */
 putus=true;await a.catat('Expenses','75rb','Saat putus','TOL');await a.T(1500);cek('jujur saat gagal',await a.getByText('Belum tersimpan online').isVisible()&&!await a.getByText('Tersimpan ✓').isVisible());await foto(a,'d-putus');await a.close();putus=false;
 const a2=await A.buka();await a2.F();await a2.T(1500);cek('titipan terkirim setelah tersambung',baris().some(r=>r.name==='Saat putus')&&baris().length===4);cek('perangkat kedua ikut',await c.B('Ringkas').click().then(()=>c.getByText('Saat putus').isVisible()));
 /* tempel banyak */
 await a2.B('Catat').click();await a2.B('Expenses').click();await a2.locator('.fin textarea').first().evaluate((e)=>{const s=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;s.call(e,Array.from({length:950},(_,i)=>`2026-11-${String(i%30+1).padStart(2,'0')}\t\tTempel ${i}\tBBM\t10000`).join('\n'));e.dispatchEvent(new Event('input',{bubbles:true}));});await a2.T(3500);cek('950 baris tertempel',baris().length===954);cek('berkas tidak kebesaran',Math.max(...Object.values(G).map(d=>JSON.stringify(d).length))<2e5);
 const n=tulis;await a2.T(1500);cek('diam saat tidak ada perubahan',tulis===n);
 /* pesanan */
 await a2.locator('.pilihan button').nth(1).click();const m=a2.locator('main.app');await a2.T(600);await foto(a2,'d-pesan');
 await m.locator('button',{hasText:/Lihat \d/}).click();await a2.T(600);await m.locator('button:not([disabled])',{hasText:'Pilih kursi'}).first().click();await a2.T(600);await m.locator('button[aria-label*="kosong"]').first().click();await a2.T(300);
 await m.locator('button',{hasText:'Lanjut ke titik jemput'}).click();await a2.T(900);cek('tanpa alamat contoh',!/Contoh/.test(await m.innerText()));
 for(let i=0;i<2;i++){for(const e of await m.locator('input[type=text]:visible').all())if(!await e.inputValue())await e.fill('Jl. Uji 1');await m.locator('button',{hasText:/^Lanjut/}).filter({visible:true}).first().click();await a2.T(600);}
 const I=await m.locator('input:visible').all();for(const e of I){const t=(await e.getAttribute('type'))+(await e.getAttribute('inputmode'));await e.fill(/tel|numeric/.test(t)?'081200001111':'Penumpang Uji');}await foto(a2,'d-data');
 await m.locator('button',{hasText:'Lanjut ke pembayaran'}).click();await a2.T(500);await m.locator('button',{hasText:'Pesan sekarang'}).click();await a2.T(1800);cek('pesanan tersimpan online',baris().some(r=>r.name==='Penumpang Uji'&&r.total>0));cek('nomor WA tidak ikut ke pembukuan',!JSON.stringify(G).includes('00001111'));
 cek('belum lunas di laptop',await c.locator('.fin article',{hasText:'Penumpang Uji'}).isVisible());await foto(c,'d-laptop');await a2.F();await foto(a2,'d-hp');
 const x=await(await hp(390,844)).buka('?tanpa');await x.F();cek('tanpa penyimpanan: diberi tahu',await x.getByText('Tidak tersambung').isVisible());
 cek('tanpa kesalahan',!er.length);if(er.length)console.log(er.slice(0,4));console.log(salah?salah+' gagal':'semua lolos');await b.close();sv.close();
})().catch(e=>{console.error(e);process.exit(1);});
