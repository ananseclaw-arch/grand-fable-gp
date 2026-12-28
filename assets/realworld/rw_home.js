/* rw_home.js - stage 3 (job 1227-0330): the six home rooms. Buying them in the house shop, their doors in the house, going in and out, and drawing them.
   Rules: rw_home_sim.js. What each room does: rw_home_rooms.js. The pool: rw_home_pool.js. Shapes and baked light: rooms/<id>.bin (tools/realworld/build_rooms.js).
   A room is its own small scene, loaded when you go in and thrown away when you leave; the city stands still meanwhile. The rooftop is the one exception:
   it is built on the real roof, so the view is the real city. Words and prices: RW_PACK.home. Switch: RW_VER.on.home. */
(function(){"use strict";
if(!window.RWHM||!window.RWMO||!window.RW_PACK||!RW_PACK.home||!RW.on("home")||!RW.on("interiors"))return;
const M=RWHM,PK=RW_PACK,T=PK.home.words,PRICE=PK.home.price,KID=RW_VER.id==="kids",HM=RWM.HOME,$=id=>document.getElementById(id),E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const O={v:1,DECOR:{},T};window.RWHR=O;
const wrapF=(o,k,f)=>{const g=o[k];o[k]=function(...a){return f.call(this,g,a);};};
const sv=(d,w)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(w||2.2)+'" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IC=O.IC={door:sv("M5 21V4h11v17M3 21h17M13 12v1.500"),out:sv("M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"),play:sv("M7 5l12 7-12 7z"),stop:sv("M7 7h10v10H7z"),sit:sv("M6 4v9h9l2 7M6 13v7"),note:sv("M9 18V5l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"),cup:sv("M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8"),people:sv("M9 11a3.200 3.200 0 1 0 0-6.400A3.200 3.200 0 0 0 9 11zM3 19.500c.4-3.600 2.800-5.500 6-5.500s5.600 1.900 6 5.500M17 8v6M20 11h-6"),car:sv("M4 15v-3l2-5h12l2 5v3zM3 15h18v3H3zM7.500 18v2M16.500 18v2"),bolt:sv("M13 3L5 14h6l-1 7 8-11h-6z"),eye:sv("M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"),sun:sv("M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"),paint:sv("M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"),next:sv("M9 6l6 6-6 6",2.6),up:sv("M12 19V5M6 11l6-6 6 6",2.6),down:sv("M12 5v14M6 13l6 6 6-6",2.6),ring:sv("M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"),drink:sv(KID?"M7 8h10l-1 13H8L7 8M13 8l2-5h3M7 12h10":"M5 4h14l-7 8zM12 12v8M8 20h8"),ball:sv("M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12c6 3 12 3 18 0M12 3c-3 6-3 12 0 18"),look:sv("M4 5h7v6H4zM13 5h7v14h-7zM4 13h7v6H4z")};

/* ================= the paint pots: one set for each look of each room. Anything not named keeps the base colour ================= */
const BASE={wall:"#d8d0c2",ceil:"#e9e4da",trim:"#5e4129",floor:"#a98458",door:"#6b4a30",brass:"#b79552",glow:"#ffe4bd",black:"#17181b",steel:"#a9adb1",sofa:KID?"#3f7f86":"#70747a",cush:KID?"#e2a53a":"#b4552f",linen:"#e9e4da",white:"#f1eee7",wood:"#8a623f",pot:"#c9c2b5",leaf:"#48692f",rug:KID?"#d8c9a4":"#b9ab96",accent:KID?"#e8702a":"#9c3b2e",corn:"#f3d576",glow2:"#4fd8ff",rubber:"#1d1e20",stone:"#bdb6a8"};
const LOOKS=O.LOOKS={
 theater:[{wall:"#35161a",ceil:"#120d13",panel:"#6e222a",curtain:"#8e1f2b",seat:"#7d2430",carpet:"#2b1b22",trim:"#b79552",door:"#4a2a1e",star:"#cfd8ff"},
  {wall:"#131b30",ceil:"#080c18",panel:"#223056",curtain:"#1c2a5a",seat:"#2f4578",carpet:"#141a2b",trim:"#8fa3c8",door:"#1f2740",star:"#bfe6ff",glow:"#bcd6ff",brass:"#8fa3c8"},
  {wall:"#cfc4b0",ceil:"#e5dfd2",panel:"#e8dfcc",curtain:"#a5533a",seat:"#c9a679",carpet:"#6f5f4e",trim:"#6b5138",door:"#8a623f",star:"#fff1cf"}],
 studio:[{wall:"#8c7a66",ceil:"#2b2622",floor:"#8d6540",foam:"#2d2a28",foam2:"#a55a2a",desk:"#5e4129",screen:"#0f1620",wave:"#ffb347",cone:"#23252a",strip:"#ffc890",trim:"#4a3424"},
  {wall:"#1c1930",ceil:"#0d0b18",floor:"#2a2433",foam:"#14121f",foam2:"#4b2a86",desk:"#1b1b24",screen:"#07101c",wave:"#3fe8ff",cone:"#2a2440",strip:"#c05bff",trim:"#0f0d1a",wood:"#3a2f4d",glow2:"#ff4fd2",rug:"#2b2140",accent:"#ff3d8b",glow:"#cdb6ff",door:"#2a2440"}],
 gallery:[{wall:"#e6e1d7",ceil:"#f0ede6",floor:"#cfc9bd",plinth:"#f2efe8",velvet:"#7d1f2c",frame:"#4a3220",sky:"#cfe4ff",trim:"#b9ae99",rug:"#8b2f33",door:"#4a3220"},
  {wall:"#1b2430",ceil:"#0e131b",floor:"#3a3f47",plinth:"#20252d",velvet:"#1f3f6b",frame:"#c9a557",sky:"#5d7fb8",trim:"#c9a557",rug:"#10233d",door:"#10151d",brass:"#e0bd66"}],
 roof:[{deck:"#9a6a42",edge:"#d8cfc0",sofa:KID?"#2f7f8a":"#5b6b73",planter:"#3a3d40",umbrella:"#e9dcc0",stone:"#cfc6b4",bulb:"#ffe0a8",flame:"#ff8a2a",flame2:"#ffd257",wood:"#7a5232"},
  {deck:"#d9d4c8",edge:"#f1eee6",sofa:KID?"#e06a3a":"#e8e2d4",cush:"#2f6f9f",planter:"#f1eee6",umbrella:"#2f6f9f",stone:"#a9a294",bulb:"#fff0c8",flame:"#ff8a2a",flame2:"#ffd257",wood:"#b08a5c"}],
 guest:[{wall:"#e2d3bb",floor:"#a97c50",sofa:"#b98d5f",cush:"#3f6f66",blanket:"#a5533a",curtain:"#d9c3a0",panel:"#efe6d4",rug:"#c8b28c",trim:"#8a623f"},
  {wall:"#c5d9df",floor:"#b79c7a",sofa:"#2f6280",cush:"#e8c46a",blanket:"#1f4f73",curtain:"#eef2f0",panel:"#f4f3ee",rug:"#d8d2c0",trim:"#f1eee7",door:"#2f6280",accent:"#e07a4f"}],
 bay:[{wall:"#d9d9d6",ceil:"#bfc1c3",floor:"#6b6e72",line:"#f2f2ee",stripe:KID?"#e8702a":"#c1121f",post:"#e8eaec",turn:"#4a4d52",ring:"#7fe0ff",strip:"#8fd8ff",tool:"#b3121d",trim:"#8c8f93"},
  {wall:"#17191d",ceil:"#0c0d10",floor:"#1f2124",line:"#c9a557",stripe:"#c9a557",post:"#24272c",turn:"#101113",ring:"#ffc04d",strip:"#ffb34a",tool:"#202226",trim:"#3a3d42",sofa:"#3b2f28",door:"#24272c",wood:"#3a2c20"},
  {wall:"#eef1f4",ceil:"#20242b",floor:"#2b2f36",line:"#ffd21f",stripe:"#1456c8",post:"#1456c8",turn:"#c1121f",ring:"#ffffff",strip:"#ffffff",tool:"#1456c8",trim:"#1456c8",sofa:"#1456c8"}]};
const lin=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return c;};

/* ================= start / stop ================= */
wrapF(RWMO,"init",(g,a)=>{const S=a[0];g.apply(RWMO,a);S.hm=M.load(RWMO.read().hm);if(window._rwReplay){if(M.addReplay(S.hm,window._rwReplay))window._rwReplay=null;RW.save({hm:S.hm});}});
const save=O.save=S=>{RW.save({hm:S.hm,m:S.mo.w});};
wrapF(RWMO,"stop",(g,a)=>{const S=a[0];if(S.area)drop(S,true);for(const f of O.stops)f(S);if(S.hmd){S.hmd.forEach(d=>{S.scene.remove(d);d.geometry.dispose();d.material.map&&d.material.map.dispose();d.material.dispose();});S.hmd=null;}return g.apply(RWMO,a);});
O.stops=[];

/* ================= doors in the house: a lit plate on the floor with the room's name, only for rooms you own ================= */
function plate(S,R){const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.translate(128,128);x.strokeStyle="#ffb13d";x.lineWidth=10;x.beginPath();x.arc(0,0,112,0,7);x.stroke();x.globalAlpha=0.28;x.fillStyle="#ffb13d";x.fill();x.globalAlpha=1;x.fillStyle="#fff";x.font="700 34px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";
 const words=R.name.split(" "),lines=[""];for(const w of words){const t=(lines[lines.length-1]+" "+w).trim();if(t.length>12&&lines[lines.length-1])lines.push(w);else lines[lines.length-1]=t;}lines.forEach((l,i)=>x.fillText(l,0,(i-(lines.length-1)/2)*40));
 const t=new THREE.CanvasTexture(c);t.anisotropy=4;const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false});m.userData.lin=1;m.userData.rwp=1;const q=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.25).rotateX(-Math.PI/2),m);q.position.set(HM.x+R.door.u,0.1,HM.z+R.door.v);q.renderOrder=5;q.name="door:"+R.id;return q;}
function plates(S){const h=S.mo.home;if(!h||h.state!=="on")return;S.hmd=S.hmd||[];for(const R of M.ROOMS)if(S.hm.own.includes(R.id)&&!S.hmd.some(q=>q.name==="door:"+R.id)){const q=plate(S,R);S.hmd.push(q);S.scene.add(q);}const me=RWMO.me(S),near=Math.hypot(me.x-HM.x,me.z-HM.z-10)<90;for(const q of S.hmd)q.visible=near;}
const nearDoor=(S,m)=>{let b=null,bd=1.35;for(const R of M.ROOMS){if(!S.hm.own.includes(R.id))continue;const d=Math.hypot(m.x-HM.x-R.door.u,m.z-HM.z-R.door.v);if(d<bd){bd=d;b=R;}}return b;};
RWMO.acts.push((S,m)=>{if(!S.hm||S.area||S.mode!=="walk"||S.fall)return null;const R=nearDoor(S,m);return R?{k:"room:"+R.id,t:T.enter.replace("#",R.name),i:IC.door,f:()=>O.enter(S,R.id)}:null;});
wrapF(RWMO,"frame",(g,a)=>{g.apply(RWMO,a);const S=a[0];if(!S.hm)return;if(S.frame%15===0)plates(S);for(const f of O.frames)f(S,a[1]);});
O.frames=[];

/* ================= the house shop: a tab for the rooms ================= */
let sure="",open="";
O.tab=S=>{const w=S.mo.w;return'<p class="sub">'+E(T.shopSub)+'</p><div class="hm-list">'+M.ROOMS.map(R=>{const has=S.hm.own.includes(R.id),c=PRICE[R.id],cur=M.look(S.hm,R.id);
  return'<div class="hm-row" data-room="'+R.id+'"><div class="hm-top"><i>'+IC.door+'</i><span><b>'+E(R.name)+'</b><small>'+E(has?R.where:T.about[R.id])+'</small></span>'+(has?'<em>'+E(T.yours)+'</em>':'<button class="hm-buy" data-buy="'+R.id+'">'+(sure===R.id?'<span class="mo-buy hot">'+E(T.sure.replace("#",RWMO.money(c)))+'</span>':w.c>=c?'<span class="mo-buy">'+E(RWMO.money(c))+'</span>':'<span class="mo-need">'+E(RWMO.money(c))+'</span>')+'</button>')+'</div>'
   +(has?'<div class="hm-looks" role="group" aria-label="'+E(T.looks)+'">'+R.looks.map((n,i)=>'<button data-look="'+R.id+':'+i+'" aria-pressed="'+(i===cur)+'" class="'+(i===cur?"on":"")+'"><u style="background:'+swatch(R.id,i)+'"></u>'+E(n)+'</button>').join("")+'</div><button class="rw-btn hm-go" data-goto="'+R.id+'">'+E(T.goThere)+'</button>':"")+'</div>';}).join("")+'</div>';};
const swatch=(id,i)=>{const L=LOOKS[id][i];return"linear-gradient(135deg,"+(L.wall||L.deck)+" 0 55%,"+(L.seat||L.velvet||L.stripe||L.sofa||L.foam2)+" 55% 100%)";};
O.wire=(S,sh,again,say)=>{const w=S.mo.w,q=(s,f)=>sh.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
 q("[data-buy]",b=>{const id=b.dataset.buy,c=PRICE[id];if(w.c<c){sure="";say(RWMO.T.short.replace("#",RWMO.money(c-w.c)));again();return;}if(sure!==id){sure=id;say("");again();return;}sure="";if(M.buy(S.hm,w,PRICE,id)==="ok"){save(S);say('<b class="mo-ok">'+RWMO.T.bought+'</b>');plates(S);}again();});
 q("[data-look]",b=>{const[id,i]=b.dataset.look.split(":");if(M.setLook(S.hm,id,+i)){save(S);say("");again();}});
 q("[data-goto]",b=>{RWUI.closeSheet(S);goDoor(S,b.dataset.goto);});};
/* from the house shop: straight to the door, if you are at home */
function goDoor(S,id){const R=M.room(id),x=HM.x+R.door.u,z=HM.z+R.door.v;if(!S.W.home||!S.W.home.lot(RWMO.me(S).x,RWMO.me(S).z)){RWUI.toast(S,T.atHome);return;}if(S.mode!=="walk"){if(!RW.getOut()){RWUI.toast(S,T.stopFirst);return;}}Object.assign(S.walk,{x,z:z+0.01,v:0});S.cam.position.set(x,2.4,z+2.4);RWUI.toast(S,R.where);}
O.goDoor=goDoor;

/* ================= the room shader: baked day light and lamp light x the paint of the chosen look, with the same hand-drawn textures as the house ================= */
const VS="attribute vec3 aDay,aNt;attribute vec2 aK;attribute float aM;uniform vec3 uPal[32];uniform float uNight;varying vec3 vCol,vWP,vWN;varying float vM;vec3 dec(vec3 c){return pow(c,vec3(2.2))*2.0;}void main(){vec3 p=uPal[int(aK.x+0.5)]*(aK.y/128.0);vCol=aM>8.5&&aM<9.5?p:p*mix(dec(aDay),dec(aNt),uNight);vM=aM;vec4 w=modelMatrix*vec4(position,1.0);vWP=w.xyz;vWN=normal;gl_Position=projectionMatrix*viewMatrix*w;}";
const FS=`uniform float uDim,uE,uT,uSunK;uniform vec3 uSunD,uTint;varying vec3 vCol,vWP,vWN;varying float vM;
float hq(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}
float hln(float x,float w){float d=fwidth(x);return (1.0-smoothstep(w,w+max(d,0.0005),abs(x)))*min(1.0,w/max(d,0.0005));}
vec3 tex(float m,vec3 p,vec3 n){vec3 a=abs(n);vec2 q=a.y>0.6?p.xz:a.x>a.z?p.zy:p.xy;float f=1.0-smoothstep(9.0,30.0,length(p-cameraPosition));
 if(m<0.5)return vec3(1.0);
 if(m<1.5){float r=floor(q.y/0.17),o=hq(vec2(r,3.0))*2.2,c=floor((q.x+o)/2.2),t=hq(vec2(r,c));float g=hln(fract(q.y/0.17+0.5)-0.5,0.012)+hln(fract((q.x+o)/2.2+0.5)-0.5,0.0011);return vec3(0.80+0.36*t+0.16*f*(vn(vec2(q.x*2.2+t*40.0,q.y*46.0))-0.5))*(1.0-0.45*min(1.0,g)*f);}
 if(m<2.5)return vec3(0.84+0.32*vn(vec2(q.x*3.0+q.y*3.0,q.y*34.0-q.x*2.0)));
 if(m<3.5)return vec3(0.93+0.16*f*(vn(q*170.0)-0.5)+0.10*(vn(q*9.0)-0.5));
 if(m<4.5){float v=vn(q*1.3+vn(q*3.1)*1.6),w=abs(v-0.5);return mix(vec3(0.72,0.71,0.70),vec3(1.03),smoothstep(0.0,0.07,w))*(0.96+0.08*vn(q*5.0));}
 if(m<5.5){vec2 t=q/0.6,c=floor(t);float g=hln(fract(t.x+0.5)-0.5,0.006)+hln(fract(t.y+0.5)-0.5,0.006);return vec3(0.93+0.12*hq(c))*(1.0-0.28*min(1.0,g));}
 if(m<6.5){float r=floor(q.y/0.62),o=mod(r,2.0)*0.6;vec2 t=vec2((q.x+o)/1.24,q.y/0.62),c=floor(t);float g=hln(fract(t.x+0.5)-0.5,0.004)+hln(fract(t.y+0.5)-0.5,0.008);return vec3(0.86+0.24*hq(c)+0.22*(vn(q*2.6)-0.5))*(1.0-0.30*min(1.0,g));}
 if(m<7.5){float s=step(0.5,fract(q.y*1.6+0.12*sin(q.x*9.0)));return vec3(0.84+0.14*s+0.12*f*(vn(q*90.0)-0.5));}
 if(m>13.5)return vec3(0.88+0.28*f*(vn(q*120.0)-0.5)+0.18*(vn(q*14.0)-0.5)+0.10*step(0.82,vn(q*7.0)));
 if(m>12.5)return vec3(0.72+0.6*vn(q*7.0));
 return vec3(1.0);}
void main(){vec3 n=normalize(vWN),d=normalize(vWP-cameraPosition);vec3 c=vCol*uE;
 if(vM>8.5&&vM<9.5)c=vCol*(1.5+0.06*sin(uT*9.0+vWP.x*31.0+vWP.z*17.0))*mix(1.0,uDim,0.35);
 else{c*=tex(vM,vWP,n)*uDim;
  if(vM>7.5&&vM<8.5){vec3 r=reflect(d,n);float fr=0.04+0.5*pow(1.0-abs(dot(n,d)),4.0);float band=smoothstep(0.55,0.8,vn(r.xz*2.4+r.y*3.0));c+=(vec3(0.10,0.11,0.13)+vec3(0.55,0.52,0.48)*band)*fr*uDim*(0.35+dot(vCol,vec3(0.6)));}}
 c*=uTint*(1.0+uSunK*(max(dot(n,uSunD),0.0)-0.38)*0.85);
 gl_FragColor=vec4(c,1.0);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`;
function roomMat(){const u={uPal:{value:Array.from({length:32},()=>new THREE.Color(1,0,1))},uNight:{value:0},uDim:{value:1},uE:{value:1.55},uT:{value:0},uSunK:{value:0},uSunD:{value:new THREE.Vector3(0,1,0)},uTint:{value:new THREE.Vector3(1,1,1)}};const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS,extensions:{derivatives:true}});m.userData.lin=1;m.userData.rwp=1;return m;}
function paint(A){const L=Object.assign({},BASE,A.R.paints?A.R.paints[A.look||0]:LOOKS[A.id][M.look(A.S.hm,A.id)]);A.pal=L;A.mat.uniforms.uPal.value.forEach((c,i)=>{const k=A.head.keys[i];if(k)c.copy(lin(L[k]||"#8a8a8a"));});}
function mesh(A){const I=A.head,ab=A.bin;let o=A.off;const P=new Int16Array(ab,o,I.nv*4);o+=I.nv*8;const C=new Uint8Array(ab,o,I.nv*8);o+=I.nv*8;const N=new Int8Array(ab,o,I.nv*4);o+=I.nv*4;const X=new Uint16Array(ab,o,I.ni);
 for(const p of I.parts){if(p.name!=="base"&&p.name!==(KID?"kid":"adult"))continue;const k=p.v1-p.v0,ps=new Float32Array(k*3),ns=new Float32Array(k*3),d=new Uint8Array(k*3),n=new Uint8Array(k*3),q=new Uint8Array(k*2),m=new Uint8Array(k);
  for(let i=0;i<k;i++){const a=p.v0+i;for(let j=0;j<3;j++){ps[i*3+j]=P[a*4+j]*I.u;ns[i*3+j]=N[a*4+j]/127;d[i*3+j]=C[a*8+1+j];n[i*3+j]=C[a*8+4+j];}q[i*2]=C[a*8];q[i*2+1]=C[a*8+7];m[i]=N[a*4+3];}
  const g=new THREE.BufferGeometry(),at=(nm,arr,s,nz)=>g.setAttribute(nm,new THREE.BufferAttribute(arr,s,nz));at("position",ps,3);at("normal",ns,3);at("aDay",d,3,true);at("aNt",n,3,true);at("aK",q,2);at("aM",m,1);g.setIndex(new THREE.BufferAttribute(X.slice(p.start,p.start+p.count),1));g.computeBoundingSphere();
  const me=new THREE.Mesh(g,A.mat);me.name="room:"+p.name;me.matrixAutoUpdate=false;A.group.add(me);}}

/* ================= going in and coming out ================= */
const files={};
const fetchBin=id=>files[id]||(files[id]=fetch(GP_RW.dir+"rooms/"+id+".bin?v="+GP_RW.v).then(r=>{if(!r.ok)throw new Error("room "+r.status);return r.arrayBuffer();}));
const fade=(on)=>{const f=$("rwFade");if(f)f.classList.toggle("on",on);};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
O.busy=false;
/* stage 4: other buildings register here (rw_in.js): defs[id] = {name, sub, paints:[{...}], looks:[..], look(S)}. entered/left = told when a room opens and closes */
O.defs={};O.entered=[];O.left=[];
O.enter=async function(S,id){const def=O.defs[id];if(O.busy||S.area||!(def||S.hm.own.includes(id))||S.mode!=="walk")return false;O.busy=true;css();S.paused=true;S.release&&S.release();fade(true);
 try{const bin=await fetchBin(id);delete files[id];await wait(230);if(RW.S!==S)return false;
  const n=new DataView(bin).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(bin,4,n))),R=def||M.room(id),roof=id==="roof";
  const A={id,R,S,look:def&&def.look?def.look(S):0,head,bin,off:4+n,roof,group:new THREE.Group(),mat:roomMat(),half:[head.size[0],head.size[1]],h:head.size[2],blocks:head.blocks.slice(),spots:head.spots,keep:[],t:0,sit:null,stops:[],
   back:{x:S.walk.x,z:S.walk.z,yaw:S.walk.yaw,cy:S.cy,near:S.cam.near},ox:roof?HM.x:0,oz:roof?HM.z+5:0,oy:roof?5.95:0};
  A.group.position.set(A.ox,A.oy,A.oz);mesh(A);paint(A);
  if(roof){A.scene=S.scene;S.scene.add(A.group);A.fake=null;}else{A.scene=new THREE.Scene();A.scene.background=lin(A.pal.ceil||"#111111");A.scene.add(A.group);
   const hemi=new THREE.HemisphereLight(lin("#f2f0ea"),lin("#6a5a4a"),0.75),sun=new THREE.DirectionalLight(lin("#fff1dd"),0.9);sun.position.set(2,6,3);A.scene.add(hemi,sun);
   A.cam=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,0.12,120);
   // the people system draws into whatever scene it is given: this one is the city with its own scene, camera and person
   const F=A.fake=Object.create(S);F.scene=A.scene;F.cam=A.cam;F.fk=null;F.PD={folk:S.PD.folk,list:[]};F.mo=null;F.lo=S.lo;F.mode="walk";F.frame=0;F.t=S.t;F.walk=null;}
  const sp=A.spots.start||[0,0],face=roof?Math.PI:Math.atan2(-sp[0],-head.size[1]*0.2-sp[1]);A.walk=RWS.newWalker(A.ox+sp[0],A.oz+sp[1],face);A.walk.gy=A.oy;A.walk.y=A.oy;if(A.fake)A.fake.walk=A.walk;
  S.area=A;S.walk=A.walk;for(const f of O.entered)f(S,A);S.cy=roof?-Math.PI*0.75:face;A.camAt=null;S.stick=null;S.keys.clear();
  const d=O.DECOR[id];if(d&&d.enter)await d.enter(A);if(S.area!==A)return false;
  if(!roof&&!S.X&&S.wm){A.scene.add(S.wm.g);}
  const tt=$("rwToast");if(tt)tt.classList.remove("on");hud(A);O.tick(A,0.016);S.paused=false;return true;}
 catch(e){console.warn("room "+id,e);S.errors.push("room "+id+": "+(e&&e.stack||e));drop(S);RWUI.toast(S,T.loadFail);S.paused=false;return false;}
 finally{O.busy=false;setTimeout(()=>fade(false),60);}};
/* everything the room made is given back to the phone */
function disposeAll(root){const seen=new Set(),kill=o=>{if(o&&!seen.has(o)){seen.add(o);o.dispose&&o.dispose();}};root.traverse(o=>{if(o.userData.keep)return;if(o.geometry)kill(o.geometry);if(o.material)for(const m of[].concat(o.material)){if(m.userData.keepMap!==1)for(const k of["map","matcap","alphaMap"])if(m[k]){const c=m[k].image;kill(m[k]);if(c&&c.tagName==="CANVAS")c.width=c.height=0;/* WebKit keeps a canvas's picture until it is emptied */}if(m.uniforms&&m.uniforms.map&&m.uniforms.map.value)kill(m.uniforms.map.value);kill(m);}});}
function drop(S,stopping){const A=S.area;if(!A)return;S.area=null;const d=O.DECOR[A.id];try{for(const f of O.left)f(S,A,stopping);for(const f of A.stops)f();if(d&&d.leave)d.leave(A);}catch(e){S.errors.push(String(e));}
 if(A.fake){const F=A.fake.fk;if(F){for(const id in F.by){const o=F.by[id];for(const q of o.mesh){A.scene.remove(q);q.geometry.dispose();q.dispose&&q.dispose();}o.mesh[0].material.dispose();}F.tex.dispose();F.depth.dispose();for(const q of[F.blob,F.phone]){q.geometry.dispose();q.material.dispose();A.scene.remove(q);}}
  if(S.wm&&S.wm.g.parent===A.scene)S.scene.add(S.wm.g);}
 A.scene.remove(A.group);disposeAll(A.group);if(!A.roof)S.renderer.renderLists.dispose();
 S.walk=RWS.newWalker(A.back.x,A.back.z,A.back.yaw);S.cy=A.back.cy;S.cam.position.set(S.walk.x-Math.sin(S.cy)*2.4,2.4,S.walk.z-Math.cos(S.cy)*2.4);A.head=A.bin=null;
 const el=$("hmUI");if(el)el.remove();const rw=$("rw");if(rw)rw.classList.remove("hm-in","hm-roof","hm-watch");}
O.leave=async function(S,quick){const A=S.area;if(!A||O.busy)return false;O.busy=true;S.paused=true;if(!quick){fade(true);await wait(230);}if(RW.S!==S){O.busy=false;return false;}drop(S);S.paused=false;S.last=null;O.busy=false;setTimeout(()=>fade(false),60);return true;};

/* ================= the frame inside a room ================= */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
O.night=S=>{const L=S.life;return L?clamp(Math.max(L.night||0,(L.dusk||0)*0.55),0,1):0;};
function walk(A,dt){const S=A.S,w=A.walk;if(A.sit||A.camHold){w.v=0;return;}const inp=RWUI.walkInput(S),m=Math.min(1,Math.hypot(inp.mx||0,inp.mz||0));
 if(m>0.05){const want=Math.atan2(inp.mx,inp.mz),e=Math.atan2(Math.sin(want-w.yaw),Math.cos(want-w.yaw));w.yaw+=clamp(e*9,-7,7)*dt;}
 const top=(inp.run?3.4:1.8)*m;w.v+=(top-w.v)*Math.min(1,dt*9);if(w.v<0.04)w.v=0;if(w.v){const p={x:w.x-A.ox,z:w.z-A.oz};M.move(p,Math.sin(w.yaw)*w.v*dt,Math.cos(w.yaw)*w.v*dt,A.half,A.blocks);const moved=Math.hypot(p.x+A.ox-w.x,p.z+A.oz-w.z);w.x=p.x+A.ox;w.z=p.z+A.oz;w.ph+=moved*2.6;if(moved<w.v*dt*0.2)w.v*=0.6;}}
function camera(A,dt){const S=A.S,w=A.walk,c=A.roof?S.cam:A.cam,asp=innerWidth/innerHeight;if(!A.roof){if(Math.abs(c.aspect-asp)>0.001){c.aspect=asp;c.updateProjectionMatrix();}}
 let px,py,pz,lx,ly,lz,fov=asp>1?52:66;
 if(A.camSet){[px,py,pz,lx,ly,lz,fov]=A.camSet(A,asp);}
 else{const d=(asp>1?3.5:3.9)*(A.roof?1.25:1),s=Math.sin(S.cy),k=Math.cos(S.cy);px=w.x-s*d;pz=w.z-k*d;py=A.oy+(A.roof?3.0:asp>1?2.3:2.65);lx=w.x+s*0.7;ly=A.oy+0.95;lz=w.z+k*0.7;if(!A.roof){px=clamp(px,A.ox-A.half[0]+0.25,A.ox+A.half[0]-0.25);} /* never out through a side wall */ }
  /* stage 4: a room with a wall across it keeps the camera on your side of it: camZ -> [nearest z, farthest z, height, look height] */
  const cz=!A.camSet&&A.camZ&&A.camZ(A);if(cz){pz=clamp(pz,A.oz+cz[0],A.oz+cz[1]);py=cz[2];ly=cz[3];
   if(cz[4]!=null)px=clamp(px,A.ox-cz[4],A.ox+cz[4]);if(cz[5]){lx=w.x+Math.sin(S.cy)*cz[5];lz=w.z+Math.cos(S.cy)*cz[5];}if(cz[6])fov=cz[6];}   /* optional: how far to the side, how far ahead it looks, and the lens */
 const e=A.camAt?1-Math.exp(-dt*(A.camSet?3.2:9)):1;A.camAt=A.camAt||[0,0,0,0,0,0];[px,py,pz,lx,ly,lz].forEach((v,i)=>{A.camAt[i]+=(v-A.camAt[i])*e;});
 c.position.set(A.camAt[0],A.camAt[1],A.camAt[2]);c.lookAt(A.camAt[3],A.camAt[4],A.camAt[5]);if(Math.abs(c.fov-fov)>0.05){c.fov+=(fov-c.fov)*(e===1?1:Math.min(1,dt*4));c.updateProjectionMatrix();}}
function body(A,dt){const S=A.S,F=A.fake;if(window.RWP&&S.X){F.frame++;F.t+=dt;const a=A.cam;a.updateMatrixWorld();RWP.frame(F,dt);}
 else if(S.wm){const w=A.walk,g=S.wm.g;g.visible=!A.camHold;g.position.set(w.x,(w.gy||0)-(w.sit?0.3:0),w.z);g.rotation.y=w.yaw;}}
O.tick=function(A,dt){const S=A.S;A.t+=dt;A.mat.uniforms.uT.value=A.t;A.mat.uniforms.uNight.value=O.night(S);
 if(A.roof){const m=A.mat.uniforms,L=S.life||{},d=clamp(L.dusk||0,0,1),n=clamp(L.night||0,0,1);m.uSunK.value=(1-n)*(1-d*0.4);if(S.sunDir)m.uSunD.value.copy(S.sunDir);m.uTint.value.set(1+0.08*d*(1-n),1-0.18*d*(1-n),1-0.32*d*(1-n));}if(!S.paused)walk(A,dt);
 const d=O.DECOR[A.id];if(d&&d.tick)d.tick(A,dt);camera(A,dt||0.016);
 if(!A.roof){body(A,dt);S.renderer.render(A.scene,A.cam);const i=S.renderer.info.render;S.calls=i.calls;S.tris=i.triangles;}
 if(S.frame%6===0)acts(A);};
/* rw.js asks this first: true = the room drew the frame and the city does not run */
O.cityFrame=(S,dt)=>{const A=S.area;if(!A||A.roof||!A.scene)return false;S.t+=dt;if(O.busy&&!A.camAt)return true;O.tick(A,dt);return true;};
O.frames.push((S,dt)=>{const A=S.area;if(A&&A.roof)O.tick(A,dt);});
/* on the roof the city walker is replaced by the room's own floor and walls, and the camera by the room's */
wrapF(RWS,"walkerStep",(g,a)=>{const S=RW.S;if(S&&S.area&&S.area.roof&&a[1]===S.walk)return;return g.apply(RWS,a);});
wrapF(RWMO,"cam",(g,a)=>{const S=a[0];if(S.area&&S.area.roof)return true;return g.apply(RWMO,a);});

/* ================= the buttons inside ================= */
function hud(A){const rw=$("rw");rw.classList.add("hm-in");if(A.roof)rw.classList.add("hm-roof");const el=document.createElement("div");el.id="hmUI";el.innerHTML='<div class="hm-title"><b>'+E(A.R.name)+'</b><small>'+E(A.R.paints?A.R.sub||"":A.R.looks[M.look(A.S.hm,A.id)])+'</small></div><button class="hm-exit" aria-label="'+E(T.leave)+'">'+IC.out+'<span>'+E(T.leave)+'</span></button><div class="hm-bar"></div>';rw.appendChild(el);
 el.querySelector(".hm-exit").onclick=()=>O.leave(A.S);A.ui=el;A.actK="";acts(A);}
function acts(A){if(!A.ui||A.S.area!==A)return;const d=O.DECOR[A.id],L=d&&d.acts?d.acts(A).filter(Boolean):[];if(!A.sit&&!A.camHold&&!A.noLook&&!A.R.paints)L.push({k:"look",t:T.look,i:IC.look,f:()=>{const n=(M.look(A.S.hm,A.id)+1)%A.R.looks.length;M.setLook(A.S.hm,A.id,n);save(A.S);paint(A);if(!A.roof)A.scene.background=lin(A.pal.ceil||"#111111");A.ui.querySelector(".hm-title small").textContent=A.R.looks[n];d&&d.look&&d.look(A);}});
 const key=L.map(q=>q.k+q.t).join("|");if(key===A.actK){A.actL=L;return;}A.actK=key;A.actL=L;const bar=A.ui.querySelector(".hm-bar");bar.innerHTML=L.map((q,i)=>'<button data-i="'+i+'" data-k="'+q.k+'" class="'+(q.hot?"hot":"")+'">'+q.i+'<span>'+E(q.t)+'</span></button>').join("");
 bar.querySelectorAll("button").forEach(b=>b.onclick=()=>{const q=A.actL[+b.dataset.i];if(q){q.f();A.actK="";acts(A);}});}
O.acts=acts;O.paint=paint;O.say=(S,m)=>RWUI.toast(S,m);
/* keys on a computer: Escape or Q leaves */
wrapF(RWUI,"onKey",(g,a)=>{const[S,k]=a;if(S.area){if((k==="escape"||k==="q")&&!S.sheet){O.leave(S);return true;}if(["e","m","g","c","f","h","r"].includes(k))return true;}return g.apply(RWUI,a);});
/* leaving the app while inside: the saved spot is the door, not a place in the room */
wrapF(RW,"savePlace",(g,a)=>{const S=RW.S;if(S&&S.area){const w=S.walk;S.walk=S.area.back;try{return g.apply(RW,a);}finally{S.walk=w;}}return g.apply(RW,a);});

let cssDone=0;function css(){if(cssDone)return;cssDone=1;const s=document.createElement("style");s.textContent=`
.hm-list{display:flex;flex-direction:column;gap:10px}.hm-row{border-radius:14px;background:rgba(255,255,255,.06);padding:10px 12px}.hm-top{display:flex;align-items:center;gap:12px}.hm-top i{flex:none;width:38px;height:38px;border-radius:11px;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center}.hm-top svg{width:22px;height:22px}.hm-top span{flex:1;min-width:0}.hm-top b{display:block;font:600 17px/1.25 system-ui,-apple-system,Helvetica}.hm-top small{display:block;color:#c3c8d3;font:400 14px/1.35 system-ui,-apple-system,Helvetica}.hm-top em{font-style:normal;color:#7fe39b;font-weight:600}
#rw .hm-buy{min-width:96px;min-height:48px;border:0;background:none;padding:0;display:flex;align-items:center;justify-content:flex-end}
.hm-looks{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#rw .hm-looks button{flex:1;min-width:92px;min-height:48px;border-radius:12px;border:2px solid transparent;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:600;padding:4px 8px;line-height:1.15}#rw .hm-looks button.on{border-color:#ff8c00}.hm-looks u{width:22px;height:22px;border-radius:7px;flex:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}.hm-go{width:100%;margin-top:8px;height:48px!important}
#rw.hm-in>*:not(#rwC):not(#rwL):not(#hmUI):not(#rwStick):not(#rwDrag):not(#rwSheet):not(#rwScrim):not(#rwToast):not(#rwFade):not(#hmFx){display:none!important}
#hmUI{position:absolute;inset:0;z-index:5;pointer-events:none}#hmUI button{pointer-events:auto}
.hm-title{position:absolute;left:calc(12px + var(--sl));top:calc(12px + var(--st));max-width:calc(100% - 150px);padding:9px 14px;border-radius:14px;background:rgba(14,17,23,.74);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.hm-title b{display:block;font:700 17px/1.2 system-ui,-apple-system,Helvetica}.hm-title small{display:block;margin-top:2px;color:#ffcf8a;font:600 13px/1.2 system-ui,-apple-system,Helvetica}
#rw .hm-exit{position:absolute;right:calc(12px + var(--sr));top:calc(12px + var(--st));height:52px;padding:0 16px;border:1px solid rgba(255,255,255,.28);border-radius:26px;background:rgba(14,17,23,.8);display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700}.hm-exit svg{width:22px;height:22px}
.hm-bar{position:absolute;right:calc(10px + var(--sr));bottom:calc(14px + var(--sb));left:calc(var(--wh,168px) - 10px);display:flex;flex-wrap:wrap-reverse;justify-content:flex-end;gap:8px}
#rw .hm-bar button{min-width:76px;min-height:64px;max-width:150px;padding:8px 10px;border:1px solid rgba(255,255,255,.26);border-radius:18px;background:rgba(14,17,23,.82);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:13px;font-weight:700;line-height:1.15;text-align:center}.hm-bar svg{width:24px;height:24px}#rw .hm-bar button.hot{background:#ff8c00;border-color:#ff8c00;color:#1a0f00}
@media (min-width:700px) and (min-height:501px){.hm-bar{left:280px}#rw .hm-bar button{min-width:108px;min-height:84px;font-size:16px}.hm-bar svg{width:30px;height:30px}.hm-title b{font-size:22px}.hm-title small{font-size:15px}}
@media (max-height:500px){#rw .hm-bar button{min-height:54px}.hm-bar{left:190px}}
#rw.hm-watch #rwStick,#rw.hm-watch #rwDrag{display:none!important}
`;document.head.appendChild(s);}
O.css=css;
/* the shop sheet is open before anybody has been in a room */
wrapF(RWMO,"bind",(g,a)=>{g.apply(RWMO,a);css();});
O.info=S=>{const A=S&&S.area;return S&&S.hm?{own:S.hm.own.slice(),look:Object.assign({},S.hm.look),room:A?A.id:null,sit:A?A.sit:null,pos:A?[+(A.walk.x-A.ox).toFixed(2),+(A.walk.z-A.oz).toFixed(2)]:null,acts:A&&A.actL?A.actL.map(q=>q.k):[],busy:O.busy,extra:A&&O.DECOR[A.id]&&O.DECOR[A.id].info?O.DECOR[A.id].info(A):null}:null;};
})();
