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
