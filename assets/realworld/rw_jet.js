/* rw_jet.js - the jet pack (job 1229-1518): the button in the menu, the two hold buttons, the pack on his back, flame, smoke, the soft hiss and the camera.
   How it flies and lands is in rw_jet_sim.js, the heights of the city in rw_jet_map.js. Loaded last (files in rw_version.js). Switch: RW_VER.on.jet. */
(function(){"use strict";
if(!window.RWJ||!window.RWUI||!window.RWMO||!RW.on("jet"))return;
const J=RWJ,O={v:1,no:[],hide:[]},$=id=>document.getElementById(id),PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v;window.RWJD=O;
const wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};};
const T=O.T={put:"Put on jet pack",off:"Take off jet pack",on:"Jet pack on",gone:"Jet pack off",first:"Hold Up to fly. Let go and you hover. Hold Down to land.",foot:"Get out first, then put on the jet pack",down:"Bringing you down",land:"Land first",low:"No room above you here",up:"Up",dn:"Down",fast:"Fast",run:"Run",here:"Not here"};
const SV=(d,w)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IC={pack:SV("M7 4.500a2.200 2.200 0 0 1 4.400 0V15H7zM12.600 4.500a2.200 2.200 0 0 1 4.400 0V15h-4.400zM8 15l-.8 2.500M10.400 15l.8 2.500M13.600 15l-.8 2.500M16 15l.8 2.500M9.200 20v1M14.800 20v1M7 8H5M17 8h2",1.8),up:SV("M12 19V5M6 11l6-6 6 6",2.6),dn:SV("M12 5v14M6 13l6 6 6-6",2.6)};
const J0=S=>S.jet,wearing=S=>!!(S&&S.jet&&S.jet.q);
O.on=S=>wearing(S);O.up=S=>wearing(S)&&S.mode==="walk"&&(J.up(S.jet.q,S.walk,S.jet.X)||S.jet.q.roof);O.air=S=>wearing(S)&&S.jet.q.air;

/* ---------- the solid city ---------- */
function world(S){const j=S.jet;if(j.X&&j.X.W===S.W){town(S);return j.X;}j.X=J.world(S.W,window.RWJM);j.X.lift=(x,z)=>S.X?S.X.lift(S,x,z):0;j.tv=-1;town(S);return j.X;}
/* what the player built himself in "My city": measured the same way, once after every change */
function town(S){const j=S.jet,t=S.tw;if(!t||S.tb||j.tv===t.ver||!window.RWT)return;j.tv=t.ver;J.drop(j.X,"tw");const g=S.scene.getObjectByName("rwTownB");if(!g||!g.children.length)return;
 try{const Q=RWT.RECT,w=Math.round((Q[2]-Q[0])*2),h=Math.round((Q[3]-Q[1])*2),R=S.renderer,rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),sc=new THREE.Scene(),par=g.parent,hid=[],col=new THREE.Color(),al=R.getClearAlpha();R.getClearColor(col);
  g.traverse(o=>{if(o.visible&&(o.isInstancedMesh||o.isSprite||o.isPoints||o.material&&o.material.transparent)){hid.push(o);o.visible=false;}});const vis=g.visible;g.visible=true;sc.overrideMaterial=m;sc.add(g);
  const c=new THREE.OrthographicCamera(-w/4,w/4,h/4,-h/4,0,130);c.up.set(0,0,-1);c.position.set((Q[0]+Q[2])/2,120,(Q[1]+Q[3])/2);c.lookAt(c.position.x,0,c.position.z);c.updateMatrixWorld();
  const u=new Uint8Array(w*h*4),auto=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;try{R.setClearColor(0xffffff,1);R.setRenderTarget(rt);R.clear();R.render(sc,c);R.readRenderTargetPixels(rt,0,0,w,h,u);}finally{R.setRenderTarget(null);R.setClearColor(col,al);R.shadowMap.autoUpdate=auto;(par||S.scene).add(g);g.visible=vis;hid.forEach(o=>o.visible=true);rt.dispose();m.dispose();}
  const top=new Uint16Array(w*h),z=new Uint16Array(w*h),gn=new Uint16Array(w*h).fill(510),bl=new Uint8Array(w*h).fill(1);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=(j*w+i)*4,d=(u[q]/255/16777216+u[q+1]/255/65536+u[q+2]/255/256+u[q+3]/255)*255/256;top[(h-1-j)*w+i]=d>0.9955?500:Math.max(500,Math.round((120-d*130+10)*50));}
  const a=J.boxes(top,z,gn,bl,w,h);for(let i=0;i<a.length;i+=6)J.add(j.X,Q[0]+a[i]/2,Q[1]+a[i+1]/2,Q[0]+a[i+2]/2,Q[1]+a[i+3]/2,a[i+4]/10,0,"tw");j.town=a.length/6;}catch(e){S.errors.push("jet town: "+(e&&e.message||e));}}

/* ---------- putting it on, taking it off ---------- */
const blocked=S=>{if(S.mode!=="walk"||S.fall||S.area||S.tb||S.walk.lie||S.walk.sit||S.pool&&(S.pool.s||S.pool.lie))return T.here;for(const f of O.no){const r=f(S);if(r)return r;}return"";};
O.toggle=function(S){const j=S.jet;if(!j)return;if(S.mode!=="walk"){RWUI.toast(S,T.foot);return;}
 if(!j.q){const b=blocked(S);if(b){RWUI.toast(S,b);return;}world(S);j.q=J.make();j.w=S.walk;j.up=j.dn=0;ui(S);sound("click");const pr=RWMO.read()||{};if(!pr.jt){RW.save({jt:1});RWUI.note(S,T.first,true);}else RWUI.toast(S,T.on);return;}
 if(!j.q.air&&!j.q.roof){stow(S);RWUI.toast(S,T.gone);return;}
 if(!j.q.off){j.q.off={};RWUI.toast(S,T.down);}ui(S);};
function stow(S){const j=S.jet;if(!j||!j.q)return;j.q=null;j.up=j.dn=0;if(j.hold)j.hold.forEach(h=>h.clear());if(S.walk){S.walk.hm=null;S.walk.gy=null;S.walk.turn=0;}if(j.G)j.G.visible=false;if(j.sh)j.sh.visible=false;hiss(0);ui(S);}O.stow=stow;
const sound=k=>{try{if(k==="click")GPA.tone(320,0.09,"triangle",0.05,520);}catch(e){}};
/* one step on foot with the pack on. true = he was moved here (in the air or on a roof), false = he walks as always */
O.step=function(S,m,dt){const j=S.jet;if(!j||!j.q)return false;const q=j.q,w=S.walk;if(w!==j.w||S.area||S.fall||S.pool&&S.pool.s){stow(S);return false;}const X=world(S),k=S.keys,pad=gamepad(S);
 const up=j.up||k.has(" ")||pad&&pad.up,dn=j.dn||k.has("c")||pad&&pad.dn,why=up&&!q.air&&!q.off?blocked(S):"";if(why){if(S.t-(j.sayT||-9)>2.500){j.sayT=S.t;RWUI.toast(S,why);}if(!q.roof)return false;}
 if(!q.air&&!q.roof&&!q.off&&(!up||why)){q.thr*=Math.exp(-dt*6);return false;}
 if(!q.air&&q.roof&&(!up||why)&&!q.off){J.roofWalk(X,q,w,m,dt);w.turn=0;return true;}
 if(!q.air&&!q.off){w.y=J.under(X,w.x,w.z,Math.max(w.y,J.ground(X,w.x,w.z))).y;}
 const near=[];if(w.y<8){const c=S.car,K=RWS.RW_CARS[c.id];near.push({x:c.x,z:c.z,yaw:c.yaw,len:K.len,w:K.w});for(const o of S.TR.cars)if(Math.abs(o.x-w.x)<9&&Math.abs(o.z-w.z)<9)near.push(o);}
 const ev=J.step(X,q,w,{mx:m.mx,mz:m.mz,up,dn,fast:m.run},dt,{cars:near});w.lean=0;w.run=false;w.surf="air";
 if(ev==="low"){if(S.t-(j.sayT||-9)>2.500){j.sayT=S.t;RWUI.toast(S,T.low);}return false;}
 if(ev==="lift"){ui(S);dust(S,8);}else if(ev==="land"||ev==="roof"){dust(S,6);ui(S);}else if(ev==="home"){stow(S);RWUI.toast(S,T.gone);return false;}
 return true;};
function gamepad(S){if(!navigator.getGamepads||!S.pad&&S.frame%60)return null;let g=null;try{g=[...navigator.getGamepads()].find(q=>q&&q.connected&&q.axes.length>1);}catch(e){}if(!g)return null;S.pad=true;const b=i=>{const q=g.buttons[i];return q?q.value||(q.pressed?1:0):0;};return{x:g.axes[0]||0,y:g.axes[1]||0,cx:g.axes[2]||0,up:b(7)>0.2||b(0)>0.5,dn:b(6)>0.2||b(1)>0.5,run:b(5)>0.5||b(10)>0.5};}
wrapF(RWUI,"walkInput",(g,a)=>{const S=a[0],m=g.apply(RWUI,a);if(S.walkHook)return m;const p=gamepad(S);if(!p)return m;const dz=v=>Math.abs(v)<0.16?0:v,fx=-dz(p.y),sx=dz(p.x),cx=dz(p.cx);if(cx&&S.cy!=null)S.cy-=cx*0.045;if(fx||sx){const s=Math.sin(S.cy||0),c=Math.cos(S.cy||0);return{mx:s*fx-c*sx,mz:c*fx+s*sx,run:p.run};}if(p.run)m.run=true;return m;});

/* ---------- things that must know he is not on the ground ---------- */
wrapF(RW,"getIn",(g,a)=>{const S=RW.S;if(S&&O.on(S)&&(S.jet.q.air||S.jet.q.roof)){RWUI.toast(S,T.land);return false;}return g.apply(RW,a);});
wrapF(RWUI,"outIn",(g,a)=>{const S=a[0];if(S.mode==="walk"&&O.on(S)&&(S.jet.q.air||S.jet.q.roof)){RWUI.toast(S,T.land);return;}return g.apply(RWUI,a);});
wrapF(RWUI,"modeChanged",(g,a)=>{const r=g.apply(RWUI,a),S=a[0];if(S.jet&&S.jet.q&&S.mode!=="walk")stow(S);return r;});
wrapF(RWUI,"onKey",(g,a)=>{const[S,k,e]=a;if(k==="b"&&S.mode==="walk"&&S.jet&&!S.sheet&&!S.mapOn&&!S.tb&&!/INPUT|TEXTAREA/.test((e&&e.target||{}).tagName||"")){if(!e||!e.repeat)O.toggle(S);return true;}return g.apply(RWUI,a);});

/* ---------- the camera: calm, a little behind and above, never inside a building ---------- */
wrapF(RWMO,"cam",(g,a)=>{const[S,dt]=a;if(!O.on(S)||S.mode!=="walk"||!(S.jet.q.air||S.jet.q.roof)&&!(S.jet.cam>0))return g.apply(RWMO,a);const j=S.jet,q=j.q,w=S.walk,c=S.cam,X=j.X,fly=q.air||q.roof;if(!fly){j.cam-=dt;if(!(j.cam>0))return g.apply(RWMO,a);}else j.cam=0.5;
 const tall=c.aspect<1,want=q.air?(tall?6.6:5.8)+w.v*(1.8/J.C.fast):5,ly=w.y+1.25,hy=w.y+2.300+(q.air?0.5:0);
 const room=yaw=>{const s=Math.sin(yaw),k=Math.cos(yaw);let d=0.9;for(;d<want;d+=0.35){const x=w.x-s*(d+0.35),z=w.z-k*(d+0.35),y=ly+(hy-ly)*(d+0.35)/want;if(J.near(X,x,z,0.35,o=>o.t>y-0.35&&o.b<y+0.35))break;}return Math.min(d,want);};
 let d=room(S.cy);if(d<want-1&&!S.camDrag){/* a wall behind him: the camera swings to the side with more room */if(S.frame%6===0||j.sw==null){j.sw=0;let b=d+0.7;for(let o=0.2;o<2.4;o+=0.2)for(const g of[j.sd||1,-(j.sd||1)]){const r=room(S.cy+g*o);if(r>b){b=r;j.sw=g*o;}if(b>=want)break;}if(j.sw)j.sd=Math.sign(j.sw);}S.cy+=j.sw*Math.min(1,dt*2.500);j.sw*=1-Math.min(1,dt*2.500);}else j.sw=null;
 const sy=Math.sin(S.cy),cy=Math.cos(S.cy);d=Math.max(d,1.7);j.cd=j.cd==null?d:d<j.cd?j.cd+(d-j.cd)*Math.min(1,dt*14):j.cd+(d-j.cd)*Math.min(1,dt*2.200);d=j.cd;const y=Math.max(ly+(hy-ly)*Math.min(1,d/want+0.15),J.ground(X,w.x-sy*d,w.z-cy*d)+0.6),k=1-Math.exp(-dt*(S.blend>0?4:11));
 j.px=j.px==null||Math.hypot(w.x-j.px,w.z-j.pz)>12?0:1;if(j.px){c.position.x+=w.x-j.lx;c.position.z+=w.z-j.lz;c.position.y+=(w.y-j.ly)*0.9;}j.px=j.lx=w.x;j.pz=j.lz=w.z;j.ly=w.y;
 c.position.x+=(w.x-sy*d-c.position.x)*k;c.position.y+=(y-c.position.y)*k;c.position.z+=(w.z-cy*d-c.position.z)*k;const f=q.air?cl(w.v/J.C.fast,0,1)*1.8:0;c.lookAt(w.x+sy*f,w.y+1.15-(q.vy<-1?0.35:0),w.z+cy*f);const fov=(q.air?60:58)+(S.rm?0:cl(w.v/J.C.fast,0,1)*4);if(Math.abs(c.fov-fov)>0.02){c.fov+=(fov-c.fov)*Math.min(1,dt*2);c.updateProjectionMatrix();}return true;});

/* ---------- how he looks: the pose, the pack, the flame ---------- */
const BN={lu:7,lf:8,ru:11,rf:12,lt:14,ls:15,rt:18,rs:19};
function model(S){const M=[],g=[],col=[],nor=[],idx=[];const put=(geo,x,y,z,c)=>{geo.translate(x,y,z);const n=geo.toNonIndexed?geo.index?geo.toNonIndexed():geo:geo,p=n.attributes.position.array,q=n.attributes.normal.array;for(let i=0;i<p.length;i+=3){g.push(p[i],p[i+1],p[i+2]);nor.push(q[i],q[i+1],q[i+2]);col.push(c[0],c[1],c[2]);}};
 const C=h=>{const c=new THREE.Color(h).convertSRGBToLinear();return[c.r,c.g,c.b];},shell=C("#c9ccd1"),dark=C("#23262c"),warm=C("#d9731a"),steel=C("#7c828b"),cyl=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,14,1),ball=(r,f)=>new THREE.SphereGeometry(r,14,7,0,PI*2,f?PI/2:0,PI/2);
 for(const s of[-1,1]){const x=s*0.125;put(cyl(0.088,0.088,0.36),x,0.02,-0.10,shell);put(ball(0.088),x,0.20,-0.10,shell);put(cyl(0.0905,0.0905,0.05),x,0.11,-0.10,warm);put(cyl(0.0905,0.0905,0.022),x,-0.10,-0.10,dark);put(cyl(0.088,0.052,0.07),x,-0.195,-0.10,steel);put(cyl(0.046,0.068,0.07),x,-0.262,-0.10,dark);
  put(new THREE.BoxGeometry(0.045,0.36,0.03),s*0.12,0.07,0.025,dark);put(new THREE.BoxGeometry(0.045,0.030,0.20),s*0.12,0.24,0.10,dark);}
 put(new THREE.BoxGeometry(0.17,0.30,0.075),0,0.02,-0.075,dark);put(new THREE.BoxGeometry(0.10,0.05,0.02),0,0.09,-0.118,warm);put(new THREE.BoxGeometry(0.36,0.05,0.05),0,-0.11,-0.04,dark);
 const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(g,3));G.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));G.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.42,metalness:0.05});if(S.X&&window.RWR&&RWR.wp)RWR.wp(S,m,{});const P=new THREE.Mesh(G,m);P.castShadow=!S.lo;P.name="rwJetPack";
 // flame: two short tongues, bright at the nozzle and gone at the tip
 const fp=[],fc=[];for(const s of[-1,1])for(const[r,l,c]of[[0.060,0.58,[0.62,0.17,0.02]],[0.034,0.34,[0.75,0.52,0.24]]]){const n=10;for(let i=0;i<n;i++){const a=i/n*PI*2,b=(i+1)/n*PI*2;fp.push(s*0.125+Math.cos(a)*r,0,Math.sin(a)*r,s*0.125+Math.cos(b)*r,0,Math.sin(b)*r,s*0.155,-l,-l*0.42);for(let k=0;k<2;k++)fc.push(...c);fc.push(0,0,0);}}
 const fg=new THREE.BufferGeometry();fg.setAttribute("position",new THREE.Float32BufferAttribute(fp,3));fg.setAttribute("color",new THREE.Float32BufferAttribute(fc,3));const fm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});fm.toneMapped=false;fm.userData.lin=1;const F=new THREE.Mesh(fg,fm);F.position.set(0,-0.295,-0.10);F.renderOrder=5;
 const A=new THREE.Group();A.name="rwJet";A.add(P,F);A.userData.F=F;A.rotation.order="YXZ";A.visible=false;S.scene.add(A);return A;}
const hOf=S=>{const A=window.RWP&&RWP.A,m=A&&(A.by[RWP.ME]||A.by.m12);return m?m.h:1.72;};
/* the arms hold two grips by his hips, the legs hang; in fast flight he leans into it and the legs trail */
function pose(S,q,w){const t=S.t,f=cl(w.v/J.C.fast,0,1),fw=q.vx*Math.sin(w.yaw)+q.vz*Math.cos(w.yaw),lean=cl(0.10+Math.max(0,fw)/J.C.fast*0.82-(q.vy<-2?0.06:0),-0.1,0.95),sw=Math.sin(t*2.100)*0.06*(1-f),dr=Math.sin(t*2.700)*0.05*(1-f),up=cl(q.vy/J.C.up,-1,1),tr=0.1+f*0.10-up*0.05;
 return{pitch:lean,roll:-(w.turn||0)*1.2,head:-lean*0.75,b:{lu:[0.30,-0.93,0.02],lf:[0.10,-0.55,0.83],ru:[-0.30,-0.93,0.02],rf:[-0.10,-0.55,0.83],lt:[0.09,-1,0.10+sw-f*0.12],ls:[0.05,-1,-tr-0.18+dr],rt:[-0.09,-1,0.20-sw-f*0.24],rs:[-0.05,-1,-tr-0.34-dr]}};}
function dust(S,n){const w=S.walk,X=S.jet.X;if(!S.pt||!window.RWL||w.y-J.under(X,w.x,w.z,w.y).y>5)return;for(let i=0;i<n;i++){const a=Math.random()*PI*2;RWL.kit.puff(S,{d:1,x:w.x+Math.cos(a)*0.3,y:w.y+0.08,z:w.z+Math.sin(a)*0.3,vx:Math.cos(a)*1.700,vy:0.25,vz:Math.sin(a)*1.700,s:0.3,gs:1.1,c:[0.62,0.60,0.57],a:0.22,T:0.8,dr:1.8});}}
wrapF(RWP,"frame",(g,a)=>{const[S,dt]=a,j=S.jet;if(!j||!j.q||S.mode!=="walk"){if(S.RU&&S.RU.uUp)S.RU.uUp.value=0;if(j&&j.G)j.G.visible=false;if(j&&j.sh)j.sh.visible=false;return g.apply(RWP,a);}
 const q=j.q,w=S.walk,k=hOf(S)/1.78;let P=null;if(q.air){P=pose(S,q,w);const e=1-Math.exp(-(dt||0.016)*7);j.pi=(j.pi||0)+(P.pitch-(j.pi||0))*e;j.ro=(j.ro||0)+(P.roll-(j.ro||0))*e;j.he=(j.he||0)+(P.head-(j.he||0))*e;const aim={};for(const n in P.b)aim[BN[n]]=P.b[n];w.hm={pitch:j.pi,roll:j.ro,head:j.he,aim,y:w.y+0.95*k};w.gy=0;}else{j.pi=j.ro=j.he=0;w.hm=null;w.gy=q.roof?w.y:null;}
 const r=g.apply(RWP,a);if(!j.G)j.G=model(S);const G=j.G,pt=P?j.pi:w.v>3?0.16:0.05;G.visible=!(S.mo&&S.mo.hide);G.rotation.set(pt,w.yaw,P?j.ro:0,"YXZ");G.scale.setScalar(k);const v=O.v3||(O.v3=new THREE.Vector3()),ph=P?0:Math.abs(Math.sin(w.ph||0))*0.03*cl(w.v/2,0,1);v.set(0,0.37,-0.155).multiplyScalar(k).applyEuler(G.rotation);
 const base=P?w.y:q.roof?w.y:w.y+(S.X?Math.max(0,(S.wLift||0)-0.12):0);G.position.set(w.x+v.x,base+(0.95+ph)*k+v.y,w.z+v.z);
 const F=G.userData.F,th=q.thr;F.visible=th>0.04;if(F.visible){const n=S.rm?0.9:0.86+Math.sin(S.t*61)*0.07+Math.sin(S.t*37+1)*0.07;F.scale.set(0.85+th*0.25,Math.max(0.05,th*n),0.85+th*0.25);F.rotation.x=-pt*0.6;}
 // the shadow under him shows where he will land
 if(!j.sh){j.sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:S.shared&&S.shared.blob,color:0,transparent:true,opacity:0.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));j.sh.renderOrder=3;S.scene.add(j.sh);}
 const u=J.under(j.X,w.x,w.z,w.y),h=w.y-u.y;j.sh.visible=q.air&&h<90;if(j.sh.visible){j.sh.position.set(w.x,u.y+0.05,w.z);const s=1.1+Math.min(3,h*0.05);j.sh.scale.set(s,1,s);j.sh.material.opacity=0.6*(1-h/90);}
 if(q.air&&dt>0&&S.pt&&window.RWL){j.pT=(j.pT||0)-dt;if(j.pT<=0){j.pT=S.lo?0.16:0.08;for(const s of[-1,1]){v.set(s*0.15,-0.5-0.35*th,-0.3).multiplyScalar(k).applyEuler(G.rotation);RWL.kit.puff(S,{d:1,x:G.position.x+v.x,y:G.position.y+v.y,z:G.position.z+v.z,vx:q.vx*0.25+(Math.random()-0.5)*0.4,vy:q.vy*0.25-2.200*th,vz:q.vz*0.25+(Math.random()-0.5)*0.4,s:0.14,gs:0.9,c:[0.86,0.87,0.89],a:0.10+0.08*th,T:0.7,dr:1.6});}}}
 if(S.RU&&S.RU.uUp)S.RU.uUp.value=cl((w.y-4)/26,0,1);
 hiss(q.air||th>0.05?0.25+0.75*th:0);return r;});
/* the hiss: soft, on the game's own sound channel, so the sound switch turns it off with everything else */
let HS=null;function hiss(v){try{const c=GPA.ctx;if(!c||!GPA.noiseBuf)return;if(!HS){if(!v)return;const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=GPA.noiseBuf;n.loop=true;f.type="bandpass";f.frequency.value=1400;f.Q.value=0.6;g.gain.value=0;n.connect(f);f.connect(g);g.connect(GPA.sfx||GPA.master);n.start();HS={n,f,g};}
 HS.g.gain.setTargetAtTime(v*0.045,c.currentTime,0.12);HS.f.frequency.setTargetAtTime(900+v*900,c.currentTime,0.15);if(!v){const h=HS;HS=null;h.n.stop(c.currentTime+0.7);}}catch(e){}}
O.hissing=()=>!!HS;

/* ---------- buttons ---------- */
wrapF(RWUI,"bind",(g,a)=>{const r=g.apply(RWUI,a),S=a[0],rw=$("rw"),j=S.jet=S.jet||{q:null,up:0,dn:0};css();if(!S.X||!window.RWJM||!rw)return r;const col=rw.querySelector(".rw-col"),pad=$("rwInB").parentNode;
 col.insertAdjacentHTML("beforeend",'<button class="rw-ib walk-only" id="rwJet" aria-label="'+T.put+'" aria-pressed="false">'+IC.pack+'</button>');pad.insertAdjacentHTML("beforeend",'<div id="rwJetP"><button class="rw-k" id="rwUp" aria-label="'+T.up+'">'+IC.up+'<small>'+T.up+'</small></button><button class="rw-k" id="rwDn" aria-label="'+T.dn+'">'+IC.dn+'<small>'+T.dn+'</small></button></div>');
 const b=$("rwJet");let pid=null,tT=-1e4;S.on(b,"touchstart",ev=>{if(ev.cancelable)ev.preventDefault();},{passive:false});S.on(b,"contextmenu",ev=>ev.preventDefault());S.on(b,"pointerdown",ev=>{if(ev.pointerType!=="mouse")pid=ev.pointerId;});S.on(b,"pointercancel",()=>{pid=null;});S.on(b,"pointerup",ev=>{if(pid===null||ev.pointerId!==pid)return;pid=null;const q=b.getBoundingClientRect();if(ev.clientX<q.left-12||ev.clientX>q.right+12||ev.clientY<q.top-12||ev.clientY>q.bottom+12)return;ev.preventDefault();tT=performance.now();GPA.init();O.toggle(S);});S.on(b,"click",ev=>{ev.preventDefault();if(performance.now()-tT<600)return;GPA.init();O.toggle(S);b.blur&&b.blur();});
 j.hold=[["rwUp","up"],["rwDn","dn"]].map(([id,k])=>{const e=$(id),set=new Set(),sync=()=>{j[k]=set.size?1:0;e.classList.toggle("on",!!set.size);};set.clear=function(){Set.prototype.clear.call(this);sync();};S.on(e,"touchstart",ev=>{if(ev.cancelable)ev.preventDefault();},{passive:false});S.on(e,"contextmenu",ev=>ev.preventDefault());
  S.on(e,"pointerdown",ev=>{ev.preventDefault();GPA.init();try{e.setPointerCapture(ev.pointerId);}catch(x){}set.add(ev.pointerId);sync();});for(const t of["pointerup","pointercancel","lostpointercapture"])S.on(e,t,ev=>{if(set.delete(ev.pointerId))sync();});
  for(const t of["touchend","touchcancel"])S.on(window,t,ev=>{if(set.size&&![...ev.touches].some(q=>e.contains(q.target)))set.clear();},{passive:true,capture:true});return set;});
 const rel=S.release;S.release=()=>{rel&&rel();j.hold.forEach(h=>h.clear());};ui(S);return r;});
function ui(S){const rw=$("rw"),j=S.jet;if(!rw||!j)return;const on=!!j.q,air=on&&(j.q.air||j.q.roof);rw.classList.toggle("rw-jet",on);rw.classList.toggle("rw-air",!!air);const b=$("rwJet");if(b){b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));b.setAttribute("aria-label",on?T.off:T.put);}const r=$("rwRun");if(r){const t=on&&j.q.air?T.fast:T.run;r.setAttribute("aria-label",t);const s=r.querySelector("small");if(s)s.textContent=t;}O.hide.forEach(f=>f(S,on));}
/* actions of places (doors, beds, shops) belong to the ground */
O.acting=S=>!(O.on(S)&&(S.jet.q.air||S.jet.q.roof));
wrapF(RWMO,"frame",(g,a)=>{const S=a[0];g.apply(RWMO,a);if(S.jet&&S.jet.q&&(S.area||S.mode!=="walk"||S.walk!==S.jet.w||S.tb||S.fall))stow(S);});
if(RW.stop)wrapF(RW,"stop",(g,a)=>{const S=RW.S;hiss(0);if(S&&S.jet){S.jet.q=null;for(const m of[S.jet.sh,S.jet.G])if(m)m.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}return g.apply(RW,a);});
O.info=S=>{const j=S&&S.jet;if(!j||!j.q)return null;const w=S.walk;return{air:j.q.air,roof:j.q.roof,y:+w.y.toFixed(2),v:+w.v.toFixed(1),vy:+j.q.vy.toFixed(2),off:!!j.q.off,boxes:j.X&&j.X.n,town:j.town||0,thr:+j.q.thr.toFixed(2)};};
let done=0;function css(){if(done)return;done=1;const s=document.createElement("style");s.textContent=`
#rw:not(.rw-open) #rwJet{display:none}#rwJet svg{width:26px;height:26px}#rwJet.on{background:rgba(255,140,0,.32);border-color:var(--ac)}
#rwJetP{display:none;flex-direction:column;gap:10px}.rw-jet #rwJetP{display:flex}#rwJetP .rw-k{width:84px;height:76px;gap:2px;align-content:center}#rwJetP svg{width:26px;height:26px;display:block;margin:0 auto}
#rw.rw-jet #rwInB{display:none}#rw.rw-air #rwOutB{opacity:.4}#rw.rw-jet:not(.rw-air) #rwDn{opacity:.45}#rw.rw-jet #moAct{bottom:calc(196px + var(--sb))}
@media (min-width:700px) and (min-height:501px){#rwJetP .rw-k{width:100px;height:92px}#rw.rw-jet #moAct{bottom:calc(232px + var(--sb))}}@media (max-height:500px){#rwJetP{gap:8px}#rwJetP .rw-k{height:68px}}
`;document.head.appendChild(s);}
})();
