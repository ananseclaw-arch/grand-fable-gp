/* rw_in_rooms.js - stage 4: what you do in the bank, Westside Motors, the stadium tunnel, the cafes and the flats. Everything here is made when you
   walk in and freed when you leave (rw_home.js disposes A.group). The doors: rw_in.js. Rules and prices: rw_in_sim.js. */
(function(){"use strict";
if(!window.RWINU||!window.RWHR)return;
const M=RWIN,H=RWHR,D=H.DECOR,IC=H.IC,I=RWINU,KID=RW_VER.id==="kids",$=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lin=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return c;},FONT='system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
const money=n=>RWMO.money(n),tone=(f,d,type,v,to,delay)=>{try{GPA.tone(f,d,type,v,to,delay);}catch(e){}},wake=()=>{try{GPA.init&&GPA.init();if(GPA.ctx&&GPA.ctx.state==="suspended")GPA.ctx.resume();}catch(e){}};

/* ---------- shared helpers (other room files use them too: RWINR) ---------- */
function canvasTex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");if(draw)draw(x,w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return{c,x,t,w,h};}
function flat(tex,w,h,o){o=o||{};const m=new THREE.MeshBasicMaterial({map:tex,transparent:!!o.alpha,toneMapped:false,depthWrite:!o.alpha,side:o.both?THREE.DoubleSide:THREE.FrontSide});m.userData.rwp=1;m.userData.lin=1;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);}
function place(A,mesh,x,y,z,ry){mesh.position.set(x,y,z);mesh.rotation.y=ry||0;A.group.add(mesh);return mesh;}
function mat(A,color,o){const m=A.S.rstd(Object.assign({roughness:0.55,metalness:0},o));m.color.copy(lin(color));m.userData.lin=1;return m;}
function sign(A,text,p,w){const t=canvasTex(1024,128,(x,W,h)=>{x.font="700 70px "+FONT;x.textAlign="center";x.textBaseline="middle";const tw=Math.min(W-20,x.measureText(text).width+70);x.fillStyle="rgba(13,17,23,.82)";x.fillRect((W-tw)/2,6,tw,h-12);x.fillStyle="#ffe7b8";x.fillText(text,W/2,h/2+3,W-90);});return place(A,flat(t.t,w||4,(w||4)/8,{alpha:1}),p[0],p[1],p[2],0);}
const here=A=>[A.walk.x-A.ox,A.walk.z-A.oz],near=(A,x,z,r)=>Math.hypot(A.walk.x-A.ox-x,A.walk.z-A.oz-z)<r;
/* a person standing or sitting in the room. looks are all grown ups */
const LOOKS=["m18","m04","f11","f06","m14","f09","m03","f02","m15","g02","f08","f01"];
function fig(A,k,i,x,z,face,o){const F=A.fake&&A.fake.fk;if(!F)return;o=o||{};let look=o.look||LOOKS[i%LOOKS.length];if(!F.by[look])look=Object.keys(F.by).find(id=>id!==RWP.ME&&!/^sg/.test(id))||null;if(!look)return;F.fig.push({k:"in:"+k,who:"in",look,x:A.ox+x,z:A.oz+z,y:A.oy+(o.sit?o.h-0.47:0),face,wave:o.wave,sit:o.sit?1:0});}
const stand=A=>H.stand(A),standAct=A=>({k:"stand",t:"Stand up",i:IC.out,f:()=>stand(A)});
/* the free seat you are standing next to */
const seatAt=(A,L,skip,r)=>{let b=-1,bd=r||1.25;L.forEach((s,i)=>{if(skip&&skip.includes(i))return;const d=Math.hypot(A.walk.x-A.ox-s[0],A.walk.z-A.oz-s[1]);if(d<bd){bd=d;b=i;}});return b;};
const X='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg>';
/* a sheet that draws itself again after each tap */
function sheet(A,title,body,wire){const S=A.S,draw=()=>{S.paused=true;$("rwSheet").style.zIndex="";RWUI.openSheet(S,'<div class="mo-hd"><h2>'+E(title)+'</h2><button class="rw-ib" data-x aria-label="'+RW_TEXT.close+'">'+X+'</button></div><div class="rw-sheet-scroll in-sheet">'+body()+'</div>',sh=>{sh.querySelector("[data-x]").onclick=()=>{RWUI.closeSheet(S);A.actK="";H.acts(A);};wire(sh,draw);});};css();draw();}
const coins=S=>S.mo.w?S.mo.w.c:0;
let cssDone=0;function css(){if(cssDone)return;cssDone=1;const s=document.createElement("style");s.textContent=`.in-sheet .in-two{display:flex;gap:10px;margin:6px 0 12px}.in-two>div{flex:1;border-radius:14px;background:rgba(255,255,255,.07);padding:10px 12px}.in-two small{display:block;color:#c3c8d3;font:600 13px/1.2 ${FONT}}.in-two b{display:block;font:800 24px/1.3 ${FONT}}
#rw .in-sheet .in-row{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}#rw .in-sheet .in-row button{flex:1;min-width:84px;min-height:52px;border-radius:14px;border:2px solid transparent;background:rgba(255,255,255,.1);font-size:16px;font-weight:700;line-height:1.15;padding:6px 8px}#rw .in-sheet .in-row button.on{border-color:#ff8c00}#rw .in-sheet .in-row button:disabled{opacity:.4}#rw .in-sheet .in-row button small{display:block;font-size:13px;font-weight:600;color:#c3c8d3}
.in-bar{height:14px;border-radius:7px;background:rgba(255,255,255,.12);overflow:hidden;margin:4px 0 12px}.in-bar i{display:block;height:100%;background:#3fd07a}
.in-meter{position:absolute;left:50%;transform:translateX(-50%);top:calc(84px + var(--st));width:min(300px,70vw);height:26px;border-radius:13px;background:rgba(14,17,23,.82);overflow:hidden;border:1px solid rgba(255,255,255,.3)}.in-meter u{position:absolute;left:40%;width:20%;top:0;bottom:0;background:#2f9e5a}.in-meter i{position:absolute;top:2px;bottom:2px;width:6px;margin-left:-3px;border-radius:3px;background:#fff}`;document.head.appendChild(s);}
window.RWINR={bankSheet:A=>bankSheet(A),canvasTex,flat,place,mat,sign,fig,near,here,seatAt,standAct,sheet,tone,wake,money,css,FONT,LOOKS};

/* ====================================================================== the bank */
const GOALN={bike:KID?"A new bike":"A new bike",trip:"A trip",car:KID?"A dream car":"A car deposit"};
function board(A){if(!A.bk)return;const b=A.bk.board,x=b.x,w=b.w,h=b.h,s=A.S.rin,g=M.goal(s.goal),n=g?g[KID?"kid":"adult"]:0,k=g?clamp(s.sav/n,0,1):0;x.fillStyle="#10251d";x.fillRect(0,0,w,h);x.strokeStyle="#d0a94f";x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);x.textAlign="center";x.textBaseline="middle";x.fillStyle="#f0d38a";x.font="800 40px "+FONT;x.fillText("YOUR SAVINGS",w/2,48);x.fillStyle="#fff";x.font="800 86px "+FONT;x.fillText(money(s.sav),w/2,130,w-40);x.font="600 32px "+FONT;x.fillStyle="#bfe6cf";x.fillText(g?GOALN[g.id]+": "+money(n):"Pick a goal at the counter",w/2,200,w-40);if(g){x.fillStyle="#24443a";x.fillRect(50,228,w-100,26);x.fillStyle=k>=1?"#ffd13b":"#3fd07a";x.fillRect(50,228,(w-100)*k,26);}b.t.needsUpdate=true;}
function bankSheet(A){const S=A.S,s=S.rin,w=S.mo.w,amounts=KID?[10,50,"all"]:[100,1000,"all"];let msg="";
 sheet(A,"Fable City Bank",()=>{const g=M.goal(s.goal),n=g?g[KID?"kid":"adult"]:0,row=(dir,have)=>'<div class="in-row">'+amounts.map(a=>'<button data-mv="'+dir+':'+a+'"'+((a==="all"?have>0:have>=a)?"":" disabled")+'>'+(a==="all"?"All":money(a))+'</button>').join("")+'</div>';
  return'<div class="in-two"><div><small>In your pocket</small><b data-pocket>'+money(w.c)+'</b></div><div><small>In the bank</small><b data-bank>'+money(s.sav)+'</b></div></div><h3 class="rw-lab">Save</h3>'+row(1,w.c)+'<h3 class="rw-lab">Take out</h3>'+row(-1,s.sav)+'<h3 class="rw-lab">Saving for</h3><div class="in-row">'+M.GOALS.map(q=>'<button data-goal="'+q.id+'" class="'+(s.goal===q.id?"on":"")+'">'+GOALN[q.id]+'<small>'+money(q[KID?"kid":"adult"])+(s.done.includes(q.id)?" ✓":"")+'</small></button>').join("")+'</div>'+(g?'<div class="in-bar"><i style="width:'+Math.round(clamp(s.sav/n,0,1)*100)+'%"></i></div>':"")+'<p class="sub" role="status">'+(msg||"Money in the bank stays safe. Take it out any time.")+'</p>';},
 (sh,again)=>{const done=()=>{if(M.reached(s,KID)){msg="<b>You reached your goal. Well done!</b>";wake();[523,659,784,1047].forEach((f,i)=>tone(f,0.18,"triangle",0.12,null,i*0.12));}I.save(S);board(A);again();};
  sh.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{const[d,a]=b.dataset.mv.split(":"),n=M.move(s,w,a==="all"?"all":+a,+d);if(n){msg=(+d>0?"Saved ":"Took out ")+money(n)+".";wake();tone(880,0.08,"square",0.07);done();}});
  sh.querySelectorAll("[data-goal]").forEach(b=>b.onclick=()=>{s.goal=s.goal===b.dataset.goal?null:b.dataset.goal;msg="";done();});});}
D.in_bank={enter(A){const p=A.spots.board;A.bk={board:canvasTex(512,280)};place(A,flat(A.bk.board.t,2.4,1.31),p[0],p[1],p[2]+0.012,p[3]?p[3]*Math.PI/2:0);sign(A,"FABLE CITY BANK",A.spots.sign,4.4);board(A);},
 tick(A){A.spots.tellers.forEach((p,i)=>fig(A,"teller"+i,i+2,p[0],p[1],0));const q=A.spots.queue;if(q)fig(A,"queue",4,q[0]||-3,q[1]||-1,Math.PI);},
 acts(A){const L=[],c=A.spots.counter;if(A.sit)return[standAct(A)];const at=near(A,c[0],c[1],2.3);L.push({k:"bank",t:at?"Talk to the teller":"My savings",i:IC.cup,hot:at,f:()=>{if(!at){RWUI.toast(A.S,"Walk up to the counter to save or take out.");return;}bankSheet(A);}});
  const i=seatAt(A,A.spots.seats);if(i>=0){const s=A.spots.seats[i];L.push({k:"sit",t:"Sit",i:IC.sit,f:()=>H.sit(A,s[0],s[1],s[2],s[3])});}const g=I.guardAct(A);if(g)L.push(g);return L;},
 leave(A){stand(A);},info:A=>({sav:A.S.rin.sav,goal:A.S.rin.goal,done:A.S.rin.done.slice()})};

/* ====================================================================== Westside Motors */
const rideCost=id=>RWM.priceOf?RWM.priceOf(RW_PACK.money,"ride",id):(RW_PACK.money.ride||{})[id];
const paintOf=(S,id)=>{const p=RWMO.paint&&RWMO.paint(S,id)||RW.ownPaint(id);return typeof p==="string"?p:typeof p==="number"?"#"+p.toString(16).padStart(6,"0"):"#e8702a";};
const owns=(S,id)=>(RW_PACK.money.free||[]).includes(id)||RWMO.has(S,id);
function tag(A,k){const q=A.mt.show[k];if(!q)return;const c=q.tag,x=c.x,S=A.S,id=q.id,mine=owns(S,id),cost=rideCost(id);x.clearRect(0,0,c.w,c.h);x.fillStyle="rgba(10,14,22,.86)";x.fillRect(0,0,c.w,c.h);x.textAlign="center";x.textBaseline="middle";x.fillStyle="#fff";x.font="800 52px "+FONT;x.fillText(RWS.RW_CARS[id].name,c.w/2,52,c.w-24);x.font="700 38px "+FONT;x.fillStyle=mine?"#7fe39b":"#ffcf8a";x.fillText(mine?"In your garage":cost!=null?money(cost):"Not for sale",c.w/2,114,c.w-24);c.t.needsUpdate=true;}
function dropCars(A){for(const q of A.mt.show){if(q.m){A.group.remove(q.m.g);if(window.RWL)RWL.drop(q.m);RW.dispose(q.m.g);}A.group.remove(q.mesh);q.mesh.geometry.dispose();q.mesh.material.map.dispose();q.mesh.material.dispose();}A.mt.show=[];A.blocks=A.head.blocks.slice();}
async function showCars(A){const T=A.mt,token=++T.token;T.ready=false;dropCars(A);const all=RWS.RW_CAR_ORDER,P=A.spots.cars;
 for(let k=0;k<3;k++){const id=all[(T.page*3+k)%all.length],p=P[k];let m=null;try{m=await RW.model(id);}catch(e){}if(A.S.area!==A||T.token!==token){if(m)RW.dispose(m.g);return;}
  const tc=canvasTex(512,160),mesh=place(A,flat(tc.t,2.1,0.66,{alpha:1}),p[0],2.45,p[2]-1.2,0);
  if(m){m.g.position.set(p[0],p[1],p[2]);m.g.rotation.set(0,p[3],0);for(const q of[].concat(m.ind||[],m.hlS||[]))if(q)q.visible=false;m.g.traverse(o=>{if(o.isMesh)o.castShadow=false;});A.group.add(m.g);const s=Math.abs(Math.sin(p[3])),c=Math.abs(Math.cos(p[3]));A.blocks=A.blocks.concat([[p[0],p[2],c*1.05+s*2.25,s*1.05+c*2.25]]);}
  T.show.push({id,m,tag:tc,mesh,p});tag(A,k);}
 T.ready=true;A.actK="";}
/* the driver's seat, made in code: rounded dash, wheel, pillars, seats and the bonnet in the car's colour, and a test-drive view outside the glass */
function rbox(w,h,d,r){const T=THREE,b=Math.min(r,w/2,h/2,d/2)*0.92,x=w/2-b,y=h/2-b,c=Math.min(b,x,y),s=new T.Shape();
 s.moveTo(-x+c,-y);s.lineTo(x-c,-y);s.quadraticCurveTo(x,-y,x,-y+c);s.lineTo(x,y-c);s.quadraticCurveTo(x,y,x-c,y);s.lineTo(-x+c,y);s.quadraticCurveTo(-x,y,-x,y-c);s.lineTo(-x,-y+c);s.quadraticCurveTo(-x,-y,-x+c,-y);
 const g=new T.ExtrudeGeometry(s,{depth:Math.max(0.001,d-2*b),bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:4});g.translate(0,0,-Math.max(0.001,d-2*b)/2);return g;}
function road(v){const x=v.x,W=v.w,H=v.h,h=H/2,cx=W/2,go=v.go;let n=7;const rnd=()=>(n=(n*16807)%2147483647)/2147483647;
 const sky=x.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#3f86d8");sky.addColorStop(1,"#cfe8fb");x.fillStyle=sky;x.fillRect(0,0,W,h);
 x.fillStyle="#fff";for(let i=0;i<14;i++){const px=rnd()*W,py=h*0.18+rnd()*h*0.45,s=18+rnd()*30;x.beginPath();x.arc(px,py,s*0.6,0,7);x.arc(px+s*0.7,py-s*0.3,s*0.75,0,7);x.arc(px+s*1.5,py,s*0.55,0,7);x.fill();}
 for(let px=0;px<W;){const w=30+rnd()*60,t=30+rnd()*110;x.fillStyle=["#6e88a8","#8fa6bf","#5b7391","#a7b7c9"][(rnd()*4)|0];x.fillRect(px,h-t,w,t);x.fillStyle="rgba(255,255,255,.55)";for(let y=h-t+8;y<h-14;y+=14)for(let k=px+6;k<px+w-8;k+=12)x.fillRect(k,y,5,7);px+=w+4;}
 x.fillStyle="#5f9e4a";x.fillRect(0,h,W,H-h);x.fillStyle="#4a4f59";x.beginPath();x.moveTo(cx-26,h);x.lineTo(cx+26,h);x.lineTo(cx+520,H);x.lineTo(cx-520,H);x.closePath();x.fill();
 /* kerbs, lane dashes and trees come toward you when you rev */
 const at=t=>({y:h+(H-h)*t*t,s:26+494*t*t});for(let i=0;i<16;i++){const t0=((i+go)%16)/16,t1=Math.min(1,t0+1/32),a=at(t0),b=at(t1);
  for(const s of[-1,1]){x.fillStyle=i%2?"#d8382e":"#f4f4f0";x.beginPath();x.moveTo(cx+s*a.s,a.y);x.lineTo(cx+s*a.s*1.08,a.y);x.lineTo(cx+s*b.s*1.08,b.y);x.lineTo(cx+s*b.s,b.y);x.fill();}
  x.fillStyle="#fff";x.beginPath();x.moveTo(cx-a.s*0.015,a.y);x.lineTo(cx+a.s*0.015,a.y);x.lineTo(cx+b.s*0.015,b.y);x.lineTo(cx-b.s*0.015,b.y);x.fill();}
 for(let i=0;i<7;i++){const t=((i+go/3)%7)/7,a=at(t),r=6+60*t*t;for(const s of[-1,1]){const px=cx+s*a.s*1.38;x.fillStyle="#6b4a2e";x.fillRect(px-r*0.14,a.y-r*1.5,r*0.28,r*1.5);x.fillStyle="#2f7d3a";x.beginPath();x.arc(px,a.y-r*1.9,r,0,7);x.fill();}}
 v.t.needsUpdate=true;}
function cockpit(A,q){const T=THREE,g=new T.Group(),id=q.id,col=paintOf(A.S,id),dark=mat(A,"#23262d",{roughness:0.75}),mid=mat(A,"#3d424c",{roughness:0.55}),black=mat(A,"#101216",{roughness:0.9}),body=mat(A,col,{roughness:0.24,metalness:0.4}),chrome=mat(A,"#d6dae0",{roughness:0.22,metalness:0.85}),leather=mat(A,"#8a5636",{roughness:0.55}),glass=mat(A,"#7f9bb5",{roughness:0.08,metalness:0.6});
 const add=(geo,m,x,y,z,rx,ry,rz)=>{const b=new T.Mesh(geo,m);b.position.set(x,y,z);b.rotation.set(rx||0,ry||0,rz||0);g.add(b);return b;};
 const box=(x,y,z,w,h,d,m,r,rx,ry,rz)=>add(rbox(w,h,d,r==null?0.03:r),m,x,y,z,rx,ry,rz);
 const bar=(a,b,r,m)=>{const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),c=add(new T.CylinderGeometry(r,r,d.length(),12),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return c;};
 box(0,0.2,-0.1,1.7,0.1,1.7,black);
 /* dash: a padded top, a band in the car's colour, vents, buttons and the hood over the dials */
 box(0,0.8,0.47,1.68,0.24,0.34,dark,0.09);box(0,0.925,0.45,1.66,0.07,0.34,mid,0.034);box(0,0.845,0.292,1.6,0.022,0.012,body,0.005);box(0,0.54,0.5,1.68,0.34,0.14,black,0.05);
 box(0.36,1.135,0.34,0.4,0.035,0.11,dark,0.017);
 for(const x of[-0.68,-0.27,0.7]){add(new T.TorusGeometry(0.052,0.009,10,24),chrome,x,0.775,0.29);add(new T.CircleGeometry(0.047,24),black,x,0.775,0.292,0,Math.PI);for(const dy of[-0.02,0,0.02])box(x,0.775+dy,0.286,0.074,0.006,0.006,chrome,0.002);}
 for(let i=0;i<5;i++)add(new T.CylinderGeometry(0.016,0.016,0.02,14),i===2?body:chrome,-0.14+i*0.055,0.76,0.29,Math.PI/2);
 /* the bonnet: one rounded nose with two raised wings */
 box(0,0.8,1.0,0.86,0.13,0.85,body,0.062,0.07);box(0,0.875,0.98,0.2,0.03,0.72,chrome,0.012,0.07);for(const s of[-1,1]){const w=add(new T.CylinderGeometry(0.11,0.16,0.86,24),body,s*0.58,0.77,1.0,Math.PI/2+0.07);w.scale.set(1.25,1,0.8);add(new T.SphereGeometry(0.11,20,12),body,s*0.58,0.74,1.43).scale.set(1.25,0.8,0.9);add(new T.CircleGeometry(0.035,18),mat(A,"#fff3c4",{roughness:0.2,emissive:"#8a7a3a"}),s*0.58,0.86,1.39,-0.6,Math.PI);}
 for(const s of[-1,1]){
  /* door, arm rest, window pillar, wing mirror and seat */
  box(s*0.89,0.68,-0.12,0.12,0.54,1.36,dark,0.05);box(s*0.82,0.82,-0.14,0.1,0.07,0.8,leather,0.03);box(s*0.87,0.96,-0.12,0.1,0.04,1.34,chrome,0.015);
  bar([s*0.86,0.93,0.6],[s*0.7,1.7,0.12],0.034,dark);
  bar([s*0.86,0.98,0.52],[s*0.96,1.08,0.5],0.016,black);box(s*1.02,1.1,0.5,0.2,0.12,0.09,body,0.045);box(s*1.02,1.1,0.452,0.16,0.085,0.01,glass,0.004);
  box(s*0.38,0.6,-0.6,0.5,0.16,0.56,leather,0.07);for(const k of[-1,1])box(s*0.38+k*0.23,0.66,-0.6,0.09,0.14,0.56,dark,0.043);box(s*0.38,0.93,-0.93,0.48,0.62,0.16,leather,0.075,-0.14);box(s*0.38,1.33,-0.99,0.26,0.17,0.11,dark,0.05,-0.14);}
 /* roof edge, sun visors and the mirror */
 box(0,1.73,0.1,1.56,0.11,0.2,dark,0.05);for(const s of[-1,1])box(s*0.4,1.665,0.06,0.46,0.035,0.16,mid,0.016,0.2);bar([0.02,1.7,0.2],[0.02,1.62,0.22],0.012,black);box(0.02,1.59,0.22,0.3,0.09,0.05,black,0.024);box(0.02,1.59,0.192,0.27,0.065,0.006,glass,0.003);
 /* middle: console, gear stick and hand brake */
 box(0,0.55,-0.05,0.24,0.22,0.92,mid,0.06);box(0,0.664,0.02,0.16,0.02,0.5,black,0.008);bar([0,0.66,0.08],[0,0.8,0.04],0.014,chrome);add(new T.SphereGeometry(0.038,20,14),body,0,0.81,0.038);bar([-0.05,0.66,-0.2],[-0.05,0.73,-0.05],0.018,black);
 const wheel=new T.Group();wheel.add(new T.Mesh(new T.TorusGeometry(0.165,0.027,16,48),black));wheel.add(new T.Mesh(new T.TorusGeometry(0.165,0.028,16,8,0.16),body));wheel.children[1].rotation.z=Math.PI/2-0.08;
 for(const a of[0,Math.PI,-Math.PI/2]){const s=new T.Mesh(rbox(0.15,0.044,0.022,0.01),mid);s.position.set(Math.cos(a)*0.078,Math.sin(a)*0.078,0);s.rotation.z=a;wheel.add(s);}
 const hub=new T.Mesh(new T.CylinderGeometry(0.052,0.056,0.038,28),dark);hub.rotation.x=Math.PI/2;wheel.add(hub);const badge=new T.Mesh(new T.CircleGeometry(0.026,24),body);badge.position.z=-0.021;badge.rotation.y=Math.PI;wheel.add(badge);wheel.position.set(0.36,0.9,0.16);wheel.rotation.x=-0.25;g.add(wheel);bar([0.36,0.89,0.18],[0.36,0.82,0.36],0.026,dark);
 const dash=canvasTex(512,200),scr=canvasTex(320,200,(x,w,h)=>{x.fillStyle="#0c1622";x.fillRect(0,0,w,h);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.font="800 34px "+FONT;x.fillText(RWS.RW_CARS[id].name,w/2,64,w-20);x.fillStyle="#8fd8ff";x.font="600 26px "+FONT;x.fillText("Westside Motors",w/2,128,w-20);});
 const d1=flat(dash.t,0.33,0.125);d1.position.set(0.36,1.06,0.29);d1.rotation.set(0,Math.PI,0);g.add(d1);box(-0.04,1.07,0.315,0.34,0.23,0.035,black,0.016);const d2=flat(scr.t,0.3,0.19);d2.position.set(-0.04,1.07,0.296);d2.rotation.set(0,Math.PI,0);g.add(d2);
 /* the view: an arc of road and city round the driver, drawn over the showroom */
 const view=canvasTex(1536,832);view.go=0;road(view);
 const sc=new T.Mesh(new T.CylinderGeometry(5,5,8,32,1,true,-1.5,3.0),new T.MeshBasicMaterial({map:view.t,side:T.BackSide,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));sc.position.set(0.3,1.4,-0.66);sc.scale.x=-1;sc.material.side=T.DoubleSide;g.add(sc);
 g.traverse(o=>{if(!o.isMesh)return;o.material.transparent=true;o.renderOrder=o===sc?10:o===d1||o===d2?12:11;o.frustumCulled=false;});
 const yaw=q.p[3]||0;g.position.set(q.p[0],q.p[1],q.p[2]);g.rotation.y=yaw;A.group.add(g);return{g,wheel,dash,view,yaw,rev:0,drawn:-1,turn:0,vt:0};}
function dial(c){const x=c.dash.x,w=c.dash.w,h=c.dash.h,r=c.rev;x.fillStyle="#05080d";x.fillRect(0,0,w,h);for(const[cx,v,lab]of[[140,r*0.75,"MPH"],[372,0.12+r*0.83,"REV"]]){x.strokeStyle="#4a5a80";x.lineWidth=18;x.beginPath();x.arc(cx,112,74,Math.PI*0.8,Math.PI*2.2);x.stroke();x.strokeStyle="#ff9a2e";x.beginPath();x.arc(cx,112,74,Math.PI*0.8,Math.PI*(0.8+1.4*v));x.stroke();x.fillStyle="#fff";x.font="800 30px "+FONT;x.textAlign="center";x.textBaseline="middle";x.fillText(lab,cx,122);}c.dash.t.needsUpdate=true;}
function seatIn(A,k){const q=A.mt.show[k];if(!q||!q.m||A.mt.in)return;const c=cockpit(A,q);c.k=k;c.prev=A.walk.yaw;A.mt.in=c;q.m.g.visible=false;q.mesh.visible=false;A.camHold=true;if(A.fake)A.fake.mo={hide:1};dial(c);
 A.camAt=null;A.camSet=(A,asp)=>{const p=q.p,s=Math.sin(c.yaw),k=Math.cos(c.yaw),at=(x,y,z)=>[A.ox+p[0]+x*k+z*s,A.oy+p[1]+y,A.oz+p[2]-x*s+z*k],a=at(0.3,1.4,-0.66),b=at(asp>1?0.12:0.26,1.11,0.6);return[a[0],a[1],a[2],b[0],b[1],b[2],asp>1?66:76];};}
function seatOut(A){const c=A.mt.in;if(!c)return;A.mt.in=null;A.group.remove(c.g);c.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){o.material.map&&o.material.map.dispose();o.material.dispose();}});const q=A.mt.show[c.k];if(q){q.m.g.visible=true;q.mesh.visible=true;}A.camHold=false;A.camSet=null;A.camAt=null;if(A.fake)A.fake.mo=null;}
function buy(A,id){const S=A.S,w=S.mo.w,c=rideCost(id),name=RWS.RW_CARS[id].name;if(c==null)return;let msg="";
 sheet(A,"Buy the "+name,()=>owns(S,id)?'<p class="sub"><b>It is yours.</b> Drive it out, or find it in your garage.</p>':'<p class="sub">You have '+money(w.c)+'.</p><div class="in-row"><button data-buy'+(w.c>=c?"":" disabled")+'>Buy for '+money(c)+'</button></div><p class="sub" role="status">'+(msg||(w.c<c?"You need "+money(c-w.c)+" more. Jobs around the city pay.":"A car you buy stays yours."))+'</p>',
  (sh,again)=>{const b=sh.querySelector("[data-buy]");if(b)b.onclick=()=>{if(RWM.buy(w,RW_PACK.money,"ride",id)==="ok"){I.save(S);wake();[523,784,1047].forEach((f,i)=>tone(f,0.2,"triangle",0.12,null,i*0.13));A.mt.show.forEach((q,k)=>tag(A,k));again();}};});}
/* out of the showroom in your own car, waiting at the kerb outside the door */
async function driveOut(A,id){const S=A.S,d=I.door;if(H.busy||S.switching||!d)return;A.mt.token++;const ok=await RW.switchCar(id);if(!ok||S.area!==A){RWUI.toast(S,"That car could not load. Try again.");return;}seatOut(A);if(!await H.leave(S))return;
 const[x,z]=M.spot(d,6),p=RWS.nearestLanePoint(S.W,x,z,{noHwy:true})||{x,z,yaw:0};RWS.trafficClear(S.TR,S.W,p.x,p.z,30);Object.assign(S.car,{x:p.x,z:p.z,yaw:p.yaw,v:0,yawRate:0,steer:0,rev:false,pin:null,stuck:false,stuckT:0,guide:null,thin:false});S.walk.x=p.x;S.walk.z=p.z;RW.getIn();S.cy=p.yaw;S.cam.position.set(p.x-Math.sin(p.yaw)*7,3,p.z-Math.cos(p.yaw)*7);RWUI.toast(S,RW_TEXT.nowDriving+RWS.RW_CARS[id].name);}
const atCar=A=>{let b=-1,bd=3.1;A.mt.show.forEach((q,i)=>{if(!q.m)return;const d=Math.hypot(A.walk.x-A.ox-q.p[0],A.walk.z-A.oz-q.p[2]);if(d<bd){bd=d;b=i;}});return b;};
D.in_motors={async enter(A){A.mt={page:0,show:[],token:0,ready:false,in:null};sign(A,"WESTSIDE MOTORS",A.spots.sign,6);await showCars(A);},
 tick(A,dt){const T=A.mt;A.spots.staff.forEach((p,i)=>{fig(A,"staff"+i,i*3+1,p[0],p[1],p[0]>0?-Math.PI/2:Math.PI/2);});const c=T.in;if(!c)return;
  const inp=RWUI.walkInput(A.S);c.turn+=(clamp(-(inp.mx||0),-1,1)*1.3-c.turn)*Math.min(1,dt*8);c.wheel.rotation.z=c.turn;c.rev=Math.max(0,c.rev-dt*0.9);const k=Math.round(c.rev*30);if(k!==c.drawn){c.drawn=k;dial(c);}
  if(c.rev>0){c.vt+=dt;c.view.go+=dt*c.rev*7;if(c.vt>0.06){c.vt=0;road(c.view);}}},
 acts(A){const T=A.mt,L=[],S=A.S;if(T.in){const id=T.show[T.in.k].id;L.push({k:"getout",t:"Get out",i:IC.out,f:()=>{seatOut(A);}});L.push({k:"rev",t:"Rev it",i:IC.bolt,f:()=>{T.in.rev=1;wake();tone(70,0.7,"sawtooth",0.12,190);}});
    if(owns(S,id))L.push({k:"drive",t:"Drive it out",i:IC.car,hot:1,f:()=>driveOut(A,id)});else if(rideCost(id)!=null)L.push({k:"buy",t:"Buy it",i:IC.car,hot:1,f:()=>buy(A,id)});return L;}
  const i=atCar(A);if(i>=0){const id=T.show[i].id;L.push({k:"seat",t:"Sit in the "+RWS.RW_CARS[id].name,i:IC.sit,hot:1,f:()=>seatIn(A,i)});if(owns(S,id))L.push({k:"drive",t:"Drive it out",i:IC.car,f:()=>driveOut(A,id)});else if(rideCost(id)!=null)L.push({k:"buy",t:"Buy it",i:IC.car,f:()=>buy(A,id)});}
  if(T.ready)L.push({k:"next",t:"More cars",i:IC.next,f:()=>{T.page=(T.page+1)%2;showCars(A);}});const g=I.guardAct(A);if(g)L.push(g);return L;},
 leave(A){const T=A.mt;T.token++;seatOut(A);dropCars(A);},
 info:A=>({shown:A.mt.show.map(q=>q.id),ready:A.mt.ready,in:A.mt.in?A.mt.show[A.mt.in.k].id:null,own:A.S.mo.w.own.slice(),c:A.S.mo.w.c})};

/* ====================================================================== the cafes */
const ITEM={cocoa:["Hot cocoa","#6b4026"],juice:["Orange juice","#f29a1f"],muffin:["Blueberry muffin","#b9824a"],sandwich:["Toastie","#d9a75a"],mango:["Mango juice","#ffb01f"],berry:["Berry juice","#c13c74"],lime:["Lime fizz","#9bd13f"]};
function treat(A,id){const T=THREE,g=new T.Group(),white=mat(A,"#f4f2ec",{roughness:0.3}),c=mat(A,ITEM[id][1],{roughness:0.5});
 const cyl=(a,b,h,m,y)=>{const q=new T.Mesh(new T.CylinderGeometry(a,b,h,20),m);q.position.y=y;g.add(q);return q;};
 if(id==="muffin"){cyl(0.1,0.1,0.012,white,0.006);cyl(0.055,0.045,0.06,mat(A,"#e3c9a0"),0.045);const t=new T.Mesh(new T.SphereGeometry(0.066,18,10,0,TAU,0,Math.PI/2),c);t.position.y=0.073;g.add(t);}
 else if(id==="sandwich"){cyl(0.13,0.13,0.012,white,0.006);for(const[y,m]of[[0.028,c],[0.052,mat(A,"#5f9e3f")],[0.072,mat(A,"#e8b23a")],[0.095,c]]){const q=new T.Mesh(new T.BoxGeometry(0.16,0.024,0.12),m);q.position.y=y;g.add(q);}}
 else{const tall=id!=="cocoa",h=tall?0.15:0.09;cyl(0.085,0.085,0.008,white,0.004);const cup=cyl(0.052,0.044,h,tall?c:white,h/2+0.008);cup.name="cup";if(tall){const s=new T.Mesh(new T.CylinderGeometry(0.006,0.006,0.13,8),mat(A,"#e8505b"));s.position.set(0.018,h+0.05,0);s.rotation.z=-0.25;g.add(s);}else{const top=cyl(0.045,0.045,0.006,c,h+0.01);top.name="top";const hd=new T.Mesh(new T.TorusGeometry(0.028,0.008,8,16),white);hd.position.set(0.062,0.055,0);g.add(hd);}}
 return g;}
const dropTreat=(A,g)=>{if(!g)return;A.group.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});};
function serve(A){const q=A.cf;dropTreat(A,q.mesh);q.mesh=null;if(!q.order||!q.order.sips)return;const g=treat(A,q.order.id);if(A.sit&&!A.spots.tables){const c=A.spots.counter;g.position.set(c[0]+1.02,1.09,A.sit.z);}else if(A.sit){const s=A.sit,T=A.spots.tables;let b=T[0],bd=1e9;for(const t of T){const d=Math.hypot(t[0]-s.x,t[2]-s.z);if(d<bd){bd=d;b=t;}}const k=Math.min(1,0.26/(bd||1));g.position.set(b[0]+(s.x-b[0])*k,b[1],b[2]+(s.z-b[2])*k);}else{const c=A.spots.counter;g.position.set(c[0]+0.3,1.1,c[1]-0.55);}A.group.add(g);q.mesh=g;}
function menuSheet(A,menu,title,q){const S=A.S,w=S.mo.w;let msg="";sheet(A,title,()=>'<p class="sub">You have '+money(w.c)+'.</p><div class="in-row">'+M.MENU[menu].map(it=>'<button data-o="'+it.id+'">'+ITEM[it.id][0]+'<small>'+money(it[KID?"kid":"adult"])+'</small></button>').join("")+'</div><p class="sub" role="status">'+(msg||"Order, then sit down and enjoy it.")+'</p>',
 (sh,again)=>sh.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const r=M.order(menu,b.dataset.o,w,KID);if(!r)return;if(r.short){msg="You need "+money(r.short)+" more.";again();return;}q.order=r;q.count++;I.save(S);wake();tone(660,0.1,"sine",0.1);tone(990,0.14,"sine",0.09,null,0.1);RWUI.closeSheet(S);serve(A);A.actK="";H.acts(A);RWUI.toast(S,ITEM[r.id][0]+" coming up. "+(A.sit?"Enjoy.":"Find a seat."));}));}
function sip(A,q){if(!q.order||!q.order.sips)return;q.order.sips--;wake();tone(300,0.12,"sine",0.08,200);if(q.mesh){const top=q.mesh.getObjectByName("top");if(top)top.position.y-=0.022;}if(!q.order.sips){RWUI.toast(A.S,"All gone. That was good.");setTimeout(()=>{if(A.S.area===A&&!q.order.sips){dropTreat(A,q.mesh);q.mesh=null;}},700);}else RWUI.toast(A.S,["Mmm.","So good."][q.order.sips%2]);A.actK="";H.acts(A);}
const orderActs=(A,q,menu,title,L,at)=>{if(q.order&&q.order.sips&&A.sit)L.push({k:"sip",t:q.order.id==="muffin"||q.order.id==="sandwich"?"Take a bite":"Take a sip",i:IC.drink,hot:1,f:()=>sip(A,q)});if(!q.order||!q.order.sips)L.push({k:"order",t:at?"Order":"Menu",i:IC.drink,hot:at||!!A.sit,f:()=>menuSheet(A,menu,title,q)});};
window.RWINR.orderActs=orderActs;window.RWINR.serve=serve;window.RWINR.dropTreat=dropTreat;
const GUESTS=[5,6];
/* sitting at a café table: knees bent, both feet flat on the floor either side of the table's foot, hands up by the table */
function seated(A){const P=window.RWP,r=P&&P.A&&P.A.by[P.ME],m=r&&(r.m||r),L1=m&&m.L1||0.42,L2=m&&m.L2||0.42,hip=0.57,t=clamp((hip-0.09-L2*0.99)/L1,-0.1,0.6),f=Math.sqrt(1-t*t),
  u=v=>{const l=Math.hypot(v[0],v[1],v[2]);return[v[0]/l,v[1]/l,v[2]/l];},aim={};
 for(const[s,th,sh,fo,ua,fa]of[[1,14,15,16,7,8],[-1,18,19,20,11,12]]){aim[th]=u([s*0.2,-t,f]);aim[sh]=u([s*0.03,-1,s>0?0.1:-0.03]);aim[fo]=u([s*0.08,-0.5,0.86]);aim[ua]=u([s*0.2,-0.94,0.26]);aim[fa]=u([-s*0.1,-0.12,0.99]);}
 return{pitch:0,aim,shadow:1,y:A.oy+hip};}
const unseat=A=>{if(A.cf&&A.cf.posed){A.cf.posed=0;A.walk.hm=null;}};
D.in_cafe={enter(A){A.cf={order:null,mesh:null,count:0};const b=A.spots.board,t=canvasTex(512,300,(x,w,h)=>{x.fillStyle="#1e2a26";x.fillRect(0,0,w,h);x.strokeStyle="#c9964f";x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);x.textAlign="center";x.fillStyle="#ffd58a";x.font="800 46px "+FONT;x.fillText("TODAY",w/2,62);x.font="600 32px "+FONT;x.fillStyle="#f4ecdc";M.MENU.cafe.forEach((it,i)=>{x.textAlign="left";x.fillText(ITEM[it.id][0],40,122+i*46,330);x.textAlign="right";x.fillText(money(it[KID?"kid":"adult"]),w-40,122+i*46);});});
   place(A,flat(t.t,2.1,1.23),b[0],b[1],b[2]+0.012,b[3]?b[3]*Math.PI/2:0);sign(A,(I.NAME[I.door&&I.door.id]||"Café").toUpperCase(),A.spots.sign,4);},
 tick(A){if(A.sit){A.walk.hm=seated(A);A.walk.gy=A.oy;A.cf.posed=1;}else unseat(A);const p=A.spots.barista;fig(A,"barista",I.door&&I.door.look?3:2,p[0],p[1],0);for(const[n,i]of GUESTS.entries()){const s=A.spots.seats[i];if(s)fig(A,"guest"+n,n+(I.door&&I.door.look?6:8),s[0],s[1],s[3],{sit:1,h:s[2]});}},
 acts(A){const q=A.cf,L=[],c=A.spots.counter,at=near(A,c[0],c[1],2.1);orderActs(A,q,"cafe",I.NAME[I.door&&I.door.id]||"Café",L,at);
  if(A.sit)L.push({k:"stand",t:"Stand up",i:IC.out,f:()=>{unseat(A);stand(A);serve(A);}});else{const i=seatAt(A,A.spots.seats,GUESTS);if(i>=0){const s=A.spots.seats[i];L.push({k:"sit",t:"Sit",i:IC.sit,f:()=>{H.sit(A,s[0],s[1],s[2],s[3]);serve(A);}});}const g=I.guardAct(A);if(g)L.push(g);}return L;},
 leave(A){unseat(A);stand(A);dropTreat(A,A.cf.mesh);A.cf.mesh=null;},info:A=>({order:A.cf.order&&A.cf.order.id,sips:A.cf.order?A.cf.order.sips:0,orders:A.cf.count,c:A.S.mo.w.c})};

/* ====================================================================== the stadium tunnel */
const SHIRTS=["#1f6fb2","#f2a71b","#f4f4ef","#c9402f","#1f6fb2","#2f9e5a","#f2a71b","#1f6fb2"],SKIN=["#f0c9a4","#c98e62","#8a5a3b","#5e3b28","#e0ac83"];
function crowdPaint(c,w,h,up,seed){const x=c,cols=Math.round(w/26),rows=8;x.fillStyle="#141a2a";x.fillRect(0,0,w,h);for(let r=0;r<rows;r++){const y=h*(0.06+r*0.118),s=0.7+r*0.05;x.fillStyle="#2a3150";x.fillRect(0,y+22*s,w,8);for(let i=0;i<=cols;i++){const n=(i*31+r*17+seed*7)%97,px=i*(w/cols)+(r%2)*13+(n%5),jump=up&&(n+up)%3===0?-7:0;x.fillStyle=SHIRTS[n%SHIRTS.length];x.beginPath();x.roundRect?x.roundRect(px-9*s,y+jump+6*s,18*s,22*s,6):x.rect(px-9*s,y+jump+6*s,18*s,22*s);x.fill();x.fillStyle=SKIN[n%SKIN.length];x.beginPath();x.arc(px,y+jump,7*s,0,TAU);x.fill();if(up&&(n+up)%4===0){x.strokeStyle=SKIN[n%SKIN.length];x.lineWidth=3.5*s;x.beginPath();x.moveTo(px-7*s,y+jump+10*s);x.lineTo(px-13*s,y+jump-12*s);x.moveTo(px+7*s,y+jump+10*s);x.lineTo(px+13*s,y+jump-12*s);x.stroke();}}}}
function cheer(A,n){A.tn.cheer=n;wake();try{GPA.noise(n,0.12,900);GPA.noise(n*0.8,0.08,1700,0.2);}catch(e){}}
/* the tunnel walls: the team, their shirts, the cup and made-up sponsors */
function tunnelArt(n){return canvasTex(384,288,(x,w,h)=>{const bg=c=>{x.fillStyle=c;x.fillRect(0,0,w,h);},say=(t,y,px,c)=>{x.fillStyle=c;x.font="800 "+px+"px "+FONT;x.textAlign="center";x.textBaseline="middle";x.fillText(t,w/2,y,w-28);},dot=(px,py,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(px,py,r,0,TAU);x.fill();},poly=(c,p)=>{x.fillStyle=c;x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill();};
 const shirt=(cx,cy,k,c,num,t)=>{poly(c,[[-40,-62],[-92,-38],[-72,6],[-50,-6],[-50,70],[50,70],[50,-6],[72,6],[92,-38],[40,-62],[18,-50],[-18,-50]].map(q=>[cx+q[0]*k,cy+q[1]*k]));x.fillStyle=t;x.font="800 "+Math.round(70*k)+"px "+FONT;x.textAlign="center";x.textBaseline="middle";x.fillText(num,cx,cy+12*k);};
 if(n===0){bg("#173a63");say("FABLE CITY ROVERS",34,32,"#fff");x.fillStyle="#3f7d34";x.fillRect(14,212,w-28,62);for(let r=0;r<2;r++)for(let i=0;i<6-r;i++){const px=48+i*58+r*29,py=102+r*68;shirt(px,py+40,0.34,"#f2a71b","","#000");dot(px,py,15,SKIN[(i*3+r*2)%SKIN.length]);x.fillStyle="#2a1c12";x.beginPath();x.arc(px,py-4,15,Math.PI,0);x.fill();}}
 else if(n===1||n===6){bg("#efe9dc");x.strokeStyle="#6b7280";x.lineWidth=5;x.beginPath();x.arc(w/2,42,14,Math.PI,TAU*1.1);x.stroke();shirt(w/2,150,1.45,n===1?"#1f6fb2":"#e2541c",n===1?"10":"7","#fff");say(n===1?"OUR CAPTAIN":"TOP SCORER",264,26,"#1d2a3a");}
 else if(n===2){bg("#e8641c");for(let i=0;i<26;i++){x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=4;x.beginPath();x.arc((i*97)%w,(i*61)%h,5+(i*7)%15,0,TAU);x.stroke();}say("NOVA FIZZ",128,66,"#fff");say("Drink of the Rovers",188,28,"#ffe6b0");}
 else if(n===3){bg("#12161e");poly("#3fd0c0",[[192,28],[250,100],[192,128],[134,100]]);poly("#f2a71b",[[192,128],[250,100],[192,170]]);say("KITEWING",212,52,"#fff");say("BOOTS AND BALLS",254,24,"#8fd8ff");}
 else if(n===4){bg("#4a1f2a");const g="#f0c23a";poly(g,[[128,44],[256,44],[244,108],[222,142],[202,154],[202,184],[240,198],[240,212],[144,212],[144,198],[182,184],[182,154],[162,142],[140,108]]);x.strokeStyle=g;x.lineWidth=12;for(const[cx,a]of[[128,0.5],[256,-0.5]]){x.beginPath();x.arc(cx,86,30,Math.PI*a,Math.PI*(a+1));x.stroke();}say("LEAGUE WINNERS",248,30,"#fff");}
 else if(n===5){bg("#f4f2ec");poly("#1f6fb2",[[0,0],[w,0],[w,26],[0,70]]);poly("#f2a71b",[[0,h],[w,h],[w,h-70],[0,h-26]]);say("PLAY AS",116,62,"#14233a");say("ONE TEAM",184,62,"#14233a");}
 else{bg("#f3e3c3");dot(192,108,74,"#c9843a");x.fillStyle="#f3e3c3";x.fillRect(100,128,190,60);poly("#c9843a",[[110,100],[274,100],[262,160],[122,160]]);x.strokeStyle="#f6dca8";x.lineWidth=9;for(const d of[-38,0,38]){x.beginPath();x.moveTo(178+d,76);x.lineTo(202+d,116);x.stroke();}say("BRIGHTLOAF",204,48,"#7a3b12");say("Match day bakes",250,26,"#7a3b12");}});}
function badge(){return canvasTex(256,288,(x,w,h)=>{x.fillStyle="#f0c23a";x.beginPath();x.moveTo(20,16);x.lineTo(236,16);x.lineTo(236,150);x.quadraticCurveTo(230,236,128,280);x.quadraticCurveTo(26,236,20,150);x.closePath();x.fill();x.fillStyle="#173a63";x.beginPath();x.moveTo(34,30);x.lineTo(222,30);x.lineTo(222,148);x.quadraticCurveTo(216,224,128,263);x.quadraticCurveTo(40,224,34,148);x.closePath();x.fill();x.fillStyle="#f0c23a";x.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,r=i%2?26:62;x.lineTo(128+Math.cos(a)*r,122+Math.sin(a)*r);}x.fill();x.fillStyle="#fff";x.textAlign="center";x.font="800 34px "+FONT;x.fillText("TOUCH FOR",128,212);x.fillText("LUCK",128,246);});}
function luck(A){wake();tone(784,0.12,"triangle",0.12);tone(1175,0.3,"triangle",0.11,null,0.1);A.tn.lucky++;cheer(A,0.9);RWUI.toast(A.S,"For luck! Now get out there.");}
function bounce(A){const T=A.tn;if(T.hop>=0)return;T.hop=0;T.hops=0;T.hopMesh.visible=true;wake();A.actK="";}
function shoot(A){const T=A.tn,L=A.spots.line;if(T.ball.t>=0)return;if(!T.meter){const m=document.createElement("div");m.className="in-meter";m.innerHTML="<u></u><i></i>";A.ui.appendChild(m);T.meter={el:m,t:0,v:0};A.actK="";return;}
 const v=T.meter.v;T.meter.el.remove();T.meter=null;const good=Math.abs(v-0.5)<=0.11,h=A.spots.hoop,[px,pz]=here(A);T.ball.t=0;T.ball.from=[px,1.6,pz-0.25];T.ball.to=good?[h[0],h[1]+0.05,h[2]]:[h[0]+(v<0.5?-0.1:0.55),v<0.5?2.1:3.5,h[2]+(v<0.5?1.1:-0.1)];T.ball.good=good;T.ball.mesh.visible=true;A.walk.yaw=Math.atan2(h[0]-px,h[2]-pz);A.actK="";}
D.in_tunnel={enter(A){css();const T=A.tn={cheer:0,frame:-1,crowd:[],ball:{t:-1},meter:null,streak:0,made:0,tries:0,out:false,lucky:0,hop:-1,hops:0};
  A.spots.art.forEach(p=>{const bd=p[3]<0&&Math.abs(p[2]-A.spots.badge[1])<0.1,t=bd?badge():tunnelArt(p[4]);place(A,flat(t.t,bd?0.94:1.36,bd?1.06:1.02,{alpha:bd}),p[0],p[1],p[2],p[3]*Math.PI/2);});
  {const h=new THREE.Mesh(new THREE.SphereGeometry(0.135,20,14),mat(A,"#e2541c",{roughness:0.7}));h.visible=false;A.group.add(h);T.hopMesh=h;}
  A.camZ=A=>here(A)[1]<-3.4?[-A.half[1]+0.3,-2.75,2.6,1.35]:null;
  A.spots.crowd.forEach((p,i)=>{const t=canvasTex(512,256);crowdPaint(t.x,512,256,0,i);const q=place(A,flat(t.t,p[3],p[4]),p[0],p[1],p[2],p[5]*Math.PI/2);T.crowd.push({t,i,q});});
  const b=new THREE.Mesh(new THREE.SphereGeometry(0.12,20,14),mat(A,"#d9662a",{roughness:0.75}));b.visible=false;A.group.add(b);T.ball.mesh=b;sign(A,"HOME OF THE FABLE CITY FANS",A.spots.sign,4.2);},
 tick(A,dt){const T=A.tn,[px,pz]=here(A),out=pz<-2.7;if(out&&!T.out){T.out=true;cheer(A,1.8);}else if(pz>-1.5)T.out=false;
  T.cheer=Math.max(0,T.cheer-dt);const f=T.cheer>0?1+Math.floor(A.t*6)%3:0;if(f!==T.frame){T.frame=f;for(const c of T.crowd){crowdPaint(c.t.x,512,256,f,c.i);c.t.t.needsUpdate=true;}}
  fig(A,"usher",0,1.75,1.4,-0.5);fig(A,"coach",5,-1.8,-3.4,0.7,{wave:T.cheer>0});
  if(T.meter){T.meter.t+=dt;T.meter.v=Math.abs((T.meter.t*0.9)%2-1);T.meter.el.lastChild.style.left=T.meter.v*100+"%";}
  if(T.hop>=0){T.hop+=dt;const w=A.walk,n=Math.floor(T.hop/0.55),k=(T.hop%0.55)/0.55;if(n!==T.hops){T.hops=n;tone(150,0.09,"sine",0.14,70);}
   T.hopMesh.position.set(w.x-A.ox+Math.sin(w.yaw)*0.22-Math.cos(w.yaw)*0.46,0.135+Math.sin(k*Math.PI)*0.85,w.z-A.oz+Math.cos(w.yaw)*0.22+Math.sin(w.yaw)*0.46);T.hopMesh.rotation.x+=dt*5;
   if(T.hop>=4.4){T.hop=-1;T.hopMesh.visible=false;A.actK="";RWUI.toast(A.S,"Eight bounces. Nice hands!");}}
  const B=T.ball;if(B.t>=0){B.t+=dt;const k=Math.min(1,B.t/1.05),a=B.from,b=B.to;B.mesh.position.set(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+Math.sin(k*Math.PI)*1.9,a[2]+(b[2]-a[2])*k);B.mesh.rotation.x-=dt*9;
   if(B.t>1.05){const d=B.t-1.05;B.mesh.position.y=Math.max(0.12,b[1]-d*d*7);if(!B.done){B.done=true;T.tries++;if(B.good){T.made++;T.streak++;cheer(A,2.2);tone(880,0.12,"triangle",0.12);tone(1320,0.2,"triangle",0.1,null,0.1);const s=A.S.rin;if(M.score(s,"hoop",T.streak))I.save(A.S);RWUI.toast(A.S,"Swish! "+T.streak+" in a row. Best "+s.hi.hoop+".");}else{T.streak=0;tone(160,0.2,"square",0.07,90);RWUI.toast(A.S,"So close. Stop the marker in the green.");}}
     if(d>0.9){B.t=-1;B.done=false;B.mesh.visible=false;A.actK="";}}}},
 acts(A){const T=A.tn,L=[],l=A.spots.line,[px,pz]=here(A),at=Math.hypot(px-l[0],pz-l[1])<2.6;
  if(at&&T.ball.t<0)L.push({k:"shoot",t:T.meter?"Throw!":"Shoot a basket",i:IC.ball,hot:1,f:()=>shoot(A)});
  if(T.meter&&!at){T.meter.el.remove();T.meter=null;}
  const bg=A.spots.badge,rk=A.spots.rack;if(near(A,bg[0],bg[1],1.5))L.push({k:"luck",t:"Touch the lucky badge",i:IC.ball,hot:1,f:()=>luck(A)});if(near(A,rk[0],rk[1],1.6)&&T.hop<0)L.push({k:"bounce",t:"Bounce a ball",i:IC.ball,hot:1,f:()=>bounce(A)});
  if(pz<-2.7)L.push({k:"wave",t:"Wave to the crowd",i:IC.people,hot:!at,f:()=>{cheer(A,2.4);RWUI.toast(A.S,"The crowd cheers for you!");}});const g=I.guardAct(A);if(g)L.push(g);return L;},
 leave(A){if(A.tn.meter)A.tn.meter.el.remove();},info:A=>({out:A.tn.out,made:A.tn.made,tries:A.tn.tries,cheer:+A.tn.cheer.toFixed(1),meter:A.tn.meter?+A.tn.meter.v.toFixed(2):null,ball:A.tn.ball.t>=0,best:A.S.rin.hi.hoop||0,lucky:A.tn.lucky,hop:A.tn.hop>=0})};

/* ====================================================================== the flats */
const doorBlock=()=>[0,2.2,0.9,0.14];
function lock(A){const open=!!A.S.rin.flat;A.blocks=A.head.blocks.concat(open?[]:[doorBlock()]);A.fl.gate.visible=!open;}
function flatSheet(A){const S=A.S,s=S.rin,w=S.mo.w,r=M.RENT[KID?"kid":"adult"],p=M.PRICE[KID?"kid":"adult"];let msg="";
 sheet(A,"Maple Court Flats",()=>'<p class="sub">'+(s.flat==="own"?"<b>Flat 2 is yours.</b>":s.flat==="rent"?"<b>You rent Flat 2.</b> "+money(r)+" a day, from your pocket first, then the bank.":"Flat 2 is free. You have "+money(w.c)+".")+'</p><div class="in-row">'+(!s.flat?'<button data-a="rent"'+(w.c>=r?"":" disabled")+'>Rent it<small>'+money(r)+' a day</small></button>':"")+(s.flat!=="own"?'<button data-a="buy"'+(w.c>=p?"":" disabled")+'>Buy it<small>'+money(p)+'</small></button>':"")+(s.flat==="rent"?'<button data-a="leave">End the rent<small>Nothing to pay</small></button>':"")+'</div><p class="sub" role="status">'+(msg||(s.flat?"Walk through the doorway to go in.":"If you cannot pay rent the lease just ends. You never owe money."))+'</p>',
  (sh,again)=>sh.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==="rent"&&M.rent(s,w,KID,s.now)==="ok")msg="<b>Welcome home.</b> The door is open.";else if(a==="buy"&&M.buyFlat(s,w,KID)==="ok")msg="<b>It is yours to keep.</b>";else if(a==="leave"&&M.leaveFlat(s))msg="Rent ended.";wake();tone(720,0.12,"sine",0.1);I.save(S);lock(A);if(!s.flat&&here(A)[1]<2.2){A.walk.x=A.ox+A.spots.start[0];A.walk.z=A.oz+A.spots.start[1];}again();}));}
D.in_flats={enter(A){A.fl={gate:null,slept:0};/* the hall: a wider lens held a little lower, so desk, doors and post boxes are all in view. The home: stand back in the doorway and look across at the lounge (the wall hides nothing through the opening) */
   A.camZ=A=>{const[x,z]=here(A),tall=innerWidth<innerHeight;if(z>=2.15)return[2.4,A.half[1]+3.2,tall?2.45:2.3,1.15,1.6,1.7,tall?72:52];const through=Math.abs(x)<0.7&&z>-0.6;return[-A.half[1]+0.2,through?3.9:2.03,through?2.45:2.55,through?(tall?0.25:0.7):1.05,through?0.4:null,1.5,tall?66:through?44:52];};const t=canvasTex(256,384,(x,w,h)=>{x.fillStyle="#5e4129";x.fillRect(0,0,w,h);x.strokeStyle="#3f2b1a";x.lineWidth=10;x.strokeRect(22,22,w-44,150);x.strokeRect(22,200,w-44,160);x.fillStyle="#f0d38a";x.font="800 54px "+FONT;x.textAlign="center";x.fillText("2",w/2,115);x.beginPath();x.arc(w-48,200,13,0,TAU);x.fill();});
   const g=new THREE.Group(),a=flat(t.t,1.7,2.4),b=flat(t.t,1.7,2.4);a.position.z=0.11;b.position.z=-0.11;b.rotation.y=Math.PI;g.add(a,b);g.position.set(0,1.2,2.2);A.group.add(g);A.fl.gate=g;sign(A,"MAPLE COURT",A.spots.sign,3);for(const[x,y,z,n]of A.spots.nums){const c=canvasTex(128,128,(q,w,h)=>{q.fillStyle="#3a2a12";q.font="800 100px "+FONT;q.textAlign="center";q.textBaseline="middle";q.fillText(String(n),w/2,h/2+6);});place(A,flat(c.t,0.24,0.24,{alpha:1}),x,y,z,0);}lock(A);},
 tick(A){const p=A.spots.clerk;fig(A,"clerk",6,p[0],p[1],0.25);},
 acts(A){const s=A.S.rin,L=[],d=A.spots.desk,[px,pz]=here(A),inside=pz<2.2;if(A.sit)return[standAct(A)];
  if(!inside){const at=Math.hypot(px-d[0],pz-d[1])<2.4;L.push({k:"desk",t:at?"Rent or buy":"Front desk",i:IC.door,hot:at||!s.flat,f:()=>{if(!at){RWUI.toast(A.S,"The front desk is on the left as you come in.");return;}flatSheet(A);}});}
  else{const P=A.spots.places,i=P.findIndex(p=>near(A,p[0],p[1],1.3));if(i>=0){const p=P[i];L.push({k:"sit",t:"Sit",i:IC.sit,f:()=>H.sit(A,p[0],p[1],p[4],p[3])});}
   const bed=A.spots.bed;if(bed&&near(A,bed[0],bed[1],2.1))L.push({k:"sleep",t:"Sleep until morning",i:IC.sun,hot:1,f:()=>{const f=$("rwFade");if(f)f.classList.add("on");setTimeout(()=>{if(A.S.area!==A)return;const S=A.S;if(S.life&&S.life.clock){if(S.life.tod>7)s.now++;S.life.tod=7;S.life.hold="auto";S.life.night=0;S.life.dusk=0;S.rinTod=7;}A.fl.slept++;I.save(S);if(f)f.classList.remove("on");RWUI.toast(S,"Good morning!");},700);}});
   L.push({k:"colours",t:"New colours",i:IC.paint,f:()=>{s.look.in_flats=((s.look.in_flats||0)+1)%3;A.look=s.look.in_flats;H.paint(A);A.scene.background=lin(A.pal.ceil);A.ui.querySelector(".hm-title small").textContent=I.LOOKN[A.look]+" colours";I.save(A.S);}});}
  const g=I.guardAct(A);if(g)L.push(g);return L;},
 leave(A){stand(A);},info:A=>({flat:A.S.rin.flat,slept:A.fl.slept,look:A.S.rin.look.in_flats||0,open:!A.fl.gate.visible})};
})();
