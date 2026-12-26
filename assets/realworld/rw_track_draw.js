/* rw_track_draw.js - how the race track looks in the city (job 1225-1516): the gate in the stadium wall, the car park, the sign at the road. Drawn with the pen of the city builder (rw_town_art.js); the only picture is one of the racing game's own posters. */
(function(){"use strict";
const A=window.RWTA,K=window.RWT2;if(!A||!K)return;const D=K.SITE,O={v:1},PI=Math.PI,G0=0.045;window.RWTKD=O;
O.kill=(S,G)=>{if(!G)return;S.scene.remove(G);G.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.userData.own){if(o.material.map)o.material.map.dispose();o.material.dispose();}});};
/* a board with something drawn on it */
function board(G,w,h,k,at,yaw,f,dim){const c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(h*k);const m=new THREE.CanvasTexture(c);m.anisotropy=8;const x=c.getContext("2d");f(x,c.width,c.height);const q=new THREE.MeshBasicMaterial({map:m,color:dim||0xc4c0b8});q.userData.lin=1;const M=new THREE.Mesh(new THREE.PlaneGeometry(w,h),q);M.userData.own=1;M.position.set(at[0],at[1],at[2]);M.rotation.y=yaw;G.add(M);(G.userData.lit||(G.userData.lit=[])).push([q,dim||0xc4c0b8]);return{M,x,c,m};}
const font=(x,s)=>{x.font="600 "+Math.round(s)+"px 'Avenir Next','Helvetica Neue',Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";};
const chk=(x,X,Y,n,r,s)=>{for(let j=0;j<r;j++)for(let i=0;i<n;i++){x.fillStyle=(i+j)%2?"#f3f0e8":"#15171b";x.fillRect(X+i*s,Y+j*s,s+0.5,s+0.5);}};
O.draw=function(S){const T=window.RW_TRACK.ui,G=new THREE.Group();G.name="rwTrack";const B=A.batches(),p=A.pen(B,[D.x,D.z],0),U=x=>x-D.x,V=z=>z-D.z,wh=[0.42,0.42,0.40],dk="#24282c",or="#ff8c00";
 const asph=(u0,v0,u1,v1)=>{const a=B("asph"),o=a.p.length/3;p.flat("asph",u0,v0,u1,v1,G0,[1,1,1]);const q=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],n=a.p.length/3-o;for(let i=0;i<n;i++){if(a.r)a.r.push(9,9);if(a.u){a.u[(o+i)*2]=q[i][0]/6;a.u[(o+i)*2+1]=q[i][1]/6;}}};
 asph(U(D.lot[0]),V(D.lot[1]),U(D.lot[2]),V(D.lot[3]));asph(U(D.fore[0]),V(D.fore[1]),U(D.fore[2]),V(D.lot[1]));
 // the way in over the pavement, and a kerb line on both sides of it
 {const w=D.way,y=0.165;p.flat("trim",U(w[0]-0.4),V(w[1]),U(w[2]-0.35),V(w[3]),y,"#8b8780");for(const z of[w[1],w[3]])p.box(U(w[0]-0.2),0,V(z)-0.12,U(w[2]-0.4),0.2,V(z)+0.12,"#b9b4a9");
  for(let i=0;i<3;i++){const x=1190.6-i*4.2;p.face("mark",[[U(x),G0+0.013,V(-159.2)],[U(x),G0+0.013,V(-156.8)],[U(x-1.6),G0+0.013,V(-158)]],[0,1,0],wh);}}
 // parking places
 for(const b of D.bays){const side=Math.abs(b[2])>1,a=1.6,e=2.5;if(side){for(const s of[-a,a])p.flat("mark",U(b[0]-e),V(b[1]+s)-0.05,U(b[0]+e),V(b[1]+s)+0.05,G0+0.012,wh);p.flat("mark",U(b[0]+e)-0.1,V(b[1]-a),U(b[0]+e),V(b[1]+a),G0+0.012,wh);}
  else{for(const s of[-a,a])p.flat("mark",U(b[0]+s)-0.05,V(b[1]-e),U(b[0]+s)+0.05,V(b[1]+e),G0+0.012,wh);p.flat("mark",U(b[0]-a),V(b[1]+e)-0.1,U(b[0]+a),V(b[1]+e),G0+0.012,wh);}}
 // a low wall in race colours round the open sides
 const wall=(x0,z0,x1,z1)=>{const lx=Math.abs(x1-x0)>Math.abs(z1-z0),n=Math.round((lx?x1-x0:z1-z0)/1.5);for(let i=0;i<n;i++){const q=i/n,r=(i+1)/n,c=i%2?"#e8e4da":"#b3261e";p.box(U(x0+(lx?(x1-x0)*q:0)),0,V(z0+(lx?0:(z1-z0)*q)),U(lx?x0+(x1-x0)*r:x1),0.42,V(lx?z1:z0+(z1-z0)*r),c);}};
 wall(1158.6,-140,1188.6,-139.7);wall(1191.2,-151,1191.5,-140);wall(1191.2,-171,1191.5,-165);wall(1179.2,-171.2,1191.2,-170.9);
 // tyre stacks by the way in, a ticket hut, flags
 for(const[x,z]of[[1190.4,-166.2],[1190.4,-150],[1178.6,-170.2]])for(let i=0;i<4;i++)p.round(U(x),V(z),[[0,i*0.24],[0.34,i*0.24],[0.4,0.12+i*0.24],[0.34,0.23+i*0.24],[0,0.23+i*0.24]],14,i===3?"#e8e4da":"#1a1c1e");
 for(const z of[-148.6,-153,-162.4]){const u=U(1159.4),v=V(z);p.post(u,v,0.07,0,7.2,"#cfd2d4",8,0.05);const n=8;for(let i=0;i<n;i++)for(let j=0;j<5;j++)p.box(u-0.02+Math.sin(i*0.8)*0.1,5.4+j*0.34,v+0.06+i*0.3,u+0.02+Math.sin(i*0.8)*0.1,5.4+(j+1)*0.34,v+0.06+(i+1)*0.3,z===-153?or:(i+j)%2?"#efece3":"#15171b");}
 // the sign at the road
 {const u=U(1189.9),v=V(-141.3);p.box(u-0.12,0,v-0.75,u+0.12,4.2,v-0.5,dk);p.box(u-0.12,0,v+0.5,u+0.12,4.2,v+0.75,dk);p.box(u-0.2,2.1,v-1.75,u+0.2,5.7,v+1.75,"#20262c");p.box(u-0.22,1.95,v-1.75,u+0.22,2.1,v+1.75,or,"glow");
  for(const s of[-1,1])board(G,3.3,3.4,110,[1189.9+s*0.215,3.9,-141.3],s*PI/2,(x,w,h)=>{x.fillStyle="#20262c";x.fillRect(0,0,w,h);chk(x,0,h-w/10*2,10,2,w/10);x.fillStyle="#fff";font(x,h*0.2);const L=T.sign.split(" ");L.forEach((t,i)=>x.fillText(t,w/2,h*(0.2+i*0.22),w*0.9));x.fillStyle="#ffb35c";font(x,h*0.105);x.fillText(T.sign2,w/2,h*0.62,w*0.9);});}
 // a poster of the racing game on the car park side
 {const u=U(1160),v=V(-157.5);p.box(u-0.14,0,v-3.0,u+0.14,3.9,v-2.75,dk);p.box(u-0.14,0,v+2.75,u+0.14,3.9,v+3.0,dk);p.box(u-0.16,1.0,v-3.25,u+0.16,4.75,v+3.25,"#20262c");const b=board(G,6.2,3.45,60,[1160.17,2.88,-157.5],PI/2,(x,w,h)=>{x.fillStyle="#2b3138";x.fillRect(0,0,w,h);});const im=new Image();im.onload=()=>{if(!b.M.parent)return;const k=Math.max(b.c.width/im.width,b.c.height/im.height);b.x.drawImage(im,(b.c.width-im.width*k)/2,(b.c.height-im.height*k)/2,im.width*k,im.height*k);b.m.needsUpdate=true;};im.src="assets/tracks/posters/gpcircuit.webp?v=1";}
 for(const[x,z]of[[1190.6,-169.6],[1176,-140.6]]){const u=U(x),v=V(z);p.post(u,v,0.1,0,7,"#2b2f33",8,0.07);p.box(u-0.9,6.9,v-0.2,u+0.9,7.05,v+0.2,"#2b2f33");p.box(u-0.8,6.84,v-0.15,u+0.8,6.9,v+0.15,"#ffe9c8","glow",1);}
 A.flush(S,B,G,true);
 // the gate stands at an angle in the round wall, so it is its own group
 const Q=new THREE.Group(),C=A.batches(),g=A.pen(C,[0,0],0),W=D.half,H=5.4;Q.name="rwTrackGate";Q.position.set(D.gate[0],0,D.gate[1]);Q.rotation.y=D.yaw;
 for(const s of[-1,1]){const a=s<0?-W-2.8:W,b=s<0?-W:W+2.8;g.box(a,0,-3.6,b,8.6,0.6,"#2b3036");g.box(a-0.08,8.6,-3.7,b+0.08,8.85,0.7,or);for(let j=0;j<12;j++)for(let i=0;i<4;i++)g.box(a+0.7*i,1.6+j*0.35,0.6,a+0.7*(i+1),1.6+(j+1)*0.35,0.63,(i+j)%2?"#efece3":"#15171b");g.box(a,0,0.6,b,0.9,0.75,"#b3261e");}
 g.box(-W,H,-3.6,W,8.6,0.5,"#20262c",0,1);g.box(-W,H-0.12,0.42,W,H,0.62,or,"glow",1);
 // the tunnel: floor, dark walls, two rows of lights and a grid in front
 g.box(-W,0,-3.62,W,H,-3.5,"#0d0f12");for(const s of[-1,1])g.face("trim",[[s*W,0,-3.6],[s*W,0,0.5],[s*W,H,0.5],[s*W,H,-3.6]],[-s,0,0],[0.03,0.035,0.04]);for(const u of[-2.6,0,2.6])g.box(u-0.6,H-0.1,-3,u+0.6,H-0.04,-2.8,"#ffe9c8","glow",1);
 {const a=C("asph"),o=a.p.length/3;g.flat("asph",-W,-3.6,W,3.2,G0+0.006,[1,1,1]);const n=a.p.length/3-o;for(let i=0;i<n;i++){if(a.r)a.r.push(9,9);}}
 for(let i=0;i<16;i++)for(let j=0;j<3;j++)g.flat("mark",-W+i*W/8,1.0+j*0.58,-W+(i+1)*W/8,1.0+(j+1)*0.58,G0+0.018,(i+j)%2?[0.62,0.62,0.6]:[0.02,0.02,0.02]);
 A.flush(S,C,Q,true);
 const R=board(Q,9,2.9,90,[0,7.05,0.52],0,(x,w,h)=>{x.fillStyle="#20262c";x.fillRect(0,0,w,h);chk(x,0,0,2,Math.ceil(h/(w/28)),w/28);chk(x,w-w/14,0,2,Math.ceil(h/(w/28)),w/28);x.fillStyle="#fff";font(x,h*0.44);x.fillText(T.sign,w/2,h*0.37,w*0.78);x.fillStyle="#ffb35c";font(x,h*0.23);x.fillText(T.sign2,w/2,h*0.76,w*0.7);});void R;
 G.userData.lit=G.userData.lit.concat(Q.userData.lit||[]);G.add(Q);S.scene.add(G);return G;};
/* the painted boards follow the light of the day */
O.light=function(S,G){if(!G||!S.life)return;const d=Math.max(S.life.dusk||0,S.life.night||0),k=1-0.42*d;if(G.userData.k===k)return;G.userData.k=k;for(const[m,c]of G.userData.lit||[])m.color.setHex(c).multiplyScalar(k);};
/* the map picture */
O.map=function(S){if(!S.mapImg)return;const x=S.mapImg.getContext("2d"),b=S.M.bounds,K2=S.mapK,L=D.lot;x.fillStyle="#6d727a";x.fillRect((L[0]-b[0])*K2,(L[1]-b[1])*K2,(D.way[2]-L[0])*K2,(L[3]-L[1])*K2);for(let i=0;i<6;i++){x.fillStyle=i%2?"#15171b":"#f3f0e8";x.fillRect((1160+i*2.5-b[0])*K2,(-171.5-b[1])*K2,2.5*K2,3*K2);}};
})();
