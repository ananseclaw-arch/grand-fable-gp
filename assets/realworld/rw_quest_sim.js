/* rw_quest_sim.js - Real World adventure rules (job 1223-1201): tasks, the six chapters, golden stars, ramps, places, good-driver stars, rewards.
   Pure like rw_sim.js: no THREE, no DOM, no chance. Exposes RWQ on window and module.exports (test_gp_rwquest.js drives this exact code).
   Kid-safety: every reward is earned from a fixed table, nothing is ever taken away, nobody can be hit, nothing is sent anywhere.
   Off switch: ?quest=off (rw_quest.js) - then none of this runs and the city is the one from before. */
(function(G){
"use strict";
const R=typeof module!=="undefined"&&typeof require!=="undefined"?require("./rw_sim.js"):G.RWS;
const {ms,clamp,angWrap,pathAt}=R,MPH=R.MPH;
/* what differs per version: rw_version.js (switches) and rw_pack.js (tasks, rewards, words). This file is the same everywhere. */
const nd=typeof module!=="undefined"&&typeof require!=="undefined",VER=nd?require("./rw_version.js"):G.RW_VER,PK=nd?require("./rw_pack.js"):G.RW_PACK;
const ON=Object.assign({},VER.tasks);   // 0 switches a part off
const {TASKS,CHAPTERS,LAND,OPENS,STARS,STAR_AIR,REWARDS,MILES}=PK;


const BY={};TASKS.forEach(t=>{BY[t.id]=t;});
/* seconds the test driver needs (tools/par.js measures them); par = x1.6, a clock that can run out = x3 */
const DRIVER=/*PAR*/{taxi1:62,taxi2:106,taxi3:138,taxi4:191,del1:70,del2:97,del3:181,del4:228,res1:154,res2:55,res3:151,pup1:197,pup2:154,pup3:230,park1:54,park2:37,park3:36,tt1:53,tt2:62,tt3:310}/*PAR*/;
/* the same driver at town speed (job 1224-0949, tools/tasks_all.sh): only the tasks that take longer there. Q.real picks the clock */
const DRIVER_TOWN={taxi2:115,taxi4:210,del2:114,del4:238,res3:194,pup1:207,pup2:182,park1:55,park3:37,tt1:62,tt2:66,tt3:331},secs=(id,real)=>real&&DRIVER_TOWN[id]||DRIVER[id];
const parOf=(id,real)=>BY[id]&&BY[id].par?BY[id].par:DRIVER[id]?Math.round(secs(id,real)*1.6):120,limitOf=(id,real)=>DRIVER[id]?Math.round(secs(id,real)*3):1e9;

/* ---------- explore ---------- */
const RAMPS=[{id:"r1",name:"Stadium jump",x:1262,z:-330,yaw:0},{id:"r2",name:"Harbour jump",x:170,z:752,yaw:Math.PI/2},{id:"r3",name:"Park jump",x:110,z:-800,yaw:0}];
/* ---------- placing things in the city ---------- */
const FIG=2.7;   // people and pets stand this far behind the kerb
function free(W,x,z,r){return!R.blockedAt(W,x,z,r)&&!R.inWater(W,x,z)&&!(W.reserve||[]).some(f=>f(x,z,1));}
function sigNear(W,x,z,d){return W.signals.some(N=>Math.hypot(N.x-x,N.z-z)<d);}
/* the kerb lane nearest to a hint; slides along the road until the pavement beside it is free */
function kerb(W,x,z,yaw,o){o=o||{};const opt=Object.assign({noHwy:true},yaw!=null?{yaw}:{});const p=R.nearestLanePoint(W,x,z,opt);if(!p)return null;const E=W.edges[p.L.e],L=E.lanes[p.L.dir][E.nl-1],off=E.med+(L.i+0.5)*R.LANE;
  for(let k=0;k<60;k++){const s=p.s+(k%2?1:-1)*Math.ceil(k/2)*2;if(s<9||s>L.path.len-9)continue;const q=pathAt(L.path,s,{}),rx=-q.dz,rz=q.dx,f=E.hw-off+FIG,fx=q.x+rx*f,fz=q.z+rz*f;
    if(L.closed||sigNear(W,q.x,q.z,26)||W.reserve.some(g=>g(q.x,q.z,7)||g(fx,fz,2))||!free(W,fx,fz,0.7)||W.q&&W.q.used.some(u=>Math.hypot(u[0]-q.x,u[1]-q.z)<(o.gap||14)))continue;
    if(o.reach&&!clearLine(W,q.x,q.z,fx,fz,2.4))continue;
    return{x:q.x,z:q.z,yaw:Math.atan2(q.dx,q.dz),fx,fz,e:E.i,hw:E.hw,s,lane:L.id,face:Math.atan2(-rx,-rz)};}
  return null;}
function clearLine(W,ax,az,bx,bz,stop){const L=Math.hypot(bx-ax,bz-az);for(let d=0;d<=L-stop;d+=0.6)if(R.blockedAt(W,ax+(bx-ax)*d/L,az+(bz-az)*d/L,1.25))return false;return true;}
/* take trees, lamps, bins and signs out of a box so a car can get in (same idea as the garage yards) */
function clearBox(W,x,z,yaw,hx,hz){const c=Math.cos(yaw),s=Math.sin(yaw),inB=(px,pz,m)=>{const dx=px-x,dz=pz-z;return Math.abs(dx*c-dz*s)<hx+m&&Math.abs(dx*s+dz*c)<hz+m;};
  for(const o of W.statics.slice())if(o.t===1&&(o.tag==="tree"||o.tag==="pole"||o.tag==="prop")&&inB(o.x,o.z,0.6)&&!W.sigHeads.some(h=>h.px===o.x&&h.pz===o.z))R.rmStatic(W,o);
  W.furn=W.furn.filter(f=>f.far||!inB(f.x,f.z,0.6));W.extraF=W.extraF.filter(f=>f.wk||!inB(f.x,f.z,0.6));
  const gone=f=>inB(f.x,f.z,0.6)&&!f.wk;for(const a of W.fh.m.values())for(let i=a.length-1;i>=0;i--)if(gone(a[i]))a.splice(i,1);W.softs=W.softs.filter(f=>!gone(f));
  W.reserve.push(inB);return inB;}
/* parking places of our own: [edge, side, metres along, middle this far past the pavement, kind] */
const BAYS={b1:{e:187,side:-1,s:78,d:5.2,k:"in",w:4.4,l:7.2,tol:[1.25,1.7,0.40]},b2:{e:239,side:-1,s:66,d:2.2,k:"side",w:3.0,l:7.4,tol:[0.75,1.1,0.24]},b3:{e:71,side:1,s:96,d:5.4,k:"back",w:3.2,l:6.4,tol:[0.65,1.1,0.22]}};
function makeBay(W,id){const B=BAYS[id],E=W.edges[B.e],q=pathAt(E.path,B.s,{}),nx=-q.dz*B.side,nz=q.dx*B.side,o=E.hw+E.sw+B.d,x=q.x+nx*o,z=q.z+nz*o,along=Math.atan2(q.dx*B.side,q.dz*B.side),into=Math.atan2(nx,nz),yaw=B.k==="side"?along:B.k==="back"?angWrap(into+Math.PI):into;
  const deep=E.sw+B.d+(B.k==="side"?3:6),m=E.hw+deep/2;clearBox(W,q.x+nx*m,q.z+nz*m,into,B.k==="side"?19:9,deep/2+0.4);
  const lo=E.med+(E.nl-0.5)*R.LANE,P=Object.assign({id,x,z,yaw,into,along,nx,nz,e:E.i,cones:[],vans:[],lane:{x:q.x+nx*lo,z:q.z+nz*lo,yaw:along}},{k:B.k,w:B.w,l:B.l,tol:B.tol});
  const at=(a,b)=>[x+Math.sin(yaw)*a+Math.cos(yaw)*b,z+Math.cos(yaw)*a-Math.sin(yaw)*b];
  if(B.k==="side")for(const b of[-1.75,1.75])for(const a of[-3.2,-1.1,1.1,3.2]){const p=at(a,b),f={k:"cone",x:p[0],z:p[1],yaw:0,d:E.d,wk:1};W.extraF.push(f);R.addSoft(W,f,0.2);P.cones.push(f);}
  if(B.k==="back")for(const b of[-1,1]){const p=at(0,b*(B.w/2+1.1));W.addBox(p[0],p[1],1.0,2.5,yaw,"lm");P.vans.push({x:p[0],z:p[1],yaw});}
  return P;}
function makeRamp(W,D){const r=Object.assign({len:9,w:6,h:1.5},D);r.sx=Math.sin(r.yaw);r.cz=Math.cos(r.yaw);const l0=1.5,m=(l0+r.len)/2,o=W.addBox(r.x+r.sx*m,r.z+r.cz*m,r.w/2,(r.len-l0)/2,r.yaw,"ramp");o.rp=r;W.reserve.push((x,z,g)=>{const dx=x-r.x,dz=z-r.z,l=dx*r.sx+dz*r.cz;return l>-61-g&&l<70+g&&Math.abs(dx*r.cz-dz*r.sx)<3.4+g;});return r;}
/* everything the adventure adds to a freshly built city */
function world(W){const q=W.q={used:[],marks:{},bays:{},ramps:[],stars:[],places:[],goals:{}};W.qev=[];W.dirtOn=!!ON.wash;
  if(ON.explore){q.ramps=RAMPS.map(D=>makeRamp(W,D));W.ramps=q.ramps;}
  for(const id in BAYS)q.bays[id]=makeBay(W,id);
  const put=(p,why)=>{if(!p)throw new Error("no kerb for "+why);q.used.push([p.x,p.z]);return p;};
  const mark=t=>{const m=q.marks[t.id]={id:t.id,type:t.type,p:null,st:[]};const same=Object.values(q.marks).find(o=>o.p&&BY[o.id].from[0]===t.from[0]&&BY[o.id].from[1]===t.from[1]);
    m.p=same?same.p:put(kerb(W,t.from[0],t.from[1],t.from[2]),t.id);
    t.stages.forEach((s,i)=>{let g=null;
      if(s.k==="stop"){const old=s.kofi?m.p:Object.values(q.goals).find(o=>o.key===s.at.join());g=old?old.p||old:put(kerb(W,s.at[0],s.at[1],s.at[2]),t.id+i);if(!s.kofi)q.goals[t.id+i]={key:s.at.join(),p:g};g={x:g.x,z:g.z,yaw:g.yaw,fx:g.fx,fz:g.fz,face:g.face,r:8};}
      else if(s.k==="find")g={x:s.at[0],z:s.at[1],r:s.r,spots:s.spots.map(h=>put(kerb(W,h[0],h[1],null,{reach:1}),t.id+" pet"))};
      else if(s.k==="park")g=q.bays[s.bay];
      else if(s.k==="act")g={x:m.p.x,z:m.p.z,yaw:m.p.yaw,fx:m.p.fx,fz:m.p.fz,face:m.p.face,r:18};   // something to do by hand, at the place where the task starts
      else g=gate(W,s);
      m.st.push(g);});};
  for(const t of TASKS)if(!t.hero)mark(t);
  q.boards=[["pizza",q.marks.del1.p],["clinic",q.marks.res1.st[0]],["vet",q.marks.res2.st[0]]].map(([id,g])=>board(W,id,g)).filter(Boolean);
  q.chap=CHAPTERS.map(c=>{const o=Object.values(q.goals).find(g=>g.key===c.goal.slice(0,2).join());const p=o?o.p:put(kerb(W,c.goal[0],c.goal[1]),"chapter "+c.n);return{x:p.x,z:p.z,yaw:p.yaw,fx:p.fx,fz:p.fz,face:p.face,r:8};});
  if(ON.explore){STARS.forEach((h,i)=>{q.stars.push(Object.assign({i},star(W,h)));});STAR_AIR.forEach(id=>{const r=q.ramps.find(o=>o.id===id);q.stars.push({i:q.stars.length,x:r.x+r.sx*(r.len+10),z:r.z+r.cz*(r.len+10),y:3.1,air:id,d:R.districtAt(W.M,r.x,r.z).id});});
    const add=(id,name,x,z,r)=>{const lp=R.nearestLanePoint(W,x,z);q.places.push({id,name,x,z,r:Math.max(r||40,(lp?lp.d:0)+12),d:R.districtAt(W.M,x,z).id});};
    const seen=new Set();for(const p of W.M.pois){if(p.kind==="landmark"&&seen.has(p.name))continue;seen.add(p.name);add(p.id,p.name,p.x,p.z);}
    for(const Y of W.svc)add(Y.id,Y.name+(/2$/.test(Y.id)?" 2":""),Y.x,Y.z);
    const g=id=>q.marks[id];add("clinic","Fable City Clinic",g("res1").st[0].x,g("res1").st[0].z);add("vet","Animal Clinic",g("res2").st[0].x,g("res2").st[0].z);add("pizza","Kora Pizza",g("del1").p.x,g("del1").p.z);for(const r of q.ramps)add(r.id,r.name,r.x,r.z);}
  for(const t of TASKS)if(t.hero)mark(t);   // the goals of the characters come last, so everything above stands where it always stood
  return q;}
/* a signboard on two posts behind the waiting place, turned a little towards the cars that arrive */
function board(W,id,g){const l=Math.hypot(g.fx-g.x,g.fz-g.z),ax=(g.fx-g.x)/l,az=(g.fz-g.z)/l,dx=Math.sin(g.yaw),dz=Math.cos(g.yaw);for(const o of[2.8,3.6,2.2,4.6])for(const a of[4,-4,5.5,-5.5,7.5,-7.5,9.5,11,0]){const x=g.fx+ax*o+dx*a,z=g.fz+az*o+dz*a;if(!free(W,x,z,2.2)||R.surfaceAt(W,x,z)==="road")continue;const yaw=Math.atan2(-ax*0.8-dx*0.6,-az*0.8-dz*0.6);W.addBox(x,z,2.1,0.14,yaw,"lm");return{id,x,z,yaw};}return null;}
function star(W,h){const hwy=Math.abs(h[0])>1400||Math.abs(h[1])>1150,p=R.nearestLanePoint(W,h[0],h[1],hwy?{cls:"hwy"}:{noHwy:true}),E=W.edges[p.L.e],L=E.lanes[p.L.dir][E.nl-1],off=E.med+(L.i+0.5)*R.LANE,extra=h[2]===0?0:h[2]===1?E.hw-off+2.4:E.hw+E.sw-off+4.2;
  for(let k=0;k<90;k++){const s=p.s+(k%2?1:-1)*Math.ceil(k/2)*2;if(s<8||s>L.path.len-8)continue;const c=pathAt(L.path,s,{}),x=c.x-c.dz*extra,z=c.z+c.dx*extra;
    if(L.closed||!free(W,x,z,1.4)||W.reserve.some(f=>f(c.x,c.z,3))||sigNear(W,c.x,c.z,24)||W.q.stars.some(o=>Math.hypot(o.x-x,o.z-z)<40)||W.q.used.some(u=>Math.hypot(u[0]-x,u[1]-z)<12)||extra&&!clearLine(W,c.x,c.z,x,z,2.6))continue;
    return{x,z,y:R.heightAt(W,x,z)+1.1,lx:c.x,lz:c.z,yaw:Math.atan2(c.dx,c.dz),d:R.districtAt(W.M,x,z).id};}
  throw new Error("no place for star "+h);}
function gate(W,s){if(s.ring!=null){const RL=R.ringLoop(W),q=pathAt(RL.P,RL.len*s.ring,{}),lp=R.nearestLanePoint(W,q.x,q.z,{cls:"hwy",yaw:Math.PI/2}),L0=W.lanes.find(L=>L.cls==="hwy"&&R.nearestLanePoint(W,5,-1197,{cls:"hwy",yaw:Math.PI/2}).L===L);
    const sg=L0.dir===1?1:-1,dx=q.dx*sg,dz=q.dz*sg,o=6.65;void lp;return{x:q.x-dz*o,z:q.z+dx*o,yaw:Math.atan2(dx,dz),half:7.3,gate:1};}
  const p=R.nearestLanePoint(W,s.at[0],s.at[1],{noHwy:true,yaw:s.at[2]}),E=W.edges[p.L.e],off=E.med+(p.L.i+0.5)*R.LANE,c={x:p.x+Math.cos(p.yaw)*off,z:p.z-Math.sin(p.yaw)*off};
  return{x:c.x,z:c.z,yaw:p.yaw,half:E.hw+1,gate:1,lx:p.x,lz:p.z};}

/* ---------- the way there: from the car, along the roads, keeping right. Ring Road only when there is no other way (or for the lap) ---------- */
function onEdge(W,x,z,hwy){let p=hwy?R.nearestLanePoint(W,x,z,{cls:"hwy"}):null;if(!p||p.d>20)p=R.nearestLanePoint(W,x,z);if(!p)return null;const E=W.edges[p.L.e],P=E.path;let best=0,bd=1e9;for(let i=0;i<P.pts.length-1;i++){const r=R.dSeg(x,z,P.pts[i][0],P.pts[i][1],P.pts[i+1][0],P.pts[i+1][1]);if(r.d<bd){bd=r.d;best=P.cum[i]+r.t*(P.cum[i+1]-P.cum[i]);}}return{E,s:best,d:bd};}
function path(W,ax,az,bx,bz,o){o=o||{};const A=onEdge(W,ax,az),B=onEdge(W,bx,bz,o.hwy);if(!A||!B)return null;const useH=o.hwy||A.E.cls==="hwy"||B.E.cls==="hwy";
  const part=(E,s0,s1)=>{if(Math.abs(s1-s0)<0.5)return[];const f=s0<s1,p=R.cutPath(E.pts,Math.min(s0,s1),Math.max(s0,s1));return f?p:p.slice().reverse();};
  let pts=null,len=0;
  if(A.E===B.E&&!(o.yaw!=null&&Math.abs(B.s-A.s)>30&&heading(A,B.s>A.s)*1<-0.5)){pts=part(A.E,A.s,B.s);len=Math.abs(A.s-B.s);}
  else pts=solve(useH)||solve(true);
  function heading(Q,fwd){const q=pathAt(Q.E.path,Q.s,{}),k=fwd?1:-1;return(Math.sin(o.yaw)*q.dx+Math.cos(o.yaw)*q.dz)*k;}
  function solve(h){const g=new Map(),came=new Map(),open=new Set(),done=new Set(),end=new Map([[B.E.a,B.s],[B.E.b,B.E.path.len-B.s]]);
    const start=(n,d,fwd)=>{const c=d+(o.yaw!=null&&heading(A,fwd)<-0.3?(o.turn==null?90:o.turn):0);if(!g.has(n)||c<g.get(n)){g.set(n,c);came.set(n,null);open.add(n);}};start(A.E.b,A.E.path.len-A.s,true);start(A.E.a,A.s,false);
    let best=null,bc=1e18;while(open.size){let cur=-1,bf=1e18;for(const n of open){const v=g.get(n);if(v<bf){bf=v;cur=n;}}if(bf>=bc)break;open.delete(cur);done.add(cur);if(end.has(cur)&&bf+end.get(cur)<bc){bc=bf+end.get(cur);best=cur;}
      for(const ei of W.nodes[cur].edges){const E=W.edges[ei];if(E.cls==="hwy"&&!h)continue;if(ei===A.E.i||ei===B.E.i)continue;const n=E.a===cur?E.b:E.a;if(done.has(n))continue;const c=bf+E.path.len+(E.d==="park"?0:6);if(!g.has(n)||c<g.get(n)){g.set(n,c);came.set(n,[cur,ei]);open.add(n);}}}
    if(best==null)return null;len=bc;let out=part(B.E,best===B.E.a?0:B.E.path.len,B.s),c=best;while(came.get(c)){const[p,ei]=came.get(c),E=W.edges[ei];out=(E.a===p?E.pts:E.pts.slice().reverse()).concat(out);c=p;}
    return part(A.E,A.s,c===A.E.b?A.E.path.len:0).concat(out);}
  if(!pts)return null;const cl=[];for(const p of pts)if(!cl.length||Math.hypot(p[0]-cl[cl.length-1][0],p[1]-cl[cl.length-1][1])>0.6)cl.push(p);
  let real=0;for(let i=1;i<cl.length;i++)real+=Math.hypot(cl[i][0]-cl[i-1][0],cl[i][1]-cl[i-1][1]);
  return{pts:cl,right:cl.length>1?R.offsetPts(cl,o.off==null?1.85:o.off):cl,len:real};}

/* ---------- the saved part: P.rw.q ---------- */
const num=(v,a,b)=>typeof v==="number"&&isFinite(v)?clamp(Math.floor(v),a,b):a,list=(v,ok)=>Array.isArray(v)?v.slice(0,200).filter((x,i,a)=>ok(x)&&a.indexOf(x)===i):[];
function load(raw){const o=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{},P={v:1,ch:num(o.ch,0,6),done:{},puz:list(o.puz,n=>Number.isInteger(n)&&n>=1&&n<=6),stars:"",places:[],gd:num(o.gd,0,99999),km:num(o.km,0,1999),paint:{},plate:"",wash:num(o.wash,0,99999)};
  const d=o.done&&typeof o.done==="object"&&!Array.isArray(o.done)?o.done:{};for(const t of TASKS)if(d[t.id]>=1)P.done[t.id]=num(d[t.id],1,3);
  const n=STARS.length+STAR_AIR.length,s=typeof o.stars==="string"?o.stars:"";for(let i=0;i<n;i++)P.stars+=s[i]==="1"?"1":"0";
  P.places=list(o.places,x=>typeof x==="string"&&x.length<16);
  const have=unlocked(P);if(o.paint&&typeof o.paint==="object")for(const c of R.RW_CAR_ORDER)if(have.has(o.paint[c]))P.paint[c]=o.paint[c];
  if(have.has(o.plate))P.plate=o.plate;return P;}
const dump=Q=>JSON.parse(JSON.stringify(Q.prog));
const starCount=P=>{let n=0;for(const c of P.stars)if(c==="1")n++;return n;};
const met=(P,n)=>(n.ch==null||P.ch>=n.ch)&&(n.st==null||starCount(P)>=n.st)&&(n.gd==null||P.gd>=n.gd)&&(n.pl==null||P.places.length>=n.pl)&&(n.h==null||P.done[n.h]>=1);
function unlocked(P){const s=new Set();for(const r of REWARDS)if(met(P,r.need))s.add(r.id);return s;}
function stickers(P){const o=[];for(const t of TASKS)if(!t.hero)o.push({id:t.id,name:t.name,type:t.type,on:!!P.done[t.id]});for(const c of CHAPTERS)o.push({id:"c"+c.n,name:c.title,type:"chapter",on:P.ch>=c.n});for(const m of MILES)o.push({id:m.id,name:m.name,type:m.need.gd?"driver":m.need.pl?"place":"star",on:met(P,m.need)});return o;}

/* ---------- running it ---------- */
function init(W,saved){const Q={W,state:"free",cur:null,stage:0,t:0,count:0,smooth:1,touch:0,stopT:0,goal:null,sleep:null,slowN:0,tries:{},spot:null,ref:0,ev:[],prog:load(saved),block:0,lastV:0,over:0,bays:new Set(),near:null,cool:0};W.qev=[];Q.have=unlocked(Q.prog);return Q;}
function chapter(Q){return Q.prog.ch<6?CHAPTERS[Q.prog.ch]:null;}
/* what the story wants next: {k:"task",ids} | {k:"riddle"} | {k:"go"} | null */
function next(Q){const c=ON.adv&&chapter(Q);if(!c)return null;const ids=c.tasks.filter(id=>!Q.prog.done[id]);if(ids.length)return{k:"task",ids,c};if(c.riddle&&!Q.prog.puz.includes(c.n))return{k:"riddle",c};return{k:"go",c};}
/* the goals of a character (rw_hero_sim.js) are open one after the other, and only for the one who is played now: Q.hero={id,g} */
const mine=(Q,t)=>!!Q.hero&&Q.hero.id===t.hero&&t.n<=Q.hero.g+1;
function avail(Q){if(!ON.tasks)return[];if(!ON.adv)return TASKS.filter(t=>!t.hero||mine(Q,t)).map(t=>t.id);const s=new Set(Object.keys(Q.prog.done));for(let i=0;i<=Q.prog.ch;i++)OPENS[i].forEach(id=>s.add(id));return TASKS.filter(t=>t.hero?mine(Q,t):s.has(t.id)).map(t=>t.id);}
/* one marker per place: when two tasks start at the same kerb, the story's one (then the undone one) is offered */
function markers(Q){const n=next(Q),want=n&&n.k==="task"?n.ids:[],by=new Map();for(const id of avail(Q)){const p=Q.W.q.marks[id].p,o=by.get(p),rank=(want.includes(id)?4:0)+(Q.prog.done[id]?0:2);if(!o||rank>o.rank)by.set(p,{id,p,rank,type:BY[id].type,want:want.includes(id),done:Q.prog.done[id]||0});}return[...by.values()];}
const say=(Q,k,o)=>{if(Q.ev.length<60)Q.ev.push(Object.assign({k},o));};
const quiet=Q=>Q.state==="active"&&!!Q.cur&&(Q.cur.type==="trial"||Q.cur.type==="rescue");   // no speed or red-light notes here, and no driver stars either
function begin(Q,id){Q.cur=BY[id];Q.state="active";Q.stage=-1;Q.t=0;Q.smooth=1;Q.touch=0;Q.over=0;Q.neat=1;Q.count=Q.cur.type==="trial"?3:0;Q.aS=0;Q.ready=false;Q.tries[id]=(Q.tries[id]||0)+1;for(const b of Object.values(Q.W.q.bays))b.cones.forEach(c=>{if(c.kd){const i=Q.W.knocked.indexOf(c);if(i>=0)Q.W.knocked.splice(i,1);c.kd=null;Q.W.knockV++;}});stageOn(Q);say(Q,"start",{id});}
function stageOn(Q){Q.stage++;Q.stopT=0;Q.spot=null;Q.sLeft=0;const m=Q.W.q.marks[Q.cur.id],s=Q.cur.stages[Q.stage],g=m.st[Q.stage];Q.st=s;
  if(s.k==="find"){Q.goal=null;const n=(Q.tries[Q.cur.id]-1+(Q.prog.done[Q.cur.id]?1:0))%g.spots.length;Q.spot=g.spots[n];Q.R0=null;Q.ref=null;Q.shy=0;Q.sT=0;}else Q.goal=g;}
function start(Q,id){if(!BY[id]||Q.state==="active"||!avail(Q).includes(id))return false;begin(Q,id);return true;}
function retry(Q){if(!Q.cur)return false;const id=Q.cur.id;begin(Q,id);return true;}
function close(Q){if(Q.cur)Q.sleep=Q.W.q.marks[Q.cur.id].p;Q.state="free";Q.cur=null;Q.st=null;Q.goal=null;Q.spot=null;Q.count=0;Q.near=null;Q.cool=1;}
function cancel(Q){if(Q.state==="offer"){Q.sleep=Q.W.q.marks[Q.offer].p;Q.state="free";Q.offer=null;Q.cool=1;return true;}if(!Q.cur)return false;const id=Q.cur.id;close(Q);say(Q,"cancel",{id});return true;}
function puzzle(Q,pick){const n=next(Q);if(!n||n.k!=="riddle")return false;if(pick!==n.c.riddle.a)return false;Q.prog.puz.push(n.c.n);say(Q,"solved",{ch:n.c.n});return true;}
function gains(Q){const now=unlocked(Q.prog),out=[];for(const r of REWARDS)if(now.has(r.id)&&!Q.have.has(r.id))out.push(r);Q.have=now;if(out.length)say(Q,"reward",{list:out});return out;}
function drv(Q,why){if(!ON.driver)return;Q.prog.gd++;say(Q,"gdstar",{why});gains(Q);}
function finish(Q){const c=Q.cur,id=c.id,par=parOf(id,Q.real);let st;
  if(Q.aS)st=Q.aS;else if(c.type==="parking")st=Math.max(1,(Q.neat>0.75?3:Q.neat>0.4?2:1)-(Q.touch?1:0));else if(c.type==="puppy")st=3-(Q.smooth<0.6?1:0);else if(c.type==="trial")st=Q.t<=par*0.8125?3:Q.t<=par*1.25?2:1;else st=(Q.smooth>=0.9?1:0)+(Q.t<=par?1:0)+1;
  const first=!Q.prog.done[id];Q.prog.done[id]=Math.max(Q.prog.done[id]||0,st);Q.state="done";Q.goal=null;const n=next(Q);
  say(Q,"finish",{id,stars:st,first,t:Q.t,smooth:Q.smooth,story:n&&n.k!=="task"&&first?n.k:null});if(Q.smooth>=0.9&&!Q.aS&&c.type!=="trial"&&Q.block<=0)drv(Q,"smooth");gains(Q);}
/* a pet or a waiting friend is only drawn when the car is slow or far: nobody is ever beside a fast car */
function shown(car,x,z){const d=Math.hypot(car.x-x,car.z-z),m=Math.abs(car.v)*MPH;if(m>40)return d>26;if(m>4){const s=R.RW_CARS[car.id];return R.boxDist(car.x,car.z,car.yaw,s.len/2,s.w/2,x,z)>2.6;}return R.boxDist(car.x,car.z,car.yaw,2.4,1.05,x,z)>0.7;}
function heat(Q,car){if(!Q.spot)return 0;return clamp(1-(Math.hypot(Q.spot.fx-car.x,Q.spot.fz-car.z)-8)/((Q.R0||200)),0,1);}
function gateHit(g,car,o){const s=Math.sin(g.yaw),c=Math.cos(g.yaw),f=(x,z)=>[(x-g.x)*s+(z-g.z)*c,(x-g.x)*c-(z-g.z)*s],a=f(car.x,car.z);return Math.abs(a[1])<g.half+0.5&&a[0]>-3&&a[0]<9;}
function bayFit(b,car){const s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=car.x-b.x,dz=car.z-b.z,ll=Math.abs(dx*c-dz*s),lf=Math.abs(dx*s+dz*c),an=Math.abs(Math.sin(car.yaw-b.yaw)),right=b.k!=="back"||Math.cos(car.yaw-b.yaw)>0;return{ll,lf,an,right,ok:right&&ll<b.tol[0]&&lf<b.tol[1]&&an<b.tol[2],neat:1-(ll/b.tol[0]+lf/b.tol[1]+an/b.tol[2])/3};}
function step(W,Q,car,dt,ctx){ctx=ctx||{};const kind=Q.real?47:40;/* slow enough to say hello: any speed the smallest streets allow */const drive=ctx.drive!==false,m=Math.abs(car.v)*MPH,P=Q.prog,q=W.q,ev=W.qev;W.qev=[];Q.cool=Math.max(0,Q.cool-dt);
  // --- driver stars + smoothness: fed by what the city already notices ---
  let bad=0;for(const e of ev){if(e.k==="crash"||e.k==="traffic"&&e.lv||e.k==="scrape"){bad=1;Q.block=20;P.km=0;Q.touch=1;Q.smooth-=e.k==="scrape"?0.12:0.25;}else if(e.k==="speed"&&!e.ok||e.k==="red"){if(!quiet(Q)){P.km=0;Q.smooth-=0.1;}}else if(e.k==="knock"){if(e.kind==="cone")Q.touch=1;}
    else if(e.k==="washed"){P.wash++;}else if(!quiet(Q)&&Q.block<=0&&e.k==="goodstop")drv(Q,"red");else if(!quiet(Q)&&Q.block<=0&&e.k==="park"){const k=ctx.bay||Math.round(car.x)+","+Math.round(car.z);if(!Q.bays.has(k)){Q.bays.add(k);drv(Q,"park");}}}
  Q.block=Math.max(0,Q.block-dt);
  if(drive&&!quiet(Q)&&!bad&&Q.block<=0&&m>3&&(car.surf==="road"||car.surf==="deck")){Q.dm=(Q.dm||0)+Math.abs(car.v)*dt;if(Q.dm>=1){const k=Math.floor(Q.dm);Q.dm-=k;P.km+=k;if(P.km>=2000){P.km=0;drv(Q,"road");}}}
  if(Q.state==="active"&&Q.st.k==="act"){const g=Q.goal,w=ctx.who||car,r=Math.min(Math.hypot(g.x-w.x,g.z-w.z),Math.hypot(g.fx-w.x,g.fz-w.z))<g.r&&(!drive||m<2.5);if(r!==Q.ready){Q.ready=r;if(r)say(Q,"ready",{act:Q.st.act});}}else Q.ready=false;
  if(!drive)return;
  // --- golden stars + places ---
  if(ON.explore){for(const s of q.stars)if(P.stars[s.i]!=="1"&&Math.abs(s.x-car.x)<4&&Math.abs(s.z-car.z)<4&&Math.hypot(s.x-car.x,s.z-car.z)<3.5&&(!s.air||car.air||car.y>1)){P.stars=P.stars.slice(0,s.i)+"1"+P.stars.slice(s.i+1);say(Q,"star",{i:s.i,n:starCount(P)});gains(Q);}
    if(ON.places&&(Q.pk=(Q.pk||0)+1)%12===0)for(const p of q.places)if(!P.places.includes(p.id)&&Math.hypot(p.x-car.x,p.z-car.z)<p.r){P.places.push(p.id);say(Q,"place",{id:p.id,name:p.name,n:P.places.length});}}
  if(Q.state==="free"){let mk=null,bd=1e9;
    if(Q.sleep&&Math.hypot(Q.sleep.x-car.x,Q.sleep.z-car.z)>15)Q.sleep=null;
    if((Q.mk=(Q.mk||0)+1)%6===1||!Q.list)Q.list=markers(Q);
    for(const o of Q.list){const d=Math.hypot(o.p.x-car.x,o.p.z-car.z);if(d<bd){bd=d;mk=o;}}Q.near=mk&&bd<60?mk:null;
    if(mk&&bd<7&&Q.sleep!==mk.p&&Q.cool<=0&&!car.air){if(m<kind){Q.state="offer";Q.offer=mk.id;say(Q,"offer",{id:mk.id});}else if(!Q.slowN){Q.slowN=1;say(Q,"slow",{});}}else if(bd>30)Q.slowN=0;
    // the story's own goal: the place in the riddle, or the fair
    const n=next(Q);Q.goal=null;if(n&&n.k==="go"){const g=q.chap[n.c.n-1];Q.goal=g;if(Math.hypot(g.x-car.x,g.z-car.z)<g.r&&m<2.5){Q.stopT+=dt;if(Q.stopT>0.8){Q.stopT=0;P.ch=n.c.n;Q.goal=null;Q.list=null;say(Q,"chapter",{ch:P.ch});gains(Q);}}else Q.stopT=0;}
    return;}
  if(Q.state!=="active")return;
  if(Q.count>0){const a=Math.ceil(Q.count);Q.count-=dt;const b=Math.ceil(Math.max(0,Q.count));if(a!==b)say(Q,"count",{n:b});return;}
  Q.t+=dt;const c=Q.cur,g=q.marks[c.id].st[Q.stage],s=Q.st;
  {const bk=(R.RW_CARS[car.id]||{}).bike;/* the cars hold and brake harder now (job 1229-1518): what the help does by itself is still smooth driving */if(car.latA>(bk?9:11.5))Q.smooth-=0.06*dt;if(Q.lastV-Math.abs(car.v)>(bk?7:12.5)*dt&&Math.abs(car.v)*MPH>42)Q.smooth-=0.12*dt;}Q.lastV=Math.abs(car.v);Q.smooth=clamp(Q.smooth,0,1);
  if(c.clock==="hard"&&Q.t>limitOf(c.id,Q.real)){Q.state="timeup";Q.goal=null;say(Q,"timeup",{id:c.id});return;}
  let ok=0;
  if(s.k==="stop"){if(Math.hypot(g.x-car.x,g.z-car.z)<g.r&&m<2.5){Q.stopT+=dt;if(Q.stopT>0.8)ok=1;}else Q.stopT=0;}
  else if(s.k==="gate"){if(gateHit(g,car))ok=1;}
  else if(s.k==="park"){const f=bayFit(g,car);Q.fit=f;if(f.ok&&m<1){Q.stopT+=dt;if(Q.stopT>0.7){Q.neat=f.neat;ok=1;}}else Q.stopT=0;}
  else if(s.k==="act"){}
  else{const d=Math.hypot(Q.spot.fx-car.x,Q.spot.fz-car.z);if(Q.R0==null){Q.R0=Math.max(260,d*1.8);Q.ref=d;}
    Q.sT+=dt;if(Q.sT>(Q.hintT||HINT)&&!Q.goal){Q.goal={x:Q.spot.x,z:Q.spot.z,yaw:Q.spot.yaw,r:8,hint:1};say(Q,"hint",{pet:s.pet});}   // after a while the pet calls out and the arrow comes back: nobody has to search for ever
    const pr=Q.spot.hw+FIG+2.9;/* near enough from either side of the road */if(d<pr&&m<kind)ok=1;else if(d<pr+5&&m>=kind){if(!Q.shy){Q.shy=1;say(Q,"shy",{pet:s.pet});}}else if(d>40)Q.shy=0;
    if(!ok&&Math.abs(d-Q.ref)>14){say(Q,d<Q.ref?"warmer":"colder",{});Q.warm=d<Q.ref?1:-1;Q.ref=d;}}
  if(ok)goOn(Q);}
function goOn(Q){const c=Q.cur,g=Q.W.q.marks[c.id].st[Q.stage];if(Q.stage+1<c.stages.length){const from=Q.st,spot=Q.spot;stageOn(Q);say(Q,"stage",{n:Q.stage,did:from.k,got:from.got||null,pet:from.pet||null,x:spot?spot.fx:g.x,z:spot?spot.fz:g.z});}else finish(Q);}
/* the thing done by hand is over: score against need [1 star, 2 stars, 3 stars]. false = not enough yet, he may simply try again */
function act(Q,score){if(Q.state!=="active"||Q.st.k!=="act"||!Q.ready)return false;const n=Q.st.need;if(!(score>=n[0]))return false;Q.aS=Math.max(Q.aS,score>=n[2]?3:score>=n[1]?2:1);Q.ready=false;goOn(Q);return true;}

const HINT=100;
const RWQ={v:1,HINT,ON,TASKS,BY,CHAPTERS,LAND,OPENS,RAMPS,STARS,REWARDS,MILES,BAYS,DRIVER,DRIVER_TOWN,FIG,world,path,load,dump,init,step,act,start,cancel,retry,close,puzzle,next,chapter,avail,markers,unlocked,stickers,starCount,heat,shown,bayFit,quiet,parOf,limitOf,clearLine};
G.RWQ=RWQ;if(typeof module!=="undefined")module.exports=RWQ;
})(typeof window!=="undefined"?window:globalThis);
