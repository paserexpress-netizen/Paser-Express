/* == CAHAYA: matahari berpiringan + langit setengah bola, diacak tiap sampel ============= */
const SUN=new THREE.DirectionalLight(C('#FFF1DC'),1.75),SKY=new THREE.DirectionalLight(C('#DCE9FF'),1.15),HEM=new THREE.HemisphereLight(C('#F4F8FF'),C('#C9D6EE'),.34);
[SUN,SKY].forEach((l,i)=>{l.castShadow=true;l.shadow.mapSize.set(i?1024:2048,i?1024:2048);l.shadow.bias=-.0006;l.shadow.normalBias=.022;S3.add(l,l.target);});S3.add(HEM);
const BYG=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-PI/2),new THREE.ShadowMaterial({color:C('#0B2A5B'),opacity:.34}));BYG.receiveShadow=true;BYG.visible=false;S3.add(BYG);
/* bayangan memudar melingkar supaya tidak terpotong di tepi gambar */
const uPd={value:new THREE.Vector4(0,0,2,1.2)};BYG.material.onBeforeCompile=sh=>{sh.uniforms.uPd=uPd;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvXZ=(modelMatrix*vec4(position,1.)).xz;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vXZ;uniform vec4 uPd;').replace('#include <fog_fragment>','gl_FragColor.a=max(0.,gl_FragColor.a-.012)*(1.-smoothstep(uPd.w,1.,length((vXZ-uPd.xy)/vec2(uPd.z))));');};
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
function atur(l,dir,c,R){l.position.copy(c).addScaledVector(dir,40);l.target.position.copy(c);const k=l.shadow.camera;k.left=k.bottom=-R;k.right=k.top=R;k.near=40-R*2;k.far=40+R*2;k.updateProjectionMatrix();}
/* satu gambar: rata-rata n sampel */
function jepret(o,n){const c=V3(...(o.pusat||[0,1.2,0])),R=o.R||4.6,sd=V3(...(o.sun||[-.62,1.15,.72])).normalize();const a=V3(-sd.z,0,sd.x).normalize(),b=a.clone().cross(sd);SUN.intensity=o.kSun||1.86;SKY.intensity=o.kSky||1.05;HEM.intensity=o.kHem||.27;
 REN.setRenderTarget(ACC);REN.setClearColor(0,0);REN.clear(true,true,true);mTambah.uniforms.k.value=1/n;mTambah.uniforms.t.value=RT.texture;
 for(let i=0;i<n;i++){const u=halton(i+1,2),v=halton(i+1,3),p=halton(i+1,5),q=halton(i+1,7),s=halton(i+1,11),t=halton(i+1,13);
  const r=Math.sqrt(p)*(o.lunak||.17),f=q*PI*2;atur(SUN,sd.clone().addScaledVector(a,Math.cos(f)*r).addScaledVector(b,Math.sin(f)*r).normalize(),c,R);
  const z=Math.sqrt(1-s*.86),w=Math.sqrt(1-z*z),h=t*PI*2;atur(SKY,V3(Math.cos(h)*w,z,Math.sin(h)*w),c,R);
  cam.setViewOffset(W,H,(u-.5)*1.25,(v-.5)*1.25,W,H);cam.updateProjectionMatrix();
  REN.setRenderTarget(RT);REN.clear(true,true,true);REN.render(S3,cam);REN.setRenderTarget(ACC);QM.material=mTambah;REN.render(QS,QC);}
 mAkhir.uniforms.t.value=ACC.texture;mAkhir.uniforms.ex.value=o.ex||1;mAkhir.uniforms.sat.value=o.sat||1.1;QM.material=mAkhir;REN.setRenderTarget(null);REN.clear(true,true,true);REN.render(QS,QC);cam.clearViewOffset();}
/* kamera: arah (azimut, elevasi) dalam derajat, mengitari titik bidik */
function bidik(o){const az=(o.az||0)*PI/180,el=(o.el==null?24:o.el)*PI/180,t=V3(...(o.ke||[0,1.2,0])),d=o.jarak||24;if(o.orto){const h=o.orto/2,w=h*W/H;cam=new THREE.OrthographicCamera(-w,w,h,-h,1,400);}else cam=new THREE.PerspectiveCamera(o.fov||20,W/H,1,400);
 cam.position.set(t.x+Math.sin(az)*Math.cos(el)*d,t.y+Math.sin(el)*d,t.z+Math.cos(az)*Math.cos(el)*d);if(el>1.55)cam.up.set(1,0,0);cam.lookAt(t);cam.updateMatrixWorld();}
const bersih=g=>{g.traverse(o=>{if(o.isSprite)o.visible=false;});return g;};
/* == DAFTAR ASET ========================================================================= */
const KOTA=(buat,o={})=>()=>{const g=buat();g.visible=true;bersih(g);return Object.assign({g,ke:[0,1.12,0],el:23,az:0,jarak:30,fov:15.6,putar:1,pusat:[0,1.2,0],R:4.9,alasBayang:-.385,op:.34,pudar:[.35,-.1,4.3,.62]},o);};
const ASET={
 'kota-grogot':KOTA(()=>{PR0.position.set(.15,.1,.02);PR0.rotation.y=.12;PR0.scale.setScalar(1.25);tanam(G0,[[-2.3,.9,.26,4],[2.3,.8,.28,4],[-.75,-2.25,.4,1],[.7,-2.3,.42,2],[-2.5,-.75,.32,1],[2.52,.2,.28,2]]);PH0.forEach(m=>{m.scale.setScalar(m.s0);});return G0;},{ke:[0,1.32,0]}),
 'kota-balikpapan':KOTA(()=>{SWT.forEach(m=>m.scale.setScalar(m.s0));PR2.position.set(.9,.24,1.75);PR2.rotation.y=-.25;PR2.scale.setScalar(1.3);const p=PRH(G2,'#E5484D');p.position.set(-1.0,.24,2.05);p.scale.setScalar(1.05);p.rotation.y=.3;return G2;},{ke:[0,1.5,0]}),
 'kota-samarinda':KOTA(()=>{PR3.position.set(-.2,.24,2.28);PR3.scale.setScalar(1.05);tanam(G3,[[-2.4,-.75,.3,1],[2.4,-.85,.3,0],[-1.45,.12,.24,4],[1.45,.1,.24,4],[-1.0,-2.2,.4,2],[1.1,-2.2,.42,1]]);return G3;},{ke:[0,1.45,0]}),
 'kota-penajam':KOTA(kotaPenajam,{ke:[0,.95,0]}),
 'kota-batukajang':KOTA(kotaBatuKajang,{ke:[0,1.0,0]}),
 'kota-banjarmasin':KOTA(kotaBanjarmasin,{ke:[0,1.35,0]}),
 'jembatan':KOTA(()=>{kabel1(1);JMR.forEach(m=>m.visible=false);return G1;},{ke:[0,1.5,0]}),
};
