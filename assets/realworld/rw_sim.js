/* rw_sim.js - Grand Fable GP "Real World" (job 1220-1212): the pure simulation. NO THREE, NO DOM.
   World from RW_MAP (rw_map.js): road graph + lane paths, statics + spatial hash, heights/surfaces, the driving model,
   collisions (solid things stop the car, dents build up, always drivable), traffic, pedestrians (never hittable), the walker, routing.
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
  // open-wheel racers (job 1223-0821): sizes from the models' fleet.json, tops from the racing game's own list
  ember:{id:"ember",name:"Ember GP",kind:"Open-wheel racer",top:278,a0:7.8,len:5.66,w:2.04,wb:3.4,grip:1.0,roll:0.45,cam:{h:2.35,d:7.3,look:0.85}},
  tide:{id:"tide",name:"Tide GP",kind:"Open-wheel racer",top:275,a0:7.6,len:5.40,w:2.06,wb:3.4,grip:1.0,roll:0.45,cam:{h:2.35,d:7.3,look:0.85}},
  formula:{id:"formula",name:"Volta Formula",kind:"Open-wheel racer",top:269,a0:7.5,len:5.36,w:2.04,wb:3.4,grip:1.0,roll:0.45,cam:{h:2.35,d:7.3,look:0.85}},
};
const RW_CAR_ORDER=["falcon","ember","tide","formula","kente","shogun"];   // the racing game's own six (job 1223-0821); the SUV stays above for old saves + physics tests only
function rwCarId(id){return RW_CAR_ORDER.indexOf(id)>=0?id:"falcon";}   // saved SUV (or anything unknown) -> Rosso Falcon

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
        if((E.d==="downtown"||E.d==="midtown")&&k%3===1){const bx=p.x+nx*(E.hw+E.sw-0.7),bz=p.z+nz*(E.hw+E.sw-0.7);if(!onBridge(bx,bz)&&!blockedAt(W,bx,bz,1.0)){const bf={k:fr()<0.5?"bench":"bin",x:bx,z:bz,yaw:Math.atan2(nx,nz),d:E.d};W.furn.push(bf);const bo=addCirc(bx,bz,0.5,"prop");if(bf.k==="bin")bo.soft=bf;}}}});});
  // park trees (not on Kora Avenue, not in the lake)
  for(let i=0;i<260;i++){const x=W.park[0]+8+fr()*(W.park[2]-W.park[0]-16),z=W.park[1]+8+fr()*(W.park[3]-W.park[1]-16);if(Math.abs(x)<16||inWaterXZ(W,x,z)||lakeD(W,x,z)<14||Math.hypot(x+60,z+560)<14||Math.hypot(x-200,z+800)<16)continue;if(blockedAt(W,x,z,2))continue;W.furn.push({k:"tree",x,z,yaw:fr()*6.28,d:"park",s:0.9+fr()*0.9});addCirc(x,z,0.5,"tree");}
  // ring-side tree line (outside the ring, visual edge of the world) - no colliders needed (behind the wall)
  for(let i=0;i<420;i++){const t=fr();let x,z;if(t<0.5){x=-1650+fr()*3300;z=(fr()<0.5?-1:1)*(1240+fr()*120);}else{z=-1250+fr()*2500;x=(fr()<0.5?-1:1)*(1560+fr()*120);}if(z>W.river[1]-10&&z<W.river[3]+10)continue;W.furn.push({k:"tree",x,z,yaw:fr()*6.28,d:"ringroad",s:1.2+fr()*0.8,far:1});}
  // traffic-light heads (job 1220-1355): one per approach, far side of the junction (visible while waiting at the line), pole on the far-right sidewalk
  // corner, mast arm over the approach's lanes. Built after the furniture so its random stream is untouched. Colliders like the street lamps.
  W.sigHeads=[];W.sigSkipped=0;W.signals.forEach(N=>{N.edges.forEach(ei=>{const E=W.edges[ei],d=dirAt(E,N.i),r=[d[1],-d[0]];
    let O=E;for(const oj of N.edges){const q=dirAt(W.edges[oj],N.i);if(d[0]*q[0]+d[1]*q[1]<-0.9){O=W.edges[oj];break;}}
    const back=sb[N.i+":"+O.i]+0.5,px=N.x-d[0]*back+r[0]*(O.hw+0.9),pz=N.z-d[1]*back+r[1]*(O.hw+0.9),arm=E.cls==="art"?3.7:1.85;
    if(inWaterXZ(W,px,pz)||blockedAt(W,px,pz,0.3)){W.sigSkipped++;return;}
    const se=sb[N.i+":"+E.i]+0.3;
    W.sigHeads.push({node:N.i,e:E.i,ns:Math.abs(d[1])>Math.abs(d[0]),px,pz,hx:N.x-d[0]*back+r[0]*arm,hz:N.z-d[1]*back+r[1]*arm,fx:d[0],fz:d[1],rx:r[0],rz:r[1],
      stop:{x:N.x+d[0]*se,z:N.z+d[1]*se,hw:E.hw,med:E.med}});addCirc(px,pz,0.22,"pole");});});
  if(opt.life!==false)lifeWorld(W,opt);
  W.sideH=new Hash(64);W.side.forEach(S=>{S.path.pts.forEach(p=>W.sideH.add(S,p[0],p[1],p[0],p[1]));});
  W.rpois=M.pois;
  return W;}
function lakeD(W,x,z){const L=W.lake;return(Math.hypot((x-L.x)/L.rx,(z-L.z)/L.rz)-1)*Math.min(L.rx,L.rz);}
function inWaterXZ(W,x,z){const R=W.river;if(z>R[1]&&z<R[3])return true;return lakeD(W,x,z)<0;}
function blockedAt(W,x,z,r){const a=W.sh.query(x-r-1,z-r-1,x+r+1,z+r+1,[],++QS);for(const o of a){if(penCircle(o,x,z,r))return true;}return false;}

/* ---------- heights + surfaces ---------- */
/* stunt ramps (job 1223-1201): W.ramps is only filled by rw_quest_sim.js. {x,z = middle of the low end, yaw = way up, len, w, h}. Local: l along, s across */
function rampAt(W,x,z){for(const R of W.ramps){const dx=x-R.x,dz=z-R.z;if(dx>14||dx<-14||dz>14||dz<-14)continue;const l=dx*R.sx+dz*R.cz;if(l<=0||l>R.len)continue;if(Math.abs(dx*R.cz-dz*R.sx)<=R.w/2)return R.h*l/R.len;}return 0;}
function heightAt(W,x,z){if(W.ramps){const h=rampAt(W,x,z);if(h)return h;}const B=W.kb;if(Math.abs(x)<=B.hw+0.6&&z>B.z0&&z<B.z1)return B.h*Math.sin(Math.PI*(z-B.z0)/(B.z1-B.z0));return 0;}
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
function circlesOf(car,spec){const f=[Math.sin(car.yaw),Math.cos(car.yaw)],r=spec.w/2,o=Math.max(0,spec.len/2-r),D=car.dmg,a=o-(D?D.crF:0),b=o-(D?D.crB:0);return[[car.x+f[0]*a,car.z+f[1]*a,r],[car.x,car.z,r],[car.x-f[0]*b,car.z-f[1]*b,r]];}
function pushOut(W,x,z,r,acc,car){const a=W.sh.query(x-r-0.5,z-r-0.5,x+r+0.5,z+r+0.5,[],++QS);let px=0,pz=0,hit=null;
  for(let it=0;it<3;it++){let any=false;for(const o of a){if(o.soft&&(car||o.soft.kd)||o.rp&&(car?car.ramp:W.rampCar)===o.rp)continue;const p=penCircle(o,x+px,z+pz,r);if(p){px+=p.nx*p.d;pz+=p.nz*p.d;any=true;hit=p;if(acc)acc.push(o);}}if(!any)break;}return{px,pz,hit};}
function wallPush(W,x,z,r){const w=W.wall;let px=0,pz=0;if(x-r<w[0])px=w[0]-(x-r);if(x+r>w[2])px=w[2]-(x+r);if(z-r<w[1])pz=w[1]-(z-r);if(z+r>w[3])pz=w[3]-(z+r);return{px,pz};}
/* ---------- damage (job 1223-0935): how hard the car went INTO the thing (mph along the surface normal) decides the mark ---------- */
const CRASH={light:4,med:18,hard:55};   // scuff | dent, cracked lamp or glass, loose bumper | crumpled panel, smoke
function crashLevel(m){return m<CRASH.light?0:m<CRASH.med?1:m<CRASH.hard?2:3;}
function newDamage(){return{f:0,b:0,l:0,r:0,hits:[],n:0,ver:0,pull:0,crF:0,crB:0};}
function dmgLevel(D){if(!D)return 0;const m=Math.max(D.f,D.b,D.l,D.r);return m<=0?0:m<0.3?1:m<0.75?2:3;}
function dmgHeavy(D){return D?clamp((D.f+D.b+D.l+D.r-0.6)/1.2,0,1):0;}   // 0..1: how much slower the car gets
/* px,pz = world contact point, nx,nz = world push direction (away from the thing) */
function addDamage(car,px,pz,nx,nz,imp,kind){const lv=crashLevel(imp);if(!lv)return 0;const D=car.dmg||(car.dmg=newDamage()),s=Math.sin(car.yaw),c=Math.cos(car.yaw),dx=px-car.x,dz=pz-car.z;
  const x=dx*c-dz*s,z=dx*s+dz*c,lx=nx*c-nz*s,lz=nx*s+nz*c,side=Math.abs(lz)>=Math.abs(lx)?(lz<0?"f":"b"):(lx<0?"l":"r");
  const sev=lv===1?0.10+0.10*(imp-CRASH.light)/(CRASH.med-CRASH.light):lv===2?0.36+0.26*(imp-CRASH.med)/(CRASH.hard-CRASH.med):0.80+0.20*Math.min(1,(imp-CRASH.hard)/70);
  D[side]=Math.min(1,D[side]+sev);let near=null,nd=1e9;for(const h of D.hits){const d=Math.hypot(h.x-x,h.z-z);if(d<nd){nd=d;near=h;}}
  if(near&&(nd<0.5||D.hits.length>=6)){near.s=Math.min(1,near.s+sev);near.nx=lx;near.nz=lz;if(kind==="tree"||kind==="pole")near.k=kind;}else D.hits.push({x,z,nx:lx,nz:lz,s:sev,k:kind||"wall"});
  if(D[side]>0.5&&Math.abs(x)>0.12)D.pull=Math.sign(x);else if(!D.pull)D.pull=x<0?-1:1;
  D.crF=Math.max(0,D.f-0.5)*0.6;D.crB=Math.max(0,D.b-0.5)*0.4;D.n++;D.ver++;car.lastCrash={lv,imp,side,t:car.simT||0};return lv;}
function repairCar(car){const v=car.dmg?car.dmg.ver:0;car.dmg=newDamage();car.dmg.ver=v+1;}
function emit(W,e){const a=W.ev||(W.ev=[]);if(a.length<40)a.push(e);if(W.qev&&W.qev.length<40)W.qev.push(e);}
/* the car's body vs the world. Going into something solid STOPS the car and it stays stopped until the driver backs out (car.pin, for the hint).
   A shallow touch (under 30 degrees) scrapes along: small speed loss, heading eased toward the wall. The car can always still drive. */
const HEAD_ON=0.5;
function collide(W,car,spec,dt){const cs=circlesOf(car,spec),f=[Math.sin(car.yaw),Math.cos(car.yaw)],dir=car.v>=0?1:-1;let tx=0,tz=0,B=null;
  for(const c of cs){const hitL=[];const p=pushOut(W,c[0]+tx,c[1]+tz,c[2],hitL,car);if(hitL.length){const o=hitL[0];car.hitObj=o.tag+"@"+(o.t?o.x.toFixed(0)+","+o.z.toFixed(0):o.cx.toFixed(0)+","+o.cz.toFixed(0));}const w=wallPush(W,c[0]+tx+p.px,c[1]+tz+p.pz,c[2]);const dx=p.px+w.px,dz=p.pz+w.pz;
    if(dx||dz){tx+=dx;tz+=dz;const L=Math.hypot(dx,dz),n=[dx/L,dz/L],into=-(f[0]*n[0]+f[1]*n[1])*dir;if(!B||into>B.into)B={n,into,o:hitL[0]||null,px:c[0]+tx-n[0]*c[2],pz:c[1]+tz-n[1]*c[2]};}}
  car.hitCool=Math.max(0,(car.hitCool||0)-dt);
  if(car.pin&&Math.hypot(car.x-car.pin.x,car.z-car.pin.z)>0.9)car.pin=null;
  if(!B)return 0;
  car.x+=tx;car.z+=tz;const nn=B.n;
  const vx=f[0]*car.v,vz=f[1]*car.v,vn=vx*nn[0]+vz*nn[1];
  if(vn>=0)return 0;   // already moving away
  const sp=Math.abs(car.v),imp=-vn*MPH,tag=B.o?B.o.tag:"wall";
  if(-vn/sp>HEAD_ON){   // head-on: a dead stop, no bounce, no sliding round
    const fresh=!car.pin||car.pin.dir!==dir;
    if(imp>=CRASH.light){const c0=car.dmg?car.dmg.crF:0,b0=car.dmg?car.dmg.crB:0,lv=addDamage(car,B.px,B.pz,nn[0],nn[1],imp,tag);car.x+=f[0]*(car.dmg.crF-c0-(car.dmg.crB-b0));car.z+=f[1]*(car.dmg.crF-c0-(car.dmg.crB-b0));
      emit(W,{k:"crash",lv,imp,tag,x:B.px,z:B.pz,nx:nn[0],nz:nn[1]});if(B.o&&B.o.pk){B.o.pk.dv=Math.min(0.99,(B.o.pk.dv||0)+0.25*lv);B.o.pk.dz=sideOf(B.o.pk,B.px,B.pz);}}
    car.v=0;car.yawRate=0;car.hitWhat="static";
    if(fresh){car.pin={x:car.x,z:car.z,dir,tag,t:0};car.bumps=(car.bumps||0)+1;car.lastHit={sp,keep:0,t:W.t,stop:true};}else{car.pin.x=car.x;car.pin.z=car.z;}
    return fresh?sp:0;}
  let ev=0;const tgx=vx-vn*nn[0],tgz=vz-vn*nn[1],tl=Math.hypot(tgx,tgz);
  if(car.hitCool<=0){car.hitWhat="static";const keep=Math.max(0.65,Math.min(1,tl/Math.max(1e-6,sp)*0.9));car.v*=keep;car.hitCool=0.25;car.bumps=(car.bumps||0)+1;car.lastHit={sp:sp,keep,t:W.t};ev=sp;
    if(imp>=CRASH.light){const lv=addDamage(car,B.px,B.pz,nn[0],nn[1],imp,tag);emit(W,{k:"scrape",lv,imp,tag,x:B.px,z:B.pz,nx:nn[0],nz:nn[1]});if(B.o&&B.o.pk){B.o.pk.dv=Math.min(0.99,(B.o.pk.dv||0)+0.2*lv);B.o.pk.dz=sideOf(B.o.pk,B.px,B.pz);}}}
  // turn toward the tangent so the car slides along instead of re-hitting (reverse: keep heading)
  if(car.v>0.5&&tl>0.3){const da=angWrap(Math.atan2(tgx,tgz)-car.yaw);car.yaw+=da*0.5;car.yawRate=0;}
  return ev;}
/* which side of a traffic / parked car was touched: 1 front, 2 back, 3 left, 4 right */
function sideOf(c,x,z){const s=Math.sin(c.yaw),o=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z,lf=(dx*s+dz*o)/((c.len||4.6)/2),ll=(dx*o-dz*s)/((c.w||1.8)/2);return Math.abs(lf)>=Math.abs(ll)?(lf>0?1:2):(ll>0?3:4);}
/* small things (bins, cones, small signs, meters...) fall over instead of stopping the car */
function addSoft(W,f,r){f.kr=r;W.softs.push(f);W.fh.add(f,f.x-r,f.z-r,f.x+r,f.z+r);return f;}
function knock(W,car,spec){if(!W.fh||Math.abs(car.v)<0.6)return 0;const R=spec.len/2+1;let n=0;for(const f of W.fh.query(car.x-R,car.z-R,car.x+R,car.z+R,[],++QS)){if(f.kd)continue;if(boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,f.x,f.z)>=f.kr)continue;
    const s=Math.sin(car.yaw),c=Math.cos(car.yaw),dx=f.x-car.x,dz=f.z-car.z,ll=dx*c-dz*s,v=car.v,sp=Math.min(13,Math.abs(v)*0.62+1.2)*Math.sign(v),out=clamp(ll/(spec.w/2),-1,1)*Math.min(5,1+Math.abs(v)*0.22);
    f.kd={x:f.x,z:f.z,y:0,vx:s*sp+c*out,vz:c*sp-s*out,vy:Math.min(4.2,0.8+Math.abs(v)*0.13),a:0,va:4+Math.abs(v)*0.12,dir:0,t:0,on:true};f.kd.dir=Math.atan2(f.kd.vx,f.kd.vz);W.knocked.push(f);W.knockV=(W.knockV||0)+1;n++;car.v*=0.97;emit(W,{k:"knock",kind:f.k,x:f.x,z:f.z,v:Math.abs(v)});
    if(W.knocked.length>60){const o=W.knocked.shift();o.kd=null;}}
  return n;}
function knockStep(W,dt,px,pz){if(!W.knocked)return;for(let i=W.knocked.length-1;i>=0;i--){const f=W.knocked[i],k=f.kd;k.t+=dt;if(k.on){k.x+=k.vx*dt;k.z+=k.vz*dt;k.y+=k.vy*dt;k.vy-=GRAV*dt;const o=pushOut(W,k.x,k.z,0.2);k.x+=o.px;k.z+=o.pz;if(o.px||o.pz){k.vx*=0.3;k.vz*=0.3;}
      k.a=Math.min(Math.PI/2,k.a+k.va*dt);if(k.y<=0){k.y=0;if(k.vy<-1.2)k.vy*=-0.3;else k.vy=0;const g=Math.max(0,1-dt*3.2);k.vx*=g;k.vz*=g;}
      if(k.a>=Math.PI/2&&k.y===0&&Math.hypot(k.vx,k.vz)<0.12){k.on=false;W.knockV++;}}
    else if(k.t>40&&Math.hypot(k.x-px,k.z-pz)>90&&Math.hypot(f.x-px,f.z-pz)>90){f.kd=null;W.knocked.splice(i,1);W.knockV++;}}}   // tidied up while nobody is looking

/* ---------- the driving model (arcade bicycle, fixed 120 Hz sub-steps) ---------- */
function steerLock(m){return m<20?1:Math.max(0.12,1-0.88*Math.pow((m-20)/180,0.7));}
function gripG(m){return m<25?1.45:m>70?1.05:1.45-0.4*(m-25)/45;}
function newCar(id,x,z,yaw){return{id,x,z,yaw,v:0,steer:0,yawRate:0,rev:false,revT:0,gear:1,rf:0,y:0,pitch:0,stuckT:0,stuck:false,hitCool:0,bumps:0,surf:"road",latA:0,brakeOn:false,dist:0,maxMph:0,dmg:newDamage(),fuel:1,pin:null,trapT:0,dirt:0};}
/* a ramp is a solid block from behind and from the sides; a car that comes in at the low end may drive up it */
const AIR={vy:5.6,v:ms(85)};   // jumps stay small: about 1.3 s and 50 m at most, whatever the speed
function rampUse(W,car,spec){const f=[Math.sin(car.yaw),Math.cos(car.yaw)];let R=car.ramp;if(R){const dx=car.x-R.x,dz=car.z-R.z,l=dx*R.sx+dz*R.cz,q=Math.abs(dx*R.cz-dz*R.sx),m=spec.len/2+0.3;if(l<-13||l>R.len+m||q>R.w/2+m)car.ramp=null;}
  if(!car.ramp)for(R of W.ramps){const dx=car.x-R.x,dz=car.z-R.z,l=dx*R.sx+dz*R.cz;if(l>-12&&l<0&&Math.abs(dx*R.cz-dz*R.sx)<R.w/2-0.4&&f[0]*R.sx+f[1]*R.cz>0.8){car.ramp=R;break;}}
  W.rampCar=car.ramp;}
/* after the ground step: leave the lip, fly a small arc, land softly. Never any damage from a landing */
function airStep(W,car,yf,yr,dt,ev){const g=(yf+yr)/2,A=car.air;
  if(!A){if(car.gy!=null&&car.gy-g>0.25&&car.v>8&&car.ramp){const R=car.ramp;if(car.v>AIR.v)car.v=AIR.v;car.air={vy:Math.min(AIR.vy,car.v*R.h/R.len),y:car.gy,t:0,x:car.x,z:car.z,v:car.v,p:Math.atan2(R.h,R.len),id:R.id};car.jumps=(car.jumps||0)+1;emit(W,{k:"air",id:R.id});car.y=car.air.y;car.pitch=car.air.p;car.gy=null;return;}car.gy=g;return;}
  A.t+=dt;A.vy-=GRAV*dt;A.y+=A.vy*dt;if(!ev&&!car.pin)car.v=A.v;else A.v=car.v;car.yawRate=0;
  if(A.y<=g&&A.vy<0){const d=Math.hypot(car.x-A.x,car.z-A.z);car.air=null;car.gy=g;emit(W,{k:"land",t:A.t,dist:d,id:A.id});return;}
  car.y=A.y;car.pitch=A.p*clamp(A.vy/Math.max(1,AIR.vy),-0.6,1);}
const NOPED={steer:0,gas:0,brake:0,easy:1};
/* ---------- steering feel (job 1224-0840). Used only when the player's controls send inp.feel; without them the car drives as before ----------
   steer -1..1 is how far the wheel is turned. feelCurve = share of the possible turn: soft near the middle, softer still at speed, all of it at full wheel. */
const FEEL=[{L:0.34,Lv:0.17,p:2.3,pv:0.6,on:3.2,onv:1.5},{L:0.5,Lv:0.15,p:2,pv:0.3,on:3.4,onv:1.0},null];   // 0 calm, 1 normal, 2 quick (= the curve before the wheel)
function feelCurve(k,m,f){const F=FEEL[f],h=clamp((m-20)/40,0,1);if(!F)return Math.pow(k,1.3-0.15*clamp((m-20)/30,0,1));const L=F.L-F.Lv*h;return L*k+(1-L)*Math.pow(k,F.p+F.pv*h);}
function feelInv(y,m,f){let a=0,b=1;for(let i=0;i<22;i++){const c=(a+b)/2;if(feelCurve(c,m,f)<y)a=c;else b=c;}return(a+b)/2;}
function feelRate(m,f){const F=FEEL[f];return F?F.on-F.onv*clamp((m-15)/45,0,1):2.6+0.5*clamp((m-15)/25,0,1)-0.5*clamp((m-40)/60,0,1);}
/* lane help: the straight lane the car is in (looked up 10 times a second), or null in bends, on side ways, slow or in reverse */
function laneHelp(W,car){const v=car.v;if(v*MPH<14)return null;const q=nearestLanePoint(W,car.x,car.z),o=car.help;
  if(!q||q.d>2.6){if(!o)return null;o.left-=v*0.1;return o.left>0?o:null;}   // over a junction: keep the line for a few metres
  const P=q.L.path,b=pathAt(P,Math.min(P.len,q.s+Math.max(12,v*1.3))),a=pathAt(P,Math.max(0,q.s-4));if(a.dx*b.dx+a.dz*b.dz<0.9988)return null;
  const f=Math.cos(q.yaw-car.yaw)<0?-1:1,dx=Math.sin(q.yaw)*f,dz=Math.cos(q.yaw)*f;return{x:q.x,z:q.z,dx,dz,yaw:Math.atan2(dx,dz),left:34};}
function helpYaw(car,st){const h=car.help,k=1-Math.abs(st)/0.16;if(!h||k<=0||Math.abs(car.steer)>0.22)return 0;const e=angWrap(h.yaw-car.yaw);if(Math.abs(e)>0.24)return 0;
  const lat=(car.x-h.x)*h.dz-(car.z-h.z)*h.dx;return k*clamp((e-clamp(lat*0.03,-0.04,0.04))*1.6,-0.11,0.11);}   // + yaw is toward +lat, so a car that sits to that side is eased back
/* ---------- DRIVE / STOP / REVERSE: three buttons that work while they are held (job 1224-0949). inp = {hold:1, gas, brake, rev, real, aid} ----------
   No modes. STOP wins. A button against the way the car rolls brakes softly to a halt first, stands for a moment, then goes. Nothing held = rolls to a stop, stays.
   inp.real = town speed: the car settles a little around the road's posted limit and builds up like a normal car. Without it: the racing speeds (250 mph) as before. */
const CRUISE={street:33,art:47,hwy:70,off:28,ramp:46},TOWN={a:3.5,ease:2.2,brake:8,roll:1.9,back:12};
const GEARS=[0,42,76,110,145,180,215,248,999],GEARS_TOWN=[0,11,20,30,41,54,68,82,999];
/* the speed that counts here. Crossing another road, or a moment on the kerb, changes nothing; a slower road eases the speed down (vc) */
function cruiseStep(W,car,dt){car.cT=(car.cT||0)-dt;if(car.cT<=0||!car.ck){car.cT=0.1;let k=null;const n=nearestEdge(W,car.x,car.z),fx=Math.sin(car.yaw),fz=Math.cos(car.yaw);
    if(n.E&&n.d<=n.E.hw+0.5){let b=null;const P=n.E.pts;for(let i=0;i<P.length-1;i++){const r=dSeg(car.x,car.z,P[i][0],P[i][1],P[i+1][0],P[i+1][1]);if(!b||r.d<b.d)b={d:r.d,i};}const x=P[b.i+1][0]-P[b.i][0],z=P[b.i+1][1]-P[b.i][1];k=Math.abs((x*fx+z*fz)/(Math.hypot(x,z)||1))<0.75?car.ck||n.E.cls:n.E.cls;}
    else k="off";
    if(W.ramps)for(const R of W.ramps){const dx=car.x-R.x,dz=car.z-R.z,l=dx*R.sx+dz*R.cz;if(l>-62&&l<R.len+2&&Math.abs(dx*R.cz-dz*R.sx)<R.w/2+1.5&&fx*R.sx+fz*R.cz>0.8)k="ramp";}
    if(!car.ck||k===car.ck){car.ck=k;car.cn=0;}else if((car.cn=(car.cn||0)+1)>=(k==="off"?6:k==="ramp"?1:4)){car.ck=k;car.cn=0;}}
  const t=ms(CRUISE[car.ck]);car.vc=car.vc==null||car.vc<=t?t:Math.max(t,Math.min(car.vc,Math.max(t,Math.abs(car.v)))-TOWN.ease*dt);return car.vc;}
function limTol(car,cls){return cls==="hwy"?15:cls==="art"&&car.real?15:9;}   // how far over the sign before anybody says so
function holdStep(W,car,inp,dt,E){const sp=Math.abs(car.v),real=!!inp.real,go=E.brk>0.05?0:E.gas>0.05?1:E.rev>0.05?-1:0,back=go*car.v<0;car.revT=0;
  if(back)car.gw=0.2;else if(car.gw>0)car.gw-=dt;const wait=go&&(back||(car.gw||0)>0),stop=E.brk>0.05;
  const want=stop?(real?TOWN.brake:10.8)*E.brk*(E.g<1?0.8:1):wait?5.5+0.07*sp:!go?(real?TOWN.roll:0.7+0.00025*sp*sp):0,rate=stop?28:wait?17:5;
  car.bk=want>0?Math.min(want,(car.bk||0)+rate*dt):0;car.pw=go&&!wait?Math.min(1,(car.pw||0)+dt*(real?2.6:60)):0;if(stop||wait)car.brakeOn=true;
  let aid=car.v>=0&&!stop&&go>=0?car.aidA==null?99:car.aidA:99;car.aidNow=0;
  if(want>0){let d=car.bk*(stop||wait?E.slip*Math.min(1,0.3+sp*0.45):Math.min(1,0.45+sp*0.4));if(E.g<1&&!go)d+=1.5+0.004*sp*sp;if(-aid>d){d=-aid;car.brakeOn=true;car.aidNow=1;}car.v-=Math.sign(car.v)*Math.min(sp,d*dt);}
  else if(go<0){car.v=Math.max(-ms(real?TOWN.back:15),car.v-3.0*E.rev*car.pw*dt);}
  else{let a;if(real){const vt=Math.min(car.vc,E.vt/1.02)*E.hurt;if(car.v>vt*1.01)a=-Math.min(TOWN.ease,0.4+(car.v-vt)*1.2);else a=E.aT*(car.ck==="ramp"?1.5:1)*car.pw*(E.gas-Math.pow(Math.max(0,car.v)/vt,5));}
    else a=E.a0*E.gas*(1-Math.pow(Math.max(0,car.v)/E.vt,6));
    if(E.g<1)a-=1.5+0.004*car.v*car.v;if(aid<a){if(aid<a-0.6)car.aidNow=1;a=aid;if(a<-1||car.v<0.3)car.brakeOn=true;}car.v=Math.max(0,car.v+a*dt);}
  if(car.v>E.top)car.v=E.soft?Math.max(E.top,car.v-7*dt):E.top;car.rev=car.v<-0.01||(go<0&&!wait&&car.v<=0.05);}
/* ---------- brake help (job 1224-0949): how fast may the car speed up, or how hard must it slow, so that it does not run into the car ahead? (car.aidA, m/s^2) ----------
   Looks along the line the wheel is steering, so turning out to pass frees the car at once. Cars in the other lanes and parked cars are not looked at.
   Never touches the steering, never works in reverse, and a car that has been held still may always creep round. */
const AID={T:0.9,s0:2.1,a:3.5,b:3.4,max:9,creep:1.5};
function aidStep(W,car,spec,inp,TR,dt){const v=car.v;let lim=99,who=null;if(!TR||v<-0.05||car.air||inp.rev>0.05&&!(inp.gas>0.05)&&v<0.3){car.aidA=99;car.aidHold=0;car.aidWho=null;return;}
  const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw),st=clamp(inp.steer||0,-1,1),m=v*MPH,R=Math.min(330,v*v/9+v*1.3+11),near=[];
  for(const c of TR.cars){const dx=c.x-car.x,dz=c.z-car.z,al=dx*fx+dz*fz;if(al<-1||al>R+c.len||Math.abs(dx*fz-dz*fx)>R*0.6+9)continue;near.push(c);}
  if(near.length){
    // the line ahead: a quarter second as the car turns now, then as the wheel asks
    const u=Math.max(3,v),mu=u*MPH,lock=0.6*steerLock(mu),full=Math.min(u*Math.tan(lock)/spec.wb,gripG(mu)*GRAV/u*(0.92-0.22*clamp((mu-25)/75,0,1)),1.2),k1=-0+Math.sign(st)*feelCurve(Math.abs(st),mu,inp.feel==null?2:inp.feel)*full/u,k0=v>2?car.yawRate/v:k1,step=Math.max(1,v/14),pts=[];
    let x=car.x,z=car.z,y=car.yaw;for(let s=0;s<=R;s+=step){pts.push([x,z,s]);const k=s<v*0.25?k0:k1;if(Math.abs(y-car.yaw)<1.7)y+=k*step;x+=Math.sin(y)*step;z+=Math.cos(y)*step;}
    if((car.laneT=(car.laneT||0)-dt)<=0){car.laneT=0.1;const q=nearestLanePoint(W,car.x,car.z);car.lane=q&&q.d<1.5&&Math.cos(q.yaw-car.yaw)>0.94?q:null;}
    const L=car.lane&&Math.abs(st)<0.3?car.lane:null,hw=spec.w/2,nose=spec.len/2-hw,face=Math.abs(k1)>0.025?v*0.55+3:v*1.1+6;   // in a corner the line sweeps over cars that wait in the new street: only a really near one counts
    for(const c of near){const cs=Math.cos(c.yaw-car.yaw),still=c.v<0.5,on=c.piece&&c.piece.kind===0?c.piece:null;let gap=null,vl=0;
      if(L&&on&&on.e===L.L.e&&on!==L.L)continue;                                            // in the lane beside, or coming the other way
      if(L&&on===L.L){gap=c.s-(L.s+(car.x-L.x)*Math.sin(L.yaw)+(car.z-L.z)*Math.cos(L.yaw))-c.len/2-spec.len/2;if(gap<-1)gap=null;vl=c.v;}   // same lane, also round a bend
      else if(cs>0.5||still){const r=hw+(cs<-0.3?-0.3:0.08);for(const p of pts){if(cs<-0.3&&Math.abs(k1)>0.025&&p[2]>face+nose)break;if(boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p[0],p[1])<r){gap=p[2]-nose;break;}}vl=Math.max(0,c.v*cs);}
      else if(cs<-0.3){if(L)continue;for(const p of pts){if(p[2]>face)break;if(boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p[0],p[1])<hw-0.35){gap=p[2]-nose;break;}}vl=0;}   // face to face, only when really in its way
      else if(v>1.5){const cx=Math.sin(c.yaw)*c.v,cz=Math.cos(c.yaw)*c.v;for(const p of pts){const t=p[2]/v;if(t>2.6)break;if(boxDist(c.x+cx*t,c.z+cz*t,c.yaw,c.len/2+0.4,c.w/2+0.3,p[0]+fx*nose*0.6,p[1]+fz*nose*0.6)<hw){gap=p[2]-nose-0.8;break;}}vl=0;}   // crossing: where both will be
      if(gap==null)continue;const dv=v-vl,g=Math.max(0.15,gap),need=dv>0?dv*dv/(2*Math.max(0.3,g-1.3)):0;let a;
      if(still||cs>0.5){const ss=AID.s0+Math.max(0,v*AID.T+v*dv/(2*Math.sqrt(AID.a*AID.b)));a=AID.a*(1-Math.pow(ss/g,2));if(v<0.3&&g<AID.s0+0.6)a=-1;}else a=need>1.8?-need*1.1:99;
      if(need>2.6)a=Math.min(a,-need*1.12);a=Math.max(-AID.max,a);if(a<lim){lim=a;who=c;}}}
  // held still: turning the wheel, or a car that is not just waiting in a queue, lets the car creep on
  if(who&&lim<0.2&&v<0.4&&inp.gas>0.05)car.aidHold=(car.aidHold||0)+dt;else if(!who||v>AID.creep+0.6)car.aidHold=0;
  if(who&&(car.aidHold||0)>0.25&&v<AID.creep){const q=who.piece&&(who.plan&&who.plan[0]&&!who.res&&who.piece.kind===0&&who.piece.path.len-who.s<16||who.piece.cars.some(o=>o!==who&&o.s>who.s&&o.s-who.s<14&&o.v<1));if(Math.abs(st)>0.3||car.aidHold>(q?20:3.5))lim=Math.max(lim,(AID.creep-v)*1.6);}
  const cur=car.aidA==null||car.aidA>6?Math.min(6,lim<99?AID.a:99):car.aidA;car.aidA=lim>=99&&cur>=6?99:clamp(Math.min(6,lim),cur-32*dt,cur+(who?14:45)*dt);car.aidWho=who;}
function carStep(W,car,inp,dt){const spec=RW_CARS[car.id]||RW_CARS.suv,H=1/120;let ev=0;car.acc=(car.acc||0)+dt;if(W.ramps){rampUse(W,car,spec);if(car.air)inp=NOPED;}car.real=!!inp.real;if(inp.hold){if(inp.real)cruiseStep(W,car,dt);aidStep(W,car,spec,inp,inp.aid,dt);}else car.aidNow=0;
  if(inp.help){car.helpT=(car.helpT||0)-dt;if(car.helpT<=0){car.helpT=0.1;car.help=car.air?null:laneHelp(W,car);}}else car.help=null;
  while(car.acc>=H){car.acc-=H;ev=Math.max(ev,carSub(W,car,spec,inp,H));}
  // height + pitch from the front/rear axle
  const f=[Math.sin(car.yaw),Math.cos(car.yaw)],h2=spec.wb/2,yf=heightAt(W,car.x+f[0]*h2,car.z+f[1]*h2),yr=heightAt(W,car.x-f[0]*h2,car.z-f[1]*h2);car.y=(yf+yr)/2;car.pitch=Math.atan2(yf-yr,spec.wb);if(W.ramps)airStep(W,car,yf,yr,dt,ev);
  return ev;}
function carSub(W,car,spec,inp,dt){W.t+=0;const m=Math.abs(car.v)*MPH,surf=surfaceAt(W,car.x,car.z),g=surf==="grass"?0.7:1;car.surf=surf;
  const FL=inp.feel,gas=clamp(inp.gas||0,0,1),rvs=inp.hold?clamp(inp.rev||0,0,1):0,brk=clamp(inp.brake||0,0,1),st=clamp(inp.steer||0,-1,1);
  if(inp.easy){const back=st===0||st*car.steer<0,r=back?5.5:FL!=null?feelRate(m,FL):2.6+0.5*clamp((m-15)/25,0,1)-0.5*clamp((m-40)/60,0,1);car.steer+=clamp(st-car.steer,-r*dt,r*dt);}   // player: the wheel winds on (slower at speed) and springs back fast; a tap is a nudge
  else car.steer+=(st-car.steer)*Math.min(1,dt*(Math.abs(st)>Math.abs(car.steer)?5:8));
  const hv=dmgHeavy(car.dmg),wet=W.wet||0,dry=car.fuel!=null&&car.fuel<=0;let top=spec.top/MPH*(1-0.20*hv);if(dry)top=Math.min(top,ms(25));const vt=top*1.02,slip=1-0.30*wet,a0=spec.a0*(1-0.22*hv);let a=0;car.brakeOn=false;car.simT=(car.simT||0)+dt;
  if(car.fuel!=null)car.fuel=Math.max(0,car.fuel-dt*(Math.abs(car.v)>0.3?0.00022:0.00004)-dt*gas*(inp.hold&&inp.real?0.0005:0.0010));   // about 13 minutes flat out, twice that at town speed (a tank should last about as many miles); empty = slow (25 mph), never stopped
  if(hv>0.25&&car.v>4)car.steer=clamp(car.steer+car.dmg.pull*(hv-0.15)*0.045*Math.min(1,dt*8),-1,1);   // a bent car pulls a little to one side
  if(inp.hold)holdStep(W,car,inp,dt,{gas,brk,rev:rvs,g,slip,a0,vt,top,soft:dry||hv,hurt:1-0.20*hv,aT:TOWN.a*(0.75+0.25*spec.a0/7.2)*(1-0.22*hv)});
  else if(car.rev){   // reverse gear: BRAKE drives backwards (max 15 mph), GAS brakes back to a stop and drops into drive
    if(gas>0.05){a=car.v<0?10.8*gas:0;car.brakeOn=true;if(car.v>=-0.2){car.rev=false;car.v=Math.max(car.v,0);}}
    else if(brk>0.05){a=-3.0*brk;if(car.v<-ms(15))a=0;}else a=car.v<0?1.2:0;
    car.v+=a*dt;if(car.v<-ms(15))car.v=-ms(15);if(!car.rev&&car.v<0)car.v=0;}
  else{
    if(brk>0.05&&car.v>0.05){a=-10.8*brk*(g<1?0.8:1)*slip;car.brakeOn=true;}
    else if(gas>0.05){a=a0*gas*(1-Math.pow(Math.max(0,car.v)/vt,6));}
    else a=-(0.7+0.00025*car.v*car.v);
    if(g<1)a-=1.5+0.004*car.v*car.v;
    car.v+=a*dt;if(car.v<0)car.v=0;if(car.v>top)car.v=dry||hv?Math.max(top,car.v-7*dt):top;
    if(brk>0.05&&car.v<0.3&&gas<0.05){car.revT+=dt;car.brakeOn=true;if(car.revT>=0.3){car.rev=true;car.revT=0;}}else car.revT=0;}
  // steering: lock falls with speed; lateral accel capped by grip (understeer push, never a spin)
  const lock=0.6*steerLock(m),want=car.v*Math.tan(car.steer*lock)/spec.wb,amax=gripG(m)*GRAV*g*spec.grip*(1-0.18*wet),cap=Math.abs(car.v)>0.5?amax/Math.abs(car.v):99;
  let yr=clamp(want,-cap,cap);
  if(inp.easy){const full=Math.min(Math.abs(car.v)*Math.tan(lock)/spec.wb,cap*(0.92-0.22*clamp((m-25)/75,0,1)),1.2);yr=Math.sign(car.steer*car.v)*(FL!=null?feelCurve(Math.abs(car.steer),m,FL):Math.pow(Math.abs(car.steer),1.3-0.15*clamp((m-20)/30,0,1)))*full;if(inp.help)yr+=helpYaw(car,st);}   // half a turn of the wheel = a gentle bend, not all the grip at once
car.yawRate+=(yr-car.yawRate)*Math.min(1,dt*10);car.latA=Math.abs(car.yawRate*car.v);
  car.yaw=angWrap(car.yaw+car.yawRate*dt);
  const nx=car.x+Math.sin(car.yaw)*car.v*dt,nz=car.z+Math.cos(car.yaw)*car.v*dt;car.dist+=Math.hypot(nx-car.x,nz-car.z);car.x=nx;car.z=nz;
  const ev=collide(W,car,spec,dt);
  knock(W,car,spec);
  // last resort (put me back on the road): 8 s of trying either pedal without getting 1.5 m away
  if(car.stuckX==null||Math.hypot(car.x-car.stuckX,car.z-car.stuckZ)>1.5){car.stuckX=car.x;car.stuckZ=car.z;car.stuckT=0;}
  if((inp.hold?brk<0.05&&(gas>0.5||rvs>0.5):gas>0.5||brk>0.5)&&Math.abs(car.v)<0.6&&!car.aidNow&&(car.pin||gas>0.5||rvs>0.5))car.stuckT+=dt;car.stuck=car.stuckT>8;if(car.pin)car.pin.t+=dt;
  const mm=Math.abs(car.v)*MPH;car.maxMph=Math.max(car.maxMph,mm);const GE=inp.real?GEARS_TOWN:GEARS;let gi=1;while(gi<GE.length-1&&mm>=GE[gi])gi++;car.gear=car.rev?0:gi;car.rf=Math.min(1,(mm-GE[gi-1])/Math.max(1,GE[gi]-GE[gi-1]));
  return ev;}

/* ---------- lane points / placement ---------- */
function nearestLanePoint(W,x,z,opt){opt=opt||{};for(let r=60;r<=2000;r*=2){const a=W.lh.query(x-r,z-r,x+r,z+r,[],++QS);let best=null,bd=1e9;for(const p of a){if(Math.abs(p.x-x)>r+50||Math.abs(p.z-z)>r+50)continue;/* two far-apart squares can share a drawer of the hash */if(opt.cls&&p.L.cls!==opt.cls)continue;if(opt.noHwy&&p.L.cls==="hwy")continue;if(opt.yaw!=null){const q=pathAt(p.L.path,p.s);if(Math.cos(Math.atan2(q.dx,q.dz)-opt.yaw)<0.5)continue;}const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}
  if(best){let bs=best.s,bdd=1e9;for(let s=Math.max(0,best.s-5);s<=Math.min(best.L.path.len,best.s+5);s+=0.25){const q=pathAt(best.L.path,s);const d=Math.hypot(q.x-x,q.z-z);if(d<bdd){bdd=d;bs=s;}}
    const q=pathAt(best.L.path,bs);return{x:q.x,z:q.z,yaw:Math.atan2(q.dx,q.dz),L:best.L,s:bs,d:bdd};}}return null;}

/* ---------- traffic ---------- */
const T_TYPES={sedan:{w:1.8,len:4.6,p:0.38},hatch:{w:1.75,len:4.0,p:0.24},taxi:{w:1.8,len:4.6,p:0.16},van:{w:1.95,len:5.0,p:0.14},bus:{w:2.5,len:10.5,p:0.08}};
function trafficInit(W,opt){opt=opt||{};W.pieces.forEach(P=>{P.cars.length=0;});W.nodes.forEach(N=>N.occ.clear());return{cars:[],n:opt.n==null?36:opt.n,parked:[],r:rng(opt.seed||1),id:1,t:0,hwyLanes:opt.hwyLanes||[1,2],horn:-9,horns:0,spawnLog:[],hits:0,walkerHits:0,minWalkerGap:1e9,minCarGap:1e9,density:1,frozen:0};}
function pickType(r){let u=r(),acc=0;for(const k in T_TYPES){acc+=T_TYPES[k].p;if(u<=acc)return k;}return"sedan";}
function vDesired(r,cls){return cls==="hwy"?ms(55+r()*10):ms(25+r()*10);}
function chooseConn(TR,W,L){const outs=L.outs.filter(c=>c.to.cls!=="hwy"||TR.hwyLanes.includes(c.to.i)||c.to.n===1);let pool=outs.length?outs:L.outs;if(!pool.length)return null;if(W.closed&&W.closed.length){const q=pool.filter(c=>!c.to.closed);if(q.length)pool=q;}
  const w=pool.map(c=>c.turn==="s"?(L.cls==="hwy"?12:3):1);let s=w.reduce((a,b)=>a+b,0),u=TR.r()*s;for(let i=0;i<pool.length;i++){u-=w[i];if(u<=0)return pool[i];}return pool[pool.length-1];}
function tPose(c){const P=c.piece.path,p=pathAt(P,c.s);c.yaw=Math.atan2(p.dx,p.dz);c.x=p.x-p.dz*(c.off||0);c.z=p.z+p.dx*(c.off||0);c.lx=p.x;c.lz=p.z;}
function tEnter(c,piece,s){if(c.piece){const a=c.piece.cars,i=a.indexOf(c);if(i>=0)a.splice(i,1);}c.piece=piece;c.s=s;piece.cars.push(c);}
function sigPhase(W,N){const ph=((W.t+N.sig.off)%24);return{ns:ph<8?"g":ph<10?"y":"r",ew:(ph>=12&&ph<20)?"g":(ph>=20&&ph<22)?"y":"r"};}   // lamps only: amber = last 2 s of sigGreen's go window
function sigGreen(W,N,conn){if(!N.sig)return true;const ph=((W.t+N.sig.off)%24);const L=conn.from,P=L.path.pts,a=P[P.length-2],b=P[P.length-1];const ns=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);
  return ns?ph<10:(ph>=12&&ph<22);}
// the signal the player is driving toward (HUD, job 1221-2159): approach side only, hidden once past the stop line
function signalAhead(W,x,z,yaw,v){const fx=Math.sin(yaw),fz=Math.cos(yaw),range=Math.max(110,Math.abs(v||0)*3);let best=null;
  for(const h of W.sigHeads){if(fx*-h.fx+fz*-h.fz<0.8)continue;const N=W.nodes[h.node],dx=x-N.x,dz=z-N.z,along=dx*h.fx+dz*h.fz,lat=dx*h.rx+dz*h.rz;
    const d=along-Math.hypot(h.stop.x-N.x,h.stop.z-N.z);if(d<-3||d>range||Math.abs(lat)>h.stop.hw+1.5||(best&&d>=best.dist))continue;
    const ph=sigPhase(W,N);best={state:h.ns?ph.ns:ph.ew,dist:d,node:h.node};}
  return best;}
function canReserve(W,c,conn){const N=W.nodes[conn.node];if(!sigGreen(W,N,conn))return false;
  // Ring Road junctions: side-road traffic waits while the player is coming fast along the ring (no surprise crossings at 250 mph)
  const pl=W._pl;if(pl&&conn.from.cls!=="hwy"&&N.hwy){const dx=N.x-pl.x,dz=N.z-pl.z,d=Math.hypot(dx,dz),sp=Math.abs(pl.v||0);if(sp>8&&d<Math.max(120,sp*7)&&(dx*Math.sin(pl.yaw)+dz*Math.cos(pl.yaw))>-20)return false;}for(const[id,o]of N.occ){if(id===c.id)continue;if(o!==conn&&conn.conf.has(o))return false;}
  const M=conn.to;for(const o of M.cars){if(o!==c&&o.s<o.len+3&&o.v<3)return false;}return true;}
function trafficSpawn(TR,W,pl,force){const r=TR.r,fast=pl&&Math.abs(pl.v)*MPH>120;
  for(let tries=0;tries<10;tries++){const ang=r()*TAU,rad=fast&&r()<0.6?450+r()*250:110+r()*220;let cx=pl.x+Math.sin(ang)*rad,cz=pl.z+Math.cos(ang)*rad;
    if(fast){const f=[Math.sin(pl.yaw),Math.cos(pl.yaw)];if(r()<0.6){cx=pl.x+f[0]*rad;cz=pl.z+f[1]*rad;}}
    const a=W.lh.query(cx-40,cz-40,cx+40,cz+40,[],++QS).filter(p=>p.L.kind===0&&(p.L.cls!=="hwy"||TR.hwyLanes.includes(p.L.i))&&!p.L.closed);if(!a.length)continue;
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
    const near=obs.filter(o=>Math.abs(o.x-c.x)<look+12&&Math.abs(o.z-c.z)<look+12&&!(c.hitN&&!o.walker&&(o.x-c.x)*Math.sin(c.yaw)+(o.z-c.z)*Math.cos(c.yaw)<c.len*0.35));   // after a bump, a car beside or behind no longer blocks the way on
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
    if(c.hitT>0){c.hitT-=dt;acc=Math.min(acc,-6.5);}c.haz=c.hitT>-1.5;if(c.hitT>-1.5&&!(c.hitT>0))c.hitT-=dt;   // bumped: brake, stop with the hazard lights on, look, then drive on
    if(pl&&c.v<0.3&&A.gap<4&&Math.abs(pl.v||0)<1&&Math.hypot(pl.x-c.x,pl.z-c.z)<c.len/2+7&&(pl.x-c.x)*Math.sin(c.yaw)+(pl.z-c.z)*Math.cos(c.yaw)>1){c.waitT=(c.waitT||0)+dt;if(c.waitT>3.5&&(c.hk||0)<2){c.hk=(c.hk||0)+1;c.waitT=-5;emit(W,{k:"honk",x:c.x,z:c.z});}}else if(c.waitT){c.waitT=0;c.hk=0;}
    // a rescue run (job 1223-1201): cars near it slow right down and move to the kerb. Nothing here runs without TR.yield
    let yo=0;if(TR.yield){const Y=TR.yield,dx=c.x-Y.x,dz=c.z-Y.z,d=Math.hypot(dx,dz);if(d<75&&dx*Math.sin(Y.yaw)+dz*Math.cos(Y.yaw)>-12){if(c.v>2.6)acc=Math.min(acc,-6);else acc=Math.min(acc,(2.4-c.v)*2);if(c.piece.kind===0)yo=(c.piece.i===c.piece.n-1?1.5:0.9);c.way=1;}else c.way=0;}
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
    c.offV+=((yo-c.off)*4-c.offV*3)*dt;c.off+=c.offV*dt;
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
/* the player's car vs traffic: the closing speed is lost, both cars show it, the other driver brakes, honks, waits a moment and drives on */
function carVsTraffic(W,car,TR,dt){const spec=RW_CARS[car.id]||RW_CARS.suv;let ev=0;
  for(const c of TR.cars){if(Math.abs(c.x-car.x)>14||Math.abs(c.z-car.z)>14)continue;
    for(const q of circlesOf(car,spec)){const d=boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,q[0],q[1]);if(d>=q[2])continue;
      // push the player out along the line between centres (box normal approx)
      const s=Math.sin(c.yaw),co=Math.cos(c.yaw),dx=q[0]-c.x,dz=q[1]-c.z,lf=dx*s+dz*co,ll=dx*co-dz*s;let nx,nz;
      if(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2){const sg=Math.sign(ll)||1;nx=co*sg;nz=-s*sg;}else{const sg=Math.sign(lf)||1;nx=s*sg;nz=co*sg;}
      const pen=q[2]-d+0.02,b=pushOut(W,car.x+nx*pen,car.z+nz*pen,0.2,null,car);if(!b.hit){car.x+=nx*pen;car.z+=nz*pen;}else c.v=0;
      const f=[Math.sin(car.yaw),Math.cos(car.yaw)],fn=f[0]*nx+f[1]*nz,vn=fn*car.v-(s*nx+co*nz)*c.v;
      if(vn<0){const sp=Math.abs(car.v),mine=fn*car.v<0,imp=-vn*MPH;
        if(mine){const v1=car.v-vn*fn;car.v=car.v>0?Math.max(0,Math.min(car.v,v1)):Math.min(0,Math.max(car.v,v1));}
        if((car.tCool||0)<=0){car.tCool=0.5;car.bumps=(car.bumps||0)+1;ev=Math.max(ev,Math.max(sp,2));const px=q[0]-nx*q[2],pz=q[1]-nz*q[2];
          let lv=0;if(sp>1&&mine)lv=addDamage(car,px,pz,nx,nz,imp,"traffic");c.dv=Math.min(0.99,(c.dv||0)+0.12*(1+crashLevel(imp)*1.2));c.dz=sideOf(c,px,pz);
          c.hitT=2.6+Math.min(2,imp/40);c.hitN=(c.hitN||0)+1;c.offV+=(ll>0?-1:1)*Math.min(1.6,0.4+imp*0.03)*(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2?1:0.2);TR.hits++;car.hitWhat="traffic "+c.type+" lane "+(c.piece.i)+" "+c.piece.cls+" kind"+c.piece.kind+" v"+c.v.toFixed(1);
          emit(W,{k:"traffic",lv,imp,x:px,z:pz,nx,nz});emit(W,{k:"honk",x:c.x,z:c.z,d:0.5});}
        if(mine&&-fn>HEAD_ON*1.2&&sp>0.02&&Math.abs(c.v)<1){if(!car.pin||car.pin.dyn!==c)car.pin={x:car.x,z:car.z,dir:car.v>=0&&!car.rev?1:-1,tag:"traffic",dyn:c,t:0};}}
      break;}}
  if(car.pin&&car.pin.dyn&&(!TR.cars.includes(car.pin.dyn)||boxDist(car.pin.dyn.x,car.pin.dyn.z,car.pin.dyn.yaw,car.pin.dyn.len/2,car.pin.dyn.w/2,car.x,car.z)>spec.len/2+0.9))car.pin=null;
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
  for(const p of PD.list.slice()){
    if(car&&cv>3.6){const f=[Math.sin(car.yaw),Math.cos(car.yaw)],rx=p.x-car.x,rz=p.z-car.z,al=(rx*f[0]+rz*f[1])*Math.sign(car.v||1),lat=rx*f[1]-rz*f[0];
      if(al>-spec.len/2-1&&al<Math.max(9,cv*1.6)+spec.len/2&&Math.abs(lat)<spec.w/2+2.2){if(p.dodge<=0)PD.dodges++;p.dodge=1.2;const sg=Math.sign(lat)||1;p.dx=f[1]*sg;p.dz=-f[0]*sg;p.wave=2.0;}}
    if(p.dodge>0){p.dodge-=dt;const sp=5.0;let nx=p.x+p.dx*sp*dt,nz=p.z+p.dz*sp*dt;const o=pushOut(W,nx,nz,0.3);nx+=o.px;nz+=o.pz;if(inWaterXZ(W,nx,nz)){nx=p.x;nz=p.z;}p.x=nx;p.z=nz;p.yaw=Math.atan2(p.dx,p.dz);}
    else{p.s+=p.dir*p.v*dt;if(p.s<0||p.s>p.side.path.len){p.dir*=-1;p.s=clamp(p.s,0,p.side.path.len);}const q=pathAt(p.side.path,p.s);const tx=q.x-q.dz*p.lat,tz=q.z+q.dx*p.lat;
      const ddx=tx-p.x,ddz=tz-p.z,dd=Math.hypot(ddx,ddz);if(dd>0.05){const m=Math.min(dd,(dd>1?1.6:p.v)*dt);p.x+=ddx/dd*m;p.z+=ddz/dd*m;}p.yaw=Math.atan2(q.dx*p.dir,q.dz*p.dir);const o=pushOut(W,p.x,p.z,0.3);p.x+=o.px;p.z+=o.pz;}
    p.wave=Math.max(0,p.wave-dt);p.ph+=dt*(p.dodge>0?9:p.v*4.2);p.moving=p.dodge>0||p.v>0;
    // backstop: nobody is ever inside the car's box (pushed out, counted)
    if(car){const d=boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,p.x,p.z);PD.minGap=Math.min(PD.minGap,d);if(d<0.6){const s=Math.sin(car.yaw),c=Math.cos(car.yaw),rx=p.x-car.x,rz=p.z-car.z,ll=rx*c-rz*s,lf=rx*s+rz*c,sg=Math.sign(ll)||1,nl=sg*(spec.w/2+0.68);p.x=car.x+c*nl+s*lf;p.z=car.z-s*nl+c*lf;const o=pushOut(W,p.x,p.z,0.3);p.x+=o.px;p.z+=o.pz;PD.pushes++;}
      const d2=boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,p.x,p.z);if(d2<0.3){PD.list.splice(PD.list.indexOf(p),1);PD.clear=(PD.clear||0)+1;}}}}   // squeezed between the car and a wall: they are simply out of the way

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

/* ---------- everyday driving (job 1223-0935): garage + petrol stations, speed limits, red lights, fuel, weather grip, roadworks, potholes, parking ---------- */
const LIMIT={street:25,art:35,hwy:70};
/* service yards: [kind, id, name, edge, side, metres along the edge]. Placed on empty plazas behind the pavement; nothing about the map file changes. */
const YARDS=[["garage","garage","Garage",53,1,91],["fuel","fuel1","Petrol station",11,-1,37],["fuel","fuel2","Petrol station",162,1,94],["garage","garage2","Garage",105,-1,37]];
const WASH=["wash","wash","Car wash",166,1,60];   // added only when the adventure part is on (lifeWorld opt)
const WORKS=[[52,1,60],[13,-1,55]];   // edge, direction, metres: the kerb lane is closed for 34 m
function rmStatic(W,o){W.statics.splice(W.statics.indexOf(o),1);for(const a of W.sh.m.values()){const i=a.indexOf(o);if(i>=0)a.splice(i,1);}}
function lifeWorld(W,opt){W.softs=[];W.fh=new Hash(16);W.knocked=[];W.knockV=0;W.svc=[];W.extraF=[];W.reserve=[];W.works=[];W.holes=[];W.closed=[];W.bays=[];W.ev=[];W.wet=0;
  if(!W.furn.length)return;
  const at=(E,s,side)=>{const q=pathAt(E.path,s);return{x:q.x,z:q.z,dx:q.dx,dz:q.dz,nx:-q.dz*side,nz:q.dx*side,yaw:Math.atan2(q.dx,q.dz)};};
  // yards
  for(const[kind,id,name,ei,side,s]of opt&&opt.wash?YARDS.concat([WASH]):YARDS){const E=W.edges[ei];if(!E)continue;const q=at(E,s,side),o0=E.hw+E.sw,P=(a,d)=>[q.x+q.dx*a+q.nx*(o0+d),q.z+q.dz*a+q.nz*(o0+d)];
    // the kerb in front stays open: trees, lamps and bins there are left out
    const inY=(x,z,m)=>{const dx=x-q.x,dz=z-q.z,a=dx*q.dx+dz*q.dz,d=dx*q.nx+dz*q.nz-o0;return Math.abs(a)<10+m&&d>-E.sw-0.3-m&&d<14+m;};
    for(const o of W.statics.slice())if((o.tag==="tree"||o.tag==="pole"||o.tag==="prop")&&o.t===1&&inY(o.x,o.z,0)&&!W.sigHeads.some(h=>h.px===o.x&&h.pz===o.z))rmStatic(W,o);
    W.furn=W.furn.filter(f=>f.far||!inY(f.x,f.z,0));
    const yin=Math.atan2(q.nx,q.nz),c=P(0,6.5);W.reserve.push(inY);
    const Y={id,kind,name,x:c[0],z:c[1],yaw:yin,E:ei,side,q,o0,P,lane:at(E,s,side)};
    if(kind==="garage"){const b=P(0,11);W.addBox(b[0],b[1],7,2.6,yin,"lm");Y.zone={x:P(0,4.6)[0],z:P(0,4.6)[1],a:3.2,d:4.0};}
    else if(kind==="wash"){/* drive in between two low walls; open at both ends */for(const a of[-3.1,3.1]){const p=P(a,7);W.addBox(p[0],p[1],0.3,3.2,yin,"lm");}Y.zone={x:P(0,7)[0],z:P(0,7)[1],a:2.4,d:3.4};}
    else{for(const a of[-2.6,2.6]){const p=P(a,6.5);W.addBox(p[0],p[1],0.7,0.45,yin,"lm");}for(const a of[-6,6]){const p=P(a,6.5);W.addCirc(p[0],p[1],0.24,"pole");}Y.zone={x:c[0],z:c[1],a:7,d:5.4};}
    W.svc.push(Y);}
  const near=(x,z,r)=>blockedAt(W,x,z,r)||W.reserve.some(f=>f(x,z,1));
  // speed limit signs: right-hand kerb, a little after each junction
  for(const E of W.edges)for(const dir of[1,-1]){const n=dir>0?E.a:E.b,sb=W.sb[n+":"+E.i]||0,L=E.path.len;if(L<sb+60)continue;if(E.cls==="hwy"?L<150:(E.i*2+(dir>0?0:1))%(E.cls==="art"?2:3))continue;   // not at every corner
    for(let k=0;k<6;k++){const u=sb+9+k*2.7,q=at(E,dir>0?u:L-u,dir),o=E.hw+(E.cls==="hwy"?1.5:0.7),x=q.x+q.nx*o,z=q.z+q.nz*o;if(heightAt(W,x,z)>0.02||inWaterXZ(W,x,z)||near(x,z,E.cls==="hwy"?0.05:1.1))continue;
      const f={k:"lim"+LIMIT[E.cls],x,z,yaw:Math.atan2(-q.dx*dir,-q.dz*dir),d:E.d};W.extraF.push(f);if(E.cls!=="hwy")addSoft(W,f,0.18);break;}}
  // roadworks: kerb lane closed, cones in a taper, boards, a warning sign on the pavement
  for(const[ei,dir,s0]of WORKS){const E=W.edges[ei],Ls=E&&E.lanes[dir],L=Ls&&Ls[E.nl-1];if(!L||E.nl<2||E.path.len<s0+45)continue;L.closed=true;W.closed.push(L);const T=34,R={e:ei,dir,s0,len:T,E,at:(a,o)=>{const u=dir>0?s0+a:E.path.len-s0-a,q=at(E,u,dir);return{x:q.x+q.nx*o,z:q.z+q.nz*o,yaw:Math.atan2(q.dx*dir,q.dz*dir)};}};
    const put=(k,a,o,r,yaw)=>{const p=R.at(a,o),f={k,x:p.x,z:p.z,yaw:p.yaw+(yaw||0),d:E.d,wk:1};W.extraF.push(f);addSoft(W,f,r);};
    const in0=3.98,out=E.hw-0.35;for(let i=0;i<=5;i++)put("cone",i*1.8,out+(in0-out)*i/5,0.2);for(let a=12.5;a<T;a+=3.6)put("cone",a,in0,0.2);for(let i=1;i<=2;i++)put("cone",T+i*1.6-1,in0+(out-in0)*i/2.4,0.2);
    put("board",11.4,(in0+out)/2+0.2,0.75,Math.PI);put("board",T-1.5,(in0+out)/2+0.2,0.75);
    for(let a=-16;a>-30;a-=2){const p=R.at(a,E.hw+0.75);if(!near(p.x,p.z,0.7)){const f={k:"works",x:p.x,z:p.z,yaw:p.yaw+Math.PI,d:E.d};W.extraF.push(f);addSoft(W,f,0.2);break;}}W.works.push(R);}
  // potholes: one wheel track of a side street
  const hr=rng(501);for(let t=0;t<400&&W.holes.length<7;t++){const E=W.edges[Math.floor(hr()*W.edges.length)];if(E.cls!=="street"||E.path.len<90||Math.hypot(E.pts[0][0],E.pts[0][1]+60)>900)continue;const dir=hr()<0.5?1:-1,q=at(E,30+hr()*(E.path.len-60),dir),x=q.x+q.nx*2.8,z=q.z+q.nz*2.8;if(W.holes.some(h=>Math.hypot(h.x-x,h.z-z)<160))continue;W.holes.push({x,z,r:0.42+hr()*0.18,seed:hr()});}
  for(const o of W.statics)if(o.soft)addSoft(W,o.soft,0.34);}
function inZone(Y,x,z){const dx=x-Y.zone.x,dz=z-Y.zone.z,s=Math.sin(Y.yaw),c=Math.cos(Y.yaw);return Math.abs(dx*c-dz*s)<=Y.zone.a&&Math.abs(dx*s+dz*c)<=Y.zone.d;}
function svcAt(W,x,z){for(const Y of W.svc||[])if(inZone(Y,x,z))return Y;return null;}
/* ---------- what the driver is told; the weather. Pure state, the HUD and the picture read it ---------- */
function lifeInit(W,opt){opt=opt||{};W.wet=0;W.ev=[];return{t:0,rain:0,dusk:0,wx:opt.wx||"auto",limit:0,over:0,tSpeed:-99,hwyNote:0,sig:null,tRed:-99,tStop:-99,stopNode:-1,svc:null,svcT:0,bay:null,near:null,parked:null,tHole:-9,lowNote:0,emptyNote:0,k:0,reds:0,parks:0};}
/* the clock of a visit: sunny, a shower, sunny, evening, back to day */
function wxAuto(t){t=t%720;const up=(a,b)=>clamp((t-a)/(b-a),0,1),bell=(a,b,c,d)=>Math.min(up(a,b),1-up(c,d));return{rain:bell(170,190,300,325),dusk:bell(410,450,610,650)};}
function lifeStep(W,L,car,dt,on){L.t+=dt;const spec=RW_CARS[car.id]||RW_CARS.suv,m=Math.abs(car.v)*MPH,want=L.wx==="auto"?wxAuto(L.t):{rain:L.wx==="rain"?1:0,dusk:L.wx==="dusk"?1:0},e=Math.min(1,dt/3.5);
  L.rain+=(want.rain-L.rain)*e;L.dusk+=(want.dusk-L.dusk)*e;if(L.rain<0.004)L.rain=0;if(L.dusk<0.004)L.dusk=0;W.wet=clamp(W.wet+(L.rain>0.3?dt/6:-dt/25),0,1);
  knockStep(W,dt,car.x,car.z);if(!on)return;
  // potholes
  for(const h of W.holes||[])if(Math.abs(h.x-car.x)<4&&Math.abs(h.z-car.z)<4&&L.t-L.tHole>0.8&&m>6&&boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,h.x,h.z)<0.1){L.tHole=L.t;car.v*=0.96;emit(W,{k:"hole",v:Math.abs(car.v)});}
  // garage + petrol: stop inside the painted yard
  const Y=svcAt(W,car.x,car.z);L.svc=Y;if(Y&&m<2){if(Y.kind==="fuel"){if(car.fuel<1){const f0=car.fuel;car.fuel=Math.min(1,car.fuel+dt/3.5);if(f0<1&&car.fuel>=1)emit(W,{k:"full"});}}
      else if(Y.kind==="wash"){}else if(dmgLevel(car.dmg)){L.svcT+=dt;if(L.svcT>1.6){L.svcT=0;repairCar(car);emit(W,{k:"fixed",at:"garage"});}}else L.svcT=0;}else L.svcT=0;
  // dust and mud: only a look, driving never changes. The free car wash takes it off
  if(car.dirt!=null&&W.dirtOn){const w0=car.dirt;car.dirt=Math.min(1,car.dirt+Math.abs(car.v)*dt*(car.surf==="grass"?1/900:1/14000)*(1+1.5*W.wet));
    if(Y&&Y.kind==="wash"){if(m>14){if(!L.washN){L.washN=1;emit(W,{k:"washfast"});}}else{L.washing=0.4;L.washT=(L.washT||0)+dt;car.dirt=Math.max(0,w0-dt/1.5);if(L.washT>1.6&&!L.washD){L.washD=1;car.dirt=0;emit(W,{k:"washed"});}}}else L.washN=L.washT=L.washD=0;L.washing=Math.max(0,(L.washing||0)-dt);}
  if(car.fuel<0.18&&!L.lowNote){L.lowNote=1;emit(W,{k:"lowfuel"});}if(car.fuel<=0&&!L.emptyNote){L.emptyNote=1;emit(W,{k:"nofuel"});}if(car.fuel>0.5)L.lowNote=L.emptyNote=0;
  if(L.k++%6)return;const h=dt*6;   // the rest 10 times a second
  const n=nearestEdge(W,car.x,car.z),onRd=n.E&&n.d<=n.E.hw+0.5;L.limit=onRd?LIMIT[n.E.cls]:0;L.cls=onRd?n.E.cls:null;
  if(L.limit&&!car.rev&&m>L.limit+limTol(car,n.E.cls)){L.over+=h;if(L.over>2.5&&L.t-L.tSpeed>50&&!(n.E.cls==="hwy"&&L.hwyNote)){L.tSpeed=L.t;if(n.E.cls==="hwy")L.hwyNote=1;emit(W,{k:"speed",limit:L.limit});}}else L.over=0;
  const a=car.rev?null:signalAhead(W,car.x+Math.sin(car.yaw)*spec.len/2,car.z+Math.cos(car.yaw)*spec.len/2,car.yaw,car.v),p=L.sig;
  if(p&&p.dist>0&&p.state==="r"&&m>4&&(a?a.node===p.node&&a.dist<=0:p.dist<Math.abs(car.v)*0.2+1)&&L.t-L.tRed>8){L.tRed=L.t;L.reds++;emit(W,{k:"red"});}
  if(a&&a.state==="r"&&a.dist>0&&a.dist<9&&m<0.8&&L.stopNode!==a.node){L.stopNode=a.node;if(L.t-L.tStop>75){L.tStop=L.t;emit(W,{k:"goodstop"});}}else if(!a)L.stopNode=-1;L.sig=a;
  // parking: the nearest free bay; straight and inside the lines = a good park
  let b=null,bd=26;for(const q of W.bays)if(Math.abs(q.x-car.x)<26&&Math.abs(q.z-car.z)<26){const d=Math.hypot(q.x-car.x,q.z-car.z);if(d<bd){bd=d;b=q;}}L.near=m<16?b:null;
  if(b){const s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=car.x-b.x,dz=car.z-b.z,ll=Math.abs(dx*c-dz*s),lf=Math.abs(dx*s+dz*c),an=Math.abs(Math.sin(car.yaw-b.yaw));if(ll<0.45&&lf<0.9&&an<0.17&&m<0.6){if(L.parked!==b){L.parked=b;L.parks++;emit(W,{k:"park"});}}else if(L.parked&&bd>4)L.parked=null;}else L.parked=null;}

/* ---------- Ring Road loop (centre line; used by the Ring Road district for bridges, lights, signs) ---------- */
function ringLoop(W){if(W._ring)return W._ring;const R=W.M.roads.find(r=>r.cls==="hwy");let pts=[];R.e.forEach(ei=>{const P=W.edges[ei].pts;P.forEach((p,i)=>{if(pts.length&&i===0)return;pts.push(p);});});
  const P=makePath(pts);W._ring={P,len:P.len};return W._ring;}
function ringProject(W,x,z,hint){const RL=ringLoop(W),P=RL.P;let best=0,bd=1e9;const n=P.pts.length;const tryI=i=>{i=(i+n-1)%(n-1);const a=P.pts[i],b=P.pts[i+1];const r=dSeg(x,z,a[0],a[1],b[0],b[1]);if(r.d<bd){bd=r.d;best=P.cum[i]+r.t*(P.cum[i+1]-P.cum[i]);}};
  if(hint!=null){const q=pathAt(P,hint);for(let k=-6;k<=6;k++)tryI(q.i+k);}if(bd>40)for(let i=0;i<n-1;i++)tryI(i);return{s:best,d:bd};}

/* ---------- routing (A* on nodes) ---------- */
function route(W,ax,az,bx,bz){let na=0,nb=0,da=1e9,db=1e9;W.nodes.forEach(N=>{const d1=Math.hypot(N.x-ax,N.z-az),d2=Math.hypot(N.x-bx,N.z-bz);if(d1<da){da=d1;na=N.i;}if(d2<db){db=d2;nb=N.i;}});
  const g=new Map([[na,0]]),f=new Map([[na,0]]),came=new Map(),open=new Set([na]);
  while(open.size){let cur=-1,bf=1e18;for(const n of open){const v=f.get(n);if(v<bf){bf=v;cur=n;}}if(cur===nb)break;open.delete(cur);
    for(const ei of W.nodes[cur].edges){const E=W.edges[ei],o=E.a===cur?E.b:E.a,ng=g.get(cur)+E.path.len;if(ng<(g.has(o)?g.get(o):1e18)){g.set(o,ng);came.set(o,[cur,ei]);f.set(o,ng+Math.hypot(W.nodes[o].x-bx,W.nodes[o].z-bz));open.add(o);}}}
  if(!g.has(nb))return null;const pts=[];let c=nb;const seq=[c];while(came.has(c)){const[p,ei]=came.get(c);const E=W.edges[ei];const P=E.a===p?E.pts:revPts(E.pts);for(let i=P.length-1;i>=0;i--)pts.unshift(P[i]);c=p;seq.unshift(c);}
  return{nodes:seq,pts,len:g.get(nb)};}
function reachable(W,start){const seen=new Set([start]),st=[start];while(st.length){const c=st.pop();for(const ei of W.nodes[c].edges){const E=W.edges[ei],o=E.a===c?E.b:E.a;if(!seen.has(o)){seen.add(o);st.push(o);}}}return seen;}
function districtAt(M,x,z){for(const D of M.districts)for(const r of D.rects)if(x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3])return D;return M.districts[M.districts.length-1];}

const RWS={v:1,MPH,LANE,rng,mph,ms,clamp,angWrap,RW_CARS,RW_CAR_ORDER,rwCarId,T_TYPES,makePath,pathAt,offsetPts,cutPath,dSeg,Hash,world,heightAt,surfaceAt,nearestEdge,onRingDeck,inWater:inWaterXZ,blockedAt,
  penCircle,pushOut,collide,circlesOf,newCar,carStep,steerLock,feelCurve,feelInv,gripG,nearestLanePoint,trafficInit,trafficStep,trafficSpawn,trafficClear,carVsTraffic,boxDist,
  pedInit,pedStep,newWalker,walkerStep,ringLoop,ringProject,sigPhase,sigGreen,signalAhead,route,reachable,districtAt,CRASH,crashLevel,dmgLevel,dmgHeavy,newDamage,addDamage,repairCar,addSoft,knockStep,sideOf,LIMIT,limTol,CRUISE,TOWN,AID,svcAt,lifeInit,lifeStep,emit,rmStatic,inZone,AIR};
G.RWS=RWS;if(typeof module!=="undefined")module.exports=RWS;
})(typeof window!=="undefined"?window:globalThis);
