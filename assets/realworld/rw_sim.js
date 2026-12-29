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
function rwCarId(id){return RW_CAR_ORDER.indexOf(id)>=0||(RWS.BIKES||[]).indexOf(id)>=0?id:"falcon";}   // saved SUV (or anything unknown) -> Rosso Falcon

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
/* a two-wheeler turns on a sixpence at walking pace and settles into a car-like line as it gets going */
function wbAt(spec,m){return spec.bike?spec.wb+(spec.wbHi-spec.wb)*clamp((m-8)/34,0,1):spec.wb;}
function surfaceAt(W,x,z){if(W.yard){const y=W.yard(x,z);if(y)return y;}const B=W.kb;if(Math.abs(x)<=B.hw&&z>B.z0&&z<B.z1)return"deck";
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
/* cars at speed (job 1229-1518): only a really square hit stops the car; up to about 55 degrees, or a clip with the corner on something narrow, it slides along and keeps going */
function headOn(spec,sp,tag){if(spec.bike)return HEAD_ON;const k=clamp((sp*MPH-30)/40,0,1);return HEAD_ON+(tag==="parked"||tag==="tree"||tag==="pole"||tag==="prop"||tag==="rail"?0.4:0.32)*k;}
function collide(W,car,spec,dt){const cs=circlesOf(car,spec),y0=slideYaw(car),f=[Math.sin(y0),Math.cos(y0)],dir=car.v>=0?1:-1;let tx=0,tz=0,B=null;
  for(const c of cs){const hitL=[];const p=pushOut(W,c[0]+tx,c[1]+tz,c[2],hitL,car);if(hitL.length){const o=hitL[0];car.hitObj=o.tag+"@"+(o.t?o.x.toFixed(0)+","+o.z.toFixed(0):o.cx.toFixed(0)+","+o.cz.toFixed(0));}const w=wallPush(W,c[0]+tx+p.px,c[1]+tz+p.pz,c[2]);const dx=p.px+w.px,dz=p.pz+w.pz;
    if(dx||dz){tx+=dx;tz+=dz;const L=Math.hypot(dx,dz),n=[dx/L,dz/L],into=-(f[0]*n[0]+f[1]*n[1])*dir;if(!B||into>B.into)B={n,into,o:hitL[0]||null,px:c[0]+tx-n[0]*c[2],pz:c[1]+tz-n[1]*c[2]};}}
  car.hitCool=Math.max(0,(car.hitCool||0)-dt);
  if(car.pin&&Math.hypot(car.x-car.pin.x,car.z-car.pin.z)>0.9)car.pin=null;
  if(!B)return 0;
  car.x+=tx;car.z+=tz;const nn=B.n;
  const vx=f[0]*car.v,vz=f[1]*car.v,vn=vx*nn[0]+vz*nn[1];
  if(vn>=0)return 0;   // already moving away
  const sp=Math.abs(car.v),imp=-vn*MPH,tag=B.o?B.o.tag:"wall";
  const HO=headOn(spec,sp,tag),quick=!spec.bike&&sp*MPH>40;if(-vn/sp>HO){   // head-on: a dead stop, no bounce, no sliding round
    const fresh=!car.pin||car.pin.dir!==dir;
    if(imp>=CRASH.light){const c0=car.dmg?car.dmg.crF:0,b0=car.dmg?car.dmg.crB:0,lv=addDamage(car,B.px,B.pz,nn[0],nn[1],imp,tag);car.x+=f[0]*(car.dmg.crF-c0-(car.dmg.crB-b0));car.z+=f[1]*(car.dmg.crF-c0-(car.dmg.crB-b0));
      emit(W,{k:"crash",lv,imp,tag,x:B.px,z:B.pz,nx:nn[0],nz:nn[1]});if(B.o&&B.o.pk){B.o.pk.dv=Math.min(0.99,(B.o.pk.dv||0)+0.25*lv);B.o.pk.dz=sideOf(B.o.pk,B.px,B.pz);}}
    const sd=car.sl&&-(Math.sin(car.yaw)*nn[0]+Math.cos(car.yaw)*nn[1])<HO;if(car.sl)slideEnd(car,"hit");car.v=0;car.yawRate=0;car.hitWhat="static";
    if(sd){car.pin=null;car.bumps=(car.bumps||0)+1;car.lastHit={sp,keep:0,t:W.t,stop:true};return sp;}   // stopped side-on after a slide: the nose is free, he can just drive off
    if(fresh){car.pin={x:car.x,z:car.z,dir,tag,t:0};car.bumps=(car.bumps||0)+1;car.lastHit={sp,keep:0,t:W.t,stop:true};}else{car.pin.x=car.x;car.pin.z=car.z;}
    return fresh?sp:0;}
  let ev=0;const tgx=vx-vn*nn[0],tgz=vz-vn*nn[1],tl=Math.hypot(tgx,tgz);
  if(car.hitCool<=0){car.hitWhat="static";const keep=quick?Math.max(0.82,tl/sp):Math.max(0.65,Math.min(1,tl/Math.max(1e-6,sp)*0.9));car.v*=keep;car.hitCool=0.25;car.bumps=(car.bumps||0)+1;car.lastHit={sp:sp,keep,t:W.t};ev=sp;
    if(imp>=CRASH.light){const lv=addDamage(car,B.px,B.pz,nn[0],nn[1],imp,tag);emit(W,{k:"scrape",lv,imp,tag,x:B.px,z:B.pz,nx:nn[0],nz:nn[1]});if(B.o&&B.o.pk){B.o.pk.dv=Math.min(0.99,(B.o.pk.dv||0)+0.2*lv);B.o.pk.dz=sideOf(B.o.pk,B.px,B.pz);}}}
  // turn toward the tangent so the car slides along instead of re-hitting (reverse: keep heading)
  if(car.sl){const s=car.sl,w=y0+angWrap(Math.atan2(tgx,tgz)-y0)*0.5;s.b=angWrap(car.yaw-w);if(!(s.hit>0))s.hit=0.4;return ev;}
  if(car.v>0.5&&tl>0.3){const da=angWrap(Math.atan2(tgx,tgz)-car.yaw);car.yaw+=da*(quick?Math.min(0.5,dt*18):0.5);car.yawRate=0;if(quick){car.x+=nn[0]*0.02;car.z+=nn[1]*0.02;}}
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
function gripG(m,bike){const lo=bike?1.05:1.3;return m<25?1.45:m>70?lo:1.45-(1.45-lo)*(m-25)/45;}   // cars: more hold at speed (job 1229-1518)
function newCar(id,x,z,yaw){return{id,x,z,yaw,v:0,steer:0,yawRate:0,rev:false,revT:0,gear:1,rf:0,y:0,pitch:0,stuckT:0,stuck:false,hitCool:0,bumps:0,surf:"road",latA:0,brakeOn:false,dist:0,maxMph:0,dmg:newDamage(),fuel:1,pin:null,trapT:0,dirt:0,sl:null,da:null};}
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
/* ---------- DRIVE / REVERSE: two buttons that work while they are held (jobs 1224-0949, 1224-1113). inp = {hold:1, gas, rev, brake (space key), real, aid, dh} ----------
   No modes, no stop button. Nothing held = the car brakes by itself, firm but soft, and stays. A button against the way the car rolls brakes harder to a halt, stands for a moment, then goes.
   inp.real = town speed: the car settles 20 mph above the road's posted limit and builds up like a normal car. Without it: the racing speeds (250 mph) as before. */
const LIMIT={street:25,art:35,hwy:70},OVER=20;   // the speed limit signs; in Real the car goes up to 20 mph over them
const CRUISE={street:LIMIT.street+OVER,art:LIMIT.art+OVER,hwy:LIMIT.hwy+OVER,off:28,ramp:46},TOWN={a:3.5,ease:2.2,brake:8,roll:6.1,back:12};
/* speed modes (job 1227-0049): inp.mode "street" (or none) = the rule above, "sport" = the sign + SPORT.over on city roads and the Ring Road,
   "track" = the car's own top speed on the Ring Road and Sport everywhere else. Coming down from a faster mode is always a gentle ease, never a jolt. */
const SPORT={over:35,a:4.8,off:28,ramp:46};
/* arcade speeds (jobs 1229-0928, 1229-1518), cars only: cap = the top speed per road in Street and in Sport (Track: Sport in town, the car's own top x top on the Ring Road).
   pick = the push in m/s2 up to 60 mph and at 135 mph, turn = the push while a corner is being taken, brake/roll/wait = Space / letting go / the opposite button. Bikes keep the numbers above */
const FAST={cap:{street:{street:135,art:135,hwy:200},sport:{street:150,art:150,hwy:230}},offS:35,off:40,lot:55,top:1.15,acc:1.5,pick:{street:[14.5,10.5],sport:[16,12]},turn:3.5,over:3.5,brake:17,roll:9,wait:15,bc:11,late:19,ramp:9};
function capMph(spec,mode,k){const bike=!!spec.bike,q=mode==="sport"||mode==="track";if(mode==="track"&&k==="hwy")return bike?spec.top:Math.round(spec.top*FAST.top);
  if(bike){if(k==="lot")k="ramp";return q?(LIMIT[k]?LIMIT[k]+SPORT.over:SPORT[k]):CRUISE[k];}
  if(LIMIT[k])return FAST.cap[q?"sport":"street"][k];return k==="off"?(q?FAST.off:FAST.offS):k==="lot"?FAST.lot:46;}
/* calmer with speed (the player's own steering only): nothing changes below `from`, so street corners turn as before. Bikes start sooner and calm more */
const CALM={car:{from:35,span:40,cut:0.55},bike:{from:50,span:45,cut:0.4}};
const fastMode=car=>car.sm==="sport"||car.sm==="track";   // the new stability belongs to the faster modes: Street drives exactly as before
const calmFast=m=>1-0.3*clamp((m-55)/50,0,1);   // the calming the driving help itself keeps, as before
function calmAt(spec,m){const C=spec.bike?CALM.bike:CALM.car;return 1-C.cut*clamp((m-C.from)/C.span,0,1);}
const GEARS=[0,42,76,110,145,180,215,248,999],GEARS_TOWN=[0,11,20,30,41,54,68,82,999];
/* the speed that counts here. Crossing another road, or a moment on the kerb, changes nothing; a slower road eases the speed down (vc) */
function cruiseStep(W,car,spec,mode,dt){car.cT=(car.cT||0)-dt;if(car.cT<=0||!car.ck){car.cT=0.1;let k=null;const n=nearestEdge(W,car.x,car.z),fx=Math.sin(car.yaw),fz=Math.cos(car.yaw);
    if(n.E&&n.d<=n.E.hw+0.5){let b=null;const P=n.E.pts;for(let i=0;i<P.length-1;i++){const r=dSeg(car.x,car.z,P[i][0],P[i][1],P[i+1][0],P[i+1][1]);if(!b||r.d<b.d)b={d:r.d,i};}const x=P[b.i+1][0]-P[b.i][0],z=P[b.i+1][1]-P[b.i][1];k=Math.abs((x*fx+z*fz)/(Math.hypot(x,z)||1))<0.75?car.ck||n.E.cls:n.E.cls;car.skew=Math.abs((x*fz-z*fx)/(Math.hypot(x,z)||1));}
    else{k="off";car.skew=0;}
    if(W.ramps)for(const R of W.ramps){const dx=car.x-R.x,dz=car.z-R.z,l=dx*R.sx+dz*R.cz;if(l>-(spec.bike?62:Math.max(62,(car.v*car.v-420)/16+20))&&l<R.len+2&&Math.abs(dx*R.cz-dz*R.sx)<R.w/2+1.5&&fx*R.sx+fz*R.cz>0.8)k="ramp";}
    if(W.dz&&W.dz.inLot(car.x,car.z,0))k="lot";/* the drift lot */
    if(!car.ck||k===car.ck){car.ck=k;car.cn=0;}else if((car.cn=(car.cn||0)+1)>=(k==="off"?6:k==="ramp"||k==="lot"?1:4)){car.ck=k;car.cn=0;}}
  const t=ms(capMph(spec,mode,car.ck));car.ez=car.vc==null?TOWN.ease:car.ck==="ramp"&&!spec.bike?FAST.ramp:clamp((car.vc-t)*0.12,TOWN.ease,5);car.vc=car.vc==null||car.vc<=t?t:Math.max(t,Math.min(car.vc,Math.max(t,Math.abs(car.v)))-car.ez*dt);return car.vc;}
function limTol(car,cls){return car.real?Math.max(OVER,(car.vc||0)*MPH-LIMIT[cls])+3:cls==="hwy"?15:9;}   // how far over the sign before anybody says so: never at a speed the game itself allows
function holdStep(W,car,inp,dt,E){const sp=Math.abs(car.v),real=!!inp.real,go=E.brk>0.05?0:E.gas>0.05?1:E.rev>0.05?-1:0,back=go*car.v<0;car.revT=0;
  if(back)car.gw=0.2;else if(car.gw>0)car.gw-=dt;const wait=go&&(back||(car.gw||0)>0),stop=E.brk>0.05;
  const q=car.sm==="sport"||car.sm==="track",F=E.car,want=stop?(real?(F?FAST.brake:TOWN.brake)+(q?0.05*sp:0):10.8)*E.brk*(E.g<1?0.8:1):wait?(F&&real?FAST.wait:7.6)+(q?0.08:0.05)*sp:!go?(F&&real?FAST.roll:TOWN.roll)+(real?q?0.022*sp:0:0.02*sp):0,rate=stop?(F&&real?60:28):wait?(F&&real?45:24):14;   // faster modes brake harder the faster it goes; Street as before
  car.bk=want>0?Math.min(want,(car.bk||0)+rate*dt):0;car.pw=go&&!wait?Math.min(1,(car.pw||0)+dt*(real?F?9:2.6:60)):0;if(want>0&&sp>0.05)car.brakeOn=true;
  let aid=car.v>=0&&!stop&&go>=0?car.aidA==null?99:car.aidA:99;car.aidNow=0;
  if(want>0){let d=car.bk*E.slip*Math.min(1,0.3+sp*(go||stop?0.45:0.3));if(-aid>d){d=-aid;car.brakeOn=true;car.aidNow=1;}car.v-=Math.sign(car.v)*Math.min(sp,d*dt);}
  else if(go<0){car.v=Math.max(-ms(real?TOWN.back:15),car.v-3.0*E.rev*car.pw*dt);}
  else{let a;if(real){const Gc=car.guide,j=Gc&&Gc.on&&Gc.J&&Gc.J[0],vt=Math.min(car.vc,E.vt/1.02)*E.hurt;if(car.v>vt*1.01)a=-Math.min(car.ez||TOWN.ease,0.4+(car.v-vt)*1.2);
      else if(F&&car.ck!=="ramp"&&car.ck!=="lot"){/* a hard shove from the first press. Only through a corner the help is taking, while the nose is crooked, or when brake help holds the car back, is it softer */
        const bend=Gc&&Gc.on&&(Math.abs(Gc.he||0)>0.08||j&&j.arc&&j.a-Gc.s<Math.max(12,car.v*1.2)&&Gc.s<j.b+8),m=car.v*MPH,P=q?FAST.pick.sport:FAST.pick.street,tg=vt*Math.pow(E.gas,0.2);/* tyres that turn cannot push as hard: soft while the wheel is over or the car stands across its road */const over=Math.max(clamp((Math.abs(car.steer)-0.12)/0.33,0,1),car.skew>0.1&&car.skew<0.92?clamp((car.skew-0.1)/0.2,0,1):0),full=P[0]+(P[1]-P[0])*clamp((m-60)/75,0,1);let p=(bend?FAST.turn:full+(FAST.over-full)*over)*(0.85+0.15*E.a0/7.4)*(E.slip<1?0.6+0.4*E.slip:1);if(car.sm==="track"&&car.ck==="hwy")p=Math.max(p,E.a0*FAST.acc*(1-Math.pow(Math.max(0,car.v)/vt,6)));a=p*car.pw*clamp((tg-car.v)/2,-0.3,1);}
      else if(car.sm==="track"&&car.ck==="hwy")a=E.a0*E.gas*car.pw*(1-Math.pow(Math.max(0,car.v)/vt,6));else a=E.aT*(F?FAST.acc:1)*(q?SPORT.a/TOWN.a:1)*(car.ck==="ramp"||car.ck==="lot"?1.5:1)*car.pw*(E.gas-Math.pow(Math.max(0,car.v)/vt,5));}
    else a=E.a0*E.gas*(1-Math.pow(Math.max(0,car.v)/E.vt,6));
    if(E.g<1)a-=1.5+0.004*car.v*car.v;const G=car.guide;if(G){if(G.wc<car.v)a=Math.min(a,-Math.min(E.car?real?17:11:7,(car.v-G.wc)*(E.car&&real?7:3)+1));else if(G.wc<90)a=Math.min(a,(G.wc-car.v)*3);if(G.acc<a){a=G.acc;if(a<-1||car.v<0.3)car.brakeOn=true;}}if(aid<a){if(aid<a-0.6)car.aidNow=1;a=aid;if(a<-1||car.v<0.3)car.brakeOn=true;}car.v=Math.max(0,car.v+a*dt);}
  if(car.v>E.top)car.v=E.soft?Math.max(E.top,car.v-7*dt):E.top;car.rev=car.v<-0.01||(go<0&&!wait&&car.v<=0.05);}
/* ---------- brake help (job 1224-0949): how fast may the car speed up, or how hard must it slow, so that it does not run into the car ahead? (car.aidA, m/s^2) ----------
   Looks along the line the wheel is steering, so turning out to pass frees the car at once. Cars in the other lanes and parked cars are not looked at.
   Never touches the steering, never works in reverse, and a car that has been held still may always creep round. */
const AID={T:0.9,s0:2.1,a:3.5,b:3.4,max:9,maxCar:17,aC:12,bC:8,creep:1.5};   // aC, bC: cars pick up and slow down harder behind another car, so they start sooner
function aidStep(W,car,spec,inp,TR,dt){const v=car.v;let lim=99,who=null;if(!TR||v<-0.05||car.air||inp.rev>0.05&&!(inp.gas>0.05)&&v<0.3){car.aidA=99;car.aidHold=0;car.aidWho=null;return;}
  const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw),st=clamp(inp.steer||0,-1,1),m=v*MPH,car1=!spec.bike,R=car1?Math.min(620,v*v/19+v*1.5+11):Math.min(330,v*v/9+v*1.3+11),T1=car1?Math.max(2.6,v/17+0.6):2.6,near=[];
  for(const c of TR.cars){const dx=c.x-car.x,dz=c.z-car.z,al=dx*fx+dz*fz;if(al<-1||al>R+c.len||Math.abs(dx*fz-dz*fx)>R*0.6+9)continue;near.push(c);}
  if(near.length){
    // the line ahead: a quarter second as the car turns now, then as the wheel asks
    const u=Math.max(3,v),mu=u*MPH,lock=0.6*steerLock(mu),full=Math.min(u*Math.tan(lock)/wbAt(spec,mu),gripG(mu,spec.bike)*GRAV/u*(0.92-0.22*clamp((mu-25)/75,0,1)),1.2),k1=-0+Math.sign(st)*feelCurve(Math.abs(st),mu,inp.feel==null?2:inp.feel)*full*(!spec.bike||fastMode(car)?calmAt(spec,mu):1)/u,k0=v>2?car.yawRate/v:k1,step=Math.max(1,v/14),pts=[];
    const Gd=car.guide&&car.guide.on?car.guide:null;if(Gd)pts.push(...guidePts(Gd,R,step));let x=car.x,z=car.z,y=car.yaw;if(!Gd)for(let s=0;s<=R;s+=step){pts.push([x,z,s]);const k=s<v*0.25?k0:k1;if(Math.abs(y-car.yaw)<1.7)y+=k*step;x+=Math.sin(y)*step;z+=Math.cos(y)*step;}
    if((car.laneT=(car.laneT||0)-dt)<=0){car.laneT=0.1;const q=nearestLanePoint(W,car.x,car.z);car.lane=q&&q.d<1.5&&Math.cos(q.yaw-car.yaw)>0.94?q:null;}
    const L=Gd?Gd.J[0]&&Gd.s<Gd.J[0].line&&Gd.s+Gd.s0>0?(q=>({L:Gd.L,s:Gd.s+Gd.s0,x:car.x,z:car.z,yaw:q}))(Math.atan2(pathAt(Gd.P,Gd.s).dx,pathAt(Gd.P,Gd.s).dz)):null:car.lane&&Math.abs(st)<0.3?car.lane:null,hw=spec.w/2,nose=spec.len/2-hw,face=!Gd&&Math.abs(k1)>0.025?v*0.55+3:v*1.1+6;   // in a corner the line sweeps over cars that wait in the new street: only a really near one counts
    for(const c of near){const cs=Math.cos(c.yaw-car.yaw),still=c.v<0.5,on=c.piece&&c.piece.kind===0?c.piece:null;let gap=null,vl=0;
      if((!Gd||car1&&v>20)&&v>5&&!on&&c.piece&&c.piece.turn!=="s"&&cs<0.5&&c.v>0.4){const C=c.piece,e=C.path.len-c.s,q={};for(const p of pts){const t=p[2]/v;if(t>T1+0.8)break;const u=c.s+c.v*t;pathAt(C.path,Math.min(u,C.path.len),q);const o=Math.max(0,c.v*t-e),d=boxDist(q.x+q.dx*o,q.z+q.dz*o,Math.atan2(q.dx,q.dz),c.len/2+0.6,c.w/2+0.3,p[0],p[1]);if(d<hw){gap=Math.max(0.2,p[2]-nose-1.2);break;}}if(gap!=null){const a=-Math.min(car1?AID.maxCar:AID.max,v*v/(2*Math.max(0.3,gap)));if(a<-1.6&&a<lim){lim=a;who=c;}}continue;}
      if(L&&on&&on.e===L.L.e&&on!==L.L)continue;                                            // in the lane beside, or coming the other way
      if(L&&on===L.L&&!(Gd&&Gd.tl&&c.way)){gap=c.s-(L.s+(car.x-L.x)*Math.sin(L.yaw)+(car.z-L.z)*Math.cos(L.yaw))-c.len/2-spec.len/2;if(gap<-1)gap=null;vl=c.v;}   // same lane, also round a bend
      else if(cs>0.5||still){const r=hw+(cs<-0.3?-0.3:0.08);for(const p of pts){if(cs<-0.3&&(Gd||Math.abs(k1)>0.025)&&p[2]>face+nose)break;if(boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p[0],p[1])<r){gap=p[2]-nose;break;}}vl=Math.max(0,c.v*cs);}
      else if(cs<-0.3&&!(car1&&Gd&&v>1.5&&!L)){if(L)continue;for(const p of pts){if(p[2]>face)break;if(boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p[0],p[1])<hw-0.35){gap=p[2]-nose;break;}}vl=0;}   // face to face, only when really in its way (in the middle of a guided corner it is a crossing car)
      else if(v>1.5){const cx=Math.sin(c.yaw)*c.v,cz=Math.cos(c.yaw)*c.v;for(const p of pts){const t=p[2]/v;if(t>T1)break;if(boxDist(c.x+cx*t,c.z+cz*t,c.yaw,c.len/2+0.4,c.w/2+0.3,p[0]+fx*nose*0.6,p[1]+fz*nose*0.6)<hw){gap=p[2]-nose-0.8;break;}}if(car1&&gap==null&&c.brake&&c.v<16){/* it is braking for him: where it will stand */const u=c.v/14,x=c.x+cx*u,z=c.z+cz*u;for(const p of pts){if(p[2]>v*T1)break;if(boxDist(x,z,c.yaw,c.len/2+0.2,c.w/2+0.2,p[0],p[1])<hw){gap=p[2]-nose-0.4;break;}}}vl=0;}   // crossing: where both will be
      if(gap==null)continue;const dv=v-vl,g=Math.max(0.15,gap),need=dv>0?dv*dv/(2*Math.max(0.3,g-1.3)):0;let a;
      if(still||cs>0.5){const A=car1?AID.aC:AID.a,ss=AID.s0+Math.max(0,v*AID.T+v*dv/(2*Math.sqrt(A*(car1?AID.bC:AID.b))));a=A*(1-Math.pow(ss/g,2));if(v<0.3&&g<AID.s0+0.6)a=-1;}else a=need>1.8?-need*1.1:99;
      if(need>2.6)a=Math.min(a,-need*1.12);a=Math.max(spec.bike?-AID.max:-AID.maxCar,a);if(a<lim){lim=a;who=c;}}}
  // held still: turning the wheel, or a car that is not just waiting in a queue, lets the car creep on
  if(who&&lim<0.2&&v<0.4&&inp.gas>0.05)car.aidHold=(car.aidHold||0)+dt;else if(!who||v>AID.creep+0.6)car.aidHold=0;
  if(who&&(car.aidHold||0)>0.25&&v<AID.creep){const q=who.piece&&(who.plan&&who.plan[0]&&!who.res&&who.piece.kind===0&&who.piece.path.len-who.s<16||who.piece.cars.some(o=>o!==who&&o.s>who.s&&o.s-who.s<14&&o.v<1));if(Math.abs(st)>0.3||car.aidHold>30||car.aidHold>(q?20:3.5)&&!(car.guide&&car.guide.on))lim=Math.max(lim,(AID.creep-v)*1.6);}
  const mx=car1?14:6,cur=car.aidA==null||car.aidA>mx?Math.min(mx,lim<99?car1?AID.aC:AID.a:99):car.aidA;car.aidA=lim>=99&&cur>=mx?99:clamp(Math.min(mx,lim),cur-(car1?90:32)*dt,cur+(who?car1?40:14:car1?120:45)*dt);car.aidWho=who;}
/* in a slide the lane help lets go and the brake help looks where the car is going, not where the nose points */
function slideAid(W,car,spec,inp,dt){const G=car.guide,y=car.yaw,q=car.yawRate;const s=car.sl;car.yaw=y-s.b;car.yawRate=s.xr;
  if(G){if(G.on||G.k)guideOff(G,"drift");G.nf=0;G.f=0;G.fs=null;}
  // with help above 0: slower when a wall is in the way, as outside a slide; the way he goes stays near the road while he holds DRIFT (free near a crossing, where he may want to turn), and is eased along it once he lets go
  if((s.T-=dt)<=0){s.T=0.1;const H=inp.dhk||0;if(G)G.wc=wallAhead(W,car,spec);s.rd=null;s.fr=0;if(H>0&&(car.surf==="road"||car.surf==="deck")){const q=nearestLanePoint(W,car.x,car.z,{yaw:car.yaw});if(q&&q.d<9){const P=q.L.path,a=pathAt(P,Math.min(P.len,q.s+Math.max(8,car.v*0.6))),e=Math.atan2(a.x-car.x,a.z-car.z);if(Math.abs(angWrap(e-car.yaw))<1){s.rd=e;s.fr=P.len-q.s<12+car.v*0.9||q.s<10?1:0;}}}}
  aidStep(W,car,spec,{steer:0,gas:inp.gas,rev:inp.rev,feel:inp.feel},inp.aid,dt);car.yaw=y;car.yawRate=q;}
function carStep(W,car,inp,dt){const spec=RW_CARS[car.id]||RW_CARS.suv,H=1/120;let ev=0;if(car.da&&!(inp.ad||car.sl))car.da=null;if(car.sl&&Math.hypot(car.x-car.sl.x,car.z-car.sl.z)>1.5)car.sl=null;/* somebody put the car somewhere else */car.acc=(car.acc||0)+dt;if(W.ramps){rampUse(W,car,spec);if(car.air)inp=NOPED;}car.real=!!inp.real;car.sm=inp.mode||null;if(inp.hold){if(inp.real)cruiseStep(W,car,spec,car.sm,dt);if(car.sl)slideAid(W,car,spec,inp,dt);else{guideStep(W,car,spec,inp,dt);aidStep(W,car,spec,inp,inp.aid,dt);}}else{car.aidNow=0;car.guide=null;}
  if(car.sl&&(car.air||car.ramp||car.pin||car.rev||spec.bike))slideEnd(car,"off");
  if(inp.help&&!car.sl){car.helpT=(car.helpT||0)-dt;if(car.helpT<=0){car.helpT=0.1;car.help=car.air?null:laneHelp(W,car);}}else car.help=null;
  while(car.acc>=H){car.acc-=H;ev=Math.max(ev,carSub(W,car,spec,inp,H));}if(car.sl){car.sl.x=car.x;car.sl.z=car.z;}
  // height + pitch from the front/rear axle
  const f=[Math.sin(car.yaw),Math.cos(car.yaw)],h2=spec.wb/2,yf=heightAt(W,car.x+f[0]*h2,car.z+f[1]*h2),yr=heightAt(W,car.x-f[0]*h2,car.z-f[1]*h2);car.y=(yf+yr)/2;car.pitch=Math.atan2(yf-yr,spec.wb);if(W.ramps)airStep(W,car,yf,yr,dt,ev);
  return ev;}
/* ---------- DRIFT (jobs 1227-1931, 1229-0928). It happens by itself: fast, DRIVE held, and a quick firm turn (no button). A slide layer on top of the driving model: car.sl is there only until the slide is over, and it can only start when inp.ad is set.
   car.v stays the whole speed. sl.b = nose minus the way the car goes (rad), sl.r = turn rate of the body, sl.lock = the loose rear wheels 0..1, sl.D = he is still asking for it. inp.dhk = driving help 0..1: more help = smaller biggest angle, faster catch. No spin at any setting.
   Ideas (tyre slip per axle, rear lock, load moving forward, counter-steer room) adapted from driving.ts of a free drift game (MIT, Copyright (c) 2026 Diffusion Studio Inc.); its notice:
   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:
   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE.
   ---------- */
const SL={v0:ms(38),vEnd:6,firm:0.75,rest:0.35,quick:0.45,hold:0.4,off:0.5,zig:2,turn:0.75,stay:0.4,lead:0.45,bend:[0.06,0.03],half:1.35,grip:13.5,kF:9,kR:9,fall:0.10,lockR:0.80,yaw:0.93,damp:1.65,scrub:0.16,push:5,max:[1.02,0.60],fastCut:0.3,net:[0.32,1],hold2:[0,5.5],cs:[0.25,1.1],road:9,keep:[0.12,0.5]};
const slSm=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);},slMix=(a,b,k)=>a+(b-a)*k;
/* is he only following the road, or setting a crooked car straight? Both are steering, not a drift */
function slideRoad(W,car,side){const q=nearestLanePoint(W,car.x,car.z,{yaw:car.yaw});if(!q||q.d>5)return false;const P=q.L.path,a=pathAt(P,q.s),b=pathAt(P,Math.min(P.len,q.s+Math.max(50,car.v*1.8)),{}),h=Math.atan2(a.dx,a.dz),turn=angWrap(Math.atan2(b.dx,b.dz)-h)*side;
  return turn>SL.bend[0]&&turn<1.2||angWrap(h-car.yaw)*side>SL.bend[1]||P.len-q.s>12+car.v&&((car.x-q.x)*a.dz-(car.z-q.z)*a.dx)*side<-SL.off;}/* off the middle of his lane and steering back to it, with no junction coming: a correction */
/* what he asks for with the steering. A firm turn counts when it came quickly (from near straight to firm in under SL.quick), is held a moment, and the wheel has really wound on: one flick = one slide */
function slideAsk(W,car,spec,inp,dt){const A=car.da||(car.da={side:0,rest:0,t:0,used:0,road:0,was:0,wasT:-9,zig:0}),st=clamp(inp.steer||0,-1,1),m=Math.abs(st),side=m<0.05?0:Math.sign(st),firm=m>=SL.firm;
  if(!car.sl&&m>=SL.firm){if(side!==A.was&&car.simT-A.wasT<SL.zig)A.zig=side;else if(side!==A.zig)A.zig=0;A.was=side;A.wasT=car.simT;}/* a zigzag (firm one way, then firm the other) is setting the car straight, not a drift */if(m<SL.rest||side!==A.side){A.rest=0;A.t=0;A.used=0;A.side=side;}
  if(m>=SL.rest){if(firm){if(!A.t){A.late=A.rest>SL.quick?1:0;A.road=!car.sl&&slideRoad(W,car,side)?1:0;}A.t+=dt;}else{A.rest+=dt;A.t=0;}}
  const gas=inp.gas>0.05&&!(inp.brake>0.05)&&!(inp.rev>0.05),ok=inp.ad&&!spec.bike&&!car.air&&!car.ramp&&car.ck!=="ramp"&&!car.pin&&!car.rev&&gas,go=ok&&firm&&!A.late&&A.t>=SL.hold&&Math.abs(car.steer)>=SL.turn&&Math.sign(car.steer)===side;
  const s=car.sl;if(s){if(go&&side!==s.sd){s.sd=side;A.used=1;car.slN++;}s.D=ok&&side===s.sd&&m>=SL.stay?1:0;return;}
  if(go&&!A.used&&!A.road&&A.zig!==side&&car.v>=SL.v0){A.used=1;car.slN=(car.slN||0)+1;car.sl={b:0,r:car.yawRate,lock:0,tr:0,t:0,mx:0,out:0,spin:0,ay:0,xr:car.yawRate,hit:0,sd:side,D:1,T:0,rd:null,x:car.x,z:car.z};}}
/* why: "caught" | "slow" | "hit" | "off". Whatever was still sideways is speed the tyres have rubbed away */
function slideEnd(car,why){const s=car.sl;if(!s)return;car.sl=null;if(why!=="caught")car.v*=Math.max(0,Math.cos(s.b));car.yawRate=clamp(s.r,-1.2,1.2);car.slLast={t:s.t,mx:s.mx,spin:s.spin,why};}
const slideYaw=car=>car.sl?car.yaw-car.sl.b:car.yaw;   // the way the car goes
function slideStep(W,car,spec,inp,g,dt){const s=car.sl;s.t+=dt;
  if(s.hit>0){   // touched something: the nose comes round to the way the car goes, no snap
    s.hit-=dt;s.lock=0;s.r=clamp(-s.b*11,-7,7);s.xr=0;s.b+=s.r*dt;car.yawRate=s.r;car.latA=0;if(s.hit<=0||Math.abs(s.b)<0.03||car.v<1){s.r=0;slideEnd(car,"hit");}return;}
  const H=clamp(inp.dhk==null?0:inp.dhk,0,1),HA=0.5+0.5*H,N=slMix(SL.net[0],SL.net[1],Math.sqrt(HA)),v=Math.max(0.1,car.v),D=!!s.D,b=s.b;
  s.lock+=clamp((D?1:0)-s.lock,-4*dt,7*dt);
  const lim=0.12+0.42/(1+Math.pow(v/9,2)),mxB=slMix(SL.max[0],SL.max[1],HA)*(1-SL.fastCut*clamp((v*MPH-70)/130,0,1)),back=Math.sign(car.steer)!==Math.sign(b)?Math.abs(b):0;
  let de=car.steer*Math.min(0.62,lim+0.9*back);
  de-=slMix(SL.cs[0],SL.cs[1],H)*b*(D?0.45:1);de=clamp(de,-0.65,0.65);s.de=de;   // the front wheels follow the way the car goes, more with help
  const u=v*Math.cos(b),w=-v*Math.sin(b),a=SL.half,den=Math.max(3,Math.abs(u)),sf=de*clamp(u/3,-1,1)-Math.atan2(w+a*s.r,den),sr=-Math.atan2(w-a*s.r,den);
  s.tr+=(clamp((-s.lock*8+(inp.gas||0)*2)*0.006,-0.08,0.05)-s.tr)*dt*18;
  const G=SL.grip*g*(1-0.18*(W.wet||0)),ty=(x,L,k,f)=>L*Math.tanh(k*x)*(1-f*slSm(Math.abs(x),0.14,0.55)),Ff=ty(sf,G*(0.5-s.tr),SL.kF,0.24),Fr=ty(sr,G*(0.5+s.tr),SL.kR,SL.fall)*(1-SL.lockR*s.lock),ay=Ff*Math.cos(de)+Fr,go=ay*Math.cos(b)/v;s.ay=ay;
  let ra=SL.yaw*(Ff*Math.cos(de)-Fr)-SL.damp*s.r;const over=Math.abs(b)-mxB;
  if(over>-0.25)ra-=Math.sign(b)*N*(over+0.25)*14+N*2.2*(s.r-go);   // the net: a soft wall before the biggest angle
  if(!D)ra-=slMix(1.2,5.5,HA)*b+slMix(0.6,2.6,HA)*(s.r-go);
  s.r=clamp(s.r+ra*dt,-2.6,2.6);
  const gas=inp.brake>0.05?0:inp.gas||0;s.xr=(ay*Math.cos(b)+gas*SL.push*Math.sin(b))/Math.max(4,v);
  if(D&&s.rd!=null&&!s.fr){const e=angWrap(car.yaw-b-s.rd),o=Math.abs(e)-SL.keep[0]-(SL.keep[1]-SL.keep[0])*(1-H);if(o>-0.12){const m=clamp((o+0.12)/0.12,0,1)*Math.sqrt(H),w=-Math.sign(e)*Math.max(0,o)*4;if(s.xr*e>0)s.xr+=(w-s.xr)*m;else s.xr+=w*m*0.5;}}
  if(!D&&s.rd!=null){const e=angWrap(s.rd-(car.yaw-b));s.xr+=(clamp(e*2.2,-SL.road/v,SL.road/v)-s.xr*0.6)*H*Math.min(1,2.2*Math.abs(e)+0.3);}
  car.v=Math.max(0,car.v-Math.abs(ay*Math.sin(b))*SL.scrub*dt);
  if(over>-0.04&&(s.r-s.xr)*b>0)s.r=s.xr+(s.r-s.xr)*(1-clamp((over+0.04)/0.12,0,1));   // never past the biggest angle, at any help setting: no spins
  s.b=angWrap(b+(s.r-s.xr)*dt);s.mx=Math.max(s.mx,Math.abs(s.b));car.yawRate=s.r;car.latA=Math.abs(ay);if(Math.abs(s.b)>1.75)s.spin=1;
  s.out=!D&&Math.abs(s.b)<0.07&&Math.abs(s.r-s.xr)<0.35?s.out+dt:0;
  if(s.out>0.08)slideEnd(car,"caught");else if(car.v<SL.vEnd)slideEnd(car,"slow");}
/* straightening (job 1227-0049): after a hard flick or a knock at speed, once he lets the steering go, the nose is brought back along the road.
   Only with help above 0, only on the road, never against a finger on the steering, and not if the road is nothing like the way he now points. */
function straighten(W,car,st,str,dt){const v=car.v;
  if(v>24&&(Math.abs(st)>0.5||(car.hitCool||0)>0.2))car.flk=3;   // over 54 mph only: below that an arrow tap is how he steers, and it must not be undone
  if(!car.flk||Math.abs(st)>0.08||Math.abs(car.steer)>0.3||v<9||car.pin){if(v<9)car.flk=0;car.sq=null;return 0;}
  car.flk=Math.max(0,car.flk-dt);if((car.sqT=(car.sqT||0)-dt)<=0||!car.sq){car.sqT=0.1;const q=nearestLanePoint(W,car.x,car.z,{yaw:car.yaw});car.sq=q&&q.d<9?q:null;}
  const q=car.sq;if(!q||car.surf==="grass")return 0;const P=q.L.path,a=pathAt(P,Math.min(P.len,q.s+Math.max(10,v*0.7))),dx=a.x-car.x,dz=a.z-car.z,e=angWrap(Math.atan2(dx,dz)-car.yaw);
  if(Math.abs(e)>0.8)return 0;return clamp(e*1.6,-6/v,6/v)*str;}
function carSub(W,car,spec,inp,dt){W.t+=0;if(inp.ad||car.sl)slideAsk(W,car,spec,inp,dt);const m=Math.abs(car.v)*MPH,surf=surfaceAt(W,car.x,car.z),g=surf==="grass"?0.7:1;car.surf=surf;
  const FL=inp.feel,gas=clamp(inp.gas||0,0,1),rvs=inp.hold?clamp(inp.rev||0,0,1):0,brk=clamp(inp.brake||0,0,1),st=clamp(inp.steer||0,-1,1);
  if(inp.easy){const back=st===0||st*car.steer<0,r=back?5.5:inp.dig?1.9-0.8*clamp((m-15)/45,0,1):FL!=null?feelRate(m,FL):2.6+0.5*clamp((m-15)/25,0,1)-0.5*clamp((m-40)/60,0,1);car.steer+=clamp(st-car.steer,-r*dt,r*dt);}   // player: the wheel winds on (slower at speed) and springs back fast; a tap is a nudge
  else car.steer+=(st-car.steer)*Math.min(1,dt*(Math.abs(st)>Math.abs(car.steer)?5:8));
  const hv=dmgHeavy(car.dmg),wet=W.wet||0,dry=car.fuel!=null&&car.fuel<=0;let top=spec.top*(inp.hold&&inp.real&&!spec.bike?FAST.top:1)/MPH*(1-0.20*hv);if(dry)top=Math.min(top,ms(25));const vt=top*1.02,slip=1-0.30*wet,a0=spec.a0*(1-0.22*hv);let a=0;car.brakeOn=false;car.simT=(car.simT||0)+dt;
  if(car.fuel!=null)car.fuel=Math.max(0,car.fuel-dt*(Math.abs(car.v)>0.3?0.00022:0.00004)-dt*gas*(inp.hold&&inp.real?0.0005:0.0010));   // about 13 minutes flat out, twice that at town speed (a tank should last about as many miles); empty = slow (25 mph), never stopped
  if(hv>0.25&&car.v>4)car.steer=clamp(car.steer+car.dmg.pull*(hv-0.15)*0.045*Math.min(1,dt*8),-1,1);   // a bent car pulls a little to one side
  if(inp.hold)holdStep(W,car,inp,dt,{gas,brk,rev:rvs,g,slip,a0,vt,top,soft:dry||hv,hurt:1-0.20*hv,aT:TOWN.a*(0.75+0.25*spec.a0/7.2)*(1-0.22*hv),car:!spec.bike});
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
  const lock=0.6*steerLock(m),want=car.v*Math.tan(car.steer*lock)/wbAt(spec,m),amax=gripG(m,spec.bike)*GRAV*g*spec.grip*(1-0.18*wet),cap=Math.abs(car.v)>0.5?amax/Math.abs(car.v):99;
  let yr=clamp(want,-cap,cap);
  if(inp.easy){const full=Math.min(Math.abs(car.v)*Math.tan(lock)/wbAt(spec,m),cap*(0.92-0.22*clamp((m-25)/75,0,1)),1.2);yr=Math.sign(car.steer*car.v)*(FL!=null?feelCurve(Math.abs(car.steer),m,FL):Math.pow(Math.abs(car.steer),1.3-0.15*clamp((m-20)/30,0,1)))*full*(FL!=null&&(!spec.bike||fastMode(car))?calmAt(spec,m):1);if(inp.help)yr+=helpYaw(car,st);
    const G=car.guide,hw=inp.hw==null?1:inp.hw;if(G&&G.k>0&&car.v>0){const gf=spec.bike?full:full/(FL!=null?calmAt(spec,m):1)*(FL!=null&&fastMode(car)?calmFast(m):1),w=clamp(G.yr,-gf,gf);/* the calming is for his hands: the help still turns as tightly as it did */yr+=G.lvl===2?(w-yr)*Math.min(1,G.k*hw):clamp((w-yr)*hw,-0.3,0.3)*G.k;}
    if(inp.str>0&&(!spec.bike||fastMode(car))&&!(G&&G.on)&&!car.sl)yr+=straighten(W,car,st,inp.str,dt);}   // half a turn of the wheel = a gentle bend, not all the grip at once
  if(car.sl)slideStep(W,car,spec,inp,g,dt);else{car.yawRate+=(yr-car.yawRate)*Math.min(1,dt*10);car.latA=Math.abs(car.yawRate*car.v);}
  car.yaw=angWrap(car.yaw+car.yawRate*dt);
  const ty=slideYaw(car),nx=car.x+Math.sin(ty)*car.v*dt,nz=car.z+Math.cos(ty)*car.v*dt;car.dist+=Math.hypot(nx-car.x,nz-car.z);car.x=nx;car.z=nz;
  const ev=collide(W,car,spec,dt);
  knock(W,car,spec);
  // last resort (put me back on the road): 8 s of trying either pedal without getting 1.5 m away
  if(car.stuckX==null||Math.hypot(car.x-car.stuckX,car.z-car.stuckZ)>1.5){car.stuckX=car.x;car.stuckZ=car.z;car.stuckT=0;}
  if((inp.hold?brk<0.05&&(gas>0.5||rvs>0.5):gas>0.5||brk>0.5)&&Math.abs(car.v)<0.6&&!car.aidNow&&!(car.guide&&car.guide.held)&&(car.pin||gas>0.5||rvs>0.5))car.stuckT+=dt;car.stuck=car.stuckT>8;if(car.pin)car.pin.t+=dt;
  const mm=Math.abs(car.v)*MPH;car.maxMph=Math.max(car.maxMph,mm);const tk=Math.max(1,(car.vc||0)*MPH/80),GE=inp.real&&!((car.vc||0)>ms(150))?(tk>1&&!spec.bike?GEARS_TOWN.map((g,i)=>i&&i<8?g*tk:g):GEARS_TOWN):GEARS;let gi=1;while(gi<GE.length-1&&mm>=GE[gi])gi++;car.gear=car.rev?0:gi;car.rf=Math.min(1,(mm-GE[gi-1])/Math.max(1,GE[gi]-GE[gi-1]));
  return ev;}

/* ---------- lane points / placement ---------- */
function nearestLanePoint(W,x,z,opt){opt=opt||{};for(let r=60;r<=2000;r*=2){const a=W.lh.query(x-r,z-r,x+r,z+r,[],++QS);let best=null,bd=1e9;for(const p of a){if(Math.abs(p.x-x)>r+50||Math.abs(p.z-z)>r+50)continue;/* two far-apart squares can share a drawer of the hash */if(opt.cls&&p.L.cls!==opt.cls)continue;if(opt.noHwy&&p.L.cls==="hwy")continue;if(opt.yaw!=null){const q=pathAt(p.L.path,p.s);if(Math.cos(Math.atan2(q.dx,q.dz)-opt.yaw)<0.5)continue;}const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}
  if(best){let bs=best.s,bdd=1e9;for(let s=Math.max(0,best.s-5);s<=Math.min(best.L.path.len,best.s+5);s+=0.25){const q=pathAt(best.L.path,s);const d=Math.hypot(q.x-x,q.z-z);if(d<bdd){bdd=d;bs=s;}}
    const q=pathAt(best.L.path,bs);return{x:q.x,z:q.z,yaw:Math.atan2(q.dx,q.dz),L:best.L,s:bs,d:bdd};}}return null;}

/* ---------- driving help (job 1224-1113). inp.dh: 2 = Full, 1 = Some, 0 = Off. State in car.guide; nothing here runs without inp.dh ----------
   FULL: the car follows a line built from the city's own lanes and corners. It never moves by itself: DRIVE has to be held. Before a junction the player presses left or
   right (or taps an arrow, inp.pick) and the car slows down and makes that turn. No choice = straight on, or the way to inp.dest when a place was picked.
   It waits at red lights and lets crossing cars go first. A firm turn of the wheel frees the car at once (G.on = false); when he is back along a road the help takes over again.
   SOME: he steers; the car leans a little towards its lane and away from the kerb. */
const GD={firm:0.3,hold:0.55,bc:2.7,late:8.2,turn:3.7,bend:6,rR:5.4,rL:9.5};
/* the ways out at the end of a lane's road: [{e, dir, turn: l s r, ang (+ = right)}], left to right */
function exitsOf(W,L){const E=W.edges[L.e],k=L.dir>0?"_xp":"_xm";if(E[k])return E[k];const m=new Map();for(const l of E.lanes[L.dir])for(const c of l.outs)if(!m.has(c.to.e)){const P=l.path.pts,a=P[P.length-2],b=P[P.length-1],q=c.to.path.pts,ax=b[0]-a[0],az=b[1]-a[1],bx=q[1][0]-q[0][0],bz=q[1][1]-q[0][1];m.set(c.to.e,{e:c.to.e,dir:c.to.dir,turn:c.turn,ang:Math.atan2(ax*bz-az*bx,ax*bx+az*bz)});}
  return E[k]=[...m.values()].sort((a,b)=>a.ang-b.ang);}
const best=(a,f)=>{let b=null,d=1e18;for(const o of a){const q=f(o);if(q<d){d=q;b=o;}}return b;};
/* nobody chose: straight on; where the road ends, right */
function plainExit(X){if(X.length<2)return X[0]||null;return best(X.filter(o=>o.turn==="s"),o=>Math.abs(o.ang))||best(X.filter(o=>o.turn==="r"),o=>Math.abs(o.ang-1.57))||best(X,o=>Math.abs(o.ang));}
/* metres to the picked place from the start of every road, each way; driving on the right, no turning round */
const did=(e,dir)=>e*2+(dir>0?0:1);
function destField(W,d){const p=nearestLanePoint(W,d.x,d.z,Object.assign(d.yaw!=null?{yaw:d.yaw}:{},d.hwy?{cls:"hwy"}:{}));if(!p)return null;const n=W.edges.length*2,F=new Float64Array(n).fill(1e9),S=[],done=new Uint8Array(n),prev=W._prev||(W._prev=(()=>{const P=Array.from({length:n},()=>[]);for(const E of W.edges)for(const dir of[1,-1]){const L=E.lanes[dir][0];if(L)for(const o of exitsOf(W,L))P[did(o.e,o.dir)].push([did(E.i,dir),o.turn==="l"?14:o.turn==="r"?8:2]);}return P;})());
  const g=did(p.L.e,p.L.dir);F[g]=p.s;S.push(g);while(S.length){let k=0;for(let i=1;i<S.length;i++)if(F[S[i]]<F[S[k]])k=i;const u=S.splice(k,1)[0];if(done[u])continue;done[u]=1;for(const[v,c]of prev[u]){const E=W.edges[v>>1],w=(u===g&&!done[v]?p.s:F[u])+E.path.len+c+(E.cls==="hwy"&&!d.hwy?900:0);if(w<F[v]){F[v]=w;S.push(v);}}}
  return{F,L:p.L,s:p.s,x:p.x,z:p.z};}
const routeExit=(D,X)=>{const o=best(X,q=>D.F[did(q.e,q.dir)]);return o&&D.F[did(o.e,o.dir)]<9e8?o:null;};
function laneBends(L){if(L._b)return L._b;const P=L.path,b=[];for(let s=6;s<P.len-6;s+=4){const a=pathAt(P,s-6,{}),c=pathAt(P,s+6,{}),t=Math.abs(angWrap(Math.atan2(c.dx,c.dz)-Math.atan2(a.dx,a.dz)));if(t>0.02){const v=Math.sqrt(GD.bend*12/t);if(v<90)b.push({s,v});}}return L._b=b;}
function openLane(E,dir,i){const a=E.lanes[dir];i=clamp(i,0,a.length-1);if(a[i].closed){const q=a.find(l=>!l.closed);if(q)return q;}return a[i];}
/* round corner from the end of lane A into the start of lane B: {pts, cut: metres taken off A (or added), from: where B begins, v, len} */
function cornerPts(A,B,ang){if(A.loop&&A.loop.to===B)return{pts:A.loop.pts,cut:0,from:0,v:A.loop.v,arc:1};/* a turning circle (rw_town_sim.js) */const P=A.path.pts,a=P[P.length-1],a0=P[P.length-2],Q=B.path.pts,b=Q[0],b1=Q[1],la=Math.hypot(a[0]-a0[0],a[1]-a0[1]),lb=Math.hypot(b1[0]-b[0],b1[1]-b[1]),d=[(a[0]-a0[0])/la,(a[1]-a0[1])/la],e=[(b1[0]-b[0])/lb,(b1[1]-b[1])/lb],t=Math.abs(ang);
  const X=t>0.3?lineX(a,d,b,e):null;if(X&&X[2]>-3){const dB=(b[0]-X[0])*e[0]+(b[1]-X[1])*e[1],k=Math.tan(Math.min(2.7,t)/2),r=Math.max(2,Math.min(ang>0?GD.rR:GD.rL,(X[2]+5)/k,t>1.75&&ang>0?4.7:99,(dB+7)/k)),T=r*k,sg=Math.sign(ang),n=[-d[1]*sg,d[0]*sg],S=[X[0]-d[0]*T,X[1]-d[1]*T],o=[],N=Math.max(4,Math.ceil(t/0.16));for(let i=0;i<=N;i++){const q=t*i/N;o.push([S[0]+d[0]*r*Math.sin(q)+n[0]*r*(1-Math.cos(q)),S[1]+d[1]*r*Math.sin(q)+n[1]*r*(1-Math.cos(q))]);}
    return{pts:o,cut:X[2]-T,from:T-dB,v:Math.sqrt(GD.turn*r),arc:1};}
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),o=[];for(let i=0;i<=10;i++){const u=i/10,u2=u*u,u3=u2*u,h0=2*u3-3*u2+1,h1=u3-2*u2+u,h2=3*u2-2*u3,h3=u3-u2;o.push([a[0]*h0+d[0]*L*h1+b[0]*h2+e[0]*L*h3,a[1]*h0+d[1]*L*h1+b[1]*h2+e[1]*L*h3]);}
  const off=Math.abs((b[0]-a[0])*d[1]-(b[1]-a[1])*d[0]);return{pts:o,cut:0,from:0,v:off>1.5||t>0.12?Math.sqrt(3.4*L*L/Math.max(1,off*6+t*L)):45,arc:0};}
/* the line ahead: this lane, the chosen corner, the next lane and what follows. s along the line = metres on this lane - G.s0 */
function buildLine(W,G,s){const L0=G.L,pts=[],sl=[],J=[],far=G.far||0;G.s0=s<0?Math.min(-1,s)-14:Math.max(0,s-10);let L=L0,from=G.s0,base=0;G.ds=null;
  const push=p=>{const q=pts[pts.length-1];if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>0.05)pts.push(p);};let len=0;const grow=a=>{for(const p of a){const q=pts[pts.length-1];push(p);if(q&&pts[pts.length-1]!==q)len+=Math.hypot(p[0]-q[0],p[1]-q[1]);}};
  for(let j=0;j<(far?9:4);j++){const X=exitsOf(W,L);let o=null;if(j===0&&G.pick)o=X.find(q=>q.e===G.pick.e&&q.dir===G.pick.dir)||null;if(!o&&G.D)o=routeExit(G.D,X);if(!o)o=plainExit(X);
    let M=null,C=null;if(o){const E=W.edges[o.e],n=E.nl;M=openLane(E,o.dir,o.turn==="r"?n-1:o.turn==="l"&&X.length>1?(E.cls==="hwy"&&n>1?1:0):L.i);C=cornerPts(L,M,o.ang);}
    const P=L.path,to=Math.min(P.len,P.len+(C?C.cut:0));if(from<0){const a=pathAt(P,0,{});grow([[a.x+a.dx*from,a.z+a.dz*from]]);from=0;}
    {const q=pathAt(P,from,{});grow([[q.x,q.z]]);base=len-from;}for(let i=1;i<P.pts.length-1;i++)if(P.cum[i]>from+0.05&&P.cum[i]<to-0.05)grow([P.pts[i]]);if(to>from){const q=pathAt(P,to,{});grow([[q.x,q.z]]);}
    for(const b of laneBends(L))if(b.s>from&&b.s<to)sl.push({s:base+b.s,v:b.v});
    if(G.D&&G.D.L.e===L.e&&G.D.L.dir===L.dir&&G.ds==null&&G.D.s>from-2)G.ds=base+G.D.s;
    if(!C)break;const j0=len;grow(C.pts);const j1=len;if(C.v<44)for(let q=j0;q<=j1;q+=2)sl.push({s:q,v:C.v});
    J.push({line:base+L.path.len,a:j0,b:j1,node:L.to,o,X,L,M,turn:o.turn,from:C.from,arc:C.arc});L=M;from=Math.max(0,C.from);if(far?len-J[0].b>far:len>420&&j)break;}
  G.P=makePath(pts);G.J=J;G.sl=sl;G.s=s-G.s0;G.cf=null;return G;}
/* the lane the player is heading along: near him, about his direction, not closed. s < 0: he is in the junction before it */
function pickLane(W,car,hmax){const x=car.x,z=car.z,v=Math.max(0,car.v),y=car.yaw,seen=new Set();let b=null,bc=1e9;for(const p of W.lh.query(x-19,z-19,x+19,z+19,[],++QS)){const L=p.L;if(seen.has(L)||L.closed||Math.abs(p.x-x)>30||Math.abs(p.z-z)>30)continue;seen.add(L);const P=L.path;let s=0,d=1e9,q=null;
    for(let i=0;i<P.pts.length-1;i++){const r=dSeg(x,z,P.pts[i][0],P.pts[i][1],P.pts[i+1][0],P.pts[i+1][1]);if(r.d<d){d=r.d;s=P.cum[i]+r.t*(P.cum[i+1]-P.cum[i]);}}
    q=pathAt(P,s,{});if(s<0.05){const al=(x-q.x)*q.dx+(z-q.z)*q.dz;if(al<-17)continue;if(al<0)s=al;}if(s>P.len-1.5)continue;
    const h=angWrap(Math.atan2(q.dx,q.dz)-y),lat=-(x-q.x)*q.dz+(z-q.z)*q.dx;if(Math.abs(h)>hmax||Math.abs(lat)>W.edges[L.e].hw*2+1)continue;
    const lp=lat+Math.sin(h)*v*0.45,c=Math.abs(lp)+3.5*Math.abs(h)+(s<0?-s*0.15:0);if(c<bc){bc=c;b={L,s,lat,h,c};}}return b;}
function setExit(W,G,o){if(G.pick&&o&&G.pick.e===o.e)return;G.pick=o;buildLine(W,G,G.s+G.s0);}
function moveLane(W,car,G,M){{const E=W.edges[M.e];G.kb=E.hw-(E.med+(M.i+0.5)*LANE);G.wd=E.hw*2;}const q=pathAt(M.path,clamp(G.s+G.s0,0,M.path.len),{});let s=G.s+G.s0+(car.x-q.x)*q.dx+(car.z-q.z)*q.dz;s=clamp(s,0,M.path.len-1);const w=pathAt(M.path,s,{});G.lat=-(car.x-w.x)*w.dz+(car.z-w.z)*w.dx;G.L=M;buildLine(W,G,s);}
function lineCross(W,G,j,c){const m=G.cf||(G.cf=new Map()),k=c.id;let r=m.get(k);if(r!==undefined)return r;r=false;const p={},q={};out:for(let s=j.line-1;s<=j.b+4;s+=1.2){pathAt(G.P,s,p);for(let u=0;u<=c.path.len;u+=1.2){pathAt(c.path,u,q);if(Math.abs(p.x-q.x)<2.6&&Math.abs(p.z-q.z)<2.6&&Math.hypot(p.x-q.x,p.z-q.z)<2.6){r=true;break out;}}}m.set(k,r);return r;}
/* a reason to wait at the line of the next junction? "red" | "yield" | null */
function mustWait(W,G,car,nose,TR,j){const N=W.nodes[j.node],F=G.far?1:0,v=Math.max(0,car.v),d=j.line-G.s-nose;if(d<-0.6)return null;
  if(N.sig&&G.pass!==N.i&&G.s<j.line){const P=j.L.path.pts,a=P[P.length-2],b=P[P.length-1],ns=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]),ph=(W.t+N.sig.off)%24,left=ns?(ph<10?10-ph:0):(ph>=12&&ph<22?22-ph:0);
    if(!(left>0&&d/Math.max(v,3)+0.35<left)&&v*v/(2*Math.max(0.3,d-0.6))<(F?14:8))return"red";}
  if(!TR||j!==G.J[0]&&!(F&&v>25&&j===G.J[1]))return null;if(v<0.5&&d<8&&G.wn===N.i)G.wt=(G.wt||0)+0.1;else if(G.wn!==N.i){G.wn=N.i;G.wt=0;}if(G.wt>(F&&N.hwy?24:10))return null;const Y=G.y;if(Y&&Y.n===N.i){const c=TR.cars.find(o=>o.id===Y.id);Y.t+=0.1;const q=c&&(c.res||c.piece.kind===0&&c.plan[0]);if(q&&q.node===N.i&&(c.piece===q||c.piece===q.from)&&Y.t<7&&!(c.v<0.4&&Y.t>3))return"yield";(G.yx||(G.yx=new Set())).add(Y.id);G.y=null;}
  if(d>70+v*v/25||v*v/(2*Math.max(0.3,d))>(F?12:5))return null;const vm=j.arc?6:24,go=(D,a)=>{const s=Math.max(0,(vm*vm-v*v)/(2*a));return v>=vm?D/vm:D<=s?(Math.sqrt(v*v+2*a*D)-v)/a:(vm-v)/a+(D-s)/vm;},t0=Math.min(d/Math.max(v,3.5),go(Math.max(0,d),F?5.5:2.6)),t1=go(j.b-G.s+nose,2.6);
  for(const c of TR.cars){const r=c.res||(N.hwy&&c.v>12&&c.piece.cls==="hwy"&&c.piece.kind===0?c.plan[0]:null);if(!r||r.node!==N.i||r.from===j.L||TR.yield&&c.way&&c.piece!==r||G.yx&&G.yx.has(c.id))continue;let u0,u1;if(c.piece===r){u0=0;u1=(r.path.len-c.s+c.len)/Math.max(3,c.v);}else if(c.piece===r.from){const q=c.piece.path.len-c.s;u0=q/Math.max(3,c.v);u1=(q+r.path.len+c.len)/Math.max(4,c.v);}else continue;
    if(t0>u1+0.6||t1<u0-0.6||!lineCross(W,G,j,r))continue;G.y={id:c.id,n:N.i,t:0};return"yield";}
  return null;}
function guideOff(G,why){if(G.on){const j=G.J&&G.J[0];G.kp=G.pick&&j&&G.win?{n:j.node,sd:j.turn,t:3}:null;G.on=false;G.offs++;G.why=why;}G.k=0;G.acc=99;G.yr=0;G.pick=null;G.wait=null;G.y=null;G.win=null;G.late=0;}
function guideStep(W,car,spec,inp,dt){const lvl=inp.hold&&inp.dh|0;if(!lvl){car.guide=null;return;}const G=car.guide||(car.guide={on:false,k:0,acc:99,yr:0,wc:99,lat:0,bi:0,nf:1,f:0,ft:0,offs:0,ons:0,T:0});G.lvl=lvl;G.far=spec.bike||!inp.real?0:Math.max(300,Math.min(620,(car.vc||0)*(car.vc||0)/22+60));   // cars: the line is known far enough ahead to stop on it
  const v=car.v,st=clamp(inp.steer||0,-1,1),firm=Math.abs(st)>=GD.firm,side=st>0?"l":"r",nose=spec.len/2,tick=(G.T-=dt)<=0;if(tick)G.T=0.1;if(G.kp&&(G.kp.t-=dt)<0)G.kp=null;
  // the picked place
  const D=inp.dest,key=D?D.key:null;if(key!==G.key){G.key=key;G.D=D?destField(W,D):null;G.dt=0;if(G.on)buildLine(W,G,G.s+G.s0);}
  if(tick||G.far&&v<11&&!G.on)G.wc=G.on&&lvl===2&&car.surf==="road"?99:wallAhead(W,car,spec);
  const P0=car.pin;if(car.air||P0&&!(P0.dyn&&P0.dir>0&&Math.cos(P0.dyn.yaw-car.yaw)>0.5&&G.on)||v<-0.3||inp.rev>0.05&&!(inp.gas>0.05)&&v<0.3||car.ck==="ramp"||car.ramp&&car.surf!=="road"){guideOff(G,"busy");G.nf=0.3;G.f=0;return;}
  if(lvl===1){someHelp(W,car,G,st,firm,tick,dt);return;}
  if(!G.on){G.nf=firm?0:(G.nf||0)+dt;G.f=firm?1:0;G.fs=side;if(firm||!tick||G.nf<0.2)return;
    const c=pickLane(W,car,G.nf>0.45&&v<9?1.8:0.72);if(!c)return;const n=nearestEdge(W,car.x,car.z);if(!n.E||n.d>n.E.hw+(Math.abs(c.h)<0.72?3.2:0.4))return;
    let la=null;{const q=pathAt(c.L.path,clamp(c.s+8+v*0.5,0,c.L.path.len),{}),ok=l=>{const tx=q.x-q.dz*l-car.x,tz=q.z+q.dx*l-car.z;for(let u=0.25;u<=1;u+=0.15)if(blockedAt(W,car.x+tx*u,car.z+tz*u,spec.w/2+0.25))return false;return true;};for(const l of[c.lat*0.7,0,c.lat*0.7-2,c.lat*0.7+2,c.lat*0.7-4,c.lat*0.7+4])if(ok(l)){la=l;break;}if(la==null)return;}
    G.on=true;G.ons++;G.L=c.L;G.lat=Math.abs(la-c.lat*0.7)<0.01?c.lat:la;{const E=W.edges[c.L.e];G.kb=E.hw-(E.med+(c.L.i+0.5)*LANE);G.wd=E.hw*2;}G.k=0;G.pick=null;G.wait=null;G.y=null;G.yx=null;G.pass=-1;G.lt=0;buildLine(W,G,c.s);}
  // where on the line
  {let b=1e9,bs=G.s;const q={};for(let s=Math.max(0,G.s-2.5);s<=Math.min(G.P.len,G.s+5+v*0.05);s+=0.5){pathAt(G.P,s,q);const d=Math.hypot(q.x-car.x,q.z-car.z);if(d<b){b=d;bs=s;}}pathAt(G.P,bs,q);G.s=clamp(bs+(car.x-q.x)*q.dx+(car.z-q.z)*q.dz,0,G.P.len);pathAt(G.P,G.s,q);G.off=-(car.x-q.x)*q.dz+(car.z-q.z)*q.dx;G.he=angWrap(Math.atan2(q.dx,q.dz)-car.yaw);}
  let j=G.J[0];if(j&&G.s>j.b+1.5){G.L=j.M;{const E=W.edges[G.L.e];G.kb=E.hw-(E.med+(G.L.i+0.5)*LANE);G.wd=E.hw*2;}G.turns=(G.turns||0)+1;G.last={node:j.node,e:j.o.e,turn:j.turn,picked:!!G.pick};G.pick=null;G.y=null;G.yx=null;G.late=0;const s=j.from+(G.s-j.b);buildLine(W,G,s);j=G.J[0];}
  if(Math.abs(G.off-G.lat)>5.5||Math.abs(G.he)>2.1){guideOff(G,"lost");return;}
  const jd=j?j.a-G.s:1e9,near=j&&G.s<j.a-0.5,turning=j&&j.arc&&G.s>=j.a-2&&G.s<=j.b+1;
  G.win=near&&j.X.length>1&&jd<Math.min(spec.bike?330:520,24+v*2.3+v*v/6)?j:null;
  const choose=sd=>{if(!G.win)return false;const X=j.X.filter(o=>o.turn===sd);if(!X.length)return false;const o=sd==="s"?plainExit(X):best(X,q=>Math.abs(Math.abs(q.ang)-1.57));if(o.e===j.o.e){G.pick=o;return true;}const vt=sd==="s"?45:sd==="r"?4.4:5.8;if((v*v-vt*vt)/(2*Math.max(0.5,jd-2))>(spec.bike?GD.late:FAST.late)){G.late=1;return false;}setExit(W,G,o);j=G.J[0];return true;};
  if(G.kp&&!firm){const k=G.kp;G.kp=null;if(G.win&&j.node===k.n&&!G.pick){choose(k.sd);G.late=0;}}/* a bump of the other arrow does not forget the turn he picked */
  if(inp.pick&&inp.pick!==G.ip)choose(inp.pick);G.ip=inp.pick||null;
  if(firm){if(!G.f||G.fs!==side){G.f=1;G.fs=side;G.ft=0;G.mg=turning&&j.turn===side||choose(side)||(G.late&&G.win)?1:0;}G.ft+=dt;let go=!G.mg;
    if(G.mg){if(j&&j.turn===side&&(turning||jd<2))G.ft=Math.min(G.ft,0.2);else if(j&&j.turn===side&&G.pick&&jd<Math.max(16,v*2.4)&&!(v<5&&jd>9)){}else if(G.late&&G.s<j.b&&G.ft<1.6){}else if(G.ft>GD.hold)go=true;}
    if(go){guideOff(G,"player");G.nf=0;return;}}
  else G.f=0;
  G.k=Math.min(1,G.k+dt/0.3);if(v<0.3&&(car.aidHold||0)>6)car.thin=true;else if(v>3)car.thin=false;   // both sides waiting for each other: the other cars squeeze past
  // a rescue run: the others have pulled over, so go past them along the middle of the road
  if(tick){const Y=inp.tr&&inp.tr.yield;let near=false;if(Y)for(const c of inp.tr.cars)if(c.way&&c.piece.kind===0&&c.piece.e===G.L.e&&c.piece.dir===G.L.dir&&c.s>G.s+G.s0-9&&c.s<G.s+G.s0+55){near=true;break;}G.tl=near&&jd>14?-1.45:0;}
  // the right lane for the next turn, the picked place, or because this one is closed
  if(tick&&j&&G.s+G.s0>0){G.lt=(G.lt||0)-0.1;const E=W.edges[G.L.e],n=E.nl;let w=G.L.i;if(n>1&&G.lt<=0){if(G.tl){w=0;}const at=G.tl?null:G.D&&G.D.L.e===G.L.e&&G.D.L.dir===G.L.dir&&G.ds!=null&&G.ds>G.s?G.D.L.i:null;if(at!=null&&!(G.D&&G.done===key)){if(G.ds-G.s<260)w=at;}else if(!G.tl&&j.arc&&j.X.length>1&&jd<40+v*9)w=j.turn==="r"?n-1:j.turn==="l"?0:w;const M=E.lanes[G.L.dir][clamp(w,G.L.i-1,G.L.i+1)];
      if(M!==G.L&&!M.closed&&jd>v*2.2+9&&roomIn(M,G.s+G.s0,v,spec,inp.tr))moveLane(W,car,G,M),G.lt=2.2,j=G.J[0];}}
  // how fast: corners, bends, a crooked car, red lights, crossing cars, the picked place
  const F=!spec.bike&&!!inp.real,fast=F||!inp.real||(car.vc||0)>43,bc=F?FAST.bc:fast?6:GD.bc,top=fast?(spec.bike?130:F?Math.max(45,(car.vc||0)*1.05):Math.max(130,(car.vc||0)*1.05)):45;let gv=top,ff=0;const cap=(vk,d)=>{const q=Math.sqrt(vk*vk+2*bc*Math.max(0,d));if(q<gv){gv=q;ff=d>0.3?bc:0;}};for(const q of G.sl){const d=q.s-G.s-0.8-(fast?v*0.12:0);if(d>-2.5)cap(fast&&q.v>12?q.v*1.2:q.v,d);}if(fast)cap(8,G.P.len-G.s-20);   // racing speeds: never faster than the line ahead can be seen
  if(G.tl)cap(12,0);if(Math.abs(G.he)>0.35)cap(Math.max(3.6,7-3.5*Math.abs(G.he)),0);
  if(tick){G.wait=null;for(const q of G.J){if(q.line-G.s>(F?Math.max(340,v*v/22+80):340))break;if(G.s<q.line&&(G.wait=mustWait(W,G,car,nose,inp.tr,q))){G.wj=q;break;}}}let hold=null;if(G.wait)hold=G.wj.line-nose-0.9-G.s;
  if(G.wait==="red"&&v<0.3){const g=inp.gas>0.05;if(g&&!G.g0){if(G.t-(G.gt==null?-9:G.gt)<1.5)G.pass=G.wj.node;G.gt=G.t;}G.g0=g;}else G.g0=true;G.t=(G.t||0)+dt;
  if(G.ds!=null&&G.done!==key&&G.ds>G.s-3){const d=G.ds-G.s;if(D&&D.stop){if(d<(hold==null?1e9:hold)){hold=d;if(d<60)G.at=1;}if(v<0.3&&d<2.5){G.dt+=inp.gas>0.05?dt:0;if(G.dt>2.6)G.done=key;}}else if(D&&D.slow)cap(6,d-8);}else G.at=0;
  if(hold!=null)cap(0,hold);
  G.acc=gv>=top-1?99:clamp((gv-v)*4-ff,spec.bike?-9:F?-20:-13,20);if(hold!=null&&hold<0.35&&v<0.5)G.acc=-3;if(P0&&P0.dyn&&v<0.6&&P0.t>1&&P0.t%8<5)G.acc=-3;   // touched the car in front: stop pushing, so that it can drive off
  G.gv=gv;G.held=hold!=null&&hold<1.5&&v<0.6;
  // the line: look ahead, drift back from where the car is to the middle of the lane
  const rate=G.lat>G.kb-1||G.lat<1-(G.wd-G.kb)?clamp(v*0.42,0.8,4.5):clamp(v*0.15,0.25,1.9),ld=clamp(3.1+v*0.42,3.9,spec.bike?22:30);{const tl=G.tl||0,d=G.lat-tl;G.lat=tl+Math.sign(d)*Math.max(0,Math.abs(d)-(tl||Math.abs(d)<2?Math.max(rate,Math.min(1.6,v*0.2)):rate)*dt);}const tl=G.tl||0,dl=G.lat-tl;G.bi+=((firm?0:-st/GD.firm*0.7)-G.bi)*Math.min(1,dt*3);const lt=tl+Math.sign(dl)*Math.max(0,Math.abs(dl)-rate*ld/Math.max(1.5,v))+G.bi,q=pathAt(G.P,Math.min(G.P.len,G.s+ld),{}),tx=q.x-q.dz*lt-car.x,tz=q.z+q.dx*lt-car.z,al=angWrap(Math.atan2(tx,tz)-car.yaw);
  G.yr=(Math.abs(al)>1.5?Math.sign(al):Math.sin(al))*2/Math.max(3,Math.hypot(tx,tz))*Math.max(0,v);}
function roomIn(M,s,v,spec,TR){if(!TR)return true;for(const o of M.cars){const d=o.s-s,g=(o.len+spec.len)/2;if(d>0?d<g+3+Math.max(0,v-o.v)*1.6:-d<g+3+Math.max(0,o.v-v)*2.2)return false;}return true;}
/* points on the line for the brake help */
function guidePts(G,far,step){const o=[],q={};for(let s=0;s<=far;s+=step){pathAt(G.P,Math.min(G.P.len,G.s+s),q);const tl=G.tl||0,d=G.lat-tl,l=tl+Math.sign(d)*Math.max(0,Math.abs(d)-s*0.15);o.push([q.x-q.dz*l,q.z+q.dx*l,s]);}return o;}
/* something solid on the way the car is turning now: how fast may it still go? Down to walking pace, so he can always touch, park and squeeze by */
function wallAhead(W,car,spec){const v=spec.bike?car.v:Math.max(car.v,0.8);if(v<2&&spec.bike||car.v<-0.05)return 99;const dc=spec.bike?4.6:v<20?6.5:12,far=spec.bike?v*v/9+v*0.25+2:v*v/(2*dc)+v*0.3+2,r=spec.w/2-0.12,k=car.yawRate/Math.max(v,2),o=spec.len/2-spec.w/2;let x=car.x+Math.sin(car.yaw)*o,z=car.z+Math.cos(car.yaw)*o,y=car.yaw;const st=1.3;for(let s=0;s<far;s+=st){y+=k*st;x+=Math.sin(y)*st;z+=Math.cos(y)*st;const a=W.sh.query(x-r-0.5,z-r-0.5,x+r+0.5,z+r+0.5,[],++QS);for(const b of a){if(b.soft||b.rp)continue;if(penCircle(b,x,z,r))return Math.max(1.6,Math.sqrt(2*dc*Math.max(0,s-0.6)));}}return 99;}
/* SOME: a light pull. Nothing while he turns firmly, except softening a turn that is about to climb the kerb in the first moment */
function someHelp(W,car,G,st,firm,tick,dt){const v=car.v;G.on=false;G.acc=99;G.ft=firm?(G.ft||0)+dt:0;if(tick){const c=v>2.5?pickLane(W,car,0.62):null,n=c?nearestEdge(W,car.x,car.z):null;G.sl1=c&&n.E&&n.d<=n.E.hw+2.6?c:null;G.op=0;if(G.sl1){const E=W.edges[c.L.e],l=c.L.path.len;G.op=c.s<12||l-c.s<16?1:0;G.kb=E.hw-(E.med+(c.L.i+0.5)*LANE);}}
  const c=G.sl1;let want=0;G.yr=0;if(c){const L=c.L.path;let s=c.s+v*0.1*(1-Math.max(0,G.T)/0.1);const at=clamp(s,0,L.len),q=pathAt(L,at,{}),al=(car.x-q.x)*q.dx+(car.z-q.z)*q.dz;s=at+al;const lat=-(car.x-q.x)*q.dz+(car.z-q.z)*q.dx,ld=clamp(5+v*0.62,7,(RW_CARS[car.id]||RW_CARS.suv).bike?30:55),u=s+ld,w=pathAt(L,clamp(u,0,L.len),{}),ov=u>L.len?u-L.len:u<0?u:0,keep=lat*Math.max(0.25,1-0.05*ld),tx=w.x+w.dx*ov-w.dz*keep-car.x,tz=w.z+w.dz*ov+w.dx*keep-car.z,a=angWrap(Math.atan2(tx,tz)-car.yaw);G.yr=Math.sin(clamp(a,-1.5,1.5))*2/Math.max(4,Math.hypot(tx,tz))*v;
    const k=Math.abs(st);if(!firm)want=0.85*(1-k/GD.firm*0.6);else if(!G.op&&G.ft<0.7){const lp=lat+Math.sin(angWrap(Math.atan2(q.dx,q.dz)-car.yaw))*v*0.9;if(lp>G.kb-1.1&&st<0||lp<-(W.edges[c.L.e].hw*2-G.kb)+1.1&&st>0)want=0.45;}
    if(G.op&&k>0.12)want*=0.25;}
  G.k+=(want-G.k)*Math.min(1,dt*(want<G.k?14:5));}
/* the way to a place, for drawing: the same exits the help will take */
function destLine(W,car,d){const D=destField(W,d);if(!D)return null;const c=pickLane(W,car,1.8)||(q=>q&&{L:q.L,s:q.s})(nearestLanePoint(W,car.x,car.z,{yaw:car.yaw}));if(!c)return null;const o=[[car.x,car.z]],put=(L,a,b)=>{const P=L.path;for(const s of[a,b]){if(s===b)for(let i=1;i<P.pts.length-1;i++)if(P.cum[i]>a&&P.cum[i]<b)o.push(P.pts[i]);const q=pathAt(P,s,{});if(Math.hypot(q.x-o[o.length-1][0],q.z-o[o.length-1][1])>0.6)o.push([q.x,q.z]);}};
  let L=c.L,s=Math.max(0,c.s+4);for(let n=0;n<120;n++){if(L.e===D.L.e&&L.dir===D.L.dir&&D.s>s-6){put(L,Math.min(s,D.s),D.s);o.push([D.x,D.z]);break;}put(L,Math.min(s,L.path.len-1),L.path.len);const x=routeExit(D,exitsOf(W,L));if(!x)return null;const E=W.edges[x.e],M=openLane(E,x.dir,x.turn==="r"?E.nl-1:x.turn==="l"?0:L.i),C=cornerPts(L,M,x.ang);if(C.arc)for(const p of C.pts)o.push(p);L=M;s=Math.max(0,C.from);if(n===119)return null;}
  const pts=o.filter((p,i)=>!i||Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1])>0.3);let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return pts.length>1?{pts,right:pts,len}:null;}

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
  const pl=W._pl;if(pl&&conn.from.cls!=="hwy"&&N.hwy){const dx=N.x-pl.x,dz=N.z-pl.z,d=Math.hypot(dx,dz),sp=Math.abs(pl.v||0);if(sp>8&&d<Math.max(120,sp*7)&&(dx*Math.sin(pl.yaw)+dz*Math.cos(pl.yaw))>-20)return false;}if(pl&&pl.real&&pl.v>13&&!N.sig){const dx=N.x-pl.x,dz=N.z-pl.z,al=dx*Math.sin(pl.yaw)+dz*Math.cos(pl.yaw);if(al>-4&&al<pl.v*4.6+6&&Math.abs(dx*Math.cos(pl.yaw)-dz*Math.sin(pl.yaw))<13&&Math.cos(c.yaw-pl.yaw)<0.8)return false;}for(const[id,o]of N.occ){if(id===c.id)continue;if(o!==conn&&conn.conf.has(o))return false;}
  const M=conn.to;for(const o of M.cars){if(o!==c&&o.s<o.len+3&&o.v<3)return false;}return true;}
function trafficSpawn(TR,W,pl,force){const r=TR.r,fast=pl&&Math.abs(pl.v)*MPH>120;
  for(let tries=0;tries<10;tries++){const ang=r()*TAU,rad=fast&&r()<0.6?(pl.real?320+r()*380:450+r()*250):110+r()*220;let cx=pl.x+Math.sin(ang)*rad,cz=pl.z+Math.cos(ang)*rad;
    if(fast){const f=[Math.sin(pl.yaw),Math.cos(pl.yaw)];if(r()<0.6){cx=pl.x+f[0]*rad;cz=pl.z+f[1]*rad;}}
    const a=W.lh.query(cx-40,cz-40,cx+40,cz+40,[],++QS).filter(p=>p.L.kind===0&&(p.L.cls!=="hwy"||TR.hwyLanes.includes(p.L.i))&&!p.L.closed);if(!a.length)continue;
    const p=a[Math.floor(r()*a.length)],d=Math.hypot(p.x-pl.x,p.z-pl.z);if(d<(fast?180:100)&&!force)continue;if(d<60||fast&&pl.real&&d>425&&p.L.cls!=="hwy")continue;
    {const q=pathAt(p.L.path,p.s);const toward=(q.dx*(pl.x-p.x)+q.dz*(pl.z-p.z))>0;if(!toward&&!fast&&r()<0.9)continue;}   // most new cars come toward the player, so the streets near you stay busy
    // not in the player's lane within 150 m ahead; not in view (unless far)
    const f=[Math.sin(pl.yaw),Math.cos(pl.yaw)],rx=p.x-pl.x,rz=p.z-pl.z,ahead=(rx*f[0]+rz*f[1])/Math.max(1,d);
    if(ahead>0.5&&d<(fast&&pl.real?Math.max(300,pl.v*pl.v/34+60):300)&&!force)continue;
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
  const obs=[];if(pl&&ctx.playerObstacle!==false)obs.push({x:pl.x,z:pl.z,r:pl.thin?1.9:2.6,back:2.4,m:2.0});if(wk)obs.push({x:wk.x,z:wk.z,r:2.4,back:0.3,m:5.0,walker:1});if(TR.xo)for(const o of TR.xo)obs.push(o);/* his guards and their car (rw_guard.js) */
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
    if(pl&&pl.thin&&pl.aidWho===c&&(pl.aidHold||0)>8&&Math.abs(pl.v)<0.3&&c.piece.kind===1&&c.s>0.4&&(c.bkT||0)<6&&!TR.cars.some(o=>o!==c&&boxDist(o.x,o.z,o.yaw,o.len/2,o.w/2,c.x-Math.sin(c.yaw)*(c.len/2+0.8),c.z-Math.cos(c.yaw)*(c.len/2+0.8))<1)){adv=-Math.min(1.1*dt,c.s-0.3);c.v=0;c.bkT=(c.bkT||0)+dt;c.hitT=2.5;}else if(c.bkT&&!(pl&&pl.thin))c.bkT=0;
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
      // cars at speed: less than half of the car in the way = a clip, it goes past along the other car's side
      const clip=!spec.bike&&car.v>13&&Math.abs(ll)>c.w/2-0.15&&Math.abs(lf)>c.len/2-0.6&&Math.abs(Math.sin(car.yaw-c.yaw))<0.6;
      if(clip||Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2){const sg=Math.sign(ll)||1;nx=co*sg;nz=-s*sg;}else{const sg=Math.sign(lf)||1;nx=s*sg;nz=co*sg;}
      const pen=clip?Math.min(0.3,q[2]-Math.abs(ll)+c.w/2+0.02):q[2]-d+0.02,b=pushOut(W,car.x+nx*pen,car.z+nz*pen,0.2,null,car);if(!b.hit){car.x+=nx*pen;car.z+=nz*pen;}else c.v=0;
      const y0=slideYaw(car),f=[Math.sin(y0),Math.cos(y0)],fn=f[0]*nx+f[1]*nz,vn0=fn*car.v-(s*nx+co*nz)*c.v,vn=clip?Math.min(vn0,-0.14*Math.abs(car.v-c.v*Math.cos(car.yaw-c.yaw))):vn0;
      if(vn<0){const sp=Math.abs(car.v),mine=clip||fn*car.v<0,glide=clip||mine&&!spec.bike&&car.v>13&&-fn<headOn(spec,sp)&&!car.sl,imp=-vn*MPH;
        if(glide){if((car.tCool||0)<=0)car.v*=clip?0.9:Math.max(0.82,Math.sqrt(1-fn*fn));const h=Math.atan2(nx,nz),t=angWrap(h+Math.PI/2-car.yaw),u=angWrap(h-Math.PI/2-car.yaw),da=Math.abs(t)<Math.abs(u)?t:u;if(fn<0){car.yaw=angWrap(car.yaw+da*0.3);car.yawRate=0;}}else if(mine){const v1=car.v-vn*fn;car.v=car.v>0?Math.max(0,Math.min(car.v,v1)):Math.min(0,Math.max(car.v,v1));}
        if((car.tCool||0)<=0){car.tCool=0.5;car.bumps=(car.bumps||0)+1;ev=Math.max(ev,Math.max(sp,2));const px=q[0]-nx*q[2],pz=q[1]-nz*q[2];
          let lv=0;if(sp>1&&mine)lv=addDamage(car,px,pz,nx,nz,imp,"traffic");c.dv=Math.min(0.99,(c.dv||0)+0.12*(1+crashLevel(imp)*1.2));c.dz=sideOf(c,px,pz);
          c.hitT=2.6+Math.min(2,imp/40);c.hitN=(c.hitN||0)+1;c.offV+=(ll>0?-1:1)*Math.min(1.6,0.4+imp*0.03)*(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2?1:0.2);TR.hits++;car.hitWhat="traffic "+c.type+" lane "+(c.piece.i)+" "+c.piece.cls+" kind"+c.piece.kind+" v"+c.v.toFixed(1);
          emit(W,{k:"traffic",lv,imp,x:px,z:pz,nx,nz});emit(W,{k:"honk",x:c.x,z:c.z,d:0.5});}
        if(car.sl&&!(car.sl.hit>0))car.sl.hit=0.4;
        if(mine&&!glide&&-fn>Math.min(0.95,headOn(spec,sp)*1.2)&&sp>0.02&&Math.abs(c.v)<1&&(!car.sl||-(Math.sin(car.yaw)*nx+Math.cos(car.yaw)*nz)>HEAD_ON)){if(!car.pin||car.pin.dyn!==c)car.pin={x:car.x,z:car.z,dir:car.v>=0&&!car.rev?1:-1,tag:"traffic",dyn:c,t:0};}}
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
function walkerStep(W,wk,inp,dt,ctx){ctx=ctx||{};const mx=inp.mx||0,mz=inp.mz||0,m=Math.min(1,Math.hypot(mx,mz)),sp=(inp.run?4.6:1.6)*m;   // a brisk walk and a real run (job 1224-1834)
  let tv=sp;if(m>0.05){const e=angWrap(Math.atan2(mx,mz)-wk.yaw),lim=wk.v>2.5?5.2:6.5,r=Math.max(-lim,Math.min(lim,e*8));wk.w=(wk.w||0)+(r-(wk.w||0))*Math.min(1,dt*14);wk.yaw=angWrap(wk.yaw+wk.w*dt);if(Math.abs(e)>1.2)tv*=0.35;}else wk.w=0;   // about-turns: slow, turn, go
  wk.v+=Math.max(-7*dt,Math.min(5*dt,(tv-wk.v)*Math.min(1,dt*9)));if(tv<=0&&wk.v<0.05)wk.v=0;
  let nx=wk.x+Math.sin(wk.yaw)*wk.v*dt,nz=wk.z+Math.cos(wk.yaw)*wk.v*dt;
  const o=pushOut(W,nx,nz,0.32);nx+=o.px;nz+=o.pz;const wp=wallPush(W,nx,nz,0.32);nx+=wp.px;nz+=wp.pz;
  if(surfaceAt(W,nx,nz)==="water"){nx=wk.x;nz=wk.z;wk.v=0;}
  // cars are solid for the walker (parked car + traffic)
  const solids=ctx.cars||[];for(const c of solids){const d=boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,nx,nz);if(d<0.35){const s=Math.sin(c.yaw),co=Math.cos(c.yaw),dx=nx-c.x,dz=nz-c.z,lf=dx*s+dz*co,ll=dx*co-dz*s;if(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2){const sg=Math.sign(ll)||1;nx+=co*sg*(0.36-d);nz+=-s*sg*(0.36-d);}else{const sg=Math.sign(lf)||1;nx+=s*sg*(0.36-d);nz+=co*sg*(0.36-d);}}}
  wk.x=nx;wk.z=nz;const sf=surfaceAt(W,nx,nz);wk.y=heightAt(W,nx,nz)+(sf==="walk"?0.12:0);wk.ph+=dt*wk.v*(wk.v>3?1.9:2.6);wk.run=!!inp.run&&wk.v>2.5;wk.surf=sf;}

/* ---------- everyday driving (job 1223-0935): garage + petrol stations, speed limits, red lights, fuel, weather grip, roadworks, potholes, parking ---------- */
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
  if(opt&&opt.lots)for(const f of RWS.LOTS||[])f(W);   // private plots (rw_more_sim.js): the house and the showroom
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
/* the clock: 24 hours in about 18 minutes; the dark hours pass twice as fast. sky(h) = how much evening light and how much night there is */
const ramp=(h,a,b)=>clamp((h-a)/(b-a),0,1);
function skyAt(h){return{dusk:h<12?1-ramp(h,5.3,6.8):ramp(h,17.8,19.4),night:h<12?1-ramp(h,4.2,5.5):ramp(h,19.4,20.9)};}
const HOLD={day:11,dusk:19.4,night:0};
function clockStep(L,dt){if(L.hold!=="auto"&&HOLD[L.hold]!=null){L.tod=HOLD[L.hold];return;}L.tod=(L.tod+dt/60*(L.tod>=6.8&&L.tod<19.4?1.1:2.2))%24;}
function lifeInit(W,opt){opt=opt||{};W.wet=0;W.ev=[];return{t:0,rain:0,dusk:0,night:0,clock:!!opt.clock,tod:opt.tod==null?10:opt.tod,hold:opt.hold||"auto",wx:opt.wx||"auto",limit:0,over:0,tSpeed:-99,hwyNote:0,sig:null,tRed:-99,tStop:-99,stopNode:-1,svc:null,svcT:0,bay:null,near:null,parked:null,tHole:-9,lowNote:0,emptyNote:0,k:0,reds:0,parks:0};}
/* the clock of a visit: sunny, a shower, sunny, evening, back to day */
function wxAuto(t){t=t%720;const up=(a,b)=>clamp((t-a)/(b-a),0,1),bell=(a,b,c,d)=>Math.min(up(a,b),1-up(c,d));return{rain:bell(170,190,300,325),dusk:bell(410,450,610,650)};}
function lifeStep(W,L,car,dt,on){L.t+=dt;const spec=RW_CARS[car.id]||RW_CARS.suv,m=Math.abs(car.v)*MPH,want=L.wx==="auto"?wxAuto(L.t):{rain:L.wx==="rain"?1:0,dusk:L.wx==="dusk"?1:0},e=Math.min(1,dt/3.5);
  if(L.clock){clockStep(L,dt);const k=skyAt(L.tod);if(L.wx!=="dusk"){want.dusk=k.dusk;want.night=k.night;}}L.night+=((want.night||0)-L.night)*e;if(L.night<0.004)L.night=0;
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
  const fm=fastMode(car),tol=L.limit&&(fm?OVER+3:limTol(car,n.E.cls));   // in Sport and Track the sign's own rule (+20) is still noted in the event; the reminder stays quiet (ok)
  if(L.limit&&!car.rev&&m>L.limit+tol){L.over+=h;if(L.over>2.5&&L.t-L.tSpeed>50&&!(n.E.cls==="hwy"&&L.hwyNote)){L.tSpeed=L.t;if(n.E.cls==="hwy")L.hwyNote=1;const e={k:"speed",limit:L.limit};if(fm&&m<=L.limit+limTol(car,n.E.cls))e.ok=1;emit(W,e);}}else L.over=0;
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
  penCircle,pushOut,collide,circlesOf,newCar,carStep,SL,slideEnd,slideYaw,steerLock,feelCurve,feelInv,gripG,SPORT,CALM,capMph,calmAt,nearestLanePoint,trafficInit,trafficStep,trafficSpawn,trafficClear,carVsTraffic,boxDist,
  pedInit,pedStep,newWalker,walkerStep,ringLoop,ringProject,sigPhase,sigGreen,signalAhead,route,reachable,districtAt,CRASH,crashLevel,dmgLevel,dmgHeavy,newDamage,addDamage,repairCar,addSoft,knockStep,sideOf,LIMIT,OVER,limTol,capMph,FAST,CRUISE,GD,exitsOf,plainExit,destField,routeExit,destLine,pickLane,TOWN,AID,svcAt,lifeInit,lifeStep,emit,rmStatic,inZone,AIR,wbAt,skyAt,clockStep,HOLD,BIKES:[],LOTS:[]};
G.RWS=RWS;if(typeof module!=="undefined")module.exports=RWS;
})(typeof window!=="undefined"?window:globalThis);
