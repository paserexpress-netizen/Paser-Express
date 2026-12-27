const tanam=(g,L,geo)=>L.forEach(([x,z,s,v=0])=>{const m=mesh(v===3?G_SAWIT:v===4?G_SEMAK:v===5?G_BUNGA:v===6?G_RUMPUT:G_POHON[v],new THREE.MeshLambertMaterial({vertexColors:true,side:v===3?THREE.DoubleSide:THREE.FrontSide}),g,x,.19,z);m.scale.setScalar(s);m.rotation.y=hash(x*7+z*3)*6;});
/* pita jalan mengikuti lengkung di bidang datar, lengkap marka */
function pitaJalan(g,T,lb,y,h='#4A5570',mk='#FFD45A'){const c=new THREE.CatmullRomCurve3(T.map(([x,z,yy=0])=>V3(x,y+yy,z))),n=90,P=[],I=[];for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),t=c.getTangentAt(i/n),a=V3(-t.z,0,t.x).normalize().multiplyScalar(lb/2);P.push(p.x+a.x,p.y,p.z+a.z,p.x-a.x,p.y,p.z-a.z);if(i){const b=i*2-2;I.push(b,b+1,b+2,b+1,b+3,b+2);}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setIndex(I);G.computeVertexNormals();mesh(G,bhn(h,{roughness:.9,envMapIntensity:.15,side:THREE.DoubleSide}),g,0,0,0,{tb:1});const k=Math.floor(c.getLength()/.34);for(let i=0;i<k;i++){const u=(i+.5)/k,p=c.getPointAt(u),t=c.getTangentAt(u);mesh(rbox(.17,.012,.045,.004),bhn(mk,{roughness:.6}),g,p.x,p.y+.012,p.z,{rot:[0,Math.atan2(-t.z,t.x),0],tb:1});}return c;}
const mMob=(g,x,y,z,ry,s,h='#8592A3')=>{const M=buatMobil(h,1);M.g.position.set(x,y,z);M.g.rotation.y=ry;M.g.scale.setScalar(s);M.sorot.forEach(k=>k.visible=false);M.bd.traverse(o=>{if(o.isSprite)o.visible=false;});g.add(M.g);return M;};
const rumahMini=(g,x,z,ry,s,atap,ding='#FFFFFF')=>{const r=grup(g,x,.19,z);r.rotation.y=ry;r.scale.setScalar(s);mesh(G_RUMAHK,new THREE.MeshLambertMaterial({vertexColors:true,color:C(ding)}),r);mesh(G_ATAPK,new THREE.MeshLambertMaterial({vertexColors:true,color:C(atap)}),r);mesh(G_JENDK,nyala('#FFE3A0',.95),r,0,0,0,{tb:1});return r;};
const tanpaMuka=o=>{o.kepala.children[0].visible=false;return o;};
/* PENAJAM: dermaga dan speedboat yang siap menyeberang */
function kotaPenajam(){const g=grup(S3);alas(g,'#2E9BE8',2.75,1);
 mesh(ekstrud(bentuk(s=>{s.moveTo(-2.62,.35);s.bezierCurveTo(-1.5,.05,-.6,.55,.5,.3);s.bezierCurveTo(1.3,.1,1.9,.45,2.62,.2);s.absarc(0,0,2.68,.08,PI-.13,false);}),.1,.05,.02,3,20),MC('#F1D79B',{roughness:.9,envMapIntensity:.2}),g,0,.16,0,{rot:[-PI/2,0,0]});
 mesh(ekstrud(bentuk(s=>{s.moveTo(-2.5,.72);s.bezierCurveTo(-1.5,.42,-.6,.95,.5,.7);s.bezierCurveTo(1.3,.5,1.9,.85,2.5,.62);s.absarc(0,0,2.58,.24,PI-.28,false);}),.12,.05,.02,3,20),MC('#7CC866',{roughness:.9,envMapIntensity:.2}),g,0,.2,0,{rot:[-PI/2,0,0]});
 /* dermaga */
 const d=grup(g,-.55,.62,0);for(let i=0;i<15;i++)mesh(rbox(1.0,.07,.17,.02),MC(i%3?'#C58E54':'#B67E46',{roughness:.8}),d,0,0,-.55+i*.195);[-.42,.42].forEach(x=>{mesh(rbox(.09,.1,2.95,.03),B.kayu2,d,x,-.07,.82);[-.2,.7,1.6,2.2].forEach(z=>{mesh(tabung(.06,.07,.75,12),B.kayu2,d,x,-.25,z);});[.7,1.45,2.2].forEach(z=>{mesh(tabung(.045,.045,.4,12),cPutih,d,x,.2,z);mesh(bola(.065,14,10),B.emas,d,x,.42,z);});const c=new THREE.CatmullRomCurve3([.7,1.07,1.45,1.82,2.2].map((z,i)=>V3(x,i%2?.26:.36,z)));mesh(new THREE.TubeGeometry(c,30,.018,6),B.navy,d);});
 /* gedung pelabuhan */
 const t=grup(g,-.5,.3,-1.42);mesh(rbox(3.0,.12,1.5,.04),MC('#E4DACB'),t,0,.04,0);mesh(rbox(2.6,1.05,1.05,.06),cKrem,t,0,.6,-.08);const at=mesh(ekstrud(bentuk(q=>{q.moveTo(-.95,0);q.lineTo(0,.78);q.lineTo(.95,0);}),3.0,.04,.04,2,2),MC('#1E6FE0',{roughness:.45}),t,-1.5,1.1,-.08,{rot:[0,PI/2,0]});
 [-1.05,1.05].forEach(x=>mesh(rbox(.1,1.1,.1,.03),cPutih,t,x,.6,.62));mesh(rbox(2.7,.09,.75,.03),MC('#1857B8'),t,0,1.16,.55,{rot:[.14,0,0]});[-.85,.85].forEach(x=>{mesh(rbox(.5,.46,.04,.02),nyala('#FFE3A0',.95),t,x,.7,.46,{tb:1,tt:1});mesh(rbox(.54,.05,.07,.02),cPutih,t,x,.45,.47);});mesh(rbox(.52,.82,.06,.03),MC('#7C4E2B'),t,0,.48,.46);
 papanT(t,1.7,.36,0,1.5,.72,tulis('#FFFFFF',NAVY,[['PELABUHAN',.55,72]]));
 /* speed */
 const p=perahu();p.scale.setScalar(.4);p.position.set(1.3,.3,1.05);p.rotation.y=-.5;g.add(p);
 [[-.2,.24],[.35,.2],[.95,.16]].forEach(([a,s],i)=>mesh(new THREE.TorusGeometry(s*1.6,.018,6,30,PI*.9),bhn('#FFFFFF',{roughness:.6}),g,-.05-a*.55,.215,1.95-a*.1,{rot:[-PI/2,0,1.9],tb:1}));
 tanam(g,[[-2.2,-.75,.46,3],[2.05,-.72,.5,3],[1.5,-1.35,.42,3],[-1.95,-1.55,.4,1],[2.3,-.35,.3,4],[-2.35,-.38,.28,4],[.98,-.58,.24,4]]);
 const o=tanpaMuka(orang({baju:'#FFB53E'}));o.scale.setScalar(.48);o.position.set(-.55,.66,1.35);o.rotation.y=.5;o.atur(0,0,{lambai:1});g.add(o);return g;}
/* BATU KAJANG: kampung di kaki bukit batu */
function kotaBatuKajang(){const g=grup(S3);alas(g,'#7CC866');
 [[-1.35,-1.25,1.25,1.02,'#4FA35A'],[.55,-1.5,1.42,1.32,'#3F9150'],[1.75,-.98,.92,.86,'#5DB262'],[-2.05,-.62,.62,.6,'#66BB66']].forEach(([x,z,r,k,h])=>mesh(bola(r,40,26),MC(h,{roughness:.95,envMapIntensity:.15}),g,x,.12,z,{s:[1,k,.82]}));
 const bt=(x,y,z,s,sy=1,h='#C9C3B6')=>{const G=new THREE.DodecahedronGeometry(1,0);const m=mesh(G,new THREE.MeshStandardMaterial({color:C(h),roughness:.95,flatShading:true,envMap:ENV,envMapIntensity:.2}),g,x,y,z,{s:[s,s*sy,s*.9]});m.rotation.set(x*3,z*5,x+z);return m;};
 bt(.42,1.68,-1.02,.52,1.25);bt(.92,1.42,-.72,.36,1.1,'#B9B2A4');bt(.02,1.36,-.62,.3,1.05,'#D8D2C6');bt(-1.55,1.0,-.62,.32,1.1);bt(-1.18,.86,-.42,.22,1,'#D8D2C6');bt(1.98,.72,-.42,.24,1.1,'#B9B2A4');bt(2.25,.3,.35,.2,.8);bt(-2.3,.28,.62,.18,.8,'#B9B2A4');
 pitaJalan(g,[[-2.55,1.0],[-1.5,1.42],[-.3,1.05],[.75,1.15],[1.6,1.75],[1.75,2.1]],.62,.215);
 rumahMini(g,-1.15,.32,.35,.36,'#E0653F');rumahMini(g,.12,.2,-.1,.38,'#2F7BFF','#FFF6E4');rumahMini(g,1.35,.42,-.45,.35,'#E9A32E');
 mMob(g,.02,.225,1.06,.02,.2);
 tanam(g,[[-2.2,.12,.34,0],[2.28,-.28,.32,1],[-1.75,-.1,.28,2],[.74,.18,.26,1],[-.5,-.02,.24,0],[-1.7,2.0,.32,1],[.35,2.02,.3,0],[1.0,2.25,.24,4],[-.7,2.1,.3,4],[-2.1,1.75,.24,4],[2.35,1.05,.3,2]]);
 [[-1.05,1.0,-1.55,.24],[-1.85,.72,-1.2,.2],[1.5,.98,-1.35,.24],[1.35,1.45,-1.75,.2],[-.5,.9,-1.7,.26],[-.42,1.35,-1.25,.22]].forEach(([x,y,z,s],i)=>{const m=mesh(G_POHON[i%3],new THREE.MeshLambertMaterial({vertexColors:true}),g,x,y,z);m.scale.setScalar(s);});return g;}
/* BANJARMASIN: pasar terapung dan rumah bubungan tinggi */
function kotaBanjarmasin(){const g=grup(S3);alas(g,'#2FA0C8',2.75,1);
 mesh(ekstrud(bentuk(s=>{s.moveTo(-2.62,.5);s.bezierCurveTo(-1.4,.2,.2,.75,1.2,.6);s.bezierCurveTo(1.9,.5,2.2,.9,2.5,.95);s.absarc(0,0,2.68,.36,PI-.2,false);}),.14,.05,.02,3,20),MC('#7CC866',{roughness:.9,envMapIntensity:.2}),g,0,.16,0,{rot:[-PI/2,0,0]});
 const kay=MC('#B9783F',{roughness:.8}),kay2=MC('#8A5530',{roughness:.85}),atp=bhn('#FFFFFF',{map:TX_GENTENG('#7A4A33'),roughness:.8,envMapIntensity:.2}),h=grup(g,-.35,.2,-1.15);
 [-1.45,-.75,.0,.75,1.45].forEach(x=>[-.6,.65].forEach(z=>mesh(tabung(.055,.06,.75,10),kay2,h,x,.36,z)));mesh(rbox(3.3,.1,1.65,.03),kay2,h,0,.75,.05);mesh(rbox(1.35,1.0,1.1,.04),kay,h,0,1.28,-.1);[-1,1].forEach(s=>{mesh(rbox(.85,.72,.95,.04),kay,h,s*1.08,1.14,-.1);const m=mesh(rbox(1.05,.08,1.45,.03),atp,h,s*1.12,1.62,-.05);m.rotation.z=-s*.42;});
 /* atap tengah yang tinggi dan curam */
 {const s=bentuk(q=>{q.moveTo(-.98,0);q.quadraticCurveTo(-.42,.42,-.05,1.75);q.lineTo(.05,1.75);q.quadraticCurveTo(.42,.42,.98,0);});const m=mesh(ekstrud(s,1.35,.04,.04,2,10),atp,h,0,1.72,-.78);[-.78,.6].forEach(z=>{[-1,1].forEach(q=>mesh(rbox(.05,.5,.05,.02),B.emas,h,q*.12,3.6,z,{rot:[0,0,-q*.45]}));});}
 mesh(rbox(1.0,.07,.7,.03),atp,h,0,1.62,.72,{rot:[.3,0,0]});[-.42,.42].forEach(x=>mesh(rbox(.06,.85,.06,.02),cPutih,h,x,1.2,.95));mesh(rbox(.36,.66,.05,.02),kay2,h,0,1.14,.47);[-1.05,1.05].forEach(x=>mesh(rbox(.34,.34,.04,.02),nyala('#FFE3A0',.95),h,x,1.18,.39,{tb:1,tt:1}));
 for(let i=0;i<9;i++)mesh(tabung(.022,.022,.28,8),cPutih,h,-1.55+i*.39+(i>4?0:0),.94,.84).visible=Math.abs(-1.55+i*.39)>.3;[-1,1].forEach(s=>mesh(rbox(1.2,.04,.05,.015),cPutih,h,s*.98,1.08,.84));for(let i=0;i<4;i++)mesh(rbox(.6,.06,.17,.02),kay,h,0,.62-i*.15,1.0+i*.16);
 /* jukung: perahu buah dengan tanggui lebar */
 const jukung=(x,z,ry,s,bh,baju)=>{const j=grup(g,x,.2,z);j.rotation.y=ry;j.scale.setScalar(s);mesh(bubut([[0,0],[.3,.02],[.44,.16],[.5,.34],[.45,.34],[.36,.16],[0,.12]],32),kay2,j,0,0,0,{s:[2.7,1,1]});mesh(bubut([[.47,.32],[.52,.33],[.52,.38],[.46,.38]],32),MC('#D9A05B'),j,0,0,0,{s:[2.68,1,1]});
  bh.forEach(([hx,wr],k)=>{for(let i=0;i<13;i++){const a=i*2.4,r=.055*Math.sqrt(i)*1.25;mesh(bola(.088,12,9),MC(i%4?wr:C?wr:wr),j,hx+Math.cos(a)*r*1.35,.3+Math.max(0,.13-.03*i*.35),Math.sin(a)*r*1.05);}});
  const o=tanpaMuka(orang({baju,duduk:1,hijab:'#FFE3B0'}));o.scale.setScalar(.82);o.position.set(-.62,.16,0);o.rotation.y=PI/2-.3;j.add(o);const tg=mesh(new THREE.ConeGeometry(.42,.2,40,1),MC('#F0C46A',{roughness:.8}),j,-.62,.99,0);mesh(tabung(.43,.43,.02,40),MC('#D79B3E'),j,-.62,.89,0);mesh(rbox(.05,1.3,.05,.02),B.kayu,j,-.18,.62,.42,{rot:[.5,0,-.35]});return j;};
 jukung(.05,1.45,.12,.86,[[.12,'#FF9A2E'],[.68,'#F2D23A']],'#F0739A');jukung(1.75,.42,-.6,.62,[[.12,'#62B94E'],[.68,'#E5484D']],'#1E6FE0');jukung(-1.85,.85,.75,.6,[[.12,'#E5484D'],[.68,'#62B94E']],'#19A08B');
 tanam(g,[[1.75,-1.35,.46,3],[2.2,-.98,.36,3],[-2.35,-.78,.36,3],[1.25,-1.9,.38,1],[1.45,-.72,.24,4],[-2.05,-1.35,.3,0]]);return g;}
/* kendaraan air dari atas ke bawah + ferry */
function ferry(MB1=true){const k=grup();mesh(ekstrud(bentuk(q=>{q.moveTo(-1.75,.42);q.lineTo(-1.6,.02);q.lineTo(1.45,.02);q.lineTo(1.95,.42);}),1.0,.05,.05,3,4),bhn('#1E6FE0',{roughness:.4}),k,0,0,-.5);mesh(rbox(3.6,.05,1.13,.02),B.emas,k,.05,.4,0);mesh(rbox(3.55,.07,1.12,.03),cPutih,k,.05,.46,0);mesh(rbox(.72,.75,.95,.1),cPutih,k,-1.28,.86,0);mesh(rbox(.74,.18,.97,.05),bhn('#17335F',{roughness:.2}),k,-1.27,1.0,0);mesh(rbox(.86,.06,1.06,.03),B.biru,k,-1.28,1.26,0);mesh(tabung(.13,.15,.42,18),B.merah,k,-1.42,1.46,0);mesh(tabung(.135,.135,.08,18),cPutih,k,-1.42,1.52,0);
 [-.55,.55].forEach(z=>{mesh(rbox(2.5,.05,.04,.02),cPutih,k,.45,.72,z);for(let i=0;i<7;i++)mesh(rbox(.035,.26,.035,.01),cPutih,k,-.75+i*.4,.6,z);mesh(new THREE.TorusGeometry(.11,.035,8,20),bhn('#F2603A',{roughness:.5}),k,-1.28,.78,z*.93,{tb:1});});if(MB1)mMob(k,.72,.49,0,0,.36);return k;}
/* lempeng kecil untuk ikon kendaraan */
function lempeng(par,h,r=.34){mesh(ekstrud(persegi(5.1,2.3,r+.3),.2,.05,.05,4,14),bhn('#FFFFFF',{roughness:.5,envMapIntensity:.35}),par,0,-.32,0,{rot:[-PI/2,0,0]});mesh(ekstrud(persegi(5.14,2.34,r+.32),.03,.02,.02,3,14),B.emas,par,0,-.12,0,{rot:[-PI/2,0,0]});return mesh(ekstrud(persegi(4.86,2.06,r+.22),.12,.05,.03,4,14),h==='air'?cAir:MC(h,{roughness:.9,envMapIntensity:.2}),par,0,-.08,0,{rot:[-PI/2,0,0]});}
const buih=(g,L)=>L.forEach(([x,z,s])=>mesh(bola(s,14,10),bhn('#FFFFFF',{roughness:.7}),g,x,.1,z,{s:[1.3,.5,1],tb:1}));
