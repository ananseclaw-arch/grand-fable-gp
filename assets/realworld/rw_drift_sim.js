/* rw_drift_sim.js - drifting (job 1227-1931): the score of a slide, the drift lot beside 6 East Avenue, and what is kept. No drawing, no screen: node can run it.
   The slide itself is in rw_sim.js (slideStep). The score idea (metres x angle x speed x a multiplier for changing sides) is adapted from a free game, see SOURCES.md. Switch: RW_VER.on.drift. */
(function(G){"use strict";
const R=G.RWS||(typeof require!=="undefined"?require("./rw_sim.js"):null);
/* ---------- the score ----------
   Points are metres of new road driven sideways. A piece of road (3 m square) counts once and is new again after 10 s, so small circles on one spot stop paying.
   Changing sides after at least 8 m on the other one raises the multiplier by a half, up to 3. A crash or 2 s without sliding puts it back to 1; the points stay. */
const SC={deg:9,v:6,cell:3,again:10,link:8,step:0.5,max:3,gap:2,per:5},cl=(x,a,b)=>x<a?a:x>b?b:x,OK={road:1,deck:1,pad:1};
function newRun(){return{p:0,k:1,t:0,side:0,sm:0,gap:0,live:0,cells:new Map(),cur:"",fresh:0,x:null,z:null};}
/* o: x, z, v (m/s), b (rad, nose minus travel), surf, hit. Gives back the points of this step */
function step(r,o,dt){if(!(dt>0)||![o.x,o.z,o.v,o.b].every(Number.isFinite))return 0;r.t+=dt;
 const m=r.x==null?0:Math.hypot(o.x-r.x,o.z-r.z);r.x=o.x;r.z=o.z;
 if(o.hit){r.k=1;r.side=0;r.sm=0;}
 const a=Math.abs(o.b)*180/Math.PI,on=!o.hit&&a>=SC.deg&&o.v>SC.v&&OK[o.surf]===1;r.live=on?1:0;
 if(!on){r.gap+=dt;if(r.gap>SC.gap){r.k=1;r.side=0;r.sm=0;}return 0;}
 r.gap=0;const s=o.b>0?1:-1;if(s!==r.side){if(r.side&&r.sm>=SC.link)r.k=Math.min(SC.max,r.k+SC.step);r.side=s;r.sm=0;}
 const c=Math.floor(o.x/SC.cell)+","+Math.floor(o.z/SC.cell);if(c!==r.cur){const u=r.cells.get(c);r.fresh=u==null||r.t-u>SC.again?1:0;r.cur=c;if(r.cells.size>600)for(const[q,t]of r.cells)if(r.t-t>SC.again)r.cells.delete(q);}r.cells.set(c,r.t);
 if(!r.fresh||m>3)return 0;   // more than 3 m in one step: somebody put the car somewhere else
 r.sm+=m;const p=m*SC.per*(1+cl((a-SC.deg)/36,0,1))*(1+cl((o.v-SC.v)/24,0,1))*r.k;r.p+=p;return p;}

/* ---------- what is kept: P.rw.dr = {v, b best slide, t best try, m medal 0..3, n tries} ---------- */
const int=(v,b)=>typeof v==="number"&&isFinite(v)?Math.max(0,Math.min(b,Math.floor(v))):0;
function cleanSave(o){o=o&&typeof o==="object"&&!Array.isArray(o)?o:{};return{v:1,b:int(o.b,1e7),t:int(o.t,1e7),m:int(o.m,3),n:int(o.n,1e6)};}

/* ---------- the drift lot: the empty grass across 6 East Avenue from the race track ---------- */
const D={lot:[1216,-225,1316,-75],way:[1203.7,-196,1216,-184],lane:[1201.85,-190],x:1266,z:-150,rings:[[1266,-185],[1266,-115]],r:35,sign:[1214.2,-181],T:60,MEDAL:[6000,8000,12000]};
D.inLot=(x,z,m)=>{m=m||0;return x>D.lot[0]-m&&x<D.lot[2]+m&&z>D.lot[1]-m&&z<D.lot[3]+m;};
D.inWay=(x,z,m)=>{m=m||0;return x>=D.way[0]-m&&x<=D.way[2]+m&&z>D.way[1]-m&&z<D.way[3]+m;};
/* the low walls [x, z, half x, half z]; the gap is the way in. The second gap, on the north side, is where a car that jumped the big ramp (x 1262) rolls out; the third is where 7th Street points at the lot, for whoever misses the corner, with the same opening behind it */
D.walls=(()=>{const[a,b,c,d]=D.lot,g=D.way,w=(z0,z1)=>[a+0.2,(z0+z1)/2,0.2,(z1-z0)/2];return[w(b,g[1]-0.6),w(g[3]+0.6,-141),w(-119,d),[c-0.2,(b-141)/2,0.2,(-141-b)/2],[c-0.2,(d-119)/2,0.2,(d+119)/2],[(a+1246)/2,b+0.2,(1246-a)/2,0.2],[(1278+c)/2,b+0.2,(c-1278)/2,0.2],[(a+c)/2,d-0.2,(c-a)/2,0.2]];})();
/* soft cones: a small ring in the middle of each half, and a pair at the way in. They fall over and never stop the car */
D.cones=D.rings.flatMap(q=>[0,1,2,3,4,5,6,7].map(i=>[q[0]+Math.cos(i*Math.PI/4)*5,q[1]+Math.sin(i*Math.PI/4)*5])).concat([[1220,-198],[1220,-182]]);
/* street lamps behind the low walls, looking in [x, z, yaw]: they show the edge at night. Same pool as the lamps of the city */
D.lamps=[-200,-150,-100].flatMap(z=>[[1316.6,z,-Math.PI/2],[1215.2,z===-200?-206:z,Math.PI/2]]).concat([1236,1290].flatMap(x=>[[x,-225.6,0],[x,-74.4,Math.PI]]));
function plots(W){const keep=(x,z,m)=>D.inLot(x,z,(m||0)+0.4)||D.inWay(x,z,(m||0)+0.6)||Math.hypot(x-D.sign[0],z-D.sign[1])<1.6+(m||0);
 for(const o of W.statics.slice())if(o.t===1&&(o.tag==="tree"||o.tag==="pole"||o.tag==="prop"||o.tag==="bin")&&keep(o.x,o.z,0.3)&&!(W.sigHeads||[]).some(h=>h.px===o.x&&h.pz===o.z))R.rmStatic(W,o);
 W.furn=W.furn.filter(f=>f.far||!keep(f.x,f.z,0.3));W.reserve.push(keep);
 for(const b of D.walls)W.addBox(b[0],b[1],b[2],b[3],0,"dz");W.addBox(D.sign[0],D.sign[1],0.2,0.9,0,"dz");
 for(const c of D.cones){const f={k:"cone",x:c[0],z:c[1],yaw:0,d:"drift",wk:1};W.extraF.push(f);R.addSoft(W,f,0.2);}
 for(const l of D.lamps){W.furn.push({k:"lamp",x:l[0],z:l[1],yaw:l[2],d:"park"});W.addCirc(l[0],l[1],0.22,"dz");}
 const y0=W.yard;W.yard=(x,z)=>{const y=y0&&y0(x,z);if(y)return y;if(x<1203||x>1317||z<-226||z>-74)return null;return D.inLot(x,z,0)||D.inWay(x,z,0)?"road":null;};W.dz=D;}
/* ---------- 60 seconds in the lot ---------- */
const medal=p=>{let m=0;for(const q of D.MEDAL)if(p>=q)m++;return m;};
/* st: "ready" until the car first moves, "on", "over" (time is up), "off" (left or stopped by something else) */
function newTry(){return{st:"ready",t:D.T,p:0,run:newRun()};}
function tryStep(y,o,dt){if(y.st!=="ready"&&y.st!=="on")return y.st;if(!D.inLot(o.x,o.z,30)&&!D.inWay(o.x,o.z,6))return y.st="off";
 if(y.st==="ready"){if(Math.abs(o.v)<0.6)return y.st;y.st="on";}
 y.t-=dt;y.p+=step(y.run,o,dt);if(y.t<=0){y.t=0;y.st="over";}return y.st;}
/* the end of a try goes into the save */
function finish(s,y){const p=Math.floor(y.p),m=medal(p),best=p>s.t;s.n++;if(best)s.t=p;const up=m>s.m;if(up)s.m=m;return{p,m,best,up,next:m<3?D.MEDAL[m]-p:0};}
G.RWDS={v:1,SC,SITE:D,newRun,step,cleanSave,plots,medal,newTry,tryStep,finish};if(typeof module!=="undefined")module.exports=G.RWDS;
})(typeof window!=="undefined"?window:globalThis);
