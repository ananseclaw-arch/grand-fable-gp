/* rw_rooms.js - a door in every building, drawn (job 1230-0905). Rules: rw_rooms_sim.js. Rooms come from the walk-in engine (rw_home.js: enter, walk, sit,
   leave) with the four shells rooms/rm_*.bin; this file puts the sign on the street, the shop's own name, things and people in the room, the bag and the errands.
   Everything inside is made of a few shared solids drawn instanced (one draw call per solid and colour), so a stocked shop costs about as much as an empty one.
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
/* ---------- the solids: five shared shapes, drawn instanced, one mesh per shape and colour ---------- */
const GEO={};function geo(k){if(GEO[k])return GEO[k];const T=THREE;return GEO[k]=k==="box"?new T.BoxGeometry(1,1,1):k==="cyl"?new T.CylinderGeometry(0.5,0.5,1,14):k==="sph"?new T.SphereGeometry(0.5,12,9):k==="cone"?new T.ConeGeometry(0.5,1,12):new T.PlaneGeometry(1,1);}
const C={red:"#c8302a",grn:"#3f9a4f",blu:"#2f6fb2",yel:"#f2c84b",org:"#e8702a",wht:"#f4f1ea",blk:"#1b1d22",tan:"#d9b27a",brn:"#6b4a2e",gry:"#9aa3ad",amb:"#d78d2a",pnk:"#d66a8a",pur:"#6b4a9e",sil:"#c9ced4",cyn:"#3fc0d8",crm:"#efe6cf",nvy:"#2a3340",plum:"#7a1f2e",lime:"#9fd33a"};
const MIX=[C.red,C.grn,C.blu,C.yel,C.org,C.pur,C.cyn,C.pnk];
function matOf(A,col){const R=A.rm,m=R.mats[col];if(m)return m;let q;if(col==="glass"){q=X.mat(A,"#cfe6f2",{roughness:0.1,metalness:0,transparent:true,opacity:0.32});q.depthWrite=false;}
 else if(col==="mirror")q=X.mat(A,"#e2ecf3",{roughness:0.22,metalness:0.4});else q=X.mat(A,col,{roughness:0.6});return R.mats[col]=q;}
/* a local frame: parts are placed relative to (ax,ay,az) and turned by yaw, so a thing drawn once stands right on any shelf, wall or floor */
function at(A,ax,ay,az,yaw){const c=Math.cos(yaw),s=Math.sin(yaw),P=A.rm.parts,add=(g,col,x,y,z,sx,sy,sz,rx,ry,rz)=>{const k=g+"|"+col;(P.get(k)||P.set(k,[]).get(k)).push([ax+x*c+z*s,ay+y,az-x*s+z*c,sx,sy,sz,rx||0,(ry||0)+yaw,rz||0]);};
 const free=(x,y,z)=>!A.spots.things.some(p=>Math.abs(p[0]-(ax+x*c+z*s))<0.36&&Math.abs(p[1]-(az-x*s+z*c))<0.36&&Math.abs(p[2]-(ay+y))<0.4);
 return{free,box:(x,y,z,sx,sy,sz,col,ry)=>add("box",col,x,y,z,sx,sy,sz,0,ry,0),cyl:(x,y,z,r,h,col,rot)=>add("cyl",col,x,y,z,r*2,h,r*2,rot&&rot[0],rot&&rot[1],rot&&rot[2]),sph:(x,y,z,r,col,sy)=>add("sph",col,x,y,z,r*2,(sy||1)*r*2,r*2),
  cone:(x,y,z,r,h,col,rot)=>add("cone",col,x,y,z,r*2,h,r*2,rot&&rot[0],rot&&rot[1],rot&&rot[2]),plane:(x,y,z,w,h,col,rx)=>add("plane",col,x,y,z,w,h,1,rx||0,0,0)};}
function flush(A){const T=THREE,D=new T.Object3D(),E2=new T.Euler();for(const[k,L]of A.rm.parts){const[g,col]=k.split("|"),m=new T.InstancedMesh(geo(g),matOf(A,col),L.length);
  L.forEach((p,i)=>{D.position.set(p[0],p[1],p[2]);D.scale.set(p[3],p[4],p[5]);D.rotation.set(p[6],p[7],p[8]);D.updateMatrix();m.setMatrixAt(i,D.matrix);});m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;m.userData.keep=1;if(col==="glass")m.renderOrder=5;A.group.add(m);A.rm.inst.push(m);}A.rm.parts.clear();}   // keep: the five solids are shared by every room, leave() drops the instances and the paints itself
/* small shapes shared by many things */
const shoe=(L,x,y,z,col,ry)=>{L.box(x,y+0.012,z,0.3,0.024,0.12,C.wht,ry);L.box(x,y+0.07,z,0.28,0.1,0.11,col,ry);L.box(x+0.07*Math.cos(ry||0),y+0.14,z-0.07*Math.sin(ry||0),0.12,0.07,0.1,col,ry);};
const book=(L,x,y,z,col,h)=>L.box(x,y+(h||0.24)/2,z,0.045,h||0.24,0.16,col);
const bottle=(L,x,y,z,col,h)=>{L.cyl(x,y+(h||0.24)/2,z,0.035,h||0.24,col);L.cyl(x,y+(h||0.24)+0.03,z,0.012,0.06,col);};
const tin=(L,x,y,z,col)=>{L.cyl(x,y+0.07,z,0.055,0.14,col);L.cyl(x,y+0.141,z,0.052,0.004,C.sil);};
const chair=(L,x,z,ry,col)=>{L.box(x,0.44,z,0.44,0.05,0.44,col,ry);L.box(x-0.2*Math.sin(ry),0.66,z-0.2*Math.cos(ry),0.42,0.44,0.05,col,ry);for(const a of[-0.18,0.18])for(const b of[-0.18,0.18])L.cyl(x+a*Math.cos(ry)+b*Math.sin(ry),0.21,z-a*Math.sin(ry)+b*Math.cos(ry),0.016,0.42,C.blk);};
const table=(L,x,z,r,top)=>{L.cyl(x,0.73,z,r,0.04,top||C.crm);L.cyl(x,0.36,z,0.03,0.72,C.blk);L.cyl(x,0.02,z,0.2,0.04,C.blk);};
const sofa=(L,x,z,ry,w,col)=>{const c=Math.cos(ry),s=Math.sin(ry);L.box(x,0.2,z,w,0.4,0.9,col,ry);L.box(x-0.34*s,0.55,z-0.34*c,w,0.5,0.22,col,ry);for(const e of[-1,1])L.box(x+e*(w/2-0.1)*c,0.42,z-e*(w/2-0.1)*s,0.2,0.36,0.9,col,ry);};
const mirror=(L,w,h,fr)=>{L.box(0,0,0.015,w+0.08,h+0.08,0.03,fr||C.brn);L.plane(0,0,0.035,w,h,"mirror");};
const frame=(L,x,y,w,h,col)=>{L.box(x,y,0.012,w+0.06,h+0.06,0.024,C.brn);L.plane(x,y,0.03,w,h,col);};
const plant=(L,x,z,h)=>{L.cyl(x,h*0.16,z,h*0.14,h*0.32,"#b86a4a");L.sph(x,h*0.62,z,h*0.3,C.grn,1.1);L.sph(x+h*0.12,h*0.82,z+h*0.05,h*0.2,"#5aa84f");};
const bookcase=(L,x,z,w,n,ry)=>{const c=Math.cos(ry||0),s=Math.sin(ry||0),H2=0.1+n*0.36,q=(a,b)=>[x+a*c+b*s,z-a*s+b*c];let p=q(0,-0.13);L.box(p[0],H2/2,p[1],w,H2,0.04,C.brn,ry);for(const e of[-1,1]){p=q(e*(w/2-0.02),0);L.box(p[0],H2/2,p[1],0.04,H2,0.3,C.brn,ry);}p=q(0,0);L.box(p[0],H2+0.01,p[1],w,0.03,0.3,C.brn,ry);
 for(let r=0;r<n;r++){const y=0.1+r*0.36;L.box(p[0],y-0.01,p[1],w-0.06,0.02,0.28,C.brn,ry);const k=Math.floor((w-0.12)/0.06);for(let i=0;i<k;i++){const a=-(w-0.12)/2+0.03+i*0.06,h=0.2+((i*7+r*3)%4)*0.03,b=q(a,-0.02);L.box(b[0],y+h/2,b[1],0.05,h,0.2,MIX[(i+r*3)%MIX.length],ry);}}};
const wallBooks=L=>{for(const y of[-0.4,0.05]){L.box(0,y-0.02,0.14,1.6,0.03,0.28,C.brn);for(let i=0;i<24;i++){const h=0.2+((i*5+(y>0?3:0))%4)*0.03;L.box(-0.74+i*0.064,y+h/2,0.12,0.05,h,0.2,MIX[(i*3+(y>0?1:0))%MIX.length]);}}for(const e of[-1,1])L.box(e*0.81,-0.1,0.14,0.04,0.95,0.3,C.brn);return 0.5;};
const taps=(L,x,y,z)=>{for(const a of[-0.1,0.1]){L.cyl(x+a,y+0.12,z,0.015,0.24,C.sil);L.sph(x+a,y+0.27,z,0.03,C.blk);}};
/* ---------- the things: a shape for each, where it belongs (top = on a shelf or counter, wall, floor, ceil). Returns the height for the label ---------- */
const SH={
 apple:L=>{L.sph(0,0.09,0,0.09,C.red);L.cyl(0,0.2,0,0.008,0.05,C.brn);return 0.24;},
 bread:L=>{L.box(0,0.09,0,0.34,0.18,0.16,C.tan);L.box(0,0.19,0,0.3,0.05,0.13,"#c9975a");return 0.26;},
 milk:L=>{L.box(0,0.14,0,0.14,0.28,0.1,C.wht);L.box(0,0.3,0,0.14,0.05,0.1,C.blu);return 0.36;},
 flyer:L=>{L.box(0,0.006,0,0.3,0.012,0.22,C.wht);L.box(0,0.014,0.06,0.22,0.004,0.05,C.org);return 0.08;},
 scale:L=>{L.cyl(0,0.03,0,0.16,0.06,C.sil);L.cyl(0,0.09,0,0.02,0.08,C.sil);L.cyl(0,0.135,0,0.15,0.02,C.gry);L.box(0,0.14,-0.14,0.2,0.12,0.04,C.blk);return 0.3;},
 tins:L=>{for(let i=0;i<6;i++)tin(L,-0.35+i*0.14,0,0,MIX[i%4]);return 0.18;},
 tshirt:L=>{L.box(0,0.03,0,0.3,0.06,0.26,C.blu);L.box(0,0.08,0,0.26,0.04,0.22,C.wht);L.box(0,0.12,0,0.24,0.04,0.2,C.red);return 0.17;},
 cap:L=>{L.sph(0,0.0,0,0.12,C.red,0.9);L.box(0,0.02,0.12,0.18,0.015,0.12,C.red);return 0.15;},
 scarf:L=>{L.box(0,0.03,0,0.36,0.06,0.1,"#d8a63a");for(const x of[-0.12,0,0.12])L.box(x,0.03,0,0.04,0.062,0.102,C.nvy);return 0.1;},
 mirror:L=>{mirror(L,0.7,0.9);return 0.6;},
 rail:L=>{L.cyl(0,1.5,0,0.015,1.3,C.sil,[0,0,Math.PI/2]);for(const e of[-0.6,0.6]){L.cyl(e,0.75,0,0.015,1.5,C.sil);L.box(e,0.02,0,0.3,0.04,0.3,C.sil);}for(let i=0;i<6;i++)L.box(-0.45+i*0.18,1.2,0,0.15,0.55,0.03,MIX[i%MIX.length]);return 1.75;},
 tag:L=>{L.cyl(0,0.012,0,0.03,0.024,C.blu);L.cyl(0,0.012,0.06,0.03,0.024,C.red);return 0.06;},
 red_shoes:L=>{shoe(L,0,0,-0.07,C.red);shoe(L,0,0,0.07,C.red);return 0.22;},
 blue_shoes:L=>{shoe(L,0,0,-0.07,C.blu);shoe(L,0,0,0.07,C.blu);L.box(-0.07,0.2,-0.07,0.12,0.06,0.1,C.blu);L.box(-0.07,0.2,0.07,0.12,0.06,0.1,C.blu);return 0.26;},
 laces:L=>{for(let i=0;i<3;i++)L.cyl(-0.08+i*0.08,0.025,0,0.035,0.05,MIX[(i*2+1)%8]);return 0.08;},
 wall:L=>{for(let r=0;r<3;r++){const y=-0.5+r*0.45;L.box(0,y,0.14,1.7,0.03,0.28,C.brn);for(let i=0;i<5;i++)shoe(L,-0.65+i*0.32,y+0.015,0.14,MIX[(i+r)%8],Math.PI/2);}return 0.65;},
 sticker:L=>{L.box(0,0.006,0,0.12,0.012,0.12,C.yel);L.sph(0,0.014,0,0.03,C.red,0.3);return 0.06;},
 comb:L=>{L.box(0,0.012,0,0.16,0.024,0.03,C.blu);for(let i=0;i<7;i++)L.box(-0.06+i*0.02,0.012,0.025,0.008,0.024,0.02,C.blu);return 0.05;},
 gel:L=>{L.cyl(0,0.07,0,0.035,0.14,C.cyn);L.cyl(0,0.155,0,0.025,0.03,C.wht);return 0.2;},
 mags:L=>{for(let i=0;i<4;i++)L.box(0.02*i,0.012+i*0.024,0,0.22,0.02,0.3,MIX[i%8],i*0.15);return 0.14;},
 card:L=>{L.box(0,0.006,0,0.09,0.012,0.06,C.wht);L.box(0,0.013,0,0.07,0.004,0.015,C.red);return 0.05;},
 drum:L=>{L.cyl(0,0.15,0,0.16,0.3,"#8a4b2a");L.cyl(0,0.31,0,0.165,0.02,C.tan);for(let i=0;i<8;i++){const a=i/8*6.283;L.cyl(Math.cos(a)*0.16,0.15,Math.sin(a)*0.16,0.006,0.3,C.sil);}return 0.36;},
 record:L=>{L.box(0,0.16,0,0.32,0.32,0.02,C.blu);L.cyl(0,0.2,0.02,0.15,0.01,C.blk,[Math.PI/2,0,0]);L.cyl(0,0.2,0.027,0.05,0.004,C.org,[Math.PI/2,0,0]);return 0.4;},
 shaker:L=>{L.cyl(0,0.07,0,0.035,0.14,C.yel);L.sph(0,0.16,0,0.04,C.yel);return 0.22;},
 guitar:L=>{L.cyl(0,-0.18,0.05,0.19,0.06,C.amb,[Math.PI/2,0,0]);L.cyl(0,0.08,0.05,0.14,0.06,C.amb,[Math.PI/2,0,0]);L.cyl(0,-0.1,0.085,0.05,0.01,C.blk,[Math.PI/2,0,0]);L.box(0,0.45,0.05,0.05,0.55,0.03,C.brn);L.box(0,0.76,0.05,0.08,0.12,0.03,C.blk);return 0.9;},
 pick:L=>{L.cone(0,0.004,0,0.03,0.04,C.org,[Math.PI/2,0,0]);L.cone(0.06,0.004,0,0.03,0.04,C.blu,[Math.PI/2,0,0]);return 0.05;},
 soup:L=>{L.cyl(0,0.04,0,0.11,0.08,C.wht);L.cyl(0,0.08,0,0.095,0.012,"#d9442a");L.sph(0.18,0.04,0,0.045,C.tan,0.8);return 0.14;},
 pancake:L=>{for(let i=0;i<4;i++)L.cyl(0,0.018+i*0.035,0,0.11,0.035,"#d9a254");L.cyl(0,0.16,0,0.07,0.012,"#8a4b1a");return 0.2;},
 juice:L=>{L.cyl(0,0.08,0,0.04,0.16,"#f2a33a");L.cyl(0.02,0.14,0,0.004,0.16,C.red,[0,0,0.3]);return 0.24;},
 menu:L=>{L.box(0,0.1,0,0.14,0.2,0.012,C.wht);for(let i=0;i<4;i++)L.box(0,0.16-i*0.035,0.007,0.1,0.012,0.002,C.gry);return 0.24;},
 pie:L=>{L.box(0,0.16,0,0.56,0.3,0.34,"glass");L.box(0,0.005,0,0.56,0.01,0.34,C.sil);L.cyl(-0.14,0.045,0,0.11,0.07,"#c98a4a");L.cyl(0.14,0.045,0,0.11,0.07,"#a84a3a");return 0.34;},
 badge:L=>{L.box(0,0.006,0,0.12,0.012,0.08,C.wht);L.box(0,0.013,-0.02,0.1,0.004,0.02,C.red);return 0.05;},
 water:L=>{L.box(0,0.45,0,0.34,0.9,0.34,C.wht);L.cyl(0,1.12,0,0.14,0.44,"#9fd3ef");L.sph(0,1.34,0,0.14,"#9fd3ef",0.5);L.box(0,0.78,0.17,0.08,0.06,0.04,C.blu);return 1.5;},
 plant:L=>{plant(L,0,0,1.3);return 1.45;},
 board:L=>{L.plane(0,0,0.02,0.7,0.9,C.nvy);for(let i=0;i<5;i++)L.plane(0,0.3-i*0.15,0.025,0.5,0.03,C.wht);return 0.55;},
 pen:L=>{L.cyl(0,0.006,0,0.006,0.14,C.blu,[0,0,Math.PI/2]);L.cyl(0.08,0.006,0,0.004,0.02,C.sil,[0,0,Math.PI/2]);return 0.04;},
 bell:L=>{L.cyl(0,0.006,0,0.07,0.012,C.blk);L.sph(0,0.04,0,0.065,"#d8b84a",0.9);L.sph(0,0.105,0,0.014,C.blk);return 0.15;},
 postcard:L=>{L.box(0,0.006,0,0.15,0.012,0.1,"#8fc9e8");L.box(0,0.013,0.03,0.13,0.004,0.03,C.grn);return 0.05;},
 mint:L=>{L.cyl(0,0.03,0,0.08,0.06,"glass");for(let i=0;i<5;i++)L.sph(-0.04+i*0.02,0.065,(i%2)*0.03-0.015,0.014,i%2?C.wht:C.grn);return 0.1;},
 map:L=>{L.box(0,0.015,0,0.2,0.03,0.12,"#e8e0b8");for(const x of[-0.05,0.05])L.box(x,0.031,0,0.004,0.002,0.12,C.gry);return 0.06;},
 chandelier:L=>{L.cyl(0,-0.22,0,0.006,0.44,"#d8b84a");L.cyl(0,-0.46,0,0.42,0.04,"#d8b84a");for(let i=0;i<8;i++){const a=i/8*6.283;L.sph(Math.cos(a)*0.42,-0.4,Math.sin(a)*0.42,0.045,"#fff1c0");}L.sph(0,-0.56,0,0.07,"#fff1c0");return -0.95;},
 book_space:L=>{book(L,0,0,0,C.blu);L.box(0,0.12,0,0.046,0.03,0.17,C.yel);return 0.28;},
 book_jokes:L=>{book(L,0,0,0,C.yel);L.box(0,0.12,0,0.046,0.03,0.17,C.red);return 0.28;},
 bookmark:L=>{L.box(0,0.006,0,0.05,0.012,0.16,C.pnk);L.sph(0,0.012,0.05,0.015,C.blk,0.4);return 0.05;},
 globe:L=>{L.cyl(0,0.03,0,0.08,0.06,C.brn);L.cyl(0,0.1,0,0.01,0.1,C.brn);L.sph(0,0.28,0,0.15,"#3f8fd0");L.sph(0.08,0.32,0.1,0.06,C.grn,0.6);L.sph(-0.09,0.24,0.08,0.05,C.grn,0.6);return 0.46;},
 shelves:wallBooks,
 plaster:L=>{L.box(0,0.006,0,0.12,0.012,0.04,"#e8c9a8");L.box(0,0.013,0,0.04,0.004,0.03,C.wht);return 0.05;},
 sticker_c:L=>{L.box(0,0.006,0,0.12,0.012,0.12,C.blu);L.sph(0,0.014,0,0.035,C.yel,0.3);return 0.06;},
 scales:L=>{L.plane(0,0,0.02,0.18,1.6,C.wht);for(let i=0;i<15;i++)L.box(-0.05,-0.7+i*0.1,0.025,i%5?0.04:0.1,0.01,0.006,C.blk);return 0.9;},
 poster:L=>{L.plane(0,0,0.02,0.6,0.8,"#f0f4f8");L.box(0,-0.02,0.03,0.3,0.36,0.03,"#7fd0ff");L.sph(-0.06,0.05,0.045,0.02,C.blk);L.sph(0.06,0.05,0.045,0.02,C.blk);L.box(0,-0.06,0.045,0.12,0.02,0.005,C.blk);return 0.5;},
 tissues:L=>{L.box(0,0.06,0,0.22,0.12,0.12,C.wht);L.box(0,0.121,0,0.1,0.006,0.03,C.blu);L.box(0,0.14,0,0.04,0.04,0.02,C.wht);return 0.18;},
 tv:L=>{L.box(0,0,0.03,1.06,0.62,0.05,C.blk);L.plane(0,0,0.06,1.0,0.56,"#3a7fd8");L.sph(-0.2,-0.03,0.07,0.09,C.yel);L.sph(0.22,0.03,0.07,0.07,C.red);L.box(0,-0.17,0.07,0.6,0.08,0.01,C.grn);return 0.4;},
 photo:L=>{frame(L,-0.26,0,0.2,0.26,"#8fc9e8");frame(L,0,0.04,0.24,0.3,"#e8c9a8");frame(L,0.27,0,0.2,0.26,"#9fd3a0");return 0.3;},
 biscuit:L=>{L.cyl(0,0.05,0,0.1,0.1,"#c43a3a");L.cyl(0,0.105,0,0.102,0.01,"#d8b84a");return 0.14;},
 kettle:L=>{L.cyl(0,0.1,0,0.1,0.2,C.sil);L.cone(0.12,0.2,0,0.03,0.12,C.sil,[0,0,-1.1]);L.box(-0.12,0.22,0,0.03,0.12,0.03,C.blk);L.box(-0.08,0.28,0,0.1,0.03,0.03,C.blk);L.cyl(0,0.21,0,0.03,0.03,C.blk);return 0.32;},
 plant_f:L=>{plant(L,0,0,1.0);return 1.1;},
 weights:L=>{for(const z of[-0.08,0.08]){L.cyl(0,0.05,z,0.012,0.32,C.sil,[0,0,Math.PI/2]);for(const x of[-0.12,0.12])L.cyl(x,0.05,z,0.05,0.05,C.blk,[0,0,Math.PI/2]);}return 0.14;},
 mat:L=>{L.box(0,0.012,0,0.6,0.024,1.7,C.pur);return 0.06;},
 water_g:L=>{L.cyl(0,0.1,0,0.035,0.2,"#4fa8ff");L.cyl(0,0.215,0,0.02,0.03,C.blk);return 0.26;},
 towel:L=>{L.cyl(0,0.06,0,0.06,0.3,C.org,[0,0,Math.PI/2]);L.cyl(0.08,0.06,0,0.062,0.03,C.wht,[0,0,Math.PI/2]);return 0.14;},
 mirror_g:L=>{mirror(L,1.6,0.9,C.blk);return 0.6;}};
/* where a thing that is not for a shelf goes: wall [x,y,z,yaw], floor [x,z,yaw], ceil [x,y,z] in each shell */
const WHERE={mirror:"wall",rail:"floor",wall:"wall",guitar:"wall",water:"floor",plant:"floor",board:"wall",chandelier:"ceil",shelves:"wall",scales:"wall",poster:"wall",photo:"wall",plant_f:"floor",mat:"floor",mirror_g:"wall"};
const SPOTS={rm_shop:{wall:[[3.76,1.6,0.4,-Math.PI/2],[-2.9,2.3,-2.98,0]],floor:[[-1.8,2.65,Math.PI],[0.9,0.6,Math.PI/2]],ceil:[[0,3.15,0.4]]},
 rm_hall:{wall:[[-4.76,1.65,-1.8,Math.PI/2],[4.76,1.65,1.6,-Math.PI/2]],floor:[[-3.6,2.9,0.3],[2.4,2.9,-0.5]],ceil:[[0,3.55,0]]},
 rm_flat:{wall:[[3.56,1.55,-1.8,-Math.PI/2],[-0.6,1.7,2.98,Math.PI]],floor:[[-1.7,1.5,0.6],[1.0,-1.9,0.3]],ceil:[[0,2.75,-0.4]]},
 rm_gym:{wall:[[4.56,1.6,2.9,-Math.PI/2],[-4.56,1.6,2.6,Math.PI/2]],floor:[[1.6,2.2,0.2],[2.6,1.0,0]],ceil:[[0,3.35,0]]}};
/* ---------- the room itself: what a barber's, a clinic, a bar looks like. Cheap: everything goes through the same instanced solids ---------- */
const DRESS={
 grocery(A,G,L){for(let r=0;r<3;r++){const y=0.4+r*0.6;for(let i=0;i<9;i++){const x=-3.4+i*0.36;if(!L.free(x,y,-2.75))continue;if(r===1)tin(L,x,y,-2.75,MIX[(i+r)%4]);else L.box(x,y+0.1,-2.75,0.22,0.2,0.16,MIX[(i*3+r)%8]);}}
  for(let r=0;r<3;r++){const y=0.35+r*0.6;for(let i=0;i<10;i++){const z=-2.3+i*0.42;if(!L.free(-3.56,y,z))continue;if(r===0)L.sph(-3.56,y+0.07,z,0.07,i%3?C.red:C.grn);else if(r===1)bottle(L,-3.56,y,z,i%2?C.wht:"#f2a33a",0.26);else L.box(-3.56,y+0.1,z,0.16,0.2,0.22,MIX[(i+5)%8]);}}
  L.box(-1.0,0.15,1.2,0.6,0.3,0.45,C.brn);for(let i=0;i<8;i++)L.sph(-1.2+(i%4)*0.14,0.36,1.1+Math.floor(i/4)*0.2,0.07,i%2?C.red:C.grn);L.box(1.0,0.08,-1.0,0.4,0.16,0.3,C.sil);},
 clothes(A,G,L){L.cyl(-1.0,1.55,0.3,0.015,2.2,C.sil,[Math.PI/2,0,0]);for(const z of[-0.8,1.4]){L.cyl(-1.0,0.78,z,0.015,1.55,C.sil);L.box(-1.0,0.02,z,0.3,0.04,0.3,C.sil);}for(let i=0;i<8;i++)L.box(-1.0,1.25,-0.6+i*0.25,0.03,0.6,0.22,MIX[(i*3)%8],Math.PI/2);
  for(let r=0;r<3;r++){const y=0.4+r*0.6;for(let i=0;i<5;i++){const x=-3.2+i*0.6;if(!L.free(x,y,-2.75))continue;for(let k=0;k<3;k++)L.box(x,y+0.03+k*0.06,-2.75,0.3,0.06,0.26,MIX[(i+k+r)%8]);}}
  for(let r=0;r<3;r++){const y=0.35+r*0.6;for(let i=0;i<5;i++){const z=-2.2+i*0.9;if(!L.free(-3.56,y,z))continue;for(let k=0;k<3;k++)L.box(-3.56,y+0.03+k*0.06,z,0.26,0.06,0.3,MIX[(i*2+k+r)%8]);}}
  L.cyl(1.1,0.9,0.9,0.14,1.8,C.gry);L.sph(1.1,1.95,0.9,0.12,C.gry);L.box(1.1,1.45,0.9,0.5,0.5,0.3,C.pnk);L.box(1.1,0.9,0.9,0.4,0.6,0.26,C.nvy);},
 sneakers(A,G,L){for(let r=0;r<3;r++){const y=0.35+r*0.6;for(let i=0;i<9;i++){const z=-2.3+i*0.42;if(L.free(-3.56,y,z))shoe(L,-3.56,y,z,MIX[(i+r*3)%8],Math.PI/2);}}
  for(let r=0;r<3;r++){const y=0.4+r*0.6;for(let i=0;i<8;i++){const x=-3.4+i*0.4;if(L.free(x,y,-2.75))shoe(L,x,y,-2.75,MIX[(i*5+r)%8],0);}}
  L.box(-0.6,0.2,-0.2,0.5,0.4,0.5,C.wht);L.box(-0.6,0.42,-0.2,0.46,0.04,0.46,C.blk);for(let i=0;i<3;i++)L.box(-0.6,0.25+i*0.1,-0.2,0.52,0.02,0.52,C.red);shoe(L,-0.6,0.44,-0.2,C.org,0.4);},
 barber(A,G,L){for(const x of[-2.6,-0.9]){L.cyl(x,0.04,-1.4,0.3,0.08,C.sil);L.cyl(x,0.3,-1.4,0.06,0.5,C.sil);L.box(x,0.6,-1.4,0.6,0.14,0.6,C.red);L.box(x,0.95,-1.7,0.6,0.6,0.12,C.red);for(const a of[-0.3,0.3])L.box(x+a,0.78,-1.4,0.08,0.06,0.5,C.blk);L.box(x,0.42,-1.05,0.36,0.04,0.2,C.sil);
   const W=at(A,x,2.1,-2.98,0);mirror(W,1.0,0.7,C.blk);for(let i=0;i<3;i++)if(L.free(x-0.3+i*0.3,1.6,-2.8))L.cyl(x-0.3+i*0.3,1.67,-2.8,0.03,0.14,MIX[i+1]);}
  L.cyl(3.35,1.1,2.55,0.1,1.2,C.wht);L.cyl(3.35,1.1,2.55,0.102,0.4,C.red);L.cyl(3.35,0.7,2.55,0.102,0.3,C.blu);L.cyl(3.35,1.75,2.55,0.11,0.1,C.sil);L.cyl(3.35,0.45,2.55,0.11,0.1,C.sil);
  L.box(1.5,1.2,-1.2,0.4,0.22,0.3,C.wht);L.cyl(1.65,1.33,-1.3,0.02,0.1,C.blk);},
 music(A,G,L){for(let r=0;r<2;r++){const y=0.4+r*0.6;for(let i=0;i<6;i++){const x=-3.3+i*0.5;if(!L.free(x,y,-2.75))continue;L.box(x,y+0.015,-2.75,0.36,0.03,0.34,C.brn);for(let k=0;k<10;k++)L.box(x-0.16+k*0.033,y+0.17,-2.75,0.012,0.32,0.32,MIX[(k*3+i+r)%8]);}}
  for(let i=0;i<3;i++){const W=at(A,-3.56,2.1,-1.6+i*1.2,Math.PI/2);SH.guitar(W);}
  for(let r=0;r<3;r++)for(let i=0;i<5;i++){const z=-2.3+i*0.42;if(L.free(-3.56,0.35+r*0.6,z))L.box(-3.56,0.35+r*0.6+0.12,z,0.26,0.24,0.26,r?MIX[(i+r)%8]:C.blk);}
  L.box(0.2,0.45,-0.8,1.2,0.1,0.4,C.blk);L.box(0.2,0.5,-0.8,1.1,0.02,0.32,C.wht);for(let i=0;i<12;i++)L.box(-0.3+i*0.055,0.52,-0.88,0.03,0.02,0.16,C.blk);for(const x of[-0.3,0.7])L.cyl(x,0.2,-0.8,0.02,0.4,C.blk);},
 diner(A,G,L){for(const[x,z]of[[-1.2,-1.2],[0.4,1.4]]){table(L,x,z,0.45,C.wht);chair(L,x-0.75,z,Math.PI/2,C.red);chair(L,x+0.75,z,-Math.PI/2,C.red);}
  L.box(4.5,0.22,1.4,0.55,0.44,2.0,C.red);L.box(4.72,0.75,1.4,0.15,0.6,2.0,C.red);
  for(let i=0;i<5;i++){const x=-1.0+i*0.5;if(!L.free(x,1.09,-2.75))continue;L.cyl(x,1.22,-2.75,0.08,0.26,"glass");L.cyl(x,1.2,-2.75,0.06,0.18,MIX[(i*2)%8]);}taps(L,1.25,1.09,-2.9);
  const W=at(A,0,2.1,-3.57,0);W.plane(0,0,0.02,2.6,0.7,C.blk);for(let i=0;i<3;i++)W.plane(-0.8+i*0.8,0,0.03,0.6,0.08,C.yel);},
 lobby(A,G,L){sofa(L,-3.7,-2.5,Math.PI/2,1.8,C.gry);plant(L,-2.6,-3.2,1.2);
  const W=at(A,0,2.2,-3.57,0);W.plane(0,0,0.02,2.2,0.6,C.nvy);W.cyl(-0.7,0,0.03,0.18,0.02,C.cyn,[Math.PI/2,0,0]);for(let i=0;i<2;i++)W.plane(0.3,0.1-i*0.2,0.03,1.0,0.07,C.wht);
  L.box(3.4,0.02,0.4,2.0,0.04,2.6,"#5a6472");L.box(0,1.15,-2.75,0.4,0.03,0.3,C.sil);L.box(0,1.3,-2.75,0.4,0.26,0.02,C.blk);},
 hotel(A,G,L){sofa(L,-3.7,-2.5,Math.PI/2,1.8,C.plum);sofa(L,2.4,-0.2,Math.PI,1.8,C.plum);
  const W=at(A,0,2.0,-3.57,0);W.box(0,0,0.03,2.0,1.0,0.06,C.brn);for(let r=0;r<4;r++)for(let i=0;i<8;i++){W.box(-0.8+i*0.23,0.35-r*0.24,0.07,0.04,0.02,0.04,"#d8b84a");W.box(-0.8+i*0.23,0.26-r*0.24,0.07,0.03,0.06,0.01,i%3?"#d8b84a":C.red);}
  L.box(2.8,0.45,-2.2,0.8,0.06,0.5,"#d8b84a");for(const x of[2.45,3.15])for(const z of[-2.4,-2.0])L.cyl(x,0.2,z,0.04,0.4,C.blk);for(const x of[2.45,3.15])L.cyl(x,1.0,-2.2,0.012,1.1,"#d8b84a");L.cyl(2.8,1.55,-2.2,0.012,0.7,"#d8b84a",[0,0,Math.PI/2]);
  L.box(2.8,0.68,-2.2,0.5,0.4,0.3,C.nvy);L.box(2.8,1.0,-2.2,0.3,0.24,0.2,C.tan);L.box(0,0.02,0.4,1.6,0.04,5.2,"#7a2a33");},
 library(A,G,L){bookcase(L,-2.9,3.4,2.2,5,0);bookcase(L,2.9,3.4,2.2,5,0);bookcase(L,-3.15,-3.42,2.2,2,0);bookcase(L,3.15,-3.42,2.2,2,0);
  for(const y of[0.9,1.5])for(let i=0;i<12;i++){const z=-2.7+i*0.21,h=0.2+((i*5)%4)*0.03;if(L.free(4.58,y,z))L.box(4.58,y+h/2,z,0.16,h,0.05,MIX[(i*3)%8]);}
  for(let i=0;i<6;i++){const x=-1.2+i*0.5;if(L.free(x,1.09,-2.75))L.box(x,1.14,-2.75,0.3,0.1,0.22,MIX[(i*3)%8]);}L.box(3.0,0.8,1.2,0.3,0.12,0.22,C.nvy);L.box(3.0,0.9,1.2,0.26,0.08,0.2,C.red);},
 clinic(A,G,L){L.box(-1.4,0.3,-0.3,0.9,0.1,2.1,C.sil);for(const x of[-1.8,-1.0])for(const z of[-1.2,0.6])L.cyl(x,0.13,z,0.03,0.26,C.sil);L.box(-1.4,0.45,-0.3,0.9,0.2,2.0,C.wht);L.box(-1.4,0.6,-1.1,0.7,0.1,0.4,"#dfeaf5");L.box(-1.4,0.6,0.1,0.9,0.1,1.2,C.cyn);
  L.cyl(-0.85,1.2,-1.3,0.012,2.4,C.sil);L.cyl(-1.4,2.42,-1.3,0.012,1.0,C.sil,[0,0,Math.PI/2]);L.box(-1.2,1.9,-1.3,0.4,1.0,0.02,"#dfeaf5");
  L.box(2.6,0.45,-3.3,1.0,0.9,0.5,"#cfe0ee");L.box(2.6,0.92,-3.3,1.02,0.04,0.52,C.sil);L.box(2.6,0.45,-3.04,0.9,0.7,0.02,"glass");for(let i=0;i<6;i++)L.cyl(2.2+(i%3)*0.4,0.3+Math.floor(i/3)*0.35,-3.3,0.04,0.12,i%2?C.wht:C.cyn);
  if(L.free(0,1.09,-2.75)){L.box(0,1.12,-2.75,0.3,0.06,0.3,C.sil);L.box(0,1.2,-2.75,0.2,0.1,0.2,C.red);L.box(0,1.21,-2.75,0.14,0.11,0.04,C.wht);L.box(0,1.21,-2.75,0.04,0.11,0.14,C.wht);}
  L.cyl(-0.4,0.03,-1.0,0.25,0.06,C.sil);L.cyl(-0.4,0.7,-1.0,0.02,1.4,C.sil);L.box(-0.4,1.42,-1.0,0.3,0.06,0.2,C.blk);},
 flat(A,G,L){L.box(-0.6,0.01,0.2,2.6,0.02,2.0,"#b8c9a4");for(const z of[-0.8,0.4])L.box(-3.0,0.55,z,0.4,0.36,0.1,C.org,Math.PI/2);for(let i=0;i<4;i++)L.box(-3.1+i*0.07,1.01,2.3,0.05,0.22,0.16,MIX[(i*3)%8]);
  L.cyl(2.3,0.02,2.4,0.12,0.04,C.blk);L.cyl(2.3,0.7,2.4,0.012,1.4,C.blk);L.cone(2.3,1.5,2.4,0.16,0.22,C.crm);L.box(-0.3,0.1,-0.6,0.3,0.14,0.14,C.blk);L.sph(-0.12,0.14,-0.6,0.07,C.blk);L.cone(-0.16,0.22,-0.65,0.025,0.05,C.blk);L.cone(-0.16,0.22,-0.55,0.025,0.05,C.blk);
  L.cyl(1.6,1.17,-2.75,0.1,0.16,"glass");for(let i=0;i<5;i++)L.sph(1.6+Math.cos(i*1.26)*0.08,1.3+(i%2)*0.04,-2.75+Math.sin(i*1.26)*0.08,0.05,MIX[(i*2+1)%8]);},
 gym(A,G,L){for(let r=0;r<2;r++)for(let i=0;i<5;i++){const z=-2.0+i*0.65,y=0.3+r*0.5;if(!L.free(-4.38,y,z))continue;L.cyl(-4.38,y+0.06,z,0.012,0.34,C.sil,[Math.PI/2,0,0]);for(const d of[-0.13,0.13])L.cyl(-4.38,y+0.06,z+d,0.05+r*0.02,0.05,C.blk,[Math.PI/2,0,0]);}
  for(let i=0;i<3;i++){L.sph(-3.3+i*0.4,0.14,2.6,0.14,C.blk);L.cyl(-3.3+i*0.4,0.32,2.6,0.08,0.08,C.blk,[Math.PI/2,0,0]);}
  L.box(-0.8,0.1,-2.4,0.8,0.2,1.8,C.blk);L.box(-0.8,0.21,-2.4,0.5,0.02,1.5,C.gry);for(const x of[-1.15,-0.45])L.cyl(x,0.7,-3.2,0.03,1.2,C.sil);L.box(-0.8,1.3,-3.2,0.8,0.3,0.1,C.blk);L.box(-0.8,1.3,-3.14,0.4,0.16,0.01,C.cyn);
  for(const x of[3.15,3.3,4.05,4.2])if(L.free(x,1.09,-2.75))bottle(L,x,1.09,-2.75,x<3.5?C.blu:C.wht,0.22);}};
/* ---------- labels and the things in place ---------- */
function label(A,text,x,y,z,ry){const t=canvas(512,96,(c,w,h)=>{c.font="700 52px system-ui,-apple-system,Helvetica,Arial";c.textAlign="center";c.textBaseline="middle";const tw=Math.min(w-8,c.measureText(text).width+44);c.fillStyle="rgba(13,17,23,.78)";c.fillRect((w-tw)/2,6,tw,h-12);c.fillStyle="#fff4d6";c.fillText(text,w/2,h/2+2,w-60);});
 const m=X.flat(t,1.4,0.2625,{alpha:1});X.place(A,m,x,y,z,ry);A.rm.own.push(m);return m;}
function thing(A,it,i,used){const sh=A.spots,hw=A.half[0],W=SPOTS[A.id],kind=WHERE[it.id]||"top",draw=SH[it.id]||SH.flyer;let ax,ay,az,yaw,lz=0.36;
 if(kind==="wall"){const q=W.wall[used.wall++%W.wall.length];[ax,ay,az,yaw]=q;lz=0.12;}else if(kind==="floor"){const q=W.floor[used.floor++%W.floor.length];ax=q[0];ay=0;az=q[1];yaw=q[2];lz=0.5;}
 else if(kind==="ceil"){const q=W.ceil[0];[ax,ay,az]=q;yaw=0;lz=0;}else{const p=sh.things[used.top++%sh.things.length];ax=p[0];az=p[1];ay=p[2];yaw=p[0]<-hw+0.7?Math.PI/2:p[0]>hw-0.7?-Math.PI/2:0;}
 const h=draw(at(A,ax,ay,az,yaw)),nx=Math.sin(yaw),nz=Math.cos(yaw);
 label(A,it.name+(it.kind==="buy"?"  "+RWMO.money(it.price):""),ax+nx*lz,ay+h+(kind==="ceil"?0:kind==="wall"?0.1:0.22),az+nz*lz,yaw);return{it,i,x:ax+nx*lz,z:az+nz*lz};}
/* staff dressed for the job: a tint over the clothes, where the people models take one */
const DRESSED={clinic:[0.72,0.92,1.3],barber:[0.42,0.42,0.48],grocery:[0.62,1.05,0.66],diner:[1.45,1.45,1.45],gym:[1.15,0.72,0.4],lobby:[0.55,0.6,0.82],hotel:[0.6,0.38,0.4],sneakers:[1.1,0.62,0.5],clothes:[0.9,0.6,0.95]};
/* what another file (adult_only/rw_rooms_adult.js) needs to add its own rooms: the shapes, the dressing, the tints and the solids */
Object.assign(O,{SH,DRESS,DRESSED,WHERE,C,MIX,at,shoe,book,bottle,tin,chair,table,sofa,mirror,frame,plant,bookcase,taps});
function fig(A,k,p,x,z,face,tint){const F=A.fake&&A.fake.fk;if(!F)return;let look=X.LOOKS[p.look%X.LOOKS.length];if(!F.by[look])look=Object.keys(F.by).find(id=>id!==RWP.ME&&!/^sg/.test(id))||null;if(!look)return;F.fig.push({k:"in:"+k,who:"in",look,x:A.ox+x,z:A.oz+z,y:A.oy,face,tint:tint||null});}
const spotOf=(A,p,i)=>{const sp=A.spots;return p.staff?sp.staff[Math.min(i,sp.staff.length-1)]:sp.folk[(i-1+sp.folk.length)%sp.folk.length];};
const DEC={
 async enter(A){const S=A.S,d=S.rmDoor;if(!d){throw new Error("no door");}const t=M.TYPES[d.type];A.rm={d,t,own:[],inst:[],mats:{},parts:new Map(),things:[],people:M.people(d),err:M.errandOf(S.rmDoors,d),talk:null};
  if(d.type!=="flat")X.sign(A,d.name,A.spots.sign,4.2);   // a home has no shop sign
  const dress=DRESS[d.type];if(dress)dress(A,null,at(A,0,0,0,0));
  const used={top:d.v>>4,wall:0,floor:0};t.items.forEach((it,i)=>{if(it.kind!=="sit")A.rm.things.push(thing(A,it,i,used));});flush(A);
  M.visit(S.rm);save(S);},
 tick(A){const P=A.rm.people,me=A.walk,tint=DRESSED[A.rm.d.type];P.forEach((p,i)=>{const q=spotOf(A,p,i);if(!q)return;if(A.rm.talk&&A.rm.talk!==p&&A.camAt&&Math.hypot(A.camAt[0]-A.ox-q[0],A.camAt[2]-A.oz-q[1])<1.0)return;const face=A.rm.talk===p?Math.atan2(me.x-A.ox-q[0],me.z-A.oz-q[1]):q[2];fig(A,"rm"+i,p,q[0],q[1],face,p.staff?tint:null);});
  if(A.camSet===A.rm.cam&&!A.S.sheet){A.camSet=null;A.rm.talk=null;}},
 acts(A){const S=A.S,L=[],R=A.rm,d=R.d,s=S.rm;if(A.sit){L.push(X.standAct(A));}
  else{let b=null,bd=1.5;for(const th of R.things){const e=Math.hypot(A.walk.x-A.ox-th.x,A.walk.z-A.oz-th.z);if(e<bd){bd=e;b=th;}}
   if(b){const it=b.it,w=S.mo.w;if(it.kind==="look")L.push({k:"look",t:"Look: "+it.name,i:IC.look||IC.note,f:()=>H.say(S,it.line)});
    else if(it.kind==="use")L.push({k:"use",t:"Use: "+it.name,i:IC.play,f:()=>{H.say(S,it.line);X.tone(520,0.08,"sine",0.05);}});
    else if(it.kind==="take")L.push(M.has(s,d,b.i)?{k:"took",t:"Taken: "+it.name,i:IC.note,f:()=>H.say(S,"Already in your bag.")}:{k:"take",t:"Take: "+it.name,i:RWMO.IC&&RWMO.IC.bag||IC.note,hot:1,f:()=>{const r=M.take(s,d,b.i);H.say(S,r==="ok"?it.line+" In the bag.":r==="full"?"Your bag is full.":"Nothing more to take.");save(S);}});
    else if(it.kind==="buy")L.push({k:"buy",t:"Buy: "+it.name+" "+RWMO.money(it.price),i:PAY,hot:1,f:()=>{const r=M.buy(s,w,d,b.i);H.say(S,r==="ok"?it.line+" In the bag.":r==="short"?"Not enough money.":r==="full"?"Your bag is full.":"Not for sale.");save(S);}});}
   const si=X.seatAt(A,A.spots.seats);if(si>=0){const q=A.spots.seats[si],sit=R.t.items.find(i=>i.kind==="sit");L.push({k:"sit",t:sit?"Sit: "+sit.name:"Sit",i:IC.sit,f:()=>{H.sit(A,q[0],q[1],q[2],q[3]);if(sit)H.say(S,sit.line);}});}
   R.people.forEach((p,i)=>{const q=spotOf(A,p,i);if(q&&X.near(A,q[0],q[1],p.staff?2.4:1.7)&&L.length<4)L.push({k:"talk"+i,t:"Talk to "+p.name,i:IC.note,hot:!!(s.err&&s.err.to===d.id)||!!(R.err&&R.err.who===p.i&&!s.err),f:()=>talk(A,p,q)});});}
  L.push({k:"bag",t:"Bag"+(s.bag.length?" ("+s.bag.reduce((a,b)=>a+b.n,0)+")":""),i:RWMO.IC&&RWMO.IC.bag||IC.note,f:()=>bag(A)});
  const g=window.RWINU&&RWINU.guardAct&&RWINU.guardAct(A);if(g)L.push(g);return L;},
 leave(A){const R=A.rm;if(!R)return;for(const m of R.own){if(m.geometry)m.geometry.dispose();if(m.material){if(m.material.map)m.material.map.dispose();m.material.dispose();}}for(const m of R.inst)m.dispose();for(const k in R.mats)R.mats[k].dispose();A.camSet=null;A.S.rmDoor=null;O.door=null;}};
for(const sh of M.SHELLS)H.DECOR[sh.id]=DEC;
/* a chat: the camera steps to the side so both of you are in the picture, and the person turns to you */
function talkCam(A,q){const me=A.walk,px=me.x-A.ox,pz=me.z-A.oz,mx=(px+q[0])/2,mz=(pz+q[1])/2,D=2.9,FOV=52;let dx=q[0]-px,dz=q[1]-pz;const m=Math.hypot(dx,dz)||1;dx/=m;dz/=m;
 const hw=A.half[0],hd=A.half[1],pick=s=>[mx+(-dz)*s*D,mz+dx*s*D],inside=p=>Math.abs(p[0])<hw-0.25&&p[1]>-hd+0.25&&p[1]<hd+3.3;
 const others=A.rm.people.map((p,i)=>p===A.rm.talk?null:spotOf(A,p,i)).filter(Boolean),cost=c=>{let k=inside(c)?0:10;for(const o of others){const ex=o[0]-c[0],ez=o[1]-c[1],t=Math.max(0,Math.min(1,(ex*(mx-c[0])+ez*(mz-c[1]))/(D*D))),e=Math.hypot(ex-t*(mx-c[0]),ez-t*(mz-c[1]));if(e<0.9)k+=1;}return k;};   // not through a wall, and not with someone else in the way
 const sg=cost(pick(-1))<cost(pick(1))?-1:1,rx=dx*sg,rz=dz*sg;   // which side, and the camera's right seen from above
 return(A2,asp)=>{const sh=$("rwSheet"),rc=sh&&{left:sh.offsetLeft,top:sh.offsetTop,width:sh.offsetWidth},W=innerWidth,Hh=innerHeight;let kx=0.5,ky=0.5;   // where the two of you should be on the screen: the middle of what the sheet leaves free
  let av=1;if(rc&&rc.width>0){if(rc.left>W*0.4&&rc.left<W){kx=rc.left/(2*W);av=rc.left/W;}else if(rc.top>Hh*0.2&&rc.top<Hh)ky=rc.top/(2*Hh);}
  const need=m/2+0.55,as=(asp||1)*av,D2=Math.min(4.6,Math.max(D,need/(Math.tan(FOV/2*Math.PI/180)*as))),c=[mx+(-dz)*sg*D2,mz+dx*sg*D2];   // a narrow view steps back, and opens the lens wider, so both of you fit
  const fov=Math.max(FOV,Math.min(75,2*Math.atan(need/(D2*as))*180/Math.PI)),T2=Math.tan(fov/2*Math.PI/180);
  const sx=(1-2*kx)*D2*T2*(asp||1),sy=(1-2*ky)*D2*T2;return[A.ox+c[0],A.oy+1.6,A.oz+c[1],A.ox+mx+rx*sx,A.oy+1.15-sy,A.oz+mz+rz*sx,fov];};}
function talk(A,p,q){const S=A.S,s=S.rm,d=A.rm.d,again=M.meet(s,d,p.i);let said=null,reply="";A.rm.talk=p;A.rm.cam=A.camSet=talkCam(A,q);A.camAt=null;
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
