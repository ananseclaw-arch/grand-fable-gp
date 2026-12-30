/* rw_jet_sim.js - the jet pack (job 1229-1518): how it flies, what it may not fly through, where it lands. No drawing, no page: runs in Node too.
   The heights of roofs and landmarks come from rw_jet_map.js (measured from the finished city, tools/jet_bake.js), buildings the player adds himself come from W.town. */
(function(G){"use strict";
const J={},A=Math.abs,H=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v;
/* v/fast: level speed, up/upFast: climb, dn: descent, acc/stop: level acceleration with and without the stick, vac: vertical acceleration, brk: how hard he brakes before the ground, a roof or a bridge (speed = sqrt(2*brk*distance), so he only slows over the last metres), soft: the last bit before touch-down at landing speed, edge: how far from the map edge he starts to slow (also sqrt), all in metres and seconds */
J.C={v:45,fast:75,up:18,upFast:30,dn:30,acc:30,stop:30,vac:36,brk:24,soft:0.5,top:400,edge:150,r:0.5,tall:1.85,water:1.4,land:1.3,step:0.5,turn:3.2};
/* how fast he may still go when something is d metres away: braking at C.brk, never under floor */
const brake=(d,floor)=>floor+Math.sqrt(2*J.C.brk*Math.max(0,d));
/* the edge of the map: the speed he may still have o metres before it is sqrt(2*EA*o+9)-3, one smooth curve from top speed down to a soft stop, never braking harder than EA */
const EA=((J.C.fast+3)*(J.C.fast+3)-9)/(2*J.C.edge);
/* how fast he may still come down here: over every roof top at or below his feet that he could get above before he has braked to landing speed (closing at most at his speed towards it and C.acc faster every second), he must already be on the braking curve for the gap he will have when he gets there. So a roof edge, a wall that stops him or a turn of the stick never gets a roof under him faster than he can stop. Roofs above his feet are walls to a man coming down (slide) and do not count */
function descent(X,x,z,y,vx,vz,vy,hv){const C=J.C,T=Math.max(0,-vy-C.land)/C.brk+0.05,R=hv*T+0.5*C.acc*T*T+C.r+0.6;let c=1e9;near(X,x,z,R,o=>{if(o.t>y+0.02)return false;const px=cl(x,o.x0,o.x1),pz=cl(z,o.z0,o.z1),dx=px-x,dz=pz-z,dd=H(dx,dz),vc=dd>1e-6?Math.max(0,(vx*dx+vz*dz)/dd):hv,d=Math.max(0,dd-C.r),t=(Math.sqrt(vc*vc+2*C.acc*d)-vc)/C.acc,ci=brake(y-o.t-C.soft-C.land*t,C.land);if(ci<c)c=ci;return false;});return c;}
const CELL=32;
/* map: {v,q:[top...]} a flat list of numbers, 6 a piece: x0,z0,x1,z1 in half metres from the corner of the map, top and under in tenths of a metre (under 0 = solid down to the ground) */
J.world=function(W,map){const X={W,h:new Map(),n:0,x0:W.M?W.M.bounds[0]:-1700,z0:W.M?W.M.bounds[1]:-1400,x1:W.M?W.M.bounds[2]:1700,z1:W.M?W.M.bounds[3]:1400};if(map){const a=typeof map.d==="string"?J.unpack(map.d):map.d;for(let i=0;i<a.length;i+=6)J.add(X,map.x+a[i]/2,map.z+a[i+1]/2,map.x+a[i+2]/2,map.z+a[i+3]/2,a[i+4]/10,a[i+5]/10);}return X;};
J.add=function(X,x0,z0,x1,z1,top,bot,tag){const o={x0,z0,x1,z1,t:top,b:bot||0,tag:tag||0};X.n++;for(let i=Math.floor(x0/CELL);i<=Math.floor((x1-1e-6)/CELL);i++)for(let k=Math.floor(z0/CELL);k<=Math.floor((z1-1e-6)/CELL);k++){const id=i*4096+k;let L=X.h.get(id);if(!L)X.h.set(id,L=[]);L.push(o);}return o;};
J.drop=function(X,tag){for(const[k,L]of X.h)X.h.set(k,L.filter(o=>o.tag!==tag));};
/* numbers packed as text: each value as a difference to the same column of the piece before, zigzag, 5 bits a letter */
const AB="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
J.pack=function(a){let s="";const p=[0,0,0,0,0,0];for(let i=0;i<a.length;i++){const c=i%6,base=c===2?a[i-2]:c===3?a[i-2]:p[c];let v=a[i]-base;p[c]=a[i];v=v<0?-v*2-1:v*2;do{const d=v&31;v>>>=5;s+=AB[d|(v?32:0)];}while(v);}return s;};
J.unpack=function(s){const o=[],p=[0,0,0,0,0,0],R={};for(let i=0;i<64;i++)R[AB[i]]=i;let v=0,sh=0;for(let i=0;i<s.length;i++){const d=R[s[i]];v|=(d&31)<<sh;sh+=5;if(d&32)continue;const c=o.length%6,base=c===2||c===3?o[o.length-2]:p[c],q=(v&1?-((v+1)>>>1):v>>>1)+base;o.push(q);p[c]=q;v=0;sh=0;}return o;};
/* heights -> boxes. top, bot, gnd: 1/50 m + 500 for every half metre (w by h), blk: 1 = a wall at walking height. Things thinner than a metre (poles, rails, aerials) and smaller than 3 square metres are left out */
J.boxes=function(top,bot,gnd,blk,w,h){const N=w*h,t=Uint16Array.from(top);let a=t,b=new Uint16Array(N);for(const lo of[1,0])for(const d of[1,w]){for(let i=0;i<N;i++){let v=a[i];const p=i-d>=0?a[i-d]:v,q=i+d<N?a[i+d]:v;if(lo){if(p<v)v=p;if(q<v)v=q;}else{if(p>v)v=p;if(q>v)v=q;}b[i]=v;}const c=a;a=b;b=c;}
 const T=a,S=new Int32Array((w+1)*(h+1)),ob=new Uint8Array(N);for(let i=0;i<N;i++)ob[i]=T[i]>gnd[i]+30?1:0;for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=ob[y*w+x];S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+r;}}
 const use=new Uint8Array(N);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(ob[y*w+x]){const x0=Math.max(0,x-3),x1=Math.min(w,x+4),y0=Math.max(0,y-3),y1=Math.min(h,y+4),W1=w+1;if(S[y1*W1+x1]-S[y0*W1+x1]-S[y1*W1+x0]+S[y0*W1+x0]>=12)use[y*w+x]=1;}
 const q=new Int32Array(N),u=new Int32Array(N);for(let i=0;i<N;i++)if(use[i]){q[i]=Math.round((T[i]-500)/5);if(!(blk[i]&1)&&gnd[i]>545&&T[i]>gnd[i]+300)u[i]=Math.round((gnd[i]-500)/5)+60;/* over a raised road: a gate, not a wall */else if(!(blk[i]&1)&&bot[i]>gnd[i]+112&&bot[i]<T[i]+15)u[i]=Math.max(1,Math.min(q[i],Math.round((bot[i]-500)/5)));}
 // shop awnings and other narrow lids (under 2 m deep) are cloth, not roofs
 const W1=w+1,V=new Int32Array(W1*(h+1));for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=u[y*w+x]?1:0;V[(y+1)*W1+x+1]=V[y*W1+x+1]+r;}}for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(u[y*w+x]){const x0=Math.max(0,x-3),x1=Math.min(w,x+4),y0=Math.max(0,y-3),y1=Math.min(h,y+4);if(V[y1*W1+x1]-V[y0*W1+x1]-V[y1*W1+x0]+V[y0*W1+x0]<26)use[y*w+x]=0;}
 const o=[];for(let i=0;i<N;i++){if(!use[i])continue;const x=i%w,y=(i-x)/w,q0=q[i],u0=u[i],tol=q0<200?3:5,ok=k=>use[k]&&Math.abs(q[k]-q0)<=tol&&(u0?u[k]&&Math.abs(u[k]-u0)<=5:!u[k]);let e=1,g=1;while(x+e<w&&ok(i+e))e++;for(;y+g<h;g++){let all=1;for(let k=0;k<e;k++)if(!ok(i+g*w+k)){all=0;break;}if(!all)break;}
  let mx=0,mn=1e9;for(let r=0;r<g;r++)for(let k=0;k<e;k++){const j=i+r*w+k;use[j]=0;if(q[j]>mx)mx=q[j];if(u[j]<mn)mn=u[j];}o.push(x,y,x+e,y+g,mx,u0?mn:0);}
 return o;};
const near=(X,x,z,r,f)=>{const a=Math.floor((x-r)/CELL),b=Math.floor((x+r)/CELL),c=Math.floor((z-r)/CELL),d=Math.floor((z+r)/CELL);for(let i=a;i<=b;i++)for(let k=c;k<=d;k++){const L=X.h.get(i*4096+k);if(L)for(const o of L)if(x+r>o.x0&&x-r<o.x1&&z+r>o.z0&&z-r<o.z1&&f(o))return true;}return false;};J.near=near;
J.ground=(X,x,z)=>{const g=G.RWS||X.R;return g.heightAt(X.W,x,z)+(X.lift?X.lift(x,z):0);};
J.wet=(X,x,z)=>{const g=G.RWS||X.R;return g.surfaceAt(X.W,x,z)==="water";};
/* the highest thing he could stand on at or below y (a roof, a ledge, the ground), and what kind it is */
/* the ground for someone coming down here: over water and over things that stand in the street he stays a little above */
J.floor=(X,x,z,k)=>k!=="ground"?0:J.wet(X,x,z)?J.C.water:(G.RWS||X.R).blockedAt(X.W,x,z,0.32)?2.5:0;
J.under=function(X,x,z,y,r){let t=J.ground(X,x,z),k="ground";near(X,x,z,r==null?0.25:r,o=>{if(o.t<=y+J.C.step&&o.t>t){t=o.t;k="roof";}});return{y:t,k,wet:k==="ground"&&J.wet(X,x,z)};};
J.over=function(X,x,z,y){let c=1e9;near(X,x,z,0.3,o=>{if(o.b>0&&o.b>=y+1&&o.b<c)c=o.b;});return c;};
J.inside=function(X,x,z,y,r){return near(X,x,z,r==null?J.C.r:r,o=>o.t>y+J.C.step&&o.b<y+J.C.tall);};
/* a free place to stand: no wall, no roof overhead, no water, nothing in the way, pavement or grass before a road */
J.free=function(X,x,z,road){const R=G.RWS||X.R,W=X.W;if(x<X.x0+8||x>X.x1-8||z<X.z0+8||z>X.z1-8)return false;const s=R.surfaceAt(W,x,z);if(s==="water"||s==="deck"||!road&&s==="road")return false;return!R.blockedAt(W,x,z,0.6)&&!near(X,x,z,0.9,()=>true);};
J.spot=function(X,x,z){for(const road of[0,1])for(let r=0;r<(road?260:110);r+=r<12?2:5){const n=r?Math.max(8,Math.round(r*1.1)):1;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(J.free(X,px,pz,road))return[px,pz];}}return null;};
/* the pack on his back. air: flying. off: the pilot is bringing him down, then it comes off */
J.make=()=>({on:true,air:false,vx:0,vy:0,vz:0,roof:false,off:null,t:0,max:0,lands:0,thr:0});
J.up=(q,w,X)=>!!(q&&q.air&&w&&w.y-J.ground(X,w.x,w.z)>3);
/* is there something solid at this spot? near the ground also what stands in the street (walls, kiosks, posts), and a bridge from the side */
function solid(X,x,z,y,r,st){if(st==null)st=J.C.step;if(near(X,x,z,r,o=>o.t>y+st&&o.b<y+J.C.tall))return true;const g=J.ground(X,x,z);if(g>y+J.C.step)return true;return y-g<2.4&&(G.RWS||X.R).blockedAt(X.W,x,z,Math.min(r,0.32));}J.solid=solid;
/* move sideways: first one way, then the other; what is blocked stops, the rest goes on, so he slides along walls and never ends up inside */
/* a ledge up to a step high he may drift onto while he hovers; coming down faster than landing speed it is a wall to him, so he never drops onto a roof edge from the side */
function slide(X,q,w,p,y){const r=J.C.r,st=q.vy<-J.C.land-0.2?0.02:J.C.step;if(solid(X,w.x,w.z,y,r)){/* he took off close to a wall: out by the shortest way */for(let d=0.15;d<4;d+=0.15)for(let i=0;i<8;i++){const a=i*Math.PI/4,x=w.x+Math.sin(a)*d,z=w.z+Math.cos(a)*d;if(!solid(X,x,z,y,r)){const l=Math.min(1,0.25/d);p.x=w.x+(x-w.x)*l;p.z=w.z+(z-w.z)*l;return;}}p.x=w.x;p.z=w.z;return;}
 if(!solid(X,p.x,p.z,y,r,st))return;let x=p.x,z=p.z;if(solid(X,x,w.z,y,r,st)){for(let k=0;k<3&&solid(X,x,w.z,y,r,st);k++)x=w.x+(x-w.x)*0.4;if(solid(X,x,w.z,y,r,st))x=w.x;q.vx=0;q.touch=q.t;}if(solid(X,x,z,y,r,st)){for(let k=0;k<3&&solid(X,x,z,y,r,st);k++)z=w.z+(z-w.z)*0.4;if(solid(X,x,z,y,r,st))z=w.z;q.vz=0;q.touch=q.t;}p.x=x;p.z=z;}
/* one step. w = {x,y,z,yaw,v}. inp = {mx,mz (world direction, length up to 1), up, dn, fast}. ctx.cars = cars that stand or drive near.
   Returns "land" / "roof" the moment he touches down, "lift" the moment he takes off, "home" when the pilot has him standing on free ground. */
J.step=function(X,q,w,inp,dt,ctx){const C=J.C;q.t+=dt;let ev=null;let mx=inp.mx||0,mz=inp.mz||0,up=!!inp.up,dn=!!inp.dn&&!inp.up,fast=!!inp.fast;const ml=H(mx,mz);if(ml>1){mx/=ml;mz/=ml;}
 else if(ml>0&&!q.off){const c=0.45+0.55*ml;mx*=c;mz*=c;}// a small push on the stick stays slow (as before the pack got faster), a full push is full speed
 if(q.off){// the pilot: over the free place, and down at the same time while there is nothing under him on the way
  if(!q.off.p)q.off.p=J.spot(X,w.x,w.z)||[w.x,w.z];const dx=q.off.p[0]-w.x,dz=q.off.p[1]-w.z,d=H(dx,dz);fast=false;q.off.t=(q.off.t||0)+dt;if(!q.air&&!q.roof&&d<1.2)return"home";
  const k=Math.min(C.v*0.8,Math.sqrt(2*C.acc*0.6*d),d*3)/C.v;mx=d>0.15?dx/d*k:0;mz=d>0.15?dz/d*k:0;const st=q.touch!=null&&q.t-q.touch<0.25&&d>1;if(st)q.off.rise=0.6;q.off.rise=(q.off.rise||0)-dt;up=q.off.rise>0||!q.air;dn=!up&&d<0.9;
  if(!up&&!dn&&d>=0.9){const s=J.under(X,w.x,w.z,w.y);let sy=s.y;for(const f of[0.3,0.7,1.2])sy=Math.max(sy,J.under(X,w.x+q.vx*f,w.z+q.vz*f,w.y).y);if(w.y-s.y<1.2)up=true;else if(w.y-sy>12+q.vy*q.vy/(2*C.brk))dn=true;}
  if(!q.air&&!q.roof&&d>=1.2)up=true;}
 if(!q.air){if(!up){q.thr+=(0-q.thr)*Math.min(1,dt*6);return null;}if(J.over(X,w.x,w.z,w.y)<w.y+6)return"low";q.air=true;q.vx=Math.sin(w.yaw)*(w.v||0);q.vz=Math.cos(w.yaw)*(w.v||0);q.vy=0.8;q.roof=false;ev="lift";}
 const sp=fast?C.fast:C.v,n=Math.max(1,Math.ceil(Math.max(H(q.vx,q.vz),A(q.vy))*dt/0.35)),h=dt/n;
 for(let i=0;i<n&&q.air;i++){
  let tx=mx*sp,tz=mz*sp;
  // the edge of the map: the way out gets softer and ends, the way back is always free
  for(const[a,e0,e1]of[[0,X.x0,X.x1],[1,X.z0,X.z1]]){const p=a?w.z:w.x,v=a?tz:tx,o=v<0?p-e0:e1-p;if(o<C.edge+6&&v){const vc=Math.min(C.fast,Math.sqrt(2*EA*Math.max(0,o-6)+9)-3),k=Math.min(1,vc/sp);if(a){tz*=k;if(q.vz*v>0)q.vz=Math.sign(q.vz)*Math.min(A(q.vz),vc+0.5);}else{tx*=k;if(q.vx*v>0)q.vx=Math.sign(q.vx)*Math.min(A(q.vx),vc+0.5);}q.edge=q.t;}}
  const ex=tx-q.vx,ez=tz-q.vz,el=H(ex,ez),am=(q.edge===q.t?Math.min(C.acc,C.stop)*0.8:ml>0.05||q.off?C.acc:C.stop)*h,k=el>am?am/el:1;/* at the edge a little gentler, so the stop there stays soft */q.vx+=ex*k;q.vz+=ez*k;if(ml<0.05&&!q.off&&H(q.vx,q.vz)<0.05)q.vx=q.vz=0;
  let s=J.under(X,w.x,w.z,w.y,C.r),lo=J.floor(X,w.x,w.z,s.k),sy=s.y+lo;const gap=w.y-sy,hv=H(q.vx,q.vz);
  // how fast he may still come down: the brake only over the last metres, the last half metre at landing speed; coming down he also looks at every roof he could get above in time (descent) and at the ground where he is going
  let cap=brake(gap-C.soft,C.land),gp=gap;
  if(q.vy<0||dn){cap=Math.min(cap,descent(X,w.x,w.z,w.y,q.vx,q.vz,q.vy,hv));for(const f of[0.2,0.45,0.75]){const a=J.under(X,w.x+q.vx*f,w.z+q.vz*f,w.y,C.r),g=w.y-a.y,dd=Math.max(0,hv*f-C.r),t=(Math.sqrt(hv*hv+2*C.acc*dd)-hv)/C.acc;if(g<gp)gp=g;cap=Math.min(cap,brake(g-C.soft-C.land*t,C.land));}}
  let ty=up?(fast?C.upFast:C.up):dn?-C.dn:0;const room=C.top-w.y;if(ty>0)ty=Math.min(ty,Math.max(0,room*0.8));if(room<0)ty=Math.min(ty,-2);
  if(ty<0)ty=lo&&gap<=0.05?0:-Math.min(-ty,cap);
  if(lo&&gap<-0.05)ty=Math.max(ty,Math.min(2.5,0.6-gap*2));
  if(dn&&q.air&&gp<7+hv*0.1){const m=3+Math.max(0,gp)*3;if(hv>m){const k=Math.max(m/hv,(hv-2*C.stop*h)/hv);q.vx*=k;q.vz*=k;}}   // slower just above the ground, the faster he comes the earlier
  const c=J.over(X,w.x,w.z,w.y);if(c<1e8&&ty>0){const d=c-w.y-C.tall-0.15;ty=Math.min(ty,Math.max(0,d*3),brake(d,0));}
  q.vy+=cl(ty-q.vy,-C.vac*h,C.vac*h);if(!up&&!dn&&A(q.vy)<0.02)q.vy=0;
  const p={x:w.x+q.vx*h,z:w.z+q.vz*h};let y=w.y+q.vy*h;
  slide(X,q,w,p,Math.min(y,w.y));
  if(ctx&&ctx.cars&&y-J.ground(X,p.x,p.z)<3.4)for(const c of ctx.cars){const hh=c.h||(c.type==="bus"||c.type==="van"?3.1:1.7);if(y-J.ground(X,c.x,c.z)>hh)continue;const R=G.RWS||X.R,d=R.boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p.x,p.z);if(d<0.5){const dx=p.x-c.x,dz=p.z-c.z,l=H(dx,dz)||1;const x=p.x+dx/l*(0.55-d),z=p.z+dz/l*(0.55-d);if(!solid(X,x,z,y,0.3)){p.x=x;p.z=z;}}}
  p.x=cl(p.x,X.x0+3,X.x1-3);p.z=cl(p.z,X.z0+3,X.z1-3);
  const g=J.under(X,p.x,p.z,Math.max(y,w.y),C.r),fl=J.floor(X,p.x,p.z,g.k);
  if(fl){if(y<g.y+Math.min(fl,0.6)){y=Math.max(y,g.y+0.05);q.vy=Math.max(0.4,q.vy);}}
  else if(y<=g.y+0.02){if(q.vy<=0.05){const v=H(q.vx,q.vz);if(!up&&v<4.6){// touch down: always soft
    q.imp=-q.vy;y=g.y;q.air=false;q.roof=g.k==="roof";q.lands++;w.v=Math.min(2,v);q.vx=q.vz=q.vy=0;ev=q.roof?"roof":"land";}else{y=g.y+0.02;q.vy=up?0.5:0;const k=Math.max(0,1-5*h);q.vx*=k;q.vz*=k;}}else y=g.y;}
  w.x=p.x;w.z=p.z;w.y=y;}
 const v=H(q.vx,q.vz);if(q.air){if(v>1.2){const e=Math.atan2(Math.sin(Math.atan2(q.vx,q.vz)-w.yaw),Math.cos(Math.atan2(q.vx,q.vz)-w.yaw));w.turn=cl(e,-1,1)*0.3;w.yaw+=cl(e*5,-C.turn,C.turn)*dt;}else w.turn=0;w.v=v;}
 q.max=Math.max(q.max,w.y);const want=!q.air?0:up?1:dn?0.35:0.6+0.25*Math.min(1,v/C.fast);q.thr+=(want-q.thr)*Math.min(1,dt*7);return ev;};
/* walking about on a roof: walls of higher parts stop him, over the edge he simply hangs in the air */
J.roofWalk=function(X,q,w,inp,dt){q.t+=dt;q.thr*=Math.exp(-dt*6);const mx=inp.mx||0,mz=inp.mz||0,m=Math.min(1,H(mx,mz)),tv=(inp.run?4.6:1.6)*m;if(m>0.05){const e=Math.atan2(mx,mz)-w.yaw,a=Math.atan2(Math.sin(e),Math.cos(e));w.yaw+=cl(a*8,-6,6)*dt;}
 w.v+=cl(tv-w.v,-9*dt,6*dt);if(tv<=0&&w.v<0.05)w.v=0;const n=Math.max(1,Math.ceil(w.v*dt/0.3));for(let i=0;i<n;i++){const p={x:w.x+Math.sin(w.yaw)*w.v*dt/n,z:w.z+Math.cos(w.yaw)*w.v*dt/n};slide(X,{vx:0,vz:0,t:0},w,p,w.y);const s=J.under(X,p.x,p.z,w.y,0.3);w.x=p.x;w.z=p.z;if(w.y-s.y>0.9||s.k==="ground"){q.air=true;q.roof=false;q.vx=Math.sin(w.yaw)*w.v;q.vz=Math.cos(w.yaw)*w.v;q.vy=0;return"edge";}w.y+=(s.y-w.y)*Math.min(1,dt*14);}
 w.ph=(w.ph||0)+dt*w.v*(w.v>3?1.9:2.6);w.run=!!inp.run&&w.v>2.5;w.surf="roof";return null;};
G.RWJ=J;if(typeof module!=="undefined")module.exports=J;
})(typeof window!=="undefined"?window:globalThis);
