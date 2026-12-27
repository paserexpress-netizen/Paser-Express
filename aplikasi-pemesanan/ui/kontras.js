/* kontras teks terhadap piksel nyata di bawahnya, tiap layar; juga mode gerak-dikurangi */
const {buka}=require('./uji.js');const {execFileSync}=require('child_process');const fs=require('fs');
const L=process.argv.slice(2);(async()=>{let n=0;const kerja=async()=>{while(n<L.length){const q=L[n++];const t=await buka({q:'?'+q,s:1}),p=t.pg;await p.waitForTimeout(1300);
 const T=await p.evaluate(()=>{const o=[];const w=document.createTreeWalker(document.querySelector('main'),4);while(w.nextNode()){const x=w.currentNode;if(!x.nodeValue.trim())continue;const e=x.parentElement,c=getComputedStyle(e);const r=document.createRange();r.selectNodeContents(x);const b=r.getBoundingClientRect();if(b.width<2||b.height<2||b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth)continue;const at=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);if(!at||!(e.contains(at)||at.contains(e)))continue;o.push({t:x.nodeValue.trim().slice(0,28),w:c.color,z:parseFloat(c.fontSize),b:+c.fontWeight,k:[b.left,b.top,b.width,b.height].map(Math.round)});}
  document.querySelectorAll('input').forEach(e=>{const b=e.getBoundingClientRect(),c=getComputedStyle(e);if(b.width&&b.bottom<innerHeight&&e.value)o.push({t:'input '+e.value.slice(0,20),w:c.color,z:parseFloat(c.fontSize),b:+c.fontWeight,k:[b.left,b.top,b.width,b.height].map(Math.round)});});return o;});
 await p.addStyleTag({content:'main *{color:transparent!important;-webkit-text-fill-color:transparent!important}'});await p.waitForTimeout(80);const f='potret/_k'+n+Math.random().toString(36).slice(2,6)+'.png';await p.screenshot({path:__dirname+'/'+f});await t.tutup();
 const h=execFileSync('python3',['-W','ignore','-c',`
import sys,json,re
from PIL import Image
T=json.loads(sys.stdin.read());im=Image.open(sys.argv[1]).convert('RGB')
f=lambda c:(lambda v:v/12.92 if v<=.03928 else ((v+.055)/1.055)**2.4)(c/255)
L=lambda c:.2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])
for t in T:
    c=[float(x) for x in re.findall(r'[\\d.]+',t['w'])][:3];x,y,w,h=t['k'];q=im.crop((x,y,x+w,y+h)).resize((min(w,40),min(h,12)),Image.NEAREST);P=sorted(q.getdata(),key=L);l=L(c);r=sorted((max(l,L(p))+.05)/(min(l,L(p))+.05) for p in P);v=r[int(len(r)*.08)]
    if v<(3 if t['z']>=24 or (t['z']>=18.6 and t['b']>=700) else 4.5): print('  RENDAH %.2f'%v,t['t'],t['z'])
`,f],{cwd:__dirname,input:JSON.stringify(T)}).toString();fs.unlinkSync(__dirname+'/'+f);console.log(q,T.length,'teks',h?'\n'+h.trimEnd():'aman');}};await Promise.all([kerja(),kerja(),kerja()]);})();
