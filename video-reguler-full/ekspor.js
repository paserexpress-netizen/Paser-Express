const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,url,out,fps,t0,t1]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto(url);await p.waitForFunction(()=>window.MF&&window.MF.ready,null,{timeout:60000});
fs.mkdirSync(out,{recursive:true});const n0=Math.round(t0*fps),n1=Math.round(t1*fps);
for(let i=n0;i<n1;i++){const d=await p.evaluate(async t=>{await MF.seek(t);return document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1];},i/fps);
fs.writeFileSync(`${out}/f${String(i).padStart(5,'0')}.png`,Buffer.from(d,'base64'));}
await b.close();})();
