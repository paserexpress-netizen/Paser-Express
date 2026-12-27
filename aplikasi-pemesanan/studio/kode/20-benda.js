/* == 2. BENDA ======================================================================== */
const B={putih:bhn('#EDF1F8',{roughness:.3,envMapIntensity:.5}),hitam:bhn('#161D30',{roughness:.55}),karet:bhn('#20263A',{roughness:.85,envMapIntensity:.2}),krom:bhn('#DDE5F2',{roughness:.18,metalness:.85,envMapIntensity:1}),
  navy:bhn(NAVY,{roughness:.35}),biru:bhn(BIRU,{roughness:.32}),emas:bhn('#FFC633',{roughness:.2,metalness:.42,envMapIntensity:1.05,emissive:C('#FFA200'),emissiveIntensity:.14}),krem:bhn('#F2E4C8',{roughness:.7}),kulit:bhn('#F1C39A',{roughness:.6}),kulit2:bhn('#D99E72',{roughness:.6}),
  pipi:bhn('#FF8F86',{roughness:.7}),mata:bhn('#1A1A26',{roughness:.12,envMapIntensity:.9}),kayu:bhn('#A8703F',{roughness:.75}),kayu2:bhn('#7C4E2B',{roughness:.8}),merah:bhn('#E5484D',{roughness:.35}),hijau:bhn('#1FA67A',{roughness:.35})};

/* --- BINTANG kecil (emas, seperti balon foil) & tokoh Bintang yang bicara --- */
const GBT=gembung(garisBintang(1,.58,70,.1),.44,7);
const bintangKecil=(par,s=.3)=>{const m=mesh(GBT,B.emas,par);m.scale.setScalar(s);return m;};
function tokohBintang(){const g=grup(),b=grup(g);b.add(mesh(gembung(garisBintang(1,.6,170,.13),.46,14),B.emas));const w=grup(b,0,0,0);
  const mt=[-1,1].map(s=>{const e=grup(w,s*.215,.13,.452);mesh(bola(1,20,14),B.mata,e,0,0,0,{s:[.092,.135,.05],tb:1});mesh(bola(1,10,8),nyala('#FFFFFF',1),e,-.022,.05,.04,{s:[.032,.042,.02],tb:1,tt:1});mesh(bola(1,8,6),nyala('#FFFFFF',.9),e,.03,-.045,.042,{s:[.016,.02,.012],tb:1,tt:1});return e;});
  [-1,1].forEach(s=>mesh(bola(1,16,10),B.pipi,w,s*.385,-.045,.4,{s:[.085,.058,.03],tb:1,rot:[0,s*.35,0]}));
  const alis=[-1,1].map(s=>{const m=mesh(rbox(.17,.036,.03,.016),B.kayu2,w,s*.215,.36,.43,{tb:1});return m;});
  const mu=grup(w,0,-.1,.468),bk=bentuk(s=>{s.moveTo(-.17,.02);s.quadraticCurveTo(0,.055,.17,.02);s.bezierCurveTo(.17,-.17,.08,-.24,0,-.24);s.bezierCurveTo(-.08,-.24,-.17,-.17,-.17,.02);});
  const mb=mesh(new THREE.ShapeGeometry(bk,14),lmb('#7A1A2A'),mu,0,0,.012,{tb:1,tt:1}),ld=bentuk(s=>{s.moveTo(-.11,-.15);s.bezierCurveTo(-.06,-.09,.06,-.09,.11,-.15);s.bezierCurveTo(.07,-.23,-.07,-.23,-.11,-.15);});
  mesh(new THREE.ShapeGeometry(ld,10),lmb('#FF7F86'),mb,0,0,.008,{tb:1,tt:1});
  const sn=mesh(new THREE.TorusGeometry(.13,.018,8,22,PI),B.kayu2,mu,0,.05,.005,{rot:[0,0,PI],tb:1});
  const tg=[-1,1].map(s=>{const h=grup(g,s*1.12,-.12,.32);mesh(bola(1,16,12),B.putih,h,0,0,0,{s:[.17,.19,.14]});mesh(bola(1,10,8),B.putih,h,-s*.13,.1,.03,{s:[.065,.1,.065],rot:[0,0,s*.6]});return h;});
  g.aura=kilau(b,'#FFC24A',4.6,0,0,-.5,.34);
  g.atur=(t,o={})=>{const a=o.ucap||0,kd=clamp((Math.abs(((t+.7)%3.1)-.1)-.0)/.09),bl=o.pejam!=null?Math.min(kd,1-o.pejam):kd;
    mt.forEach(e=>{e.scale.y=Math.max(.08,bl)*(o.kaget?1+.25*o.kaget:1);e.scale.x=o.kaget?1+.15*o.kaget:1;e.position.x=Math.sign(e.position.x)*.215+(o.lx||0)*.03;e.position.y=.13+(o.ly||0)*.03;});
    alis.forEach((m,i)=>{const s=i?1:-1;m.position.y=.36+a*.02+(o.kaget||0)*.05;m.rotation.z=-s*(.12+(o.cemas||0)*-.45);});
    mb.scale.set(.82+.25*a,Math.max(.02,a),1);mb.visible=a>.06;sn.visible=a<=.06;
    b.scale.set(1-a*.018,1+a*.035,1);b.rotation.z=Math.sin(t*2.1)*.05+(o.miring||0);b.rotation.y=Math.sin(t*1.3)*.1+(o.yaw||0);b.position.y=Math.sin(t*2.6)*.045;
    const T=o.tangan||[[-1.12,-.12],[1.12,-.12]];tg.forEach((h,i)=>{h.position.set(T[i][0],T[i][1]+Math.sin(t*3.2+i*2)*.05,T[i][2]!=null?T[i][2]:.32);h.rotation.z=T[i][3]||0;});};
  return g;}

/* --- ORANG (boneka kayu) --- */
function orang(o={}){const g=grup(),duduk=o.duduk,h=duduk?1:1.55,kb=bhn(o.baju||BIRU,{roughness:.65}),kl=o.gelap?B.kulit2:B.kulit;
  mesh(bubut([[0,0],[.2,0],[.235,.05],[.225,.24*h],[.17,.44*h],[.1,.54*h],[0,.57*h]],26),kb,g);
  if(o.garis)mesh(bubut([[.232,.09*h],[.24,.1*h],[.237,.15*h],[.228,.16*h]],26),bhn(o.garis),g,0,.02,0,{tb:1});
  const k=grup(g,0,.72*(duduk?1:1.43),0),mk1=grup(k);mesh(bola(.21,36,26),kl,k,0,0,0);
  const mt=[-1,1].map(s=>{const e=grup(mk1,s*.075,.025,.192);mesh(bola(1,12,10),B.mata,e,0,0,0,{s:[.024,.033,.016],tb:1});mesh(bola(.008,6,5),nyala('#fff'),e,-.007,.012,.014,{tb:1,tt:1});mesh(bola(1,10,6),B.pipi,mk1,s*.122,-.045,.158,{s:[.03,.02,.012],rot:[0,s*.6,0],tb:1});return e;});
  mesh(new THREE.TorusGeometry(.055,.0085,6,16,PI),B.kayu2,mk1,0,-.05,.196,{rot:[.18,0,PI],tb:1});
  if(o.hijab){const hj=bhn(o.hijab,{roughness:.75,side:THREE.DoubleSide});mesh(bola(.262),hj,k,0,.012,-.095);mesh(new THREE.TorusGeometry(.19,.021,10,40),hj,k,0,.004,.082,{tb:1});mesh(bubut([[.12,.02],[.215,-.08],[.262,-.2],[.285,-.32],[.25,-.33],[0,-.3]],26),hj,k,0,-.03,-.01,{s:[1,1,.94]});mesh(bola(1,12,8),B.emas,k,.13,-.2,.2,{s:[.026,.026,.02],tb:1});}
  else{const r=bhn(o.rambut||'#26222E',{roughness:.72,envMapIntensity:.3});const rb=(r2,y,z)=>{const d=Math.hypot(y,z),a=(d*d+.0441-r2*r2)/(2*d);mesh(bola(r2,40,28),r,k,0,y,z);mesh(new THREE.TorusGeometry(Math.sqrt(.0441-a*a),.0135,10,48),r,k,0,y/d*a,z/d*a,{rot:[Math.atan2(y,-z),0,0],tb:1});};o.topi?rb(.222,.045,-.06):rb(.238,.075,-.078);if(!o.topi)[[-.142,.118,.128,.07,.55],[-.066,.166,.142,.082,.3],[.03,.182,.142,.086,-.1],[.118,.142,.132,.076,-.5]].forEach(([x,y,z,q,w])=>mesh(bola(q,20,14),r,k,x,y,z,{s:[1.2,.66,.8],rot:[-.45,0,w],tb:1}));if(o.panjang){mesh(rbox(.42,.42,.2,.09),r,k,0,-.12,-.13);}
    if(o.topi){const tp=bhn(o.topi,{roughness:.55});const tg=grup(k,0,.062,-.035);tg.rotation.x=-.1;mesh(new THREE.SphereGeometry(.252,40,18,0,PI*2,0,PI*.5),tp,tg,0,0,0,{s:[1,.98,1.03]});mesh(new THREE.TorusGeometry(.251,.012,8,44),tp,tg,0,.004,0,{rot:[PI/2,0,0],s:[1,1.03,1],tb:1});mesh(bola(.022,10,8),tp,tg,0,.248,0,{tb:1});
      mesh(ekstrud(bentuk(q=>{q.moveTo(-.2,0);q.quadraticCurveTo(-.205,.17,0,.205);q.quadraticCurveTo(.205,.17,.2,0);q.quadraticCurveTo(0,.07,-.2,0);}),.012,.008,.008,3,12),tp,tg,0,.012,.165,{rot:[PI/2+.16,0,0]});}}
  const ln=[-1,1].map(s=>{const a=grup(g,s*.185,.42*h,.02);mesh(tabung(.052,.05,.27,12),kb,a,0,-.13,0);mesh(bola(.052,12,8),kb,a);mesh(bola(.062,12,10),kl,a,0,-.28,0);a.rotation.z=s*.32;return a;});
  g.kepala=k;g.lengan=ln;g.atur=(t,b=0,o2={})=>{const kd=o2.tidur?.08:Math.max(.08,clamp(Math.abs(((t+b*1.7)%3.7)-.1)/.08));mt.forEach(e=>e.scale.y=kd);k.rotation.y=(o2.toleh||0)+Math.sin(t*.9+b*2)*.12;k.rotation.z=Math.sin(t*1.2+b)*.05;k.rotation.x=o2.angguk||0;
    const l=o2.lambai||0;ln[1].rotation.z=.32+l*(2.25+Math.sin(t*9+b)*.32);ln[0].rotation.z=-.32-(o2.lambai2||0)*(2.25+Math.sin(t*9+b+1)*.32);ln.forEach(a=>a.rotation.x=-(o2.depan||0)*1.25);};return g;}

/* --- MOBIL MPV putih Paser Express, atap bisa terangkat --- */
const TX_LOGO=tex(1024,512,(x,w,h)=>{x.textAlign='center';x.fillStyle=NAVY;x.font=F(900,250);x.fillText('PASER',w/2,250);x.font=F(700,100);x.letterSpacing='75px';x.fillStyle=BIRU;x.fillText('EXPRESS',w/2+37,382);x.letterSpacing='6px';x.font=F(800,40);x.fillStyle=NAVY;x.fillText('SIMPLE – ON TIME – PROFESSIONAL',w/2,466);});
function lof(sek,n=132){const P=[],U=[],I=[],q=PI/4;const ttk=(s,u)=>{const f=[[0,.16],[.16,.5],[.5,.66],[.66,1]];let i=f.findIndex(a=>u<=a[1]);if(i<0)i=3;const k=(u-f[i][0])/(f[i][1]-f[i][0]),r=s.r,hc=r*q,pj=i%2?s.x1-s.x0-2*r:2*s.z-2*r,L=pj+2*hc,d=k*L;
      const pst=[[s.x1-r,-(s.z-r)],[s.x1-r,s.z-r],[s.x0+r,s.z-r],[s.x0+r,-(s.z-r)]],a0=-q+i*PI/2,A=pst[i],Bb=pst[(i+1)%4];if(d<hc){const a=a0+d/r;return[A[0]+r*Math.cos(a),A[1]+r*Math.sin(a)];}
      if(d>hc+pj){const a=a0+q+(d-hc-pj)/r;return[Bb[0]+r*Math.cos(a),Bb[1]+r*Math.sin(a)];}const m=(d-hc)/Math.max(1e-6,pj),dx=[1,0,-1,0][i]*r,dz=[0,1,0,-1][i]*r;return[lerp(A[0],Bb[0],m)+dx,lerp(A[1],Bb[1],m)+dz];};
  sek.forEach((s,j)=>{for(let i=0;i<=n;i++){const u=i/n,p=s.r?ttk(s,u):[s.x0,0];P.push(p[0],s.y,p[1]);U.push(u,s.v);}});for(let j=0;j<sek.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;I.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
function lukisKaca(mode,hc){return(x,w,h)=>{const dsr={w:hc||'#2B3447',r:'rgb(0,72,40)'}[mode];x.fillStyle=dsr;x.fillRect(0,0,w,h);const sisi=[[0,.16],[.16,.5],[.5,.66],[.66,1]];
    const jd=(i,a,b,v0,v1,r=26)=>{const U0=(sisi[i][0]+(sisi[i][1]-sisi[i][0])*a)*w,U1=(sisi[i][0]+(sisi[i][1]-sisi[i][0])*b)*w,y0=(1-v1)*h,y1=(1-v0)*h;x.beginPath();x.roundRect(U0-5,y0-7,U1-U0+10,y1-y0+14,r+5);x.fillStyle=mode==='w'?'#1A2236':'rgb(0,150,0)';x.fill();
      x.beginPath();x.roundRect(U0,y0,U1-U0,y1-y0,r);if(mode==='w'){const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#6F9BD8');g.addColorStop(.45,'#33507F');g.addColorStop(1,'#1B2A49');x.fillStyle=g;x.fill();x.save();x.clip();x.fillStyle='rgba(255,255,255,.22)';x.beginPath();const m=U0+(U1-U0)*.3;x.moveTo(m,y0);x.lineTo(m+(U1-U0)*.22,y0);x.lineTo(m-(U1-U0)*.05,y1);x.lineTo(m-(U1-U0)*.27,y1);x.fill();x.restore();}else{x.fillStyle='rgb(0,16,40)';x.fill();}};
    jd(0,.08,.92,.1,.8,30);jd(2,.1,.9,.26,.8,30);[1,3].forEach(i=>[[.1,.385],[.415,.665],[.695,.93]].forEach(p=>{const q=i===1?p:[1-p[1],1-p[0]];jd(i,q[0],q[1],.13,.79,24);}));};}
const TX_LOGOP=tex(1024,512,(x,w,h)=>{x.textAlign='center';x.fillStyle='#FFFFFF';x.font=F(900,250);x.fillText('PASER',w/2,250);x.font=F(700,100);x.letterSpacing='75px';x.fillStyle='#5BB4FF';x.fillText('EXPRESS',w/2+37,382);x.letterSpacing='6px';x.font=F(800,40);x.fillStyle='#FFFFFF';x.fillText('SIMPLE – ON TIME – PROFESSIONAL',w/2,466);});
function buatMobil(HC='#2B3447',LG=0){const g=grup(),bd=grup(g),LB=1.96,M={};const cat=bhn(HC,{roughness:.26,metalness:.25,envMapIntensity:.95}),dl=bhn('#24304E',{roughness:.8});
  const ps=ekstrud(bentuk(s=>{s.moveTo(-1.9,.34);s.lineTo(-1.82,.34);s.absarc(-1.32,.42,.5,PI+.16,-.16,true);s.lineTo(.76,.34);s.lineTo(.76,1.07);s.lineTo(-1.9,1.07);}),.09,.045,.035,3,16);
  [1,-1].forEach(s=>mesh(ps,cat,bd,0,0,s>0?LB/2-.135:-LB/2+.045));
  const dp=ekstrud(bentuk(s=>{s.moveTo(.815,.34);s.lineTo(.826,.34);s.absarc(1.32,.42,.5,PI+.16,-.16,true);s.lineTo(2.0,.34);s.quadraticCurveTo(2.17,.36,2.17,.52);s.lineTo(2.15,.74);s.quadraticCurveTo(2.12,.93,1.88,.985);s.quadraticCurveTo(1.5,1.06,1.12,1.08);s.lineTo(.815,1.08);}),LB-.26,.13,.05,5,16);
  mesh(dp,cat,bd,0,0,-(LB-.26)/2);const bk=ekstrud(bentuk(s=>{s.moveTo(-1.94,.34);s.lineTo(-2.06,.34);s.quadraticCurveTo(-2.2,.36,-2.2,.52);s.lineTo(-2.18,.9);s.quadraticCurveTo(-2.17,1.07,-2.04,1.07);s.lineTo(-1.94,1.07);}),LB-.26,.13,.04,5,8);mesh(bk,cat,bd,0,0,-(LB-.26)/2);
  mesh(rbox(2.75,.14,LB-.14,.03),dl,bd,-.56,.38,0);mesh(rbox(.95,.5,LB-.62,.03),B.hitam,bd,1.32,.62,0);mesh(rbox(.95,.45,LB-.62,.03),B.hitam,bd,-1.32,.58,0);[1,-1].forEach(s=>mesh(rbox(2.6,.62,.03,.01),dl,bd,-.56,.72,s*(LB/2-.15)));
  /* celah pintu, gagang, garis brand */
  [1,-1].forEach(s=>{const z=s*(LB/2+.001);[.3,-.9].forEach(x=>mesh(rbox(.014,.66,.012,.004),B.karet,bd,x,.72,z,{tb:1}));[.62,-.62].forEach(x=>mesh(rbox(.17,.036,.04,.016),B.krom,bd,x-.18,.99,z+s*.012,{tb:1}));
    mesh(rbox(1.62,.05,.03,.02),B.biru,bd,0,.45,z+s*.004,{tb:1});mesh(rbox(1.62,.022,.03,.01),B.emas,bd,0,.405,z+s*.004,{tb:1});
    const lg=mesh(new THREE.PlaneGeometry(1.06,.53),new THREE.MeshStandardMaterial({map:LG?TX_LOGO:TX_LOGOP,transparent:true,roughness:.4,envMap:ENV,envMapIntensity:.3,polygonOffset:true,polygonOffsetFactor:-2}),bd,-.29,.715,z+s*.012,{tb:1});if(s<0)lg.rotation.y=PI;
    const sp=grup(bd,.94,1.17,s*1.06);mesh(rbox(.13,.17,.24,.05),cat,sp);mesh(rbox(.02,.12,.18,.008),B.krom,sp,-.066,0,0,{tb:1});mesh(rbox(.05,.05,.14,.02),B.hitam,sp,0,-.06,-s*.12);});
  /* depan & belakang */
  M.lampu=[];[1,-1].forEach(s=>{mesh(rbox(.2,.2,.46,.07),bhn('#C9DBF5',{roughness:.1,metalness:.3,envMapIntensity:1}),bd,2.05,.79,s*.67,{rot:[0,s*-.16,0]});const l=mesh(rbox(.06,.1,.32,.04),nyala('#FFF3D0',2.2),bd,2.145,.79,s*.665,{rot:[0,s*-.16,0],tb:1,tt:1});M.lampu.push(l);kilau(bd,'#FFE7B0',1.15,2.3,.79,s*.67,.7);
    mesh(rbox(.05,.05,.3,.02),nyala('#DCEBFF',1.6),bd,2.19,.49,s*.68,{tb:1,tt:1});mesh(rbox(.08,.34,.17,.04),nyala('#FF3B3B',1.1),bd,-2.2,.84,s*.8,{tb:1,tt:1});
    const kr=new THREE.Mesh(new THREE.ConeGeometry(.95,5,28,1,true),new THREE.MeshBasicMaterial({color:C('#FFE9BE'),transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,map:tex(8,128,(x,w,h)=>{const q=x.createLinearGradient(0,0,0,h);q.addColorStop(0,'#fff');q.addColorStop(.5,'#444');q.addColorStop(1,'#000');x.fillStyle=q;x.fillRect(0,0,w,h);})}));kr.geometry.translate(0,-2.5,0);kr.rotation.set(0,0,PI/2+.05);kr.position.set(2.2,.78,s*.67);bd.add(kr);(M.sorot=M.sorot||[]).push(kr);});
  mesh(rbox(.06,.2,.82,.05),B.hitam,bd,2.205,.76,0,{tb:1});[-.05,.05].forEach(y=>mesh(rbox(.05,.022,.78,.01),B.krom,bd,2.225,.76+y,0,{tb:1}));mesh(rbox(.1,.13,1.3,.05),B.hitam,bd,2.195,.47,0,{tb:1});
  /* logo di kap mesin, mengikuti lengkungnya */
  {const g=new THREE.PlaneGeometry(1,1,1,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i)+.5,X=1.87-v*.46,s=(1.88-X)/.76,Y=.985*(1-s)*(1-s)+2.12*s*(1-s)+1.08*s*s;p.setXYZ(i,X,Y+.0565,-u*.92);}g.computeVertexNormals();mesh(g,new THREE.MeshStandardMaterial({map:LG?TX_LOGO:TX_LOGOP,transparent:true,roughness:.35,envMap:ENV,envMapIntensity:.35,polygonOffset:true,polygonOffsetFactor:-2}),bd,0,0,0,{tb:1});}mesh(rbox(.1,.07,1.7,.03),B.karet,bd,2.1,.345,0);mesh(rbox(.1,.09,1.7,.03),B.karet,bd,-2.14,.37,0);
  const pl=tex(256,80,(x,w,h)=>{x.fillStyle='#F7FAFF';x.fillRect(0,0,w,h);x.strokeStyle=NAVY;x.lineWidth=6;x.strokeRect(6,6,w-12,h-12);x.fillStyle=NAVY;x.font=F(900,50);x.textAlign='center';x.fillText('PASER',w/2,58);});
  mesh(new THREE.PlaneGeometry(.46,.144),new THREE.MeshLambertMaterial({map:pl}),bd,2.252,.5,0,{rot:[0,PI/2,0],tb:1});mesh(new THREE.PlaneGeometry(.46,.144),new THREE.MeshLambertMaterial({map:pl}),bd,-2.262,.62,0,{rot:[0,-PI/2,0],tb:1});
  /* kabin: dasbor, setir, kursi */
  mesh(rbox(.34,.2,LB-.36,.08),dl,bd,.66,1.0,0);const st=grup(bd,.47,1.11,.42);st.rotation.set(0,0,.5);mesh(new THREE.TorusGeometry(.17,.026,8,26),B.hitam,st,0,0,0,{rot:[0,PI/2,0]});mesh(rbox(.05,.05,.3,.02),B.hitam,st);M.setir=st;
  const jok=bhn('#F3E3C3',{roughness:.7}),jk2=bhn('#2B63B8',{roughness:.6});M.kursi=[];[[.2,1],[.2,-1],[-.66,1],[-.66,-1],[-1.5,1],[-1.5,-1]].forEach(([x,s])=>{const k=grup(bd,x,.6,s*.43);mesh(rbox(.52,.17,.54,.07),jok,k,0,0,0);mesh(rbox(.16,.62,.54,.075),jok,k,-.27,.3,0,{rot:[0,0,.12]});mesh(rbox(.05,.42,.34,.02),jk2,k,-.17,.31,0,{rot:[0,0,.12],tb:1});mesh(rbox(.12,.17,.3,.055),jok,k,-.335,.7,0,{rot:[0,0,.12]});M.kursi.push(k);});
  /* atap + kaca */
  const at=grup(bd);const wm=tex(2048,512,lukisKaca('w',HC)),rm=tex(2048,512,lukisKaca('r'),{linear:1});M.kaca=new THREE.MeshStandardMaterial({map:wm,roughnessMap:rm,metalnessMap:rm,roughness:1,metalness:1,envMap:ENV,envMapIntensity:.75,side:THREE.DoubleSide});
  mesh(lof([{y:1.06,x0:-2.12,x1:1.16,z:.95,r:.14,v:0},{y:1.11,x0:-2.12,x1:1.12,z:.955,r:.15,v:.06},{y:1.3,x0:-2.07,x1:.86,z:.925,r:.17,v:.3},{y:1.52,x0:-2.0,x1:.55,z:.885,r:.2,v:.58},{y:1.7,x0:-1.93,x1:.31,z:.845,r:.24,v:.8},{y:1.79,x0:-1.86,x1:.16,z:.79,r:.27,v:.93},{y:1.845,x0:-1.72,x1:-.02,z:.68,r:.28,v:.99},{y:1.875,x0:-1.4,x1:-.3,z:.42,r:.26,v:1},{y:1.88,x0:-.85,v:1}]),M.kaca,at);
  [1,-1].forEach(s=>{const r=mesh(rbox(1.5,.05,.05,.024),B.krom,at,-.85,1.92,s*.6);[-.62,0,.62].forEach(x=>mesh(rbox(.07,.08,.045,.02),B.hitam,at,-.85+x,1.875,s*.6));});mesh(rbox(.2,.09,.05,.03),cat,at,-1.72,1.9,0);
  M.atap=at;M.penutup=[];at.traverse(o=>{if(o.isMesh&&o.castShadow)M.penutup.push(o);});M.slot=[[-.35,.27],[-.35,-.27],[-.85,.3],[-.85,-.28],[-1.33,.27],[-1.33,-.27],[-.6,0],[-1.09,.02],[-.45,.02,1],[-.72,.27,1],[-.75,-.26,1],[-1.2,.24,1],[-1.18,-.27,1],[-.97,0,1],[-.62,.03,2],[-.88,.2,2],[-.9,-.18,2],[-1.14,.02,2],[-.85,.02,3]].map(([x,z,l=0],i)=>({p:V3(x,2.1+l*.27,z),r:[-.42+(hash(i)-.5)*.5,.42+(hash(i+9)-.5)*.9,(hash(i+3)-.5)*1.6]}));
  /* roda */
  M.roda=[];const bn=bubut([[.2,-.15],[.36,-.155],[.405,-.12],[.42,-.05],[.42,.05],[.405,.12],[.36,.155],[.2,.15]],34),vl=bubut([[0,.09],[.07,.1],[.1,.085],[.24,.1],[.275,.135],[.285,.1],[.285,-.12],[0,-.12]],30);[[1.32,1],[1.32,-1],[-1.32,1],[-1.32,-1]].forEach(([x,s])=>{const r=grup(g,x,.42,s*(LB/2-.13));const p=grup(r);p.rotation.x=s>0?PI/2:-PI/2;const pt=grup(p);mesh(bn,B.karet,pt);mesh(vl,B.krom,pt);
    for(let i=0;i<5;i++){const a=i/5*PI*2;mesh(rbox(.07,.05,.2,.02),B.hitam,pt,Math.sin(a+.63)*.175,.1,Math.cos(a+.63)*.175,{rot:[0,a+.63,0],tb:1});}mesh(tabung(.055,.06,.05,16),B.biru,pt,0,.115,0,{tb:1});M.roda.push({r,pt,s});});
  M.g=g;M.bd=bd;M.jalan=d=>M.roda.forEach(w=>w.pt.rotation.y=-w.s*d/.42);return M;}

/* --- BALON CHAT 3D: badan timbul, teks tajam, stabilo menyala mengikuti narator --- */
const HF_=100;
function susunTeks(x,s,mx,u){x.font=F(700,u);const sp=x.measureText(' ').width,L=[[]];let on=0,w=0,no=0;s.split(' ').forEach(k=>{let a=on;const m=(k.match(/\*/g)||[]).length;if(k.startsWith('*')){no++;a=no;on=m===2?0:no;}else if(m){on=0;}k=k.replace(/\*/g,'');const l=x.measureText(k).width;if(w+l>mx&&L[L.length-1].length){L.push([]);w=0;}L[L.length-1].push({k,x:w,l,a});w+=l+sp;});return{L,w:Math.max(...L.map(r=>r[r.length-1].x+r[r.length-1].l))};}
function gelembung({teks,label,ikon='',u=50,mx=770,ekor=-1,warna=BIRU}){const x=document.createElement('canvas').getContext('2d'),lh=u*1.34,T=susunTeks(x,teks,mx,u),bw=Math.max(T.w,470)+104,bh=T.L.length*lh+92,g=grup(),b=grup(g);
  const bt=(e=0)=>bentuk(s=>{const w=bw/HF_+e*2,h=bh/HF_+e*2,r=.46+e,X0=-w/2,Y0=-h/2,ex=ekor<0?X0+1.0:-X0-1.0-.9;s.moveTo(X0+r,Y0);s.lineTo(ex-e*.5,Y0);if(ekor<0){s.quadraticCurveTo(ex-.05,Y0-.35,ex-.42-e,Y0-.62-e);s.quadraticCurveTo(ex+.45,Y0-.5,ex+.85+e*.5,Y0);}else{s.quadraticCurveTo(ex+.5,Y0-.5,ex+1.3+e,Y0-.62-e);s.quadraticCurveTo(ex+.9,Y0-.3,ex+.9+e*.5,Y0);}
    s.lineTo(X0+w-r,Y0);s.quadraticCurveTo(X0+w,Y0,X0+w,Y0+r);s.lineTo(X0+w,Y0+h-r);s.quadraticCurveTo(X0+w,Y0+h,X0+w-r,Y0+h);s.lineTo(X0+r,Y0+h);s.quadraticCurveTo(X0,Y0+h,X0,Y0+h-r);s.lineTo(X0,Y0+r);s.quadraticCurveTo(X0,Y0,X0+r,Y0);});
  mesh(ekstrud(bt(-.1),.2,.11,.1,5,10),mcp('#FFFFFF'),b,0,0,-.31,{tb:1,tt:1});mesh(ekstrud(bt(-.02),.16,.09,.08,4,10),mcp(warna),b,.07,-.1,-.62,{tb:1,tt:1});
  const q=2,tx=tex(Math.ceil(bw*q),Math.ceil(bh*q),(c)=>{c.scale(q,q);c.textBaseline='middle';c.font=F(700,u);c.fillStyle=NAVY;T.L.forEach((r,i)=>r.forEach(o=>c.fillText(o.k,52+o.x,56+lh*i+lh/2)));});
  const pt=mesh(new THREE.PlaneGeometry(bw/HF_,bh/HF_),new THREE.MeshBasicMaterial({map:tx,transparent:true,fog:false,depthWrite:false}),b,0,0,.045,{tb:1,tt:1});pt.renderOrder=6;
  g.st=[];T.L.forEach((r,i)=>{let cur=null;const tutup=()=>{if(!cur)return;const w=(cur.x1-cur.x0+20)/HF_,h=(u*1.16)/HF_,gm=new THREE.ShapeGeometry(persegi(w,h,.11),6);gm.translate(w/2,0,0);const m=mesh(gm,nyala('#FFD24A',1,{fog:false,transparent:true,depthWrite:false}),b,(-bw/2+52+cur.x0-10)/HF_,(bh/2-56-lh*i-lh/2)/HF_,.02,{tb:1,tt:1});m.renderOrder=5;m.scale.x=1e-4;g.st.push({m,a:cur.a,i:g.st.filter(z=>z.a===cur.a).length});cur=null;};
    r.forEach(o=>{if(o.a&&cur&&cur.a===o.a)cur.x1=o.x+o.l;else{tutup();if(o.a)cur={a:o.a,x0:o.x,x1:o.x+o.l};}});tutup();});
  if(label){x.font=F(800,34);const t2=(ikon?ikon+' ':'')+label,lw=x.measureText(t2).width+58,p=grup(b,(-bw/2+lw/2+34)/HF_,bh/2/HF_+.06,.1);mesh(ekstrud(persegi(lw/HF_-.1,.52,.25),.12,.05,.05,3,8),mcp(warna),p,0,0,-.1,{tb:1,tt:1});
    const l=mesh(new THREE.PlaneGeometry(lw/HF_,.62),new THREE.MeshBasicMaterial({map:tex(lw*2,124,(c,w,h)=>{c.scale(2,2);c.font=F(800,34);c.fillStyle='#FFFFFF';c.textBaseline='middle';c.fillText(t2,29,32);}),transparent:true,fog:false,depthWrite:false}),p,0,0,.09,{tb:1,tt:1});l.renderOrder=7;}
  g.bw=bw;g.bh=bh;g.isi=b;g.visible=false;
  /* tempel di depan kamera: (sx,sy) = piksel layar titik tengah, D = jarak, a..b = waktu tampil, st = waktu stabilo tiap frasa */
  g.atur=(t,a,bb,o={})=>{const i=seg(t,a,a+.5),k=E.back(i),ex=E.in(seg(t,bb-.3,bb));g.visible=t>=a&&t<bb;if(!g.visible)return;const D=o.D||6.2,fh=2*D*Math.tan(cam.fov*PI/360),px=fh/H,sx=o.x??W/2,sy=o.y??600,s=px*HF_*(o.s||1);
    g.position.set((sx-W/2)*px,-(sy-H/2)*px-(1-k)*.5+ex*.9,-D);g.scale.setScalar(Math.max(.001,s*k*(1-ex*.6)));g.rotation.set(Math.sin(t*1.1+a)*.03-ex*.5,Math.sin(t*.8+a*2)*.075+(1-i)*.9,Math.sin(t*.9+a)*.012);
    g.st.forEach(z=>{const w=(o.st||[])[z.a-1]??a+.8,u=E.out(seg(t,w+z.i*.22,w+.38+z.i*.22));z.m.scale.x=Math.max(1e-4,u);});};
  cam.add(g);return g;}
