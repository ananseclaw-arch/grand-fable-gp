/* rw_drift.js - drifting (job 1227-1931): tyre marks, smoke and dust, the score on the screen, the drift lot and the 60 second try.
   The slide itself is in rw_sim.js, the button and the camera in rw.js and rw_ui.js, the numbers in rw_drift_sim.js. Loaded last (files in rw_version.js). Switch: RW_VER.on.drift. No sound of its own. */
(function(){"use strict";
if(!window.RWDS||!window.RWMO||!window.RWL||!window.RWUI||!RW.on("drift"))return;
const K=RWDS,D=K.SITE,O={v:1},PI=Math.PI,$=id=>document.getElementById(id);window.RWDR=O;
const wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};},num=n=>Math.floor(n).toLocaleString("en-US");
const T=O.T={name:"Drift lot",line:"A big empty lot to practise sliding. Drive fast and turn sharply: the car slides. Ease off and it straightens.",key:"drift lot slide practice cones 6 east avenue",go:"Drift try, 60 s",sign:"Drift lot",
 ready:"60 seconds, and they start when you drive off. Turn sharply at speed.",over:"Time is up",pts:"points",medals:["","Bronze","Silver","Gold"],best:"Best",bestIs:"Your best try: ",newBest:"Your best try so far",more:["more for bronze","more for silver","more for gold"],again:"Try again",close:"Close"};
const ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21C4 12 9 8 20 7M10 21c0-5 3-8 10-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 3.600"/></svg>';
const readS=()=>K.cleanSave((RWMO.read()||{}).dr),keepS=S=>RW.save({dr:Object.assign({},S.dr.s)});

/* ================= tyre marks: one mesh, one draw call, and only while there are marks ================= */
const LIFE=30;   // seconds a mark stays; it fades over the last 8
function marks(S){const N=S.lo?800:1600,g=new THREE.InstancedBufferGeometry(),A=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),B=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);
 g.setAttribute("position",new THREE.BufferAttribute(new Float32Array([-0.5,0,0,0.5,0,0,0.5,0,1,-0.5,0,1]),3));g.setIndex([0,2,1,0,3,2]);g.setAttribute("aA",A);g.setAttribute("aB",B);g.instanceCount=0;
 // aA: start x, y, z and the time it was made. aB: end x, y, z and how dark it is
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uT:{value:0}},
  vertexShader:"attribute vec4 aA;attribute vec4 aB;uniform float uT;varying float vA;varying float vX;void main(){vec3 d=aB.xyz-aA.xyz;float l=max(0.01,length(d.xz));vec2 n=vec2(d.z,-d.x)/l;vec3 p=aA.xyz+d*(position.z*(l+0.006)/l);p.xz+=n*position.x*0.3;vec4 mv=modelViewMatrix*vec4(p,1.0);vX=position.x*2.0;vA=aB.w*(1.0-smoothstep(22.0,30.0,uT-aA.w))*(1.0-smoothstep(90.0,140.0,-mv.z));gl_Position=projectionMatrix*mv;}",
  fragmentShader:"varying float vA;varying float vX;void main(){float a=vA*(1.0-0.45*smoothstep(0.55,1.0,abs(vX)));if(a<0.01)discard;gl_FragColor=vec4(0.018,0.018,0.02,a);}"});m.toneMapped=false;m.userData.lin=1;m.userData.rwp=1;
 const M=new THREE.Mesh(g,m);M.name="rwDriftMarks";M.frustumCulled=false;M.renderOrder=2;M.visible=false;M.matrixAutoUpdate=false;S.scene.add(M);return{M,A,B,N,i:0,n:0,last:-99,w:[null,null]};}
const ground=(S,x,z)=>RWS.heightAt(S.W,x,z)+(S.X?S.X.lift(S,x,z):0);
function mark(S,k,x,z,a){const q=S.dr.mk,p=q.w[k],y=ground(S,x,z)+0.02;if(!p){q.w[k]=[x,y,z];return;}const d=Math.hypot(x-p[0],z-p[2]);if(d<0.8)return;q.w[k]=[x,y,z];if(d>8||Math.abs(y-p[1])>0.5)return;   // a gap, or the car was put somewhere else
 const i=q.i;q.A.setXYZW(i,p[0],p[1],p[2],S.t);q.B.setXYZW(i,x,y,z,a);q.i=(i+1)%q.N;q.n=Math.min(q.N,q.n+1);q.last=S.t;q.up=1;}
function tyres(S,dt){const d=S.dr,q=d.mk,c=S.car,s=c.sl;if(!q)return;
 const L=S.lastInp,hard=dt>0&&S.mode==="drive"&&!s&&c.v>13&&L&&(L.brake>0.05||L.rev>0.05&&!(L.gas>0.05))&&c.brakeOn&&c.bk>6&&!RWMO.isBike(c.id);   // hard braking with the pedal, not just lifting off
 const on=dt>0&&s&&S.mode==="drive"&&(Math.abs(s.b)>0.12||s.lock>0.3)&&c.v>3||hard;
 if(on){const m=S.cm&&S.cm.S||{},xr=m.xr||-1.35,hw=(m.w||2)/2-0.2,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),road=c.surf==="road"||c.surf==="deck",b=s?Math.abs(s.b):0,a=hard?0.55:Math.min(0.82,0.45+b*0.6+s.lock*0.1);
  d.pT-=dt;const puffs=d.pT<=0;if(puffs){d.pT=0.05;d.nP=0;for(const u of S.pt?S.pt.a:[])if(u.d)d.nP++;}
  for(const k of[0,1]){const h=k?hw:-hw,x=c.x+sy*xr+cy*h,z=c.z+cy*xr-sy*h;if(road)mark(S,k,x,z,a);else q.w[k]=null;
   if(puffs&&S.pt&&d.nP+k<(S.lo?30:60)&&c.v>6&&!hard&&(b>0.2||!road)){const f=Math.min(1,b*1.6+0.15),gr=!road,R=Math.random;
    RWL.kit.puff(S,{d:1,x:x+(R()-0.5)*0.3,y:ground(S,x,z)+0.12,z:z+(R()-0.5)*0.3,vx:Math.sin(c.yaw-(s?s.b:0))*c.v*0.12+(R()-0.5),vy:0.35+R()*0.35,vz:Math.cos(c.yaw-(s?s.b:0))*c.v*0.12+(R()-0.5),s:0.35,gs:gr?1.1:1.5,c:gr?[0.50,0.47,0.42]:[0.80,0.81,0.83],a:(gr?0.26:0.2)*f,T:0.7+R()*0.35,dr:1.6});}}
 }else if(dt>0)q.w[0]=q.w[1]=null;
 if(q.up){q.up=0;q.M.geometry.instanceCount=q.n;q.A.needsUpdate=q.B.needsUpdate=true;}
 const v=S.t-q.last<LIFE;q.M.visible=v;if(v)q.M.material.uniforms.uT.value=S.t;else if(q.n){q.n=q.i=0;q.M.geometry.instanceCount=0;}}

/* ================= the score on the screen: only during a slide and 1.5 s after it, or during a try ================= */
wrapF(RWUI,"html",(g,a)=>g.apply(RWUI,a).replace('<div class="rw-chip" id="rwChip">',()=>'<div class="rw-note" id="rwDft" aria-hidden="true"><u></u><b></b><i></i></div><div class="rw-chip" id="rwChip">'));
function hud(S){const d=S.dr,e=$("rwDft");if(!e)return;const y=d.y,r=y?y.run:d.run,on=S.mode==="drive"&&!S.sheet&&!S.mapOn&&(y?1:r&&r.p>=10&&(S.car.sl&&r.gap<1.5||r.gap<1.5))?1:0;
 if(on!==d.on){d.on=on;e.classList.toggle("on",!!on);const w=$("rw");if(w)w.classList.toggle("rw-dft",!!on);d.txt="";}
 if(!on||S.frame%3)return;const p=y?y.p:r.p,t=y?"0:"+String(Math.min(59,Math.ceil(y.t))).padStart(2,"0"):"",x=!y&&!S.car.sl&&p>d.s.b?T.best:"x"+r.k,txt=t+"|"+num(p)+"|"+x;if(txt===d.txt)return;d.txt=txt;e.children[0].textContent=y&&y.st==="ready"?"1:00":t;e.children[1].textContent=num(p);e.children[2].textContent=x;}
function score(S,dt){const d=S.dr,c=S.car;if(!(dt>0))return;const s=c.sl,L=c.slLast,hit=s&&s.hit>0||L&&L!==d.last&&L.why==="hit"?1:0;d.last=L;
 const o=d.o;o.x=c.x;o.z=c.z;o.v=c.v;o.b=s&&!hit?s.b:0;o.surf=c.surf;o.hit=hit;
 if(d.y){const y=d.y;if(S.mode!=="drive"||c.id!==y.car||S.tb||S.Q&&S.Q.state==="active"&&!y.job){d.y=null;return;}const st=K.tryStep(y,o,dt);if(st==="off")d.y=null;else if(st==="over")end(S);return;}
 if(!d.run){if(!s||S.mode!=="drive")return;d.run=K.newRun();}
 K.step(d.run,o,dt);if(d.run.gap>K.SC.gap||S.mode!=="drive"){const p=Math.floor(d.run.p);d.run=null;if(p>d.s.b&&p>=10){d.s.b=p;keepS(S);}}}

/* ================= 60 seconds ================= */
function begin(S){const d=S.dr;d.run=null;d.y=K.newTry();d.y.car=S.car.id;d.y.job=S.Q&&S.Q.state==="active";RWUI.note(S,T.ready,true);}
function end(S){const d=S.dr,y=d.y,r=K.finish(d.s,y);d.y=null;const b=Math.floor(y.run.p);if(b>d.s.b)d.s.b=b;keepS(S);d.res=r;S.keys.clear();if(S.release)S.release();S.car.v=0;S.paused=true;
 RWUI.openSheet(S,'<h2>'+T.over+'</h2><div class="df-p"><b>'+num(r.p)+'</b> '+T.pts+'</div><p class="df-m">'+(r.m?'<i class="m'+r.m+'"></i>'+T.medals[r.m]:"")+(r.m&&r.m<3?". ":"")+(r.m<3?num(r.next)+" "+T.more[r.m]+".":"")+'</p><p class="sub">'+(r.best&&r.p?T.newBest:T.bestIs+num(d.s.t))+'.</p><button class="rw-btn ac" id="dfA">'+T.again+'</button><button class="rw-btn" id="dfC">'+T.close+'</button>',()=>{
  $("dfA").onclick=()=>{RWUI.closeSheet(S);begin(S);};$("dfC").onclick=()=>RWUI.closeSheet(S);});}
RWMO.acts.push(S=>{const c=S.car;if(!S.dr||S.tb||S.mode!=="drive"||S.dr.y||Math.abs(c.v)>0.5||RWMO.isBike(c.id)||!D.inLot(c.x,c.z,0)||S.Q&&S.Q.state==="active")return null;return{k:"drift",t:T.go,i:ICON,f:()=>begin(S)};});

/* ================= the place ================= */
wrapF(RWM,"on",(g,a)=>{const r=g.apply(RWM,a),L=RWS.LOTS||(RWS.LOTS=[]);if(!L.includes(K.plots))L.push(K.plots);return r;});
wrapF(RWMO,"init",(g,a)=>{const S=a[0];g.apply(RWMO,a);S.dr={s:readS(),run:null,y:null,mk:null,pT:0,nP:0,on:0,txt:"",o:{},last:S.car&&S.car.slLast};});
const HOLES=[[D.lot[0]-0.1,D.lot[1],D.lot[2],D.lot[3]],[1204,D.way[1],D.way[2],D.way[3]]];
wrapF(RWTA,"cut",(g,a)=>{const S=a[0];return g.call(RWTA,S,S.W.dz?a[1].concat(HOLES):a[1]);});
wrapF(RWL,"build",(g,a)=>{const S=a[0],r=g.apply(RWL,a);css();if(S.dr)try{S.dr.mk=marks(S);if(S.W.dz){if(!S.tk)RWTA.cut(S,[]);S.dr.G=draw(S);if(S.mapImg)paintMap(S);}}catch(e){S.errors.push("drift: "+(e&&e.stack||e));}return r;});
wrapF(RWUI,"mapPrep",(g,a)=>{const r=g.apply(RWUI,a);if(a[0].W.dz)paintMap(a[0]);return r;});
wrapF(RWMO,"list",(g,a)=>{const S=a[0],L=g.apply(RWMO,a);if(S.W.dz&&!L._dz){L._dz=1;const k=RWS.nearestLanePoint(S.W,D.lane[0],D.lane[1],{noHwy:true});L.push({id:"drift",name:T.name,kind:"place",x:k.x,z:k.z,yaw:k.yaw,line:T.line,key:T.key,foot:[[1206.5,-190],[1222,-190]]});}return L;});
wrapF(RWMO,"mapOpen",(g,a)=>{g.apply(RWMO,a);const S=a[0];if(!S.W.dz||!S.mo.gps)return;const q=a[1](D.x,D.z),t0=a[1](1174.5,-155),pins=$("rwPins"),pl=$("rwPlaces"),go=()=>RWMO.card(S,RWMO.byId(S,"drift"));
 q[0]=Math.max(q[0],t0[0]+30);   // on a small map the race track, the stadium and the showroom are only a few dots away: this pin steps to the empty side, and down or up until no other pin lies on it
 {const H=[...pins.querySelectorAll(".rw-pin")].map(e=>[parseFloat(e.style.left),parseFloat(e.style.top)-(e.classList.contains("q")?0:26)]),far=y=>Math.min(99,...H.map(h=>Math.hypot(h[0]-q[0],h[1]-(y-26))));let b=0,m=-1;for(const o of[0,8,16,24,32,40,-8,-16,-24]){const f=far(q[1]+o);if(f>m){m=f;b=o;}if(f>=29){b=o;break;}}q[1]+=b;}
 pins.insertAdjacentHTML("beforeend",'<button class="rw-pin mo-pin" data-mo="drift" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px" aria-label="'+T.name+'"><i>'+ICON+'</i></button>');pins.lastElementChild.onclick=go;
 if(pl){const b=document.createElement("button");b.dataset.mo="drift";b.textContent=T.name;b.onclick=go;const t=pl.querySelector('[data-mo="track"]');pl.insertBefore(b,t?t.nextSibling:pl.children[2]||null);}});
wrapF(RWMO,"frame",(g,a)=>{g.apply(RWMO,a);const S=a[0],d=S.dr,dt=a[1];if(!d)return;score(S,dt);if(d.mk)tyres(S,dt);hud(S);
 if(d.G&&S.frame%10===0){const m=RWMO.me(S);d.G.visible=Math.hypot(m.x-D.x,m.z-D.z)<900;const L=S.life;if(L){const k=1-0.42*Math.max(L.dusk||0,L.night||0);if(k!==d.lk){d.lk=k;for(const q of d.G.userData.lit)q.color.setHex(0xc4c0b8).multiplyScalar(k);}}}});

function draw(S){const A=RWTA,G=new THREE.Group();G.name="rwDrift";G.userData.lit=[];const B=A.batches(),p=A.pen(B,[D.x,D.z],0),U=x=>x-D.x,V=z=>z-D.z,G0=0.045,wh=[0.42,0.42,0.40],[a,b,c,d]=D.lot,w=D.way;
 {const q=B("asph"),o=q.p.length/3,Q=[];const nx=4,nz=6;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const u0=U(a+(c-a)*i/nx),u1=U(a+(c-a)*(i+1)/nx),v0=V(b+(d-b)*j/nz),v1=V(b+(d-b)*(j+1)/nz);p.flat("asph",u0,v0,u1,v1,G0,[1,1,1]);Q.push([u0,v0],[u1,v0],[u1,v1],[u0,v1]);}
  const n=q.p.length/3-o;for(let i=0;i<n;i++){if(q.r)q.r.push(9,9);if(q.u){q.u[(o+i)*2]=q.p[(o+i)*3]/6;q.u[(o+i)*2+1]=q.p[(o+i)*3+2]/6;}}}
 // the way in over the pavement
 p.flat("trim",U(w[0]+0.4),V(w[1]),U(w[2]+0.05),V(w[3]),0.165,"#8b8780");for(const z of[w[1],w[3]])p.box(U(w[0]+0.5),0,V(z)-0.12,U(w[2]+0.1),0.2,V(z)+0.12,"#b9b4a9");
 for(let i=0;i<3;i++){const x=1219+i*4.2;p.face("mark",[[U(x),G0+0.013,V(-191.2)],[U(x),G0+0.013,V(-188.8)],[U(x+1.6),G0+0.013,V(-190)]],[0,1,0],wh);}
 // two painted rings that touch: a figure of eight to follow
 for(const q of D.rings){const n=88;for(let i=0;i<n;i+=2){const t=i/n*2*PI,e=(i+1)/n*2*PI,P=(g,r)=>[U(q[0]+Math.cos(g)*r),G0+0.013,V(q[1]+Math.sin(g)*r)];p.face("mark",[P(t,D.r-0.13),P(e,D.r-0.13),P(e,D.r+0.13),P(t,D.r+0.13)],[0,1,0],wh);}}
 for(const q of D.walls)p.box(U(q[0]-q[2]),0,V(q[1]-q[3]),U(q[0]+q[2]),0.5,V(q[1]+q[3]),"#a9a498");
 {const[x,z]=D.sign,u=U(x),v=V(z);for(const s of[-0.8,0.65])p.box(u-0.07,0,v+s,u+0.07,2.2,v+s+0.15,"#3a3f46");p.box(u-0.1,1.7,v-1.5,u+0.1,3.1,v+1.5,"#20262c");
  const cv=document.createElement("canvas");cv.width=290;cv.height=130;const X=cv.getContext("2d");X.fillStyle="#20262c";X.fillRect(0,0,290,130);X.fillStyle="#f3f0e8";X.font="600 58px 'Avenir Next','Helvetica Neue',Arial,sans-serif";X.textAlign="center";X.textBaseline="middle";X.fillText(T.sign,145,67,262);const mt=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),color:0xc4c0b8});mt.userData.lin=1;G.userData.lit.push(mt);
  // both faces in one mesh
  const g=new THREE.BufferGeometry(),P=[],I=[],uv=[];for(const s of[-1,1]){const o=P.length/3;for(const[h,y,t,r]of[[-1,1.74,0,0],[1,1.74,1,0],[1,3.06,1,1],[-1,3.06,0,1]]){P.push(x+s*0.105,y,z-s*h*1.45);uv.push(t,r);}I.push(o,o+1,o+2,o,o+2,o+3);}g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);G.add(new THREE.Mesh(g,mt));}
 A.flush(S,B,G,true);S.scene.add(G);return G;}
function paintMap(S){if(!S.mapImg)return;const x=S.mapImg.getContext("2d"),b=S.M.bounds,k=S.mapK,L=D.lot;x.fillStyle="#6d727a";x.fillRect((L[0]-b[0])*k,(L[1]-b[1])*k,(L[2]-L[0])*k,(L[3]-L[1])*k);x.fillRect((1204-b[0])*k,(D.way[1]-b[1])*k,(L[0]-1204)*k,(D.way[3]-D.way[1])*k);x.strokeStyle="#d9d7cf";x.lineWidth=Math.max(1,1.4*k);for(const q of D.rings){x.beginPath();x.arc((q[0]-b[0])*k,(q[1]-b[1])*k,D.r*k,0,2*PI);x.stroke();}}
O.info=()=>{const S=RW.S,d=S&&S.dr;return d?{s:Object.assign({},d.s),run:d.run&&{p:d.run.p,k:d.run.k,gap:d.run.gap},y:d.y&&{st:d.y.st,t:d.y.t,p:d.y.p},on:d.on,marks:d.mk?d.mk.n:0,vis:!!(d.mk&&d.mk.M.visible),res:d.res||null}:null;};O.begin=()=>begin(RW.S);
let done=0;function css(){if(done)return;done=1;const s=document.createElement("style");s.textContent=`
#rwDft{display:flex;align-items:baseline;gap:12px;border-left:1px solid var(--ln);white-space:nowrap;font-variant-numeric:tabular-nums;color:#fff}#rwDft b{font-size:22px;line-height:1;font-weight:700;color:#ffc37a}#rwDft u,#rwDft i{text-decoration:none;font-style:normal;font-size:16px;line-height:1}#rwDft u:empty{display:none}#rwDft i{color:#d5d8e0}
#rw.rw-dft #rwNote{opacity:0}
.df-p{font-size:17px;color:#d5d8e0;font-variant-numeric:tabular-nums}.df-p b{font-size:40px;line-height:1.1;font-weight:700;color:#fff}.df-m{margin:6px 0 2px;font-size:17px;line-height:1.4}.df-m:empty{display:none}.df-m i{display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:8px;vertical-align:-1px}.df-m .m1{background:#b5763f}.df-m .m2{background:#c3c8cf}.df-m .m3{background:#e6b53c}#dfA,#dfC{width:100%}#dfC{margin-top:8px}
`;document.head.appendChild(s);}
})();
