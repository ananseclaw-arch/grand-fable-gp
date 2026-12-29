/* rw_town.js - "My city" (job 1225-0917): the build screen and everything that joins the player's own streets to the game: save, map, GPS, sign at the gate, shops that earn.
   Rules: rw_town_sim.js. Drawing: rw_town_art.js. Words and prices: RW_PACK.town. Switch: town in rw_version.js.
   There are no timers and nothing is taken away while the player is somewhere else. */
(function(){"use strict";
if(!window.RWT||!window.RWTA||!window.RW_PACK||!RW_PACK.town||!RW.on("town"))return;
const D={v:1,may:()=>true},TW=RWT,A=RWTA,CF=RW_PACK.town,X=CF.words,$=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]),hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v;window.RWTD=D;
const wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};},money=n=>RWMO.money(n);
const sv=(d,w)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IC={build:sv("M4 20h16M6 20V9l6-4 6 4v11M10 20v-5h4v5M9.500 11h1M13.500 11h1"),undo:sv("M8.500 5L4 9.500 8.500 14M4 9.500h10a5 5 0 0 1 0 10h-3",2.2),turn:sv("M19 12a7 7 0 1 1-2.200-5.100M19.500 3.500v4.200h-4.200",2.2),move:sv("M12 3v18M3 12h18M12 3l-2.500 2.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500",1.9),bin:sv("M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5.500M13.500 11v5.500"),plus:sv("M12 5v14M5 12h14",2.6),minus:sv("M5 12h14",2.6),x:sv("M6 6l12 12M18 6L6 18",2.4),hand:sv("M8 13V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8.500a6 6 0 0 1-6 6c-3 0-4.300-1.500-5.800-4.200L3.800 13.500a1.500 1.500 0 0 1 2.500-1.600z",1.8),more:sv("M12 6h.01M12 12h.01M12 18h.01",3.4)};
const T=D.T={done:"Drive",doneW:"Walk",undo:"Undo",turn:"Turn",move:"Move",rem:"Remove",look:"Select",zin:"Closer",zout:"Further away",more:"More",clear:"Start again from empty",clearQ:"Start again from empty?",keep:"Keep it",ppl:"People",earn:"Shops +# a minute",earn0:"No shops yet",
 hint:{road:"Drag to lay a road. It starts at the gate.",lamp:"Tap or drag along a road.",tree:"Tap or drag along a road.",place:"Tap the place for it.",rem:"Tap what should go, or drag along a road.",look:"Tap a building to turn, move or remove it. Drag to look around.",sel:"Drag it to a new place, or use the buttons.",moving:"Tap the new place."},
 busy:"Something is already there",wide:"Roads need a little space between them",gate:"The gate road always stays",road:"That goes on a road",short:"You need # more",out:"That is outside your land",noturn:"There is no room to turn it",loose:"A road does not reach the gate yet",off:"A building has no road yet",back:"# back",sign:"",wait:"Finish what you are doing first"};
(function mix(a,b){for(const k in b)if(b[k]&&typeof b[k]==="object"&&a[k])mix(a[k],b[k]);else a[k]=b[k];})(T,X.ui||{});
const GX=TW.RECT[2],GZ=TW.GATES[1].z,KIDS=!RWMO.CFG.sign;

/* ================= into the world and out again ================= */
wrapF(RWMO,"init",(g,a)=>{const S=a[0];g.apply(RWMO,a);if(!S.mo.w)return;S.tw=TW.load(RWMO.read().tw,CF,S.mo.w);S.tq={at:0,g:null,spin:[]};});
const save=S=>{S.tq.dirty=0;RW.save({tw:TW.dump(S.tw),m:S.mo.w});};
wrapF(RWMO,"keep",(g,a)=>{g.apply(RWMO,a);if(a[0].tw)save(a[0]);});
wrapF(RWMO,"stop",(g,a)=>{const S=a[0];if(S.tw){if(S.tb)TW.end(S.tw);save(S);}g.apply(RWMO,a);});
/* the old city is drawn from the old streets; the player's own streets join right after that and before any car or person is placed */
wrapF(RWL,"build",(g,a)=>{const S=a[0],r=g.apply(RWL,a);if(S.tw)try{TW.apply(S.W,S.tw);draw(S);}catch(e){S.errors.push("town: "+(e&&e.message));console.error(e);TW.clear(S.W);S.tw=null;}return r;});

/* everything that is drawn: ground and streets again after each touch, the buildings only when one of them changed */
const kill=(S,G)=>{if(!G)return;S.scene.remove(G);G.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.userData.own)o.material.map&&o.material.map.dispose(),o.material.dispose();});};
function draw(S){const t=S.tw,q=S.tq,ik=t.items.map(i=>i.k+i.c+"."+i.t).join();t._A=TW.armsAll(t);t.furn=TW.things(t);
 {const B=A.batches(),G=new THREE.Group();G.name="rwTown";A.roads(S,t,B);A.pads(S,t,B);A.flush(S,B,G,false);S.scene.add(G);kill(S,q.g);q.g=G;}
 if(q.ik!==ik){q.ik=ik;const B=A.batches(),G=new THREE.Group();G.name="rwTownB";for(const it of t.items)A.item(S,it,B);A.flush(S,B,G,true);q.spin=[];for(const it of t.items)if(it.k==="wheel"){const w=A.wheel(S,it);q.spin.push(w);G.add(w);}S.scene.add(G);kill(S,q.b);q.b=G;}
 const gk=TW.GATES.map(g=>t.road[TW.id(TW.NC-1,g.r)]).join("");if(q.gk!==gk){q.gk=gk;A.cut(S,TW.GATES.filter(g=>t.road[TW.id(TW.NC-1,g.r)]).map(g=>[-1225.3,g.z-13,-1203.9,g.z+13]));}
 // lamps, trees and benches go into the same pool as those of the city
 if(S.fh){for(const[k,L]of S.fh.m){const n=L.filter(f=>!f.tw);if(n.length)S.fh.m.set(k,n);else S.fh.m.delete(k);}for(const f of t.furn){f._l=Y0;f._r=hs(f.x,f.z);S.fh.add(f,f.x,f.z,f.x,f.z);}S.furnAt=null;}
 if(!q.sign)sign(S);}
const Y0=0.15,hs=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
if(window.RWR)wrapF(RWR,"furniture",(g,a)=>{/* the small extras beside lamps are only for the old city */const W=a[0].W,F=W.furn;W.furn=F.filter(f=>!f.tw);try{return g.apply(RWR,a);}finally{W.furn=F;}});
function sign(S){const c=document.createElement("canvas");c.width=512;c.height=160;const x=c.getContext("2d");x.fillStyle="#20362f";x.fillRect(0,0,512,160);x.strokeStyle="#d9d3c5";x.lineWidth=7;x.strokeRect(9,9,494,142);x.fillStyle="#f4f1ea";x.font="600 80px Georgia,serif";x.textAlign="center";x.textBaseline="middle";x.fillText(X.name,256,84,440);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
 const G=new THREE.Group(),m=S.X?S.X.wp(S,S.rstd({map:t,roughness:0.6}),{key:"twsign"}):new THREE.MeshLambertMaterial({map:t});m.userData.lin=1;for(const s of[1,-1]){const q=new THREE.Mesh(new THREE.PlaneGeometry(5,1.560),m);q.position.set(0,2.5,s*0.09);q.rotation.y=s>0?0:Math.PI;G.add(q);}const B=A.batches(),p=A.pen(B,[0,0],0);p.box(-2.55,1.66,-0.08,2.55,3.340,0.08,"#8f8878",0,1);for(const u of[-2.300,2.300])p.box(u-0.09,0.1,-0.09,u+0.09,1.700,0.09,"#6b665a");A.flush(S,B,G,true);G.position.set(-1217,0,GZ-11.200);G.rotation.y=-0.700+Math.PI/2+0.700;S.scene.add(G);S.tq.sign=G;}

/* ================= while driving ================= */
wrapF(RWS,"trafficStep",(g,a)=>{const S=RW.S;if(S&&S.tw&&a[0]===S.TR){TW.unjam(S.W,S.TR,a[2],S.car);const n=TW.earn(S.tw,a[2]);if(n){S.tq.made=(S.tq.made||0)+n;if(++S.tq.at%3===0)save(S);}}return g.apply(RWS,a);});
wrapF(RWS,"districtAt",(g,a)=>{const S=RW.S;return S&&S.tw&&TW.inside(a[1],a[2],4)?{id:"town",name:X.name}:g.apply(RWS,a);});
RWMO.acts.push((S,m)=>{if(!S.tw||S.tb||!D.may(S))return null;const near=hyp(m.x+1217,m.z-GZ)<15,in_=TW.inside(m.x,m.z,2);if(!near&&!in_)return null;if(S.mode!=="walk"){if(Math.abs(S.car.v)>0.5){S.tq.st=S.t;return null;}if(S.t-(S.tq.st||0)<1.2)return null;}return{k:"town",t:X.build,i:IC.build,f:()=>D.open(S)};});

/* ================= map and GPS ================= */
function spots(S){const t=S.tw,o=[],seen={},gate=RWS.nearestLanePoint(S.W,-1221,GZ,{yaw:-Math.PI/2});o.push({id:"town",name:X.name,kind:"home",x:gate?gate.x:-1217,z:gate?gate.z:GZ,yaw:gate?gate.yaw:-Math.PI/2,line:X.line,key:(X.name+" "+X.line).toLowerCase()});
 for(const it of t.items){const K=TW.KIT[it.k];if(K.kind==="home"||it.k==="wood"||seen[it.k])continue;const k=TW.kerb(S.W,t,it);if(!k)continue;seen[it.k]=1;const n=X.item[it.k];o.push(Object.assign({id:"tw_"+it.k,name:n,kind:K.kind==="shop"?"shop":"place",line:X.name,key:(n+" "+X.name).toLowerCase()},k));}return o;}
wrapF(RWMO,"list",(g,a)=>{const S=a[0],L=g.apply(RWMO,a);if(S.tw&&!L._tw){L._tw=1;for(const p of spots(S))L.push(p);}return L;});
wrapF(RWMO,"mapOpen",(g,a)=>{g.apply(RWMO,a);const S=a[0],P2=a[1];if(!S.tw||!S.mo.gps)return;const p=RWMO.byId(S,"town"),pins=$("rwPins"),pl=$("rwPlaces");if(!p)return;const q=P2((TW.RECT[0]+TW.RECT[2])/2,GZ);pins.insertAdjacentHTML("beforeend",'<button class="rw-pin mo-pin" data-mo="town" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px" aria-label="'+E(X.name)+'"><i>'+IC.build+'</i></button>');pins.lastElementChild.onclick=()=>RWMO.card(S,RWMO.byId(S,"town"));if(pl){const b=document.createElement("button");b.dataset.mo="town";b.textContent=X.name;b.onclick=()=>RWMO.card(S,RWMO.byId(S,"town"));pl.insertBefore(b,pl.children[1]||null);}});
wrapF(RWMO,"card",(g,a)=>{const r=g.apply(RWMO,a),S=a[0],p=a[1];if(S.tw&&p&&p.id==="town"&&D.may(S)){const sh=$("rwSheet"),b=document.createElement("button");b.className="rw-btn";b.id="twGo";b.style.cssText="width:100%;margin-top:10px";b.textContent=X.build;b.onclick=()=>{sh.style.zIndex="";RWUI.mapClose(S);D.open(S);};sh.appendChild(b);}return r;});
wrapF(RWUI,"mapPrep",(g,a)=>{const r=g.apply(RWUI,a),S=a[0];if(S.tw)mapDraw(S);return r;});
function mapDraw(S){const t=S.tw,x=S.mapImg.getContext("2d"),B=S.M.bounds,K=S.mapK,R=(c,x0,z0,x1,z1)=>{x.fillStyle=c;x.fillRect((x0-B[0])*K,(z0-B[1])*K,(x1-x0)*K,(z1-z0)*K);};x.globalAlpha=1;R("#48573f",TW.RECT[0],TW.RECT[1],TW.RECT[2],TW.RECT[3]);
 for(const it of t.items){const k=TW.KIT[it.k],m=TW.mid(it),s=TW.size(it.k,it.t);R(k.g==="g"?"#4f7a3c":"#6a6e74",m[0]-s[0]*13,m[1]-s[1]*13,m[0]+s[0]*13,m[1]+s[1]*13);const f=(q,h)=>{const p=TW.at(it,q[0],q[1]),w=it.t&1?h[1]:h[0],d=it.t&1?h[0]:h[1];R("#3e4248",p[0]-w,p[1]-d,p[0]+w,p[1]+d);};for(const q of k.box||[])f(q,[q[2],q[3]]);for(const q of k.round||[]){const p=TW.at(it,q[0],q[1]);x.fillStyle=it.k==="lake"||it.k==="fountain"?"#3d6f99":"#3e4248";x.beginPath();x.arc((p[0]-B[0])*K,(p[1]-B[1])*K,q[2]*K,0,7);x.fill();}}
 const AR=t._A||TW.armsAll(t);for(let c=0;c<TW.N;c++)if(t.road[c]){const u=TW.cx(c),v=TW.cz(c),h=4.6,e=13.3;R("#d6d6d2",u-(AR[c]&4?e:h),v-h,u+(AR[c]&1?e:h),v+h);R("#d6d6d2",u-h,v-(AR[c]&8?e:h),u+h,v+(AR[c]&2?e:h));if(TW.gateOf(c))R("#d6d6d2",u,v-h,-1200,v+h);}}

/* ================= the build screen ================= */
const PIC=k=>GP_RW.dir+"town/"+k+".webp?v="+GP_RW.v;
D.open=function(S){if(S.tb||!S.tw)return false;if(S.sheet)RWUI.closeSheet(S);if(S.release)S.release();S.keys.clear();const t=S.tw,me=RWMO.me(S);
 const b=S.tb={tab:"road",tool:"road",sel:0,moving:0,ver:t.ver,ptr:new Map(),z:null,x:0,zc:0,fov:S.cam.fov,near:S.cam.near,sh:null,hov:null,far:hyp(me.x+1217,me.z-GZ)>330&&!TW.inside(me.x,me.z,40)};
 // look at what is already there
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let c=0;c<TW.N;c++)if(t.road[c]||t.occ[c]){x0=Math.min(x0,TW.cx(c));x1=Math.max(x1,TW.cx(c));z0=Math.min(z0,TW.cz(c));z1=Math.max(z1,TW.cz(c));}
 b.x=x1-x0<60?TW.RECT[2]-(wide()?70:34):(x0+x1)/2;b.zc=(z0+z1)/2;b.z=cl(Math.max(150,(z1-z0)*1.15,(x1-x0)*1.5),110,360);if(TW.inside(me.x,me.z,0)&&z1-z0>170){b.x=me.x;b.zc=me.z;b.z=190;}
 if(S.sun&&S.sun.castShadow){const c=S.sun.shadow.camera;b.sh=[c.left,c.right,c.top,c.bottom];b.sb=[S.sun.shadow.bias,S.sun.shadow.normalBias];}
 S.camLock=true;S.paused=true;S.mapOn=false;try{GPA.stopEngine();}catch(e){}
 const rw=$("rw");rw.classList.add("tw-on");document.body.classList.add("tw-body");overlay(S);ui(S);aim(S);tool(S,"road");return true;};
D.close=function(S,drive){const b=S.tb,t=S.tw;if(!b)return;TW.end(t);const ch=t.ver!==b.ver;S.tb=null;const el=$("tw");if(el)el.remove();$("rw").classList.remove("tw-on");document.body.classList.remove("tw-body");for(const o of b.ov||[]){S.scene.remove(o);o.geometry.dispose();o.material.dispose();}
 if(ch){TW.evict(S.W,S.TR,S.PD);TW.apply(S.W,t);/* the driving help still held the old line */S.car.guide=null;draw(S);RWUI.mapPrep(S);if(S.mo)S.mo.list=null;if(S.nav&&/^tw_|^town$/.test(S.nav.id||""))RW.driveTo(null);free(S);}
 TW.forget(t);save(S);if(b.sh){const c=S.sun.shadow.camera;[c.left,c.right,c.top,c.bottom]=b.sh;[S.sun.shadow.bias,S.sun.shadow.normalBias]=b.sb;c.updateProjectionMatrix();}
 S.cam.clearViewOffset();S.cam.fov=b.fov;S.cam.near=b.near;S.cam.updateProjectionMatrix();S.camLock=false;S.paused=false;S.furnAt=null;S.last=null;
 if(b.far&&drive){const p=RWMO.byId(S,"town");RWUI.goThere(S,p);}else{const m=RWMO.me(S);S.cam.position.set(m.x-Math.sin(m.yaw)*9,5,m.z-Math.cos(m.yaw)*9);if(S.mode==="drive")try{GPA.startEngine();}catch(e){}}};
/* the land has changed under the car or the feet: back to the nearest street */
function free(S){const c=S.car,W=S.W,L=RWS.RW_CARS[c.id];if(TW.inside(c.x,c.z,26)){const p=Math.sin(c.yaw)*L.len*0.35,q=Math.cos(c.yaw)*L.len*0.35;if([-1,0,1].some(k=>RWS.surfaceAt(W,c.x+p*k,c.z+q*k)!=="road"||RWS.blockedAt(W,c.x+p*k,c.z+q*k,L.w/2))){const l=RWS.nearestLanePoint(W,c.x,c.z,{noHwy:true});if(l){Object.assign(c,{x:l.x,z:l.z,yaw:l.yaw,v:0,yawRate:0,stuck:false,stuckT:0,rev:false,pin:null,stuckX:null,ck:null,vc:null,aidA:null,guide:null,thin:false});S.cy=c.yaw;}}}
 const w=S.walk;if(S.mode==="walk"&&w&&!(window.RWJD&&RWJD.up(S))&&TW.inside(w.x,w.z,2)&&RWS.blockedAt(W,w.x,w.z,0.4)){const l=RWS.nearestLanePoint(W,w.x,w.z,{noHwy:true});if(l){w.x=l.x-Math.cos(l.yaw)*4.4;w.z=l.z+Math.sin(l.yaw)*4.4;w.yaw=l.yaw;w.v=0;S.cy=l.yaw;}}}

/* ---------- camera: tilted, north at the top; on a wide screen the avenue is at the bottom instead, because the land is long ---------- */
const wide=()=>innerWidth>innerHeight*1.05,TILT=0.98;
function aim(S){const b=S.tb,c=S.cam,w=wide(),f=w?[-1,0]:[0,-1],tr=$("twTray"),h=innerHeight,ins=tr?tr.getBoundingClientRect():null,sm=h<=500,low=ins&&!sm?h-ins.top:0,hi=sm?0:64,sx=ins&&sm?Math.round((innerWidth-ins.left)/2):0;b.f=f;b.z=cl(b.z,58,390);const R=TW.RECT;b.x=cl(b.x,R[0]+10,R[2]+24);b.zc=cl(b.zc,R[1]+10,R[3]-10);
 const d=b.z;c.fov=c.aspect>1?38:50;c.near=2;c.position.set(b.x-f[0]*d*Math.cos(TILT),d*Math.sin(TILT),b.zc-f[1]*d*Math.cos(TILT));c.lookAt(b.x,0,b.zc);c.setViewOffset(innerWidth,h,sx,Math.round((low-hi)/2),innerWidth,h);c.updateMatrixWorld();}
const RAY=new THREE.Raycaster(),V2=new THREE.Vector2(),V3=new THREE.Vector3(),PL=new THREE.Plane(new THREE.Vector3(0,1,0),0);
/* what is under the finger: the ground, and the building whose block the line of sight goes through first */
function pick(S,px,py){const r=S.cv.getBoundingClientRect();RAY.setFromCamera(V2.set((px-r.left)/r.width*2-1,1-(py-r.top)/r.height*2),S.cam);const o=RAY.ray.origin,d=RAY.ray.direction,h=RAY.ray.intersectPlane(PL,V3);if(!h)return null;let best=null,bt=1e9;const x=h.x,z=h.z;
 for(const it of S.tw.items){const m=TW.mid(it),s=TW.size(it.k,it.t),ht=Math.min(TW.KIT[it.k].h,TW.KIT[it.k].h>30?TW.KIT[it.k].h*0.9:99),lo=[m[0]-s[0]*11,0,m[1]-s[1]*11],hi=[m[0]+s[0]*11,ht,m[1]+s[1]*11];let a=0,e=1e9;for(const[i,k]of[[0,"x"],[1,"y"],[2,"z"]]){const q=1/(d[k]||1e-9),u=(lo[i]-o[k])*q,v=(hi[i]-o[k])*q;a=Math.max(a,Math.min(u,v));e=Math.min(e,Math.max(u,v));}if(a<=e&&a<bt){bt=a;best=it;}}
 return{x,z,c:TW.cellAt(x,z),it:best};}

/* ---------- the grid and the coloured squares ---------- */
function overlay(S){const b=S.tb,R=TW.RECT,P=[];for(let i=0;i<=TW.NC;i++)P.push(R[0]+i*TW.C,0,R[1],R[0]+i*TW.C,0,R[3]);for(let j=0;j<=TW.NR;j++)P.push(R[0],0,R[1]+j*TW.C,R[2],0,R[1]+j*TW.C);const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));
 const grid=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.26,depthWrite:false}));grid.position.y=0.2;grid.renderOrder=9;const sq=(c,o,n)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthTest:n!==1,depthWrite:false}));m.renderOrder=10;m.visible=false;m.position.y=0.26;return m;};
 b.grid=grid;b.sq=sq(0xffffff,0.34);b.ss=sq(0xff8c00,0.42,1);const tri=new THREE.BufferGeometry();tri.setAttribute("position",new THREE.Float32BufferAttribute([-4,0,0,4,0,0,0,0,5],3));b.ar=new THREE.Mesh(tri,new THREE.MeshBasicMaterial({color:0xff8c00,transparent:true,opacity:0.95,depthTest:false,side:THREE.DoubleSide}));b.ar.renderOrder=11;b.ar.visible=false;b.ov=[grid,b.sq,b.ss,b.ar];b.ov.forEach(o=>{o.material.userData.lin=1;o.material.toneMapped=false;S.scene.add(o);});}
function square(m,c,s){m.visible=c!=null;if(c==null)return;m.scale.set(s[0]*TW.C-0.8,1,s[1]*TW.C-0.8);m.position.x=TW.cx(c)+(s[0]-1)*13;m.position.z=TW.cz(c)+(s[1]-1)*13;}
const GOOD=0x7fd18c,BAD=0xe0503c;
/* where the thing in the hand would go */
function ghost(S,h){const b=S.tb,t=S.tw,m=b.sq;if(!h||h.c<0){m.visible=false;return;}const k=b.moving?(t.items.find(i=>i.id===b.sel)||{}).k:b.tool,mv=b.moving?t.items.find(i=>i.id===b.sel):null;
 if(mv){const p=TW.fit(t,mv.k,h.c,mv.t,mv.id);m.material.color.setHex(p==null?BAD:GOOD);square(m,p==null?h.c:p,p==null?[1,1]:TW.size(mv.k,mv.t));return;}
 if(TW.KIT[k]){if(h.it){m.visible=false;return;}const f=TW.faceRoad(t,k,h.c,0);m.material.color.setHex(f?GOOD:BAD);square(m,f?f.c:h.c,f?TW.size(k,f.t):[1,1]);return;}
 if(k==="road"){m.material.color.setHex(t.road[h.c]||TW.canRoad(t,h.c)==="ok"?GOOD:BAD);square(m,h.c,[1,1]);return;}if(k==="lamp"||k==="tree"){m.material.color.setHex(t.road[h.c]?GOOD:BAD);square(m,h.c,[1,1]);return;}if(k==="rem"){m.material.color.setHex(BAD);const it=h.it;square(m,it?it.c:h.c,it?TW.size(it.k,it.t):[1,1]);return;}m.visible=false;}

/* ---------- after a change ---------- */
function redraw(S){draw(S);S.tq.dirty=1;S.tq.dt=performance.now();refresh(S);}
function refresh(S){const b=S.tb,t=S.tw,w=t.w;if(!b)return;const s=TW.stats(t);$("twBal").innerHTML=(KIDS?RWMO.IC.coin:"")+money(w.c);$("twSt").innerHTML='<span>'+T.ppl+' <b>'+s.ppl+'</b></span><span>'+(s.shops?T.earn.replace("+#","#").replace("#","<b>+"+(RWMO.CFG.sign+Math.round(s.rate*10)/10)+"</b>"):T.earn0)+'</span>';$("twUndo").disabled=!t.undo.length;
 document.querySelectorAll("#twTiles [data-k]").forEach(e=>{const c=TW.cost(t,e.dataset.k);e.classList.toggle("low",c>w.c);});
 const it=t.items.find(i=>i.id===b.sel);if(!it)b.sel=0;square(b.ss,it?it.c:null,it&&TW.size(it.k,it.t));b.ar.visible=!!it;if(it){const s2=TW.size(it.k,it.t),m=TW.mid(it),a=it.t*Math.PI/2,o=(it.t&1?s2[0]:s2[1])*13-7;b.ar.position.set(m[0]+Math.sin(a)*o,0.3,m[1]+Math.cos(a)*o);b.ar.rotation.y=a;}
 const bar=$("twSel");bar.classList.toggle("on",!!it);if(it){$("twSelN").textContent=X.item[it.k];$("twRm").querySelector("small").textContent=TW.back(t,it.k)?T.back.replace("#",money(TW.back(t,it.k))):"";$("twMv").classList.toggle("on",!!b.moving);}hint(S);b.s=s;}
function hint(S,msg,bad){const b=S.tb,e=$("twHint");if(!e)return;clearTimeout(b.ht);if(msg){e.textContent=msg;e.className=bad?"bad":"";b.ht=setTimeout(()=>{if(S.tb===b)hint(S);},2600);return;}const s=b.s||TW.stats(S.tw);e.className="";e.textContent=b.moving?T.hint.moving:b.sel?T.hint.sel:s.loose?T.loose:s.off?T.off:T.hint[TW.KIT[b.tool]?"place":b.tool];e.classList.toggle("note",!b.moving&&!b.sel&&!!(s.loose||s.off));}
const WHY=(S,r,k)=>{const t=S.tw;if(r==="ok"||r==="same")return;hint(S,r==="short"?T.short.replace("#",money(TW.cost(t,k)-t.w.c)):T[r]||T.busy,true);};
function tool(S,k){const b=S.tb;b.tool=k;b.moving=0;if(k!=="look")b.sel=0;document.querySelectorAll("#twTiles [data-k]").forEach(e=>e.setAttribute("aria-pressed",String(e.dataset.k===k)));for(const[id,q]of[["twLook","look"],["twRem","rem"]])$(id).setAttribute("aria-pressed",String(q===k));b.sq.visible=false;refresh(S);}
function tab(S,k){const b=S.tb;b.tab=k;document.querySelectorAll("#twTabs button").forEach(e=>{const on=e.dataset.t===k;e.classList.toggle("on",on);e.setAttribute("aria-selected",String(on));});const L=TW.TABS[k];$("twTiles").innerHTML=L.map(q=>{const c=TW.cost(S.tw,q);return'<button data-k="'+q+'" aria-pressed="false"><img src="'+PIC(q)+'" alt="" draggable="false" onerror="this.style.visibility=\'hidden\'"><b>'+E(X.item[q])+'</b><small>'+(c?money(c):"Free")+'</small></button>';}).join("");$("twTiles").scrollLeft=0;tool(S,L[0]);}

/* ---------- fingers ---------- */
const PAINT={road:1,lamp:1,tree:1,rem:1};
function paint(S,c,h,tap){const b=S.tb,t=S.tw;if(c<0){return"out";}const k=b.tool;if(k==="road")return TW.road(t,c,true);if(k==="lamp"||k==="tree"){const r=TW.deco(t,k,c,true);return r==="same"&&tap?TW.deco(t,k,c,false):r;}
 if(tap&&h&&h.it)return TW.remove(t,h.it.id);if(t.occ[c]&&!tap)return"same";const it=TW.itemAt(t,c);if(it)return TW.remove(t,it.id);if(t.road[c])return TW.road(t,c,false);return"same";}
/* from cell to cell in straight steps, so a quick drag never leaves a gap or a corner that does not join */
function line(S,a,z){const o=[];let x=a%TW.NC,y=Math.floor(a/TW.NC);const X1=z%TW.NC,Y1=Math.floor(z/TW.NC);while(x!==X1||y!==Y1){if(Math.abs(X1-x)>=Math.abs(Y1-y))x+=Math.sign(X1-x);else y+=Math.sign(Y1-y);o.push(TW.id(x,y));}return o;}
function stroke(S,h,tap){const b=S.tb,g=b.g,t=S.tw;let bad=null;const v=t.ver,go=c=>{const r=paint(S,c,h,tap);if(r!=="ok"&&r!=="same")bad=r;};if(g.last==null){if(h.c>=0){go(h.c);g.last=h.c;}else bad="out";}else if(h.c>=0&&h.c!==g.last){for(const c of line(S,g.last,h.c))go(c);g.last=h.c;}if(t.ver!==v)redraw(S);if(bad)WHY(S,bad,b.tool);}
function tapAt(S,px,py){const b=S.tb,t=S.tw,h=pick(S,px,py);if(!h)return;
 if(b.moving){const it=t.items.find(i=>i.id===b.sel),r=h.c<0?"out":TW.move(t,b.sel,h.c);if(r==="ok"||r==="same"){b.moving=0;b.sq.visible=false;redraw(S);}else WHY(S,r,it&&it.k);return;}
 if(b.tool==="look"){b.sel=h.it?h.it.id:0;refresh(S);return;}
 if(TW.KIT[b.tool]){if(h.it){b.sel=h.it.id;refresh(S);return;}if(h.c<0){hint(S,T.out,true);return;}const r=TW.place(t,b.tool,h.c);if(r==="ok"){b.sel=t.last;b.sq.visible=false;redraw(S);}else WHY(S,r==="busy"&&TW.canRoad(t,h.c)!=="busy"&&!t.road[h.c]?"busy":r,b.tool);return;}
 TW.begin(t);b.g={last:null};stroke(S,h,true);TW.end(t);b.g=null;refresh(S);}
function mid2(m){const v=[...m.values()];return{x:(v[0].x+v[1].x)/2,y:(v[0].y+v[1].y)/2,d:hyp(v[0].x-v[1].x,v[0].y-v[1].y)};}
/* the ground point that was under the finger stays under it */
function drag(S,x0,y0,x1,y1){const b=S.tb,a=pick(S,x0,y0),c=pick(S,x1,y1);if(!a||!c)return;const dx=cl(a.x-c.x,-60,60),dz=cl(a.z-c.z,-60,60);b.x+=dx;b.zc+=dz;aim(S);}
function zoom(S,k,x,y){const b=S.tb,a=x==null?null:pick(S,x,y);b.z=cl(b.z*k,58,390);aim(S);if(a){const c=pick(S,x,y);if(c){b.x+=cl(a.x-c.x,-60,60);b.zc+=cl(a.z-c.z,-60,60);aim(S);}}}
function hands(S){const b=S.tb,el=$("twPad"),P=b.ptr,on=(t,f)=>el.addEventListener(t,f,{passive:false});on("touchstart",e=>{if(e.cancelable)e.preventDefault();});on("contextmenu",e=>e.preventDefault());
 on("pointerdown",e=>{if(S.tb!==b||S.sheet)return;e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch(x){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(P.size===1){const h=pick(S,e.clientX,e.clientY),pan=e.pointerType==="mouse"&&e.button>0;b.g={x:e.clientX,y:e.clientY,last:null,k:pan?"pan":b.sel&&!b.moving&&h&&h.it&&h.it.id===b.sel?"carry":PAINT[b.tool]&&!b.moving?"paint":"pan",mv:0};if(h&&!pan)ghost(S,h);}
  else if(P.size===2){/* a second finger: it was a look around, not a touch */const g=b.g;if(g&&g.on){TW.end(S.tw);if(performance.now()-g.t0<260){TW.undo(S.tw);redraw(S);}}b.sq.visible=false;b.g={k:"two",m:mid2(P)};}});
 on("pointermove",e=>{const p=P.get(e.pointerId);if(!p){if(e.pointerType==="mouse"&&S.tb===b)ghost(S,pick(S,e.clientX,e.clientY));return;}const x0=p.x,y0=p.y;p.x=e.clientX;p.y=e.clientY;const g=b.g;if(!g)return;
  if(g.k==="two"){if(P.size<2)return;const m=mid2(P);drag(S,g.m.x,g.m.y,m.x,m.y);if(m.d>20&&g.m.d>20)zoom(S,g.m.d/m.d,m.x,m.y);g.m=m;return;}
  if(!g.mv&&hyp(p.x-g.x,p.y-g.y)<9)return;const h=pick(S,p.x,p.y);
  if(g.k==="paint"){if(!g.on){g.on=1;g.t0=performance.now();TW.begin(S.tw);const h0=pick(S,g.x,g.y);if(h0)stroke(S,h0,false);}if(h){stroke(S,h,false);ghost(S,h);}}
  else if(g.k==="carry"){if(!g.on){g.on=1;TW.begin(S.tw);}if(h&&h.c>=0){const r=TW.move(S.tw,b.sel,h.c);if(r==="ok")redraw(S);else if(r!=="same")WHY(S,r);}}
  else{drag(S,g.mv?x0:g.x,g.mv?y0:g.y,p.x,p.y);b.sq.visible=false;}g.mv=1;});
 const up=e=>{if(!P.delete(e.pointerId))return;const g=b.g;if(P.size){if(P.size===1)b.g={k:"none"};return;}b.g=null;b.sq.visible=false;if(!g||S.tb!==b)return;if(g.on){TW.end(S.tw);refresh(S);}else if(!g.mv&&(g.k==="paint"||g.k==="pan"||g.k==="carry")&&e.type==="pointerup"&&e.button<1)tapAt(S,e.clientX,e.clientY);};on("pointerup",up);on("pointercancel",up);
 on("wheel",e=>{e.preventDefault();zoom(S,Math.exp(cl(e.deltaY,-80,80)*0.0022),e.clientX,e.clientY);});}

function ui(S){css();const rw=$("rw");rw.insertAdjacentHTML("beforeend",'<div id="tw"><div id="twPad"></div><div class="tw-top"><button class="rw-ib" id="twMore" aria-label="'+T.more+'">'+IC.more+'</button><div class="tw-info"><div id="twBal"></div><div id="twSt"></div></div><button class="rw-ib" id="twUndo" aria-label="'+T.undo+'">'+IC.undo+'</button><button class="rw-btn ac" id="twDone">'+(S.mode==="walk"?T.doneW:T.done)+'</button></div>'
 +'<div class="tw-side"><button class="rw-ib" id="twIn" aria-label="'+T.zin+'">'+IC.plus+'</button><button class="rw-ib" id="twOut" aria-label="'+T.zout+'">'+IC.minus+'</button></div>'
 +'<div id="twTray"><div id="twSel"><b id="twSelN"></b><button id="twTurn">'+IC.turn+'<span>'+T.turn+'</span></button><button id="twMv">'+IC.move+'<span>'+T.move+'</span></button><button id="twRm">'+IC.bin+'<span>'+T.rem+'<small></small></span></button></div><div class="tw-bar"><p id="twHint" role="status"></p><button class="tw-t" id="twLook" aria-pressed="false">'+IC.hand+'<span>'+T.look+'</span></button><button class="tw-t" id="twRem" aria-pressed="false">'+IC.bin+'<span>'+T.rem+'</span></button></div><div id="twTabs" role="tablist">'+Object.keys(TW.TABS).map(k=>'<button role="tab" data-t="'+k+'">'+E(X.tabs[k])+'</button>').join("")+'</div><div id="twTiles" class="rw-sheet-scroll"></div></div></div>');
 const c=(id,f)=>{$(id).onclick=e=>{e.preventDefault();if(S.tb&&!S.sheet)f(e);};},t=S.tw;hands(S);
 c("twDone",()=>D.close(S,true));c("twUndo",()=>{if(TW.undo(t)){S.tb.sel=0;S.tb.moving=0;redraw(S);}});c("twIn",()=>zoom(S,0.78));c("twOut",()=>zoom(S,1.28));c("twLook",()=>tool(S,"look"));c("twRem",()=>tool(S,"rem"));
 c("twTurn",()=>{const r=TW.turn(t,S.tb.sel);if(r==="ok")redraw(S);else hint(S,T.noturn,true);});c("twMv",()=>{S.tb.moving=S.tb.moving?0:1;refresh(S);});c("twRm",()=>{TW.remove(t,S.tb.sel);S.tb.sel=0;S.tb.moving=0;redraw(S);});
 c("twMore",()=>RWUI.openSheet(S,'<h2>'+T.clearQ+'</h2><p class="sub">'+E(X.backQ.replace("#",money(TW.worth(t))))+'</p><div class="rw-row"><button class="rw-btn ac" id="twKeep">'+T.keep+'</button><button class="rw-btn" id="twClr">'+T.clear+'</button></div>',sh=>{sh.querySelector("#twKeep").onclick=()=>RWUI.closeSheet(S);sh.querySelector("#twClr").onclick=()=>{RWUI.closeSheet(S);TW.empty(t);S.tb.sel=0;redraw(S);};}));
 $("twTabs").onclick=e=>{const q=e.target.closest("[data-t]");if(q)tab(S,q.dataset.t);};$("twTiles").onclick=e=>{const q=e.target.closest("[data-k]");if(q)tool(S,q.dataset.k);};tab(S,"road");}
wrapF(RWUI,"onKey",(g,a)=>{const[S,k,e]=a;if(!S.tb)return g.apply(RWUI,a);if(S.sheet){if(k==="escape")RWUI.closeSheet(S);return true;}const b=S.tb,s=b.z*0.09,f=b.f,mv=(u,v)=>{/* u right, v up on the screen */b.x+=f[0]*v*s-f[1]*u*s;b.zc+=f[1]*v*s+f[0]*u*s;aim(S);};
 if((k==="z")&&(e.metaKey||e.ctrlKey)){$("twUndo").click();e.preventDefault();}else if(k==="escape"){if(b.sel||b.moving){b.sel=b.moving=0;refresh(S);}else D.close(S,true);}else if(k==="r")b.sel&&$("twTurn").click();else if(k==="m")b.sel&&$("twMv").click();else if(k==="delete"||k==="backspace")b.sel&&$("twRm").click();else if(k==="+"||k==="=")zoom(S,0.85);else if(k==="-")zoom(S,1.18);else if(k==="arrowleft"||k==="a")mv(-1,0);else if(k==="arrowright"||k==="d")mv(1,0);else if(k==="arrowup"||k==="w")mv(0,1);else if(k==="arrowdown"||k==="s")mv(0,-1);else return false;if(k.startsWith("arrow"))e.preventDefault();return true;});

/* ================= every frame ================= */
let W0=0,H0=0;
wrapF(RWMO,"frame",(g,a)=>{g.apply(RWMO,a);const[S,dt]=a;if(!S.tw)return;const q=S.tq,me=RWMO.me(S),far=S.tb?0:Math.max(TW.RECT[0]-me.x,0,me.x-TW.RECT[2],TW.RECT[1]-me.z,me.z-TW.RECT[3]);
 if(q.b)q.b.visible=far<1500;if(q.g)q.g.visible=far<1500;q.ang=(q.ang||0.3)+(S.rm?0:(S.tb?0.016:dt)*0.09);if(far<600)for(const w of q.spin)A.spin(w,q.ang);
 if(S.twM&&S.life){const d=Math.max(S.life.dusk||0,S.life.night||0),k=0.32+d*1.9;S.twM.glow.color.setScalar(k);S.twM.glow2.color.setScalar(0.10+d*1.05);}
 if(!S.tb)return;S.paused=true;S.keys.clear();if(innerWidth!==W0||innerHeight!==H0||S.frame%20===0){W0=innerWidth;H0=innerHeight;aim(S);}
 if(q.dirty&&!S.tb.g&&performance.now()-q.dt>900){save(S);}
 if(S.sun.castShadow&&S.tb.sh){const b=S.tb,c=S.sun.shadow.camera,r=cl(b.z*0.72,62,190);if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix();S.sun.shadow.normalBias=0.03*r/50;}const x=Math.round(b.x/4)*4,z=Math.round(b.zc/4)*4;S.sun.position.set(x+S.sunDir.x*300,S.sunDir.y*300,z+S.sunDir.z*300);S.sun.target.position.set(x,0,z);S.sun.target.updateMatrixWorld();}});
if(window.RWR)wrapF(RWR,"refreshFurniture",(g,a)=>{const S=a[0];return S.tb?g.call(RWR,S,S.tb.x,S.tb.zc):g.apply(RWR,a);});
D.info=function(S){if(!S||!S.tw)return null;const t=S.tw,b=S.tb;return{on:!!S.W.town,open:!!b,tool:b&&b.tool,tab:b&&b.tab,sel:b?b.sel:0,moving:b?b.moving:0,undo:t.undo.length,items:t.items.length,roads:t.road.reduce((x,y)=>x+y,0),money:t.w.c,made:S.tq.made||0,stats:TW.stats(t),save:TW.dump(t),hint:$("twHint")?$("twHint").textContent:null};};
/* for the tests and the pictures: where on the screen is the middle of a cell */
D.px=function(S,c){const v=new THREE.Vector3(TW.cx(c),0,TW.cz(c)).project(S.cam),r=S.cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];};D.draw=draw;D.redraw=redraw;D.aim=aim;

let done=0;function css(){if(done)return;done=1;const s=document.createElement("style");s.textContent=`
.tw-on>*:not(#rwC):not(#tw):not(#rwSheet):not(#rwScrim):not(#rwToast):not(#rwFade){display:none!important}
.tw-body .gp-np,.tw-body #gpNowPlaying{display:none!important}
#tw{position:absolute;inset:0;z-index:4;font:500 16px/1.3 system-ui,-apple-system,Helvetica;color:#fff}
#twPad{position:absolute;inset:0;touch-action:none;cursor:crosshair}
.tw-top{position:absolute;left:calc(10px + var(--sl));right:calc(10px + var(--sr));top:calc(10px + var(--st));display:flex;align-items:center;gap:8px;pointer-events:none}.tw-top>button{pointer-events:auto;flex:none}
#tw .rw-ib{width:48px;height:48px;border-radius:14px;background:#1b1f29;border:1px solid rgba(255,255,255,.16)}#tw .rw-ib:disabled{color:#6b7180}#tw .rw-ib svg{width:24px;height:24px}
.tw-info{flex:1;min-width:0;min-height:48px;padding:6px 12px;border-radius:14px;background:#1b1f29;border:1px solid rgba(255,255,255,.16);box-sizing:border-box}
#twBal{display:flex;align-items:center;gap:6px;font-size:17px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.15;white-space:nowrap}#twBal svg{width:18px;height:18px;flex:none}
#twSt{display:flex;flex-wrap:wrap;gap:0 12px;font-size:13px;color:#c3c8d3;line-height:1.3}#twSt b{color:#fff;font-weight:600;font-variant-numeric:tabular-nums}#twSt span{white-space:nowrap}
#tw #twDone{height:48px;padding:0 20px;font-size:17px;border-radius:14px}
.tw-side{position:absolute;right:calc(10px + var(--sr));top:calc(72px + var(--st));display:flex;flex-direction:column;gap:8px}
#twTray{position:absolute;left:0;right:0;bottom:0;padding:8px calc(10px + var(--sr)) calc(10px + var(--sb)) calc(10px + var(--sl));background:#14171f;border-top:1px solid rgba(255,255,255,.14);border-radius:20px 20px 0 0}
.tw-bar{display:flex;align-items:center;gap:8px;min-height:48px}#twHint{flex:1;margin:0 4px;font-size:15px;line-height:1.3;color:#d5d8e0}#twHint.bad{color:#ffb4a4}#twHint.note{color:#ffc37a}
#tw .tw-t{height:48px;min-width:62px;padding:0 8px;border:0;border-radius:12px;background:#262b36;color:#fff;font:600 12.500px/1 system-ui,-apple-system,Helvetica;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}.tw-t svg{width:21px;height:21px}#tw .tw-t[aria-pressed=true]{background:#f4f1ea;color:#15171a}
#twTabs{display:flex;gap:4px;padding:4px;margin:8px 0;border-radius:14px;background:#20242e}#tw #twTabs button{flex:1;min-width:0;height:44px;border:0;border-radius:10px;background:none;color:#d5d8e0;font:600 15px/1 system-ui,-apple-system,Helvetica}#tw #twTabs button.on{background:#f4f1ea;color:#15171a}
#twTiles{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;scrollbar-width:none;margin:0 calc(-10px - var(--sr)) 0 calc(-10px - var(--sl));padding:0 calc(10px + var(--sr)) 0 calc(10px + var(--sl))}#twTiles::-webkit-scrollbar{display:none}
#tw #twTiles button{flex:none;width:104px;padding:0 0 8px;border:2px solid transparent;border-radius:14px;background:#262b36;color:#fff;font:500 14px/1.2 system-ui,-apple-system,Helvetica;text-align:center;overflow:hidden}#twTiles img{display:block;width:100%;height:62px;object-fit:cover;background:#313846;pointer-events:none}#twTiles b{display:block;font-weight:600;margin:6px 4px 1px;white-space:nowrap}#twTiles small{font-size:14px;color:#ffc37a;font-variant-numeric:tabular-nums}#tw #twTiles button[aria-pressed=true]{border-color:#ff8c00;background:#33302b}#twTiles .low{}#twTiles .low small{color:#9aa0ad}#twTiles .low img{filter:grayscale(.7) brightness(.72)}
#twSel{position:absolute;left:50%;bottom:calc(100% + 10px);transform:translateX(-50%);display:none;align-items:center;gap:6px;padding:6px;border-radius:18px;background:#1b1f29;border:1px solid rgba(255,255,255,.2);max-width:calc(100vw - 20px);box-sizing:border-box}#twSel.on{display:flex}#twSelN{padding:0 8px;font-weight:600;font-size:15px;max-width:96px;line-height:1.15}
#tw #twSel button{height:52px;min-width:66px;padding:0 10px;border:0;border-radius:13px;background:#2d3340;color:#fff;font:600 13px/1.1 system-ui,-apple-system,Helvetica;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}#twSel button.on{background:#ff8c00!important;color:#1a0f00!important}#twSel svg{width:21px;height:21px}#twSel small{display:block;font-weight:500;font-size:11.500px;color:#ffc37a;margin-top:1px}#twSel small:empty{display:none}
#tw button:active{filter:brightness(1.15)}#tw button:focus-visible{outline:3px solid #ff8c00;outline-offset:2px}
@media (min-width:700px) and (min-height:501px){#twTray{left:50%;right:auto;transform:translateX(-50%);bottom:14px;width:min(860px,calc(100vw - 28px));box-sizing:border-box;border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:10px 14px 14px}#tw #twTiles button{width:128px}#twTiles img{height:84px}#twTiles{margin:0;padding:0}.tw-info{flex:none;padding-right:18px}.tw-top{right:calc(14px + var(--sr))}#twUndo{margin-left:auto}#twHint{font-size:16px}#twSt{font-size:14px}}
@media (max-height:500px){#twTray{left:auto;top:calc(66px + var(--st));bottom:calc(8px + var(--sb));right:calc(8px + var(--sr));width:min(330px,42vw);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:6px 8px 8px;display:flex;flex-direction:column}.tw-side{right:auto;left:calc(10px + var(--sl))}#twTiles{flex:1;min-height:0;margin:0;padding:0;flex-wrap:wrap;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;align-content:flex-start}#tw #twTiles button{width:calc(50% - 4px)}#twTiles img{height:56px}#twTabs{margin:6px 0;padding:3px}#tw #twTabs button{height:40px;font-size:13px}.tw-bar{min-height:44px}#twHint{font-size:13.500px;line-height:1.2}#tw .tw-t{min-width:54px;height:44px;font-size:11.500px}#twSel{left:auto;right:calc(100% + 10px);bottom:0;transform:none}#twSelN{display:none}.tw-info{flex:none}#twUndo{margin-left:auto}}
@media (max-width:389px){#tw #twTabs button{font-size:14px}.tw-info{padding:6px 9px}#tw #twDone{padding:0 14px}}
`;document.head.appendChild(s);}
})();
