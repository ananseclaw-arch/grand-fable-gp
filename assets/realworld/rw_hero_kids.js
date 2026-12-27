/* rw_hero_kids.js - two things to do that only the children's version has (job 1226-1724): the inventor's rover bench and the park trail.
   Same shape as the other activities: sim = pure rules, the rest is picture and fingers. The frame around it is rw_hero.js. */
(function(G){
"use strict";
/* ============ the rover bench: pick three parts, let it roll, change something, let it roll again ============ */
const W=[{n:"Small wheels",r:0.13,roll:0.018,grip:0.55,m:0.6},{n:"Big wheels",r:0.23,roll:0.026,grip:0.62,m:1.1},{n:"Bumpy tyres",r:0.20,roll:0.040,grip:1.15,m:1.5}],
 B=[{n:"Light frame",m:1.2,len:0.62,soft:0.2},{n:"Strong box",m:2.4,len:0.74,soft:0.35},{n:"Long body",m:2.8,len:1.05,soft:0.75}],
 P=[{n:"1 battery",m:0.5,F:12,E:210},{n:"2 batteries",m:1.1,F:19,E:430},{n:"3 batteries",m:1.9,F:27,E:700}];
const TR={1:{len:42,bumps:[[10,0.05],[27,0.10]],hills:[[19,7,0.7],[30,9,1.45]],sand:[[14,18]]},
 2:{len:50,bumps:[[8,0.08],[12,0.10],[16,0.09],[27,0.12],[31,0.10],[42,0.13]],hills:[[17.5,8,0.8],[33,8,1.0]],sand:[[24,26]]},
 3:{len:60,bumps:[[7,0.08],[11,0.11],[15,0.12],[29,0.10],[33,0.13],[50,0.12]],hills:[[16,12,1.4],[36,13,1.9]],sand:[[25,29],[53,56]]}};
const hill=(h,x)=>{let y=0;for(const[a,w,t]of h){const q=(x-a)/w;if(q>0&&q<1)y+=t*0.5*(1-Math.cos(q*Math.PI*2));}return y;};
const gy=(T,x)=>{let y=hill(T.hills,x);for(const[a,t]of T.bumps){const q=(x-a)/0.45;if(q>0&&q<1)y+=t*Math.sin(q*Math.PI);}return y;};
const bench={
 new(seed,level){return{level,T:TR[level]||TR[1],pick:[0,1,0],ph:"pick",test:0,tests:3,best:0,last:[],x:0,v:0,E:0,y:0,vy:0,push:1,still:0,t:0,rt:0,over:false,ev:[],why:null};},
 input(st,e){if(st.over)return;if(e.k==="part"&&st.ph==="pick"){if(st.pick[e.row]!==e.i&&e.i>=0&&e.i<3&&e.row>=0&&e.row<3){st.pick[e.row]=e.i;st.ev.push("part");}}
  else if(e.k==="go"&&st.ph==="pick"){st.ph="run";st.x=0;st.v=0;st.vy=0;st.y=0;st.E=P[st.pick[2]].E;st.push=1;st.still=0;st.rt=0;st.why=null;st.hop=0;st.ev.push("go");}
  else if(e.k==="push"&&st.ph==="run"&&st.push){st.push=0;st.boost=0.7;st.ev.push("push");}
  else if(e.k==="on"&&st.ph==="show"){if(st.test>=st.tests||st.best>=100)st.over=true;else st.ph="pick";}},
 mass(st){return W[st.pick[0]].m*2+B[st.pick[1]].m+P[st.pick[2]].m;},
 step(st,dt){if(st.over)return;st.t+=dt;if(st.ph!=="run")return;const w=W[st.pick[0]],b=B[st.pick[1]],p=P[st.pick[2]],T=st.T,m=bench.mass(st),n=Math.max(1,Math.round(dt*120)),h=dt/n;st.rt+=dt;
  for(let i=0;i<n;i++){const s=(hill(T.hills,st.x+0.05)-hill(T.hills,st.x-0.05))/0.1,cs=1/Math.hypot(1,s),sand=T.sand.some(q=>st.x>q[0]&&st.x<q[1]),grip=w.grip*(sand?0.7:1)*m*9.81*cs*0.62;
   let F=st.E>0?Math.min(grip,p.F*(st.v<0.4?1:Math.max(0.15,1-st.v/6.2))):0;if(st.boost>0){st.boost-=h;F=Math.min(grip*1.2,F+9);}
   const roll=(w.roll+(sand?(0.24-w.r*0.6)*0.55:0))*m*9.81*cs,sl=m*9.81*s*cs;let a=(F-sl-(st.v>0.01||F>sl?roll:0)-0.10*st.v*st.v)/m;const x0=st.x;st.v=Math.max(0,st.v+a*h);if(st.E>0)st.E-=(F*st.v+4)*h;st.x+=st.v*h;
   for(const[bx,bt]of T.bumps)if(x0<bx+0.1&&st.x>=bx+0.1){const k=bt/w.r,loss=Math.min(0.96,Math.max(0,k*0.95-b.soft*0.25)*(b.len<0.7?1.15:1));st.v*=1-loss;st.hop=0.35*k*(1-b.soft*0.5);st.ev.push("bump");if(st.v<0.25&&!st.E)st.v=0;if(k>0.8&&st.v<0.55){st.v=0;st.x=bx-0.05;st.stuck=1;st.why="Big wheels climb bumps";}}
   if(st.x>=T.len){st.x=T.len;st.fin=1;break;}if(st.stuck)break;}
  st.hop=Math.max(0,(st.hop||0)-dt*1.4);if(st.v<0.06)st.still+=dt;else st.still=0;
  if(st.fin||st.stuck||st.still>0.9||st.rt>40){const d=Math.round(100*st.x/T.len);if(!st.fin&&!st.why)st.why=st.E<=0?"More battery goes further":T.sand.some(q=>st.x>q[0]-0.3&&st.x<q[1]+0.3)?"Sand is hard work for small wheels":"A hill needs grip and power";if(st.fin)st.why=null;st.last.push(d);st.best=Math.max(st.best,d);st.test++;st.ph="show";st.ev.push(st.fin?"finish":"stop");st.fin=0;st.stuck=0;}},
 score:st=>st.best};
/* tries what the hint tells him, like a child who thinks about it */
const BEST=[[1,1,1],[1,2,2],[2,2,1],[1,1,2],[2,1,2],[1,0,1]];
const benchBot=(st,dt)=>{if(st.ph==="pick"){if(!st.plan){const q=[];for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){const s=bench.new(1,st.level);s.pick=[a,b,c];bench.input(s,{k:"go"});let g=0;while(s.ph==="run"&&g++<4000)bench.step(s,1/60);q.push([s.best,[a,b,c]]);}q.sort((a,b)=>b[0]-a[0]);st.plan=q.map(z=>z[1]);}const p=st.plan[st.test]||st.plan[0];p.forEach((i,row)=>bench.input(st,{k:"part",row,i}));bench.input(st,{k:"go"});}else if(st.ph==="show")bench.input(st,{k:"on"});};
/* pictures */
const wheel=(c,x,y,r,a,i)=>{c.save();c.translate(x,y);c.rotate(a);if(i===2){c.fillStyle="#1c2026";for(let k=0;k<12;k++){c.save();c.rotate(k*Math.PI/6);c.fillRect(-r*0.12,-r*1.1,r*0.24,r*0.35);c.restore();}}c.fillStyle="#23272e";c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle=["#f2b632","#e8e9ea","#d9632b"][i];c.beginPath();c.arc(0,0,r*0.58,0,7);c.fill();c.fillStyle="#23272e";for(let k=0;k<5;k++){c.save();c.rotate(k*1.2566);c.fillRect(-r*0.05,-r*0.5,r*0.1,r*0.42);c.restore();}c.beginPath();c.arc(0,0,r*0.14,0,7);c.fill();c.restore();};
function rover(c,pick,x,y,s,tilt,spin,hop){const w=W[pick[0]],b=B[pick[1]],L=b.len*s,r=w.r*s;c.save();c.translate(x,y);c.rotate(tilt);const yb=-r*1.15-(hop||0)*s*0.25;
 c.fillStyle="rgba(0,0,0,.22)";c.beginPath();c.ellipse(0,2,L*0.75,r*0.22,0,0,7);c.fill();
 const h=[0.16,0.30,0.24][pick[1]]*s;c.strokeStyle="#59616d";c.lineWidth=Math.max(2,s*0.04);c.beginPath();c.moveTo(-L/2,-r);c.lineTo(-L*0.35,yb);c.moveTo(L/2,-r);c.lineTo(L*0.35,yb);c.stroke();
 const g=c.createLinearGradient(0,yb-h,0,yb);g.addColorStop(0,"#5fb0ff");g.addColorStop(1,"#2467b8");c.fillStyle=g;c.beginPath();if(pick[1]===0){c.roundRect(-L*0.5,yb-h*0.55,L,h*0.55,s*0.03);}else c.roundRect(-L*0.54,yb-h,L*1.08,h,s*(pick[1]===1?0.05:0.11));c.fill();c.strokeStyle="rgba(0,0,0,.25)";c.lineWidth=1.5;c.stroke();
 const top=yb-(pick[1]===0?h*0.55:h);for(let k=0;k<=pick[2];k++){const bw=s*0.13,bx=-L*0.40+k*bw*1.25;c.fillStyle="#2f3640";c.beginPath();c.roundRect(bx,top-s*0.17,bw,s*0.17,3);c.fill();c.fillStyle="#7bd36a";c.fillRect(bx+bw*0.18,top-s*0.13,bw*0.64,s*0.09);c.fillStyle="#c9ced6";c.fillRect(bx+bw*0.32,top-s*0.195,bw*0.36,s*0.03);}
 // a small camera head on a pole, so it looks at the way
 c.strokeStyle="#c9ced6";c.lineWidth=Math.max(2,s*0.025);c.beginPath();c.moveTo(L*0.30,top);c.lineTo(L*0.30,top-s*0.20);c.stroke();c.fillStyle="#f4f6f8";c.beginPath();c.roundRect(L*0.30-s*0.08,top-s*0.32,s*0.19,s*0.13,s*0.03);c.fill();c.fillStyle="#18202c";c.beginPath();c.arc(L*0.30+s*0.07,top-s*0.255,s*0.04,0,7);c.fill();
 wheel(c,-L*0.5,-r,r,spin/w.r,pick[0]);wheel(c,L*0.5,-r,r,spin/w.r,pick[0]);if(pick[1]===2)wheel(c,0,-r,r,spin/w.r,pick[0]);c.restore();}
function benchDraw(c,st,Wd,H,E){const run=st.ph!=="pick",wide=Wd>H;
 if(!run){// the workshop: wall with tools, the bench, and the rover on it
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"#2c3b57");g.addColorStop(1,"#1a2438");c.fillStyle=g;c.fillRect(0,0,Wd,H);const cw=wide?Wd*0.46:Wd,ch=wide?H:H*0.42,by=ch*0.80;c.fillStyle="rgba(255,255,255,.05)";for(let y=0;y<by;y+=26)for(let x=(y/26%2)*13;x<cw;x+=26){c.beginPath();c.arc(x,y,2,0,7);c.fill();}
  c.fillStyle="#fff7df";const wx=cw*0.70,wy=ch*0.30,wr=Math.min(cw,ch)*0.11;c.globalAlpha=0.14;c.beginPath();c.arc(cw/2,ch*0.42,Math.min(cw,ch)*0.42,0,7);c.fill();c.globalAlpha=1;
  c.strokeStyle="#8c98ab";c.lineWidth=7;c.lineCap="round";c.beginPath();c.moveTo(cw*0.10,ch*0.30);c.lineTo(cw*0.10,ch*0.52);c.stroke();c.beginPath();c.arc(cw*0.10,ch*0.28,11,0.6,5.6);c.stroke();c.strokeStyle="#d9632b";c.beginPath();c.moveTo(cw*0.18,ch*0.40);c.lineTo(cw*0.18,ch*0.52);c.stroke();c.strokeStyle="#c9ced6";c.lineWidth=4;c.beginPath();c.moveTo(cw*0.18,ch*0.27);c.lineTo(cw*0.18,ch*0.40);c.stroke();c.strokeStyle="#b9c2cf";c.lineWidth=6;c.beginPath();c.arc(cw*0.89,ch*0.36,wr*0.55,0,7);c.stroke();for(let i=0;i<8;i++){const a=i*0.785;c.beginPath();c.moveTo(cw*0.89+Math.cos(a)*wr*0.55,ch*0.36+Math.sin(a)*wr*0.55);c.lineTo(cw*0.89+Math.cos(a)*wr*0.78,ch*0.36+Math.sin(a)*wr*0.78);c.stroke();}
  const q=c.createLinearGradient(0,by,0,by+34);q.addColorStop(0,"#d79a58");q.addColorStop(1,"#96602c");c.fillStyle=q;c.fillRect(0,by,Wd,30);c.fillStyle="#6d431c";c.fillRect(0,by+30,Wd,ch-by);rover(c,st.pick,cw/2,by+2,Math.min(cw*0.42,ch*0.62),0,0,Math.max(0,Math.sin(st.t*3))*0.06);return;}
 // outside: hills, the crowd's flags, the track with bumps, sand and a finish line
 const s=wide?Math.min(Wd/7.5,H/6.2):Math.min(Wd/4.6,H/6.2),fx=wide?0.34:0.30,cam=st.x-Wd*fx/s,base=H*(wide?0.74:0.70),X=x=>(x-cam)*s,Y=y=>base-y*s+hill(st.T.hills,st.x)*s*0.55;const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"#69b7ee");g.addColorStop(0.7,"#d9f0fb");c.fillStyle=g;c.fillRect(0,0,Wd,H);
 c.fillStyle="#fff";c.globalAlpha=0.85;for(let i=0;i<5;i++){const x=((i*310-cam*s*0.12)%(Wd+300)+Wd+300)%(Wd+300)-150,y=H*(0.10+0.05*(i%3));for(const[a,b2,r]of[[0,0,26],[24,-8,30],[52,0,24]]){c.beginPath();c.arc(x+a,y+b2,r,0,7);c.fill();}}c.globalAlpha=1;
 for(const[col,k,hh]of[["#9cc7a0",0.25,0.16],["#78b27a",0.45,0.09]]){c.fillStyle=col;c.beginPath();c.moveTo(0,H);for(let x=0;x<=Wd+20;x+=20){const u=(x+cam*s*k)/170;c.lineTo(x,base-H*hh+Math.sin(u)*H*0.035+Math.sin(u*0.43)*H*0.03);}c.lineTo(Wd,H);c.fill();}
 for(let i=Math.floor(cam/3)-1;i<(cam+Wd/s)/3+1;i++){const x=X(i*3+1.4),y=Y(gy(st.T,i*3+1.4))-4;if(i<0||i*3>st.T.len)continue;c.strokeStyle="#8b6a45";c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-s*0.55);c.stroke();c.fillStyle=["#ffb02e","#e8505b","#35c4b0"][((i%3)+3)%3];c.beginPath();c.moveTo(x,y-s*0.55);c.lineTo(x+s*0.24,y-s*(0.47+0.02*Math.sin(st.t*5+i)));c.lineTo(x,y-s*0.38);c.fill();}
 c.beginPath();c.moveTo(-5,H+5);for(let p=-5;p<=Wd+5;p+=3){const x=p/s+cam;c.lineTo(p,Y(x<0?0:gy(st.T,Math.min(x,st.T.len+9))));}c.lineTo(Wd+5,H+5);c.closePath();const q=c.createLinearGradient(0,base-40,0,H);q.addColorStop(0,"#b9804a");q.addColorStop(0.12,"#8f5c30");q.addColorStop(1,"#5e3a1c");c.fillStyle=q;c.fill();c.strokeStyle="#5fae4c";c.lineWidth=Math.max(6,s*0.09);c.stroke();
 for(const[a,b2]of st.T.sand){c.strokeStyle="#f2d48a";c.lineWidth=Math.max(9,s*0.15);c.lineCap="round";c.beginPath();for(let x=a;x<=b2;x+=0.2)x===a?c.moveTo(X(x),Y(gy(st.T,x))):c.lineTo(X(x),Y(gy(st.T,x)));c.stroke();}
 for(const[a]of st.T.bumps){c.fillStyle="#9aa2ad";c.beginPath();for(let k=0;k<=10;k++){const x=a+0.45*k/10;k?c.lineTo(X(x),Y(gy(st.T,x))-1):c.moveTo(X(x),Y(gy(st.T,x)));}c.fill();}
 const f=X(st.T.len),fy=Y(gy(st.T,st.T.len));for(let k=0;k<8;k++)for(let j=0;j<2;j++){c.fillStyle=(k+j)%2?"#fff":"#1b2230";c.fillRect(f+j*s*0.09,fy-s*1.4+k*s*0.175,s*0.09,s*0.175);}
 if(st.best>0&&st.ph==="run"&&st.test){const bx=X(st.best/100*st.T.len),y=Y(gy(st.T,st.best/100*st.T.len));c.strokeStyle="#fff";c.lineWidth=3;c.setLineDash([5,6]);c.beginPath();c.moveTo(bx,y);c.lineTo(bx,y-s*1.1);c.stroke();c.setLineDash([]);c.font="800 16px "+E.font;c.textAlign="center";c.fillStyle="#fff";c.fillText("Best",bx,y-s*1.2);}
 const sl=(hill(st.T.hills,st.x+0.3)-hill(st.T.hills,st.x-0.3))/0.6;rover(c,st.pick,X(st.x),Y(gy(st.T,st.x)),s,-Math.atan(sl)-(st.hop||0)*0.5,st.x,st.hop);
 if(st.boost>0){c.fillStyle="#ffd13b";for(let i=0;i<4;i++){c.globalAlpha=0.8-i*0.18;c.beginPath();c.arc(X(st.x)-s*(0.6+i*0.2),Y(gy(st.T,st.x))-s*0.3,s*(0.10-i*0.017),0,7);c.fill();}c.globalAlpha=1;}
 // how far along
 const bw=Math.min(Wd-160,460),bx=Wd/2-bw/2,by=wide?86:104;c.fillStyle="rgba(16,30,57,.35)";c.beginPath();c.roundRect(bx,by,bw,12,6);c.fill();c.fillStyle="#17803a";c.beginPath();c.roundRect(bx,by,Math.max(12,bw*st.x/st.T.len),12,6);c.fill();}
/* small pictures of the parts, drawn once as images */
const pic={};const partPic=(row,i)=>{const k=row+"-"+i;if(pic[k])return pic[k];if(typeof document==="undefined")return"";const cv=document.createElement("canvas");cv.width=cv.height=132;const c=cv.getContext("2d");if(row===0)wheel(c,66,68,[34,52,50][i],0.3,i);else if(row===1){const L=[74,84,112][i],h=[16,42,34][i];c.strokeStyle="#59616d";c.lineWidth=6;c.beginPath();c.moveTo(66-L*0.42,96);c.lineTo(66-L*0.32,76);c.moveTo(66+L*0.42,96);c.lineTo(66+L*0.32,76);c.stroke();const g=c.createLinearGradient(0,78-h,0,78);g.addColorStop(0,"#5fb0ff");g.addColorStop(1,"#2467b8");c.fillStyle=g;c.beginPath();c.roundRect(66-L/2,78-h,L,h,[4,7,15][i]);c.fill();}
 else for(let q=0;q<=i;q++){const w=30,x=66-(i+1)*(w+6)/2+q*(w+6)+3;c.fillStyle="#2f3640";c.beginPath();c.roundRect(x,38,w,62,6);c.fill();c.fillStyle="#7bd36a";c.fillRect(x+6,50,w-12,38);c.fillStyle="#c9ced6";c.fillRect(x+9,30,w-18,9);}return pic[k]=cv.toDataURL();};
const benchHtml=(st,E)=>{if(st.ph==="run")return st.push?`<div class="ha-foot"><button class="ha-big ha-amber" data-a="push">Push!</button></div>`:"";
 if(st.ph==="show"){const d=st.last[st.last.length-1],end=st.test>=st.tests||st.best>=100;return`<div class="ha-card ha-mid"><h3>${d>=100?"All the way!":d+" of 100"}</h3><p>${d>=100?"Your rover did it.":st.why||""}</p><button class="ha-big ha-go" data-a="on">${end?"Finish":"Change a part"}</button></div>`;}
 const row=(r,t,L)=>`<div class="ha-lab">${t}</div><div class="ha-three">${L.map((p,i)=>`<button class="ha-part${st.pick[r]===i?" on":""}" data-a="p${r}${i}" aria-pressed="${st.pick[r]===i}"><img src="${partPic(r,i)}" alt=""><span>${p.n}</span></button>`).join("")}</div>`;
 return`<div class="ha-side">${row(0,"Wheels",W)}${row(1,"Body",B)}${row(2,"Power",P)}<button class="ha-big ha-go" data-a="go">Test ${st.test+1} of ${st.tests}</button></div>`;};
const benchTap=(st,a)=>{if(a[0]==="p"&&a.length===3)bench.input(st,{k:"part",row:+a[1],i:+a[2]});else bench.input(st,{k:a});};
const benchKey=(st,k)=>{if(k==="Enter"||k===" "){bench.input(st,{k:st.ph==="pick"?"go":st.ph==="run"?"push":"on"});return true;}return false;};
const benchSnd=(e,g)=>{if(e==="part"){g.tone(300,0.05,"square",0.05);g.tone(450,0.07,"square",0.05,null,0.05);}else if(e==="go")g.tone(120,1.1,"sawtooth",0.05,320);else if(e==="push")g.noise(0.4,0.12,1400);else if(e==="bump")g.tone(110,0.07,"sine",0.18);else if(e==="finish")[523,659,784,1047].forEach((f,i)=>g.tone(f,0.22,"triangle",0.11,null,i*0.11));else if(e==="stop")g.tone(220,0.3,"triangle",0.08,130);};

/* ============ the park trail: on foot in the real park. Pick up, give water, count together ============ */
/* spots are metres from the hut's gate: +a along the trail, +b to its left. rw_hero.js puts them on real, free grass */
const TL={1:{litter:6,animals:3,time:240},2:{litter:6,animals:4,time:250},3:{litter:7,animals:5,time:290}};
const trail={
 new(seed,level,pts){const L=TL[level]||TL[1],n=L.litter+L.animals;let s=[];if(pts)s=pts.slice(0,n);else for(let i=0;i<n;i++)s.push([Math.sin(i*1.9+seed%5)*9+3,i*9+6]);const need=i=>n>1&&i%3===1&&i/3<L.animals;let an=0;const S={level,L,n,t:0,left:L.time,me:null,got:0,over:false,ev:[],items:s.map((p,i)=>({x:p[0],z:p[1],k:"litter",done:0,i}))};for(let i=1;an<L.animals&&i<n*2;i+=2){const q=S.items[i%n];if(q.k==="litter"){q.k="animal";q.sp=an%3;an++;}}for(let i=0;an<L.animals&&i<n;i++)if(S.items[i].k==="litter"){S.items[i].k="animal";S.items[i].sp=an%3;an++;}return S;},
 near(st){if(!st.me)return null;let b=null,d=2.6;for(const q of st.items){if(q.done)continue;const e=Math.hypot(q.x-st.me[0],q.z-st.me[1]);if(e<d){d=e;b=q;}}return b;},
 input(st,e){if(st.over)return;if(e.k==="pos")st.me=[e.x,e.z];else if(e.k==="do"){const q=trail.near(st);if(q){q.done=1;q.dt=st.t;st.got++;st.ev.push(q.k);}}else if(e.k==="end"&&st.got)st.over=true;},
 step(st,dt){if(st.over)return;st.t+=dt;st.left=Math.max(0,st.L.time-st.t);if(st.got>=st.n||st.left<=0)st.over=true;},score:st=>st.got};
const trailBot=(st,dt)=>{const m=st.me||[0,0];let b=null,d=1e9;for(const q of st.items)if(!q.done){const e=Math.hypot(q.x-m[0],q.z-m[1]);if(e<d){d=e;b=q;}}if(!b)return;const v=Math.min(d,1.9*dt);trail.input(st,{k:"pos",x:m[0]+(b.x-m[0])/(d||1)*v,z:m[1]+(b.z-m[1])/(d||1)*v});if(d<1.5)trail.input(st,{k:"do"});};
const trailSnd=(e,g)=>{if(e==="litter"){g.noise(0.08,0.10,2200);g.tone(660,0.12,"triangle",0.09,null,0.06);}else if(e==="animal"){g.noise(0.35,0.07,900);[587,740,880].forEach((f,i)=>g.tone(f,0.16,"triangle",0.09,null,0.1+i*0.09));}};
const A={bench:{sim:bench,bot:benchBot,draw:benchDraw,html:benchHtml,tap:benchTap,key:benchKey,snd:benchSnd,chip:st=>"Best "+st.best,how:{kid:["Pick three parts. Then test it."]}},
 trail:{sim:trail,bot:trailBot,walk:1,snd:trailSnd,chip:st=>st.got+" / "+st.n,words:{litter:"Pick up",animal:"Give water"},how:{kid:["Follow the signs on foot."]}}};
if(G.RWH)Object.assign(G.RWH.acts,A);if(typeof module!=="undefined")module.exports=A;
})(typeof window!=="undefined"?window:globalThis);
