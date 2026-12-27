function perahu(){const g=grup(),Lb=x=>1.02*Math.pow(clamp(1-Math.pow(clamp((x+.4)/4),2.3)),.62),ky=x=>-.42+Math.pow(clamp((x-.2)/3.4),2.2)*1.0,dk=x=>.62+.34*Math.pow(clamp((x+1)/4.6),1.6);
  const buat=(m,v0,v1,kem=0)=>{const P=[],I=[],n=60,k=18;for(let i=0;i<=n;i++){const x=lerp(-3,3.58,i/n);for(let j=0;j<=k;j++){const v=lerp(v0,v1,j/k),a=Math.abs(v),y=lerp(ky(x),dk(x),Math.pow(a,1.5)),z=Math.sign(v)*(Lb(x)+kem)*Math.pow(a,.55);P.push(x,y,z);}}for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,b=a+1,c=a+k+1,d=c+1;I.push(a,b,c,b,d,c);}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setIndex(I);G.computeVertexNormals();return mesh(G,m,g);};
  const pt=bhn('#F4F7FC',{roughness:.25,side:THREE.DoubleSide});buat(pt,-1,1);[[-.93,-.8],[.8,.93]].forEach(([a,b])=>buat(bhn(BIRU,{roughness:.3,side:THREE.DoubleSide}),a,b,.014));[[-.77,-.72],[.72,.77]].forEach(([a,b])=>buat(bhn('#F5B82E',{roughness:.35,side:THREE.DoubleSide}),a,b,.014));
  const s=bentuk(q=>{q.moveTo(-3,-1.0);for(let i=0;i<=40;i++){const x=lerp(-3,3.56,i/40);q.lineTo(x,-Lb(x)+.02);}for(let i=40;i>=0;i--){const x=lerp(-3,3.56,i/40);q.lineTo(x,Lb(x)-.02);}});const G=new THREE.ShapeGeometry(s,4);G.rotateX(PI/2);const p=G.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,dk(p.getX(i))-.07);G.computeVertexNormals();const m=bhn('#E9D3A8',{roughness:.7,side:THREE.DoubleSide});mesh(G,m,g);
  mesh(rbox(.14,1.0,2.0,.05),pt,g,-3.0,.12,0);
  /* pagar tepi */
  [-1,1].forEach(s=>{const c=new THREE.CatmullRomCurve3([-2.9,-1.4,0,1.2,2.3,3.1,3.55].map(x=>V3(x,dk(x)+.02,s*Lb(x))));mesh(new THREE.TubeGeometry(c,50,.05,8),KB.sudut,g);});
  {const c=new THREE.CatmullRomCurve3([[.9,-1],[1.9,-1],[2.9,-1],[3.5,0],[2.9,1],[1.9,1],[.9,1]].map(([x,s])=>V3(x,dk(x)+.36,s*Lb(x)*.93)));mesh(new THREE.TubeGeometry(c,60,.026,8),B.krom,g);[[1.2,1],[1.2,-1],[2.2,1],[2.2,-1],[3.0,1],[3.0,-1]].forEach(([x,s])=>mesh(tabung(.02,.02,.36,8),B.krom,g,x,dk(x)+.18,s*Lb(x)*.94));}
  /* kabin: kaca depan, atap, kursi */
  mesh(rbox(.5,.5,1.7,.12),pt,g,.55,.84,0);const kc=mesh(rbox(.06,.62,1.62,.03),new THREE.MeshStandardMaterial({color:C('#9FD3F5'),transparent:true,opacity:.5,roughness:.05,envMap:ENV,envMapIntensity:1.2}),g,.5,1.36,0);kc.rotation.z=.38;
  [[.2,1],[.2,-1],[-2.5,1],[-2.5,-1]].forEach(([x,s])=>mesh(tabung(.035,.035,1.5,10),B.krom,g,x,1.4,s*.84));mesh(rbox(3.3,.12,1.98,.06),KB.biru,g,-1.1,2.14,0);mesh(rbox(3.36,.05,2.03,.02),B.emas,g,-1.1,2.07,0);
  [-.5,-1.3,-2.1].forEach(x=>{mesh(rbox(.46,.16,1.6,.06),bhn('#F3E3C3'),g,x,.86,0);mesh(rbox(.12,.52,1.6,.05),bhn('#F3E3C3'),g,x-.22,1.16,0,{rot:[0,0,.12]});});
  /* motor tempel */
  mesh(rbox(.5,.55,.5,.16,4),KB.sudut,g,-3.32,.95,0);mesh(rbox(.2,.9,.22,.06),KB.sudut,g,-3.3,.3,0);mesh(rbox(.52,.07,.52,.03),KB.emas,g,-3.32,.86,0);
  /* pelampung */
  [-1,1].forEach(s=>{const r=grup(g,-1.0,.86,s*1.06);for(let i=0;i<8;i++){const a=new THREE.TorusGeometry(.24,.075,10,8,PI/4);mesh(a,i%2?B.putih:bhn('#F2603A',{roughness:.5}),r,0,0,0,{rot:[0,0,i*PI/4],tb:1});}});return g;}
