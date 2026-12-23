/* districts/downtown.js - "Skyline District" (job 1220-1212): Fable Tower, City Hall with its dome and plaza, the clock tower, roof clutter,
   street-name blades at the big crossings. Colliders for the landmarks live in rw_map.js (statics). Built in time slices (yield). */
RW.registerDistrict({id:"downtown",name:"Skyline District",*build(K){const c=K.col,vc=K.mt.vc,fac=K.mt.fac;
  // Fable Tower: square base, two setbacks, a stepped crown and a spire (about 320 m)
  const fx=100,fz=-195,glass=c("#6f8aa6"),frame=c("#d9dde2");
  if(K.real){K.vols([[24,0,150],[19,150,90],[14,240,45],[10,285,12],[7,297,10],[4.5,307,8]].map(([h,y,dy],i)=>({cx:fx,cz:fz,hx:h,hz:h,y,h:dy,tile:"glassA",ground:i===0,front:true,cor:0.35,par:1.4,belt:i<3?8:0,units:0,col:[0.95,1.0,1.05]})));K.box("mast",vc,fx,315,fz,0.6,36,0.6,frame);}
  else{const tw=K.geo("tower",K.std("#ffffff",0.25,0.35,{vertexColors:true}));
  [[24,0,150],[19,150,90],[14,240,45],[10,285,12],[7,297,10],[4.5,307,8]].forEach(([h,y,dy])=>K.box("tower",tw.mat,fx,y,fz,h,dy,h,glass));
  [[24.3,0],[19.3,150],[14.3,240]].forEach(([h,y])=>{for(let k=0;k<4;k++)K.box("tower",tw.mat,fx+[-1,1,-1,1][k]*h,y,fz+[-1,-1,1,1][k]*h,0.8,y===0?150:y===150?90:45,0.8,frame);});
  K.box("tower",tw.mat,fx,315,fz,0.6,36,0.6,frame);
  for(let y=6;y<300;y+=24)K.box("tower",tw.mat,fx,y,fz,y<150?24.2:y<240?19.2:14.2,0.5,y<150?24.2:y<240?19.2:14.2,frame);}
  // tower plaza: pale stone + planters
  K.box("plaza",vc,fx,0,fz,60,0.04,48,c("#cfc7b8"));for(const[a,b]of[[-42,-34],[42,-34],[-42,34],[42,34]]){K.box("plaza",vc,fx+a,0,fz+b,4,0.7,4,c("#8d8578"));}
  yield;
  // City Hall: colonnade, pediment, drum + dome, flag pole; plaza with a fountain in front (south)
  const hx=-100,hz=-88,stone=c("#e4dccd"),dark=c("#a89e8c");
  K.box("hall",vc,hx,0,hz,42,1.2,26,dark);K.box("hall",vc,hx,1.2,hz,40,17,24,stone);K.box("hall",vc,hx,18.2,hz,41,1.6,25,dark);
  for(let i=-7;i<=7;i++)K.cyl("hall",vc,hx+i*5,1.2,hz+25.5,0.9,16,stone,8);
  K.box("hall",vc,hx,19.8,hz+20,28,0.8,6,stone);
  K.cyl("hall",vc,hx,19.8,hz,13,9,stone,20);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;K.cyl("hall",vc,hx+Math.cos(a)*13.4,19.8,hz+Math.sin(a)*13.4,0.6,9,c("#f3ede2"),6);}
  const dome=new K.T.Mesh(new K.T.SphereGeometry(13.6,28,14,0,Math.PI*2,0,Math.PI/2),K.std("#7fa39a",0.35,0.55));dome.position.set(hx,28.8,hz);dome.castShadow=!K.low;K.mesh(dome);
  K.cyl("hall",vc,hx,42,hz,1.6,4,stone,10);K.cone("hall",vc,hx,46,hz,1.8,3,c("#7fa39a"),10);
  K.box("hall",vc,hx,0,hz+40,40,0.05,14,c("#d4ccbe"));K.cyl("hall",vc,hx,0,hz+40,6,0.7,c("#b9b0a1"),20);
  const fw=new K.T.Mesh(new K.T.CircleGeometry(5.4,24),K.std("#5e8fb3",0.1,0.3));fw.rotation.x=-Math.PI/2;fw.position.set(hx,0.72,hz+40);K.mesh(fw);
  K.cyl("hall",vc,hx,0.7,hz+40,0.5,3.2,stone,8);K.cyl("hall",vc,hx,3.9,hz+40,1.6,0.3,stone,12);
  yield;
  // clock tower on its square
  const cx=-300,cz=195;K.box("clock",vc,cx,0,cz,22,0.05,22,c("#cfc7b8"));K.box("clock",vc,cx,0,cz,7,40,7,c("#b98f6a"));K.box("clock",vc,cx,40,cz,7.6,8,7.6,c("#e8dfcf"));K.cone("clock",vc,cx,48,cz,6.5,12,c("#4f5b66"),4);
  const face=K.board("12",6,6,"#fbf7ee","#20242b");[[0,7.65,0],[0,-7.65,Math.PI],[7.65,0,Math.PI/2],[-7.65,0,-Math.PI/2]].forEach(([dx,dz,ry])=>{const m=face.clone();m.position.set(cx+dx,44,cz+dz);m.rotation.y=ry;K.mesh(m);});
  yield;
  // roof clutter on every tower
  const D=K.M.districts.find(d=>d.id==="downtown");K.roofs(D.blds,"tower");yield;
  // street-name blades at the arterial crossings
  const names={0:"Kora Avenue"};const fb="Fable Bay Boulevard";
  for(const z of [-390,-260,-130,0,130,260]){const s=K.board(z===0?fb:"Kora Avenue",4.6,0.6,"#1f6b4a","#ffffff");s.position.set(10,4.6,z+10);s.rotation.y=z===0?0:Math.PI/2;K.mesh(s);K.box("blade",vc,10,0,z+10,0.08,4.4,0.08,c("#3d4248"));}
  K.flush(true);}});
