/* node situs.mjs [https://alamat-situs]
   Merakit folder situs/ yang siap diunggah: templat <x-dc> diterjemahkan ke React, lalu dibungkus jadi satu skrip.
   Alamat situs hanya dipakai untuk gambar pratinjau saat tautannya dibagikan. */
import { parse, defaultTreeAdapter as T } from 'parse5';
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const D = import.meta.dirname, KE = path.join(D, 'situs'), alamat = (process.argv[2] || '').replace(/\/+$/, '');
const sidik = (b) => createHash('sha256').update(b).digest('hex').slice(0, 8);
const tulis = (n, b) => { const p = path.join(KE, n); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); };
const salin = (dari, n) => { const b = fs.readFileSync(path.join(D, dari)), k = n.replace(/(\.\w+)$/, '.' + sidik(b) + '$1'); tulis(k, b); return k; };

fs.rmSync(KE, { recursive: true, force: true });

/* satuan layar: tinggi mengikuti bilah alamat HP (dvh), lebar mengikuti kolom aplikasi (maksimum 440 px) */
const satuan = (t) => t.replace(/(\d*\.?\d+)cqw\b/g, 'calc($1 * var(--l))').replace(/(\d*\.?\d+)vh\b/g, 'calc($1 * var(--v))');
const gambar = {};
const token = (t) => t.replace(/@@([\w-]+)@@/g, (_, n) => (gambar[n] ||= salin(`ui/aset/${n}.webp`, `aset/${n}.webp`)));

const mentah = fs.readFileSync(path.join(D, 'ui/sumber/Main.dc.html'), 'utf8').replace(/calc\(([\d.]+) \* var\(--v, 1vh\)\)/g, '$1vh').replace('<div style="height: 100vh; min-height: 480px;', '<div style="height: var(--layar); min-height: 480px;');
const pohon = parse(token(satuan(mentah)));
const cari = (n, f) => { if (f(n)) return n; for (const a of n.childNodes || []) { const h = cari(a, f); if (h) return h; } return null; };
const attr = (n, k) => (n.attrs.find((a) => a.name === k) || {}).value;
const xdc = cari(pohon, (n) => n.tagName === 'x-dc'), helmet = cari(xdc, (n) => n.tagName === 'helmet');
const gayaAsal = cari(helmet, (n) => n.tagName === 'style').childNodes[0].value;
/* "situs" dijadikan nilai tetap, jadi isian contoh milik prototipe tersapu habis oleh esbuild */
const kelas = cari(pohon, (n) => n.tagName === 'script' && n.attrs.some((a) => a.name === 'data-dc-script')).childNodes[0].value
  .replace('situs = this.situs = !!p.situs, ', '').replace('situs = this.situs, ', '').replace(/\bthis\.situs\b/g, 'situs');
if (/\bsitus\s*=[^=]/.test(kelas)) throw new Error('penanda situs berubah, sesuaikan penggantinya');

/* ---- templat menjadi pemanggilan React; aturannya sama dengan ui/lokal/support.js ---- */
const EV = Object.fromEntries('onClick onChange onInput onPointerDown onPointerMove onPointerUp onPointerCancel onKeyDown onSubmit onScroll onFocus onBlur onLoad onAnimationEnd onTransitionEnd'.split(' ').map((k) => [k.toLowerCase(), k]));
const AT = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', maxlength: 'maxLength', inputmode: 'inputMode', autocomplete: 'autoComplete', readonly: 'readOnly', crossorigin: 'crossOrigin', enterkeyhint: 'enterKeyHint' };
const KOSONG = new Set(['input', 'img', 'br', 'hr', 'line', 'path', 'circle', 'rect']), J = JSON.stringify, tetap = [], tetapKe = {};
const unta = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const jalur = (p, lok) => { p = p.trim(); if (/^(true|false|-?[\d.]+)$/.test(p)) return p; if (!/^[\w$]+(\.[\w$]+)*$/.test(p)) throw new Error('lubang bukan nama: ' + p); const [a, ...r] = p.split('.'); return (lok.includes(a) ? a : '$v.' + a) + r.map((q) => '?.' + q).join(''); };
const nilai = (t, lok) => { const m = t.match(/^\s*\{\{([^}]*)\}\}\s*$/); if (m) return jalur(m[1], lok); if (!t.includes('{{')) return J(t); return '(""+' + t.split(/(\{\{[^}]*\}\})/).filter(Boolean).map((q) => (q.startsWith('{{') ? `$t(${jalur(q.slice(2, -2), lok)})` : J(q))).join('+') + ')'; };
const gaya = (t, lok) => {
  const o = []; t.split(/;(?![^(]*\))/).forEach((d) => { const i = d.indexOf(':'); if (i < 0) return; let k = d.slice(0, i).trim(); const v = d.slice(i + 1).trim(); if (!k || !v) return; if (!k.startsWith('--')) k = unta(k.replace(/^-(webkit|moz|ms)-/, (_, a) => a[0].toUpperCase() + a.slice(1) + '-')); o.push([k, v]); });
  const isi = '{' + o.map(([k, v]) => J(k) + ':' + (/^\s*\{\{[^}]*\}\}\s*$/.test(v) ? `""+$t(${nilai(v, lok)})` : nilai(v, lok))).join(',') + '}';
  if (t.includes('{{')) return isi; if (tetapKe[isi] === undefined) tetapKe[isi] = tetap.push(isi) - 1; return `$S[${tetapKe[isi]}]`;
};
const susun = (n, lok) => {
  if (T.isTextNode(n)) { const t = n.value; if (!t.trim() && /\n/.test(t)) return null; const r = t.replace(/\s+/g, ' '); return nilai(t.includes('{{') && t.trim() === t ? t : r, lok); }
  if (!T.isElementNode(n)) return null;
  const tag = n.tagName, anak = (l) => n.childNodes.map((a) => susun(a, l)).filter((a) => a !== null);
  if (tag === 'sc-if') { const A = anak(lok); return `(${nilai(attr(n, 'value'), lok)}?${A.length === 1 ? A[0] : `$h($F,null,${A.join(',')})`}:null)`; }
  if (tag === 'sc-for') { const as = attr(n, 'as'); return `${nilai(attr(n, 'list'), lok)}.map((${as},$i)=>$h($F,{key:$i},${anak([...lok, as]).join(',')}))`; }
  const p = n.attrs.map(({ name, value }) => { if (name === 'style') return 'style:' + gaya(value, lok); if (/^on/.test(name) && !EV[name]) throw new Error('kejadian tak dikenal: ' + name); let k = EV[name] || AT[name] || name; if (k.includes('-') && !/^(aria|data)-/.test(k)) k = unta(k); return J(k) + ':' + (value === '' && ['disabled', 'checked'].includes(k) ? 'true' : nilai(value, lok)); });
  return `$h(${[J(tag), p.length ? `{${p.join(',')}}` : 'null', ...(KOSONG.has(tag) ? [] : anak(lok))].join(',')})`;
};
const isi = xdc.childNodes.filter((n) => n !== helmet).map((n) => susun(n, [])).filter((n) => n !== null).join(',');

const WA = 'https://wa.me/6281255947557';
const modul = `import React from 'react';import { createRoot } from 'react-dom/client';
const $h=React.createElement,$F=React.Fragment,$t=(x)=>x==null?'':x,$S=[${tetap.join(',')}];
const tampil=($v)=>$h($F,null,${isi});
class DCLogic extends React.Component{renderVals(){return {};}render(){return tampil(this.renderVals());}}
${kelas}
/* kalau ada gangguan, pemesan tetap bisa menghubungi admin */
class Penjaga extends React.Component{constructor(p){super(p);this.state={rusak:false};}static getDerivedStateFromError(){return {rusak:true};}componentDidCatch(e){console.error(e);try{sessionStorage.clear();}catch(x){}}
render(){return this.state.rusak?$h('div',{className:'tunggu'},$h('div',{className:'merek'},'PASER',$h('span',null,'EXPRESS')),$h('div',{className:'ganti'},$h('p',null,'Halamannya sedang gangguan. Pesan lewat WhatsApp dulu, ya.'),$h('a',{href:${J(WA)}},'Chat admin'))):this.props.children;}}
const q=new URLSearchParams(location.search);
createRoot(document.getElementById('aplikasi')).render($h(Penjaga,null,$h(Component,{asal:q.get('asal')||undefined,tujuan:q.get('tujuan')||undefined})));`;
const hasil = await esbuild.build({ stdin: { contents: modul, resolveDir: D, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], supported: { destructuring: true }, define: { 'process.env.NODE_ENV': '"production"', situs: 'true' }, legalComments: 'eof', charset: 'utf8', logLevel: 'warning' });
const js = hasil.outputFiles[0].contents, skrip = `app.${sidik(js)}.js`;
tulis(skrip, js);
const bocor = Buffer.from(js).toString().match(/Jl\. Contoh|Alvar|Citra|0812 0000|@@[\w-]+@@|\{\{/g);
if (bocor) throw new Error('isian contoh ikut ke situs: ' + [...new Set(bocor)].join(', '));

/* ---- huruf, ikon, halaman ---- */
const huruf = Object.fromEntries([600, 700, 800, 900].map((w) => [w, salin(`studio/huruf/montserrat-latin-${w}-normal.woff2`, `huruf/montserrat-${w}.woff2`)]));
const JUDUL = 'Paser Express: pesan travel Grogot, Balikpapan, Samarinda', KET = 'Pilih jam, kursi, dan titik jemput. Travel antar jemput Tanah Grogot, Balikpapan, Samarinda, Penajam, Batu Kajang, dan Banjarmasin. Simple, on time, professional.';
for (const f of fs.readdirSync(path.join(D, 'ui/ikon'))) tulis(f === 'bagikan.jpg' ? f : 'ikon/' + f, fs.readFileSync(path.join(D, 'ui/ikon', f)));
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
const bagikan = (alamat ? alamat + '/' : '') + 'bagikan.jpg';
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
<meta property="og:url" content="${alamat}/">
<link rel="canonical" href="${alamat}/">` : ''}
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
tulis('404.html', `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Halaman tidak ada</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:14px;padding:20px;box-sizing:border-box;background:#1E6FE0;color:#fff;font:700 18px system-ui,sans-serif;text-align:center}a{padding:15px 26px;border-radius:20px;background:#fff;color:#0B2A5B;font-weight:800;text-decoration:none}</style></head><body><p>Halaman ini tidak ada.</p><a href="/">Buka halaman pesan</a></body></html>\n`);
tulis('robots.txt', 'User-agent: *\nAllow: /\n');
tulis('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: geolocation=(self), camera=(), microphone=()\n/aset/*\n  Cache-Control: public, max-age=31536000, immutable\n/huruf/*\n  Cache-Control: public, max-age=31536000, immutable\n/${skrip}\n  Cache-Control: public, max-age=31536000, immutable\n`);

let jumlah = 0, besar = 0; const jalan = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => { const p = path.join(d, f.name); if (f.isDirectory()) jalan(p); else { jumlah++; besar += fs.statSync(p).size; } }); jalan(KE);
console.log(`situs/ jadi: ${jumlah} berkas, ${(besar / 1048576).toFixed(2)} MB; skrip ${(js.length / 1024).toFixed(0)} KB${alamat ? '; alamat ' + alamat : ''}`);
