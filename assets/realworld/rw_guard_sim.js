/* rw_guard_sim.js - security guards, the rules (job 1226-1724). One to four people who walk around the player, go along beside a slow car, step into their own car when it gets
   faster and step out again when it slows down. Unarmed people in plain clothes with SECURITY on them; they only stand, walk, wave and make room. Nothing is drawn here.
   They are never in the list of walkers or cars, so nothing in the city can hit them or be hit by them. Their car runs along the very line the player drove, so it can always get through. */
(function(G){"use strict";
const R=G.RWS||require("./rw_sim.js"),Qy=()=>G.RWQ||require("./rw_quest_sim.js");
const RWG={v:1,MAX:4,RUN:5.2,CAR:{len:4.7,w:1.86},inside:[]},hyp=Math.hypot,wrap=R.angWrap,cl=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2;
/* side (+ = left of the way you face), ahead */
const FORM=RWG.FORM={1:[[-1.25,-0.75]],2:[[-1.35,-0.45],[1.35,-0.45]],3:[[-1.35,-0.6],[1.35,-0.6],[-1.25,1.45]],4:[[-1.25,1.45],[1.25,1.45],[-1.55,-0.6],[1.55,-0.6]]};
const ESC={1:[[-1,0.25]],2:[[-1,0.2],[1,0.2]],3:[[-1,0.27],[1,0.2],[-1,-0.27]],4:[[-1,0.27],[1,0.27],[-1,-0.27],[1,-0.27]]};   // beside the car: side, part of its length
/* an inside tester: f(ctx,x,z) -> 0 no, 1 inside, 2 inside a place where they always wait at the door */
const inn=(c,x,z)=>{let k=0;for(const f of RWG.inside)k=Math.max(k,f(c,x,z)||0);return k;};RWG.isIn=inn;
RWG.load=s=>({v:1,n:s&&s.n>=1&&s.n<=4?s.n|0:2,on:s&&s.on?1:0,door:s&&s.door==="in"?"in":"out",day:s&&+s.day||0,paid:s&&+s.paid||0});
RWG.dump=g=>({v:1,n:g.n,on:g.on,door:g.door,day:g.day,paid:g.paid});
RWG.make=s=>Object.assign(RWG.load(s),{mode:"off",a:[],car:null,trail:[],t:0,hd:0,xo:[],log:{board:0,alight:0,moved:0,jump:0,far:0},slowT:0,fastT:0,waitT:0,lastSw:-9});

const free=(W,x0,z0,x1,z1,r)=>{const d=hyp(x1-x0,z1-z0),n=Math.max(1,Math.ceil(d/0.45));for(let i=1;i<=n;i++)if(R.blockedAt(W,x0+(x1-x0)*i/n,z0+(z1-z0)*i/n,r))return false;return true;};
const wet=(W,x,z)=>R.surfaceAt(W,x,z)==="water",okAt=(W,x,z,r)=>!R.blockedAt(W,x,z,r)&&!wet(W,x,z);
const seen=(c,x,z)=>c.view?c.view(x,z):hyp(x-c.me.x,z-c.me.z)<60;
const boxOf=(c,gap)=>({x:c.x,z:c.z,yaw:c.yaw,hl:c.len/2,hw:c.w/2,gap,v:c.v||0,keep:c.keep});
/* the nearest way out of a box: sideways first, so nobody is ever in front of a moving car */
function out(b,x,z){if(R.boxDist(b.x,b.z,b.yaw,b.hl,b.hw,x,z)>=b.gap)return null;const s=Math.sin(b.yaw),k=Math.cos(b.yaw),dx=x-b.x,dz=z-b.z;let l=dx*k-dz*s,f=dx*s+dz*k;const sl=b.hw+b.gap+0.02-Math.abs(l),sf=b.hl+b.gap+0.02-Math.abs(f);if(Math.abs(b.v)>0.8||sl<sf)l+=(l<0?-1:1)*sl;else f+=(f<0?-1:1)*sf;return[b.x+k*l+s*f,b.z-s*l+k*f];}

/* ================= coming, going ================= */
const guard=(g,i,x,z,yaw)=>({i,x,z,yaw,v:0,real:0,st:"on",off:0,offT:0,stk:0,seed:(i*0.37+0.21)%1,act:"idle",tx:x,tz:z,t:0});
/* somewhere near where nobody is looking, with a clear way to the player */
function spot(g,c,i){const m=c.me,W=c.W,b=c.cam?Math.atan2(c.cam.x-m.x,c.cam.z-m.z):m.yaw+Math.PI;
 for(let q=g.trail.length-1;q>=0;q--){const p=g.trail[q],d=hyp(p[0]-m.x,p[1]-m.z);if(d>7&&d<20&&!seen(c,p[0],p[1])&&okAt(W,p[0],p[1],0.35)&&!g.a.some(o=>hyp(o.x-p[0],o.z-p[1])<0.9))return p;}
 let alt=null;for(const d of[8,10,6.5,13,16,20,5.5])for(let k=0;k<9;k++){const y=b+(k%2?1:-1)*Math.ceil(k/2)*0.32+i*0.05,x=m.x+Math.sin(y)*(d+i*0.7),z=m.z+Math.cos(y)*(d+i*0.7);if(!okAt(W,x,z,0.4)||g.door==="out"&&inn(c,x,z)||g.a.some(o=>hyp(o.x-x,o.z-z)<0.9))continue;if(!free(W,x,z,m.x,m.z,0.33))continue;if(!seen(c,x,z))return[x,z];if(!alt||d>alt[2])alt=[x,z,d];}
 return alt||[m.x-Math.sin(m.yaw+i-1.5)*1.6,m.z-Math.cos(m.yaw+i-1.5)*1.6];}
RWG.call=function(g,c,n){if(n)g.n=cl(n|0,1,RWG.MAX);g.on=1;g.bye=0;g.t0=g.t;for(const a of g.a)if(a.st==="bye")a.st="on";
 if(g.mode==="off"||!g.a.length){g.a=[];g.trail=g.mode==="off"?[]:g.trail;g.hd=c.me.yaw;g.lastSw=g.t;g.mode=c.walk?"foot":"car";if(g.car&&g.car.bye)g.car=null;}
 if(!c.walk&&!g.car)carNew(g,c);fit(g,c);return g;};
/* as many people as asked for */
function fit(g,c){const live=()=>g.a.filter(a=>a.st!=="bye");while(live().length<g.n){const used=new Set(g.a.map(a=>a.i));let i=0;while(used.has(i))i++;if(i>7)break;
  if(!c.walk&&(g.mode==="car"||g.car&&!g.car.here)){const a=guard(g,i,g.car.x,g.car.z,g.car.yaw);a.st="in";g.a.push(a);}
  else{const p=spot(g,c,i),a=guard(g,i,p[0],p[1],Math.atan2(c.me.x-p[0],c.me.z-p[1]));a.in=1;g.a.push(a);}}
 const L=live();for(let k=L.length-1;k>=g.n;k--)bye(g,L[k]);live().forEach((a,k)=>a.k=k);}
RWG.fit=fit;
function bye(g,a){if(a.st==="in"){g.a.splice(g.a.indexOf(a),1);return;}a.st="bye";a.t=0;a.goal=null;}
RWG.dismiss=function(g,c){g.on=0;g.bye=1;for(const a of g.a.slice())bye(g,a);if(g.car&&!g.car.bye){g.car.bye=1;g.car.t=0;leavePath(g,c);}g.mode=g.a.length||g.car?"bye":"off";};
RWG.clear=function(g){g.a=[];g.car=null;g.mode="off";g.xo.length=0;};

/* ================= the line their car runs along ================= */
const last=C=>C.p[C.p.length-1],end=(C,c)=>last(C)[2];
function add(C,x,z){const q=last(C);if(!q){C.p.push([x,z,0]);return;}const d=hyp(x-q[0],z-q[1]);if(d<=0.05)return;const n=Math.ceil(d/2.5);for(let i=1;i<=n;i++)C.p.push([q[0]+(x-q[0])*i/n,q[1]+(z-q[1])*i/n,q[2]+d*i/n]);}
function at(C,s){const P=C.p;if(s<=P[0][2]){const a=P[0],b=P[1]||[a[0]+Math.sin(C.yaw),a[1]+Math.cos(C.yaw),a[2]+1],l=Math.max(b[2]-a[2],0.01),k=(s-a[2])/l;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];}
 let i=Math.min(P.length-1,Math.max(1,C.i||1));while(i<P.length-1&&P[i][2]<s)i++;while(i>1&&P[i-1][2]>s)i--;C.i=i;const a=P[i-1],b=P[i],k=cl((s-a[2])/Math.max(b[2]-a[2],0.01),0,1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];}
function put(C,W,dt){const f=at(C,C.s+1.35),b=at(C,C.s-1.35),d=hyp(f[0]-b[0],f[1]-b[1]);const y=d>0.4?Math.atan2(f[0]-b[0],f[1]-b[1]):C.yaw;const k=dt==null?1:1-Math.exp(-dt*(3+Math.abs(C.v)*1.2));C.yaw=wrap(C.yaw+wrap(y-C.yaw)*k);const m=[(f[0]+b[0])/2,(f[1]+b[1])/2];C.x=m[0]+Math.cos(C.yaw)*C.off;C.z=m[1]-Math.sin(C.yaw)*C.off;C.y=R.heightAt(W,C.x,C.z);}
/* a way along the streets from an empty bit of road that is out of view */
function carNew(g,c){const m=c.car,W=c.W,b=c.cam?Math.atan2(c.cam.x-m.x,c.cam.z-m.z):m.yaw+Math.PI;let best=null;
 for(const d of[60,80,105,135])for(let k=0;k<11&&!best;k++){const y=b+(k%2?1:-1)*Math.ceil(k/2)*0.28,q=R.nearestLanePoint(W,m.x+Math.sin(y)*d,m.z+Math.cos(y)*d,{noHwy:true});if(!q||hyp(q.x-m.x,q.z-m.z)<45||seen(c,q.x,q.z)||c.TR&&c.TR.cars.some(o=>hyp(o.x-q.x,o.z-q.z)<9))continue;const r=Qy().path(W,q.x,q.z,m.x,m.z,{hwy:1,yaw:q.yaw});if(!r||!r.right||r.right.length<2)continue;let L=0;for(let i=1;i<r.right.length;i++)L+=hyp(r.right[i][0]-r.right[i-1][0],r.right[i][1]-r.right[i-1][1]);if(L<420)best={q,r:r.right};}
 const C={id:1,type:"sedan",gd:1,piece:{i:0,cls:"own",kind:0,path:{len:1e9}},s:0,plan:[],res:null,len:RWG.CAR.len,w:RWG.CAR.w,col:g.col||0,bl:0,ind:0,offV:0,off:0,v:0,vdes:14,x:0,z:0,y:0,yaw:0,p:[],stk:0,hitT:0,here:0,t:0};
 if(best){C.yaw=best.q.yaw;add(C,best.q.x,best.q.z);for(const p of best.r)add(C,p[0],p[1]);while(C.p.length>1&&hyp(last(C)[0]-m.x,last(C)[1]-m.z)<4)C.p.pop();}
 else{C.yaw=m.yaw;for(let k=40;k>4;k-=4)add(C,m.x-Math.sin(m.yaw)*k,m.z-Math.cos(m.yaw)*k);C.poor=1;}
 round(C);add(C,m.x,m.z);C.s=1.4;C.v=best?8:0;put(C,W);g.car=C;return C;}
/* street corners in the route are sharp: cut them into a curve */
function round(C){for(let n=0;n<3;n++){const P=C.p,o=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],l=hyp(b[0]-a[0],b[1]-a[1]),k=Math.min(0.25,4/Math.max(l,0.1));o.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],[b[0]-(b[0]-a[0])*k,b[1]-(b[1]-a[1])*k]);}o.push(P[P.length-1]);C.p=[];for(const q of o)add(C,q[0],q[1]);}}
function leavePath(g,c){const C=g.car,W=c.W;if(!C)return;let r=null;for(const y of[0,0.7,-0.7,1.5,-1.5,3]){const x=C.x+Math.sin(C.yaw+y)*170,z=C.z+Math.cos(C.yaw+y)*170,q=Qy().path(W,C.x,C.z,x,z,{hwy:1,yaw:C.yaw});if(q&&q.right&&q.right.length>1){r=q.right;break;}}
 const x=C.x,z=C.z;C.p=[];C.i=1;C.off=0;C.go=r?1:0;add(C,x-Math.sin(C.yaw)*2,z-Math.cos(C.yaw)*2);add(C,x,z);add(C,x+Math.sin(C.yaw)*4,z+Math.cos(C.yaw)*4);if(r){for(const p of r)if((p[0]-x)*Math.sin(C.yaw)+(p[1]-z)*Math.cos(C.yaw)>7||C.p.length>4)add(C,p[0],p[1]);round(C);}C.s=2;}

/* one step of their car. want = the gap (bumper to bumper) to keep behind the player's car */
function carStep(g,c,dt){const C=g.car;if(!C)return;const W=c.W,m=c.car,L=(m.len+C.len)/2;C.t+=dt;C.hitT=Math.max(0,(C.hitT||0)-dt);C.haz=C.here;
 if(C.bye){const ld=g.a.some(a=>a.st==="bye"&&a.goal===C);const far=end(C)-C.s;let v=ld||!C.go?0:Math.min(10,far*0.6);let o=0;const s=Math.sin(C.yaw),k=Math.cos(C.yaw),al=(m.x-C.x)*s+(m.z-C.z)*k,la=(m.x-C.x)*k-(m.z-C.z)*s;if(al>-7&&al<16&&Math.abs(la)<3.4)o=2.7;/* out and round his car */C.off+=cl(o-C.off,-1.6*dt,(C.v>0.4?1.6:0)*dt);if(o&&C.off<2.2)v=Math.min(v,al<L+3?Math.max(0,(al-L-0.8)*0.9):2.2);v=Math.min(v,ahead(C,c));C.v+=cl(v-C.v,-8*dt,2.6*dt);const q=[C.x,C.z,C.s,C.yaw];C.s+=C.v*dt;put(C,W,dt);if(hits(C,m)&&!hits({x:q[0],z:q[1],yaw:q[3],len:C.len,w:C.w},m)){C.x=q[0];C.z=q[1];C.s=q[2];C.yaw=q[3];C.v=0;}if(!ld&&(hyp(C.x-m.x,C.z-m.z)>25||C.t>12)&&!seen(c,C.x,C.z))g.car=null;return;}
 // where the player's car went: longer when he drives on, shorter when he backs up
 let q=last(C);const jump=hyp(q[0]-m.x,q[1]-m.z);if(jump>9){/* backed up another way: cut the line at the nearest point and go on from there */let b=-1,bd=16;if(!c.walk&&jump<45)C.p.forEach((o,i)=>{const d=hyp(o[0]-m.x,o[1]-m.z);if(o[2]>C.s+3&&d<bd){bd=d;b=i;}});if(b>1){C.p.length=b+1;add(C,m.x,m.z);}else C.lost=1;}else{while(C.p.length>3&&(m.v<-0.05)&&hyp(C.p[C.p.length-2][0]-m.x,C.p[C.p.length-2][1]-m.z)<=hyp(last(C)[0]-C.p[C.p.length-2][0],last(C)[1]-C.p[C.p.length-2][1])&&last(C)[2]>C.s+0.5)C.p.pop();q=last(C);const d=hyp(q[0]-m.x,q[1]-m.z);if(m.v>=-0.05&&d>0.9)add(C,m.x,m.z);}
 while(C.p.length>8&&C.p[1][2]<C.s-45){C.p.shift();C.i=Math.max(1,(C.i||1)-1);}
 const e=last(C),S=e[2]+(m.v<-0.05?0:hyp(e[0]-m.x,e[1]-m.z)),pv=c.walk?0:m.v,dir=hyp(C.x-m.x,C.z-m.z),vis=seen(c,C.x,C.z);let gap=S-C.s-L;{const s=Math.sin(C.yaw),k=Math.cos(C.yaw),al=(m.x-C.x)*s+(m.z-C.z)*k,la=(m.x-C.x)*k-(m.z-C.z)*s;if(al>0&&Math.abs(la)<3.2){const f=Math.abs(Math.cos(m.yaw-C.yaw));gap=Math.min(gap,al-C.len/2-(m.len*f+m.w*(1-f))/2);}}C.gap=gap;
 // its way leads straight through his car (he turned round, or it came from the other side): it has arrived
 if(gap>7&&dir<20&&!c.walk)for(let d=2;d<13;d+=1.5){const p=at(C,C.s+d);if(R.boxDist(m.x,m.z,m.yaw,m.len/2,m.w/2,p[0],p[1])<1.1){while(C.p.length>3&&last(C)[2]>C.s+d)C.p.pop();gap=C.gap=Math.min(gap,d-C.len/2-0.9);break;}}
 // far behind and nobody is looking: it takes a short cut
 C.stk=C.v<0.4&&gap>30&&!C.here&&!c.walk?C.stk+dt:Math.max(0,C.stk-dt*2);if(!vis&&dir>60&&(dir>150||C.stk>6||C.lost)&&!c.walk){const old=g.car;let s=S-L-75,ok=false;for(;s>C.s+10&&!C.lost;s-=12){const p=at(C,s);if(hyp(p[0]-m.x,p[1]-m.z)>60&&!seen(c,p[0],p[1])&&!(c.TR&&c.TR.cars.some(o=>hyp(o.x-p[0],o.z-p[1])<8))){ok=true;break;}}
  if(ok){C.s=s;C.v=cl(pv,4,16);C.stk=0;put(C,W);}else if(C.lost||C.stk>6){const n=carNew(g,c);if(n.poor){g.car=old;}else{n.t=old.t;g.log.short=(g.log.short||0)+1;}}return;}
 if(C.lost&&!c.walk){const q=[C.x,C.z,C.s,C.yaw],near=gap<5+Math.abs(Math.min(0,pv))*1.4&&dir<16;C.v+=cl((near?-Math.max(1.5,-pv):0)-C.v,-12*dt,6*dt);C.s=cl(C.s+C.v*dt,C.p[0][2]+1.4,Math.max(C.p[0][2]+1.4,e[2]));put(C,W,dt);if(hits(C,m)&&!hits({x:q[0],z:q[1],yaw:q[3],len:C.len,w:C.w},m)){C.x=q[0];C.z=q[1];C.s=q[2];C.yaw=q[3];C.v=0;}if(!vis||C.t-(C.lt||(C.lt=C.t))>25){const n=carNew(g,c);if(n.poor)g.car=C;}return;}
 let v;const want=g.mode==="car"?9.5:8.5+(g.a.some(a=>a.st==="on")?1.2:0);
 if(C.here||c.walk&&gap<26)v=0;else if(pv<-0.1&&gap<4.5+Math.abs(pv)*1.4||gap<3.2)v=Math.min(-0.6,cl((gap-6)*1.8,-9,-0.6)+Math.min(0,pv)*0.7);else{v=Math.max(0,pv)+cl((gap-want)*0.55,-5,6.7);if(gap<want+1.5&&Math.max(0,pv)<0.3)v=Math.min(v,Math.max(0,(gap-want+0.5)*0.8));v=Math.max(0,v);}
 if(c.walk)v=Math.min(v,Math.max(0,(gap-14)*0.7),12);
 // slower into corners, and behind whoever is in the way
 if(v>0){const a=at(C,C.s+4),b=at(C,C.s+10+C.v*0.8),f=at(C,C.s+18+C.v*1.6),t=Math.abs(wrap(Math.atan2(b[0]-a[0],b[1]-a[1])-C.yaw)),t2=Math.abs(wrap(Math.atan2(f[0]-b[0],f[1]-b[1])-Math.atan2(b[0]-a[0],b[1]-a[1])));v=Math.min(v,Math.max(5,38-Math.max(t*34,t2*26)));v=Math.min(v,ahead(C,c));}
 if(gap<1.2&&v>=0&&!c.walk)v=Math.min(v,-1);
 C.v+=cl(v-C.v,-(gap<9?14:9)*dt,(gap>60?7:4.2)*dt);if(Math.abs(C.v)<0.03&&v===0)C.v=0;
 // he comes towards it: it pulls over
 const s=Math.sin(C.yaw),k=Math.cos(C.yaw),dx=m.x-C.x,dz=m.z-C.z,al=dx*s+dz*k,face=Math.cos(m.yaw-C.yaw);let o=0;if(!c.walk&&dir<22&&al>-6&&face<0.3&&gap>7&&Math.abs(m.v)>0.4)o=-2.1;if(o){const nx=C.x+k*(o-C.off),nz=C.z-s*(o-C.off);if(R.blockedAt(W,nx,nz,1.1)||R.blockedAt(W,nx+s*1.6,nz+k*1.6,1)||R.blockedAt(W,nx-s*1.6,nz-k*1.6,1))o=C.off;}C.off+=cl(o-C.off,-2.4*dt,2.4*dt);
 let ns=C.s+C.v*dt;ns=cl(ns,C.p[0][2]+1.4,Math.max(C.p[0][2]+1.4,S-L-0.9));const ox=C.x,oz=C.z,os=C.s,oy=C.yaw;C.s=ns;put(C,W,dt);
 // never into another car, his or anybody's
 if(!c.walk||1){const d=R.boxDist(m.x,m.z,m.yaw,m.len/2,m.w/2,C.x,C.z);if(d<C.len/2+0.4&&hits(C,m)&&!hits({x:ox,z:oz,yaw:oy,len:C.len,w:C.w},m)){C.s=os;C.x=ox;C.z=oz;C.yaw=oy;C.v=0;}}
 C.brake=v<C.v-0.5||C.v<0.3;C.offV=0;}
function hits(a,b){const s=Math.sin(a.yaw),k=Math.cos(a.yaw);for(const f of[-0.5,-0.25,0,0.25,0.5])for(const l of[-0.5,0.5])if(R.boxDist(b.x,b.z,b.yaw,b.len/2,b.w/2,a.x+s*f*a.len+k*l*a.w,a.z+k*f*a.len-s*l*a.w)<0.05)return true;return false;}RWG.hits=hits;
/* top speed because of a car in front on its line */
function ahead(C,c){let v=99;if(!c.TR)return v;for(const o of c.TR.cars){if(Math.abs(o.x-C.x)>45||Math.abs(o.z-C.z)>45)continue;for(let d=3;d<9+Math.max(0,C.v)*2.2;d+=2.2){const p=at(C,C.s+d);if(R.boxDist(o.x,o.z,o.yaw,o.len/2,o.w/2,p[0],p[1])<1.15){const f=Math.max(0,o.v*Math.cos(o.yaw-C.yaw));v=Math.min(v,f+Math.max(0,(d-C.len/2-2.2)*0.8));break;}}}return v;}

/* ================= one step for everybody ================= */
RWG.step=function(g,c,dt){if(g.mode==="off"||dt<=0)return;const W=c.W,m=c.me;g.t+=dt;g.xo.length=0;
 // the game moved him (map jump, bed, bringing the car): they are simply with him again, in the same cut
 const px=g.px,pz=g.pz;g.px=m.x;g.pz=m.z;if(px!=null&&hyp(m.x-px,m.z-pz)>12+Math.abs(m.v)*dt*3){g.trail=[];g.hd=m.yaw;g.log.jump++;g.posts=null;if(g.bye){RWG.clear(g);return;}g.car=null;if(c.walk){g.mode="foot";g.a.forEach(a=>{a.st="on";});settle(g,c);}else{carNew(g,c);g.mode="car";g.a.forEach(a=>{a.st="in";});g.fastT=0;g.slowT=0;}return;}
 {const k=c.car,j=g.cp&&hyp(k.x-g.cp[0],k.z-g.cp[1])>5+Math.abs(k.v)*dt*2;g.cp=[k.x,k.z];if(j&&g.car&&!g.car.bye&&c.walk){if(g.a.some(a=>a.st==="in"))for(const a of g.a)if(a.st==="in")walkIn(g,c,a);g.car=null;}}   // his car was brought to him: theirs comes again when he drives
 if(c.walk){const q=g.trail[g.trail.length-1];if(!q||hyp(q[0]-m.x,q[1]-m.z)>1.1){g.trail.push([m.x,m.z]);if(g.trail.length>70)g.trail.shift();}}else if(g.trail.length&&m.v>8)g.trail=[];
 g.hd=wrap(g.hd+wrap(m.yaw-g.hd)*(1-Math.exp(-dt*(m.v>0.4||!c.walk?3.2:0.7))));
 const inn0=g.inK||0,k=c.walk?inn(c,m.x,m.z):0;
 if(c.walk&&k&&!inn0&&(k===2||g.door==="out"))doorPosts(g,c);if(!k&&inn0||k&&k<2&&g.door==="in")g.posts=null;if(k&&(k===2||g.door==="out")&&!g.posts)doorPosts(g,c);g.inK=k;
 if(!g.bye)modes(g,c,dt);
 if(g.car)carStep(g,c,dt);
 boxes(g,c);for(const a of g.a.slice())one(g,a,c,dt);apart(g,c,dt);
 for(const a of g.a)if(a.st!=="in")g.xo.push({x:a.x,z:a.z,r:0.5,back:0.3,m:2.5,walker:1});if(g.car)g.xo.push({x:g.car.x,z:g.car.z,r:2.3,back:2.4,m:2});
 if(g.bye&&!g.a.length&&!g.car)g.mode="off";};
/* when they get in and when they get out. Two different speeds, so it never flips to and fro */
function modes(g,c,dt){const m=c.car,C=g.car,v=Math.abs(m.v),on=g.a.filter(a=>a.st==="on"),sw=n=>{g.mode=n;g.lastSw=g.t;};
 if(c.walk){if(g.mode!=="foot"){if(g.a.some(a=>a.st==="in")){if(C&&(C.gap<40||hyp(C.x-c.me.x,C.z-c.me.z)<32)&&C.v<0.6)getOut(g,c);else if(!C||C.lost)for(const a of g.a)if(a.st==="in")walkIn(g,c,a);}if(!g.a.some(a=>a.st==="in")){sw("foot");if(C)C.here=0;}}return;}
 if(!C)carNew(g,c);if(g.mode==="foot"){sw("escort");g.fastT=0;}
 g.fastT=m.v>4.6?g.fastT+dt:0;g.slowT=v<3.2?g.slowT+dt:0;
 if(g.mode==="escort"){const back=on.some(a=>hyp(a.x-m.x,a.z-m.z)>m.len/2+9&&g.t-g.lastSw>4&&v>2);if((g.fastT>1.2||back&&m.v>2)&&g.t-g.lastSw>3){sw("board");g.log.board++;}}
 else if(g.mode==="board"){const C=g.car;if(on.length){const d=Math.min(...on.map(a=>hyp(a.x-C.x,a.z-C.z)));C.here=d<14&&!C.lost?1:0;for(const a of on)if(g.t-g.lastSw>5&&!seen(c,a.x,a.z)&&hyp(a.x-m.x,a.z-m.z)>28)a.st="in";if(g.slowT>2.5&&g.t-g.lastSw>4&&on.length===g.a.length){sw("escort");C.here=0;}}if(!g.a.some(a=>a.st==="on")){C.here=0;sw("car");}}
 else if(g.mode==="car"){if((g.slowT>1.5||v<0.4&&g.slowT>0.7)&&C&&C.gap<17&&C.v<3.4&&!C.lost&&g.t-g.lastSw>3){C.here=1;if(C.v<0.25){getOut(g,c);C.here=0;sw("escort");g.log.alight++;}}else if(C&&C.here&&g.slowT===0)C.here=0;}}
function getOut(g,c){const C=g.car,s=Math.sin(C.yaw),k=Math.cos(C.yaw);let j=0;for(const a of g.a)if(a.st==="in"){let p=null;for(let q=0;q<8&&!p;q++){const n=j+q,l=(n%2?1:-1)*(C.w/2+0.62),f=n%4<2?0.55:-0.75,x=C.x+k*l+s*f,z=C.z-s*l+k*f;if(okAt(c.W,x,z,0.3)&&!g.a.some(o=>o!==a&&o.st==="on"&&hyp(o.x-x,o.z-z)<0.6))p=[x,z];}j++;if(!p)p=[C.x-s*(C.len/2+0.7+j*0.7),C.z-k*(C.len/2+0.7+j*0.7)];a.x=p[0];a.z=p[1];a.yaw=C.yaw;a.v=0;a.st="on";a.stk=0;a.out=g.t;}}
function walkIn(g,c,a){const keep=g.a;g.a=keep.filter(o=>o!==a&&o.st==="on");const p=spot(g,c,a.i);g.a=keep;a.x=p[0];a.z=p[1];a.yaw=Math.atan2(c.me.x-a.x,c.me.z-a.z);a.v=0;a.st="on";a.stk=0;a.out=g.t;g.log.far++;}
RWG.settle=settle;function settle(g,c){fit(g,c);for(const a of g.a){if(a.st!=="on")continue;const t=slot(g,a,c);let p=t;if(!okAt(c.W,p[0],p[1],0.33)||!free(c.W,c.me.x,c.me.z,p[0],p[1],0.3))p=spot(g,c,a.i);a.x=p[0];a.z=p[1];a.yaw=c.me.yaw;a.v=0;a.stk=0;a.out=g.t;}}
/* both sides of the door he went through, looking out, never in the doorway */
function doorPosts(g,c){const W=c.W,T=g.trail,m=c.me;let i=T.length-1;while(i>0&&inn(c,T[i][0],T[i][1]))i--;if(i<0||!T.length||inn(c,T[i][0],T[i][1])){g.posts=null;return;}const o=T[i],n=T[Math.min(i+1,T.length-1)];let x0=o[0],z0=o[1],x1=n===o?m.x:n[0],z1=n===o?m.z:n[1];for(let q=0;q<9;q++){const x=(x0+x1)/2,z=(z0+z1)/2;if(inn(c,x,z)){x1=x;z1=z;}else{x0=x;z0=z;}}
 // the wall's direction: the outward side is where it is open
 let bx=0,bz=0;for(let q=0;q<16;q++){const y=q/16*TAU,s=Math.sin(y),k=Math.cos(y);if(!inn(c,x0+s*1.4,z0+k*1.4)){bx+=s;bz+=k;}}let l=hyp(bx,bz);if(l<0.5){bx=x0-x1;bz=z0-z1;l=hyp(bx,bz)||1;}bx/=l;bz/=l;const P=[];for(const f of[1,1.5,2.1,2.8])for(const sd of[1.45,2.35,1.9,3.1])for(const sg of[-1,1]){const x=x0+bx*f+bz*sd*sg,z=z0+bz*f-bx*sd*sg;if(P.length<4&&okAt(W,x,z,0.36)&&!inn(c,x,z)&&!P.some(p=>hyp(p[0]-x,p[1]-z)<0.95))P.push([x,z,Math.atan2(bx,bz)]);}
 for(let q=g.trail.length-1;q>=0&&P.length<4;q--){const p=T[q];if(!inn(c,p[0],p[1])&&hyp(p[0]-x0,p[1]-z0)>2.4&&!P.some(o=>hyp(o[0]-p[0],o[1]-p[1])<0.95))P.push([p[0],p[1],Math.atan2(bx,bz)]);}
 g.posts=P.length?P:null;g.doorAt=[x0,z0,bx,bz];}
/* where one of them wants to be. Returns x,z,(yaw when there) */
function slot(g,a,c){const n=cl(g.n,1,4),k=Math.min(a.k||0,n-1),W=c.W,m=c.me;
 if(c.walk){if(g.posts){const p=g.posts[k%g.posts.length];return[p[0],p[1],p[2],1];}
  if(c.threat&&a.front){const t=c.threat,d=hyp(t.x-m.x,t.z-m.z)||1;return[m.x+(t.x-m.x)/d*0.9,m.z+(t.z-m.z)/d*0.9,Math.atan2(t.x-m.x,t.z-m.z),2];}
  const s=Math.sin(g.hd),q=Math.cos(g.hd),F=FORM[n][k],w=0.22*Math.sin(g.t*0.35+a.seed*9),w2=0.22*Math.sin(g.t*0.29+a.seed*17);
  const tight=g.inK?0.8:1;for(const e of[tight,0.72,0.5]){const l=(F[0]+w)*e,f=(F[1]+w2)*e,x=m.x+q*l+s*f,z=m.z-s*l+q*f;if(okAt(W,x,z,0.36))return[x,z,g.hd+(F[1]<0?Math.sign(F[0])*0.7:Math.sign(F[0])*0.35),0];}
  const T=g.trail,b=T[Math.max(0,T.length-2-k)];return b?[b[0],b[1],g.hd,0]:[m.x-s*(1.3+k*0.8),m.z-q*(1.3+k*0.8),g.hd,0];}
 const p=c.car,s=Math.sin(p.yaw),q=Math.cos(p.yaw),F=ESC[n][k],lead=cl(p.v,-3,5)*0.35;for(const f of[F[1]*p.len+lead,F[1]*p.len-1.5+lead,-p.len/2-0.6]){const l=F[0]*Math.max(p.w/2+0.95,1.5),x=p.x+q*l+s*f,z=p.z-s*l+q*f;if(okAt(W,x,z,0.36))return[x,z,p.yaw+F[0]*0.5,0];}
 const f=-p.len/2-1.5-Math.floor(k/2)*1.1,l=(k%2?0.8:-0.8);return[p.x+q*l+s*f,p.z-s*l+q*f,p.yaw,0];}
/* every car they must keep clear of: where it is now and where it will be */
function boxes(g,c){const B=g.B=[],p=c.car;B.push(boxOf(p,0.5));if(!c.walk&&Math.abs(p.v)>0.1)for(const t of[0.3,0.6]){const y=p.yaw+(p.yawRate||0)*t*0.5;B.push({x:p.x+Math.sin(y)*p.v*t,z:p.z+Math.cos(y)*p.v*t,yaw:p.yaw+(p.yawRate||0)*t,hl:p.len/2,hw:p.w/2,gap:0.52,v:p.v});}
 if(g.car)B.push(boxOf(g.car,0.35));if(c.TR)for(const o of c.TR.cars){if(Math.abs(o.x-c.me.x)>45||Math.abs(o.z-c.me.z)>45)continue;B.push(boxOf(o,0.45));if(o.v>0.5)B.push({x:o.x+Math.sin(o.yaw)*o.v*0.5,z:o.z+Math.cos(o.yaw)*o.v*0.5,yaw:o.yaw,hl:o.len/2,hw:o.w/2,gap:0.4,v:o.v});}}
function one(g,a,c,dt){a.t+=dt;if(a.st==="in"){if(g.car){a.x=g.car.x;a.z=g.car.z;a.yaw=g.car.yaw;}a.v=a.real=0;return;}
 const W=c.W,m=c.me,x0=a.x,z0=a.z;a.act="idle";a.hail=0;let T,stopAt=0.3,vmax=RWG.RUN,base=0;
 if(a.st==="bye"){if(a.t<1.3){a.v=Math.max(0,a.v-6*dt);a.hail=1;a.act="wave";a.yaw=wrap(a.yaw+wrap(Math.atan2(m.x-a.x,m.z-a.z)-a.yaw)*Math.min(1,dt*5));a.real=0;return;}
  const C=g.car;if(C&&C.bye&&a.t<12&&!C.gone&&hyp(C.x-a.x,C.z-a.z)<32&&C.v<0.5){a.goal=C;T=door(C,a);if(hyp(T[0]-a.x,T[1]-a.z)<0.5){g.a.splice(g.a.indexOf(a),1);return;}}
  else{a.goal=null;if(!a.away||a.stk>1){const y0=c.cam?Math.atan2(c.cam.x-m.x,c.cam.z-m.z):m.yaw+Math.PI;let b=null;for(let q=0;q<14;q++){const y=y0+(q%2?1:-1)*Math.ceil(q/2)*0.45+a.seed,x=a.x+Math.sin(y)*24,z=a.z+Math.cos(y)*24;if(okAt(W,x,z,0.4)&&free(W,a.x,a.z,a.x+Math.sin(y)*7,a.z+Math.cos(y)*7,0.33)){b=[x,z];break;}}a.away=b||[a.x+Math.sin(y0)*20,a.z+Math.cos(y0)*20];a.stk=0;}T=a.away;vmax=1.9;
   if(a.t>3&&(!seen(c,a.x,a.z)&&hyp(a.x-m.x,a.z-m.z)>4||a.t>14&&hyp(a.x-m.x,a.z-m.z)>18||a.t>40)){g.a.splice(g.a.indexOf(a),1);return;}}}
 else if(g.mode==="board"&&g.car){T=door(g.car,a);stopAt=0.1;if(hyp(T[0]-a.x,T[1]-a.z)<0.45||a.n0&&R.boxDist(g.car.x,g.car.z,g.car.yaw,g.car.len/2,g.car.w/2,a.x,a.z)<0.5&&a.t-a.n0>2.5){a.st="in";a.v=a.real=0;a.n0=0;return;}if(!a.n0&&hyp(T[0]-a.x,T[1]-a.z)<1.6)a.n0=a.t;}
 else{T=slot(g,a,c);base=c.walk?m.v:Math.abs(c.car.v);a.n0=0;}
 let tx=T[0],tz=T[1];const d0=hyp(tx-a.x,tz-a.z);
 // the straight line is blocked: along his own footsteps, or round the car
 a.lk=(a.lk||0)-dt;if(a.lk<=0){a.lk=0.22+a.seed*0.08;a.via=null;if(d0>0.8&&!free(W,a.x,a.z,tx,tz,0.3)){a.blk=(a.blk||0)+0.25;if(a.blk>0.3){const L=g.trail;for(let i=L.length-1,n=0;i>=0&&n<26;i--){const q=L[i];if(g.posts&&inn(c,q[0],q[1]))continue;if(hyp(q[0]-a.x,q[1]-a.z)<30){n++;if(free(W,a.x,a.z,q[0],q[1],0.3)){a.via=q;break;}}}}}else a.blk=0;}
 if(a.via){if(hyp(a.via[0]-a.x,a.via[1]-a.z)<0.5)a.via=null;else{tx=a.via[0];tz=a.via[1];}}
 for(const b of g.B){const q=out(b,tx,tz);if(q){tx=q[0];tz=q[1];}}
 // not between the camera and him
 if(c.cam&&c.walk&&!T[3]){const q=lens(c,tx,tz,1.1);if(q){tx=q[0];tz=q[1];}}
 let dx=tx-a.x,dz=tz-a.z,d=hyp(dx,dz);let v=d<stopAt?0:Math.min(vmax,Math.max(d*2.1,0.5)+(d<3&&!a.via?Math.min(base,4.6)*0.92:0));if(base<0.2&&d<0.55&&a.v<0.1&&g.mode!=="board"&&a.st!=="bye")v=0;if(a.via)v=Math.max(v,Math.min(vmax,2.4));if(d>4)v=vmax;
 if(v>0){// round what stands in the way: walls, cars, people
  a.offT-=dt;const y=Math.atan2(dx,dz);if(a.offT<=0){a.offT=0.12;let best=0,bs=1e9;const near=c.PD?c.PD.list.filter(p=>Math.abs(p.x-a.x)<4&&Math.abs(p.z-a.z)<4):[],bx=g.B.filter(b=>Math.abs(b.x-a.x)<9&&Math.abs(b.z-a.z)<9);
   for(const o of[0,0.35,-0.35,0.75,-0.75,1.2,-1.2,1.75,-1.75,2.4,-2.4]){let s=Math.abs(o)*0.9+Math.abs(o-a.off)*0.3;const sx=Math.sin(y+o),sz=Math.cos(y+o);for(const l of[0.5,1.1,1.8]){if(l>d+0.4)break;const x=a.x+sx*l,z=a.z+sz*l;if(R.blockedAt(W,x,z,0.33))s+=3.6-l;if(wet(W,x,z))s+=6;for(const b of bx)if(R.boxDist(b.x,b.z,b.yaw,b.hl,b.hw,x,z)<b.gap-0.03)s+=2.6-l*0.8;for(const p of near)if(hyp(p.x-x,p.z-z)<0.75)s+=1.5-l*0.4;if(c.walk&&hyp(m.x-x,m.z-z)<0.75)s+=2-l*0.6;for(const q of g.a)if(q!==a&&q.st==="on"&&hyp(q.x-x,q.z-z)<0.6)s+=0.7;}if(s<bs){bs=s;best=o;}}a.off=best;}
  const w=y+a.off,e=wrap(w-a.yaw);a.yaw=wrap(a.yaw+cl(e,-7.5*dt,7.5*dt));if(Math.abs(e)>1.3)v*=0.35;else if(Math.abs(e)>0.6)v*=0.75;}
 else{a.off=0;const w=T[2]!=null?T[2]:a.yaw,e=wrap(w-a.yaw);if(a.trn||Math.abs(e)>0.6){a.trn=Math.abs(e)>0.08;a.yaw=wrap(a.yaw+cl(e*3,-2.4,2.4)*dt);}}
 a.v+=cl(v-a.v,-9*dt,6.5*dt);if(a.v<0.03&&v===0)a.v=0;let nx=a.x+Math.sin(a.yaw)*a.v*dt,nz=a.z+Math.cos(a.yaw)*a.v*dt;const o=R.pushOut(W,nx,nz,0.32);nx+=o.px;nz+=o.pz;if(wet(W,nx,nz)){nx=a.x;nz=a.z;a.off+=1.2;}a.x=nx;a.z=nz;
 a.want=d;a.stk=v>0.8&&hyp(nx-x0,nz-z0)/dt<0.3?a.stk+dt:Math.max(0,a.stk-dt*1.5);g.log.stk=Math.max(g.log.stk||0,a.stk);
 // lost: he comes round the corner again from somewhere nobody looks
 if(a.st==="on"&&c.walk&&!g.posts&&(a.stk>4||hyp(a.x-m.x,a.z-m.z)>25)&&!(g.t-a.out<2)&&!seen(c,a.x,a.z))walkIn(g,c,a);
 a.ox=x0;a.oz=z0;}
function door(C,a){const s=Math.sin(C.yaw),k=Math.cos(C.yaw),l=((a.x-C.x)*k-(a.z-C.z)*s<0?-1:1)*(C.w/2+0.5),f=(a.k||0)%4<2?0.45:-0.7;return[C.x+k*l+s*f,C.z-s*l+k*f,C.yaw];}
/* the line from the camera to him stays open */
function lens(c,x,z,r){const m=c.me,vx=c.cam.x-m.x,vz=c.cam.z-m.z,l=hyp(vx,vz);if(l<0.5)return null;const ux=vx/l,uz=vz/l,al=(x-m.x)*ux+(z-m.z)*uz;if(al<0.35||al>l+0.6)return null;if(r<2)r+=cl(al*0.22,0,0.6);const s=(x-m.x)*uz-(z-m.z)*ux;if(Math.abs(s)>=r)return null;const k=(s<0?-1:1)*r;return[m.x+ux*al+uz*k,m.z+uz*al-ux*k];}
/* nobody inside anybody: they give way, not the people of the city */
function apart(g,c,dt){const W=c.W,m=c.me,L=g.a.filter(a=>a.st!=="in"),ex=[];if(!c.walk&&Math.abs(c.car.v)<1.4){const p=c.car,s=Math.sin(p.yaw),k=Math.cos(p.yaw);for(const q of[-1,1])ex.push([p.x+k*q*(p.w/2+1.6),p.z-s*q*(p.w/2+1.6)]);}
 for(const a of L){const x0=a.ox==null?a.x:a.ox,z0=a.oz==null?a.z:a.oz;for(let n=0;n<3;n++){const away=(x,z,r,k)=>{const dx=a.x-x,dz=a.z-z,d=hyp(dx,dz);if(d<r){const u=d>0.01?dx/d:Math.sin(a.seed*9),v=d>0.01?dz/d:Math.cos(a.seed*9);a.x+=u*(r-d)*k;a.z+=v*(r-d)*k;}};
   for(const q of L)if(q!==a)away(q.x,q.z,0.62,0.5);if(c.PD)for(const p of c.PD.list)if(Math.abs(p.x-a.x)<2&&Math.abs(p.z-a.z)<2)away(p.x,p.z,0.62,1);if(c.others)for(const p of c.others)away(p.x,p.z,0.62,1);if(c.walk)away(m.x,m.z,0.66,1);for(const e of ex)away(e[0],e[1],1.0,g.mode==="board"?0:0.25);
   for(const b of g.B){const q=out(b,a.x,a.z);if(q){a.x=q[0];a.z=q[1];}}
   const o=R.pushOut(W,a.x,a.z,0.32);a.x+=o.px;a.z+=o.pz;}
  const dx=a.x-x0,dz=a.z-z0,d=hyp(dx,dz),mx=8*dt;if(d>mx){a.x=x0+dx/d*mx;a.z=z0+dz/d*mx;}if(g.B.length&&(out(Object.assign({},g.B[0],{gap:0.16}),a.x,a.z))){// squeezed between his car and a wall: along the car to where there is room
   const b=g.B[0],s=Math.sin(b.yaw),k=Math.cos(b.yaw);let w=null;for(const[l,f]of[[-1,0],[1,0],[-1,0.5],[1,0.5],[-1,-0.5],[1,-0.5],[0,-1],[0,1],[-1,-1],[1,-1]]){const L=l*(b.hw+0.45),Fw=Math.abs(f)===1?f*(b.hl+0.5):f*b.hl,x=b.x+k*L+s*Fw,z=b.z-s*L+k*Fw,e=hyp(x-a.x,z-a.z);if(okAt(W,x,z,0.25)&&(!w||e<w[2]))w=[x,z,e];}if(w){const q=Math.min(1,1.5/Math.max(w[2],0.01));a.x+=(w[0]-a.x)*q;a.z+=(w[1]-a.z)*q;}}
  if(c.walk&&hyp(a.x-m.x,a.z-m.z)<0.52){let w=null;for(let q=0;q<16;q++){const y=q/16*TAU,x=m.x+Math.sin(y)*0.68,z=m.z+Math.cos(y)*0.68,e=hyp(x-a.x,z-a.z);if(okAt(W,x,z,0.24)&&(!w||e<w[2]))w=[x,z,e];}if(w){a.x=w[0];a.z=w[1];}}   // a narrow spot: round to where there is room
  const r=Math.min(d,mx)/dt;a.real+=(Math.min(r,6)-a.real)*Math.min(1,dt*14);
  // still no room for a passer-by: that one takes a small step aside
  if(c.PD)for(const p of c.PD.list){const e=hyp(p.x-a.x,p.z-a.z);if(e<0.55){const u=e>0.01?(p.x-a.x)/e:1,v=e>0.01?(p.z-a.z)/e:0;p.x+=u*(0.56-e);p.z+=v*(0.56-e);const o=R.pushOut(W,p.x,p.z,0.28);p.x+=o.px;p.z+=o.pz;g.log.moved2=(g.log.moved2||0)+1;}}}}
/* people on the way ahead of him step aside at walking pace, before the city moves them */
RWG.clearWay=function(g,PD,c){if(g.mode!=="foot"||!c.walk||g.posts||!PD)return 0;const m=c.me;let n=0;g.busy=Math.max(0,(g.busy||0)-1);if(m.v>0.5){const s=Math.sin(m.yaw),k=Math.cos(m.yaw);for(const p of PD.list){if(p.st==="sit"||p.gone)continue;const dx=p.x-m.x,dz=p.z-m.z,al=dx*s+dz*k,la=dx*k-dz*s;if(al<0.2||al>3.5||Math.abs(la)>0.95)continue;const q=p.dodge>0&&p.dside?p.dside:la<0?-1:1;if(!(p.dodge>0))g.log.moved++;p.dodge=Math.max(p.dodge||0,0.3);p.dside=q;p.dsp=1.7;p.dx=k*q;p.dz=-s*q;n++;g.busy=40;}}
 for(const a of g.a)if(a.st==="on")a.hail=0;if(g.busy>0){const F=FORM[cl(g.n,1,4)];for(const a of g.a)if(a.st==="on"&&(F[a.k]&&F[a.k][1]>0||g.n<3&&a.k===0))a.wv=g.t;}return n;};
/* their car as the passers-by see it: a plain box that moves */
RWG.plain=g=>g.car?[{x:g.car.x,z:g.car.z,yaw:g.car.yaw,v:g.car.v,len:g.car.len,w:g.car.w}]:[];
RWG.waving=(g,a)=>a.st==="bye"&&a.t<1.3||a.wv!=null&&g.t-a.wv<0.8;
G.RWG=RWG;if(typeof module!=="undefined")module.exports=RWG;
})(typeof window!=="undefined"?window:globalThis);
