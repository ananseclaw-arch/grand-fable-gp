/* rw_quest.js - Real World adventures, the picture side (job 1223-1201). Rules = rw_quest_sim.js (RWQ), cards + book + words = rw_quest_ui.js.
   Draws task markers, the way arrows, friends and pets on the pavement, golden stars, ramps, gates, signboards and the fair.
   Off: ?quest=off (or RWQV.off=true before the city opens): then nothing here runs and the city is the one from before.
   Kid-safety: friends fade away before a fast car gets near, nothing is random, nothing leaves the device. */
(function(){
"use strict";
const V={v:1,off:false};window.RWQV=V;
try{V.off=new URLSearchParams(location.search).get("quest")==="off";}catch(e){}
V.want=()=>!V.off&&!!window.RWQ&&!!window.RWL;
const TAU=Math.PI*2,MPH=2.237,cl=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- pictures shared by the road, the map and the cards (32 x 32 paths) ---------- */
const SH={circle:"M16 2a14 14 0 1 0 0 28a14 14 0 1 0 0-28z",square:"M7 3h18a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z",hex:"M9.4 3.4h13.2L30 16l-7.4 12.6H9.4L2 16z",diamond:"M16 1.5L30.5 16L16 30.5L1.5 16z",shield:"M16 2l12 4v10c0 7-5 11.500-12 14c-7-2.500-12-7-12-14V6z"};
const PAW="M16 15c3 0 6 2.800 6 5.400c0 2.400-2.300 3-3.700 2.500c-1.500-.5-3.100-.5-4.600 0c-1.400.5-3.700-.1-3.700-2.500C10 17.800 13 15 16 15z M10.200 11.500a2 2.500 0 1 0 .01 5a2 2.500 0 1 0-.01-5z M21.800 11.500a2 2.500 0 1 0 .01 5a2 2.500 0 1 0-.01-5z M13.600 7.500a2 2.600 0 1 0 .01 5.200a2 2.600 0 1 0-.01-5.200z M18.400 7.500a2 2.600 0 1 0 .01 5.200a2 2.600 0 1 0-.01-5.200z";
const STAR="M16 4.500l3.500 7.400l8.100 1l-6 5.600l1.600 8L16 22.600l-7.200 3.900l1.600-8l-6-5.600l8.100-1z";
const ICO=V.ICO={
 taxi:{sh:"circle",bg:"#f2c21b",ink:"#1b1608",f:"M9.500 9h13v4h-4.400v11h-4.200V13H9.500z"},
 delivery:{sh:"square",bg:"#c23b2b",ink:"#fff",s:"M8.500 12.500L16 9l7.500 3.500v8L16 24l-7.500-3.500z M8.500 12.500L16 16l7.500-3.500 M16 16v8",w:2.2},
 rescue:{sh:"shield",bg:"#2563a8",ink:"#fff",s:"M11 9.500v12M21 9.500v12M11 15.500h10",w:3.6},
 puppy:{sh:"circle",bg:"#8a5a2b",ink:"#fff",f:PAW},
 parking:{sh:"square",bg:"#1f7a78",ink:"#fff",s:"M8.500 9v14.500h15V9 M16 7.500v10 M12 14l4 4l4-4",w:2.6},
 trial:{sh:"diamond",bg:"#6b46b8",ink:"#fff",f:"M11.500 8h2v1h9l-2.600 3.500L22.500 16h-9v8h-2z"},
 story:{sh:"circle",bg:"#1b1f2a",ink:"#ffd13b",f:STAR},
 star:{sh:null,bg:null,ink:"#ffd13b",f:STAR},
 driver:{sh:"shield",bg:"#2f7a45",ink:"#fff",s:"M10.500 16l4 4l7.500-8.500",w:3.2},
 place:{sh:"hex",bg:"#46597a",ink:"#fff",f:"M16 7.500a6 6 0 0 1 6 6c0 4-6 11-6 11s-6-7-6-11a6 6 0 0 1 6-6z"},
 chapter:{sh:"square",bg:"#6b2d5c",ink:"#ffe1a8",s:"M16 12c-2-1.800-4.500-2.200-7-1.800v11c2.500-.4 5 0 7 1.800c2-1.800 4.500-2.200 7-1.800v-11c-2.500-.4-5 0-7 1.800z M16 12v11",w:2.2},
 goal:{sh:"circle",bg:"#ff8c00",ink:"#1a1206",f:"M11 7.500h2.200v1h9.300l-2.700 3.700l2.700 3.700h-9.300v8.600H11z"}};
V.svg=(k,sz)=>{const o=ICO[k]||ICO.goal;return'<svg class="q-ic" width="'+(sz||32)+'" height="'+(sz||32)+'" viewBox="0 0 32 32" aria-hidden="true">'+(o.sh?'<path d="'+SH[o.sh]+'" fill="'+o.bg+'" stroke="#fff" stroke-width="1.800"/>':'')+(o.f?'<path d="'+o.f+'" fill="'+o.ink+'"/>':'<path d="'+o.s+'" fill="none" stroke="'+o.ink+'" stroke-width="'+o.w+'" stroke-linejoin="round" stroke-linecap="round"/>')+'</svg>';};
V.paint2d=(x,k,cx,cy,sz,al)=>{const o=ICO[k]||ICO.goal,q=sz/32;x.save();x.globalAlpha=al==null?1:al;x.translate(cx-sz/2,cy-sz/2);x.scale(q,q);x.lineJoin=x.lineCap="round";if(o.sh){const p=new Path2D(SH[o.sh]);x.fillStyle=o.bg;x.fill(p);x.strokeStyle="#fff";x.lineWidth=2;x.stroke(p);}if(o.f){x.fillStyle=o.ink;x.fill(new Path2D(o.f));}else{x.strokeStyle=o.ink;x.lineWidth=o.w;x.stroke(new Path2D(o.s));}x.restore();};

/* ---------- friends ---------- */
V.WHO={adwoa:{n:"Adwoa",g:1,skin:"#7a4c2e",top:"#d9632b",leg:"#23262d",hair:"bun"},yaw:{n:"Yaw",g:0,skin:"#4a2f1f",top:"#1f7a78",leg:"#2f3b52",hair:"short"},sena:{n:"Sena",g:2,skin:"#8a5a38",top:"#c9a227",leg:"#5d5648",hair:"long"},ama:{n:"Ama",g:1,skin:"#a86f45",top:"#6b46b8",leg:"#1a1b1e",hair:"puffs"},tunde:{n:"Tunde",g:0,skin:"#7a4c2e",top:"#c23b2b",leg:"#23262d",hair:"cap"},abena:{n:"Abena",g:2,skin:"#4a2f1f",top:"#2563a8",leg:"#7d776a",hair:"wrap"},efua:{n:"Efua",g:1,skin:"#8a5a38",top:"#e9ecef",leg:"#2f3b52",hair:"bun"},kojo:{n:"Kojo",g:0,skin:"#a86f45",top:"#2f7a45",leg:"#5d5648",hair:"short"},kofi:{n:"Kofi",g:0,skin:"#7a4c2e",top:"#e8a51c",leg:"#2f3b52",hair:"short",s:0.8},ananse:{n:"Ananse"}};
const FIGS=["adwoa","yaw","sena","ama","tunde","abena"];

/* ---------- small geometry helpers on top of rw_life's (RWL.kit) ---------- */
function ell(b,K,cx,cy,cz,rx,ry,rz,c,n,m){n=n||10;m=m||7;const P=(i,j)=>{const a=i/n*TAU,e=-Math.PI/2+j/m*Math.PI;return[Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a)];};for(let j=0;j<m;j++)for(let i=0;i<n;i++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],o=b.p.length/3;for(const v of q){b.p.push(cx+v[0]*rx,cy+v[1]*ry,cz+v[2]*rz);const l=Math.hypot(v[0]/rx,v[1]/ry,v[2]/rz)||1;b.n.push(v[0]/rx/l,v[1]/ry/l,v[2]/rz/l);b.c.push(c[0],c[1],c[2]);b.u.push(0.99,0.02);}b.i.push(o,o+1,o+2,o,o+2,o+3);}}
function tube(b,p,q,r0,r1,c,n){n=n||6;const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d)||1,z=d.map(v=>v/l),u=Math.abs(z[1])<0.9?[z[2],0,-z[0]]:[1,0,0],ul=Math.hypot(...u)||1,x=u.map(v=>v/ul),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];for(let i=0;i<n;i++){const o=b.p.length/3;for(const[k,e]of[[i,0],[i+1,0],[i+1,1],[i,1]]){const a=k/n*TAU,s=Math.sin(a),w=Math.cos(a),r=e?r1:r0,B=e?q:p,N=[0,1,2].map(j=>x[j]*w+y[j]*s);b.p.push(B[0]+N[0]*r,B[1]+N[1]*r,B[2]+N[2]*r);b.n.push(...N);b.c.push(c[0],c[1],c[2]);b.u.push(0.99,0.02);}b.i.push(o,o+1,o+2,o,o+2,o+3);}}
/* one flat piece, turned so its front is on the side of N */
function face(K,b,V,N,c,uv){const u=V[0].map((x,i)=>V[1][i]-x),w=V[0].map((x,i)=>V[2][i]-x),d=(u[1]*w[2]-u[2]*w[1])*N[0]+(u[2]*w[0]-u[0]*w[2])*N[1]+(u[0]*w[1]-u[1]*w[0])*N[2];K.poly(b,d>=0?V:V.slice().reverse(),N,c,uv);}
/* a box that can turn: middle, half sizes, yaw */
function tbox(b,K,x,y0,z,hx,y1,hz,yaw,c,uvFront){const s=Math.sin(yaw),w=Math.cos(yaw),P=(a,y,d)=>[x+a*w+d*s,y,z-a*s+d*w],N=(a,d)=>[a*w+d*s,0,-a*s+d*w];const G=K.GREY;
 K.poly(b,[P(-hx,y0,hz),P(hx,y0,hz),P(hx,y1,hz),P(-hx,y1,hz)],N(0,1),uvFront?[1,1,1]:c,uvFront||[G,G,G,G]);K.poly(b,[P(hx,y0,-hz),P(-hx,y0,-hz),P(-hx,y1,-hz),P(hx,y1,-hz)],N(0,-1),c,[G,G,G,G]);
 K.poly(b,[P(hx,y0,hz),P(hx,y0,-hz),P(hx,y1,-hz),P(hx,y1,hz)],N(1,0),c,[G,G,G,G]);K.poly(b,[P(-hx,y0,-hz),P(-hx,y0,hz),P(-hx,y1,hz),P(-hx,y1,-hz)],N(-1,0),c,[G,G,G,G]);K.poly(b,[P(-hx,y1,hz),P(hx,y1,hz),P(hx,y1,-hz),P(-hx,y1,-hz)],[0,1,0],c,[G,G,G,G]);}

/* ---------- pictures for the road ---------- */
const CELL={taxi:0,delivery:1,rescue:2,puppy:3,parking:4,trial:5,story:6,goal:7,chev:8,ring:9,box:10,heart:11,disc:12};
function glyphs(){const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d"),at=n=>[(n%4)*128+64,(n>>2)*128+64];
 for(const k of["taxi","delivery","rescue","puppy","parking","trial","story","goal"]){const[a,b]=at(CELL[k]);V.paint2d(x,k,a,b,112);}
 const on=(n,f)=>{const[a,b]=at(CELL[n]);x.save();x.translate(a,b);x.fillStyle=x.strokeStyle="#fff";x.lineJoin=x.lineCap="round";f();x.restore();};
 on("chev",()=>{x.beginPath();x.moveTo(-54,14);x.lineTo(0,-52);x.lineTo(54,14);x.lineTo(54,54);x.lineTo(0,-10);x.lineTo(-54,54);x.closePath();x.fill();});
 on("ring",()=>{x.lineWidth=9;x.beginPath();x.arc(0,0,48,0,TAU);x.stroke();x.globalAlpha=0.28;x.beginPath();x.arc(0,0,44,0,TAU);x.fill();});
 on("box",()=>{x.lineWidth=7;x.strokeRect(-54,-54,108,108);x.globalAlpha=0.22;x.fillRect(-52,-52,104,104);});
 on("heart",()=>{x.fillStyle="#ff5a6e";x.beginPath();x.moveTo(0,42);x.bezierCurveTo(-70,-8,-34,-58,0,-24);x.bezierCurveTo(34,-58,70,-8,0,42);x.fill();});
 on("disc",()=>{const g=x.createRadialGradient(0,0,4,0,0,58);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(-60,-60,120,120);});
 const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;}
function quads(S,flat,n,tex){const T=THREE,g=new T.InstancedBufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const mk=k=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return a;};const A=mk("aA"),B=mk("aB"),C=mk("aC");g.instanceCount=0;
 const cell="vec2 q=(position.xy*0.5+0.5)*0.97+0.015;float ce=floor(aB.z+0.5);vU=vec2((mod(ce,4.0)+q.x)*0.25,1.0-(floor(ce/4.0)+1.0-q.y)*0.25);vC=aC;";
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:tex}},polygonOffset:flat,polygonOffsetFactor:-9,polygonOffsetUnits:-9,
  vertexShader:"attribute vec4 aA,aB,aC;varying vec2 vU;varying vec4 vC;void main(){"+cell+(flat?"float s=sin(aA.w),c=cos(aA.w);vec2 p=vec2(-position.x*aB.x,position.y*aB.y);gl_Position=projectionMatrix*viewMatrix*vec4(aA.x+p.x*c+p.y*s,aA.y+p.y*aB.w,aA.z-p.x*s+p.y*c,1.0);}":"vec4 mv=viewMatrix*vec4(aA.xyz,1.0);mv.xy+=position.xy*aA.w*max(1.0,-mv.z*0.017);gl_Position=projectionMatrix*mv;}"),
  fragmentShader:"uniform sampler2D t;varying vec2 vU;varying vec4 vC;void main(){vec4 c=texture2D(t,vU);c*=vC;if(c.a<0.01)discard;gl_FragColor=c;}"});m.userData.lin=1;m.userData.rwp=1;
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=flat?4:8;S.scene.add(o);
 return{o,n:0,cap:n,add(x,y,z,w,sx,sy,ce,k,r,gg,b,a){if(this.n>=n)return;const i=this.n++*4;A.array[i]=x;A.array[i+1]=y;A.array[i+2]=z;A.array[i+3]=w;B.array[i]=sx;B.array[i+1]=sy;B.array[i+2]=ce;B.array[i+3]=k;C.array[i]=r;C.array[i+1]=gg;C.array[i+2]=b;C.array[i+3]=a;},
  flush(){g.instanceCount=this.n;o.visible=this.n>0;if(this.n)A.needsUpdate=B.needsUpdate=C.needsUpdate=true;this.n=0;}};}
const ORG=[1,0.55,0],WHT=[1,1,1],GRN=[0.21,0.77,0.42];

/* ---------- init / build ---------- */
V.init=function(S){S.Q=null;if(!V.want())return;try{RWQ.world(S.W);S.Q=RWQ.init(S.W,V.read().q);}catch(e){console.warn("adventure off",e);S.errors.push("adventure "+e);S.W=RWS.world(S.M);S.Q=null;return;}
 S.qv={hold:false,follow:null,route:null,slow:1,air:0,figs:[],t:0,conf:0,jump:0};};
V.read=()=>(typeof P!=="undefined"&&P&&P.rw&&typeof P.rw==="object")?P.rw:(window._rwProf||{});
V.save=S=>{if(S&&S.Q){S.qv.dirty=false;RW.save({q:RWQ.dump(S.Q)});}};
const liftOf=(S,x,z)=>RWS.heightAt(S.W,x,z)+(S.X?S.X.lift(S,x,z):0.02);
/* the seats of the sign picture (rw_life's atlas) used by our boards */
const lin=h=>RWL.kit.lin(h);
function boardTex(){const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d"),F="'Helvetica Neue',Arial,sans-serif";x.fillStyle="#7d8186";x.fillRect(0,0,1024,512);x.textAlign="center";x.textBaseline="middle";
 const put=(i,bg,fg,a,b,ic)=>{const X=(i%2)*512+4,Y=(i>>1)*170+4;x.fillStyle=bg;x.fillRect(X,Y,504,162);x.strokeStyle=fg;x.lineWidth=5;x.strokeRect(X+9,Y+9,486,144);if(ic)V.paint2d(x,ic,X+84,Y+81,112);x.fillStyle=fg;x.textAlign="left";x.font="700 "+(b?52:64)+"px "+F;x.fillText(a,X+(ic?158:40),Y+(b?55:81),340);if(b){x.font="600 44px "+F;x.fillText(b,X+(ic?158:40),Y+111,340);}};
 put(0,"#8c2f22","#fff1d8","Kora Pizza","Hot and fresh","delivery");put(1,"#e9eef2","#1d4f86","Fable City","Clinic","rescue");put(2,"#efe6d6","#6b4522","Animal","Clinic","puppy");put(3,"#1b1f2a","#ffd13b","Fable City","Fair","story");
 const kc=["#d99a1c","#2f7a45","#b3372b","#1b1f2a"];for(let i=0;i<64;i++){x.fillStyle=kc[(i*7+(i>>3))%4];x.fillRect(4+(i%16)*31,344+(i>>4)*20,31,20);}
 const t=new THREE.CanvasTexture(c);t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t;}
const BUV=i=>{const X=(i%2)*512+4,Y=(i>>1)*170+4,a=X/1024,b=(X+504)/1024,t=1-Y/512,o=1-(Y+162)/512;return[[a,o],[b,o],[b,t],[a,t]];};
V.build=function(S){if(!S.Q)return;const T=THREE,K=RWL.kit,W=S.W,q=W.q,v=S.qv,off=k=>({polygonOffset:true,polygonOffsetFactor:-4-k,polygonOffsetUnits:-6-k});
 v.tex=glyphs();v.flat=quads(S,true,64,v.tex);v.up=quads(S,false,40,v.tex);
 v.mt=K.flatMat(S,{map:v.btex=boardTex(),k:"q"});delete v.mt.k;
 const st=K.B(),fl=K.B(),mesh=(b,m,cast)=>{if(!b.i.length)return null;const o=new T.Mesh(K.geo(b),m);o.matrixAutoUpdate=false;o.receiveShadow=!S.lo;o.castShadow=!!cast&&!S.lo;S.scene.add(o);return o;};v.mesh=mesh;
 // jump ramps: a wooden wedge with bright stripes and side walls
 const wood=lin("#8a6236"),dk=lin("#5a3f22"),or=lin("#ff8c00"),wh=lin("#f1efe8"),G=K.GREY,g4=[G,G,G,G];
 for(const r of q.ramps){const P=(a,y,b)=>[r.x+r.sx*a+r.cz*b,y,r.z+r.cz*a-r.sx*b],hw=r.w/2,H=a=>r.h*a/r.len+0.03,n=[-r.sx*r.h/r.len,1,-r.cz*r.h/r.len];for(let i=0;i<9;i++){const a=i,c=i+1;face(K,st,[P(a,H(a),hw),P(a,H(a),-hw),P(c,H(c),-hw),P(c,H(c),hw)],n,i%2?wood:lin("#97703f"),g4);
   for(const sd of[-1,1]){const o=sd*(hw-0.32);face(K,st,[P(a,H(a)+0.012,o+0.26),P(a,H(a)+0.012,o-0.26),P(c,H(c)+0.012,o-0.26),P(c,H(c)+0.012,o+0.26)],n,i%2?or:wh,g4);}}
  for(const sd of[-1,1]){const a=[P(0,0,sd*hw),P(r.len,0,sd*hw),P(r.len,H(r.len),sd*hw)],N=[r.cz*sd,0,-r.sx*sd];face(K,st,sd>0?a:a,N,dk,[G,G,G]);face(K,st,sd>0?a:a,N.map(z=>-z),dk,[G,G,G]);}
  const bk=[P(r.len,0,hw),P(r.len,0,-hw),P(r.len,H(r.len),-hw),P(r.len,H(r.len),hw)];face(K,st,bk,[r.sx,0,r.cz],dk,g4);face(K,st,bk,[-r.sx,0,-r.cz],dk,g4);
  for(let k=0;k<3;k++){const a=1.6+k*2.3,t=(d,b)=>{const p=P(a+d,H(a+d)+0.02,b);return p;};for(const sd of[-1,1]){const A=[t(0,sd*1.7),t(0.75,sd*1.7),t(2.0,0),t(1.25,0)];face(K,st,sd>0?A:A,n,wh,g4);}}}
 // signboards by the pizza place and the two clinics
 for(const b of q.boards||[]){const y=liftOf(S,b.x,b.z),i={pizza:0,clinic:1,vet:2}[b.id],c=lin("#3b3f45");for(const s of[-1.55,1.55])tbox(st,K,b.x+Math.cos(b.yaw)*s,y,b.z-Math.sin(b.yaw)*s,0.07,y+3.0,0.07,b.yaw,c);tbox(st,K,b.x,y+1.5,b.z,2.1,y+2.85,0.08,b.yaw,c,BUV(i));}
 // painted boxes for our three parking places
 const blue=lin("#2f7fd0"),yel=lin("#e8b52a");for(const id in q.bays){const b=q.bays[id],y=liftOf(S,b.x,b.z)+0.03,s=Math.sin(b.yaw),c=Math.cos(b.yaw),P=(a,d)=>[b.x+c*a+s*d,y,b.z-s*a+c*d],hx=b.w/2,hz=b.l/2,w=0.13,col=id==="b1"?blue:yel;const R=(x0,z0,x1,z1,cc)=>K.poly(fl,[P(x0,z1),P(x1,z1),P(x1,z0),P(x0,z0)],[0,1,0],cc,g4);if(id==="b1")R(-hx,-hz,hx,hz,lin("#27629e"));R(-hx,-hz,-hx+w,hz,col);R(hx-w,-hz,hx,hz,col);R(-hx,-hz,hx,-hz+w,col);R(-hx,hz-w,hx,hz,col);
  for(const n of b.vans)if(S.pk)S.pk.push({k:"van",x:n.x,y:liftOf(S,n.x,n.z),z:n.z,yaw:n.yaw,col:0,id:0});else tbox(st,K,n.x,y,n.z,0.95,y+2.1,2.45,n.yaw,wh);}
 v.sm=mesh(st,v.mt,true);v.fm=mesh(fl,K.flatMat(S,Object.assign({},off(2))));
 // golden stars: a fat little star that turns (light and dark sides are painted in, so it glints as it spins)
 {const b=K.B(),R0=0.62,R1=0.29,c=[lin("#ffe27a"),lin("#f5b50f"),lin("#d18a05"),lin("#fff3bd")],p=i=>{const a=i/10*TAU,r=i%2?R1:R0;return[Math.sin(a)*r,Math.cos(a)*r,0];};for(let i=0;i<10;i++)for(const d of[0.22,-0.22]){const V3=[p(i),p(i+1),[0,0,d]];K.poly(b,d>0?V3.slice().reverse():V3,[0,0,d>0?1:-1],c[(i%2?(d>0?0:2):(d>0?1:3))],[G,G,G]);}
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});m.toneMapped=false;m.userData.lin=1;v.stars=new T.InstancedMesh(K.geo(b),m,32);v.stars.count=0;v.stars.frustumCulled=false;S.scene.add(v.stars);}
 // the arrow over the car
 {const b=K.B(),A=[[0,1],[0.72,0.05],[0.3,0.05],[0.3,-0.85],[-0.3,-0.85],[-0.3,0.05],[-0.72,0.05]],top=lin("#ffa51f"),sd=lin("#b85f00"),h=0.13;const f=y=>A.map(q=>[q[0],y,q[1]]);const tri=[[0,1,6],[2,3,4],[2,4,5]];for(const t of tri){const u=f(h);K.poly(b,t.map(i=>u[i]),[0,1,0],top,[G,G,G]);const d=f(-h);K.poly(b,t.map(i=>d[i]).reverse(),[0,-1,0],sd,[G,G,G]);}for(let i=0;i<7;i++){const p=A[i],q=A[(i+1)%7];K.poly(b,[[p[0],-h,p[1]],[q[0],-h,q[1]],[q[0],h,q[1]],[p[0],h,p[1]]],[0,0,1],i===0||i===6?lin("#fff1dc"):sd,g4);}
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});m.toneMapped=false;m.userData.lin=1;v.arrow=new T.Mesh(K.geo(b),m);v.arrow.visible=false;v.arrow.frustumCulled=false;S.scene.add(v.arrow);}
 // the light column over a goal
 {const g=new T.CylinderGeometry(1,1,1,24,1,true);g.translate(0,0.5,0);const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:new T.Color(1,0.6,0.1)},k:{value:1}},vertexShader:"varying float h;varying float e;void main(){h=uv.y;vec4 w=modelMatrix*vec4(position,1.0);vec3 n=vec3(position.x,0.0,position.z),v=cameraPosition-w.xyz;v.y=0.0;e=abs(dot(normalize(n),normalize(v)));gl_Position=projectionMatrix*viewMatrix*w;}",fragmentShader:"varying float h;varying float e;uniform vec3 c;uniform float k;void main(){gl_FragColor=vec4(c,pow(1.0-h,1.6)*0.42*k*e*e);}"});m.userData.lin=1;m.userData.rwp=1;v.beam=new T.Mesh(g,m);v.beam.visible=false;v.beam.frustumCulled=false;v.beam.renderOrder=6;S.scene.add(v.beam);}
 figures(S);if(S.Q.prog.ch>=6)fair(S);};

/* ---------- people, Ananse the spider, Biscuit, kittens ---------- */
function figures(S){const T=THREE,K=RWL.kit,v=S.qv,n=8,mat=K.flatMat(S,{k:"f"}),inst=(g,m,c)=>{const o=new T.InstancedMesh(g,m,c);o.count=0;o.frustumCulled=false;o.castShadow=!S.lo;o.receiveShadow=!S.lo;S.scene.add(o);return o;};v.D=new T.Object3D();v.people=[];
 if(S.X){["manA","womanA","womanB"].forEach(k=>{const g=S.X.geo(k);for(const a of["aTop","aLeg","aSkin"])g.setAttribute(a,new T.InstancedBufferAttribute(new Float32Array(n*3),3));g.setAttribute("aP",new T.InstancedBufferAttribute(new Float32Array(n*4),4));v.people.push(inst(g,S.mt.ped,n));});}
 else{const b=K.B(),w=[1,1,1];ell(b,K,0,1.05,0,0.22,0.38,0.16,w);tube(b,[0.1,0,0],[0.1,0.8,0],0.07,0.09,w);tube(b,[-0.1,0,0],[-0.1,0.8,0],0.07,0.09,w);ell(b,K,0,1.58,0,0.14,0.17,0.14,w);tube(b,[0.2,1.3,0],[0.42,1.75,0.05],0.05,0.045,w);const o=inst(K.geo(b),mat,n*3);o.count=n*3;/* three sizes the colour list by count */for(let i=0;i<n*3;i++)o.setColorAt(i,new T.Color(1,1,1));o.count=0;v.people=[o];}
 const blk=lin("#20222b"),bl2=lin("#343848"),wht=lin("#f7f5ef"),gold=lin("#e0a020"),grn=lin("#2f7a45"),red=lin("#b3372b");
 {const b=K.B();ell(b,K,0,1.02,-0.22,0.52,0.50,0.56,blk,14,10);ell(b,K,0,1.42,0.26,0.40,0.38,0.36,bl2,14,10);for(const s of[-1,1]){ell(b,K,s*0.16,1.50,0.53,0.135,0.155,0.09,wht,10,8);ell(b,K,s*0.15,1.49,0.61,0.06,0.075,0.035,lin("#0c0d10"),8,6);}
  for(let i=0;i<5;i++){const a=-0.5+i*0.25;ell(b,K,Math.sin(a)*0.17,1.265-Math.cos(a)*0.035+0.03*Math.abs(i-2),0.56+Math.cos(a)*0.03,0.03,0.017,0.02,wht,6,4);}
  for(let i=0;i<20;i++){const a=i/20*TAU,d=(i+1)/20*TAU,c=[gold,grn,red,blk][i%4],P=(t,y,r)=>[Math.sin(t)*r*0.40,y,0.26+Math.cos(t)*r*0.36];K.poly(b,[P(a,1.62,0.86),P(d,1.62,0.86),P(d,1.73,0.66),P(a,1.73,0.66)],[Math.sin(a),0.4,Math.cos(a)],c,[K.GREY,K.GREY,K.GREY,K.GREY]);}
  for(const s of[-1,1])for(let i=0;i<4;i++){const an=(-0.75+i*0.5),z=-0.1+i*0.14,kx=s*(0.92+0.05*i),kz=z+an*0.8,wave=s>0&&i===3;tube(b,[s*0.38,1.05,z],[kx,wave?1.7:1.35,kz],0.06,0.05,blk);tube(b,[kx,wave?1.7:1.35,kz],wave?[kx+0.12,2.25,kz+0.1]:[s*(1.12+0.05*i),0,kz*1.35],0.05,0.028,bl2);}
  v.spider=inst(K.geo(b,0.4),mat,3);}
 const pet=(o)=>{const b=K.B(),c=lin(o.c),c2=lin(o.c2),d=lin("#17130f");ell(b,K,0,0.40,-0.05,0.17,0.17,0.34,c,12,8);ell(b,K,0,0.36,0.14,0.13,0.14,0.14,c2,10,7);tube(b,[0,0.46,0.22],[0,0.64,0.34],0.11,0.11,c);ell(b,K,0,0.70,0.38,o.hr,o.hr*0.95,o.hr*0.95,c,12,9);
   for(const s of[-1,1]){tube(b,[s*0.10,0.36,0.17],[s*0.10,0.02,0.19],0.052,0.045,s>0?c:c2);tube(b,[s*0.10,0.36,-0.26],[s*0.11,0.02,-0.27],0.060,0.045,c);ell(b,K,s*0.10,0.035,0.21,0.05,0.035,0.07,c2,8,5);ell(b,K,s*0.11,0.035,-0.25,0.05,0.035,0.07,c2,8,5);ell(b,K,s*0.068,0.735,0.38+o.hr*0.84,0.028,0.034,0.02,d,8,6);
    if(o.cat){const G=K.GREY,p=[[s*0.05,0.82,0.36],[s*0.15,0.79,0.36],[s*0.12,0.95,0.37]];K.poly(b,p,[0,0,1],c,[G,G,G]);K.poly(b,p.slice().reverse(),[0,0,1],c,[G,G,G]);const q=[p[0],p[1],[s*0.10,0.82,0.28]];K.poly(b,q,[0,0.5,-1],c,[G,G,G]);K.poly(b,[p[1],p[2],q[2]],[s,0.3,-0.4],c,[G,G,G]);K.poly(b,[p[2],p[0],q[2]],[-s,0.3,-0.4],c,[G,G,G]);K.poly(b,[p[2],p[1],q[2]],[s,0.3,-0.4],c,[G,G,G]);K.poly(b,[p[0],p[2],q[2]],[-s,0.3,-0.4],c,[G,G,G]);}else ell(b,K,s*0.155,0.69,0.36,0.035,0.115,0.065,c2,8,7);}
   if(!o.cat)ell(b,K,0,0.655,0.38+o.hr*0.95,0.072,0.058,0.085,c2,10,7);else ell(b,K,0,0.665,0.38+o.hr*0.9,0.05,0.035,0.035,c2,8,6);ell(b,K,0,0.68,0.38+o.hr*0.95+(o.cat?0.03:0.08),0.025,0.018,0.015,d,6,5);
   for(let i=0;i<12;i++){const a=i/12*TAU,e=(i+1)/12*TAU,P=(t,y)=>[Math.sin(t)*0.125,y+Math.cos(t)*0.03,0.29+Math.cos(t)*0.12];K.poly(b,[P(a,0.52),P(e,0.52),P(e,0.565),P(a,0.565)],[Math.sin(a),0,Math.cos(a)],lin(o.col),[K.GREY,K.GREY,K.GREY,K.GREY]);}
   if(o.cat){tube(b,[0,0.46,-0.36],[0.05,0.72,-0.52],0.035,0.032,c);tube(b,[0.05,0.72,-0.52],[0.12,0.92,-0.46],0.032,0.02,c2);}else{tube(b,[0,0.48,-0.34],[0,0.70,-0.48],0.04,0.03,c);ell(b,K,0,0.73,-0.50,0.04,0.06,0.04,c2,8,6);}
   return inst(K.geo(b,0.75),mat,2);};
 v.pets={puppy:pet({c:"#b9793a",c2:"#f0dfc2",col:"#d2342b",hr:0.155}),kitten:pet({c:"#d98a3a",c2:"#f5ead8",col:"#2f7fd0",hr:0.150,cat:1})};}
/* the fair at Wise Lion Park, once the story is finished */
function fair(S){const v=S.qv,K=RWL.kit,g=S.W.q.chap[5];if(v.fair)return;v.fair=1;const b=K.B(),W=S.W,ax=g.fx-g.x,az=g.fz-g.z,l=Math.hypot(ax,az),n=[ax/l,az/l],d=[Math.sin(g.yaw),Math.cos(g.yaw)],cs=["#d2342b","#f2c21b","#2f7a45","#2563a8","#e0603f","#6b46b8"].map(lin),G=K.GREY,pole=lin("#e9e2d2");
 const at=(a,o)=>[g.fx+d[0]*a+n[0]*o,g.fz+d[1]*a+n[1]*o],ok=p=>RWQ.clearLine&&!RWS.blockedAt(W,p[0],p[1],0.6);const yw0=Math.atan2(-n[0],-n[1]),posts=[];for(let i=-3;i<=3;i++){const p=at(i*6,3.6);if(ok(p))posts.push(p.concat(liftOf(S,p[0],p[1])));}
 posts.forEach((p,i)=>{tube(b,[p[0],p[2],p[1]],[p[0],p[2]+3.6,p[1]],0.06,0.05,pole,8);ell(b,K,p[0],p[2]+3.68,p[1],0.12,0.12,0.12,cs[1],8,6);
  for(let k=0;k<4;k++){const t=k*1.7+i,x=p[0]+Math.sin(t)*0.42,z=p[1]+Math.cos(t)*0.42,y=p[2]+4.55+0.36*((k*3+i)%3);tube(b,[p[0],p[2]+3.6,p[1]],[x,y-0.4,z],0.012,0.012,pole,4);ell(b,K,x,y,z,0.33,0.41,0.33,cs[(k+i*2)%6],12,9);}
  const q=posts[i+1];if(!q)return;const N=9;for(let k=0;k<N;k++){const f=t=>{const u=t/N;return[p[0]+(q[0]-p[0])*u,p[2]+3.5-1.1*4*u*(1-u)*0.35,p[1]+(q[1]-p[1])*u];},A=f(k),B=f(k+1),M=[(A[0]+B[0])/2,(A[1]+B[1])/2-0.42,(A[2]+B[2])/2];tube(b,A,B,0.014,0.014,pole,4);K.poly(b,[A,M,B],[-n[0],0,-n[1]],cs[k%6],[G,G,G]);K.poly(b,[B,M,A],[n[0],0,n[1]],cs[k%6],[G,G,G]);}});
 for(const a of[-7,7,-13]){const p=at(a,6.4);if(!ok(p))continue;const y=liftOf(S,p[0],p[1]),r=1.5;for(let i=0;i<12;i++){const t=i/12*TAU,e=(i+1)/12*TAU,P=(u,R,h)=>[p[0]+Math.sin(u)*R,y+h,p[1]+Math.cos(u)*R],c=i%2?cs[(a+13)%3]:pole,nn=[Math.sin(t),0.6,Math.cos(t)];K.poly(b,[P(t,r*1.12,2.1),P(e,r*1.12,2.1),P(e,0.02,3.3),P(t,0.02,3.3)],nn,c,[G,G,G,G]);K.poly(b,[P(t,r*1.12,1.85),P(e,r*1.12,1.85),P(e,r*1.12,2.1),P(t,r*1.12,2.1)],nn,c,[G,G,G,G]);}for(let i=0;i<4;i++){const t=i/4*TAU+0.78;tube(b,[p[0]+Math.sin(t)*r,y,p[1]+Math.cos(t)*r],[p[0]+Math.sin(t)*r,y+2.1,p[1]+Math.cos(t)*r],0.05,0.05,pole,6);}tbox(b,K,p[0],y,p[1],0.75,y+0.9,0.45,yw0,lin("#a8763f"));tbox(b,K,p[0],y+0.9,p[1],0.9,y+0.98,0.55,yw0,pole);for(let i=0;i<4;i++)ell(b,K,p[0]+Math.cos(yw0)*(i*0.4-0.6),y+1.12,p[1]-Math.sin(yw0)*(i*0.4-0.6),0.13,0.14,0.13,cs[i],8,6);}
 const s=at(0,4.6),yw=Math.atan2(-n[0],-n[1]),y=liftOf(S,s[0],s[1]);for(const e of[-1.9,1.9])tbox(b,K,s[0]+Math.cos(yw)*e,y,s[1]-Math.sin(yw)*e,0.08,y+4.1,0.08,yw,pole);tbox(b,K,s[0],y+2.75,s[1],2.3,y+4.2,0.08,yw,lin("#1b1f2a"),BUV(3));
 v.fairM=v.mesh(b,v.mt,true);v.crowd=[];["adwoa","yaw","sena","ama","tunde","abena","efua","kojo","kofi"].forEach((w,i)=>{const p=at((i-4)*1.9+(i%2)*0.5,1.1+(i%3)*0.8);if(ok(p))v.crowd.push({who:w,x:p[0],z:p[1],face:yw});});}
V.fair=fair;
/* gates of a time trial: two striped posts and a web banner; all of them in one piece */
function gates(S,id){const v=S.qv,K=RWL.kit;if(v.gm){S.scene.remove(v.gm);v.gm.geometry.dispose();v.gm=null;}if(!id)return;const b=K.B(),A=lin("#6b46b8"),B=lin("#f4f1ea"),G=K.GREY;
 for(const g of S.W.q.marks[id].st){const c=Math.cos(g.yaw),s=Math.sin(g.yaw),y=RWS.heightAt(S.W,g.x,g.z),P=(a,h,d)=>[g.x+c*a+s*(d||0),y+h,g.z-s*a+c*(d||0)];for(const e of[-1,1]){for(let i=0;i<6;i++)tube(b,P(e*g.half,i*0.95),P(e*g.half,(i+1)*0.95),0.17,0.17,i%2?A:B,10);const t=P(e*g.half,5.85);ell(b,K,t[0],t[1],t[2],0.32,0.32,0.32,lin("#ffd13b"),10,8);}
  const w=g.half,web=(p,q)=>{tube(b,p,q,0.045,0.045,B,5);};for(let k=0;k<3;k++){const h=5.6-k*0.55,sag=0.35+0.12*k,N=8;for(let i=0;i<N;i++){const f=u=>P(-w+2*w*u,h-sag*4*u*(1-u));web(f(i/N),f((i+1)/N));}}for(let i=1;i<8;i++){const u=i/8,f=k=>P(-w+2*w*u,5.6-k*0.55-(0.35+0.12*k)*4*u*(1-u));web(f(0),f(2));}}
 v.gm=v.mesh(b,v.mt,true);}
V.gates=gates;

/* ---------- the way there ---------- */
/* where to, and how to arrive: a goal at the kerb is a place to wait, a parking place or a marker is a place to go slowly */
function wayTo(S){const Q=S.Q,v=S.qv,at=(w,k)=>{w.dest={x:w.x,z:w.z,yaw:w.yaw,hwy:w.hwy?1:0,key:w.key,[k]:1};return w;};
 if(Q.state==="active"){const g=Q.goal;if(!g)return null;const w={x:g.x,z:g.z,yaw:g.yaw,hwy:!!(g.gate&&!g.lx),g,key:Q.cur.id+Q.stage+(g.hint?"h":"")};if(Q.st&&Q.st.k==="park"&&g.lane){at(w,"slow");w.dest.x=g.lane.x;w.dest.z=g.lane.z;w.dest.yaw=g.lane.yaw;return w;}if(g.gate&&g.lx!=null){at(w,"pass");w.dest.x=g.lx;w.dest.z=g.lz;return w;}return at(w,g.gate?"pass":g.hint?"slow":"stop");}
 if(Q.state!=="free")return null;if(S.nav)return Object.assign(at({x:S.nav.x,z:S.nav.z,yaw:S.nav.yaw,hwy:S.nav.hwy,key:S.nav.key,g:null},"stop"),{nav:S.nav});if(Q.goal)return at({x:Q.goal.x,z:Q.goal.z,yaw:Q.goal.yaw,g:Q.goal,key:"ch"+Q.prog.ch},"stop");
 if(v.follow){const p=S.W.q.marks[v.follow]&&S.W.q.marks[v.follow].p;if(p)return at({x:p.x,z:p.z,yaw:p.yaw,g:null,key:"f"+v.follow,follow:v.follow},"slow");}return null;}
function route(S,dt){const v=S.qv,c=S.mode==="walk"?S.walk:S.car,w=wayTo(S);v.way=w;v.rT=(v.rT||0)-dt;if(!w){v.route=null;v.rk="";return;}
 const full=S.mode==="drive"&&S.ctl.dh===2,rk=w.key+(full?"F":"");let r=v.route;if(r&&v.rk===rk){let b=1e9,bi=r.i;for(let i=Math.max(0,r.i-3);i<Math.min(r.right.length-1,r.i+14);i++){const a=r.right[i],e=r.right[i+1],q=RWS.dSeg(c.x,c.z,a[0],a[1],e[0],e[1]);if(q.d<b){b=q.d;bi=i;r.t=q.t;}}r.i=bi;r.d=b;}
 if(!r||v.rk!==rk||r.d>17&&v.rT<=0){v.rT=0.8;v.rk=rk;/* with Full help the arrows show the very way the car will take */const n=full&&RWS.destLine(S.W,c,w.dest)||RWQ.path(S.W,c.x,c.z,w.x,w.z,{hwy:w.hwy,yaw:c.yaw});v.route=n&&n.right.length>1?Object.assign(n,{i:0,t:0,d:0}):null;v.routes=(v.routes||0)+1;}}
/* walk along the route: calls f(x,z,yaw,metres) every `gap` metres */
function along(r,from,to,gap,f){let s=-r.t*Math.hypot(r.right[r.i+1][0]-r.right[r.i][0],r.right[r.i+1][1]-r.right[r.i][1]),nx=from;for(let i=r.i;i<r.right.length-1&&nx<=to;i++){const a=r.right[i],b=r.right[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(nx<=s+l&&nx<=to){if(nx>=s){const u=(nx-s)/(l||1);if(f(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.atan2(b[0]-a[0],b[1]-a[1]),nx)===false)return;}nx+=gap;}s+=l;}}
V.left=S=>{const r=S.qv.route;if(!r)return 0;let s=0;for(let i=r.i;i<r.right.length-1;i++)s+=Math.hypot(r.right[i+1][0]-r.right[i][0],r.right[i+1][1]-r.right[i][1])*(i===r.i?1-r.t:1);return s;};

/* ---------- each step of the rules / each frame of the picture ---------- */
V.input=function(S,inp){const v=S.qv;if(!v)return;if(v.hold){inp.gas=0;inp.brake=S.car.v>0.4?1:0;inp.steer*=0.6;}else if(S.Q.state==="active"&&S.Q.count>0){inp.gas=0;inp.brake=S.car.v>0.4?1:0;}};
V.step=function(S,dt){const Q=S.Q,c=S.car;if(!Q)return;RWQ.step(S.W,Q,c,dt,{drive:S.mode==="drive",bay:S.life&&S.life.parked?Math.round(S.life.parked.x)+","+Math.round(S.life.parked.z):null});
 S.TR.yield=Q.state==="active"&&Q.cur.type==="rescue"&&S.mode==="drive"?{x:c.x,z:c.z,yaw:c.yaw}:null;};
V.slow=function(S,dt){const v=S.qv;if(!v||S.rm||dt<=0)return dt;if(S.car.air){v.air+=dt;}else v.air=0;const want=S.car.air&&v.air<2.5?0.35:1;v.slow+=(want-v.slow)*Math.min(1,dt*(want<1?9:5));if(v.slow>0.985)v.slow=1;return dt*v.slow;};
V.frame=function(S,dt){const Q=S.Q,v=S.qv,c=S.car,W=S.W;if(!Q)return;v.t+=dt;
 if(Q.ev.length){const ev=Q.ev;Q.ev=[];for(const e of ev){try{V.event(S,e);}catch(x){if(S.errors.length<20)S.errors.push("adventure "+(x&&x.stack||x).toString().slice(0,200));}}V.after(S);}
 if(v.hold&&Math.abs(c.v)<1){v.hold=false;c.v=0;V.offer(S);}
 if(S.frame%4===0||!v.way)route(S,dt*4||0.016);
 const me=S.mode==="walk"?S.walk:c,far=S.lo?200:330,bob=S.rm?0:Math.sin(v.t*3.2);
 // markers where a task starts
 const figs=v.figs;figs.length=0;const pulse=S.rm?1:1+0.06*Math.sin(v.t*3);
 if(Q.state==="free"||Q.state==="offer"){if(!v.marks||S.frame%30===0)v.marks=RWQ.markers(Q);for(const m of v.marks){const d=Math.hypot(m.p.x-me.x,m.p.z-me.z);if(d>far*1.5)continue;const y=m.y==null?(m.y=RWS.heightAt(W,m.p.x,m.p.z)):m.y,col=m.want?ORG:WHT,fy=m.fy==null?(m.fy=liftOf(S,m.p.fx,m.p.fz)):m.fy;
   v.flat.add(m.p.x,y+0.05,m.p.z,m.p.yaw,2.6*pulse,2.6*pulse,CELL.ring,0,col[0],col[1],col[2],m.done?0.5:0.95);v.up.add(m.p.fx,fy+3.2+bob*0.12,m.p.fz,0.78,1,1,m.want?CELL.story:CELL[m.type],0,1,1,1,1);if(m.want)v.up.add(m.p.fx,fy+4.9+bob*0.12,m.p.fz,0.55,1,1,CELL[m.type],0,1,1,1,1);
   if(d<150)figs.push({who:RWQ.BY[m.id].who,x:m.p.fx,z:m.p.fz,face:m.p.face,y:fy,wave:1});}}
 // the goal of the job (or of the story)
 const w=v.way,g=w&&w.g;v.beam.visible=false;
 if(g){const d=Math.hypot(g.x-me.x,g.z-me.z),y=g._y==null?(g._y=liftOf(S,g.x,g.z)):g._y;if(d<700){const s=Q.st;
   if(Q.state==="active"&&s.k==="park"){const ok=Q.fit&&Q.fit.ok,cc=ok?GRN:WHT;v.flat.add(g.x,y+0.06,g.z,g.yaw,g.w/2+0.1,g.l/2+0.1,CELL.box,0,cc[0],cc[1],cc[2],0.95);if(g.k==="back")v.flat.add(g.x,y+0.07,g.z,g.yaw,0.9,0.9,CELL.chev,0,1,1,1,0.9);v.up.add(g.x,y+4+bob*0.12,g.z,0.8,1,1,CELL.parking,0,1,1,1,1);}
   else if(!g.gate){v.flat.add(g.x,RWS.heightAt(W,g.x,g.z)+0.05,g.z,g.yaw,3.2*pulse,3.2*pulse,CELL.ring,0,1,0.55,0,1);v.up.add(g.x,y+5+bob*0.15,g.z,0.95,1,1,CELL.goal,0,1,1,1,1);}
   if(!(s&&s.k==="park"&&Q.state==="active")||d>25){v.beam.visible=true;v.beam.position.set(g.x,y,g.z);const R=g.gate?1.2:2.4;v.beam.scale.set(R,Math.min(60,14+d*0.12),R);v.beam.material.uniforms.k.value=cl((d-6)/20,0.12,1);}
   if(d<150&&g.fx!=null&&!g.hint){const s2=Q.state==="active"?Q.cur.stages[Q.stage]:null,who=!s2?"ananse":s2.kofi?Q.cur.who:s2.fig?FIGS[s2.fig]:s2.clinic?(s2.clinic===1?"yaw":"abena"):null;if(who&&who!==(Q.cur&&Q.cur.who)||s2&&s2.kofi)figs.push({who,x:g.fx,z:g.fz,face:g.face,wave:1});}}}
 if(Q.state==="active"&&Q.spot&&Q.st&&Q.st.k==="find"){const h=RWQ.heat(Q,c);if(Math.hypot(Q.spot.fx-me.x,Q.spot.fz-me.z)<140)figs.push({pet:Q.st.pet,x:Q.spot.fx,z:Q.spot.fz,face:Math.atan2(me.x-Q.spot.fx,me.z-Q.spot.fz),hop:1});if(h>0.93)v.up.add(Q.spot.fx,liftOf(S,Q.spot.fx,Q.spot.fz)+1.7+bob*0.1,Q.spot.fz,0.3,1,1,CELL.heart,0,1,1,1,1);}
 if(v.crowd&&Q.state!=="active"&&Math.hypot(v.crowd[0].x-me.x,v.crowd[0].z-me.z)<160)for(const f of v.crowd)figs.push(Object.assign({wave:1},f));if(v.crowd&&Q.state!=="active"){const g6=W.q.chap[5];if(Math.hypot(g6.x-me.x,g6.z-me.z)<160)figs.push({who:"ananse",x:g6.fx,z:g6.fz,face:g6.face,wave:1});}
 // the way: soft arrows on the road, then the arrow over the car
 const r=v.route;v.arrow.visible=false;
 if(r&&S.mode==="drive"){const mph=Math.abs(c.v)*MPH,end=V.left(S);let tx=null;if(r.d<30)along(r,9,S.lo?90:Math.min(200,90+mph*1.4),S.lo?14:11,(x,z,yaw,s)=>{if(s>end-3)return false;const wv=S.rm?0.9:0.72+0.28*Math.max(0,Math.sin(s*0.16-v.t*5)),y=RWS.heightAt(W,x,z),y2=RWS.heightAt(W,x+Math.sin(yaw),z+Math.cos(yaw));v.flat.add(x,y+0.07,z,yaw,1.25,2.3,CELL.chev,y2-y,1,0.55,0,wv*cl(1.2-s/200,0.25,1)*cl((s-4)/8,0,1));});
  along(r,Math.min(end,26+mph*0.35),1e9,1e9,(x,z)=>{tx=[x,z];return false;});if(!tx&&w)tx=[w.x,w.z];
  if(tx&&S.camMode!=="hood"&&!c.air){const a=v.arrow,yw=Math.atan2(tx[0]-c.x,tx[1]-c.z);v.ay=v.ay==null?yw:v.ay+RWS.angWrap(yw-v.ay)*Math.min(1,dt*7);const h=S.cm&&S.cm.S?(GP_GLB[S.cm.carId]&&GP_GLB[S.cm.carId].roofY||1.3):1.3;a.visible=true;a.position.set(c.x,c.y+(S.cLift||0)+h+1.65+(S.rm?0:0.12*Math.abs(Math.sin(v.t*3.4))),c.z);/* tipped towards the camera, so it reads from behind */const q=v.q||(v.q=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Vector3(0,1,0),new THREE.Vector3(1,0,0)]);a.quaternion.setFromAxisAngle(q[2],S.cy).multiply(q[0].setFromAxisAngle(q[3],-0.72)).multiply(q[1].setFromAxisAngle(q[2],v.ay-S.cy));a.scale.setScalar(0.5);}}
 else if(r&&S.mode==="walk"&&g)v.up.add(S.walk.x,S.walk.y+2.5,S.walk.z,0.2,1,1,CELL.goal,0,1,1,1,0.9);
 if(S.mode==="drive"&&!r)v.ay=null;
 // golden stars
 {const D=v.D,A=v.stars;let n=0;for(const s of W.q.stars){if(Q.prog.stars[s.i]==="1")continue;const d=Math.hypot(s.x-me.x,s.z-me.z);if(d>(S.lo?170:300)||n>=32)continue;const y=s._l==null?(s._l=s.air?0:S.X?S.X.lift(S,s.x,s.z):0):s._l;D.position.set(s.x,s.y+y+0.25+(S.rm?0:0.12*Math.sin(v.t*2.2+s.i)),s.z);D.rotation.set(0,v.t*1.7+s.i,0);D.scale.setScalar(s.air?1.7:1.25);D.updateMatrix();A.setMatrixAt(n++,D.matrix);}A.count=n;A.visible=n>0;if(n)A.instanceMatrix.needsUpdate=true;}
 drawFigs(S,figs);v.flat.flush();v.up.flush();
 // bubbles while the car is being washed
 if(S.life&&S.life.washing&&dt>0){v.bub=(v.bub||0)+dt*34;while(v.bub>1){v.bub--;const a=Math.random()*TAU;RWL.kit.puff(S,{x:c.x+Math.sin(a)*1.2,y:0.3+Math.random()*1.2,z:c.z+Math.cos(a)*2,vx:Math.sin(a)*0.8,vy:0.7+Math.random(),vz:Math.cos(a)*0.8,g:0.6,s:0.16+Math.random()*0.16,gs:0.1,c:[0.93,0.97,1],a:0.8,T:0.9+Math.random()*0.6,dr:1.4});}}
 S.DU.uDirt.value=c.dirt>0.02?c.dirt:0;
 V.hud(S,dt);
 if(v.dirty&&(v.sv=(v.sv||0)+dt)>3||Q.prog.km!==v.km0&&(v.kt=(v.kt||0)+dt)>25){v.sv=v.kt=0;v.km0=Q.prog.km;V.save(S);}};
function drawFigs(S,L){const v=S.qv,D=v.D,c=S.car,n=v.people.map(()=>0),pc={puppy:0,kitten:0};let sp=0;const col=v.C||(v.C=new THREE.Color());
 for(const f of L){if(S.mode==="drive"&&!RWQ.shown(c,f.x,f.z))continue;const y=f.y==null?liftOf(S,f.x,f.z):f.y;D.rotation.set(0,f.face,0);
  if(f.pet){const o=v.pets[f.pet];if(pc[f.pet]>1)continue;D.position.set(f.x,y+(S.rm?0:Math.max(0,Math.sin(v.t*7))*0.09),f.z);D.rotation.y+=S.rm?0:Math.sin(v.t*2.1)*0.25;D.scale.setScalar(1.8);D.updateMatrix();o.setMatrixAt(pc[f.pet]++,D.matrix);continue;}
  if(f.who==="ananse"){if(sp>2)continue;D.position.set(f.x,y+(S.rm?0:0.05*Math.abs(Math.sin(v.t*3))),f.z);D.scale.setScalar(1.05);D.updateMatrix();v.spider.setMatrixAt(sp++,D.matrix);continue;}
  if(window.RWP&&RWP.ready(S)){RWP.fig(S,f,y);continue;}const w=V.WHO[f.who]||V.WHO.yaw,k=S.X?w.g:0,m=v.people[k];if(n[k]>=m.instanceMatrix.count)continue;const i=n[k]++;D.position.set(f.x,y,f.z);D.scale.setScalar(w.s||1);D.updateMatrix();m.setMatrixAt(i,D.matrix);
  if(S.X){const a=m.geometry.attributes;a.aTop.array.set(lin(w.top),i*3);a.aLeg.array.set(lin(w.leg),i*3);a.aSkin.array.set(lin(w.skin),i*3);a.aP.array[i*4]=0;a.aP.array[i*4+1]=f.wave?-2.7+Math.sin(v.t*(S.rm?1:7)+f.x)*0.3:0;}else{m.setColorAt(i,col.set(w.top).convertSRGBToLinear());}}
 v.people.forEach((m,k)=>{m.count=n[k];m.visible=n[k]>0;if(n[k]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;if(S.X)for(const a of["aTop","aLeg","aSkin","aP"])m.geometry.attributes[a].needsUpdate=true;}});
 v.spider.count=sp;v.spider.visible=sp>0;v.spider.instanceMatrix.needsUpdate=true;for(const k in pc){v.pets[k].count=pc[k];v.pets[k].visible=pc[k]>0;v.pets[k].instanceMatrix.needsUpdate=true;}}

/* ---------- maps ---------- */
V.mini=function(S,x,o){const v=S.qv,Q=S.Q;if(!Q)return;const{px,pz,K,sc,R,c,yaw}=o,a=yaw+Math.PI,cs=Math.cos(a),sn=Math.sin(a),at=(wx,wz,edge)=>{let dx=wx-px,dz=wz-pz;const d=Math.hypot(dx,dz),L=R*0.84;if(d>L){if(!edge)return null;dx*=L/d;dz*=L/d;}const u=dx*K*sc,w=dz*K*sc;return[c+u*cs-w*sn,c+u*sn+w*cs];};
 const r=v.route;if(r){x.save();x.strokeStyle="#ff8c00";x.lineWidth=7;x.lineJoin=x.lineCap="round";x.beginPath();x.moveTo(c,c);let n=0;for(let i=r.i+1;i<r.pts.length&&n<60;i++,n++){const p=r.right[Math.min(i,r.right.length-1)],dx=(p[0]-px)*K*sc,dz=(p[1]-pz)*K*sc;x.lineTo(c+dx*cs-dz*sn,c+dx*sn+dz*cs);if(Math.hypot(p[0]-px,p[1]-pz)>R*1.6)break;}x.stroke();x.restore();}
 if(Q.state!=="active")for(const m of v.marks||[]){const p=at(m.p.x,m.p.z,m.want);if(p)V.paint2d(x,m.want?"story":m.type,p[0],p[1],m.want?32:26);}
 for(const s of S.W.q.stars)if(Q.prog.stars[s.i]!=="1"&&Math.hypot(s.x-px,s.z-pz)<120){const p=at(s.x,s.z);if(p)V.paint2d(x,"star",p[0],p[1],22);}
 if(v.way&&v.way.g){const p=at(v.way.x,v.way.z,true);V.paint2d(x,"goal",p[0],p[1],34);}
 if(Q.state==="active"&&Q.st&&Q.st.k==="find"&&!Q.goal){const g=S.W.q.marks[Q.cur.id].st[Q.stage],p=at(g.x,g.z,true);V.paint2d(x,"puppy",p[0],p[1],30);}};

/* ---------- the player's paint and plate ---------- */
V.paint=function(S,car){const id=S.Q&&S.Q.prog.paint[car],r=id&&RWQ.REWARDS.find(o=>o.id===id);return r?r.val:null;};
V.plate=function(S,m,col){const t=S.Q&&S.Q.prog.plate;if(!t||typeof gpRoadPlate!=="function")return;const keep=[];if(!(m.livery||[]).length)try{gpNameLivery(THREE,m,"Fable",col,S.shared);}catch(e){}
 for(const q of m.livery||[]){const rear=Math.abs(Math.abs(q.rotation.y)-Math.PI)<0.01&&q.geometry.type==="PlaneGeometry",side=Math.abs(Math.abs(q.rotation.y)-Math.PI/2)<0.01&&q.geometry.type==="PlaneGeometry";if(side){if(q.parent)q.parent.remove(q);continue;}if(rear){q.material.map=S.shared.realRace?gpRoadPlate(t):gpNamePlate(t,col,512,128);q.material.needsUpdate=true;m._plate=t;}keep.push(q);}m.livery=keep;};

/* the jump camera: down low and to the side, so the car flies against the sky */
V.cam=function(S,dt){const v=S.qv,c=S.car;v.jc=(v.jc||0)+((c.air&&!S.rm&&v.air<2.5?1:0)-(v.jc||0))*Math.min(1,dt*(c.air?7:3));return v.jc>0.01?v.jc:0;};
V.lowQ=function(S){const v=S.qv;if(v)v.low=1;};
V.stop=function(S){if(!S.Q)return;V.uiStop(S);if(S.qv.wx!=null&&S.life)S.life.wx=S.qv.wx;try{V.save(S);}catch(e){}gates(S,null);[S.qv.tex,S.qv.btex].forEach(t=>t&&t.dispose());};
V.info=function(S){if(!S||!S.Q)return null;const Q=S.Q,v=S.qv,g=Q.goal;return{state:Q.state,cur:Q.cur?Q.cur.id:null,offer:Q.offer||null,stage:Q.stage,t:Q.t,count:Q.count,smooth:Q.smooth,goal:g?{x:g.x,z:g.z,yaw:g.yaw}:null,spot:Q.spot?{x:Q.spot.x,z:Q.spot.z,yaw:Q.spot.yaw}:null,prog:RWQ.dump(Q),route:v.route?Math.round(V.left(S)):0,follow:v.follow,arrow:v.arrow.visible,figs:v.figs.length,chev:v.flat.o.geometry.instanceCount,card:v.card||null,slow:v.slow,air:!!S.car.air,jump:v.jump,dirt:S.car.dirt,washing:!!(S.life&&S.life.washing),fair:!!v.fairM,plate:S.cm&&S.cm._plate||"",hold:v.hold,yield:!!S.TR.yield};};
})();
