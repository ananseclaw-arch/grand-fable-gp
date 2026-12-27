/* rw_hero_draw.js - the places of the characters in the city (job 1226-1724): court, workshop, stage, ranger hut, tower entrance, market stall, and the things on the park trail.
   Drawn with the pen of the city builder (rw_town_art.js), so they have the same light, shadow and materials as every building. Where they stand is in rw_hero_pack.js (place.site). */
(function(G0){"use strict";
const PI=Math.PI,O={v:1};G0.RWHD=O;
/* half width (u) and half depth (v) of the ground each one needs, and what is solid there: [u,v,half,half] */
const K={court:{w:6.2,d:5.6,s:[[0,-5.0,0.35,0.35],[4.9,-4.6,0.9,0.4]]},
 shed:{w:4.6,d:3.4,s:[[0,-2.95,4.4,0.2],[-4.25,-0.6,0.2,2.4],[4.25,-0.6,0.2,2.4],[0,-2.2,2.6,0.5]]},
 stage:{w:7.2,d:4.0,s:[[0,-0.6,5.8,3.0],[-6.5,1.4,0.6,0.7],[6.5,1.4,0.6,0.7]]},
 hut:{w:4.4,d:4.2,s:[[0,-1.2,2.8,2.1],[-2.6,2.0,0.12,0.12],[2.6,2.0,0.12,0.12],[3.9,2.6,0.35,0.35]]},
 office:{w:4.8,d:3.2,s:[[-3.2,1.5,0.2,0.2],[3.2,1.5,0.2,0.2],[-4.2,-0.2,0.5,1.3],[4.2,-0.2,0.5,1.3]]},
 stall:{w:3.8,d:2.8,m:0.6,s:[[0,0.1,2.6,0.9],[-3.1,1.6,0.5,0.5]]}};
O.KIND=K;
const uv=(p,x,z)=>{const a=p.t*PI/2,s=Math.round(Math.sin(a)),k=Math.round(Math.cos(a)),dx=x-p.x,dz=z-p.z;return[dx*k-dz*s,dx*s+dz*k];},wo=(p,u,v)=>{const a=p.t*PI/2,s=Math.round(Math.sin(a)),k=Math.round(Math.cos(a));return[p.x+u*k+v*s,p.z-u*s+v*k];};
O.wo=wo;O.inside=(p,x,z,m)=>{const q=uv(p,x,z),k=K[p.k];return Math.abs(q[0])<k.w+(m||0)&&Math.abs(q[1])<k.d+(m||0);};
const sites=O.sites=PK=>(PK.HEROES||[]).map(h=>h.place.site).filter(Boolean);
/* the ground is kept free and the walls are solid: for cars, walkers and everybody on the pavement */
O.plots=PK=>W=>{const L=sites(PK),R=G0.RWS,keep=(x,z,m)=>L.some(p=>O.inside(p,x,z,0.5+(m||0)));for(const o of W.statics.slice())if((o.tag==="tree"||o.tag==="pole"||o.tag==="prop")&&o.t===1&&keep(o.x,o.z)&&!W.sigHeads.some(h=>h.px===o.x&&h.pz===o.z))R.rmStatic(W,o);W.furn=W.furn.filter(f=>f.far||!keep(f.x,f.z));if(W.reserve)W.reserve.push(keep);
 for(const p of L)for(const[u,v,a,b]of K[p.k].s){const q=wo(p,u,v);p.t&1?W.addBox(q[0],q[1],b,a,0,"lm"):W.addBox(q[0],q[1],a,b,0,"lm");}W.hs=L;};

/* on foot beside one of these places the camera comes in front of the wall instead of looking at it from behind. Everywhere else: exactly as before */
const ray=(L,w,cy,d)=>{const dx=-Math.sin(cy),dz=-Math.cos(cy);let best=d;for(const p of L)for(let s=0.2;s<best+0.3;s+=0.15){const q=uv(p,w.x+dx*s,w.z+dz*s),m=K[p.k].m||0.22;if(K[p.k].s.some(b=>b[2]*b[3]>0.2&&Math.abs(q[0]-b[0])<b[2]+m&&Math.abs(q[1]-b[1])<b[3]+m)){best=Math.max(0.5,s-0.2);break;}}return best;};
O.camBad=(S,c)=>{const w=S.walk,A=S.W&&S.W.hs;if(!A)return false;const L=A.filter(p=>Math.abs(p.x-w.x)<14&&Math.abs(p.z-w.z)<14),d=Math.hypot(c.x-w.x,c.z-w.z);return L.length>0&&d>0.6&&d<9&&ray(L,w,Math.atan2(w.x-c.x,w.z-c.z),d)<d-0.25;};
O.camD=(S,d,dt)=>{const w=S.walk,A=S.W&&S.W.hs;if(!A)return d;const L=A.filter(p=>Math.abs(p.x-w.x)<14&&Math.abs(p.z-w.z)<14);if(!L.length)return d;let b=ray(L,w,S.cy,d);if(b<2.8&&!S.camDrag){for(let o=0.15;o<3.1;o+=0.15){const l=ray(L,w,S.cy+o,d)>=3.2,r=ray(L,w,S.cy-o,d)>=3.2;if(l||r){const k=l&&r?(S.camS||1):l?1:-1;S.camS=k;S.cy+=k*Math.min(o,Math.max(dt*5,o*dt*9));break;}}b=ray(L,w,S.cy,d);}return b;};

/* a board with words on it */
function board(G,p,u,y,v,w,h,k,f,o){o=o||{};const c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(h*k);const m=new THREE.CanvasTexture(c);m.anisotropy=8;const x=c.getContext("2d");x.textAlign="center";x.textBaseline="middle";f(x,c.width,c.height);const col=o.lit?0xffffff:0xc4c0b8,q=new THREE.MeshBasicMaterial({map:m,color:col});q.userData.lin=1;const M=new THREE.Mesh(new THREE.PlaneGeometry(w,h),q),a=p.W(u,v);M.userData.own=1;M.position.set(a[0],y,a[1]);M.rotation.y=p.t*PI/2+(o.back?PI:0);G.add(M);if(!o.lit)G.userData.lit.push([q,col]);return M;}
const fnt=(x,s,b)=>{x.font=(b||700)+" "+Math.round(s)+"px 'Avenir Next','Helvetica Neue',Arial,sans-serif";};
const sign=(G,p,u,y,v,w,h,txt,bg,ink,o)=>board(G,p,u,y,v,w,h,100,(x,W,H)=>{x.fillStyle=bg;x.fillRect(0,0,W,H);x.fillStyle=ink;fnt(x,H*0.52);x.fillText(txt,W/2,H*0.53,W*0.92);},o);
const WOOD="#9a6b3f",DARK="#23272c",STEEL="#7d858e",WHITE="#e9e6de";
const ART={
 court(p,G,h){const m="mark",wh=[0.72,0.72,0.70],fl="#b5562f",key="#2c4a6e";p.flat("trim",-6,-5.4,6,5.4,0.175,fl);p.flat("trim",-2.4,-5.4,2.4,0.4,0.182,key);const ln=(a,b,c,d)=>p.flat(m,a,b,c,d,0.19,wh);for(const s of[-1,1])ln(s*6-0.05,-5.4,s*6+0.05,5.4);ln(-6,-5.45,6,-5.35);ln(-6,5.35,6,5.45);for(const s of[-1,1])ln(s*2.4-0.05,-5.4,s*2.4+0.05,0.4);ln(-2.4,0.35,2.4,0.45);p.disc(m,0,0.4,1.8,0.191,wh,1.7);
  // the ring on its post
  p.post(0,-5.0,0.13,0.17,3.3,DARK,12,0.11);p.bar([0,3.2,-5.0],[0,3.75,-3.95],0.14,DARK);p.box(-0.92,2.95,-3.95,0.92,4.05,-3.88,WHITE,"trim",1);for(const[a,b,c,d]of[[-0.92,2.95,0.92,3.02],[-0.92,3.98,0.92,4.05],[-0.92,2.95,-0.85,4.05],[0.85,2.95,0.92,4.05],[-0.3,3.2,-0.24,3.65],[0.24,3.2,0.3,3.65],[-0.3,3.62,0.3,3.68],[-0.3,3.2,0.3,3.26]])p.box(a,b,-3.88,c,d,-3.865,"#c43a26");
  const R=0.24,N=14,zc=-3.55;for(let i=0;i<N;i++){const a=i/N*2*PI,b=(i+1)/N*2*PI;p.bar([Math.cos(a)*R,3.12,zc+Math.sin(a)*R],[Math.cos(b)*R,3.12,zc+Math.sin(b)*R],0.035,"#e4581f");if(i%2===0){p.bar([Math.cos(a)*R,3.11,zc+Math.sin(a)*R],[Math.cos(a+0.45)*R*0.6,2.66,zc+Math.sin(a+0.45)*R*0.6],0.014,WHITE);p.bar([Math.cos(a)*R,3.11,zc+Math.sin(a)*R],[Math.cos(a-0.45)*R*0.6,2.66,zc+Math.sin(a-0.45)*R*0.6],0.014,WHITE);}}p.box(-0.06,3.09,-3.87,0.06,3.15,-3.78,"#e4581f");
  // ball rack and bench
  for(const y of[0.42,0.85])p.box(4.1,y,-4.9,5.7,y+0.05,-4.45,STEEL);for(const u of[4.1,5.65])p.box(u,0.17,-4.9,u+0.05,1.1,-4.45,DARK);for(const y of[0.59,1.02])for(let i=0;i<5;i++)p.round(4.32+i*0.29,-4.67,[[0,y-0.12],[0.085,y-0.085],[0.12,y],[0.085,y+0.085],[0,y+0.12]],10,"#d5702a");
  p.box(-5.8,0.55,-3.6,-5.35,0.62,-0.6,WOOD);for(const v of[-3.3,-0.9])p.box(-5.7,0.17,v-0.05,-5.45,0.55,v+0.05,DARK);
  for(const s of[-1,1])p.post(s*2.0,-5.3,0.05,0.17,5.1,DARK,8);sign(G,p,0,4.75,-5.24,4.6,0.9,h.place.name,h.col,"#fff");sign(G,p,0,4.75,-5.36,4.6,0.9,h.place.name,h.col,"#fff",{back:1});},
 shed(p,G,h){const w="#2f5f8f",y=3.6;p.box(-4.4,0.15,-3.1,4.4,y,-2.8,w);p.box(-4.4,0.15,-3.1,-4.1,y,1.8,w);p.box(4.1,0.15,-3.1,4.4,y,1.8,w);p.flat("trim",-4.1,-2.8,4.1,1.8,0.18,"#8d8a84");p.gable(-4.4,-3.1,4.4,1.8,y,1.5,"u","#3b4046",w,0.45);p.box(-4.4,3.0,1.55,4.4,y,1.8,"#e2a72e");p.box(-4.1,2.86,-2.75,4.1,2.92,1.5,"#d9d5cc","trim",1);
  // bench, vice, tools on the wall
  p.box(-2.6,0.98,-2.7,2.6,1.1,-1.7,WOOD);for(const u of[-2.4,2.3])p.box(u,0.18,-2.6,u+0.12,0.98,-1.8,DARK);p.box(-3.6,1.35,-2.8,3.6,2.65,-2.77,"#c9b48b");for(let i=0;i<9;i++){const u=-3.2+i*0.8;p.box(u-0.03,1.6,-2.76,u+0.03,2.25,-2.72,i%2?STEEL:"#b3552b");p.box(u-(i%3?0.12:0.07),2.25,-2.76,u+(i%3?0.12:0.07),2.4,-2.72,STEEL);}
  for(const u of[-2.2,0,2.2])p.box(u-0.7,2.8,-0.6,u+0.7,2.86,-0.4,"#fff0cf","glow",1);
  // half-made rover on the bench, wheels on the floor
  p.box(-0.5,1.28,-2.4,0.5,1.5,-2.0,"#3f8ed0");for(const u of[-0.38,0.38])for(const v of[-2.45,-1.95])p.round(u,v,[[0,1.1],[0.14,1.12],[0.14,1.32],[0,1.34]],12,DARK);p.box(0.28,1.5,-2.24,0.32,1.75,-2.18,WHITE);p.box(0.2,1.75,-2.3,0.42,1.87,-2.12,WHITE);
  for(let i=0;i<3;i++)p.round(-3.4,0.9,[[0.12,0.18+i*0.2],[0.36,0.18+i*0.2],[0.42,0.28+i*0.2],[0.36,0.37+i*0.2],[0.12,0.37+i*0.2]],16,"#1c1f23");p.box(2.9,0.18,0.2,3.9,0.85,1.0,"#c0492f");p.box(2.85,0.85,0.15,3.95,0.92,1.05,DARK);
  sign(G,p,0,3.3,1.815,5.6,0.52,h.place.name,"#1c2733","#ffd27a");},
 stage(p,G,h){const y=1.0;p.box(-5.8,0.15,-3.6,5.8,y,2.4,"#2a2f38");p.flat("trim",-5.8,-3.6,5.8,2.4,y+0.005,"#6b5237");for(let i=0;i<24;i++)p.box(-5.8+i*0.4833,y-0.5,2.4,-5.8+(i+0.5)*0.4833,y-0.42,2.43,"#ffd27a","glow");p.box(-5.8,y-0.12,2.4,5.8,y,2.46,"#e2a72e");
  // roof on four trusses
  for(const u of[-5.6,5.6])for(const v of[-3.4,2.2]){for(const a of[-0.14,0.14])for(const b of[-0.14,0.14])p.bar([u+a,y,v+b],[u+a,6.1,v+b],0.05,STEEL);for(let k=0;k<8;k++)p.bar([u-0.14,y+k*0.63,v+0.14],[u+0.14,y+(k+1)*0.63,v+0.14],0.035,STEEL);}p.box(-6.3,6.1,-4.0,6.3,6.35,2.9,"#20252c","trim",1);p.box(-6.35,6.05,2.86,6.35,6.6,3.0,h.col);
  for(let i=0;i<7;i++){const u=-4.8+i*1.6;p.round(u,1.9,[[0.05,6.1],[0.16,5.9],[0.18,5.66]],10,DARK);p.disc("glow",u,1.9,0.16,5.655,"#ffe2b0");p.box(u-0.13,5.64,1.77,u+0.13,5.66,2.03,["#ffd27a","#ff9ec4","#9fd4ff"][i%3],"glow",1);}
  // back wall, a big screen
  p.box(-5.4,y,-3.6,5.4,5.9,-3.5,"#14171c");board(G,p,0,3.75,-3.44,7.4,3.1,80,(x,W,H)=>{const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,"#2b1a4e");g.addColorStop(0.5,"#b3417a");g.addColorStop(1,"#f0a23c");x.fillStyle=g;x.fillRect(0,0,W,H);x.fillStyle="rgba(255,255,255,.16)";for(let i=0;i<30;i++){const a=Math.abs(Math.sin(i*1.7)+Math.sin(i*0.6))*H*0.24+8;x.fillRect(W*(i+0.2)/30,H*0.86-a,W*0.6/30,a);}x.fillStyle="#fff";fnt(x,H*0.27,800);x.fillText(h.place.name,W/2,H*0.4,W*0.9);},{lit:1});
  // drums, a stand, keys, speakers
  const C="#b3261e";p.round(0,-2.0,[[0,y],[0.4,y],[0.4,y+0.45],[0,y+0.45]],18,C);for(const s of[-1,1]){p.round(s*0.62,-1.5,[[0,y+0.45],[0.22,y+0.45],[0.22,y+0.72],[0,y+0.72]],14,C);p.post(s*0.62,-1.5,0.03,y,y+0.45,STEEL,6);p.post(s*0.95,-2.1,0.02,y,y+1.25,STEEL,6);p.round(s*0.95,-2.1,[[0,y+1.27],[0.27,y+1.22],[0,y+1.24]],16,"#d8a83c");}
  p.post(0,1.2,0.16,y,y+0.03,DARK,14);p.post(0,1.2,0.018,y,y+1.45,STEEL,8);p.round(0,1.24,[[0,y+1.42],[0.05,y+1.47],[0.05,y+1.55],[0,y+1.6]],10,DARK);p.box(2.4,y+0.9,-0.4,4.0,y+1.02,0.05,DARK);p.box(2.45,y+1.02,-0.12,3.95,y+1.03,0.03,WHITE);for(const u of[2.7,3.7]){p.bar([u-0.3,y,-0.17],[u+0.3,y+0.9,-0.17],0.05,STEEL);}
  for(const s of[-1,1]){for(let k=0;k<3;k++){p.box(s*6.5-0.5,0.15+k*1.0,0.9,s*6.5+0.5,1.1+k*1.0,1.9,"#17191d");for(const[dy,r]of[[0.32,0.3],[0.76,0.13]])p.box(s*6.5-r,0.15+k*1.0+dy-r*0.8,1.9,s*6.5+r,0.15+k*1.0+dy+r*0.8,1.915,"#3a3f47");}}
  for(let i=0;i<3;i++)p.box(-5.0,0.15,2.4+(2-i)*0.32,-3.8,0.15+(i+1)*0.27,2.72+(2-i)*0.32,"#3a3f47");},
 hut(p,G,h){const w="#7a5230",y=2.75;p.box(-3.4,0.05,-3.5,3.4,0.22,2.5,"#8f8878");p.box(-2.8,0.2,-3.3,2.8,y,0.9,w);for(let i=0;i<9;i++){const q=0.34+i*0.27;p.bar([-2.95,q,0.93],[2.95,q,0.93],0.16,i%2?"#87603a":"#94693f");for(const s of[-1,1])p.bar([s*2.83,q,-3.4],[s*2.83,q,1.0],0.16,i%2?"#87603a":"#94693f");}
  p.gable(-2.8,-3.3,2.8,2.1,y,1.5,"u","#3f5a3c",w,0.5);for(const s of[-1,1])p.post(s*2.6,2.0,0.1,0.2,y+0.05,"#5f3f24",8);p.box(-0.5,0.22,1.0,0.5,2.25,1.07,"#3f5a3c");p.round(0.34,1.1,[[0,1.15],[0.045,1.2],[0,1.25]],8,"#e2c26a");
  for(const s of[-1,1]){p.box(s*1.7-0.55,1.05,1.0,s*1.7+0.55,1.95,1.05,"#e9e2d0");p.box(s*1.7-0.46,1.12,1.05,s*1.7+0.46,1.88,1.06,"#ffdf9e","glow");p.box(s*1.7-0.03,1.12,1.06,s*1.7+0.03,1.88,1.08,"#e9e2d0");p.box(s*1.7-0.62,0.86,1.02,s*1.7+0.62,1.03,1.26,"#5f3f24");for(let i=0;i<5;i++)p.round(s*1.7-0.44+i*0.22,1.14,[[0,1.02],[0.09,1.08],[0.07,1.18],[0,1.22]],8,["#d8453a","#e8b93a","#d86fa6"][i%3]);}
  // sign, trail board, a water pump with a bucket
  sign(G,p,0,2.62,2.13,2.9,0.5,h.place.name,"#2f5a34","#fff3d6");p.box(-1.5,2.35,2.06,1.5,2.89,2.115,"#5f3f24");p.box(3.75,0.05,2.45,4.05,1.05,2.75,"#2f6b45");p.bar([3.9,0.95,2.6],[3.9,0.95,3.0],0.09,"#2f6b45");p.bar([3.9,1.05,2.6],[3.9,1.4,2.2],0.06,"#c9a23a");p.round(3.9,3.0,[[0.13,0.05],[0.18,0.36],[0.16,0.36],[0.12,0.12],[0,0.12]],14,STEEL);
  p.post(-3.9,2.7,0.06,0.05,1.9,"#5f3f24",8);p.box(-4.35,1.15,2.76,-3.45,1.75,2.8,"#5f3f24");board(G,p,-3.9,1.45,2.81,0.82,0.52,160,(x,W,H)=>{x.fillStyle="#2f5a34";x.fillRect(0,0,W,H);x.fillStyle="#fff3d6";fnt(x,H*0.42);x.fillText("Trail",W*0.42,H*0.52);x.beginPath();x.moveTo(W*0.76,H*0.28);x.lineTo(W*0.93,H*0.5);x.lineTo(W*0.76,H*0.72);x.fill();});},
 office(p,G,h){p.flat("trim",-1.5,-3.0,1.5,3.1,0.178,"#8e1f2c");for(const s of[-1,1])p.flat("trim",s*1.5-(s>0?0.08:0),-3.0,s*1.5+(s<0?0.08:0),3.1,0.182,"#d8b25a");for(const s of[-1,1]){p.post(s*3.2,1.5,0.16,0.15,3.9,"#c9a55a",16);p.round(s*3.2,1.5,[[0.26,0.15],[0.26,0.35],[0.18,0.42]],16,"#a8873f");}
  p.box(-4.1,3.9,-3.1,4.1,4.3,2.1,"#1d2229","trim",1);p.box(-4.15,4.3,-3.1,4.15,4.38,2.15,"#c9a55a");for(let i=0;i<4;i++)p.box(-2.8+i*1.6,3.86,-0.6,-2.0+i*1.6,3.9,0.0,"#ffe9c8","glow",1);sign(G,p,0,4.1,2.12,5.4,0.36,h.place.name.replace(/ office$/i,"").toUpperCase(),"#1d2229","#f0cf82");
  // glass doors, flower boxes, a rope on gold posts
  p.box(-2.2,0.17,-3.1,2.2,3.7,-3.0,"#0f1419");p.face("glaz",[[-2.1,0.2,-2.96],[2.1,0.2,-2.96],[2.1,3.6,-2.96],[-2.1,3.6,-2.96]],[0,0,1],[0.75,0.85,0.9]);for(const u of[-2.15,-1.05,0,1.05,2.15])p.box(u-0.04,0.17,-2.98,u+0.04,3.7,-2.92,"#c9a55a");for(const s of[-1,1])p.box(s*0.16-0.02,1.1,-2.92,s*0.16+0.02,1.9,-2.84,"#e9d9a8");
  for(const s of[-1,1]){p.box(s*4.2-0.5,0.15,-1.5,s*4.2+0.5,0.85,1.1,"#3a3f45");for(let i=0;i<7;i++){const v=-1.25+i*0.37;p.round(s*4.2+(i%2?0.12:-0.12),v,[[0.05,0.85],[0.28,1.05],[0.24,1.35],[0,1.5]],9,i%3?"#3d6b3a":"#4f7f42");}
   for(const v of[2.7,1.9]){p.post(s*1.9,v,0.12,0.17,0.2,"#c9a55a",12);p.post(s*1.9,v,0.025,0.2,1.0,"#c9a55a",8);p.round(s*1.9,v,[[0,1.0],[0.05,1.04],[0,1.09]],8,"#c9a55a");}p.bar([s*1.9,0.92,2.7],[s*1.9,0.78,2.3],0.045,"#8e1f2c");p.bar([s*1.9,0.78,2.3],[s*1.9,0.92,1.9],0.045,"#8e1f2c");}},
 stall(p,G,h){const y=2.6;for(const u of[-2.7,2.7])for(const v of[-1.2,1.3])p.post(u,v,0.05,0.15,v>0?y:y+0.55,"#e9e6de",8);const n=12;for(let i=0;i<n;i++){const a=-3.0+i*0.5,b=a+0.5,c=i%2?A.L("#efe9dc"):A.L(h.col);p.face("trim",[[a,y+0.62,-1.45],[b,y+0.62,-1.45],[b,y-0.06,1.75],[a,y-0.06,1.75]],[0,1,0.2],c);p.face("trim",[[a,y+0.6,-1.45],[b,y+0.6,-1.45],[b,y-0.08,1.75],[a,y-0.08,1.75]],[0,-1,-0.2],c.map(q=>q*0.55));p.face("trim",[[a,y-0.06,1.75],[b,y-0.06,1.75],[b,y-0.36,1.75],[a,y-0.36,1.75]],[0,0,1],c);p.face("trim",[[a,y-0.06,1.745],[b,y-0.06,1.745],[b,y-0.36,1.745],[a,y-0.36,1.745]],[0,0,-1],c.map(q=>q*0.6));}
  p.box(-2.6,0.15,-0.7,2.6,0.95,1.0,WOOD);p.box(-2.7,0.95,-0.8,2.7,1.02,1.1,"#c99b62");for(let i=0;i<13;i++)p.box(-2.6+i*0.4-0.012,0.18,1.0,-2.6+i*0.4+0.012,0.92,1.006,"#5e3d20");
  // sloping crates full of fruit, bread and bottles
  const box=(u,v,w,d,f)=>{p.box(u-w/2,1.02,v-d/2,u+w/2,1.2,v+d/2,"#b98a52");f(u,v,w,d);};const pile=(col,r)=>(u,v,w,d)=>{const a=Math.floor(w/(r*2.05)),b=Math.floor(d/(r*2.05));for(let i=0;i<a;i++)for(let j=0;j<b;j++){const y0=1.2+r*0.35+((i+j)%2)*r*0.25;p.round(u-w/2+r*1.1+i*r*2.05,v-d/2+r*1.1+j*r*2.05,[[0,y0-r],[r*0.75,y0-r*0.66],[r,y0],[r*0.75,y0+r*0.66],[0,y0+r]],8,Array.isArray(col)?col[(i*3+j)%col.length]:col);}};
  box(-2.0,0.45,1.1,0.95,pile("#e0762c",0.085));box(-0.75,0.45,1.1,0.95,pile(["#c8332a","#b8402a"],0.08));box(0.5,0.45,1.1,0.95,pile(["#e6c23c","#d8b02c"],0.08));box(1.85,0.45,1.3,0.95,(u,v)=>{for(let i=0;i<3;i++)for(let j=0;j<2;j++)p.round(u-0.42+i*0.42,v-0.22+j*0.44,[[0,1.16],[0.17,1.2],[0.18,1.3],[0.1,1.38],[0,1.4]],10,"#b9793a");});
  for(let i=0;i<9;i++)p.round(-2.3+i*0.28,-0.5,[[0.05,1.02],[0.055,1.22],[0.02,1.3],[0.022,1.36],[0,1.36]],8,["#3f8f5a","#d8a12c","#b3402f"][i%3]);p.box(-3.6,0.15,1.1,-2.6,0.65,2.1,"#b98a52");for(let i=0;i<9;i++)p.round(-3.35+(i%3)*0.26,1.36+Math.floor(i/3)*0.26,[[0,0.6],[0.12,0.68],[0.13,0.76],[0,0.86]],8,"#4f8a3c");
  sign(G,p,0,3.05,1.62,3.6,0.62,h.place.name,"#2b2f36","#ffe2a8");p.box(-1.85,2.7,1.5,1.85,3.4,1.6,"#2b2f36");for(const u of[-1.6,1.6])p.bar([u,2.2,1.4],[u,2.8,1.55],0.05,DARK);for(const u of[-1.8,0,1.8]){p.post(u,0.2,0.012,2.4,2.75,DARK,6);p.round(u,0.2,[[0.03,2.4],[0.13,2.3],[0,2.24]],10,"#ffe2a8","glow");}}};
let A=null;
O.draw=function(S){A=G0.RWTA;const PK=G0.RW_PACK,G=new THREE.Group();G.name="rwHero";G.userData.lit=[];if(!A)return null;
 for(const h of PK.HEROES){const s=h.place.site;if(!s)continue;const g=new THREE.Group();g.userData={lit:G.userData.lit,at:[s.x,s.z]};const B=A.batches(),p=A.pen(B,[s.x,s.z],s.t);ART[s.k](p,g,h);A.flush(S,B,g,true);G.add(g);}
 S.scene.add(G);return G;};
O.tick=function(S,G,me){for(const g of G.children){const a=g.userData.at;if(a)g.visible=Math.hypot(a[0]-me.x,a[1]-me.z)<(S.lo?320:620);}if(!S.life)return;const d=Math.max(S.life.dusk||0,S.life.night||0),k=1-0.42*d;if(G.userData.k===k)return;G.userData.k=k;for(const[m,c]of G.userData.lit)m.color.setHex(c).multiplyScalar(k);};

/* ================= the park trail: things to pick up, animals with an empty bowl, small flags to follow ================= */
O.trail=function(S,st){const T=THREE,G=new T.Group();G.name="rwTrail";G.userData.lit=[];const y=(x,z)=>S.X&&G0.RWR?RWS.heightAt(S.W,x,z)+RWR.lift(S,x,z):RWS.heightAt(S.W,x,z);G.userData.it=[];
 for(const q of st.items){const g=new T.Group(),B=A.batches(),p=A.pen(B,[0,0],0),Y=y(q.x,q.z);if(q.k==="litter"){const c=["#c8402f","#2f77b8","#d8a12c"][q.i%3];if(q.i%3===0){p.round(0,0,[[0,0.02],[0.09,0.02],[0.09,0.3],[0.07,0.33],[0,0.33]],12,c);p.box(-0.35,0.015,0.1,-0.02,0.05,0.42,"#e9e6de");}else if(q.i%3===1){p.round(0.05,0,[[0,0.02],[0.12,0.03],[0.16,0.3],[0.14,0.3],[0,0.06]],12,"#e9e6de");p.bar([0.05,0.1,0],[0.12,0.45,0.02],0.02,c);p.box(-0.3,0.015,-0.25,-0.04,0.045,0.05,c);}else{p.box(-0.2,0.015,-0.15,0.16,0.1,0.18,"#b98a52");p.round(0.3,0.1,[[0,0.02],[0.07,0.03],[0.07,0.2],[0.03,0.26],[0,0.28]],10,"#3f8f5a");}}
  else{p.round(0.5,0.15,[[0,0.04],[0.2,0.03],[0.25,0.13],[0.21,0.13],[0.17,0.07],[0,0.07]],16,"#c23b2b");}
  // a small flag shows where, from far away
  p.post(-0.55,-0.35,0.025,0,1.7,"#e9e6de",6);p.face("trim",[[-0.55,1.7,-0.35],[-0.55,1.25,-0.35],[0.0,1.47,-0.35]],[0,0,1],A.L("#ff8c00"));p.face("trim",[[-0.55,1.7,-0.352],[-0.55,1.25,-0.352],[0.0,1.47,-0.352]],[0,0,-1],A.L("#ff8c00"));
  A.flush(S,B,g,true);g.position.set(q.x,Y,q.z);G.add(g);const e={q,g,w:null,pet:null};if(q.k==="animal"){const src=S.qv&&S.qv.pets&&S.qv.pets[q.sp%2?"kitten":"puppy"];if(src){const m=new T.InstancedMesh(src.geometry,src.material,1),D=new T.Object3D();m.frustumCulled=false;m.userData.keep=1;D.scale.setScalar(1.8);D.updateMatrix();m.setMatrixAt(0,D.matrix);m.castShadow=!S.lo;const h=new T.Group();h.add(m);g.add(h);e.pet=h;}const w=A.batches(),pw=A.pen(w,[0,0],0);pw.disc("pool",0.5,0.15,0.2,0.115,"#6fb6d8");A.flush(S,w,g,false);e.w=g.children[g.children.length-1];e.w.visible=false;}G.userData.it.push(e);}
 S.scene.add(G);return G;};
O.trailTick=function(S,G,st,me){for(const e of G.userData.it){const q=e.q;if(q.k==="litter")e.g.visible=!q.done;else{if(e.w)e.w.visible=!!q.done;if(e.pet){const d=Math.atan2(me.x-q.x,me.z-q.z);e.pet.rotation.y=q.done?Math.atan2(0.5,0.15):d;e.pet.position.y=S.rm?0:q.done?Math.max(0,Math.sin(S.t*3))*0.02:Math.max(0,Math.sin(S.t*6+q.i))*0.10;}}}};
O.kill=function(S,G){if(!G)return;S.scene.remove(G);G.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.userData.own){if(o.material.map)o.material.map.dispose();o.material.dispose();}});};
if(typeof module!=="undefined")module.exports=O;
})(typeof window!=="undefined"?window:globalThis);
