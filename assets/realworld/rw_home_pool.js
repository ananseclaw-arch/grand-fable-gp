/* rw_home_pool.js - the pool at home (job 1227-0330): a real basin with steps, moving water, swimming on top and under, floating, lying on a lounger.
   Rules (where you are, how deep, how you get out) are in rw_home_sim.js; this is the picture, the poses and the buttons.
   Nobody can drown: there is no breath to lose, and after a few seconds under water you come up by yourself. Swimwear is painted on: a swim top and shorts. */
(function(){"use strict";
if(!window.RWHR||!window.RWHM)return;
const M=RWHM,O=RWHR,T=O.T,IC=O.IC,KID=RW_VER.id==="kids",HM=RWM.HOME,PL=M.POOL,$=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2,wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};},lin=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return c;};
const X0=HM.x+(PL.u0+PL.u1)/2,SY=PL.surface,sfx=n=>{try{GPA.play(n);}catch(e){}};
const st=S=>S.pool||(S.pool={G:null,s:null,lie:null,drink:0,sip:0,swimwear:0,fx:null,ball:null,cut:0});
const uv=(S,w)=>[w.x-HM.x,w.z-HM.z],heightOf=S=>{const A=window.RWP&&RWP.A,m=A&&(A.by[RWP.ME]||A.by.m12);return m?m.h:1.72;};

/* ---------- the ground is opened under the pool ---------- */
const HOLE=[HM.x+PL.u0,HM.z+PL.v0,HM.x+PL.u1,HM.z+PL.v1];O.hole=HOLE;
if(window.RWTA){wrapF(RWTA,"cut",(g,a)=>{const S=a[0];return g.call(RWTA,S,S.hm?a[1].concat([HOLE]):a[1]);});
 wrapF(RWL,"build",(g,a)=>{const S=a[0],r=g.apply(RWL,a);if(S.hm)try{if(!(S.twCut||[]).length)RWTA.cut(S,[]);}catch(e){S.errors.push("pool: "+(e&&e.stack||e));}return r;});}

/* ---------- drawing ---------- */
const NOISE="float hq(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}";
const basinMat=u=>{const m=new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,extensions:{derivatives:true},vertexShader:"varying vec3 vWP,vWN;void main(){vec4 w=modelMatrix*vec4(position,1.0);vWP=w.xyz;vWN=normal;gl_Position=projectionMatrix*viewMatrix*w;}",
 fragmentShader:"uniform float uT,uNight,uDusk;varying vec3 vWP,vWN;"+NOISE+`void main(){vec3 n=abs(normalize(vWN));vec2 q=n.y>0.6?vWP.xz:n.x>n.z?vWP.zy:vWP.xy;vec2 t=abs(fract(q/0.25)-0.5);vec2 fw=fwidth(q/0.25);float g=max(smoothstep(0.47-fw.x,0.47+fw.x,t.x),smoothstep(0.47-fw.y,0.47+fw.y,t.y));
 float dp=clamp(-vWP.y/1.8,0.0,1.0);vec3 col=mix(vec3(0.34,0.72,0.76),vec3(0.06,0.34,0.52),dp)*(0.92+0.16*hq(floor(q/0.25)))*(1.0-0.22*g);if(n.y<0.6&&vWP.y>-0.16)col=vec3(0.03,0.16,0.33);
 float a=1.0-abs(vn(vWP.xz*1.9+vec2(uT*0.33,uT*0.21))-0.5)*2.0,b=1.0-abs(vn(vWP.xz*2.7-vec2(uT*0.27,uT*0.31))-0.5)*2.0;float ca=pow(a*b,4.0);col+=vec3(0.45,0.62,0.55)*ca*(n.y>0.6?0.9:0.45)*(1.0-0.6*uNight);
 col*=mix(vec3(1.0),vec3(0.62,0.44,0.34),uDusk);col*=mix(1.0,0.1,uNight);float lamp=max(uNight,uDusk*0.6);vec2 L=vec2(abs(fract((vWP.z)/4.5)-0.5)*4.5,vWP.y+0.7);col+=vec3(0.06,0.5,0.6)*lamp*(0.35+1.4*exp(-dot(L,L)*1.6)*(n.x>0.6?1.0:0.3)+ca*0.4);
 gl_FragColor=vec4(col,1.0);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`});m.userData.lin=1;m.userData.rwp=1;return m;};
const waterMat=u=>{const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:"uniform float uT;uniform vec4 uS;varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.0);float d=length(w.xz-uS.xy);w.y+=0.014*sin(w.x*2.1+uT*1.7)+0.012*sin(w.z*2.7-uT*2.1)+uS.z*0.035*sin(d*9.0-uT*9.0)*exp(-d*1.3);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
 fragmentShader:"uniform float uT,uNight,uDusk;uniform vec4 uS;uniform vec3 uHor,uTop;varying vec3 vWP;"+NOISE+`void main(){vec2 p=vWP.xz;float d0=length(p-uS.xy);float ring=uS.z*cos(d0*9.0-uT*9.0)*exp(-d0*1.3);
 float a=vn(p*1.7+uT*0.45),b=vn(p*3.3-uT*0.38),c=vn(p*6.0+vec2(uT*0.5,-uT*0.3));vec3 n=normalize(vec3((a-0.5)*0.22+(c-0.5)*0.09+ring*0.28*(p.x-uS.x)/(d0+0.2),1.0,(b-0.5)*0.22+(c-0.5)*0.09+ring*0.28*(p.y-uS.y)/(d0+0.2)));
 vec3 d=normalize(vWP-cameraPosition);float light=mix(1.0,0.55,uDusk)*mix(1.0,0.12,uNight);vec4 col;
 if(cameraPosition.y<vWP.y){float s=pow(vn(p*2.4+uT*0.6)*vn(p*3.9-uT*0.5),2.0);col=vec4(mix(vec3(0.10,0.45,0.55),vec3(0.75,0.95,1.0),s*1.8)*(0.25+0.75*light),0.5);}
 else{vec3 r=reflect(d,n);float fr=0.03+0.55*pow(1.0-max(0.0,dot(n,-d)),5.0);vec3 sky=mix(uHor,uTop,clamp(r.y*1.6,0.0,1.0))*mix(vec3(1.0),vec3(0.9,0.6,0.45),uDusk)*mix(1.0,0.07,uNight);float gl=pow(max(0.0,dot(r,normalize(vec3(-0.4,0.6,0.5)))),90.0)*(1.0-uNight);
  vec3 body=vec3(0.01,0.27,0.55)*(0.25+0.75*light)+vec3(0.0,0.20,0.25)*max(uNight,uDusk*0.6);col=vec4(mix(body,sky,fr)+gl*vec3(1.2),clamp(0.24+fr+gl,0.0,0.92));
  float foam=uS.z*exp(-d0*3.4)*smoothstep(0.45,0.8,vn(p*9.0+uT*2.0));col.rgb=mix(col.rgb,vec3(0.9,0.98,1.0)*(0.3+0.7*light),foam);col.a=max(col.a,foam);}
 gl_FragColor=col;
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`});m.userData.lin=1;m.userData.rwp=1;return m;};
/* the floor under the water: steps at the south end, a slope to the deep end, and the four walls */
function basin(){const P=[],N=[],z=v=>HM.z+v,u0=HM.x+PL.u0,u1=HM.x+PL.u1,quad=(a,b,c,d,n)=>{P.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)N.push(...n);};
 const rows=[];const sh=PL.shallow,n=M.STEPS,w=(PL.v1-PL.stepV)/n;for(let k=1;k<=n;k++)rows.push([PL.v1-(k-1)*w,-sh*k/(n+1),PL.v1-k*w,-sh*k/(n+1)]);
 rows.push([PL.stepV,-sh,1,-sh],[1,-sh,-3,-PL.deep],[-3,-PL.deep,PL.v0,-PL.deep]);let lastY=0;
 for(const[va,ya,vb,yb]of rows){if(Math.abs(ya-lastY)>0.001)quad([u0,lastY,z(va)],[u1,lastY,z(va)],[u1,ya,z(va)],[u0,ya,z(va)],[0,0,-1]);quad([u0,ya,z(va)],[u1,ya,z(va)],[u1,yb,z(vb)],[u0,yb,z(vb)],[0,1,0]);lastY=yb;
  for(const[x,nx]of[[u0,1],[u1,-1]])quad([x,ya,z(va)],[x,yb,z(vb)],[x,0.07,z(vb)],[x,0.07,z(va)],[nx,0,0]);}
 quad([u0,-PL.deep,z(PL.v0)],[u1,-PL.deep,z(PL.v0)],[u1,0.07,z(PL.v0)],[u0,0.07,z(PL.v0)],[0,0,1]);
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));g.computeBoundingSphere();return g;}
function build(S){const q=st(S),G=q.G=new THREE.Group();G.name="rwPool";const sky=(S.X&&S.X.LOOK)||{};
 const U=q.U={uT:{value:0},uNight:{value:0},uDusk:{value:0},uS:{value:new THREE.Vector4(0,0,0,0)},uHor:{value:lin("#8fbbe4")},uTop:{value:lin("#3f7fcf")}};
 const b=new THREE.Mesh(basin(),basinMat(U));G.add(b);const wg=new THREE.PlaneGeometry(PL.u1-PL.u0,PL.v1-PL.v0,36,64).rotateX(-Math.PI/2),w=new THREE.Mesh(wg,waterMat(U));w.position.set(X0,SY,HM.z+(PL.v0+PL.v1)/2);w.renderOrder=5;G.add(w);q.water=w;
 const std=(c,r)=>{const m=S.rstd({roughness:r==null?0.7:r,envMap:S.env&&S.env.texture||null,envMapIntensity:0.8});m.color.copy(lin(c));m.userData.lin=1;return m;},wood=std("#8f6b45",0.6),linen=std("#e9e4da",0.9),cush=std(KID?"#e2a53a":"#b4552f",0.85),steel=std("#c5c9ce",0.3);
 q.glow=[wood,linen,cush]; /* the poolside has its own warm light after dark */
 const add=(geo,m,x,y,z,ry,par)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry||0;o.castShadow=!S.lo;o.receiveShadow=!S.lo;(par||G).add(o);return o;};
 // the loungers the house picture does not have
 for(const[u,v,f,built]of M.LOUNGERS){if(built)continue;const L=new THREE.Group();L.position.set(HM.x+u,0,HM.z+v);L.rotation.y=f;G.add(L);add(new THREE.BoxGeometry(0.72,0.22,1.9),wood,0,0.17,0,0,L);add(new THREE.BoxGeometry(0.66,0.14,1.82),linen,0,0.37,0,0,L);add(new THREE.BoxGeometry(0.56,0.16,0.4),cush,0,0.47,-0.66,0,L);}
 // hand rails at the steps
 const rail=x=>{const c=new THREE.CatmullRomCurve3([new THREE.Vector3(x,0.06,HM.z+PL.v1+0.55),new THREE.Vector3(x,0.92,HM.z+PL.v1+0.35),new THREE.Vector3(x,0.86,HM.z+PL.v1-0.2),new THREE.Vector3(x,-0.5,HM.z+PL.stepV+0.6)]);add(new THREE.TubeGeometry(c,24,0.028,8),steel,0,0,0);};rail(HM.x+PL.u0+0.5);rail(HM.x+PL.u1-0.5);
 // pool things: a lilo for everybody; a ball and a ring for children; a little side table with glasses for grown-ups
 const lilo=new THREE.Group();add(new THREE.BoxGeometry(0.82,0.14,1.9),std(KID?"#29b6f6":"#f2efe8",0.45),0,0,0,0,lilo);for(let i=-2;i<=2;i++)add(new THREE.CylinderGeometry(0.075,0.075,0.82,10).rotateZ(Math.PI/2),std(i%2?(KID?"#ffd13b":"#d9b56a"):(KID?"#29b6f6":"#f2efe8"),0.45),0,0.05,i*0.36,0,lilo);lilo.position.set(HM.x+22.6,SY+0.04,HM.z-5);lilo.rotation.y=0.6;G.add(lilo);q.lilo=lilo;q.liloHome=[22.6,-5,0.6];
 if(KID){const ball=new THREE.Group(),cols=["#e8505b","#ffffff","#2f8fe0","#ffd13b","#35c48b","#ffffff"];for(let i=0;i<6;i++)add(new THREE.SphereGeometry(0.27,8,14,i*Math.PI/3,Math.PI/3),std(cols[i],0.35),0,0,0,0,ball);ball.position.set(HM.x+19,SY+0.2,HM.z+2);G.add(ball);q.ball={o:ball,u:19,v:2,du:0,dv:0};
   const ring=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.13,12,28).rotateX(Math.PI/2),std("#ff7ab6",0.35));ring.position.set(HM.x+17.5,SY+0.06,HM.z+5);G.add(ring);q.ring=ring;}
 else{add(new THREE.CylinderGeometry(0.28,0.28,0.04,20),wood,HM.x+27.4,0.5,HM.z-3.25);add(new THREE.CylinderGeometry(0.025,0.025,0.46,8),steel,HM.x+27.4,0.27,HM.z-3.25);}
 // splashes: drops that fly and rings that spread
 const n=140,dp=new Float32Array(n*3).fill(-50),dg=new THREE.BufferGeometry();dg.setAttribute("position",new THREE.BufferAttribute(dp,3));const drops=new THREE.Points(dg,new THREE.PointsMaterial({color:0xeaf8ff,size:0.075,transparent:true,opacity:0.9,depthWrite:false}));drops.frustumCulled=false;G.add(drops);q.fx={dp,v:new Float32Array(n*3),drops,i:0};
 S.scene.add(G);return q;}
function release(S){const q=S.pool;if(!q||!q.G)return;S.scene.remove(q.G);const seen=new Set();q.G.traverse(o=>{for(const x of[o.geometry,o.material])if(x&&!seen.has(x)){seen.add(x);x.dispose();}});q.G=q.water=q.lilo=q.ball=q.ring=q.fx=q.U=null;}
function splash(S,x,z,k){const q=S.pool;if(!q||!q.fx)return;const F=q.fx;for(let j=0;j<Math.round(34*k);j++){const i=F.i++%(F.dp.length/3),a=Math.random()*TAU,r=Math.random();F.dp[i*3]=x+Math.cos(a)*r*0.3;F.dp[i*3+1]=SY+0.02;F.dp[i*3+2]=z+Math.sin(a)*r*0.3;F.v[i*3]=Math.cos(a)*r*1.3*k;F.v[i*3+1]=(1.2+Math.random()*2.2)*k;F.v[i*3+2]=Math.sin(a)*r*1.3*k;}q.ripple=Math.min(1.6,(q.ripple||0)+k);}

/* ---------- poses. Directions are the body's own: y = towards the head, z = the way the chest faces, +x = the left side ---------- */
const BONE={lu:7,lf:8,ru:11,rf:12,lt:14,ls:15,lfo:16,rt:18,rs:19,rfo:20};
function P(pitch,o,head,roll){const aim={};for(const k in o)aim[BONE[k]]=o[k];return{pitch,roll:roll||0,head:head||0,aim};}
function legs(o,t,w,amp){o.lt=[0.07,-1,amp*Math.sin(t*w)];o.ls=[0.06,-1,amp*Math.sin(t*w-0.9)-0.12];o.lfo=[0,-0.75,0.66];o.rt=[-0.07,-1,-amp*Math.sin(t*w)];o.rs=[-0.06,-1,-amp*Math.sin(t*w-0.9)-0.12];o.rfo=[0,-0.75,0.66];return o;}
const POSE={
 crawl(t){const o=legs({},t,9,0.24),arm=(s,p)=>{const c=Math.cos(p),n=Math.sin(p),rec=n<0;return[[s*0.24,c,n*(rec?0.55:0.9)],rec?[s*0.34,Math.cos(p+0.9),Math.sin(p+0.9)*0.35-0.3]:[s*0.04,Math.cos(p+0.35),Math.sin(p+0.35)]];};const p=t*3.6,L=arm(1,p),R=arm(-1,p+Math.PI);o.lu=L[0];o.lf=L[1];o.ru=R[0];o.rf=R[1];return P(1.26,o,-0.85,Math.sin(p)*0.28);},
 tread(t){const a=Math.sin(t*2.6),o={lu:[0.8,-0.5,0.3+0.18*a],lf:[0.55,-0.1,0.8],ru:[-0.8,-0.5,0.3+0.18*a],rf:[-0.55,-0.1,0.8],lt:[0.16,-0.85,0.4+0.3*a],ls:[0.1,-0.9,-0.4],rt:[-0.16,-0.85,0.4-0.3*a],rs:[-0.1,-0.9,-0.4]};return P(0.16,o,-0.05);},
 under(t,moving){const k=(Math.sin(t*(moving?4:2))+1)/2,o={lu:[0.15+0.75*k,0.95-1.1*k,0.25],lf:[0.05+0.3*k,1-0.6*k,0.2+0.6*k],ru:[-0.15-0.75*k,0.95-1.1*k,0.25],rf:[-0.05-0.3*k,1-0.6*k,0.2+0.6*k],lt:[0.1+0.4*k,-1,0.2*k],ls:[0.05+0.25*k,-1,-0.8*k],rt:[-0.1-0.4*k,-1,0.2*k],rs:[-0.05-0.25*k,-1,-0.8*k]};return P(moving?1.42:1.0,o,-0.8);},
 float(t){const a=Math.sin(t*1.3)*0.05,o={lu:[0.55,-0.84,-0.1+a],lf:[0.4,-0.9,0.1],ru:[-0.55,-0.84,-0.1-a],rf:[-0.4,-0.9,0.1],lt:[0.13,-1,0],ls:[0.1,-1,-0.03],rt:[-0.13,-1,0],rs:[-0.1,-1,-0.03]};return P(-1.5,o,0.34);},
 lie(t,hold,sip){const br=Math.sin(t*1.4)*0.012,o={lu:[0.26,-0.93,0.2],lf:[0.1,-0.72,0.68],ru:[-0.26,-0.93,0.2],rf:[-0.1,-0.72,0.68],lt:[0.1,-0.9,0.44],ls:[0.08,-0.93,0.34],rt:[-0.1,-0.9,0.44],rs:[-0.08,-0.93,0.34]};
  if(hold){o.ru=[-0.26,-0.82,0.45+0.2*sip];o.rf=[0.1+0.3*sip,0.25+0.65*sip,0.95-0.3*sip];}return P(-1.16+br,o,0.42);}};

/* ---------- getting in, getting out ---------- */
function enterWater(S,x,z,jump){const q=st(S);if(q.s)return;q.lie=null;q.drink=0;const u=x-HM.x,v=z-HM.z;q.s=M.newSwim(u,v,S.walk.yaw);q.s.y=jump?0.1:-0.1;q.swimwear=1;const deep=M.depth(q.s.v)>=M.swimAt(heightOf(S));if(!deep){q.s.mode="wade";q.s.y=-M.depth(q.s.v);}S.walk.x=HM.x+q.s.u;S.walk.z=HM.z+q.s.v;
 sfx("splashin");splash(S,S.walk.x,S.walk.z,deep||jump?1.15:0.6);hud(S);}
function leaveWater(S){const q=S.pool;if(!q||!q.s)return;const s=q.s;q.s=null;const w=S.walk;w.x=HM.x+s.u;w.z=HM.z+s.v;w.yaw=s.yaw;w.hm=null;w.gy=null;w.y=0.12;w.v=0;sfx("splashout");unhud(S);}
/* a jump in from any side: a step over the edge */
function jumpIn(S){const w=S.walk,u=clamp(w.x-HM.x,PL.u0+1.0,PL.u1-1.0),v=clamp(w.z-HM.z,PL.v0+1.0,PL.v1-0.5);w.yaw=Math.atan2(HM.x+u-w.x,HM.z+v-w.z);enterWater(S,HM.x+u,HM.z+v,true);}
function lieDown(S,i){const q=st(S),l=M.LOUNGERS[i];q.back={x:S.walk.x,z:S.walk.z};q.lie={i,l};q.swimwear=1;S.walk.swim=1;{const p=POSE.lie(S.t,0,0);p.y=0.58;S.walk.hm=p;S.walk.gy=0;S.walk.y=0;}   /* posed from the very first picture, not from the next one */
 S.walk.x=HM.x+l[0];S.walk.z=HM.z+l[1];S.walk.yaw=l[2];S.walk.v=0;hud(S);}
function getUp(S){const q=S.pool;if(!q||!q.lie)return;const l=q.lie.l,w=S.walk;q.lie=null;q.drink=0;w.hm=null;w.gy=null;const side=[Math.cos(l[2]),-Math.sin(l[2])];let x=HM.x+l[0]+side[0]*0.95,z=HM.z+l[1]+side[1]*0.95;if(M.inPool(x-HM.x,z-HM.z)){x=HM.x+l[0]-side[0]*0.95;z=HM.z+l[1]-side[1]*0.95;}w.x=x;w.z=z;w.y=0.12;unhud(S);}
O.pool={jumpIn,lieDown,getUp,leaveWater,enterWater,splash:(S,k)=>splash(S,S.walk.x,S.walk.z,k||1)};

/* the walker's own step is used on land only */
wrapF(RWS,"walkerStep",(g,a)=>{const S=RW.S,q=S&&S.pool;if(!S||a[1]!==S.walk||!S.hm)return g.apply(RWS,a);
 if(q&&q.lie){const i=a[2]||{};if(Math.hypot(i.mx||0,i.mz||0)>0.5)getUp(S);return;}
 if(q&&q.s){const s=q.s,w=a[1],dt=a[3];M.swimStep(s,a[2]||{},dt,heightOf(S));for(const e of s.ev.splice(0)){if(e==="edge")RWUI.toast(S,T.steps);else if(e==="up")RWUI.toast(S,T.cameUp);else if(e==="out"){leaveWater(S);return;}}
  w.x=HM.x+s.u;w.z=HM.z+s.v;w.yaw=s.yaw;w.v=s.mode==="wade"?s.sp:0;w.ph+=dt*s.sp*2.6;w.y=s.mode==="wade"?s.y:0;w.run=false;return;}
 const r=g.apply(RWS,a);const w=a[1];if(S.W.home&&M.inPool(w.x-HM.x,w.z-HM.z))enterWater(S,w.x,w.z,false);return r;});

/* every frame at home: build or free the pool, pose the swimmer, move the water and the toys */
O.frames.push((S,dt)=>{if(!S.W.home)return;const q=st(S),me=RWMO.me(S),d=Math.hypot(me.x-HM.x-20,me.z-HM.z);
 if(!q.G&&d<130&&S.mo.home&&S.mo.home.state==="on")build(S);else if(q.G&&d>190&&!q.s&&!q.lie)release(S);
 const h=S.mo.home;if(h&&h.m&&h.m.pool)h.m.pool.visible=false;
 // a car still bumps into the pool's edge, a person on foot steps over it
 const pb=S.W.poolBox,walk=S.mode==="walk";if(pb){if(walk&&!q.cut){RWS.rmStatic(S.W,pb);q.cut=1;}else if(!walk&&q.cut){S.W.poolBox=S.W.addBox(pb.x,pb.z,(PL.u1-PL.u0)/2,(PL.v1-PL.v0)/2,0,"lm");q.cut=0;}}
 if(!walk){if(q.s||q.lie){q.s=q.lie=null;unhud(S);}q.swimwear=0;}
 if(walk&&!q.s&&!q.lie&&d>16)q.swimwear=0;
 if((q.lie||q.s&&q.s.mode!=="wade")&&S.wm)S.wm.g.visible=false;   /* the stand-in figure (people still loading) only stands: hide it */
 const w=S.walk;if(walk&&w&&!S.area){const h0=heightOf(S),k=h0/1.78;w.swim=q.swimwear;
  if(q.s){const s=q.s,moving=s.sp>0.35;if(s.mode==="wade"){w.hm=null;w.gy=s.y;}else{const t=S.t,p=s.mode==="float"?POSE.float(t):s.mode==="under"?POSE.under(t,moving):moving?POSE.crawl(t):POSE.tread(t);
      // the hips hang this far under the water: less when flat on top, more when upright
      p.y=s.mode==="float"?SY+0.2:s.mode==="under"?s.y:moving?SY-0.08+Math.sin(t*3.6)*0.015:SY-0.48*k+Math.sin(t*2.6)*0.025;const e=1-Math.exp(-dt*9);q.py=q.py==null||!w.hm?p.y:q.py+(p.y-q.py)*e;q.pp=q.pp==null||!w.hm?p.pitch:q.pp+(p.pitch-q.pp)*e;p.y=q.py;p.pitch=q.pp;w.hm=p;w.gy=0;}}
  else if(q.lie){const l=q.lie.l;q.sip=q.drink?Math.max(0,Math.sin(S.t*0.9))**6:0;const p=POSE.lie(S.t,q.drink,q.sip);p.y=0.58+(l[3]?0:0);w.hm=p;w.gy=0;w.y=0;}
  else{w.hm=null;w.gy=null;}}
 if(S.frame%6===0)acts(S);
 if(!q.G)return;const U=q.U,L=S.life||{},night=clamp(L.night||0,0,1);U.uT.value=S.t;U.uNight.value=night;U.uDusk.value=clamp(L.dusk||0,0,1);
 for(const m of q.glow)m.emissive.copy(m.color).multiplyScalar(night*0.28);
 q.ripple=Math.max(0,(q.ripple||0)-dt*0.9);const moving=q.s&&q.s.mode!=="under"?clamp(q.s.sp/1.2,0.12,0.7):0;U.uS.value.set(w?w.x:0,w?w.z:0,Math.max(moving,q.ripple),0);
 if(q.s&&q.s.mode==="swim"&&q.s.sp>0.5&&(q.kick=(q.kick||0)+dt)>0.22){q.kick=0;splash(S,w.x-Math.sin(w.yaw)*0.75,w.z-Math.cos(w.yaw)*0.75,0.22);q.ripple=0.3;}
 const F=q.fx;for(let i=0;i<F.dp.length/3;i++){if(F.dp[i*3+1]<-10)continue;F.v[i*3+1]-=7*dt;for(let j=0;j<3;j++)F.dp[i*3+j]+=F.v[i*3+j]*dt;if(F.dp[i*3+1]<SY-0.05)F.dp[i*3+1]=-50;}F.drops.geometry.attributes.position.needsUpdate=true;
 const bob=(o,x,z,p)=>{o.position.set(x,SY+p+Math.sin(S.t*1.6+x)*0.012,z);};
 if(q.lilo){if(q.s&&q.s.mode==="float"){bob(q.lilo,w.x,w.z,0.04);q.lilo.rotation.y=w.yaw;q.liloHome=[q.s.u,q.s.v,w.yaw];}else{bob(q.lilo,HM.x+q.liloHome[0],HM.z+q.liloHome[1],0.04);q.lilo.rotation.y=q.liloHome[2]+Math.sin(S.t*0.2)*0.12;}}
 if(q.ball){const b=q.ball;if(q.s){const du=b.u-q.s.u,dv=b.v-q.s.v,l=Math.hypot(du,dv);if(l<0.8&&l>0.001&&q.s.sp>0.2){b.du=du/l*(q.s.sp+0.6);b.dv=dv/l*(q.s.sp+0.6);}}b.u+=b.du*dt;b.v+=b.dv*dt;b.du*=Math.exp(-dt*0.9);b.dv*=Math.exp(-dt*0.9);if(b.u<PL.u0+0.35||b.u>PL.u1-0.35){b.du*=-1;b.u=clamp(b.u,PL.u0+0.35,PL.u1-0.35);}if(b.v<PL.v0+0.35||b.v>PL.v1-0.6){b.dv*=-1;b.v=clamp(b.v,PL.v0+0.35,PL.v1-0.6);}bob(b.o,HM.x+b.u,HM.z+b.v,0.2);b.o.rotation.x+=b.dv*dt*3;b.o.rotation.z-=b.du*dt*3;bob(q.ring,q.ring.position.x,q.ring.position.z,0.06);}
 glass(S,q);under(S,q);});
/* the drink in his hand while he lies down: juice for children */
function glass(S,q){const want=!!(q.lie&&q.drink&&S.walk.handR);if(want&&!q.cup){const g=new THREE.Group(),m=(c,o)=>{const x=new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:0.15,envMap:S.env&&S.env.texture||null},o));x.userData.lin=1;return x;};
   if(KID){g.add(new THREE.Mesh(new THREE.BoxGeometry(0.07,0.13,0.05),m("#ff9f1c",{roughness:0.5})));const s=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.1,6),m("#ffffff"));s.position.set(0.012,0.1,0);s.rotation.z=-0.2;g.add(s);}
   else{const c=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.032,0.11,16,1,true),m("#dff2ff",{transparent:true,opacity:0.45,side:THREE.DoubleSide})),d=new THREE.Mesh(new THREE.CylinderGeometry(0.039,0.031,0.07,16),m("#e8702a",{roughness:0.3}));d.position.y=-0.018;g.add(c,d);const s=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.13,6),m("#2f8f5a"));s.position.set(0.012,0.05,0);s.rotation.z=-0.25;g.add(s);}
   q.cup=g;S.scene.add(g);}
 if(!want&&q.cup){S.scene.remove(q.cup);q.cup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});q.cup=null;}
 if(q.cup){const h=S.walk.handR;q.cup.position.set(h[0],h[1]+0.04,h[2]);}}
/* under water the picture goes blue */
function under(S,q){const on=S.cam.position.y<SY&&M.inPool(S.cam.position.x-HM.x,S.cam.position.z-HM.z);let el=$("hmFx");if(on&&!el){el=document.createElement("div");el.id="hmFx";el.style.cssText="position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at 50% 20%,rgba(120,220,235,.10),rgba(8,82,120,.34) 70%,rgba(3,40,70,.55))";const cv=$("rwC");if(cv)cv.after(el);}if(el)el.style.display=on?"block":"none";}

/* ---------- camera ---------- */
wrapF(RWMO,"cam",(g,a)=>{const S=a[0],dt=a[1],q=S.pool;if(!q||S.mode!=="walk"||!(q.s||q.lie))return g.apply(RWMO,a);const c=S.cam,w=S.walk,tall=c.aspect<1;let px,py,pz,lx,ly,lz,fov=tall?64:54,rate=4;
 if(q.lie){const l=q.lie.l,side=[Math.cos(l[2]),-Math.sin(l[2])],f=[Math.sin(l[2]),Math.cos(l[2])],sg=l[0]>PL.u1?-1:l[0]<PL.u0?1:1,d=tall?3.1:2.7;
   // seen from the foot end, a little to the pool side
   const toPool=((HM.x+20-w.x)*side[0]+(HM.z-w.z)*side[1])>0?1:-1;px=w.x+f[0]*d*0.62+side[0]*toPool*d*0.72;pz=w.z+f[1]*d*0.62+side[1]*toPool*d*0.72;py=tall?2.35:1.85;lx=w.x-f[0]*0.1;lz=w.z-f[1]*0.1;ly=0.6;}
 else{const s=q.s,under=s.mode==="under";if(!S.camDrag&&s.sp>0.3)S.cy+=RWS.angWrap(w.yaw-S.cy)*Math.min(1,dt*1.3);const d=under?2.7:s.mode==="wade"?3.6:3.4;px=w.x-Math.sin(S.cy)*d;pz=w.z-Math.cos(S.cy)*d;
   if(under){px=clamp(px,HM.x+PL.u0+0.25,HM.x+PL.u1-0.25);pz=clamp(pz,HM.z+PL.v0+0.25,HM.z+PL.v1-1.6);py=clamp(s.y+0.3,-M.depth(pz-HM.z)+0.2,-0.14);lx=w.x;ly=s.y;lz=w.z;fov=tall?74:62;rate=5;}
   else{py=2.2;lx=w.x+Math.sin(S.cy)*0.6;ly=s.mode==="wade"?s.y+1.0:0.0;lz=w.z+Math.cos(S.cy)*0.6;}}
 const e=1-Math.exp(-dt*rate);c.position.x+=(px-c.position.x)*e;c.position.y+=(py-c.position.y)*e;c.position.z+=(pz-c.position.z)*e;c.lookAt(lx,ly,lz);c.fov+=(fov-c.fov)*Math.min(1,dt*4);c.updateProjectionMatrix();return true;});

/* ---------- buttons ---------- */
RWMO.acts.push((S,m)=>{if(!S.hm||S.area||S.mode!=="walk"||S.fall||!S.W.home)return null;const q=S.pool;if(q&&(q.s||q.lie))return null;const u=m.x-HM.x,v=m.z-HM.z,i=M.lounger(u,v),gap=M.poolGap(u,v);
 if(i>=0&&(gap>0.7||Math.hypot(u-M.LOUNGERS[i][0],v-M.LOUNGERS[i][1])<1))return{k:"lie"+i,t:T.lie,i:IC.sit,f:()=>lieDown(S,i)};
 if(gap<1.7&&gap>0)return{k:"jump",t:T.jumpIn,i:IC.down,f:()=>jumpIn(S)};return null;});
function hud(S){O.css();unhud(S);const rw=$("rw");if(!rw)return;rw.classList.add("hm-in","hm-pool");const el=document.createElement("div");el.id="hmUI";el.innerHTML='<div class="hm-title"><b>'+E(T.pool)+'</b><small></small></div><div class="hm-bar"></div>';rw.appendChild(el);S.pool.key="";acts(S);}
function unhud(S){const rw=$("rw");if(rw)rw.classList.remove("hm-in","hm-pool");const el=$("hmUI");if(el&&!S.area)el.remove();const fx=$("hmFx");if(fx)fx.style.display="none";}
function list(S){const q=S.pool,s=q.s,L=[];if(q.lie){L.push({k:"up",t:T.getUp,i:IC.out,f:()=>getUp(S)});L.push({k:"drink",t:q.drink?T.putDown:T.drink,i:IC.drink,hot:!q.drink,f:()=>{q.drink=q.drink?0:1;if(q.drink)sfx("ring");}});return L;}
 if(!s)return L;const deep=M.depth(s.v)>=0.9;
 if(s.mode==="under")L.push({k:"up",t:T.comeUp,i:IC.up,hot:1,f:()=>M.dive(s)});else if(s.mode!=="float"&&deep)L.push({k:"dive",t:T.dive,i:IC.down,hot:1,f:()=>{if(M.dive(s))sfx("splashin");}});
 L.push({k:"float",t:s.mode==="float"?T.swim:T.float,i:IC.ring,f:()=>{M.float(s);q.py=null;}});
 if(s.mode!=="under"){L.push({k:"splash",t:T.splash,i:IC.paint,f:()=>{splash(S,S.walk.x+Math.sin(S.walk.yaw)*0.6,S.walk.z+Math.cos(S.walk.yaw)*0.6,1);sfx("splashout");}});L.push({k:"steps",t:s.auto?T.stop:T.toSteps,i:IC.out,f:()=>{if(s.mode==="float")M.float(s);s.auto=s.auto?0:1;}});}
 return L;}
function acts(S){const q=S.pool,el=$("hmUI");if(!q||!el||S.area||!(q.s||q.lie))return;const L=list(S),key=L.map(a=>a.k+a.t).join("|");const sub=q.lie?T.lounging:q.s.mode==="under"?T.underW:q.s.mode==="float"?T.floating:q.s.mode==="wade"?T.wading:T.swimming;const h=el.querySelector(".hm-title small");if(h.textContent!==sub)h.textContent=sub;q.list=L;if(key===q.key)return;q.key=key;const bar=el.querySelector(".hm-bar");bar.innerHTML=L.map((a,i)=>'<button data-i="'+i+'" data-k="'+a.k+'" class="'+(a.hot?"hot":"")+'">'+a.i+'<span>'+E(a.t)+'</span></button>').join("");bar.querySelectorAll("button").forEach(b=>b.onclick=()=>{const a=q.list[+b.dataset.i];if(a){a.f();q.key="";acts(S);}});}
O.stops.push(S=>{const q=S.pool;if(!q)return;if(q.s){const w=S.walk;w.x=HM.x+q.s.u;w.z=HM.z+PL.v1+0.75;q.s=null;}else if(q.lie&&q.back){S.walk.x=q.back.x;S.walk.z=q.back.z;q.lie=null;}release(S);});
/* put away while swimming: the saved spot is beside the pool, on dry land */
wrapF(RW,"savePlace",(g,a)=>{const S=RW.S,q=S&&S.pool;if(S&&q&&(q.s||q.lie)&&S.walk){const w=S.walk,x=w.x,z=w.z;w.x=HM.x+(q.lie&&q.back?q.back.x-HM.x:20);w.z=q.lie&&q.back?q.back.z:HM.z+PL.v1+0.75;try{return g.apply(RW,a);}finally{w.x=x;w.z=z;}}return g.apply(RW,a);});
O.poolInfo=S=>{const q=S&&S.pool;return q?{built:!!q.G,mode:q.s?q.s.mode:q.lie?"lie":null,u:q.s?+q.s.u.toFixed(2):null,v:q.s?+q.s.v.toFixed(2):null,y:q.s?+q.s.y.toFixed(2):null,lie:q.lie?q.lie.i:null,drink:q.drink,wear:q.swimwear,auto:q.s?q.s.auto:0}:null;};
})();
