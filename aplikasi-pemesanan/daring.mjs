/* node daring.mjs
   Merakit daring/: website, pemesanan, dan finance dalam satu halaman dengan catatan tersimpan online (penyimpanan halaman Claude).
   Hanya untuk pemilik; situs publik tetap dirakit terpisah oleh situs.mjs dan tidak memuat Finance. */
import { terjemah } from './terjemah.mjs';
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const D = import.meta.dirname, KE = path.join(D, 'daring');
const sidik = (b) => createHash('sha256').update(b).digest('hex').slice(0, 8);
const tulis = (n, b) => { const p = path.join(KE, n); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); };
fs.rmSync(KE, { recursive: true, force: true });
const gambar = {}, token = (t) => t.replace(/@@([\w-]+)@@/g, (_, n) => { if (!gambar[n]) { const b = fs.readFileSync(path.join(D, `ui/aset/${n}.webp`)); tulis(gambar[n] = `aset/${n}.${sidik(b)}.webp`, b); } return gambar[n]; });

const suara = fs.readFileSync(path.join(D, 'ui/sumber/suara.js'), 'utf8').split('const SUARA = ')[1].trim().replace(/;$/, ''), game = fs.readFileSync(path.join(D, 'ui/sumber/game.js'), 'utf8').split('const GAME = ')[1].trim().replace(/;$/, ''), pasangSuara = (t) => t.replace('/*@SUARA@*/null', () => suara).replace('/*@GAME@*/null', () => game);
const css = [], bagian = ['Main', 'Website', 'Keuangan', 'Satu'].map((nama) => {
  const { gaya, kelas, isi, tetap } = terjemah(token(fs.readFileSync(path.join(D, `ui/sumber/${nama}.dc.html`), 'utf8')).replaceAll('"Main.dc.html"', '"#pesan"').replace('Data ini hanya tersimpan di perangkatmu dan dikirim ke admin lewat WhatsApp.', 'Nama, rute, dan totalnya masuk ke Finance. Nomor WhatsApp dan alamat tidak ikut.'));
  css.push(gaya.trim());
  return `const ${nama}=(()=>{const $S=[${tetap}];const tampil=($v)=>$h($F,null,${isi});class DCLogic extends React.Component{renderVals(){return {};}render(){return tampil(this.renderVals());}}
${pasangSuara(kelas)}
return Component;})();`;
});
const modul = `import React from 'react';import { createRoot } from 'react-dom/client';
const $h=React.createElement,$F=React.Fragment,$t=(x)=>x==null?'':x;window.PASER_DARING=true;
${bagian.join('\n')}
class Penjaga extends React.Component{constructor(p){super(p);this.state={rusak:false};}static getDerivedStateFromError(){return {rusak:true};}componentDidCatch(e){console.error(e);}
render(){return this.state.rusak?$h('p',{className:'tunggu'},'Halamannya sedang gangguan. Muat ulang, catatanmu tetap aman.'):this.props.children;}}
let hub=null;const hot=window.claude&&window.claude.hot;
const mulai=(d)=>{d=d||{};window.PASER_PULIH=d.fin;createRoot(document.getElementById('aplikasi')).render($h(Penjaga,null,$h(Satu,{buka:d.buka||'website',ref:(e)=>{if(e)hub=e;}})));};
if(hot&&hot.snapshot)hot.snapshot(()=>({buka:hub&&hub.state.buka,fin:window.PASER_HIDUP&&window.PASER_HIDUP()}));
if(hot&&hot.ready)hot.ready(mulai);else mulai(hot&&hot.data);`;
const hasil = await esbuild.build({ stdin: { contents: modul, resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' });
tulis('app.js', hasil.outputFiles[0].contents);
const muka = [600, 700, 800, 900].map((w) => { const b = fs.readFileSync(path.join(D, `studio/huruf/montserrat-latin-${w}-normal.woff2`)); tulis(`huruf/montserrat-${w}.woff2`, b); return `@font-face{font-family:Montserrat;font-weight:${w};font-display:swap;src:url(huruf/montserrat-${w}.woff2) format("woff2")}`; });
tulis('index.html', `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Paser Express</title>
<meta name="claude:search" content="Aplikasi travel dalam satu halaman dengan tiga bagian: website profil, pemesanan kursi, dan finance. Pesanan yang selesai masuk ke daftar belum lunas. Pemasukan, pengeluaran, target, dan laporan tersimpan online. Tampilan biru dengan ilustrasi 3D kota dan mobil.">
<style>
${muka.join('\n')}
${css.join('\n')}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{overscroll-behavior:none}
.tunggu{margin:0;height:100vh;box-sizing:border-box;padding:40vh 24px 0;background:#0B2A5B;color:#fff;font:800 18px/1.4 Montserrat,system-ui,sans-serif;text-align:center}
</style>
</head>
<body>
<div id="aplikasi"><p class="tunggu">Membuka Paser Express…</p></div>
<script src="app.js"></script>
</body>
</html>
`);
let n = 0, besar = 0; for (const f of fs.readdirSync(KE, { recursive: true, withFileTypes: true })) if (f.isFile()) { n++; besar += fs.statSync(path.join(f.parentPath, f.name)).size; }
console.log(`daring/ jadi: ${n} berkas, ${(besar / 1048576).toFixed(2)} MB`);
