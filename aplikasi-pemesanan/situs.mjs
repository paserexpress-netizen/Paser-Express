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
const catat=pasangJejak('app','../',${TUAN});
const $h=React.createElement,$F=React.Fragment,$t=(x)=>x==null?'':x,$S=[${tetap}];
const tampil=($v)=>$h($F,null,${isi});
class DCLogic extends React.Component{renderVals(){return {};}render(){return tampil(this.renderVals());}}
${kelas}
/* kalau ada gangguan, pemesan tetap bisa menghubungi admin */
class Penjaga extends React.Component{constructor(p){super(p);this.state={rusak:false};}static getDerivedStateFromError(){return {rusak:true};}componentDidCatch(e){console.error(e);try{sessionStorage.clear();}catch(x){}}
render(){return this.state.rusak?$h('div',{className:'tunggu'},$h('div',{className:'merek'},'PASER',$h('span',null,'EXPRESS')),$h('div',{className:'ganti'},$h('p',null,'Halamannya sedang gangguan. Pesan lewat WhatsApp dulu, ya.'),$h('a',{href:${J(WA)}},'Chat admin'))):this.props.children;}}
/* statistik: rute yang jadwalnya dibuka dan game yang dimainkan, tanpa data pemesan */
class Tercatat extends Component{componentDidUpdate(p,l){super.componentDidUpdate();const s=this.state;if(l.layar!==s.layar){if(s.layar==='jadwal'&&l.layar==='beranda')catat('cari',{r:s.dari+'-'+s.ke});else if(/^game-/.test(s.layar))catat('game',{r:s.layar.slice(5)});}}}
const q=new URLSearchParams(location.search);
createRoot(document.getElementById('aplikasi')).render($h(Penjaga,null,$h(Tercatat,{asal:q.get('asal')||undefined,tujuan:q.get('tujuan')||undefined,tgl:q.get('tgl')||undefined,main:q.get('main')||undefined})));`;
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
const modulWeb = `import React from 'react';import { createRoot } from 'react-dom/client';import { pasangJejak } from './statistik/jejak.js';
pasangJejak('web','',${TUAN});
const $h=React.createElement,$F=React.Fragment,$t=(x)=>x==null?'':x,$S=[${web.tetap}];
const tampil=($v)=>$h($F,null,${web.isi});
class DCLogic extends React.Component{renderVals(){return {};}render(){return tampil(this.renderVals());}}
${pasangSuara(web.kelas)}
class Penjaga extends React.Component{constructor(p){super(p);this.state={rusak:false};}static getDerivedStateFromError(){return {rusak:true};}componentDidCatch(e){console.error(e);}
render(){return this.state.rusak?$h('div',{className:'tunggu'},$h('p',null,'Halamannya sedang gangguan. Kamu tetap bisa pesan.'),$h('a',{href:'pesan/'},'Pesan kursi')):this.props.children;}}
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

let jumlah = 0, besar = 0; const jalan = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => { const p = path.join(d, f.name); if (f.isDirectory()) jalan(p); else { jumlah++; besar += fs.statSync(p).size; } }); jalan(AKAR);
console.log(`situs/ jadi: ${jumlah} berkas, ${(besar / 1048576).toFixed(2)} MB; skrip pesan ${(js.length / 1024).toFixed(0)} KB, website ${(jsWeb.length / 1024).toFixed(0)} KB${alamat ? '; alamat ' + alamat : ''}`);
