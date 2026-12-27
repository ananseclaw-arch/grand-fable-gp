/* rw_track.js - the race track in the city (job 1225-1516): the place on the map, the entry sheet, and the way from the city into the real Grand Fable GP racing game and back.
   The racing game itself is NOT copied or changed: startRace3D() in race3d.js runs as it is, with a borrowed profile, so nothing a player owns in the racing game is ever written.
   Memory: the city is taken down before the race loads, and the race before the city comes back. Rules and money: rw_track_sim.js. Words and prices: rw_track_words.js.
   Loaded last (files in rw_version.js). Nothing in the other files of the city or in race3d.js knows about it. Switch: RW_VER.on.track. */
(function(){"use strict";
if(!window.RWT2||!window.RWTKD||!window.RWMO||!window.RW_TRACK||!RW.on("track"))return;
const K=RWT2,Dr=RWTKD,D=K.SITE,T=RW_TRACK.ui,O={v:1,at:"city",log:[]},$=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);window.RWTK=O;
const wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};},sub=(t,...v)=>["#","~","^"].reduce((a,k,i)=>v[i]==null?a:a.split(k).join(v[i]),t),money=n=>RWMO.money(n),clone=o=>JSON.parse(JSON.stringify(o)),wait=ms=>new Promise(r=>setTimeout(r,ms));
const day=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
const sv=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',FLAG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M5 4h14v10H5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 4h4.670v5H5zM14.330 4H19v5h-4.670zM9.670 9h4.660v5H9.670z" fill="currentColor"/></svg>',CHK=sv("M5 12.500l4.500 4.500L19 7.500");
/* two courses of the racing game are not races between cars (a boat river and a one-car pursuit), so the track does not offer them */
const NOT=["river","chase"],circuits=()=>GP_CIRCUITS.filter(c=>!NOT.includes(c.id)),cars=()=>gpShowCars(),poster=id=>"assets/tracks/posters/"+id+".webp?v=1",cir=id=>GP_CIRCUITS.find(c=>c.id===id);
/* what a race asks for on top of the city's own files, with the size in KB (measured, tools/k_files.js). Every address is exactly the one the racing game uses, so the offline store answers it later */
const FILES=[["world/sky.webp",32],["world/rail.webp",1],["world/speedo.webp",34],["world/props.webp",51],["world/road.webp",275],["world/flame.webp",2],["world/gantry.webp",80],["world/pits.webp",30],["world/stand.webp",140],["world/kerb.webp",4],["world/crowd.webp",177],["world/boards.webp",42],["world/sky_dusk.webp",43],["world/trees.webp",175],["world/smoke.webp",9],["world/petal.webp",2],["cars3d/shadows.webp?v=5",64],["cars3d/traffic.glb?v=2",196],["cars3d/falcon.glb?v=6",560],["cars3d/formula.glb?v=5",403],["cars3d/shogun.glb?v=5",722],["cars3d/kente.glb?v=5",523],["cars3d/ember.glb?v=1",430],["cars3d/tide.glb?v=1",416]];
const files=()=>FILES.map(f=>{const id=(f[0].match(/^cars3d\/(\w+)\.glb/)||[])[1],g=id&&GP_GLB[id];return[g?g.src:"assets/"+f[0],f[1]];});

/* ================= the place ================= */
wrapF(RWM,"on",(g,a)=>{const r=g.apply(RWM,a),L=RWS.LOTS||(RWS.LOTS=[]);if(!L.includes(K.plots))L.push(K.plots);return r;});
wrapF(RWMO,"init",(g,a)=>{const S=a[0];g.apply(RWMO,a);if(!S.W.tk||!S.mo.w)return;S.tk={s:K.load(RWMO.read().tk),G:null,in:0};});
const HOLES=[[D.lot[0],D.lot[1]-0.3,D.lot[2],D.lot[3]],[D.lot[2]-0.1,D.way[1],D.way[2],D.way[3]],D.fore];
wrapF(RWTA,"cut",(g,a)=>{const S=a[0];return g.call(RWTA,S,S.tk?a[1].concat(HOLES):a[1]);});
wrapF(RWL,"build",(g,a)=>{const S=a[0],r=g.apply(RWL,a);if(S.tk)try{if(!(S.twCut||[]).length)RWTA.cut(S,[]);S.tk.G=Dr.draw(S);if(S.mapImg)Dr.map(S);}catch(e){S.errors.push("track: "+(e&&e.stack||e));}return r;});
wrapF(RWUI,"mapPrep",(g,a)=>{const r=g.apply(RWUI,a);if(a[0].tk)Dr.map(a[0]);return r;});
wrapF(RWMO,"list",(g,a)=>{const S=a[0],L=g.apply(RWMO,a);if(S.tk&&!L._tk){L._tk=1;const k=RWS.nearestLanePoint(S.W,D.lane[0],D.lane[1],{noHwy:true});L.push({id:"track",name:T.name,kind:"place",x:k.x,z:k.z,yaw:k.yaw,line:T.line,key:T.key,foot:[[1193.5,-158],[1180,-160],D.at(0,4)]});}return L;});
wrapF(RWMO,"mapOpen",(g,a)=>{g.apply(RWMO,a);const S=a[0];if(!S.tk||!S.mo.gps)return;const q=a[1](D.x,D.z),pins=$("rwPins"),pl=$("rwPlaces"),go=()=>RWMO.card(S,RWMO.byId(S,"track"));
 pins.insertAdjacentHTML("beforeend",'<button class="rw-pin mo-pin" data-mo="track" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px" aria-label="'+E(T.name)+'"><i>'+FLAG+'</i></button>');pins.lastElementChild.onclick=go;
 if(pl){const b=document.createElement("button");b.dataset.mo="track";b.textContent=T.name;b.onclick=go;pl.insertBefore(b,pl.children[2]||null);
  if(pl.children.length>14)setTimeout(()=>{pl.classList.add("rw-sheet-scroll");Object.assign(pl.style,{maxHeight:innerHeight<500?"96px":"36%",overflowY:"auto",touchAction:"pan-y",overscrollBehavior:"contain",scrollbarWidth:"none"});},0);}});   // many places (Adult): the list scrolls and no longer lies over the pins
const here=S=>{const m=RWMO.me(S);return D.lots(m.x,m.z,0)||D.near(m.x,m.z)||Math.hypot(m.x-D.lane[0],m.z-D.lane[1])<11;};
RWMO.acts.push(S=>{if(!S.tk||S.tb||!here(S)||S.mode==="drive"&&Math.abs(S.car.v)>0.5)return null;return{k:"track",t:T.enter,i:FLAG,f:()=>entry(S)};});
wrapF(RWMO,"frame",(g,a)=>{g.apply(RWMO,a);const S=a[0],q=S.tk;if(!q)return;if(q.G){const m=RWMO.me(S);q.G.visible=Math.hypot(m.x-D.x,m.z-D.z)<1500;if(S.frame%20===0)Dr.light(S,q.G);}
 if(S.mode==="drive"){const n=D.inGate(S.car.x,S.car.z);if(n&&!q.in&&!S.sheet&&!S.mapOn&&!S.tb){S.car.v=0;entry(S);}q.in=n;}});   // driving into the gate opens the sheet by itself, once
const saveT=S=>RW.save({tk:S.tk.s,m:S.mo.w});

/* what has to be over before he can race: "" or a sentence */
function block(S){const B=T.block||{};if(S.cr&&S.cr.level>0&&B.heat)return B.heat;if(S.nt&&S.nt.s&&S.nt.s.date&&S.nt.s.date.st!=="pick"&&B.date)return B.date;if(S.dl&&S.dl.q.td&&B.test)return B.test;if(S.Q&&S.Q.state==="active"&&B.job)return B.job;return"";}
O.block=()=>RW.S?block(RW.S):"";

/* ================= the entry sheet ================= */
function entry(S){const t=S.tk.s,w=S.mo.w,CS=circuits(),bike=RWMO.isBike(S.car.id);K.day(t,day());
 const have=K.cars(cars().map(c=>c.id),w.own,S.car.id),o={cid:CS.some(c=>c.id===t.cid)?t.cid:"gpcircuit",laps:t.laps,pace:t.pace,car:have.includes(S.car.id)?S.car.id:have.includes(t.car)?t.car:have[0]};S.paused=true;css();
 const seg=(k,L,cur)=>'<div class="rw-seg3 mo-seg" role="group" aria-label="'+T[k]+'">'+L.map((x,i)=>'<button data-'+k+'="'+i+'" class="'+(i===cur?"on":"")+'" aria-pressed="'+(i===cur)+'">'+x+'</button>').join("")+'</div>';
 /* a lap of the oval is short, so the racing game drives twice as many there: the buttons say the real number */
 const laps=()=>seg("laps",[1,2,3].map(n=>{const k=Math.max(1,Math.round(n*(cir(o.cid).lapK||1)));return k===1?T.lap[0]:T.lap[1].replace("2",k);}),o.laps-1);
 const track=c=>{const b=t.best[c.id];return'<button class="tk-t" data-cid="'+c.id+'" aria-pressed="'+(c.id===o.cid)+'"><img src="'+poster(c.id)+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><b>'+E(c.name)+'</b><small>'+(b&&b.p<9?sub(T.best,T.ord[b.p-1]):T.newT)+'</small></button>';};
 const car=id=>{const c=GP_CARS.find(q=>q.id===id);return'<button class="tk-t tk-c" data-car="'+id+'" aria-pressed="'+(id===o.car)+'"><img src="'+RWMO.pic(id)+'" alt=""><b>'+E(c.n)+'</b><small>'+(id===S.car.id?T.yours:w.own.includes(id)?RWMO.T.yours:T.lent)+'</small></button>';};
 const foot=()=>{const f=K.fee(o.laps,o.pace),n=K.left(t,day()),poor=f>w.c,why=block(S),pr=[1,2,3,4].map(p=>[T.pl[p-1],K.prize(p,o.laps,o.pace,t.n)]);
  return'<div class="tk-pr" aria-label="'+T.prizes+'">'+pr.map(p=>'<span><small>'+p[0]+'</small><b>'+(p[1]?RWMO.money(p[1]).replace(/ coins?$/,""):"-")+'</b></span>').join("")+'</div><p class="tk-n" role="status">'+(why?E(why):poor&&!t.free?sub(T.poor,money(f)):n>1?sub(T.full,n):n===1?T.fullOne:T.halfNow)+'</p>'
   +'<button class="rw-btn ac" id="tkGo"'+(why||poor?" disabled":"")+'>'+sub(T.start,money(f))+'</button>'+(T.practice&&!why?'<button class="rw-btn" id="tkPr">'+T.practice+'</button>':"");};
 RWUI.openSheet(S,'<div class="mo-hd"><h2>'+T.title+'</h2><div class="mo-bal">'+money(w.c)+'</div><button class="rw-ib tk-x" id="tkX" aria-label="'+RW_TEXT.close+'">'+sv("M6 6l12 12M18 6L6 18")+'</button></div><div class="rw-sheet-scroll" id="tkIn"><div class="tk-row" id="tkT" role="group" aria-label="'+T.track+'">'+CS.map(track).join("")+'</div><div class="tk-two"><div><div class="rw-lab">'+T.laps+'</div><div id="tkL">'+laps()+'</div></div><div><div class="rw-lab">'+T.pace+'</div>'+seg("pace",T.paces,K.PACE.indexOf(o.pace))+'</div></div><div class="rw-lab">'+T.car+'</div>'+(bike?'<p class="sub">'+T.bikeNote+'</p>':"")+'<div class="tk-row" id="tkC" role="group" aria-label="'+T.car+'">'+have.map(car).join("")+'</div></div><div id="tkF">'+foot()+'</div>',sh=>{
  sh.classList.add("tk-sheet");const off=()=>{sh.classList.remove("tk-sheet");};const old=S.onSheetClose;S.onSheetClose=()=>{off();old&&old();};
  const all=(q,f)=>sh.querySelectorAll(q).forEach(b=>b.onclick=()=>f(b)),mark=(q,b)=>sh.querySelectorAll(q).forEach(x=>{x.setAttribute("aria-pressed",String(x===b));x.classList.toggle("on",x===b);}),F=()=>{$("tkF").innerHTML=foot();wire();};
  const wire=()=>{const g=$("tkGo"),p=$("tkPr");g.onclick=()=>go(S,o,0);if(p)p.onclick=()=>go(S,o,1);};
  const lapB=()=>all("[data-laps]",b=>{o.laps=+b.dataset.laps+1;mark("[data-laps]",b);F();});
  all("[data-cid]",b=>{o.cid=b.dataset.cid;mark("[data-cid]",b);$("tkL").innerHTML=laps();lapB();});all("[data-car]",b=>{o.car=b.dataset.car;mark("[data-car]",b);});lapB();all("[data-pace]",b=>{o.pace=K.PACE[+b.dataset.pace];mark("[data-pace]",b);F();});
  $("tkX").onclick=()=>RWUI.closeSheet(S);wire();const c=sh.querySelector('[data-cid="'+o.cid+'"]'),r=$("tkT");if(c)r.scrollLeft=Math.max(0,c.offsetLeft-r.offsetLeft-16);});}
O.open=()=>{if(RW.S&&RW.S.tk)entry(RW.S);};

/* ================= the screen between the city and the race ================= */
let ov=null;
function cover(i,v){if(!ov){css();ov=document.createElement("div");ov.id="tkOv";ov.setAttribute("role","status");document.body.appendChild(ov);}
 if(ov.dataset.k!=="load"){ov.dataset.k="load";ov.className="tk-load";const c=RUN&&RUN.o.cid;ov.innerHTML=(c?'<img src="'+poster(c)+'" alt="">':"")+'<div class="tk-lt"><b>'+E(c?cir(c).name:T.name)+'</b><p></p><i><u></u></i><small></small></div>';}
 ov.querySelector("p").textContent=T.load[i];ov.querySelector("u").style.width=Math.round((v||0)*100)+"%";ov.querySelector("small").textContent=RUN&&!RUN.dl&&i===1?T.dl:"";}
function uncover(){const e=ov;if(!e)return;ov=null;e.classList.add("out");setTimeout(()=>e.remove(),420);}
const paint=()=>new Promise(r=>{let n=0;const f=()=>{if(n++)return;r();};requestAnimationFrame(()=>requestAnimationFrame(f));setTimeout(f,250);});

/* ---------- letting go of the big things. The files stay in the offline store, only the unpacked copies go ---------- */
const drop=o=>{for(const k in o||{}){const t=o[k];if(t&&t.isTexture){const u=t.image&&t.image.src;if(typeof u==="string"&&u.startsWith("blob:"))URL.revokeObjectURL(u);t.dispose();}}};
const solid=o=>{if(o&&o.traverse)o.traverse(c=>{if(c.geometry)c.geometry.dispose();const m=c.material;(Array.isArray(m)?m:m?[m]:[]).forEach(q=>{for(const k in q)if(q[k]&&q[k].isTexture)q[k].dispose();q.dispose();});});};
/* hand the pictures' graphics memory back while the drawing context still lives; after that it is too late. Nothing is emptied by hand: the racing game keeps a few pictures for the next time on the same track */
function pics(roots,more){const X=new Set(),M=new Set(),tx=t=>{if(t&&t.isTexture)X.add(t);},mat=m=>{if(!m||M.has(m))return;M.add(m);for(const k in m)tx(m[k]);for(const k in m.uniforms||{})tx(m.uniforms[k].value);};
 for(const r of roots)if(r&&r.traverse){tx(r.background);tx(r.environment);r.traverse(o=>{const m=o.material;(Array.isArray(m)?m:[m]).forEach(mat);});}for(const o of more||[])for(const k in o||{})tx(o[k]);X.forEach(t=>t.dispose());}
const glbs=()=>[...Object.values(window._gpGlb||{}),...Object.values(window._gpBoatGlb||{}),window._gpTraffic].map(o=>o&&(o.scene||o));
/* behind the loading screen: ask the browser for empty space, give it straight back, and look whether the old scene is really gone. The space is never written to, so it costs nothing, but it makes the browser clear out now and not in the middle of the race */
async function tidy(old){if(!window.WeakRef)return;const w=new WeakRef(old);old=null;let i=0;for(;i<14;i++){try{for(let k=0;k<4;k++){const b=new ArrayBuffer(48e6);if(b.transfer)b.transfer(0);}}catch(e){break;}await wait(25);if(!w.deref())break;}O.tidy=w.deref()?-1:i+1;}
function shared(){for(const k in window._gpGlb||{})solid(window._gpGlb[k]);solid(window._gpTraffic);window._gpGlb={};window._gpTraffic=null;}
/* three things kept every old city and race alive (found with heap snapshots). three.js has ONE sprite shape and ONE background box (for reflections) for the whole page, and each remembers every renderer that drew it. The "loaded" handlers of the city's script files remember the city that asked for them */
let box=null;function pmrem(){const P3=window.THREE&&THREE.PMREMGenerator;if(!P3||P3._tk)return;P3._tk=1;wrapF(P3.prototype,"fromScene",function(g,a){const r=this._renderer,own=r&&r.render;if(box||!own)return g.apply(this,a);
 r.render=function(o){const m=o&&o.isMesh&&o.material;if(m&&m.side===THREE.BackSide&&m.depthTest===false&&m.depthWrite===false)box=o;return own.apply(r,arguments);};try{return g.apply(this,a);}finally{r.render=own;}});}
function unhook(){try{new THREE.Sprite().geometry.dispose();if(box){box.geometry.dispose();box.material.dispose();}}catch(e){}document.querySelectorAll('script[src*="assets/realworld/"]').forEach(s=>{s.onload=s.onerror=null;});}
wrapF(RW,"start",(g,a)=>{pmrem();return g.apply(RW,a);});
/* leaving the city by any door: hand its pictures back first (the drawing context must still live), or every visit leaves about 165 MB of graphics memory behind */
wrapF(RW,"stop",(g,a)=>{const S=RW.S,was=!!S;if(was)try{pics([S.scene,...Object.values(S.dist||{}).map(d=>d.group),...glbs()],[window.RWR&&RWR.A,window.RWR&&RWR.A&&RWR.A.tex,window.RWP&&RWP.A,window.RWP&&RWP.A&&RWP.A.tex,...Object.values(window.RWP&&RWP.A&&RWP.A.by||{})]);if(S.sun&&S.sun.shadow&&S.sun.shadow.map){S.sun.shadow.map.dispose();S.sun.shadow.map=null;}}catch(e){console.warn("pictures",e);}const r=g.apply(RW,a);if(was)unhook();return r;});
function freeCity(){const R=window.RWR;if(R&&R.A){drop(R.A.tex);drop(R.A);R.A=null;R._p=null;}const P2=window.RWP;if(P2&&P2.A){drop(P2.A);drop(P2.A.tex);P2.A=null;P2._p=null;P2.state="";}shared();}
/* the race song stays unpacked in memory (about 40 MB) and so do a few drawn pictures and car outlines: let them go too. The city asks for its own song again if music is on */
function extras(){try{if(typeof GPM!=="undefined"){GPM.stop(0);GPM.buf=null;GPM.bufI=-1;}}catch(e){}
 try{for(const t of[window._gpKente,window._gpDpCa&&window._gpDpCa.t,window._gpHullMat,...Object.values(window._gpHullGeo||{})])if(t&&t.dispose)t.dispose();}catch(e){}window._gpKente=window._gpDpCa=window._gpHullMat=window._gpHullGeo=null;}
function freeRace(){drop(window._gpWorld);drop(window._gpPics);window._gpWorld=null;window._gpPics=null;for(const k in window._gpBoatGlb||{})solid(window._gpBoatGlb[k]);window._gpBoatGlb=null;shared();extras();unhook();}

/* ---------- the files, once. They come while the city still stands, so a missing connection costs nothing ---------- */
async function fetchAll(){const L=files(),tot=L.reduce((a,f)=>a+f[1],0);let done=0,i=0;const one=async()=>{while(i<L.length){const f=L[i++];for(let n=0;;n++){try{const c=new AbortController(),to=setTimeout(()=>c.abort(),30000),r=await fetch(f[0],{signal:c.signal});if(!r.ok)throw new Error(f[0]+" "+r.status);await r.arrayBuffer();clearTimeout(to);break;}catch(e){if(n>=2)throw e;await wait(400*(n+1));}}done+=f[1];cover(1,done/tot*0.9);}};await Promise.all([one(),one(),one(),one()]);circuits().forEach(c=>{const m=new Image();m.src=poster(c.id);});}

/* ================= from the city into the race ================= */
let RUN=null,busy=false;
O.run=()=>RUN;O.busy=()=>busy;
async function go(S,o,free){if(busy||RUN||block(S))return;const t=S.tk.s,w=S.mo.w;if(!free&&K.fee(o.laps,o.pace)>w.c)return;busy=true;S.paused=true;
 const c=S.car,L=S.life||{},city=S.Q&&window.RWQV?RWQV.paint(S,c.id):null,own=RWMO.paint(S,o.car)||(o.car===c.id?city:null);
 RUN={o:Object.assign({},o,{free:free?1:0}),dl:t.dl,own,t,w,back:{mode:S.mode,walk:S.mode==="walk"?[S.walk.x,S.walk.z,S.walk.yaw]:null,at:[c.x,c.z,c.yaw],car:{dmg:clone(c.dmg),fuel:c.fuel,dirt:c.dirt},cy:S.cy,cam:S.camMode,wx:L.wx,sky:[L.rain,L.dusk,L.night,S.W.wet],nav:S.nav&&S.nav.id!=="track"?Object.assign({},S.nav):null}};
 cover(1,0);await paint();
 try{await fetchAll();}catch(e){console.warn("track files",e);RUN=null;busy=false;uncover();if(RW.S===S){RWUI.closeSheet(S);RWUI.note(S,T.fail);}return;}
 if(RW.S!==S){RUN=null;busy=false;uncover();return;}
 if(K.begin(t,w,RUN.o)==null){RUN=null;busy=false;uncover();return;}t.dl=1;S.tk.s=t;saveT(S);   // the fee and the "race is on" mark are on the device before anything is taken down
 cover(0,0.93);await paint();S.onSheetClose=null;RWUI.closeSheet(S);S.paused=true;RW.savePlace();pics([S.scene,...Object.values(S.dist||{}).map(d=>d.group),...glbs()],[window.RWR&&RWR.A,window.RWR&&RWR.A&&RWR.A.tex,window.RWP&&RWP.A,window.RWP&&RWP.A&&RWP.A.tex]);const old=[S.scene];S=null;RW.stop();app.innerHTML="";freeCity();say("track");await wait(60);await tidy(old.pop());race();}
/* the net code (Play together) only needs to know this much */
function say(at){O.at=at;O.log.push(at);if(O.log.length>60)O.log.shift();try{dispatchEvent(new CustomEvent("rwtrack",{detail:{at}}));}catch(e){}}

/* ---------- the borrowed profile: his controls and settings, none of his results. Everything the racing game would save goes to P.rw.tk of the city, or nowhere ---------- */
const KEEP=["gpCam","gpMute","gpFx","gpMusicOn","gpAuto"],HOST=["save","syncProgress","markTodayPlanDone","awardTrophy","renderCircuits","renderRace","renderHome","startRace2D","renderRace2D","gpFinish","gpVideo"];
function lend(){const real=typeof P!=="undefined"?P:null,q={v:1,id:"track",name:real&&real.name||"",xp:0,race:{},trophies:[]};for(const k in real||{})if(/^gp[A-Z]/.test(k)&&typeof real[k]!=="object")q[k]=real[k];
 const own=RW_VER.leave?real&&real.gpUp:RUN.t.up;q.gpUp=own&&typeof own==="object"?clone(own):{};RUN.up=!RW_VER.leave;RUN.pt=q.gpUp.paint||null;if(typeof RUN.own==="string"&&/^#[0-9a-f]{6}$/i.test(RUN.own))q.gpUp.paint=RUN.own;Object.assign(q,RUN.t.o,{gpMode:"race",gpModeV:2,gpCar:RUN.o.car,gpPace2:RUN.o.pace,gpLaps:RUN.o.laps,gpTrack:RUN.o.cid,gpLook:"real"});return[real,q];}
function store(){const R=RUN;if(!R)return;const q=R.q;if(q){for(const k of KEEP)if(q[k]!=null)R.t.o[k]=q[k];if(R.up){const u=clone(q.gpUp||{});if(R.own&&u.paint===R.own)u.paint=R.pt;R.t.up=u;}}
 const rw=Object.assign({v:1},R.real?R.real.rw:window._rwProf||{},{tk:R.t,m:R.w});if(R.real){R.real.rw=rw;const now=P;P=R.real;try{R.host.save();}catch(e){}finally{P=now;}}else window._rwProf=rw;}
function dress(){const R=RUN;[R.real,R.q]=lend();R.host={};for(const k of HOST)R.host[k]=window[k];P=R.q;document.body.classList.add("tk-race");const no=()=>{};
 Object.assign(window,{save:store,syncProgress:no,markTodayPlanDone:no,awardTrophy:no,renderCircuits:()=>pause(),renderRace:()=>pause(),renderHome:()=>pause(),startRace2D:()=>leave(T.broke,1),renderRace2D:()=>leave(T.broke,1),gpFinish:finish,gpVideo:()=>Promise.resolve()});
 R.key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();if(R.held)resume();else pause();}};R.vis=()=>{if(document.hidden)pause(1);else if(R.held&&GPA.ctx)setTimeout(()=>{if(RUN===R&&R.held&&GPA.ctx)GPA.ctx.suspend();},30);};addEventListener("keydown",R.key);document.addEventListener("visibilitychange",R.vis);addEventListener("pagehide",store);
 R.dog=setInterval(()=>{if(RUN!==R||busy)return;if(!R3&&!$("gpnLoad")&&!$("gp3")){strip();uncover();RUN=null;say("city");}},700);}   // something else took over the page: give everything back and step aside
function strip(){const R=RUN;if(!R||!R.host)return;clearInterval(R.dog);removeEventListener("keydown",R.key);document.removeEventListener("visibilitychange",R.vis);removeEventListener("pagehide",store);store();P=R.real;document.body.classList.remove("tk-race");Object.assign(window,R.host);R.host=null;R.q=null;}
async function race(){const R=RUN;busy=true;R.held=0;R.done=0;try{if(!R.host)dress();cover(2,0.96);window._gpIntroDone=true;await startRace3D(R.o.cid);}catch(e){console.error(e);}
 busy=false;if(RUN!==R)return;if(!R3){if(R.host)leave(T.fail,1);return;}const b=$("gp3Quit");if(b)b.setAttribute("aria-label",T.pause);cover(2,1);await wait(260);if(RUN===R&&!R.held){uncover();if(document.hidden)pause(1);}}

/* ---------- pause: the race stands still, also when the phone is put away ---------- */
function pause(away){const R=RUN;if(!R||!R3||R3.done||R.held||busy)return;R.held=performance.now();cancelAnimationFrame(R3.raf);R3.keys={};try{if(GPA.ctx)GPA.ctx.suspend();}catch(e){}store();
 card('<h2>'+(away?T.paused2:T.pause)+'</h2><button class="rw-btn ac" id="tkKeep">'+T.keep+'</button><button class="rw-btn" id="tkQuit">'+T.quit+'</button><p>'+(R.o.free?"":T.quitSub)+'</p>');$("tkKeep").onclick=resume;$("tkQuit").onclick=()=>{const f=K.quit(R.t);leave(f||!T.quitNote0?T.quitNote:T.quitNote0);};}
function resume(){const R=RUN;if(!R||!R.held||!R3)return;const n=performance.now(),d=n-R.held;R.held=0;uncover();if(R3.goAt)R3.goAt+=d;if(R3.cdF0)R3.cdF0+=d;R3.last=n;try{if(GPA.ctx)GPA.ctx.resume();}catch(e){}R3.raf=requestAnimationFrame(gpFrame);}
function card(h){if(ov)ov.remove();ov=document.createElement("div");ov.id="tkOv";ov.className="tk-card rw";ov.innerHTML='<div class="tk-box" role="dialog" aria-modal="true">'+h+'</div>';css();document.body.appendChild(ov);const b=ov.querySelector("button");if(b&&matchMedia("(pointer:fine)").matches)b.focus();}

/* ---------- over the line: called by the racing game itself, in place of its own result page ---------- */
function finish(){const R=RUN,G=R3;if(!R||!G||G.done)return;G.done=true;try{gpBank();}catch(e){}const place=G.place,time=G.time,w0=$("gp3");if(w0)w0.classList.add("done");GPA.play(place<=3?"fanfare":"lap");if(place===1&&typeof confetti==="function")confetti();
 const r=K.finish(R.t,{place,time,laps:R.o.laps,pace:R.o.pace,cid:R.o.cid,day:day(),free:R.o.free});if(r.pay)RWM.earn(R.w,r.pay);R.done=1;R.res={place,pay:r.pay,time};store();
 const rows=G.board.map((k,i)=>'<div class="'+(k.player?"me":"")+'"><i>'+gpOrd(i+1)+'</i><span>'+E(k.player?T.you||k.racer.n:k.racer.n)+'</span><small>'+E(k.racer.car.n)+'</small></div>').join("");
 setTimeout(()=>{if(RUN!==R||R3!==G)return;GPA.stopEngine();const f=R.o.free?0:K.fee(R.o.laps,R.o.pace),can=f<=R.w.c;
  card('<div class="tk-pl">'+gpOrd(place)+'</div><h2>'+E(cir(R.o.cid).name)+'</h2><div class="tk-pay'+(r.pay?"":" no")+'">'+(r.pay?sub(T.won,money(r.pay)):T.noPrize)+'</div><div class="tk-bd">'+rows+'</div><p>'+gpFmt(time)+(r.best&&!r.first?". "+sub(T.best,T.ord[place-1]):"")+'</p><div id="tkUp"></div><div class="tk-2"><button class="rw-btn ac" id="tkBack">'+T.back+'</button>'+(can?'<button class="rw-btn" id="tkAgain">'+T.again+(f?" ("+money(f)+")":"")+'</button>':"")+"</div>");
  $("tkBack").onclick=()=>leave(r.pay?sub(T.note,T.ord[place-1],cir(R.o.cid).name,money(r.pay)):sub(T.note0,T.ord[place-1],cir(R.o.cid).name),r.pay?2:0);
  const a=$("tkAgain");if(a)a.onclick=()=>{if(K.begin(R.t,R.w,R.o)==null)return;store();gpStop();if(ov)ov.remove();ov=null;race();};
  // the stand-alone city has no racing menu of its own, so the racing game's own "pick an upgrade" is offered here
  if(R.up)try{gpUpPicker(ov,m=>{const e=$("tkUp");if(e&&m)e.textContent=m;store();});}catch(e){}},1300);}

/* ================= and back to the same spot ================= */
function leave(text,mode){const R=RUN;if(!R||R.over)return;R.over=1;busy=true;R.held=0;R.say=[text,mode];if(ov)ov.remove();ov=null;cover(3,0.05);
 if(mode===1){const f=K.refund(R.t,R.w);if(f>0&&T.feeBack)R.say[0]=text+" "+sub(T.feeBack,money(f));}
 paint().then(async()=>{try{if(GPA.ctx&&!document.hidden)GPA.ctx.resume();}catch(e){}store();strip();const old=[R3&&R3.scene];{pics([old[0],...glbs()],[window._gpWorld,window._gpPics]);gpStop();app.innerHTML="";freeRace();}await wait(60);if(old[0])await tidy(old.pop());const iv=setInterval(()=>{if(ov&&window.RWR)cover(3,0.05+0.9*(RWR.A?1:RWR.progress||0));},120);if(window.RWR)RWR.progress=0;
  gpRealWorld();for(let i=0;i<600&&!RW.live&&$("rwLoad");i++)await wait(100);clearInterval(iv);busy=false;say("city");if(!RW.live){RUN=null;uncover();return;}for(let i=0;i<100&&RW.live&&RW.S.carLoading;i++)await wait(50);await wait(350);uncover();});}
wrapF(RW,"start",(g,a)=>{const r=g.apply(RW,a),S=RW.S;if(!S||!S.tk)return r;const R=RUN;if(R&&R.over){RUN=null;put(S,R);}else if(!R){const f=K.refund(S.tk.s,S.mo.w);if(f>=0){saveT(S);setTimeout(()=>{if(RW.S===S)RWUI.note(S,T.broke+(f&&T.feeBack?" "+sub(T.feeBack,money(f)):""));},900);}}return r;});
function put(S,R){const b=R.back,c=S.car,L=S.life;Object.assign(c,{x:b.at[0],z:b.at[1],yaw:b.at[2],v:0});c.fuel=b.car.fuel;c.dirt=b.car.dirt;if(b.car.dmg&&b.car.dmg.ver)c.dmg=b.car.dmg;S.cy=b.cy;S.camMode=b.cam;S.tk.in=1;
 if(L){L.wx=b.wx;[L.rain,L.dusk,L.night]=b.sky;S.W.wet=b.sky[3];}if(b.walk){S.mode="walk";S.walk=RWS.newWalker(b.walk[0],b.walk[1],b.walk[2]);S.blend=0;RWUI.modeChanged(S);GPA.stopEngine();}else{S.cam.position.set(c.x-Math.sin(c.yaw)*9,4,c.z-Math.cos(c.yaw)*9);}
 if(b.nav)setTimeout(()=>{if(RW.S===S&&!S.nav)RW.driveTo(b.nav);},300);setTimeout(()=>{if(RW.S===S&&R.say[0])RWUI.note(S,R.say[0],R.say[1]===2);},900);}
O.info=()=>({at:O.at,busy,live:RW.live,race:!!RUN&&!!RUN.host,held:!!(RUN&&RUN.held),done:!!(RUN&&RUN.done),res:RUN&&RUN.res||null,ov:ov?ov.className:"",tk:RW.S&&RW.S.tk?clone(RW.S.tk.s):RUN?clone(RUN.t):null,w:RW.S&&RW.S.mo.w?RW.S.mo.w.c:RUN?RUN.w.c:null});

let done=0;function css(){if(done)return;done=1;const s=document.createElement("style"),F="system-ui,-apple-system,Helvetica";s.textContent=`
#rwSheet.tk-sheet{max-height:92%}.tk-sheet .mo-hd h2{flex:1}#rw .tk-x{position:static;width:44px;height:44px;border-radius:12px;background:#262b36;border:0;flex:none}.tk-x svg{width:20px;height:20px}
.tk-row{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x pan-y;scrollbar-width:none;margin:4px -16px 10px;padding:2px 16px;scroll-snap-type:x proximity;scroll-padding:16px;flex:none}.tk-row::-webkit-scrollbar{display:none}
#rw .tk-t{flex:none;width:156px;padding:0 0 9px;border:2px solid transparent;border-radius:14px;background:#262b36;color:#fff;font:500 14px/1.25 ${F};text-align:left;overflow:hidden;scroll-snap-align:start}.tk-t img{display:block;width:100%;height:76px;object-fit:cover;background:#313846;pointer-events:none}.tk-t b{display:block;margin:8px 10px 1px;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tk-t small{display:block;margin:0 10px;font-size:14px;color:#b9bdc8;white-space:nowrap}
#rw .tk-c{width:138px}.tk-c img{height:60px}#rw .tk-t[aria-pressed=true]{border-color:#ff8c00;background:#33302b}#rw .tk-t[aria-pressed=true] small{color:#ffc37a}#rw .tk-t:focus-visible{outline:3px solid #fff;outline-offset:-3px}
.tk-sheet .mo-seg{margin:6px 0 10px}#rw .tk-sheet .mo-seg button{height:44px}#tkF{flex:none;padding-top:10px;border-top:1px solid rgba(255,255,255,.1)}#tkF .rw-btn{width:100%}#tkF .rw-btn+.rw-btn{margin-top:8px;height:46px;font-size:16px}#tkF .rw-btn:disabled{opacity:.45}
.tk-pr{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.tk-pr span{text-align:center}.tk-pr small{display:block;font-size:14px;color:#b9bdc8}.tk-pr b{font:600 18px/1.3 ${F};font-variant-numeric:tabular-nums}.tk-n{margin:4px 0 10px;text-align:center;font-size:15px;line-height:1.35;color:#d5d8e0}
/* the whole screen, on every size */.tk-race .fz-quit-row{display:none!important}.tk-race #gp3{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;border-radius:0!important;border:0!important;margin:0!important;z-index:50}
#tkOv{position:fixed;inset:0;z-index:99990;color:#fff;font:500 16px/1.4 ${F};transition:opacity .4s;--sb:env(safe-area-inset-bottom);--ac:#ff8c00;--ln:rgba(255,255,255,.14)}#tkOv.out{opacity:0;pointer-events:none}
.tk-load{background:#0b0e14}.tk-load img{position:absolute;left:0;bottom:0;width:100%;height:122%;object-fit:cover;object-position:50% 100%}.tk-load::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,14,20,0) 35%,rgba(11,14,20,.94) 86%)}
.tk-lt{position:absolute;z-index:1;left:calc(24px + env(safe-area-inset-left));right:calc(24px + env(safe-area-inset-right));bottom:calc(36px + env(safe-area-inset-bottom));max-width:460px}.tk-lt b{display:block;font-size:clamp(28px,7.5vw,42px);line-height:1.1;font-weight:600;letter-spacing:-.01em}.tk-lt p{margin:8px 0 14px;font-size:17px;color:#dfe4ec}.tk-lt i{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.22);overflow:hidden}.tk-lt u{display:block;height:100%;width:0;background:#ff8c00;transition:width .25s}.tk-lt small{display:block;min-height:20px;margin-top:10px;font-size:14px;color:#c3ccd9}
.tk-card{display:flex;align-items:center;justify-content:center;background:rgba(9,11,16,.62);padding:calc(12px + env(safe-area-inset-top)) 16px calc(12px + env(safe-area-inset-bottom));box-sizing:border-box}.tk-box{width:min(380px,100%);max-height:100%;overflow-y:auto;touch-action:pan-y;padding:20px;border-radius:22px;background:#171a22;border:1px solid var(--ln);box-sizing:border-box;animation:tkIn .28s cubic-bezier(.16,1,.3,1) both}@keyframes tkIn{from{opacity:0;transform:translateY(18px)}}
.tk-box h2{margin:0 0 14px;font-size:21px;font-weight:600;line-height:1.25}.tk-box p{margin:10px 0 0;font-size:15px;color:#b9bdc8;line-height:1.4}.tk-box .rw-btn{display:block;width:100%;height:54px;margin-top:10px;border-radius:12px;border:1px solid var(--ln);background:#262b36;color:#fff;font:600 17px/1 ${F};cursor:pointer}.tk-box .rw-btn.ac{background:#ff8c00;border-color:#ff8c00;color:#1a1206}.tk-box .rw-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}
.tk-pl{font-size:54px;line-height:1;font-weight:700;letter-spacing:-.02em}.tk-pl+h2{margin:4px 0 10px;font-size:17px;font-weight:500;color:#d5d8e0}.tk-pay{font:600 22px/1.2 ${F};color:#ffc37a;font-variant-numeric:tabular-nums}.tk-pay.no{color:#b9bdc8;font-weight:500;font-size:18px}
.tk-bd{margin:12px 0 0}.tk-bd div{display:flex;align-items:baseline;gap:10px;padding:5px 8px;border-radius:8px;font-size:15px}.tk-bd i{font-style:normal;width:32px;color:#b9bdc8;font-variant-numeric:tabular-nums}.tk-bd span{flex:1;font-weight:600}.tk-bd small{font-size:14px;color:#b9bdc8}.tk-bd .me{background:#33302b}.tk-bd .me i,.tk-bd .me small{color:#ffc37a}#tkUp:not(:empty){margin-top:10px;font-size:15px;color:#ffc37a}
@media (min-width:900px){#rwSheet.tk-sheet{max-height:none;width:440px}}
@media (max-height:500px){#rwSheet.tk-sheet{max-height:96%;padding-top:6px}.tk-sheet .grab{display:none}.tk-two{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}.tk-t img{height:62px}.tk-c img{height:54px}#tkF{display:grid;grid-template-columns:1fr auto;gap:2px 14px;align-items:center;padding-top:6px}#tkF .rw-btn{width:auto;min-width:210px;height:46px;grid-column:2}#tkF .tk-pr{grid-column:1;grid-row:1}#tkF .tk-n{grid-column:1;grid-row:2;margin:0}#tkF{grid-template-columns:1fr auto auto}#tkF .rw-btn{grid-row:1/3}#tkF .rw-btn+.rw-btn{margin:0;grid-column:3;grid-row:1/3}#tkF .rw-btn:has(+.rw-btn),#tkF .rw-btn+.rw-btn{min-width:150px;padding:0 14px}.tk-box{width:min(620px,100%);padding:14px 18px}.tk-pl{font-size:30px;line-height:1.1}.tk-2{display:flex;gap:10px}.tk-2 .rw-btn{flex:1;margin-top:8px}.tk-bd{display:grid;grid-template-columns:1fr 1fr}.tk-box .rw-btn{height:46px}}
@media (prefers-reduced-motion:reduce){.tk-box{animation:none}#tkOv{transition:none}}
`;document.head.appendChild(s);}
})();
