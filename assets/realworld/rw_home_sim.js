/* rw_home_sim.js - stage 3 (job 1227-0330): the six home rooms, their looks, the trophy gallery, the beat, race replays, and how you move in the pool.
   Pure rules: no THREE, no DOM, no clock, no chance. rw_home.js draws it; test_gp_rwhome.js runs this exact code in Node.
   Saved as P.rw.hm = {v:1,own:[room],look:{room:n},beat:{p:[4 x "8 steps"],s:speed},car:0|1,ev:[car],rp:[replay]}. An older build never reads it, so nothing is lost there. */
(function(G){"use strict";
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const M={v:1};
/* door = where you stand in the house to go in (metres from the middle of the house, u east, v south). size = the room: half width, half depth, height */
M.ROOMS=[
 {id:"theater",name:"Home theater",door:{u:-4.5,v:5.7},where:"Living room, by the fireplace",size:[5,6,3.8],looks:["Red velvet","Night blue","Cream"]},
 {id:"studio",name:"Recording studio",door:{u:-3.0,v:-10.6},where:"Office",size:[4.5,4.5,3.4],looks:["Warm wood","Neon night"]},
 {id:"gallery",name:"Trophy and jersey gallery",door:{u:7.6,v:-2.6},where:"Living room, east wall",size:[5.5,4.5,4],looks:["White hall","Dark club"]},
 {id:"roof",name:"Rooftop lounge",door:{u:6.2,v:15.4},where:"Stairs past the kitchen",size:[9,11,3],looks:["Sunset teak","White terrace"]},
 {id:"guest",name:"Guest wing",door:{u:6.8,v:-5.4},where:"Living room, north wall",size:[5,5,3.4],looks:["Sand","Sea blue"]},
 {id:"bay",name:"Supercar and EV bay",door:{u:3.4,v:47.6},where:"Far end of the garage",size:[8,8,4.2],looks:["Showroom","Carbon","Race team"]}];
M.room=id=>M.ROOMS.find(r=>r.id===id)||null;
M.load=function(raw){const o=obj(raw)?raw:{},S={v:1,own:[],look:{},beat:null,car:o.car?1:0,ev:[],rp:[]};
 if(Array.isArray(o.own))for(const id of o.own)if(M.room(id)&&!S.own.includes(id))S.own.push(id);
 if(obj(o.look))for(const r of M.ROOMS){const n=o.look[r.id];if(Number.isInteger(n)&&n>0&&n<r.looks.length)S.look[r.id]=n;}
 S.beat=M.beatOk(o.beat);if(!S.beat)S.car=0;
 if(Array.isArray(o.ev))S.ev=o.ev.filter((x,i,a)=>typeof x==="string"&&x.length<12&&a.indexOf(x)===i).slice(0,12);
 if(Array.isArray(o.rp))S.rp=o.rp.filter(M.replayOk).slice(0,2);return S;};
/* money. price = {theater:..,...,ev:..} from the version's own words file. Returns "ok" | "have" | "short" | "no" */
M.buy=function(hm,w,price,id){const c=price&&price[id];if(!w||!M.room(id)||!(c>=0))return"no";if(hm.own.includes(id))return"have";if(w.c<c)return"short";w.c-=c;hm.own.push(id);return"ok";};
M.fitEv=function(hm,w,price,car){const c=price&&price.ev;if(!w||!(c>=0)||!car)return"no";if(hm.ev.includes(car))return"have";if(w.c<c)return"short";w.c-=c;hm.ev.push(car);return"ok";};
M.setLook=(hm,id,n)=>{const r=M.room(id);if(!r||!hm.own.includes(id)||!(n>=0&&n<r.looks.length))return false;hm.look[id]=n;return true;};
M.look=(hm,id)=>hm.look[id]||0;

/* ================= the gallery: only what was really won =================
   d = {tk: the race track's save, hs: the characters' save, race: P.race (racing game results), troph: P.trophies, tracks:{id:name}, heroes:[{id,name,col,act}], goals:{heroId:[{n,name}]}} */
M.gallery=function(d){const cups=[],jerseys=[],name=id=>(d.tracks&&d.tracks[id])||id,seen=new Set(),NTH={1:"1st",2:"2nd",3:"3rd"};
 const cup=(key,tier,title,sub)=>{if(seen.has(key))return;seen.add(key);cups.push({key,tier,title,sub});};
 const best=(d.tk&&d.tk.best)||{};for(const id of Object.keys(best).sort()){const p=best[id]&&best[id].p;if(p>=1&&p<=3){cup("tk:"+id,p,name(id),NTH[p]+" at the city race track");if(p===1)jerseys.push({key:"j:tk:"+id,col:"#1f4fa8",trim:"#f2c21b",num:1,title:name(id),sub:"Race winner"});}}
 const race=d.race||{};for(const id of Object.keys(race).sort()){const r=race[id],p=r&&r.place;if(p>=1&&p<=3&&d.tracks&&d.tracks[id])cup("gp:"+id,p,name(id),NTH[p]+" in Grand Fable GP");}
 for(const h of d.heroes||[]){const q=d.hs&&d.hs.by&&d.hs.by[h.id];if(!q||!(q.g>0))continue;
  if(h.act==="hoops")for(const t of(d.goals&&d.goals[h.id])||[])if(t.n<=q.g)jerseys.push({key:"j:"+h.id+t.n,col:h.col,trim:"#ffffff",num:t.n,title:t.name,sub:h.name});
  if(q.g>=6)cup("path:"+h.id,1,h.name,"All six goals done");}
 for(const t of d.troph||[])if(t&&typeof t.label==="string")cup("lz:"+t.type+":"+t.label,1,t.label,String(t.detail||"Won").slice(0,60));
 return{cups,jerseys};};

/* ================= the beat: four sounds, eight steps ================= */
M.BEAT_ROWS=4;M.BEAT_N=8;M.SPEEDS=[84,104,124];
M.newBeat=()=>({p:["10001000","00100010","10101010","00000000"],s:1});
M.beatOk=b=>obj(b)&&Array.isArray(b.p)&&b.p.length===4&&b.p.every(r=>typeof r==="string"&&/^[01]{8}$/.test(r))?{p:b.p.slice(),s:b.s===0||b.s===2?b.s:1}:null;
M.toggle=(b,row,i)=>{const r=b.p[row];if(r==null||i<0||i>7)return false;b.p[row]=r.slice(0,i)+(r[i]==="1"?"0":"1")+r.slice(i+1);return true;};
M.stepSec=b=>60/M.SPEEDS[b.s]/2;
M.hits=(b,i)=>[0,1,2,3].filter(r=>b.p[r][i%8]==="1");

/* ================= replays of his own races ================= */
M.replayOk=r=>obj(r)&&typeof r.cid==="string"&&Array.isArray(r.line)&&r.line.length>=16&&Array.isArray(r.k)&&r.k.length>0&&r.k.length<=6&&r.k.every(k=>obj(k)&&Array.isArray(k.d)&&k.d.length>2&&k.d.length<=1200)&&r.len>0;
/* k.d = race distance in thousandths of a lap, one number every r.dt seconds */
M.replayAt=function(r,t){const o=r.k.map(k=>{const f=clamp(t/r.dt,0,k.d.length-1),i=Math.floor(f),j=Math.min(k.d.length-1,i+1);return{me:k.me?1:0,col:k.col,name:k.name,d:(k.d[i]+(k.d[j]-k.d[i])*(f-i))/1000};});return o;};
M.replayLen=r=>Math.max(...r.k.map(k=>k.d.length-1))*r.dt;
M.addReplay=(hm,r)=>{if(!M.replayOk(r))return false;hm.rp.unshift(r);hm.rp.length=Math.min(hm.rp.length,2);return true;};

/* ================= inside a room: a flat floor, its walls, and the furniture you walk round ================= */
M.move=function(pos,dx,dz,half,blocks){const R=0.3;let x=pos.x+dx,z=pos.z+dz;
 for(let k=0;k<2;k++){x=clamp(x,-half[0]+R,half[0]-R);z=clamp(z,-half[1]+R,half[1]-R);
  for(const b of blocks){const ax=b[2]+R,az=b[3]+R,ox=x-b[0],oz=z-b[1];if(Math.abs(ox)>=ax||Math.abs(oz)>=az)continue;const px=ax-Math.abs(ox),pz=az-Math.abs(oz);if(px<pz)x=b[0]+(ox<0?-ax:ax);else z=b[1]+(oz<0?-az:az);}}
 pos.x=clamp(x,-half[0]+R,half[0]-R);pos.z=clamp(z,-half[1]+R,half[1]-R);return pos;};

/* ================= the pool =================
   metres from the middle of the house. The steps run across the whole south end. Water level 0.02; depth is how far the floor is under it. */
const POOL={u0:15,v0:-9,u1:25,v1:9,surface:0.02,stepV:6.4,deep:1.75,shallow:1.05};M.POOL=POOL;
M.STEPS=4;
M.depth=v=>{if(v>=POOL.stepV){const k=Math.floor(clamp((POOL.v1-v)/(POOL.v1-POOL.stepV),0,0.999)*M.STEPS)+1;return POOL.shallow*k/(M.STEPS+1);}
 if(v>1)return POOL.shallow;if(v>-3)return POOL.shallow+(POOL.deep-POOL.shallow)*(1-v)/4;return POOL.deep;};
M.inPool=(u,v)=>u>POOL.u0&&u<POOL.u1&&v>POOL.v0&&v<POOL.v1;
/* metres from the pool's edge, outside it (0 = in) */
M.poolGap=(u,v)=>Math.hypot(Math.max(POOL.u0-u,0,u-POOL.u1),Math.max(POOL.v0-v,0,v-POOL.v1));
M.newSwim=(u,v,yaw)=>({u:clamp(u,POOL.u0+0.45,POOL.u1-0.45),v:clamp(v,POOL.v0+0.45,POOL.v1-0.45),yaw:yaw||0,sp:0,mode:"swim",y:-0.15,air:0,t:0,auto:0,out:false,ev:[]});
/* how deep water has to be before he swims instead of walking on the floor. h = the person's height */
M.swimAt=h=>h*0.56;
/* one step. inp = {mx,mz} in world directions (length up to 1). h = height. Nobody can stay under: after 9 seconds he comes up by himself. */
M.swimStep=function(s,inp,dt,h){s.t+=dt;s.out=false;let mx=inp.mx||0,mz=inp.mz||0;
 if(s.auto){const du=clamp(s.u,POOL.u0+1,POOL.u1-1)-s.u,dv=POOL.v1+1-s.v,l=Math.hypot(du,dv)||1;mx=du/l;mz=dv/l;}
 const m=Math.min(1,Math.hypot(mx,mz)),d=M.depth(s.v),wading=d<M.swimAt(h)&&s.mode!=="float"&&s.mode!=="under";
 const top=s.mode==="float"?0.45:wading?0.95:s.mode==="under"?1.05:1.35;s.sp+=(top*m-s.sp)*Math.min(1,dt*(s.mode==="float"?1.2:3.5));
 if(m>0.05){const want=Math.atan2(mx,mz),e=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw));s.yaw+=clamp(e*6,-3.2,3.2)*dt;}
 let u=s.u+Math.sin(s.yaw)*s.sp*dt,v=s.v+Math.cos(s.yaw)*s.sp*dt;
 // the steps are the way out: walk up the last one and you are on the deck
 if(v>POOL.v1-0.3&&Math.cos(s.yaw)>0.35&&m>0.05&&s.mode!=="float"&&s.mode!=="under"){s.out=true;s.u=clamp(u,POOL.u0+0.5,POOL.u1-0.5);s.v=POOL.v1+0.75;s.y=0;s.sp=0;s.auto=0;s.ev.push("out");return s;}
 const eu=clamp(u,POOL.u0+0.4,POOL.u1-0.4),ev=clamp(v,POOL.v0+0.4,POOL.v1-0.3);if((eu!==u||ev!==v)&&m>0.05&&s.t-(s.bumpT||-9)>6){s.bumpT=s.t;s.ev.push("edge");}s.u=eu;s.v=ev;
 if(s.mode==="under"){s.air+=dt;if(s.air>9){s.mode="swim";s.ev.push("up");}}else s.air=0;
 if(s.mode==="swim"||s.mode==="wade")s.mode=wading?"wade":"swim";
 const dd=M.depth(s.v),want=s.mode==="wade"?-dd:s.mode==="under"?-Math.max(0.45,Math.min(dd-0.3,1.15)):s.mode==="float"?0.06:-0.16;
 s.y+=(want-s.y)*Math.min(1,dt*(s.mode==="wade"?10:3.2));return s;};
M.dive=s=>{if(s.mode==="under"){s.mode="swim";s.air=0;return true;}if(M.depth(s.v)<0.9||s.mode==="float")return false;s.mode="under";s.air=0;s.ev.push("dive");return true;};
M.float=s=>{if(s.mode==="float"){s.mode="swim";return true;}if(s.mode==="under")s.air=0;s.mode="float";s.auto=0;return true;};
/* loungers around the pool: [u,v,the way your feet point]. The four on the east side are built into the house picture, the others are drawn by rw_home.js */
M.LOUNGERS=[[27.4,-7,-Math.PI/2,1],[27.4,-4.5,-Math.PI/2,1],[27.4,-2,-Math.PI/2,1],[27.4,0.5,-Math.PI/2,1],[12.6,-4,Math.PI/2,0],[12.6,2,Math.PI/2,0],[18,-11.2,0,0],[23,11.6,Math.PI,0]];
M.lounger=(u,v)=>{let b=-1,bd=1.9;M.LOUNGERS.forEach((l,i)=>{const d=Math.hypot(l[0]-u,l[1]-v);if(d<bd){bd=d;b=i;}});return b;};
G.RWHM=M;if(typeof module!=="undefined")module.exports=M;
})(typeof window!=="undefined"?window:globalThis);
