/* jarak tombol utama Beranda ke bilah menu, di banyak tinggi layar */
const {buka}=require('./uji.js');
(async()=>{const t=await buka({w:390,h:844,s:1}),p=t.pg;await p.waitForTimeout(1200);
 for(const [w,h] of [[320,568],[360,560],[360,600],[360,640],[375,667],[390,664],[390,700],[412,720],[412,752],[390,760],[393,786],[390,800],[390,844],[412,860],[430,932],[440,550],[440,620],[440,1000]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(260);
  const r=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>/Lihat \d|Cek/.test(e.textContent)),nav=document.querySelector('nav')||[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Pesan').parentElement;const s=b.closest('.gulir')||b.parentElement;const B=b.getBoundingClientRect(),N=nav.getBoundingClientRect(),m=document.querySelector('main'),k=getComputedStyle(m);
   const mini=[...document.querySelectorAll('img[src*="kota-"]')].map(e=>e.getBoundingClientRect()).find(q=>q.width>100);return{jarak:Math.round(N.top-B.bottom),gulir:s.scrollHeight-s.clientHeight,tombol:Math.round(B.height),panel:s.className+' '+Math.round(s.getBoundingClientRect().top)+'-'+Math.round(s.getBoundingClientRect().bottom),mini:mini?Math.round(mini.width):0};});
  console.log(`${w}x${h}`.padEnd(9),JSON.stringify(r));}
 await t.tutup();})();
