/* rw_real.js - Real World "real city" look (job 1223-0821). Sky photo + scanned materials, facades with rooms behind the glass, baked sun shade,
   raised pavements, leaf-card trees, everyday traffic, people. rw.js owns the loop and calls in here; if these files cannot load, or ?city=old
   is in the address, rw.js draws the earlier city instead. Draw code only: nothing here touches the sim, colliders or driving.
   Every texture is CC0 (Poly Haven) or our own work: see tools/realworld/cityreal/SOURCES.md. */
(function(){
"use strict";
const R={A:null,v:1};window.RWR=R;
const DIR=()=>(window.GP_RW?GP_RW.dir:"assets/realworld/")+"city/",Q=()=>"?v="+((window.GP_RW&&GP_RW.v)||1);
R.want=function(){try{return new URLSearchParams(location.search).get("city")!=="old";}catch(e){return true;}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* ---------- loading: 3 tries per file, progress by bytes ---------- */
const FILES={"kit.bin":1402,"kit.json":6,"lots.json":292,"env.rgbe":128,"sky.webp":141,"shade.png":160,"open.png":60,"basis_transcoder.wasm":500,brick_a:196,brick_n:67,conc_a:145,conc_n:25,glassA_a:15,glassA_n:5,glassB_a:17,glassB_n:8,panel_a:137,panel_n:20,stone_a:143,stone_n:50,tan_a:201,tan_n:71,white_a:169,white_n:68,street_a:434,street_n:112,roadA_a:218,roadA_n:96,roadB_a:141,walk_a:192,walk_n:32,plaza_a:65,plaza_n:26,grass_a:80,leaf_a:281,bark_a:20,veh_a:158,veh_m:65};
const TOTAL=Object.values(FILES).reduce((a,b)=>a+b,0);
async function get(f,type){for(let i=0;;i++){try{const c=typeof AbortController!=="undefined"?new AbortController():null,t=c&&setTimeout(()=>c.abort(),30000);const r=await fetch(DIR()+f+Q(),c?{signal:c.signal}:{});if(!r.ok)throw new Error(f+" "+r.status);const o=await r[type]();if(t)clearTimeout(t);return o;}catch(e){if(i>=2)throw e;await wait(500*(i+1));}}}
function img(f){return get(f,"blob").then(b=>new Promise((ok,no)=>{const u=URL.createObjectURL(b),i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(f));i.src=u;}));}
async function script(f){for(let i=0;;i++){try{return await new Promise((ok,no)=>{const e=document.createElement("script");e.src=DIR()+f+Q();e.onload=ok;e.onerror=()=>{e.remove();no(new Error(f));};document.head.appendChild(e);});}catch(e){if(i>=2)throw e;await wait(500*(i+1));}}}
function basis(){if(R._bs)return R._bs;return R._bs=Promise.all([get("basis_transcoder.wasm","arrayBuffer"),window.BASIS?1:script("basis_transcoder.js")])
  .then(([w])=>new Promise((ok,no)=>{const M={wasmBinary:w,onRuntimeInitialized(){M.initializeBasis();setTimeout(()=>ok({M}),0);},onAbort:no};window.BASIS(M);})).catch(e=>{R._bs=null;throw e;});}
function gpuFmt(){if(R._gf)return R._gf;const T=THREE,g=document.createElement("canvas").getContext("webgl2"),x=n=>!!(g&&g.getExtension(n));
  const f=x("WEBGL_compressed_texture_astc")?[10,T.RGBA_ASTC_4x4_Format,"astc"]:x("EXT_texture_compression_bptc")?[6,T.RGBA_BPTC_Format,"bc7"]:x("WEBGL_compressed_texture_s3tc")?[3,T.RGBA_S3TC_DXT5_Format,"dxt5"]:x("WEBGL_compressed_texture_etc")?[1,T.RGBA_ETC2_EAC_Format,"etc2"]:[13,T.RGBAFormat,"rgba"];
  const l=g&&g.getExtension("WEBGL_lose_context");if(l)l.loseContext();return R._gf=f;}
function transcode(M,buf,name){const T=THREE,k=new M.KTX2File(new Uint8Array(buf));if(!k.isValid()||!k.startTranscoding()){k.close();k.delete();throw new Error("bad texture "+name);}
  const[tf,f,kind]=gpuFmt(),w=k.getWidth(),h=k.getHeight(),mips=[];for(let l=0,n=k.getLevels();l<n;l++){const d=new Uint8Array(k.getImageTranscodedSizeInBytes(l,0,0,tf)),i=k.getImageLevelInfo(l,0,0);k.transcodeImage(d,l,0,0,tf,0,-1,-1);mips.push({data:d,width:i.origWidth,height:i.origHeight});}k.close();k.delete();
  let t;if(kind==="rgba"){t=new T.DataTexture(mips[0].data,w,h,T.RGBAFormat);t.mipmaps=mips;}else t=new T.CompressedTexture(mips,w,h,f,T.UnsignedByteType);
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.generateMipmaps=false;t.needsUpdate=true;t.name=name;return t;}
R._x={get,basis,transcode};   // the people (rw_people.js) come through the same door
R.load=function(prog){if(R.A)return Promise.resolve(R.A);if(R._p)return R._p;let done=0;const tick=f=>{done+=FILES[f];R.progress=done/TOTAL;if(prog)prog(R.progress);};const A={tex:{}};
  const tx=(i,o)=>{const t=new THREE.Texture(i);t.flipY=false;Object.assign(t,o||{});t.needsUpdate=true;return t;};
  const jobs=[get("kit.bin","arrayBuffer").then(b=>{A.bin=b;tick("kit.bin");}),get("kit.json","json").then(b=>{A.ix=b;tick("kit.json");}),get("lots.json","json").then(b=>{A.lots=b;tick("lots.json");}),get("env.rgbe","arrayBuffer").then(b=>{A.env=b;tick("env.rgbe");}),
    img("sky.webp").then(i=>{A.sky=tx(i,{generateMipmaps:false,minFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping});tick("sky.webp");}),
    img("shade.png").then(i=>{A.shade=tx(i,{generateMipmaps:false,minFilter:THREE.LinearFilter,format:THREE.LuminanceFormat});tick("shade.png");}),
    img("open.png").then(i=>{A.open=tx(i,{generateMipmaps:false,minFilter:THREE.LinearFilter,format:THREE.LuminanceFormat});tick("open.png");})];
  const bs=basis().then(b=>{tick("basis_transcoder.wasm");return b.M;});let q=Promise.resolve();
  Object.keys(FILES).filter(f=>!f.includes(".")).forEach(f=>{const b=get(f+".ktx2","arrayBuffer");jobs.push(b.then(()=>tick(f)));q=q.then(()=>Promise.all([bs,b])).then(([M,d])=>{A.tex[f]=transcode(M,d,f);return wait(0);});});
  jobs.push(q);return R._p=Promise.all(jobs).then(()=>{R.A=A;R._p=null;return A;},e=>{R._p=null;throw e;});};
/* kit geometry: quantised in the file, floats on the GPU */
R.geo=function(n){const T=THREE,A=R.A,k=A.ix[n],b=A.bin,g=new T.BufferGeometry(),P=new Int16Array(b,k.p,k.n*4),N=new Int8Array(b,k.nr,k.n*4),p=new Float32Array(k.n*3),nn=new Float32Array(k.n*3);
  for(let i=0;i<k.n;i++)for(let j=0;j<3;j++){p[i*3+j]=P[i*4+j]/32767*k.s;nn[i*3+j]=N[i*4+j]/127;}
  g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("normal",new T.BufferAttribute(nn,3));g.setAttribute("uv",new T.BufferAttribute(new Uint16Array(b,k.uv,k.n*2).slice(),2,true));g.setAttribute("aX",new T.BufferAttribute(new Float32Array(b,k.x,k.n*k.xs).slice(),k.xs));g.setIndex(new T.BufferAttribute(new Uint16Array(b,k.i,k.t).slice(),1));return g;};

/* ---------- light shared by every material: baked sun shade, open-sky factor, sky-coloured haze ---------- */
const C3=(r,g,b)=>new THREE.Color(r,g,b);
R.LOOK={sun:[1.0,0.89,0.72],sunI:2.95,env:2.0,amb:2.9,exp:1.04,hazeK:0.00052,sky:1.0};
const HEAD=`varying vec3 vWP;varying vec3 vWN;uniform sampler2D tShade,tOpen,tNz;uniform vec4 uBox;uniform vec3 uHzA,uHzS,uSunV;uniform float uHzK,uDet,uWet,uDusk,uEnvK,uSunK,uHK;uniform vec3 uHL;uniform vec2 uHD;float rwS,rwO;uniform vec3 uAm[4];
vec3 rwAmb(vec3 n){float s=0.5+0.5*dot(n.xz,normalize(uSunV.xz));return uAm[0]*max(n.y,0.0)+uAm[1]*max(-n.y,0.0)+mix(uAm[3],uAm[2],s)*(1.0-abs(n.y));}
vec3 sL(vec3 c){return pow(max(c,vec3(0.0)),vec3(2.2));}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return textureLod(tNz,(i+f+0.5)/256.0,0.0).r;}
float rwSunAt(vec3 p,vec3 n){vec2 u=(p.xz+n.xz*1.3-uBox.xy)/(uBox.zw-uBox.xy);if(u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0)return 1.0;float h=texture2D(tShade,u).r;h=h*h*320.0;return 1.0-smoothstep(p.y+0.6,p.y+5.0,h);}
float rwOpenAt(vec3 p,vec3 n){vec2 u=(p.xz+n.xz*3.0-uBox.xy)/(uBox.zw-uBox.xy);if(u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0)return 1.0;return mix(texture2D(tOpen,u).r,1.0,smoothstep(0.0,60.0,p.y)*0.8);}
vec3 rwBeam(vec3 p,vec3 n){if(uHK<0.01)return vec3(0.0);vec3 d=p-uHL;float a=dot(d.xz,uHD);if(a<0.3||a>75.0)return vec3(0.0);float l=abs(d.x*uHD.y-d.z*uHD.x),w=l/(1.0+a*0.26),v=max(0.0,p.y-0.8-a*0.012)/(0.4+a*0.045);return vec3(1.0,0.93,0.80)*uHK*smoothstep(1.0,13.0,a)*(1.0-smoothstep(20.0,75.0,a))*exp(-w*w*1.5-v*v)*mix(1.0,0.35+0.65*clamp(dot(n,-normalize(d)),0.0,1.0),step(n.y,0.5));}
vec3 rwHaze(vec3 c){vec3 d=vWP-cameraPosition;float L=length(d);float f=1.0-exp(-pow(L*uHzK,1.35));vec2 q=normalize(d.xz+vec2(1e-4)),s=normalize(uSunV.xz);float t=0.5+0.5*dot(q,s);return mix(c,mix(uHzA,uHzS,t*t),f);}
`;
R.HEAD=HEAD;
/* patch any lit material: o.vh/o.vb = vertex header/body, o.fh = fragment header, o.col/o.rough/o.nrm/o.phys/o.emi = code after the matching chunk */
function wp(S,m,o){if(!m||m.isShaderMaterial||m.userData.rwp)return m;m.userData.rwp=1;o=o||{};const T=THREE,prev=m.onBeforeCompile,pk=m.customProgramCacheKey,pkS=pk===T.Material.prototype.customProgramCacheKey?prev.toString():pk.call(m);
  m.onBeforeCompile=function(sh,r){prev.call(m,sh,r);Object.assign(sh.uniforms,S.RU,o.u||{});let v=sh.vertexShader,f=sh.fragmentShader;
    v="varying vec3 vWP;varying vec3 vWN;\n"+(o.vh||"")+"\n"+v.replace("#include <begin_vertex>","#include <begin_vertex>\n"+(o.vb||""))
      .replace("#include <project_vertex>","#include <project_vertex>\n{vec4 w=vec4(transformed,1.0);vec3 wn=normal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;wn=mat3(instanceMatrix)*wn;\n#endif\nvWP=(modelMatrix*w).xyz;vWN=normalize(mat3(modelMatrix)*wn);}\n"+(o.ve||""));
    if(o.vn)v=v.replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\n"+o.vn);
    f=HEAD+(o.fh||"")+"\n"+f;const add=(c,s)=>{if(s)f=f.replace("#include <"+c+">","#include <"+c+">\n"+s);};
    f=f.replace("void main() {","void main() {\nrwS=rwSunAt(vWP,vWN);rwO=rwOpenAt(vWP,vWN);\n"+(o.head||"")+"\n");
    add("color_fragment",o.col);add("roughnessmap_fragment",o.rough);add("normal_fragment_maps",o.nrm);add("emissivemap_fragment",o.emi);add("lights_physical_fragment",o.phys);
    f=f.replace("#include <lights_fragment_begin>",T.ShaderChunk.lights_fragment_begin.replace(/getDirectionalDirectLightIrradiance\( directionalLight, geometry, directLight \);/,"$&\ndirectLight.color*=rwS;"));
    if(!m.isMeshBasicMaterial)f=f.replace("#include <aomap_fragment>","#include <aomap_fragment>\n"+(m.isMeshStandardMaterial&&(!m.envMap||o.hemi)?"{vec3 wn=inverseTransformDirection(normal,viewMatrix);reflectedLight.indirectDiffuse+=diffuseColor.rgb*rwAmb(wn);"+(o.sheen?"float fr=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),5.0);reflectedLight.indirectSpecular+=mix(uAm[3],uAm[2],0.5+0.5*dot(normalize((vWP-cameraPosition).xz),normalize(uSunV.xz)))*fr*"+o.sheen+";":"")+"}\n":"")+"reflectedLight.indirectDiffuse*=uEnvK;reflectedLight.indirectSpecular*=uEnvK;reflectedLight.directDiffuse+=diffuseColor.rgb*rwBeam(vWP,vWN);reflectedLight.indirectDiffuse*=mix(0.42,1.0,rwO);reflectedLight.indirectSpecular*=mix("+(o.so==null?"0.35":o.so)+",1.0,rwO);\n"+(o.ao||""));
    if(o.hemi)f=f.replace("#include <lights_fragment_maps>","#if defined( RE_IndirectSpecular )\nif(rwG>0.02)radiance+=getLightProbeIndirectRadiance(geometry.viewDir,geometry.normal,material.specularRoughness,maxMipLevel);\n#endif");
    if(o.car&&m.isMeshPhysicalMaterial){add("lights_physical_fragment","material.specularColor*=0.45;");add("color_fragment","diffuseColor.rgb*=0.60;");};
    if(m.isMeshLambertMaterial)f=f.replace("getShadowMask()","(getShadowMask()*rwS)");
    f=f.replace("#include <tonemapping_fragment>",(o.car?"{float mx=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)),sa=1.0-min(gl_FragColor.r,min(gl_FragColor.g,gl_FragColor.b))/max(mx,1e-4);gl_FragColor.rgb/=1.0+1.1*sa*sa*max(0.0,mx-0.22);}\n":"")+"gl_FragColor.rgb=rwHaze(gl_FragColor.rgb);\n#include <tonemapping_fragment>").replace("#include <fog_fragment>","");
    sh.vertexShader=v;sh.fragmentShader=f;};
  m.customProgramCacheKey=()=>"rwr"+(o.key||"")+(m.isMeshLambertMaterial?"L":"")+pkS;m.needsUpdate=true;return m;}
R.wp=wp;
/* ACES as three r128 does it, inverted numerically: the haze colour (before tone mapping) that comes out equal to the photo's horizon */
function aces(c,e){const a=c.map(v=>v*e/0.6),m=(M,v)=>[M[0]*v[0]+M[3]*v[1]+M[6]*v[2],M[1]*v[0]+M[4]*v[1]+M[7]*v[2],M[2]*v[0]+M[5]*v[1]+M[8]*v[2]];let q=m([0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777],a).map(v=>(v*(v+0.0245786)-0.000090537)/(v*(0.983729*v+0.4329510)+0.238081));return m([1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602],q).map(v=>Math.max(0,Math.min(1,v)));}
function invAces(t,e){let x=t.slice();for(let i=0;i<60;i++){const y=aces(x,e);x=x.map((v,k)=>Math.max(1e-4,v*Math.pow((t[k]+1e-3)/(y[k]+1e-3),0.7)));}return x;}
R.uniforms=function(S){const T=THREE,A=R.A,L=R.LOOK,b=A.lots.box,lin=v=>Math.pow(v,2.2);const hz=c=>new T.Vector3().fromArray(invAces(c.map(lin),L.exp));
  if(!A.nz){const d=new Uint8Array(65536),g=RWS.rng(77);for(let i=0;i<65536;i++)d[i]=g()*256;const t=A.nz=new T.DataTexture(d,256,256,T.LuminanceFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;}
  // sky light on matte surfaces: the sky photo summed for up / down / towards the sun / away from it (what the reflection map would give, without sampling it per pixel)
  if(!A.amb){const d=new Uint8Array(A.env),W=256,H=128,th=Math.atan2(A.lots.sun[0],-A.lots.sun[2]),s=[A.lots.sun[0],0,A.lots.sun[2]],q=Math.hypot(s[0],s[2]),D=[[0,1,0],[0,-1,0],[s[0]/q,0,s[2]/q],[-s[0]/q,0,-s[2]/q]],o=D.map(()=>[0,0,0,0]);
    for(let j=0;j<H;j+=2)for(let i=0;i<W;i+=2){const el=(0.5-(j+0.5)/H)*Math.PI,az=((i+0.5)/W-A.lots.skyU)*2*Math.PI+th,v=[Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)],k=(j*W+i)*4,e=d[k+3]?Math.pow(2,d[k+3]-136):0;let c=[d[k]*e,d[k+1]*e,d[k+2]*e];if(el<0)c=[0.085,0.083,0.08];else if(el<0.22)c=[0.13,0.125,0.12];
      D.forEach((n,m)=>{const w=Math.max(0,v[0]*n[0]+v[1]*n[1]+v[2]*n[2])*Math.cos(el);for(let z=0;z<3;z++)o[m][z]+=c[z]*w;o[m][3]+=w;});}
    A.amb=o.map(v=>new T.Vector3(v[0]/v[3],v[1]/v[3],v[2]/v[3]));}
  S.RU={uAm:{value:A.amb.map(v=>v.clone().multiplyScalar(L.amb))},tNz:{value:A.nz},tShade:{value:A.shade},tOpen:{value:A.open},uBox:{value:new T.Vector4(b[0],b[1],b[2],b[3])},uHzA:{value:hz([0.60,0.665,0.70])},uHzS:{value:hz([0.77,0.775,0.75])},uSunV:{value:new T.Vector3().fromArray(A.lots.sun).normalize()},uHzK:{value:L.hazeK},uDet:{value:S.lo?0:1},uWet:{value:0},uDusk:{value:0},uNight:{value:0},uRain:{value:0},uEnvK:{value:1},uSunK:{value:1},uHK:{value:0},uUp:{value:0},uHL:{value:new T.Vector3()},uHD:{value:new T.Vector2(0,1)}};S.hz=hz;};

/* ---------- sky photo + reflections ---------- */
R.sky=function(S){const T=THREE,A=R.A;const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms:{s:{value:A.sky},u0:{value:A.lots.skyU},th:{value:Math.atan2(A.lots.sun[0],-A.lots.sun[2])},uDusk:S.RU.uDusk,uRain:S.RU.uRain,uNight:S.RU.uNight,uUp:S.RU.uUp/* high in the air: haze under the horizon instead of the photo's last row */},
  vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;}",
  fragmentShader:"uniform sampler2D s;uniform float u0,th,uDusk,uRain,uNight,uUp;varying vec3 vP;float hs(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}void main(){vec3 n=normalize(vP);float a=(atan(n.x,-n.z)-th)/6.2831853+u0;vec2 u=vec2(a,clamp(acos(clamp(n.y,0.0,0.99999))/1.5707963,0.002,0.997));vec3 c=texture2D(s,u).rgb;if(uUp>0.0)c=mix(c,vec3(0.60,0.665,0.70),uUp*smoothstep(0.055,-0.004,n.y));float l=dot(c,vec3(0.3,0.59,0.11));c=mix(c,vec3(0.50,0.535,0.565)*(0.78+0.28*l),uRain*0.88);c*=mix(vec3(1.0),mix(vec3(0.93,0.56,0.40),vec3(0.20,0.24,0.40),smoothstep(0.0,0.42,n.y)),uDusk);if(uNight>0.003){float cl=smoothstep(0.18,0.62,l)*(1.0-uRain*0.5);vec3 k=mix(vec3(0.115,0.125,0.165),vec3(0.026,0.036,0.075),smoothstep(0.0,0.5,n.y))*(0.72+0.75*cl);vec3 q=n*190.0,g=floor(q);float r=hs(g);if(r>0.982&&n.y>0.03){vec3 o=vec3(hs(g+1.7),hs(g+4.1),hs(g+7.9))*0.5+0.25;float d=length(q-g-o);k+=vec3(0.86,0.90,1.0)*(1.0-smoothstep(0.06,0.30,d))*(0.40+50.0*(r-0.982))*smoothstep(0.03,0.22,n.y)*(1.0-cl)*(1.0-uRain);}vec3 md=normalize(vec3(-0.52,0.40,0.62));float m=dot(n,md),ang=acos(clamp(m,-1.0,1.0));k+=vec3(0.20,0.23,0.32)*exp(-ang*9.0)*(1.0-0.7*uRain);k=mix(k,vec3(0.88,0.88,0.84),(1.0-smoothstep(0.0185,0.0200,ang))*(1.0-0.9*uRain));c=mix(c,k,uNight);}gl_FragColor=vec4(c,1.0);}"});
  m.userData.rwp=1;const k=new T.Mesh(new T.SphereGeometry(3600,48,24),m);k.frustumCulled=false;k.renderOrder=8;S.scene.add(k);return k;};
R.env=function(S,r){const T=THREE,A=R.A,pm=new T.PMREMGenerator(r),sc=new T.Scene(),d=new Uint8Array(A.env),W=256,H=128,f=new Float32Array(W*H*4);
  for(let i=0;i<W*H;i++){const e=d[i*4+3],k=e?Math.pow(2,e-136):0;f[i*4]=d[i*4]*k;f[i*4+1]=d[i*4+1]*k;f[i*4+2]=d[i*4+2]*k;f[i*4+3]=1;}
  const t=new T.DataTexture(f,W,H,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;
  // the reflections also get a street: road below, a broken skyline round the horizon, so paint and glass mirror a city and not an empty field
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{s:{value:t},u0:{value:A.lots.skyU},th:{value:Math.atan2(A.lots.sun[0],-A.lots.sun[2])},sv:{value:new T.Vector3().fromArray(A.lots.sun)}},vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform sampler2D s;uniform float u0,th;uniform vec3 sv;varying vec3 vP;float h(float n){return fract(sin(n*91.7)*4375.85);}void main(){vec3 n=normalize(vP);float A=atan(n.x,-n.z);float a=fract((A-th)/6.2831853+u0);float el=asin(clamp(n.y,-1.0,1.0));vec2 u=vec2(a,clamp(0.5-el/3.14159265,0.0,1.0));vec3 c=texture2D(s,u).rgb;"+
     "float seg=A*18.0/6.2831853,i=floor(seg);float top=0.10+0.42*h(i)*h(i+7.0);float lit=0.5+0.5*dot(normalize(n.xz),-normalize(sv.xz));vec3 b=mix(vec3(0.045,0.05,0.058),vec3(0.20,0.185,0.165),lit*lit)*(0.6+0.6*h(i+3.0));float win=step(0.45,fract(el*46.0))*0.45;b*=1.0-win;"+
     "if(el<top&&el>0.0)c=b;if(el<=0.0){float q=smoothstep(0.0,-0.5,el);c=mix(vec3(0.12,0.118,0.115),vec3(0.055,0.055,0.058),q);}gl_FragColor=vec4(c,1.0);\n#include <encodings_fragment>\n}"});
  sc.add(new T.Mesh(new T.SphereGeometry(50,64,32),m));const rt=pm.fromScene(sc,0.0);t.dispose();m.dispose();pm.dispose();return rt;};

/* ---------- materials ---------- */
const NW=`vec3 rwN2V(vec3 w){return normalize((viewMatrix*vec4(w,0.0)).xyz);}
`;
const TRIN="vec2 rwXZ=vWP.xz;";
R.mats=function(S,M){const T=THREE,t=R.A.tex,lo=S.lo,E=S.env.texture,std=(o)=>{const m=new T.MeshStandardMaterial(Object.assign({roughness:0.85,metalness:0},o||{}));m.userData.lin=1;m.extensions={derivatives:true};return m;};S.rstd=std;
  const tu=o=>{const u={};for(const k in o)u[k]={value:o[k]};return u;};
  // painted metal, concrete, small parts: vertex colour + a little weather
  const weather="{float w=vn(vWP.xz*0.9+vWP.y*0.7)*0.5+vn(vec2(vWP.x+vWP.z,vWP.y)*2.7)*0.5;diffuseColor.rgb*=0.74+0.34*w;diffuseColor.rgb*=1.0-0.25*smoothstep(0.62,0.8,vn(vec2(vWP.x+vWP.z,vWP.y*0.35)*1.7+3.0));}";
  M.vc=wp(S,std({vertexColors:true,roughness:0.8}),{key:"vc",col:weather});
  M.asph=wp(S,std({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),{key:"asph",sheen:"(0.34+uWet*(0.22+0.50*rwPud))",u:tu({tA:t.roadA_a,tN:t.roadA_n,tB:t.roadB_a}),so:"0.5",vh:"attribute vec2 aRd;varying vec2 vRd;",vb:"vRd=aRd;",fh:NW+"uniform sampler2D tA,tB,tN;varying vec2 vRd;float rwPatch,rwPud;",
    col:`{vec2 p=vWP.xz;float cm=smoothstep(0.42,0.62,vn(p*0.055)*0.6+vn(p*0.17+9.0)*0.4);vec3 fine=sL(texture2D(tB,p*0.41).rgb),a=mix(sL(texture2D(tA,p.yx*0.21,3.5).rgb)*fine/0.0135,sL(texture2D(tA,p*0.25).rgb),cm),a2=sL(texture2D(tA,p.yx*0.083+0.37).rgb),b=sL(texture2D(tB,p*0.333).rgb);float n=vn(p*0.045)*0.6+vn(p*0.21)*0.4;
      vec3 c=a*0.92*mix(vec3(1.0),a2/0.155,0.45);c*=0.80+0.42*n;
      // cut-out repairs: darker, smoother rectangles with a tar edge
      vec2 g=vec2(9.0,13.0),id=floor(p/g),q=(p/g-id)*g;float r=h12(id+3.7);rwPatch=0.0;if(r<0.30){vec2 s=vec2(0.8+2.0*h12(id+9.1),1.0+3.6*h12(id+5.3)),o=vec2(h12(id+1.1),h12(id+2.2))*(g-2.0*s)+s,d=abs(q-o)-s+0.05*vn(p*5.0);float e=max(d.x,d.y);rwPatch=1.0-smoothstep(-0.02,0.03,e);c=mix(c,b*1.9+0.012,rwPatch*0.85);c*=1.0-0.55*(1.0-smoothstep(0.0,0.05,abs(e)));}
      // wheel tracks polished, a dark oil line between them, dirt in the gutter
      float hw=vRd.y;if(hw>0.5){float off=abs((vRd.x-0.5)*2.0*hw),lw=hw<5.0?4.0:3.7,l=mod(off,lw)-lw*0.5;float tr=exp(-pow(abs(l)-0.78,2.0)*14.0);c*=1.0+0.10*tr;c*=1.0-0.24*exp(-l*l*7.0)*(0.5+0.7*vn(vec2(p.x+p.y,p.x-p.y)*0.15));c*=1.0-0.42*smoothstep(hw-0.75,hw-0.05,off)*(0.6+0.6*vn(p*1.3));}
      rwPud=smoothstep(0.60,0.74,vn(p*0.16)*0.65+vn(p*0.53+4.0)*0.35);diffuseColor.rgb=c*vec3(0.60,0.605,0.62)*(1.0-uWet*(0.34+0.26*rwPud));}`,rough:"roughnessFactor=mix(mix(0.80,0.66,rwPatch)-0.08*vn(vWP.xz*0.3),0.30-0.18*rwPud,uWet);",
    nrm:lo?"":"if(uDet>0.5){vec2 q=texture2D(tN,vWP.xz*0.25).ra*2.0-1.0;q*=0.9*(1.0-0.6*rwPatch)*(1.0-uWet*(0.45+0.5*rwPud));normal=rwN2V(normalize(vec3(q.x,1.0,-q.y)));}"});
  M.mark=wp(S,std({vertexColors:true,roughness:0.7,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}),{key:"mark",col:"{vec2 p=vWP.xz;float w=vn(p*2.3)*0.45+vn(p*9.0)*0.35+vn(p*31.0)*0.2;float fw=length(fwidth(p));if(w>mix(0.71,0.85,smoothstep(0.02,0.2,fw)))discard;diffuseColor.rgb*=vec3(0.66,0.65,0.62)*(0.72+0.4*vn(p*0.8));}"});
  const pad=(key,a,n,sc,mul,ro)=>wp(S,std({polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:0}),{key,u:tu({tA:t[a],tN:n?t[n]:t.walk_n}),fh:NW+"uniform sampler2D tA,tN;",col:`{vec2 p=vWP.xz*${(1/sc).toFixed(4)};vec3 c=sL(texture2D(tA,p).rgb);float n=vn(vWP.xz*0.11)*0.55+vn(vWP.xz*0.43)*0.3+vn(vWP.xz*2.1)*0.15;c*=${mul}*(0.72+0.52*n)*(1.0-0.30*uWet);float st=smoothstep(0.80,0.86,vn(vWP.xz*3.1+7.0));c*=1.0-0.16*st;diffuseColor.rgb=c;}`,rough:"roughnessFactor="+ro+";",nrm:n&&!lo?`if(uDet>0.5){vec2 q=texture2D(tN,vWP.xz*${(1/sc).toFixed(4)}).ra*2.0-1.0;normal=rwN2V(normalize(vec3(q.x,1.0,-q.y)));}`:""});
  M.side=pad("walk","walk_a","walk_n",3,"1.30","0.86");M.plaza=pad("plaza","plaza_a","plaza_n",3.2,"1.30","0.74");M.side.polygonOffsetFactor=-1;M.side.polygonOffsetUnits=-1;M.side.polygonOffset=true;
  const grassCol="{vec2 p=vWP.xz;vec3 g=sL(texture2D(tG,p*0.45).rgb)*0.62+sL(texture2D(tG,p.yx*0.11+0.3).rgb)*0.55;float n=vn(p*0.05)*0.6+vn(p*0.33)*0.4;g=mix(vec3(dot(g,vec3(0.3,0.6,0.1))),g,0.74);g*=mix(vec3(1.02,0.90,0.66),vec3(0.66,0.76,0.62),n)*(0.42+0.42*n);";
  M.grass=wp(S,std({roughness:0.95,envMapIntensity:0.7}),{key:"grass",so:"0.15",u:tu({tG:t.grass_a}),fh:"uniform sampler2D tG;",col:grassCol+"diffuseColor.rgb=g;}"});
  M.ground=wp(S,std({vertexColors:true,roughness:0.93}),{key:"gnd",so:"0.3",u:tu({tG:t.grass_a,tA:t.walk_a}),fh:"uniform sampler2D tG,tA;",col:grassCol+"vec3 c=diffuseColor.rgb;float isG=step(c.r*1.12,c.g)*step(0.5,vWN.y);vec3 w=sL(texture2D(tA,p*0.333).rgb)*1.25*(0.75+0.45*n);diffuseColor.rgb=isG>0.5?g:(vWN.y>0.5&&c.r>0.2?w:c*(0.8+0.3*n));}"});
  M.water=wp(S,std({color:new T.Color(0.022,0.05,0.055),roughness:0.07,envMap:E,envMapIntensity:1.3}),{key:"water",so:"0.8",u:{uT:S.RT={value:0}},fh:NW+"uniform float uT;float wv(vec2 p){return vn(p+vec2(uT*0.5,uT*0.2))+0.5*vn(p*2.3-vec2(uT*0.7,uT*0.4));}",
    nrm:"{vec2 p=vWP.xz*0.35;float d=length(vWP-cameraPosition),k=0.16/(1.0+d*0.012);float a=wv(p),b=wv(p+vec2(0.15,0.0)),c=wv(p+vec2(0.0,0.15));normal=rwN2V(normalize(vec3((a-b)*k*6.0,1.0,(a-c)*k*6.0)));}",phys:"material.specularColor=vec3(0.045);"});
  M.stone=wp(S,std({color:new T.Color(0.36,0.33,0.28)}),{key:"vc",col:weather});M.conc=wp(S,std({color:new T.Color(0.40,0.39,0.36)}),{key:"vc",col:weather});M.steel=wp(S,std({color:new T.Color(0.32,0.34,0.36),roughness:0.4,metalness:0.7,envMap:E}));
  M.pole=wp(S,std({color:new T.Color(0.05,0.057,0.065),roughness:0.5}));M.white=wp(S,std({color:new T.Color(0.7,0.69,0.65)}));
  // facades: photo-scanned wall + frames; real rooms (ray-traced boxes) behind the glass
  const fac=(key,a,n,W,H,o)=>wp(S,std({vertexColors:true,envMap:E,envMapIntensity:R.LOOK.env*0.8}),{hemi:1,key:"fac"+(lo?"L":"")+(o.flat||"")+(n?"":"0"),so:"0.55",u:Object.assign(tu({tA:t[a],tN:n?t[n]:null}),{uR:{value:new T.Vector4(W,H,o.D||4.5,o.shop?1:0)},uF:{value:new T.Vector4(o.f0,o.wr,o.lit||0.5,0)}}),
    vh:"attribute vec4 aI;varying vec4 vI;varying vec2 vUv2;attribute vec2 aUv;",vb:"vI=aI;vUv2=aUv;",fh:NW+"uniform float uNight;uniform sampler2D tA,tN;uniform vec4 uR,uF;varying vec4 vI;varying vec2 vUv2;float rwG;vec3 rwRoom;vec3 rwT;",
    col:`{vec4 t=texture2D(tA,vUv2);rwG=clamp(1.0-t.a,0.0,1.0);rwG=smoothstep(0.35,0.75,rwG);rwT=normalize(cross(vec3(0.0,1.0,0.0),vWN));vec3 c=sL(t.rgb);
      float gr=vn(vec2(dot(vWP,rwT)*0.35,vWP.y*0.09)+vI.z*31.0);c*=diffuseColor.rgb*(0.80+0.36*gr);c*=mix(0.72,1.0,smoothstep(0.0,3.0,vWP.y));
      vec2 id=floor(vI.xy);vec2 f=vI.xy-id;float r=h12(id+vI.z*57.0),r2=h12(id*1.7+vI.z*13.0+4.0);rwRoom=vec3(0.018,0.022,0.027);
      vec3 V=vWP-cameraPosition;float dist=length(V);V/=dist;
      ${lo?"":`if(rwG>0.01&&uDet>0.5&&dist<260.0){vec3 d=vec3(dot(V,rwT),V.y,max(0.02,-dot(V,vWN)));vec3 o=vec3(f*uR.xy,0.0);vec3 k=(step(vec3(0.0),d)*uR.xyz-o)/(d+vec3(1e-5));float m=min(min(k.x,k.y),k.z);vec3 h=(o+d*m)/uR.xyz;vec3 wall=mix(vec3(0.30,0.27,0.22),vec3(0.22,0.25,0.27),r2);vec3 q=wall;
        if(k.y<=m){q=d.y>0.0?vec3(0.46,0.45,0.42):vec3(0.13,0.105,0.08);if(d.y>0.0){float li=step(abs(fract(h.x*2.0)-0.5),0.16)*step(abs(fract(h.z*2.0)-0.5),0.30);q+=li*step(1.0-uF.z,r)*vec3(5.0,4.6,3.8);}}
        else if(k.z<=m){float sh=step(0.12,h.x)*step(h.x,0.88)*step(h.y,0.62);if(uR.w>0.5){vec2 s=vec2(h.x*9.0,h.y*7.0);float it=h12(floor(s)+id*7.0);q=mix(wall,mix(vec3(0.42,0.22,0.13),vec3(0.18,0.30,0.34),it)*(0.5+it),sh*step(0.14,fract(s.y))*step(0.1,fract(s.x)));}else q*=1.0-0.45*sh*step(0.5,r2);}
        else q*=0.8;
        float fall=mix(1.0,0.28,h.z)*mix(0.55,1.0,h.y);rwRoom=q*fall*(0.14+0.30*step(1.0-uF.z,r))*(1.0+uR.w*0.9);
        if(uR.w<0.5){float bl=r2*r2*(uF.x>0.15?step(0.72,r2)*0.6:0.75);if(1.0-f.y<bl)rwRoom=vec3(0.20,0.19,0.165)*(0.75+0.25*step(0.5,fract(f.y*uR.y*7.0)));}
        rwRoom=mix(rwRoom,vec3(0.018,0.022,0.027),smoothstep(120.0,260.0,dist));}`}
      diffuseColor.rgb=mix(c,vec3(0.004),rwG);}`,
    rough:"roughnessFactor=mix(uF.y,0.045,rwG);",emi:"totalEmissiveRadiance+=rwRoom*rwG*mix(vec3(1.0),vec3(2.1,1.45,0.80)*(1.0+0.35*uNight),uDusk);",phys:"material.specularColor=mix(material.specularColor,vec3(uF.x)*vec3(0.94,1.0,1.04),rwG);",
    nrm:lo?"":`{vec2 q=vec2(0.0);if(uDet>0.5)q=(texture2D(tN,vUv2).ra*2.0-1.0)*(1.0-rwG);vec2 id=floor(vI.xy*vec2(1.0,1.0)+vec2(0.0,0.0));q+=rwG*(vec2(h12(id+5.0),h12(id+8.0))-0.5)*0.009;normal=rwN2V(normalize(vWN+rwT*q.x+vec3(0.0,1.0,0.0)*q.y));}`});
  const K=R.TILES;M.fc={};for(const k in K){const q=K[k];M.fc[k]=fac(k,k+"_a",k+"_n",q[2]*(q[4]||1),q[3],{f0:q[5]||0.09,wr:q[6]||0.86,lit:0.45});}
  M.fc.street=fac("street","street_a","street_n",8,4.8,{shop:1,D:6,f0:0.07,wr:0.8,lit:1});
  M.fc.roof=wp(S,std({vertexColors:true,roughness:0.95}),{key:"roof",u:tu({tB:t.roadA_a}),fh:"uniform sampler2D tB;",col:"{vec2 p=vWP.xz;vec3 c=sL(texture2D(tB,p*0.17).rgb)/0.16;float n=vn(p*0.13)*0.6+vn(p*0.7)*0.4;diffuseColor.rgb*=mix(vec3(1.0),c,0.6)*(0.62+0.62*n);}"});
  // leaves: scanned leaf cards; light also comes through them; near the camera they dissolve instead of blocking the view
  const wind="{float w=sin(uT*1.3+aX.y+position.x*0.4)*0.035*aX.z;transformed.x+=w;transformed.z+=w*0.6;}";
  M.leafc=wp(S,std({side:T.DoubleSide,roughness:0.62,envMapIntensity:0.9}),{key:"leaf",so:"0.2",u:{tA:{value:t.leaf_a},uT:S.RT,uCar:S.RCar={value:new T.Vector3()}},vh:"attribute vec4 aX;varying vec3 vL;uniform float uT;varying vec2 vUv2;\n#ifdef USE_INSTANCING\nattribute vec3 aTint;\n#endif",vb:wind+"vUv2=uv;vL=vec3(aX.x);\n#ifdef USE_INSTANCING\nvL*=aTint;\n#endif",
    fh:NW+"uniform sampler2D tA;uniform vec3 uCar;varying vec3 vL;varying vec2 vUv2;",
    head:"vec4 lf=texture2D(tA,vUv2);{float mp=max(0.0,log2(max(length(dFdx(vUv2)),length(dFdy(vUv2)))*1024.0));if(lf.a*(1.0+mp*0.28)<0.5)discard;float d=length(vWP-cameraPosition);float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));if(d<7.0&&ig>smoothstep(1.6,7.0,d))discard;}",
    col:"{vec3 g=sL(lf.rgb)*1.12*vL;diffuseColor.rgb=mix(vec3(dot(g,vec3(0.3,0.6,0.1))),g,0.82);}",nrm:"normal=rwN2V(normalize(vWN));",phys:"material.specularColor=vec3(0.025);",
    ao:"{vec3 V=normalize(cameraPosition-vWP);float bk=pow(max(0.0,dot(-V,normalize(uSunV))),2.0)*0.55+max(0.0,-dot(normalize(vWN),normalize(uSunV)))*0.30;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.25,1.35,0.55)*bk*rwS*0.55;reflectedLight.indirectSpecular*=0.0;reflectedLight.directSpecular*=0.4;}"});
  M.bark=wp(S,std({roughness:0.95}),{key:"bark",so:"0.1",u:tu({tA:t.bark_a}),vh:"attribute vec4 aX;varying float vA;varying vec2 vUv2;",vb:"vA=aX.x;vUv2=uv;",fh:"uniform sampler2D tA;varying float vA;varying vec2 vUv2;",col:"diffuseColor.rgb=sL(texture2D(tA,vUv2*vec2(1.0,2.0)).rgb)*vA*0.9;"});
  M.prop=wp(S,std({}),{key:"prop",u:{uClr:S.uClr||(S.uClr={value:0})},head:"{float d=length(vWP-cameraPosition);if(uClr>0.5&&d<3.6)discard;if(d<6.0&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))>smoothstep(2.6,6.0,d)*0.8+0.2)discard;}",vh:"attribute vec4 aX;varying vec4 vX;varying float vPy;",vb:"vX=aX;vPy=position.y;",fh:"uniform float uClr;varying vec4 vX;varying float vPy;",col:"diffuseColor.rgb=vX.rgb*(0.82+0.3*vn(vWP.xz*3.0+vWP.y*2.0));",rough:"roughnessFactor=vX.a;",emi:"if(vPy>6.3)totalEmissiveRadiance+=vec3(1.0,0.80,0.52)*uDusk*3.0*step(0.3,vX.r);"});
  // everyday cars: one paint atlas, instance colour = paint, wheels turn in the vertex shader, brake lamps per car
  const veh=(phys,key)=>{const P={roughness:0.34,envMap:E,envMapIntensity:1.15};const m=phys?new T.MeshPhysicalMaterial(Object.assign(P,{clearcoat:1,clearcoatRoughness:0.04})):new T.MeshStandardMaterial(P);m.userData.lin=1;return wp(S,m,{key,so:"0.6",u:tu({tA:t.veh_a,tM:t.veh_m}),vh:"attribute vec3 aX;attribute vec4 aV;attribute vec2 aW;varying vec4 vV;varying vec3 vQ;varying vec2 vUv2;",
    vn:"if(aX.x>0.5){float s=sin(aV.x),c=cos(aV.x);objectNormal.yz=mat2(c,s,-s,c)*objectNormal.yz;}",vb:"if(aX.x>0.5){float s=sin(aV.x),c=cos(aV.x);transformed.yz=mat2(c,s,-s,c)*(transformed.yz-aX.yz)+aX.yz;}vV=aV;vUv2=uv;vQ=vec3(position.x,position.y,0.0);if(aV.w>1.0&&aX.x<0.5){float z=floor(aV.w),k=fract(aV.w),e=z<1.5?smoothstep(0.55,1.0,position.z/aW.x):z<2.5?smoothstep(0.55,1.0,-position.z/aW.x):(1.0-smoothstep(0.35,0.75,abs(position.z)/aW.x))*smoothstep(0.55,1.0,(z<3.5?1.0:-1.0)*position.x/aW.y);float c=0.55+0.45*sin(position.x*8.0+position.y*11.0+z)*sin(position.z*9.0-position.y*7.0);if(z<2.5){transformed.z-=(z<1.5?1.0:-1.0)*e*k*c*0.55;transformed.y-=e*k*0.10*sign(position.x);}else transformed.x-=(z<3.5?1.0:-1.0)*e*k*c*0.30;vQ.z=e*k;}",
    fh:"uniform sampler2D tA,tM;varying vec4 vV;varying vec3 vQ;varying vec2 vUv2;vec4 vt;vec3 vm;",col:"vt=texture2D(tA,vUv2);vm=texture2D(tM,vUv2).rgb;vec3 rwPt=diffuseColor.rgb;diffuseColor.rgb=mix(sL(vt.rgb),rwPt,vt.a);float rwSc=vQ.z>0.02?smoothstep(0.62-0.4*vQ.z,0.75,vn(vec2((vQ.x+vWP.x+vWP.z)*2.0,vQ.y*38.0)))*min(1.0,vQ.z*2.5):0.0;diffuseColor.rgb=mix(diffuseColor.rgb*(1.0-0.45*vQ.z),vec3(0.16),rwSc*0.8);",
    rough:"roughnessFactor=mix(mix(max(vm.b,0.05),0.33,vt.a),0.65,rwSc);",emi:"{float tail=step(0.25,vm.g)*0.0+smoothstep(0.75,0.9,vm.g),hd=smoothstep(0.3,0.45,vm.g)*(1.0-tail);float ok=vQ.z>0.3?0.12:1.0;totalEmissiveRadiance+=sL(vt.rgb)*(tail*(0.10+vV.y*2.6+uDusk*0.7)+hd*(0.35+uDusk*3.0))*ok;float bl=abs(vV.z)<0.5?0.0:(vV.z>1.5||vV.z*vQ.x<0.0)?step(abs(vQ.x),9.0)*step(0.42,abs(vQ.x)):0.0;totalEmissiveRadiance+=vec3(1.9,0.72,0.02)*bl*max(tail,hd);}",
    phys:"material.specularColor=mix(material.specularColor,vec3(0.075),step(0.5,vm.r));"+(phys?"material.clearcoat*=clamp(vt.a,0.0,1.0);":"")});};
  M.vehN=veh(!lo,"vehN");M.vehF=veh(false,"vehF");
  M.ped=wp(S,std({roughness:0.8}),{key:"ped",so:"0.3",vh:"attribute vec4 aX;attribute vec3 aTop,aLeg,aSkin;attribute vec4 aP;varying vec3 vC;varying float vR;varying vec4 vO;",
    vn:"float pA=0.0;{float p=aX.x;pA=p==1.0?aP.x:p==2.0?-aP.x:p==3.0?-aP.x*0.8:p==4.0?aP.x*0.8+aP.y:0.0;if(pA!=0.0){float s=sin(pA),c=cos(pA);objectNormal.yz=mat2(c,s,-s,c)*objectNormal.yz;}}",
    vb:"if(pA!=0.0){float s=sin(pA),c=cos(pA);vec2 q=vec2(transformed.y-aX.y,transformed.z);if(aX.x<2.5&&q.x<-0.40){float b=max(0.0,-pA)*0.9+0.0,ks=sin(-b),kc=cos(-b);vec2 k=vec2(q.x+0.40,q.y);k=mat2(kc,-ks,ks,kc)*k;q=vec2(k.x-0.40,k.y);}if(aX.x>2.5&&q.x<-0.26){float b=0.35+abs(aP.x)*0.8,ks=sin(b),kc=cos(b);vec2 k=vec2(q.x+0.26,q.y);k=mat2(kc,-ks,ks,kc)*k;k.y=-k.y;q=vec2(k.x-0.26,k.y);}q=mat2(c,s,-s,c)*q;transformed.y=q.x+aX.y;transformed.z=q.y;}{float r=aX.z;vC=(r<0.5?aSkin:r<1.5?aTop:r<2.5?aLeg:r<3.5?vec3(0.02,0.02,0.022):vec3(0.018,0.013,0.01))*aX.w;vR=r<0.5?0.55:0.88;vO=vec4(position,r);}",
    fh:"varying vec3 vC;varying float vR;varying vec4 vO;",col:"diffuseColor.rgb=vC;if(vO.w>0.5&&vO.w<2.5){vec2 q=vec2(vO.x*7.0+vO.z*9.0,vO.y*(vO.w<1.5?13.0:9.0)+vO.x*8.0);float f=vn(q)*0.65+vn(q*2.7)*0.35;diffuseColor.rgb*=0.62+0.62*f;if(vO.w<1.5&&vO.y<1.03&&abs(vO.x)<0.17)diffuseColor.rgb*=0.72;}",rough:"roughnessFactor=vR;"});
  return M;};
/* tile: [bays, floors in the picture, bay m, floor m, bays per room, glass mirror, wall roughness] */
R.TILES={glassA:[4,2,1.5,3.8,2,0.38,0.35],glassB:[4,2,1.5,3.8,2,0.27,0.3],stone:[2,2,3.2,3.8,1,0.13],brick:[2,2,3.0,3.5,1,0.11],tan:[2,2,4,4,1,0.13],conc:[2,2,3.2,3.6,1,0.13],white:[2,2,2.8,3.5,1,0.13],panel:[2,2,3.6,3.6,1,0.12,0.7]};
})();
