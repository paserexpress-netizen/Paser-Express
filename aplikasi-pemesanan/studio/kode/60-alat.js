const cPutih=bhn('#FFF4E0',{roughness:.3,envMapIntensity:.6}),cNavy=bhn('#123063',{roughness:.35,envMapIntensity:.6});
const papanT=(par,w,h,x,y,z,lukis,o={})=>{const g=grup(par,x,y,z);mesh(rbox(w+.16,h+.16,.14,.07),o.bingkai||B.emas,g,0,0,-.03);const m=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex(Math.round(w*300),Math.round(h*300),lukis)}),g,0,0,.05,{tb:1,tt:1});g.muka=m;return g;};
const tulis=(bg,fg,L)=>(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';L.forEach(([s,y,u,c,b])=>{let q=u;x.font=F(b||900,q);while(x.measureText(s).width>w*.9){q-=3;x.font=F(b||900,q);}x.fillStyle=c||fg;x.fillText(s,w/2,h*y);});};
const pulau=(g,atas,sisi,r=2.2)=>{mesh(tabung(r,r-.1,.24,64),bhn(sisi,{roughness:.8}),g,0,.12,0);mesh(tabung(r-.02,r,.06,64),bhn(atas,{roughness:.85,envMapIntensity:.2}),g,0,.26,0);};
const LANT=.44;
const pohonK=(g,x,z,s,v=0)=>mesh(v===3?G_SAWIT:G_POHON[v],new THREE.MeshLambertMaterial({vertexColors:true,side:v===3?THREE.DoubleSide:THREE.FrontSide}),g,x,LANT-.02,z,{s:[s,s,s]});
