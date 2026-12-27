/* rw_folk.js - Real World people, the rules (job 1224-1834): where everybody walks, waits, stands, chats and sits. Pure logic, no drawing (rw_people.js
   draws them), so Node can test it. Nobody can be hurt: they get out of the way of the player's car, and a last check keeps every car clear of them.
   Traffic does not know about them, so THEY do the waiting: at the kerb for the red light or a gap, and again on the way over. */
(function(){
"use strict";
const R=(typeof window!=="undefined"&&window.RWS)||(typeof require==="function"&&require("./rw_sim.js")),TAU=Math.PI*2,F={v:1};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI;},hyp=Math.hypot;
F.MODELS=12;   // how many different people the drawing has (the player is another one)

/* ---------- the pavement as a network: every side of a street has two ends; ends join round the corner or over the crossing ---------- */
F.net=function(W){if(W._folkNet)return W._folkNet;const N=W._folkNet={ends:[],side:W.side};
  const walk=(x,z)=>R.surfaceAt(W,x,z)==="walk"&&!R.blockedAt(W,x,z,0.34),clear=pts=>{for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(hyp(b[0]-a[0],b[1]-a[1])/0.8));for(let k=0;k<=n;k++)if(!walk(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n))return false;}return true;};
  W.side.forEach((sd,i)=>{sd.fi=i;const E=W.edges[sd.e];for(const k of[0,1]){const p=R.pathAt(sd.path,k?sd.path.len:0),n=W.nodes[k?E.b:E.a];N.ends.push({i:i*2+k,sd,k,E,n,x:p.x,z:p.z,out:[p.dx*(k?1:-1),p.dz*(k?1:-1)],links:[]});}});
  const at=new Map();N.ends.forEach(e=>{if(!at.has(e.n.i))at.set(e.n.i,[]);at.get(e.n.i).push(e);e.ang=Math.atan2(e.x-e.n.x,e.z-e.n.z);});
  at.forEach(L=>{L.sort((a,b)=>a.ang-b.ang);L.forEach((a,q)=>{const b=L[(q+1)%L.length];if(a===b||(L.length===2&&q===1))return;
    if(a.E===b.E&&a.sd!==b.sd){if(a.E.cls==="hwy"||a.E.hw>12)return;
      // over the road, on the painted stripes (2.2 m nearer to the junction than the end of the pavement path)
      const c0=[a.x+a.out[0]*2.2,a.z+a.out[1]*2.2],c1=[b.x+b.out[0]*2.2,b.z+b.out[1]*2.2],w=hyp(c1[0]-c0[0],c1[1]-c0[1]),kb=a.E.sw*0.5+0.0,ux=(c1[0]-c0[0])/w,uz=(c1[1]-c0[1])/w;
      const k0=[c0[0]+ux*(kb-0.7),c0[1]+uz*(kb-0.7)],k1=[c1[0]-ux*(kb-0.7),c1[1]-uz*(kb-0.7)];if(!walk(...c0)||!walk(...c1)||!walk(...k0)||!walk(...k1))return;
      for(let t=0;t<=w;t+=1)if(R.blockedAt(W,c0[0]+ux*t,c0[1]+uz*t,0.4))return;
      const mk=(p,q,cp,cq,kp,kq)=>({to:q,cross:{E:a.E,n:a.n,ns:Math.abs(a.out[1])>Math.abs(a.out[0]),k0:kp,k1:kq,w:w-2*(kb-0.7)},pts:[[p.x,p.z],cp,kp,kq,cq,[q.x,q.z]]});
      a.links.push(mk(a,b,c0,c1,k0,k1));b.links.push(mk(b,a,c1,c0,k1,k0));return;}
    if(a.E===b.E)return;
    // round the corner (or straight on past a side street that has no road there)
    const d=a.out[0]*b.out[1]-a.out[1]*b.out[0];let pts=[[a.x,a.z],[b.x,b.z]];if(Math.abs(d)>0.3){const t=((b.x-a.x)*b.out[1]-(b.z-a.z)*b.out[0])/d,c=[a.x+a.out[0]*t,a.z+a.out[1]*t];if(t>0&&t<14)pts=[[a.x,a.z],[c[0]-a.out[0]*0.9,c[1]-a.out[1]*0.9],[c[0]-b.out[0]*0.9,c[1]-b.out[1]*0.9],[b.x,b.z]];}
    if(!clear(pts))return;a.links.push({to:b,pts});b.links.push({to:a,pts:pts.slice().reverse()});});});
  N.crossings=N.ends.reduce((s,e)=>s+e.links.filter(l=>l.cross).length,0)/2;N.corners=N.ends.reduce((s,e)=>s+e.links.filter(l=>!l.cross).length,0)/2;return N;};
const sidePts=(sd,k)=>k?sd.path.pts:sd.path.pts.slice().reverse();   // k = the end we walk to

F.init=function(W,o){o=o||{};return{list:[],folk:1,n:o.n==null?20:o.n,r:R.rng(o.seed||5),hits:0,pushes:0,minGap:1e9,dodges:0,id:1,t:0,first:1,avail:null,crossed:0,waited:0,chats:0,sits:0,carTouch:0,minCar:1e9};};
/* who: somebody who is not already nearby */
function pickModel(PD,x,z){const M=PD.avail||[...Array(F.MODELS).keys()],r=PD.r;let best=null,bs=-1e9;for(const m of M){let s=r()*0.5;for(const q of PD.list)if(q.m===m){const d=hyp(q.x-x,q.z-z);s-=(d<20?60:0)+30/Math.max(6,d)+1;}if(s>bs){bs=s;best=m;}}return best==null?0:best;}
function person(PD,x,z,yaw){const r=PD.r,m=pickModel(PD,x,z),p={id:PD.id++,m,kind:m%6,x,z,yaw,v:0,yr:0,sp:1.2+r()*0.3,size:0.965+r()*0.06,tint:r(),st:"walk",t:0,s:0,lat:0,dodge:0,dx:0,dz:0,wave:0,ph:r()*6,moving:false,side:null,dir:1,sit:0,act:"idle",off:0,offT:r()*0.15,think:8+r()*20,stuck:0};PD.list.push(p);return p;}
function onSide(PD,p,sd,s,dir){p.side=sd;p.dir=dir;p.end=null;const pts=sidePts(sd,dir>0?1:0);p.path=R.makePath(pts);p.s=dir>0?s:sd.path.len-s;p.k=dir>0?1:0;p.cross=null;p.lat=(PD.r()-0.5)*1.3;}
function nearPt(p){const q=R.pathAt(p.path,p.s);return q;}
F.spawn=function(PD,W,cx,cz,view){F.net(W);const r=PD.r,near=PD.first;for(let t=0;t<8;t++){const a=r()*TAU,rad=near?9+r()*r()*110:62+r()*70,x=cx+Math.sin(a)*rad,z=cz+Math.cos(a)*rad;
    const S=W.sideH.query(x-30,z-30,x+30,z+30,[],++F.qs);if(!S.length)continue;const sd=S[Math.floor(r()*S.length)];if(sd.path.len<10)continue;
    let s=0,bd=1e9;for(let q=0;q<=sd.path.len;q+=4){const u=R.pathAt(sd.path,q),d=hyp(u.x-x,u.z-z);if(d<bd){bd=d;s=q;}}if(r()<0.4&&sd.path.len>40){const e=r()<0.5?3+r()*22:sd.path.len-3-r()*22,u=R.pathAt(sd.path,e);if(hyp(u.x-cx,u.z-cz)<140)s=e;}/* more people near the corners */s=clamp(s,1,sd.path.len-1);
    const p=R.pathAt(sd.path,s),d=hyp(p.x-cx,p.z-cz);if(d<(near?7:52)||d>150||R.blockedAt(W,p.x,p.z,0.5)||R.surfaceAt(W,p.x,p.z)!=="walk"||PD.list.some(q=>hyp(q.x-p.x,q.z-p.z)<2.2))continue;
    if(!near&&view&&d<95){const f=[Math.sin(view.yaw),Math.cos(view.yaw)];if(((p.x-view.x)*f[0]+(p.z-view.z)*f[1])/Math.max(1,d)>0.2)continue;}   // never appear in front of the player
    const k=r(),dir=r()<0.5?1:-1,o=[-p.dz*sd.n,p.dx*sd.n],E=W.edges[sd.e];   // o = away from the road
    if(k<0.14){const B=W.furn.filter(f=>f.k==="bench"&&!f._sit&&!f.kd&&Math.abs(f.x-p.x)+Math.abs(f.z-p.z)<60&&hyp(f.x-cx,f.z-cz)>(near?7:52)&&R.surfaceAt(W,f.x,f.z)==="walk");if(B.length){const f=B[Math.floor(r()*B.length)],q=person(PD,f.x,f.z,F.benchYaw(f)),b=nearest(W,f.x,f.z);if(b){onSide(PD,q,b.sd,b.s,dir);f._sit=q.id;q.bench=f;q.st="sit";q.sit=1;q.act=r()<0.35?"text":"idle";q.t=30+r()*70;PD.sits++;return q;}PD.list.pop();}}
    if(k<0.44){const off=E.sw*0.5-0.75,x0=p.x+o[0]*off,z0=p.z+o[1]*off;if(freeSpot(PD,W,x0,z0)){const q=person(PD,x0,z0,Math.atan2(-o[0],-o[1])+(r()-0.5)*1.2);onSide(PD,q,sd,s,dir);
        if(k<0.30){const y=Math.atan2(p.dx,p.dz)+(r()-0.5)*0.6,x1=x0+Math.sin(y)*1.12,z1=z0+Math.cos(y)*1.12;if(PD.list.length<PD.n&&freeSpot(PD,W,x1,z1,q)){const g=person(PD,x1,z1,y+Math.PI);onSide(PD,g,sd,s,-dir);q.yaw=y;chat(PD,q,g);return q;}}
        q.st="stand";q.act=r()<0.6?"text":"idle";q.t=14+r()*30;q.face=q.yaw;return q;}}
    const q=person(PD,p.x,p.z,Math.atan2(p.dx*dir,p.dz*dir));onSide(PD,q,sd,s,dir);q.v=q.sp;const u=nearPt(q);q.x=u.x-u.dz*q.lat;q.z=u.z+u.dx*q.lat;if(R.blockedAt(W,q.x,q.z,0.36)){q.lat=0;q.x=u.x;q.z=u.z;}return q;}
  return null;};F.qs=7e8;
F.benchYaw=f=>f.yaw+(F.benchFlip?Math.PI:0);
function nearest(W,x,z){let b=null,bd=9;for(const sd of W.sideH.query(x-12,z-12,x+12,z+12,[],++F.qs))for(let s=0;s<=sd.path.len;s+=1){const u=R.pathAt(sd.path,s),d=hyp(u.x-x,u.z-z);if(d<bd){bd=d;b={sd,s};}}return b;}
function freeSpot(PD,W,x,z,not){return R.surfaceAt(W,x,z)==="walk"&&!R.blockedAt(W,x,z,0.42)&&!PD.list.some(q=>q!==not&&hyp(q.x-x,q.z-z)<1.0);}
function chat(PD,a,b){a.st=b.st="chat";a.mate=b.id;b.mate=a.id;a.face=Math.atan2(b.x-a.x,b.z-a.z);b.face=a.face+Math.PI;a.t=b.t=25+PD.r()*45;a.act="talk";b.act="listen";a.sw=b.sw=4+PD.r()*5;PD.chats++;}

/* ---------- where a car will be t seconds from now (along its route) ---------- */
function carAt(c,t){const v=c.v>0.3?c.v:0;let d=v*t+(v?0.5*Math.min(1.6,t*0.6)*t:0),P=c.piece,s=c.s;if(!P)return{x:c.x+Math.sin(c.yaw)*c.v*t,z:c.z+Math.cos(c.yaw)*c.v*t,yaw:c.yaw};
  for(let k=0;k<3;k++){if(s+d<=P.path.len||!P)break;const nx=P.kind===1?P.to:(k===0?c.plan&&c.plan[0]:null);if(!nx)break;d-=P.path.len-s;s=0;P=nx;}
  const q=R.pathAt(P.path,Math.min(P.path.len,s+d));return{x:q.x,z:q.z,yaw:Math.atan2(q.dx,q.dz)};}
const boxD=(c,q,x,z,m)=>R.boxDist(q.x,q.z,q.yaw,c.len/2,c.w/2,x,z)<m;
/* walking on from (x,z) along (ux,uz) at speed v: does a car come through here within T seconds? */
function conflict(cars,x,z,ux,uz,v,T,delay,L){for(const c of cars){const d=hyp(c.x-x,c.z-z);if(d>18+Math.abs(c.v)*(T+1))continue;for(let t=0.2;t<=T;t+=0.3){const m=Math.min(L==null?1e9:L,Math.max(0,t-(delay||0))*v),q=carAt(c,t);if(boxD(c,q,x+ux*m,z+uz*m,0.75+t*0.05))return true;}}return false;}
function mayCross(PD,W,p,cars){const C=p.cross,dx=C.k1[0]-p.x,dz=C.k1[1]-p.z,w=hyp(dx,dz),T=w/p.sp+0.8;
  if(C.n.sig){const ph=(W.t+C.n.sig.off)%24,red=C.ns?ph-10:(ph-22+24)%24;if(red<0.4||red>14-T-0.6||(C.ns&&ph<10))return false;}
  return!conflict(cars,p.x,p.z,dx/w,dz/w,p.sp,T+0.6,0.5,w);}

/* ---------- one step for everybody ---------- */
F.step=function(PD,W,dt,ctx){ctx=ctx||{};const car=ctx.car,cx=ctx.cx,cz=ctx.cz,wk=ctx.walker,L=PD.list;PD.t+=dt;if(dt<=0)return;F.net(W);
  for(let i=L.length-1;i>=0;i--){const p=L[i];if(hyp(p.x-cx,p.z-cz)>168||p.gone)drop(PD,p);}
  if(!L.length)PD.first=1;let k=0;while(L.length<PD.n&&k++<(PD.first?40:2))F.spawn(PD,W,cx,cz,ctx.view);PD.first=0;
  const spec=car&&(R.RW_CARS[car.id]||R.RW_CARS.suv),cv=car?Math.abs(car.v):0,cars=(ctx.cars||[]).slice(),solid=[];
  const pc=ctx.parked||car;if(pc){const s=R.RW_CARS[pc.id]||R.RW_CARS.suv,o={x:pc.x,z:pc.z,yaw:pc.yaw,v:pc.v||0,len:s.len,w:s.w,me:1};cars.push(o);solid.push(o);}
  const fil=PD.fil||(PD.fil=[]);
  for(const p of L.slice()){if(!L.includes(p))continue;if(!p.path){adopt(PD,W,p);if(!p.path){p.gone=1;continue;}}
    // the player's car comes this way: get clear, fast
    if(car&&cv>3.6){const f=[Math.sin(car.yaw),Math.cos(car.yaw)],rx=p.x-car.x,rz=p.z-car.z,al=(rx*f[0]+rz*f[1])*Math.sign(car.v||1),lat=rx*f[1]-rz*f[0];
      if(al>-spec.len/2-1&&al<Math.max(9,cv*1.6)+spec.len/2&&Math.abs(lat)<spec.w/2+(p.st==="walk"||p.st==="cross"?1.7:1.1)){if(p.dodge<=0)PD.dodges++;p.dodge=Math.max(p.dodge,0.7);const sg=p.dside&&p.dodge>0?p.dside:Math.sign(lat)||1;p.dside=sg;p.dx=f[1]*sg;p.dz=-f[0]*sg;p.wave=2.0;if(p.st==="sit")leave(PD,p,true);}}
    const x0=p.x,z0=p.z,y0=p.yaw;
    if(p.dodge>0){p.dodge-=dt;const sp=car&&cv>3.6?5.0:p.dsp||5.0;let nx=p.x+p.dx*sp*dt,nz=p.z+p.dz*sp*dt;const o=R.pushOut(W,nx,nz,0.3);nx+=o.px;nz+=o.pz;if(R.inWaterXZ?R.inWaterXZ(W,nx,nz):R.surfaceAt(W,nx,nz)==="water"){nx=p.x;nz=p.z;}p.x=nx;p.z=nz;p.v+=(Math.min(4.2,hyp(nx-x0,nz-z0)/dt)-p.v)*Math.min(1,dt*9);turn(p,Math.atan2(p.dx,p.dz),dt,9);p.sit=0;if(p.dodge<=0){p.dside=0;p.dsp=0;if(p.st!=="cross")leave(PD,p);p.t=0;}}
    else act(PD,W,p,dt,cars,solid,wk,ctx);
    p.wave=Math.max(0,p.wave-dt);
    // nobody inside anybody else
    if(p.st!=="sit"){for(const q of L)if(q!==p){const dx=p.x-q.x,dz=p.z-q.z,d=hyp(dx,dz);if(d<0.52){const m=(0.52-d)*Math.min(1,dt*8),a=d>0.01?dx/d:Math.sin(p.id),b=d>0.01?dz/d:Math.cos(p.id);p.x+=a*m;p.z+=b*m;}}
      if(wk){const dx=p.x-wk.x,dz=p.z-wk.z,d=hyp(dx,dz);if(d<0.62&&d>0.001){const m=0.62-d,mv=Math.min(m*(p.st==="chat"||p.st==="stand"?0.15:0.5),1.6*dt);p.x+=dx/d*mv;p.z+=dz/d*mv;wk.x-=dx/d*(m-mv);wk.z-=dz/d*(m-mv);const o=R.pushOut(W,wk.x,wk.z,0.32);wk.x+=o.px;wk.z+=o.pz;}}
      const o=R.pushOut(W,p.x,p.z,0.3),d=hyp(o.px,o.pz),m=p.dodge>0?1:Math.min(1,1.4*dt/Math.max(d,1e-4));p.x+=o.px*m;p.z+=o.pz*m;}
    else if(wk){const dx=wk.x-p.x,dz=wk.z-p.z,d=hyp(dx,dz);if(d<0.7&&d>0.001){wk.x+=dx/d*(0.7-d);wk.z+=dz/d*(0.7-d);}}
    // last check: every car keeps clear (they are simply moved to its side)
    for(const c of cars){const g0=c.me?0.6:0.5;if(Math.abs(c.x-p.x)>8||Math.abs(c.z-p.z)>8)continue;const d=R.boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p.x,p.z);if(c.me&&car)PD.minGap=Math.min(PD.minGap,d);
      if(d<g0&&(c.me||p.st!=="sit")){const s=Math.sin(c.yaw),co=Math.cos(c.yaw),rx=p.x-c.x,rz=p.z-c.z,ll=rx*co-rz*s,lf=rx*s+rz*co;let nx,nz;if(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2||Math.abs(c.v)>1){const sg=Math.sign(ll)||1,nl=sg*(c.w/2+g0+0.08);nx=c.x+co*nl+s*lf;nz=c.z-s*nl+co*lf;}else{const sg=Math.sign(lf)||1,nf=sg*(c.len/2+g0+0.02);nx=c.x+co*ll+s*nf;nz=c.z-s*ll+co*nf;}
        const far=hyp(nx-p.x,nz-p.z),m=c.me&&cv>3.6||d<0.12?1:Math.min(1,3.2*dt/Math.max(far,1e-3));p.x+=(nx-p.x)*m;p.z+=(nz-p.z)*m;const o=R.pushOut(W,p.x,p.z,0.3);p.x+=o.px;p.z+=o.pz;PD.pushes++;}
      const d2=R.boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p.x,p.z);PD.minCar=Math.min(PD.minCar,d2);if(d2<(c.me&&car?0.3:0.06)&&p.st!=="sit"){drop(PD,p);PD.clear=(PD.clear||0)+1;break;}}   // squeezed between a car and a wall: they are simply out of the way
    const mv=hyp(p.x-x0,p.z-z0)/dt;p.real=mv;p.moving=mv>0.15;p.ph+=dt*(p.dodge>0?9:mv*4.2);p.yr=wrap(p.yaw-y0)/dt;}};
function drop(PD,p){const i=PD.list.indexOf(p);if(i>=0)PD.list.splice(i,1);if(p.bench){p.bench._sit=0;p.bench=null;}if(p.mate){const q=PD.list.find(o=>o.id===p.mate);if(q){q.mate=0;q.t=Math.min(q.t,1+PD.r()*2);}}}
F.drop=drop;
/* people put in by a test (or an old save) without a route: give them one */
function adopt(PD,W,p){F.net(W);if(!p.side)return;Object.assign(p,Object.assign({id:PD.id++,m:pickModel(PD,p.x,p.z),sp:p.v||1.35,size:1,tint:PD.r(),st:"walk",t:0,sit:0,act:"idle",off:0,offT:0,think:20,stuck:0,yr:0},p));onSide(PD,p,p.side,p.s||0,p.dir||1);}
function turn(p,want,dt,max){const e=wrap(want-p.yaw),r=clamp(e*5,-max,max);p._w=(p._w||0)+(r-(p._w||0))*Math.min(1,dt*(max>5?20:9));p.yaw=wrap(p.yaw+p._w*dt);return e;}
function leave(PD,p,now){if(p.bench){if(now||p.sit<=0){p.bench._sit=0;p.bench=null;}}if(p.mate){const q=PD.list.find(o=>o.id===p.mate);p.mate=0;if(q&&q.st==="chat"){q.mate=0;q.t=Math.min(q.t,0.6+PD.r()*1.6);}}p.st="walk";p.goal=null;p.act="idle";p.think=12+PD.r()*25;p.stuck=0;}
/* the next piece of the way, glued on before the end is reached so nobody stops at a joint */
function extend(PD,W,p){const N=F.net(W);if(p.path.len-p.s>3.5||p.cross)return;const r=PD.r;
  let end=p.link?p.link.to:N.ends[p.side.fi*2+p.k],sd,pts;const old=[];for(const q of p.path.pts)old.push(q);
  if(p.link){// arrived on the next pavement: walk along it, away from the junction
    sd=end.sd;p.side=sd;p.k=end.k?0:1;p.link=null;p.dir=p.k?1:-1;pts=sidePts(sd,p.k);}
  else{const tw=PD.list.filter(q=>q!==p&&q.m===p.m);let L=end.links.filter(l=>l.to.sd.path.len>8&&!tw.some(q=>hyp(q.x-l.to.x,q.z-l.to.z)<26));if(!L.length){p.k=p.k?0:1;p.dir*=-1;p.uturn=1;p.path=R.makePath(sidePts(p.side,p.k));p.s=clamp(p.path.len-p.s,0,p.path.len);p.lat=-p.lat;return;}
    const c=L.filter(l=>l.cross),o=L.filter(l=>!l.cross);const l=c.length&&(r()<0.62||!o.length)&&p.noX!==end.i?c[Math.floor(r()*c.length)]:o.length?o[Math.floor(r()*o.length)]:null;
    if(!l){p.k=p.k?0:1;p.dir*=-1;p.path=R.makePath(sidePts(p.side,p.k));p.s=clamp(p.path.len-p.s,0,p.path.len);p.lat=-p.lat;return;}
    p.link=l;pts=l.pts;}
  // drop what lies behind, add what comes next
  const P=p.path,cut=[];const q=R.pathAt(P,p.s);cut.push([q.x,q.z]);for(let i=0;i<P.pts.length;i++)if(P.cum[i]>p.s+0.05)cut.push(P.pts[i]);let last=cut[cut.length-1];for(const w of pts)if(hyp(w[0]-last[0],w[1]-last[1])>0.05){cut.push(w);last=w;}
  if(cut.length<2)cut.push([q.x+q.dx,q.z+q.dz]);p.path=R.makePath(cut);p.s=0;
  if(p.link&&p.link.cross){const C=p.link.cross;let s=0;for(let i=0;i<p.path.pts.length;i++)if(p.path.pts[i]===C.k0)s=p.path.cum[i];p.cross=Object.assign({s0:s,s1:s+C.w,go:0,w8:0},C);}}
function act(PD,W,p,dt,cars,solid,wk,ctx){const r=PD.r;
  if(p.st==="stand"||p.st==="chat"){p.t-=dt;p.v+=(0-p.v)*Math.min(1,dt*6);let f=p.face;const m=p.mate&&PD.list.find(q=>q.id===p.mate);if(p.st==="chat"){if(m){f=Math.atan2(m.x-p.x,m.z-p.z);p.sw-=dt;if(p.sw<=0&&p.act==="talk"){p.act="listen";m.act="talk";p.sw=m.sw=4+r()*6;}}else p.t=Math.min(p.t,2);}
    if(Math.abs(wrap(f-p.yaw))>(p.fix?0.5:0.12)){p.fix=0;turn(p,f,dt,2.4);}else{p._w=0;p.fix=1;}if(p.t<=0){p.fix=0;leave(PD,p);}return;}
  if(p.st==="sit"){p.t-=dt;p.v=0;const f=F.benchYaw(p.bench);if(p.t>0){p.sit=Math.min(1,p.sit+dt/1.5);p.yaw=wrap(p.yaw+wrap(f-p.yaw)*Math.min(1,dt*6));}else{p.act="idle";p.sit=Math.max(0,p.sit-dt/1.4);}const e=p.sit*p.sit*(3-2*p.sit),b=p.bench,o=0.72*(1-e)+0.02;if(p.sit0){p.sit0[2]=Math.max(0,p.sit0[2]-dt/1.4);if(p.sit0[2]<=0)p.sit0=null;}const q=p.sit0?p.sit0[2]:0;p.x=b.x+Math.sin(f)*o+(q?p.sit0[0]*q:0);p.z=b.z+Math.cos(f)*o+(q?p.sit0[1]*q:0);if(p.t<=0&&p.sit<=0)leave(PD,p);return;}
  let tx,tz,vt=p.sp,free=false;
  if(p.st==="goto"){const g=p.goal,d=hyp(g.x-p.x,g.z-p.z);p.gt=(p.gt||0)+dt;const m=g.mate&&PD.list.find(q=>q.id===g.mate);if(p.gt>9||(g.mate&&(!m||m.st!=="stand"))||(g.bench&&g.bench._sit!==p.id)){if(g.bench&&g.bench._sit===p.id)g.bench._sit=0;leave(PD,p);return;}
    if(d<0.22||(d<0.6&&p.gt>5)){p.v+=(0-p.v)*Math.min(1,dt*7);if(p.v>0.03){p.x+=Math.sin(p.yaw)*p.v*dt;p.z+=Math.cos(p.yaw)*p.v*dt;}const e=turn(p,g.yaw,dt,2.6);if(Math.abs(e)<0.15){p._w=0;if(g.bench){p.st="sit";p.sit=0;p.bench=g.bench;p.t=25+r()*60;p.act=r()<0.4?"text":"idle";p.sit0=[p.x-g.bench.x-Math.sin(g.yaw)*0.74,p.z-g.bench.z-Math.cos(g.yaw)*0.74,1];PD.sits++;}else if(m){m.fix=0;chat(PD,m,p);}else{p.st="stand";p.face=g.yaw;p.t=10+r()*26;p.act=g.act;}p.goal=null;}return;}
    tx=g.x;tz=g.z;vt=Math.min(p.sp,Math.sqrt(2*0.8*Math.max(0,d-0.1))+0.12);free=true;}
  else{extend(PD,W,p);const q=nearPt(p),al=(p.x-q.x)*q.dx+(p.z-q.z)*q.dz;p.ho=Math.max(0,(p.ho||0)-dt);p.s=clamp(p.s+clamp(al,p.ho>0?0:-0.3,0.4),0,p.path.len);
    const C=p.cross,lat=C&&p.s>C.s0-2.5&&p.s<C.s1+2?clamp(p.lat,-0.9,0.9):p.lat,a=nearPt(p),look=1.5,b=R.pathAt(p.path,Math.min(p.path.len,p.s+look));tx=b.x-b.dz*lat;tz=b.z+b.dx*lat;if(p.path.len-p.s<look*0.7){tx+=b.dx*look;tz+=b.dz*look;}
    /* a sharp corner: the point ahead is where they already stand, so go on round it */if(hyp(tx-p.x,tz-p.z)<0.8&&!(C&&!C.go&&p.s>C.s0-0.3)){p.ho=1.5;p.s=Math.min(p.path.len,p.s+dt*1.3);}
    if(C){if(p.s>=C.s1){p.cross=null;p.st="walk";PD.crossed++;p.noX=null;}
      else if(!C.go){const d=C.s0-p.s;if(d<2.6){C.chk=(C.chk||0)-dt;if(C.chk<=0){C.chk=0.25;if(d<1.6&&mayCross(PD,W,p,cars)){C.go=1;p.st="cross";}}}
        if(!C.go){vt=Math.min(vt,Math.sqrt(2*0.75*Math.max(0,d-0.05)));if(d<0.35){vt=0;C.w8+=dt;if(!C.cnt){C.cnt=1;PD.waited++;}p.st="wait";
            if(C.w8>45){const L=p.link;p.cross=null;p.link=null;p.st="walk";p.noX=F.net(W).ends[p.side.fi*2+p.k].i;p.k=p.k?0:1;p.dir*=-1;p.path=R.makePath([[p.x,p.z]].concat(L.pts.slice(0,2).reverse(),sidePts(p.side,p.k).slice(1)));p.s=0;return;}}}}
      if(C.go){// on the road: look both ways the whole time
        C.look=(C.look||0)-dt;if(C.look<=0){C.look=0.12;const ux=(C.k1[0]-C.k0[0])/C.w,uz=(C.k1[1]-C.k0[1])/C.w,left=C.s1-p.s,done=p.s-C.s0;const ok=(v,bk)=>!conflict(cars,p.x,p.z,bk?-ux:ux,bk?-uz:uz,v,3.6,0,bk?done:left+0.6);C.v=ok(p.sp)?p.sp:ok(2.7)?2.7:ok(0)?0:ok(0.9,1)?-1.5:3.3;if(C.v===0)PD.held=(PD.held||0)+1;}
        vt=C.v;if(vt<0){p.v+=(-0.9-p.v)*Math.min(1,dt*5);p.x+=Math.sin(p.yaw)*p.v*dt;p.z+=Math.cos(p.yaw)*p.v*dt;return;}}}
    else{p.st="walk";
      // two of the same person never meet: one of them has forgotten something and turns round
      p.tw=(p.tw||r())-dt;if(p.tw<=0){p.tw=0.6;if(!p.link){const q=PD.list.find(q=>q!==p&&q.m===p.m&&hyp(q.x-p.x,q.z-p.z)<28);if(q&&(q.x-p.x)*Math.sin(p.yaw)+(q.z-p.z)*Math.cos(p.yaw)>2){p.k=p.k?0:1;p.dir*=-1;const u=R.pathAt(p.path,p.s),b=nearest(W,p.x,p.z);if(b&&b.sd===p.side){onSide(PD,p,b.sd,b.s,p.dir);p.lat=-p.lat;p.tw=6;return;}p.k=p.k?0:1;p.dir*=-1;}}}
      // a reason to stop: a bench, a friend, a phone
      p.think-=dt;if(p.think<=0&&!p.link&&!PD.list.some(q=>q!==p&&q.m===p.m&&hyp(q.x-p.x,q.z-p.z)<20)){p.think=16+r()*30;const E=W.edges[p.side.e],k=r(),o=[-a.dz*p.side.n*p.dir,a.dx*p.side.n*p.dir];
        const f=k<0.5&&W.furn.find(f=>f.k==="bench"&&!f._sit&&!f.kd&&hyp(f.x-p.x,f.z-p.z)<9);if(f){const y=F.benchYaw(f),gx=f.x+Math.sin(y)*0.8,gz=f.z+Math.cos(y)*0.8;if(!PD.list.some(q=>q!==p&&hyp(q.x-gx,q.z-gz)<0.9)){f._sit=p.id;p.st="goto";p.gt=0;p.goal={x:gx,z:gz,yaw:y,bench:f};return;}}
        const m=k<0.75&&PD.list.find(q=>q!==p&&q.m!==p.m&&q.st==="stand"&&q.act==="idle"&&q.t>4&&hyp(q.x-p.x,q.z-p.z)<7);if(m){const y=Math.atan2(p.x-m.x,p.z-m.z),gx=m.x+Math.sin(y)*1.1,gz=m.z+Math.cos(y)*1.1;if(freeSpot(PD,W,gx,gz,p)){p.st="goto";p.gt=0;p.goal={x:gx,z:gz,yaw:y+Math.PI,mate:m.id};return;}}
        if(k>0.45){const q=R.pathAt(p.path,Math.min(p.path.len,p.s+2.4)),n=E.sw*0.5-0.75,gx=q.x+o[0]*n,gz=q.z+o[1]*n;if(freeSpot(PD,W,gx,gz,p)){p.st="goto";p.gt=0;p.goal={x:gx,z:gz,yaw:Math.atan2(-o[0],-o[1])+(r()-0.5)*0.9,act:r()<0.6?"text":"idle"};return;}}}}}
  // pick the clearest way: straight on, or a little to one side (right first, like everybody)
  let want=Math.atan2(tx-p.x,tz-p.z);p.offT-=dt;if(p.offT<=0){p.offT=0.13+r()*0.05;let best=0,bs=1e9;const on=p.st==="cross";
    for(const o of[0,-0.3,0.3,-0.62,0.62,-1.0,1.0,-1.45,1.45]){let c=Math.abs(o)*0.55+(o>0?0.03:0)+Math.abs(o-p.off)*0.12;const y=want+o,ux=Math.sin(y),uz=Math.cos(y);
      for(const d of[0.55,1.1,1.8]){const x=p.x+ux*d,z=p.z+uz*d;if(R.blockedAt(W,x,z,0.33))c+=2.6-d*0.8;else if(!on&&d>1&&!p.cross&&R.surfaceAt(W,x,z)==="road")c+=1.6;for(const s of solid)if(R.boxDist(s.x,s.z,s.yaw,s.len/2,s.w/2,x,z)<0.62)c+=3-d*0.8;}
      for(const q of PD.list)if(q!==p&&(!p.goal||q.id!==p.goal.mate)){if(Math.abs(q.x-p.x)>6||Math.abs(q.z-p.z)>6)continue;c+=near(p,q,ux,uz,vt);}if(wk)c+=near(p,wk,ux,uz,vt)*1.3;if(c<bs){bs=c;best=o;}}
    p.off=best;p.jam=bs;}
  want+=p.off;const e=turn(p,want,dt,p.v<0.4?3.0:2.4),ae=Math.abs(e);let v=vt*(ae>1.1?0.12:ae>0.35?1-(ae-0.35)*0.95:1);if(p.jam>2.4)v=Math.min(v,0.35);
  const acc=v>p.v?1.15:1.7;p.v+=clamp(v-p.v,-acc*dt*(p.st==="cross"?1.8:1),acc*dt*(p.st==="cross"&&v>2?2.2:1));if(p.v<0.02&&v<0.02)p.v=0;
  p.x+=Math.sin(p.yaw)*p.v*dt;p.z+=Math.cos(p.yaw)*p.v*dt;
  // really stuck (boxed in by a parked car, say): go back the other way
  if(p.st==="walk"&&(p.real||0)<0.2){p.stuck+=dt;if(p.stuck>5){p.stuck=0;p.link=null;p.cross=null;const b=nearest(W,p.x,p.z);if(b)onSide(PD,p,b.sd,b.s,-p.dir||1);else p.gone=1;}}else p.stuck=Math.max(0,p.stuck-dt*2);
  if(p.st==="walk"&&!p.cross){const q=nearPt(p);if(hyp(q.x-p.x,q.z-p.z)>7){const b=nearest(W,p.x,p.z);p.link=null;if(b)onSide(PD,p,b.sd,b.s,p.dir||1);else p.gone=1;}}}
/* how close will these two pass in the next 2.4 s */
function near(p,q,ux,uz,v){const qv=q.real==null?q.v||0:Math.min(q.v||0,2),qx=Math.sin(q.yaw)*qv,qz=Math.cos(q.yaw)*qv;let m=1e9,tm=0;for(let t=0.3;t<=2.4;t+=0.3){const d=hyp(p.x+ux*v*t-q.x-qx*t,p.z+uz*v*t-q.z-qz*t);if(d<m){m=d;tm=t;}}return m<0.8?(0.8-m)*2.6*(1.2-tm*0.25):0;}
if(typeof window!=="undefined")window.RWF=F;if(typeof module!=="undefined"&&module.exports)module.exports=F;
})();
