/* rw_life.js - Real World everyday driving, the picture side (job 1223-0935). The rules live in rw_sim.js (lifeWorld, collide, lifeStep); this file draws them:
   dents + scrapes + cracked glass on the city's OWN copy of the player's car (the racing game's models are never touched), light smoke, dust, leaves,
   knocked-over bins and cones, speed signs, roadworks, potholes, garage + petrol yards, rain, evening light.
   Kid-safety: no fire, no injuries, nothing explodes, nobody is ever hit, no points for a crash. */
(function(){
"use strict";
const L={v:1};window.RWL=L;
const lin=h=>{const c=new THREE.Color(h).convertSRGBToLinear();return[c.r,c.g,c.b];},clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};

/* ================= 1. the player's car: dents (geometry) + marks (shader) ================= */
const NH=6;
/* any material that came straight from the shared model file is copied first, so nothing the city does can reach the race cars */
L.own=function(m,src){const S0=new Set(),C=new Map();src.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(q=>S0.add(q));});
  const f=q=>{if(!S0.has(q))return q;if(!C.has(q)){const c=q.clone();c.name=q.name;c.userData=Object.assign({},q.userData);delete c.userData.rwp;C.set(q,c);}return C.get(q);};m.g.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(f):f(o.material);});
  for(const h of[m,m.glb||{}])for(const k in h){if(C.has(h[k]))h[k]=C.get(h[k]);else if(Array.isArray(h[k]))h[k]=h[k].map(q=>C.get(q)||q);}};
L.drop=function(m){if(m&&m._dp)m._dp.forEach(p=>{if(p.g1){p.o.geometry=p.g0;p.g1.dispose();p.g1=null;}});};
const FN=`uniform vec4 uDH[${NH}];uniform vec4 uDG;uniform float uDN,uDirt;varying vec3 vDP;
float dmH(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float dmN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(dmH(i),dmH(i+vec2(1.0,0.0)),f.x),mix(dmH(i+vec2(0.0,1.0)),dmH(i+vec2(1.0,1.0)),f.x),f.y);}
float dmS;
`;
const SCUFF=`dmS=0.0;if(uDN>0.5){float dd=0.0,u=vDP.z+vDP.x*0.8,str=dmN(vec2(u*1.7+3.0,vDP.y*62.0))*0.62+dmN(vec2(u*5.0,vDP.y*150.0))*0.38,bl=dmN(vec2(vDP.x*13.0+vDP.y*9.0,vDP.z*13.0));str=max(str,(dmN(vec2(vDP.x*44.0,vDP.z*2.4))*0.6+dmN(vec2(vDP.x*17.0,vDP.z*5.0+7.0))*0.4)*1.06*(1.0-smoothstep(0.30,0.42,vDP.y)));
  for(int i=0;i<${NH};i++){vec4 h=uDH[i];if(h.w<=0.0)continue;vec3 q=vDP-h.xyz;q.y*=0.85;float R=0.50+0.77*h.w,w=1.0-smoothstep(R*0.30,R,length(q)+0.22*(bl-0.5));dmS=max(dmS,w*smoothstep(0.49-0.21*min(1.0,h.w*1.4),0.68-0.10*min(1.0,h.w),mix(str,bl,0.25*h.w)));dd=max(dd,w*h.w);}
  vec3 bare=mix(vec3(0.045),vec3(0.36,0.37,0.38),step(0.42,dmN(vec2(u*9.0,vDP.y*40.0))));diffuseColor.rgb*=1.0-0.42*dd*(0.5+0.5*bl);diffuseColor.rgb=mix(diffuseColor.rgb,bare,dmS*0.88);}
  if(uDirt>0.01){float n=dmN(vDP.zy*vec2(3.0,5.0)+vDP.x)*0.6+dmN(vDP.zx*11.0+vDP.y*9.0)*0.4,k=uDirt*smoothstep(0.30,0.85,n+0.55*(1.0-smoothstep(0.25,0.95,vDP.y))-0.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.16,0.115,0.07),k*0.72);dmS=max(dmS,k*0.75);}
`;
const CRACK=`dmS=0.0;if(uDG.w>0.0){vec3 q=vDP-uDG.xyz;vec2 c=vec2(q.x+q.z*0.35,q.y*1.2+q.z*0.55);float r=length(c),a=atan(c.y,c.x)*2.387+0.35*dmN(c*4.0),k=floor(a),R=(0.35+0.75*uDG.w)*(0.55+0.6*dmH(vec2(k,3.0))),wd=0.0024+0.0016*uDG.w;
  float ray=1.0-smoothstep(wd,wd*2.6,abs(fract(a)-0.5-0.25*(dmH(vec2(k,9.0))-0.5))*r/2.387*1.0);float sp=0.10+0.08*dmH(vec2(k,1.0)),ring=1.0-smoothstep(wd,wd*2.4,abs(fract(r/sp+0.3*dmH(vec2(k,floor(r/sp))))-0.5)*sp);
  dmS=max(ray,ring*step(0.35,dmH(vec2(k,floor(r/sp)+5.0))))*(1.0-smoothstep(R*0.7,R,r));dmS=max(dmS,(1.0-smoothstep(0.03,0.09,r))*0.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.66,0.70,0.72),dmS*0.8);}
`;
const BROKE=`dmS=0.0;for(int i=0;i<${NH};i++){vec4 h=uDH[i];if(h.w>0.33)dmS=max(dmS,1.0-smoothstep(0.55,0.75,distance(vDP.xz,h.xz)));}if(dmS>0.0){vec2 q=vec2(vDP.x+vDP.z,vDP.y)*26.0;float e=min(abs(fract(q.x+q.y*0.7)-0.5),abs(fract(q.y-q.x*0.5)-0.5));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(0.03),vec3(0.42),1.0-smoothstep(0.03,0.09,e)),dmS);}
`;
function mark(S,m,part){if(!m||m.userData.dm||/^(tyre|tyrewall|rim|rimdark|disc|spoke|caliper)$/.test(part||"")||m.isMeshBasicMaterial||m.isShaderMaterial||m.isSpriteMaterial)return;m.userData.dm=1;
  const kind=part==="glass"?"g":/^(lamp|tail|taillens)$/.test(part||"")?"l":"s",T=THREE,prev=m.onBeforeCompile,pk=m.customProgramCacheKey,k0=pk===T.Material.prototype.customProgramCacheKey?()=>prev.toString():()=>pk.call(m);
  m.onBeforeCompile=function(sh,r){prev.call(m,sh,r);Object.assign(sh.uniforms,S.DU);sh.vertexShader="uniform mat4 uDI;varying vec3 vDP;\n"+sh.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvDP=(uDI*(modelMatrix*vec4(transformed,1.0))).xyz;");
    let f=FN+sh.fragmentShader.replace(/* after the car's own paint code, which takes over color_fragment */["#include <alphamap_fragment>","#include <alphatest_fragment>","#include <specularmap_fragment>","#include <roughnessmap_fragment>"].find(k=>sh.fragmentShader.includes(k)),k=>(kind==="g"?CRACK:kind==="l"?BROKE:SCUFF)+k).replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,0.62,dmS);");
    if(kind==="l")f=f.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.0-0.93*dmS;");
    if(m.isMeshPhysicalMaterial)f=f.replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.clearcoat*=1.0-dmS;");sh.fragmentShader=f;};
  m.customProgramCacheKey=()=>k0()+"|dm"+kind;m.needsUpdate=true;}
L.car=function(S,m){m.g.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(q=>mark(S,q,o.userData.gpPart));});m._dv=-1;m._dp=null;indicators(S,m);};
function uniforms(S){const T=THREE;S.DU={uDH:{value:Array.from({length:NH},()=>new T.Vector4(0,0,0,0))},uDG:{value:new T.Vector4(0,0,0,0)},uDN:{value:0},uDirt:{value:0},uDI:{value:new T.Matrix4()}};}

/* parts of the body that can bend (not the wheels), each with its place in the body */
function parts(m){if(m._dp)return m._dp;const out=[],T=THREE;m.body.updateMatrixWorld(true);const inv=m.body.matrixWorld.clone().invert();m.body.traverse(o=>{if(!o.isMesh||o.material.isMeshBasicMaterial)return;for(let p=o;p&&p!==m.body;p=p.parent)if(/^(wheel|hub|caliper)/.test(p.name)&&p!==o)return;if(/^(wheel|caliper)/.test(o.name))return;
    out.push({o,g0:o.geometry,M:inv.clone().multiply(o.matrixWorld)});});m._dp=out;return out;}
/* cut the long triangles near a dent so the panel can fold; edges are split by one shared rule, so no gaps open between neighbours */
function finer(g,M,H,Lm){const T=THREE,names=Object.keys(g.attributes),A={};names.forEach(n=>{const a=g.attributes[n],k=a.itemSize,o=new Array(a.count*k);for(let i=0;i<a.count;i++)for(let j=0;j<k;j++)o[i*k+j]=a.array[a.isInterleavedBufferAttribute?i*a.data.stride+a.offset+j:i*k+j];A[n]={k,a:o,nz:a.normalized,C:a.array.constructor};
    if((n==="normal"||n==="position")&&A[n].C!==Float32Array){/* packed whole numbers: unpack, the bent surface needs fractions */const C=A[n].C,q=!a.normalized?1:C===Int8Array?127:C===Int16Array?32767:C===Uint8Array?255:65535;for(let i=0;i<o.length;i++)o[i]/=q;A[n].C=Float32Array;A[n].nz=false;}});
  let ix=g.index?Array.from(g.index.array):Array.from({length:g.attributes.position.count},(_,i)=>i);const P=A.position.a,e=M.elements,at=i=>{const x=P[i*3],y=P[i*3+1],z=P[i*3+2];return[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];};
  for(let it=0;it<3;it++){const mid=new Map(),out=[];let n=0;const sp=(a,b)=>{const k=a<b?a*1e6+b:b*1e6+a;if(mid.has(k))return mid.get(k);const p=at(a),q=at(b),d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);let v=-1;if(d>Lm){const x=(p[0]+q[0])/2,z=(p[2]+q[2])/2;if(H.some(h=>Math.hypot(h.x-x,h.z-z)<h.R+d*0.5)){v=P.length/3;for(const n in A){const B=A[n];for(let j=0;j<B.k;j++){let w=(B.a[a*B.k+j]+B.a[b*B.k+j])/2;if(B.C!==Float32Array)w=Math.round(w);B.a.push(w);}}}}mid.set(k,v);return v;};
    if(P.length/3>42000)break;
    for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2],x=sp(a,b),y=sp(b,c),z=sp(c,a),k=(x>=0)+(y>=0)+(z>=0);if(!k){out.push(a,b,c);continue;}n++;
      if(k===3)out.push(a,x,z,x,b,y,z,y,c,x,y,z);else if(k===1){if(x>=0)out.push(a,x,c,x,b,c);else if(y>=0)out.push(a,b,y,a,y,c);else out.push(a,b,z,z,b,c);}
      else if(x<0)out.push(a,b,y,a,y,z,z,y,c);else if(y<0)out.push(a,x,z,x,b,c,x,c,z);else out.push(b,y,x,a,x,y,a,y,c);}
    ix=out;if(!n)break;}
  const G=new T.BufferGeometry();for(const n in A)G.setAttribute(n,new T.BufferAttribute(new A[n].C(A[n].a),A[n].k,A[n].nz));G.setIndex(P.length/3>65535?new T.Uint32BufferAttribute(ix,1):new T.Uint16BufferAttribute(ix,1));return G;}
/* where a point of the body moves to. H = dents, B = what is loose or crushed */
function mover(D,m){const S=m.S,nose=S.len/2,F=!!(m.glb&&GP_GLB[m.carId]&&GP_GLB[m.carId].fo),H=D.hits.filter(h=>h.s>=0.3).map((h,i)=>{const t=clamp((h.s-0.3)/0.7,0,1),thin=h.k==="tree"||h.k==="pole";return{x:h.x,z:h.z,nx:h.nx,nz:h.nz,R:(thin?0.72:1.0)+0.34*t,d:0.13+(thin?0.35:0.20)*t,ph:h.x*7+h.z*3+i,t};});
  const fs=D.pull||1,cf=D.crF,cb=D.crB,lf=sm(0.3,0.95,D.f),lb=sm(0.3,0.95,D.b),amp=F?1.75:1,W=S.w/2;
  return{H,f(x,y,z,o){let dx=0,dy=0,dz=0;for(const h of H){const a=x-h.x,b=(y-0.55)*0.55,c=z-h.z,r2=(a*a+b*b+c*c)/(h.R*h.R);if(r2>=1)continue;const w=(1-r2)*(1-r2),q=Math.abs(Math.sin(x*8.3+z*4.1+h.ph))*0.55+Math.abs(Math.sin(y*12.7-z*6.3+h.ph*2))*0.45,k=h.d*w*(0.72+0.62*q*(0.35+0.65*h.t));dx+=h.nx*k;dz+=h.nz*k;dy+=h.d*w*h.t*(0.34*Math.sin(z*11+x*5+h.ph)+0.10)*(y>0.45?1:0.3);}
    if(cf>0){const w=sm(nose-1.25,nose,z);dz-=cf*w;dy+=cf*0.42*Math.sin(clamp((z-nose+1.25)/1.25,0,1)*Math.PI)*sm(0.5,0.8,y);}if(cb>0){const w=sm(nose-1.1,nose,-z);dz+=cb*w;dy+=cb*0.25*Math.sin(clamp((-z-nose+1.1)/1.1,0,1)*Math.PI)*sm(0.5,0.8,y);}
    // the bumper (or the open-wheel car's front wing) hangs down on the side that was hit
    if(lf>0&&y<(F?0.5:0.48)){const w=sm(nose-(F?0.85:0.42),nose-(F?0.62:0.16),z);if(w>0){const s=0.5+0.5*clamp(x*fs/W,-1,1);dy-=0.115*amp*lf*w*s;dz+=0.05*amp*lf*w*s;dx+=0.03*fs*lf*w*s;}}
    if(lb>0&&(F?y>0.55:y<0.5)){const w=sm(nose-0.55,nose-0.2,-z);if(w>0){const s=0.5+0.5*clamp(x*fs/W,-1,1);dy-=0.10*amp*lb*w*s;dz-=0.04*lb*w*s;}}
    o[0]=dx;o[1]=dy;o[2]=dz;}};}
/* bend the city's copy: always from the clean shape + the short list of dents, so nothing can build up */
function bend(S){const m=S.cm,D=S.car.dmg,T=THREE,P=parts(m),lv=RWS.dmgLevel(D),mv=mover(D,m),any=mv.H.length||D.crF||D.crB,t0=performance.now();
  for(const p of P){if(p.g1){p.o.geometry=p.g0;p.g1.dispose();p.g1=null;}if(!any)continue;
    const part=p.o.userData.gpPart||"",H=mv.H.map(h=>({x:h.x,z:h.z,R:h.R}));if(D.crF)H.push({x:0,z:m.S.len/2-0.5,R:1.1});if(D.crB)H.push({x:0,z:-m.S.len/2+0.5,R:1.0});
    const g=finer(p.g0,p.M,H,/^(paint|carbon|stripe|glass)$/.test(part)?0.13:0.3),A=g.attributes.position,N=g.attributes.normal,e=p.M.elements,iv=p.M.clone().invert().elements,o=[0,0,0],o2=[0,0,0],h=0.012;let hit=0;
    for(let i=0;i<A.count;i++){const x0=A.getX(i),y0=A.getY(i),z0=A.getZ(i),x=e[0]*x0+e[4]*y0+e[8]*z0+e[12],y=e[1]*x0+e[5]*y0+e[9]*z0+e[13],z=e[2]*x0+e[6]*y0+e[10]*z0+e[14];mv.f(x,y,z,o);if(!o[0]&&!o[1]&&!o[2])continue;hit++;
      const X=x+o[0],Y=y+o[1],Z=z+o[2];A.setXYZ(i,iv[0]*X+iv[4]*Y+iv[8]*Z+iv[12],iv[1]*X+iv[5]*Y+iv[9]*Z+iv[13],iv[2]*X+iv[6]*Y+iv[10]*Z+iv[14]);
      if(N){// normal of the bent surface: two bent tangents
        const nx=e[0]*N.getX(i)+e[4]*N.getY(i)+e[8]*N.getZ(i),ny=e[1]*N.getX(i)+e[5]*N.getY(i)+e[9]*N.getZ(i),nz=e[2]*N.getX(i)+e[6]*N.getY(i)+e[10]*N.getZ(i),nl=Math.hypot(nx,ny,nz)||1,a=nx/nl,b=ny/nl,c=nz/nl;let ux,uy,uz;if(Math.abs(b)<0.8){ux=c;uy=0;uz=-a;}else{ux=0;uy=-c;uz=b;}const ul=Math.hypot(ux,uy,uz)||1;ux/=ul;uy/=ul;uz/=ul;const vx=b*uz-c*uy,vy=c*ux-a*uz,vz=a*uy-b*ux;
        mv.f(x+ux*h,y+uy*h,z+uz*h,o2);const Ax=ux*h+o2[0]-o[0],Ay=uy*h+o2[1]-o[1],Az=uz*h+o2[2]-o[2];mv.f(x+vx*h,y+vy*h,z+vz*h,o2);const Bx=vx*h+o2[0]-o[0],By=vy*h+o2[1]-o[1],Bz=vz*h+o2[2]-o[2];
        let qx=Ay*Bz-Az*By,qy=Az*Bx-Ax*Bz,qz=Ax*By-Ay*Bx;const ql=Math.hypot(qx,qy,qz)||1;qx/=ql;qy/=ql;qz/=ql;const lx=iv[0]*qx+iv[4]*qy+iv[8]*qz,ly=iv[1]*qx+iv[5]*qy+iv[9]*qz,lz=iv[2]*qx+iv[6]*qy+iv[10]*qz,ll=Math.hypot(lx,ly,lz)||1;N.setXYZ(i,lx/ll,ly/ll,lz/ll);}}
    if(!hit){g.dispose();continue;}g.computeBoundingSphere();p.g1=g;p.o.geometry=g;}
  // marks
  const U=S.DU;U.uDN.value=lv?1:0;for(let i=0;i<NH;i++){const h=D.hits[i];if(h){const t=h.s>=0.3?0.10:0;U.uDH.value[i].set(h.x+h.nx*t,GP_GLB[m.carId]&&GP_GLB[m.carId].fo&&Math.abs(h.z)>1.4?0.24:0.52,h.z+h.nz*t,Math.min(1,h.s));}else U.uDH.value[i].w=0;}
  // cracked window: the pane nearest to the hardest dent
  U.uDG.value.w=0;let H0=null;for(const h of D.hits)if(h.s>=0.35&&(!H0||h.s>H0.s))H0=h;if(H0){let bd=2.9,b=null;for(const p of P){if(p.o.userData.gpPart!=="glass")continue;const A=p.o.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<A.count;i++){v.set(A.getX(i),A.getY(i),A.getZ(i)).applyMatrix4(p.M);if(v.y<0.72)continue;const d=Math.hypot(v.x-H0.x*0.8,(v.y-0.95)*1.5,v.z-H0.z);if(d<bd){bd=d;b=v.clone();}}}if(b){U.uDG.value.set(b.x,b.y,b.z,clamp((H0.s-0.2)*1.1,0.2,1));}}
  m.lampOff={f:D.hits.some(h=>h.s>0.33&&h.nz<-0.5&&h.x>-0.25),g:D.hits.some(h=>h.s>0.33&&h.nz<-0.5&&h.x<0.25)};m.dead=s=>D.hits.some(h=>h.s>0.33&&Math.hypot(h.x-s.position.x,h.z-s.position.z)<0.8);
  if(m.hlS)m.hlS.forEach(s=>s.visible=!m.dead(s));m.lean=D.f>0.7?0.10*D.pull*D.f:0;m._dv=D.ver;S.bendMs=performance.now()-t0;S.bends=(S.bends||0)+1;S.bentV=P.reduce((a,p)=>a+(p.g1?p.g1.attributes.position.count:0),0);}
/* turn signals: four small amber lamps on the road cars (open-wheel racers have none) */
function indicators(S,m){const D=GP_GLB[m.carId]||{},T=THREE;m.ind=null;if(D.fo||!D.S)return;const tex=S.shared.glb&&S.shared.glb.glowTex;if(!tex)return;const mat=()=>{const q=new T.SpriteMaterial({map:tex,color:0xffa020,transparent:true,opacity:0.95,depthWrite:false,blending:T.AdditiveBlending});q.toneMapped=false;q.userData.lin=1;return q;};
  const W=D.S.w/2,gx=D.glows&&D.glows[0]?Math.max(...D.glows.map(g=>Math.abs(g[0]))):W*0.7,gy=D.glows&&D.glows[0]?D.glows[0][1]:0.75;m.ind={"-1":mat(),"1":mat()};for(const sd of[-1,1])for(const[x,y,z]of[[Math.min(W-0.12,gx+0.12),gy,(D.tail||-2.2)-0.03],[W-0.24,0.62,(D.nose||2.2)-0.34]]){const s=new T.Sprite(m.ind[sd]);s.position.set(-sd*x,y,z);s.scale.set(0.42,0.30,1);s.visible=false;s.userData.ind=sd;m.body.add(s);(m.indS||(m.indS=[])).push(s);}}
function signals(S,dt){const m=S.cm,c=S.car;if(!m||!m.indS)return;const st=c.steer||0,slow=Math.abs(c.v)*2.237<34;let w=0;if(c.pin&&c.pin.t<20||S.mode==="walk")w=2;else if(slow&&Math.abs(st)>0.45&&Math.abs(c.v)>0.5){S.indT=(S.indT||0)+dt;if(S.indT>0.25){S.indD=st>0?-1:1;S.indH=1.1;}}else S.indT=0;if(!w&&S.indH>0){S.indH-=dt;w=S.indD;}
  const on=(S.t*1.5)%1<0.55;S.indNow=w;for(const s of m.indS)s.visible=on&&w!==0&&(w===2||w===s.userData.ind)&&!(m.dead&&m.dead(s));}

/* ================= 2. small particles: light smoke, dust, leaves, splashes. One draw call ================= */
const NP=150;
function particles(S){const T=THREE,g=new T.BufferGeometry(),z=n=>new T.BufferAttribute(new Float32Array(NP*n),n);g.setAttribute("position",z(3));g.setAttribute("aC",z(4));g.setAttribute("aS",z(2));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uH:{value:600},uL:{value:1}},vertexShader:"attribute vec4 aC;attribute vec2 aS;varying vec4 vC;varying float vK;uniform float uH;void main(){vC=aC;vK=aS.y;vec4 mv=modelViewMatrix*vec4(position,1.0);vC.a*=smoothstep(1.0,3.0,-mv.z);gl_Position=projectionMatrix*mv;gl_PointSize=aC.a<=0.0?0.0:min(aS.x*uH*projectionMatrix[1][1]/max(0.5,-mv.z),uH*0.5);}",
    fragmentShader:"varying vec4 vC;varying float vK;uniform float uL;void main(){vec2 q=gl_PointCoord*2.0-1.0;float r=dot(q,q);float a=vK>0.5?step(q.x*q.x+q.y*q.y*2.6,0.9):pow(max(0.0,1.0-r),1.5);if(a*vC.a<0.004)discard;gl_FragColor=vec4(vC.rgb*uL,vC.a*a);}"});m.userData.lin=1;m.userData.rwp=1;
  const p=new T.Points(g,m);p.frustumCulled=false;p.renderOrder=9;p.visible=false;S.scene.add(p);S.pt={p,a:[],n:0};}
function puff(S,o){const P=S.pt;if(!P)return;if(P.a.length>=NP)P.a.shift();P.a.push(Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,s:0.3,gs:0.5,c:[0.6,0.6,0.6],a:0.5,t:0,T:1,k:0,dr:1},o));}
const R1=()=>Math.random()*2-1;
function partStep(S,dt){const P=S.pt,g=P.p.geometry,p=g.attributes.position.array,c=g.attributes.aC.array,s=g.attributes.aS.array;P.a=P.a.filter(q=>(q.t+=dt)<q.T);P.p.visible=P.a.length>0;if(!P.a.length)return;
  P.a.forEach((q,i)=>{const d=Math.exp(-q.dr*dt);q.vx*=d;q.vz*=d;q.vy=q.vy*d-q.g*dt;q.x+=q.vx*dt+(q.k?Math.sin(q.t*5+i)*0.4*dt:0);q.y=Math.max(0.05,q.y+q.vy*dt);q.z+=q.vz*dt;const u=q.t/q.T;p[i*3]=q.x;p[i*3+1]=q.y;p[i*3+2]=q.z;c[i*4]=q.c[0];c[i*4+1]=q.c[1];c[i*4+2]=q.c[2];c[i*4+3]=q.a*Math.min(1,u*8)*(1-u*u);s[i*2]=q.s+q.gs*u;s[i*2+1]=q.k;});for(let i=P.a.length;i<NP;i++)c[i*4+3]=0;
  const px=S.cv.height;P.p.material.uniforms.uH.value=px*0.5;P.p.material.uniforms.uL.value=S.X?1-0.62*S.life.dusk:1;g.attributes.position.needsUpdate=g.attributes.aC.needsUpdate=g.attributes.aS.needsUpdate=true;}
const SMK=[0.80,0.81,0.83],DUST=[0.50,0.47,0.42],GREY=[0.72,0.73,0.74],GREEN=[[0.20,0.30,0.08],[0.30,0.36,0.10],[0.42,0.36,0.12]];

/* ================= 3. sounds (through the game's own sound channel, so the mute button works) ================= */
const snd={crash(lv){if(lv>=3){GPA.noise(0.5,0.42,420);GPA.noise(0.28,0.22,2600,0.03);GPA.tone(88,0.32,"square",0.16,40);[0.12,0.2,0.31].forEach(d=>GPA.noise(0.05,0.09,5200,d));}else if(lv===2){GPA.noise(0.3,0.32,560);GPA.tone(120,0.2,"square",0.12,60);GPA.noise(0.06,0.10,5000,0.1);}else{GPA.noise(0.16,0.2,900);GPA.tone(150,0.1,"triangle",0.1,90);}},scrape(){GPA.noise(0.34,0.14,2900);},
  honk(v){GPA.tone(415,0.30,"square",0.05*v);GPA.tone(523,0.30,"square",0.04*v);},knock(){GPA.noise(0.08,0.14,1300);GPA.tone(230,0.1,"triangle",0.10,120);},hole(){GPA.tone(78,0.16,"sine",0.24,44);GPA.noise(0.1,0.16,380);},note(){GPA.tone(660,0.12,"triangle",0.07);GPA.tone(880,0.16,"triangle",0.06,null,0.09);},wrench(){[0,0.13,0.26].forEach(d=>GPA.noise(0.05,0.12,3400,d));GPA.tone(784,0.2,"triangle",0.09,null,0.4);}};
/* rain on the road: a quiet hiss while it rains */
function rainSound(S){const v=S.paused?0:S.life.rain*(S.mode==="drive"?0.030:0.024);if(!S.rn){if(v<0.004||!GPA.ctx||!GPA.noiseBuf||!GPA.sfx)return;try{const c=GPA.ctx,n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=GPA.noiseBuf;n.loop=true;f.type="highpass";f.frequency.value=2400;g.gain.value=0;n.connect(f);f.connect(g);g.connect(GPA.sfx);n.start();S.rn={n,g,v:0};}catch(e){return;}}if(Math.abs(S.rn.v-v)>0.002){S.rn.v=v;S.rn.g.gain.setTargetAtTime(v,GPA.ctx.currentTime,0.4);}if(v<0.002&&S.life.rain===0)rainOff(S);}
function rainOff(S){if(!S.rn)return;try{S.rn.n.stop();S.rn.g.disconnect();}catch(e){}S.rn=null;}

/* ================= 4. things in the street ================= */
function B(){return{p:[],n:[],c:[],u:[],i:[]};}
function poly(b,V,N,col,uv){const o=b.p.length/3;V.forEach((v,k)=>{b.p.push(v[0],v[1],v[2]);b.n.push(N[0],N[1],N[2]);b.c.push(col[0],col[1],col[2]);const q=uv?uv[k]:[0,0];b.u.push(q[0],q[1]);});for(let k=1;k<V.length-1;k++)b.i.push(o,o+k,o+k+1);}
function box(b,x0,y0,z0,x1,y1,z1,c,uv){const q=uv&&[uv,uv,uv,uv];poly(b,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],c,q);poly(b,[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],c,q);poly(b,[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],c,q);poly(b,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],c,q);poly(b,[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],c,q);poly(b,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],c,q);}
function lathe(b,P,seg){for(let k=0;k<P.length-1;k++){const[r0,y0,c]=P[k],[r1,y1]=P[k+1],nl=Math.hypot(y1-y0,r0-r1)||1,ny=(r0-r1)/nl,nr=(y1-y0)/nl;for(let i=0;i<seg;i++){const a=i/seg*6.2832,d=(i+1)/seg*6.2832,m=(a+d)/2,o=b.p.length/3;poly(b,[[Math.sin(a)*r0,y0,Math.cos(a)*r0],[Math.sin(d)*r0,y0,Math.cos(d)*r0],[Math.sin(d)*r1,y1,Math.cos(d)*r1],[Math.sin(a)*r1,y1,Math.cos(a)*r1]],[Math.sin(m)*nr,ny,Math.cos(m)*nr],c);for(const[j,q]of[[0,a],[1,d],[2,d],[3,a]]){b.n[(o+j)*3]=Math.sin(q)*nr;b.n[(o+j)*3+2]=Math.cos(q)*nr;}}}}
function geo(b,rough){const T=THREE,g=new T.BufferGeometry(),n=b.p.length/3,x=new Float32Array(n*4);for(let i=0;i<n;i++){x[i*4]=b.c[i*3];x[i*4+1]=b.c[i*3+1];x[i*4+2]=b.c[i*3+2];x[i*4+3]=rough==null?0.55:rough;}
  g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));g.setAttribute("uv",new T.Float32BufferAttribute(b.u,2));g.setAttribute("aX",new T.BufferAttribute(x,4));g.setIndex(b.i);g.computeBoundingSphere();return g;}
/* one picture with every sign face: 25 / 35 / 70 limits, road work, garage, petrol, P */
function atlas(wash){const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d"),F="'Helvetica Neue',Arial,sans-serif";x.fillStyle="#7d8186";x.fillRect(0,0,1024,512);x.textAlign="center";x.textBaseline="middle";
  [25,35,70].forEach((n,i)=>{const X=i*200+4;x.fillStyle="#f6f6f2";x.fillRect(X,4,192,248);x.strokeStyle="#15171a";x.lineWidth=7;x.strokeRect(X+11,15,170,226);x.fillStyle="#15171a";x.font="700 37px "+F;x.fillText("SPEED",X+96,50);x.fillText("LIMIT",X+96,90);x.font="700 118px "+F;x.fillText(String(n),X+96,172);});
  x.fillStyle="#f08a12";x.fillRect(604,4,248,248);x.save();x.translate(728,128);x.rotate(-Math.PI/4);x.strokeStyle="#17120a";x.lineWidth=7;x.strokeRect(-160/2-32,-160/2-32,224,224);x.restore();x.fillStyle="#17120a";x.font="700 44px "+F;x.save();x.translate(728,128);x.fillText("ROAD",0,-24);x.fillText("WORK",0,24);x.restore();
  x.fillStyle="#1f3a4d";x.fillRect(0,260,504,124);x.fillStyle="#f4efe2";x.font="700 84px "+F;x.fillText("GARAGE",252,325);
  x.fillStyle="#8c2f22";x.fillRect(512,260,504,124);x.fillStyle="#f4efe2";x.fillText("PETROL",764,325);
  x.fillStyle="#23456f";x.fillRect(864,4,156,156);x.fillStyle="#fff";x.font="700 124px "+F;x.fillText("P",942,88);
  if(wash){x.fillStyle="#2468a8";x.fillRect(512,392,504,116);x.fillStyle="#fff";x.font="700 76px "+F;x.fillText("CAR WASH",764,453);}
  x.fillStyle="#f4efe2";x.font="700 60px "+F;x.fillStyle="#2a2c2f";x.fillRect(0,392,504,116);x.fillStyle="#f2c230";x.fillText("PARK HERE",252,452);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.LinearEncoding;t.anisotropy=8;return t;}
const UV=(x,y,w,h)=>[[x/1024,1-(y+h)/512],[(x+w)/1024,1-(y+h)/512],[(x+w)/1024,1-y/512],[x/1024,1-y/512]],GREYUV=[0.99,0.02];
function flatMat(S,o){const T=THREE;if(S.X)return S.X.wp(S,S.rstd(Object.assign({vertexColors:true,roughness:0.85},o)),{key:"life"+(o.map?"M":"")+(o.k||"")});const m=new T.MeshLambertMaterial(Object.assign({vertexColors:true},o));m.userData.lin=1;return m;}
function street(S){const T=THREE,W=S.W;S.lf={};if(!W.svc)return;const tex=atlas(!!S.Q);if(S.X){/* the sign picture is stored in screen colours; the shader works in linear light */tex.encoding=T.sRGBEncoding;}else tex.encoding=T.sRGBEncoding;
  const off=k=>({polygonOffset:true,polygonOffsetFactor:-4-k,polygonOffsetUnits:-6-k}),mS=flatMat(S,{map:tex}),mF=flatMat(S,Object.assign({},off(1))),mFS=flatMat(S,Object.assign({map:tex},off(2))),mP=S.mt.vc,one=[1,1,1],lift=S.X?0.15:0.02;
  // instanced street things
  const inst=(g,m,n,cast)=>{const q=new T.InstancedMesh(g,m,n);q.count=0;q.frustumCulled=false;q.castShadow=!!cast&&!S.lo;q.receiveShadow=!S.lo;S.scene.add(q);return q;},K=S.lf.k={},prop=S.X?S.mt.prop:mP;
  {const b=B(),o=lin("#e2510f"),w=lin("#eceae4"),k=lin("#1f2022");box(b,-0.19,0,-0.19,0.19,0.035,0.19,k);lathe(b,[[0.145,0.035,o],[0.112,0.23,w],[0.090,0.36,o],[0.066,0.50,w],[0.048,0.60,o],[0.026,0.72,k],[0,0.725,k]],14);K.cone=inst(geo(b,0.5),prop,80,true);}
  {const b=B(),o=lin("#c9400f"),w=lin("#eceae4"),s=lin("#50545a");for(const x of[-0.72,0.72]){box(b,x-0.03,0,-0.03,x+0.03,1.05,0.03,s);box(b,x-0.04,0,-0.28,x+0.04,0.05,0.28,s);}for(const y of[0.36,0.74])for(let i=0;i<8;i++)box(b,-0.95+i*0.2375,y,-0.02,-0.95+(i+1)*0.2375,y+0.22,0.02,i%2?w:o);K.board=inst(geo(b,0.5),prop,16,true);}
  const post=(b,y)=>box(b,-0.035,0,-0.035,0.035,y,0.035,one,GREYUV),face=(b,w,y0,y1,uv)=>{poly(b,[[-w,y0,0.045],[w,y0,0.045],[w,y1,0.045],[-w,y1,0.045]],[0,0,1],one,uv);poly(b,[[w,y0,0.035],[-w,y0,0.035],[-w,y1,0.035],[w,y1,0.035]],[0,0,-1],one,[GREYUV,GREYUV,GREYUV,GREYUV]);};
  [[25,0],[35,1],[70,2]].forEach(([n,i])=>{const b=B();post(b,2.75);face(b,0.34,1.95,2.83,UV(i*200+4,4,192,248));K["lim"+n]=inst(geo(b),mS,40,true);});
  {const b=B();post(b,2.35);const r=0.62,y=2.2,u=UV(604,4,248,248),c=[[0.5,0],[1,0.5],[0.5,1],[0,0.5]].map(([a,d])=>[u[0][0]+(u[1][0]-u[0][0])*a,u[0][1]+(u[3][1]-u[0][1])*d]);poly(b,[[0,y-r,0.045],[r,y,0.045],[0,y+r,0.045],[-r,y,0.045]],[0,0,1],one,c);poly(b,[[0,y-r,0.035],[-r,y,0.035],[0,y+r,0.035],[r,y,0.035]],[0,0,-1],one,[GREYUV,GREYUV,GREYUV,GREYUV]);K.works=inst(geo(b),mS,6,true);}
  S.lf.h=new RWS.Hash(80);for(const f of W.extraF){f._l=S.X?S.X.lift(S,f.x,f.z):0;S.lf.h.add(f,f.x,f.z,f.x,f.z);}
  // painted and built pieces, one mesh each
  const fl=B(),fs=B(),bd=B(),sg=B(),gl=B(),up=[0,1,0],quadUp=(b,P,y,c,uv)=>{const v=P.map(q=>[q[0],y,q[1]]),cr=(v[1][2]-v[0][2])*(v[2][0]-v[0][0])-(v[1][0]-v[0][0])*(v[2][2]-v[0][2]);poly(b,cr>0?v:v.slice().reverse(),up,c,uv&&(cr>0?uv:uv.slice().reverse()));};
  for(const h of W.holes){const rim=[],inn=[];for(let i=0;i<14;i++){const a=i/14*6.283,k=0.75+0.5*Math.abs(Math.sin(a*2.3+h.seed*9)*Math.cos(a*3.1+h.seed*4));rim.push([h.x+Math.sin(a)*h.r*k*1.35,h.z+Math.cos(a)*h.r*k*1.35]);inn.push([h.x+Math.sin(a)*h.r*k,h.z+Math.cos(a)*h.r*k]);}quadUp(fl,rim,0.012,lin("#8a847a"));quadUp(fl,inn,0.016,lin("#141312"));quadUp(fl,inn.map(q=>[h.x+(q[0]-h.x)*0.6+0.04,h.z+(q[1]-h.z)*0.6]),0.02,lin("#4a4238"));}
  for(const R of W.works){const P=(a,o)=>{const q=R.at(a,o);return[q.x,q.z];},a0=15,a1=28,o0=4.6,o1=R.E.hw-0.5;quadUp(fl,[P(a0-0.3,o0-0.25),P(a1+0.3,o0-0.25),P(a1+0.3,o1+0.2),P(a0-0.3,o1+0.2)],0.014,lin("#77716a"));quadUp(fl,[P(a0,o0),P(a1,o0),P(a1,o1),P(a0,o1)],0.018,lin("#3c2f22"));for(let i=0;i<9;i++)quadUp(fl,[P(a0+0.6+i*1.4,o0+0.2+(i%3)*0.4),P(a0+1.5+i*1.4,o0+0.3+(i%3)*0.4),P(a0+1.3+i*1.4,o0+1.1+(i%2)*0.5)],0.022,lin(i%2?"#5b4936":"#2a2018"));quadUp(fl,[P(a0+9.2,o0-0.05),P(a0+11.6,o0-0.05),P(a0+11.6,o1),P(a0+9.2,o1)],0.026,lin("#5d6166"));}
  const free=[];for(const b of W.bays){const s=Math.sin(b.yaw),c=Math.cos(b.yaw),P=(a,d)=>[b.x+c*a+s*d,b.z-s*a+c*d];quadUp(fs,[P(0.62,-0.62),P(-0.62,-0.62),P(-0.62,0.62),P(0.62,0.62)].reverse(),(b.lift||0)+0.02,one,UV(864,4,156,156));}
  for(const Y of W.svc){const wall=lin("#a8a294"),dark=lin("#23272b"),trim=lin("#4b4f52"),door=lin("#6f8794"),yel=lin("#d9a81e"),wh=lin("#dcd9cf");
    const bx=(b,a0,y0,d0,a1,y1,d1,c)=>{const p=Y.P(a0,d0),q=Y.P(a1,d1);box(b,Math.min(p[0],q[0]),y0+lift,Math.min(p[1],q[1]),Math.max(p[0],q[0]),y1+lift,Math.max(p[1],q[1]),c);};
    // a sign: seen from the road (dir -1) or from behind (dir 1); corners run left to right as the reader sees them
    const sign=(b,a0,a1,y0,y1,d,uv,dir)=>{const n=[Y.q.nx*dir,Y.q.nz*dir],r=[n[1],-n[0]],p=Y.P((a0+a1)/2,d),h=(a1-a0)/2,Q=(k,y)=>[p[0]+r[0]*h*k,y+lift,p[1]+r[1]*h*k];poly(b,[Q(-1,y0),Q(1,y0),Q(1,y1),Q(-1,y1)],[n[0],0,n[1]],one,uv);};
    const line=(a0,d0,a1,d1,c)=>quadUp(fl,[Y.P(a0,d0),Y.P(a1,d0),Y.P(a1,d1),Y.P(a0,d1)],lift+0.025,c);
    line(-10,-0.2,10,13.4,lin("#55565a"));   // concrete yard, and a dropped kerb to the road
    if(Y.kind==="garage"){bx(bd,-7,0,8.4,7,4.9,13.6,wall);bx(bd,-7.2,4.9,8.2,7.2,5.3,13.8,trim);bx(bd,-7.02,0,8.34,7.02,0.5,8.4,dark);
      for(const c of[-3.5,1.4]){bx(bd,c-1.95,0,8.30,c+1.95,3.35,8.36,dark);for(let i=0;i<8;i++)bx(bd,c-1.78,0.06+i*0.40,8.24,c+1.78,0.06+i*0.40+0.35,8.32,door);}
      bx(bd,4.35,0,8.30,5.35,2.3,8.36,door);bx(bd,5.6,1.0,8.30,6.6,2.3,8.36,lin("#31424c"));sign(sg,-4.6,2.4,3.62,4.72,8.16,UV(0,260,504,124),-1);bx(bd,-4.7,3.52,8.19,2.5,4.82,8.40,dark);
      for(const s of[-1,1])line(s*3.0-0.06,0.7,s*3.0+0.06,7.8,yel);line(-3,0.7,3,0.82,yel);line(-3,7.7,3,7.82,yel);{const n=[Y.q.nx,Y.q.nz],r=[-n[1],n[0]],p=Y.P(0,3.0),Q=(k,d)=>[p[0]+r[0]*1.9*k+n[0]*d,lift+0.035,p[1]+r[1]*1.9*k+n[1]*d];poly(fs,[Q(-1,0),Q(1,0),Q(1,0.9),Q(-1,0.9)],up,one,UV(0,392,504,116));}
      for(let i=0;i<3;i++)bx(bd,-6.6+0.02*i,0.02+i*0.24,6.9,-5.95-0.02*i,0.25+i*0.24,7.55,lin("#17181a"));}
    else if(Y.kind==="wash"){washYard({bx:(...a)=>bx(bd,...a),brush(a,d,col){const p=Y.P(a,d);for(let i=0;i<8;i++){const y0=lift+0.2+i*0.40,r=0.36+(i%2?0.05:0),N=12;for(let k=0;k<N;k++){const t=k/N*6.2832,e=(k+1)/N*6.2832,m=(t+e)/2,P=(q,y,R)=>[p[0]+Math.sin(q)*R,y,p[1]+Math.cos(q)*R];poly(bd,[P(t,y0,r),P(e,y0,r),P(e,y0+0.40,r),P(t,y0+0.40,r)],[Math.sin(m),0,Math.cos(m)],col(i));poly(bd,[P(t,y0+0.40,r),P(e,y0+0.40,r),P(e,y0+0.40,0.2),P(t,y0+0.40,0.2)],[0,1,0],col(i));}}},gl:(...a)=>bx(gl,...a),line,sign:(a0,a1,y0,y1,d,dir)=>sign(sg,a0,a1,y0,y1,d,UV(512,392,504,116),dir),stop(){const n=[Y.q.nx,Y.q.nz],r=[-n[1],n[0]],p=Y.P(0,2.0),Q=(k,d)=>[p[0]+r[0]*1.9*k+n[0]*d,lift+0.035,p[1]+r[1]*1.9*k+n[1]*d];poly(fs,[Q(-1,0),Q(1,0),Q(1,0.9),Q(-1,0.9)],up,one,UV(0,392,504,116));},wh,dark,yel});}
    else{bx(bd,-8,4.7,1.6,8,5.35,11.4,wh);bx(bd,-8.03,4.85,1.57,8.03,5.05,11.43,lin("#8c2f22"));for(const a of[-6,6])bx(bd,a-0.2,0,6.3,a+0.2,4.7,6.7,wh);bx(bd,-5.2,0,5.95,5.2,0.17,7.05,lin("#8f8c84"));
      for(const a of[-2.6,2.6]){bx(bd,a-0.45,0.17,6.2,a+0.45,1.75,6.8,wh);bx(bd,a-0.46,1.35,6.17,a+0.46,1.78,6.83,lin("#8c2f22"));bx(bd,a-0.28,0.95,6.15,a+0.28,1.28,6.85,dark);bx(bd,a+0.47,0.5,6.42,a+0.55,1.3,6.58,dark);}
      sign(sg,-2.6,2.6,5.40,6.68,2.98,UV(512,260,504,124),-1);sign(sg,-2.6,2.6,5.40,6.68,3.14,UV(512,260,504,124),1);bx(bd,-2.7,5.35,3.01,2.7,6.73,3.11,dark);
      for(const a of[-4.5,0,4.5])for(const d of[4,9])bx(gl,a-0.7,4.64,d-0.35,a+0.7,4.70,d+0.35,[1,0.95,0.84]);for(const d of[2.4,10.7])line(-6.5,d-0.05,6.5,d+0.05,yel);}}
  const add=(b,m,cast)=>{if(!b.i.length)return null;const q=new T.Mesh(geo(b),m);q.matrixAutoUpdate=false;q.receiveShadow=!S.lo;q.castShadow=!!cast&&!S.lo;S.scene.add(q);return q;};
  add(fl,mF);add(fs,mFS);add(bd,mP,true);add(sg,mS);const gm=new T.MeshBasicMaterial({vertexColors:true});gm.userData.lin=1;add(gl,gm);
  // the free parking bay you are heading for: a white outline, green when you are in it
  {const b=B(),a=1.3,d=2.55,w=0.10;for(const[x0,z0,x1,z1]of[[-a,-d,-a+w,d],[a-w,-d,a,d],[-a,-d,a,-d+w],[-a,d-w,a,d]])poly(b,[[x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0]],up,one);const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8});m.userData.lin=1;const q=new T.Mesh(geo(b),m);q.visible=false;S.scene.add(q);S.lf.bay=q;}
  // evening: pools of light under the street lamps and in front of the traffic
  const gt=S.shared.glb&&S.shared.glb.glowTex||S.shared.blob,add2=op=>{const m=new T.MeshBasicMaterial({map:gt,color:0xffffff,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});m.userData.lin=1;m.toneMapped=false;return m;},pg=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  S.lf.pool=inst(pg,add2(0),150);S.lf.beam=inst(pg.clone(),add2(0),60);S.lf.pool.material.color.setRGB(0.30,0.215,0.115);S.lf.beam.material.color.setRGB(0.26,0.25,0.22);S.lf.pool.receiveShadow=S.lf.beam.receiveShadow=false;S.lf.pool.renderOrder=S.lf.beam.renderOrder=7;
  S.lf.D=new T.Object3D();}
/* the free car wash: a blue and white arch, striped brushes on both sides, a drain in the floor */
function washYard(o){const bl=lin("#2f7fd0"),rd=lin("#d5483a"),gy=lin("#8f959b"),{bx,line}=o;bx(-2.05,0,3.2,2.05,0.04,10.6,lin("#5f7f96"));for(let i=0;i<7;i++)bx(-1.6,0.04,4+i,1.6,0.052,4.1+i,lin("#2b3238"));for(const s of[-1,1])line(s*2.2-0.06,0.7,s*2.2+0.06,10.7,o.yel);
 for(const d of[3.2,9.0]){for(const s of[-1,1])bx(s*2.95-0.22,0,d-0.25,s*2.95+0.22,3.6,d+0.25,o.wh);bx(-3.3,3.6,d-0.35,3.3,4.35,d+0.35,bl);bx(-3.32,3.72,d-0.37,3.32,3.84,d+0.37,o.wh);}
 bx(-3.3,4.35,2.85,3.3,4.5,9.35,o.wh);for(const s of[-1,1])bx(s*3.2-0.06,0.9,3.4,s*3.2+0.06,1.1,8.8,gy);
 for(const d of[4.9,7.2])for(const s of[-1,1])o.brush(s*2.62,d,i=>i%2?bl:rd);
 bx(-2.7,4.5,3.0,2.7,5.92,3.12,o.dark);o.sign(-2.6,2.6,4.6,5.82,2.97,-1);o.gl(-2,3.52,3.6,2,3.57,8.6,[0.85,0.95,1]);o.stop();}
function placeStreet(S){const F=S.lf,W=S.W;if(!F.k)return;const x=S.mode==="walk"?S.walk.x:S.car.x,z=S.mode==="walk"?S.walk.z:S.car.z,D=F.D,moved=!F.at||Math.hypot(F.at[0]-x,F.at[1]-z)>12||F.kv!==W.knockV;
  if(moved){F.at=[x,z];F.kv=W.knockV;const n={};for(const k in F.k)n[k]=0;const Rr=S.lo?120:190;for(const f of F.h.query(x-Rr,z-Rr,x+Rr,z+Rr,[],Math.random())){const q=F.k[f.k];if(!q||n[f.k]>=q.instanceMatrix.count||Math.hypot(f.x-x,f.z-z)>Rr)continue;f._q=q;f._i=n[f.k]++;if(f.kd)tip(S,D,f);else{D.position.set(f.x,f._l,f.z);D.rotation.set(0,f.yaw,0);D.scale.set(1,1,1);D.updateMatrix();}q.setMatrixAt(f._i,D.matrix);}
    for(const k in F.k){F.k[k].count=n[k];F.k[k].instanceMatrix.needsUpdate=true;}if(W.knocked.length!==F.kn||!S.X){F.kn=W.knocked.length;S.furnAt=null;}
    let c=0;const seen=S.fh?S.fh.query(x-170,z-170,x+170,z+170,[],Math.random()):[];for(const f of seen){if(f.k!=="lamp"||c>=150||Math.hypot(f.x-x,f.z-z)>170)continue;const s=Math.sin(f.yaw||0),o=Math.cos(f.yaw||0);D.position.set(f.x+s*2.3,0.05,f.z+o*2.3);D.rotation.set(0,0,0);D.scale.set(17,1,17);D.updateMatrix();F.pool.setMatrixAt(c++,D.matrix);}for(const Y of W.svc||[])if(Math.hypot(Y.x-x,Y.z-z)<170&&c<150){D.position.set(Y.x,0.22,Y.z);D.rotation.set(0,0,0);D.scale.set(26,1,26);D.updateMatrix();F.pool.setMatrixAt(c++,D.matrix);}F.pool.count=c;F.pool.instanceMatrix.needsUpdate=true;}
  else for(const f of W.knocked)if(f.kd.on&&!f._q)S.furnAt=null;else if(f.kd.on&&f._q&&f._i<f._q.count){tip(S,D,f);f._q.setMatrixAt(f._i,D.matrix);f._q.instanceMatrix.needsUpdate=true;}
  const k=S.X&&S.det!==0?S.life.dusk:0;F.pool.visible=F.beam.visible=k>0.03;F.pool.material.opacity=k;F.beam.material.opacity=k;if(F.beam.visible){let c=0;for(const t of S.TR.cars){if(c>=60||Math.hypot(t.x-x,t.z-z)>190)continue;const s=Math.sin(t.yaw),o=Math.cos(t.yaw),d=t.len/2+5.5;D.position.set(t.x+s*d,(t.y||0)+0.06,t.z+o*d);D.rotation.set(0,t.yaw,0);D.scale.set(5.2,1,13);D.updateMatrix();F.beam.setMatrixAt(c++,D.matrix);}F.beam.count=c;F.beam.instanceMatrix.needsUpdate=true;}
  const b=S.life.near;F.bay.visible=!!b&&S.mode==="drive";if(b){F.bay.position.set(b.x,(b.lift||0)+0.04,b.z);F.bay.rotation.y=b.yaw;F.bay.material.color.setHex(S.life.parked===b?0x35c46a:0xffffff);}}
function tip(S,D,f){if(S.X)return S.X.tip(S,D,f);const k=f.kd;D.position.set(k.x,k.y+0.1,k.z);D.rotation.set(k.a,k.dir,0,"YXZ");D.scale.set(1,1,1);D.updateMatrix();D.rotation.order="XYZ";}

/* ================= 5. weather: a shower and an evening ================= */
function rainMesh(S){const T=THREE,n=S.lo?420:1100,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const a=Math.random(),b=Math.random(),c=Math.random();for(let k=0;k<2;k++){p.set([a,b,c],i*6+k*3);e[i*2+k]=k;}}const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("aE",new T.BufferAttribute(e,1));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uC:{value:new T.Vector3()},uV:{value:new T.Vector3()},uA:{value:0}},vertexShader:"attribute float aE;uniform float uT;uniform vec3 uC,uV;varying float vA;const vec3 B=vec3(26.0,15.0,26.0);void main(){vec3 q=mod(position*B-uC-vec3(uT*1.2,uT*19.0,0.0),B)-B*0.5;q.y+=2.0;vA=(1.0-aE)*smoothstep(13.0,7.0,length(q.xz))*smoothstep(0.8,2.5,length(q.xz));q+=aE*(vec3(0.03,0.62,0.0)+uV*0.022);gl_Position=projectionMatrix*viewMatrix*vec4(q+uC,1.0);}",
    fragmentShader:"uniform float uA;varying float vA;void main(){gl_FragColor=vec4(vec3(0.80,0.84,0.88),(vA*0.75)*uA);}"});m.userData.lin=1;m.userData.rwp=1;const l=new T.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=10;l.visible=false;S.scene.add(l);S.rainM=l;}
const mix3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
function weather(S){const W=S.life,r=S.rainM,U=S.RU;r.visible=W.rain>0.02&&!S.lost;if(r.visible){const u=r.material.uniforms;u.uT.value=S.t;u.uC.value.copy(S.cam.position);const c=S.car,v=S.mode==="drive"?c.v:0;u.uV.value.set(Math.sin(c.yaw)*v,0,Math.cos(c.yaw)*v);u.uA.value=W.rain*(S.det===0?0.8:1);}
  const N=W.night||0,key=(W.rain*60|0)+","+(W.dusk*60|0)+","+(S.W.wet*40|0)+","+(N*60|0);
  if(S.X){if(S.wxK!==key){S.wxK=key;const R=W.rain,D=W.dusk;U.uRain.value=R;U.uDusk.value=D;U.uWet.value=S.W.wet;U.uNight.value=N;U.uEnvK.value=(1-0.80*D)*(1-0.34*R)*(1-0.18*N);const k=(1-0.97*D)*(1-0.93*R)*(1-N);U.uSunK.value=k;if(S.sunI0==null){S.sunI0=S.sun.intensity;S.sunC0=S.sun.color.clone();}S.sun.intensity=S.sunI0*k;S.sun.color.copy(S.sunC0);S.sun.color.g*=1-0.30*D;S.sun.color.b*=1-0.55*D;
      const dk=[0.93,0.56,0.40],hz=c=>{let q=c.map((v,i)=>v*(1+(dk[i]-1)*D));q=mix3(q,[0.055,0.070,0.115],N);return S.hz(mix3(q,[0.50*0.98,0.535*0.98,0.565*0.98].map((v,i)=>v*(1+(dk[i]-1)*D)*(1-0.86*N)),R*0.88));};U.uHzA.value.copy(hz([0.60,0.665,0.70]));U.uHzS.value.copy(hz([0.77,0.775,0.75]));U.uHzK.value=S.X.LOOK.hazeK*(1+1.1*R);
      if(S.renderer.shadowMap.enabled)S.renderer.shadowMap.autoUpdate=k>0.12;S.fxSun=k;}
    // headlights: on by themselves in the evening and in rain
    const c=S.car,sp=RWS.RW_CARS[c.id],hk=S.mode==="drive"?Math.max(sm(0.15,0.7,W.dusk),W.rain*0.25):0,off=S.cm&&S.cm.lampOff;U.uHK.value=hk*4.2*(off&&(off.f||off.g)?(off.f&&off.g?0.5:0.7):1);U.uHL.value.set(c.x+Math.sin(c.yaw)*sp.len*0.45,c.y+0.7,c.z+Math.cos(c.yaw)*sp.len*0.45);U.uHD.value.set(Math.sin(c.yaw),Math.cos(c.yaw));
    if(S.cm&&S.cm.hlS)S.cm.hlS.forEach(s=>{s.material.opacity=0.18+0.75*hk;});}
  else if(S.wxK!==key){S.wxK=key;if(S.sunI0==null)S.sunI0=S.sun.intensity;S.sun.intensity=S.sunI0*(1-0.75*W.rain)*(1-0.6*W.dusk)*(1-0.8*N);if(S.hemi){if(S.hemI0==null)S.hemI0=S.hemi.intensity;S.hemi.intensity=S.hemI0*(1-0.72*N);}if(S.sky.material.uniforms.uK)S.sky.material.uniforms.uK.value=1-0.9*N;if(S.scene.fog){if(!S.fog0)S.fog0=S.scene.fog.color.clone();S.scene.fog.color.copy(S.fog0).multiplyScalar(1-0.9*N);}}
  rainSound(S);}

/* ================= 6. hooks called by rw.js ================= */
L.init=function(S){S.life=RWS.lifeInit(S.W,window.RWMO?RWMO.life():undefined);S.dmgBy={};uniforms(S);S.mask=0;};
L.build=function(S){street(S);particles(S);rainMesh(S);};
L.shadows=function(S){S.renderer.shadowMap.needsUpdate=true;};
function crashFx(S,e){const lv=e.lv||0,tree=e.tag==="tree",n=lv>=3?16:lv===2?9:4;for(let i=0;i<n;i++)puff(S,{x:e.x+R1()*0.4,y:0.4+Math.random()*0.7,z:e.z+R1()*0.4,vx:e.nx*2+R1()*2.2,vy:0.6+Math.random()*1.4,vz:e.nz*2+R1()*2.2,s:0.35,gs:1.4,c:tree?DUST:GREY,a:0.34,T:0.7+Math.random()*0.7,dr:2.2});
  if(tree&&lv>=1)for(let i=0;i<8+lv*9;i++)puff(S,{x:e.x+R1()*2.6,y:3.4+Math.random()*2.6,z:e.z+R1()*2.6,vx:R1()*0.8,vy:-0.4,vz:R1()*0.8,g:0.9,dr:0.7,s:0.10,gs:0,c:GREEN[i%3],a:1,T:2.2+Math.random()*2,k:1});}
L.step=function(S,dt){const c=S.car,W=S.W;RWS.lifeStep(W,S.life,c,dt,S.mode==="drive");};
/* once a frame, after the car is placed */
L.frame=function(S,dt){const W=S.W,c=S.car,m=S.cm,ev=W.ev;if(ev&&ev.length){W.ev=[];for(const e of ev){try{L.event(S,e);}catch(x){if(S.errors.length<20)S.errors.push("life "+x);}}}
  if(m){if(m._dv!==c.dmg.ver&&!m.bk)bend(S);m.body.updateMatrixWorld(true);S.DU.uDI.value.copy(m.body.matrixWorld).invert();if(m.glb&&m.dead)m.glb.glows.forEach(s=>{if(s.visible&&m.dead(s))s.visible=false;});if(m.steers[0])m.steers.forEach(h=>{h.rotation.z=h.position.x*(m.lean||0)>0?-(m.lean||0):0;});signals(S,dt);
    // light smoke from a crumpled nose (grey-white, thin; never fire)
    if(c.dmg.f>=0.75&&S.mode==="drive"&&dt>0){S.smk=(S.smk||0)+dt*(4+Math.min(5,Math.abs(c.v)*0.3));while(S.smk>1){S.smk--;const f=[Math.sin(c.yaw),Math.cos(c.yaw)],d=m.S.len/2-0.75;puff(S,{x:c.x+f[0]*d+f[1]*R1()*0.35,y:c.y+0.85,z:c.z+f[1]*d-f[0]*R1()*0.35,vx:f[0]*c.v*0.55+R1()*0.2,vy:0.75+Math.random()*0.5,vz:f[1]*c.v*0.55+R1()*0.2,s:0.35,gs:1.7,c:SMK,a:0.34,T:1.6+Math.random()*0.9,dr:0.8});}}
    // spray from wet tyres
    if(W.wet>0.4&&Math.abs(c.v)>9&&dt>0&&!S.lo){S.spr=(S.spr||0)+dt*Math.min(40,Math.abs(c.v)*0.8);while(S.spr>1){S.spr--;const f=[Math.sin(c.yaw),Math.cos(c.yaw)],sd=Math.random()<0.5?-0.8:0.8;puff(S,{x:c.x-f[0]*1.7+f[1]*sd,y:c.y+0.2,z:c.z-f[1]*1.7-f[0]*sd,vx:f[0]*c.v*0.45+R1()*0.5,vy:0.9+Math.random(),vz:f[1]*c.v*0.45+R1()*0.5,s:0.25,gs:1.5,c:[0.78,0.81,0.84],a:0.13,T:0.55,dr:2,g:1});}}}
  partStep(S,dt);placeStreet(S);weather(S);};
L.event=function(S,e){if(e.k==="speed"&&e.ok)return;/* inside what the chosen speed mode allows: nothing is said */if(window.RWMO)RWMO.hit(S,e);if(S.Q)RWQV.city(S,e);const calm=S.Q&&RWQ.quiet(S.Q)&&(e.k==="speed"||e.k==="red");if(calm)return;const N=RWUI.note?(...a)=>RWUI.note(S,...a):()=>{},T=RW_TEXT.life;
  if(e.k==="crash"||e.k==="traffic"){if(e.lv){snd.crash(e.lv);crashFx(S,e);S.shake=Math.max(S.shake,Math.min(0.55,0.14+e.lv*0.13));}S.lastBump=S.t;}
  else if(e.k==="scrape"){snd.scrape();for(let i=0;i<4;i++)puff(S,{x:e.x,y:0.5,z:e.z,vx:e.nx+R1(),vy:0.6,vz:e.nz+R1(),s:0.2,gs:0.8,c:GREY,a:0.25,T:0.6,dr:2});}
  else if(e.k==="honk"){const d=Math.hypot(e.x-S.car.x,e.z-S.car.z);if(d<70)setTimeout(()=>{if(RW.live)snd.honk(1-d/90);},(e.d||0)*1000);S.honks=(S.honks||0)+1;}
  else if(e.k==="knock"){snd.knock();S.knocks=(S.knocks||0)+1;}
  else if(e.k==="hole"){snd.hole();S.shake=Math.max(S.shake,0.18);if(S.cm){S.cm.pv+=0.5;S.cm.rv+=0.35;}if(!S.holeN){S.holeN=1;N(T.hole);}}
  else if(e.k==="speed"){snd.note();N(T.speed.replace("#",e.limit));}else if(e.k==="red"){snd.note();N(T.red);}else if(e.k==="goodstop"){N(T.goodstop,1);}else if(e.k==="park"){snd.note();N(T.park,1);}
  else if(e.k==="lowfuel"){snd.note();N(T.low);}else if(e.k==="nofuel"){snd.note();N(T.empty);}else if(e.k==="full"){snd.note();N(T.full,1);}else if(e.k==="fixed"){snd.wrench();N(T.fixed,1);}};
/* helpers the adventure pictures share */
L.kit={B,poly,box,lathe,geo,lin,UV,GREY:GREYUV,puff,flatMat(S,o){const p=Object.assign({},o);delete p.k;return flatMat(S,p);}};
L.fix=function(S){if(!RWS.dmgLevel(S.car.dmg))return false;RWS.repairCar(S.car);snd.wrench();RWUI.note(S,RW_TEXT.life.fixed,1);return true;};
L.stop=function(S){rainOff(S);clearTimeout(S.noteT);L.drop(S.cm);};
L.info=function(S){const D=S.car.dmg;return{level:RWS.dmgLevel(D),f:D.f,b:D.b,l:D.l,r:D.r,hits:D.hits.length,bentV:S.bentV||0,bendMs:S.bendMs||0,bends:S.bends||0,bent:!!(S.cm&&S.cm._dp&&S.cm._dp.some(p=>p.g1)),parts:S.pt?S.pt.a.length:0,pin:S.car.pin?{dir:S.car.pin.dir,tag:S.car.pin.tag}:null,fuel:S.car.fuel,rain:S.life.rain,dusk:S.life.dusk,wet:S.W.wet,ind:S.indNow||0,honks:S.honks||0,knocks:S.knocks||0,crack:S.DU.uDG.value.w};};
})();
