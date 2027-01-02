/* semua kursi kosong harus bisa diketuk di tengahnya, di semua tinggi layar */
const {buka}=require('./uji.js');
(async()=>{const t=await buka({q:'?layar=kursi',w:390,h:844,s:1}),p=t.pg;await p.waitForTimeout(1500);
 for(const [w,h] of [[320,568],[360,500],[360,560],[375,553],[412,532],[360,640],[390,664],[412,752],[390,844],[430,932],[440,1000]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350);
  const r=await p.evaluate(()=>[...document.querySelectorAll('button[aria-label^="Kursi"]')].map(b=>{const q=b.getBoundingClientRect(),x=q.x+q.width/2,y=q.y+q.height/2,e=document.elementFromPoint(x,y);return{n:b.getAttribute('aria-label').slice(6,8),ok:!!e&&(e===b||b.contains(e)),w:Math.round(Math.min(q.width,q.height)),atas:Math.round(q.top)};}));
  const s=r.filter(q=>!q.ok);console.log(`${w}x${h}`.padEnd(9),s.length?'TERTUTUP '+JSON.stringify(s):'semua kursi terjangkau','ukuran terkecil',Math.min(...r.map(q=>q.w)));}
 console.log(JSON.stringify(t.er.filter(e=>!/attribute/.test(e))));await t.tutup();})();
