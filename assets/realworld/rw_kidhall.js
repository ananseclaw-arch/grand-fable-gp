/* rw_kidhall.js - stage 4, the children's city only: Starlight Arcade. Two arcade games, a light-up dance floor, the music stage and a juice bar. */
(function(){"use strict";
if(!window.RWINR||!window.RWHR||RW_VER.id!=="kids")return;
const M=RWIN,H=RWHR,D=H.DECOR,IC=H.IC,I=RWINU,R=RWINR,FONT=R.FONT,TAU=Math.PI*2,tone=R.tone,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const SONGS=[{name:"Sunny Steps",step:0.26,tune:[523,0,659,0,784,659,587,0,523,0,698,0,880,784,659,0]},
 {name:"Moon Bounce",step:0.3,tune:[392,494,0,587,0,494,440,0,392,440,0,523,587,0,494,0]},
 {name:"Rocket Parade",step:0.21,tune:[659,659,0,784,880,0,784,659,587,587,0,698,784,0,988,0]}];
const PAD=["#ff5d8f","#3fd6e8","#ffd24a","#7fe39b"],NOTE=[392,494,587,784];

/* ---------- the music: made from tones while you are inside; the clock of the room drives it ---------- */
function music(A,dt){const h=A.ha;if(h.song<0)return;const s=SONGS[h.song];h.t+=dt;const k=Math.floor(h.t/s.step);if(k===h.beat)return;h.beat=k;const n=s.tune[k%s.tune.length];if(n)tone(n,s.step*0.9,"triangle",0.07);if(k%4===0)tone(130,0.12,"sine",0.2,45);if(k%4===2){try{GPA.noise(0.06,0.06,5000);}catch(e){}}h.notes++;}
function setSong(A,i){const h=A.ha;h.song=i;h.t=0;h.beat=-1;if(i>=0){R.wake();RWUI.toast(A.S,"Now playing: "+SONGS[i].name);}else stopDance(A);A.actK="";}

/* ---------- the dance: four moves, two bars each, set bone by bone in the body's own frame (y = up, z = the way he faces, +x = his left) ---------- */
const BONE={lu:7,lf:8,ru:11,rf:12,lt:14,ls:15,lfo:16,rt:18,rs:19,rfo:20};
const MOVES=[
 /* raise the roof: both hands push up, knees bounce */
 (u,w,b)=>({lu:[0.62,0.45+0.45*b,0.25],lf:[0.1-0.2*b,0.75+0.25*b,0.4-0.2*b],ru:[-0.62,0.45+0.45*b,0.25],rf:[-0.1+0.2*b,0.75+0.25*b,0.4-0.2*b],
   lt:[0.16,-1,0.34*b],ls:[0.08,-1,-0.42*b],rt:[-0.16,-1,0.34*b],rs:[-0.08,-1,-0.42*b]}),
 /* side steps: one arm flies up and out while the other drops, and that leg steps wide */
 (u,w,b)=>{const L=Math.max(0,w),R=Math.max(0,-w);return{lu:[0.75,-0.55+1.4*L,0.2],lf:[0.55+0.3*L,-0.45+1.35*L,0.55-0.35*L],ru:[-0.75,-0.55+1.4*R,0.2],rf:[-0.55-0.3*R,-0.45+1.35*R,0.55-0.35*R],
   lt:[0.1+0.42*L,-1,0.1*R],ls:[0.06+0.34*L,-1,-0.3*R],rt:[-0.1-0.42*R,-1,0.1*L],rs:[-0.06-0.34*R,-1,-0.3*L]};},
 /* kicks: one leg kicks forward, arms pump across */
 (u,w,b)=>{const L=Math.max(0,w),R=Math.max(0,-w);return{lu:[0.45,-0.65,-0.55*w],lf:[0.15,0.25+0.4*R,0.95],ru:[-0.45,-0.65,0.55*w],rf:[-0.15,0.25+0.4*L,0.95],
   lt:[0.1,-1+0.45*L,0.95*L],ls:[0.08,-1+0.35*L,0.6*L-0.25*R],rt:[-0.1,-1+0.45*R,0.95*R],rs:[-0.08,-1+0.35*R,0.6*R-0.25*L]};},
 /* star points: one hand up to the corner, the other on the hip, then swap; hips swing */
 (u,w,b)=>{const up=[0.6,0.8,0.15],up2=[0.6,0.8,0.15],hip=[0.8,-0.55,-0.15],hip2=[-0.7,-0.6,0.3],k=Math.max(0,Math.min(1,0.5+w*1.6)),mix=(a,c,t)=>a.map((v,i)=>v+(c[i]-v)*t),M=a=>[-a[0],a[1],a[2]];
   return{lu:mix(hip,up,k),lf:mix(hip2,up2,k),ru:M(mix(up,hip,k)),rf:M(mix(up2,hip2,k)),lt:[0.14+0.12*w,-1,0.3*b*(1-k)],ls:[0.08+0.08*w,-1,-0.36*b*(1-k)],rt:[-0.14+0.12*w,-1,0.3*b*k],rs:[-0.08+0.08*w,-1,-0.36*b*k]};}];
/* the hips stay as high as the straighter leg reaches, so his feet stay on the floor */
const drop=(t,s)=>{const v=a=>-a[1]/Math.hypot(a[0],a[1],a[2]);return(v(t)*0.52+v(s)*0.48);};
function dancePose(A,beat){const i=Math.floor(beat/8)%MOVES.length,w=Math.sin(beat*Math.PI),b=Math.abs(Math.sin(beat*Math.PI)),o=MOVES[i](beat,w,b),k=Math.min(1,(beat%8)/0.6);
 if(k<1&&beat>=8){const q=MOVES[(i+MOVES.length-1)%MOVES.length](beat,w,b);for(const n in o)o[n]=o[n].map((v,j)=>q[n][j]+(v-q[n][j])*k);}
 o.lfo=[0.05,-0.62,0.78];o.rfo=[-0.05,-0.62,0.78];const aim={};for(const n in o){const v=o[n],l=Math.hypot(v[0],v[1],v[2])||1;aim[BONE[n]]=[v[0]/l,v[1]/l,v[2]/l];}
 const P2=window.RWP,m=P2&&P2.A&&P2.A.by[P2.ME],leg=m&&m.m?m.m.leg:m&&m.leg||0.9;
 return{pitch:0.04*b,roll:0.09*w*(i===3?1.6:1),head:0.1*w,aim,shadow:1,y:A.oy+leg*Math.max(drop(o.lt,o.ls),drop(o.rt,o.rs))+0.06+(i===1?0.03*b:0)};}
const stopDance=A=>{const h=A.ha,w=A.walk;h.dance=0;if(h.posed){h.posed=0;w.hm=null;w.gy=A.oy;}A.actK="";};

/* ---------- the two games, played on a sheet ---------- */
function game(A,title,sub,run){R.sheet(A,title,()=>'<p class="sub">'+sub+'</p><canvas class="kh-c" width="640" height="560" style="width:100%;max-height:52vh;object-fit:contain;border-radius:16px;touch-action:none;display:block;background:#0d0e1f"></canvas><div class="in-row" style="margin-top:12px"><button data-go>Start</button></div>',
 sh=>{const c=sh.querySelector(".kh-c"),x=c.getContext("2d"),go=sh.querySelector("[data-go]");run(c,x,go,()=>A.S.area===A&&A.S.sheet&&c.isConnected);});}
const words=(x,a,b)=>{x.textAlign="center";x.textBaseline="middle";x.fillStyle="#fff";x.font="800 52px "+FONT;x.fillText(a,320,250,600);x.fillStyle="#bfe6ff";x.font="600 30px "+FONT;x.fillText(b,320,320,600);};
const at=(c,e)=>{const r=c.getBoundingClientRect(),s=Math.min(r.width/640,r.height/560),ox=r.left+(r.width-640*s)/2,oy=r.top+(r.height-560*s)/2;return[(e.clientX-ox)/s,(e.clientY-oy)/s];};
function star(x,px,py,r,col){x.fillStyle=col;x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*0.45:r;x.lineTo(px+Math.cos(a)*q,py+Math.sin(a)*q);}x.fill();}
/* catch the falling stars: slide your finger */
function catchGame(A){game(A,"Star Catch","Slide your finger to move the basket. 20 seconds.",(c,x,go,alive)=>{const s=A.S.rin;let bx=320,on=false,t=0,score=0,last=0,drops=[],next=0;
 const bg=()=>{x.fillStyle="#0d0e1f";x.fillRect(0,0,640,560);x.fillStyle="rgba(255,255,255,.35)";for(let i=0;i<40;i++)x.fillRect(i*97%640,i*53%520,3,3);};
 const basket=()=>{x.fillStyle="#ffb13d";x.beginPath();x.moveTo(bx-62,490);x.lineTo(bx+62,490);x.lineTo(bx+44,540);x.lineTo(bx-44,540);x.fill();x.fillStyle="#c77d1c";x.fillRect(bx-66,484,132,12);};
 bg();basket();words(x,"Star Catch","Best: "+(s.hi.stars||0));
 c.onpointerdown=c.onpointermove=e=>{bx=clamp(at(c,e)[0],62,578);};
 const frame=now=>{if(!alive()){on=false;return;}const dt=Math.min(0.05,(now-last)/1000);last=now;t+=dt;if(t>next){next=t+0.55-Math.min(0.25,t*0.012);drops.push({x:40+Math.random()*560,y:-30,v:190+t*9+Math.random()*60,c:PAD[drops.length%4]});}
  bg();for(const d of drops){d.y+=d.v*dt;if(!d.done&&d.y>470&&d.y<520&&Math.abs(d.x-bx)<70){d.done=1;score++;tone(880+score*12,0.08,"square",0.06);}if(!d.done)star(x,d.x,d.y,24,d.c);}drops=drops.filter(d=>!d.done&&d.y<600);basket();x.fillStyle="#fff";x.font="800 34px "+FONT;x.textAlign="left";x.textBaseline="middle";x.fillText("Stars "+score,20,34);x.textAlign="right";x.fillText(Math.ceil(20-t)+" s",620,34);A.ha.live=score;
  if(t<20){requestAnimationFrame(frame);return;}on=false;go.disabled=false;go.textContent="Play again";const best=M.score(s,"stars",score);if(best)I.save(A.S);bg();words(x,score+" stars!",best?"A new best!":"Best: "+(s.hi.stars||0));A.ha.games++;};
 go.onclick=()=>{if(on)return;R.wake();on=true;go.disabled=true;go.textContent="Go!";t=0;score=0;drops=[];next=0;last=performance.now();requestAnimationFrame(frame);};});}
/* watch the lights, then tap them back */
function echoGame(A){game(A,"Echo Lights","Watch the lights, then tap them in the same order.",(c,x,go,alive)=>{const s=A.S.rin;let seq=[],pos=0,lit=-1,turn=false;const box=i=>[20+(i%2)*310,20+Math.floor(i/2)*270,290,250];
 const draw=msg=>{x.fillStyle="#0d0e1f";x.fillRect(0,0,640,560);for(let i=0;i<4;i++){const[a,b,w,h]=box(i);x.globalAlpha=lit===i?1:0.34;x.fillStyle=PAD[i];x.beginPath();x.roundRect?x.roundRect(a,b,w,h,28):x.rect(a,b,w,h);x.fill();}x.globalAlpha=1;if(msg){x.fillStyle="rgba(8,10,20,.85)";x.fillRect(60,230,520,100);x.fillStyle="#fff";x.font="800 40px "+FONT;x.textAlign="center";x.textBaseline="middle";x.fillText(msg,320,280,500);}};
 const light=i=>{lit=i;tone(NOTE[i],0.25,"triangle",0.11);draw();setTimeout(()=>{if(alive()&&lit===i){lit=-1;draw();}},280);};
 const show=()=>{turn=false;pos=0;seq.push(Math.floor(Math.random()*4));A.ha.seq=seq.slice();let k=0;const next=()=>{if(!alive())return;if(k<seq.length){light(seq[k++]);setTimeout(next,520);}else{turn=true;draw();}};setTimeout(next,500);};
 draw("Best: "+(s.hi.echo||0));
 c.onpointerdown=e=>{if(!turn||!alive())return;const[px,py]=at(c,e),i=(px>325?1:0)+(py>285?2:0);light(i);if(i!==seq[pos]){turn=false;const n=seq.length-1,best=M.score(s,"echo",n);if(best)I.save(A.S);A.ha.games++;setTimeout(()=>{if(alive()){draw(n+" in a row"+(best?". New best!":""));go.disabled=false;go.textContent="Play again";}},320);return;}if(++pos>=seq.length){turn=false;setTimeout(()=>{if(alive())show();},450);}};
 go.onclick=()=>{R.wake();go.disabled=true;go.textContent="Watch...";seq=[];show();};});}

/* ---------- the room ---------- */
function screen(c,i,t){const x=c.x,w=c.w,h=c.h;x.fillStyle="#0a1230";x.fillRect(0,0,w,h);if(i===0){for(let k=0;k<7;k++)star(x,(k*67+20)%w,((k*41+t*60)%(h+20))-10,10,PAD[k%4]);x.fillStyle="#ffb13d";x.fillRect(w/2-22+Math.sin(t*2)*60,h-22,44,12);}else if(i===1){for(let k=0;k<4;k++){x.globalAlpha=Math.floor(t*3)%4===k?1:0.3;x.fillStyle=PAD[k];x.fillRect(20+(k%2)*110,14+Math.floor(k/2)*64,96,56);}x.globalAlpha=1;}else{for(let k=0;k<12;k++){const v=20+60*Math.abs(Math.sin(t*3+k));x.fillStyle=PAD[k%4];x.fillRect(8+k*20,h-10-v,14,v);}}
 x.fillStyle="#fff";x.font="800 22px "+FONT;x.textAlign="center";x.textBaseline="top";x.fillText(["STAR CATCH","ECHO LIGHTS","MUSIC"][i],w/2,6);c.t.needsUpdate=true;}
D.in_hall={enter(A){const h=A.ha={song:-1,t:0,beat:-1,notes:0,dance:0,games:0,live:0,order:null,mesh:null,count:0,drawn:-1,screens:[],tiles:[]};A.cf=h;
  A.spots.cabs.forEach((p,i)=>{const t=R.canvasTex(240,156);screen(t,i,0);h.screens.push(t);R.place(A,R.flat(t.t,p[3],p[4]),p[0]+0.006,p[1],p[2],Math.PI/2);});
  const geo=new THREE.PlaneGeometry(0.86,0.86).rotateX(-Math.PI/2);A.spots.tiles.forEach((p,i)=>{const m=new THREE.MeshBasicMaterial({color:new THREE.Color(PAD[(i*3+Math.floor(i/5))%4]),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});m.userData.rwp=1;m.userData.lin=1;const q=new THREE.Mesh(i?geo.clone():geo,m);q.position.set(p[0],0.03,p[1]);A.group.add(q);h.tiles.push(q);});
  R.sign(A,"STARLIGHT ARCADE",A.spots.sign,5);},
 tick(A,dt){const h=A.ha;if(!A.S.paused)music(A,dt);const beat=h.song>=0?Math.floor(h.t/(SONGS[h.song].step*2)):Math.floor(A.t*0.7);
  if(beat!==h.lit){h.lit=beat;h.tiles.forEach((q,i)=>{q.material.opacity=h.song>=0?((i*7+beat*3)%5<2?0.55:0.08):((i+beat)%9===0?0.3:0);});}
  const f=Math.floor(A.t*8);if(f!==h.drawn){h.drawn=f;const i=f%3;screen(h.screens[i],i,A.t);}
  const b=A.spots.barista;R.fig(A,"juice",9,b[0],b[1],-Math.PI/2);const d=A.spots.dj;R.fig(A,"dj",3,d[0],d[1],0,{wave:h.song>=0});if(A.fake&&A.fake.fk){const F=A.fake.fk.fig;if(F.length)F[F.length-1].y=A.oy+(A.spots.djy||0);}
  A.spots.dancers.forEach((p,i)=>{const on=h.song>=0,s=on?SONGS[h.song].step:1,a=h.t*Math.PI/s/2+i*1.7;R.fig(A,"dancer"+i,i*2+1,p[0]+(on?Math.sin(a*0.5)*0.22:0),p[1],on?Math.sin(a*0.35+i)*1.2+(i%2?Math.PI:0):Math.atan2(-p[0],2-p[1]),{wave:on&&(Math.floor(h.t/2)+i)%2===0});});
  if(h.dance){const w=A.walk,[px,pz]=R.here(A);const onFloor=Math.abs(px)<2.7&&Math.abs(pz+0.4)<2.8;const inp=RWUI.walkInput(A.S);if(!onFloor||h.song<0||Math.hypot(inp.mx||0,inp.mz||0)>0.1)stopDance(A);else{const beat=h.t/(SONGS[h.song].step*2);w.yaw=A.S.cy+Math.PI+Math.sin(beat*Math.PI/4)*0.45;   /* he turns to face you */
   w.hm=dancePose(A,beat);w.gy=A.oy;h.posed=1;}}else if(h.posed)stopDance(A);},
 acts(A){const h=A.ha,L=[],[px,pz]=R.here(A),c=A.spots.counter;
  if(A.sit){R.orderActs(A,h,"juice","Juice Bar",L,true);L.push({k:"stand",t:"Stand up",i:IC.out,f:()=>{H.stand(A);R.serve(A);}});return L;}
  const cab=A.spots.cabs.findIndex(p=>Math.hypot(px-(p[0]+0.6),pz-p[2])<1.15);
  if(cab===0)L.push({k:"catch",t:"Play Star Catch",i:IC.play,hot:1,f:()=>catchGame(A)});else if(cab===1)L.push({k:"echo",t:"Play Echo Lights",i:IC.play,hot:1,f:()=>echoGame(A)});else if(cab===2)L.push({k:"juke",t:h.song<0?"Play music":"Next song",i:IC.note,hot:1,f:()=>setSong(A,(h.song+1)%SONGS.length)});
  const floor=Math.abs(px)<2.7&&Math.abs(pz+0.4)<2.8,stage=pz<-3.6&&Math.abs(px)<3.6;
  if(stage||floor){L.push({k:"music",t:h.song<0?"Start the music":"Change song",i:IC.note,hot:h.song<0,f:()=>setSong(A,(h.song+1)%SONGS.length)});if(h.song>=0)L.push({k:"quiet",t:"Stop the music",i:IC.stop,f:()=>setSong(A,-1)});}
  if(floor)L.push({k:"dance",t:h.dance?"Stop dancing":"Dance",i:IC.people,hot:!h.dance,f:()=>{if(h.dance){stopDance(A);return;}if(h.song<0)setSong(A,0);h.dance=1;}});
  if(Math.hypot(px-c[0],pz-c[1])<2){R.orderActs(A,h,"juice","Juice Bar",L,true);const i=R.seatAt(A,A.spots.seats);if(i>=0){const s=A.spots.seats[i];L.push({k:"sit",t:"Sit at the bar",i:IC.sit,f:()=>{H.sit(A,s[0],s[1],s[2],s[3]);R.serve(A);}});}}
  const g=I.guardAct(A);if(g)L.push(g);return L;},
 leave(A){stopDance(A);H.stand(A);R.dropTreat(A,A.ha.mesh);A.ha.mesh=null;A.ha.song=-1;},
 info:A=>({song:A.ha.song,notes:A.ha.notes,dance:A.ha.dance,games:A.ha.games,live:A.ha.live,order:A.ha.order&&A.ha.order.id,sips:A.ha.order?A.ha.order.sips:0,best:Object.assign({},A.S.rin.hi),seq:A.ha.seq||null})};
})();
