const {buka}=require('./uji.js');
const satu=async(q,lab,nama)=>{const t=await buka({q,w:390,h:844,s:2}),p=t.pg;await p.waitForTimeout(1500);await p.getByLabel(lab).first().tap?.().catch(()=>{});await p.getByLabel(lab).first().click();await p.waitForTimeout(300);await t.foto(nama);console.log(nama,JSON.stringify(t.er.filter(e=>!/attribute/.test(e))));await t.tutup();};
Promise.all([satu('?layar=jemput','Patokan','f1'),satu('?layar=data',/Nama untuk kursi/,'f2'),satu('?layar=data',/Nomor WhatsApp/,'f3')]).catch(e=>{console.log('GAGAL',String(e).slice(0,300));process.exit(1);});
