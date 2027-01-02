/* node situs.mjs [https://alamat-situs]
   Merakit folder situs/ yang siap diunggah: website profil di alamat utama, aplikasi pemesanan di /pesan/.
   Templat <x-dc> diterjemahkan ke React, lalu dibungkus jadi satu skrip per halaman. Gambar, huruf, dan ikon dipakai bersama dari pesan/.
   Alamat situs hanya dipakai untuk gambar pratinjau saat tautannya dibagikan. */
import { terjemah } from './terjemah.mjs';
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const D = import.meta.dirname, AKAR = path.join(D, 'situs'), KE = path.join(AKAR, 'pesan'), alamat = (process.argv[2] || '').replace(/\/+$/, '');
const sidik = (b) => createHash('sha256').update(b).digest('hex').slice(0, 8);
const tulis = (n, b) => { const p = path.join(KE, n); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); };
const tulisAkar = (n, b) => fs.writeFileSync(path.join(AKAR, n), b);
const salin = (dari, n) => { const b = fs.readFileSync(path.join(D, dari)), k = n.replace(/(\.\w+)$/, '.' + sidik(b) + '$1'); tulis(k, b); return k; };

fs.rmSync(AKAR, { recursive: true, force: true });

/* satuan layar: tinggi mengikuti bilah alamat HP (dvh), lebar mengikuti kolom aplikasi (maksimum 440 px) */
const satuan = (t) => t.replace(/(\d*\.?\d+)cqw\b/g, 'calc($1 * var(--l))').replace(/(\d*\.?\d+)vh\b/g, 'calc($1 * var(--v))');
const gambar = {};
const token = (t) => t.replace(/@@([\w-]+)@@/g, (_, n) => (gambar[n] ||= salin(`ui/aset/${n}.webp`, `aset/${n}.webp`)));

tulis('qris-paser-express.jpg', fs.readFileSync(path.join(D, 'ui/qris-paser-express.jpg'))); /* alamat tetap: dipakai tombol simpan dan pesan tagihan */
const suara = fs.readFileSync(path.join(D, 'ui/sumber/suara.js'), 'utf8').split('const SUARA = ')[1].trim().replace(/;$/, ''), game = fs.readFileSync(path.join(D, 'ui/sumber/game.js'), 'utf8').split('const GAME = ')[1].trim().replace(/;$/, ''), pasangSuara = (t) => t.replace('/*@SUARA@*/null', () => suara).replace('/*@GAME@*/null', () => game);
const mentah = fs.readFileSync(path.join(D, 'ui/sumber/Main.dc.html'), 'utf8').replace(/calc\(([\d.]+) \* var\(--v, 1vh\)\)/g, '$1vh').replace('<div style="height: 100vh; min-height: 480px;', '<div style="height: var(--layar); min-height: 480px;');
const { gaya: gayaAsal, kelas: kelasAsal, isi, tetap } = terjemah(token(satuan(mentah)));
/* "situs" dijadikan nilai tetap, jadi isian contoh milik prototipe tersapu habis oleh esbuild */
const kelas = pasangSuara(kelasAsal)
  .replace('situs = this.situs = !!p.situs, ', '').replace('situs = this.situs, ', '').replace(/\bthis\.situs\b/g, 'situs');
if (/\bsitus\s*=[^=]/.test(kelas)) throw new Error('penanda situs berubah, sesuaikan penggantinya');


const J = JSON.stringify, WA = 'https://wa.me/6281255947557';
const TUAN = J(alamat ? new URL(alamat).hostname : '');
const modul = `import React from 'react';import { createRoot } from 'react-dom/client';import { pasangJejak } from './statistik/jejak.js';
/* kantor = Finance atau Admin yang membuka halaman ini untuk memesankan customer: hasilnya ke sana, dan tidak dihitung sebagai pengunjung */
const meja=document.documentElement.hasAttribute('data-kantor'),kantor=meja&&window.parent!==window&&window.parent.PASER_MEJA||null;if(meja&&!kantor)location.replace('/pesan/');
const catat=meja?()=>{}:pasangJejak('app','../',${TUAN});
const $h=React.createElement,$F=React.Fragment,$t=(x)=>x==null?'':x,$S=[${tetap}];
const tampil=($v)=>$h($F,null,${isi});
class DCLogic extends React.Component{renderVals(){return {};}render(){return tampil(this.renderVals());}}
${kelas}
/* pesanan langsung masuk ke Finance; kalau pintunya tidak menjawab, pemesan diarahkan mengirim lewat WhatsApp seperti biasa */
window.PASER_KIRIM=async(o)=>{const b=new AbortController(),j=setTimeout(()=>b.abort(),9000);try{const r=await fetch('../pesan-masuk',{method:'POST',cache:'no-store',credentials:'omit',keepalive:true,signal:b.signal,headers:{'Content-Type':'application/json','X-Pesan':'1'},body:JSON.stringify(o)}),ok=r.ok&&(await r.json()).ok===1;if(ok)catat('pesan');return ok;}catch(e){return false;}finally{clearTimeout(j);}};
window.PASER_JASTIP=async(o)=>{const b=new AbortController(),j=setTimeout(()=>b.abort(),30000);try{const r=await fetch('../jastip-masuk',{method:'POST',cache:'no-store',credentials:'omit',signal:b.signal,headers:{'Content-Type':'application/json','X-Pesan':'1'},body:JSON.stringify(o)}),ok=r.ok&&(await r.json()).ok===1;if(ok)catat('pesan');return ok;}catch(e){return false;}finally{clearTimeout(j);}};
/* charter, private, dan jadwal dadakan. Jawabannya: 1 = masuk, 'habis' = jadwal dadakannya baru saja penuh, 0 = pintunya tidak menjawab */
window.PASER_SEWA=async(o)=>{const b=new AbortController(),j=setTimeout(()=>b.abort(),12000);try{const r=await fetch('../sewa-masuk',{method:'POST',cache:'no-store',credentials:'omit',keepalive:true,signal:b.signal,headers:{'Content-Type':'application/json','X-Pesan':'1'},body:JSON.stringify(o)}),d=await r.json();if(r.ok&&d.ok===1){catat('pesan');return 1;}return d.kode==='habis'?'habis':0;}catch(e){return 0;}finally{clearTimeout(j);}};
window.PASER_DADAKAN=async()=>{const b=new AbortController(),j=setTimeout(()=>b.abort(),9000);try{const r=await fetch('../jadwal-dadakan',{cache:'no-store',credentials:'omit',signal:b.signal});if(!r.ok)return null;const d=await r.json();window.PASER_TARIF=d.tarif;return d.jadwal||[];}catch(e){return null;}finally{clearTimeout(j);}};
/* akun pelanggan: hanya ditanya kalau HP ini pernah masuk */
window.PASER_AKUN=async()=>{try{if(!localStorage.getItem('paser-akun'))return null;const r=await fetch('../akun/api/siapa',{cache:'no-store'});return r.ok?await r.json():null;}catch(e){return null;}};
/* kalau ada gangguan, pemesan tetap bisa menghubungi admin */
class Penjaga extends React.Component{constructor(p){super(p);this.state={rusak:false};}static getDerivedStateFromError(){return {rusak:true};}componentDidCatch(e){console.error(e);try{sessionStorage.clear();}catch(x){}}
render(){return this.state.rusak?$h('div',{className:'tunggu'},$h('div',{className:'merek'},'PASER',$h('span',null,'EXPRESS')),$h('div',{className:'ganti'},$h('p',null,'Halamannya sedang gangguan. Pesan lewat WhatsApp dulu, ya.'),$h('a',{href:${J(WA)}},'Chat admin'))):this.props.children;}}
/* statistik: rute yang jadwalnya dibuka dan game yang dimainkan, tanpa data pemesan */
class Tercatat extends Component{componentDidUpdate(p,l){super.componentDidUpdate();const s=this.state;if(l.layar!==s.layar){if(s.layar==='jadwal'&&l.layar==='beranda')catat('cari',{r:s.dari+'-'+s.ke});else if(/^game-/.test(s.layar))catat('game',{r:s.layar.slice(5)});}}}
if(kantor){const kirim=(nama,awal)=>{const asli=window[nama];window[nama]=async(o)=>{const ok=await asli(o);if(ok===true||ok===1)kantor.masuk(awal+o.no);return ok;};};window.PASER_KIRIM=async(o)=>kantor.pesan(o);kirim('PASER_JASTIP','js');kirim('PASER_SEWA','sw');}
const q=new URLSearchParams(location.search);
createRoot(document.getElementById('aplikasi')).render($h(Penjaga,null,$h(Tercatat,{asal:q.get('asal')||undefined,tujuan:q.get('tujuan')||undefined,tgl:q.get('tgl')||undefined,main:q.get('main')||undefined,kantor})));`;
const hasil = await esbuild.build({ stdin: { contents: modul, resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, define: { 'process.env.NODE_ENV': '"production"', situs: 'true' }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' });
const js = hasil.outputFiles[0].contents, skrip = `app.${sidik(js)}.js`;
tulis(skrip, js);
const bocor = Buffer.from(js).toString().match(/Jl\. Contoh|Alvar|Citra|0812 0000|@@[\w-]+@@|\{\{/g);
if (bocor) throw new Error('isian contoh ikut ke situs: ' + [...new Set(bocor)].join(', '));

/* ---- huruf, ikon, halaman ---- */
const huruf = Object.fromEntries([600, 700, 800, 900].map((w) => [w, salin(`studio/huruf/montserrat-latin-${w}-normal.woff2`, `huruf/montserrat-${w}.woff2`)]));
const JUDUL = 'Paser Express: pesan travel Grogot, Balikpapan, Samarinda', KET = 'Pilih jam, kursi, dan titik jemput. Travel antar jemput Tanah Grogot, Balikpapan, Samarinda, Penajam, Batu Kajang, dan Banjarmasin. Simple, on time, professional.';
for (const f of fs.readdirSync(path.join(D, 'ui/ikon'))) (f === 'bagikan.jpg' ? tulisAkar(f, fs.readFileSync(path.join(D, 'ui/ikon', f))) : tulis('ikon/' + f, fs.readFileSync(path.join(D, 'ui/ikon', f))));
const css = `${[600, 700, 800, 900].map((w) => `@font-face{font-family:Montserrat;font-weight:${w};font-display:swap;src:url(${huruf[w]}) format("woff2")}`).join('\n')}
:root{--penuh:100vh;--layar:var(--penuh);--v:calc((var(--layar) - env(safe-area-inset-bottom, 0px)) / 100);--l:min(1vw, 4.4px)}
@supports (height: 100dvh){:root{--penuh:100dvh}}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{overscroll-behavior:none}
main,main section{overflow:hidden}
${gayaAsal.trim()}
.tunggu{height:var(--layar);max-width:440px;margin:0 auto;box-sizing:border-box;padding:14px 20px;background:#1E6FE0;color:#fff;font-family:Montserrat,system-ui,sans-serif;font-weight:700}
.merek{font-size:24px;line-height:1;font-weight:900;letter-spacing:-.02em}.merek span{display:block;margin-top:4px;font-size:10.5px;font-weight:800;letter-spacing:.31em}
.ganti{margin-top:32vh;text-align:center;font-size:17px;line-height:1.4}.ganti a{display:inline-block;margin-top:8px;padding:15px 26px;border-radius:20px;background:#fff;color:#0B2A5B;font-weight:800;text-decoration:none}
/* tablet dan laptop: aplikasi jadi kartu di tengah; kalau cukup lebar, ada pengantar di sampingnya */
.samping{display:none}
@media (min-width:600px) and (min-height:620px){
:root{--layar:min(var(--penuh) - 32px, 900px)}
body{min-height:100vh;display:grid;align-content:center;justify-content:center;background:#D5E2F7}
#aplikasi{width:440px;border-radius:34px;overflow:hidden;box-shadow:0 34px 70px -34px rgba(11,42,91,.5)}
}
@media (min-width:1000px) and (min-height:620px){
body{grid-template-columns:minmax(0,560px) 440px;align-items:center;gap:clamp(48px,8vw,120px);padding:0 32px;box-sizing:border-box}
.samping{display:block;color:#0B2A5B;font-family:Montserrat,system-ui,sans-serif}
.samping .merek{font-size:30px}.samping .merek span{font-size:13px;margin-top:5px}
.samping p{margin:clamp(20px,4.5vh,44px) 0 0;font-size:clamp(50px,5.8vw,84px);line-height:.98;font-weight:900;letter-spacing:-.045em}
.samping img{display:block;width:100%;height:auto;margin-top:clamp(16px,4vh,40px)}
}
#aplikasi>.tunggu .ganti{animation:muncul .3s 9s backwards}
@keyframes muncul{from{opacity:0;visibility:hidden}}`;
const bagikan = (alamat ? alamat + '/' : '../') + 'bagikan.jpg';
tulis('index.html', `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${JUDUL}</title>
<meta name="description" content="${KET}">
<meta name="theme-color" content="#1E6FE0">
<link rel="icon" type="image/png" sizes="48x48" href="ikon/favicon-48.png">
<link rel="apple-touch-icon" href="ikon/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Paser Express">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Paser Express">
<meta property="og:locale" content="id_ID">
<meta property="og:title" content="Pesan travel Paser Express">
<meta property="og:description" content="Pilih jam dan kursi, dijemput di rumah, diantar sampai tujuan.">
<meta property="og:image" content="${bagikan}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">${alamat ? `
<meta property="og:url" content="${alamat}/pesan/">
<link rel="canonical" href="${alamat}/pesan/">` : ''}
<link rel="preload" as="image" type="image/webp" href="${gambar['kota-balikpapan']}">
<link rel="preload" as="font" type="font/woff2" href="${huruf[900]}" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="${huruf[800]}" crossorigin>
<style>
${css}
</style>
<script defer src="${skrip}"></script>
</head>
<body>
<aside class="samping"><div class="merek">PASER<span>EXPRESS</span></div><p>Pilih kursi,<br>dijemput<br>di rumah.</p><img src="${gambar.berangkat}" width="1017" height="494" loading="lazy" alt=""></aside>
<div id="aplikasi"><div class="tunggu"><div class="merek">PASER<span>EXPRESS</span></div><div class="ganti"><p>Halamannya lama terbuka? Pesan lewat WhatsApp dulu, ya.</p><a href="${WA}">Chat admin</a></div></div></div>
<noscript><style>#aplikasi>.tunggu .ganti{animation:none}</style></noscript>
</body>
</html>
`);
tulis('manifest.webmanifest', J({ name: 'Paser Express', short_name: 'Paser Express', description: 'Pesan travel antar jemput Paser Express', lang: 'id', start_url: './', scope: './', display: 'standalone', background_color: '#1E6FE0', theme_color: '#1E6FE0', icons: [192, 512].map((u) => ({ src: `ikon/ikon-${u}.png`, sizes: `${u}x${u}`, type: 'image/png', purpose: 'any' })).concat({ src: 'ikon/ikon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }) }, null, 1));
tulisAkar('404.html', `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Halaman tidak ada</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:14px;padding:20px;box-sizing:border-box;background:#1E6FE0;color:#fff;font:700 18px system-ui,sans-serif;text-align:center}a{padding:15px 26px;border-radius:20px;background:#fff;color:#0B2A5B;font-weight:800;text-decoration:none}</style></head><body><p>Halaman ini tidak ada.</p><a href="/">Buka halaman utama</a></body></html>\n`);
tulisAkar('robots.txt', 'User-agent: *\nAllow: /\n');
tulisAkar('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: geolocation=(self), camera=(), microphone=()\n  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'\n/pesan/aset/*\n  Cache-Control: public, max-age=31536000, immutable\n/pesan/huruf/*\n  Cache-Control: public, max-age=31536000, immutable\n/pesan/${skrip}\n  Cache-Control: public, max-age=31536000, immutable\n`);

/* ---- website profil di alamat utama ---- */
const tokenWeb = (t) => t.replace(/@@([\w-]+)@@/g, (_, n) => 'pesan/' + (gambar[n] ||= salin(`ui/aset/${n}.webp`, `aset/${n}.webp`)));
const web = terjemah(tokenWeb(fs.readFileSync(path.join(D, 'ui/sumber/Website.dc.html'), 'utf8')).replaceAll('"Main.dc.html"', '"pesan/"'));
/* video menu Konten: tiap <nama>.mp4 di konten/ berpasangan dengan <nama>.webp dan lamanya (detik) di konten/lama.json */
const lama = JSON.parse(fs.readFileSync(path.join(D, 'konten/lama.json'), 'utf8')), konten = Object.fromEntries(Object.entries(lama).map(([n, d]) => { const [v, g] = ['mp4', 'webp'].map((x) => { const b = fs.readFileSync(path.join(D, `konten/${n}.${x}`)), k = `konten/${n}.${sidik(b)}.${x}`; fs.mkdirSync(path.join(AKAR, 'konten'), { recursive: true }); tulisAkar(k, b); return k; }); return [n, { v, g, d }]; }));
const modulWeb = `import React from 'react';import { createRoot } from 'react-dom/client';import { pasangJejak } from './statistik/jejak.js';
pasangJejak('web','',${TUAN});
const $h=React.createElement,$F=React.Fragment,$t=(x)=>x==null?'':x,$S=[${web.tetap}];
const tampil=($v)=>$h($F,null,${web.isi});
class DCLogic extends React.Component{renderVals(){return {};}render(){return tampil(this.renderVals());}}
${pasangSuara(web.kelas)}
class Penjaga extends React.Component{constructor(p){super(p);this.state={rusak:false};}static getDerivedStateFromError(){return {rusak:true};}componentDidCatch(e){console.error(e);}
render(){return this.state.rusak?$h('div',{className:'tunggu'},$h('p',null,'Halamannya sedang gangguan. Kamu tetap bisa pesan.'),$h('a',{href:'pesan/'},'Pesan kursi')):this.props.children;}}
window.PASER_KONTEN=${JSON.stringify(konten)};
window.PASER_DADAKAN=async()=>{const b=new AbortController(),j=setTimeout(()=>b.abort(),9000);try{const r=await fetch('jadwal-dadakan',{cache:'no-store',credentials:'omit',signal:b.signal});if(!r.ok)return null;const d=await r.json();window.PASER_TARIF=d.tarif;return d.jadwal||[];}catch(e){return null;}finally{clearTimeout(j);}};
/* akun pelanggan: hanya ditanya kalau HP ini pernah masuk */
window.PASER_AKUN=async()=>{try{if(!localStorage.getItem('paser-akun'))return null;const r=await fetch('akun/api/siapa',{cache:'no-store'});return r.ok?await r.json():null;}catch(e){return null;}};
/* tombol pesan membawa kota yang dipilih ke aplikasi pemesanan */
const saatPesan=(asal,tujuan,tgl,main)=>{const q=new URLSearchParams();if(asal)q.set('asal',asal);if(tujuan)q.set('tujuan',tujuan);if(tgl)q.set('tgl',tgl);if(main)q.set('main',main);const s=q.toString();location.href='pesan/'+(s?'?'+s:'');};
createRoot(document.getElementById('website')).render($h(Penjaga,null,$h(Component,{saatPesan})));`;
const hasilWeb = await esbuild.build({ stdin: { contents: modulWeb, resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' });
const jsWeb = hasilWeb.outputFiles[0].contents, skripWeb = `website.${sidik(jsWeb)}.js`;
tulisAkar(skripWeb, jsWeb);
const bocorWeb = Buffer.from(jsWeb).toString().match(/@@[\w-]+@@|\{\{|\.dc\.html/g);
if (bocorWeb) throw new Error('sisa prototipe ikut ke website: ' + [...new Set(bocorWeb)].join(', '));
const JUDUL_WEB = 'Paser Express: travel antar jemput dari Tanah Grogot', KET_WEB = 'Terminalnya di depan rumahmu. Travel antar jemput Tanah Grogot ke Balikpapan, Samarinda, Penajam, Batu Kajang, dan Banjarmasin. Lihat rute, jadwal, dan pesan kursi.';
tulisAkar('index.html', `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${JUDUL_WEB}</title>
<meta name="description" content="${KET_WEB}">
<meta name="theme-color" content="#0B2A5B">
<link rel="icon" type="image/png" sizes="48x48" href="pesan/ikon/favicon-48.png">
<link rel="apple-touch-icon" href="pesan/ikon/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Paser Express">
<meta property="og:locale" content="id_ID">
<meta property="og:title" content="Paser Express">
<meta property="og:description" content="Terminalnya di depan rumahmu. Travel antar jemput dari Tanah Grogot.">
<meta property="og:image" content="${(alamat ? alamat + '/' : '') + 'bagikan.jpg'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">${alamat ? `
<meta property="og:url" content="${alamat}/">
<link rel="canonical" href="${alamat}/">` : ''}
<link rel="preload" as="image" type="image/webp" href="pesan/${gambar.berangkat}">
<link rel="preload" as="font" type="font/woff2" href="pesan/${huruf[900]}" crossorigin>
<style>
${[600, 700, 800, 900].map((w) => `@font-face{font-family:Montserrat;font-weight:${w};font-display:swap;src:url(pesan/${huruf[w]}) format("woff2")}`).join('\n')}
:root{--v:1vh}
@supports (height: 100dvh){:root{--v:1dvh}}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{overscroll-behavior:none}
${web.gaya.trim()}
.tunggu{min-height:100vh;box-sizing:border-box;padding:34vh 24px 0;background:#1E6FE0;color:#fff;font:700 18px/1.4 Montserrat,system-ui,sans-serif;text-align:center}
.tunggu h1{margin:0 0 12px;font-weight:900;font-size:34px;line-height:1.1}
.tunggu a{display:inline-block;margin-top:8px;padding:15px 26px;border-radius:20px;background:#FFC53D;color:#0B2A5B;font-weight:800;text-decoration:none}
</style>
<script defer src="${skripWeb}"></script>
</head>
<body>
<div id="website"><div class="tunggu"><h1>Paser Express</h1><p>Travel antar jemput dari Tanah Grogot.</p><a href="pesan/">Pesan kursi</a></div></div>
</body>
</html>
`);

/* ---- statistik pengunjung: halaman di /statistik/ (dikunci kata sandi oleh pasang.sh), penghitungnya di _server/ (tidak ikut ditayangkan) ---- */
const S = path.join(D, 'statistik'), salinStat = (n, ke, ubah = (x) => x) => { fs.mkdirSync(path.dirname(path.join(AKAR, ke)), { recursive: true }); tulisAkar(ke, ubah(fs.readFileSync(path.join(S, n), 'utf8'))); };
salinStat('index.html', 'statistik/index.html', (h) => h.replace('/*HURUF*/', [600, 700, 800, 900].map((w) => `@font-face{font-family:Montserrat;font-weight:${w};font-display:swap;src:url(../pesan/${huruf[w]}) format("woff2")}`).join('\n')));
salinStat('statistik.js', 'statistik/statistik.js'); salinStat('hitung.py', '_server/hitung.py'); salinStat('pasang.sh', '_server/pasang.sh'); tulisAkar('jejak.txt', 'ok\n');

/* ---- Finance: hanya di _server/finance/, dipasang pasang.sh di luar folder situs dan dikunci kata sandi ---- */
const F = path.join(AKAR, '_server/finance'), tulisFin = (n, b) => { const p = path.join(F, 'halaman', n); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); }, gambarFin = {};
const fin = terjemah(fs.readFileSync(path.join(D, 'ui/sumber/Keuangan.dc.html'), 'utf8').replace(/@@([\w-]+)@@/g, (_, n) => (gambarFin[n] ||= (tulisFin(`aset/${n}.webp`, fs.readFileSync(path.join(D, `ui/aset/${n}.webp`))), `aset/${n}.webp`))));
/* persentase bagi hasil bawaan tidak ikut di halaman admin dan mitra */
const tanpaPersen = (k) => { const h = k.replace(/\b(hitam_kas|hitam_mitra|silver_kas|silver_mitra)(\s*:\s*)\d+/g, '$1$20'); if (h === k) throw new Error('persentase bawaan tidak ketemu'); return h; };
const modulFin = (pintu, mitra = pintu === 'mitra', admin = pintu === 'admin') => `import React from 'react';import { createRoot } from 'react-dom/client';import { awan } from './finance/awan.js';import { titip } from './finance/titip.js';import { segar } from './finance/segar.js';segar();
const $h=React.createElement,$F=React.Fragment,$t=(x)=>x==null?'':x,$S=[${fin.tetap}];window.PASER_DARING=window.PASER_SERVER=true;${mitra ? "const ulang=()=>location.reload(),db=awan('',ulang);" : admin ? "const ulang=()=>location.reload(),db=awan('api/',ulang);" : "const db=awan();window.PASER_TITIP=titip('finance');"}window.claude={use:async(n)=>n==='db'?db:null};
const tampil=($v)=>$h($F,null,${fin.isi});
class DCLogic extends React.Component{renderVals(){return {};}render(){return tampil(this.renderVals());}}
const S=${suara};
${pintu ? tanpaPersen(fin.kelas.replace('/*@SUARA@*/null','S')) : fin.kelas.replace('/*@SUARA@*/null','S')}
class Penjaga extends React.Component{constructor(p){super(p);this.state={rusak:false};}static getDerivedStateFromError(){return {rusak:true};}componentDidCatch(e){console.error(e);}
render(){return this.state.rusak?$h('p',{className:'tunggu'},'Halamannya sedang gangguan. Muat ulang, catatanmu tetap aman.'):this.props.children;}}
const tombol=document.querySelector('.bilah [aria-label=Suara]'),gambarSuara=()=>{tombol.setAttribute('aria-pressed',S.nyala());tombol.querySelector('.gel').setAttribute('d',S.nyala()?'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11':'m16 9.5 5 5M21 9.5l-5 5');};
tombol.addEventListener('click',()=>S.ubah());S.dengar(gambarSuara);gambarSuara();
${admin ? `document.getElementById('keluar').addEventListener('click',async()=>{if(window.PASER_TITIP&&(await window.PASER_TITIP.nama()).length&&!confirm('Masih ada foto yang belum disimpan. Kalau keluar, fotonya ikut terhapus dari HP ini. Tetap keluar?'))return;try{const w=await navigator.serviceWorker.getRegistration(),q=w&&await w.pushManager.getSubscription();if(q){await fetch('api/notif',{method:'POST',headers:{'Content-Type':'application/json','X-Finance':'1'},body:JSON.stringify({aksi:'hapus',alamat:q.endpoint})});await q.unsubscribe();}}catch(e){}if(window.PASER_TITIP)await window.PASER_TITIP.kosongkan();try{await fetch('keluar',{method:'POST',headers:{'X-Mitra':'1'}});}catch(e){}ulang();});
const mulai=async()=>{try{const r=await fetch('api/siapa',{cache:'no-store'});if(r.status===401)return ulang();if(!r.ok)throw 0;const d=await r.json();window.PASER_ADMIN={nama:d.nama};window.PASER_TITIP=titip('admin-'+d.nama);document.getElementById('siapa').textContent=d.nama;createRoot(document.getElementById('aplikasi')).render($h(Penjaga,null,$h(Component)));}catch(e){document.querySelector('.tunggu').textContent='Belum tersambung, mencoba lagi…';setTimeout(mulai,3000);}};mulai();` : mitra ? `document.getElementById('keluar').addEventListener('click',async()=>{if(window.PASER_TITIP)await window.PASER_TITIP.kosongkan();try{await fetch('keluar',{method:'POST',headers:{'X-Mitra':'1'}});}catch(e){}ulang();});
const mulai=async()=>{try{const r=await fetch('data?v=-1',{cache:'no-store'});if(r.status===401)return ulang();if(!r.ok)throw 0;const d=await r.json();window.PASER_TAMU={nama:d.nama,peran:d.peran};document.getElementById('siapa').textContent=d.nama;createRoot(document.getElementById('aplikasi')).render($h(Penjaga,null,$h(Component)));}catch(e){document.querySelector('.tunggu').textContent='Belum tersambung, mencoba lagi…';setTimeout(mulai,3000);}};mulai();` : `createRoot(document.getElementById('aplikasi')).render($h(Penjaga,null,$h(Component)));`}`;
const rakitFin = async (pintu) => (await esbuild.build({ stdin: { contents: modulFin(pintu), resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' })).outputFiles[0].contents, [jsFin, jsMitra, jsAdmin] = await Promise.all(['', 'mitra', 'admin'].map(rakitFin));
const jsBaca = (await esbuild.build({ entryPoints: [path.join(D, 'finance/baca.js')], bundle: true, minify: true, write: false, format: 'iife', globalName: 'PASER_BACA', platform: 'browser', target: ['es2020', 'safari15'], legalComments: 'eof', charset: 'utf8', logLevel: 'warning' })).outputFiles[0].contents;
tulisFin('baca.js', jsBaca); for (const [n, asal] of [['pekerja.js', 'tesseract.js/dist/worker.min.js'], ['inti.js', 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js'], ['ind.traineddata.gz', '@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz'], ['barcode.wasm', 'zxing-wasm/dist/reader/zxing_reader.wasm']]) tulisFin('baca/' + n, fs.readFileSync(path.join(D, 'node_modules', asal)));
tulisFin('app.js', jsFin); for (const w of [600, 700, 800, 900]) tulisFin(`huruf/montserrat-${w}.woff2`, fs.readFileSync(path.join(D, `studio/huruf/montserrat-latin-${w}-normal.woff2`)));
tulisFin('sw.js', fs.readFileSync(path.join(D, 'finance/sw.js'))); tulisFin('manifest.json', J({ name: 'Finance Paser Express', short_name: 'Finance Paser', lang: 'id', id: '/finance/', start_url: './', scope: './', display: 'standalone', background_color: '#0B2A5B', theme_color: '#0B2A5B', icons: [192, 512].map((u) => ({ src: `ikon/ikon-${u}.png`, sizes: `${u}x${u}`, type: 'image/png' })) }));
for (const n of ['favicon-48.png', 'apple-touch-icon.png', 'ikon-192.png', 'ikon-512.png']) tulisFin('ikon/' + n, fs.readFileSync(path.join(D, 'ui/ikon', n)));
const kepalaFin = (judul, nama, tambahan) => `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${judul}</title>
<meta name="theme-color" content="#0B2A5B">
<link rel="icon" type="image/png" sizes="48x48" href="ikon/favicon-48.png">
<link rel="apple-touch-icon" href="ikon/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="${nama}">
${tambahan}<style>
${[600, 700, 800, 900].map((w) => `@font-face{font-family:Montserrat;font-weight:${w};font-display:swap;src:url(huruf/montserrat-${w}.woff2) format("woff2")}`).join('\n')}
${fin.gaya.trim()}
:root{--penuh:100vh;--bilah:calc(48px + env(safe-area-inset-top, 0px))}
@supports (height: 100dvh){:root{--penuh:100dvh}}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{overscroll-behavior:none;background:#0B2A5B;font-family:Montserrat,system-ui,sans-serif}
.bilah{height:var(--bilah);box-sizing:border-box;padding:env(safe-area-inset-top, 0px) 16px 0;display:flex;align-items:center;justify-content:space-between;color:#fff;font-size:clamp(13px,3.9vw,15px);white-space:nowrap;font-weight:900;letter-spacing:-.01em}
.bilah a{display:flex;align-items:center;height:44px;padding:0 4px 0 16px;color:#FFC53D;font-weight:800;text-decoration:none}
.bilah div{display:flex;align-items:center;gap:4px}.bilah button{width:44px;height:44px;margin-right:-10px;padding:0;border:0;background:none;color:#fff;display:grid;place-items:center;cursor:pointer}
.bilah button:focus-visible,.bilah a:focus-visible{outline:3px solid #FFC53D;outline-offset:-3px;border-radius:12px}
#aplikasi{--v:calc((max(var(--penuh), 520px) - var(--bilah) - env(safe-area-inset-bottom, 0px)) / 100)}
.tunggu{margin:0;height:calc(100 * var(--v));box-sizing:border-box;padding:32vh 24px 0;color:#fff;font:800 18px/1.4 Montserrat,system-ui,sans-serif;text-align:center}
`, manifes = '<link rel="manifest" href="manifest.json" crossorigin="use-credentials">\n';
tulisFin('index.html', kepalaFin('Finance Paser Express', 'Finance Paser', manifes) + `</style>
<script defer src="app.js"></script>
</head>
<body>
<div class="bilah"><span>Finance Paser Express</span><div><a href="/statistik/">Statistik</a><button type="button" aria-label="Suara" aria-pressed="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z"/><path class="gel" d=""/></svg></button></div></div>
<div id="aplikasi"><p class="tunggu">Membuka catatan…</p></div>
</body>
</html>
`);
/* memesankan customer dari Finance dan Admin: aplikasi pemesanan yang sama persis (skrip, gambar, dan hurufnya dari /pesan/), dibuka di dalam menu Order */
const pesanKantor = fs.readFileSync(path.join(KE, 'index.html'), 'utf8').replace('<html lang="id">', '<html lang="id" data-kantor="1">').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/pesan/">\n<meta name="robots" content="noindex, nofollow">').replace(/<meta (property="og|name="(twitter|description|apple))[^>]*>\n|<link rel="(canonical|manifest)"[^>]*>\n/g, '').replace(/<aside class="samping">.*<\/aside>\n/, '').replace('</style>\n<script', `/* dibuka di dalam Finance: selebar bingkainya, tanpa tombol yang hanya untuk pelanggan sendiri */
html[data-kantor] [data-umum]{display:none!important}
html[data-kantor]{--l:min(1vw,4.4px)!important;--layar:var(--penuh)!important}
html[data-kantor] body{display:block!important;padding:0!important;min-height:0!important}
html[data-kantor] #aplikasi{width:auto!important;border-radius:0!important;box-shadow:none!important}
</style>
<script`);
if (!/data-kantor="1"[\s\S]*<base href="\/pesan\/">[\s\S]*data-umum[\s\S]*<script defer src="app\./.test(pesanKantor) || /samping"|canonical/.test(pesanKantor)) throw new Error('index.html pemesanan berubah, sesuaikan halaman pesankan');
tulisFin('pesankan.html', pesanKantor);
/* pintu investor dan mitra: halaman masuk terbuka, halaman laporannya baru dikirim setelah masuk */
const capMitra = createHash('sha256').update(jsMitra).digest('hex').slice(0, 10), IKON_SUARA = '<button type="button" aria-label="Suara" aria-pressed="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z"/><path class="gel" d=""/></svg></button>';
tulisFin('mitra/app.js', jsMitra);
tulisFin('mitra/index.html', kepalaFin('Laporan Paser Express', 'Laporan Paser', '') + `.bilah #keluar{width:auto;margin:0;padding:0 4px 0 14px;color:#FFC53D;font:inherit;font-weight:800}
.bilah #siapa{min-width:0;overflow:hidden;text-overflow:ellipsis;color:#C6D5F0;font-weight:700}
.bilah>span{min-width:0;overflow:hidden;text-overflow:ellipsis}
</style>
<script defer src="app.js?v=${capMitra}"></script>
</head>
<body>
<div class="bilah"><span>Laporan <span id="siapa"></span></span><div><button type="button" id="keluar">Keluar</button>${IKON_SUARA}</div></div>
<div id="aplikasi"><p class="tunggu">Membuka laporan…</p></div>
</body>
</html>
`);
const jsMasuk = fs.readFileSync(path.join(D, 'finance/masuk.js'));
for (const [pintu, judul, nama, ket, minta] of [['mitra', 'Laporan Paser Express', 'Laporan Paser', 'Untuk investor dan mitra. Hanya untuk melihat laporan.', 'Paser Express'], ['admin', 'Admin Paser Express', 'Admin Paser', 'Untuk mengisi order, paket, dan catatan harian.', 'owner'], ['kurir', 'Kurir Paser Express', 'Kurir Paser', 'Untuk mengantar paket ke alamat customer.', 'kantor'], ['lepas', 'Mitra Paser Express', 'Mitra Paser', 'Untuk mitra lepas: atur stand by dan terima order.', 'kantor']]) {
tulisFin(pintu + '/masuk.js', jsMasuk);
tulisFin(pintu + '/masuk.html', kepalaFin('Masuk ke ' + judul, nama, pintu !== 'mitra' ? '<link rel="manifest" href="manifest.json">\n' : '') + fs.readFileSync(path.join(D, 'finance/masuk.css'), 'utf8') + `</style>
<script defer src="masuk.js?v=${createHash('sha256').update(jsMasuk).digest('hex').slice(0, 10)}"></script>
</head>
<body>
<main>
<img src="ikon/ikon-192.png" alt="" width="72" height="72">
<h1>${judul}</h1>
<p>${ket}</p>
<form method="post" action="masuk" novalidate>
<label>Nama akun<input name="nama" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="40" required></label>
<label>Sandi<input name="sandi" type="password" autocomplete="current-password" maxlength="80" required></label>
<button type="button" id="lihat" aria-pressed="false">Tampilkan sandi</button>
<p id="kabar" role="alert"></p>
<button type="submit">Masuk</button>
</form>
<p class="kecil">Belum punya akun atau lupa sandi? Minta ke ${minta}.</p>
</main>
</body>
</html>
`);
}
/* pintu kurir antar: halaman kecil sendiri, bukan salinan Finance */
const jsKurir = (await esbuild.build({ stdin: { contents: `import { kurir } from './finance/kurir.js';import { segar } from './finance/segar.js';segar();window.PASER_SERVER=true;const S=${suara};const t=document.querySelector('.bilah [aria-label=Suara]'),g=()=>{t.setAttribute('aria-pressed',S.nyala());t.querySelector('.gel').setAttribute('d',S.nyala()?'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11':'m16 9.5 5 5M21 9.5l-5 5');};t.addEventListener('click',()=>S.ubah());S.dengar(g);g();kurir(S);`, resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' })).outputFiles[0].contents;
tulisFin('kurir/app.js', jsKurir); tulisFin('kurir/manifest.json', J({ name: 'Kurir Paser Express', short_name: 'Kurir Paser', lang: 'id', id: '/kurir/', start_url: './', scope: './', display: 'standalone', background_color: '#0B2A5B', theme_color: '#0B2A5B', icons: [192, 512].map((u) => ({ src: `ikon/ikon-${u}.png`, sizes: `${u}x${u}`, type: 'image/png' })) }));
tulisFin('kurir/index.html', kepalaFin('Kurir Paser Express', 'Kurir Paser', '<link rel="manifest" href="manifest.json">\n') + fs.readFileSync(path.join(D, 'finance/kurir.css'), 'utf8') + `</style>
<script defer src="app.js?v=${createHash('sha256').update(jsKurir).digest('hex').slice(0, 10)}"></script>
</head>
<body>
<div class="bilah"><span>Kurir <span id="siapa"></span></span><div><button type="button" id="keluar">Keluar</button>${IKON_SUARA}</div></div>
<nav id="menu" aria-label="Menu kurir" hidden><button type="button" data-t="antar">Antar</button><button type="button" data-t="riwayat">Riwayat dan KPI</button></nav>
<main id="isi"><p class="tunggu">Membuka daftar antar…</p></main>
<div id="kabar" role="status" hidden></div>
</body>
</html>
`);
/* pintu mitra lepas: stand by dan order alihan */
const jsLepas = (await esbuild.build({ stdin: { contents: `import { lepas } from './finance/lepas.js';import { segar } from './finance/segar.js';segar();window.PASER_SERVER=true;const S=${suara};const t=document.querySelector('.bilah [aria-label=Suara]'),g=()=>{t.setAttribute('aria-pressed',S.nyala());t.querySelector('.gel').setAttribute('d',S.nyala()?'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11':'m16 9.5 5 5M21 9.5l-5 5');};t.addEventListener('click',()=>S.ubah());S.dengar(g);g();lepas(S);`, resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' })).outputFiles[0].contents;
tulisFin('lepas/app.js', jsLepas); tulisFin('lepas/manifest.json', J({ name: 'Mitra Paser Express', short_name: 'Mitra Paser', lang: 'id', id: '/lepas/', start_url: './', scope: './', display: 'standalone', background_color: '#0B2A5B', theme_color: '#0B2A5B', icons: [192, 512].map((u) => ({ src: `ikon/ikon-${u}.png`, sizes: `${u}x${u}`, type: 'image/png' })) }));
tulisFin('lepas/index.html', kepalaFin('Mitra Paser Express', 'Mitra Paser', '<link rel="manifest" href="manifest.json">\n') + ['kurir', 'lepas'].map((n) => fs.readFileSync(path.join(D, `finance/${n}.css`), 'utf8')).join('') + `</style>
<script defer src="app.js?v=${createHash('sha256').update(jsLepas).digest('hex').slice(0, 10)}"></script>
</head>
<body>
<div class="bilah"><span>Mitra <span id="siapa"></span></span><div><button type="button" id="keluar">Keluar</button>${IKON_SUARA}</div></div>
<main id="isi"><p class="tunggu">Membuka stand by…</p></main>
<div id="kabar" role="status" hidden></div>
<div id="kamera" role="dialog" aria-modal="true" aria-label="Kamera foto unit" hidden></div>
</body>
</html>
`);
/* pintu pelanggan: satu akun untuk travel, jastip, dan paket; halamannya terbuka, datanya baru dikirim setelah masuk */
const jsAkun = (await esbuild.build({ stdin: { contents: `import { akun } from './finance/akun.js';import { segar } from './finance/segar.js';segar();window.PASER_SERVER=true;const S=${suara};const t=document.querySelector('.bilah [aria-label=Suara]'),g=()=>{t.setAttribute('aria-pressed',S.nyala());t.querySelector('.gel').setAttribute('d',S.nyala()?'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11':'m16 9.5 5 5M21 9.5l-5 5');};t.addEventListener('click',()=>S.ubah());S.dengar(g);g();akun(S);`, resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' })).outputFiles[0].contents;
tulisFin('akun/app.js', jsAkun); tulisFin('akun/manifest.json', J({ name: 'Akun Paser Express', short_name: 'Akun Paser', lang: 'id', id: '/akun/', start_url: './', scope: './', display: 'standalone', background_color: '#0B2A5B', theme_color: '#0B2A5B', icons: [192, 512].map((u) => ({ src: `ikon/ikon-${u}.png`, sizes: `${u}x${u}`, type: 'image/png' })) }));
tulisFin('akun/index.html', kepalaFin('Akun Paser Express', 'Akun Paser', '<link rel="manifest" href="manifest.json">\n') + ['kurir', 'akun'].map((n) => fs.readFileSync(path.join(D, `finance/${n}.css`), 'utf8')).join('') + `</style>
<script defer src="app.js?v=${createHash('sha256').update(jsAkun).digest('hex').slice(0, 10)}"></script>
</head>
<body>
<div class="bilah"><span><a class="pulang" href="/">Paser Express</a> <span id="siapa"></span></span><div><button type="button" id="keluar" hidden>Keluar</button>${IKON_SUARA}</div></div>
<nav id="menu" aria-label="Menu akun" hidden></nav>
<main id="isi"><p class="tunggu">Membuka akunmu…</p></main>
<div id="kabar" role="status" hidden></div>
</body>
</html>
`);
/* pintu admin input: bisa mengisi, tanpa laba dan pengaturan */
tulisFin('admin/app.js', jsAdmin); tulisFin('admin/manifest.json', J({ name: 'Admin Paser Express', short_name: 'Admin Paser', lang: 'id', id: '/admin/', start_url: './', scope: './', display: 'standalone', background_color: '#0B2A5B', theme_color: '#0B2A5B', icons: [192, 512].map((u) => ({ src: `ikon/ikon-${u}.png`, sizes: `${u}x${u}`, type: 'image/png' })) }));
tulisFin('admin/index.html', fs.readFileSync(path.join(F, 'halaman/mitra/index.html'), 'utf8').replace('<title>Laporan Paser Express', '<title>Admin Paser Express').replace('content="Laporan Paser"', 'content="Admin Paser"').replace('<style>', '<link rel="manifest" href="manifest.json">\n<style>').replace('<span>Laporan <span', '<span>Admin <span').replace('Membuka laporan…', 'Membuka catatan…').replace(capMitra, createHash('sha256').update(jsAdmin).digest('hex').slice(0, 10)));
for (const n of ['layanan.py', 'pasang.sh', 'akun.sh', 'pulihkan.sh']) fs.copyFileSync(path.join(D, 'finance', n), path.join(F, n));

let jumlah = 0, besar = 0; const jalan = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => { const p = path.join(d, f.name); if (f.isDirectory()) jalan(p); else { jumlah++; besar += fs.statSync(p).size; } }); jalan(AKAR);
console.log(`situs/ jadi: ${jumlah} berkas, ${(besar / 1048576).toFixed(2)} MB; skrip pesan ${(js.length / 1024).toFixed(0)} KB, website ${(jsWeb.length / 1024).toFixed(0)} KB${alamat ? '; alamat ' + alamat : ''}`);
