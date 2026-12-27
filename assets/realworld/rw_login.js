/* rw_login.js - who is playing? (job 1226-1724). Player list, one save per player, code pad, new player, grown-up check.
   Used by the stand-alone apps only; loaded by the page itself, before the city. Knows nothing about the city.
   Storage, with <k> = the app's own prefix:
     <k>_v1       the save from before there were players. Never deleted. The first player who signs in gets it, and it stays a live copy of his save.
     <k>_v1_bak   that old save exactly as it was found. Written once, never again.
     <k>_p_v1     the player list {v,last,claimed,players:[{id,name,color,src,salt,hash,ch,made}]}. A code is never in here, only a salted hash of it.
     <k>_s_<id>   one save per player.
   An outside list of players (o.lz) is only ever READ, and only id, name and colour are copied. Its codes are looked up again at the moment of typing.
   No name or code goes into an address, a log or a request. */
(function(G){
"use strict";
/* ---------- SHA-256 in plain code: a test address without https has no crypto.subtle ---------- */
const K=(()=>{const k=[],h=[];let n=2;const f=x=>((x-Math.floor(x))*4294967296)|0;while(k.length<64){let p=1;for(let i=2;i*i<=n;i++)if(n%i===0){p=0;break;}if(p){if(h.length<8)h.push(f(Math.pow(n,1/2)));k.push(f(Math.pow(n,1/3)));}n++;}return{k,h};})();
function sha256(bytes){const l=bytes.length,n=((l+8>>6)+1)*64,b=new Uint8Array(n);b.set(bytes);b[l]=128;const dv=new DataView(b.buffer);dv.setUint32(n-8,Math.floor(l/536870912));dv.setUint32(n-4,l<<3);
 const H=K.h.slice(),w=new Int32Array(64),r=(x,s)=>x>>>s|x<<32-s;
 for(let o=0;o<n;o+=64){for(let i=0;i<16;i++)w[i]=dv.getInt32(o+i*4);for(let i=16;i<64;i++){const a=w[i-15],c=w[i-2];w[i]=w[i-16]+(r(a,7)^r(a,18)^a>>>3)+w[i-7]+(r(c,17)^r(c,19)^c>>>10)|0;}
  let[a,c,d,e,f,g,h,j]=H;for(let i=0;i<64;i++){const t=j+(r(f,6)^r(f,11)^r(f,25))+(f&g^~f&h)+K.k[i]+w[i]|0,u=(r(a,2)^r(a,13)^r(a,22))+(a&c^a&d^c&d)|0;j=h;h=g;g=f;f=e+t|0;e=d;d=c;c=a;a=t+u|0;}
  [a,c,d,e,f,g,h,j].forEach((v,i)=>H[i]=H[i]+v|0);}
 const out=new Uint8Array(32),q=new DataView(out.buffer);H.forEach((v,i)=>q.setInt32(i*4,v));return out;}
const utf=s=>{const u=unescape(encodeURIComponent(s)),b=new Uint8Array(u.length);for(let i=0;i<u.length;i++)b[i]=u.charCodeAt(i);return b;};
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
function hashOf(salt,code){let b=sha256(utf(salt+":"+code));for(let i=0;i<5000;i++)b=sha256(b);return hex(b);}
function salt(){const b=new Uint8Array(16);try{G.crypto.getRandomValues(b);}catch(e){for(let i=0;i<16;i++)b[i]=Math.random()*256;}return hex(b);}

const COLORS=["#4aa3e0","#7c5cf0","#43ae6f","#e0574a","#d98a1c","#c2508f","#2d8f9e","#5b6bd6"];
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const shade=(c,f)=>{const h=/^#[0-9a-f]{6}$/i.test(c)?c.slice(1):"4aa3e0",to=[31,60,112],m=i=>Math.round(parseInt(h.substr(i*2,2),16)*(1-f)+to[i]*f);return"rgb("+m(0)+","+m(1)+","+m(2)+")";};
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);

/* ================= the store: no screen in this half ================= */
function make(o){
 const st=o.store||(()=>{try{return G.localStorage;}catch(e){return null;}})(),k=o.pre,OLD=k+"_v1",BAK=k+"_v1_bak",REG=k+"_p_v1",SV=id=>k+"_s_"+id;
 const L={o,cur:null,full:0,single:0,note:null,onFull:null,OLD,BAK,REG,SV};
 const get=n=>{try{return st.getItem(n);}catch(e){return null;}},put=(n,v)=>{try{st.setItem(n,v);return true;}catch(e){return false;}};
 const parse=s=>{try{const p=JSON.parse(s);return obj(p)?p:null;}catch(e){return null;}};
 function reg(){const r=parse(get(REG)),out={v:1,last:null,claimed:null,players:[]};if(!r)return out;const seen={};
  for(const p of Array.isArray(r.players)?r.players:[]){if(!obj(p)||typeof p.id!=="string"||!p.id||seen[p.id])continue;seen[p.id]=1;const q={id:p.id,name:String(p.name||"Player").slice(0,20),color:/^#[0-9a-f]{6}$/i.test(p.color)?p.color:COLORS[0],src:p.src==="lz"?"lz":"here",made:+p.made||0};if(q.src==="here"&&typeof p.hash==="string"&&typeof p.salt==="string"){q.salt=p.salt;q.hash=p.hash;}if(typeof p.ch==="string")q.ch=p.ch.slice(0,30);out.players.push(q);}
  if(typeof r.claimed==="string")out.claimed=r.claimed;if(typeof r.last==="string")out.last=r.last;return out;}
 const putReg=r=>put(REG,JSON.stringify(r));
 /* the outside list, read at this very moment: [{id,name,color,hasPin}] */
 function lzList(){if(!o.lz)return[];let a=null;try{a=o.lz();}catch(e){}return(Array.isArray(a)?a:[]).filter(p=>obj(p)&&p.id!=null).map(p=>({id:String(p.id),name:String(p.name||"Player").slice(0,20),color:/^#[0-9a-f]{6}$/i.test(p.color)?p.color:COLORS[0],hasPin:!!p.pin}));}
 function checkLz(id,typed){let a=null;try{a=o.lz();}catch(e){}const p=(a||[]).find(q=>q&&String(q.id)===id);return!!(p&&p.pin&&String(typed)===String(p.pin));}
 /* everybody who can play here */
 L.list=()=>{const r=reg(),z=lzList(),out=[];for(const p of z){const q=r.players.find(x=>x.id===p.id);out.push({id:p.id,name:p.name,color:p.color,src:"lz",pin:p.hasPin,ch:q&&q.ch||""});}
  for(const p of r.players){if(z.some(q=>q.id===p.id))continue;out.push({id:p.id,name:p.name,color:p.color,src:p.src,pin:p.src==="here"&&!!p.hash,gone:p.src==="lz",ch:p.ch||""});}return out;};
 L.hasLz=()=>lzList().length>0;L.find=id=>L.list().find(p=>p.id===id)||null;L.reg=reg;
 L.last=()=>{const id=reg().last,p=id&&L.find(id);return p&&!p.gone?p:null;};
 L.check=(id,typed)=>{const p=L.find(id);if(!p||p.gone)return false;if(p.src==="lz")return checkLz(id,typed);const q=reg().players.find(x=>x.id===id);return!!(q&&q.hash&&hashOf(q.salt,String(typed))===q.hash);};
 const code4=c=>/^\d{4}$/.test(String(c));
 L.addHere=(name,pin,fix)=>{name=String(name||"").trim().replace(/\s+/g," ").slice(0,20);if(!name||(o.pinNeeded||pin!=null&&pin!=="")&&!code4(pin))return null;const r=reg(),p={id:"h"+Date.now()+Math.floor(Math.random()*1e4),name,color:COLORS[r.players.length%COLORS.length],src:"here",made:Date.now()};if(fix&&fix.id&&!r.players.some(q=>q.id===fix.id)){p.id=String(fix.id);p.color=fix.color||p.color;}if(code4(pin)){p.salt=salt();p.hash=hashOf(p.salt,String(pin));}r.players.push(p);if(!putReg(r)){L.full=1;if(L.onFull)L.onFull();return null;}return p.id;};
 L.setPin=(id,pin)=>{const r=reg(),p=r.players.find(q=>q.id===id);if(!p||p.src!=="here")return false;if(pin==null||pin===""){delete p.salt;delete p.hash;}else{if(!code4(pin))return false;p.salt=salt();p.hash=hashOf(p.salt,String(pin));}return putReg(r);};
 L.label=t=>{if(!L.cur||L.single)return;const r=reg(),p=r.players.find(q=>q.id===L.cur);if(p&&p.ch!==t){p.ch=String(t||"").slice(0,30);putReg(r);}};
 const fresh=p=>Object.assign(o.fresh(),p||{});
 /* sign in: returns this player's whole save. The old single save goes to the first one who does it, after a copy of it was made and read back. */
 L.enter=id=>{const p=L.find(id);if(!p)return null;const r=reg();let q=r.players.find(x=>x.id===id);if(!q){q={id,name:p.name,color:p.color,src:p.src,made:Date.now()};r.players.push(q);}q.name=p.name;q.color=p.color;
  const old=get(OLD);let s=get(SV(id));L.single=0;
  if(old!=null&&!r.claimed&&s==null){
   if(get(BAK)==null)put(BAK,old);
   if(get(BAK)!==old&&!(get(BAK)!=null&&parse(get(BAK))))return keepOld(old);
   if(!parse(old))s=null;   // damaged: the copy is kept, he starts fresh
   else{if(!put(SV(id),old)||get(SV(id))!==old){try{st.removeItem(SV(id));}catch(e){}return keepOld(old);}s=old;}
   r.claimed=id;}
  else if(old==null&&!r.claimed)r.claimed=id;   // nobody played before: his save is also kept under the old name, so going back to an older version loses nothing
  if(r.claimed===id&&old!=null&&s!=null&&old!==s){   // the same number on both but other content: an older version of the app was played in between, and it only knows the old name
   const a=parse(old),b=parse(s);if(a&&b&&(+a.sv||0)>=(+b.sv||0))s=old;}
  r.last=id;if(!putReg(r)&&!parse(get(REG)))L.full=1;L.cur=id;L.claimed=r.claimed===id;return fresh(parse(s));};
 function keepOld(old){L.single=1;L.cur="_";L.full=1;L.note="This device is almost full, so only one player can play. Your game is safe.";return fresh(parse(old));}
 L.save=P=>{if(!L.cur)return false;P.sv=(+P.sv||0)+1;const s=JSON.stringify(P);let ok;if(L.single)ok=put(OLD,s);else{ok=put(SV(L.cur),s);if(ok&&L.claimed)ok=put(OLD,s);}if(ok)L.full=0;else if(!L.full){L.full=1;if(L.onFull)L.onFull();}return ok;};
 L.leave=()=>{const r=reg();r.last=null;putReg(r);L.cur=null;};
 return L;}

/* ================= the screens ================= */
const ICO={back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H20v14H9l-6-7z"/><path d="M12 9.5l5 5m0-5l-5 5"/></svg>',go:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l7 6-7 6z" fill="currentColor"/></svg>'};
const ONES=["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
function screens(L){
 const o=L.o,W=o.words||{},D=document,kid=o.look!=="dark";let root=null,cb=null,keyF=null,tm=0;
 const el=q=>root.querySelector(q),on=(q,f)=>{const e=el(q);if(e)e.onclick=f;};
 function show(html,cls){if(!root){root=D.createElement("div");root.id="lg";D.body.appendChild(root);}root.className="lg "+(kid?"lg-kid":"lg-dark");root.innerHTML='<div class="lg-in '+(cls||"")+'">'+html+"</div>";root.scrollTop=0;keyF=null;}
 function toast(t){let e=root.querySelector(".lg-toast");if(e)e.remove();e=D.createElement("div");e.className="lg-toast";e.setAttribute("role","alert");e.textContent=t;root.appendChild(e);clearTimeout(tm);tm=setTimeout(()=>e.remove(),2200);}
 D.addEventListener("keydown",e=>{if(root&&keyF&&!/INPUT/.test((e.target||{}).tagName||"")&&keyF(e.key))e.preventDefault();});
 function enter(id){const P=L.enter(id);if(!P)return pick();const c=cb;cb=null;if(root){root.remove();root=null;}keyF=null;c(P);if(L.note&&o.toast)o.toast(L.note);}
 const face=(p,s)=>'<span class="lg-face" style="background:'+p.color+(s?";width:"+s+"px;height:"+s+"px":"")+'">'+esc(p.name.charAt(0).toUpperCase())+"</span>";
 /* 1. who is playing? */
 function pick(){const A=L.list();if(!A.length)return maker();
  show('<div class="lg-scene" role="img" aria-label="The city at dusk"></div><div class="lg-panel"><h1>'+esc(o.title)+'</h1><section class="lg-dock"><h2>Who is playing?</h2>'+A.map((p,i)=>'<button class="lg-tile'+(p.gone?" gone":"")+'" data-i="'+i+'" style="background:linear-gradient(140deg,'+p.color+","+shade(p.color,0.5)+');animation-delay:'+i*0.08+'s"><span class="lg-av">'+esc(p.name.charAt(0).toUpperCase())+'</span><span class="lg-nm"><b>'+esc(p.name)+"</b>"+(p.gone?"<i>"+esc(W.gone||"")+"</i>":p.ch?"<i>"+esc(p.ch)+"</i>":"")+'</span><span class="lg-go">'+ICO.go+"</span></button>").join("")
   +(L.hasLz()?'<p class="lg-note">'+esc(W.add||"")+"</p>":'<button class="lg-btn" id="lgNew">＋ New player</button>')+"</section></div>","lg-two");
  root.querySelectorAll(".lg-tile").forEach(b=>b.onclick=()=>{const p=A[+b.dataset.i];p.gone?grown(()=>{enterGone(p);},pick):p.pin?pad(p):enter(p.id);});on("#lgNew",()=>maker(1));}
 const enterGone=p=>enter(p.id);
 /* 2. the code pad. The boxes are updated one by one, the screen is never drawn again while he types. */
 const PAD='<div class="lg-pad">'+[1,2,3,4,5,6,7,8,9].map(n=>'<button data-n="'+n+'">'+n+"</button>").join("")+'<button data-n="b" class="sm" aria-label="Backspace">'+ICO.back+'</button><button data-n="0">0</button><button data-n="c" class="sm">Clear</button></div>';
 function keys(max,okSel,draw,submit){let buf="";const upd=()=>{draw(buf);const b=el(okSel);if(b)b.disabled=max===4?buf.length!==4:!buf.length;};const press=k=>{if(k==="b")buf=buf.slice(0,-1);else if(k==="c")buf="";else if(buf.length<max)buf+=k;upd();};
  root.querySelectorAll(".lg-pad button").forEach(b=>b.onclick=()=>press(b.dataset.n));on(okSel,()=>{if(max===4?buf.length===4:buf.length)submit(buf,()=>{buf="";upd();});});
  keyF=k=>{if(/^\d$/.test(k)){press(k);return 1;}if(k==="Backspace"){press("b");return 1;}if(k==="Enter"){el(okSel).click();return 1;}};upd();}
 const BOX='<div class="lg-box" aria-live="off">'+"<i></i>".repeat(4)+"</div>",dots=b=>root.querySelectorAll(".lg-box i").forEach((e,i)=>{e.textContent=b.length>i?"●":"";});
 function pad(p){show('<div class="lg-l">'+face(p)+"<h1>Hi "+esc(p.name)+"!</h1><p>Enter your secret 4-digit code</p>"+BOX+'</div><div class="lg-r">'+PAD+'</div><div class="lg-b"><div class="lg-row"><button class="lg-btn sec" id="lgBk">← Back</button><button class="lg-btn" id="lgOk">Unlock ✓</button></div><button class="lg-link" id="lgFg">Forgot code?</button></div>',"lg-pin");
  on("#lgBk",pick);on("#lgFg",()=>p.src==="lz"?forgotLz(p):forgot(p));keys(4,"#lgOk",dots,(b,clr)=>{if(L.check(p.id,b))enter(p.id);else{toast("Oops — that's not it. Try again!");clr();}});}
 function forgotLz(p){show('<div class="lg-card">'+face(p)+"<h1>Forgot your code?</h1><p>"+esc(W.forgot||"")+'</p><button class="lg-btn" id="lgBk">← Back</button></div>',"lg-one");on("#lgBk",()=>pad(p));}
 function forgot(p){grown(()=>newCode(p.name,c=>{L.setPin(p.id,c);enter(p.id);},()=>pad(p),1),()=>pad(p));}
 /* 3. a code twice. none=1: "No code" is offered too */
 function newCode(name,done,back,none){let first=null;const step=()=>{show('<div class="lg-l"><h1>'+(first?"One more time":kid?"Make a secret code":"Choose a code")+"</h1><p>"+(first?"Type the same 4 numbers again":"Pick 4 numbers only you know")+"</p>"+BOX+'</div><div class="lg-r">'+PAD+'</div><div class="lg-b"><div class="lg-row"><button class="lg-btn sec" id="lgBk">← Back</button><button class="lg-btn" id="lgOk">'+(first?"Save code ✓":"Next")+"</button></div>"+(none&&!first?'<button class="lg-link" id="lgNo">No code</button>':"")+"</div>","lg-pin");
   on("#lgBk",()=>{if(first){first=null;step();}else back();});on("#lgNo",()=>done(null));keys(4,"#lgOk",dots,b=>{if(!first){first=b;step();}else if(b===first)done(b);else{first=null;step();toast("Those did not match. Try again!");}});};step();}
 /* 4. make a player on this device */
 function maker(back,typed){const had=!back&&(()=>{try{return o.store?0:localStorage.getItem(L.OLD)!=null;}catch(e){return 0;}})();
  show('<div class="lg-scene" role="img" aria-label="The city at dusk"></div><div class="lg-panel"><h1>'+(kid?"Make your player":"New player")+"</h1>"+(had?'<p class="lg-safe">Your city is saved. It will be yours again.</p>':"")+'<section class="lg-dock"><label for="lgNm">'+(kid?"Your first name":"Name")+'</label><input id="lgNm" type="text" maxlength="20" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="next">'+(W.same?'<p class="lg-note">'+esc(W.same)+"</p>":"")+'<div class="lg-row">'+(back?'<button class="lg-btn sec" id="lgBk">← Back</button>':"")+'<button class="lg-btn" id="lgOk">Next</button></div>'+(o.card?'<button class="lg-link" id="lgCard">'+esc(W.card)+"</button>":"")+"</section></div>","lg-two");
  const i=el("#lgNm");i.value=typed||"";const next=()=>{const n=i.value.trim();if(!n){toast("Type your name first");i.focus();return;}i.blur();const made=c=>{const id=L.addHere(n,c,fix);if(id)enter(id);else toast("This device is full. The player could not be saved.");};
    if(o.pinNeeded)newCode(n,made,()=>maker(back,n));else ask();
    function ask(){show('<div class="lg-card"><h1>Add a code?</h1><p>With a code, only you can open your game on this device</p><div class="lg-row"><button class="lg-btn sec" id="lgNo">No code</button><button class="lg-btn" id="lgOk">Add a code</button></div><button class="lg-link" id="lgBk">← Back</button></div>',"lg-one");on("#lgNo",()=>made(null));on("#lgOk",()=>newCode(n,made,ask));on("#lgBk",()=>maker(back,n));}};let fix=null;
  on("#lgOk",next);on("#lgBk",pick);i.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();next();}};
  /* optional, off unless the page says card:1 : a player card copied in the other app */
  on("#lgCard",()=>{const bad=()=>toast("No player card found. Copy it first.");try{G.navigator.clipboard.readText().then(t=>{const c=L.card(t);if(!c)return bad();fix=c;i.value=c.name;try{G.navigator.clipboard.writeText("").catch(()=>{});}catch(e){}next();},bad);}catch(e){bad();}});}
 /* 5. ask a grown-up: a sum in words, and a long press. Three tries, then another sum. There is always a way on. */
 function grown(ok,back){let sum=null,tries=0,held=0;const mk=()=>{const a=13+Math.floor(Math.random()*7),b=6+Math.floor(Math.random()*4),c=5+Math.floor(Math.random()*9);sum={t:ONES[a]+" times "+ONES[b]+", minus "+ONES[c],v:a*b-c};tries=0;};mk();
  show('<div class="lg-l"><h1>'+(kid?"Ask a grown-up":"Reset the code")+'</h1><p>What is <b id="lgQ"></b>?</p><div class="lg-ans" id="lgA"></div></div><div class="lg-r">'+PAD+'</div><div class="lg-b"><div class="lg-row"><button class="lg-btn sec" id="lgBk">← Back</button><button class="lg-btn lg-hold" id="lgOk"><span>Hold for 2 seconds</span></button></div></div>',"lg-pin");
  const q=()=>{el("#lgQ").textContent=sum.t;};q();on("#lgBk",back);let buf="";keys(3,"#lgOk",b=>{buf=b;el("#lgA").textContent=b;},()=>{});
  const B=el("#lgOk");B.onclick=null;const kf=keyF;keyF=k=>k==="Enter"?0:kf(k);
  const done=()=>{B.classList.remove("on");if(+buf===sum.v){ok();return;}tries++;if(tries>=3){mk();q();toast("Not right. Here is a new one.");}else toast("Not right. Try again.");for(let i=0;i<3;i++)kf("Backspace");};
  const down=e=>{if(B.disabled)return;e.preventDefault();clearTimeout(held);B.classList.add("on");held=setTimeout(done,2000);},up=()=>{clearTimeout(held);B.classList.remove("on");};
  B.addEventListener("pointerdown",down);for(const t of["pointerup","pointercancel","pointerleave"])B.addEventListener(t,up);B.addEventListener("contextmenu",e=>e.preventDefault());
  B.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&!e.repeat)down(e);});B.addEventListener("keyup",up);}
 /* the way in: the last player goes straight on */
 L.open=f=>{cb=f;const p=L.last();if(p)enter(p.id);else pick();};
 /* somebody else wants to play: save, forget who was last, open the page again */
 L.switch=()=>{L.leave();location.reload();};
 L.showing=()=>root?root.querySelector("h1").textContent:"";
 return L;}
/* a player card: "KRW1." + base64url of {id,name,color}. No code in it. */
function card(t){try{t=String(t||"").trim();if(!t.startsWith("KRW1.")||t.length>400)return null;const j=JSON.parse(decodeURIComponent(escape(atob(t.slice(5).replace(/-/g,"+").replace(/_/g,"/")))));if(!obj(j)||typeof j.id!=="string"||!/^[\w-]{1,40}$/.test(j.id)||typeof j.name!=="string"||!j.name.trim()||j.name.length>20||!/^#[0-9a-f]{6}$/i.test(j.color))return null;return{id:j.id,name:j.name.trim(),color:j.color};}catch(e){return null;}}
const RWLG={make:o=>{const L=make(o);L.card=card;return typeof document!=="undefined"&&!o.store?screens(L):L;},sha:s=>hex(sha256(utf(s))),hashOf,card,shade};
G.RWLG=RWLG;if(typeof module!=="undefined")module.exports=RWLG;
})(typeof window!=="undefined"?window:globalThis);
