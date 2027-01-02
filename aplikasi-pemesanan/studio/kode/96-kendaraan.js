/* == INNOVA UNTUK APLIKASI =============================================================== */
const PUTIHM='#F4F7FC';
function innova(h=PUTIHM){const M=buatMobil(h,1);M.sorot.forEach(k=>k.visible=false);bersih(M.g);S3.add(M.g);return M;}
/* enam kursi penumpang: 1A di depan kiri, sopir kanan, 2A-2C, 3A-3B (belakang hanya berdua) */
const KURSI={'1A':[.24,-.47],'2A':[-.66,-.57],'2B':[-.66,0],'2C':[-.66,.57],'3A':[-1.53,-.34],'3B':[-1.53,.34]};
const jokA=bhn('#F6E9CF',{roughness:.72}),jokB=bhn('#2B63B8',{roughness:.6});
function kursiPas(par,x,z,l=.53){const k=grup(par,x,.6,z);mesh(rbox(.6,.18,l,.075,4),jokA,k,.02,0,0);mesh(rbox(.17,.56,l,.075,4),jokA,k,-.3,.27,0,{rot:[0,0,.16]});mesh(rbox(.05,.4,l*.62,.02),jokB,k,-.2,.3,0,{rot:[0,0,.16],tb:1});mesh(rbox(.46,.03,l*.62,.012),jokB,k,.03,.09,0,{tb:1});mesh(rbox(.14,.17,l*.56,.055),jokA,k,-.385,.62,0,{rot:[0,0,.16]});return k;}
const tanpaKap=M=>{M.bd.children.forEach(o=>{if(o.geometry&&o.geometry.parameters&&o.geometry.parameters.heightSegments===14)o.visible=false;});return M;};
function kabin(h=PUTIHM){const M=tanpaKap(innova(h));M.atap.visible=false;M.bd.children.forEach(o=>{if(o.isMesh&&Math.abs(o.position.x+1.32)<.001&&Math.abs(o.position.y-.58)<.001)o.visible=false;});M.kursi.forEach(k=>k.visible=false);const b=M.bd,lt=bhn('#33425F',{roughness:.9});mesh(rbox(2.72,.05,1.66,.02),lt,b,-.56,.475,0);
 Object.entries(KURSI).forEach(([n,[x,z]])=>kursiPas(b,x,z,n[0]==='2'?.53:.6));kursiPas(b,.24,.47,.6);
 mesh(rbox(.62,.3,.2,.06),bhn('#24304E',{roughness:.7}),b,.3,.66,0);mesh(tabung(.05,.05,.05,18),B.krom,b,.42,.83,0);
 /* bibir pintu dan pilar rendah supaya siluet atap terbuka rapi */
 [-1,1].forEach(s=>{mesh(rbox(2.95,.07,.1,.03),bhn(h,{roughness:.3,metalness:.2,envMapIntensity:.9}),b,-.52,1.085,s*.9);mesh(rbox(2.7,.05,.05,.02),bhn('#24304E'),b,-.5,1.1,s*.835);});mesh(rbox(.1,.07,1.84,.03),bhn(h,{roughness:.3,metalness:.2,envMapIntensity:.9}),b,-2.0,1.085,0);
 mesh(rbox(.16,.05,1.6,.02),bhn('#24304E'),b,.86,1.1,0);{const kc=mesh(rbox(.42,.03,1.62,.012),new THREE.MeshStandardMaterial({color:C('#BFE1FA'),transparent:true,opacity:.62,roughness:.05,envMap:ENV,envMapIntensity:1.3}),b,.93,1.24,0,{tb:1});kc.rotation.z=-.62;}
 return M;}
const ORG=[{baju:'#1E6FE0',topi:'#FFC22E'},{baju:'#F0739A',hijab:'#F9C6D6'},{baju:'#FFB53E',rambut:'#2A2230'},{baju:'#19A08B',hijab:'#CFF1E6'},{baju:'#8E6BE8',rambut:'#4A3226',gelap:1},{baju:'#F2705A',hijab:'#FFE3B0'},{baju:'#5BB4FF',topi:'#E5484D'}];
function dudukkan(o,par,x,z,s=1.02){const p=tanpaMuka(orang(Object.assign({duduk:1},o)));p.scale.setScalar(s);p.position.set(x+.02,.66,z);p.rotation.y=PI/2;p.atur(0,0,{});par.add(p);return p;}
/* kamera kabin: hidung mobil ke atas layar */
const KAM={az:-90,el:76,ke:[-.02,.6,0],orto:5.05,jarak:40,pusat:[0,.6,0],R:3.2,sun:[.35,1.25,-.62],lunak:.22};
Object.assign(ASET,{
 'kabin':()=>{const M=kabin();const s=dudukkan({baju:'#0F2F66',topi:'#1E6FE0'},M.bd,.22,.47);s.lengan.forEach(a=>a.rotation.x=-1.15);return Object.assign({g:M.g,alasBayang:.001,pudar:[0,0,2.9,.62]},KAM);},
 'orang-duduk':()=>{const g=grup(S3),L=ORG.map(o=>{const h=grup(g);dudukkan(o,h,0,0);h.visible=false;return h;});return Object.assign({g,alasBayang:.685,op:.34,pudar:[0,0,.44,.35],siap:s=>L.forEach((h,i)=>h.visible=i===s.i)},KAM,{ke:[.02,.98,0],orto:.94,R:1.3,pusat:[0,.9,0]});},
 'samping':()=>{const M=innova();return {g:M.g,az:-14,el:9,ke:[0,.98,0],jarak:40,fov:0,orto:2.62,pusat:[0,.9,0],R:3};},
 'serong':()=>{const M=innova();return {g:M.g,az:32,el:17,ke:[.02,.93,0],jarak:34,fov:5.6,pusat:[0,.9,0],R:3.2,alasBayang:.001,pudar:[.2,-.1,2.9,.5]};},
 'atas':()=>{const M=tanpaKap(innova());return {g:M.g,az:-90,el:89.99,ke:[.01,.9,0],jarak:40,orto:4.9,pusat:[0,.9,0],R:3,sun:[.35,1.2,-.6],alasBayang:.001,pudar:[0,0,2.6,.7]};},
});
/* == IKON JALUR ========================================================================== */
const JLR={az:-26,el:27,ke:[0,.42,0],jarak:40,fov:7.5,pusat:[0,.6,0],R:3.8};
Object.assign(ASET,{
 'via-speed':()=>{const g=grup(S3);lempeng(g,'air');const p=perahu();p.scale.setScalar(.5);p.position.set(.15,.12,0);p.rotation.z=.05;g.add(p);buih(g,[[-1.75,-.2,.2],[-1.9,.25,.24],[-1.5,.5,.18],[-2.1,.02,.16],[-1.45,-.52,.15],[-1.05,.72,.13],[-.6,.78,.1]]);return Object.assign({g},JLR);},
 'via-ferry':()=>{const g=grup(S3);lempeng(g,'air');const k=ferry(0);k.scale.setScalar(1.12);k.position.set(-.05,.05,0);g.add(k);const M=buatMobil(PUTIHM,1);M.sorot.forEach(q=>q.visible=false);M.g.scale.setScalar(.36);M.g.position.set(.7,.49,0);k.add(M.g);bersih(g);buih(g,[[-2.1,.1,.17],[-2.2,-.25,.13],[-2.0,.42,.13],[1.75,.62,.1]]);return Object.assign({g},JLR,{ke:[0,.5,0]});},
 'via-jembatan':()=>{const g=grup(S3);lempeng(g,'air');const j=grup(g,0,.0,0);mesh(rbox(5.0,.13,.95,.04),MC('#5A6684'),j,0,.62,0);[-1,1].forEach(s=>mesh(rbox(5.0,.1,.05,.02),cPutih,j,0,.73,s*.46));for(let i=0;i<9;i++)mesh(rbox(.28,.012,.05,.004),cKuning,j,-2.2+i*.55,.692,0,{tb:1});
   [-1.2,1.2].forEach(x=>{[-1,1].forEach(s=>mesh(rbox(.16,2.7,.16,.05),cPutih,j,x,1.32,s*.55,{rot:[-s*.06,0,0]}));[.5,2.45].forEach(y=>mesh(rbox(.14,.14,1.05,.04),cPutih,j,x,y,0));mesh(rbox(.6,.26,1.5,.07),MC('#C9D3E6'),j,x,.02,0);for(let i=1;i<=5;i++)[-1,1].forEach(d=>[-1,1].forEach(s=>{const a=V3(x,2.55-i*.1,s*.47),b=V3(x+d*i*.21,.72,s*.45),m=mesh(tabung(.016,.016,a.distanceTo(b),6),cKuning,j);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V3(0,1,0),b.clone().sub(a).normalize());}));});
   mMob(g,-.05,.69,.1,0,.3,PUTIHM);bersih(g);return Object.assign({g},JLR,{ke:[0,.92,0],fov:7.9});},
 'via-darat':()=>{const g=grup(S3);lempeng(g,'#7CC866');mesh(rbox(4.98,.07,1.0,.02),MC('#4A5570',{roughness:.9}),g,0,.075,.1);for(let i=0;i<8;i++)mesh(rbox(.3,.012,.055,.004),cKuning,g,-2.15+i*.62,.117,.1,{tb:1});mMob(g,.15,.115,.12,0,.46,PUTIHM);[[-1.9,-.72,.42,0],[-1.1,-.78,.34,2],[.2,-.82,.38,1],[1.2,-.76,.44,0],[2.0,-.7,.36,3],[-2.15,.86,.26,4],[1.9,.86,.24,4],[-.6,.88,.2,4]].forEach(([x,z,s,v])=>{const m=mesh(v===3?G_SAWIT:v===4?G_SEMAK:G_POHON[v],new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),g,x,.08,z);m.scale.setScalar(s);});bersih(g);return Object.assign({g},JLR,{ke:[0,.55,0]});},
});
/* == BARANG ============================================================================== */
const BRG={az:24,el:16,jarak:40,fov:4.5,alasBayang:.001,op:.3,pudar:[.1,-.1,1.55,.35],sun:[-.42,1.3,.6],pusat:[0,1,0],R:2.4};
Object.assign(ASET,{
 'koper':()=>{const g=grup(S3),b=grup(g,0,1.3,0),m=bhn('#1E6FE0',{roughness:.32,envMapIntensity:.7});mesh(rbox(1.75,2.1,.86,.24,6),m,b,0,0,0);[-.52,-.17,.17,.52].forEach(q=>mesh(rbox(.09,1.74,.06,.025),bhn('#4C93F5',{roughness:.35}),b,q,0,.43));mesh(rbox(1.79,.07,.9,.03),B.emas,b,0,-.1,0);[-1,1].forEach(q=>{mesh(rbox(.06,.44,.06,.02),B.krom,b,q*.3,1.24,-.1);mesh(tabung(.15,.15,.13,18),B.karet,b,q*.56,-1.13,.12,{rot:[0,0,PI/2]});});mesh(rbox(.76,.13,.16,.05),B.navy,b,0,1.5,-.1);return Object.assign({g},BRG,{ke:[0,1.42,0]});},
 'ransel':()=>{const g=grup(S3),b=grup(g,0,1.0,0),m=bhn('#19A08B',{roughness:.7}),m2=bhn('#0F7F6F',{roughness:.7});mesh(rbox(1.7,2.0,1.1,.36,6),m,b,0,0,0);mesh(rbox(1.25,.86,.35,.16,5),m2,b,0,-.42,.56);mesh(rbox(.9,.05,.04,.02),B.emas,b,0,-.14,.75);mesh(rbox(1.62,.16,1.14,.08),m2,b,0,1.0,.04);mesh(rbox(.24,.5,.08,.03),B.emas,b,0,.82,.6);mesh(new THREE.TorusGeometry(.2,.05,10,24,PI),m2,b,0,1.08,-.35);[-1,1].forEach(q=>mesh(rbox(.26,1.1,.7,.13),m2,b,q*.92,-.35,0));return Object.assign({g},BRG,{ke:[0,1.18,0]});},
 'kardus':()=>{const g=grup(S3),b=grup(g,0,.84,0),m=bhn('#CB9254',{roughness:.85}),k=bhn('#F0D9A8',{roughness:.5});mesh(rbox(2.0,1.62,1.45,.06),m,b,0,0,0);mesh(rbox(.32,1.64,1.47,.03),k,b,0,0,0);mesh(rbox(2.02,.03,.03,.01),bhn('#A8703F'),b,0,.815,0);const p=papanT(b,1.15,.4,0,-.05,.76,tulis('#FFF4DC','#A8431E',[['OLEH-OLEH',.55,78]]),{bingkai:m});return Object.assign({g},BRG,{ke:[0,.92,0]});},
});
/* == TIKET EMAS, RUMAH, TOKOH =========================================================== */
Object.assign(ASET,{
 'rumah':()=>{const g=grup(S3);const r=rumah({w:4.6,d:3.4,h:2.3});g.add(r);bersih(g);return {g,az:28,el:20,ke:[.05,1.75,0],jarak:44,fov:10.2,pusat:[0,1.4,0],R:5,alasBayang:.001,pudar:[0,0,3.7,.6]};},
 'berangkat':()=>{const M=innova();M.g.position.set(.25,0,-.55);M.g.rotation.y=-.62;const a=tanpaMuka(orang({baju:BIRU,topi:'#FFC22E'})),c=tanpaMuka(orang({baju:'#F0739A',hijab:'#F9C6D6'}));a.scale.setScalar(1.22);c.scale.setScalar(1.18);a.position.set(-2.05,0,1.35);a.rotation.y=.35;c.position.set(-1.2,0,1.75);c.rotation.y=.12;a.atur(0,0,{lambai2:1});c.atur(0,1,{lambai:.0});S3.add(a,c);const k=ASET.koper().g;k.scale.setScalar(.36);k.position.set(-2.75,0,1.6);k.rotation.y=.4;const d=ASET.kardus().g;d.scale.setScalar(.34);d.position.set(2.1,0,1.7);d.rotation.y=-.3;const r=ASET.ransel().g;r.scale.setScalar(.3);r.position.set(1.35,0,2.05);r.rotation.y=.2;return {g:M.g,az:6,el:14,ke:[-.2,.98,.4],jarak:40,fov:6.7,pusat:[0,.9,.4],R:4.2,alasBayang:.001,op:.32,pudar:[0,.4,3.6,.62]};},
});
