/* rw_people.js - Real World people, the drawing (job 1224-1834). Thirteen adults with a 22-bone skeleton (Microsoft Rocketbox, MIT, see people/THIRD_PARTY.txt).
   Every frame each visible person gets a real pose: recorded walk / run / stand / talk / phone / sit clips are blended, the step length follows the
   ground they really cover, a foot that is on the ground stays on its spot (two-bone leg solve), and standing people take small steps when they turn.
   The poses go to the GPU in one small picture (3 texels a bone, one row a person); three levels of mesh detail by distance. If the files cannot load, the older
   simple people are drawn instead (rw_city.js). Draw code only. */
(function(){
"use strict";
const P={state:"idle",A:null,v:1};window.RWP=P;
const NB=22,ROWS=48,TAU=Math.PI*2,PEL=0,HEAD=5,NECK=4,LH=9,RH=13,LEG=[[14,15,16,17],[18,19,20,21]];
P.PED=["m18","m04","b05","m14","m03","m15","g01","f11","f06","f09","g02","f08"];P.ME="m12";
P.WHO={adwoa:"f11",yaw:"m15",sena:"f09",ama:"f08",tunde:"m18",abena:"f06",efua:"g01",kojo:"b05",kofi:"m04"};   // the people with a job for you
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=v=>{v=clamp(v,0,1);return v*v*(3-2*v);},wrap=a=>RWS.angWrap(a);

/* ---------- loading: after the city is open, in the background ---------- */
P.load=function(){if(P._p)return P._p;P.state="load";P.t0=performance.now();const X=window.RWR&&RWR._x;if(!X){P.state="fail";return P._p=Promise.resolve(false);}
  const d="../people/";return P._p=Promise.all([X.get(d+"people.json","json"),X.get(d+"people.bin","arrayBuffer"),X.basis()]).then(async([ix,bin,B])=>{
    const A={ix,bin,by:{},clip:{}};for(const k in ix.clips){const c=ix.clips[k],q=new Int16Array(bin,c.q,c.n*NB*4),f=new Float32Array(q.length);for(let i=0;i<q.length;i++)f[i]=q[i]/32767;A.clip[k]=Object.assign({},c,{q:f,r:new Float32Array(bin.slice(c.r,c.r+c.n*12)),k});}
    let bytes=bin.byteLength;const one=async m=>{try{const b=await X.get(d+m.id+".ktx2","arrayBuffer");const t=X.transcode(B.M,b,"p_"+m.id);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=4;bytes+=b.byteLength;A.by[m.id]=person(m,t,bin);}catch(e){console.warn("person "+m.id,e);}};
    const L=ix.people.slice();await Promise.all([0,1,2].map(async()=>{while(L.length)await one(L.shift());}));
    A.bytes=bytes;A.peds=P.PED.map((id,i)=>A.by[id]?i:-1).filter(i=>i>=0);if(A.peds.length<4)throw new Error("too few people");P.A=A;P.state="ok";P.ms=performance.now()-P.t0;return true;})
   .catch(e=>{console.warn("people",e);P.state="fail";P._p=null;P.err=String(e);return false;});};
function person(m,tex,bin){const o={id:m.id,skin:SKIN[m.id],hem:HEM[m.id],sex:m.sex,h:m.h,leg:m.leg,tex,off:new Float32Array(m.off.flat()),bp:new Float32Array(m.bp.flat()),bi:new Float32Array(m.bq.flat()),geo:[]};for(let i=0;i<NB;i++)for(let k=0;k<3;k++)o.bi[i*4+k]*=-1;   // inverse of the rest turn
  o.sole=m.sole.map(v=>new Float32Array(v));o.L1=Math.hypot(...m.off[15]);o.L2=Math.hypot(...m.off[16]);o.raw=m.lod;return o;}
/* the arrays are made once per person and kept; each set of meshes gets its own thin wrappers round the same arrays */
function geoOf(m,l,cap){const T=THREE,c=(m.gc||(m.gc=[]))[l]||(m.gc[l]=geoData(m,l)),g=new T.BufferGeometry();for(const n in c.at){const a=c.at[n];g.setAttribute(n,new T.BufferAttribute(a.array,a.itemSize,a.normalized));}g.setIndex(new T.BufferAttribute(c.ix.array,1));g.setAttribute("aIn",new T.InstancedBufferAttribute(new Float32Array(cap*4),4));g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2);return g;}
function geoData(m,l){const T=THREE,k=m.raw[l],b=m.bin||P.A.bin,g=new T.BufferGeometry(),p4=new Int16Array(b,k.p,k.n*4),n4=new Int8Array(b,k.nr,k.n*4),p=new Float32Array(k.n*3),K=new Uint8Array(k.n*2),n=new Int8Array(k.n*4);
  for(let i=0;i<k.n;i++){for(let j=0;j<3;j++){p[i*3+j]=p4[i*4+j]/32767*2.2;n[i*4+j]=n4[i*4+j];}K[i*2]=p4[i*4+3]?255:0;K[i*2+1]=n4[i*4+3]>60?255:0;}
  g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("normal",new T.BufferAttribute(n,4,true));g.setAttribute("aUv",new T.BufferAttribute(new Uint16Array(b.slice(k.uv,k.uv+k.n*4)),2,true));g.setAttribute("aK",new T.BufferAttribute(K,2,true));
  g.setAttribute("aBi",new T.BufferAttribute(new Uint8Array(b.slice(k.bi,k.bi+k.n*4)),4));g.setAttribute("aBw",new T.BufferAttribute(new Uint8Array(b.slice(k.bw,k.bw+k.n*4)),4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(k.i,k.i+k.t*2)),1));
  {// which part of the body a corner belongs to, for swimwear: x = swim top, y = shorts, z = bare skin
    const bi=new Uint8Array(b,k.bi,k.n*4),bw=new Uint8Array(b,k.bw,k.n*4),sw=new Uint8Array(k.n*3);for(let i=0;i<k.n;i++)for(let j=0;j<4;j++){const z=ZONE[bi[i*4+j]];if(z>=0)sw[i*3+z]=Math.min(255,sw[i*3+z]+bw[i*4+j]);}g.setAttribute("aSw",new T.BufferAttribute(sw,3,true));}
  return{at:g.attributes,ix:g.index};}

/* ---------- swimwear: a two-colour swim shirt with a chest band, swim shorts with a waistband, cord and side stripe, cut at clean lines
   measured on the standing body; arms, legs and feet bare, and the shoe under the paint drawn in to the size of a foot ---------- */
const ZONE=[1,0,0,0,-1,-1,0,0,2,-1,0,0,2,-1,1,2,2,2,1,2,2,2];   // by bone: 0 swim shirt, 1 shorts, 2 skin, -1 as drawn (head, neck, hands)
const SWIM=[["#1c6fb8","#14406b"],["#d9481f","#7a2410"],["#0f8a7a","#0a4a44"],["#6b3fa0","#35205a"],["#c92f5e","#6e1732"],["#18a0b8","#173a5e"]];
/* the colour of each person's skin, measured from the hands and face in their own picture (tools/sw_skin.js), for the legs and feet.
   foot: where the middle of the foot is, and how far forward the toes reach */
const SKIN={m12:"#623e2e",m18:"#5c382a",m04:"#805239",b05:"#8e5f45",m14:"#bc866f",m03:"#b8816a",m15:"#966445",g01:"#a26a44",f11:"#9d694a",f06:"#c28e6a",f09:"#966144",g02:"#c48569",f08:"#8d5d47",kb1:"#a0684e",kb2:"#704433",kb3:"#ce967e",kb4:"#704433",kg1:"#ce967c",kg2:"#966142",kg3:"#7c503a",kg4:"#ce926a",as1:"#704434",as2:"#8e5e44",ab1:"#ba856b",ab2:"#925f49",ab3:"#c69273",ac1:"#965e3a",ac2:"#c69176",ac3:"#bc866d"};
const HEM={kg2:0.2,kg4:0.2,f06:0.3,m15:0.52,f11:0.52};   // where the swim shorts end for the ones who have a skirt or a long coat underneath: it becomes a swim skirt
function skinOf(m){const k=m.raw[0],b=m.bin||P.A.bin,p=new Int16Array(b,k.p,k.n*4);let x0=1e9,x1=0,z1=-1e9;
  for(let i=0;i<k.n;i++){if(p[i*4+1]/32767*2.2>=0.06)continue;const x=Math.abs(p[i*4]/32767*2.2);x0=Math.min(x0,x);x1=Math.max(x1,x);z1=Math.max(z1,p[i*4+2]/32767*2.2);}
  return{c:m.skin||"#a06a4c",foot:new THREE.Vector2((x0+x1)/2-0.0125,z1)};}
/* ---------- one scene's set of meshes ---------- */
const VH="uniform highp sampler2D tBn;attribute vec4 aBi,aBw,aIn;attribute vec2 aUv,aK;attribute vec3 aSw;uniform float uSwim;uniform highp vec2 uFoot;varying vec3 vSw;varying vec3 vPr;varying vec2 vPu,vPk;varying vec3 vPt;vec4 sk0,sk1,sk2;\nvoid skin4(){sk0=sk1=sk2=vec4(0.0);int y=int(aIn.x+0.5);for(int k=0;k<4;k++){float w=aBw[k];if(w>0.0){int x=int(aBi[k]+0.5)*3;sk0+=w*texelFetch(tBn,ivec2(x,y),0);sk1+=w*texelFetch(tBn,ivec2(x+1,y),0);sk2+=w*texelFetch(tBn,ivec2(x+2,y),0);}}}\n",
 VB="vPr=position;if(uSwim>0.5&&position.y<0.14&&abs(position.x)<0.3){float k=smoothstep(0.14,0.08,position.y),c=sign(position.x)*(uFoot.x+0.25*position.z);transformed.x=mix(position.x,c+(position.x-c)*0.8,k);transformed.y*=1.0-0.3*k*smoothstep(0.02,0.12,position.z);}{vec4 q=vec4(transformed,1.0);transformed=vec3(dot(sk0,q),dot(sk1,q),dot(sk2,q));}vPu=aUv;vPk=aK;vSw=aSw;vPt=aIn.yzw;";
/* one person's three meshes: made for everybody at the start, and again for you when you change your look (rw_hero.js) */
function add(S,F,id){const T=THREE,m=P.A.by[id],cap=id===P.ME?1:5,mt=S.rstd({roughness:0.8,side:T.DoubleSide}),h=[...id].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7),col=SWIM[h%SWIM.length],sk0=skinOf(m),c=q=>{const x=new T.Color(q);x.convertSRGBToLinear();return x;},sw={uSwim:{value:0},uGlow:{value:0},uSw1:{value:c(col[0])},uSw2:{value:c(m.sex==="f"?col[0]:col[1])},uSkin:{value:c(sk0.c)},uFoot:{value:sk0.foot},uBody:{value:new T.Vector2(m.bp[14*3+1],m.hem||m.bp[15*3+1]+0.1)}};
    const mat=RWR.wp(S,mt,{key:"folk",so:"0.3",u:Object.assign({tBn:F.uBn,tPs:{value:m.tex}},sw),vh:VH,vn:"skin4();objectNormal=vec3(dot(sk0.xyz,objectNormal),dot(sk1.xyz,objectNormal),dot(sk2.xyz,objectNormal));",vb:VB,
      ve:"vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);",fh:"uniform sampler2D tPs;uniform float uSwim,uGlow;uniform vec3 uSw1,uSw2;uniform vec3 uSkin;uniform vec2 uBody;uniform highp vec2 uFoot;varying vec3 vSw,vPr;varying vec2 vPu,vPk;varying vec3 vPt;",
      col:"{vec4 t=texture2D(tPs,vPu);if(vPk.x>0.5&&t.a<0.38)discard;diffuseColor.rgb=sL(t.rgb)*mix(vec3(1.0),vPt,vPk.y);if(uSwim>0.5){vec3 r=vPr;float ax=abs(r.x),w=max(fwidth(r.y),0.0008),wx=max(fwidth(r.x),0.0008),body=smoothstep(0.35,0.65,vSw.x+vSw.y+vSw.z),arm=smoothstep(0.24,0.25,ax)*step(uBody.x,r.y),yk=uBody.y,yw=uBody.x+0.075;vec3 sk=uSkin,wh=vec3(0.82),c=uSw1;c=mix(c,uSw2,max(smoothstep(0.155,0.165,ax)*step(1.1,r.y),0.0));c=mix(c,wh,(1.0-arm)*(1.0-smoothstep(0.165,0.175,ax))*smoothstep(yw+0.06-w,yw+0.06+w,r.y)*(1.0-smoothstep(yw+0.07-w,yw+0.07+w,r.y)));vec3 b=uSw2;b=mix(b,wh,smoothstep(0.158-wx,0.158+wx,ax)*(1.0-smoothstep(0.02,0.026,abs(r.z+0.005))));b=mix(b,uSw1,smoothstep(yw-0.035-w,yw-0.035+w,r.y));b=mix(b,wh,step(0.0,r.z)*(1.0-smoothstep(0.002,0.002+wx,abs(ax-0.012)))*step(yw-0.11,r.y)*step(r.y,yw-0.02));b=mix(b,uSw1,1.0-smoothstep(yk+0.012-w,yk+0.012+w,r.y));c=mix(c,b,(1.0-arm)*(1.0-smoothstep(yw-w,yw+w,r.y)));c*=0.92+0.16*dot(t.rgb,vec3(0.33));float bare=max((1.0-arm)*(1.0-smoothstep(yk-w,yk+w,r.y)),arm*smoothstep(0.325-wx,0.325+wx,ax));{float fx=ax-uFoot.x-0.25*r.z,tz=smoothstep(uFoot.y-0.05,uFoot.y-0.042,r.z)*step(r.y,0.09)*(1.0-arm),q=abs(fract((fx+0.052)/0.021)-0.5);sk*=1.0-0.45*tz*smoothstep(0.38,0.47,q);sk*=1.0-0.12*step(r.y,0.02)*(1.0-arm);}c=mix(c,sk,bare);diffuseColor.rgb=mix(diffuseColor.rgb,c,body);}diffuseColor.rgb*=1.0+uGlow;}",rough:"roughnessFactor=mix(0.62,0.9,vPk.y);"});
    F.by[id]={m,sw,mesh:[0,1,2].map(l=>{const q=new T.InstancedMesh(geoOf(m,l,cap),mat,cap);q.count=0;q.visible=false;q.frustumCulled=false;q.castShadow=!S.lo&&l<2;q.receiveShadow=!S.lo;q.customDepthMaterial=F.depth;S.scene.add(q);return q;})};}
P.drop=function(S,id){const F=S&&S.fk;if(!F)return;if(id==="me"){const an=F.an.get("me");if(an){F.rows.push(an.row);F.an.delete("me");}}/* he may have walked as somebody else until now */const o=F.by[id];if(!o)return;for(const q of o.mesh){S.scene.remove(q);q.geometry.dispose();q.dispose&&q.dispose();}o.mesh[0].material.dispose();delete F.by[id];};
P.add=function(S,id){if(S&&S.fk&&P.A.by[id]&&!S.fk.by[id])add(S,S.fk,id);};P.person=person;
function build(S){const T=THREE,A=P.A,F={by:{},rows:[],an:new Map(),D:new T.Object3D(),fig:[],calls:0};S.fk=F;for(let i=ROWS-1;i>=0;i--)F.rows.push(i);
  F.data=new Float32Array(NB*3*ROWS*4);F.tex=new T.DataTexture(F.data,NB*3,ROWS,T.RGBAFormat,T.FloatType);F.tex.internalFormat="RGBA32F";F.tex.minFilter=F.tex.magFilter=T.NearestFilter;F.tex.generateMipmaps=false;F.uBn={value:F.tex};
  F.depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});F.depth.onBeforeCompile=s=>{s.uniforms.tBn=F.uBn;s.vertexShader=VH+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nskin4();"+VB);};F.depth.customProgramCacheKey=()=>"folkDepth";F.depth.userData.rwp=1;
  for(const id in A.by)add(S,F,id);
  F.blob=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:S.shared.blob,color:0,transparent:true,opacity:0.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),ROWS);F.blob.material.userData.lin=1;F.blob.count=0;F.blob.frustumCulled=false;S.scene.add(F.blob);
  const pg=new T.BoxGeometry(0.148,0.009,0.072),pm=S.rstd({color:0x0b0c0e,roughness:0.25});F.phone=new T.InstancedMesh(pg,RWR.wp(S,pm,{key:"folkPhone"}),ROWS);F.phone.count=0;F.phone.frustumCulled=false;S.scene.add(F.phone);
  S.PD.avail=A.peds;for(const p of S.PD.list)if(!A.peds.includes(p.m))p.gone=1;return F;}

/* ---------- skeleton maths (quaternions x,y,z,w in flat arrays) ---------- */
function qmul(o,oi,a,ai,b,bi){const ax=a[ai],ay=a[ai+1],az=a[ai+2],aw=a[ai+3],bx=b[bi],by=b[bi+1],bz=b[bi+2],bw=b[bi+3];o[oi]=aw*bx+ax*bw+ay*bz-az*by;o[oi+1]=aw*by-ax*bz+ay*bw+az*bx;o[oi+2]=aw*bz+ax*by-ay*bx+az*bw;o[oi+3]=aw*bw-ax*bx-ay*by-az*bz;}
function qrot(o,oi,q,qi,v,vi,s){const x=v[vi]*s,y=v[vi+1]*s,z=v[vi+2]*s,a=q[qi],b=q[qi+1],c=q[qi+2],w=q[qi+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[oi]=x+w*tx+b*tz-c*ty;o[oi+1]=y+w*ty+c*tx-a*tz;o[oi+2]=z+w*tz+a*ty-b*tx;}
/* shortest turn that takes direction a to direction b */
function qfrom(o,ax,ay,az,bx,by,bz){const la=Math.hypot(ax,ay,az)||1,lb=Math.hypot(bx,by,bz)||1;ax/=la;ay/=la;az/=la;bx/=lb;by/=lb;bz/=lb;let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,w=1+ax*bx+ay*by+az*bz;const l=Math.hypot(x,y,z,w)||1;o[0]=x/l;o[1]=y/l;o[2]=z/l;o[3]=w/l;}
const mkPose=()=>({q:new Float32Array(NB*4),r:new Float32Array(3)}),PA=mkPose(),PB=mkPose(),PC=mkPose(),PD2=mkPose(),GQ=new Float32Array(NB*4),GP=new Float32Array(NB*3),TQ=new Float32Array(4),TV=new Float32Array(3),TW=new Float32Array(4),HE=new Float32Array(3),BA=new Float32Array(3),TI=new Float32Array(3);
function sample(c,t,o,k){const n=c.n;let f=t*c.fps,i,j;if(c.loop){f=((f%n)+n)%n;i=Math.floor(f);j=(i+1)%n;}else{f=clamp(f,0,n-1.001);i=Math.floor(f);j=i+1;}const w=f-i,q=c.q,a=i*NB*4,b=j*NB*4;for(let e=0;e<NB*4;e+=4){const x=q[a+e],y=q[a+e+1],z=q[a+e+2],s=q[a+e+3];let u=q[b+e],v=q[b+e+1],p=q[b+e+2],d=q[b+e+3];if(x*u+y*v+z*p+s*d<0){u=-u;v=-v;p=-p;d=-d;}o.q[e]=x+(u-x)*w;o.q[e+1]=y+(v-y)*w;o.q[e+2]=z+(p-z)*w;o.q[e+3]=s+(d-s)*w;}for(let e=0;e<3;e++)o.r[e]=(c.r[i*3+e]*(1-w)+c.r[j*3+e]*w)*k;return o;}
function mix(a,b,w,from,to){if(w<=0)return a;for(let e=(from||0)*4,E=(to==null?NB:to)*4;e<E;e+=4){const s=a.q[e]*b.q[e]+a.q[e+1]*b.q[e+1]+a.q[e+2]*b.q[e+2]+a.q[e+3]*b.q[e+3]<0?-w:w;for(let k=0;k<4;k++)a.q[e+k]=a.q[e+k]*(1-w)+b.q[e+k]*s;}if(!from)for(let k=0;k<3;k++)a.r[k]+=(b.r[k]-a.r[k])*w;return a;}

/* ---------- one person's animation ---------- */
function newAnim(F,m,seed){return{m,row:F.rows.pop(),ph:seed%1,lay:[],act:"",lw:0,st:seed*7%1<0.5?"walkA":"walkB",id:seed*5%1<0.5?"idleA":"idleB",hy:0,hp:0,drop:0,y:null,feet:[0,1].map(()=>({on:false,lx:0,lz:0,yaw:0,gy:0,ox:0,oz:0,oy:0,step:0,pv:1,c:1})),t:seed*40,seen:-9,slip:0,V:0,sc:1};}
const clipOf=(an,n)=>P.A.clip[an.m.sex+n]||P.A.clip["m"+n];
function ground(S,x,z){return RWS.heightAt(S.W,x,z)+RWR.lift(S,x,z);}
/* a hand-set pose: hm.aim = {bone: direction in the body's own frame}; a turned bone carries everything below it with it */
const KID={1:2,2:3,3:4,4:5,7:8,8:9,11:12,12:13,14:15,15:16,16:17,18:19,19:20,20:21},DQ=new Float32Array(NB*4);
function aimPose(m,h){const PAR=P.A.ix.par;for(let b=0;b<NB;b++){const a=PAR[b],e=b*4;if(a<0){DQ.set([0,0,0,1],e);continue;}for(let k=0;k<4;k++)DQ[e+k]=DQ[a*4+k];
   qmul(TW,0,DQ,e,GQ,e);qrot(TV,0,GQ,a*4,m.off,b*3,1);GP[b*3]=GP[a*3]+TV[0];GP[b*3+1]=GP[a*3+1]+TV[1];GP[b*3+2]=GP[a*3+2]+TV[2];
   const want=h.aim&&h.aim[b],c=KID[b];if(want&&c){qrot(TV,0,TW,0,m.off,c*3,1);qfrom(TQ,TV[0],TV[1],TV[2],want[0],want[1],want[2]);qmul(HQ,0,TQ,0,DQ,e);DQ.set(HQ,e);qmul(HQ,0,TQ,0,TW,0);TW.set(HQ);}
   if(b===HEAD&&h.head){TQ[0]=Math.sin(h.head/2);TQ[1]=0;TQ[2]=0;TQ[3]=Math.cos(h.head/2);qmul(HQ,0,TQ,0,TW,0);TW.set(HQ);}
   GQ.set(TW,e);}}
const HQ=new Float32Array(4);
/* o: x,z,yaw,v (real ground speed), act (idle talk listen text wave), sit 0..1, look (head turn, radians) */
function pose(S,an,o,dt){const m=an.m,K=m.leg,F=S.fk;an.t+=dt;const fresh=S.t-an.seen>0.4||Math.hypot(o.x-an.px,o.z-an.pz)>1.5;an.seen=S.t;an.px=o.x;an.pz=o.z;const gyB=o.gy!=null?o.gy:ground(S,o.x,o.z);an.y=an.y==null||fresh?gyB:an.y+(gyB-an.y)*(1-Math.exp(-dt*9));
  // the standing pose under it all: new activities melt in over half a second
  const nm=o.act==="talk"||o.act==="listen"||o.act==="text"||o.act==="wave"?o.act:an.id;if(an.act!==nm){an.act=nm;an.lay.push({c:clipOf(an,nm),t:nm==="wave"?0:an.t%7,w:an.lay.length?0:1});if(an.lay.length>3)an.lay.shift();}
  an.lay.forEach((l,i)=>{l.t+=dt;if(i)l.w=Math.min(1,l.w+dt/0.55);});while(an.lay.length>1&&an.lay[1].w>=1){an.lay.shift();an.lay[0].w=1;}
  if(o.act==="wave"&&an.lay[an.lay.length-1].t>an.lay[an.lay.length-1].c.n/an.lay[an.lay.length-1].c.fps){an.act="";/* wave, then rest a moment */if(!an.rest){an.rest=1.5+an.row%3;}}
  const p0=an.lay[0],k0=K/p0.c.leg;const B=sample(p0.c,p0.t,PA,k0);for(let i=1;i<an.lay.length;i++)mix(B,sample(an.lay[i].c,an.lay[i].t,PB,K/an.lay[i].c.leg),ss(an.lay[i].w));
  // walking and running: one shared step clock, driven by metres, so the feet and the ground agree
  const v=Math.max(0,o.v);an.V+=(v-an.V)*Math.min(1,dt*10);const lwT=ss((an.V-0.08)/0.55);an.lw+=clamp(lwT-an.lw,-dt*4.5,dt*4.5);const lw=an.lw,sz=an.sc;let con=null,adj=1;
  if(lw>0.001){const wk=clipOf(an,an.st),rn=clipOf(an,"run"),sp=m.sex==="m"?P.A.clip.msprint:null,vW=wk.stride/wk.n*wk.fps,vR=rn.stride/rn.n*rn.fps,wr=ss((an.V-1.85)/0.75),ws=sp?ss((an.V-3.0)/2.2):0;
    const nS=(wk.stride*(1-wr)+rn.stride*wr)*(1-ws)+(sp?sp.stride*ws:0),nV=(vW*(1-wr)+vR*wr)*(1-ws)+(sp?5.91*ws:0),k=K/wk.leg*sz;adj=clamp(Math.pow(Math.max(an.V,0.15)/(nV*k),0.5),0.55,1.3);
    an.ph=(an.ph+(o.back?-1:1)*v*dt/(nS*k*adj))%1;if(an.ph<0)an.ph+=1;const L=sample(wk,an.ph*wk.n/wk.fps,PC,K/wk.leg);if(wr>0)mix(L,sample(rn,an.ph*rn.n/rn.fps,PD2,K/rn.leg),wr);if(ws>0)mix(L,sample(sp,an.ph*sp.n/sp.fps,PD2,K/sp.leg),ws);mix(B,L,lw);an.rn=wr*(1-ws);con=(ws>0.5?sp:wr>0.5?rn:wk).con;}
  if(o.hail){const c=clipOf(an,"wave"),L=c.n/c.fps;mix(B,sample(c,an.t%L,PD2,1),0.9*o.hail,10,14);}   // one arm says "a little room, please" while the legs walk on
  const se=ss(o.sit||0);if(se>0){const sc=clipOf(an,an.id==="idleA"?"sit":"sitB"),Q=sample(sc,an.t,PC,K/sc.leg);if(o.act==="text")mix(Q,sample(clipOf(an,"text"),an.t,PD2,1),1,1,14);mix(B,Q,se);}
  // forward kinematics in the person's own frame
  an.hy+=(clamp(o.look||0,-1.1,1.1)-an.hy)*Math.min(1,dt*4);const PAR=P.A.ix.par,q=B.q;
  for(let b=0;b<NB;b++){const e=b*4,l=1/(Math.hypot(q[e],q[e+1],q[e+2],q[e+3])||1);q[e]*=l;q[e+1]*=l;q[e+2]*=l;q[e+3]*=l;const a=PAR[b];if(a<0){for(let k=0;k<4;k++)GQ[k]=q[k];GP[0]=B.r[0];GP[1]=B.r[1]-an.drop;GP[2]=B.r[2];continue;}
    qmul(GQ,e,GQ,a*4,q,e);if((b===NECK||b===HEAD)&&Math.abs(an.hy)>0.01){const h=an.hy*0.25;TQ[0]=0;TQ[1]=Math.sin(h);TQ[2]=0;TQ[3]=Math.cos(h);qmul(TW,0,TQ,0,GQ,e);GQ.set(TW,e);}qrot(TV,0,GQ,a*4,m.off,b*3,1);GP[b*3]=GP[a*3]+TV[0];GP[b*3+1]=GP[a*3+1]+TV[1];GP[b*3+2]=GP[a*3+2]+TV[2];}
  if(o.hm){aimPose(m,o.hm);an.drop=0;for(const f of an.feet){f.on=false;f.ox=f.oz=f.oy=0;f.step=0;}}
  // feet: heel first, then the ball of the foot. The point that carries the weight is pinned to its spot in the city; the leg is solved back from it
  const sy=Math.sin(o.yaw),cy=Math.cos(o.yaw);let need=0;
  for(let s=0;!o.hm&&s<2;s++){const[hB,kB,aB,tB]=LEG[s],f=an.feet[s],oth=an.feet[1-s],ax=GP[aB*3],ay=GP[aB*3+1],az=GP[aB*3+2],dz=(adj-1)*lw*(az-GP[hB*3+2]);
    // heel, ball, toe tip seen from the ankle (person's frame)
    qrot(HE,0,GQ,aB*4,m.sole[s*3],0,1);qrot(BA,0,GQ,tB*4,m.sole[s*3+1],0,1);qrot(TI,0,GQ,tB*4,m.sole[s*3+2],0,1);const jx=GP[tB*3]-ax,jy=GP[tB*3+1]-ay,jz=GP[tB*3+2]-az;BA[0]+=jx;BA[1]+=jy;BA[2]+=jz;TI[0]+=jx;TI[1]+=jy;TI[2]+=jz;
    const low=Math.min(HE[1],BA[1],TI[1])+ay,wx=o.x+(ax*cy+(az+dz)*sy)*sz,wz=o.z+(-ax*sy+(az+dz)*cy)*sz;   // where the clip wants this ankle, in the city
    let want,cl=0;if(lw>0.5&&con){const c=con[s];let d=an.ph-c[0];d-=Math.floor(d);want=d<c[1];if(!want){const u=Math.sin(Math.PI*(d-c[1])/(1-c[1]));cl=o.me&&m.sex==="f"?(0.045+0.05*(an.rn||0))*Math.pow(Math.max(0,u),0.5):0.026*u;}}else want=lw<0.35||f.on;
    if(fresh){f.on=false;f.ox=f.oz=f.oy=0;f.step=0;f.gy=ground(S,wx,wz);f.c=1;}
    let px,pz,yo=0,lift=0;const piv=(v,yo,k)=>{const c=Math.cos(o.yaw+yo),n=Math.sin(o.yaw+yo);return k?(-v[0]*n+v[2]*c)*sz:(v[0]*c+v[2]*n)*sz;},pin=(x,z,yo)=>{f.pv=BA[1]<=HE[1]+0.004?1:0;const v=f.pv?BA:HE;f.lx=x+piv(v,yo,0);f.lz=z+piv(v,yo,1);f.yaw=o.yaw+yo;f.on=true;};
    if(f.step>0){// a small step on the spot: to turn, or to settle after stopping
      f.step=Math.max(0,f.step-dt/0.34);const u=ss(1-f.step);px=f.sx+(wx-f.sx)*u;pz=f.sz+(wz-f.sz)*u;yo=wrap(f.syaw+wrap(o.yaw-f.syaw)*u-o.yaw);lift=Math.sin(Math.PI*(1-f.step))*0.05;if(f.step<=0){f.gy=ground(S,px,pz);pin(px,pz,yo);}if(lw>0.6){f.step=0;f.on=false;f.ox=px-wx;f.oz=pz-wz;f.oy=yo;}}
    else if(f.on&&want){yo=wrap(f.yaw-o.yaw);let v=f.pv?BA:HE;px=f.lx-piv(v,yo,0);pz=f.lz-piv(v,yo,1);const np=BA[1]<HE[1]-0.004?1:HE[1]<BA[1]-0.004?0:f.pv;if(np!==f.pv)pin(px,pz,yo);   // the weight rolls from heel to ball: same place, new pivot
      const er=Math.hypot(px-wx,pz-wz);
      if(lw<0.35&&oth.step<=0&&(er>0.075||Math.abs(yo)>0.42)){f.step=1;f.on=false;f.sx=px;f.sz=pz;f.syaw=f.yaw;}
      else if(er>0.34*sz||Math.abs(yo)>1.0){f.on=false;f.ox=px-wx;f.oz=pz-wz;f.oy=yo;}}
    else if(want&&!f.on){px=wx+f.ox;pz=wz+f.oz;yo=f.oy;f.gy=ground(S,px,pz);pin(px,pz,yo);}   // touches down
    else{if(f.on){yo=wrap(f.yaw-o.yaw);const v=f.pv?BA:HE;f.ox=f.lx-piv(v,yo,0)-wx;f.oz=f.lz-piv(v,yo,1)-wz;f.oy=yo;f.on=false;}const e=Math.exp(-dt*11);f.ox*=e;f.oz*=e;f.oy*=e;px=wx+f.ox;pz=wz+f.oz;yo=f.oy;if((S.frame+s*2+an.row)%4===0)f.gt=ground(S,wx+sy*0.15,wz+cy*0.15);if(f.gt!=null)f.gy+=(f.gt-f.gy)*Math.min(1,dt*12);}
    yo=clamp(yo,-1,1);f.c+=((want||f.on?1:0)-f.c)*Math.min(1,dt*22);const dy=(f.gy-an.y)/sz+lift+(low<0?-low:-Math.min(low,0.05)*f.c)+Math.max(0,cl-Math.max(0,low));   // soles on the ground, never under it
    // back into the person's frame
    const ux=(px-o.x)/sz,uz=(pz-o.z)/sz,gx=ux*cy-uz*sy,gy=ay+dy,gz=ux*sy+uz*cy;
    const hx=GP[hB*3],hy=GP[hB*3+1],hz=GP[hB*3+2],L1=m.L1,L2=m.L2;let X=gx-hx,Y=gy-hy,Z=gz-hz,d=Math.hypot(X,Y,Z);const mx=(L1+L2)*0.9985;if(d>mx){const h2=X*X+Z*Z,r=mx*mx-h2,nd=r>0?-Y-Math.sqrt(r):0.12;need=Math.max(need,clamp(nd+an.drop,0,0.14));X*=mx/d;Y*=mx/d;Z*=mx/d;d=mx;}
    // two-bone solve, knee bends the way the recording bends it
    let kx=GP[kB*3]-hx,ky=GP[kB*3+1]-hy,kz=GP[kB*3+2]-hz;const ox=ax-hx,oy2=ay-hy,oz=az-hz,ol=ox*ox+oy2*oy2+oz*oz,pr=(kx*ox+ky*oy2+kz*oz)/ol;let nx=kx-ox*pr,ny=ky-oy2*pr,nz=kz-oz*pr;const nl=Math.hypot(nx,ny,nz);nz+=nl<0.05?0.03:0;const ix=X/d,iy=Y/d,iz=Z/d,dn=nx*ix+ny*iy+nz*iz;nx-=ix*dn;ny-=iy*dn;nz-=iz*dn;const n2=Math.hypot(nx,ny,nz)||1;nx/=n2;ny/=n2;nz/=n2;
    const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a)),qx=ix*a+nx*h,qy=iy*a+ny*h,qz=iz*a+nz*h;
    qfrom(TQ,kx,ky,kz,qx,qy,qz);qmul(TW,0,TQ,0,GQ,hB*4);GQ.set(TW,hB*4);const cx=ax-GP[kB*3],cy2=ay-GP[kB*3+1],cz=az-GP[kB*3+2];qfrom(TQ,cx,cy2,cz,X-qx,Y-qy,Z-qz);qmul(TW,0,TQ,0,GQ,kB*4);GQ.set(TW,kB*4);
    GP[kB*3]=hx+qx;GP[kB*3+1]=hy+qy;GP[kB*3+2]=hz+qz;GP[aB*3]=hx+X;GP[aB*3+1]=hy+Y;GP[aB*3+2]=hz+Z;
    if(yo){TQ[0]=0;TQ[1]=Math.sin(yo/2);TQ[2]=0;TQ[3]=Math.cos(yo/2);for(const b of[aB,tB]){qmul(TW,0,TQ,0,GQ,b*4);GQ.set(TW,b*4);}}
    qrot(TV,0,GQ,aB*4,m.off,tB*3,1);GP[tB*3]=GP[aB*3]+TV[0];GP[tB*3+1]=GP[aB*3+1]+TV[1];GP[tB*3+2]=GP[aB*3+2]+TV[2];}
  an.hand=an.hand||[0,0,0];an.hand[0]=GP[RH*3];an.hand[1]=GP[RH*3+1];an.hand[2]=GP[RH*3+2];an.hip=an.hip||[0,0,0];an.hip[0]=GP[0];an.hip[1]=GP[1];an.hip[2]=GP[2];
  an.drop+=(need-an.drop)*Math.min(1,dt*(need>an.drop?14:5));
  // to the GPU: turn * inverse rest, 3 x 4
  const D=F.data;let w=an.row*NB*12;for(let b=0;b<NB;b++,w+=12){qmul(TQ,0,GQ,b*4,m.bi,b*4);const x=TQ[0],y=TQ[1],z=TQ[2],s=TQ[3],e=b*3,px=m.bp[e],py=m.bp[e+1],pz=m.bp[e+2],a=1-2*(y*y+z*z),b1=2*(x*y-z*s),c=2*(x*z+y*s),d=2*(x*y+z*s),e1=1-2*(x*x+z*z),f=2*(y*z-x*s),g=2*(x*z-y*s),h=2*(y*z+x*s),i=1-2*(x*x+y*y);
    D[w]=a;D[w+1]=b1;D[w+2]=c;D[w+3]=GP[e]-(a*px+b1*py+c*pz);D[w+4]=d;D[w+5]=e1;D[w+6]=f;D[w+7]=GP[e+1]-(d*px+e1*py+f*pz);D[w+8]=g;D[w+9]=h;D[w+10]=i;D[w+11]=GP[e+2]-(g*px+h*py+i*pz);}
  if(o.act==="text"&&(o.sit||0)<=1){const hq=an.hq||(an.hq=new Float32Array(8));hq.set(GQ.subarray(RH*4,RH*4+4));hq[4]=GP[RH*3];hq[5]=GP[RH*3+1];hq[6]=GP[RH*3+2];hq[7]=S.frame;}}
P.PH=[0.105,0.041,0.0,0,0,0.22];   // phone in the hand: along the palm, off the palm, sideways + three turns

/* ---------- every frame ---------- */
const TINT=[[1,1,1],[0.78,0.82,0.95],[1.12,1.0,0.86],[0.86,0.98,0.84],[0.95,0.80,0.76]];let FR=null,SP=null,PM=null;
function draw(S,an,o,dt,near2){const T=THREE,F=S.fk,cam=S.cam.position,d=Math.hypot(o.x-cam.x,o.z-cam.z);SP.center.set(o.x,(an.y||0)+1,o.z);SP.radius=d<16?9:1.6;const vis=FR.intersectsSphere(SP)||o.me;an.vis=vis;an.d=d;
  if(!vis||d>230){an.t+=dt;return;}an.acc=(an.acc||0)+dt;if(d>60&&(S.frame+an.row)%2&&!o.hm){}else{pose(S,an,o,an.acc);an.acc=0;F.posed++;}
  const l=o.me?0:S.lo?(d<26?1:2):S.det===0?(d<5?0:d<24?1:2):(d<9?0:d<34?1:2),B=F.by[an.m.id],q=B.mesh[l];if(q.count>=q.instanceMatrix.count)return;const D=F.D,i=q.count++;D.position.set(o.x,an.y,o.z);D.rotation.set(o.lie?-1.5*o.lie:0,o.yaw,0,"YXZ");if(o.lie)D.position.y+=0.13*o.lie;D.scale.setScalar(an.sc);
  if(o.hm&&!an.hip)return;
  if(o.hm){// turn the whole body about its hips, and put the hips where the caller wants them
    D.rotation.set(o.hm.pitch,o.yaw,o.hm.roll||0,"YXZ");const v=F.v3||(F.v3=new T.Vector3());v.set(an.hip[0],an.hip[1],an.hip[2]).multiplyScalar(an.sc).applyEuler(D.rotation);D.position.set(o.x-v.x,o.hm.y-v.y,o.z-v.z);}
  D.updateMatrix();q.setMatrixAt(i,D.matrix);if(o.me&&an.hand){const v=F.v4||(F.v4=new T.Vector3());v.set(an.hand[0],an.hand[1],an.hand[2]).applyMatrix4(D.matrix);o.handW=[v.x,v.y,v.z];}if(B.sw)B.sw.uSwim.value=o.swim?1:0;if(o.hm)D.position.set(o.x,an.y,o.z);if(o.lie){D.rotation.set(0,o.yaw,0);D.position.y-=0.13*o.lie;}const a=q.geometry.attributes.aIn.array,t=o.tint||TINT[0];a[i*4]=an.row;a[i*4+1]=t[0];a[i*4+2]=t[1];a[i*4+3]=t[2];F.drawn++;
  if(d<70&&(!o.hm||o.hm.shadow)){D.position.y+=0.025;D.scale.set(0.85,1,0.85);D.updateMatrix();F.blob.setMatrixAt(F.blob.count++,D.matrix);}
  if(an.hq&&S.frame-an.hq[7]<3&&d<30&&an.lay.length&&an.lay[an.lay.length-1].w>0.5){const H=an.hq,W=F.W||(F.W=[new T.Matrix4(),new T.Matrix4(),new T.Quaternion(),new T.Vector3(),new T.Vector3(1,1,1),new T.Euler()]);D.position.set(o.x,an.y,o.z);D.scale.setScalar(an.sc);D.updateMatrix();
    W[0].compose(W[3].set(H[4],H[5],H[6]),W[2].set(H[0],H[1],H[2],H[3]),W[4]);W[1].makeRotationFromEuler(W[5].set(P.PH[3],P.PH[4],P.PH[5]));W[1].setPosition(P.PH[0],P.PH[1],P.PH[2]);W[0].multiply(W[1]).premultiply(D.matrix);F.phone.setMatrixAt(F.phone.count++,W[0]);}}
P.ready=S=>P.state==="ok"&&!!S.X&&!!S.gl2;
P.waiting=S=>!!S.X&&(P.state==="load"&&performance.now()-P.t0<25000);
P.frame=function(S,dt){if(!P.ready(S)||!S.PD.folk)return;const T=THREE,F=S.fk||build(S);FR=FR||new T.Frustum();SP=SP||new T.Sphere();PM=PM||new T.Matrix4();S.cam.updateMatrixWorld();FR.setFromProjectionMatrix(PM.multiplyMatrices(S.cam.projectionMatrix,S.cam.matrixWorldInverse));const t0=performance.now();
  for(const id in F.by)for(const q of F.by[id].mesh)q.count=0;F.blob.count=F.phone.count=0;F.drawn=F.posed=0;F.n=(F.n||0)+1;
  const use=(k,id,seed,size)=>{let an=F.an.get(k);if(!an){if(!F.rows.length)return null;const m=P.A.by[id]||P.A.by[P.PED[P.A.peds[0]]];an=newAnim(F,m,seed);an.sc=size||1;F.an.set(k,an);}an.use=F.n;return an;};
  const w=S.mode==="walk"&&S.walk;
  for(const p of S.PD.list){const an=use(p,P.PED[p.m],(p.id*0.6180339)%1,p.size);if(!an)continue;const o=an.o||(an.o={});o.x=p.x;o.z=p.z;o.yaw=p.yaw;o.v=p.st==="sit"?0:p.real||0;o.back=p.v<-0.05;o.act=p.act&&p.st!=="walk"&&p.st!=="cross"&&p.st!=="wait"&&p.st!=="goto"&&p.dodge<=0?p.act:"idle";o.sit=p.st==="sit"?p.sit:0;o.gy=null;o.tint=TINT[Math.floor((p.tint||0)*4.99)];
    // eyes: a friend, or you when you come close
    let lk=0;if(p.st==="wait")lk=Math.sin(S.t*0.9+p.id)*0.9;else if(w&&p.act!=="text"){const dx=w.x-p.x,dz=w.z-p.z,d=Math.hypot(dx,dz);if(d<4.5){const a=wrap(Math.atan2(dx,dz)-p.yaw);if(Math.abs(a)<1.5)lk=a*0.8;}}o.look=lk;draw(S,an,o,dt);}
  if(w&&P.A.by[P.ME]&&!(S.mo&&S.mo.hide)){const an=use("me",P.ME,0.3,1),o=an.o||(an.o={me:1});const mv=w._x==null?0:Math.hypot(w.x-w._x,w.z-w._z)/Math.max(dt,1e-3);w._x=w.x;w._z=w.z;an.mv=(an.mv||0)+((dt>0?Math.min(mv,7):0)-(an.mv||0))*Math.min(1,dt*14);o.x=w.x;o.z=w.z;o.yaw=w.yaw;o.lie=w.lie||0;o.v=dt>0&&!w.lie?Math.min(mv,7):0;o.act="idle";o.look=clamp((w.turn||0)*2.2,-0.7,0.7);an.st="walkA";o.gy=w.gy!=null?w.gy:null;o.sit=w.sit||0;o.hm=w.hm||null;o.swim=w.swim||0;if(o.hm){o.v=0;o.look=0;}if(o.sit)o.v=0;draw(S,an,o,dt);w.handR=o.handW;}
  for(const f of F.fig){const an=use(f.k,f.look||P.WHO[f.who]||"m15",(f.x*0.37+f.z*0.11)%1,f.who==="kofi"?0.94:1);if(!an)continue;const o=an.o||(an.o={});o.x=f.x;o.z=f.z;o.yaw=f.face;o.v=0;if(an.rest){an.rest-=dt;if(an.rest<=0)an.rest=0;}o.act=f.wave&&!an.rest?"wave":"idle";o.look=0;o.gy=f.y;o.sit=f.sit||0;o.tint=f.tint||null;draw(S,an,o,dt);}F.fig.length=0;
  if(P.more)P.more(S,dt,use,draw);   // people somebody else looks after (rw_guard.js)
  for(const[k,an]of F.an)if(an.use!==F.n){F.rows.push(an.row);F.an.delete(k);}
  F.tex.needsUpdate=true;let c=0;for(const id in F.by)for(const q of F.by[id].mesh){q.visible=q.count>0;if(q.count){c++;q.instanceMatrix.needsUpdate=true;q.geometry.attributes.aIn.needsUpdate=true;}}
  F.blob.visible=F.blob.count>0;F.blob.instanceMatrix.needsUpdate=true;F.phone.visible=F.phone.count>0;F.phone.instanceMatrix.needsUpdate=true;F.calls=c;F.ms=(F.ms||0)*0.95+(performance.now()-t0)*0.05;};
P.fig=function(S,f,y){if(!S.fk)return;S.fk.fig.push({k:"fig:"+f.who+":"+Math.round(f.x)+":"+Math.round(f.z),who:f.who,x:f.x,z:f.z,y,face:f.face,wave:f.wave});};
P.stop=function(S){const F=S&&S.fk;if(!F)return;F.tex.dispose();S.fk=null;};
P.info=S=>S&&S.fk?{state:P.state,drawn:S.fk.drawn,posed:S.fk.posed,meshes:S.fk.calls,ms:+S.fk.ms.toFixed(3),bytes:P.A.bytes,load:Math.round(P.ms)}:{state:P.state,err:P.err||null};
P._pose=pose;
})();
