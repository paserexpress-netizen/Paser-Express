/* == MES PEKERJA: bangunan dua lantai, pintu berjajar, balkon, tangga samping ============ */
Object.assign(ASET,{
 'mes':()=>{const g=grup(S3),dn=MC('#FFF1D8',{roughness:.75}),kc=nyala('#FFF0B8',.95),nv=bhn('#17335F'),W=4.5;
  mesh(rbox(W+1.5,.1,2.7,.04),MC('#E4DACB'),g,.12,.05,.35);
  mesh(rbox(W,2.86,1.5,.06),dn,g,0,1.5,0);mesh(rbox(W+.06,.16,1.56,.04),B.biru,g,0,.2,0);
  /* pintu dan jendela, empat kamar tiap lantai */
  [0,1].forEach(l=>{for(let i=0;i<4;i++){const x=(i-1.5)*1.08,y=.14+l*1.42;mesh(rbox(.44,.94,.06,.03),[B.biru,B.emas][(i+l)%2],g,x-.2,y+.5,.77);mesh(bola(.03,8,6),cPutih,g,x-.06,y+.48,.82,{tb:1});mesh(rbox(.34,.36,.05,.02),cPutih,g,x+.28,y+.66,.765);mesh(rbox(.26,.28,.05,.015),kc,g,x+.28,y+.66,.785,{tb:1,tt:1});}});
  /* balkon, tiang, pagar */
  mesh(rbox(W+.2,.12,.8,.03),cPutih,g,0,1.56,1.12);for(let i=0;i<5;i++)mesh(tabung(.05,.05,2.84,12),cPutih,g,(i-2)*1.12,1.5,1.44);mesh(rbox(W+.16,.07,.07,.03),B.biru,g,0,2.12,1.46);mesh(rbox(W+.16,.045,.05,.02),B.biru,g,0,1.86,1.46);for(let i=0;i<21;i++)mesh(rbox(.035,.5,.035,.01),cPutih,g,-2.24+i*.224,1.86,1.46,{tb:1});
  /* atap pelana biru */
  const mr=.42;[-1,1].forEach(s=>{const a=mesh(rbox(W+.6,.11,1.62,.04),B.biru,g,0,3.24,.34+s*.7);a.rotation.x=s*mr;});mesh(rbox(W+.64,.13,.2,.05),MC('#1557B8'),g,0,3.58,.34);[-1,1].forEach(s=>mesh(ekstrud(bentuk(q=>{q.moveTo(-1.05,0);q.lineTo(0,.52);q.lineTo(1.05,0);}),.06,.01,.01,1,2),dn,g,s*(W/2-.05),2.92,.3,{rot:[0,PI/2,0]}));
  /* tangga samping */
  for(let i=0;i<8;i++)mesh(rbox(.62,.08,.26,.02),MC('#D9DFEA'),g,W/2+.42,.22+i*.185,1.5-i*.19+ .1);[0,1].forEach(q=>{const r=mesh(rbox(.05,.05,2.05,.02),B.biru,g,W/2+.14+q*.58,1.28,.92);r.rotation.x=.77;});mesh(rbox(.8,.12,.9,.03),cPutih,g,W/2+.36,1.56,-.18);
  [[-2.75,1.25,.24,4],[-2.72,-.35,.36,0]].forEach(([x,z,s,v])=>{const m=mesh(v===4?G_SEMAK:G_POHON[v],new THREE.MeshLambertMaterial({vertexColors:true}),g,x,.03,z);m.scale.setScalar(s);});
  return {g,az:24,el:20,ke:[.15,1.6,.2],jarak:44,fov:9.5,pusat:[0,1.5,0],R:5,alasBayang:.001,op:.3,pudar:[.1,.2,3.7,.55]};},
});
