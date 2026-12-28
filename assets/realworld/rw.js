/* rw.js - Grand Fable GP "Real World" engine (job 1220-1212). Own renderer + loop; reuses the racer's globals (THREE loader, GLB cars,
   traffic models, GPA sound, GPM music, gpFzTach dial, P/save). Loaded only when the player opens Real World (gpRealWorld in race3d.js).
   Sim = rw_sim.js (RWS), data = rw_map.js (RW_MAP), HUD/sheets/map = rw_ui.js (RWUI), districts = districts/*.js (RW.registerDistrict).
   Dents, weather, yards and signs are drawn by rw_life.js (RWL).
   Kid-safety: a crash only dents the car (no fire, no injuries), nobody can be hit, no shops/coins/chat, nothing leaves the device. */
(function(){
"use strict";
const RW={live:false,v:1,districts:{},defs:{}};window.RW=RW;
const VER=window.RW_VER,PK=window.RW_PACK;
RW.on=n=>!!VER.on[n];   // later features ask this; see rw_version.js
if(PK.names)for(const o of RW_MAP.pois.concat(RW_MAP.districts))for(const k of["name","line"])if(o[k])o[k]=named(o[k]);
function named(s){for(const k in PK.names||{})s=s.split(k).join(PK.names[k]);return s;}   // a version may call a place something else
let S=null;
const RW_GLB={   // the SUV model's game-side numbers (tools/cars3d build); until suv.glb exists the SUV drives with the Thunder Ridge XL body
  suv:{src:"assets/cars3d/suv.glb?v=2",tyreX:0.86,xr:-1.48,tail:-2.49,pivotY:0.55,twF:0.3,twR:0.3,S:{len:5.13,w:2.23,rad:0.4,radR:0.4,xf:1.48,xr:-1.48},glows:[[-0.66,1.16,0.66,0.31],[0.66,1.16,0.66,0.31]],eye:[0.38, 1.66, -0.1],exh:[[-0.55, 0.44, -2.55]],nose:2.53,roofY:1.8,ride:0.36,hl:[[-0.72, 1.0, 2.429, 0.34], [0.72, 1.0, 2.429, 0.34]],blur:{col:0x5a5d64,max:0.22},tailCol:"#c4060e"}};
const RW_SUV={id:"suv",n:"Baobab Trail",type:"suv",paint:"#2f4c3e",fin:"metallic"};
const LOOK={top:"#3f78bf",mid:"#8fb4d8",hor:"#f1dcc0",sun:"#ffe2b8",sunDir:[-0.62,0.42,0.66],fog:"#d9d2c4",grass:"#6c8f4c",pave:"#b8b2a6",side:"#c9c3b8",asphalt:"#45474c",water:"#3f6f8f",sand:"#d8c9a4"};
const STY=[[0.62,0.70,0.78],[0.78,0.74,0.66],[0.62,0.36,0.28],[0.74,0.73,0.70],[0.24,0.30,0.36]];   // facade wall colours: glass, stone, brick, concrete, dark glass
function low(){try{return gpFx()==="off";}catch(e){return false;}}
function readRw(){const r=(typeof P!=="undefined"&&P&&P.rw&&typeof P.rw==="object")?P.rw:(window._rwProf||{});return r;}
function saveRw(o){const base=Object.assign({v:1},readRw(),S&&S.mo&&S.mo.w?{m:S.mo.w}:null,o);if(typeof P!=="undefined"&&P){P.rw=base;try{save();}catch(e){}}else window._rwProf=base;}
RW.registerDistrict=function(d){RW.defs[d.id]=d;};
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const la=c=>{const k=lin(c);return[k.r,k.g,k.b];};
const WHITE=()=>new THREE.Color(1,1,1);
function icol(m){if(m&&m.isInstancedMesh){const w=WHITE();for(let i=0;i<m.instanceMatrix.count;i++)m.setColorAt(i,w);m.instanceColor.needsUpdate=true;}return m;}   // create the colour buffer before the first draw

/* ---------- geometry helpers ---------- */
function G(){return{p:[],n:[],c:[],i:[],uv:[],ex:{}};}
function gQuad(g,a,b,c,d,n,col,uv){const o=g.p.length/3;[a,b,c,d].forEach(v=>{g.p.push(v[0],v[1],v[2]);g.n.push(n[0],n[1],n[2]);g.c.push(col[0],col[1],col[2]);});if(uv)uv.forEach(u=>g.uv.push(u[0],u[1]));else g.uv.push(0,0,1,0,1,1,0,1);g.i.push(o,o+1,o+2,o,o+2,o+3);}
function gBox(g,cx,y0,cz,hx,h,hz,col,roof,ex){const x0=cx-hx,x1=cx+hx,z0=cz-hz,z1=cz+hz,y1=y0+h;const o0=g.p.length/3;
  gQuad(g,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col);gQuad(g,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],col);
  gQuad(g,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col);gQuad(g,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col);
  gQuad(g,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],roof||col);
  if(ex)for(const k in ex){g.ex[k]=g.ex[k]||[];for(let q=o0;q<g.p.length/3;q++)g.ex[k].push(ex[k]);}}
function gStrip(g,L,R,y,col,yFn){for(let i=0;i<L.length-1;i++){const ya=yFn?yFn(L[i][0],L[i][1]):y,yb=yFn?yFn(L[i+1][0],L[i+1][1]):y,yc=yFn?yFn(R[i+1][0],R[i+1][1]):y,yd=yFn?yFn(R[i][0],R[i][1]):y;
  gQuad(g,[L[i][0],ya+(yFn?y:0),L[i][1]],[R[i][0],yd+(yFn?y:0),R[i][1]],[R[i+1][0],yc+(yFn?y:0),R[i+1][1]],[L[i+1][0],yb+(yFn?y:0),L[i+1][1]],[0,1,0],col);}}
function gMesh(g,mat){const T=THREE,b=new T.BufferGeometry();b.setAttribute("position",new T.Float32BufferAttribute(g.p,3));b.setAttribute("normal",new T.Float32BufferAttribute(g.n,3));b.setAttribute("color",new T.Float32BufferAttribute(g.c,3));b.setAttribute("uv",new T.Float32BufferAttribute(g.uv,2));
  for(const k in g.ex)b.setAttribute(k,new T.Float32BufferAttribute(g.ex[k],1));b.setIndex(g.i);b.computeBoundingSphere();const m=new T.Mesh(b,mat);m.matrixAutoUpdate=false;m.updateMatrix();return m;}
function resample(pts,step){const P=RWS.makePath(pts),o=[];const n=Math.max(1,Math.ceil(P.len/step));for(let i=0;i<=n;i++){const q=RWS.pathAt(P,P.len*i/n);o.push([q.x,q.z]);}return o;}
function noiseTex(base,amt,size,rep){return gpCanvasTex(size,size,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);const r=RWS.rng(size+amt*1000);for(let i=0;i<w*h/6;i++){const v=r()<0.5?0:255;x.fillStyle="rgba("+v+","+v+","+v+","+(amt*r())+")";x.fillRect(r()*w,r()*h,1+r()*2,1+r()*2);}},rep);}

/* ---------- materials ---------- */
function facadeMat(lo){const T=THREE,m=new T.MeshStandardMaterial({vertexColors:true,roughness:0.82,metalness:0.0,envMapIntensity:0.9});m.extensions={derivatives:true};
  m.onBeforeCompile=sh=>{sh.vertexShader="attribute float aSty;attribute float aSeed;varying vec3 vRwP;varying vec3 vRwN;varying float vSty;varying float vSeed;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvRwP=(modelMatrix*vec4(transformed,1.0)).xyz;vRwN=normalize(mat3(modelMatrix)*objectNormal);vSty=aSty;vSeed=aSeed;");
    sh.fragmentShader="varying vec3 vRwP;varying vec3 vRwN;varying float vSty;varying float vSeed;float rwH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n"+sh.fragmentShader
     .replace("#include <color_fragment>",`#include <color_fragment>
      float rwWall=1.0-step(0.5,abs(vRwN.y));float rwWin=0.0;
      if(rwWall>0.5&&vSty>-0.5){
        float bw=3.2,fh=3.6,wx=0.42,wy=0.5;
        if(vSty<0.5){bw=1.6;wx=0.86;wy=0.80;}else if(vSty<1.5){bw=3.0;wx=0.44;wy=0.56;}else if(vSty<2.5){bw=3.4;wx=0.38;wy=0.52;}else if(vSty<3.5){bw=4.0;wx=0.9;wy=0.42;}else{bw=1.5;wx=0.9;wy=0.86;}
        vec2 fc=vec2(abs(vRwN.x)>0.5?vRwP.z:vRwP.x,vRwP.y);vec2 g=fc/vec2(bw,fh);vec2 f=fract(g);vec2 id=floor(g);
        float m=step(abs(f.x-0.5),wx*0.5)*step(abs(f.y-0.55),wy*0.5);float aa=clamp(1.2-max(fwidth(g.x),fwidth(g.y))*1.6,0.0,1.0);
        rwWin=mix(wx*wy,m,aa)*step(4.4,vRwP.y);
        float hh=rwH(id+vec2(vSeed*17.0,vSeed*3.0));
        vec3 glass=mix(vec3(0.10,0.15,0.21),vec3(0.36,0.46,0.58),hh*0.7+0.15*step(3.5,vSty));if(vSty>3.5)glass*=0.6;
        diffuseColor.rgb=mix(diffuseColor.rgb,glass,rwWin);
        float gf=1.0-step(4.4,vRwP.y);float sf=step(abs(fract(fc.x/5.0)-0.5),0.40)*step(0.5,vRwP.y)*step(vRwP.y,3.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.11,0.13,0.15),gf*sf*aa);
        diffuseColor.rgb*=0.86+0.14*smoothstep(0.0,30.0,vRwP.y);
      }`)
     .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,0.12,rwWin);")
     .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,0.55,rwWin);");};
  m.customProgramCacheKey=()=>"rwFacade";return m;}
function mats(lo){const T=THREE,M={};
  M.fac=facadeMat(lo);
  M.vc=new T.MeshLambertMaterial({vertexColors:true});
  M.asph=new T.MeshLambertMaterial({map:noiseTex(LOOK.asphalt,0.07,128,true),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});M.asph.map.repeat.set(1,1);
  M.mark=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4});
  M.side=new T.MeshLambertMaterial({map:noiseTex(LOOK.side,0.12,128,true),vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  M.ground=new T.MeshLambertMaterial({map:noiseTex("#ffffff",0.1,128,true),vertexColors:true});
  M.water=new T.MeshStandardMaterial({color:lin(LOOK.water),roughness:0.12,metalness:0.4,envMapIntensity:1.0,transparent:true,opacity:0.94});
  M.stone=new T.MeshLambertMaterial({color:lin("#a59c8c")});M.conc=new T.MeshLambertMaterial({color:lin("#b9b6ae")});M.steel=new T.MeshStandardMaterial({color:lin("#8d949c"),roughness:0.4,metalness:0.7});
  M.trunk=new T.MeshLambertMaterial({color:lin("#6a4b33")});M.leaf=new T.MeshLambertMaterial({color:0xffffff,vertexColors:false});M.pole=new T.MeshLambertMaterial({color:lin("#3d4248")});M.lampHead=new T.MeshBasicMaterial({color:lin("#fff1d6")});
  M.white=new T.MeshLambertMaterial({color:lin("#f4f1ea")});M.orange=new T.MeshLambertMaterial({color:lin("#ff8c00")});
  Object.values(M).forEach(m=>{m.userData.lin=1;});return S&&S.X?S.X.mats(S,M):M;}

/* ---------- sky + light + env ---------- */
function buildSky(T,scene){const g=new T.SphereGeometry(3600,32,16),m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:lin(LOOK.top)},mid:{value:lin(LOOK.mid)},hor:{value:lin(LOOK.hor)},uK:{value:1},sd:{value:new T.Vector3().fromArray(LOOK.sunDir).normalize()}},
  vertexShader:"varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;}",
  fragmentShader:"uniform vec3 top,mid,hor,sd;uniform float uK;varying vec3 vP;void main(){float h=vP.y;vec3 c=mix(hor,mid,smoothstep(0.0,0.18,h));c=mix(c,top,smoothstep(0.18,0.75,h));c=mix(c,hor*0.92,1.0-smoothstep(-0.02,0.02,h));float s=max(0.0,dot(vP,sd));c+=vec3(1.0,0.86,0.62)*(pow(s,600.0)*6.0+pow(s,12.0)*0.25);gl_FragColor=vec4(c*uK,1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}"});
  const sky=new T.Mesh(g,m);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);return sky;}
function buildEnv(T,r){const pm=new T.PMREMGenerator(r),sc=new T.Scene();const sk=buildSky(T,sc);sk.scale.setScalar(0.01);const gr=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshBasicMaterial({color:lin("#8b8478")}));gr.rotation.x=-Math.PI/2;gr.position.y=-2;sc.add(gr);
  const rt=pm.fromScene(sc,0.03);sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});pm.dispose();return rt;}

/* ---------- static city: ground, roads, markings, water, buildings ---------- */
function buildCity(S){const T=THREE,W=S.W,M=S.M,sc=S.scene,lo=S.lo,hAt=(x,z)=>RWS.heightAt(W,x,z);
  // ground: grass everywhere, paving over the city grid, a hole for the river (two slabs)
  {const g=G(),gr=la(LOOK.grass),pv=la(LOOK.pave),sd=la(LOOK.sand),R=W.river,B=M.bounds;const big=5200;
    const slab=(x0,z0,x1,z1,y,col)=>gQuad(g,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],col,[[x0/8,z1/8],[x1/8,z1/8],[x1/8,z0/8],[x0/8,z0/8]]);
    // the grass base is left open under the pool at home (rw_home_pool.js draws the basin there)
    const grass=(x0,z0,x1,z1)=>{const h=window.RWHR&&RWHR.hole;if(!h||h[1]<z0||h[3]>z1)return slab(x0,z0,x1,z1,-0.05,gr);slab(x0,z0,x1,h[1],-0.05,gr);slab(x0,h[3],x1,z1,-0.05,gr);slab(x0,h[1],h[0],h[3],-0.05,gr);slab(h[2],h[1],x1,h[3],-0.05,gr);};
    grass(-big,-big,big,R[1]);grass(-big,R[3],big,big);
    slab(-1225,-935,1225,R[1]-1,-0.02,pv);slab(-1225,R[3]+1,1225,1085,-0.02,pv);
    slab(W.park[0],W.park[1],W.park[2],W.park[3],-0.01,la("#78a356"));
    // river bed + quay walls
    slab(-big,R[1],big,R[3],-3.2,la("#3b4a44"));
    const qw=(z,s)=>gQuad(g,[-big,-0.02,z],[big,-0.02,z],[big,-3.2,z],[-big,-3.2,z],[0,0,s],la("#9a9080"));qw(R[1],1);gQuad(g,[big,-0.02,R[3]],[-big,-0.02,R[3]],[-big,-3.2,R[3]],[big,-3.2,R[3]],[0,0,-1],la("#9a9080"));
    const m=gMesh(g,S.mt.ground);m.receiveShadow=!lo;if(S.X)m.renderOrder=6;sc.add(m);if(S.mt.ground.map)S.mt.ground.map.repeat.set(1,1);}
  // water: river + park lake
  {const w=new T.Mesh(new T.PlaneGeometry(5200,W.river[3]-W.river[1]),S.mt.water);w.rotation.x=-Math.PI/2;w.position.set(0,-1.1,(W.river[1]+W.river[3])/2);sc.add(w);S.water=w;
   const L=W.lake,lk=new T.Mesh(new T.CircleGeometry(1,48),S.mt.water);lk.scale.set(L.rx,L.rz,1);lk.rotation.x=-Math.PI/2;lk.position.set(L.x,S.X?0.18:0.04,L.z);sc.add(lk);
   const rim=new T.Mesh(new T.RingGeometry(1,1.06,64),S.mt.stone);rim.scale.set(L.rx,L.rz,1);rim.rotation.x=-Math.PI/2;rim.position.set(L.x,S.X?0.2:0.06,L.z);sc.add(rim);}
  // roads: asphalt ribbons (+ a disc at every node), sidewalks, kerbs, markings, crosswalks
  {const ga=G(),gs=G(),gm=G(),gk=G(),white=la("#f2f2ee"),yel=la("#f0c419"),kerb=la("#d6d1c6"),as=[1,1,1];
    const rd=ga.rd=[],rdFill=(k,a,b)=>{while(rd.length<ga.p.length/3*2)rd.push(...(k?[0,a,1,a,1,a,0,a]:[0.5,0]));};   // where on the road a point is (0..1 across, half width): wheel tracks + gutters of the real-city asphalt
    const ribbon=(g,pts,off0,off1,y,col,yf)=>{const L=RWS.offsetPts(pts,off0),R=RWS.offsetPts(pts,off1);gStrip(g,L,R,y,col,yf);};
    W.edges.forEach(E=>{const pts=resample(E.pts,E.cls==="hwy"?20:(E.name==="Kora Avenue"?5:25));
      ribbon(ga,pts,-E.hw,E.hw,0.0,as,hAt);rdFill(1,E.hw);
      if(E.cls==="hwy"){ribbon(gm,pts,-E.hw+0.4,-E.hw+0.6,0.02,white,hAt);ribbon(gm,pts,E.hw-0.6,E.hw-0.4,0.02,white,hAt);
        // lane dashes
        const P=RWS.makePath(pts);for(let s=0;s<P.len-6;s+=18){[-1,1].forEach(sd=>[1,2].forEach(k=>{const off=sd*(E.med+k*3.7);const a=RWS.pathAt(P,s),b=RWS.pathAt(P,s+6);const nx=-a.dz,nz=a.dx,mx=-b.dz,mz=b.dx;
          gQuad(gm,[a.x+nx*(off-0.08),0.02,a.z+nz*(off-0.08)],[a.x+nx*(off+0.08),0.02,a.z+nz*(off+0.08)],[b.x+mx*(off+0.08),0.02,b.z+mz*(off+0.08)],[b.x+mx*(off-0.08),0.02,b.z+mz*(off-0.08)],[0,1,0],white);}));}
        return;}
      // trimmed bits (sidewalks, kerbs, centre line) stop short of each junction
      const sA=W.sb[E.a+":"+E.i]||0,sB=W.sb[E.b+":"+E.i]||0,P0=RWS.makePath(E.pts);if(P0.len-sA-sB<2)return;
      const cut=resample(RWS.cutPath(E.pts,Math.max(0,sA-3),P0.len-Math.max(0,sB-3)),E.name==="Kora Avenue"?5:25);
      const cutL=resample(RWS.cutPath(E.pts,sA,P0.len-sB),E.name==="Kora Avenue"?5:25);
      const cut2=S.X?cut.filter(q=>q[1]>W.river[1]-3&&q[1]<W.river[3]+3||hAt(q[0],q[1])>0.03):cut;   // real city: pavements are the raised lots (rw_city.js); only the bridge keeps strips
      if(cut2.length>1)[-1,1].forEach(sd=>{ribbon(gs,cut2,sd>0?E.hw+0.25:-(E.hw+E.sw),sd>0?E.hw+E.sw:-(E.hw+0.25),0.06,[1,1,1],hAt);ribbon(gk,cut2,sd>0?E.hw:-(E.hw+0.25),sd>0?E.hw+0.25:-E.hw,0.12,kerb,hAt);});
      if(E.cls==="art"){ribbon(gm,cutL,-0.22,-0.08,0.02,yel,hAt);ribbon(gm,cutL,0.08,0.22,0.02,yel,hAt);const P=RWS.makePath(cutL);for(let s=2;s<P.len-4;s+=12){const a=RWS.pathAt(P,s),b=RWS.pathAt(P,s+4);[-3.7,3.7].forEach(off=>{const nx=-a.dz,nz=a.dx,mx=-b.dz,mz=b.dx,ya=hAt(a.x,a.z)+0.02,yb=hAt(b.x,b.z)+0.02;
          gQuad(gm,[a.x+nx*(off-0.07),ya,a.z+nz*(off-0.07)],[a.x+nx*(off+0.07),ya,a.z+nz*(off+0.07)],[b.x+mx*(off+0.07),yb,b.z+mz*(off+0.07)],[b.x+mx*(off-0.07),yb,b.z+mz*(off-0.07)],[0,1,0],white);});}}
      else{const P=RWS.makePath(cutL);for(let s=2;s<P.len-3;s+=9){const a=RWS.pathAt(P,s),b=RWS.pathAt(P,s+3);const nx=-a.dz,nz=a.dx;gQuad(gm,[a.x+nx*-0.08,0.02,a.z+nz*-0.08],[a.x+nx*0.08,0.02,a.z+nz*0.08],[b.x+nx*0.08,0.02,b.z+nz*0.08],[b.x+nx*-0.08,0.02,b.z+nz*-0.08],[0,1,0],yel);}}
      // crosswalk stripes at both ends
      [[0,sA,1],[P0.len,sB,-1]].forEach(([e0,sb,dir])=>{if(sb<4)return;const s0=e0+dir*(sb-2.2);const a=RWS.pathAt(P0,s0);const nx=-a.dz,nz=a.dx;for(let k=-E.hw+0.6;k<E.hw-0.4;k+=1.2){const x0=a.x+nx*k,z0=a.z+nz*k,x1=a.x+nx*(k+0.6),z1=a.z+nz*(k+0.6);const fx=a.dx*1.6,fz=a.dz*1.6;
        gQuad(gm,[x0-fx,0.025,z0-fz],[x1-fx,0.025,z1-fz],[x1+fx,0.025,z1+fz],[x0+fx,0.025,z0+fz],[0,1,0],white);}});});
    W.nodes.forEach(N=>{let r=0;N.edges.forEach(i=>{r=Math.max(r,W.edges[i].hw);});const n=24;const o=ga.p.length/3;ga.p.push(N.x,RWS.heightAt(W,N.x,N.z),N.z);ga.n.push(0,1,0);ga.c.push(1,1,1);ga.uv.push(N.x/8,N.z/8);
      for(let k=0;k<=n;k++){const a=k/n*Math.PI*2;ga.p.push(N.x+Math.cos(a)*r*1.42,0,N.z+Math.sin(a)*r*1.42);ga.n.push(0,1,0);ga.c.push(1,1,1);ga.uv.push(0,0);if(k)ga.i.push(o,o+k+1,o+k);}});
    // asphalt uv = world/8
    for(let i=0;i<ga.p.length/3;i++){ga.uv[i*2]=ga.p[i*3]/3;ga.uv[i*2+1]=ga.p[i*3+2]/3;}for(let i=0;i<gs.p.length/3;i++){gs.uv[i*2]=gs.p[i*3]/4;gs.uv[i*2+1]=gs.p[i*3+2]/4;}
    rdFill(0);const ma=gMesh(ga,S.mt.asph);if(S.X){ma.geometry.setAttribute("aRd",new T.Float32BufferAttribute(rd,2));S.X.lots(S);S.X.buildings(S);S.X.flushCity(S);}ma.receiveShadow=!lo;sc.add(ma);const ms=gMesh(gs,S.mt.side);ms.receiveShadow=!lo;sc.add(ms);sc.add(gMesh(gk,S.mt.vc));const mm=gMesh(gm,S.mt.mark);mm.receiveShadow=!!S.X&&!lo;sc.add(mm);}
  // buildings: one merged mesh per district with the facade shader (same mesh near and far: nothing pops in)
  S.bld={};if(!S.X)M.districts.forEach(D=>{const g=G(),r=RWS.rng(D.id.length*997+D.blds.length);
    D.blds.forEach((b,bi)=>{const[cx,cz,w,d,h,st,ti]=b;const c0=STY[st],k=0.9+r()*0.18,col=[c0[0]*k,c0[1]*k,c0[2]*k].map(v=>Math.pow(v,2.2)),roof=[0.16,0.16,0.17],seed=r();
      const ex={aSty:st,aSeed:seed};
      if(!ti){gBox(g,cx,0,cz,w/2,h,d/2,col,roof,ex);}
      else if(ti===1){gBox(g,cx,0,cz,w/2,h*0.6,d/2,col,roof,ex);gBox(g,cx,h*0.6,cz,w*0.38,h*0.4,d*0.38,col,roof,ex);}
      else{gBox(g,cx,0,cz,w/2,h*0.45,d/2,col,roof,ex);gBox(g,cx,h*0.45,cz,w*0.4,h*0.33,d*0.4,col,roof,ex);gBox(g,cx,h*0.78,cz,w*0.3,h*0.22,d*0.3,col,roof,ex);}});
    if(!g.p.length)return;const m=gMesh(g,S.mt.fac);m.castShadow=!lo;m.receiveShadow=!lo;sc.add(m);S.bld[D.id]=m;});}

/* ---------- traffic lights (job 1220-1355): heads from the sim (W.sigHeads), lamps follow RWS.sigPhase. 3 draw calls, built once. ---------- */
const SIG_LIT={r:"#ff3b30",y:"#ffcc00",g:"#34c759"};   // design-inspo 20261220-140228 palette
function buildSignals(S){const T=THREE,W=S.W,lo=S.lo,g=G(),gl=G(),pole=la("#3a3f46"),box=la("#1c1f24"),white=la("#f4f1ea"),hoodH=0.03;
  const heads=[],slots=[];   // slot = {x,y,z,ry,c:"r"|"y"|"g"}
  const housing=(cx,cz,y0,fx,fz)=>{const alongX=Math.abs(fx)>0.5,hx=alongX?0.26:0.36,hz=alongX?0.36:0.26,y1=y0+1.95;gBox(g,cx,y0,cz,hx,1.95,hz,box);
    const fxp=cx+fx*0.27,fzp=cz+fz*0.27,ry=Math.atan2(fx,fz),out=[];
    [["r",y1-0.34],["y",y1-0.975],["g",y1-1.61]].forEach(([c,y])=>{out.push(slots.length);slots.push({x:fxp+fx*0.01,y,z:fzp+fz*0.01,ry,c});
      gBox(g,cx+fx*0.37,y+0.29,cz+fz*0.37,alongX?0.12:0.29,hoodH,alongX?0.29:0.12,box);});return out;};
  for(const h of W.sigHeads){const y0=RWS.heightAt(W,h.px,h.pz),hy=RWS.heightAt(W,h.hx,h.hz),H={node:h.node,ns:h.ns,slots:[]};
    gBox(g,h.px,y0,h.pz,0.09,6.6,0.09,pole);
    const ax=Math.abs(h.rx)>0.5,mx=(h.px+h.hx)/2,mz=(h.pz+h.hz)/2,half=Math.hypot(h.px-h.hx,h.pz-h.hz)/2+0.25;
    gBox(g,mx-h.rx*0.1,y0+6.35,mz-h.rz*0.1,ax?half:0.06,0.12,ax?0.06:half,pole);
    H.slots.push(...housing(h.hx,h.hz,hy+5.2,h.fx,h.fz));
    if(!lo)H.slots.push(...housing(h.px+h.fx*0.26,h.pz+h.fz*0.26,y0+2.9,h.fx,h.fz));
    // stop line on the approach's own half, just before its crosswalk
    const st=h.stop,a=st.med+0.3,b=st.hw-0.4,ys=RWS.heightAt(W,st.x,st.z)+0.025,dx=h.fx*0.2,dz=h.fz*0.2;
    const P=k=>[st.x+h.rx*k,st.z+h.rz*k];const p0=P(a),p1=P(b);
    gQuad(gl,[p0[0]-dx,ys,p0[1]-dz],[p1[0]-dx,ys,p1[1]-dz],[p1[0]+dx,ys,p1[1]+dz],[p0[0]+dx,ys,p0[1]+dz],[0,1,0],white);
    heads.push(H);}
  // gQuad winding is set by the corner order: make every stop-line quad face up
  for(let i=0;i<gl.i.length;i+=3){const A=gl.i[i]*3,B=gl.i[i+1]*3,C=gl.i[i+2]*3,ux=gl.p[B]-gl.p[A],uz=gl.p[B+2]-gl.p[A+2],vx=gl.p[C]-gl.p[A],vz=gl.p[C+2]-gl.p[A+2];if(uz*vx-ux*vz<0){const t=gl.i[i+1];gl.i[i+1]=gl.i[i+2];gl.i[i+2]=t;}}
  const ms=gMesh(g,S.mt.vc),ml=gMesh(gl,S.mt.mark);ms.castShadow=false;ml.castShadow=false;S.scene.add(ms);S.scene.add(ml);
  const lm=new T.MeshBasicMaterial({color:0xffffff});lm.toneMapped=false;lm.userData.lin=1;
  const mesh=new T.InstancedMesh(new T.CircleGeometry(0.27,14),lm,slots.length);mesh.frustumCulled=false;mesh.castShadow=false;
  const D=new T.Object3D();slots.forEach((s,i)=>{D.position.set(s.x,s.y,s.z);D.rotation.set(0,s.ry,0);D.updateMatrix();mesh.setMatrixAt(i,D.matrix);});mesh.instanceMatrix.needsUpdate=true;
  icol(mesh);S.scene.add(mesh);
  S.sig={mesh,stat:ms,lines:ml,heads,slots,key:{},C:new T.Color()};placeSignals(S);}
function placeSignals(S){const G2=S.sig;if(!G2)return;const W=S.W;let dirty=false;
  for(const N of W.signals){const ph=RWS.sigPhase(W,N),k=ph.ns+ph.ew;if(G2.key[N.i]===k)continue;G2.key[N.i]=k;dirty=true;
    for(const H of G2.heads){if(H.node!==N.i)continue;const on=H.ns?ph.ns:ph.ew;
      for(const i of H.slots){const c=G2.slots[i].c;G2.slots[i].lit=c===on;G2.C.set(SIG_LIT[c]).convertSRGBToLinear();if(c!==on)G2.C.multiplyScalar(0.12);G2.mesh.setColorAt(i,G2.C);}}}
  if(dirty){G2.mesh.instanceColor.needsUpdate=true;G2.ver=(G2.ver||0)+1;}}

/* ---------- Ring Road marker posts (job 1221-2159): close, evenly spaced objects are what make 250 mph look fast ---------- */
function buildRingPosts(S){const T=THREE,W=S.W,P=RWS.ringLoop(W).P,hw=W.edges.find(e=>e.cls==="hwy").hw,g=G();
  gBox(g,0,0,0,0.14,1.25,0.14,la("#f4f1ea"));gBox(g,0,1.25,0,0.17,0.55,0.17,la("#ff8c00"));
  const geo=gMesh(g,S.mt.vc).geometry,step=S.lo?16:10,at=[],joins=W.nodes.filter(N=>N.hwy&&N.edges.some(i=>W.edges[i].cls!=="hwy"));
  for(let s=0;s<P.len;s+=step){const q=RWS.pathAt(P,s);for(const sd of[-1,1]){const x=q.x-q.dz*sd*(hw+0.7),z=q.z+q.dx*sd*(hw+0.7);
    if(joins.some(N=>Math.hypot(N.x-x,N.z-z)<34)||RWS.surfaceAt(W,x,z)==="water")continue;at.push([x,RWS.heightAt(W,x,z),z,Math.atan2(q.dx,q.dz)]);}}
  const m=new T.InstancedMesh(geo,S.mt.vc,at.length),D=new T.Object3D();at.forEach((a,i)=>{D.position.set(a[0],a[1],a[2]);D.rotation.set(0,a[3],0);D.updateMatrix();m.setMatrixAt(i,D.matrix);});
  m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;m.castShadow=false;S.scene.add(m);S.ringPosts=at.length;}

/* ---------- street furniture: global instanced pools refreshed around the player (no per-cell draw calls) ---------- */
function buildFurniture(S){if(S.X)return S.X.furniture(S);const T=THREE,lo=S.lo,N=lo?700:1600;
  const trunk=new T.CylinderGeometry(0.16,0.22,2.6,6).translate(0,1.3,0),can=new T.IcosahedronGeometry(2.2,lo?0:1).translate(0,3.9,0);
  // canopy colours vary per instance
  const F={tree:{t:new T.InstancedMesh(trunk,S.mt.trunk,N),c:new T.InstancedMesh(can,new T.MeshLambertMaterial({color:0xffffff}),N),n:0},
    lamp:{p:new T.InstancedMesh(new T.CylinderGeometry(0.09,0.12,7,6).translate(0,3.5,0),S.mt.pole,700),a:new T.InstancedMesh(new T.BoxGeometry(0.16,0.12,1.9).translate(0,7,0.85),S.mt.pole,700),h:new T.InstancedMesh(new T.BoxGeometry(0.5,0.14,0.32).translate(0,6.92,1.7),S.mt.lampHead,700),n:0},
    bench:{b:new T.InstancedMesh(new T.BoxGeometry(1.7,0.45,0.55).translate(0,0.45,0),S.mt.vc,300),n:0},bin:{b:new T.InstancedMesh(new T.CylinderGeometry(0.3,0.3,0.9,8).translate(0,0.45,0),S.mt.pole,300),n:0}};
  F.tree.c.material.userData.lin=1;icol(F.tree.c);Object.values(F).forEach(o=>Object.values(o).forEach(m=>{if(m&&m.isInstancedMesh){m.count=0;m.frustumCulled=false;m.castShadow=!lo&&m.geometry!==undefined&&o===F.tree;S.scene.add(m);}}));
  F.bench.b.geometry=new T.BoxGeometry(1.7,0.45,0.55).translate(0,0.45,0);const bc=new Float32Array(F.bench.b.geometry.attributes.position.count*3).fill(0.45);F.bench.b.geometry.setAttribute("color",new T.BufferAttribute(bc,3));
  S.furn=F;S.furnAt=null;S.fh=new RWS.Hash(100);S.W.furn.forEach(f=>S.fh.add(f,f.x,f.z,f.x,f.z));}
function refreshFurniture(S,x,z){if(S.X)return S.X.refreshFurniture(S,x,z);const F=S.furn;if(S.furnAt&&Math.hypot(S.furnAt[0]-x,S.furnAt[1]-z)<60)return;S.furnAt=[x,z];const R=S.lo?420:650,D=new THREE.Object3D(),C=new THREE.Color();
  const list=S.fh.query(x-R,z-R,x+R,z+R,[],Math.random());const ring=S.W.furn.filter(f=>f.far);
  let t=0,l=0,b=0,n=0;const cap=F.tree.t.instanceMatrix.count;
  const put=(m,i)=>{m.setMatrixAt(i,D.matrix);};
  list.concat(ring).forEach(f=>{if(!f.far&&Math.hypot(f.x-x,f.z-z)>R)return;D.position.set(f.x,0,f.z);D.rotation.set(0,f.yaw||0,0);if(f.kd){D.position.set(f.kd.x,f.kd.y+0.12,f.kd.z);D.rotation.set(f.kd.a,f.kd.dir,0,"YXZ");}const s=f.s||1;
    if(f.k==="tree"&&t<cap){D.scale.set(s,s,s);D.updateMatrix();put(F.tree.t,t);put(F.tree.c,t);const h=(f.x*13.1+f.z*7.7)%1;C.setHSL(0.24+0.07*Math.abs(h),0.42,0.30+0.08*Math.abs(h));C.convertSRGBToLinear();F.tree.c.setColorAt(t,C);t++;}
    else if(f.k==="lamp"&&l<700){D.scale.set(1,1,1);D.updateMatrix();put(F.lamp.p,l);put(F.lamp.a,l);put(F.lamp.h,l);l++;}
    else if(f.k==="bench"&&b<300){D.scale.set(1,1,1);D.updateMatrix();put(F.bench.b,b);b++;}
    else if(f.k==="bin"&&n<300){D.scale.set(1,1,1);D.updateMatrix();put(F.bin.b,n);n++;}});
  F.tree.t.count=F.tree.c.count=t;F.lamp.p.count=F.lamp.a.count=F.lamp.h.count=l;F.bench.b.count=b;F.bin.b.count=n;
  [F.tree.t,F.tree.c,F.lamp.p,F.lamp.a,F.lamp.h,F.bench.b,F.bin.b].forEach(m=>{m.instanceMatrix.needsUpdate=true;});if(F.tree.c.instanceColor)F.tree.c.instanceColor.needsUpdate=true;S.furnCount=t+l+b+n;}

/* ---------- districts: files load by distance, build in time slices (<= 4 ms a frame), hide when far, free after 20 s far ---------- */
function districtTick(S,x,z,dt){const lo=S.lo,LOAD=lo?450:700,HIDE=lo?520:780,FREE=1500;
  S.M.districts.forEach(D=>{const st=S.dist[D.id]||(S.dist[D.id]={state:"none",far:0,group:null});const b=D.bounds,dx=Math.max(b[0]-x,0,x-b[2]),dz=Math.max(b[1]-z,0,z-b[3]),d=Math.hypot(dx,dz);st.d=d;
    if(d<LOAD&&st.state==="none"){st.state="loading";const def=RW.defs[D.id];if(def)st.state="queued";else{const e=document.createElement("script");e.src=(window.GP_RW?GP_RW.dir:"assets/realworld/")+D.file+"?v="+((window.GP_RW&&GP_RW.v)||1);e.onload=()=>{st.state=RW.defs[D.id]?"queued":"none";};e.onerror=()=>{st.state="failed";};document.head.appendChild(e);}}
    if(st.state==="queued"){st.state="building";st.group=new THREE.Group();st.group.name="d_"+D.id;S.scene.add(st.group);st.gen=RW.defs[D.id].build(kit(S,st.group,D));}
    if(st.group)st.group.visible=d<HIDE;
    if(d>FREE&&st.state==="built"){st.far+=dt;if(st.far>20){disposeObj(st.group);S.scene.remove(st.group);st.group=null;st.state="none";st.far=0;}}else st.far=0;});
  // time-sliced builds, nearest first
  const t0=performance.now();const q=Object.entries(S.dist).filter(([,s])=>s.state==="building").sort((a,b)=>a[1].d-b[1].d);
  for(const[id,st]of q){while(performance.now()-t0<4){let r;try{r=st.gen.next();}catch(e){console.error(e);S.errors.push("district "+id+": "+e.message);st.state="built";break;}if(r.done){st.state="built";S.cellsBuilt=(S.cellsBuilt||0)+1;break;}}if(performance.now()-t0>=4)break;}
  S.pending=Object.values(S.dist).filter(s=>s.state==="building"||s.state==="loading"||s.state==="queued").length;}
function disposeObj(o){if(!o)return;const seen=new Set();o.traverse(c=>{if(c.geometry&&!seen.has(c.geometry)){seen.add(c.geometry);c.geometry.dispose();}const ms=Array.isArray(c.material)?c.material:(c.material?[c.material]:[]);ms.forEach(m=>{if(seen.has(m)||m.userData.shared)return;seen.add(m);["map","emissiveMap","alphaMap"].forEach(k=>{if(m[k]&&!seen.has(m[k])){seen.add(m[k]);m[k].dispose();}});m.dispose();});});}
/* the kit a district file builds with: merged boxes/cylinders by material, text boards, a rng; nothing here touches the sim (colliders live in rw_map.js) */
function kit(S,group,D){const T=THREE,groups={};const K={T,S,group,D,low:S.lo,rng:RWS.rng(D.id.length*131+7),M:S.M,W:S.W,mt:S.mt,lin,heightAt:(x,z)=>RWS.heightAt(S.W,x,z),
  geo(key,mat){return groups[key]||(groups[key]={g:G(),mat});},
  box(key,mat,cx,y0,cz,hx,h,hz,col,yaw){const gg=K.geo(key,mat).g;if(!yaw){gBox(gg,cx,y0,cz,hx,h,hz,col||[1,1,1]);return;}const o=gg.p.length/3;gBox(gg,0,y0,0,hx,h,hz,col||[1,1,1]);const c=Math.cos(yaw),s=Math.sin(yaw);for(let i=o;i<gg.p.length/3;i++){const x=gg.p[i*3],z=gg.p[i*3+2],nx=gg.n[i*3],nz=gg.n[i*3+2];gg.p[i*3]=cx+x*c+z*s;gg.p[i*3+2]=cz-x*s+z*c;gg.n[i*3]=nx*c+nz*s;gg.n[i*3+2]=-nx*s+nz*c;}},
  col:la,mesh(o){group.add(o);return o;},
  inD(x,z){return D.rects.some(r=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3]);},
  cyl(key,mat,x,y0,z,r,h,col,seg){const gg=K.geo(key,mat).g,n=seg||10,c=col||[1,1,1];for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2,x0=x+Math.cos(a0)*r,z0=z+Math.sin(a0)*r,x1=x+Math.cos(a1)*r,z1=z+Math.sin(a1)*r,am=(a0+a1)/2;
    gQuad(gg,[x1,y0,z1],[x0,y0,z0],[x0,y0+h,z0],[x1,y0+h,z1],[Math.cos(am),0,Math.sin(am)],c);const o=gg.p.length/3;gg.p.push(x,y0+h,z,x0,y0+h,z0,x1,y0+h,z1);gg.n.push(0,1,0,0,1,0,0,1,0);gg.c.push(...c,...c,...c);gg.uv.push(0,0,0,0,0,0);gg.i.push(o,o+2,o+1);}},
  cone(key,mat,x,y0,z,r,h,col,seg){const gg=K.geo(key,mat).g,n=seg||10,c=col||[1,1,1];for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2,o=gg.p.length/3,am=(a0+a1)/2;gg.p.push(x+Math.cos(a1)*r,y0,z+Math.sin(a1)*r,x+Math.cos(a0)*r,y0,z+Math.sin(a0)*r,x,y0+h,z);const ny=r/Math.hypot(r,h),nr=h/Math.hypot(r,h);for(let k=0;k<3;k++){gg.n.push(Math.cos(am)*nr,ny,Math.sin(am)*nr);gg.c.push(...c);gg.uv.push(0,0);}gg.i.push(o,o+1,o+2);}},
  seg(key,mat,x0,y0,z0,x1,y1,z1,w,col){const dx=x1-x0,dy=y1-y0,dz=z1-z0,L=Math.hypot(dx,dy,dz),T=THREE,gg=K.geo(key,mat).g,o=gg.p.length/3;gBox(gg,0,-w/2,0,w/2,w,L/2,col||[1,1,1]);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(dx/L,dy/L,dz/L)),v=new T.Vector3();
    for(let i=o;i<gg.p.length/3;i++){v.set(gg.p[i*3],gg.p[i*3+1],gg.p[i*3+2]).applyQuaternion(q);gg.p[i*3]=v.x+(x0+x1)/2;gg.p[i*3+1]=v.y+(y0+y1)/2;gg.p[i*3+2]=v.z+(z0+z1)/2;v.set(gg.n[i*3],gg.n[i*3+1],gg.n[i*3+2]).applyQuaternion(q);gg.n[i*3]=v.x;gg.n[i*3+1]=v.y;gg.n[i*3+2]=v.z;}},
  quadUV(key,mat,a,b,c,d,n,uv){gQuad(K.geo(key,mat).g,a,b,c,d,n,[1,1,1],uv);},
  atlas(names,bg,fg,cw,ch){const cols=4,rows=Math.ceil(names.length/cols),cv=document.createElement("canvas");cv.width=cols*cw;cv.height=rows*ch;const x=cv.getContext("2d");names.forEach((nm,i)=>{const c=i%cols,r=Math.floor(i/cols),b=Array.isArray(bg)?bg[i%bg.length]:bg;x.fillStyle=b;x.fillRect(c*cw,r*ch,cw,ch);x.fillStyle=fg;x.font="800 "+Math.round(ch*0.5)+"px system-ui,-apple-system,Helvetica,Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(nm,c*cw+cw/2,r*ch+ch*0.54,cw*0.9);});
    const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;const m=new THREE.MeshBasicMaterial({map:t});m.userData.lin=1;return{mat:m,uv:i=>{const c=i%cols,r=Math.floor(i/cols),u0=c/cols,u1=(c+1)/cols,v1=1-r/rows,v0=1-(r+1)/rows;return[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];}};},
  statics(){const W=S.W;return W.statics.filter(o=>o.t===0&&o.tag==="rail"&&K.inD(o.cx,o.cz));},
  drawRails(){const conc=la("#b8b3a8"),steel=la("#9aa1a8"),stone=la("#a59c8c");for(const o of K.statics()){const yaw=Math.atan2(o.s,o.c);const y0=RWS.heightAt(S.W,o.cx,o.cz);
    if(o.hx<=0.36&&o.hx>0.31)K.box("median",S.mt.vc,o.cx,0,o.cz,0.3,0.9,o.hz,conc,yaw);
    else if(o.hz>=4.9&&o.hx<1)K.box("rail",S.mt.vc,o.cx,y0-0.02,o.cz,o.hx,0.95,o.hz,steel,yaw);
    else if(o.hx>=4.9)K.box("quay",S.mt.vc,o.cx,-0.02,o.cz,o.hx,0.85,o.hz*0.6,stone,yaw);
    else K.box("rail",S.mt.vc,o.cx,y0,o.cz,0.12,1.0,o.hz,steel,yaw);}},
  roofs(blds,kind){const r=K.rng;if(K.real)return;for(const b of blds){const[cx,cz,w,d,h,st,ti]=b;const top=ti===2?h:h,sw=ti===1?w*0.38:ti===2?w*0.3:w/2,sd=ti===1?d*0.38:ti===2?d*0.3:d/2;const g=la("#7f8288");
    const n=1+Math.floor(r()*3);for(let i=0;i<n;i++)K.box("roof",S.mt.vc,cx+(r()-0.5)*sw,top,cz+(r()-0.5)*sd,1.2+r()*2,1.2+r()*1.6,1+r()*2,g);
    if(kind==="tank"&&r()<0.45){const x=cx+(r()-0.5)*sw,z=cz+(r()-0.5)*sd;K.cyl("roof",S.mt.vc,x,top+2.2,z,1.7,2.6,la("#8a6a4a"),8);K.cone("roof",S.mt.vc,x,top+4.8,z,1.9,1.2,la("#6a4f37"),8);for(const[a,c]of[[1,1],[-1,1],[1,-1],[-1,-1]])K.box("roof",S.mt.vc,x+a*1.1,top,z+c*1.1,0.1,2.2,0.1,la("#3a3a3a"));}
    if(kind==="tower"&&h>140&&r()<0.6)K.box("roof",S.mt.vc,cx,top,cz,0.3,10+r()*18,0.3,la("#c8ccd2"));}},
  flush(cast){for(const k in groups){const q=groups[k];if(!q.g.p.length)continue;const m=gMesh(q.g,q.mat);m.castShadow=!!cast&&!S.lo;m.receiveShadow=!S.lo;group.add(m);delete groups[k];}},
  board(text,w,h,bg,fg,font){text=named(text);const cv=document.createElement("canvas"),px=Math.min(512,Math.round(w*64));cv.width=px;cv.height=Math.round(px*h/w);const x=cv.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,cv.width,cv.height);x.fillStyle=fg;x.font=(font||"800 ")+Math.round(cv.height*0.56)+"px system-ui,-apple-system,Helvetica,Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(text,cv.width/2,cv.height*0.54,cv.width*0.92);
    const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=4;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));m.material.userData.lin=1;return m;},
  mat(col,o){const m=new T.MeshLambertMaterial(Object.assign({color:lin(col)},o||{}));m.userData.lin=1;return m;},
  std(col,r,me,o){const m=new T.MeshStandardMaterial(Object.assign({color:lin(col),roughness:r==null?0.6:r,metalness:me||0},o||{}));m.userData.lin=1;if(S.env)m.envMap=S.env.texture;return m;}};
  if(S.X){const st=K.std,mt=K.mat,bd=K.board,at=K.atlas;K.std=(...a)=>S.X.wp(S,st(...a));K.mat=(c,o)=>S.X.wp(S,S.rstd(Object.assign({color:lin(c)},o||{})));K.board=(...a)=>{const m=bd(...a),o=m.material;m.material=S.X.wp(S,S.rstd({map:o.map,roughness:0.6}));return m;};K.atlas=(...a)=>{const o=at(...a);o.mat=S.X.wp(S,S.rstd({map:o.mat.map,roughness:0.6}));return o;};S.X.kitExtras(S,K,group);}
  return K;}

/* ---------- traffic drawing (traffic.glb, instanced per type, like the racer's gpTrafficBuild) ---------- */
function buildTrafficDraw(S,src){if(S.X)return S.X.traffic(S);const T=THREE,types={},n=S.TR.n+4;if(!src)return null;
  Object.keys(RWS.T_TYPES).forEach(type=>{const root=src.getObjectByName(type);if(!root)return;root.updateMatrixWorld(true);const paint=[],glass=[],det=[],glow=[];
    root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);const mn=(o.material&&o.material.name)||"";
      if(mn==="paint")paint.push({g});else if(mn==="glass")glass.push({g});else if(mn==="lamp"||mn==="tail"||mn==="sign")glow.push({g,c:mn==="tail"?{r:0.95,g:0.05,b:0.04}:(mn==="sign"?{r:1,g:0.75,b:0.1}:{r:1,g:0.97,b:0.88})});else det.push({g,c:o.material.color});});
    const fixN=g=>{const a=g.attributes.normal.array;for(let i=0;i<a.length;i+=3){const l=Math.hypot(a[i],a[i+1],a[i+2]);if(l>1e-12){a[i]/=l;a[i+1]/=l;a[i+2]/=l;}else a[i+1]=1;}return g;};   // gpMerge scales quantised normals a second time (near-zero normals = black cars); renormalise here, race3d.js untouched
    const mk=(parts,mat,cast)=>{if(!parts.length)return null;const im=new T.InstancedMesh(fixN(gpMerge(T,parts)),mat,n);im.castShadow=cast&&!S.lo;im.frustumCulled=false;icol(im);im.count=0;S.scene.add(im);return im;};
    const pm=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:0.3,metalness:0.15,envMapIntensity:1.1});pm.userData.lin=1;
    const gm=new T.MeshStandardMaterial({color:lin("#0c1218"),roughness:0.05,metalness:0.3,envMapIntensity:1.6});gm.userData.lin=1;
    const dm=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:0.6,metalness:0.1,envMapIntensity:0.6});dm.userData.lin=1;
    const lm=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true});lm.userData.lin=1;lm.toneMapped=false;
    [pm,gm,dm].forEach(m=>{if(S.env)gpCarEnvMat(m,S.env.texture);});
    const ty={paint:mk(paint,pm,true),glass:mk(glass,gm,false),det:mk(det,dm,false),glow:mk(glow,lm,false),pal:GP_TRAFFIC_PAINT[type]||["#cccccc"]};types[type]=ty;});
  const blob=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:S.shared.ao||S.shared.blob,color:0x000000,transparent:true,opacity:0.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),n*2);blob.material.userData.lin=1;blob.frustumCulled=false;blob.count=0;S.scene.add(blob);
  return{types,blob,D:new T.Object3D(),C:new T.Color()};}
function placeTraffic(S,dt){if(S.X)return S.X.placeTraffic(S,dt);const TD=S.TD;if(!TD)return;const D=TD.D,C=TD.C,cnt={};Object.keys(TD.types).forEach(k=>cnt[k]=0);let bi=0;
  for(const c of S.TR.cars){const ty=TD.types[c.type];if(!ty)continue;const k=cnt[c.type]++;D.position.set(c.x,c.y||0,c.z);D.rotation.set(0,c.yaw,0);D.scale.set(1,1,1);D.updateMatrix();
    ["paint","glass","det","glow"].forEach(f=>{if(ty[f])ty[f].setMatrixAt(k,D.matrix);});
    if(ty.paint){C.set(ty.pal[c.col%ty.pal.length]).convertSRGBToLinear();ty.paint.setColorAt(k,C);}if(ty.glow){const g=c.brake?1:0.55;C.setRGB(g,g,g);ty.glow.setColorAt(k,C);}
    D.position.y=(c.y||0)+0.03;D.scale.set(c.w*1.25,1,c.len*1.1);D.updateMatrix();TD.blob.setMatrixAt(bi++,D.matrix);}
  Object.entries(TD.types).forEach(([k,ty])=>["paint","glass","det","glow"].forEach(f=>{const m=ty[f];if(!m)return;m.count=cnt[k];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}));TD.blob.count=bi;TD.blob.instanceMatrix.needsUpdate=true;}

/* ---------- people: pedestrians (instanced) + Prince on foot (a little rig of merged parts) ---------- */
const PED_COL=["#d9534f","#3c7dd9","#f2b632","#5cb85c","#9b59b6","#e67e22"],SKIN=["#8d5524","#c68642","#e0ac69","#5c3a1e","#f1c27d","#a0662b"];
function buildPeds(S){if(S.X)return S.X.people(S);const T=THREE,n=S.PD.n,mk=(g,col)=>{const m=new T.InstancedMesh(g,new T.MeshLambertMaterial({color:0xffffff}),n);m.material.userData.lin=1;icol(m);m.count=0;m.frustumCulled=false;m.castShadow=!S.lo;S.scene.add(m);return m;};
  S.pedM={body:mk(new T.CylinderGeometry(0.2,0.24,0.62,8).translate(0,1.05,0)),head:mk(new T.SphereGeometry(0.14,10,8).translate(0,1.5,0)),legL:mk(new T.BoxGeometry(0.13,0.74,0.15).translate(0,-0.37,0)),legR:mk(new T.BoxGeometry(0.13,0.74,0.15).translate(0,-0.37,0)),arm:mk(new T.BoxGeometry(0.1,0.55,0.1).translate(0,-0.27,0)),D:new T.Object3D(),C:new T.Color(),M:new T.Matrix4()};}
function placePeds(S){if(S.X)return S.X.placePeds(S);const P=S.pedM,D=P.D,C=P.C;let k=0;for(const p of S.PD.list){const y=RWS.heightAt(S.W,p.x,p.z),sw=p.moving?Math.sin(p.ph)*0.5:0,bob=p.moving?Math.abs(Math.cos(p.ph))*0.04:0;
    D.position.set(p.x,y+bob,p.z);D.rotation.set(0,p.yaw,0);D.scale.set(1,p.kind%2?1.06:0.94,1);D.updateMatrix();P.body.setMatrixAt(k,D.matrix);P.head.setMatrixAt(k,D.matrix);
    C.set(PED_COL[p.kind%6]).convertSRGBToLinear();P.body.setColorAt(k,C);C.set(SKIN[(p.kind*5+1)%6]).convertSRGBToLinear();P.head.setColorAt(k,C);P.arm.setColorAt(k,C);C.set("#2f3540").convertSRGBToLinear();P.legL.setColorAt(k,C);P.legR.setColorAt(k,C);
    const leg=(m,s)=>{D.position.set(p.x+Math.sin(p.yaw+Math.PI/2)*0.1*s,y+bob+0.76,p.z+Math.cos(p.yaw+Math.PI/2)*0.1*s);D.rotation.set(sw*s,p.yaw,0,"YXZ");D.updateMatrix();m.setMatrixAt(k,D.matrix);};leg(P.legL,1);leg(P.legR,-1);
    D.position.set(p.x+Math.sin(p.yaw-Math.PI/2)*0.27,y+bob+1.32,p.z+Math.cos(p.yaw-Math.PI/2)*0.27);D.rotation.set(p.wave>0?-2.6+Math.sin(p.wave*14)*0.35:-sw*0.8,p.yaw,0,"YXZ");D.updateMatrix();P.arm.setMatrixAt(k,D.matrix);k++;}
  ["body","head","legL","legR","arm"].forEach(f=>{P[f].count=k;P[f].instanceMatrix.needsUpdate=true;if(P[f].instanceColor)P[f].instanceColor.needsUpdate=true;});}
function buildWalker(S){const T=THREE,g=new T.Group(),m=(c,r)=>{const x=new T.MeshStandardMaterial({color:lin(c),roughness:r==null?0.7:r});x.userData.lin=1;return x;},jacket=m("#e8501c",0.55),pants=m("#22262e"),skin=m("#7a4a2a"),shoe=m("#f4f4f4"),cap=m("#1b1f2a"),stripe=m("#ffd34a");
  const add=(geo,mat,x,y,z,par)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;(par||g).add(o);return o;};
  const hip=new T.Group();hip.position.y=0.72;g.add(hip);const torso=add(new T.BoxGeometry(0.38,0.44,0.22),jacket,0,0.24,0,hip);add(new T.BoxGeometry(0.39,0.06,0.23),stripe,0,0.1,0,hip);
  const head=add(new T.SphereGeometry(0.15,14,12),skin,0,0.6,0,hip);add(new T.SphereGeometry(0.155,14,8,0,Math.PI*2,0,Math.PI*0.5),cap,0,0.62,0,hip);add(new T.BoxGeometry(0.2,0.03,0.14),cap,0,0.64,0.12,hip);
  const eyeM=m("#111111",0.3);add(new T.SphereGeometry(0.022,8,6),eyeM,0.055,0.6,0.135,hip);add(new T.SphereGeometry(0.022,8,6),eyeM,-0.055,0.6,0.135,hip);
  const limb=(x,y,len,w,mat,par,foot)=>{const j=new T.Group();j.position.set(x,y,0);par.add(j);const up=add(new T.BoxGeometry(w,len/2,w),mat,0,-len/4,0,j);const k=new T.Group();k.position.y=-len/2;j.add(k);add(new T.BoxGeometry(w*0.92,len/2,w*0.92),mat,0,-len/4,0,k);if(foot)add(new T.BoxGeometry(w*1.1,0.08,0.24),shoe,0,-len/2+0.02,0.05,k);return{j,k};};
  const aL=limb(0.24,0.42,0.5,0.1,jacket,hip),aR=limb(-0.24,0.42,0.5,0.1,jacket,hip),lL=limb(0.1,0,0.68,0.13,pants,hip,true),lR=limb(-0.1,0,0.68,0.13,pants,hip,true);
  const blob=new T.Mesh(new T.PlaneGeometry(0.9,0.9).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:S.shared.blob,color:0,transparent:true,opacity:0.5,depthWrite:false}));blob.position.y=0.03;g.add(blob);
  g.visible=false;S.scene.add(g);S.wm={g,hip,torso,head,aL,aR,lL,lR};}
function poseWalker(S,dt){const w=S.walk,M=S.wm;if(!w||!M)return;M.g.position.set(w.x,w.y,w.z);M.g.rotation.y=w.yaw;const sp=w.v,ph=w.ph,a=Math.min(1,sp/1.8),run=sp>3;
  const sw=Math.sin(ph)*(run?0.9:0.55)*a;M.lL.j.rotation.x=sw;M.lR.j.rotation.x=-sw;M.lL.k.rotation.x=Math.max(0,-Math.cos(ph))*0.7*a;M.lR.k.rotation.x=Math.max(0,Math.cos(ph))*0.7*a;
  M.aL.j.rotation.x=-sw*0.9;M.aR.j.rotation.x=sw*0.9;M.aL.k.rotation.x=-(run?1.2:0.4)*a;M.aR.k.rotation.x=-(run?1.2:0.4)*a;M.hip.position.y=0.72+Math.abs(Math.cos(ph))*0.05*a+(a<0.1?Math.sin(S.t*2)*0.006:0);M.hip.rotation.x=run?0.14:0.04*a;
  w.lean=(w.lean||0)+((w.turn||0)*0.3-(w.lean||0))*Math.min(1,dt*6);M.hip.rotation.z=-w.lean;}
/* real city: how high the drawn pavement is under the car / walker, eased so kerbs feel like kerbs (draw only) */
function easeLift(S,dt){if(!S.X)return;const c=S.car,w=S.walk,k=1-Math.exp(-dt*16);if(S.frame%2===0||S.cLiftT==null){S.cLiftT=S.X.lift(S,c.x,c.z);S.wLiftT=w?S.X.lift(S,w.x,w.z):0;}S.cLift=(S.cLift||0)+(S.cLiftT-(S.cLift||0))*k;S.wLift=(S.wLift||0)+(S.wLiftT-(S.wLift||0))*k;}

/* ---------- the player's car model ---------- */
function carDef(id){if(id==="suv")return RW_SUV;const b=window.RWMO&&RWMO.def(id);if(b)return b;const c=GP_CARS.find(c=>c.id===id);return c||GP_CARS.find(c=>c.id==="falcon");}
function modelId(id){return id==="suv"?(window._rwSuvOk?"suv":"ridge"):id;}
/* gpMeshopt() first: gpLoadGlb can start before the unpacker script is ready, and then the car (or all traffic) was missing for that visit */
function loadModel(id){const mid=modelId(id);if(id==="suv"&&!window._rwSuvTried){window._rwSuvTried=1;GP_GLB.suv=RW_GLB.suv;return gpMeshopt().then(()=>gpLoadGlb(["suv"])).then(g=>{window._rwSuvOk=!!(g&&g.suv);if(!window._rwSuvOk)delete GP_GLB.suv;return loadModel(id);});}
  return gpMeshopt().then(()=>gpLoadGlb([mid])).then(g=>(g&&g[mid])?g[mid]:null);}
function buildCarModel(S,id,src){const T=THREE,mid=modelId(id),def=Object.assign({},carDef(id),{id:mid});if(id==="suv"&&mid==="ridge"){def.type=(GP_CARS.find(c=>c.id==="ridge")||{}).type||def.type;}
  const own=window.RWL,bike=!!RWS.RW_CARS[id].bike,col=window.RWMO&&RWMO.paint(S,id)||S.Q&&RWQV.paint(S,id)||RW.ownPaint(id);const m=gpBuildGlbCar(T,def,src,col,S.shared);if(own)own.own(m,src);if(bike)RWMO.own(S,m,id);else if(S.X)try{gpNameLivery(T,m,"",id==="suv"?gpGlbPaintFor(carDef(id),false):col,S.shared);if(S.Q)RWQV.plate(S,m,col);(m.livery||[]).forEach(q=>q.material.color.setScalar(0.62));}catch(e){}/* same plate + race number as on the tracks */m.g.traverse(o=>{if(o.isMesh){gpCarEnvMat(o.material,S.env.texture);if(S.lo)o.castShadow=false;if(S.X)(Array.isArray(o.material)?o.material:[o.material]).forEach(q=>{if(q.isMeshPhysicalMaterial&&q.clearcoat){q.clearcoatRoughness=Math.min(q.clearcoatRoughness,0.03);q.envMapIntensity*=1.35;}S.X.wp(S,q,{key:"car",car:1,so:"0.5"});});}});m.id=id;m.carId=mid;if(own&&!bike)own.car(S,m);m.roll=0;m.pitch=0;m.rv=0;m.pv=0;return m;}
RW.model=id=>loadModel(id).then(src=>src&&S?buildCarModel(S,id,src):null);RW.dispose=disposeObj;
function setCarModel(S,m){if(S.cm){if(window.RWL)RWL.drop(S.cm);S.scene.remove(S.cm.g);disposeObj(S.cm.g);}S.cm=m;S.scene.add(m.g);}
function poseCar(S,dt){const m=S.cm,c=S.car;if(!m)return;const spec=RWS.RW_CARS[c.id];m.g.position.set(c.x,c.y+(S.cLift||0),c.z);m.g.rotation.order="YXZ";m.g.rotation.set(-c.pitch,c.yaw,0);
  // body springs: roll with lateral accel (SUV rolls more), pitch with longitudinal accel
  const ax=((c.v-(S.pv||0))/Math.max(dt,1e-3));S.pv=c.v;const lat=(c.sl?c.sl.xr:c.yawRate)*c.v;const tr=Math.max(-0.06,Math.min(0.06,-lat*0.0042*spec.roll)),tp=Math.max(-0.03,Math.min(0.03,-ax*0.0028*spec.roll));
  m.rv+=((tr-m.roll)*60-m.rv*9)*dt;m.roll+=m.rv*dt;m.pv+=((tp-m.pitch)*55-m.pv*9)*dt;m.pitch+=m.pv*dt;if(m.body){m.body.rotation.z=m.roll;m.body.rotation.x=m.pitch;}
  const lock=0.6*RWS.steerLock(Math.abs(c.v)*2.237);const gd=c.guide&&c.guide.lvl===2&&c.guide.k>0.2&&c.v>0.6?Math.atan(c.yawRate*spec.wb/c.v)/0.8:null;S.gs=(S.gs||0)+((gd==null?0:gd)-(S.gs||0))*Math.min(1,dt*10);m.steers.forEach(h=>h.rotation.y=c.sl?Math.max(-0.6,Math.min(0.6,c.sl.de||0)):gd==null?c.steer*lock*0.8:Math.max(-0.55,Math.min(0.55,S.gs)));m.wheels.forEach(w=>w.rotation.x+=c.v*dt/(w.userData.rad||0.35));
  const G=m.glb;if(G){G.glow+=((c.brakeOn||S.mode==="walk"?1:0)-G.glow)*(1-Math.exp(-dt*(c.brakeOn?24:10)));const haz=S.mode==="walk"?(Math.sin(S.t*4)>0?1:0.15):G.glow;
    G.glows.forEach(s=>{const v=haz>0.03;s.visible=v;if(v)s.material.opacity=Math.min(1,haz);});
    if(G.real){m.tailMat.emissive.setRGB(0.52+1.8*haz,0.004+0.32*haz,0.003+0.09*haz);m.tlens.emissive.setRGB(0.36+1.5*haz,0.002+0.17*haz,0.002+0.045*haz);m.tailMat.emissiveIntensity=m.tlens.emissiveIntensity=1;}
    else{m.tailMat.emissiveIntensity=0.5+haz*1.9;}
    const om=Math.abs(c.v)/Math.max(0.1,m.S.radR),bo=Math.max(0,Math.min(G.bmax||0.4,(om-18)/34));G.blurs.forEach(b=>{const v=bo>0.02;b.visible=v;if(v)b.material.opacity=bo;});}
  if(m.bk)RWMO.pose(S,dt);}

/* ---------- camera ---------- */
/* the camera in a slide (job 1227-1931): it looks where the car GOES, not where the nose points. dk = how far that is from the nose. During the slide it follows the slide angle, which starts at 0,
   so nothing jumps; afterwards the rest fades out in about a third of a second. Without a slide it is exactly 0 and the camera is the one from before. */
function camSlide(S,dt){const s=S.car.sl;if(s){if(!S.dkS){S.dkS=1;S.dkE=(S.dk||0)+0.95*s.b;S.dkV=0;S.dkB=s.b;}S.dkB+=RWS.angWrap(s.b-S.dkB);}else if(S.dkS){S.dkS=0;S.dkE=RWS.angWrap(S.dk||0);S.dkV=0;}else if(!S.dkE)return S.dk=0;
  const w=6.5,e=S.dkE,q=(S.dkV+w*e)*dt,x=Math.exp(-w*dt);let n=(e+q)*x;S.dkV=(S.dkV-w*q)*x;const m=2.6*dt;if(Math.abs(n-e)>m){n=e+Math.sign(n-e)*m;S.dkV=0;}if(Math.abs(n)<1e-4)n=0;S.dkE=n;return S.dk=n+(s?-0.95*S.dkB:0);}
function camUpdate(S,dt){const cam=S.cam,c=S.car;if(S.camLock)return;if(S.mode==="walk"){const w=S.walk;S.cy=S.cy==null?w.yaw:S.cy;if(!S.camDrag&&w.v>0.3)S.cy+=RWS.angWrap(w.yaw-S.cy)*Math.min(1,dt*1.6);if(window.RWMO&&RWMO.cam(S,dt))return;
    const d=window.RWHD?RWHD.camD(S,4.6,dt):4.6,h=2.1,tx=w.x-Math.sin(S.cy)*d,tz=w.z-Math.cos(S.cy)*d,ty=w.y+h;const k=1-Math.exp(-dt*(S.blend>0?3:8));cam.position.x+=(tx-cam.position.x)*k;cam.position.y+=(ty-cam.position.y)*k;cam.position.z+=(tz-cam.position.z)*k;
    if(d<4.6||window.RWHD&&RWHD.camBad(S,cam.position)){if(d<4.6?Math.hypot(cam.position.x-w.x,cam.position.z-w.z)>d+0.05:1){cam.position.x=tx;cam.position.z=tz;}}else{const p=RWS.pushOut(S.W,cam.position.x,cam.position.z,0.4);cam.position.x+=p.px;cam.position.z+=p.pz;}cam.lookAt(w.x,w.y+1.25,w.z);cam.fov+=(58-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix();return;}
  const spec=RWS.RW_CARS[c.id],mph=Math.abs(c.v)*2.237,mode=S.camMode;const cfg=mode==="far"?{d:spec.cam.d*1.6,h:spec.cam.h*1.5,look:spec.cam.look}:mode==="hood"?{d:-0.4,h:(S.cm&&S.cm.S?1.25:1.3)+(c.id==="suv"?0.35:0),look:1.2}:spec.cam;
  S.rk=(S.rk||0)+((c.rev?1:0)-(S.rk||0))*Math.min(1,dt*3.2);const rk=S.rk,back=1-2*rk;const dk=camSlide(S,dt),ly=c.yaw+(mode==="hood"?0.6*dk:dk);S.cy=S.cy==null?c.yaw:S.cy;S.cy+=RWS.angWrap(c.yaw+dk-S.cy)*Math.min(1,dt*(mode==="hood"?30:4.2));
  const d=cfg.d*(1+0.3*rk);let tx=c.x-Math.sin(S.cy)*d,tz=c.z-Math.cos(S.cy)*d,ty=c.y+cfg.h*(1+0.55*rk);
  if(S.Q&&mode!=="hood"){const J=RWQV.cam(S,dt);if(J){const wd=cam.aspect>1?5:2.4;tx+=Math.cos(S.cy)*wd*J;tz-=Math.sin(S.cy)*wd*J;ty+=((cam.aspect>1?1.5:2.3)-ty)*J;}}
  if(mode==="hood"){cam.position.set(c.x+Math.sin(c.yaw)*0.4,c.y+cfg.h,c.z+Math.cos(c.yaw)*0.4);cam.lookAt(c.x+Math.sin(ly)*30,c.y+cfg.h-0.6,c.z+Math.cos(ly)*30);}
  else{const k=1-Math.exp(-dt*9),mx=S.camX==null?0:c.x-S.camX,mz=S.camX==null?0:c.z-S.camZ;if(Math.abs(mx)<6&&Math.abs(mz)<6){cam.position.x+=mx;cam.position.z+=mz;}cam.position.x+=(tx-cam.position.x)*k;cam.position.y+=(ty-cam.position.y)*k;cam.position.z+=(tz-cam.position.z)*k;
    const p=RWS.pushOut(S.W,cam.position.x,cam.position.z,0.6);cam.position.x+=p.px;cam.position.z+=p.pz;
    const la=dk?4-3.2*Math.min(1,Math.abs(dk)/0.45):4;/* sideways: look nearer to the car, so it stays in the middle of a narrow screen */cam.lookAt(c.x+Math.sin(ly)*la*back,c.y+cfg.look,c.z+Math.cos(ly)*la*back);}
  S.camX=c.x;S.camZ=c.z;if(cam.fov!==60){cam.fov+=(60-cam.fov)*Math.min(1,dt*3);if(Math.abs(cam.fov-60)<0.05)cam.fov=60;cam.updateProjectionMatrix();}}

/* ---------- light glow + top-speed edge blur (job 1223-0626, city only) ----------
   The racer (gpFzInit / gpFxInit) draws into a texture and filters the whole screen. Measured here, that way added about 75% GPU time per frame
   at iPad size, so the city gets a cheaper version: the scene is still drawn straight to the screen as before (same colours, anti-aliasing,
   24-bit depth, tone mapping once), and
   - glow = soft halos drawn IN the scene at the lit traffic lamps and round the sun (screen blend: bright things can't wash out; walls hide them);
   - blur = only the left and right edge strips below the skyline, laid over the picture from a copy of the last frames' strips (nothing is copied below 120 mph).
   Switches: ?glow=0 / ?sblur=0 in the address, RW.setLook({glow,blur}) while running; Low quality = both off; stepDown() drops them first. */
const FX={lamp:0.75,sun:1,from:120,full:250,len:0.1,mix:0.5,side:0.17};
function fxFlag(n){try{return new URLSearchParams(location.search).get(n)!=="0";}catch(e){return true;}}
function fxInit(S){S.fx={glow:!S.lo&&fxFlag("glow"),blur:!S.lo&&fxFlag("sblur"),k:0,w:0,h:0,o:null,ready:0,lost:false,drawn:false,halo:null,sun:null};}
function fxGlowBuild(S){const T=S.T,F=S.fx,n=S.sig.slots.length,add={transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor};
  // lamps: one instanced draw; a halo faces the camera, sits just in front of its lamp and only shows from the lamp's front
  const g=new T.InstancedBufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=n;
  const P=new Float32Array(n*3),N=new Float32Array(n*2),C=F.col=new T.InstancedBufferAttribute(new Float32Array(n*3),3);S.sig.slots.forEach((q,i)=>{P.set([q.x,q.y,q.z],i*3);N.set([Math.sin(q.ry),Math.cos(q.ry)],i*2);});
  g.setAttribute("aP",new T.InstancedBufferAttribute(P,3));g.setAttribute("aN",new T.InstancedBufferAttribute(N,2));g.setAttribute("aC",C);
  const m=new T.ShaderMaterial(Object.assign({},add,{uniforms:{uK:{value:FX.lamp}},
    vertexShader:"attribute vec3 aP;attribute vec2 aN;attribute vec3 aC;varying vec2 vQ;varying vec3 vC;void main(){vQ=position.xy;vec3 v=cameraPosition-aP;float d=length(v);v/=max(d,0.01);float f=smoothstep(0.1,0.4,dot(vec3(aN.x,0.0,aN.y),v))*(1.0-smoothstep(180.0,300.0,d));vC=aC*f;"+
      "vec4 mv=viewMatrix*vec4(aP+v*0.45,1.0);mv.xy+=position.xy*max(0.75,d*0.011);gl_Position=(f<=0.0||aC.r+aC.g<=0.0)?vec4(2.0,2.0,2.0,1.0):projectionMatrix*mv;}",
    fragmentShader:"uniform float uK;varying vec2 vQ;varying vec3 vC;void main(){float r=dot(vQ,vQ);float a=max(0.0,1.0-r);gl_FragColor=vec4(vC*(a*a*0.45+exp(-r*9.0)*0.55)*a*uK,1.0);}"}));
  m.userData.lin=1;F.halo=new T.Mesh(g,m);F.halo.frustumCulled=false;F.halo.renderOrder=6;S.scene.add(F.halo);
  const D=3400,sm=new T.ShaderMaterial(Object.assign({},add,{uniforms:{uK:{value:FX.sun}},vertexShader:"varying vec2 vQ;void main(){vQ=position.xy/"+(D*0.35).toFixed(1)+";vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);mv.xy+=position.xy;gl_Position=projectionMatrix*mv;}",
    fragmentShader:"uniform float uK;varying vec2 vQ;void main(){float r=dot(vQ,vQ)*0.09;gl_FragColor=vec4(vec3(1.0,0.90,0.70)*(exp(-r*900.0)*0.9+exp(-r*110.0)*0.42)*(1.0-smoothstep(0.03,0.088,r))*uK,1.0);}"}));
  sm.userData.lin=1;F.sun=new T.Mesh(new T.PlaneGeometry(D*0.7,D*0.7),sm);F.sun.renderOrder=5;F.sunD=D;S.scene.add(F.sun);F.keys="";}
function fxGlow(S){const F=S.fx;if(!F.glow||!S.sig){if(F.halo)F.halo.visible=F.sun.visible=false;return;}if(!F.halo)fxGlowBuild(S);F.halo.visible=F.sun.visible=true;
  F.sun.position.copy(S.sunDir).multiplyScalar(F.sunD).add(S.cam.position);
  if(S.sig.ver!==F.ver){F.ver=S.sig.ver;const A=F.col.array,c=new S.T.Color();S.sig.slots.forEach((q,i)=>{if(q.lit)c.set(SIG_LIT[q.c]).toArray(A,i*3);else A[i*3]=A[i*3+1]=A[i*3+2]=0;});F.col.needsUpdate=true;}}
function fxBuild(S){const T=S.T,F=S.fx,w=FX.side*2,t=0.27,q=(a,b)=>[a,-1,0,b,-1,0,b,t,0,a,t,0];   // t: the strips stop at 63% of the screen height
 
  // only two strips are ever drawn; their inner edge fades to nothing, so there is no visible border
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(q(-1,-1+w).concat(q(1-w,1)),3));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{tCol:{value:null},uK:{value:0},uAsp:{value:1},uS:{value:[0,1,2,3].map(()=>new T.Vector3(0,0,0))}},vertexShader:"varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,0.0,1.0);}",
    fragmentShader:"uniform sampler2D tCol;uniform float uK;uniform float uAsp;uniform vec3 uS[4];varying vec2 vUv;void main(){vec2 d=vUv-vec2(0.5,0.52);float e=min(vUv.x,1.0-vUv.x)/"+FX.side.toFixed(3)+";float m=smoothstep(1.0,0.25,e)*(1.0-smoothstep(0.50,0.63,vUv.y));"+   // road and verge only: the far skyline and sky stay clean
      "for(int i=0;i<4;i++)if(uS[i].z>0.0){vec2 q=vUv-uS[i].xy;q.x*=uAsp;m*=smoothstep(uS[i].z,uS[i].z*2.0,length(q));}"+
      "float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));float L="+FX.len.toFixed(3)+"*uK*m;vec3 c=vec3(0.0);for(int i=0;i<6;i++)c+=texture2D(tCol,vUv+d*L*((float(i)+j)/6.0-1.0)).rgb;gl_FragColor=vec4(c/6.0,m*min(1.0,uK*2.5)*"+FX.mix.toFixed(2)+");}"});
  // the smear reaches INWARD (where a passing post was a moment ago), so the old copy and the new one join into a streak, not a double image
  const quad=new T.Mesh(g,m);quad.frustumCulled=false;const sc=new T.Scene();sc.add(quad);F.o={m,quad,sc,cam:new T.OrthographicCamera(-1,1,1,-1,0,1),tex:null,v:new T.Vector3()};F.w=F.h=0;}
function fxSize(S,w,h){const T=S.T,F=S.fx,O=F.o;F.w=w;F.h=h;F.ready=0;if(O.tex)O.tex.dispose();
  const t=O.tex=new T.DataTexture(null,w,h,T.RGBFormat);t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;S.renderer.initTexture(t);   // RGB: the canvas has no alpha, and GL refuses to copy RGB into RGBA
  O.m.uniforms.tCol.value=t;O.m.uniforms.uAsp.value=w/h;}
function fxDispose(S){const F=S&&S.fx,O=F&&F.o;if(!O)return;F.o=null;F.drawn=false;F.ready=0;O.m.dispose();O.quad.geometry.dispose();if(O.tex)O.tex.dispose();}
/* how strong the edge blur is right now, 0..1: only while really driving forward above 120 mph with no map or sheet open */
function fxBlurWant(S){if(!S.fx.blur||S.rm||S.mode!=="drive"||S.paused||S.mapOn||S.sheet||S.car.rev)return 0;return Math.max(0,Math.min(1,(S.car.v*2.237-FX.from)/(FX.full-FX.from)));}
/* keep nearby traffic lights sharp: up to 4 soft holes in the blur, at the lamps' places on the screen */
function fxSignals(S){const O=S.fx.o,U=O.m.uniforms.uS.value,c=S.car,near=[];if(S.sig)for(const H of S.sig.heads)for(let b=1;b<H.slots.length;b+=3){const s=S.sig.slots[H.slots[b]],dx=s.x-c.x,dz=s.z-c.z,d=dx*dx+dz*dz;if(d<150*150&&dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw)>-4)near.push([d,s]);}
  near.sort((a,b)=>a[0]-b[0]);let n=0;for(const[,s]of near){if(n>3)break;const v=O.v.set(s.x,s.y,s.z).applyMatrix4(S.cam.matrixWorldInverse),z=-v.z;if(z<1)continue;v.applyMatrix4(S.cam.projectionMatrix);if(Math.abs(v.x)>1.1||Math.abs(v.y)>1.1||Math.abs(v.x)<1-FX.side*2.5)continue;
    U[n++].set((v.x+1)/2,(v.y+1)/2,1.3/(z*Math.tan(S.cam.fov*Math.PI/360)*2));}
  while(n<4)U[n++].z=0;}
function fxBlur(S,dt){const F=S.fx,r=S.renderer,want=fxBlurWant(S);F.k=want===0?0:Math.min(want,F.k+(want-F.k)*Math.min(1,dt*4)+1e-4);F.drawn=false;
  if(F.lost||!F.k){F.ready=0;return;}
  const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;if(!F.o)fxBuild(S);if(w!==F.w||h!==F.h)fxSize(S,w,h);const O=F.o,U=O.m.uniforms;
  if(F.ready>1){U.uK.value=F.k;fxSignals(S);const ac=r.autoClear;r.autoClear=false;r.render(O.sc,O.cam);r.autoClear=ac;F.drawn=true;}
  const sw=Math.min(w,Math.ceil(w*(FX.side+0.012))),sh=Math.ceil(h*0.65);r.state.activeTexture(gl.TEXTURE0);r.state.bindTexture(gl.TEXTURE_2D,r.properties.get(O.tex).__webglTexture);
  const x=(F.side=!F.side)?0:w-sw;gl.copyTexSubImage2D(gl.TEXTURE_2D,0,x,0,x,0,sw,sh);r.state.unbindTexture();F.ready++;}   // one side per frame, taking turns: half the copying
RW.setLook=function(o){if(!S)return null;const F=S.fx;if(o){if("glow"in o)F.glow=!!o.glow&&!S.lo;if("blur"in o)F.blur=!!o.blur&&!S.lo;if(!F.blur){F.k=0;fxDispose(S);}}return{glow:F.glow,blur:F.blur,k:F.k,drawn:F.drawn,halos:!!(F.halo&&F.halo.visible),low:S.lo,dropped:!!F.dropped};};
RW.FX=FX;

/* ---------- start / stop ---------- */
RW.start=function(opts){if(RW.live)RW.stop();opts=opts||{};const T=THREE,pr=readRw(),lo=low();
  S={T,lo,t:0,frame:0,mode:"drive",camMode:"chase",errors:[],dist:{},inp:{steer:0,gas:0,brake:0},hook:null,keys:new Set(),pedHits:0,walkerHits:0,fpsN:0,fpsT:0,fps:0,step:0,hist:[],blend:0,shake:0,rm:matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches,
    listeners:[],ctl:readCtl()};RW.S=S;
  const AQ=window.RWQV&&RWQV.want();S.M=RW_MAP;const MO=window.RWMO||null,lots=MO&&MO.pre();S.W=RWS.world(RW_MAP,AQ||lots?{wash:AQ?1:0,lots}:undefined);if(window.RWL)RWL.init(S);if(AQ)RWQV.init(S);if(MO)MO.init(S);
  RWUI.css();app.innerHTML=RWUI.html(S);{const q=document.getElementById("rw");q.addEventListener("scroll",()=>{q.scrollTop=q.scrollLeft=0;});}/* the game layer never scrolls */document.body.classList.add("learningworld");
  S.cv=document.getElementById("rwC");
  const r=new T.WebGLRenderer({canvas:S.cv,antialias:!lo,powerPreference:"high-performance"});S.renderer=r;S.pr=Math.min(window.devicePixelRatio||1,lo?1.25:2);r.setPixelRatio(S.pr);r.setSize(innerWidth,innerHeight,false);
  if(window.RWR&&RWR.A&&RWR.want()&&!lo&&S.pr>1.75){S.pr=1.75;r.setPixelRatio(1.75);r.setSize(innerWidth,innerHeight,false);}
  r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02;if(!lo){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;}
  fxInit(S);
  const X=S.X=window.RWR&&RWR.A&&RWR.want()?RWR:null;S.det=1;
  const sc=new T.Scene();S.scene=sc;if(!X)sc.fog=new T.Fog(lin(LOOK.fog),lo?380:520,lo?1900:2700);else{X.uniforms(S);r.toneMappingExposure=X.LOOK.exp;S.gl2=1;}
  const cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,0.3,4200);S.cam=cam;
  S.sky=X?X.sky(S):buildSky(T,sc);S.env=X?X.env(S,r):buildEnv(T,r);
  const hemi=new T.HemisphereLight(lin("#cfe0f5"),lin("#8a7a62"),0.62);if(!X){sc.add(hemi);S.hemi=hemi;}
  const sun=new T.DirectionalLight(X?new T.Color().fromArray(X.LOOK.sun):lin(LOOK.sun),X?X.LOOK.sunI:2.3);const sd=new T.Vector3().fromArray(X?X.A.lots.sun:LOOK.sunDir).normalize();S.sunDir=sd;sun.position.copy(sd).multiplyScalar(300);sc.add(sun);sc.add(sun.target);S.sun=sun;
  if(!lo){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc2=sun.shadow.camera;sc2.left=-90;sc2.right=90;sc2.top=90;sc2.bottom=-90;sc2.near=10;sc2.far=900;sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.04;if(X){sc2.left=sc2.bottom=-62;sc2.right=sc2.top=62;sc2.near=150;sc2.far=420;sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.03;}}
  S.mt=mats(lo);S.shared=Object.assign(gpCarShared(T),{realRace:gpReal(),night:false});
  buildCity(S);buildFurniture(S);buildSignals(S);buildRingPosts(S);if(window.RWL)RWL.build(S);
  // traffic, pedestrians, walker
  S.TR=RWS.trafficInit(S.W,{seed:(Date.now()&0xffff)|1,n:lo?16:36});S.PD=window.RWF?RWF.init(S.W,{seed:(Date.now()&0xfff)|3,n:lo?9:22}):RWS.pedInit(S.W,{seed:(Date.now()&0xfff)|3,n:lo?6:14});
  buildPeds(S);buildWalker(S);
  if(X){S.TD=buildTrafficDraw(S);if(S.Q)RWQV.build(S);}else gpMeshopt().then(()=>gpLoadTraffic()).then(src=>{if(!S||!RW.live)return;S.TD=buildTrafficDraw(S,src);}).catch(()=>{});
  // the car
  const id=RWS.rwCarId(pr.car);let x=RW_MAP.spawn.x,z=RW_MAP.spawn.z,yaw=RW_MAP.spawn.yaw;
  if(typeof pr.x==="number"&&typeof pr.z==="number"&&isFinite(pr.x)&&isFinite(pr.z)&&S.W.yard&&S.W.yard(pr.x,pr.z)==="road"){x=pr.x;z=pr.z;yaw=+pr.yaw||0;}/* left at home: still there */
  else if(typeof pr.x==="number"&&typeof pr.z==="number"&&isFinite(pr.x)&&isFinite(pr.z)){const lp=RWS.nearestLanePoint(S.W,pr.x,pr.z);if(lp&&lp.d<40){x=lp.x;z=lp.z;yaw=lp.yaw;}}
  if(S.Q&&!X)RWQV.build(S);
  S.car=RWS.newCar(id,x,z,yaw);S.cy=yaw;cam.position.set(x-Math.sin(yaw)*9,4,z-Math.cos(yaw)*9);
  S.carLoading=true;loadModel(id).then(src=>{if(!S||!RW.live)return;S.carLoading=false;if(!src){S.errors.push("car model missing");return;}setCarModel(S,buildCarModel(S,id,src));}).catch(e=>{S.errors.push(String(e));});
  // input + resize + visibility
  const on=(t,ev,f,o)=>{t.addEventListener(ev,f,o);S.listeners.push([t,ev,f,o]);};S.on=on;
  on(window,"resize",()=>{if(!S)return;r.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();});
  const block=e=>{if(e.cancelable&&!(e.target&&e.target.closest&&e.target.closest(".rw-sheet-scroll")))e.preventDefault();};on(document,"touchmove",block,{passive:false});on(document,"gesturestart",block,{passive:false});
  on(S.cv,"webglcontextlost",()=>{if(S)S.fx.lost=true;});on(S.cv,"webglcontextrestored",()=>{if(!S)return;S.fx.o=null;S.fx.ready=0;S.fx.lost=false;});   // the blur texture is rebuilt on the next frame
  on(window,"keydown",e=>{if(!S)return;const k=e.key.toLowerCase();if(RWUI.onKey(S,k,e))return;S.keys.add(k);if(S.sheet||S.mapOn)return;if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();});
  on(window,"keyup",e=>{if(!S)return;if(e.key===" "&&S.keys.has(" "))e.preventDefault();/* a button that still has the focus must not click */S.keys.delete(e.key.toLowerCase());});
  on(window,"blur",()=>{if(S){S.keys.clear();if(S.release)S.release();}});on(window,"pagehide",()=>{if(S&&S.release)S.release();if(S&&VER.resume)savePlace(S);});
  on(document,"visibilitychange",()=>{if(!S)return;if(document.hidden){if(VER.resume)savePlace(S);if(window.RWMO)RWMO.keep(S);GPA.stopEngine();S.keys.clear();if(S.release)S.release();}else if(S.mode==="drive"){GPA.startEngine();}S.last=null;});
  RWUI.bind(S);
  if(typeof P!=="undefined"&&P&&typeof P.gpMute==="boolean")GPA.muted=P.gpMute;GPA.setMute(GPA.muted);GPA.startEngine();
  if(X&&window.RWP&&S.PD.folk)setTimeout(()=>RWP.load(),400);
  RW.live=true;S.t0=performance.now();S.raf=requestAnimationFrame(frame);
  hookApi();return true;};
function savePlace(s){try{if(s.car&&s.mode!=="walk")saveRw({car:s.car.id,x:+s.car.x.toFixed(1),z:+s.car.z.toFixed(1),yaw:+s.car.yaw.toFixed(3)});else if(s.car)saveRw({car:s.car.id,x:+s.car.x.toFixed(1),z:+s.car.z.toFixed(1),yaw:+s.car.yaw.toFixed(3)});}catch(e){}}
RW.savePlace=()=>{if(S)savePlace(S);};
RW.stop=function(){if(!S)return;const s=S;cancelAnimationFrame(s.raf);RW.live=false;
  savePlace(s);try{if(window.RWMO)RWMO.stop(s);}catch(e){}
  s.listeners.forEach(([t,ev,f,o])=>{try{t.removeEventListener(ev,f,o);}catch(e){}});s.listeners=[];
  try{GPA.stopEngine();}catch(e){}
  try{RWUI.unbind&&RWUI.unbind(s);}catch(e){}
  try{if(s.Q)RWQV.stop(s);}catch(e){}
  try{if(window.RWL)RWL.stop(s);}catch(e){}
  try{if(window.RWP)RWP.stop(s);}catch(e){}
  try{Object.values(s.dist).forEach(d=>{if(d.group){disposeObj(d.group);}});disposeObj(s.scene);}catch(e){}
  try{fxDispose(s);}catch(e){}
  try{if(s.env)s.env.dispose();if(s.impRT)s.impRT.dispose();}catch(e){}
  try{s.renderer.dispose();s.renderer.forceContextLoss();}catch(e){}
  document.body.classList.remove("rw-on");S=null;RW.S=null;};

/* ---------- controls (jobs 1224-0840, 1224-0949, 1227-0049): wheel or arrows, how quick it feels, the speed mode (street, sport, track) and one driving help number h, 0..100.
   Kept in the player's own save. The older keys (dh 2 Full / 1 Some / 0 Off, speed "real"/"fast") are still written beside the new ones (hlp, spm; "hs" is the character, rw_hero.js), so an older copy of the game reads them, and a
   choice made there afterwards wins over ours. "str" is a new name on purpose: everybody starts with the big arrows once ---------- */
const MODES=["street","sport","track"],lvlOf=h=>h>=75?2:h>0?1:0;
/* the old three, carried over. "Off" still had brake help and lane help on unless he had switched them off, so he keeps a little of each */
const oldH=(dh,p)=>dh===2?100:dh===1?50:p.aid!==0?25:p.lane!==0?10:0;
function readCtl(){const p=readRw(),f=p.feel,D=VER.def,dh=p.dh===0||p.dh===1||p.dh===2?p.dh:null;
  const h=typeof p.hlp==="number"&&(dh==null||lvlOf(p.hlp)===dh)?Math.max(0,Math.min(100,p.hlp)):dh==null?D.dh===2?100:D.dh===1?50:0:oldH(dh,p);
  const fast=p.speed?p.speed==="fast":!D.real,mode=MODES.includes(p.spm)&&(p.spm==="track")===fast?p.spm:fast?"track":"street";
  return syncCtl({h,mode,wheel:p.str?p.str==="wheel":D.wheel,feel:f===1||f===2?f:0});}
function syncCtl(c){c.dh=lvlOf(c.h);c.real=c.mode!=="track";return c;}
RW.setCtl=function(o){if(!S)return;const c=S.ctl;o=Object.assign({},o);
  if(o.dh!=null&&o.h==null)o.h=[0,50,100][o.dh];if(o.real!=null&&o.mode==null)o.mode=o.real?"street":"track";delete o.dh;delete o.real;
  Object.assign(c,o);c.h=Math.max(0,Math.min(100,Math.round(+c.h||0)));if(!MODES.includes(c.mode))c.mode="street";syncCtl(c);
  saveRw({dh:c.dh,hlp:c.h,str:c.wheel?"wheel":"arrows",feel:c.feel,speed:c.real?"real":"fast",spm:c.mode});if(S.Q)S.Q.real=c.real;RWUI.ctlChanged(S);};
/* what the help number means to the car: up to 74 a pull towards the lane that grows with the number (50 = the old Some), from 75 the car follows the lane and slows for corners and lights (100 = the old Full).
   Brake help from 25. The same number says how firmly the car straightens itself after a flick */
function helpInp(S,i,dg){const h=S.ctl.h,dh=lvlOf(h);i.dh=dh;i.dhk=h/100;i.hw=dh===2?0.6+0.4*(h-75)/25:h/50;i.dig=dh&&dg?1:0;i.help=0;i.str=h/100;i.aid=h>=25?S.TR:null;i.dest=dh===2?RW.dest(S):null;}
/* gamepad: left stick or d-pad steers, right trigger or A = DRIVE, left trigger or B = REVERSE (it brakes first, like the button) */
function readPad(S){if(!navigator.getGamepads||(!S.pad&&S.frame%60))return null;let g=null;try{g=[...navigator.getGamepads()].find(q=>q&&q.connected&&q.axes.length>1);}catch(e){}S.pad=!!g;if(!g)return null;
  const b=i=>g.buttons[i]?g.buttons[i].value||(g.buttons[i].pressed?1:0):0,ax=g.axes[0]||0,q=Math.abs(ax),dz=0.12;let st=q<=dz?0:Math.sign(ax)*Math.min(1,(q-dz)/(0.96-dz));if(b(14))st=-1;if(b(15))st=1;
  return{steer:st,gas:Math.max(b(7)>0.05?b(7):0,b(0)),rev:Math.max(b(6)>0.3?1:0,b(1)),drift:b(5)>0.5||b(2)>0.5,walk:[ax,g.axes[1]||0]};}
/* where the driving help is going: the job, the story, or a place picked on the map */
RW.dest=function(S){if(S.Q&&window.RWQV){const w=S.qv&&S.qv.way;return w?w.dest||null:null;}return S.nav||null;};
RW.driveTo=function(p){if(!S)return;S.navN=(S.navN||0)+1;S.nav=p?{x:p.x,z:p.z,yaw:p.yaw,name:p.name,hwy:p.hwy?1:0,key:"nav"+S.navN,stop:1,id:p.id,foot:p.foot||null,street:p.street||null}:null;if(S.qv){S.qv.follow=null;S.qv.way=null;S.qv.rk="";}};
/* ---------- DRIFT (job 1227-1931): Space, the button beside Drive, or a shoulder button. Cars only ----------
   One thumb does Drive and Drift: it leaves Drive to press Drift, so the gas stays on while Drift is held (only when Drive was held less than half a second before, and never below 15 mph:
   it can't start a car), and for 0.6 s after it the car does not brake by itself, so the thumb has time to get back to Drive. */
const DRT={near:0.5,back:0.6};
function driftInp(S,i,want){const L=S.drL||(S.drL={on:0,gas:0,out:-9,at:-9}),c=S.car,free=i.gas<=0.05&&!i.rev&&!i.brake,v=c.v>=RWS.SL.v0;if(i.gas>0.05)L.at=S.t;if(i.rev||i.brake)L.gas=0;
  if(want&&!RWS.RW_CARS[c.id].bike){i.drift=1;if(!L.on)L.gas=S.t-L.at<=DRT.near?1:0;L.on=1;if(i.gas>0.05)L.gas=1;if(L.gas&&free&&v)i.gas=1;}
  else{if(L.on){L.on=0;L.out=L.gas?S.t+DRT.back:-9;}if(S.t<L.out&&free&&v)i.gas=0.35;}}
RW.dropSlide=function(){if(!S)return;S.drL=null;if(S.touch)S.touch.drift=false;if(S.car&&S.car.sl)RWS.slideEnd(S.car,"off");};
/* ---------- per frame ---------- */
function readInput(S){const k=S.keys,i={steer:0,gas:0,brake:0,rev:0};if(k.has("arrowleft")||k.has("a"))i.steer-=1;if(k.has("arrowright")||k.has("d"))i.steer+=1;if(k.has("arrowup")||k.has("w"))i.gas=1;if(k.has("arrowdown")||k.has("s"))i.rev=1;let dr=0;if(k.has(" ")){if(RW.on("drift")&&!RWS.RW_CARS[S.car.id].bike)dr=1;else i.brake=1;}if(i.gas&&i.rev){const L=[...k].filter(q=>["arrowup","w","arrowdown","s"].includes(q)).pop();if(L==="arrowup"||L==="w")i.rev=0;else i.gas=0;}   // both held: the newest key counts
  const pd=readPad(S);if(pd){if(pd.steer)i.steer=pd.steer;if(pd.gas)i.gas=pd.gas;if(pd.rev>0.5&&!pd.gas){i.rev=1;i.gas=0;}if(pd.drift&&RW.on("drift"))dr=1;}
  S.keySteer=i.steer;const t=S.touch||{},dg=!(pd&&pd.steer)&&(!t.steer||!S.ctl.wheel);if(t.steer)i.steer=t.steer;if(t.gas){i.gas=1;i.rev=0;}if(t.rev){i.rev=1;i.gas=0;}if(t.brake)i.brake=1;if(t.drift)dr=1;
  // steering on keys/touch: -1..1 is "left..right" on screen; the sim's +steer turns toward +yaw (left when looking down +z) so flip
  i.easy=1;i.steer=-i.steer;i.feel=S.ctl.feel;helpInp(S,i,dg);i.hold=1;i.real=1;i.mode=S.ctl.mode;i.tr=S.TR;i.pick=S.pickT>S.t?S.pickV:null;if(dr||S.drL)driftInp(S,i,dr);else if(i.gas>0.05)S.drL={on:0,gas:0,out:-9,at:S.t};if(S.hook&&S.hook.easy!=null)i.hold=i.real=i.aid=i.feel=i.help=i.dh=i.dig=i.tr=i.pick=i.dest=i.str=i.hw=i.mode=null;/* a test driver that brings its own steering */if(S.hook)for(const k in S.hook)if(S.hook[k]!=null)i[k]=S.hook[k];return i;}
function frame(now){if(!S)return;S.raf=requestAnimationFrame(frame);if(!S.cv.isConnected){RW.stop();return;}
  const dt=Math.min(0.05,Math.max(0.001,(now-(S.last||now-16))/1000));S.last=now;S.frame++;
  const t0=performance.now();try{tick(S,S.paused?0:dt,now);S.tickMs=(S.tickMs||0)*0.9+(performance.now()-t0)*0.1;}catch(e){if(S.errors.length<20)S.errors.push(String(e&&e.stack||e).slice(0,300));console.error(e);}}
function tick(S,dt,now){const dt0=dt;if(S.area&&window.RWHR&&RWHR.cityFrame(S,dt))return;if(S.Q)dt=RWQV.slow(S,dt);S.t+=dt;const W=S.W;
  if(dt>0)simStep(S,dt);
  // visuals
  const fx=S.mode==="walk"?S.walk.x:S.car.x,fz=S.mode==="walk"?S.walk.z:S.car.z;
  if(S.frame%10===0||!S.furnAt)refreshFurniture(S,fx,fz);districtTick(S,fx,fz,dt);
  for(const id in S.dist){const d=S.dist[id];const def=RW.defs[id];if(d.group&&d.group.visible&&def&&def.tick)def.tick(d.group,S,dt);}
  easeLift(S,dt||0.016);poseCar(S,dt);if(S.wm){S.wm.g.visible=S.mode==="walk";if(S.mode==="walk")poseWalker(S,dt);if(S.X)S.X.poseWalker(S);}
  placeTraffic(S,dt);placePeds(S);placeSignals(S);
  // sun shadow follows the player
  if(S.sun.castShadow){const sx=Math.round(fx/4)*4,sz=Math.round(fz/4)*4;S.sun.position.set(sx+S.sunDir.x*300,S.sunDir.y*300,sz+S.sunDir.z*300);S.sun.target.position.set(sx,0,sz);S.sun.target.updateMatrixWorld();}
  if(S.life&&window.RWL)RWL.frame(S,dt);if(S.Q)RWQV.frame(S,dt);if(window.RWMO)RWMO.frame(S,dt);
  if(S.X){S.RT.value=S.t;}else if(S.water&&S.mt.water)S.mt.water.color.setRGB(0.058+0.01*Math.sin(S.t*0.7),0.16,0.27);
  if(window.RWP)RWP.frame(S,dt);
  camUpdate(S,dt||0.016);S.sky.position.copy(S.cam.position);
  fxGlow(S);S.renderer.render(S.scene,S.cam);const inf=S.renderer.info.render;S.calls=inf.calls;S.tris=inf.triangles;fxBlur(S,dt);
  // fps + auto step-down (like gpFrame): < 45 fps for 4 s -> glow + edge blur off, then pixel ratio down, then shadows off, then smaller pools
  S.fpsN++;S.fpsT+=dt0;if(S.fpsT>=1){S.fps=S.fpsN/S.fpsT;S.hist.push(S.fps);if(S.hist.length>30)S.hist.shift();S.fpsN=0;S.fpsT=0;
    if(S.fps<45&&S.t>6){S.slow=(S.slow||0)+1;if(S.slow>=4){S.slow=0;stepDown(S);}}else S.slow=0;}
  RWUI.frame(S,dt);}
function stepDown(S){if(S.Q)RWQV.lowQ(S);if(S.fx.glow||S.fx.blur){S.fx.glow=S.fx.blur=false;S.fx.dropped=true;S.fx.k=0;fxDispose(S);S.stepped=(S.stepped||[]).concat("glow + blur off");return;}
  if(S.X&&S.X.stepDown(S)){S.stepped=(S.stepped||[]).concat("city detail low");return;}
  if(S.pr>1){S.pr=Math.max(1,S.pr-0.25);S.renderer.setPixelRatio(S.pr);S.renderer.setSize(innerWidth,innerHeight,false);S.stepped=(S.stepped||[]).concat("pr "+S.pr);return;}
  if(S.renderer.shadowMap.enabled){S.renderer.shadowMap.enabled=false;S.sun.castShadow=false;S.scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);});S.stepped=(S.stepped||[]).concat("shadows off");return;}
  if(S.TR.n>16){S.TR.n=16;S.PD.n=8;S.stepped=(S.stepped||[]).concat("pools low");}}
function simStep(S,dt){const W=S.W;
  if(S.mode==="drive"){const inp=S.blend>0?{steer:0,gas:0,brake:1,rev:0,hold:1,real:1,mode:S.ctl.mode}:readInput(S);if(S.Q){S.Q.real=S.ctl.real;RWQV.input(S,inp);if(inp.hold&&S.qv&&(S.qv.hold||S.Q.state==="active"&&S.Q.count>0)){inp.brake=1;inp.rev=0;}}
    S.lastInp=inp;navStep(S);
    const ev=RWS.carStep(W,S.car,inp,dt);const ev2=RWS.carVsTraffic(W,S.car,S.TR,dt);const e=Math.max(ev,ev2);
    if(e>3&&!S.life){if(S.t-(S.lastBump||-9)>0.3){S.lastBump=S.t;try{GPA.play(ev2>ev?"bonk":"bump");}catch(x){}}}
    const mph=Math.abs(S.car.v)*2.237;try{GPA.engine(S.car.rf*0.85+Math.min(1,mph/Math.max(80,(S.car.vc||0)*2.237))*0.15,Math.max(inp.gas||0,(inp.rev||0)*0.6)*(S.car.aidNow?0.3:1),S.car.latA>9?Math.min(1,(S.car.latA-9)/4):0,mph<2&&!inp.gas&&!inp.rev);}catch(x){}
    if(S.car.stuck&&!S.stuckShown){S.stuckShown=true;RWUI.stuck(S,true);}if(!S.car.stuck&&S.stuckShown&&Math.abs(S.car.v)>2){S.stuckShown=false;RWUI.stuck(S,false);}if(S.stuckShown&&!S.car.stuck&&!S.car.pin&&Math.abs(S.car.v)>1){S.stuckShown=false;RWUI.stuck(S,false);}}
  else if(S.fall)RWMO.fallStep(S,dt);
  else{navStep(S);const m=RWUI.walkInput(S);const prevYaw=S.walk.yaw;RWS.walkerStep(W,S.walk,m,dt,{cars:[{x:S.car.x,z:S.car.z,yaw:S.car.yaw,len:RWS.RW_CARS[S.car.id].len,w:RWS.RW_CARS[S.car.id].w}].concat(S.TR.cars)});S.walk.turn=RWS.angWrap(S.walk.yaw-prevYaw)/Math.max(dt,1e-3)*0.1;}
  if(S.blend>0)S.blend-=dt;
  const px=S.mode==="walk"?S.walk.x:S.car.x,pz=S.mode==="walk"?S.walk.z:S.car.z;
  RWS.trafficStep(S.TR,W,dt,{player:S.mode==="drive"?S.car:{x:S.car.x,z:S.car.z,yaw:S.car.yaw,v:0},walker:S.mode==="walk"?S.walk:null});
  if(S.PD.folk)RWF.step(S.PD,W,dt,{car:S.mode==="drive"?S.car:null,parked:S.mode==="walk"?S.car:null,cx:px,cz:pz,cars:S.TR.cars,walker:S.mode==="walk"?S.walk:null,view:{x:S.cam.position.x,z:S.cam.position.z,yaw:S.cy||0}});else RWS.pedStep(S.PD,W,dt,{car:S.mode==="drive"?S.car:null,cx:px,cz:pz});S.pedHits=S.PD.hits;S.walkerHits=S.TR.walkerHits;if(S.life&&window.RWL)RWL.step(S,dt);if(S.Q)RWQV.step(S,dt);
  // district name chip
  const D=S.W.home&&S.W.home.lot(px,pz)?{id:"home",name:RWMO.T.words.home||"Home"}:RWS.districtAt(S.M,px,pz);if(D.id!==S.district){S.district=D.id;RWUI.districtChip(S,D.name);}}

/* ---------- actions used by the UI ---------- */
RW.getOut=function(){if(!S||S.mode!=="drive"||Math.abs(S.car.v)*2.237>3)return false;RW.dropSlide();const c=S.car,spec=RWS.RW_CARS[c.id];S.car.v=0;S.car.guide=null;S.car.thin=false;
  const side=[Math.cos(c.yaw),-Math.sin(c.yaw)];   // the car's left; try the kerb side (right, away from traffic) first, then the left
  let best=null;for(const sg of [-1,1]){const x=c.x+side[0]*sg*(spec.w/2+1.6),z=c.z+side[1]*sg*(spec.w/2+1.6);if(!RWS.blockedAt(S.W,x,z,0.35)&&RWS.surfaceAt(S.W,x,z)!=="water"){best=[x,z];break;}}
  if(!best)best=[c.x-Math.sin(c.yaw)*(spec.len/2+0.8),c.z-Math.cos(c.yaw)*(spec.len/2+0.8)];
  S.walk=RWS.newWalker(best[0],best[1],c.yaw);S.mode="walk";S.blend=0.4;S.cy=c.yaw;GPA.stopEngine();RWUI.modeChanged(S);return true;};
RW.getIn=function(){if(!S||S.mode!=="walk")return false;const d=Math.hypot(S.walk.x-S.car.x,S.walk.z-S.car.z);if(d>4.5||S.fall)return false;S.mode="drive";if(window.RWMO)RWMO.getIn(S);S.blend=0.4;S.cy=S.car.yaw;S.car.rev=false;GPA.startEngine();RWUI.modeChanged(S);return true;};
RW.bringCar=function(){if(!S||S.mode!=="walk")return false;const lp=RWS.nearestLanePoint(S.W,S.walk.x,S.walk.z,{noHwy:true});if(!lp)return false;RWS.trafficClear(S.TR,S.W,lp.x,lp.z,40);
  // park it at the kerb side of the lane, beside the walker
  S.car.x=lp.x;S.car.z=lp.z;S.car.yaw=lp.yaw;S.car.v=0;S.car.y=RWS.heightAt(S.W,lp.x,lp.z);S.car.pin=null;S.car.guide=null;S.car.thin=false;S.car.sl=null;return true;};
RW.teleport=function(where){if(!S)return false;let p=where;if(typeof where==="string"){p=S.M.pois.find(q=>q.id===where);if(!p)return false;p=[p.x,p.z,p.yaw];}
  const lp=RWS.nearestLanePoint(S.W,p[0],p[1],p[2]!=null?{yaw:p[2]}:{});const ok=lp&&lp.d<12;const x=ok?lp.x:p[0],z=ok?lp.z:p[1],yaw=ok?lp.yaw:(p[2]||0);
  if(S.mode==="walk"){S.mode="drive";if(window.RWMO)RWMO.getIn(S);GPA.startEngine();RWUI.modeChanged(S);}
  Object.assign(S.car,{x,z,yaw,v:0,yawRate:0,steer:0,rev:false,stuck:false,stuckT:0,pin:null,stuckX:null,ck:null,vc:null,aidA:null,guide:null,thin:false,sl:null});S.cy=yaw;S.cam.position.set(x-Math.sin(yaw)*9,S.car.y+4,z-Math.cos(yaw)*9);
  RWS.trafficClear(S.TR,S.W,x,z,80);S.furnAt=null;S.last=null;return true;};
RW.backOnRoad=function(){if(!S)return;const c=S.car,lp=RWS.nearestLanePoint(S.W,c.x,c.z,{noHwy:false});if(!lp)return;Object.assign(c,{x:lp.x,z:lp.z,yaw:lp.yaw,v:0,stuck:false,stuckT:0,rev:false,pin:null,stuckX:null,ck:null,vc:null,aidA:null,guide:null,thin:false,sl:null});RWS.trafficClear(S.TR,S.W,lp.x,lp.z,25);S.cy=lp.yaw;};
RW.switchCar=function(id){if(!S||!RWS.RW_CARS[id])return Promise.resolve(false);if(id===S.car.id)return Promise.resolve(true);RW.dropSlide();S.switching=id;
  return loadModel(id).then(src=>{if(!S)return false;S.switching=null;if(!src)return false;const m=buildCarModel(S,id,src);const top=RWS.RW_CARS[id].top/2.237;if(S.dmgBy){S.dmgBy[S.car.id]=S.car.dmg;S.car.dmg=S.dmgBy[id]||RWS.newDamage();}S.car.pin=null;S.car.id=id;S.car.v=Math.min(S.car.v,top);setCarModel(S,m);saveRw({car:id});return true;},()=>{if(S)S.switching=null;return false;});};
/* the colour a car came with (the adventure can put another one on top, in the city only) */
RW.ownPaint=id=>id==="suv"?RW_SUV.paint:gpGlbPaintFor(carDef(id),false);
RW.repaint=function(){if(!S)return Promise.resolve(false);const id=S.car.id;return loadModel(id).then(src=>{if(!S||!src||S.car.id!==id)return false;setCarModel(S,buildCarModel(S,id,src));return true;});};
RW.save=saveRw;
RW.setCam=function(m){if(S)S.camMode=m;};
/* the picked place is reached */
function navStep(S){const n=S.nav;if(!n)return;const M=window.RWMO,d=S.mode==="drive"?Math.hypot(n.x-S.car.x,n.z-S.car.z):1e9;if(d<14&&Math.abs(S.car.v)<1.2||M&&M.arrived(S)){const t=n.name;S.arrivedAt=n.id||t;RW.driveTo(null);RWUI.note(S,(S.mo&&S.mo.gps?M.T.here:RW_TEXT.here).replace("#",t),true);}}
/* free and always available: no coins, no waiting */
RW.fixCar=function(){return!!(S&&S.life&&window.RWL&&RWL.fix(S));};
RW.setWeather=function(w){if(S&&S.life)S.life.wx=w;};

/* ---------- test hook (harness only reads/drives through this) ---------- */
function hookApi(){window.__rw={get live(){return RW.live;},get fps(){return S?S.fps:0;},get calls(){return S?S.calls:0;},get tris(){return S?S.tris:0;},get mode(){return S?S.mode:null;},get car(){return S?S.car.id:null;},
  get mph(){return S?Math.abs(S.car.v)*2.237:0;},get pos(){return S?(S.mode==="walk"?[S.walk.x,S.walk.z,S.walk.yaw]:[S.car.x,S.car.z,S.car.yaw]):null;},get carPos(){return S?[S.car.x,S.car.z,S.car.yaw]:null;},get district(){return S?S.district:null;},
  get traffic(){return S?S.TR.cars.length:0;},get peds(){return S?S.PD.list.length:0;},get folk(){return window.RWP?RWP.info(S):null;},get cells(){return S?{pending:S.pending||0,built:S.cellsBuilt||0,states:Object.fromEntries(Object.entries(S.dist).map(([k,v])=>[k,v.state]))}:null;},
  get errors(){return S?S.errors.slice():[];},get pedHits(){return S?S.PD.hits:0;},get pedPushes(){return S?S.PD.pushes:0;},get walkerHits(){return S?S.TR.walkerHits:0;},get stepped(){return S?(S.stepped||[]):[];},get pr(){return S?S.pr:0;},
  get model(){if(!S||!S.cm)return null;const b=new THREE.Box3().setFromObject(S.cm.body||S.cm.g);const v=new THREE.Vector3();b.getSize(v);return{id:S.cm.id,len:+v.z.toFixed(2),w:+v.x.toFixed(2),h:+v.y.toFixed(2)};},
  get signalAhead(){return S&&S.sigAhead||null;},get ringPosts(){return S?S.ringPosts:0;},get surface(){return S?RWS.surfaceAt(S.W,S.car.x,S.car.z):null;},get signals(){if(!S||!S.sig)return null;return{heads:S.sig.heads.length,lamps:S.sig.slots.length,low:S.lo,nodes:S.W.signals.map(N=>Object.assign({i:N.i,x:N.x,z:N.z},RWS.sigPhase(S.W,N)))};},
  sigSlots(node,ns){if(!S||!S.sig)return[];const out=[];S.sig.heads.forEach(H=>{if(H.node===node&&H.ns===ns)H.slots.forEach(i=>{const s=S.sig.slots[i];out.push({c:s.c,x:s.x,y:s.y,z:s.z});});});return out;},
  project(x,y,z){if(!S)return null;const v=new THREE.Vector3(x,y,z),cs=v.clone().applyMatrix4(S.cam.matrixWorldInverse);v.project(S.cam);const r=S.cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height,cs.z<0];},get engine(){return!!(window.GPA&&GPA.eng);},get tickMs(){return S?S.tickMs:0;},get low(){return S?S.lo:null;},get city(){return S?(S.X?"real":"old"):null;},get look(){return RW.setLook();},stepDown(){if(S)stepDown(S);},get life(){return S&&S.life&&window.RWL?RWL.info(S):null;},fixCar(){return RW.fixCar();},get aid(){return S?{on:!!S.car.aidNow,a:S.car.aidA}:null;},get drift(){const c=S&&S.car,s=c&&c.sl;return c?{on:!!s,b:s?s.b:0,r:s?s.r:0,lock:s?s.lock:0,t:s?s.t:0,n:c.slN||0,last:c.slLast||null,held:!!(S.lastInp&&S.lastInp.drift)}:null;},get cruise(){return S?{cls:S.car.ck,mph:(S.car.vc||0)*2.237}:null;},get guide(){const g=S&&S.car.guide;return g?{on:g.on,lvl:g.lvl,wait:g.wait||null,held:!!g.held,win:g.win?g.win.X.map(o=>o.turn).join(""):"",turn:g.win?g.win.turn:null,ons:g.ons,offs:g.offs,why:g.why||null,turns:g.turns||0,last:g.last||null}:null;},get nav(){return S?S.nav||null:null;},driveTo(p){RW.driveTo(p);},get ctl(){return S?Object.assign({},S.ctl):null;},get wheel(){return S&&S.wh?{a:S.wh.a,held:S.wh.id!=null,steer:S.touch.steer}:null;},get quest(){return S&&S.Q?RWQV.info(S):null;},get more(){return S&&window.RWMO?RWMO.info(S):null;},setTime(t){if(window.RWMO)RWMO.setTime(t);},weather(w){RW.setWeather(w);},resume(){if(S){cancelAnimationFrame(S.raf);S.last=null;S.raf=requestAnimationFrame(frame);}},draw(dt){if(S){fxGlow(S);S.renderer.render(S.scene,S.cam);fxBlur(S,dt||0);}},get furn(){return S?S.furnCount:0;},
  input(o){if(S)S.hook=o?Object.assign({},o):null;},walkInput(o){if(S)S.walkHook=o||null;},teleport(w){return RW.teleport(w);},pause(b){if(S)S.paused=!!b;},
  stepSim(n,dt){if(!S)return;for(let i=0;i<n;i++)simStep(S,dt||1/60);},trafficDebug(){if(!S)return[];return S.TR.cars.map(c=>{const p=RWS.pathAt(c.piece.path,c.s);return{id:c.id,type:c.type,mph:c.v*2.237,lat:Math.hypot(p.x-c.lx,p.z-c.lz)+Math.abs(c.off||0),x:c.x,z:c.z,yaw:c.yaw,len:c.len,w:c.w,hwy:c.piece.cls==="hwy",brake:c.brake};});},
  trafficMin(){if(!S)return null;return{spawn:S.TR.spawnLog.slice(-50)};},getOut(){return RW.getOut();},getIn(){return RW.getIn();},switchCar(id){return RW.switchCar(id);},S:()=>S};}
})();
