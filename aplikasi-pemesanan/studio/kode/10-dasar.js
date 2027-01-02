/* == 1. DASAR ======================================================================== */
const SIAP={font:true};
const PI=Math.PI,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h).convertSRGBToLinear();
const F=(w,u,i='')=>`${i}${w} ${u}px Montserrat, 'Noto Color Emoji'`;
const NAVY='#0B2A5B',BIRU='#1E6FE0',BIRU2='#5BB4FF',EMAS='#F5B82E',EMAS2='#FFD66B';
const REN=new THREE.WebGLRenderer({antialias:false,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
REN.setPixelRatio(1);REN.setSize(W,H);document.body.appendChild(REN.domElement);REN.shadowMap.enabled=true;REN.shadowMap.type=THREE.PCFSoftShadowMap;REN.setClearColor(0x000000,0);REN.autoClear=false;
const LF=THREE.LinearFilter;REN.getContext().getExtension('EXT_float_blend');
const RT=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,minFilter:LF,magFilter:LF,stencilBuffer:true});
const ACC=new THREE.WebGLRenderTarget(W,H,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});
const QS=new THREE.Scene(),QC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),QM=new THREE.Mesh(new THREE.PlaneGeometry(2,2));QM.frustumCulled=false;QS.add(QM);
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mTambah=new THREE.ShaderMaterial({uniforms:{t:{value:null},k:{value:1}},vertexShader:VS,fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(min(max(c.rgb,0.),6.),clamp(c.a,0.,1.))*k;}',depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor});
const mAkhir=new THREE.ShaderMaterial({uniforms:{t:{value:null},ex:{value:1},sat:{value:1.1}},vertexShader:VS,fragmentShader:`uniform sampler2D t;uniform float ex,sat;varying vec2 v;
 vec3 netral(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
 vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
 void main(){vec4 a=texture2D(t,v);vec3 c=a.a>1e-4?a.rgb/a.a:vec3(0.);c=srgb(clamp(netral(max(c*ex,0.)),0.,1.));float l=dot(c,vec3(.299,.587,.114));c=clamp(mix(vec3(l),c,sat),0.,1.);gl_FragColor=vec4(c,clamp(a.a,0.,1.));}`,depthTest:false,depthWrite:false,blending:THREE.NoBlending});

const S3=new THREE.Scene();let cam=new THREE.PerspectiveCamera(24,W/H,1,400);
/* --- tekstur kanvas & peta pantul --- */
const TXS=[];   /* dilukis ulang setelah font termuat */
function tex(w,h,lukis,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');lukis(x,w,h);const t=new THREE.CanvasTexture(c);if(!SIAP.font)TXS.push(()=>{x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.save();lukis(x,w,h);x.restore();t.needsUpdate=true;});if(!o.linear)t.encoding=THREE.sRGBEncoding;
  t.anisotropy=8;if(o.ulang){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...o.ulang);}t.x2=x;return t;}
const ENV=(()=>{const t=tex(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);[[0,'#8FB6F5'],[.38,'#CFE0FF'],[.5,'#FFE6C4'],[.52,'#7A7F92'],[1,'#3A4260']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,w,h);
    const k=(a,b,c,d,f,op)=>{x.save();x.filter='blur(14px)';x.globalAlpha=op;x.fillStyle=f;x.fillRect(a,b,c,d);x.restore();};k(120,60,220,110,'#FFFFFF',1);k(560,40,300,80,'#FFFFFF',.95);k(430,150,60,80,'#FFFFFF',.8);k(880,150,90,70,'#FFE2B0',.9);k(0,0,w,30,'#FFFFFF',.7);});
  t.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(REN),r=p.fromEquirectangular(t).texture;p.dispose();return r;})();
/* --- bahan --- */
const bhn=(h,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:C(h),roughness:.55,metalness:0,envMap:ENV,envMapIntensity:.42},o));
const lmb=(h,o={})=>new THREE.MeshLambertMaterial(Object.assign({color:C(h)},o));
const nyala=(h,k=1,o={})=>new THREE.MeshBasicMaterial(Object.assign({color:C(h).multiplyScalar(k)},o));
/* bahan untuk balon, judul, dan kartu: terang tetap di segala waktu, bayangan mengikuti lekuk */
const TX_MC=tex(256,256,(x,w,h)=>{const g=x.createRadialGradient(120,108,8,128,128,132);g.addColorStop(0,'#FFFFFF');g.addColorStop(.46,'#FFFFFF');g.addColorStop(.72,'#CBD6EC');g.addColorStop(1,'#6F82AE');x.fillStyle=g;x.fillRect(0,0,w,h);const k=x.createRadialGradient(70,46,2,70,46,54);k.addColorStop(0,'rgba(255,255,255,.95)');k.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=k;x.fillRect(0,0,w,h);});
const mcp=(h,o={})=>new THREE.MeshMatcapMaterial(Object.assign({color:C(h),matcap:TX_MC,fog:false},o));
function mesh(g,m,par,x=0,y=0,z=0,o={}){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.castShadow=!o.tb;a.receiveShadow=!o.tt;if(o.rot)a.rotation.set(...o.rot);if(o.s)a.scale.set(...o.s);if(par)par.add(a);return a;}
const grup=(par,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);if(par)par.add(g);return g;};
/* --- alat bentuk --- */
function rbox(w,h,d,r=.1,s=3){const n=s*2+1,g=new THREE.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,N=g.attributes.normal,hs=.5/n;r=Math.min(r,w/2,h/2,d/2);const b=[w/2-r,h/2-r,d/2-r],v=V3();
  for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)];v.set(...q.map(a=>a-Math.sign(a)*hs)).normalize();p.setXYZ(i,...q.map((a,j)=>b[j]*Math.sign(a)+v.getComponent(j)*r));N.setXYZ(i,v.x,v.y,v.z);}
  /* UV mengikuti posisi supaya tekstur tidak melar */
  const U=g.attributes.uv,m=(n+1)*(n+1);for(let i=0;i<p.count;i++){const f=i/m|0,X=p.getX(i)/w,Y=p.getY(i)/h,Z=p.getZ(i)/d;U.setXY(i,...[[.5-Z,Y+.5],[Z+.5,Y+.5],[X+.5,.5-Z],[X+.5,Z+.5],[X+.5,Y+.5],[.5-X,Y+.5]][f]);}return g;}
const bubut=(L,n=28)=>new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(...p)),n);
const tabung=(r1,r2,h,n=20)=>new THREE.CylinderGeometry(r1,r2,h,n);
const bola=(r,a=24,b=16)=>new THREE.SphereGeometry(r,a,b);
function halus(g,der=46){if(g.index)g=g.toNonIndexed();const p=g.attributes.position,n=p.count,cs=Math.cos(der*PI/180),fn=[],fu=[],m=new Map(),a=V3(),b=V3(),c=V3();const key=i=>Math.round(p.getX(i)*5e3)+','+Math.round(p.getY(i)*5e3)+','+Math.round(p.getZ(i)*5e3);
  for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const f=b.sub(a).clone().cross(c.sub(a));fn.push(f);fu.push(f.clone().normalize());for(let j=0;j<3;j++){const k=key(i+j);if(!m.has(k))m.set(k,[]);m.get(k).push(i/3);}}
  const N=new Float32Array(n*3),s=V3();for(let i=0;i<n;i++){const f=i/3|0;s.set(0,0,0);m.get(key(i)).forEach(k=>{if(fu[f].dot(fu[k])>=cs)s.add(fn[k]);});if(s.lengthSq()<1e-20)s.copy(fu[f]);s.normalize().toArray(N,i*3);}
  g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g;}
const ekstrud=(s,d,bt=.05,bs=.05,sg=3,cs=8)=>halus(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:bt>0,bevelThickness:bt,bevelSize:bs,bevelSegments:sg,curveSegments:cs}));
function bentuk(f){const s=new THREE.Shape();f(s);return s;}
const persegi=(w,h,r)=>bentuk(s=>{const x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);});
/* benda gembung dari garis luar (bintang balon, hati): pusat menggelembung, tepi membulat */
function gembung(L,h,M=9){const n=L.length,P=[],I=[];for(const sd of[1,-1])for(let j=0;j<=M;j++)for(let i=0;i<n;i++){const r=Math.sin(j/M*PI/2);P.push(L[i][0]*r,L[i][1]*r,sd*h*Math.pow(Math.max(0,1-Math.pow(r,2.3)),.55));}
  for(let q=0;q<2;q++)for(let j=0;j<M;j++)for(let i=0;i<n;i++){const o=q*(M+1)*n,a=o+j*n+i,b=o+j*n+(i+1)%n,c=a+n,d=b+n;q?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  /* sambung normal di tepi supaya tidak ada garis patah */
  const N=g.attributes.normal,o=(M+1)*n;for(let i=0;i<n;i++){const a=M*n+i,b=o+a,v=V3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),0).normalize();N.setXYZ(a,v.x,v.y,0);N.setXYZ(b,v.x,v.y,0);}return g;}
function garisBintang(R=1,r=.56,n=120,lb=.1){const L=[],b=r*Math.sin(PI/5),a=r*Math.cos(PI/5);for(let i=0;i<n;i++){const th=PI/2+i/n*PI*2;let f=((i/n*5+.5)%1-.5)*2*PI/5;const m=PI/5,s=Math.sqrt(f*f+lb*lb)-lb*.55,u=m-(Math.sqrt((m-s)*(m-s)+lb*lb*.6)-lb*.35),fi=clamp(u,0,m);
    const q=R*b/(b*Math.cos(fi)+(R-a)*Math.sin(fi));L.push([Math.cos(th)*q,Math.sin(th)*q]);}return L;}
function garisHati(R=1,n=96){const L=[];for(let i=0;i<n;i++){const t=i/n*PI*2;L.push([-(16*Math.pow(Math.sin(t),3))/17*R,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+1.5)/17*R]);}return L;}
/* gabung banyak geometri jadi satu, warna per bagian (untuk InstancedMesh) */
function gabung(L){const P=[],N=[],K=[],I=[];let o=0;L.forEach(([g,h,m,h2])=>{g=g.clone();if(m)g.applyMatrix4(m);const p=g.attributes.position,n=g.attributes.normal,c=C(h),c2=h2?C(h2):c;g.computeBoundingBox();const y0=g.boundingBox.min.y,y1=g.boundingBox.max.y;
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const k=(p.getY(i)-y0)/Math.max(1e-5,y1-y0);K.push(lerp(c.r,c2.r,k),lerp(c.g,c2.g,k),lerp(c.b,c2.b,k));}
    if(g.index)for(let i=0;i<g.index.count;i++)I.push(o+g.index.getX(i));else for(let i=0;i<p.count;i++)I.push(o+i);o+=p.count;});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);return g;}
const M4=(x=0,y=0,z=0,s=1,rx=0,ry=0,rz=0)=>{const S=Array.isArray(s)?s:[s,s,s];return new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V3(...S));};
/* --- huruf timbul --- */
const _H={};
function geoHuruf(k,uk,tb,bv){const id=[k,uk,tb,bv].join();if(_H[id])return _H[id];const o=HURUF3.G[k].split(' '),sp=new THREE.ShapePath();let i=0;const n=()=>+o[i++];
  while(i<o.length){const a=o[i++];if(a==='m'){const x=n(),y=n();sp.moveTo(x,y);}else if(a==='l'){const x=n(),y=n();sp.lineTo(x,y);}else if(a==='q'){const x=n(),y=n(),p=n(),r=n();sp.quadraticCurveTo(p,r,x,y);}}
  const s=uk/1000,g=ekstrud(sp.toShapes(),tb/s,bv/s,bv*.7/s,3,5);g.scale(s,s,s);return _H[id]=g;}
function huruf3(teks,uk,tb,bv,bahan,sisi){const T=HURUF3.T[teks],g=new THREE.Group();g.lebar=T.w*uk;g.tinggi=T.cap*uk;g.huruf=T.g.map(([k,x])=>{const m=new THREE.Mesh(geoHuruf(k,uk,tb,bv),bahan);const h=new THREE.Group();h.position.set(x*uk-g.lebar/2,0,0);h.x0=h.position.x;m.castShadow=true;m.receiveShadow=true;h.add(m);g.add(h);return h;});return g;}
/* --- kilau lembut (sprite) --- */
const TX_KILAU=tex(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.42)');g.addColorStop(.6,'rgba(255,255,255,.09)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
function kilau(par,h,s,x=0,y=0,z=0,op=1){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:TX_KILAU,color:C(h),transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.scale.set(s,s,1);m.position.set(x,y,z);par.add(m);return m;}
