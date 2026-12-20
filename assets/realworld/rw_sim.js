/* rw_sim.js - Grand Fable GP "Real World" (job 1220-1212): the pure simulation. NO THREE, NO DOM.
   World from RW_MAP (rw_map.js): road graph + lane paths, statics + spatial hash, heights/surfaces, the driving model,
   collisions (soft bumps, no damage), traffic, pedestrians (never hittable), the walker, the Street race, routing.
   Exposes RWS on window and module.exports so Node tests (test_gp_realworld.js) run this exact code.
   Units: metres, seconds, m/s. x east, z south, yaw: heading vector = (sin yaw, cos yaw). Never Math.random here (RWS.rng). */
(function(G){
"use strict";
const MPH=2.23694,GRAV=9.81,LANE=3.7,TAU=Math.PI*2;
function rng(seed){let a=(seed>>>0)||1;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const mph=v=>v*MPH,ms=m=>m/MPH,clamp=(v,a,b)=>v<a?a:v>b?b:v;
function angWrap(a){while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;}

/* ---------- cars (Real World only; NOT GP_CARS). top = mph, a0 = launch accel m/s^2 (0-60 ~ 26.8/a0 s) ---------- */
const RW_CARS={
  suv:{id:"suv",name:"Baobab Trail",kind:"SUV",top:250,a0:5.0,len:4.95,w:2.0,wb:2.95,grip:1.0,roll:1.7,cam:{h:3.3,d:8.2,look:1.5}},
  falcon:{id:"falcon",name:"Rosso Falcon",kind:"Supercar",top:262,a0:7.4,len:4.65,w:2.15,wb:2.7,grip:1.0,roll:0.9,cam:{h:2.5,d:7.0,look:1.0}},
  shogun:{id:"shogun",name:"Shogun GT",kind:"Grand tourer",top:255,a0:6.4,len:4.62,w:1.93,wb:2.7,grip:1.0,roll:1.0,cam:{h:2.6,d:7.0,look:1.0}},
  kente:{id:"kente",name:"Black Star Kente",kind:"Sports car",top:258,a0:7.0,len:4.55,w:2.07,wb:2.7,grip:1.0,roll:1.0,cam:{h:2.6,d:7.0,look:1.0}},
};
const RW_CAR_ORDER=["suv","falcon","shogun","kente"];

/* ---------- polylines ---------- */
function makePath(pts){const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,cum,len:cum[cum.length-1]};}
function pathAt(P,s,o){const c=P.cum,n=c.length;s=clamp(s,0,P.len);let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s)lo=m;else hi=m;}
  const a=P.pts[lo],b=P.pts[hi],L=(c[hi]-c[lo])||1,t=(s-c[lo])/L,dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;o=o||{};o.x=a[0]+(b[0]-a[0])*t;o.z=a[1]+(b[1]-a[1])*t;o.dx=dx;o.dz=dz;o.i=lo;return o;}
function cutPath(pts,s0,s1){const P=makePath(pts),out=[],A=pathAt(P,s0);out.push([A.x,A.z]);for(let i=1;i<pts.length-1;i++){if(P.cum[i]>s0+0.01&&P.cum[i]<s1-0.01)out.push(pts[i]);}const B=pathAt(P,s1);out.push([B.x,B.z]);return out;}
function offsetPts(pts,off){const n=pts.length,out=[];for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
  let k=1;if(i>0&&i<n-1){const p=pts[i-1],q=pts[i],r=pts[i+1];let ax=q[0]-p[0],az=q[1]-p[1],bx=r[0]-q[0],bz=r[1]-q[1];const la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;const c=(ax*bx+az*bz)/(la*lb);k=1/Math.max(0.5,Math.sqrt((1+c)/2));}
  out.push([pts[i][0]-dz*off*k,pts[i][1]+dx*off*k]);}return out;}   // right normal of (dx,dz) = (-dz,dx)
function revPts(p){return p.slice().reverse();}
function dSeg(px,pz,ax,az,bx,bz){const vx=bx-ax,vz=bz-az,L=vx*vx+vz*vz;let t=L?((px-ax)*vx+(pz-az)*vz)/L:0;t=t<0?0:t>1?1:t;const x=ax+vx*t,z=az+vz*t;return{d:Math.hypot(px-x,pz-z),t,x,z};}
function bez(a,c,b,n){const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;o.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]);}return o;}
function lineX(p,d,q,e){const den=d[0]*e[1]-d[1]*e[0];if(Math.abs(den)<1e-6)return null;const t=((q[0]-p[0])*e[1]-(q[1]-p[1])*e[0])/den;return[p[0]+d[0]*t,p[1]+d[1]*t,t];}

/* ---------- spatial hash ---------- */
function Hash(cell){this.c=cell||64;this.m=new Map();}
Hash.prototype.key=function(i,j){return i*73856093^j*19349663;};
Hash.prototype.add=function(o,x0,z0,x1,z1){const c=this.c;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const k=this.key(i,j);let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(o);}};
Hash.prototype.query=function(x0,z0,x1,z1,out,stamp){const c=this.c;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const a=this.m.get(this.key(i,j));if(!a)continue;for(const o of a){if(o._q===stamp)continue;o._q=stamp;out.push(o);}}return out;};
let QS=1;

/* ---------- world ---------- */
function world(M,opt){opt=opt||{};
  const W={M,nodes:M.nodes.map((p,i)=>({i,x:p[0],z:p[1],edges:[],lanesIn:[],conns:[],sig:null,occ:new Map()})),edges:[],lanes:[],conns:[],pieces:[],
    statics:[],sh:new Hash(32),eh:new Hash(64),lh:new Hash(50),furn:[],side:[],kb:M.koraBridge,river:M.river,lake:M.lake,park:M.park,wall:M.wall,t:0};
  M.edges.forEach((e,i)=>{const C=M.cls[e.cls];const E={i,a:e.a,b:e.b,cls:e.cls,hw:C.hw,sw:C.sw,med:C.med,nl:C.lanes,pts:e.pts,path:makePath(e.pts),name:e.name,d:e.d,lanes:{1:[],"-1":[]}};
    W.edges.push(E);W.nodes[e.a].edges.push(i);W.nodes[e.b].edges.push(i);
    let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;e.pts.forEach(p=>{x0=Math.min(x0,p[0]);z0=Math.min(z0,p[1]);x1=Math.max(x1,p[0]);z1=Math.max(z1,p[1]);});const r=C.hw+C.sw+1;W.eh.add(E,x0-r,z0-r,x1+r,z1+r);});
  const dirAt=(E,n)=>{const P=E.pts;if(E.a===n){const a=P[0],b=P[1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/L,(b[1]-a[1])/L];}const a=P[P.length-1],b=P[P.length-2],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/L,(b[1]-a[1])/L];};
  // setback of each edge end from its node: clear of the crossing roads + a crosswalk
  const sb={};W.nodes.forEach(N=>{N.edges.forEach(ei=>{const E=W.edges[ei],d=dirAt(E,N.i);let m=0;N.edges.forEach(oj=>{if(oj===ei)return;const O=W.edges[oj],q=dirAt(O,N.i);const dot=d[0]*q[0]+d[1]*q[1];if(dot<-0.9)return;const sn=Math.max(0.5,Math.abs(d[0]*q[1]-d[1]*q[0]));m=Math.max(m,(O.hw+O.sw*0.5)/sn+3);});sb[N.i+":"+ei]=m;});});
  W.sb=sb;
  // lanes
  W.edges.forEach(E=>{const sA=sb[E.a+":"+E.i]||0,sB=sb[E.b+":"+E.i]||0;if(E.path.len-sA-sB<4)return;
    [1,-1].forEach(dir=>{const base=dir>0?cutPath(E.pts,sA,E.path.len-sB):revPts(cutPath(E.pts,sA,E.path.len-sB));
      for(let i=0;i<E.nl;i++){const off=E.med+(i+0.5)*LANE,pts=offsetPts(base,off),L={id:W.pieces.length,kind:0,e:E.i,dir,i,n:E.nl,cls:E.cls,from:dir>0?E.a:E.b,to:dir>0?E.b:E.a,path:makePath(pts),outs:[],cars:[],d:E.d};
        W.pieces.push(L);W.lanes.push(L);E.lanes[dir].push(L);W.nodes[L.to].lanesIn.push(L);
        for(let s=0;s<=L.path.len;s+=5){const p=pathAt(L.path,s);W.lh.add({L,s,x:p.x,z:p.z},p.x,p.z,p.x,p.z);}}});});
  // connectors at nodes
  const laneOut=(E,n,idx)=>{const dir=E.a===n?1:-1;const a=E.lanes[dir];return a&&a[Math.min(idx,a.length-1)];};
  W.nodes.forEach(N=>{const deg=N.edges.length;N.lanesIn.forEach(L=>{const E=W.edges[L.e];const P=L.path.pts,pe=P[P.length-1],pp=P[P.length-2],dl=Math.hypot(pe[0]-pp[0],pe[1]-pp[1]);const din=[(pe[0]-pp[0])/dl,(pe[1]-pp[1])/dl];
    N.edges.forEach(oj=>{if(oj===E.i&&deg>1)return;const O=W.edges[oj],dout=dirAt(O,N.i);const cr=din[0]*dout[1]-din[1]*dout[0],dot=din[0]*dout[0]+din[1]*dout[1];
      let turn=dot>0.82?"s":cr>0?"r":"l";let ti;
      const nOpts=deg-1;
      if(nOpts===1)ti=Math.min(L.i,O.nl-1);
      else if(turn==="s")ti=Math.min(L.i,O.nl-1);
      else if(turn==="r"){if(L.i!==L.n-1)return;ti=O.nl-1;}
      else{if(L.i!==0)return;ti=O.cls==="hwy"&&O.nl>1?1:0;}
      const M2=laneOut(O,N.i,ti);if(!M2)return;
      const a=pe,b=M2.path.pts[0],b2=M2.path.pts[1],dl2=Math.hypot(b2[0]-b[0],b2[1]-b[1]),dm=[(b2[0]-b[0])/dl2,(b2[1]-b[1])/dl2];
      let pts;const X=turn==="s"?null:lineX(a,din,b,[-dm[0],-dm[1]]);
      if(X&&X[2]>0)pts=bez(a,[X[0],X[1]],b,12);else pts=[a,[(a[0]+b[0])/2,(a[1]+b[1])/2],b];
      const C={id:W.pieces.length,kind:1,node:N.i,from:L,to:M2,turn,path:makePath(pts),cars:[],conf:new Set(),cls:O.cls};
      // speed limit from the turn's tightness
      const ang=Math.acos(clamp(dot,-1,1)),R=ang>0.05?C.path.len/ang:1e4;C.vmax=Math.min(40,Math.sqrt(2.6*R));
      W.pieces.push(C);W.conns.push(C);N.conns.push(C);L.outs.push(C);});});
    // conflicts: any two connectors at this node that come within 2.6 m (same connector = following handles it)
    const S=N.conns.map(c=>{const o=[];for(let s=0;s<=c.path.len;s+=1)o.push(pathAt(c.path,s,{}));return o;});
    for(let i=0;i<N.conns.length;i++)for(let j=i+1;j<N.conns.length;j++){let hit=false;for(const p of S[i]){for(const q of S[j]){if(Math.abs(p.x-q.x)<2.6&&Math.abs(p.z-q.z)<2.6&&Math.hypot(p.x-q.x,p.z-q.z)<2.6){hit=true;break;}}if(hit)break;}
      if(hit){N.conns[i].conf.add(N.conns[j]);N.conns[j].conf.add(N.conns[i]);}}});
  // traffic signals: arterial x arterial crossings + Kora Avenue / Fable Bay Boulevard crossings downtown (4-way nodes only)
  W.nodes.forEach(N=>{if(N.edges.length!==4)return;const cl=N.edges.map(i=>W.edges[i].cls);if(cl.includes("hwy"))return;const arts=cl.filter(c=>c==="art").length;
    const dt=Math.abs(N.x)<=420&&Math.abs(N.z)<=420&&(Math.abs(N.x)<1||Math.abs(N.z)<1);
    if(arts>=4||dt){N.sig={off:(Math.abs(N.x)+Math.abs(N.z))%24};}});
  W.signals=W.nodes.filter(N=>N.sig);W.nodes.forEach(N=>{N.hwy=N.edges.some(i=>W.edges[i].cls==="hwy");});
  // statics: buildings, landmarks, quays, railings, barriers, furniture
  const addBox=(cx,cz,hx,hz,yaw,tag)=>{const c=Math.cos(yaw||0),s=Math.sin(yaw||0),o={t:0,cx,cz,hx,hz,c,s,tag:tag||"b"};const ex=Math.abs(c)*hx+Math.abs(s)*hz,ez=Math.abs(s)*hx+Math.abs(c)*hz;W.sh.add(o,cx-ex,cz-ez,cx+ex,cz+ez);W.statics.push(o);return o;};
  const addCirc=(x,z,r,tag)=>{const o={t:1,x,z,r,tag:tag||"c"};W.sh.add(o,x-r,z-r,x+r,z+r);W.statics.push(o);return o;};
  W.addBox=addBox;W.addCirc=addCirc;
  M.districts.forEach(D=>D.blds.forEach(b=>addBox(b[0],b[1],b[2]/2,b[3]/2,0,"bld")));
  M.statics.forEach(s=>{if(s[0]==="box")addBox(s[1],s[2],s[3],s[4],s[5],s[3]<0.5||s[4]<0.7?"rail":"lm");else addCirc(s[1],s[2],s[3],"lm");});
  // street furniture (deterministic): trees + lamps along sidewalks, benches/bins downtown. Shared by the renderer and the colliders.
  const fr=rng(77);
  W.edges.forEach(E=>{if(E.cls==="hwy"||E.sw<=0)return;const sA=(sb[E.a+":"+E.i]||0)+4,sB=E.path.len-(sb[E.b+":"+E.i]||0)-4;if(sB-sA<10)return;
    const onBridge=(x,z)=>Math.abs(x)<W.kb.hw+2&&z>W.kb.z0-5&&z<W.kb.z1+5;
    [1,-1].forEach(side=>{const base=cutPath(E.pts,sA-4,sB+4);W.side.push({e:E.i,side,path:makePath(offsetPts(base,side*(E.hw+E.sw*0.5))),n:side*1,d:E.d});
      const step=E.d==="downtown"?36:E.d==="park"?22:30;let k=0;
      for(let s=sA+fr()*8;s<sB;s+=step,k++){const p=pathAt(E.path,s),nx=-p.dz*side,nz=p.dx*side;const yaw=Math.atan2(p.dx,p.dz);
        const tx=p.x+nx*(E.hw+0.9),tz=p.z+nz*(E.hw+0.9);if(inWaterXZ(W,tx,tz)||onBridge(tx,tz))continue;
        W.furn.push({k:"tree",x:tx,z:tz,yaw,d:E.d,s:0.8+fr()*0.5});addCirc(tx,tz,0.45,"tree");
        const ls=s+step/2;if(ls<sB){const q=pathAt(E.path,ls),lx=q.x-q.dz*side*(E.hw+0.5),lz=q.z+q.dx*side*(E.hw+0.5);if(!onBridge(lx,lz)&&!inWaterXZ(W,lx,lz)){W.furn.push({k:"lamp",x:lx,z:lz,yaw:Math.atan2(-q.dz*side,q.dx*side)+Math.PI,d:E.d});addCirc(lx,lz,0.22,"pole");}}
        if((E.d==="downtown"||E.d==="midtown")&&k%3===1){const bx=p.x+nx*(E.hw+E.sw-0.7),bz=p.z+nz*(E.hw+E.sw-0.7);if(!onBridge(bx,bz)&&!blockedAt(W,bx,bz,1.0)){W.furn.push({k:fr()<0.5?"bench":"bin",x:bx,z:bz,yaw:Math.atan2(nx,nz),d:E.d});addCirc(bx,bz,0.5,"prop");}}}});});
  // park trees (not on Kora Avenue, not in the lake)
  for(let i=0;i<260;i++){const x=W.park[0]+8+fr()*(W.park[2]-W.park[0]-16),z=W.park[1]+8+fr()*(W.park[3]-W.park[1]-16);if(Math.abs(x)<16||inWaterXZ(W,x,z)||lakeD(W,x,z)<14||Math.hypot(x+60,z+560)<14||Math.hypot(x-200,z+800)<16)continue;if(blockedAt(W,x,z,2))continue;W.furn.push({k:"tree",x,z,yaw:fr()*6.28,d:"park",s:0.9+fr()*0.9});addCirc(x,z,0.5,"tree");}
  // ring-side tree line (outside the ring, visual edge of the world) - no colliders needed (behind the wall)
  for(let i=0;i<420;i++){const t=fr();let x,z;if(t<0.5){x=-1650+fr()*3300;z=(fr()<0.5?-1:1)*(1240+fr()*120);}else{z=-1250+fr()*2500;x=(fr()<0.5?-1:1)*(1560+fr()*120);}if(z>W.river[1]-10&&z<W.river[3]+10)continue;W.furn.push({k:"tree",x,z,yaw:fr()*6.28,d:"ringroad",s:1.2+fr()*0.8,far:1});}
  W.sideH=new Hash(64);W.side.forEach(S=>{S.path.pts.forEach(p=>W.sideH.add(S,p[0],p[1],p[0],p[1]));});
  W.rpois=M.pois;
  return W;}
function lakeD(W,x,z){const L=W.lake;return(Math.hypot((x-L.x)/L.rx,(z-L.z)/L.rz)-1)*Math.min(L.rx,L.rz);}
function inWaterXZ(W,x,z){const R=W.river;if(z>R[1]&&z<R[3])return true;return lakeD(W,x,z)<0;}
function blockedAt(W,x,z,r){const a=W.sh.query(x-r-1,z-r-1,x+r+1,z+r+1,[],++QS);for(const o of a){if(penCircle(o,x,z,r))return true;}return false;}

/* ---------- heights + surfaces ---------- */
function heightAt(W,x,z){const B=W.kb;if(Math.abs(x)<=B.hw+0.6&&z>B.z0&&z<B.z1)return B.h*Math.sin(Math.PI*(z-B.z0)/(B.z1-B.z0));return 0;}
function nearestEdge(W,x,z){const a=W.eh.query(x-2,z-2,x+2,z+2,[],++QS);let best=null,bd=1e9,road=null,rd=1e9;for(const E of a){const P=E.pts;for(let k=0;k<P.length-1;k++){const r=dSeg(x,z,P[k][0],P[k][1],P[k+1][0],P[k+1][1]);if(r.d<bd){bd=r.d;best=E;}if(r.d<=E.hw&&r.d-E.hw<rd){rd=r.d-E.hw;road=E;}}}
  if(road&&best!==road){let d=1e9;const P=road.pts;for(let k=0;k<P.length-1;k++)d=Math.min(d,dSeg(x,z,P[k][0],P[k][1],P[k+1][0],P[k+1][1]).d);return{E:road,d};}return{E:best,d:bd};}
function onRingDeck(W,x,z){const n=nearestEdge(W,x,z);return n.E&&n.E.cls==="hwy"&&n.d<=n.E.hw+0.4;}
function surfaceAt(W,x,z){const B=W.kb;if(Math.abs(x)<=B.hw&&z>B.z0&&z<B.z1)return"deck";
  const n=nearestEdge(W,x,z);
  if(inWaterXZ(W,x,z)){if(n.E&&n.E.cls==="hwy"&&n.d<=n.E.hw+0.4)return"deck";return"water";}
  if(n.E){if(n.d<=n.E.hw)return"road";if(n.d<=n.E.hw+n.E.sw)return"walk";}
  const P=W.park;if(x>P[0]&&x<P[2]&&z>P[1]&&z<P[3])return"grass";
  if(x>-1222&&x<1222&&z>-932&&z<742)return"walk";
  if(z>W.river[3]&&z<1080&&x>-1200&&x<1200)return"walk";
  return"grass";}

/* ---------- collisions ---------- */
function penCircle(o,x,z,r){   // -> {nx,nz,d} push vector for a circle at (x,z) radius r, or null
  if(o.t===1){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+r;if(d>=m)return null;if(d<1e-6)return{nx:1,nz:0,d:m};return{nx:dx/d,nz:dz/d,d:m-d};}
  const lx=(x-o.cx)*o.c-(z-o.cz)*o.s,lz=(x-o.cx)*o.s+(z-o.cz)*o.c;   // local frame (yaw about y: local z along the box's yaw)
  const qx=clamp(lx,-o.hx,o.hx),qz=clamp(lz,-o.hz,o.hz);let dx=lx-qx,dz=lz-qz,d=Math.hypot(dx,dz);
  if(d>=r)return null;let nx,nz,pd;
  if(d>1e-6){nx=dx/d;nz=dz/d;pd=r-d;}else{const px=o.hx-Math.abs(lx),pz=o.hz-Math.abs(lz);if(px<pz){nx=Math.sign(lx)||1;nz=0;pd=px+r;}else{nx=0;nz=Math.sign(lz)||1;pd=pz+r;}}
  return{nx:nx*o.c+nz*o.s,nz:-nx*o.s+nz*o.c,d:pd};}
function circlesOf(car,spec){const f=[Math.sin(car.yaw),Math.cos(car.yaw)],r=spec.w/2,o=Math.max(0,spec.len/2-r);return[[car.x+f[0]*o,car.z+f[1]*o,r],[car.x,car.z,r],[car.x-f[0]*o,car.z-f[1]*o,r]];}
function pushOut(W,x,z,r,acc){const a=W.sh.query(x-r-0.5,z-r-0.5,x+r+0.5,z+r+0.5,[],++QS);let px=0,pz=0,hit=null;
  for(let it=0;it<3;it++){let any=false;for(const o of a){const p=penCircle(o,x+px,z+pz,r);if(p){px+=p.nx*p.d;pz+=p.nz*p.d;any=true;hit=p;if(acc)acc.push(o);}}if(!any)break;}return{px,pz,hit};}
function wallPush(W,x,z,r){const w=W.wall;let px=0,pz=0;if(x-r<w[0])px=w[0]-(x-r);if(x+r>w[2])px=w[2]-(x+r);if(z-r<w[1])pz=w[1]-(z-r);if(z+r>w[3])pz=w[3]-(z+r);return{px,pz};}
/* the car's body vs the world: push out, soft speed loss (<= 35% per hit), deflect the heading toward the wall tangent. Cars never break. */
function collide(W,car,spec,dt){const cs=circlesOf(car,spec);let tx=0,tz=0,nn=null;
  for(const c of cs){const hitL=[];const p=pushOut(W,c[0]+tx,c[1]+tz,c[2],hitL);if(hitL.length){const o=hitL[0];car.hitObj=o.tag+"@"+(o.t?o.x.toFixed(0)+","+o.z.toFixed(0):o.cx.toFixed(0)+","+o.cz.toFixed(0));}const w=wallPush(W,c[0]+tx+p.px,c[1]+tz+p.pz,c[2]);const dx=p.px+w.px,dz=p.pz+w.pz;if(dx||dz){tx+=dx;tz+=dz;const L=Math.hypot(dx,dz);nn=[dx/L,dz/L];}}
  car.hitCool=Math.max(0,(car.hitCool||0)-dt);
  if(!nn)return 0;
  car.x+=tx;car.z+=tz;
  const f=[Math.sin(car.yaw),Math.cos(car.yaw)],vx=f[0]*car.v,vz=f[1]*car.v,vn=vx*nn[0]+vz*nn[1];
  if(vn>=0)return 0;   // already moving away
  const tgx=vx-vn*nn[0],tgz=vz-vn*nn[1],tl=Math.hypot(tgx,tgz),sp=Math.abs(car.v);let ev=0;
  if(car.hitCool<=0){car.hitWhat="static";const keep=Math.max(0.65,Math.min(1,tl/Math.max(1e-6,sp)*0.9));car.v*=keep;car.hitCool=0.25;car.bumps=(car.bumps||0)+1;car.lastHit={sp:sp,keep,t:W.t};ev=sp;}
  // turn toward the tangent so the car slides along instead of re-hitting (reverse: keep heading)
  if(car.v>0.5){let ta=tl>0.3?Math.atan2(tgx,tgz):Math.atan2(-nn[1],nn[0])*0+car.yaw+(((f[0]*nn[1]-f[1]*nn[0])>0)?-0.5:0.5);const da=angWrap(ta-car.yaw);car.yaw+=da*0.5;car.yawRate=0;}
  return ev;}

/* ---------- the driving model (arcade bicycle, fixed 120 Hz sub-steps) ---------- */
function steerLock(m){return m<20?1:Math.max(0.12,1-0.88*Math.pow((m-20)/180,0.7));}
function gripG(m){return m<25?1.45:m>70?1.05:1.45-0.4*(m-25)/45;}
function newCar(id,x,z,yaw){return{id,x,z,yaw,v:0,steer:0,yawRate:0,rev:false,revT:0,gear:1,rf:0,y:0,pitch:0,stuckT:0,stuck:false,hitCool:0,bumps:0,surf:"road",latA:0,brakeOn:false,dist:0,maxMph:0};}
function carStep(W,car,inp,dt){const spec=RW_CARS[car.id]||RW_CARS.suv,H=1/120;let ev=0;car.acc=(car.acc||0)+dt;
  while(car.acc>=H){car.acc-=H;ev=Math.max(ev,carSub(W,car,spec,inp,H));}
  // height + pitch from the front/rear axle
  const f=[Math.sin(car.yaw),Math.cos(car.yaw)],h2=spec.wb/2,yf=heightAt(W,car.x+f[0]*h2,car.z+f[1]*h2),yr=heightAt(W,car.x-f[0]*h2,car.z-f[1]*h2);car.y=(yf+yr)/2;car.pitch=Math.atan2(yf-yr,spec.wb);
  return ev;}
function carSub(W,car,spec,inp,dt){W.t+=0;const m=Math.abs(car.v)*MPH,surf=surfaceAt(W,car.x,car.z),g=surf==="grass"?0.7:1;car.surf=surf;
  const gas=clamp(inp.gas||0,0,1),brk=clamp(inp.brake||0,0,1),st=clamp(inp.steer||0,-1,1);
  car.steer+=(st-car.steer)*Math.min(1,dt*(Math.abs(st)>Math.abs(car.steer)?5:8));
  const top=spec.top/MPH,vt=top*1.02;let a=0;car.brakeOn=false;
  if(car.rev){   // reverse gear: BRAKE drives backwards (max 15 mph), GAS brakes back to a stop and drops into drive
    if(gas>0.05){a=car.v<0?10.8*gas:0;car.brakeOn=true;if(car.v>=-0.2){car.rev=false;car.v=Math.max(car.v,0);}}
    else if(brk>0.05){a=-3.0*brk;if(car.v<-ms(15))a=0;}else a=car.v<0?1.2:0;
    car.v+=a*dt;if(car.v<-ms(15))car.v=-ms(15);if(!car.rev&&car.v<0)car.v=0;}
  else{
    if(brk>0.05&&car.v>0.05){a=-10.8*brk*(g<1?0.8:1);car.brakeOn=true;}
    else if(gas>0.05){a=spec.a0*gas*(1-Math.pow(Math.max(0,car.v)/vt,6));}
    else a=-(0.7+0.00025*car.v*car.v);
    if(g<1)a-=1.5+0.004*car.v*car.v;
    car.v+=a*dt;if(car.v<0)car.v=0;if(car.v>top)car.v=top;
    if(brk>0.05&&car.v<0.3&&gas<0.05){car.revT+=dt;car.brakeOn=true;if(car.revT>=0.3){car.rev=true;car.revT=0;}}else car.revT=0;}
  // steering: lock falls with speed; lateral accel capped by grip (understeer push, never a spin)
  const lock=0.6*steerLock(m),want=car.v*Math.tan(car.steer*lock)/spec.wb,amax=gripG(m)*GRAV*g*spec.grip,cap=Math.abs(car.v)>0.5?amax/Math.abs(car.v):99;
  const yr=clamp(want,-cap,cap);car.yawRate+=(yr-car.yawRate)*Math.min(1,dt*10);car.latA=Math.abs(car.yawRate*car.v);
  car.yaw=angWrap(car.yaw+car.yawRate*dt);
  const nx=car.x+Math.sin(car.yaw)*car.v*dt,nz=car.z+Math.cos(car.yaw)*car.v*dt;car.dist+=Math.hypot(nx-car.x,nz-car.z);car.x=nx;car.z=nz;
  const ev=collide(W,car,spec,dt);
  // stuck helper: gas held, barely moving for 2.5 s
  if(gas>0.5&&Math.abs(car.v)<0.45)car.stuckT+=dt;else car.stuckT=0;car.stuck=car.stuckT>2.5;
  const mm=Math.abs(car.v)*MPH;car.maxMph=Math.max(car.maxMph,mm);const GE=[0,42,76,110,145,180,215,248,999];let gi=1;while(gi<GE.length-1&&mm>=GE[gi])gi++;car.gear=car.rev?0:gi;car.rf=Math.min(1,(mm-GE[gi-1])/Math.max(1,GE[gi]-GE[gi-1]));
  return ev;}

/* ---------- lane points / placement ---------- */
function nearestLanePoint(W,x,z,opt){opt=opt||{};for(let r=60;r<=2000;r*=2){const a=W.lh.query(x-r,z-r,x+r,z+r,[],++QS);let best=null,bd=1e9;for(const p of a){if(opt.cls&&p.L.cls!==opt.cls)continue;if(opt.noHwy&&p.L.cls==="hwy")continue;if(opt.yaw!=null){const q=pathAt(p.L.path,p.s);if(Math.cos(Math.atan2(q.dx,q.dz)-opt.yaw)<0.5)continue;}const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}
  if(best){let bs=best.s,bdd=1e9;for(let s=Math.max(0,best.s-5);s<=Math.min(best.L.path.len,best.s+5);s+=0.25){const q=pathAt(best.L.path,s);const d=Math.hypot(q.x-x,q.z-z);if(d<bdd){bdd=d;bs=s;}}
    const q=pathAt(best.L.path,bs);return{x:q.x,z:q.z,yaw:Math.atan2(q.dx,q.dz),L:best.L,s:bs,d:bdd};}}return null;}

/* ---------- traffic ---------- */
const T_TYPES={sedan:{w:1.8,len:4.6,p:0.38},hatch:{w:1.75,len:4.0,p:0.24},taxi:{w:1.8,len:4.6,p:0.16},van:{w:1.95,len:5.0,p:0.14},bus:{w:2.5,len:10.5,p:0.08}};
function trafficInit(W,opt){opt=opt||{};W.pieces.forEach(P=>{P.cars.length=0;});W.nodes.forEach(N=>N.occ.clear());return{cars:[],n:opt.n==null?36:opt.n,parked:[],r:rng(opt.seed||1),id:1,t:0,hwyLanes:opt.hwyLanes||[1,2],horn:-9,horns:0,spawnLog:[],hits:0,walkerHits:0,minWalkerGap:1e9,minCarGap:1e9,density:1,frozen:0};}
function pickType(r){let u=r(),acc=0;for(const k in T_TYPES){acc+=T_TYPES[k].p;if(u<=acc)return k;}return"sedan";}
function vDesired(r,cls){return cls==="hwy"?ms(55+r()*10):ms(25+r()*10);}
function chooseConn(TR,W,L){const outs=L.outs.filter(c=>c.to.cls!=="hwy"||TR.hwyLanes.includes(c.to.i)||c.to.n===1);const pool=outs.length?outs:L.outs;if(!pool.length)return null;
  const w=pool.map(c=>c.turn==="s"?(L.cls==="hwy"?12:3):1);let s=w.reduce((a,b)=>a+b,0),u=TR.r()*s;for(let i=0;i<pool.length;i++){u-=w[i];if(u<=0)return pool[i];}return pool[pool.length-1];}
function tPose(c){const P=c.piece.path,p=pathAt(P,c.s);c.yaw=Math.atan2(p.dx,p.dz);c.x=p.x-p.dz*(c.off||0);c.z=p.z+p.dx*(c.off||0);c.lx=p.x;c.lz=p.z;}
function tEnter(c,piece,s){if(c.piece){const a=c.piece.cars,i=a.indexOf(c);if(i>=0)a.splice(i,1);}c.piece=piece;c.s=s;piece.cars.push(c);}
function sigGreen(W,N,conn){if(!N.sig)return true;const ph=((W.t+N.sig.off)%24);const L=conn.from,P=L.path.pts,a=P[P.length-2],b=P[P.length-1];const ns=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);
  return ns?ph<10:(ph>=12&&ph<22);}
function canReserve(W,c,conn){const N=W.nodes[conn.node];if(!sigGreen(W,N,conn))return false;
  // Ring Road junctions: side-road traffic waits while the player is coming fast along the ring (no surprise crossings at 250 mph)
  const pl=W._pl;if(pl&&conn.from.cls!=="hwy"&&N.hwy){const dx=N.x-pl.x,dz=N.z-pl.z,d=Math.hypot(dx,dz),sp=Math.abs(pl.v||0);if(sp>8&&d<Math.max(120,sp*7)&&(dx*Math.sin(pl.yaw)+dz*Math.cos(pl.yaw))>-20)return false;}for(const[id,o]of N.occ){if(id===c.id)continue;if(o!==conn&&conn.conf.has(o))return false;}
  const M=conn.to;for(const o of M.cars){if(o!==c&&o.s<o.len+3&&o.v<3)return false;}return true;}
function trafficSpawn(TR,W,pl,force){const r=TR.r,fast=pl&&Math.abs(pl.v)*MPH>120;
  for(let tries=0;tries<10;tries++){const ang=r()*TAU,rad=fast&&r()<0.6?450+r()*250:110+r()*220;let cx=pl.x+Math.sin(ang)*rad,cz=pl.z+Math.cos(ang)*rad;
    if(fast){const f=[Math.sin(pl.yaw),Math.cos(pl.yaw)];if(r()<0.6){cx=pl.x+f[0]*rad;cz=pl.z+f[1]*rad;}}
    const a=W.lh.query(cx-40,cz-40,cx+40,cz+40,[],++QS).filter(p=>p.L.kind===0&&(p.L.cls!=="hwy"||TR.hwyLanes.includes(p.L.i)));if(!a.length)continue;
    const p=a[Math.floor(r()*a.length)],d=Math.hypot(p.x-pl.x,p.z-pl.z);if(d<(fast?180:100)&&!force)continue;if(d<60)continue;
    {const q=pathAt(p.L.path,p.s);const toward=(q.dx*(pl.x-p.x)+q.dz*(pl.z-p.z))>0;if(!toward&&!fast&&r()<0.9)continue;}   // most new cars come toward the player, so the streets near you stay busy
    // not in the player's lane within 150 m ahead; not in view (unless far)
    const f=[Math.sin(pl.yaw),Math.cos(pl.yaw)],rx=p.x-pl.x,rz=p.z-pl.z,ahead=(rx*f[0]+rz*f[1])/Math.max(1,d);
    if(ahead>0.5&&d<300&&!force)continue;
    if(p.s<6||p.s>p.L.path.len-12)continue;
    if(p.L.cars.some(o=>Math.abs(o.s-p.s)<22))continue;
    const ty=pickType(r),D=T_TYPES[ty];const c={id:TR.id++,type:ty,len:D.len,w:D.w,piece:null,s:0,v:0,vdes:vDesired(r,p.L.cls),plan:[],res:null,off:0,offV:0,brake:false,ind:0,col:Math.floor(r()*7),bl:0,t0:W.t};
    tEnter(c,p.L,p.s);c.v=c.vdes*0.9;c.plan=[chooseConn(TR,W,p.L)];tPose(c);TR.cars.push(c);TR.spawnLog.push({d,ahead,t:W.t,hwy:p.L.cls==="hwy"});return c;}return null;}
function tRemove(TR,W,c){const a=c.piece.cars,i=a.indexOf(c);if(i>=0)a.splice(i,1);if(c.res){W.nodes[c.res.node].occ.delete(c.id);c.res=null;}TR.cars.splice(TR.cars.indexOf(c),1);}
/* look ahead along this car's route: nearest car, stop line or obstacle -> {gap, vlead, vlim, dlim} */
function tAhead(W,TR,c,obs){let gap=1e9,vl=0,vlim=c.vdes,dlim=1e9;const look=Math.max(40,c.v*c.v/4+30);
  // same piece
  for(const o of c.piece.cars){if(o===c||o.s<=c.s)continue;const g=o.s-c.s-o.len/2-c.len/2;if(g<gap){gap=g;vl=o.v;}}
  let base=c.piece.path.len-c.s;const route=[c.piece.kind===1?null:c.plan[0],c.piece.kind===1?c.piece.to:(c.plan[0]&&c.plan[0].to)];
  if(c.piece.kind===1)vlim=Math.min(vlim,c.piece.vmax);
  // stop line: lane end without a reservation
  if(c.piece.kind===0){const C=c.plan[0];if(!C){gap=Math.min(gap,base-c.len/2-1);vl=0;}else{if(!c.res){const g=base-c.len/2-0.5;if(g<gap){gap=g;vl=0;}}
      if(base<dlim+1){vlim=vlim;const need=C.vmax;if(base<120){const vv=Math.sqrt(need*need+2*2.4*Math.max(0,base-4));vlim=Math.min(vlim,vv);}}}}
  let acc=base;for(const P of [c.piece.kind===0?c.plan[0]:null,c.piece.kind===0?(c.plan[0]&&c.plan[0].to):c.piece.to]){if(!P||acc>look)break;for(const o of P.cars){if(o===c)continue;const g=acc+o.s-c.len/2-o.len/2;if(g<gap){gap=g;vl=o.v;}}
    if(P.kind===1&&acc<80){const vv=Math.sqrt(P.vmax*P.vmax+2*2.4*Math.max(0,acc-2));vlim=Math.min(vlim,vv);}acc+=P.path.len;}
  // obstacles (player car, walker): sample the route ahead
  if(obs&&obs.length){const pts=[];let s=c.s,P=c.piece,k=0,d=0;const nxt=[c.piece.kind===0?c.plan[0]:null,c.piece.kind===0?(c.plan[0]&&c.plan[0].to):c.piece.to].filter(Boolean);
    const near=obs.filter(o=>Math.abs(o.x-c.x)<look+12&&Math.abs(o.z-c.z)<look+12);
    if(near.length){while(d<look){const p=pathAt(P.path,s);for(const o of near){const dd=Math.hypot(p.x-o.x,p.z-o.z);if(dd<o.r+c.w/2){const g=d-c.len/2-o.back-o.m;if(g<gap){gap=g;vl=0;if(o.walker)c.wGap=Math.min(c.wGap||1e9,d-c.len/2-o.back);}}}
        s+=2;d+=2;if(s>P.path.len){if(k>=nxt.length)break;s-=P.path.len;P=nxt[k++];}}}}
  return{gap,vl,vlim};}
function trafficStep(TR,W,dt,ctx){ctx=ctx||{};const pl=ctx.player,wk=ctx.walker;TR.t+=dt;W._pl=pl||null;
  const obs=[];if(pl&&ctx.playerObstacle!==false)obs.push({x:pl.x,z:pl.z,r:2.6,back:2.4,m:2.0});if(wk)obs.push({x:wk.x,z:wk.z,r:2.4,back:0.3,m:5.0,walker:1});
  const want=Math.round(TR.n*TR.density);
  if(pl){for(const c of TR.cars.slice()){const d=Math.hypot(c.x-pl.x,c.z-pl.z);if(d>(c.piece.cls==="hwy"?800:430))tRemove(TR,W,c);}
    let k=0;while(TR.cars.length<want&&k++<3)trafficSpawn(TR,W,pl,TR.cars.length<want*0.4&&W.t<1);}
  for(const c of TR.cars){
    // reservations at the next junction
    if(c.piece.kind===0&&c.plan[0]&&!c.res){const base=c.piece.path.len-c.s;if(base<c.v*c.v/(2*3)+10){if(canReserve(W,c,c.plan[0])){c.res=c.plan[0];W.nodes[c.res.node].occ.set(c.id,c.res);}}}
    c.wGap=1e9;const A=tAhead(W,TR,c,obs);
    const v0=Math.max(0.1,Math.min(c.vdes,A.vlim)),s0=2.0,T=1.4,a=2.2,b=3.0,dv=c.v-A.vl;const ss=s0+Math.max(0,c.v*T+c.v*dv/(2*Math.sqrt(a*b)));
    let acc=a*(1-Math.pow(c.v/v0,4)-Math.pow(ss/Math.max(0.1,A.gap),2));acc=clamp(acc,-9,a);
    c.v=Math.max(0,c.v+acc*dt);if(A.gap<0.4)c.v=0;c.brake=acc<-0.8||c.v<0.3;
    let adv=c.v*dt;if(A.gap-adv<0.2)adv=Math.max(0,A.gap-0.2);
    // never move into the walker
    if(wk){const f=[Math.sin(c.yaw),Math.cos(c.yaw)];const nx=c.x+f[0]*adv,nz=c.z+f[1]*adv;if(boxCircle(nx,nz,c.yaw,c.len/2+0.3,c.w/2+0.3,wk.x,wk.z,0.35)){adv=0;c.v=0;TR.frozen++;}}
    c.s+=adv;
    while(c.s>c.piece.path.len){const over=c.s-c.piece.path.len;
      if(c.piece.kind===0){const C=c.plan[0];if(!C){c.s=c.piece.path.len;c.v=0;break;}if(!c.res){c.s=c.piece.path.len;c.v=0;break;}tEnter(c,C,over);c.plan=[];c.ind=0;}
      else{const L=c.piece.to;tEnter(c,L,over);c.plan=[chooseConn(TR,W,L)];c.vdes=vDesired(TR.r,L.cls);}}
    if(c.res&&c.piece.kind===0&&c.piece!==c.res.from&&c.s>c.len){W.nodes[c.res.node].occ.delete(c.id);c.res=null;}
    if(c.piece.kind===0&&c.plan[0])c.ind=(c.piece.path.len-c.s<45)?(c.plan[0].turn==="r"?1:c.plan[0].turn==="l"?-1:0):0;
    c.offV+=(-c.off*4-c.offV*3)*dt;c.off+=c.offV*dt;
    tPose(c);c.y=heightAt(W,c.x,c.z);}
  // stats for tests
  if(wk)for(const c of TR.cars){let d=boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,wk.x,wk.z);
    if(d<0.42){   // backstop: a turning car's corner came close - Prince steps back (counted), nobody is ever touched
      const s=Math.sin(c.yaw),co=Math.cos(c.yaw),dx=wk.x-c.x,dz=wk.z-c.z,lf=dx*s+dz*co,ll=dx*co-dz*s;let nx,nz;if(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2){const sg=Math.sign(ll)||1;nx=co*sg;nz=-s*sg;}else{const sg=Math.sign(lf)||1;nx=s*sg;nz=co*sg;}
      const k=0.45-d;const ox=wk.x,oz=wk.z;wk.x+=nx*k;wk.z+=nz*k;if(blockedAt(W,wk.x,wk.z,0.3)||inWaterXZ(W,wk.x,wk.z)){wk.x=ox;wk.z=oz;c.v=0;}TR.walkerPush=(TR.walkerPush||0)+1;d=boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,wk.x,wk.z);}
    TR.minWalkerGap=Math.min(TR.minWalkerGap,d);if(d<0.35)TR.walkerHits++;}
  W.t+=dt;}
function boxDist(cx,cz,yaw,hl,hw,x,z){const s=Math.sin(yaw),c=Math.cos(yaw),dx=x-cx,dz=z-cz;const lf=dx*s+dz*c,ll=dx*c-dz*s;const qx=Math.max(Math.abs(ll)-hw,0),qz=Math.max(Math.abs(lf)-hl,0);return Math.hypot(qx,qz);}
function boxCircle(cx,cz,yaw,hl,hw,x,z,r){return boxDist(cx,cz,yaw,hl,hw,x,z)<r;}
/* the player's car vs traffic: soft bumps both ways */
function carVsTraffic(W,car,TR,dt){const spec=RW_CARS[car.id]||RW_CARS.suv;let ev=0;
  for(const c of TR.cars){if(Math.abs(c.x-car.x)>14||Math.abs(c.z-car.z)>14)continue;
    for(const q of circlesOf(car,spec)){const d=boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,q[0],q[1]);if(d>=q[2])continue;
      // push the player out along the line between centres (box normal approx)
      const s=Math.sin(c.yaw),co=Math.cos(c.yaw),dx=q[0]-c.x,dz=q[1]-c.z,lf=dx*s+dz*co,ll=dx*co-dz*s;let nx,nz;
      if(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2){const sg=Math.sign(ll)||1;nx=co*sg;nz=-s*sg;}else{const sg=Math.sign(lf)||1;nx=s*sg;nz=co*sg;}
      const pen=q[2]-d+0.02;car.x+=nx*pen;car.z+=nz*pen;
      const f=[Math.sin(car.yaw),Math.cos(car.yaw)],vn=(f[0]*nx+f[1]*nz)*car.v;
      if(vn<0&&(car.tCool||0)<=0){const sp=Math.abs(car.v);car.v*=Math.max(0.65,1-Math.abs(vn)/Math.max(1,sp)*0.5);car.tCool=0.35;car.bumps=(car.bumps||0)+1;ev=Math.max(ev,sp);
        c.v*=0.55;c.offV+=(ll>0?-1:1)*2.2;TR.hits++;car.hitWhat="traffic "+c.type+" lane "+(c.piece.i)+" "+c.piece.cls+" kind"+c.piece.kind+" v"+c.v.toFixed(1);}
      break;}}
  car.tCool=Math.max(0,(car.tCool||0)-dt);return ev;}
function trafficClear(TR,W,x,z,r){for(const c of TR.cars.slice()){if(Math.hypot(c.x-x,c.z-z)<r)tRemove(TR,W,c);}}

/* ---------- pedestrians: stroll on sidewalks, step aside, never hittable ---------- */
function pedInit(W,opt){opt=opt||{};return{list:[],n:opt.n==null?14:opt.n,r:rng(opt.seed||5),hits:0,pushes:0,minGap:1e9,dodges:0};}
function pedSpawn(PD,W,cx,cz){const r=PD.r;for(let t=0;t<6;t++){const a=r()*TAU,rad=30+r()*110,x=cx+Math.sin(a)*rad,z=cz+Math.cos(a)*rad;const S=W.sideH.query(x-40,z-40,x+40,z+40,[],++QS);if(!S.length)continue;const sd=S[Math.floor(r()*S.length)];
    const s=r()*sd.path.len,p=pathAt(sd.path,s);if(blockedAt(W,p.x,p.z,0.5))continue;const pd={side:sd,s,dir:r()<0.5?1:-1,v:1.0+r()*0.6,lat:(r()-0.5)*1.6,x:p.x,z:p.z,yaw:0,dodge:0,dx:0,dz:0,wave:0,kind:Math.floor(r()*6),ph:r()*6};PD.list.push(pd);return pd;}return null;}
function pedStep(PD,W,dt,ctx){ctx=ctx||{};const car=ctx.car,cx=ctx.cx,cz=ctx.cz;
  for(const p of PD.list.slice()){if(Math.hypot(p.x-cx,p.z-cz)>190)PD.list.splice(PD.list.indexOf(p),1);}
  let k=0;while(PD.list.length<PD.n&&k++<2)pedSpawn(PD,W,cx,cz);
  const spec=car&&(RW_CARS[car.id]||RW_CARS.suv),cv=car?Math.abs(car.v):0;
  for(const p of PD.list){
    if(car&&cv>3.6){const f=[Math.sin(car.yaw),Math.cos(car.yaw)],rx=p.x-car.x,rz=p.z-car.z,al=(rx*f[0]+rz*f[1])*Math.sign(car.v||1),lat=rx*f[1]-rz*f[0];
      if(al>-spec.len/2-1&&al<Math.max(9,cv*1.6)+spec.len/2&&Math.abs(lat)<spec.w/2+2.2){if(p.dodge<=0)PD.dodges++;p.dodge=1.2;const sg=Math.sign(lat)||1;p.dx=f[1]*sg;p.dz=-f[0]*sg;p.wave=2.0;}}
    if(p.dodge>0){p.dodge-=dt;const sp=5.0;let nx=p.x+p.dx*sp*dt,nz=p.z+p.dz*sp*dt;const o=pushOut(W,nx,nz,0.3);nx+=o.px;nz+=o.pz;if(inWaterXZ(W,nx,nz)){nx=p.x;nz=p.z;}p.x=nx;p.z=nz;p.yaw=Math.atan2(p.dx,p.dz);}
    else{p.s+=p.dir*p.v*dt;if(p.s<0||p.s>p.side.path.len){p.dir*=-1;p.s=clamp(p.s,0,p.side.path.len);}const q=pathAt(p.side.path,p.s);const tx=q.x-q.dz*p.lat,tz=q.z+q.dx*p.lat;
      const ddx=tx-p.x,ddz=tz-p.z,dd=Math.hypot(ddx,ddz);if(dd>0.05){const m=Math.min(dd,(dd>1?1.6:p.v)*dt);p.x+=ddx/dd*m;p.z+=ddz/dd*m;}p.yaw=Math.atan2(q.dx*p.dir,q.dz*p.dir);const o=pushOut(W,p.x,p.z,0.3);p.x+=o.px;p.z+=o.pz;}
    p.wave=Math.max(0,p.wave-dt);p.ph+=dt*(p.dodge>0?9:p.v*4.2);p.moving=p.dodge>0||p.v>0;
    // backstop: nobody is ever inside the car's box (pushed out, counted)
    if(car){const d=boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,p.x,p.z);PD.minGap=Math.min(PD.minGap,d);if(d<0.6){const s=Math.sin(car.yaw),c=Math.cos(car.yaw),rx=p.x-car.x,rz=p.z-car.z,ll=rx*c-rz*s,lf=rx*s+rz*c,sg=Math.sign(ll)||1,nl=sg*(spec.w/2+0.68);p.x=car.x+c*nl+s*lf;p.z=car.z-s*nl+c*lf;const o=pushOut(W,p.x,p.z,0.3);p.x+=o.px;p.z+=o.pz;PD.pushes++;}
      const d2=boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,p.x,p.z);if(d2<0.05)PD.hits++;}}}

/* ---------- the walker (Prince on foot) ---------- */
function newWalker(x,z,yaw){return{x,z,yaw,v:0,y:0,run:false,ph:0};}
function walkerStep(W,wk,inp,dt,ctx){ctx=ctx||{};const mx=inp.mx||0,mz=inp.mz||0,m=Math.min(1,Math.hypot(mx,mz)),sp=(inp.run?5.0:1.8)*m;
  const tv=sp;wk.v+=(tv-wk.v)*Math.min(1,dt*8);if(m>0.05){const ty=Math.atan2(mx,mz);wk.yaw+=angWrap(ty-wk.yaw)*Math.min(1,dt*10);}
  let nx=wk.x+(m>0.05?Math.sin(wk.yaw):0)*wk.v*dt,nz=wk.z+(m>0.05?Math.cos(wk.yaw):0)*wk.v*dt;
  const o=pushOut(W,nx,nz,0.32);nx+=o.px;nz+=o.pz;const wp=wallPush(W,nx,nz,0.32);nx+=wp.px;nz+=wp.pz;
  if(surfaceAt(W,nx,nz)==="water"){nx=wk.x;nz=wk.z;wk.v=0;}
  // cars are solid for the walker (parked car + traffic)
  const solids=ctx.cars||[];for(const c of solids){const d=boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,nx,nz);if(d<0.35){const s=Math.sin(c.yaw),co=Math.cos(c.yaw),dx=nx-c.x,dz=nz-c.z,lf=dx*s+dz*co,ll=dx*co-dz*s;if(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2){const sg=Math.sign(ll)||1;nx+=co*sg*(0.36-d);nz+=-s*sg*(0.36-d);}else{const sg=Math.sign(lf)||1;nx+=s*sg*(0.36-d);nz+=co*sg*(0.36-d);}}}
  wk.x=nx;wk.z=nz;const sf=surfaceAt(W,nx,nz);wk.y=heightAt(W,nx,nz)+(sf==="walk"?0.12:0);wk.ph+=dt*wk.v*(wk.v>3?1.9:2.6);wk.run=!!inp.run&&wk.v>2.5;wk.surf=sf;}

/* ---------- Street race: one lap of the Ring Road ---------- */
function ringLoop(W){if(W._ring)return W._ring;const R=W.M.roads.find(r=>r.cls==="hwy");let pts=[];R.e.forEach(ei=>{const P=W.edges[ei].pts;P.forEach((p,i)=>{if(pts.length&&i===0)return;pts.push(p);});});
  const P=makePath(pts),N=Math.ceil(P.len/5),vmax=new Float32Array(N+1);for(let i=0;i<=N;i++){const a=pathAt(P,(i-2)*5<0?(i-2)*5+P.len:(i-2)*5),b=pathAt(P,i*5),c=pathAt(P,((i+2)*5)%P.len);
    const ax=b.x-a.x,az=b.z-a.z,bx=c.x-b.x,bz=c.z-b.z,cr=Math.abs(ax*bz-az*bx),la=Math.hypot(ax,az),lb=Math.hypot(bx,bz),lc=Math.hypot(c.x-a.x,c.z-a.z);const R2=cr>1e-6?la*lb*lc/(2*cr):1e5;vmax[i]=Math.min(ms(250),Math.sqrt(1.05*GRAV*R2));}
  for(let k=0;k<2;k++)for(let i=N-1;i>=0;i--)vmax[i]=Math.min(vmax[i],Math.sqrt(vmax[(i+1)%(N+1)]**2+2*9.0*5));
  W._ring={P,vmax,N,len:P.len,lanes:[2.85,6.55,10.25]};return W._ring;}
function ringProject(W,x,z,hint){const RL=ringLoop(W),P=RL.P;let best=0,bd=1e9;const n=P.pts.length;const tryI=i=>{i=(i+n-1)%(n-1);const a=P.pts[i],b=P.pts[i+1];const r=dSeg(x,z,a[0],a[1],b[0],b[1]);if(r.d<bd){bd=r.d;best=P.cum[i]+r.t*(P.cum[i+1]-P.cum[i]);}};
  if(hint!=null){const q=pathAt(P,hint);for(let k=-6;k<=6;k++)tryI(q.i+k);}if(bd>40)for(let i=0;i<n-1;i++)tryI(i);return{s:best,d:bd};}
function raceInit(W,opt){opt=opt||{};const RL=ringLoop(W),s0=ringProject(W,opt.x!=null?opt.x:600,opt.z!=null?opt.z:-1195).s;
  const names=opt.names||["Rosso Falcon","Shogun GT","Black Star Kente"],ids=opt.ids||["falcon","shogun","kente"];
  const rv=ids.map((id,i)=>({id,name:names[i],s:s0-12-i*9,lane:RL.lanes[i%2===0?0:1]+0*i,laneT:RL.lanes[i%2===0?0:1],v:0,band:1,done:false,time:0,max:0,x:0,z:0,yaw:0,off:0,k:[1.0,0.985,0.97][i]||1}));
  rv.forEach((r,i)=>{r.lane=r.laneT=i===1?6.55:i===0?2.85:10.25;});
  return{s0,start:s0-12,rv,t:0,go:false,count:3,phase:"count",pl:{s:s0+0,lap:0,done:false,time:0,hint:null},order:[],len:RL.len,idle:0,asked:false};}
function racePose(W,r){const RL=ringLoop(W),q=pathAt(RL.P,((r.s%RL.len)+RL.len)%RL.len);r.x=q.x-q.dz*r.lane;r.z=q.z+q.dx*r.lane;r.yaw=Math.atan2(q.dx,q.dz);r.y=heightAt(W,r.x,r.z);}
function raceStep(RC,W,dt,ctx){ctx=ctx||{};const RL=ringLoop(W),pl=ctx.player;RC.t+=dt;
  if(RC.phase==="count"){RC.count-=dt;RC.rv.forEach(r=>racePose(W,r));if(RC.count<=0){RC.phase="race";RC.t=0;}return;}
  if(RC.phase!=="race")return;
  // player progress
  if(pl){const pr=ringProject(W,pl.x,pl.z,RC.pl.hint);RC.pl.hint=pr.s;let ds=pr.s-((RC.pl.s%RL.len)+RL.len)%RL.len;if(ds<-RL.len/2)ds+=RL.len;if(ds>RL.len/2)ds-=RL.len;if(Math.abs(ds)<150)RC.pl.s+=ds;RC.pl.off=pr.d;
    if(!RC.pl.done&&RC.pl.s-RC.s0>=RL.len){RC.pl.done=true;RC.pl.time=RC.t;RC.order.push("you");}
    if(Math.abs(pl.v)<0.45)RC.idle+=dt;else RC.idle=0;if(RC.idle>60&&!RC.asked)RC.asked=true;}
  const ps=RC.pl.s;
  for(const r of RC.rv){if(r.done){r.v=Math.max(0,r.v-6*dt);r.s+=r.v*dt;racePose(W,r);continue;}
    const gap=ps-r.s;r.band=(pl?clamp(1+gap*0.0004,0.94,1.06):1)*r.k;const i=Math.floor((((r.s%RL.len)+RL.len)%RL.len)/5);const vm=RL.vmax[i];const lim=vm>=ms(249)?ms(250)*clamp(r.band+0.04,0.965,1):Math.min(vm*Math.min(1.03,r.band),ms(250));
    const top=ms(250)*1.02;let a=r.v<lim?6.2*(1-Math.pow(r.v/top,6)):-9.0;r.v=clamp(r.v+a*dt,0,Math.min(ms(250),Math.max(lim,r.v-9*dt)));
    // lane choice: keep clear of the player + traffic ahead
    const block=(off)=>{let b=false;if(pl&&RC.pl.off!=null){const dd=ps-r.s;if(dd>0&&dd<40&&Math.abs(off-plLane(W,RC,pl))<2.6)b=true;}(ctx.traffic||[]).forEach(c=>{if(c.piece&&c.piece.cls==="hwy"){const pr=ringProject(W,c.x,c.z,null);}});return b;};
    if(block(r.laneT)){const alt=RL.lanes.filter(l=>l!==r.laneT&&!block(l));if(alt.length)r.laneT=alt[0];}
    r.lane+=(r.laneT-r.lane)*Math.min(1,dt*1.5);
    r.s+=r.v*dt;r.max=Math.max(r.max,r.v);racePose(W,r);
    if(r.s-RC.s0>=RL.len){r.done=true;r.time=RC.t;RC.order.push(r.id);}}
  if(RC.order.length>=4||(RC.pl.done&&RC.rv.every(r=>r.done)))RC.phase="done";}
function plLane(W,RC,pl){const RL=ringLoop(W),q=pathAt(RL.P,((RC.pl.s%RL.len)+RL.len)%RL.len);return(pl.x-q.x)*(-q.dz)+(pl.z-q.z)*q.dx;}
function racePlace(RC){const ahead=RC.rv.filter(r=>r.done&&!RC.pl.done||r.s>RC.pl.s).length;return 1+ahead;}

/* ---------- routing (A* on nodes) ---------- */
function route(W,ax,az,bx,bz){let na=0,nb=0,da=1e9,db=1e9;W.nodes.forEach(N=>{const d1=Math.hypot(N.x-ax,N.z-az),d2=Math.hypot(N.x-bx,N.z-bz);if(d1<da){da=d1;na=N.i;}if(d2<db){db=d2;nb=N.i;}});
  const g=new Map([[na,0]]),f=new Map([[na,0]]),came=new Map(),open=new Set([na]);
  while(open.size){let cur=-1,bf=1e18;for(const n of open){const v=f.get(n);if(v<bf){bf=v;cur=n;}}if(cur===nb)break;open.delete(cur);
    for(const ei of W.nodes[cur].edges){const E=W.edges[ei],o=E.a===cur?E.b:E.a,ng=g.get(cur)+E.path.len;if(ng<(g.has(o)?g.get(o):1e18)){g.set(o,ng);came.set(o,[cur,ei]);f.set(o,ng+Math.hypot(W.nodes[o].x-bx,W.nodes[o].z-bz));open.add(o);}}}
  if(!g.has(nb))return null;const pts=[];let c=nb;const seq=[c];while(came.has(c)){const[p,ei]=came.get(c);const E=W.edges[ei];const P=E.a===p?E.pts:revPts(E.pts);for(let i=P.length-1;i>=0;i--)pts.unshift(P[i]);c=p;seq.unshift(c);}
  return{nodes:seq,pts,len:g.get(nb)};}
function reachable(W,start){const seen=new Set([start]),st=[start];while(st.length){const c=st.pop();for(const ei of W.nodes[c].edges){const E=W.edges[ei],o=E.a===c?E.b:E.a;if(!seen.has(o)){seen.add(o);st.push(o);}}}return seen;}
function districtAt(M,x,z){for(const D of M.districts)for(const r of D.rects)if(x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3])return D;return M.districts[M.districts.length-1];}

const RWS={v:1,MPH,LANE,rng,mph,ms,clamp,angWrap,RW_CARS,RW_CAR_ORDER,T_TYPES,makePath,pathAt,offsetPts,cutPath,dSeg,Hash,world,heightAt,surfaceAt,nearestEdge,onRingDeck,inWater:inWaterXZ,blockedAt,
  penCircle,pushOut,collide,circlesOf,newCar,carStep,steerLock,gripG,nearestLanePoint,trafficInit,trafficStep,trafficSpawn,trafficClear,carVsTraffic,boxDist,
  pedInit,pedStep,newWalker,walkerStep,ringLoop,ringProject,raceInit,raceStep,racePlace,route,reachable,districtAt};
G.RWS=RWS;if(typeof module!=="undefined")module.exports=RWS;
})(typeof window!=="undefined"?window:globalThis);
