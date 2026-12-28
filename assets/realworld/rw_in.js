/* rw_in.js - stage 4 (job 1227-0716): walk-in buildings, the street side. The new shopfronts and the stadium tunnel mouth, the "Go in" button at a real
   door, the short fade, coming out on the same spot, and while you are inside: the street is taken out of the phone's graphics memory and the clock is
   carried on when you come out. Rules: rw_in_sim.js. What happens in each room: rw_in_rooms.js. Rooms are drawn by rw_home.js (RWHR.defs). Switch: RW_VER.on.walkin. */
(function(){"use strict";
if(!window.RWIN||!window.RWHR||!window.RWMO||!RW.on("walkin"))return;
const M=RWIN,H=RWHR,IC=H.IC,KID=RW_VER.id==="kids",$=id=>document.getElementById(id);
const wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};};
const O=window.RWINU={v:1,can:[],ms:{},mem:null};
const NAME=O.NAME={bank:"Fable City Bank",cafe1:"Sunny Cup Café",cafe2:"Corner Bean Café",motors:"Westside Motors",motorsA:"Westside Motors",flats:"Maple Court Flats",hall:"Starlight Arcade",tunnel:"Stadium Tunnel"};
const SUB={in_bank:"Save for something big",in_motors:"Sit in one before you buy",in_tunnel:"Walk out to the crowd",in_cafe:"Sit down with something warm",in_flats:"A flat of your own",in_hall:"Games, dancing and juice"};
/* paint pots: anything not named keeps the base colour of rw_home.js */
const PAINT=O.PAINT={
 in_bank:[{wall:"#e7ddc8",ceil:"#f3eee2",stone:"#cfc5b2",floor:"#d8d2c4",trim:"#2f4a3d",panel:"#4b6757",wood:"#5d4030",accent:"#2f6a4f",brass:"#d0a94f",linen:"#f1ece0",cush:"#2f6a4f",velvet:"#7a2a33",rug:"#31584a",screen:"#10251d",glow:"#ffe9c4",door:"#3d2c20"}],
 in_motors:[{wall:"#dfe2e6",ceil:"#545b68",floor:"#b9bcc0",trim:"#14171d",panel:"#24272e",accent:"#d97a1e",stone:"#d6d8da",wood:"#6b4a30",turn:"#3a3d44",ring:"#ffc56b",strip:"#fff2da",glow:"#fff0d8",screen:"#0f1620",sofa:"#2f3238",cush:"#d97a1e",steel:"#c9ced4",glow2:"#8fd8ff",stripe:"#d97a1e",door:"#14171d"}],
 in_tunnel:[{wall:"#565b63",ceil:"#2a2d33",stone:"#8b8f96",floor:"#4c5058",trim:"#1f6fb2",panel:"#1f6fb2",accent:"#f2a71b",strip:"#eaf4ff",line:"#f4f4ef",grass:"#3f7d34",mat:"#c96f2b",board:"#e9e9e4",ring:"#e2541c",seat:"#2b5c8a",blanket:"#b03a2e",corn:"#f0c23a",stage:"#3a3f49",sky:"#20386b",glow:"#fff6da",glow2:"#ffe9a8",white:"#f4f2ec",door:"#1f2d3d"}],
 in_cafe:[{wall:"#efe0c4",ceil:"#f6eee0",floor:"#a97c50",trim:"#6e3f26",panel:"#2f6a63",accent:"#e07a3f",wood:"#8a5b38",cush:"#2f6a63",linen:"#f4ecdc",stone:"#d9cfbd",screen:"#1e2a26",glow:"#ffd9a0",rug:"#b9593a",door:"#6e3f26"},
  {wall:"#2e3a46",ceil:"#dfe3e6",floor:"#8d6a4c",trim:"#c9964f",panel:"#c9964f",accent:"#c9502f",wood:"#5b3d29",cush:"#c9964f",linen:"#e9e4da",stone:"#c4bdb0",screen:"#121619",glow:"#ffd08a",rug:"#3f5a6b",door:"#1c252e"}],
 in_flats:[{wall:"#e8e0d1",ceil:"#f4f0e8",floor:"#a87c52",trim:"#6b5138",panel:"#d5c8b0",sofa:"#5c7f86",cush:"#d9a13d",blanket:"#35607f",linen:"#f1ece2",rug:"#c2a47c",accent:"#c2603a",wood:"#8a623f",stone:"#c9c2b5",door:"#5e4129",screen:"#101722",velvet:"#35607f"},
  {wall:"#cfd9cf",ceil:"#f2f3ee",floor:"#c3a57f",trim:"#f1eee7",panel:"#aebfae",sofa:"#d07a52",cush:"#2f5d50",blanket:"#d07a52",linen:"#f4f1ea",rug:"#e4dccb",accent:"#2f5d50",wood:"#a98456",stone:"#d8d4ca",door:"#2f5d50",screen:"#101722",velvet:"#2f5d50"},
  {wall:"#2b2f3a",ceil:"#3a3f4c",floor:"#6b4d36",trim:"#c9a557",panel:"#3a4050",sofa:"#8a6a3c",cush:"#c9a557",blanket:"#6f2f3d",linen:"#ded8ca",rug:"#4a2f38",accent:"#c9a557",wood:"#4a3222",stone:"#8f887b",door:"#1d2029",screen:"#0b0f17",velvet:"#6f2f3d",glow:"#ffcf94"}],
 in_hall:[{wall:"#1c1d3a",ceil:"#0d0e1f",floor:"#2a2c48",trim:"#3fd6e8",panel:"#2b2d55",accent:"#ff6fae",wood:"#4a3b6b",juicewood:"#b4713f",tile1:"#ff5d8f",tile2:"#3fd6e8",tile3:"#ffd24a",cab:"#5a3fb0",stage:"#34305e",strip:"#c07bff",glow:"#e6d8ff",glow2:"#5ff0ff",screen:"#0a1230",rug:"#33295c",cush:"#ffb13d",sofa:"#5a3fb0",door:"#2a2550",steel:"#c4c8d4"}]};
const LOOKN=["Sunny","Garden","Night owl"];O.LOOKN=LOOKN;
const def=id=>H.defs[id]||(H.defs[id]={id,name:"",sub:SUB[id],paints:PAINT[id],look:S=>id==="in_flats"?(S.rin.look.in_flats||0):O.door&&O.door.look||0});
for(const r of M.ROOMS)def(r.id);
const save=O.save=S=>RW.save({in:S.rin,m:S.mo.w});
wrapF(RWMO,"init",(g,a)=>{const S=a[0];g.apply(RWMO,a);S.rin=M.load(RWMO.read().in);S.rinFront={};});
RWS.LOTS=RWS.LOTS||[];RWS.LOTS.push(M.plots(KID));

/* ---------- the shopfronts: built when you come near, thrown away when you go far ---------- */
const lin=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return c;};
const FRONT={bank:{wall:"#d9cfb9",trim:"#2f4a3d",awn:null,sign:"#1f3b2f",word:"#f0d38a",door:"#3d2c20",glass:["#cfe6d8","#31584a"]},
 cafe1:{wall:"#c96f4a",trim:"#f3e6cc",awn:["#2f6a63","#f3e6cc"],sign:"#f3e6cc",word:"#6e3f26",door:"#6e3f26",glass:["#ffe2ad","#8a5b38"]},
 cafe2:{wall:"#35455a",trim:"#e3c07c",awn:["#c9502f","#f1e7d4"],sign:"#1c252e",word:"#ffd58a",door:"#1c252e",glass:["#ffd490","#5b3d29"]},
 motors:{wall:"#e3e6ea",trim:"#14171d",awn:null,sign:"#14171d",word:"#ffa02e",door:"#14171d",glass:["#e8f4ff","#4a5563"]},
 flats:{wall:"#a86650",trim:"#efe7d8",awn:["#44566b","#44566b"],sign:"#efe7d8",word:"#4a2f26",door:"#2f5d50",glass:["#ffe7bd","#6b5138"]},
 hall:{wall:"#2b2657",trim:"#3fd6e8",awn:["#ff6fae","#ffd24a"],sign:"#140f33",word:"#7ff3ff",door:"#1b1640",glass:["#8a6bff","#140f33"]}};
function canvas(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
function front(S,d){const T=THREE,C=FRONT[d.id]||FRONT.bank,g=new T.Group(),mats={},parts=new Map(),lit=[];g.name="front:"+d.id;
 const mark=m=>{m.userData.lin=1;m.userData.rwp=1;return m;},mat=c=>mats[c]||(mats[c]=mark(new T.MeshLambertMaterial({color:lin(c),emissive:lin(c).multiplyScalar(0.12)})));
 const add=(geo,m)=>{const q=geo.index?geo.toNonIndexed():geo;if(q!==geo)geo.dispose();(parts.get(m)||parts.set(m,[]).get(m)).push(q);};
 const box=(x,y,z,w,h,dp,c,rx)=>{const q=new T.BoxGeometry(w,h,dp);if(rx)q.rotateX(rx);q.translate(x,y,z);add(q,typeof c==="string"?mat(c):c);};
 const pane=(x,y,z,w,h,m)=>{const q=new T.PlaneGeometry(w,h);q.rotateY(Math.PI);q.translate(x,y,z);add(q,m);};
 const night=(map,day,dark)=>{const m=mark(new T.MeshBasicMaterial({map}));m.toneMapped=false;lit.push([m,day,dark]);return m;};
 const tunnel=d.id==="tunnel";
 if(tunnel){/* a concrete mouth in the side of the stadium */
  for(const s of[-1,1]){box(s*2.9,2.1,1.7,1.6,4.2,4,"#a7abb1");box(s*2.06,1.9,0.02,0.14,3.8,0.12,"#1f6fb2");box(s*3.6,0.45,-0.45,0.5,0.9,0.5,"#f2a71b");}
  for(const s of[-1,1])box(s*4.9,3.2,1.7,2.6,6.4,0.8,"#c2beb5");box(0,13.6,1.9,12.4,16.8,0.7,"#c2beb5");box(0,5.75,1.45,12.4,0.5,0.3,"#1f6fb2");   /* closes the gap in the stadium wall round the mouth */
  box(0,4.55,1.7,7.4,1.3,4,"#8f949b");box(0,5.35,1.7,7.8,0.3,4.3,"#1f6fb2");box(0,0.02,0.9,4.2,0.04,3.4,"#40444c");for(const s of[-1,1])box(s*1.4,0.05,0.6,0.1,0.02,2.6,"#f4f4ef");
  pane(0,1.95,3.3,4.2,3.9,night(canvas(256,240,(x,w,h)=>{const gr=x.createRadialGradient(w/2,h*0.62,8,w/2,h*0.62,w*0.72);gr.addColorStop(0,"#fff4cf");gr.addColorStop(0.16,"#7fae62");gr.addColorStop(0.34,"#2b3038");gr.addColorStop(1,"#0c0e12");x.fillStyle=gr;x.fillRect(0,0,w,h);}),1,1));
 }else{
  const W=M.BW,Hh=M.BH,D=M.BD;box(0,Hh/2,D/2+0.2,W,Hh,D-0.4,C.wall);
  box(0,Hh+0.14,D/2,W+0.4,0.28,D+0.4,C.trim);box(0,Hh+0.5,D/2,W-0.4,0.45,D-0.4,C.wall);
  for(const s of[-1,1]){box(s*(W/2-0.3),Hh/2,0.1,0.6,Hh,0.2,C.trim);box(s*(W/2-1.5),0.3,0.1,1.9,0.6,0.2,C.trim);}
  box(0,3.12,0.1,W-0.6,0.2,0.24,C.trim);
  const glass=night(canvas(256,192,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,C.glass[0]);gr.addColorStop(1,C.glass[1]);x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle="rgba(30,24,20,.45)";for(let i=0;i<4;i++){const u=18+i*62;x.fillRect(u,h-52,40,8);x.fillRect(u+17,h-44,6,44);}x.fillStyle="#fff8e4";for(let i=0;i<3;i++){x.beginPath();x.arc(48+i*80,28,9,0,7);x.fill();x.fillRect(47+i*80,0,2,26);}x.fillStyle="rgba(255,255,255,.2)";x.beginPath();x.moveTo(w*0.55,0);x.lineTo(w*0.72,0);x.lineTo(w*0.3,h);x.lineTo(w*0.13,h);x.fill();}),0.72,1.05);
  for(const s of[-1,1]){const x=s*3.1;pane(x,1.75,0.18,3.0,2.3,glass);box(x,0.55,0.1,3.2,0.14,0.26,C.trim);box(x,2.95,0.1,3.2,0.14,0.2,C.trim);for(const e of[-1.55,0,1.55])box(x+e,1.75,0.12,0.09,2.4,0.12,C.trim);}
  box(0,1.45,0.14,2.1,2.9,0.14,C.trim);for(const s of[-1,1]){box(s*0.47,1.35,0.06,0.88,2.66,0.08,C.door);pane(s*0.47,1.65,0.014,0.6,1.7,glass);box(s*0.12,1.2,-0.02,0.05,0.5,0.05,"#d0a94f");}
  box(0,0.04,-0.55,2.4,0.08,1.1,"#6f6a62");
  if(d.id==="bank"){for(const x of[-4.6,-1.45,1.45,4.6]){box(x,1.7,-0.12,0.34,3.2,0.34,"#efe8d8");box(x,3.36,-0.12,0.52,0.14,0.52,"#efe8d8");}box(0,3.52,-0.1,10,0.24,0.6,"#efe8d8");}
  if(C.awn)for(let i=0;i<14;i++)box(-4.55+i*0.7,2.98,-0.42,0.7,0.07,1.1,C.awn[i%2],-0.28);
  for(const x of[-3.6,-1.2,1.2,3.6]){pane(x,4.85,0.19,1.1,0.7,glass);box(x,4.45,0.1,1.3,0.1,0.2,C.trim);}
 }
 /* the name board */
 const sw=tunnel?5.2:6.6,sh=0.82,sy=tunnel?4.55:3.85,sign=night(canvas(1024,128,(x,w,h)=>{x.fillStyle=tunnel?"#12304d":C.sign;x.fillRect(0,0,w,h);x.strokeStyle=tunnel?"#f2a71b":C.word;x.lineWidth=6;x.strokeRect(9,9,w-18,h-18);x.fillStyle=tunnel?"#fff":C.word;x.textAlign="center";x.textBaseline="middle";let px=74;const t=NAME[d.id].toUpperCase();do{x.font="800 "+px+"px system-ui,-apple-system,Helvetica";px-=3;}while(x.measureText(t).width>w-80&&px>30);x.fillText(t,w/2,h/2+3);}),0.92,1.15);
 pane(0,sy,tunnel?-0.34:-0.06,sw,sh,sign);
 /* one mesh for each paint, so a shopfront is a handful of draw calls */
 for(const[m,list]of parts){let n=0;for(const q of list)n+=q.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;for(const q of list){P.set(q.attributes.position.array,o*3);N.set(q.attributes.normal.array,o*3);U.set(q.attributes.uv.array,o*2);o+=q.attributes.position.count;q.dispose();}
  const b=new T.BufferGeometry();b.setAttribute("position",new T.BufferAttribute(P,3));b.setAttribute("normal",new T.BufferAttribute(N,3));b.setAttribute("uv",new T.BufferAttribute(U,2));const q=new T.Mesh(b,m);q.castShadow=false;q.receiveShadow=false;g.add(q);}
 const y=RWS.heightAt(S.W,d.x-d.n[0],d.z-d.n[1])+(S.X?S.X.lift(S,d.x-d.n[0],d.z-d.n[1]):0);g.position.set(d.x,y,d.z);g.rotation.y=Math.atan2(d.n[0],d.n[1]);S.scene.add(g);g.userData.lit=lit;g.userData.night=-1;return g;}
function unbuild(S,id){const g=S.rinFront[id];if(!g)return;S.scene.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){o.material.map&&o.material.map.dispose();o.material.dispose();}});delete S.rinFront[id];}
function fronts(S){const me=RWMO.me(S),n=H.night(S);for(const d of M.doors(KID)){if(!d.build)continue;const k=Math.hypot(me.x-d.x,me.z-d.z),g=S.rinFront[d.id];if(!g){if(k<230){S.rinFront[d.id]=front(S,d);break;/* one a frame */}}else if(k>290)unbuild(S,d.id);}
 for(const id in S.rinFront){const g=S.rinFront[id];if(Math.abs(g.userData.night-n)>0.02){g.userData.night=n;for(const[m,day,dark]of g.userData.lit){const v=day+(dark-day)*n;m.color.setRGB(v,v,v);}}}}
wrapF(RWMO,"stop",(g,a)=>{const S=a[0];if(S.rinFront)for(const id in S.rinFront)unbuild(S,id);return g.apply(RWMO,a);});

/* ---------- the door ---------- */
const nearest=(S,w)=>{let b=null,bd=2.2;for(const d of M.doors(KID)){const k=M.near(d,w.x,w.z);if(k<bd){bd=k;b=d;}}return b;};
/* why you cannot go in right now (other files add reasons) */
O.why=(S,d)=>{for(const f of O.can){const t=f(S,d);if(t)return t;}return null;};
O.go=async function(S,d){const t=O.why(S,d);if(t){RWUI.toast(S,t);return false;}if(H.busy||S.area||S.mode!=="walk")return false;const R=def(d.room);R.name=NAME[d.id];O.door=d;const t0=performance.now(),ok=await H.enter(S,d.room);if(ok)O.ms[d.id]=Math.round(performance.now()-t0);return ok;};
/* first in the list: standing on a doorstep means the door, not whatever is behind it */
RWMO.acts.unshift((S,m)=>{if(!S.rin||S.area||S.mode!=="walk"||S.fall)return null;const d=nearest(S,m);return d?{k:"in:"+d.id,t:"Go in: "+NAME[d.id],i:IC.door,f:()=>O.go(S,d)}:null;});

/* ---------- the street while you are inside: its meshes and people leave the graphics memory; what is where stays in the game, so it all comes back as it was ---------- */
function sleep(S){if(window.__nosleep)return;const R=S.renderer.info.memory,was={geometries:R.geometries,textures:R.textures};const F=S.fk;
 if(F){for(const id in F.by){const o=F.by[id];for(const q of o.mesh){S.scene.remove(q);q.geometry.dispose();q.dispose&&q.dispose();}o.mesh[0].material.dispose();}F.tex.dispose();F.depth.dispose();for(const q of[F.blob,F.phone]){S.scene.remove(q);q.geometry.dispose();q.material.dispose();q.dispose&&q.dispose();}S.fk=null;}
 S.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});
 S.renderer.renderLists&&S.renderer.renderLists.dispose();
 O.mem={before:was,inside:{geometries:R.geometries,textures:R.textures},people:!!F};}
H.entered.push((S,A)=>{if(!A.roof)sleep(S);});
/* the clock: the city stood still while you were in, so it is moved on by the time you spent */
H.left.push((S,A,stopping)=>{if(A.roof||stopping)return;S.furnAt=null;const L=S.life;if(L&&L.clock&&L.hold==="auto"){const t=L.tod+A.t*24/1080;if(t>=24&&S.rin)S.rin.now++;L.tod=t%24;}});
function rent(S){const s=S.rin;if(s.flat!=="rent"||s.now<=s.day)return;const r=M.due(s,S.mo.w,KID,s.now);if(r){RWUI.toast(S,r<0?"Your flat lease ended. Nothing is owed.":"Rent paid for your flat: "+RWMO.money(r));save(S);}}
wrapF(RWMO,"frame",(g,a)=>{g.apply(RWMO,a);const S=a[0];if(!S.rin)return;const L=S.life;if(L&&L.clock){if(S.rinTod!=null&&L.hold==="auto"&&L.tod<S.rinTod-12){S.rin.now++;save(S);}S.rinTod=L.tod;}
 if(!S.area){fronts(S);if(S.frame%60===0)rent(S);}});

/* ---------- guards come in with you, or wait by the door (your choice, kept) ---------- */
function guards(A){const S=A.S,q=S.gd,F=A.fake&&A.fake.fk;if(!F||!S.rin.gd||!q||!q.on||!window.RWP)return 0;const n=Math.min(q.n||0,4),s=A.spots.start||[0,0];
 if(!A.gdAt){A.gdAt=[];for(const[dx,dz]of[[-1.3,0.4],[1.3,0.4],[-2.2,-0.2],[2.2,-0.2],[-0.9,0.9],[0.9,0.9],[-3,0.2],[3,0.2]]){const x=Math.max(-A.half[0]+0.5,Math.min(A.half[0]-0.5,s[0]+dx)),z=Math.max(-A.half[1]+0.5,Math.min(A.half[1]-0.5,s[1]+dz));if(!A.blocks.some(b=>Math.abs(x-b[0])<b[2]+0.3&&Math.abs(z-b[1])<b[3]+0.3))A.gdAt.push([x,z]);if(A.gdAt.length>=4)break;}}
 let k=0;for(let i=0;i<n&&i<A.gdAt.length;i++){const look=RWP.A.by["sg"+(i+1)]?"sg"+(i+1):["m18","g01","m04","f06"][i];if(!F.by[look])continue;const[x,z]=A.gdAt[i];F.fig.push({k:"gd"+i,who:"gd",look,x:A.ox+x,z:A.oz+z,y:A.oy,face:Math.atan2(A.walk.x-A.ox-x,A.walk.z-A.oz-z),wave:false});k++;}return k;}
wrapF(H,"tick",(g,a)=>{const A=a[0];if(H.defs[A.id])A.guards=guards(A);return g.apply(H,a);});
O.guardAct=A=>{const S=A.S;if(!S.gd||!S.gd.on)return null;return{k:"guards",t:S.rin.gd?"Guards: wait outside":"Guards: come in",i:IC.people,f:()=>{S.rin.gd=S.rin.gd?0:1;save(S);}};};

/* ---------- on the GPS and the map ---------- */
const places=()=>M.doors(KID).filter(d=>d.id!=="motorsA").map(d=>{const[x,z]=M.spot(d,1.2);return{id:"in:"+d.id,name:NAME[d.id],kind:"place",x,z,line:"Walk in at the door"};});
wrapF(RWMO,"list",(g,a)=>{const S=a[0],fresh=!S.mo.list,L=g.apply(RWMO,a);if(fresh&&S.rin)for(const p of places())if(!L.some(q=>q.id===p.id))L.push(p);return L;});
O.info=S=>{const A=S&&S.area;return S&&S.rin?{save:JSON.parse(JSON.stringify(S.rin)),door:O.door&&O.door.id,room:A?A.id:null,fronts:Object.keys(S.rinFront),ms:Object.assign({},O.ms),mem:O.mem,guards:A&&A.guards||0}:null;};
})();
