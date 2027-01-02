/* node pratinjau.js : memotret sembilan layar utama lalu menyusunnya jadi ../pratinjau.jpg */
const {buka}=require('./uji.js'),{chromium}=require('playwright'),fs=require('fs'),path=require('path');
const L=[['Pilih tujuan','beranda'],['Pilih jam','jadwal'],['Pilih kursi','kursi'],['Titik jemput','jemput'],['Data penumpang','data'],['Cek dan bayar','bayar'],['Pesanan masuk','berhasil'],['Tiket dan promo','tiket'],['Pantau perjalanan','perjalanan']];
(async()=>{const foto=[];let n=0;const kerja=async()=>{while(n<L.length){const i=n++,t=await buka({q:'?layar='+L[i][1],w:390,h:844,s:2});await t.pg.waitForTimeout(1900);foto[i]=(await t.pg.screenshot({type:'png'})).toString('base64');await t.tutup();}};
 await Promise.all([kerja(),kerja(),kerja()]);
 const huruf=fs.readFileSync(path.join(__dirname,'../studio/huruf/montserrat-latin-800-normal.woff2')).toString('base64');
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1332,height:1000},deviceScaleFactor:1.5});
 await p.setContent(`<style>@font-face{font-family:M;font-weight:800;src:url(data:font/woff2;base64,${huruf})}body{margin:0;background:#DCE6F7;font:800 24px M;color:#0B2A5B}main{display:grid;grid-template-columns:repeat(3,390px);gap:48px 36px;padding:44px 45px 54px}p{margin:0 0 14px;text-align:center}img{display:block;width:390px;height:844px;border-radius:34px;box-shadow:0 10px 30px rgba(11,42,91,.18)}</style><main>${L.map((l,i)=>`<div><p>${l[0]}</p><img src="data:image/png;base64,${foto[i]}"></div>`).join('')}</main>`);
 await p.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(g=>g.decode())]));
 await p.screenshot({path:path.join(__dirname,'../pratinjau.jpg'),fullPage:true,type:'jpeg',quality:84});await b.close();console.log('selesai',Math.round(fs.statSync(path.join(__dirname,'../pratinjau.jpg')).size/1024)+' KB');})();
