/* node ikon.js : ikon aplikasi dan gambar pratinjau tautan (bagikan.jpg) dari aset yang sama */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const A=n=>'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'aset',n+'.webp')).toString('base64');
const F=w=>`@font-face{font-family:M;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname,`../studio/huruf/montserrat-latin-${w}-normal.woff2`)).toString('base64')})}`;
const dasar=`<style>${[700,800,900].map(F).join('')}*{box-sizing:border-box;margin:0}body{font-family:M;color:#fff;overflow:hidden}</style>`;
/* ikon: mobil di atas jalan, latar biru merek; "aman" = isi di dalam lingkaran 80% untuk ikon Android */
const ikon=(s,aman)=>`${dasar}<body style="width:${s}px;height:${s}px;background:#1E6FE0;position:relative">
<div style="position:absolute;left:0;right:0;bottom:0;height:${s*(aman?.33:.27)}px;background:#0B2A5B"></div>
<div style="position:absolute;left:0;right:0;bottom:${s*(aman?.115:.075)}px;height:${s*.035}px;background:repeating-linear-gradient(90deg,#FFC53D 0 ${s*.13}px,transparent ${s*.13}px ${s*.22}px);background-position:${s*.045}px 0"></div>
<img src="${A('serong')}" style="position:absolute;left:50%;top:${aman?48:50}%;width:${s*(aman?.7:.9)}px;transform:translate(-50%,-50%)"></body>`;
const bagikan=`${dasar}<body style="width:1200px;height:630px;background:#1E6FE0;position:relative">
<div style="position:absolute;left:0;right:0;bottom:0;height:92px;background:#0B2A5B"></div>
<div style="position:absolute;left:0;right:0;bottom:41px;height:9px;background:repeating-linear-gradient(90deg,#FFC53D 0 62px,transparent 62px 108px)"></div>
<div style="position:absolute;left:64px;top:58px;line-height:1"><div style="font-size:42px;font-weight:900;letter-spacing:-.01em">PASER</div><div style="margin-top:6px;font-size:20px;font-weight:800;letter-spacing:.345em">EXPRESS</div></div>
<h1 style="position:absolute;left:62px;top:170px;font-size:92px;line-height:.98;font-weight:900;letter-spacing:-.045em">Pilih kursi,<br>dijemput<br>di rumah.</h1>
<img src="${A('berangkat')}" style="position:absolute;right:26px;bottom:30px;width:620px"></body>`;
(async()=>{const b=await chromium.launch(),K=path.join(__dirname,'ikon');fs.mkdirSync(K,{recursive:true});
 const f=async(n,h,w,t,o)=>{const p=await b.newPage({viewport:{width:w,height:t}});await p.setContent(h);await p.evaluate(()=>document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.decode()))));await p.screenshot({path:path.join(K,n),...o});await p.close();};
 await f('ikon-512.png',ikon(512),512,512);await f('ikon-192.png',ikon(192),192,192);await f('apple-touch-icon.png',ikon(180),180,180);await f('favicon-48.png',ikon(48),48,48);await f('ikon-maskable-512.png',ikon(512,true),512,512);await f('bagikan.jpg',bagikan,1200,630,{type:'jpeg',quality:86});
 await b.close();for(const n of fs.readdirSync(K))console.log(n,fs.statSync(path.join(K,n)).size);})();
