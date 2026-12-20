/* districts/ringroad.js - the Ring Road (job 1220-1212): concrete centre barrier, river bridges (beam decks on piers + railings), tall lights,
   overhead signs with made-up destinations. Barrier/railing colliders are in rw_map.js. */
RW.registerDistrict({id:"ringroad",name:"Ring Road",*build(K){const c=K.col,vc=K.mt.vc,W=K.W,R=K.M.river;
  K.drawRails();yield;
  const ring=W.edges.filter(e=>e.cls==="hwy");const RL=RWS.ringLoop(W),P=RL.P;
  // beam bridges where the ring crosses the river: a deck slab + piers
  for(let s=0;s<P.len;s+=8){const q=RWS.pathAt(P,s);if(q.z<R[1]-6||q.z>R[3]+6)continue;const yaw=Math.atan2(q.dx,q.dz);K.box("rbr",vc,q.x,-1.3,q.z,14,1.28,4.1,c("#a9a59c"),yaw+Math.PI/2);
    if(Math.round(s/8)%4===0)for(const o of[-8,0,8])K.box("rbr",vc,q.x-q.dz*o,-3.3,q.z+q.dx*o,1.1,2.1,1.1,c("#8e8a82"));}
  yield;
  // tall lights every 60 m on both outer edges
  let k=0;for(let s=0;s<P.len;s+=60){const q=RWS.pathAt(P,s);for(const side of[-1,1]){const o=side*14.6,x=q.x-q.dz*o,z=q.z+q.dx*o;K.box("pole",vc,x,0,z,0.14,11,0.14,c("#6d737a"));
      K.seg("pole",vc,x,11,z,x+q.dz*side*2.2,11.4,z-q.dx*side*2.2,0.16,c("#6d737a"));K.box("lamp",K.mt.lampHead,x+q.dz*side*2.4,11.1,z-q.dx*side*2.4,0.4,0.15,0.25);}if(++k%40===0)yield;}
  yield;
  // overhead signs (green, made-up places) on the four straights, one per direction
  const signs=[[-300,-1200,"Downtown  ·  Kora Avenue",0],[1500,-300,"Grand Fable Stadium",1],[300,1200,"Harbour Walk  ·  Kora Bridge",2],[-1500,300,"Wise Lion Park  ·  Lantern Quarter",3]];
  for(const[x,z,txt]of signs){const lp=RWS.ringProject(W,x,z,null),q=RWS.pathAt(P,lp.s);const yaw=Math.atan2(q.dx,q.dz);
    for(const side of[-1,1])K.box("gan",vc,q.x-q.dz*side*14.2,0,q.z+q.dx*side*14.2,0.35,8.2,0.35,c("#9aa1a8"));
    K.box("gan",vc,q.x,7.6,q.z,14.4,0.5,0.35,c("#9aa1a8"),yaw+Math.PI/2);
    for(const side of[-1,1]){const b=K.board(txt,10,2,"#1f6b4a","#ffffff");const ox=side*6.5;b.position.set(q.x-q.dz*ox,6.2,q.z+q.dx*ox);b.rotation.y=yaw+Math.PI;K.mesh(b);
      const b2=b.clone();b2.position.set(q.x-q.dz*ox-q.dx*0.4,6.2,q.z+q.dx*ox-q.dz*0.4);b2.rotation.y=yaw;b2.visible=false;}}
  yield;
  K.flush(false);}});
