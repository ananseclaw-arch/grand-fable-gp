/* districts/waterfront.js - "Harbour Walk" (job 1220-1212): boardwalk + quay walls + railings, Kora Bridge (two towers, cables, deck girder),
   the big wheel (turns once every 90 s), the lighthouse, a few moored boats, south-bank pavilions. Quay/railing colliders are in rw_map.js. */
RW.registerDistrict({id:"waterfront",name:"Harbour Walk",*build(K){const c=K.col,vc=K.mt.vc,R=K.M.river,B=K.M.koraBridge;
  // boardwalk on the north bank (between the drive and the quay) + lamp posts
  K.box("deck",vc,0,0,(732+R[1])/2,1200,K.real?0.17:0.08,(R[1]-732)/2,c(K.real?"#86705a":"#a47c55"));
  for(let x=-1190;x<1190;x+=K.real?0.8:3.2)K.box("deck",vc,x,K.real?0.17:0.08,(732+R[1])/2,K.real?0.018:0.04,K.real?0.004:0.01,(R[1]-732)/2,c(K.real?"#3a2c20":"#7d5c3d"));
  yield;K.drawRails();yield;
  // Kora Bridge: two towers (one per bank), suspension cables, deck sides + girder
  const steel=c("#e7e5df"),grey=c("#b8b6b0"),hw=B.hw;
  for(const tz of[R[1]+12,R[3]-12]){for(const s of[-1,1]){const y0=K.heightAt(0,tz);K.box("br",vc,s*(hw+1.2),-3,tz,1.1,y0+46,1.6,steel);}
    for(const y of[22,40])K.box("br",vc,0,K.heightAt(0,tz)+y,tz,hw+2.3,1.4,1.2,steel);}
  const top=K.heightAt(0,R[1]+12)+46;
  for(const s of[-1,1]){let prev=null;for(let z=B.z0;z<=B.z1+0.1;z+=10){const t1=R[1]+12,t2=R[3]-12;let y;if(z<t1)y=K.heightAt(s*0,z)+2+(top-2-K.heightAt(0,z))*Math.pow((z-B.z0)/(t1-B.z0),1.6);else if(z>t2)y=K.heightAt(0,z)+2+(top-2-K.heightAt(0,z))*Math.pow((B.z1-z)/(B.z1-t2),1.6);else{const u=(z-t1)/(t2-t1);y=top-(top-K.heightAt(0,(t1+t2)/2)-4)*(1-Math.pow(2*u-1,2));}
      const x=s*(hw+1.2);if(prev)K.seg("cab",vc,prev[0],prev[1],prev[2],x,y,z,0.25,c("#e8e4dc"));prev=[x,y,z];
      const yd=K.heightAt(0,z);if(y-yd>2.5)K.seg("cab",vc,x,yd+1,z,x,y,z,0.07,c("#e8e4dc"));}}
  for(let z=B.z0;z<B.z1;z+=10){const y=K.heightAt(0,z+5);const yl=Math.min(K.heightAt(0,z),K.heightAt(0,z+10),y);K.box("br",vc,0,yl-1.9,z+5,hw,1.5,5.05,grey);for(const s of[-1,1])K.box("br",vc,s*(hw+0.1),yl-1.9,z+5,0.2,K.real?1.5:1.6,5.05,steel);}
  yield;
  // the big wheel: a rotating group (tick below)
  const W0=K.M.pois.find(p=>p.id==="wheel"),T=K.T,g=new T.Group();g.name="rwWheel";g.position.set(W0.x,27,W0.z);
  const ring=new T.Mesh(new T.TorusGeometry(24,0.5,8,64),K.std("#f2f2f0",0.4,0.5)),ring2=ring.clone();ring.position.z=-1.2;ring2.position.z=1.2;g.add(ring,ring2);
  const spk=K.std("#dcdcdc",0.5,0.4),cab=[K.std("#ff8c00",0.5),K.std("#2f7fbf",0.5),K.std("#e8c230",0.5)];
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const sp=new T.Mesh(new T.CylinderGeometry(0.12,0.12,24,4),spk);sp.position.set(Math.cos(a)*12,Math.sin(a)*12,0);sp.rotation.z=a-Math.PI/2;g.add(sp);
    const cb=new T.Mesh(new T.BoxGeometry(2.4,2.2,2.4),cab[i%3]);cb.position.set(Math.cos(a)*24,Math.sin(a)*24-1.6,0);cb.userData.cab=1;g.add(cb);}
  K.mesh(g);for(const s of[-1,1]){K.seg("whb",vc,W0.x-14,0,W0.z+s*2,W0.x,27,W0.z+s*1.3,0.7,c("#cfcfcf"));K.seg("whb",vc,W0.x+14,0,W0.z+s*2,W0.x,27,W0.z+s*1.3,0.7,c("#cfcfcf"));}
  K.box("whb",vc,W0.x,0,W0.z,18,0.6,4,c("#8d8578"));
  yield;
  // lighthouse on the south bank (white with red bands), a lamp room and gallery
  const L=K.M.pois.find(p=>p.id==="lighthouse");K.cyl("lh",vc,L.x,0,L.z,8,1,c("#9a9080"),16);
  for(let i=0;i<6;i++)K.cyl("lh",vc,L.x,1+i*5,L.z,5.2-i*0.35,5,i%2?c("#c8322b"):c("#f4f1ea"),16);
  K.cyl("lh",vc,L.x,31,L.z,3.6,0.6,c("#2b2f36"),16);K.cyl("lh",vc,L.x,31.6,L.z,2.4,3,c("#ffe7a8"),12);K.cone("lh",vc,L.x,34.6,L.z,3,2.6,c("#c8322b"),12);
  // moored boats along the quays (simple hulls + cabins, bobbing is skipped)
  const hulls=[c("#f4f1ea"),c("#2f5fa8"),c("#c8402e")];for(let i=0;i<10;i++){const x=-1000+i*210+K.rng()*40,z=i%2?R[1]+9:R[3]-9;if(Math.abs(x)<40||Math.abs(x-420)<30)continue;
    K.box("boat",vc,x,-1.4,z,7,1.6,2.3,hulls[i%3],Math.PI/2);K.box("boat",vc,x+1,0.2,z,3,1.4,1.7,c("#e8e4dc"),Math.PI/2);}
  // south bank: a few low pavilions + palms of shade
  for(const x of[-900,-300,300,900]){K.box("pav",vc,x,0,1030,14,4,8,c("#e6dccb"));K.box("pav",vc,x,4,1030,15,0.5,9,c("#c8402e"));}
  const sign=K.board("Harbour Walk",9,1.2,"#1f6b4a","#ffffff");sign.position.set(-30,3.2,735);K.mesh(sign);K.box("pav",vc,-30,0,734.8,0.12,2.6,0.12,c("#3d4248"));
  K.flush(true);},
  tick(group,S,dt){const w=group.getObjectByName("rwWheel");if(!w)return;const r=S.rm?0:(Math.PI*2/90)*dt;w.rotation.z+=r;w.children.forEach(o=>{if(o.userData.cab)o.rotation.z=-w.rotation.z;});}});
