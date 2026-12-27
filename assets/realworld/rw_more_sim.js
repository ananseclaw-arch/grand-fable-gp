/* rw_more_sim.js - rules of the "more" set (job 1224-2139): two motorbikes, the house and showroom plots, finding places and turn-by-turn, the wallet.
   Pure state and geometry, no drawing: rw_more.js draws it, test_gp_rwmore.js runs this exact code in Node. Everything here sleeps until the version's switch is on. */
(function(G){"use strict";
const node=typeof module!=="undefined",R=node&&!G.RWS?require("./rw_sim.js"):G.RWS,clamp=R.clamp;
const MI=1609.344,FT=3.28084;

/* ================= motorbikes: the same numbers as a car, so the same driving help, traffic rules and road holding apply ================= */
Object.assign(R.RW_CARS,{
 cruiser:{id:"cruiser",name:"Savanna Cruiser",kind:"Cruiser motorcycle",bike:1,top:118,a0:6.2,len:2.4,w:0.86,wb:1.75,wbHi:2.75,grip:0.96,roll:0,cam:{h:2.15,d:5.0,look:1.15}},
 sport:{id:"sport",name:"Harmattan 900",kind:"Sport motorcycle",bike:1,top:186,a0:8.2,len:2.2,w:0.74,wb:1.5,wbHi:2.65,grip:1.0,roll:0,cam:{h:2.05,d:4.8,look:1.05}}});
R.BIKES=[];                                   // saved bikes open again only where bikes are on (RWM.on)
const BIKE_ORDER=["cruiser","sport"];
/* how far a bike leans: what balances the turn, eased in, never past the pegs; almost upright below walking pace */
function leanFor(v,yawRate){const a=Math.atan2(v*yawRate,9.81);return clamp(a*1.05,-0.82,0.82)*clamp(Math.abs(v)/3.5,0,1);}
/* a hard bump on a bike. thrown = 1: the rider comes off, slides, gets up and stands next to it. thrown = 0 (kids): the bike just stops upright. */
const FALL={lv:2,down:1.5,up:1.0};
function bikeHit(car,ev,thrown){const s=R.RW_CARS[car.id];if(!s||!s.bike||(ev.lv||0)<(thrown?FALL.lv:1))return null;
  const v=Math.max(Math.abs(car.v),Math.min(16,(ev.imp||8)*0.5));if(!thrown){car.v*=0.25;return{soft:1};}
  const n=[ev.nx||0,ev.nz||0],f=[Math.sin(car.yaw),Math.cos(car.yaw)];car.v=0;return{t:0,v:Math.min(9,v),side:n[0]*f[1]-n[1]*f[0]>0?1:-1,x:car.x,z:car.z,yaw:car.yaw};}

/* ================= the plots east of 6 East Avenue =================
   HOME: everything in metres from its own middle (u = east, v = south). The drawing (tools/realworld/build_house.js) and the walls you bump into both come from this list. */
const HOME={x:1297,z:183,lot:[-70,-30,40,60],gate:[-4.5,4.5],wall:0.15,
 body:[-9,-19,9,17],garage:[-9,17,9,51],pool:[15,-9,25,9],
 // walls: u0,v0,u1,v1 (centre lines), openings already left out
 walls:[[-9,-19,-9,-0.95],[-9,0.95,-9,17],[9,-19,9,-1.05],[9,1.05,9,17],[-9,-19,9,-19],[-9,-7,-5.25,-7],[-3.75,-7,3.75,-7],[5.25,-7,9,-7],[0,-19,0,-7],[-7.6,7,-1.4,7],[-9,17,-0.75,17],[0.75,17,9,17],[9,17,9,51],[-9,51,9,51]],
 bays:[20.2,24.8,29.4,34,38.6,43.2,47.8],bikeBay:6,piers:[17.35,22.5,27.1,31.7,36.3,40.9,45.5,50.6],
 // furniture that is always there: [middle u, middle v, half u, half v]
 solid:[[-4.5,2.45,1.55,0.5],[-6.6,3.6,0.5,0.95],[-4.3,4.55,0.65,0.42],[4.6,4.4,1.35,0.55],[3.2,12.4,0.55,1.9],[8.55,12.6,0.4,4.0],[-5.6,12,0.75,0.75],[4.7,-17.4,1.02,1.25],[2.95,-18.4,0.32,0.3],[6.45,-18.4,0.32,0.3],[0.45,-12.4,0.35,2.3],[-6.9,-13,0.45,1.1],[-4.5,-18.6,2.8,0.3],[-1.6,-8.7,0.45,0.45],[0,-6.7,2.6,0.25]],
 stools:[[1.9,11],[1.9,12.4],[1.9,13.8]],
 bed:{u:4.7,v:-15.4,r:2.6},desk:{u:-5.9,v:-13,r:1.9},door:{u:-9,v:0},wake:{u:2.6,v:-16.2,yaw:0.6},
 path:[[-93,0],[-70,0],[-34,0],[-11.5,0]],
 // things to buy for the house: middle, half sizes (what you walk round); 0 sizes = nothing to bump into
 items:[{id:"piano",u:4.4,v:-4.3,hu:0.8,hv:0.95},{id:"tank",u:-6.7,v:-6.45,hu:0.95,hv:0.3},{id:"arcade",u:-8.4,v:-3.6,hu:0.4,hv:0.42},{id:"scope",u:7.9,v:-5.2,hu:0.35,hv:0.35},{id:"plants",u:-8.2,v:2.0,hu:0,hv:0},{id:"art",u:0,v:-6.8,hu:0,hv:0},{id:"tub",u:13,v:-13,hu:1.25,hv:1.25},{id:"gym",u:-7.6,v:-9.3,hu:0.95,hv:0.45}]};
const SHOW={x:1229,z:66,hu:9,hv:15};       // the car showroom: a glass pavilion one block north
const uv=(H,u,v)=>[H.x+u,H.z+v];
function plots(W){const L=HOME.lot,H=HOME,S=SHOW;
  const inLot=(x,z,m)=>{const u=x-H.x,v=z-H.z;return u>L[0]-m&&u<L[2]+m&&v>L[1]-m&&v<L[3]+m;},inShow=(x,z,m)=>Math.abs(x-S.x)<S.hu+4+m&&Math.abs(z-S.z)<S.hv+4+m;
  // the way in from the street stays open: no tree, lamp or bin in front of the gate or the showroom
  const mouth=(x,z,m)=>x>1203&&x<H.x+L[0]+1&&Math.abs(z-H.z)<5.5+m||x>1203&&x<S.x-S.hu&&Math.abs(z-S.z)<6+m,keep=(x,z,m)=>inLot(x,z,m)||inShow(x,z,m)||mouth(x,z,m);
  for(const o of W.statics.slice())if(o.t===1&&(o.tag==="tree"||o.tag==="pole"||o.tag==="prop")&&keep(o.x,o.z,0.5)&&!W.sigHeads.some(h=>h.px===o.x&&h.pz===o.z))R.rmStatic(W,o);
  W.furn=W.furn.filter(f=>f.far||!keep(f.x,f.z,0.5));W.reserve.push(keep);
  const box=(u0,v0,u1,v1,t,tag)=>W.addBox(H.x+(u0+u1)/2,H.z+(v0+v1)/2,Math.max(t,Math.abs(u1-u0)/2),Math.max(t,Math.abs(v1-v0)/2),0,tag||"lm");
  // garden wall with the gate, house walls, garage piers, pool edge, furniture
  box(L[0],L[1],L[0],H.gate[0],0.2);box(L[0],H.gate[1],L[0],L[3],0.2);box(L[0],L[1],L[2],L[1],0.2);box(L[0],L[3],L[2],L[3],0.2);box(L[2],L[1],L[2],L[3],0.2);
  for(const q of H.walls)box(q[0],q[1],q[2],q[3],H.wall);for(const v of H.piers)W.addBox(H.x-9,H.z+v,0.2,0.2,0,"lm");
  W.poolBox=box(H.pool[0],H.pool[1],H.pool[2],H.pool[3],0.1);for(const q of H.solid)W.addBox(H.x+q[0],H.z+q[1],q[2],q[3],0,"lm");for(const q of H.stools)W.addCirc(H.x+q[0],H.z+q[1],0.2,"lm");
  // garden trees use the city's own trees
  for(const[u,v,s]of[[-62,-22,1.3],[-50,-24,1.1],[-38,-23,1.25],[-24,-25,1.0],[-62,14,1.15],[-52,24,1.3],[-60,40,1.1],[-48,52,1.2],[34,-24,1.2],[35,18,1.1],[33,34,1.3],[20,50,1.15],[33,54,1.0],[-28,-14,0.8]]){const x=H.x+u,z=H.z+v;W.furn.push({k:"tree",x,z,yaw:u*v,d:"midtown",s,lot:1});W.addCirc(x,z,0.45,"tree");}
  // the showroom: glass walls, open doorway to the street
  const sb=(a,b,c,d)=>W.addBox(S.x+(a+c)/2,S.z+(b+d)/2,Math.max(0.15,Math.abs(c-a)/2),Math.max(0.15,Math.abs(d-b)/2),0,"lm");sb(-9,-15,-9,-2.2);sb(-9,2.2,-9,15);sb(9,-15,9,15);sb(-9,-15,9,-15);sb(-9,15,9,15);
  for(const v of[-10,-5,5,10])W.addBox(S.x+3.5,S.z+v,2.4,1.1,0,"lm");
  W.yard=(x,z)=>{const u=x-H.x,v=z-H.z;if(inLot(x,z,0)){if(u>-9.2&&u<9.2&&v>17&&v<51.2)return"road";if(u>H.body[0]&&u<H.body[2]&&v>H.body[1]&&v<17)return"walk";if(u>-34&&u<=-9&&v>-7&&v<51.5||u<=-34&&Math.abs(v)<4)return"road";if(u>=9&&u<30&&v>-16&&v<14||u>-14&&u<=-9&&v>-19&&v<=-7)return"walk";return"grass";}
    if(x>1207.9&&x<=H.x+L[0]&&Math.abs(v)<4)return"road";if(Math.abs(x-S.x)<S.hu&&Math.abs(z-S.z)<S.hv)return"walk";if(x>1207.9&&x<=S.x-S.hu&&Math.abs(z-S.z)<13)return"road";return null;};
  W.home={x:H.x,z:H.z,inside:(x,z)=>{const u=x-H.x,v=z-H.z;return u>-9.15&&u<9.15&&v>-19.15&&v<51.15;},rooms:(x,z)=>{const u=x-H.x,v=z-H.z;return u>-9&&u<9&&v>-19&&v<17;},lot:(x,z)=>inLot(x,z,0),items:{}};}
/* a bought piece gets its place on the floor (once) */
function setItem(W,id){const it=HOME.items.find(q=>q.id===id);if(!it||!W.home||W.home.items[id])return;W.home.items[id]=it.hu?W.addBox(HOME.x+it.u,HOME.z+it.v,it.hu,it.hv,0,"lm"):1;}

/* ================= GPS ================= */
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
/* the lane next to the kerb on the side of a point, so a trip ends at the door and not across the street */
function kerbAt(W,x,z,opt){const q=R.nearestEdge(W,x,z);let yaw=opt&&opt.yaw;const p=R.nearestLanePoint(W,x,z,Object.assign({},yaw!=null?{yaw}:{},opt&&opt.hwy?{cls:"hwy"}:opt&&opt.noHwy?{noHwy:true}:{}));return p?{x:p.x,z:p.z,yaw:p.yaw,E:q&&q.E}:null;}
/* everything with a name. words = this version's own words for the kinds; more = [{id,name,kind,x,z}] the drawing adds (shop signs) */
function places(W,words,more){const o=[],w=words||{},M=W.rpois||[],ALSO={fuel:"gas petrol fuel",showroom:"showroom cars motorcycles shop",wash:"car wash",home:"house mansion",garage:"repair fix"},put=(id,name,kind,k,line,ex)=>{if(k)o.push(Object.assign({id,name,kind,x:k.x,z:k.z,yaw:k.yaw,line:line||"",key:norm(name+" "+(ALSO[kind]||""))},ex));};
  if(W.home){const f=(H,v)=>kerbAt(W,1206.5,H.z+(v||0),{yaw:Math.PI});put("home",w.home||"Home","home",kerbAt(W,1204,HOME.z,{}),w.homeLine,{foot:HOME.path.map(p=>uv(HOME,p[0],p[1]))});put("showroom",w.showroom||"Car showroom","showroom",kerbAt(W,1204,SHOW.z,{}),w.showLine,{foot:[[1205,SHOW.z],[SHOW.x-6,SHOW.z]]});}
  for(const p of M)if(p.kind!=="landmark")put(p.id,p.name,"place",{x:p.x,z:p.z,yaw:p.yaw},p.line);
  for(const Y of W.svc||[]){const q=Y.lane,s=Y.side,a=-20*s,h=W.edges[Y.E].hw-2,nm=(w[Y.kind]||Y.kind);put(Y.id,nm+", "+W.edges[Y.E].name,Y.kind,{x:q.x+q.dx*a+q.nx*h,z:q.z+q.dz*a+q.nz*h,yaw:q.yaw+(s<0?Math.PI:0)},w[Y.kind+"Line"]);}
  if(W.q){for(const id in W.q.bays||{}){const b=W.q.bays[id],k=kerbAt(W,b.x,b.z,{noHwy:true});put("bay_"+id,(w.parking||"Parking")+", "+((k&&R.nearestEdge(W,k.x,k.z).E||{}).name||""),"parking",k,w.parkingLine);}for(const b of W.q.boards||[])put("b_"+b.id,(w.shops||{})[b.id]||b.id,"shop",kerbAt(W,b.x,b.z,{noHwy:true}),"");}
  for(const m of more||[]){const k=kerbAt(W,m.x,m.z,{noHwy:true});put("s_"+norm(m.name).replace(/ /g,"_"),m.name,m.kind||"shop",k,k&&k.E?k.E.name:"");}
  return o;}
function streets(W){const o=new Map();for(const E of W.edges)if(E.name&&!o.has(E.name))o.set(E.name,1);return[...o.keys()];}
/* a street is long: go to the nearest stretch of it that is a real drive away */
function streetAt(W,name,x,z){let best=null,bd=1e9;for(const E of W.edges)if(E.name===name){for(const k of[0.3,0.5,0.7]){const p=R.pathAt(E.path,E.path.len*k),d=Math.hypot(p.x-x,p.z-z),c=d<70?d+5000:d;if(c<bd){bd=c;best=[p,E];}}}if(!best)return null;const[p,E]=best,q=R.nearestLanePoint(W,p.x,p.z,{cls:E.cls,yaw:Math.atan2(p.dx,p.dz)})||R.nearestLanePoint(W,p.x,p.z);
  return q?{id:"st_"+norm(name).replace(/ /g,"_"),name,kind:"street",x:q.x,z:q.z,yaw:q.yaw,hwy:E.cls==="hwy"?1:0,line:""}:null;}
const NUM={first:"1st",second:"2nd",third:"3rd",fourth:"4th",fifth:"5th",sixth:"6th",seventh:"7th",ninth:"9th",tenth:"10th",st:"street",ave:"avenue",av:"avenue",blvd:"boulevard",rd:"road",dr:"drive"};
/* every word typed must start a word of the name; names that start with the text come first, then the nearest */
function search(list,names,text,x,z){const q=norm(text).split(" ").filter(Boolean).map(t=>NUM[t]||t);if(!q.length)return[];const o=[],hit=k=>{const w=norm(k).split(" ");return q.every(t=>w.some(v=>v.startsWith(t)));};
  for(const p of list)if(hit(p.key||p.name))o.push({p,s:(norm(p.name).startsWith(q.join(" "))?0:1),d:Math.hypot(p.x-x,p.z-z)});for(const n of names)if(hit(n))o.push({p:{street:n,name:n,kind:"street"},s:norm(n).startsWith(q.join(" "))?0:1,d:4000});
  return o.sort((a,b)=>a.s-b.s||a.d-b.d||(a.p.name<b.p.name?-1:1)).map(q=>q.p);}
const kmhOf={street:25*0.447*0.8,art:35*0.447*0.85,hwy:55*0.447*0.92};
/* read a route line: where it turns, onto what, and how long it takes. All distances run along r.right from its first point. */
function readRoute(W,r,foot){const P=R.makePath(r.right),n=Math.max(2,Math.ceil(P.len/4)),T=[],tm=[0];let t=0;const hd=s=>{const a=R.pathAt(P,Math.max(0,s-2)),b=R.pathAt(P,Math.min(P.len,s+2));const q={x:a.x,z:a.z};const e=R.pathAt(P,Math.min(P.len,s+2));return Math.atan2(e.x-q.x,e.z-q.z);};
  const step=P.len/n,H=[];for(let i=0;i<=n;i++){H.push(hd(i*step));if(i){const p=R.pathAt(P,(i-0.5)*step),E=foot?null:(R.nearestEdge(W,p.x,p.z)||{}).E;t+=step/(foot?2.2:kmhOf[E?E.cls:"street"]);tm.push(t);}}
  const k=Math.max(1,Math.round(14/step)),D=i=>R.angWrap(H[Math.min(n,i+k)]-H[Math.max(0,i-k)]);let i=k;
  while(i<=n-Math.max(2,Math.round(k/2))){const d=D(i);if(Math.abs(d)<0.62){i++;continue;}let e=i,b=i,bv=Math.abs(d);while(e<=n&&Math.abs(D(e))>=0.62&&Math.sign(D(e))===Math.sign(d)&&e-i<=2*k+6){if(Math.abs(D(e))>bv){bv=Math.abs(D(e));b=e;}e++;}
    const mid=(i+e-1)/2,s=Math.max(0,mid*step),q=R.pathAt(P,Math.min(P.len,s+24)),ne=R.nearestEdge(W,q.x,q.z),E=ne&&ne.d<20?ne.E:null,lt=T[T.length-1],dir=bv>2.6?"u":d>0?"l":"r";if(foot&&dir==="u"){i=e+1;continue;}if(foot&&lt&&s-lt.s<30&&dir!==lt.dir&&dir!=="u"){T.pop();i=e+1;continue;}T.push({s,dir,a:Math.sign(d)*bv,name:E?E.name:""});i=e+1;}
  r.turns=T;r.tm=tm;r.step=step;r.full=P.len;return r;}
function nextTurn(r,s){for(const t of r.turns||[])if(t.s>s-3)return t;return null;}
function secondsLeft(r,s){const q=clamp(s/r.step,0,r.tm.length-1),i=Math.min(r.tm.length-2,Math.floor(q)),a=r.tm[i]+(r.tm[i+1]-r.tm[i])*(q-i);return r.tm[r.tm.length-1]-a;}
const feet=m=>{const f=m*FT;return f>=1000?(m/MI).toFixed(1)+" mi":(f<95?Math.max(10,Math.round(f/10)*10):Math.round(f/50)*50)+" ft";};
const miles=m=>m/MI<0.1?feet(m):(m/MI).toFixed(1)+" mi",mins=s=>Math.max(1,Math.round(s/60))+" min";
/* on foot: the pavement on the right-hand side of the same streets */
function footPath(W,x,z,d){const Q=G.RWQ||(node?require("./rw_quest_sim.js"):null);const end=d.foot&&d.foot.length?d.foot:null,near=Math.hypot(d.x-x,d.z-z);let pts=[[x,z]];
  // inside the garden: straight along the drive
  if(end&&W.home&&d.id==="home"&&W.home.lot(x,z)){const H=HOME;pts=[[x,z]];for(const p of end)if(p[0]>x+3)pts.push(p);if(pts.length<2)pts.push(end[end.length-1]);return{pts,right:pts,len:R.makePath(pts).len};}
  if(W.home&&W.home.lot(x,z)){for(const p of HOME.path.map(p=>uv(HOME,p[0],p[1])).reverse())if(p[0]<x-3)pts.push(p);const a=pts[pts.length-1];x=a[0];z=a[1];}
  const r=Math.hypot(d.x-x,d.z-z)<45?null:Q.path(W,x,z,d.x,d.z,{hwy:0});if(r){const S=R.makePath(r.pts),n=Math.max(1,Math.ceil(S.len/6)),q=[];for(let i=0;i<=n;i++){const s=S.len*i/n,p=R.pathAt(S,s),a=R.pathAt(S,Math.max(0,s-5)),ax=a.x,az=a.z,b=R.pathAt(S,Math.min(S.len,s+5));let dx=b.x-ax,dz=b.z-az;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const E=(R.nearestEdge(W,p.x,p.z)||{}).E,o=E?E.hw+(E.sw>0?Math.min(2.2,E.sw*0.55):-0.9):4;q.push([p.x-dz*o,p.z+dx*o]);}
    // drop the first bits that lead backwards
    let k=0;while(k<q.length-1&&Math.hypot(q[k+1][0]-x,q[k+1][1]-z)<Math.hypot(q[k][0]-x,q[k][1]-z))k++;pts=pts.concat(q.slice(k));}
  if(end)pts=pts.concat(end);else pts.push([d.x,d.z]);const c=[pts[0]];for(const p of pts)if(Math.hypot(p[0]-c[c.length-1][0],p[1]-c[c.length-1][1])>0.8)c.push(p);if(c.length<2)c.push([d.x,d.z]);return{pts:c,right:c,len:R.makePath(c).len};}
/* favourites: ids of places, or "st:Name" for a street */
const favs=raw=>Array.isArray(raw)?raw.filter((v,i,a)=>typeof v==="string"&&v.length<60&&a.indexOf(v)===i).slice(0,20):[];

/* ================= the wallet =================
   whole numbers, never below 0, nothing random. cfg = the version's own prices (RW_PACK.money). had = this player already has a save from before the wallet: every car stays theirs. */
const MAX=9999999,int=(v,a,b,d)=>typeof v==="number"&&isFinite(v)?clamp(Math.floor(v),a,b):d,ids=(v,ok)=>Array.isArray(v)?v.filter((x,i,a)=>ok(x)&&a.indexOf(x)===i).slice(0,60):[];
const rides=()=>R.RW_CAR_ORDER.concat(BIKE_ORDER);
function wallet(raw,cfg,had){const o=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:null,all=rides(),w={v:1,c:int(o&&o.c,0,MAX,cfg.start),own:ids(o&&o.own,x=>all.includes(x)),f:ids(o&&o.f,x=>HOME.items.some(q=>q.id===x)),p:ids(o&&o.p,x=>(cfg.paints||[]).some(q=>q.id===x)),on:{},t:int(o&&o.t,0,MAX,0)};
  if(o&&o.on&&typeof o.on==="object")for(const k of all)if(w.p.includes(o.on[k]))w.on[k]=o.on[k];
  for(const id of cfg.free||["falcon"])if(!w.own.includes(id))w.own.push(id);if(!o&&had||o&&o.old){w.old=1;for(const id of R.RW_CAR_ORDER)if(!w.own.includes(id))w.own.push(id);}
  return w;}
function payFor(cfg,type,stars,first){const b=(cfg.pay||{})[type]||cfg.pay&&cfg.pay.other||0;return Math.max(0,Math.round(b+(cfg.star||0)*clamp((stars||1)-1,0,2)));}
function earn(w,n){n=int(n,0,100000,0);w.c=Math.min(MAX,w.c+n);w.t=Math.min(MAX,w.t+n);return n;}
const priceOf=(cfg,kind,id)=>{const v=kind==="paint"?((cfg.paints||[]).find(q=>q.id===id)||{}).cost:(cfg[kind]||{})[id];return typeof v==="number"&&v>=0?Math.floor(cfg.off&&kind!=="paint"?v*(1-cfg.off):v):null;};   // cfg.off: a character who gets things cheaper (rw_hero.js)
const LIST={ride:"own",home:"f",paint:"p"};
/* returns "ok", "have", "short" (not enough) or "no" (not for sale); the wallet changes only on "ok" */
function buy(w,cfg,kind,id){const l=LIST[kind],c=priceOf(cfg,kind,id);if(!l||c==null)return"no";if(w[l].includes(id))return"have";if(w.c<c)return"short";w.c-=c;w[l].push(id);return"ok";}

const RWM={v:1,HOME,SHOW,BIKE_ORDER,FALL,leanFor,bikeHit,plots,setItem,uv,places,streets,streetAt,search,norm,kerbAt,readRoute,nextTurn,secondsLeft,feet,miles,mins,footPath,favs,wallet,payFor,earn,buy,priceOf,rides,MAX,
 /* called once by the drawing before the world is made */
 on(f){R.BIKES=f("bikes")?BIKE_ORDER:[];R.LOTS=f("interiors")?[plots]:[];}};
G.RWM=RWM;if(node)module.exports=RWM;
})(typeof window!=="undefined"?window:globalThis);
