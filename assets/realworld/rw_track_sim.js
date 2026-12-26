/* rw_track_sim.js - the race track in the city (job 1225-1516): where it is, what a race costs and pays, what is kept. No drawing, no screen: node can run it.
   Prices come from RW_TRACK.rules (rw_track_words.js), so each version of the city has its own. Switch: RW_VER.on.track. */
(function(G){"use strict";
const R=G.RWS||(typeof require!=="undefined"?require("./rw_sim.js"):null),X=()=>G.RW_TRACK.rules;
/* the empty corner between the stadium and 6 East Avenue. The gate stands in front of the round wall of the stadium, so it looks towards (0.8, 0.6) */
const D={x:1174.5,z:-155.2,lot:[1158.5,-171,1191.6,-139.6],fore:[1158.5,-186,1174.5,-171.2],way:[1191.6,-164.5,1196.3,-151.5],gate:[1165.7,-173.9],yaw:Math.atan2(0.8,0.6),half:4.6,lane:[1198.15,-158]};
D.lots=(x,z,m)=>{m=m||0;return x>D.lot[0]-m&&x<D.lot[2]+m&&z>D.lot[1]-m&&z<D.lot[3]+m;};
D.inWay=(x,z,m)=>{m=m||0;return x>=D.way[0]-m&&x<D.way[2]+m&&z>D.way[1]-m&&z<D.way[3]+m;};
/* gate places: u along the wall, v out of it */
D.at=(u,v)=>{const s=Math.sin(D.yaw),c=Math.cos(D.yaw);return[D.gate[0]+u*c+v*s,D.gate[1]-u*s+v*c];};
D.uv=(x,z)=>{const s=Math.sin(D.yaw),c=Math.cos(D.yaw),a=x-D.gate[0],b=z-D.gate[1];return[a*c-b*s,a*s+b*c];};
D.inGate=(x,z)=>{const q=D.uv(x,z);return Math.abs(q[0])<D.half&&q[1]>-3.4&&q[1]<=0.6;};
D.near=(x,z)=>{const q=D.uv(x,z);return Math.abs(q[0])<D.half+0.6&&q[1]>-3&&q[1]<9;};
D.kerb=(x,z)=>x>1195&&x<1204&&z>-176&&z<-140;
/* parking places along the avenue side and the south side: [x, z, yaw] */
D.bays=[0,1,2,3].map(i=>[1163.4+i*3.4,-143,0]).concat([[1187.8,-168],[1187.8,-148.2]].map(p=>[p[0],p[1],Math.PI/2]));
function plots(W){const keep=(x,z,m)=>D.lots(x,z,(m||0)+0.4)||D.inWay(x,z,(m||0)+0.6)||D.near(x,z);
 for(const o of W.statics.slice())if(o.t===1&&(o.tag==="tree"||o.tag==="pole"||o.tag==="prop"||o.tag==="bin")&&keep(o.x,o.z,0.3)&&!(W.sigHeads||[]).some(h=>h.px===o.x&&h.pz===o.z))R.rmStatic(W,o);
 W.furn=W.furn.filter(f=>f.far||!keep(f.x,f.z,0.3));W.reserve.push(keep);
 for(const s of[-1,1]){const a=D.at(s*6,-1.1);W.addBox(a[0],a[1],1.35,1.7,D.yaw,"tk");}
 {const a=D.at(0,-3.6);W.addBox(a[0],a[1],4.8,0.4,D.yaw,"tk");}
 W.addBox(1189.9,-141.3,0.35,0.9,0,"tk");/* the low walls and the tyres at their ends */for(const b of[[1173.6,-139.85,15,0.15],[1191.35,-145.5,0.15,5.5],[1191.35,-168,0.15,3],[1185.2,-171.05,6,0.15],[1190.4,-166.2,0.4,0.4],[1190.4,-150,0.4,0.4],[1178.6,-170.2,0.4,0.4]])W.addBox(b[0],b[1],b[2],b[3],0,"tk");W.addBox(1160,-157.5,0.2,3.2,0,"tk");
 const y0=W.yard;W.yard=(x,z)=>{const y=y0&&y0(x,z);if(y)return y;if(x<1155||x>1197||z<-186||z>-139)return null;return D.lots(x,z,0)||D.inWay(x,z,0)||D.near(x,z)?"road":null;};W.tk=D;}

/* ---------- what is kept: P.rw.tk ---------- */
const int=(v,a,b,d)=>typeof v==="number"&&isFinite(v)?Math.max(a,Math.min(b,Math.floor(v))):d,obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
const PACE=["gentle","normal","hard"];
function load(raw){const o=obj(raw),t={v:1,d:typeof o.d==="string"?o.d.slice(0,10):"",n:int(o.n,0,999,0),w:int(o.w,0,1e6,0),r:int(o.r,0,1e6,0),dl:int(o.dl,0,99,0),laps:int(o.laps,1,3,1),pace:PACE.includes(o.pace)?o.pace:"gentle",cid:typeof o.cid==="string"?o.cid.slice(0,20):"",car:typeof o.car==="string"?o.car.slice(0,12):"",best:{},up:{},o:{}};
 const b=obj(o.best);for(const k of Object.keys(b).slice(0,40)){const q=obj(b[k]);t.best[k]={p:int(q.p,1,9,9),t:int(q.t,0,36e5,0)};}
 const u=obj(o.up);for(const k of Object.keys(u).slice(0,30))if(["string","number","boolean"].includes(typeof u[k])||u[k]&&typeof u[k]==="object")t.up[k]=u[k];
 const c=obj(o.o);for(const k of Object.keys(c).slice(0,20))if(/^gp[A-Z]\w{0,14}$/.test(k)&&["string","number","boolean"].includes(typeof c[k]))t.o[k]=c[k];
 if(o.run&&typeof o.run==="object")t.run={fee:int(o.run.fee,0,1e5,0)};return t;}
const day=(t,d)=>{if(t.d!==d){t.d=d;t.n=0;}return t;};

/* ---------- money ---------- */
const nice=v=>{const s=X().step||1;return Math.max(0,Math.round(v/s)*s);};
const size=(laps,pace)=>X().laps[laps-1]*X().pace[pace];
const fee=(laps,pace)=>nice(X().fee*size(laps,pace));
/* how much of the prize is left today: the first few races in full, the next ones half, after that a small rest */
const share=n=>{const q=X();return n<q.full?1:n<q.full+q.half?0.5:q.rest;};
function prize(place,laps,pace,n){const P=X().prize,b=P[Math.min(P.length,Math.max(1,place))-1];if(!b)return 0;return Math.max(X().least||0,nice(b*size(laps,pace)*share(n)));}
const left=(t,d)=>Math.max(0,X().full-(t.d===d?t.n:0));
/* start: the fee is taken and written down, so a race that breaks off by itself can give it back */
function begin(t,w,o){const f=o.free?0:fee(o.laps,o.pace);if(f>w.c)return null;w.c-=f;t.run={fee:f};t.laps=o.laps;t.pace=o.pace;t.cid=o.cid;t.car=o.car;return f;}
/* the end of a race. o: place, time (ms), laps, pace, cid, day, free (practice: no fee, no prize) */
function finish(t,o){day(t,o.day);const pay=o.free?0:prize(o.place,o.laps,o.pace,t.n),b=t.best[o.cid],best=!b||o.place<b.p;t.r++;if(o.place===1)t.w++;if(!o.free)t.n++;
 t.best[o.cid]={p:Math.min(o.place,b?b.p:9),t:b&&b.t?Math.min(b.t,Math.round(o.time)):Math.round(o.time)};delete t.run;return{pay,first:!b,best};}
const quit=t=>{const f=t.run?t.run.fee:0;delete t.run;return f;};
/* the app was closed or stopped by itself in the middle of a race: the fee comes back, no prize */
function refund(t,w){if(!t.run)return-1;const f=quit(t);w.c+=f;return f;}

/* the car he came in goes first, when the racing game has it */
function cars(have,own,now){const L=have.filter(id=>own.includes(id)||X().lend);if(have.includes(now)&&!L.includes(now))L.push(now);L.sort((a,b)=>(b===now)-(a===now)||own.includes(b)-own.includes(a));return L;}

G.RWT2={v:1,SITE:D,plots,load,day,fee,prize,share,left,begin,finish,quit,refund,cars,PACE,nice};if(typeof module!=="undefined")module.exports=G.RWT2;
})(typeof window!=="undefined"?window:globalThis);
