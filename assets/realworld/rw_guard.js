/* rw_guard.js - security guards in the city (job 1226-1724): the button, the sheet, the people and their car. Rules: rw_guard_sim.js. Words: RW_PACK.guard. The people (guards/, Microsoft Rocketbox, MIT)
   are fetched the first time somebody calls them. They are drawn by rw_people.js like everybody else, their car by the city's own car drawing. Switch: RW_VER.on.guards. */
(function(){"use strict";
if(!window.RWG||!window.RWMO||!window.RWF||!window.RWP||!window.RW_PACK||!RW_PACK.guard||!RW.on("guards"))return;
const G=RWG,W=RW_PACK.guard,O={v:1,IDS:["sg1","sg2","sg3","sg4"],SUB:["m18","g01","m04","f06"]},$=id=>document.getElementById(id),wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};},sub=(t,v)=>t.split("#").join(v);window.RWGU=O;
const sv=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IC=O.IC={two:sv("M8 10.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.500 19.500c.300-3.800 2.300-6 5.500-6s5.200 2.200 5.500 6M16.500 10.500a3 3 0 1 0 0-6M16 13.500c3.200 0 5.200 2.200 5.500 6"),x:sv("M6 6l12 12M18 6L6 18"),minus:sv("M5 12h14"),plus:sv("M5 12h14M12 5v14")};
/* rooms: where "wait outside" counts. The other version adds its own */
G.inside.push((c,x,z)=>{const h=c.W.home;return h&&h.inside(x,z)?1:0;});
O.hook={fee:null,ctx:null,after:null};   // the other version: the price, who is a trouble maker
const save=O.save=S=>{if(S.gd)RW.save({gd:G.dump(S.gd)});};
wrapF(RWMO,"init",(g,a)=>{const S=a[0];g.apply(RWMO,a);S.gd=G.make(RWMO.read().gd);S.gdS={at:0,car:null};if(S.gd.on)S.gdS.back=1;});
wrapF(RWMO,"keep",(g,a)=>{g.apply(RWMO,a);if(a[0].gd)save(a[0]);});
wrapF(RWMO,"stop",(g,a)=>{const S=a[0];if(S.gd){save(S);kill(S);const L=S.gdS.L;if(L){L.a=null;dropPack(S);}}return g.apply(RWMO,a);});

/* ================= the four people: fetched on the first call ================= */
async function pack(S){if(O.up)return O.up;return O.up=(async()=>{try{const X=RWR._x,B=await X.basis();await Promise.all(O.IDS.map(async id=>{const d="../guards/",[ix,bin,b]=await Promise.all([X.get(d+id+".json","json"),X.get(d+id+".bin","arrayBuffer"),X.get(d+id+".ktx2","arrayBuffer")]);if(!RWP.A||RWP.A.by[id])return;const t=X.transcode(B.M,b,"g_"+id);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=4;const o=RWP.person(ix,t,bin);o.bin=bin;RWP.A.by[id]=o;O.bytes=(O.bytes||0)+bin.byteLength+b.byteLength;}));}catch(e){console.warn("guards",e);O.err=String(e);O.up=null;}})();}
function dropPack(S){for(const id of O.IDS){RWP.drop(S,id);const o=RWP.A&&RWP.A.by[id];if(o){o.tex.dispose();delete RWP.A.by[id];}}O.up=null;}
const idOf=a=>{const n=O.IDS[a.i%4];return RWP.A&&RWP.A.by[n]?n:O.SUB[a.i%4];};

/* ================= what the rules see ================= */
const V=new THREE.Vector3(),FR=new THREE.Frustum(),PM=new THREE.Matrix4(),SP=new THREE.Sphere(V,1.3);
function ctx(S){const wk=S.mode==="walk",m=wk?S.walk:S.car,k=RWS.RW_CARS[S.car.id]||RWS.RW_CARS.suv,c=S.gdS.c||(S.gdS.c={W:S.W,me:{},car:{},view(x,z){V.set(x,1,z);const d=Math.hypot(x-S.cam.position.x,z-S.cam.position.z);return d<200&&FR.intersectsSphere(SP);}});
 if(S.gdS.fr!==S.frame){S.gdS.fr=S.frame;S.cam.updateMatrixWorld();FR.setFromProjectionMatrix(PM.multiplyMatrices(S.cam.projectionMatrix,S.cam.matrixWorldInverse));}
 c.walk=wk;if(!(c.me.x!=null&&window.RWJD&&RWJD.up(S)))/* up in the air: they wait where he took off */Object.assign(c.me,{x:m.x,z:m.z,yaw:m.yaw,v:m.v||0});Object.assign(c.car,{x:S.car.x,z:S.car.z,yaw:S.car.yaw,v:wk?0:S.car.v,yawRate:wk?0:S.car.yawRate||0,len:k.len,w:k.w});c.cam=S.cam.position;c.TR=S.TR;c.PD=S.PD;c.others=null;c.threat=null;if(O.hook.ctx)O.hook.ctx(S,c);return c;}
O.ctx=ctx;
const live=S=>S&&S.gd&&S.gd.mode!=="off";
wrapF(RWF,"step",(g,a)=>{const S=RW.S;if(!S||!S.gd||a[0]!==S.PD)return g.apply(RWF,a);const[PD,,dt,x]=a,q=S.gd;if(!live(S)){S.TR.xo=null;const r=g.apply(RWF,a);day(S);if(S.gdS.back&&S.t>0.4&&RWP.ready(S)){S.gdS.back=0;/* they were with him when he left */pack(S).then(()=>{if(RW.S===S&&S.gd.on&&!live(S)){const c=ctx(S);G.call(S.gd,c);if(c.walk)G.settle(S.gd,c);}});}return r;}
 const c=ctx(S);S.TR.xo=q.xo;G.clearWay(q,PD,c);if(q.car&&x)x.cars=(x.cars||[]).concat(G.plain(q));const r=g.apply(RWF,a);G.step(q,ctx(S),dt);if(O.hook.after)O.hook.after(S,c,dt);day(S);if(q.mode==="off"){S.TR.xo=null;kill(S);dropPack(S);btn(S);}return r;});
/* his car meets theirs: like with any other car. The rest of the traffic never knows about it */
wrapF(RWS,"carVsTraffic",(g,a)=>{const S=RW.S,C=S&&S.gd&&S.gd.car;if(!C||a[1]!==S.car)return g.apply(RWS,a);const L=a[2].cars;L.push(C);try{return g.apply(RWS,a);}finally{const i=L.indexOf(C);if(i>=0)L.splice(i,1);}});
wrapF(RWS,"walkerStep",(g,a)=>{const S=RW.S;if(S&&S.gd&&S.gd.car&&a[1]===S.walk&&a[4]&&a[4].cars)a[4].cars.push(S.gd.car);return g.apply(RWS,a);});

/* ================= drawing ================= */
if(window.RWR)wrapF(RWR,"placeTraffic",(g,a)=>{const S=a[0],C=S.gd&&S.gd.car;if(!C)return g.apply(RWR,a);C.col=(DARK()+60-1)%6;C.id=1;S.TR.cars.push(C);try{return g.apply(RWR,a);}finally{const i=S.TR.cars.indexOf(C);if(i>=0)S.TR.cars.splice(i,1);sign(S,C);}});
const DARK=()=>0;   // the first paint of the big car is black
function sign(S,C){let q=S.gdS.car;if(!q){const T=THREE,cv=document.createElement("canvas");cv.width=512;cv.height=96;const x=cv.getContext("2d");x.fillStyle="#f1f1ee";x.font="800 72px 'Avenir Next','Helvetica Neue',Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("SECURITY",256,52,480);const tx=new T.CanvasTexture(cv);tx.anisotropy=8;tx.encoding=T.sRGBEncoding;
  const p=[],n=[],u=[],ix=[],face=(w,h,ry,px,py,pz)=>{const g=new T.PlaneGeometry(w,h).rotateY(ry).translate(px,py,pz),o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);u.push(...g.attributes.uv.array);for(const i of g.index.array)ix.push(i+o);};O.SG=O.SG||[[1.7,0.3,Math.PI/2,0.965,0.8,-0.1],[1.7,0.3,-Math.PI/2,-0.965,0.8,-0.1],[0.8,0.14,Math.PI,0,0.79,-2.36]];O.SG.forEach(f=>face(...f));
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(ix);
  const m=S.X.wp(S,S.rstd({map:tx,transparent:true,roughness:0.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{key:"gdSign"});q=S.gdS.car=new T.Mesh(g,m);q.frustumCulled=false;q.userData.tx=tx;S.scene.add(q);}
 q.visible=true;q.position.set(C.x,C.y||0,C.z);q.rotation.set(0,C.yaw,0);q.updateMatrixWorld();}
function kill(S){const q=S.gdS&&S.gdS.car;if(q){S.scene.remove(q);q.geometry.dispose();q.userData.tx.dispose();q.material.dispose();S.gdS.car=null;}}
wrapF(RWMO,"frame",(g,a)=>{g.apply(RWMO,a);const S=a[0];if(S.gdS&&S.gdS.car&&!(S.gd&&S.gd.car))S.gdS.car.visible=false;if(S.gd&&S.frame%30===0)btn(S);});
RWP.more=function(S,dt,use,draw){const q=S.gd;if(!q||!q.a.length)return;const c=S.cam.position;O.drawn=0;for(const a of q.a){if(a.st==="in")continue;const id=idOf(a);if(!S.fk.by[id])RWP.add(S,id);if(!S.fk.by[id])continue;if(S.mode==="walk"&&Math.hypot(a.x-c.x,a.z-c.z)<1.9)continue;/* never in front of the lens */const an=use("gd"+a.i,id,a.seed,1);if(!an)continue;const o=an.o||(an.o={});o.x=a.x;o.z=a.z;o.yaw=a.yaw;o.v=dt>0?a.real:0;o.act="idle";const w=G.waving(q,a);if(w&&a.real<0.3)o.act="wave";o.hail=(o.hail||0)+((w&&a.real>=0.3?1:0)-(o.hail||0))*Math.min(1,dt*7);
  // they look about: slowly left and right
  o.look=a.real<0.3?Math.sin(q.t*0.42+a.seed*8)*0.8:Math.sin(q.t*0.6+a.seed*8)*0.35;an.st="walkA";draw(S,an,o,dt);O.drawn++;}};

/* ================= calling them ================= */
function day(S){const L=S.life,q=S.gd,D=S.gdS;if(!L||!L.clock)return;const t=L.tod;if(D.tod!=null&&t<D.tod-12){q.day++;q.paid=0;if(q.on&&O.hook.fee&&!O.hook.fee(S,q.n)){O.away(S,W.broke);}save(S);}D.tod=t;}
O.price=(S,n)=>W.cost?Math.max(0,n-(S.gd.paid||0))*W.cost:0;
O.call=function(S,n){const q=S.gd;n=n||q.n;if(!RWP.ready(S)){RWUI.toast(S,W.come);S.gdS.want=n;setTimeout(()=>{if(RW.S===S&&S.gdS.want){S.gdS.want=0;if(RWP.ready(S))O.call(S,n);}},2500);return true;}
 if(O.hook.fee&&!O.hook.fee(S,n)){RWUI.toast(S,W.broke);return false;}q.n=n;q.on=1;save(S);btn(S);RWUI.toast(S,W.come);pack(S).then(()=>{if(RW.S!==S||!q.on)return;G.call(q,ctx(S),n);});return true;};
O.away=function(S,t){const q=S.gd;S.gdS.want=0;if(live(S))G.dismiss(q,ctx(S));q.on=0;save(S);btn(S);RWUI.toast(S,t||W.bye);};
O.toggle=S=>{if(S.gd.on)O.away(S);else if(W.cost)O.sheet(S);else O.call(S);};
const btn=S=>{const b=$("rwGd");if(b&&b._on!==S.gd.on){b._on=S.gd.on;b.classList.toggle("on",!!S.gd.on);b.setAttribute("aria-pressed",String(!!S.gd.on));}};
O.sheet=function(S,back){css();const q=S.gd;let n=q.n;const html=()=>'<div class="hs-hd"><h2>'+W.t+'</h2><button class="rw-ib" data-x aria-label="'+RW_TEXT.close+'">'+IC.x+'</button></div><p class="sub">'+W.s+'</p><div class="gd-n"><b>'+W.n+'</b><div class="gd-st"><button data-n="-1" aria-label="-"'+(n<=1?" disabled":"")+'>'+IC.minus+'</button><output>'+n+'</output><button data-n="1" aria-label="+"'+(n>=4?" disabled":"")+'>'+IC.plus+'</button></div></div>'
  +'<div class="gd-n"><b>'+W.door+'</b></div><div class="rw-seg3" role="group"><button data-d="out" class="'+(q.door==="out"?"on":"")+'" aria-pressed="'+(q.door==="out")+'">'+W.out+'</button><button data-d="in" class="'+(q.door==="in"?"on":"")+'" aria-pressed="'+(q.door==="in")+'">'+W.inn+'</button></div>'
  +'<p class="gd-fee">'+(W.cost?sub(W.fee,RWMO.money(n*W.cost)):W.free)+'</p><div class="'+(q.on?"q-two":"")+'">'+(q.on?'<button class="q-no" data-away>'+W.away+'</button><button class="q-go" data-x>'+RW_PACK.hero.done+'</button>':'<button class="q-go" data-call>'+W.call+'</button>')+'</div>';
 S.paused=true;if(S.release)S.release();let el=null;const draw=()=>{el.innerHTML='<div class="gd-in">'+html()+'</div>';wire();},wire=()=>{const on=(s,f)=>el.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));on("[data-x]",()=>{RWUI.closeSheet(S);if(back)back();});
  on("[data-n]",b=>{const m=Math.max(1,Math.min(4,n+ +b.dataset.n));if(q.on&&m>n&&O.hook.fee&&!O.hook.fee(S,m)){RWUI.toast(S,W.broke);return;}n=m;q.n=n;if(live(S))G.fit(q,ctx(S));save(S);draw();});on("[data-d]",b=>{q.door=b.dataset.d;q.posts=null;save(S);draw();});on("[data-call]",()=>{RWUI.closeSheet(S);O.call(S,n);});on("[data-away]",()=>{RWUI.closeSheet(S);O.away(S);});};
 RWUI.openSheet(S,'<div class="gd-in">'+html()+'</div>',sh=>{el=sh;wire();});};
if(window.RWHU)RWHU.rows.push(S=>S.gd?{k:"gd",i:IC.two,t:W.t,s:S.gd.on?String(S.gd.n):W.cost?sub(W.fee,RWMO.money(W.cost)):W.free,f:()=>O.sheet(S,()=>RWHU.me(S))}:null);
wrapF(RWMO,"bind",(g,a)=>{g.apply(RWMO,a);const[S,tap]=a;if(!S.gd)return;css();($("rw").querySelector(".rw-col2")||$("rw").querySelector(".rw-col")).insertAdjacentHTML("beforeend",'<button class="rw-ib" id="rwGd" aria-label="'+W.t+'" aria-pressed="false">'+IC.two+'</button>');const b=$("rwGd");let t=0,held=0;b.addEventListener("pointerdown",()=>{held=0;clearTimeout(t);t=setTimeout(()=>{held=1;if(RW.S===S&&!S.sheet&&!S.mapOn)O.sheet(S);},520);});for(const k of["pointerup","pointercancel","pointerleave"])b.addEventListener(k,()=>clearTimeout(t));tap("rwGd",()=>{if(held){held=0;return;}if(S.sheet||S.mapOn)return;O.toggle(S);});btn(S);});
O.info=S=>{const q=S&&S.gd;if(!q)return null;return{on:q.on,n:q.n,door:q.door,mode:q.mode,day:q.day,paid:q.paid,drawn:O.drawn||0,err:O.err||null,bytes:O.bytes||0,log:Object.assign({},q.log),car:q.car?{x:q.car.x,z:q.car.z,yaw:q.car.yaw,v:q.car.v,gap:q.car.gap,lost:!!q.car.lost}:null,a:q.a.map(a=>({i:a.i,k:a.k,st:a.st,x:+a.x.toFixed(2),z:+a.z.toFixed(2),v:+a.real.toFixed(2),id:idOf(a)})),posts:q.posts};};
let done=0;function css(){if(done)return;done=1;const s=document.createElement("style");s.textContent=`#rw #rwGd.on{background:#17803a;color:#fff;border-color:transparent}@media (min-width:700px) and (min-height:501px){#rw #rwGd{width:64px;height:64px}}
.gd-n{display:flex;align-items:center;justify-content:space-between;margin:12px 0 8px}.gd-n b{font-size:18px;font-weight:700}.gd-st{display:flex;align-items:center;gap:6px}.gd-st output{min-width:52px;text-align:center;font-size:28px;font-weight:800;font-variant-numeric:tabular-nums}#rw .gd-st button{width:60px;height:60px;border-radius:16px;border:0;background:#2b3240;color:#fff;display:grid;place-items:center}#rw .gd-st button:disabled{opacity:.35}.gd-st svg{width:24px;height:24px}.gd-fee{font-size:18px;font-weight:700;margin:16px 0 12px;color:#ffb35c}@media (max-height:500px){.gd-n{margin:4px 0}#rw .gd-st button{height:46px}.gd-fee{margin:8px 0}}`;document.head.appendChild(s);}
})();
