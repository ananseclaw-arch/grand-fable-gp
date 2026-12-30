/* rw_rooms.js - a door in every building, drawn (job 1230-0905). Rules: rw_rooms_sim.js. Rooms come from the walk-in engine (rw_home.js: enter, walk, sit,
   leave) with the four shells rooms/rm_*.bin; this file puts the sign on the street, the shop's own name, things and people in the room, the bag and the errands.
   Switch: rw_version.js on.rooms. Nothing here runs without it, and nothing in the save is read by an older build (P.rw.rm). */
(function(){"use strict";
if(!window.RWRM||!window.RWHR||!window.RWMO||!window.RWINR||!window.RWS||!window.RWM||!RW.on("rooms"))return;
const M=RWRM,H=RWHR,IC=H.IC,X=RWINR,KID=RW_VER.id==="kids",$=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};},lin=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return c;};
const PAY=RWMO.IC&&RWMO.IC.coin||IC.note;
const O=window.RWRMU={v:1,ms:{},door:null};
const save=O.save=S=>RW.save({rm:M.dump(S.rm),m:S.mo.w});
/* the doors are worked out while the city is built, after the walk-in plots have taken their ground */
const lots=W=>{M.doors(W.M,W,KID,window.RWIN);};wrapF(RWM,"on",(g,a)=>{const r=g.apply(RWM,a),L=RWS.LOTS||(RWS.LOTS=[]);if(!L.includes(lots))L.push(lots);return r;});   // RWM.on starts the list afresh, so join it there like rw_drift.js
wrapF(RWMO,"init",(g,a)=>{const S=a[0];g.apply(RWMO,a);S.rm=M.load(RWMO.read().rm);S.rmDoors=M.index([]);ready(S);});
/* the plots are laid when the life of the street starts, which can be after init: pick the list up at the first frame that has it */
function ready(S){if(!S.rmDoors.length&&S.W&&S.W.rooms&&S.W.rooms.length)S.rmDoors=S.W.rooms;if(S.rmDoors.length&&!S.rmMarks&&S.scene)marks(S);}
wrapF(RWMO,"frame",(g,a)=>{g.apply(RWMO,a);const S=a[0];if(S.rm&&!S.rmMarks)ready(S);});
/* ---------- the mark on the street: the same door and the same sign at every building you can enter, lit by themselves so night makes no difference ---------- */
function canvas(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
function unlit(map){const m=new THREE.MeshBasicMaterial({map,toneMapped:false});m.userData.lin=1;m.userData.rwp=1;return m;}
const doorTex=()=>canvas(128,224,(x,w,h)=>{x.fillStyle="#1f6a3e";x.fillRect(0,0,w,h);x.fillStyle="#f4efe4";x.fillRect(10,10,w-20,h-10);x.fillStyle="#2d7f4b";x.fillRect(18,18,w-36,h-18);
 x.fillStyle="#bfe8ff";x.fillRect(30,30,w-60,70);x.fillStyle="#1f6a3e";x.fillRect(w/2-3,30,6,70);x.fillRect(30,62,w-60,6);
 x.fillStyle="#ffd34d";x.beginPath();x.arc(w-34,h*0.58,6,0,7);x.fill();
 x.fillStyle="#f4efe4";x.beginPath();x.moveTo(w/2,h-78);x.lineTo(w/2+22,h-52);x.lineTo(w/2+8,h-52);x.lineTo(w/2+8,h-26);x.lineTo(w/2-8,h-26);x.lineTo(w/2-8,h-52);x.lineTo(w/2-22,h-52);x.closePath();x.fill();});
const signTex=()=>canvas(512,160,(x,w,h)=>{x.fillStyle="#13202a";x.fillRect(0,0,w,h);x.strokeStyle="#4fe08a";x.lineWidth=12;x.strokeRect(10,10,w-20,h-20);
 x.fillStyle="#f4efe4";x.fillRect(44,30,70,100);x.fillStyle="#13202a";x.fillRect(52,38,54,84);x.fillStyle="#ffd34d";x.beginPath();x.arc(96,84,5,0,7);x.fill();
 x.fillStyle="#4fe08a";x.font="900 92px system-ui,-apple-system,Helvetica,Arial";x.textAlign="center";x.textBaseline="middle";x.fillText("OPEN",322,84);});
function marks(S){if(S.rmMarks||!S.scene||!S.rmDoors.length)return;const T=THREE,L=S.rmDoors,n=L.length,D=new T.Object3D();
 const door=new T.InstancedMesh(new T.PlaneGeometry(1.3,2.3),unlit(doorTex()),n),sign=new T.InstancedMesh(new T.PlaneGeometry(1.7,0.53),unlit(signTex()),n);
 L.forEach((d,i)=>{const yaw=Math.atan2(d.n[0],d.n[1]),y0=RWS.heightAt(S.W,d.x,d.z);D.rotation.set(0,yaw,0);D.position.set(d.x+d.n[0]*0.07,y0+1.16,d.z+d.n[1]*0.07);D.updateMatrix();door.setMatrixAt(i,D.matrix);
  D.position.set(d.x+d.n[0]*0.1,y0+2.75,d.z+d.n[1]*0.1);D.updateMatrix();sign.setMatrixAt(i,D.matrix);});
 door.instanceMatrix.needsUpdate=sign.instanceMatrix.needsUpdate=true;door.frustumCulled=sign.frustumCulled=false;door.matrixAutoUpdate=sign.matrixAutoUpdate=false;S.scene.add(door,sign);S.rmMarks=[door,sign];}
/* ---------- the way in ---------- */
RWMO.acts.unshift((S,me)=>{if(!S.rm||S.area||S.mode!=="walk"||S.fall)return null;const d=M.near(S.rmDoors,me.x,me.z);return d?{k:"rm:"+d.id,t:"Go in: "+d.name,i:IC.door,f:()=>O.go(S,d)}:null;});
/* paints: every kind of room has its own four looks on the shared shell. Keys are the paint names baked into the shells */
const BASE2={ceil:"#efeae0",trim:"#4a3728",door:"#5a3f2a",brass:"#c9a35a",sky:"#dff1ff",glow:"#ffe9c4",black:"#1b1d22",steel:"#b9bec6",pot:"#c9c2b5",leaf:"#48692f",linen:"#efe9dc",wood:"#8a623f",stone:"#d9d3c6",corn:"#f3d576",rubber:"#2d3238"};
const FAM={grocery:{wall:["#f3e9d2","#e4efdc","#f7e3c6","#eef0f4"],floor:"#d7d0bf",panel:"#2f6a4f",cush:"#e8702a",accent:"#e8702a"},clothes:{wall:["#f6eef2","#ece7f6","#fbefe3","#e9eef1"],floor:"#b9a58c",panel:"#4a3b63",cush:"#c25c7a",accent:"#c25c7a"},
 sneakers:{wall:["#eef2f6","#f6f0e6","#e9f3ef","#f3eaea"],floor:"#8f949b",panel:"#17202b",cush:"#e8481f",accent:"#e8481f"},barber:{wall:["#f3f1ea","#e8eef5","#f7ece6","#eaf3ee"],floor:"#cfd3d6",panel:"#1f3146",cush:"#b12f36",accent:"#b12f36"},
 music:{wall:["#f1e8dc","#e5e9f3","#f6e8ea","#e9f2ea"],floor:"#8a623f",panel:"#3a2a4f",cush:"#d79a2b",accent:"#d79a2b"},diner:{wall:["#f8ebd4","#eaf0ea","#f9e6e0","#eef0f6"],floor:"#c9c0b0",panel:"#a83a2b",cush:"#2f6a8f",accent:"#a83a2b"},
 lobby:{wall:["#eceff3","#f2efe8","#e9f0ef","#f3ecec"],floor:"#cfd0cc",panel:"#2a3340",cush:"#4a6b8a",accent:"#4a6b8a"},hotel:{wall:["#f3ece0","#ece9f2","#f6ede9","#e9efe9"],floor:"#8e3a3a",panel:"#4b2e2a",cush:"#7a2a33",accent:"#c9a35a"},
 library:{wall:["#f1ecdf","#e8eee6","#f3e9e2","#e9ecf3"],floor:"#9a6f49",panel:"#3d5a3f",cush:"#3d5a3f",accent:"#3d5a3f"},clinic:{wall:["#eef6f8","#f3f6ee","#f8f1ee","#eef0f8"],floor:"#dfe4e6",panel:"#2f8f9a",cush:"#2f8f9a",accent:"#2f8f9a"},
 flat:{wall:["#f5ecd9","#e6ede6","#f5e4e0","#e8ecf3"],floor:"#a98458",panel:"#8a623f",cush:"#e2a53a",sofa:"#3f7f86",accent:"#e8702a"},gym:{wall:["#eef0f4","#f3f0ea","#e9f3f0","#f4ebeb"],floor:"#2d3238",panel:"#1b1d22",cush:"#1f6fb2",accent:"#ff8c00"}};
O.PAINTS={};O.paintsOf=type=>O.PAINTS[type]||(O.PAINTS[type]=[0,1,2,3].map(k=>{const f=FAM[type]||FAM.grocery;return Object.assign({},BASE2,f,{wall:f.wall[k],floor:Array.isArray(f.floor)?f.floor[k]:f.floor,rubber:type==="gym"?"#2d3238":BASE2.rubber});}));
O.go=async function(S,d){const why=window.RWINU&&RWINU.why(S,d);if(why){RWUI.toast(S,why);return false;}if(H.busy||S.area||S.mode!=="walk")return false;
 const t=M.TYPES[d.type],shell=t.shell;H.defs[shell]={id:shell,name:d.name,sub:t.sub,paints:O.paintsOf(d.type),look:()=>d.v&3};O.door=d;S.rmDoor=d;const t0=performance.now();
 const ok=await H.enter(S,shell);if(ok)O.ms[d.type]=Math.round(performance.now()-t0);else{O.door=null;S.rmDoor=null;}return ok;};
/* ---------- inside: the shop's name, its things, its people ---------- */
const KCOL={buy:"#e8702a",take:"#3fd07a",look:"#9aa3ad",use:"#4fa8ff"};
function label(A,text,x,y,z,ry){const t=canvas(512,96,(c,w,h)=>{c.font="700 46px system-ui,-apple-system,Helvetica,Arial";c.textAlign="center";c.textBaseline="middle";const tw=Math.min(w-8,c.measureText(text).width+44);c.fillStyle="rgba(13,17,23,.78)";c.fillRect((w-tw)/2,8,tw,h-16);c.fillStyle="#fff4d6";c.fillText(text,w/2,h/2+2,w-60);});
 const m=X.flat(t,1.2,0.225,{alpha:1});X.place(A,m,x,y,z,ry);A.rm.own.push(m);return m;}
function thing(A,it,k){const sp=A.spots.things,p=sp[k%sp.length],hw=A.half[0],ry=p[0]<-hw+0.7?Math.PI/2:p[0]>hw-0.7?-Math.PI/2:0,nx=Math.sin(ry),nz=Math.cos(ry);
 const g=new THREE.BoxGeometry(0.34,0.3,0.26),m=X.mat(A,KCOL[it.kind]||"#999",{roughness:0.5});const b=new THREE.Mesh(g,m);X.place(A,b,p[0]+nx*0.1,p[2]+0.15,p[1]+nz*0.1,ry);A.rm.own.push(b);
 label(A,it.name+(it.kind==="buy"?"  "+RWMO.money(it.price):""),p[0]+nx*0.3,p[2]+0.55,p[1]+nz*0.3,ry);return{it,k,x:p[0]+nx*0.3,z:p[1]+nz*0.3};}
const DEC={
 async enter(A){const S=A.S,d=S.rmDoor;if(!d){throw new Error("no door");}const t=M.TYPES[d.type];A.rm={d,t,own:[],things:[],people:M.people(d),err:M.errandOf(S.rmDoors,d),talk:null};
  X.sign(A,d.name,A.spots.sign,4.2);let k=d.v>>4;t.items.forEach((it,i)=>{if(it.kind!=="sit")A.rm.things.push(Object.assign(thing(A,it,k++),{i}));});
  M.visit(S.rm);save(S);},
 tick(A){const sp=A.spots,P=A.rm.people;P.forEach((p,i)=>{const q=p.staff?sp.staff[Math.min(i,sp.staff.length-1)]:sp.folk[(i-1+sp.folk.length)%sp.folk.length];if(q)X.fig(A,"rm"+i,p.look,q[0],q[1],q[2],{look:X.LOOKS[p.look%X.LOOKS.length]});});},
 acts(A){const S=A.S,L=[],R=A.rm,d=R.d,s=S.rm;if(A.sit){L.push(X.standAct(A));}
  else{let b=null,bd=1.5;for(const th of R.things){const e=Math.hypot(A.walk.x-A.ox-th.x,A.walk.z-A.oz-th.z);if(e<bd){bd=e;b=th;}}
   if(b){const it=b.it,w=S.mo.w;if(it.kind==="look")L.push({k:"look",t:"Look: "+it.name,i:IC.look||IC.note,f:()=>H.say(S,it.line)});
    else if(it.kind==="use")L.push({k:"use",t:"Use: "+it.name,i:IC.play,f:()=>{H.say(S,it.line);X.tone(520,0.08,"sine",0.05);}});
    else if(it.kind==="take")L.push(M.has(s,d,b.i)?{k:"took",t:"Taken: "+it.name,i:IC.note,f:()=>H.say(S,"Already in your bag.")}:{k:"take",t:"Take: "+it.name,i:RWMO.IC&&RWMO.IC.bag||IC.note,hot:1,f:()=>{const r=M.take(s,d,b.i);H.say(S,r==="ok"?it.line+" In the bag.":r==="full"?"Your bag is full.":"Nothing more to take.");save(S);}});
    else if(it.kind==="buy")L.push({k:"buy",t:"Buy: "+it.name+" "+RWMO.money(it.price),i:PAY,hot:1,f:()=>{const r=M.buy(s,w,d,b.i);H.say(S,r==="ok"?it.line+" In the bag.":r==="short"?"Not enough money.":r==="full"?"Your bag is full.":"Not for sale.");save(S);}});}
   const si=X.seatAt(A,A.spots.seats);if(si>=0){const q=A.spots.seats[si],sit=R.t.items.find(i=>i.kind==="sit");L.push({k:"sit",t:sit?"Sit: "+sit.name:"Sit",i:IC.sit,f:()=>{H.sit(A,q[0],q[1],q[2],q[3]);if(sit)H.say(S,sit.line);}});}
   const sp=A.spots;R.people.forEach((p,i)=>{const q=p.staff?sp.staff[Math.min(i,sp.staff.length-1)]:sp.folk[(i-1+sp.folk.length)%sp.folk.length];if(q&&X.near(A,q[0],q[1],1.7)&&L.length<4)L.push({k:"talk"+i,t:"Talk to "+p.name,i:IC.note,hot:!!(s.err&&s.err.to===d.id)||!!(R.err&&R.err.who===p.i&&!s.err),f:()=>talk(A,p)});});}
  L.push({k:"bag",t:"Bag"+(s.bag.length?" ("+s.bag.reduce((a,b)=>a+b.n,0)+")":""),i:RWMO.IC&&RWMO.IC.bag||IC.note,f:()=>bag(A)});
  const g=window.RWINU&&RWINU.guardAct&&RWINU.guardAct(A);if(g)L.push(g);return L;},
 leave(A){const R=A.rm;if(R)for(const m of R.own){if(m.geometry)m.geometry.dispose();if(m.material){if(m.material.map)m.material.map.dispose();m.material.dispose();}}A.S.rmDoor=null;O.door=null;}};
for(const sh of M.SHELLS)H.DECOR[sh.id]=DEC;
/* a chat: the line, two or three answers, and sometimes an errand or its end */
function talk(A,p){const S=A.S,s=S.rm,d=A.rm.d,again=M.meet(s,d,p.i);let said=null,reply="";
 const offer=A.rm.err&&A.rm.err.who===p.i&&!s.err?A.rm.err:null,done=s.err&&s.err.to===d.id?s.err:null,toName=offer&&M.byId(S.rmDoors,offer.to);
 X.sheet(A,p.name+" · "+p.job,()=>{let h='<p class="sub">'+E(again&&!said?"Back again? Good to see you. "+p.line:said?"":p.line)+'</p>';
  if(said){h+='<p><b>You:</b> '+E(said)+'</p><p><b>'+E(p.name)+':</b> '+E(reply)+'</p>';}
  else{h+='<div class="in-row">'+p.ans.map((a,i)=>'<button data-a="'+i+'">'+E(a[0])+'</button>').join("")+'</div>';
   if(done)h+='<div class="in-row"><button data-done class="on">Here is '+E(done.item)+'</button></div>';
   else if(offer&&toName)h+='<p class="sub">"Could you take '+E(offer.item)+' to '+E(toName.name)+'? '+E(RWMO.money(offer.pay))+' for your trouble."</p><div class="in-row"><button data-yes class="on">Yes, I\'ll take it</button></div>';}
  return h;},(sh,draw)=>{sh.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const a=p.ans[+b.dataset.a];said=a[0];reply=a[1];save(S);draw();});
  const y=sh.querySelector("[data-yes]");if(y)y.onclick=()=>{M.startErrand(s,offer);save(S);said="Yes, I'll take it";reply="Thank you! It's "+toName.name+", not far from here. Look for it on the map.";draw();};
  const dn=sh.querySelector("[data-done]");if(dn)dn.onclick=()=>{const pay=M.finishErrand(s,S.mo.w,d);save(S);said="Here is "+done.item;reply=pay?"Oh, wonderful! Here, "+RWMO.money(pay)+" for your trouble.":"Hm?";RWUI.toast(S,"+"+RWMO.money(pay));draw();};});save(S);}
function bag(A){const S=A.S,s=S.rm;X.sheet(A,"Your bag",()=>{if(!s.bag.length)return'<p class="sub">Empty. Things you take or buy in a shop go in here.</p>'+(s.err?err():"");
 return(s.err?err():"")+'<div class="in-list">'+s.bag.map(b=>{const it=M.itemAny(b.id);return'<p><b>'+E(it?it.name:b.id)+'</b>'+(b.n>1?" ×"+b.n:"")+(it?' <small class="sub">'+E(it.line)+'</small>':"")+'</p>';}).join("")+'</div>';},()=>{});
 function err(){const to=M.byId(S.rmDoors,s.err.to);return'<p class="sub"><b>Errand:</b> take '+E(s.err.item)+' to '+E(to?to.name:"a shop")+' for '+E(RWMO.money(s.err.pay))+'.</p>';}}
/* ---------- the map and the GPS: the nearest open doors, not all 1500 ---------- */
const placeOf=d=>{const sp=M.spot(d,2.0);return{id:"rm:"+d.id,name:d.name,kind:"place",x:sp[0],z:sp[1],line:M.TYPES[d.type].name+" · you can go in"};};
wrapF(RWMO,"list",(g,a)=>{const L=g.apply(RWMO,a),S=a[0];if(!S.rm||!L||L.rmDone)return L;L.rmDone=1;const me=RWMO.me(S),near=M.around(S.rmDoors,me.x,me.z,160).sort((p,q)=>Math.hypot(p.x-me.x,p.z-me.z)-Math.hypot(q.x-me.x,q.z-me.z)).slice(0,5);
 for(const d of near)L.push(placeOf(d));
 if(S.rm.err){const d=M.byId(S.rmDoors,S.rm.err.to);if(d){const sp=M.spot(d,2.0);L.push({id:"rm:"+d.id+":err",name:d.name,kind:"place",x:sp[0],z:sp[1],line:"Errand: "+S.rm.err.item});}}return L;});
wrapF(RWMO,"mapOpen",(g,a)=>{g.apply(RWMO,a);const S=a[0],P2=a[1];if(!S.rm||!S.rmDoors.length)return;const cv=$("rwMapC");if(!cv)return;const x=cv.getContext("2d"),me=RWMO.me(S);
 const near=M.around(S.rmDoors,me.x,me.z,160).sort((p,q)=>Math.hypot(p.x-me.x,p.z-me.z)-Math.hypot(q.x-me.x,q.z-me.z)).slice(0,12);x.fillStyle="#4fe08a";x.strokeStyle="#0d1a12";x.lineWidth=1;for(const d of near){const q=P2(d.x,d.z);x.beginPath();x.arc(q[0],q[1],3.2,0,7);x.fill();x.stroke();}
 const pl=$("rwPlaces");if(pl)for(const d of near.slice(0,3)){const p=placeOf(d);const b=document.createElement("button");b.className="rm";b.textContent=d.name;b.onclick=()=>RWMO.card(S,p);pl.appendChild(b);}
 if(S.rm.err){const d=M.byId(S.rmDoors,S.rm.err.to);if(d){const q=P2(d.x,d.z);x.strokeStyle="#ffd34d";x.lineWidth=2;x.beginPath();x.arc(q[0],q[1],6,0,7);x.stroke();}}});
})();
