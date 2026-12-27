/* rw_in_sim.js - stage 4 (job 1227-0716): the walk-in buildings. Where each door is, how big each room is, and the rules of saving,
   ordering, renting and the arcade. Pure: no THREE, no DOM, no clock, no chance. test_gp_rwin.js runs this exact code in Node.
   Saved as P.rw.in = {v:1,sav:n,goal:id|null,done:[goal],flat:"rent"|"own"|null,day:n,now:n,look:{room:n},hi:{game:n},gd:0|1}. An older build never reads it. */
(function(G){"use strict";
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x),int=(v,a,b,d)=>typeof v==="number"&&isFinite(v)?Math.max(a,Math.min(b,Math.floor(v))):d;
const M={v:1};
/* size = half width, half depth, height */
M.ROOMS=[
 {id:"in_bank",size:[6,6,3.8]},{id:"in_motors",size:[9,8,4.2]},{id:"in_tunnel",size:[7,15,4.6]},{id:"in_cafe",size:[5.5,5.5,3.4]},{id:"in_flats",size:[6,7,3.2]},{id:"in_hall",size:[8,8,4.4]}];
M.room=id=>M.ROOMS.find(r=>r.id===id)||null;
/* the doors in the city. x,z = the middle of the front wall; n = the way into the building. build 0 = a building that is already there, only the door is used.
   ed = which versions have this door ("kid" = only the children's city) */
M.DOORS=[
 {id:"bank",room:"in_bank",x:1208.2,z:42,n:[1,0],build:1,ed:"kid",look:0},
 {id:"cafe1",room:"in_cafe",x:1208.2,z:106,n:[1,0],build:1,look:0},
 {id:"cafe2",room:"in_cafe",x:1208.2,z:-64,n:[1,0],build:1,look:1},
 {id:"motors",room:"in_motors",x:1208.2,z:232,n:[1,0],build:1,ed:"kid",look:0},
 {id:"motorsA",room:"in_motors",x:-1243,z:-195,n:[-1,0],build:0,ed:"adult",look:0},
 {id:"flats",room:"in_flats",x:1208.2,z:294,n:[1,0],build:1,look:0},
 {id:"hall",room:"in_hall",x:1208.2,z:366,n:[1,0],build:1,ed:"kid",look:0},
 {id:"tunnel",room:"in_tunnel",x:1188.4,z:-260,n:[-1,0],build:1,look:0}];
M.doors=kid=>M.DOORS.filter(d=>!d.ed||d.ed===(kid?"kid":"adult"));
M.BW=11;M.BD=7;M.BH=5.4;
/* where you stand to go in, a step out from the door */
M.spot=(d,out)=>[d.x-d.n[0]*(out==null?0.9:out),d.z-d.n[1]*(out==null?0.9:out)];
M.near=(d,x,z)=>{const[px,pz]=M.spot(d);return Math.hypot(x-px,z-pz);};
/* walls you bump into, and the street furniture kept off the front. Called while the city is made (RWS.LOTS) */
M.plots=kid=>function(W){const R=G.RWS;for(const d of M.doors(kid)){if(!d.build)continue;const nx=d.n[0],nz=d.n[1],w=M.BW/2,
  keep=(x,z,m)=>{const v=(x-d.x)*nx+(z-d.z)*nz,u=(x-d.x)*nz-(z-d.z)*nx;return Math.abs(u)<w+0.6+(m||0)&&v>-4.2-(m||0)&&v<M.BD+0.6+(m||0);};
 if(W.statics)for(const o of W.statics.slice())if(o.t===1&&(o.tag==="tree"||o.tag==="pole"||o.tag==="prop"||o.tag==="bin")&&keep(o.x,o.z,0.3)&&!(W.sigHeads||[]).some(h=>h.px===o.x&&h.pz===o.z))R.rmStatic(W,o);
 if(W.furn)W.furn=W.furn.filter(f=>f.far||!keep(f.x,f.z,0.3));if(W.reserve)W.reserve.push(keep);
 W.addBox(d.x+nx*M.BD/2,d.z+nz*M.BD/2,Math.abs(nx)?M.BD/2:w,Math.abs(nx)?w:M.BD/2,0,"lm");}};

/* ---------- what is kept ---------- */
M.GOALS=[{id:"bike",kid:100,adult:2000},{id:"trip",kid:250,adult:6000},{id:"car",kid:500,adult:20000}];
M.goal=id=>M.GOALS.find(g=>g.id===id)||null;
M.load=function(raw){const o=obj(raw)?raw:{},S={v:1,sav:int(o.sav,0,1e9,0),goal:M.goal(o.goal)?o.goal:null,done:[],flat:o.flat==="rent"||o.flat==="own"?o.flat:null,day:int(o.day,0,1e7,0),now:int(o.now,0,1e7,0),look:{},hi:{},gd:o.gd===0?0:1};
 if(Array.isArray(o.done))S.done=o.done.filter((x,i,a)=>M.goal(x)&&a.indexOf(x)===i);
 if(obj(o.look))for(const k of["in_flats"]){const n=int(o.look[k],0,2,0);if(n)S.look[k]=n;}
 if(obj(o.hi))for(const k of["stars","echo","hoop"]){const n=int(o.hi[k],0,9999,0);if(n)S.hi[k]=n;}return S;};
/* savings: money moves between the pocket (w.c) and the bank (s.sav), and is never made or lost. n = "all" or a number */
M.move=function(s,w,n,dir){if(!w)return 0;const have=dir>0?w.c:s.sav,a=n==="all"?Math.floor(have):Math.floor(n);if(!(a>0)||a>have)return 0;if(dir>0){w.c-=a;s.sav+=a;}else{s.sav-=a;w.c+=a;}return a;};
/* true the first time the savings reach the chosen goal */
M.reached=function(s,kid){const g=M.goal(s.goal);if(!g||s.done.includes(g.id)||s.sav<g[kid?"kid":"adult"])return false;s.done.push(g.id);return true;};
/* the cafe and the juice bar */
M.MENU={cafe:[{id:"cocoa",kid:4,adult:6},{id:"juice",kid:3,adult:5},{id:"muffin",kid:5,adult:7},{id:"sandwich",kid:8,adult:12}],juice:[{id:"mango",kid:3,adult:5},{id:"berry",kid:3,adult:5},{id:"lime",kid:4,adult:6}]};
M.order=function(menu,id,w,kid){const it=(M.MENU[menu]||[]).find(x=>x.id===id);if(!it||!w)return null;const c=it[kid?"kid":"adult"];if(w.c<c)return{short:c-w.c};w.c-=c;return{id,cost:c,sips:3};};
/* the apartment: buy once, or rent by the day. day = a number that goes up by one every game day */
M.RENT={kid:6,adult:120};M.PRICE={kid:200,adult:18000};
M.rent=function(s,w,kid,day){const c=M.RENT[kid?"kid":"adult"];if(s.flat)return"have";if(!w||w.c<c)return"short";w.c-=c;s.flat="rent";s.day=day;return"ok";};
M.buyFlat=function(s,w,kid){const c=M.PRICE[kid?"kid":"adult"];if(s.flat==="own")return"have";if(!w||w.c<c)return"short";w.c-=c;s.flat="own";return"ok";};
/* rent for the days that went by, paid from the pocket then the savings. Short of money: the lease just ends, nothing is owed */
M.due=function(s,w,kid,day){if(s.flat!=="rent"||day<=s.day)return 0;const c=M.RENT[kid?"kid":"adult"],n=Math.min(7,day-s.day);s.day=day;let paid=0;for(let i=0;i<n;i++){if(w&&w.c>=c){w.c-=c;paid+=c;}else if(s.sav>=c){s.sav-=c;paid+=c;}else{s.flat=null;return-1;}}return paid;};
M.leaveFlat=s=>{if(s.flat!=="rent")return false;s.flat=null;return true;};
M.score=(s,game,n)=>{if(!(n>(s.hi[game]||0)))return false;s.hi[game]=n;return true;};
G.RWIN=M;if(typeof module!=="undefined")module.exports=M;
})(typeof window!=="undefined"?window:globalThis);
