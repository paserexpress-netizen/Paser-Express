/* Peta: wilayah (garis pantai asli, jalan perkiraan) dan kota (gambar 3D) */
const TITIK={grogot:[116190,1910],kuaro:[116110,1830],ikis:[116215,1590],babulu:[116430,1510],petung:[116640,1375],penajam:[116725,1300],chevron:[116768,1262],semayang:[116818,1272],balang:[116735,1105],karang:[116870,1165],balikpapan:[116868,1238],samboja:[116990,1010],samarinda:[117145,500]};
const NAMA={grogot:'Tanah Grogot',penajam:'Penajam',balikpapan:'Balikpapan',samarinda:'Samarinda',balang:'Jembatan Pulau Balang',chevron:'Pelabuhan Chevron',semayang:'Pelabuhan Semayang',ikis:'Long Ikis',kuaro:'Kuaro',babulu:'Babulu',petung:'Petung'};
const AWAL=['grogot','kuaro','ikis','babulu','petung','penajam'];
const RUTE={
  jembatan:{ke:'balikpapan',jam:'09.00',via:'Jembatan Pulau Balang',gambar:'via-jembatan',lewat:[...AWAL,'balang','karang','balikpapan'],tampil:['grogot','penajam','balang','balikpapan']},
  speed:{ke:'balikpapan',jam:'09.00',via:'Nyeberang naik speedboat',gambar:'via-speed',lewat:[...AWAL,'chevron','semayang','balikpapan'],tampil:['grogot','penajam','chevron','semayang','balikpapan']},
  samarinda:{ke:'samarinda',jam:'09.00',via:'Jembatan Pulau Balang',gambar:'via-jembatan',lewat:[...AWAL,'balang','karang','samboja','samarinda'],tampil:['grogot','penajam','balang','samarinda']}};
/* lengkung halus lewat titik (Catmull-Rom), lalu jarak kumulatif 0..1 */
function jalur(P,tajam){const L=[],tanda=[];P.forEach((b,i)=>{tanda.push(L.length);const c=P[i+1];if(!c){L.push(b);return;}const a=P[i-1]||b,d=P[i+2]||c;const n=tajam?1:12;for(let j=0;j<n;j++){const t=j/n,h=(k)=>.5*((2*b[k])+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);L.push(tajam?b:[h(0),h(1)]);}});
  const J=[0];for(let i=1;i<L.length;i++)J.push(J[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));const T=J[J.length-1];
  return{L,di:tanda.map(i=>J[i]/T),panjang:T,pada(p){const s=Math.min(1,Math.max(0,p))*T;let i=1;while(i<J.length-1&&J[i]<s)i++;const k=(s-J[i-1])/((J[i]-J[i-1])||1),a=L[i-1],b=L[i];return{x:a[0]+(b[0]-a[0])*k,y:a[1]+(b[1]-a[1])*k,arah:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+90};}};}
Object.values(RUTE).forEach(r=>{r.j=jalur(r.lewat.map(k=>TITIK[k]));r.p={};r.lewat.forEach((k,i)=>r.p[k]=r.j.di[i]);});
/* putaran jemput di gambar kota (1800 x 1350) */
const KOTA=jalur([[215,1090],[535,975],[1390,690],[1110,218],[260,512],[535,975]],1);
const HENTI=[.235,.36,.52,.665,.76,.9];
const dStr=L=>L.map((q,i)=>(i?'L':'M')+q[0].toFixed(0)+' '+q[1].toFixed(0)).join('');
const PULAU=(()=>{let s='M115000 -400';for(let i=0;i<PANTAI.length;i+=2)s+='L'+PANTAI[i]+' '+PANTAI[i+1];return s+'L115000 3200Z';})();
class Peta{
  constructor(el){this.el=el;el.innerHTML=`<svg preserveAspectRatio="xMidYMid slice"><path class="darat" d="${PULAU}"/><path class="tepi"/><path class="jalan"/><path class="lalu"/><path class="laut"/></svg><div class="kota"><img src="aset/peta.webp" alt=""></div><div class="tanda"></div>`;
    this.svg=el.querySelector('svg');this.kota=el.querySelector('.kota');this.tanda=el.querySelector('.tanda');this.v=null;this.ukur();this.ro=new ResizeObserver(()=>this.ukur());this.ro.observe(el);}
  ukur(){this.w=this.el.clientWidth||390;this.h=this.el.clientHeight||700;this.v=null;}
  /* o: {jenis:'wilayah'|'kota', rute, mobil:[{x,y,arah,gambar,label,redup}], ikuti, bawah, henti:[{x,y,label,aktif}]} */
  gambar(o){if(!o){this.el.hidden=true;return;}if(this.el.hidden){this.el.hidden=false;this.ukur();}const kota=o.jenis==='kota';this.svg.style.display=kota?'none':'';this.kota.hidden=!kota;
    const atas=o.atas||90,H=Math.max(120,this.h-o.bawah-atas),cx=this.w/2,cy=atas+H/2;let s,x,y;
    if(kota){const m=o.mobil[0];s=Math.max(.5,this.w/900);x=m.x;y=m.y;}
    else{const L=o.rute.j.L;let a=1e9,b=-1e9,c=1e9,d=-1e9;L.forEach(q=>{a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1]);});
      if(o.ikuti){const m=o.mobil[0];s=o.dekat?this.w/190:this.w/520;x=m.x;y=m.y;}else{s=Math.min((this.w-150)/(b-a),(H-50)/(d-c));x=(a+b)/2+42/s;y=(c+d)/2;}}
    const kunci=o.jenis;if(!this.v||this.kunci!==kunci||SEDERHANA)this.v={s,x,y};else{const k=.09;this.v.s+=(s-this.v.s)*k;this.v.x+=(x-this.v.x)*k;this.v.y+=(y-this.v.y)*k;}this.kunci=kunci;const v=this.v;
    if(kota){v.x=Math.min(1800-cx/v.s,Math.max(cx/v.s,v.x));v.y=Math.min(1350-(this.h-cy)/v.s,Math.max(cy/v.s,v.y));if(1350*v.s<this.h)v.y=cy/v.s;this.kota.style.transform=`translate(${cx-v.x*v.s}px,${cy-v.y*v.s}px) scale(${v.s})`;}
    else{this.svg.setAttribute('viewBox',`${v.x-cx/v.s} ${v.y-cy/v.s} ${this.w/v.s} ${this.h/v.s}`);
      const id=o.rute.via+o.rute.ke;if(this.id!==id){this.id=id;const r=o.rute,L=r.j.L,q=this.svg.querySelectorAll('path');if(r.p.chevron){const i=r.lewat.indexOf('chevron')*12;q[1].setAttribute('d',dStr(L.slice(0,i+1))+dStr(L.slice(i+12)));q[4].setAttribute('d',dStr(L.slice(i,i+13)));}else{q[1].setAttribute('d',dStr(L));q[4].setAttribute('d','');}q[2].setAttribute('d',q[1].getAttribute('d'));}}
    const T=[];
    if(!kota)o.rute.tampil.forEach((k,i)=>{const q=TITIK[k],kiri=['chevron','balang'].includes(k)||(k==='penajam'&&!o.ikuti);if(o.dekat&&k==='penajam')return;if(o.rute.p.chevron&&!o.ikuti&&(k==='chevron'||k==='semayang'))return;if(!o.ikuti&&k==='balang'&&this.w<300)return;T.push(['n'+k,q[0],q[1],`<b class="nama ${kiri?'kiri':''} ${i===0||i===o.rute.tampil.length-1?'ujung':''}">${NAMA[k]}</b>`,'']);});
    (o.henti||[]).forEach((h,i)=>T.push(['h'+i,h.x,h.y,`<b class="henti ${h.kelas||''}">${h.label}</b>`,'']));
    o.mobil.forEach((m,i)=>T.push(['m'+i,m.x,m.y,`<span class="mobil ${m.redup?'redup':''}"><u></u><img src="aset/${m.gambar||'atas'}.webp" alt="" style="transform:rotate(${m.arah.toFixed(0)}deg)">${m.label?`<b>${m.label}</b>`:''}</span>`,'']));
    const ada=new Map([...this.tanda.children].map(e=>[e.dataset.k,e]));T.forEach(([k,X,Y,h])=>{let e=ada.get(k);if(!e){e=document.createElement('div');e.dataset.k=k;this.tanda.append(e);}ada.delete(k);if(e._h!==h){const im=e.querySelector('.mobil img'),r=h.match(/rotate\([^)]*\)/);if(im&&e._h&&e._h.replace(/rotate\([^)]*\)/,'')===h.replace(/rotate\([^)]*\)/,''))im.style.transform=r[0];else e.innerHTML=h;e._h=h;}e.style.transform=`translate(${cx+(X-v.x)*v.s}px,${cy+(Y-v.y)*v.s}px)`;});ada.forEach(e=>e.remove());}
}
