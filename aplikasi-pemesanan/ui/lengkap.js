/* playwright dengan halaman Paket dalam tampilan "semua terbuka", supaya tes alur lama tidak perlu membuka kartu satu per satu.
   Tampilan ringkas (bawaan) diuji di uji-ringkas.js */
const pw=require('playwright');
const luncur=async o=>{const b=await pw.chromium.launch(o),baru=b.newContext.bind(b);b.newContext=async(...a)=>{const cx=await baru(...a);await cx.addInitScript(()=>{try{localStorage.setItem('paser-paket-penuh','1');}catch(e){/* halaman kosong */}});return cx;};return b;};
module.exports={...pw,chromium:{launch:luncur}};
