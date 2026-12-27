/* rw_act_beat.js - the show on the harbour stage (job 1226-1724), used by both versions. Notes come down, tap the lane when they reach the line.
   The music is our own: written here as numbers and played with the game's own tones. No recordings, no words that are sung.
   level 1-3: three lanes, slower, a wide window. level 4-6: four lanes, faster, a tighter one. */
(function(G){
"use strict";
const LV={1:{lanes:3,bpm:84,bars:10,win:0.20,dens:0},2:{lanes:3,bpm:94,bars:12,win:0.18,dens:1},3:{lanes:3,bpm:104,bars:14,win:0.17,dens:1},4:{lanes:4,bpm:92,bars:12,win:0.13,dens:1},5:{lanes:4,bpm:104,bars:15,win:0.12,dens:2},6:{lanes:4,bpm:114,bars:18,win:0.11,dens:2}};
/* two tunes, one per version. Steps are eighth notes: number = place in the scale, null = rest. A bar has eight. */
const TUNE={kid:{root:261.63,scale:[0,2,4,7,9],bass:[0,0,-3,-5],
  a:[[0,null,2,null,3,null,2,null],[4,null,3,null,2,null,null,null],[2,null,3,null,4,null,5,null],[4,null,2,null,0,null,null,null]],b:[[5,null,4,3,5,null,4,3],[2,null,3,null,4,null,null,null],[5,null,4,3,2,null,3,4],[5,null,null,5,7,null,null,null]]},
 adult:{root:220,scale:[0,3,5,7,10],bass:[0,0,-4,-2],
  a:[[0,null,null,2,3,null,2,null],[0,null,3,null,4,null,null,3],[2,null,null,3,4,null,3,2],[0,null,2,null,0,null,null,null]],b:[[5,null,4,5,null,4,3,null],[4,null,3,4,null,2,0,null],[5,null,4,5,7,null,5,4],[3,4,3,null,2,null,0,null]]}};
const freq=(T,n)=>{const o=Math.floor(n/5),i=((n%5)+5)%5;return T.root*Math.pow(2,o+T.scale[i]/12);};
function song(level){const L=LV[level]||LV[1],T=TUNE[L.lanes===3?"kid":"adult"],beat=60/L.bpm,e=beat/2,ev=[],notes=[],lead=beat*4;for(let i=0;i<4;i++)ev.push({t:i*beat,k:"stick"});
 for(let b=0;b<L.bars;b++){const t0=lead+b*4*beat,part=(b>>2)%2?T.b:T.a,row=part[b%4],bs=T.root/4*Math.pow(2,T.bass[(b>>1)%4]/12);
  for(let i=0;i<8;i++){const t=t0+i*e;if(i===0||i===4||i===3&&L.lanes===4)ev.push({t,k:"kick"});if(i===2||i===6)ev.push({t,k:"clap"});ev.push({t,k:"hat",v:i%2?0.5:1});if(i%4===0||i===6)ev.push({t,k:"bass",f:bs,d:e*1.6});
   const n=row[i];if(n!=null){ev.push({t,k:"lead",f:freq(T,n),d:e*1.7});const strong=i%4===0,ok=L.dens===2||L.dens===1&&(i%2===0||b%2===1)||L.dens===0&&i%2===0&&(strong||b>1);if(ok&&b<L.bars)notes.push({t,lane:Math.max(0,Math.min(L.lanes-1,Math.floor((n%8)/8*L.lanes))),f:freq(T,n),hit:0});}}
  if(b%4===3)ev.push({t:t0+7*e,k:"clap"});}
 // the same lane never twice in a row for more than three notes: more to do for both hands
 let run=0;notes.forEach((q,i)=>{if(i&&q.lane===notes[i-1].lane){if(++run>1){q.lane=(q.lane+1+(i%2))%L.lanes;run=0;}}else run=0;});ev.sort((a,b)=>a.t-b.t);return{L,ev,notes,end:lead+L.bars*4*beat+0.8,beat};}
const sim={
 new(seed,level){const s=song(level);return{level,L:s.L,song:s,notes:s.notes,t:0,i:0,over:false,ev:[],combo:0,best:0,press:new Array(s.L.lanes).fill(0),fx:[],good:0,cheer:0,word:0};},
 input(st,e){if(st.over||e.k!=="tap"||!(e.lane>=0&&e.lane<st.L.lanes))return;st.press[e.lane]=0.16;let b=null,bd=st.L.win;for(const n of st.notes){if(n.hit||n.lane!==e.lane)continue;const d=Math.abs(n.t-st.t);if(d<=bd){bd=d;b=n;}if(n.t>st.t+0.4)break;}
  if(!b){st.fx.push({lane:e.lane,t:0,k:0});return;}const p=bd<st.L.win*0.5?1:0.6;b.hit=p;st.good+=p;st.combo++;st.best=Math.max(st.best,st.combo);st.fx.push({lane:e.lane,t:0,k:p});st.ev.push({k:"hit",f:b.f,p});if(st.combo%10===0){st.cheer=1.4;st.word++;st.ev.push({k:"cheer"});}},
 step(st,dt){if(st.over)return;st.t+=dt;st.cheer=Math.max(0,st.cheer-dt);for(let i=0;i<st.press.length;i++)st.press[i]=Math.max(0,st.press[i]-dt);for(const f of st.fx)f.t+=dt;st.fx=st.fx.filter(f=>f.t<0.6);const E=st.song.ev;while(st.i<E.length&&E[st.i].t<=st.t){st.ev.push(E[st.i]);st.i++;}
  for(const n of st.notes)if(!n.hit&&!n.miss&&st.t-n.t>st.L.win){n.miss=1;st.combo=0;}while(st.ev.length>60)st.ev.shift();if(st.t>st.song.end)st.over=true;},
 score:st=>st.notes.length?Math.round(100*st.good/st.notes.length):0};
const bot=st=>{for(const n of st.notes)if(!n.hit&&!n.miss&&Math.abs(n.t-st.t)<0.02)sim.input(st,{k:"tap",lane:n.lane});};

const COL=["#ffb02e","#35c4b0","#f0608a","#7aa8ff"],AH=1.9;   // seconds a note is seen before the line
function lay(st,W,H){const n=st.L.lanes,wide=W>H,bw=Math.min(W*0.96,wide?H*0.95:W*0.96),tw=bw*0.42,y0=wide?H*0.18:H*0.26,y1=H-(wide?84:128);return{n,bw,tw,y0,y1,cx:W/2,X:(l,p)=>W/2+(l-n/2)*(tw+(bw-tw)*p)/n,Y:p=>y0+(y1-y0)*p};}
function draw(c,st,W,H,E){const v=st._v=lay(st,W,H),b=(st.t/st.song.beat)%1,pulse=Math.pow(1-b,2);let q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,"#0f1630");q.addColorStop(0.55,E.kid?"#2b3566":"#241a35");q.addColorStop(1,"#0a0d18");c.fillStyle=q;c.fillRect(0,0,W,H);
 // harbour behind the stage: water, the big wheel, the stage roof with lamps
 const hz=H*0.30;c.fillStyle=E.kid?"#3a4f8c":"#1b2440";c.fillRect(0,hz-H*0.05,W,H*0.05);c.strokeStyle="rgba(255,255,255,.22)";c.lineWidth=2;const wr=H*0.13,wx=W*0.84,wy=hz-wr*0.85;c.beginPath();c.arc(wx,wy,wr,0,7);c.stroke();for(let i=0;i<10;i++){const a=i*0.628+st.t*0.12;c.beginPath();c.moveTo(wx,wy);c.lineTo(wx+Math.cos(a)*wr,wy+Math.sin(a)*wr);c.stroke();c.fillStyle=i%2?"#ffd13b":"#f0608a";c.beginPath();c.arc(wx+Math.cos(a)*wr,wy+Math.sin(a)*wr,4,0,7);c.fill();}
 c.fillStyle="#141a2c";c.fillRect(0,0,W,Math.max(54,H*0.075));for(let i=0;i<7;i++){const x=W*(i+0.5)/7,on=(Math.floor(st.t/st.song.beat)+i)%2===0,col=COL[i%v.n];c.fillStyle="#0a0d16";c.fillRect(x-11,Math.max(54,H*0.075)-6,22,16);const y=Math.max(54,H*0.075)+10,a=0.05+(on?0.13*pulse:0.02);c.fillStyle=col;c.globalAlpha=a;const dx=Math.sin(st.t*0.8+i)*W*0.10;c.beginPath();c.moveTo(x-7,y);c.lineTo(x+7,y);c.lineTo(x+dx+W*0.10,H*0.8);c.lineTo(x+dx-W*0.10,H*0.8);c.fill();c.globalAlpha=1;}
 // the crowd: heads and hands, moving with the beat
 const cy=H*0.40;for(let r=0;r<3;r++)for(let i=0,s=W/(18+r*-3);i<=18-r*3;i++){const h=((i*31+r*17)%13)/13,x=(i+(r%2)*0.5)*s,y=cy+r*H*0.045-(pulse*7+(st.cheer>0?Math.abs(Math.sin(st.t*8+h*7))*12:0))*(0.5+h);c.fillStyle=["#1a2240","#151b34","#10152a"][r];c.beginPath();c.arc(x,y,s*0.26,0,7);c.fill();c.fillRect(x-s*0.4,y+s*0.2,s*0.8,H*0.2);if(h>0.55||st.cheer>0){c.strokeStyle=c.fillStyle;c.lineWidth=s*0.13;c.lineCap="round";c.beginPath();c.moveTo(x+s*0.25,y+s*0.4);c.lineTo(x+s*0.38,y-s*0.62);c.stroke();}}
 // lanes
 for(let l=0;l<v.n;l++){const on=st.press[l]>0;c.beginPath();c.moveTo(v.X(l,0),v.Y(0));c.lineTo(v.X(l+1,0),v.Y(0));c.lineTo(v.X(l+1,1.25),v.Y(1.25));c.lineTo(v.X(l,1.25),v.Y(1.25));c.closePath();c.fillStyle=l%2?"rgba(12,17,36,.90)":"rgba(20,27,52,.90)";c.fill();if(on){c.fillStyle=COL[l];c.globalAlpha=0.35;c.fill();c.globalAlpha=1;}c.strokeStyle="rgba(255,255,255,.16)";c.lineWidth=1.5;c.stroke();}
 c.fillStyle="rgba(255,255,255,.9)";c.fillRect(v.X(0,1),v.Y(1)-2,v.X(v.n,1)-v.X(0,1),4);
 for(let l=0;l<v.n;l++){const x=(v.X(l,1)+v.X(l+1,1))/2,w=(v.X(l+1,1)-v.X(l,1))*0.38;c.strokeStyle=COL[l];c.lineWidth=5;c.beginPath();c.ellipse(x,v.Y(1),w*(1+(st.press[l]>0?0.12:0)),w*0.44,0,0,7);c.stroke();c.fillStyle="rgba(10,14,28,.7)";c.fill();}
 const N=st.notes;for(let i=N.length-1;i>=0;i--){const n=N[i],p=1-(n.t-st.t)/AH;if(n.hit||p<0||p>1.22)continue;const e=p<1?Math.pow(p,1.25):p,x=(v.X(n.lane,e)+v.X(n.lane+1,e))/2,w=(v.X(n.lane+1,e)-v.X(n.lane,e))*0.36,y=v.Y(e);c.globalAlpha=n.miss?0.3:Math.min(1,p*5);c.fillStyle="rgba(0,0,0,.4)";c.beginPath();c.ellipse(x,y+w*0.18,w,w*0.44,0,0,7);c.fill();c.fillStyle=COL[n.lane];c.beginPath();c.ellipse(x,y,w,w*0.44,0,0,7);c.fill();c.fillStyle="rgba(255,255,255,.85)";c.beginPath();c.ellipse(x,y-w*0.05,w*0.52,w*0.20,0,0,7);c.fill();c.globalAlpha=1;}
 for(const f of st.fx){const x=(v.X(f.lane,1)+v.X(f.lane+1,1))/2,w=(v.X(f.lane+1,1)-v.X(f.lane,1))*0.4;if(f.k){c.strokeStyle=f.k===1?"#fff":COL[f.lane];c.globalAlpha=1-f.t/0.6;c.lineWidth=4;c.beginPath();c.ellipse(x,v.Y(1),w*(1+f.t*1.6),w*0.44*(1+f.t*1.6),0,0,7);c.stroke();c.font="800 "+Math.round(20+w*0.16)+"px "+E.font;c.textAlign="center";c.fillStyle="#fff";c.fillText(f.k===1?E.T.perfect:E.T.nice,x,v.Y(1)-w*0.6-f.t*60);c.globalAlpha=1;}}
 if(st.combo>=5){c.fillStyle="#fff";c.textAlign="center";c.textBaseline="middle";c.font="800 "+Math.round(Math.min(W,H)*0.075)+"px "+E.font;c.globalAlpha=0.92;c.fillText(st.combo+(E.kid?" in a row":" straight"),W/2,v.y0-Math.min(W,H)*0.085);c.globalAlpha=1;}if(st.cheer>0&&st.word){c.globalAlpha=Math.min(1,st.cheer);c.fillStyle="#ffd13b";c.font="800 "+Math.round(Math.min(W,H)*0.06)+"px "+E.font;c.textAlign="center";c.fillText(E.T.hype[(st.word-1)%E.T.hype.length],W/2,v.y0-Math.min(W,H)*0.005);c.globalAlpha=1;}
 if(st.t<st.song.beat*4){const k=4-Math.floor(st.t/st.song.beat);c.fillStyle="#fff";c.textAlign="center";c.textBaseline="middle";c.font="800 "+Math.round(Math.min(W,H)*0.24)+"px "+E.font;c.globalAlpha=0.4+0.6*pulse;c.fillText(k,W/2,H*0.55);c.globalAlpha=1;}}
/* every finger counts on its own. Any height of the screen works, only the lane matters */
const ptr=(st,k,x,y,W,H)=>{if(k!=="down")return;const v=lay(st,W,H),l=Math.floor((x-v.X(0,1))/(v.X(1,1)-v.X(0,1)));sim.input(st,{k:"tap",lane:Math.max(0,Math.min(v.n-1,l))});};
const key=(st,k)=>{const m=st.L.lanes===3?{ArrowLeft:0,ArrowDown:1,ArrowRight:2,a:0,s:1,d:2,1:0,2:1,3:2}:{a:0,s:1,d:2,f:3,1:0,2:1,3:2,4:3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};if(m[k]==null)return false;sim.input(st,{k:"tap",lane:m[k]});return true;};
const snd=(e,G2)=>{if(e.k==="kick")G2.tone(115,0.16,"sine",0.26,42);else if(e.k==="clap")G2.noise(0.09,0.12,1900);else if(e.k==="hat")G2.noise(0.03,0.035*(e.v||1),7000);else if(e.k==="stick")G2.tone(1400,0.03,"square",0.05);else if(e.k==="bass")G2.tone(e.f,e.d,"triangle",0.16);else if(e.k==="lead")G2.tone(e.f,e.d,"triangle",0.055);else if(e.k==="hit")G2.tone(e.f*2,0.16,"triangle",0.08);else if(e.k==="cheer")G2.noise(0.7,0.07,1100);};
const A={beat:{sim,bot,draw,ptr,key,snd,multi:1,chip:st=>sim.score(st)+"%",how:{kid:["Tap when a note lands on the line."],adult:["Tap each lane as the note reaches the line."]}}};
if(G.RWH)Object.assign(G.RWH.acts,A);if(typeof module!=="undefined")module.exports=A;
})(typeof window!=="undefined"?window:globalThis);
