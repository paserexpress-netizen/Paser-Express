/* == alat kecil + renderer akumulasi: puluhan arah cahaya dirata-rata, latar transparan == */
window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));addEventListener('unhandledrejection',e=>__errs.push('P: '+String(e.reason&&e.reason.stack||e.reason)));
const q=new URLSearchParams(location.search),W=+q.get('w')||700,H=+q.get('h')||700,NS=+q.get('n')||6,NAMA=q.get('a');
const $=(s,r=document)=>r.querySelector(s);
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),seg=(t,a,b)=>clamp((t-a)/(b-a));
const E={out:k=>1-Math.pow(1-k,3),in:k=>k*k*k,s:k=>k*k*(3-2*k),back:k=>{const c=1.7;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2);}};
const hash=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s);};
const SCENE={};window.KATA=[];
