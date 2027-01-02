/* == KENDARAAN AIR DARI ATAS, untuk peta perjalanan ====================================== */
const ATS={az:-90,el:86,ke:[0,.5,0],jarak:40,orto:4.9,pusat:[0,.6,0],R:3,sun:[.35,1.2,-.6]};
Object.assign(ASET,{
 'speed-atas':()=>{const g=grup(S3),p=perahu();p.scale.setScalar(.56);p.position.x=.35;g.add(p);buih(g,[[-1.75,-.16,.2],[-1.85,.2,.22],[-2.05,0,.2],[-1.5,.5,.14],[-1.5,-.5,.14],[-1.1,.66,.1],[-1.1,-.66,.1]]);return Object.assign({g},ATS);},
 'ferry-atas':()=>{const g=grup(S3),k=ferry(0);k.scale.setScalar(1.16);g.add(k);const M=tanpaKap(buatMobil(PUTIHM,1));M.sorot.forEach(q=>q.visible=false);M.g.scale.setScalar(.4);M.g.position.set(.62,.49,0);k.add(M.g);bersih(g);buih(g,[[-2.15,0,.18],[-2.1,-.3,.15],[-2.1,.32,.15]]);return Object.assign({g},ATS);},
});
const KBN={az:0,el:52,jarak:60,ke:[0,.6,0],fov:4.6,pusat:[0,.6,0],R:3,alasBayang:.001,op:.3,pudar:[0,0,2.3,.55]};
const kebun=L=>{const g=grup(S3);L.forEach(([x,z,s,v])=>{const m=mesh(v===3?G_SAWIT:v===4?G_SEMAK:v===5?G_BUNGA:G_POHON[v],new THREE.MeshLambertMaterial({vertexColors:true,side:v===3?THREE.DoubleSide:THREE.FrontSide}),g,x,0,z);m.scale.setScalar(s);m.rotation.y=hash(x*5+z)*6;});return g;};
Object.assign(ASET,{
 'pohon':()=>Object.assign({g:kebun([[-.85,-.5,.62,0],[.45,-.8,.7,1],[1.05,.35,.5,2],[-.35,.55,.56,1],[.3,.95,.4,4],[-1.2,.75,.36,4]])},KBN),
 'sawit':()=>Object.assign({g:kebun([[-1.05,-.75,.52,3],[.1,-.85,.56,3],[1.15,-.65,.5,3],[-.55,.35,.54,3],[.65,.4,.56,3],[-1.35,.95,.3,4],[1.35,1.0,.3,4]])},KBN),
});
