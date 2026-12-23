/* districts/midtown.js - "Lantern Quarter" (job 1220-1212): shop fronts with striped awnings + name boards (the made-up GP_SHOPS names, already
   checked against real chains), roof water tanks, and Grand Fable Stadium (a bowl, no team names). One text atlas = one draw for every board. */
RW.registerDistrict({id:"midtown",name:"Lantern Quarter",*build(K){const c=K.col,vc=K.mt.vc;
  const D=K.M.districts.find(d=>d.id==="midtown");const shops=(typeof GP_SHOPS!=="undefined"?GP_SHOPS:["Papaya Mart","Star Scoop","Zuzu Toys","Baobab Bakery"]).concat(["Lantern Hall","Kora Corner Cafe"]);
  const A=K.atlas(shops,["#1f6b4a","#8a2f2f","#2b4f8a","#6b4a7a","#a8641e","#2f6f6f"],"#ffffff",256,64);
  const aw=[c("#c8402e"),c("#2f7d5b"),c("#2f5fa8"),c("#d29a1e"),c("#7a4f9a")],stripe=c("#f4efe4");
  let k=0;
  if(!K.real)for(const b of D.blds){const[cx,cz,w,d,h]=b;if(h>60)continue;   // the real city builds its own shopfronts, awnings and names
    // shop front on the face that looks at the nearest street (north or south side of the block)
    const faces=[[0,d/2,0],[0,-d/2,Math.PI]];
    for(const[fx,fz,ry]of faces){const z=cz+fz,sgn=Math.sign(fz);if(K.rng()<0.35)continue;const n=Math.max(1,Math.floor(w/14));
      for(let i=0;i<n;i++){const x=cx-w/2+(i+0.5)*w/n,ww=Math.min(11,w/n-2);const col=aw[(k+i)%aw.length];
        // awning: a sloped slab with 2 stripes
        K.box("awn",vc,x,3.3,z+sgn*0.9,ww/2,0.18,0.95,col,0);K.box("awn",vc,x,3.31,z+sgn*0.9,ww/2*0.98,0.18,0.25,stripe,0);
        if(i%2===0){const si=(k++)%shops.length,uv=A.uv(si),y0=4.0,y1=5.1,zz=z+sgn*0.06;
          if(sgn>0)K.quadUV("brd",A.mat,[x-ww/2,y0,zz],[x+ww/2,y0,zz],[x+ww/2,y1,zz],[x-ww/2,y1,zz],[0,0,1],uv);
          else K.quadUV("brd",A.mat,[x+ww/2,y0,zz],[x-ww/2,y0,zz],[x-ww/2,y1,zz],[x+ww/2,y1,zz],[0,0,-1],uv);}}}
    if(k%40===0)yield;}
  yield;K.roofs(D.blds,"tank");yield;
  // Grand Fable Stadium: oval bowl of stand segments, a pitch, roof ring on masts, a name band (no teams)
  const S=K.M.stadium,seg=36,conc=c("#cfcac0"),seat=[c("#2f6fb0"),c("#e9e4d8")];
  const pitch=new K.T.Mesh(new K.T.CircleGeometry(1,40),K.mat("#4f8f3a"));pitch.scale.set(S.rx-14,S.rz-14,1);pitch.rotation.x=-Math.PI/2;pitch.position.set(S.x,0.05,S.z);K.mesh(pitch);
  for(let i=0;i<seg;i++){const a=(i+0.5)/seg*Math.PI*2,x=S.x+Math.cos(a)*(S.rx+8.5),z=S.z+Math.sin(a)*(S.rz+8.5),ry=Math.atan2(Math.cos(a)*S.rz,Math.sin(a)*S.rx);
    const segLen=2*Math.PI*Math.sqrt((S.rx*S.rx+S.rz*S.rz)/2)/seg*0.55;
    for(let t=0;t<5;t++){const r=1-t*0.035;K.box("stand",vc,S.x+Math.cos(a)*(S.rx+5)*r,t*4.2,S.z+Math.sin(a)*(S.rz+5)*r,segLen*r,4.2,3.2,t%2?seat[0]:seat[1],ry);}
    K.box("stand",vc,x,0,z,segLen+0.4,22,1.2,conc,ry);
    if(i%4===0){K.box("stand",vc,S.x+Math.cos(a)*(S.rx+9.6),0,S.z+Math.sin(a)*(S.rz+9.6),0.6,30,0.6,c("#9aa1a8"),ry);}
    K.box("stand",vc,S.x+Math.cos(a)*(S.rx-4),28,S.z+Math.sin(a)*(S.rz-4),segLen*0.92,0.6,7,c("#eef0f2"),ry);
    if(i%6===0)yield;}
  for(const[a,ry]of[[0,Math.PI/2],[Math.PI,-Math.PI/2]]){const b=K.board("GRAND FABLE STADIUM",30,3,"#1b2030","#ffd9ad");b.position.set(S.x+Math.cos(a)*(S.rx+9.3),16,S.z);b.rotation.y=ry;K.mesh(b);}
  K.flush(true);}});
