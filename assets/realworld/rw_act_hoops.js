/* rw_act_hoops.js - shooting baskets (job 1226-1724), used by both versions. Drag back, let go. Ball, ring and board follow real throwing physics.
   sim = pure rules (tests run them in Node); draw/ptr/key = the picture and the fingers, called by the frame in rw_hero.js.
   level 1-3: the children's court, bigger ring, a dotted line that shows the flight, no clock. level 4-6: full size, five spots, 24 seconds. */
(function(G){
"use strict";
const g=9.81,BR=0.12;
const LV={1:{R:0.40,hy:2.6,ry:1.45,spots:[2.6,3.1,3.6],per:[4,3,3],line:1,help:0.6},2:{R:0.36,hy:2.7,ry:1.45,spots:[3.0,3.7,4.3],per:[4,3,3],line:0.75,help:0.5},3:{R:0.33,hy:2.8,ry:1.45,spots:[3.4,4.1,4.9],per:[4,3,3],line:0.55,help:0.4},
 4:{R:0.27,hy:3.05,ry:2.05,spots:[4,4.6,5.2,4.6,4],per:[2,2,2,2,2],line:0.32,help:0.25,clock:24},5:{R:0.26,hy:3.05,ry:2.05,spots:[4.6,5.4,6.2,5.4,4.6],per:[2,2,2,2,2],line:0.24,help:0.2,clock:24},6:{R:0.25,hy:3.05,ry:2.05,spots:[5.2,6,6.75,6,5.2],per:[2,2,2,2,2],line:0.18,help:0.18,clock:24}};
const sim={
 new(seed,level){const L=LV[level]||LV[1];return{level,L,t:0,left:L.clock||0,shot:0,n:L.per.reduce((a,b)=>a+b,0),in:0,spot:0,balls:[],aim:null,wait:0,over:false,ev:[],net:0,marks:[],run:0,cheer:0};},
 spotOf(st){let k=st.shot,i=0;while(i<st.L.per.length-1&&k>=st.L.per[i]){k-=st.L.per[i];i++;}return i;},
 /* the throw that goes in, for this distance: used by the help and by the test player */
 ideal(st,d,ang){const L=st.L,dy=L.hy-L.ry,a=ang||1.02,c=Math.cos(a),v=Math.sqrt(g*d*d/(2*c*c*(d*Math.tan(a)-dy)));return[v*c,v*Math.sin(a)];},
 /* {k:"aim",vx,vy} while he drags, {k:"shoot"} when he lets go, {k:"drop"} = changed his mind */
 input(st,e){if(st.over)return;if(e.k==="aim"){if(st.shot>=st.n||st.wait>0)return;const v=Math.hypot(e.vx,e.vy),k=v>11?11/v:1;st.aim=[Math.max(0.2,e.vx*k),e.vy*k];st.run=1;}else if(e.k==="drop")st.aim=null;
  else if(e.k==="shoot"&&st.aim&&st.shot<st.n){let[vx,vy]=st.aim;st.aim=null;if(Math.hypot(vx,vy)<2.4)return;const L=st.L,d=L.spots[st.spot],a=Math.max(0.6,Math.min(1.35,Math.atan2(vy,vx))),I=sim.ideal(st,d,a),near=Math.hypot(I[0]-vx,I[1]-vy);if(near<1.1){vx+=(I[0]-vx)*L.help;vy+=(I[1]-vy)*L.help;}
   st.balls.push({x:0,y:L.ry,vx,vy,d,r:0,hit:0,age:0,done:0});st.shot++;st.wait=L.clock?0.5:0.8;st.ev.push("throw");}},
 step(st,dt){if(st.over)return;st.t+=dt;st.net=Math.max(0,st.net-dt*1.8);st.cheer=Math.max(0,st.cheer-dt);if(st.wait>0){st.wait-=dt;if(st.wait<=0)st.spot=sim.spotOf(st);}if(st.L.clock&&st.run){const a=Math.ceil(st.left);st.left=Math.max(0,st.left-dt);if(st.left<=5&&Math.ceil(st.left)<a)st.ev.push("tick");}
  const L=st.L,n=Math.max(1,Math.round(dt*240)),h=dt/n;
  for(const b of st.balls){if(b.gone)continue;for(let i=0;i<n;i++){const y0=b.y;b.vy-=g*h;b.x+=b.vx*h;b.y+=b.vy*h;b.r+=b.vx*h*2;const bx=b.d+L.R+0.12;
     if(!b.done&&y0>=L.hy&&b.y<L.hy&&b.x>b.d-L.R&&b.x<b.d+L.R){b.done=1;st.in++;st.net=1;st.cheer=1.2;st.marks.push(b.hit?1:2);st.ev.push(b.hit?"in":"swish");b.vx*=0.35;b.x+=(b.d-b.x)*0.5;}
     if(b.x+BR>bx&&b.x-BR<bx+0.06&&b.y>L.hy-0.05&&b.y<L.hy+1.0&&b.vx>0){b.x=bx-BR;b.vx=-b.vx*0.55;if(!b.bb){b.bb=1;st.ev.push("board");}b.hit=1;}
     if(!b.done)for(const s of[-1,1]){const px=b.d+s*L.R,dx=b.x-px,dy=b.y-L.hy,q=Math.hypot(dx,dy),R2=BR+0.015;if(q<R2&&q>1e-6){const nx=dx/q,ny=dy/q,vn=b.vx*nx+b.vy*ny;b.x=px+nx*R2;b.y=L.hy+ny*R2;if(vn<0){b.vx-=1.55*vn*nx;b.vy-=1.55*vn*ny;b.hit=1;st.ev.push("rim");}}}
     if(b.y<BR&&b.vy<0){b.y=BR;b.vy=-b.vy*0.62;b.vx*=0.85;b.fl=(b.fl||0)+1;if(b.fl===1){if(!b.done)st.marks.push(0);st.ev.push("floor");}}}
    b.age+=dt;if(b.age>3.2||b.x>b.d+4||b.x<-4)b.gone=1;}
  while(st.ev.length>40)st.ev.shift();
  if(st.L.clock&&st.left<=0&&st.shot<st.n)st.shot=st.n;
  if(st.shot>=st.n&&st.balls.every(b=>b.gone||b.done||b.fl)){st.end=(st.end||0)+dt;if(st.end>0.9)st.over=true;}},
 score:st=>st.in};
const bot=(st,dt)=>{if(st.wait>0||st.shot>=st.n){return;}st.bt=(st.bt||0)+dt;const I=sim.ideal(st,st.L.spots[st.spot]);sim.input(st,{k:"aim",vx:I[0],vy:I[1]});if(st.bt>0.7){st.bt=0;sim.input(st,{k:"shoot"});}};

/* ---------- the picture ---------- */
function view(st,W,H){const top=84,bot=H-24,L=st.L,far=Math.max(...L.spots)+1.5,wide=W>H,left=wide?W*0.17:W*0.2,sc=Math.min((W-left-W*0.06)/far,(bot-top-H*0.10)/(L.hy+2.5)),fl=bot-H*(wide?0.13:0.24);return{sc,fl,left,X:x=>left+x*sc,Y:y=>fl-y*sc};}
function court(c,st,W,H,v,E){const f=v.fl,k=E.kid;const bg=c.createLinearGradient(0,0,0,f);bg.addColorStop(0,k?"#1c2c4f":"#0c1019");bg.addColorStop(1,k?"#35507f":"#232b3a");c.fillStyle=bg;c.fillRect(0,0,W,H);
 // the stands: rows of people, a little movement when it goes in
 const rows=6,rh=Math.max(20,(f-90)/rows*0.62);for(let r=0;r<rows;r++){const y=f-30-(rows-1-r)*0-r*rh-18,s=rh*0.44*(1-r*0.05);c.fillStyle=k?"rgba(14,24,48,.55)":"rgba(6,8,14,.6)";c.fillRect(0,y-rh*0.1,W,rh*0.9);for(let i=0,x=(r%2)*s;x<W+s;i++,x+=s*2.05){const h=(i*7919+r*104729)%97/97,up=st.cheer>0&&h>0.35?Math.abs(Math.sin(st.t*9+h*9))*s*0.7:0;c.fillStyle=(k?["#6d8fc7","#c97a55","#8fae84","#b9a7d6","#d8b56a"]:["#3c4a63","#6b3d2a","#39514a","#4b415f","#5f4e2c"])[(h*5)|0];c.globalAlpha=0.95-r*0.11;c.beginPath();c.arc(x,y-s*0.75-up,s*0.36,0,7);c.fill();c.fillRect(x-s*0.52,y-s*0.42-up,s*1.04,s);}}c.globalAlpha=1;
 // boards along the floor with the team name
 c.fillStyle=E.col;c.fillRect(0,f-34,W,34);c.fillStyle="rgba(0,0,0,.18)";c.fillRect(0,f-4,W,4);c.fillStyle="#fff";c.font="700 17px "+E.font;c.textBaseline="middle";c.textAlign="center";for(let x=W*0.12;x<W*1.1;x+=250)c.fillText(k?"JUNIOR WEAVERS":"FABLE CITY WEAVERS",x,f-17);
 // wooden floor
 const w=c.createLinearGradient(0,f,0,H);w.addColorStop(0,"#c98a4b");w.addColorStop(1,"#8f5a2a");c.fillStyle=w;c.fillRect(0,f,W,H-f);c.strokeStyle="rgba(70,36,10,.28)";c.lineWidth=1;for(let i=-14;i<30;i++){c.beginPath();c.moveTo(W/2+(i-8)*46,f);c.lineTo(W/2+(i-8)*120,H);c.stroke();}c.fillStyle="rgba(255,255,255,.75)";c.fillRect(0,f+(H-f)*0.32,W,3);}
function ball(c,x,y,r,a){c.save();c.translate(x,y);c.rotate(a);const q=c.createRadialGradient(-r*0.35,-r*0.4,r*0.1,0,0,r*1.05);q.addColorStop(0,"#ffb066");q.addColorStop(0.55,"#e2762b");q.addColorStop(1,"#8d3d0f");c.fillStyle=q;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.strokeStyle="#3a1c0a";c.lineWidth=Math.max(1,r*0.09);c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.moveTo(0,-r);c.lineTo(0,r);c.stroke();c.beginPath();c.arc(-r*1.25,0,r*0.95,-0.85,0.85);c.stroke();c.beginPath();c.arc(r*1.25,0,r*0.95,Math.PI-0.85,Math.PI+0.85);c.stroke();c.restore();}
function player(c,st,v,E){const h=st.L.ry/1.02,s=v.sc,X=v.X(-0.28),f=v.fl+4,A=st.aim,up=st.wait>0.3||A?1:0,p=(y)=>f-y*s,skin="#7a4c2e",kit=E.col;c.lineCap="round";c.lineJoin="round";const line=(pts,w,col)=>{c.strokeStyle=col;c.lineWidth=w*s;c.beginPath();pts.forEach((q,i)=>i?c.lineTo(X+q[0]*s,p(q[1])):c.moveTo(X+q[0]*s,p(q[1])));c.stroke();};
 c.fillStyle="rgba(40,18,4,.35)";c.beginPath();c.ellipse(X,f,h*0.24*s,h*0.045*s,0,0,7);c.fill();const bend=A?0.05:0;
 line([[-0.07,h*0.46-bend],[-0.10+bend,h*0.24],[-0.13,0.05]],h*0.075,skin);line([[0.06,h*0.46-bend],[0.12+bend,h*0.24],[0.07,0.05]],h*0.075,skin);line([[-0.15,0.03],[-0.03,0.03]],h*0.06,"#f3f3f0");line([[0.05,0.03],[0.18,0.03]],h*0.06,"#f3f3f0");
 line([[-0.07,h*0.47-bend],[-0.09+bend/2,h*0.34]],h*0.125,"#1b2436");line([[0.06,h*0.47-bend],[0.09+bend/2,h*0.34]],h*0.125,"#1b2436");line([[0,h*0.74-bend],[0,h*0.51-bend]],h*0.20,kit);
 c.fillStyle="#fff";c.font="800 "+h*0.12*s+"px "+E.font;c.textAlign="center";c.textBaseline="middle";c.fillText("12",X,p(h*0.63-bend));
 c.fillStyle=skin;c.beginPath();c.arc(X+0.02*s,p(h*0.91-bend),h*0.082*s,0,7);c.fill();c.fillStyle="#17110d";c.beginPath();c.arc(X+0.005*s,p(h*0.935-bend),h*0.082*s,Math.PI*0.95,Math.PI*2.02);c.fill();
 line(up?[[0.06,h*0.78-bend],[0.16,h*0.86],[0.24,h*0.98]]:[[0.06,h*0.78],[0.17,h*0.62],[0.27,h*0.76]],h*0.06,skin);line(up?[[-0.06,h*0.78-bend],[0.10,h*0.84],[0.20,h*0.97]]:[[-0.06,h*0.78],[0.06,h*0.60],[0.2,h*0.74]],h*0.055,skin);}
function hoop(c,st,v){const L=st.L,d=L.spots[st.spot],X=v.X,Y=v.Y,s=v.sc,bx=d+L.R+0.12;c.strokeStyle="#59606c";c.lineWidth=0.11*s;c.lineCap="butt";c.beginPath();c.moveTo(X(bx+0.75),v.fl+3);c.lineTo(X(bx+0.75),Y(L.hy+0.15));c.lineTo(X(bx+0.05),Y(L.hy+0.45));c.stroke();c.fillStyle="#2b313c";c.fillRect(X(bx+0.5),v.fl-0.12*s,0.62*s,0.16*s);
 c.fillStyle="rgba(235,243,250,.92)";c.fillRect(X(bx),Y(L.hy+1.0),0.07*s,1.05*s);c.fillStyle="#d9432b";c.fillRect(X(bx)-1,Y(L.hy+0.55),0.07*s+2,0.06*s);c.fillRect(X(bx)-1,Y(L.hy+0.12),0.07*s+2,0.06*s);
 const w=L.R*s,sw=st.net;c.strokeStyle="rgba(255,255,255,.9)";c.lineWidth=Math.max(1,s*0.014);const ny=0.46*s*(1+sw*0.28),nx=w*0.55*(1+sw*0.25*Math.sin(st.t*22));for(let i=0;i<=5;i++){const a=-1+i*0.4;c.beginPath();c.moveTo(X(d)+a*w,Y(L.hy));c.quadraticCurveTo(X(d)+a*w*0.72,Y(L.hy)+ny*0.5,X(d)+(i<5?a+0.2:a-0.1)*nx,Y(L.hy)+ny);c.stroke();}for(const q of[0.3,0.62,0.95]){c.beginPath();c.moveTo(X(d)-w*(1-q*0.42),Y(L.hy)+ny*q);c.lineTo(X(d)+w*(1-q*0.42),Y(L.hy)+ny*q);c.stroke();}}
function rim(c,st,v){const L=st.L,d=L.spots[st.spot];c.strokeStyle="#e8501c";c.lineWidth=Math.max(3,0.05*v.sc);c.lineCap="round";c.beginPath();c.moveTo(v.X(d-L.R),v.Y(L.hy));c.lineTo(v.X(d+L.R+0.12),v.Y(L.hy));c.stroke();}
function draw(c,st,W,H,E){const v=st._v=view(st,W,H);court(c,st,W,H,v,E);hoop(c,st,v);const fly=[];for(const b of st.balls)if(!b.gone)fly.push(b);
 for(const b of fly){c.globalAlpha=b.age>2.6?(3.2-b.age)/0.6:1;c.fillStyle="rgba(40,18,4,.25)";c.beginPath();c.ellipse(v.X(b.x),v.fl+6,BR*v.sc*1.1,BR*v.sc*0.3,0,0,7);c.fill();ball(c,v.X(b.x),v.Y(b.y),BR*v.sc,b.r);c.globalAlpha=1;}rim(c,st,v);player(c,st,v,E);
 if(st.shot<st.n&&st.wait<=0.25){ball(c,v.X(0),v.Y(st.L.ry),BR*v.sc*1.05,0);
  if(st.aim){const[vx,vy]=st.aim,N=26,T=1.5*st.L.line;c.fillStyle="#fff";for(let i=1;i<=N;i++){const t=i/N*T,x=vx*t,y=st.L.ry+vy*t-g*t*t/2;if(y<0||x>st.L.spots[st.spot]+0.4)break;c.globalAlpha=0.95-0.6*i/N;c.beginPath();c.arc(v.X(x),v.Y(y),Math.max(2.5,v.sc*0.035),0,7);c.fill();}c.globalAlpha=1;}
  else if(!st.shot&&st.t%2.4<1.7&&!st.L.clock){const q=(st.t%2.4)/1.7,x0=v.X(0),y0=v.Y(st.L.ry),x=x0-q*W*0.10,y=y0+q*H*0.13;c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=4;c.setLineDash([2,9]);c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.stroke();c.setLineDash([]);c.fillStyle="#fff";c.beginPath();c.arc(x,y,13,0,7);c.fill();c.fillStyle="rgba(16,30,57,.25)";c.beginPath();c.arc(x,y,7,0,7);c.fill();}}
 // ten marks: what went in
 const m=Math.min(26,(W-120)/11),x0=W/2-m*(st.n-1)/2,y=H-24-Math.max(0,E.safe||0);for(let i=0;i<st.n;i++){c.beginPath();c.arc(x0+i*m,y,m*0.32,0,7);const k=st.marks[i];if(k==null){c.fillStyle="rgba(0,0,0,.28)";c.fill();}else if(k){c.fillStyle=k>1?"#ffd13b":"#fff";c.fill();}else{c.strokeStyle="rgba(255,255,255,.75)";c.lineWidth=2.5;c.stroke();}}}
/* fingers: from where he touches, pulled back. The whole screen works. */
const sens=(W,H)=>11/(Math.min(W,H)*0.42);
const ptr=(st,k,x,y,W,H)=>{if(k==="down"){st.p0=[x,y];}else if(k==="move"&&st.p0){const s=sens(W,H),dx=(st.p0[0]-x)*s,dy=(y-st.p0[1])*s;if(Math.hypot(dx,dy)>1.2)sim.input(st,{k:"aim",vx:dx,vy:dy});else sim.input(st,{k:"drop"});}else if(k==="up"){st.p0=null;sim.input(st,{k:"shoot"});}else if(k==="cancel"){st.p0=null;sim.input(st,{k:"drop"});}};
/* keys: arrows change the throw, space throws */
const key=(st,k)=>{const a=st.aim||[3.2,5];if(k==="ArrowUp")sim.input(st,{k:"aim",vx:a[0],vy:a[1]+0.15});else if(k==="ArrowDown")sim.input(st,{k:"aim",vx:a[0],vy:a[1]-0.15});else if(k==="ArrowRight")sim.input(st,{k:"aim",vx:a[0]+0.1,vy:a[1]});else if(k==="ArrowLeft")sim.input(st,{k:"aim",vx:a[0]-0.1,vy:a[1]});else if(k===" "||k==="Enter")sim.input(st,{k:"shoot"});else return false;return true;};
const snd=(e,G2)=>{if(e==="throw")G2.noise(0.10,0.06,1500);else if(e==="swish"){G2.noise(0.22,0.16,2600);G2.tone(784,0.14,"triangle",0.09,null,0.05);G2.tone(1175,0.22,"triangle",0.09,null,0.14);}else if(e==="in"){G2.noise(0.2,0.14,1800);G2.tone(659,0.16,"triangle",0.09,null,0.05);}else if(e==="rim")G2.tone(520,0.06,"square",0.03);else if(e==="board")G2.tone(170,0.08,"sine",0.14);else if(e==="floor")G2.tone(95,0.09,"sine",0.16);else if(e==="tick")G2.tone(880,0.06,"square",0.04);};
const A={hoops:{sim,bot,draw,ptr,key,snd,chip:st=>st.in+" / "+st.n,clock:st=>st.L.clock?st.left:null,how:{kid:["Pull back. Aim at the ring. Let go."],adult:["Drag back to set angle and power. Let go to shoot."]}}};
if(G.RWH)Object.assign(G.RWH.acts,A);if(typeof module!=="undefined")module.exports=A;
})(typeof window!=="undefined"?window:globalThis);
