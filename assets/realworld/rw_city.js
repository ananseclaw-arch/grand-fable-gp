/* rw_city.js - Real World "real city" geometry (job 1223-0821): buildings with shopfronts, ledges and roofs, raised pavements with kerbs, trees,
   street furniture, everyday traffic, parked cars, people. Loaded after rw_real.js; extends RWR. Draw only. */
(function(){
"use strict";
const R=window.RWR,LIFT=0.15;
const kept=(W,x,z,m)=>!(W.reserve||[]).some(f=>f(x,z,m||0.5));   // garage + petrol yards stay clear
/* a knocked-over thing: where it lies and how far it has tipped */
const Q1=new (window.THREE||{Quaternion:Object}).Quaternion(),Q2=new (window.THREE||{Quaternion:Object}).Quaternion(),V1=new (window.THREE||{Vector3:Object}).Vector3(),YUP=new (window.THREE||{Vector3:Object}).Vector3(0,1,0);
R.tip=function(S,D,f){const k=f.kd;D.position.set(k.x,(k.y<=0&&f._k2===k.x?f._l2:(f._k2=k.x,f._l2=R.lift(S,k.x,k.z)))+k.y+Math.sin(k.a)*0.14,k.z);Q1.setFromAxisAngle(V1.set(Math.cos(k.dir),0,-Math.sin(k.dir)),k.a);Q2.setFromAxisAngle(YUP,f.yaw||0);D.quaternion.copy(Q1).multiply(Q2);D.scale.set(1,1,1);D.updateMatrix();};
const hsh=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
/* ---------- batches: one growing geometry per (map chunk, material) ---------- */
function Batch(){return{p:[],n:[],c:[],u:[],a:[],i:[]};}
function quad(b,P0,U,w,y0,y1,N,col,uv,ai){const o=b.p.length/3,x1=P0[0]+U[0]*w,z1=P0[1]+U[1]*w;b.p.push(P0[0],y0,P0[1],x1,y0,z1,x1,y1,z1,P0[0],y1,P0[1]);for(let k=0;k<4;k++){b.n.push(N[0],N[1],N[2]);b.c.push(col[0],col[1],col[2]);}
  b.u.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);if(ai)b.a.push(ai[0],ai[1],ai[4],0,ai[2],ai[1],ai[4],0,ai[2],ai[3],ai[4],0,ai[0],ai[3],ai[4],0);b.i.push(o,o+1,o+2,o,o+2,o+3);}
function poly(b,V,N,col){const o=b.p.length/3;for(const v of V){b.p.push(v[0],v[1],v[2]);b.n.push(N[0],N[1],N[2]);b.c.push(col[0],col[1],col[2]);b.u.push(0,0);}for(let k=1;k<V.length-1;k++)b.i.push(o,o+k,o+k+1);}
function box(b,x0,y0,z0,x1,y1,z1,col,skip){const d=[col[0]*0.5,col[1]*0.5,col[2]*0.5];
  poly(b,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],col);poly(b,[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],col);poly(b,[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],col);poly(b,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],col);
  if(skip!=="top")poly(b,[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],col);if(skip!=="bot")poly(b,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],d);}
function mesh(S,b,mat,o){const T=THREE,g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));if(b.c.length)g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));
  if(b.a.length){g.setAttribute("aUv",new T.Float32BufferAttribute(b.u,2));g.setAttribute("aI",new T.Float32BufferAttribute(b.a,4));}if(o&&o.uv)g.setAttribute("uv",new T.Float32BufferAttribute(b.u,2));
  g.setIndex(b.p.length/3>65535?new T.Uint32BufferAttribute(b.i,1):new T.Uint16BufferAttribute(b.i,1));g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.matrixAutoUpdate=false;m.receiveShadow=!S.lo;return m;}
const lin=h=>{const c=new THREE.Color(h).convertSRGBToLinear();return[c.r,c.g,c.b];};
const FACES=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0]];
/* what the ground floor of a building looks like, by facade: cells of the street atlas [col,row] */
const CELL={shop1:[0,0],shop2:[1,0],cafe:[0,1],lobbyS:[1,1],lobbyG:[0,2],service:[1,2]},GH=4.8;
const GROUND={brick:["cafe","shop1","cafe","shop2"],tan:["shop1","lobbyS","shop1","shop2"],stone:["lobbyS","shop1","lobbyS"],white:["shop1","shop2","shop1"],conc:["shop2","shop2","lobbyG"],panel:["shop2","lobbyG","shop2"],glassA:["lobbyG"],glassB:["lobbyG","lobbyG","shop2"]};
const TRIM={brick:lin("#a39c8e"),tan:lin("#a99a84"),stone:lin("#b5aa98"),white:lin("#bdb8ae"),conc:lin("#96938b"),panel:lin("#8d9092"),glassA:lin("#7d858b"),glassB:lin("#4c5156")};
const AWN=["#5d2323","#23402f","#26364f","#2f2f31","#8a7a5c","#5a4a2f"].map(lin);
/* one box-shaped volume: 4 facades cut into whole bays and floors, a proper ground floor, ledges, parapet, roof */
function volume(C,v){const K=R.TILES[v.tile],B=C.at(v.cx,v.cz),fb=B(v.tile),tr=B("trim"),x0=v.cx-v.hx,x1=v.cx+v.hx,z0=v.cz-v.hz,z1=v.cz+v.hz,rb=K[4]||1,t=TRIM[v.tile],sd=v.seed,yb=v.ground?v.y+GH:v.y,fl=Math.max(1,Math.round((v.y+v.h-yb)/K[3])),top=v.y+v.h;
  for(const N of FACES){const ax=N[2]!==0,w=ax?v.hx*2:v.hz*2,U=[N[2],-N[0]],P=N[2]>0?[x0,z1]:N[2]<0?[x1,z0]:N[0]>0?[x1,z1]:[x0,z0],bays=Math.max(1,Math.round(w/K[2]));
    const s=Math.floor(sd*8),o=(s%K[0])/K[0];quad(fb,P,U,w,yb,top,N,v.col,[o,fl/K[1],o+bays/K[0],0],[0,0,bays/rb,fl,sd]);
    if(!v.ground)continue;
    // ground floor: 8 m modules, shops where the wall looks at a street
    const n=Math.max(1,Math.round(w/8)),mw=w/n,mid=[P[0]+U[0]*w/2+N[0]*3,P[1]+U[1]*w/2+N[2]*3],q=RWS.nearestEdge(C.S.W,mid[0]+N[0]*6,mid[1]+N[2]*6),front=typeof v.front==="function"?v.front(N):v.front||(q&&q.E&&q.d<q.E.hw+30),gs=GROUND[v.tile],st=B("street"),sg=B("sign");
    for(let i=0;i<n;i++){const r=hsh(P[0]+i*3.1,P[1]+N[0]*7+N[2]*3),kind=!front&&r<0.45?"service":gs[Math.floor(r*37)%gs.length],c=CELL[kind],u0=(c[0]+0.002)/2,u1=(c[0]+0.998)/2,e=682/2048,vt=c[1]*e+0.0008,vb=(c[1]+1)*e-0.0008,p=[P[0]+U[0]*mw*i,P[1]+U[1]*mw*i];
      quad(st,p,U,mw,0,GH,N,kind==="service"||kind==="lobbyG"?[1,1,1]:v.gcol,[u0,vb,u1,vt],[0.002,0,0.998,1,hsh(p[0],p[1])]);
      const shop=kind==="shop1"||kind==="shop2"||kind==="cafe";if(!shop||!front)continue;
      const y0=kind==="shop1"?3.18:kind==="shop2"?3.95:3.80,at=(a,out,y)=>[p[0]+U[0]*a+N[0]*out,y,p[1]+U[1]*a+N[2]*out];
      if(hsh(p[0],p[1]+5)<0.62){const c=AWN[Math.floor(hsh(p[1],p[0])*AWN.length)],a0=0.45,a1=mw-0.45,yt=y0,yl=y0-0.62,D=1.25,cd=c.map(k=>k*0.45),sn=[N[0]*0.45,0.89,N[2]*0.45];   // cloth awning with a valance
        poly(tr,[at(a0,D,yl),at(a1,D,yl),at(a1,0.02,yt),at(a0,0.02,yt)],sn,c);poly(tr,[at(a1,D,yl-0.01),at(a0,D,yl-0.01),at(a0,0.02,yt-0.03),at(a1,0.02,yt-0.03)],[-sn[0],-sn[1],-sn[2]],cd);poly(tr,[at(a0,D,yl-0.22),at(a1,D,yl-0.22),at(a1,D,yl),at(a0,D,yl)],N,c);
        poly(tr,[at(a0,0.02,yl-0.02),at(a0,D,yl),at(a0,0.02,yt)],[-U[0],0,-U[1]],cd);poly(tr,[at(a1,D,yl),at(a1,0.02,yl-0.02),at(a1,0.02,yt)],[U[0],0,U[1]],cd);}
      if(kind!=="shop2"&&hsh(p[0]+2,p[1])<0.5&&C.S.extra){const y=Math.atan2(N[0],N[2]);for(const a of[mw*0.2,mw*0.8]){const q=at(a,2.5,0);if(RWS.surfaceAt(C.S.W,q[0],q[2])==="walk"&&kept(C.S.W,q[0],q[2]))C.S.extra.push({k:hsh(q[0],q[2])<0.55?"table":"planter",x:q[0],z:q[2],yaw:y,_l:LIFT,_r:hsh(q[0],q[2])});}}
      {const k=C.names++%C.shops.length,sa=C.S.shopAt||(C.S.shopAt={});(sa[C.shops[k]]||(sa[C.shops[k]]=[])).push([p[0]+U[0]*mw/2+N[0]*4,p[1]+U[1]*mw/2+N[2]*4]);const r0=Math.floor(k/2),c0=k%2,H=0.50,Wd=Math.min(mw-1.6,4.4),a=(mw-Wd)/2,sy=kind==="shop1"?3.30:kind==="shop2"?4.08:3.98,q0=at(a,0.09,0);quad(sg,[q0[0],q0[2]],U,Wd,sy,sy+H,N,kind==="shop1"?[0.75,0.62,0.36]:[0.07,0.065,0.06],[c0/2,(r0+1)/8,(c0+1)/2,r0/8]);}}
    }
  if(v.ground)box(tr,x0-0.22,GH-0.12,z0-0.22,x1+0.22,GH+0.20,z1+0.22,t);
  if(v.belt){for(let f=v.belt;f<fl-1;f+=v.belt){const y=yb+(top-yb)*f/fl;box(tr,x0-0.10,y-0.12,z0-0.10,x1+0.10,y+0.10,z1+0.10,t,"");}}
  if(v.roof!==false){const p=v.par||0.9,g=v.cor||0.18;if(v.cor)box(tr,x0-g,top-0.45,z0-g,x1+g,top+0.05,z1+g,t);
    for(const[a,b,c,d]of[[x0,z1-0.3,x1,z1],[x0,z0,x1,z0+0.3],[x0,z0+0.3,x0+0.3,z1-0.3],[x1-0.3,z0+0.3,x1,z1-0.3]])box(tr,a-0.03,top,b-0.03,c+0.03,top+p,d+0.03,t,"bot");
    poly(B("roof"),[[x0,top+0.02,z1],[x1,top+0.02,z1],[x1,top+0.02,z0],[x0,top+0.02,z0]],[0,1,0],hsh(x0,z0)<0.5?[0.16,0.155,0.145]:[0.27,0.265,0.25]);
    if(v.units){const n=v.units;for(let i=0;i<n;i++){const a=hsh(x0+i,z0),b=hsh(z1,x1+i),w=1+a*1.6,d=1+b*1.4,h=0.9+hsh(i,x0)*1.7,X=v.cx+(a-0.5)*(v.hx*2-w*2-2),Z=v.cz+(b-0.5)*(v.hz*2-d*2-2),c=i%3?[0.36,0.365,0.36]:[0.20,0.205,0.21];box(tr,X-w,top,Z-d,X+w,top+h,Z+d,c,"bot");if(i%2===0)box(tr,X-w*0.6,top+h,Z-d*0.6,X+w*0.6,top+h+0.25,Z+d*0.6,[0.09,0.09,0.095],"bot");}
      const a=hsh(x1,z0);box(tr,v.cx-2.2+(a-0.5)*v.hx,top,v.cz-1.7,v.cx+2.2+(a-0.5)*v.hx,top+3.1,v.cz+1.7,t,"bot");}}}
/* fire escape on a brick front: landings, rails, ladders */
function escape(b,x,z,N,y0,y1,fh){const U=[N[2],-N[0]],ir=[0.022,0.023,0.026],bx=(a0,a1,o0,o1,ya,yb)=>{const X=[x+U[0]*a0+N[0]*o0,x+U[0]*a1+N[0]*o1],Z=[z+U[1]*a0+N[2]*o0,z+U[1]*a1+N[2]*o1];box(b,Math.min(X[0],X[1]),ya,Math.min(Z[0],Z[1]),Math.max(X[0],X[1]),yb,Math.max(Z[0],Z[1]),ir);};
  for(let y=y0;y<y1-1;y+=fh){bx(-2.1,2.1,0.05,1.1,y,y+0.06);for(const h of[0.5,0.98])bx(-2.1,2.1,1.06,1.1,y+h,y+h+0.04);for(let a=-2.1;a<=2.1;a+=0.6)bx(a,a+0.03,1.06,1.1,y,y+1);for(const s of[-2.1,2.07])bx(s,s+0.03,0.05,1.1,y+0.96,y+1);
    if(y+fh<y1-1){const n=9;for(let i=0;i<n;i++){const a=-1.4+2.6*i/n;bx(a,a+0.24,0.35,0.85,y+fh*i/n+0.15,y+fh*i/n+0.18);}}}}
R.kit={Batch,quad,poly,box,mesh,volume,lin,hsh};   // the same bricks for the other builders (rw_town_art.js)
const PICK={0:["glassA","glassA","panel"],4:["glassB","glassB","glassA"],1:["stone","tan","white","stone"],2:["brick","brick","tan","white","brick"],3:["conc","panel","white","tan"]};
function tint(tile,r,r2){const k=0.86+r*0.26;if(tile==="glassA"||tile==="glassB")return[k,k,k];const w=(r2-0.5)*0.12;return[k*(1+w),k,k*(1-w)];}
R.buildings=function(S){S.extra=[];const M=S.M,ch={},C={S,names:0,shops:R.shopNames(),at(x,z){const k=Math.floor(x/420)+","+Math.floor(z/420),g=ch[k]||(ch[k]={});return m=>g[m]||(g[m]=Batch());}};S.RC=C;R._ch=ch;
  M.districts.forEach(D=>{D.blds.forEach((b,bi)=>{const[cx,cz,w,d,h,st,ti]=b,r=hsh(cx,cz),r2=hsh(cz,cx),P=PICK[st];
    if(h<=48&&w>30){   // a block-long building becomes a row of separate fronts, each with its own wall, height and roof
      const n=Math.max(2,Math.round(w/(16+r*10))),e=[0];for(let i=1;i<n;i++)e.push((i+(hsh(cx+i,cz)-0.5)*0.45)/n);e.push(1);let last="";
      for(let i=0;i<n;i++){const x0=cx-w/2+w*e[i],x1=cx-w/2+w*e[i+1],a=hsh(cx+i*7.7,cz),q=hsh(cz+i*3.3,cx);let tile=P[Math.floor(a*P.length)];if(tile===last)tile=P[(P.indexOf(tile)+1)%P.length];if(tile===last&&hsh(a,q)<0.6)tile=tile==="brick"?"tan":"brick";last=tile;
        const K=R.TILES[tile],fl=Math.max(1,Math.round((h*(0.70+0.30*q)-GH)/K[3])),hh=GH+fl*K[3],tn=tint(tile,q,a);
        volume(C,{cx:(x0+x1)/2,cz,hx:(x1-x0)/2,hz:d/2,y:0,h:hh,tile,seed:q,col:tn,gcol:tn,ground:true,belt:tile==="stone"||tile==="tan"?(fl>4?fl-1:0):0,cor:tile==="panel"||tile==="conc"?0.12:0.42,units:1+Math.floor(a*3)});
        if(h>11&&q<0.4&&tile!=="panel")(S.tanks||(S.tanks=[])).push([(x0+x1)/2+(a-0.5)*4,hh,cz-(q-0.2)*d*0.6]);
        if(tile==="brick"&&a<0.55&&fl>2){const N=q<0.5?[0,0,1]:[0,0,-1];escape(C.at(cx,cz)("trim"),(x0+x1)/2,cz+N[2]*d/2,N,GH+0.35,hh,K[3]);}}
      return;}
    const tile=P[Math.floor(r*P.length)],K=R.TILES[tile],g=tile[0]==="g",tn=tint(tile,r,r2),o={cx,cz,tile,seed:r,col:tn,gcol:tn,belt:g?0:Math.max(6,Math.floor(10+r*6))};
    const H=[];if(!ti)H.push([0,1,1,1]);else if(ti===1)H.push([0,0.6,1,1],[0.6,0.4,0.76,0.76]);else H.push([0,0.45,1,1],[0.45,0.33,0.8,0.8],[0.78,0.22,0.6,0.6]);
    if(!ti&&h>60)H[0]=[0,0.93,1,1],H.push([0.93,0.07,0.72,0.7]);
    H.forEach(([y,k,a,c],i)=>volume(C,Object.assign({},o,{y:h*y,h:h*k,hx:w/2*a,hz:d/2*c,ground:i===0,cor:g?0.14:0.5,par:g?1.6:1.1,units:i===H.length-1?3:1})));
    if(h>140&&r2<0.6){const tb=C.at(cx,cz)("trim");box(tb,cx-0.22,h,cz-0.22,cx+0.22,h+12+r*16,cz+0.22,[0.42,0.43,0.45]);box(tb,cx-0.9,h,cz-0.9,cx+0.9,h+3,cz+0.9,[0.2,0.2,0.21]);}});});
  S.mt.sign=R.signMat(S,C.shops);};
R.flushCity=function(S){if(S.tanks&&S.tanks.length){const q=inst(S,R.geo("tank"),S.mt.prop,S.tanks.length,false),o=new THREE.Matrix4();S.tanks.forEach((t,i)=>q.setMatrixAt(i,o.makeTranslation(t[0],t[1],t[2])));q.count=S.tanks.length;S.tanks=null;}
  const mt=S.mt,g=new THREE.Group();g.name="rwCity";for(const k in R._ch)for(const m in R._ch[k]){const b=R._ch[k][m];if(!b.i.length)continue;const o=mesh(S,b,m==="trim"?mt.vc:m==="sign"?mt.sign:mt.fc[m],{uv:m==="sign"||m==="trim"});if(m==="trim")o.castShadow=!S.lo;g.add(o);}R._ch=null;S.scene.add(g);S.cityG=g;};
R.shopNames=()=>(typeof GP_SHOPS!=="undefined"?GP_SHOPS.slice():["Papaya Mart","Star Scoop","Zuzu Toys","Baobab Bakery"]).concat(["Kora Corner Cafe","Lantern Hall"]).slice(0,16);
R.signMat=function(S,names){const T=THREE,c=document.createElement("canvas");c.width=1024;c.height=1024;const x=c.getContext("2d");x.fillStyle="#fff";const F=["600 74px Georgia,serif","700 66px 'Helvetica Neue',Arial,sans-serif","italic 600 74px Georgia,serif","500 70px 'Avenir Next','Helvetica Neue',sans-serif"];
  names.forEach((n,i)=>{x.font=F[(i*3+(i>>2))%4];x.textAlign="center";x.textBaseline="middle";x.fillText(i%3===1?n.toUpperCase():n,(i%2+0.5)*512,(Math.floor(i/2)+0.52)*128,480);});
  const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=8;const m=S.rstd({vertexColors:true,roughness:0.5,map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});return R.wp(S,m,{key:"sign",col:"diffuseColor.rgb=vColor;"});};

/* ---------- raised pavements, plazas and park lawns with real kerbs ---------- */
R.lots=function(S){const T=THREE,L=R.A.lots,w=Batch(),p=Batch(),g=Batch(),k=Batch(),V=r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push(new T.Vector2(r[i],r[i+1]));return o;};
  const fill=(b,rings,y)=>{const c=V(rings[0]),h=rings.slice(1).map(V);if(T.ShapeUtils.isClockWise(c))c.reverse();h.forEach(q=>{if(!T.ShapeUtils.isClockWise(q))q.reverse();});const f=T.ShapeUtils.triangulateShape(c,h),a=c.concat(...h),o=b.p.length/3;for(const v of a){b.p.push(v.x,y,v.y);b.n.push(0,1,0);b.u.push(0,0);}for(const t of f){const[A,B,C]=t.map(i=>a[i]),cr=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);b.i.push(o+t[0],cr>0?o+t[2]:o+t[1],cr>0?o+t[1]:o+t[2]);}};
  lawns(S,g,k);
  const kc=[0.42,0.41,0.385],kd=[0.30,0.295,0.28];
  for(const l of L.lots){l.walk.forEach(r=>fill(w,Array.isArray(r[0])?r:[r],LIFT));l.lot.forEach(q=>{const rs=q.slice(1);fill(q[0]?g:p,Array.isArray(rs[0])?rs:[rs],q[0]?LIFT+0.01:LIFT);});
    for(const r of l.kerb){const v=V(r);if(v.length<3)continue;const cw=T.ShapeUtils.isClockWise(v);for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],dx=b.x-a.x,dz=b.y-a.y,q=Math.hypot(dx,dz);if(q<0.02)continue;let nx=dz/q,nz=-dx/q;if(cw){nx=-nx;nz=-nz;}   // outward
      const A=[a.x,a.y],B=[b.x,b.y],F=[[A[0]+nx*0.02,0,A[1]+nz*0.02],[B[0]+nx*0.02,0,B[1]+nz*0.02],[B[0],LIFT-0.02,B[1]],[A[0],LIFT-0.02,A[1]]],up=[[A[0],LIFT-0.02,A[1]],[B[0],LIFT-0.02,B[1]],[B[0]-nx*0.03,LIFT+0.012,B[1]-nz*0.03],[A[0]-nx*0.03,LIFT+0.012,A[1]-nz*0.03]],tp=[[A[0]-nx*0.03,LIFT+0.012,A[1]-nz*0.03],[B[0]-nx*0.03,LIFT+0.012,B[1]-nz*0.03],[B[0]-nx*0.2,LIFT+0.012,B[1]-nz*0.2],[A[0]-nx*0.2,LIFT+0.012,A[1]-nz*0.2]];
      const fw=(Q,N,c)=>{const e1=[Q[1][0]-Q[0][0],Q[1][1]-Q[0][1],Q[1][2]-Q[0][2]],e2=[Q[2][0]-Q[0][0],Q[2][1]-Q[0][1],Q[2][2]-Q[0][2]],cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];poly(k,cx*N[0]+cy*N[1]+cz*N[2]>0?Q:[Q[1],Q[0],Q[3],Q[2]],N,c);};
      fw(F,[nx,0.1,nz],kd);fw(up,[nx*0.7,0.7,nz*0.7],kc);fw(tp,[0,1,0],kc);}}}
  const G=new T.Group();[[w,S.mt.side],[p,S.mt.plaza],[g,S.mt.grass],[k,S.mt.vc]].forEach(([b,m])=>{if(b.i.length){const o=mesh(S,b,m);G.add(o);}});S.scene.add(G);S.lotG=G;};
/* flat lawns with a stone edge where a plaza is wide and empty (level with the paving: nothing new to bump into) */
function lawns(S,g,k){const W=S.W,c=[0.40,0.385,0.355],y=LIFT+0.02;S.lawns=[];const ok=(x0,z0,x1,z1)=>{for(let a=0;a<=4;a++)for(let b=0;b<=4;b++){const x=x0+(x1-x0)*a/4,z=z0+(z1-z0)*b/4;if(RWS.surfaceAt(W,x,z)!=="walk"||RWS.blockedAt(W,x,z,2.2)||!kept(W,x,z,2))return false;const n=RWS.nearestEdge(W,x,z);if(n.E&&n.d<n.E.hw+n.E.sw+7.4)return false;}return S.lawns.every(l=>x0>l[2]+3||x1<l[0]-3||z0>l[3]+3||z1<l[1]-3);};
  const M=S.M;for(const D of M.districts){if(D.id!=="downtown"&&D.id!=="midtown")continue;for(const b of D.blds){const[cx,cz,w,d]=b;for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]])for(const t of[-0.28,0.28]){const L=(nx?d:w)*0.36;if(L<9)continue;for(const wd of[13,8,5]){const o=(nx?w/2:d/2)+3.4+wd/2,px=cx+nx*o+(nz?t*w:0),pz=cz+nz*o+(nx?t*d:0),hx=nx?wd/2:L/2,hz=nx?L/2:wd/2,q=[px-hx,pz-hz,px+hx,pz+hz];if(!ok(...q))continue;S.lawns.push(q);poly(g,[[q[0],y,q[3]],[q[2],y,q[3]],[q[2],y,q[1]],[q[0],y,q[1]]],[0,1,0],[1,1,1]);
    const e=0.22;for(const r of[[q[0]-e,q[1]-e,q[2]+e,q[1]],[q[0]-e,q[3],q[2]+e,q[3]+e],[q[0]-e,q[1],q[0],q[3]],[q[2],q[1],q[2]+e,q[3]]])box(k,r[0],LIFT-0.02,r[1],r[2],y+0.03,r[3],c,"bot");break;}}}}}
/* how high the drawn pavement stands above the sim's flat ground at a point (cars, people and lamps are lifted onto it) */
R.lift=function(S,x,z){if(S.W.town){const y=RWT.lift(S.W.town,x,z);if(y!=null)return y;}if(S.W.yard){const y=S.W.yard(x,z);if(y)return y==="grass"?0:0.06;}if(x<-1225||x>1225||z>1085||z<-1085)return 0;const s=RWS.surfaceAt(S.W,x,z);return s==="walk"||s==="grass"?(RWS.heightAt(S.W,x,z)>0.05?0.06:LIFT):0;};

/* ---------- trees + street furniture: instanced, refreshed as the player moves ---------- */
const TINT=[[0.92,1.0,0.86],[1.08,1.02,0.80],[0.80,0.92,0.84],[1.0,1.0,1.0],[1.14,0.98,0.72],[0.86,0.95,0.70]];
function inst(S,g,m,n,cast){const q=new THREE.InstancedMesh(g,m,n);q.count=0;q.frustumCulled=false;q.castShadow=!!cast&&!S.lo;q.receiveShadow=!S.lo;S.scene.add(q);return q;}
R.furniture=function(S){const T=THREE,lo=S.lo;S.furnAt=null;S.fh=new RWS.Hash(100);const F=S.furn={real:1,near:lo?0:52,mid:lo?120:210,far:lo?600:950,D:new T.Object3D(),k:{}};
  const leafT=g=>{const N=[];return g;};F.tree=[0,1,2].map(i=>{const mk=(l,n,c)=>{const g=R.geo("tree"+i+"l"+l),q=inst(S,g,S.mt.leafc,n,c);g.setAttribute("aTint",new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3));q.customDepthMaterial=S.leafDepth||(S.leafDepth=leafDepth(S));return{w:inst(S,R.geo("tree"+i+"w"+l),S.mt.bark,n,c),l:q};};return{n:mk(0,90,true),m:mk(1,420,false)};});
  F.imp=impostors(S);F.shade=treeShade(S);
  const P={lamp:[260,1],bench:[90,1],bin:[90,1],hydrant:[60,1],bollard:[120,1],planter:[60,1],meter:[80,0],newsbox:[50,1],postbox:[30,1],shelter:[16,1],table:[60,1],grate:[160,0]};
  for(const k in P)F.k[k]=inst(S,R.geo(k),S.mt.prop,P[k][0],P[k][1]);F.shrub=inst(S,R.geo("shrub"),S.mt.leafc,200,true);F.shrub.geometry.setAttribute("aTint",new T.InstancedBufferAttribute(new Float32Array(600).fill(0.9),3));F.shrub.customDepthMaterial=S.leafDepth;
  // extra small pieces stand right beside a tree, lamp or bin that is already solid in the sim, so nothing new has to be bumped into
  const ex=[],W=S.W;let i=0;for(const f of W.furn){i++;f._l=f.far?0:R.lift(S,f.x,f.z);f._r=hsh(f.x,f.z);S.fh.add(f,f.x,f.z,f.x,f.z);if(f.far)continue;const c=Math.cos(f.yaw||0),s=Math.sin(f.yaw||0),city=f.d!=="park"&&f.d!=="ringroad";const add=(k,a,b,yaw)=>{const x=f.x+c*a+s*b,z=f.z-s*a+c*b;if(RWS.surfaceAt(W,x,z)!=="walk")return;ex.push({k,x,z,yaw:(f.yaw||0)+(yaw||0),_l:f._l,_r:f._r});};
    if(f.k==="tree"&&city&&f._l)add("grate",0,0);if(!city)continue;
    if(f.k==="lamp"){if(f._r<0.16)add("hydrant",0.75,0);else if(f._r<0.42)add("meter",0.6,0);else if(f._r<0.5)add("postbox",0.75,-0.1);}
    if(f.k==="bin"){if(f._r<0.55)add("newsbox",0.72,0);if(f._r<0.3)add("newsbox",1.28,0);}
    if(f.k==="bench"&&f._r<0.6)add("planter",1.95,0);}
  ex.push(...(S.extra||[]));const kr={hydrant:0.24,meter:0.16,newsbox:0.32,postbox:0.36,planter:0.6,table:0.5};for(const f of ex)if(kept(W,f.x,f.z)){S.fh.add(f,f.x,f.z,f.x,f.z);if(kr[f.k]&&W.softs)RWS.addSoft(W,f,kr[f.k]);}S.furnX=ex.length;};
function leafDepth(S){const T=THREE,m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});m.onBeforeCompile=sh=>{sh.uniforms.tA={value:R.A.tex.leaf_a};sh.vertexShader="varying vec2 vUv2;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvUv2=uv;");sh.fragmentShader="uniform sampler2D tA;varying vec2 vUv2;\n"+sh.fragmentShader.replace("void main() {","void main() {\nif(texture2D(tA,vUv2).a<0.45)discard;");};m.customProgramCacheKey=()=>"rwrLeafD";return m;}
/* far trees: three pictures of the real models, taken once at start, on cards that face the player */
function impostors(S){const T=THREE,r=S.renderer,N=3,w=256,h=320,rt=new T.WebGLRenderTarget(w*N,h,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});const sc=new T.Scene(),cam=new T.OrthographicCamera(-4,4,10,0,0.1,40);cam.position.set(0,0,20);
  const mk=(tex,leaf)=>new T.ShaderMaterial({side:leaf?T.DoubleSide:T.FrontSide,uniforms:{t:{value:tex}},vertexShader:"attribute vec4 aX;varying vec2 u;varying vec3 n;varying float a;void main(){u=uv;n=normal;a=aX.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform sampler2D t;varying vec2 u;varying vec3 n;varying float a;void main(){vec4 c=texture2D(t,u);"+(leaf?"if(c.a<0.4)discard;":"")+"vec3 k=pow(c.rgb,vec3(2.2))*a*"+(leaf?"1.55":"0.9")+"*(0.42+0.75*max(0.0,dot(normalize(n),normalize(vec3(-0.35,0.8,0.5)))));gl_FragColor=vec4(pow(k,vec3(1.0/2.2)),1.0);}"});
  const L=mk(R.A.tex.leaf_a,true),B=mk(R.A.tex.bark_a,false),old=r.getRenderTarget(),cc=new T.Color();r.getClearColor(cc);const ca=r.getClearAlpha(),ac=r.autoClear;r.autoClear=false;r.setRenderTarget(rt);r.setClearColor(0x4a5a34,0);r.clear();
  for(let i=0;i<N;i++){const g=new T.Group();g.add(new T.Mesh(R.geo("tree"+i+"w0"),B),new T.Mesh(R.geo("tree"+i+"l0"),L));sc.add(g);rt.viewport.set(w*i,0,w,h);rt.scissor.set(w*i,0,w,h);rt.scissorTest=true;r.setRenderTarget(rt);r.render(sc,cam);sc.remove(g);g.children.forEach(c=>c.geometry.dispose());}
  r.setRenderTarget(old);r.setClearColor(cc,ca);r.autoClear=ac;L.dispose();B.dispose();S.impRT=rt;
  const n=S.lo?700:1500,g=new T.InstancedBufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([-4,0,0,4,0,0,4,10,0,-4,10,0],3));g.setAttribute("normal",new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;
  const A=new T.InstancedBufferAttribute(new Float32Array(n*4),4),C=new T.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute("aA",A);g.setAttribute("aC",C);
  const m=new T.ShaderMaterial({uniforms:Object.assign({t:{value:rt.texture}},S.RU),vertexShader:"attribute vec4 aA,aC;varying vec2 u;varying vec3 vC,vWP;void main(){u=vec2((uv.x+aC.w)/3.0,uv.y);vC=aC.rgb;vec3 d=cameraPosition-aA.xyz;vec2 q=normalize(d.xz);vWP=aA.xyz+vec3(q.y,0.0,-q.x)*position.x*aA.w+vec3(0.0,position.y*aA.w,0.0);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.0);}",
    fragmentShader:R.HEAD.replace("varying vec3 vWP;varying vec3 vWN;","varying vec3 vWP;")+"uniform sampler2D t;varying vec2 u;varying vec3 vC;void main(){vec4 c=texture2D(t,u);if(c.a<0.42)discard;float s=rwSunAt(vWP,vec3(0.0)),o=rwOpenAt(vWP,vec3(0.0));vec3 k=sL(c.rgb/max(c.a,0.5))*vC*(vec3(0.42,0.50,0.60)*mix(0.5,1.0,o)*uEnvK+(vec3(1.25,1.15,0.92)-vec3(0.42,0.50,0.60)*mix(0.5,1.0,o))*s*uSunK);gl_FragColor=vec4(rwHaze(k),1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}"});
  m.userData.rwp=1;m.userData.lin=1;const q=new T.Mesh(g,m);q.frustumCulled=false;S.scene.add(q);return{q,A,C,n};}
function treeShade(S){const T=THREE,m=new T.MeshBasicMaterial({color:0,transparent:true,opacity:0.40,depthWrite:false,map:S.shared.blob,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});m.userData.lin=1;m.userData.rwp=1;m.toneMapped=false;return inst(S,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),m,1400,false);}
R.refreshFurniture=function(S,x,z){const F=S.furn,sp=S.lo?30:8;if(S.furnAt&&Math.hypot(S.furnAt[0]-x,S.furnAt[1]-z)<sp)return;S.furnAt=[x,z];const D=F.D,far=F.far*(S.det===0?0.6:1),L=S.fh.query(x-far,z-far,x+far,z+far,[],Math.random()),n=[0,0,0],m=[0,0,0];let im=0,sh=0,sb=0,cnt=0;const kc={};for(const k in F.k)kc[k]=0;
  const sun=S.sunDir,sx=-sun.x/sun.y,sz=-sun.z/sun.y,put=(q,i)=>q.setMatrixAt(i,D.matrix),sun0=(a,b)=>1;
  for(const f of L){const d=Math.hypot(f.x-x,f.z-z);if(d>far)continue;if(f._l==null){f._l=0;f._r=hsh(f.x,f.z);}
    if(f.k==="tree"){const i=Math.floor(f._r*3)%3,s=(f.s||1)*(f.far?1.25:1),t=TINT[Math.floor(f._r*97)%6];cnt++;
      if(d<F.mid&&S.det!==0||d<60){const near=d<F.near&&n[i]<90,q=near?F.tree[i].n:F.tree[i].m,k=near?n[i]++:m[i]<420?m[i]++:-1;if(k>=0){D.position.set(f.x,f._l,f.z);D.rotation.set(0,f._r*37,0);D.scale.set(s,s,s);D.updateMatrix();put(q.w,k);put(q.l,k);q.l.geometry.attributes.aTint.array.set(t,k*3);}}
      else if(im<F.imp.n){F.imp.A.array.set([f.x,f._l,f.z,s],im*4);F.imp.C.array.set([t[0],t[1],t[2],i],im*4);im++;}
      if((d>46||S.lo)&&d<420&&sh<1400){D.position.set(f.x+sx*6.2*s,f._l+0.03,f.z+sz*6.2*s);D.rotation.set(0,Math.atan2(sx,sz),0);D.scale.set(6.2*s,1,8.6*s);D.updateMatrix();put(F.shade,sh++);}}
    else{const q=F.k[f.k];if(!q||d>(f.k==="lamp"?420:150))continue;const k=kc[f.k];if(k>=q.instanceMatrix.count)continue;kc[f.k]++;cnt++;f._q=q;f._i=k;if(f.kd){R.tip(S,D,f);put(q,k);continue;}D.position.set(f.x,f._l,f.z);D.rotation.set(0,f.yaw||0,0);D.scale.set(1,1,1);D.updateMatrix();put(q,k);
      if(f.k==="planter")for(const a of[-0.55,0,0.55]){if(sb>=200)break;const c=Math.cos(f.yaw),s=Math.sin(f.yaw);D.position.set(f.x+c*a,f._l+0.5,f.z-s*a);D.rotation.set(0,a*9+f._r*9,0);D.scale.set(0.72,0.72,0.72);D.updateMatrix();put(F.shrub,sb++);}}}
  for(let i=0;i<3;i++)for(const[q,c]of[[F.tree[i].n,n[i]],[F.tree[i].m,m[i]]]){q.w.count=q.l.count=c;q.w.instanceMatrix.needsUpdate=q.l.instanceMatrix.needsUpdate=q.l.geometry.attributes.aTint.needsUpdate=true;}
  F.imp.q.geometry.instanceCount=im;F.imp.A.needsUpdate=F.imp.C.needsUpdate=true;F.shade.count=sh;F.shade.instanceMatrix.needsUpdate=true;F.shrub.count=sb;F.shrub.instanceMatrix.needsUpdate=true;for(const k in F.k){F.k[k].count=kc[k];F.k[k].instanceMatrix.needsUpdate=true;}S.furnCount=cnt;};

/* ---------- everyday traffic + parked cars ---------- */
const PAINT={sedan:["#d9dadb","#17181a","#8b8f93","#4d5257","#1b2a44","#6d1417","#c9ccce","#23262a","#3b4a52"],hatch:["#e4e4e2","#7a1518","#5a6066","#1c2f4c","#9ea2a5","#1a1b1d"],suv:["#1a1b1d","#dfe0e0","#565b60","#22324a","#3a4038","#8d9195"],taxi:["#d9a21b"],van:["#e6e6e3","#d9dbdb","#4a4f54","#243a5a"],bus:["#a9b4b8","#2c5a7a"]};
const MESHES=["sedan","suv","hatch","taxi","van","bus"];
R.traffic=function(S){const T=THREE,n=S.TR.n+4,X={k:{},D:new T.Object3D(),C:new T.Color()};S.pk=parking(S);
  for(const k of MESHES){const mk=(l,c,mat)=>{const g=R.geo(k+l),q=inst(S,g,mat,c,l===0);g.setAttribute("aV",new T.InstancedBufferAttribute(new Float32Array(c*4),4));g.setAttribute("aW",new T.InstancedBufferAttribute(new Float32Array(c*2),2));q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(c*3).fill(1),3);return q;};const c=n+(k==="taxi"||k==="bus"?0:S.pk.length);X.k[k]={a:mk(0,c,S.mt.vehN),b:mk(1,c,S.mt.vehF)};}
  X.blob=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:S.shared.ao||S.shared.blob,color:0,transparent:true,opacity:0.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),n+S.pk.length);X.blob.material.userData.lin=1;X.blob.material.userData.rwp=1;X.blob.frustumCulled=false;X.blob.count=0;S.scene.add(X.blob);return X;};
/* off-street bays on the wide downtown plazas: cars stand nose-in, solid like any other thing in the city */
function parking(S){const W=S.W,out=[],g=Batch(),wh=[0.62,0.61,0.58];let id=0;W.edges.forEach((E,ei)=>{if(E.cls==="hwy"||E.d!=="downtown"&&E.d!=="midtown"||hsh(ei,3)<0.35)return;const P=E.path,sA=(W.sb[E.a+":"+E.i]||0)+14,sB=(W.sb[E.b+":"+E.i]||0)+14;if(P.len<sA+sB+14)return;for(const side of[-1,1]){if(hsh(ei,side)<0.4)continue;let run=0,s0=sA+hsh(side,ei)*Math.max(0,P.len-sA-sB-20);
    for(let s=s0;s<P.len-sB&&run<5&&out.length<150;s+=2.75){const q=RWS.pathAt(P,s),o=side*(E.hw+E.sw+3.1),x=q.x-q.dz*o,z=q.z+q.dx*o;let ok=RWS.surfaceAt(W,x,z)==="walk"&&RWS.heightAt(W,x,z)<0.02;for(const a of[-1.9,0,1.9])if(ok&&RWS.blockedAt(W,x-q.dz*a*side,z+q.dx*a*side,1.35))ok=false;const nE=RWS.nearestEdge(W,x,z);if(nE.E&&nE.d<nE.E.hw+nE.E.sw+0.2||!kept(W,x,z,1.6))ok=false;if(!ok){if(run)break;continue;}run++;
      const yaw=Math.atan2(-q.dz*side,q.dx*side)+(hsh(x,z)<0.3?Math.PI:0),r=hsh(z,x),kind=r<0.34?"sedan":r<0.6?"suv":r<0.88?"hatch":"van",L=LIFT+0.012;
      for(const e of[-1.38,1.38]){const a=[x+q.dx*e,z+q.dz*e],nx=-q.dz*side,nz=q.dx*side,h=0.05,v=[[a[0]-nx*2.6-q.dx*h,L,a[1]-nz*2.6-q.dz*h],[a[0]-nx*2.6+q.dx*h,L,a[1]-nz*2.6+q.dz*h],[a[0]+nx*2.6+q.dx*h,L,a[1]+nz*2.6+q.dz*h],[a[0]+nx*2.6-q.dx*h,L,a[1]+nz*2.6-q.dz*h]];const cr=(v[1][0]-v[0][0])*(v[2][2]-v[0][2])-(v[1][2]-v[0][2])*(v[2][0]-v[0][0]);poly(g,cr<0?v:v.reverse(),[0,1,0],wh);}
      if(hsh(x+1,z)<0.3){if(W.bays)W.bays.push({x,z,yaw,lift:LIFT});continue;}out.push({x,z,y:LIFT,yaw,k:kind,col:Math.floor(hsh(x,z+3)*50),id:id++});}}});
  for(const c of out){const w=c.k==="van"?1:0.93,l=c.k==="hatch"?2.0:c.k==="van"?2.5:2.3;c.len=l*2;c.w=w*2;W.addBox(c.x,c.z,w,l,c.yaw,"parked").pk=c;}
  if(g.i.length){const m=mesh(S,g,S.mt.mark);S.scene.add(m);}return out;}
const HL={sedan:2.3,suv:2.35,hatch:2.0,taxi:2.3,van:2.5,bus:5.25};
const meshOf=c=>c.type==="sedan"&&c.id%3===1?"suv":c.type;
R.placeTraffic=function(S,dt){const X=S.TD;if(!X)return;const D=X.D,C=X.C,cam=S.cam.position,ca={},cb={},near=S.det===0||S.lo?26:48;for(const k in X.k)ca[k]=cb[k]=0;let bi=0;const blink=(S.t*1.5)%1<0.55;
  const one=(k,x,y,z,yaw,col,spin,brake,w,len,ind,o)=>{const q=X.k[k];if(!q)return;const d=Math.hypot(x-cam.x,z-cam.z);if(d>900)return;const nr=d<near,m=nr?q.a:q.b,i=nr?ca[k]++:cb[k]++,p=PAINT[k];D.position.set(x,y,z);D.rotation.set(0,yaw,0);D.scale.set(1,1,1);D.updateMatrix();m.setMatrixAt(i,D.matrix);C.set(p[col%p.length]).convertSRGBToLinear();m.setColorAt(i,C);const a=m.geometry.attributes.aV.array;a[i*4]=spin;a[i*4+1]=brake;a[i*4+2]=ind||0;a[i*4+3]=o&&o.dv?o.dz+o.dv:0;const h=m.geometry.attributes.aW.array;h[i*2]=HL[k];h[i*2+1]=k==="bus"?1.25:0.92;
    if(d<240){D.position.y=y+0.025;D.scale.set(w*1.32,1,len*1.12);D.updateMatrix();X.blob.setMatrixAt(bi++,D.matrix);}};
  for(const c of S.TR.cars){const k=meshOf(c);c._sp=((c._sp||0)+c.v*(dt||0)/0.33)%6.2831853;one(k,c.x,c.y||0,c.z,c.yaw,c.col+c.id,c._sp,c.brake?1:0,c.w,c.len,blink?(c.haz?2:c.ind||0):0,c);}
  for(const c of S.pk)one(c.k,c.x,c.y,c.z,c.yaw,c.col,0,0,1.85,c.k==="hatch"?4:c.k==="van"?5:4.6,0,c);
  for(const k in X.k){const q=X.k[k];q.a.count=ca[k];q.b.count=cb[k];for(const m of[q.a,q.b])if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.geometry.attributes.aV.needsUpdate=m.geometry.attributes.aW.needsUpdate=true;}}
  X.blob.count=bi;X.blob.instanceMatrix.needsUpdate=true;};

/* ---------- people ---------- */
const TOP=["#3c4a5c","#7a3b34","#c9c3b6","#2b2d31","#5d6b4e","#8c8f94","#a8763f","#46597a","#d8d5cd","#5a3f52"].map(lin),LEG=["#23262d","#2f3b52","#5d5648","#1a1b1e","#7d776a"].map(lin),SKIN=["#7a4c2e","#a86f45","#c99870","#4a2f1f","#dcb08c","#8a5a38"].map(lin);
const PK=["manA","womanA","womanB"];
R.people=function(S){const T=THREE,mk=(k,n)=>{const g=R.geo(k);for(const a of["aTop","aLeg","aSkin"])g.setAttribute(a,new T.InstancedBufferAttribute(new Float32Array(n*3),3));g.setAttribute("aP",new T.InstancedBufferAttribute(new Float32Array(n*4),4));return inst(S,g,S.mt.ped,n,true);};
  S.pedM={real:1,k:PK.map(k=>mk(k,S.PD.n)),D:new T.Object3D(),blob:null};S.meM=mk("manA",1);const a=S.meM.geometry.attributes;a.aTop.array.set(lin("#6b3222"));a.aLeg.array.set(lin("#1f242e"));a.aSkin.array.set(SKIN[0]);};
R.placePeds=function(S){if(window.RWP&&(RWP.ready(S)||RWP.waiting(S))){S.pedM.k.forEach(m=>m.count=0);return;}const P=S.pedM,D=P.D,c=[0,0,0];for(const p of S.PD.list){const t=(p.kind*7+(p.id||0)*3)%3,m=P.k[t],i=c[t]++,sw=p.moving?Math.sin(p.ph)*0.46:0,y=RWS.heightAt(S.W,p.x,p.z)+(p._lx===Math.round(p.x*2)&&p._lz===Math.round(p.z*2)?p._ly:(p._lx=Math.round(p.x*2),p._lz=Math.round(p.z*2),p._ly=R.lift(S,p.x,p.z)));
    const s=0.94+0.1*hsh(p.kind,t+2);D.position.set(p.x,y-Math.abs(sw)*0.06,p.z);D.rotation.set(0,p.yaw,0);D.scale.set(s,s,s);D.updateMatrix();m.setMatrixAt(i,D.matrix);const a=m.geometry.attributes,q=(p.kind*5+t)|0;a.aTop.array.set(TOP[(q*3+1)%10],i*3);a.aLeg.array.set(LEG[(q*2)%5],i*3);a.aSkin.array.set(SKIN[(q+t)%6],i*3);a.aP.array[i*4]=sw;a.aP.array[i*4+1]=p.wave>0?-2.7+Math.sin(p.wave*14)*0.3:0;}
  P.k.forEach((m,i)=>{m.count=c[i];if(c[i]){m.instanceMatrix.needsUpdate=true;for(const a of["aTop","aLeg","aSkin","aP"])m.geometry.attributes[a].needsUpdate=true;}});};
R.poseWalker=function(S){const w=S.walk,m=S.meM;if(!m)return;const on=S.mode==="walk"&&w&&!(window.RWP&&RWP.ready(S)&&(S.wm.g.visible=false,1));m.count=on?1:0;if(!on)return;const G=S.wm.g;if(!G._r){G._r=1;G.children.forEach(o=>{if(!(o.material&&o.material.transparent))o.visible=false;});}
  const a=Math.min(1,w.v/1.8),run=w.v>3,sw=Math.sin(w.ph)*(run?0.85:0.5)*a,D=S.pedM.D;G.position.y+=S.wLift||0;D.position.copy(G.position);D.position.y-=Math.abs(sw)*0.07;D.rotation.set(run?0.12:0.02,w.yaw,-(w.lean||0)*0.6,"YXZ");D.scale.set(1,1,1);D.updateMatrix();D.rotation.order="XYZ";m.setMatrixAt(0,D.matrix);m.instanceMatrix.needsUpdate=true;const p=m.geometry.attributes.aP;p.array[0]=sw;p.needsUpdate=true;};

/* ---------- district extras: the landmark tower gets the same glass walls ---------- */
R.kitExtras=function(S,K,group){K.real=true;K.vols=L=>{const ch={},C={S,names:0,shops:R.shopNames(),at(){return m=>ch[m]||(ch[m]=Batch());}};L.forEach(v=>volume(C,Object.assign({seed:0.4,col:[1,1,1],gcol:[1,1,1]},v)));for(const m in ch)if(ch[m].i.length){const o=mesh(S,ch[m],m==="trim"?S.mt.vc:m==="sign"?S.mt.sign:S.mt.fc[m],{uv:m==="sign"||m==="trim"});o.castShadow=false;group.add(o);}};group.position.y=K.D.id==="ringroad"||K.D.id==="waterfront"?0:LIFT-0.02;};
R.stepDown=function(S){if(S.det===0)return false;S.det=0;S.RU.uDet.value=0;S.furnAt=null;return true;};
})();
