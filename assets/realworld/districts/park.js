/* districts/park.js - "Wise Lion Park" (job 1220-1212): paths, the bandstand, the Wise Lion statue at the gate, a lakeside boardwalk, flower beds.
   Trees come from the shared furniture pool (rw_sim world.furn). The lake + its stone rim are drawn by the engine. */
RW.registerDistrict({id:"park",name:"Wise Lion Park",*build(K){const c=K.col,vc=K.mt.vc,P=K.M.park;
  // gravel paths: a loop + cross paths (flat strips just above the grass)
  const path=c("#d8cdb4"),y=0.02;
  const strip=(x0,z0,x1,z1,w)=>{const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);K.box("path",vc,(x0+x1)/2,0,(z0+z1)/2,w/2,y,L/2,path,Math.atan2(dx,dz));};
  strip(-380,-540,380,-540,5);strip(-380,-1020,380,-1020,5);strip(-380,-540,-380,-1020,5);strip(380,-540,380,-1020,5);
  strip(-380,-780,-340,-780,4);strip(-60,-780,-14,-780,4);strip(14,-660,380,-920,4);strip(14,-900,380,-640,4);
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2,b=(i+1)/24*Math.PI*2,L=K.M.lake;strip(L.x+Math.cos(a)*(L.rx+9),L.z+Math.sin(a)*(L.rz+9),L.x+Math.cos(b)*(L.rx+9),L.z+Math.sin(b)*(L.rz+9),3.5);}
  yield;
  // flower beds
  const fl=[c("#e24a6a"),c("#f2b632"),c("#f07a2e"),c("#b04ad9")];for(let i=0;i<14;i++){const x=40+K.rng()*320,z=-560-K.rng()*440;K.box("bed",vc,x,0,z,3,0.35,1.6,c("#6b4a32"));K.box("bed",vc,x,0.35,z,2.8,0.25,1.4,fl[i%4]);}
  // bandstand at (200,-800): plinth, 8 posts, roof
  const bx=200,bz=-800,wht=c("#f1ede4");K.cyl("band",vc,bx,0,bz,7,0.8,c("#c9bfae"),8);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;K.cyl("band",vc,bx+Math.cos(a)*6.2,0.8,bz+Math.sin(a)*6.2,0.22,4.2,wht,6);}
  K.cyl("band",vc,bx,5,bz,7.4,0.4,wht,8);K.cone("band",vc,bx,5.4,bz,7.6,3.6,c("#3f7f74"),8);K.cyl("band",vc,bx,9,bz,0.2,1.2,c("#d9b44a"),6);
  yield;
  // the Wise Lion: a friendly sitting lion on a stone plinth (stylised: no teeth, no claws)
  const lx=-60,lz=-560,gold=K.std("#c9962e",0.38,0.65),st=c("#b7ad9c");K.box("lion",vc,lx,0,lz,4,2.4,4,st);K.box("lion",vc,lx,2.4,lz,4.4,0.3,4.4,c("#a39887"));
  const G=K.T;const L=new G.Group();L.position.set(lx,2.7,lz);
  const part=(geo,x,y,z,sx,sy,sz)=>{const m=new G.Mesh(geo,gold);m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);m.castShadow=!K.low;L.add(m);return m;};
  const sph=new G.SphereGeometry(1,18,12);part(sph,0,1.3,-0.4,1.1,1.25,1.6);part(sph,0,2.9,0.5,1.05,1.05,1.0);part(new G.TorusGeometry(1.1,0.55,10,20),0,2.9,0.35,1,1,0.8);
  part(sph,0,2.75,1.45,0.45,0.35,0.35);part(sph,0.55,3.75,0.4,0.28,0.32,0.18);part(sph,-0.55,3.75,0.4,0.28,0.32,0.18);
  for(const s of[-1,1]){part(new G.CylinderGeometry(0.32,0.36,1.7,10),s*0.55,0.85,0.9);part(sph,s*0.55,0.18,1.15,0.4,0.22,0.55);part(sph,s*1.0,0.6,-0.9,0.7,0.6,0.9);}
  part(new G.CylinderGeometry(0.15,0.12,2.2,8),0.9,0.3,-1.7,1,1,1).rotation.z=1.2;K.mesh(L);
  const eyeM=K.std("#2a2116",0.4,0.2);for(const s of[-1,1]){const e=new G.Mesh(new G.SphereGeometry(0.11,8,6),eyeM);e.position.set(lx+s*0.38,2.7+3.15,lz+1.42);K.mesh(e);}
  const plq=K.board("The Wise Lion",3.4,0.7,"#2a2f38","#f3e3b5");plq.position.set(lx,1.4,lz+4.05);K.mesh(plq);
  yield;
  // park benches along the loop + gate pillars on Kora Avenue
  for(let i=0;i<20;i++){const t=i/20;const x=-380+760*t,z=i%2?-546:-1014;K.box("bench",vc,x,0,z,0.9,0.45,0.28,c("#6b4a32"));K.box("bench",vc,x,0.45,z+(i%2?-0.25:0.25),0.9,0.45,0.05,c("#6b4a32"));}
  for(const s of[-1,1]){K.box("gate",vc,s*13,0,-522,0.9,4.2,0.9,c("#9a8f7c"));K.box("gate",vc,s*13,4.2,-522,1.1,0.4,1.1,c("#c9bfae"));}
  const gs=K.board("Wise Lion Park",8.4,1.1,"#1f6b4a","#ffffff");gs.position.set(0,6.2,-521.4);K.mesh(gs);K.box("gate",vc,0,5.5,-522,12.2,0.25,0.25,c("#3d4248"));
  K.flush(true);}});
