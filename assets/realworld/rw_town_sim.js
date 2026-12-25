/* rw_town_sim.js - "My city", the rules (job 1225-0917): an empty piece of land west of 6 West Avenue that the player fills. A snap grid, roads, buildings, money, undo, save,
   and joining it all to the real city: road graph and lanes (traffic, GPS, driving help), pavements (people), walls (collisions), surfaces, lamps and trees.
   Pure state and geometry, no drawing: rw_town.js draws it, test_gp_rwtown.js runs this exact code in Node.
   Nothing here touches the city until apply() is called, and clear() puts the city back exactly as it was. */
(function(G){"use strict";
const R=G.RWS||(typeof require==="function"?require("./rw_sim.js"):null),hyp=Math.hypot;
const C=26,NC=9,NR=16,N=NC*NR,X0=-1451,Z0=52,HW=4,SW=4,H=C/2,GATE_X=-1200;       // cell size, columns (west to east), rows (north to south), middle of the first cell
const GATES=[{r:3,z:130},{r:8,z:260},{r:13,z:390}],MAIN=8*NC+NC-1;                 // rows that meet a junction of 6 West Avenue; the middle one is always open
const RECT=[X0-H,Z0-H,X0+(NC-1)*C+H,Z0+(NR-1)*C+H],DEAD=9;
const DIR=[[1,0],[0,1],[-1,0],[0,-1]];                                               // east, south, west, north
const cx=c=>X0+(c%NC)*C,cz=c=>Z0+Math.floor(c/NC)*C,id=(c,r)=>c<0||r<0||c>=NC||r>=NR?-1:r*NC+c;
const cellAt=(x,z)=>id(Math.floor((x-RECT[0])/C),Math.floor((z-RECT[1])/C));
const step=(c,d)=>id(c%NC+DIR[d][0],Math.floor(c/NC)+DIR[d][1]);

/* ---------- what can be built. w,d = cells (front is the south side at turn 0), kind, ppl = people who live there, h = height for tapping it, g = "p" paved or "g" lawn,
   box = solid parts [middle u, middle v, half u, half v], pole = [u, v, radius], trees = [u, v, size] ---------- */
const KIT={
 cottage:{kind:"home",w:1,d:1,ppl:3,h:8,g:"g",box:[[0,-1.5,5.5,4.5]],trees:[[-9,6.5,0.8],[9.5,-8,0.95]]},
 row:{kind:"home",w:1,d:1,ppl:8,h:12,g:"g",box:[[0,-1,10.8,5]],trees:[[-9.8,9.2,0.65],[9.8,9.2,0.65]]},
 flats:{kind:"home",w:1,d:1,ppl:24,h:24,g:"g",box:[[0,-1,9,7]],trees:[[-10,9,0.8],[10,9,0.8]]},
 villa:{kind:"home",w:2,d:1,ppl:4,h:9,g:"g",box:[[-8,-2,9,6],[4,-5,3,3]],pool:[14,1.5,6.5,3.6],trees:[[22,-9,1.1],[-22.5,8,0.9],[7,9,0.7]]},
 tower:{kind:"home",w:2,d:2,ppl:90,h:70,g:"p",box:[[0,-3,13,13]],trees:[[-20,18,1],[20,18,1],[-20,-19,1],[20,-19,1]]},
 corner:{kind:"shop",w:1,d:1,h:12,g:"p",box:[[0,-2,8,7]]},
 cafe:{kind:"shop",w:1,d:1,h:12,g:"p",box:[[0,-3,8,6]],trees:[[-10.5,8.6,0.7]]},
 bakery:{kind:"shop",w:1,d:1,h:12,g:"p",box:[[0,-2,8,7]],trees:[[10.5,8.6,0.7]]},
 market:{kind:"shop",w:2,d:1,h:12,g:"p",box:[[0,-3,20,7]]},
 cinema:{kind:"shop",w:2,d:1,h:18,g:"p",box:[[0,-2.5,16,8]],trees:[[-21,6,0.9],[21,6,0.9]]},
 wood:{kind:"park",w:1,d:1,h:9,g:"g",trees:[[-7,-7,1.2],[6.5,-8,1],[0,0.5,1.3],[-8,6,0.9],[8,7,1.1]]},
 garden:{kind:"park",w:1,d:1,h:4,g:"g",path:1,bench:[[-3.4,-3.4,2.356],[3.4,3.4,-0.785]],trees:[[-8.5,-8.5,0.9],[8.5,-8.5,0.9],[8.5,8.5,0.7],[-8.5,8.5,0.7]]},
 play:{kind:"park",w:1,d:1,h:5,g:"g",box:[[-5.5,-5,1.6,1.6],[6,-5.5,2.8,0.35],[-6,5.5,2.2,2.2]],bench:[[6,8.6,3.142]],trees:[[10.5,10,0.7],[-10.8,-10.8,0.8]]},
 court:{kind:"park",w:1,d:1,h:5,g:"p",pole:[[0,-11.6,0.25],[0,11.6,0.25]]},
 lake:{kind:"park",w:2,d:2,h:6,g:"g",round:[[0,0,14]],bench:[[-17.5,-5,1.571],[17.5,5,-1.571],[0,18.2,3.142]],trees:[[-20,-19,1.2],[19,-20,1.1],[21,19,1.2],[-20,19,1],[-3,-21,1.1]]},
 fountain:{kind:"mark",w:1,d:1,h:6,g:"p",round:[[0,0,6]],bench:[[0,-9.2,0],[0,9.2,3.142]],trees:[[-10.5,-10.5,0.8],[10.5,-10.5,0.8],[10.5,10.5,0.8],[-10.5,10.5,0.8]]},
 clock:{kind:"mark",w:1,d:1,h:30,g:"p",box:[[0,0,3.2,3.2]],trees:[[-10,-10,0.8],[10,-10,0.8]]},
 arch:{kind:"mark",w:1,d:1,h:16,g:"p",box:[[-6,0,2,2.4],[6,0,2,2.4]],trees:[[-10.6,8,0.7],[10.6,8,0.7]]},
 wheel:{kind:"mark",w:2,d:2,h:44,g:"p",box:[[-14,0,1.6,4.6],[14,0,1.6,4.6],[0,0,5,3]],trees:[[-21,20,1],[21,20,1],[-21,-20,1],[21,-20,1]]},
 dome:{kind:"mark",w:2,d:2,h:24,g:"p",round:[[0,-3,13]],trees:[[-21,18,1],[21,18,1],[-21,-20,1],[21,-20,1]]}};
const TABS={road:["road","lamp","tree"],home:["cottage","row","villa","flats","tower"],shop:["corner","bakery","cafe","market","cinema"],park:["wood","garden","play","court","lake"],mark:["fountain","clock","arch","dome","wheel"]};
const size=(k,t)=>t&1?[KIT[k].d,KIT[k].w]:[KIT[k].w,KIT[k].d];
/* a point of a building (u right, v to the front) in the world */
const mid=it=>{const s=size(it.k,it.t);return[cx(it.c)+(s[0]-1)*H,cz(it.c)+(s[1]-1)*H];};
const at=(it,u,v)=>{const m=mid(it),a=it.t*Math.PI/2,s=Math.round(Math.sin(a)),k=Math.round(Math.cos(a));return[m[0]+u*k+v*s,m[1]-u*s+v*k];};

/* ================= the plan ================= */
function make(cfg,wallet){const T={road:new Uint8Array(N),lamp:new Uint8Array(N),tree:new Uint8Array(N),items:[],occ:new Int32Array(N),seq:1,undo:[],cfg:Object.assign({cost:{},pay:{},back:1},cfg||{}),w:wallet||{c:0},acc:0,ver:0,grp:null};T.road[MAIN]=1;return T;}
const cellsOf=(k,c,t)=>{const s=size(k,t),o=[],a=c%NC,b=Math.floor(c/NC);if(a+s[0]>NC||b+s[1]>NR)return null;for(let j=0;j<s[1];j++)for(let i=0;i<s[0];i++)o.push(id(a+i,b+j));return o;};
const free=(T,k,c,t,not)=>{const L=cellsOf(k,c,t);return!!L&&L.every(q=>!T.road[q]&&(!T.occ[q]||T.occ[q]===not));};
const itemAt=(T,c)=>c<0||!T.occ[c]?null:T.items.find(i=>i.id===T.occ[c])||null;
const mark=(T,it,v)=>{for(const q of cellsOf(it.k,it.c,it.t))T.occ[q]=v;};
/* a road that is two lanes wide twice over would be a car park, not a street: no 2 x 2 block of road */
function canRoad(T,c){if(c<0||T.occ[c])return"busy";const a=c%NC,b=Math.floor(c/NC),on=(i,j)=>{const q=id(i,j);return q>=0&&T.road[q];};for(const i of[-1,1])for(const j of[-1,1])if(on(a+i,b)&&on(a,b+j)&&on(a+i,b+j))return"wide";return"ok";}
/* which way it should face: the side that has a road, joined ones first */
function faceRoad(T,k,c,t0,not){const J=joined(T);let best=null,bs=-1;for(let q=0;q<4;q++){const t=(t0+q)&3,p=fit(T,k,c,t,not);if(p==null)continue;const s=front(T,k,p,t,J);if(s>bs+0.001){bs=s;best={c:p,t};}}return best;}
/* 2 = its front looks at a joined road, 1 = at any road, 0 = at none */
function front(T,k,c,t,J){const s=size(k,t),a=c%NC,b=Math.floor(c/NC);let m=0;const look=q=>{if(q>=0&&T.road[q])m=Math.max(m,J[q]?2:1);};if(t===0)for(let i=0;i<s[0];i++)look(id(a+i,b+s[1]));else if(t===2)for(let i=0;i<s[0];i++)look(id(a+i,b-1));else if(t===1)for(let j=0;j<s[1];j++)look(id(a+s[0],b+j));else for(let j=0;j<s[1];j++)look(id(a-1,b+j));return m;}
/* the finger is on cell c: the big ones slide so that they still cover it. Gives the top left cell */
function fit(T,k,c,t,not){if(c<0)return null;const s=size(k,t),a=c%NC,b=Math.floor(c/NC);for(let j=0;j<s[1];j++)for(let i=0;i<s[0];i++){const p=id(a-i,b-j);if(p>=0&&free(T,k,p,t,not))return p;}return null;}
/* road cells that a car can reach from 6 West Avenue */
function joined(T){const J=new Uint8Array(N),st=[];for(const g of GATES){const c=id(NC-1,g.r);if(T.road[c]){J[c]=1;st.push(c);}}while(st.length){const c=st.pop();for(let d=0;d<4;d++){const q=step(c,d);if(q>=0&&T.road[q]&&!J[q]){J[q]=1;st.push(q);}}}return J;}
const gateOf=c=>c%NC===NC-1?GATES.find(g=>g.r===Math.floor(c/NC))||null:null;
/* bit d set = the road goes on that way (the gate cells also go east, to the avenue) */
function arms(T,c){let m=0;for(let d=0;d<4;d++){const q=step(c,d);if(q>=0&&T.road[q])m|=1<<d;}if(gateOf(c))m|=1;return m;}
const bits=m=>(m&1)+(m>>1&1)+(m>>2&1)+(m>>3&1);

/* ---------- every change goes through here: one step back per touch, money and all ---------- */
const snap=T=>JSON.stringify(dump(T));
function begin(T){if(!T.grp)T.grp={s:snap(T),c:T.w.c,ver:T.ver};}
function end(T){const g=T.grp;T.grp=null;if(!g||g.ver===T.ver)return false;T.undo.push(g);if(T.undo.length>80)T.undo.shift();return true;}
const one=(T,f)=>{const own=!T.grp;if(own)begin(T);const r=f();if(own)end(T);return r;};
function undo(T){end(T);const g=T.undo.pop();if(!g)return false;fill(T,JSON.parse(g.s));T.w.c=Math.max(0,g.c);T.ver++;return true;}
function forget(T){T.undo.length=0;T.grp=null;}
const cost=(T,k)=>Math.max(0,Math.round(T.cfg.cost[k]||0)),back=(T,k)=>Math.round(cost(T,k)*T.cfg.back);
function road(T,c,on){return one(T,()=>{if(c<0)return"out";if(on){if(T.road[c])return"same";const r=canRoad(T,c);if(r!=="ok")return r;T.road[c]=1;}else{if(!T.road[c])return"same";if(c===MAIN)return"gate";T.road[c]=T.lamp[c]=T.tree[c]=0;}T.ver++;return"ok";});}
/* lamps and street trees stand on the pavement of a road cell */
function deco(T,k,c,on){return one(T,()=>{if(c<0||!T.road[c])return"road";const A=k==="lamp"?T.lamp:T.tree,v=on?1:0;if(A[c]===v)return"same";A[c]=v;T.ver++;return"ok";});}
function place(T,k,c,t){return one(T,()=>{if(!KIT[k])return"none";const p=t==null?faceRoad(T,k,c,0):(q=>q==null?null:{c:q,t})(fit(T,k,c,t));if(!p)return"busy";const m=cost(T,k);if(T.w.c<m)return"short";T.w.c-=m;const it={id:T.seq++,k,c:p.c,t:p.t};T.items.push(it);mark(T,it,it.id);T.ver++;T.last=it.id;return"ok";});}
function move(T,i,c){return one(T,()=>{const it=T.items.find(q=>q.id===i);if(!it)return"none";const p=fit(T,it.k,c,it.t,i);if(p==null)return"busy";if(p===it.c)return"same";mark(T,it,0);it.c=p;mark(T,it,i);T.ver++;return"ok";});}
function turn(T,i){return one(T,()=>{const it=T.items.find(q=>q.id===i);if(!it)return"none";for(let q=1;q<4;q++){const t=(it.t+q)&3,p=fit(T,it.k,it.c,t,i);if(p==null)continue;mark(T,it,0);it.c=p;it.t=t;mark(T,it,i);T.ver++;return"ok";}return"busy";});}
function remove(T,i){return one(T,()=>{const n=T.items.findIndex(q=>q.id===i);if(n<0)return"none";const it=T.items[n];mark(T,it,0);T.items.splice(n,1);T.w.c+=back(T,it.k);T.ver++;return"ok";});}
/* everything away, the gate road stays. The money comes back the same way as when each one is removed */
function empty(T){return one(T,()=>{for(const it of T.items)T.w.c+=back(T,it.k);T.items.length=0;T.occ.fill(0);T.road.fill(0);T.lamp.fill(0);T.tree.fill(0);T.road[MAIN]=1;T.ver++;return"ok";});}
const worth=T=>T.items.reduce((s,i)=>s+back(T,i.k),0);

/* ---------- save: short, and anything odd in an old or damaged save is left out, never a crash ---------- */
const hex=A=>{let s="";for(let i=0;i<N;i+=4){let v=0;for(let k=0;k<4;k++)if(A[i+k])v|=1<<k;s+=v.toString(16);}return s;},unhex=(s,f)=>{if(typeof s!=="string")return;for(let i=0;i<N;i++){const v=parseInt(s[i>>2],16);if(v>>(i&3)&1)f(i);}};
const dump=T=>({v:1,r:hex(T.road),l:hex(T.lamp),t:hex(T.tree),i:T.items.map(i=>[i.k,i.c,i.t])});
function fill(T,raw){T.items.length=0;T.occ.fill(0);T.road.fill(0);T.lamp.fill(0);T.tree.fill(0);T.road[MAIN]=1;if(!raw||typeof raw!=="object")return T;unhex(raw.r,c=>{if(!T.road[c]&&canRoad(T,c)==="ok")T.road[c]=1;});unhex(raw.l,c=>{if(T.road[c])T.lamp[c]=1;});unhex(raw.t,c=>{if(T.road[c])T.tree[c]=1;});
  if(Array.isArray(raw.i))for(const q of raw.i.slice(0,N)){if(!Array.isArray(q)||!Object.prototype.hasOwnProperty.call(KIT,q[0])||!Number.isInteger(q[1])||q[1]<0||q[1]>=N)continue;const t=q[2]&3;if(!free(T,q[0],q[1],t))continue;const it={id:T.seq++,k:q[0],c:q[1],t};T.items.push(it);mark(T,it,it.id);}return T;}
const load=(raw,cfg,w)=>fill(make(cfg,w),raw);

/* ---------- people and shops. A shop beside a joined road earns a little while the player is in the city; more homes bring more customers.
   Nothing is ever taken away and nothing happens while the game is closed ---------- */
function onRoad(T,it,J){for(const c of cellsOf(it.k,it.c,it.t))for(let d=0;d<4;d++){const q=step(c,d);if(q>=0&&T.road[q]&&J[q])return true;}return false;}
function stats(T){const J=joined(T);let ppl=0,shops=0,open=0,sum=0,homes=0,off=0;for(const it of T.items){const K=KIT[it.k],ok=onRoad(T,it,J);if(!ok&&K.kind!=="park")off++;if(K.kind==="home"){homes++;if(ok)ppl+=K.ppl;}if(K.kind==="shop"){shops++;if(ok){open++;sum+=T.cfg.pay[it.k]||0;}}}
  const busy=open?Math.min(1,ppl/(open*12)):0;return{ppl,homes,shops,open,off,busy,rate:Math.round(sum*(0.5+0.5*busy)*10)/10,roads:T.road.reduce((a,b)=>a+b,0),loose:T.road.reduce((a,b,i)=>a+(b&&!J[i]?1:0),0)};}
function earn(T,dt){if(!T.items.length)return 0;T.acc+=dt;if(T.acc<60)return 0;T.acc-=60;T.pf=(T.pf||0)+stats(T).rate;const n=Math.floor(T.pf+1e-6);T.pf-=n;if(n>0)T.w.c=Math.min(9999999,T.w.c+n);return n;}

/* ================= the shape of a road cell: what is street and what is pavement (the drawing uses the same numbers) ================= */
function roadIn(m,u,v){const n=bits(m),a=Math.abs(u),b=Math.abs(v),e=u>=0?m&1:m&4,s=v>=0?m&2:m&8;if(n<2&&hyp(u,v)<=DEAD)return true;if(e&&s)return a<=HW||b<=HW||a<7&&b<7&&hyp(7-a,7-b)>3;if(e)return b<=HW;if(s)return a<=HW;return hyp(a,b)<=HW;}
/* what is under a point: road, walk, grass, or null outside the land */
function surf(T,A,x,z){if(x<RECT[0]||x>-1204||z<RECT[1]||z>RECT[3])return null;
  if(x>RECT[2]){for(const g of GATES)if(T.road[id(NC-1,g.r)]){const d=Math.abs(z-g.z);if(d<=HW)return"road";if(d<=H&&x<-1208)return x<-1222||d<=HW+SW?"walk":null;}return null;}
  const c=cellAt(x,z);if(c<0)return null;if(T.road[c])return roadIn(A[c],x-cx(c),z-cz(c))?"road":"walk";const it=itemAt(T,c);if(!it)return"grass";const K=KIT[it.k];if(K.g==="p")return"walk";
  const m=mid(it),a=it.t*Math.PI/2,s=Math.round(Math.sin(a)),k=Math.round(Math.cos(a)),dx=x-m[0],dz=z-m[1],u=dx*k-dz*s,v=dx*s+dz*k;if(K.path)return Math.abs(u)<1.5||Math.abs(v)<1.5||hyp(u,v)<4.5?"walk":"grass";if(K.kind==="home"&&v>0&&Math.abs(u-(K.box[0][0]))<1.2)return"walk";return"grass";}
/* how high the ground is drawn there */
function lift(T,x,z){if(x<RECT[0]||x>-1204||z<RECT[1]||z>RECT[3])return null;const s=surf(T,T._A||(T._A=armsAll(T)),x,z);if(s==null)return null;if(s==="road")return 0;if(x>RECT[2])return 0.15;const c=cellAt(x,z);return T.road[c]||T.occ[c]?0.15:0;}
function armsAll(T){const A=new Uint8Array(N);for(let c=0;c<N;c++)if(T.road[c])A[c]=arms(T,c);return A;}

/* ---------- lamps, trees, benches: [{k,x,z,yaw,s}] ---------- */
function things(T){const o=[],A=armsAll(T),put=(k,x,z,yaw,s)=>o.push({k,x,z,yaw:yaw||0,s:s||1,d:"town",tw:1});
  for(let c=0;c<N;c++){if(!T.road[c])continue;const m=A[c],x=cx(c),z=cz(c),str=m===5||m===10,p=(f,r,d)=>{const e=DIR[d];return[x+e[0]*f-e[1]*r,z+e[1]*f+e[0]*r];};   // f along the arm, r to its right
    if(!T.lamp[c]&&!T.tree[c])continue;const n=bits(m);
    if(str){const d=m===5?0:1;for(const s of[-1,1]){if(T.lamp[c]){const q=p(0,s*4.55,d);put("lamp",q[0],q[1],Math.atan2(q[0]-x,q[1]-z)+Math.PI);}if(T.tree[c])for(const f of[-7,7]){const q=p(f,s*4.95,d);put("tree",q[0],q[1],0,0.75+((c*7+f+s)&3)*0.08);}}continue;}
    if(n<2){for(let d=0;d<4;d++)if(!(m>>d&1)&&(n===0||m>>((d+2)&3)&1)){const q=p(10.2,0,d);if(T.lamp[c])put("lamp",q[0],q[1],Math.atan2(q[0]-x,q[1]-z)+Math.PI);if(T.tree[c])for(const r of[-6,6]){const w=p(9.6,r,d);put("tree",w[0],w[1],0,0.8);}}continue;}
    for(let d=0;d<4;d++)if(m>>d&1){if(T.lamp[c]){const q=p(11,4.55,d);put("lamp",q[0],q[1],Math.atan2(-DIR[d][1],DIR[d][0])+Math.PI);}if(T.tree[c]){const q=p(12,-4.95,d);put("tree",q[0],q[1],0,0.8);}}}
  for(const it of T.items){const K=KIT[it.k];for(const q of K.trees||[]){const p=at(it,q[0],q[1]);put("tree",p[0],p[1],0,q[2]);}for(const q of K.bench||[]){const p=at(it,q[0],q[1]);put("bench",p[0],p[1],q[2]+it.t*Math.PI/2);}}
  return o;}

/* ================= joined to the city ================= */
const ROWS=["Hibiscus Street","Mango Street","Drum Street","Poppy Street","Kingfisher Street","Shea Street","Lantern Street","Weaver Street","Newtown Road","Pebble Street","Cocoa Street","Heron Street","Orchard Street","Ginger Street","Sunbird Street","Acacia Street"],COLS=["Far Lane","Palm Lane","Well Lane","Quiet Lane","Middle Lane","Kite Lane","Clay Lane","Fern Lane","Gate Lane"];
/* put the city back: everything of the last apply() goes */
function clear(W){const B=W._tb;if(!B)return;W.edges.length=B.e;W.nodes.length=B.n;W.lanes.length=B.l;W.pieces.length=B.p;W.conns.length=B.c;W.side.length=B.s;for(const k of B.sb)delete W.sb[k];
  for(const[Nd,e,i]of B.ends){Nd.edges=Nd.edges.filter(q=>!e.includes(q));Nd.lanesIn=Nd.lanesIn.filter(L=>!L.tw);Nd.conns=Nd.conns.filter(q=>!q.tw);for(const q of Nd.conns)for(const o of q.conf)if(o.tw)q.conf.delete(o);for(const L of Nd.lanesIn)L.outs=L.outs.filter(q=>!q.tw);}
  W.statics=W.statics.filter(o=>!o.tw);W.furn=W.furn.filter(f=>!f.tw);for(const Hh of[W.sh,W.eh,W.lh,W.sideH])for(const[k,a]of Hh.m){let n=0;for(const o of a)if(!(o.tw||o.L&&o.L.tw))a[n++]=o;if(n)a.length=n;else Hh.m.delete(k);}
  W.town=null;stale(W);W._tb=null;}
/* answers that were worked out for the old streets */
function stale(W){W._prev=null;W._folkNet=null;for(const E of W.edges){E._xp=null;E._xm=null;}}
function bezPt(a,b,c,d,t){const u=1-t;return[0,1].map(i=>u*u*u*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i]);}
/* the turning circle: in on the right, once round the middle, out on the other side. f,r = forward and right */
const LOOP=(()=>{const o=[],r=5.6,a0=-25*Math.PI/180,p=[r*Math.cos(a0),r*Math.sin(a0)],t=[-Math.sin(a0),Math.cos(a0)],q=[1.85,-10];for(let i=0;i<8;i++)o.push(bezPt(q,[1.85,-6.6],[p[0]-t[0]*3,p[1]-t[1]*3],p,i/8));const a1=Math.PI-a0;for(let i=0;i<=22;i++){const a=a0+(a1-a0)*i/22;o.push([r*Math.cos(a),r*Math.sin(a)]);}for(let i=7;i>=0;i--)o.push([-o[i][0],o[i][1]]);return o;})();
function apply(W,T,o){o=o||{};clear(W);const A=T._A=armsAll(T),J=joined(T),B=W._tb={e:W.edges.length,n:W.nodes.length,l:W.lanes.length,p:W.pieces.length,c:W.conns.length,s:W.side.length,sb:[],ends:[]};
  // junctions, bends and ends become nodes; the straight cells between them one street
  const node=new Map(),isN=c=>!(A[c]===5||A[c]===10)||false,nodeOf=c=>{let q=node.get(c);if(!q){q={i:W.nodes.length,x:cx(c),z:cz(c),edges:[],lanesIn:[],conns:[],sig:null,occ:new Map(),tw:1,cell:c,hwy:false,dead:bits(A[c])<2};W.nodes.push(q);node.set(c,q);}return q;},fresh=[];
  const ext=g=>W.nodes.slice(0,B.n).find(q=>Math.abs(q.x-GATE_X)<1&&Math.abs(q.z-g.z)<1);
  const edge=(a,b,name)=>{const E={i:W.edges.length,a:a.i,b:b.i,cls:"street",hw:HW,sw:SW,med:0,nl:1,pts:[[a.x,a.z],[b.x,b.z]],path:R.makePath([[a.x,a.z],[b.x,b.z]]),name,d:"town",lanes:{1:[],"-1":[]},tw:1};const M=W.M.cls.street;E.med=M.med;E.nl=1;W.edges.push(E);a.edges.push(E.i);b.edges.push(E.i);fresh.push(E);const r=HW+SW+1;W.eh.add(E,Math.min(a.x,b.x)-r,Math.min(a.z,b.z)-r,Math.max(a.x,b.x)+r,Math.max(a.z,b.z)+r);};
  for(let c=0;c<N;c++){if(!J[c])continue;const g=gateOf(c),r=Math.floor(c/NC);if(!isN(c))continue;const a=nodeOf(c);
    if(g){const e=ext(g);if(e){B.ends.push([e]);edge(a,e,ROWS[r]);}}
    for(const d of[0,1]){if(!(A[c]>>d&1))continue;let q=step(c,d);if(q<0)continue;while(q>=0&&!isN(q))q=step(q,d);if(q<0)continue;/* runs out to the avenue: below */edge(a,nodeOf(q),d?COLS[c%NC]:ROWS[r]);}}
  // a gate cell on a straight east-west street is no node of its own: the street runs on to the avenue
  for(const g of GATES){const c=id(NC-1,g.r);if(!J[c]||isN(c))continue;let q=step(c,2);while(!isN(q))q=step(q,2);const e=ext(g);if(e){B.ends.push([e]);edge(nodeOf(q),e,ROWS[g.r]);}}
  B.ends.forEach(q=>q.push(fresh.map(E=>E.i)));
  // setbacks, lanes, lane points: the same sums as RWS.world
  const dirAt=(E,n)=>{const P=E.pts,k=E.a===n,p=k?P[0]:P[P.length-1],q=k?P[1]:P[P.length-2],L=hyp(q[0]-p[0],q[1]-p[1]);return[(q[0]-p[0])/L,(q[1]-p[1])/L];},touched=new Set();
  const put=(n,e,v)=>{const k=n+":"+e;if(!(k in W.sb))B.sb.push(k);W.sb[k]=v;};
  for(const E of fresh)for(const n of[E.a,E.b]){const Nd=W.nodes[n],d=dirAt(E,n);touched.add(Nd);let m=0;if(Nd.dead)m=10;else for(const oj of Nd.edges){if(oj===E.i)continue;const O=W.edges[oj],q=dirAt(O,n);if(d[0]*q[0]+d[1]*q[1]<-0.9)continue;m=Math.max(m,O.hw+O.sw*0.5+3);}put(n,E.i,m);}
  for(const E of fresh){const sA=W.sb[E.a+":"+E.i],sB=W.sb[E.b+":"+E.i],len=E.path.len;for(const dir of[1,-1]){const base=R.cutPath(E.pts,sA,len-sB);if(dir<0)base.reverse();const L={id:W.pieces.length,kind:0,e:E.i,dir,i:0,n:1,cls:"street",from:dir>0?E.a:E.b,to:dir>0?E.b:E.a,path:R.makePath(R.offsetPts(base,E.med+R.LANE/2)),outs:[],cars:[],d:"town",tw:1};
      W.pieces.push(L);W.lanes.push(L);E.lanes[dir].push(L);W.nodes[L.to].lanesIn.push(L);for(let s=0;s<=L.path.len;s+=5){const p=R.pathAt(L.path,s);W.lh.add({L,s,x:p.x,z:p.z},p.x,p.z,p.x,p.z);}}}
  // ways through each junction that has a new street
  for(const Nd of touched){const deg=Nd.edges.length;for(const L of Nd.lanesIn){const E=W.edges[L.e],P=L.path.pts,pe=P[P.length-1],pp=P[P.length-2],dl=hyp(pe[0]-pp[0],pe[1]-pp[1]),din=[(pe[0]-pp[0])/dl,(pe[1]-pp[1])/dl];
      for(const oj of Nd.edges){if(oj===E.i&&deg>1)continue;const O=W.edges[oj];if(!E.tw&&!O.tw)continue;const dout=dirAt(O,Nd.i),cr=din[0]*dout[1]-din[1]*dout[0],dot=din[0]*dout[0]+din[1]*dout[1],turn=dot>0.82?"s":cr>0?"r":"l",M2=O.lanes[O.a===Nd.i?1:-1][0];if(!M2)continue;const a=pe,b=M2.path.pts[0];let pts;
        if(oj===E.i){const n=[-din[1],din[0]];pts=LOOP.map(q=>[Nd.x+n[0]*q[0]+din[0]*q[1],Nd.z+n[1]*q[0]+din[1]*q[1]]);pts[0]=a.slice();pts[pts.length-1]=b.slice();}
        else if(turn==="s")pts=[a,[(a[0]+b[0])/2,(a[1]+b[1])/2],b];
        else{const X=[din[0]?b[0]:a[0],din[0]?a[1]:b[1]];pts=[];for(let i=0;i<=12;i++){const t=i/12,u=1-t;pts.push([u*u*a[0]+2*u*t*X[0]+t*t*b[0],u*u*a[1]+2*u*t*X[1]+t*t*b[1]]);}}
        const K={id:W.pieces.length,kind:1,node:Nd.i,from:L,to:M2,turn,path:R.makePath(pts),cars:[],conf:new Set(),cls:"street",tw:1},ang=oj===E.i?5.2:Math.acos(Math.max(-1,Math.min(1,dot))),rad=ang>0.05?K.path.len/ang:1e4;K.vmax=Math.min(40,Math.sqrt(2.6*rad));
        if(oj===E.i)L.loop={to:M2,pts,v:3.6};W.pieces.push(K);W.conns.push(K);Nd.conns.push(K);L.outs.push(K);}}
    const S=Nd.conns.map(c=>{const o=[];for(let s=0;s<=c.path.len;s+=1)o.push(R.pathAt(c.path,s,{}));return o;});
    for(let i=0;i<Nd.conns.length;i++)for(let j=i+1;j<Nd.conns.length;j++){if(!Nd.conns[i].tw&&!Nd.conns[j].tw)continue;let hit=false;for(const p of S[i]){for(const q of S[j])if(hyp(p.x-q.x,p.z-q.z)<2.6){hit=true;break;}if(hit)break;}if(hit){Nd.conns[i].conf.add(Nd.conns[j]);Nd.conns[j].conf.add(Nd.conns[i]);}}}
  // pavements for the people
  for(const E of fresh){const sA=W.sb[E.a+":"+E.i],sB=E.path.len-W.sb[E.b+":"+E.i];if(sB-sA<4)continue;const base=[];for(let s=sA;s<sB-0.5;s+=20){const p=R.pathAt(E.path,s);base.push([p.x,p.z]);}{const p=R.pathAt(E.path,sB);if(base.length>1&&sB-sA-20*(base.length-1)<3)base.pop();base.push([p.x,p.z]);}
    for(const side of[1,-1]){const S={e:E.i,side,path:R.makePath(R.offsetPts(base,side*(HW+SW/2))),n:side,d:"town",tw:1};W.side.push(S);S.path.pts.forEach(p=>W.sideH.add(S,p[0],p[1],p[0],p[1]));}}
  // walls and small things
  const box=(it,q,tag)=>{const p=at(it,q[0],q[1]),s=it.t&1;W.addBox(p[0],p[1],s?q[3]:q[2],s?q[2]:q[3],0,tag).tw=1;};
  for(const it of T.items){const K=KIT[it.k],tag=K.kind==="mark"?"lm":K.kind==="park"?"lm":"bld";for(const q of K.box||[])box(it,q,tag);if(K.pool)box(it,K.pool,"lm");for(const q of K.round||[]){const p=at(it,q[0],q[1]);W.addCirc(p[0],p[1],q[2],"lm").tw=1;}for(const q of K.pole||[]){const p=at(it,q[0],q[1]);W.addCirc(p[0],p[1],q[2],"pole").tw=1;}}
  const F=T.furn=things(T);for(const f of F){W.furn.push(f);W.addCirc(f.x,f.z,f.k==="tree"?0.45:f.k==="lamp"?0.22:0.5,f.k==="tree"?"tree":f.k==="lamp"?"pole":"prop").tw=1;}
  if(!W._ty){W._ty=1;const y0=W.yard;W.yard=(x,z)=>{const t=W.town;if(t&&x<-1204&&x>RECT[0]){const s=surf(t,t._A,x,z);if(s)return s;}return y0?y0(x,z):null;};}
  W.town=T;stale(W);return W;}
/* cars on streets that are about to change leave quietly; so do people */
function evict(W,TR,PD){if(TR)for(const c of TR.cars.slice()){const P=c.piece;if(P.tw||c.res&&c.res.tw||(c.plan||[]).some(q=>q&&(q.tw||q.to.tw))||P.kind===1&&P.to.outs.some(q=>q.tw)){const a=P.cars,i=a.indexOf(c);if(i>=0)a.splice(i,1);if(c.res){W.nodes[c.res.node]&&W.nodes[c.res.node].occ.delete(c.id);c.res=null;}TR.cars.splice(TR.cars.indexOf(c),1);}}
  if(PD)for(const p of PD.list.slice())if(p.x<GATE_X+14&&p.x>RECT[0]-20&&p.z>RECT[1]-20&&p.z<RECT[3]+20){if(G.RWF&&PD.folk)G.RWF.drop(PD,p);else PD.list.splice(PD.list.indexOf(p),1);}}
/* cars that wait for each other in short streets and get nowhere: after a while one of them leaves when nobody is looking */
function unjam(W,TR,dt,me){for(const c of TR.cars)if(c.type==="bus"){/* buses are too long for the small corners */if(c.piece.tw){c.type="van";c.len=R.T_TYPES.van.len;c.w=R.T_TYPES.van.w;}else if(c.plan[0]&&c.plan[0].tw&&!c.res)c.plan[0]=c.piece.outs.find(q=>!q.tw&&q.turn==="s")||c.piece.outs.find(q=>!q.tw)||c.plan[0];}
 for(const c of TR.cars){if(!c.piece.tw){c.jam=0;continue;}c.jam=c.v<0.3?(c.jam||0)+dt:0;}// the player and one car, nose to nose, each waiting for the other: after a while the other one gives up
 const o=me.aidWho||me.pin&&me.pin.dyn,lk=o&&o.piece&&o.piece.path&&Math.abs(me.v||0)<0.3&&o.v<0.3&&!(o.piece.kind===0&&o.piece.path.len-o.s>14);TR.lock=lk?(TR.lock||0)+dt:Math.max(0,(TR.lock||0)-dt*0.5);if(lk&&TR.lock>16&&TR.cars.includes(o)){o.jam=99;TR.lock=0;}
 const b=TR.cars.find(c=>c.jam===99||c.jam>14&&hyp(c.x-me.x,c.z-me.z)>45||c.jam>40&&hyp(c.x-me.x,c.z-me.z)>12);if(b){b.piece.cars.splice(b.piece.cars.indexOf(b),1);if(b.res)W.nodes[b.res.node].occ.delete(b.id);TR.cars.splice(TR.cars.indexOf(b),1);return 1;}return 0;}
/* the kerb in front of a building, for the GPS */
function kerb(W,T,it){const J=joined(T),f=it.t===0?1:it.t===1?0:it.t===2?3:2,L=cellsOf(it.k,it.c,it.t);let best=null,bd=1e9;const m=mid(it);for(const c of L)for(let d=0;d<4;d++){const q=step(c,d);if(q<0||!T.road[q]||!J[q])continue;const s=hyp(cx(q)-m[0],cz(q)-m[1])-(d===f?30:0);if(s<bd){bd=s;best=[c,d,q];}}if(!best)return null;const[c,d]=best,e=DIR[d],p=R.nearestLanePoint(W,cx(c)+e[0]*24.2,cz(c)+e[1]*24.2,{noHwy:true});return p&&p.L.tw?{x:p.x,z:p.z,yaw:p.yaw,foot:[[p.x,p.z],[cx(c)+e[0]*(H+6),cz(c)+e[1]*(H+6)]]}:null;}
const inside=(x,z,m)=>x>RECT[0]-(m||0)&&x<RECT[2]+(m||0)&&z>RECT[1]-(m||0)&&z<RECT[3]+(m||0);

const TW={v:1,C,NC,NR,N,H,X0,Z0,HW,SW,DEAD,RECT,GATES,MAIN,GATE_X,DIR,KIT,TABS,ROWS,COLS,LOOP,cx,cz,id,cellAt,step,size,mid,at,make,load,dump,cellsOf,free,itemAt,canRoad,fit,faceRoad,joined,gateOf,arms,armsAll,bits,begin,end,undo,forget,cost,back,road,deco,place,move,turn,remove,empty,worth,stats,earn,roadIn,surf,lift,things,apply,clear,evict,unjam,kerb,inside,onRoad};
G.RWT=TW;if(typeof module!=="undefined")module.exports=TW;
})(typeof window!=="undefined"?window:globalThis);
