/* rw_rooms_sim.js - a door in every building (job 1230-0905). Pure rules, no DOM: which buildings get a door, where it is, what room is behind it,
   what is in it and who you meet. Everything is worked out from the building's own place on the map, so a building is always the same inside.
   Drawn by rw_rooms.js. Room shapes: rooms/rm_*.bin (tools/realworld/build_rooms.js). The same code runs in Node (test_gp_rwrooms.js).
   Saves under P.rw.rm only: an older build ignores the key, and this build ignores junk in it. */
(function(G){
const M={v:1};
const hsh=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};   // the same hash rw_city.js splits block-long buildings with
M.hsh=hsh;
/* the four baked shells; twelve kinds of room share them, each with its own paint, sign, things and people */
M.SHELLS=[{id:"rm_shop",size:[3.8,3.0,3.2]},{id:"rm_hall",size:[4.8,3.6,3.6]},{id:"rm_flat",size:[3.6,3.0,2.8]},{id:"rm_gym",size:[4.6,3.6,3.4]}];
M.shell=id=>M.SHELLS.find(s=>s.id===id)||null;
/* things: look = just a line, take = free and goes in your bag once, buy = costs coins and goes in your bag, sit = a seat, use = does something */
const T=M.TYPES={
 grocery:{name:"Grocery",shell:"rm_shop",sub:"Fruit, bread and milk",noun:["Grocer","Market","Food Store","Corner Shop"],job:"Grocer",
  line:"Fresh bread came in this morning.",ans:[["Smells great!","Doesn't it? Take a deep breath."],["What's cheapest?","The apples. Always the apples."],["Bye!","Come back soon."]],
  items:[{id:"apple",name:"Apple",kind:"buy",price:1,line:"Crisp and red."},{id:"bread",name:"Loaf of bread",kind:"buy",price:2,line:"Still warm."},{id:"milk",name:"Carton of milk",kind:"buy",price:2,line:"Keep it cold."},{id:"flyer",name:"Price flyer",kind:"take",line:"This week: apples, half price."},{id:"scale",name:"Fruit scale",kind:"use",line:"You weigh an apple. 180 grams."},{id:"tins",name:"Wall of tins",kind:"look",line:"Beans, peas, peaches and soup."}]},
 clothes:{name:"Clothes Shop",shell:"rm_shop",sub:"Something new to wear",noun:["Threads","Wardrobe","Outfitters","Style"],job:"Shop keeper",
  line:"Looking for anything special today?",ans:[["Just looking.","Take your time."],["Something warm.","The coats are by the window."],["Bye!","Mind the step on your way out."]],
  items:[{id:"tshirt",name:"T-shirt",kind:"buy",price:4,line:"Soft cotton, your size."},{id:"cap",name:"Cap",kind:"buy",price:3,line:"Keeps the sun off."},{id:"scarf",name:"Scarf",kind:"buy",price:3,line:"Long and stripy."},{id:"mirror",name:"Mirror",kind:"use",line:"You look great."},{id:"rail",name:"Rail of coats",kind:"look",line:"Blue, green, yellow and one with dots."},{id:"tag",name:"Spare button",kind:"take",line:"A spare button from the counter."}]},
 sneakers:{name:"Sneaker Shop",shell:"rm_shop",sub:"Shoes for running and jumping",noun:["Kicks","Sole","Laces","Runners"],job:"Shoe fitter",
  line:"Sit down and we'll measure your feet.",ans:[["What's the fastest pair?","The red ones. Everyone says so."],["Do they come in blue?","Every colour you like."],["Bye!","Run safe."]],
  items:[{id:"red_shoes",name:"Red runners",kind:"buy",price:6,line:"Light as air."},{id:"blue_shoes",name:"Blue high tops",kind:"buy",price:6,line:"Good for the court."},{id:"laces",name:"Rainbow laces",kind:"buy",price:1,line:"Every colour at once."},{id:"bench",name:"Fitting bench",kind:"sit",line:"You sit and try a pair."},{id:"wall",name:"Wall of shoes",kind:"look",line:"Forty pairs, all facing the same way."},{id:"sticker",name:"Shoe sticker",kind:"take",line:"A free sticker from the till."}]},
 barber:{name:"Barber",shell:"rm_shop",sub:"A trim and a chat",noun:["Clippers","Barbers","Cuts","Chair"],job:"Barber",
  line:"Take a seat, you're next.",ans:[["Just a tidy up.","Easy. Two minutes."],["Something new!","Brave. I like it."],["Bye!","Looking sharp."]],
  items:[{id:"chair",name:"Barber chair",kind:"sit",line:"It spins. Of course you spin."},{id:"comb",name:"Comb",kind:"buy",price:1,line:"Small and blue."},{id:"gel",name:"Hair gel",kind:"buy",price:3,line:"Spiky or smooth."},{id:"mirror",name:"Big mirror",kind:"use",line:"You check your hair from both sides."},{id:"mags",name:"Pile of magazines",kind:"look",line:"Cars, cooking and crosswords."},{id:"card",name:"Loyalty card",kind:"take",line:"Ten cuts, one free."}]},
 music:{name:"Music Shop",shell:"rm_shop",sub:"Pick a tune",noun:["Records","Sound","Tunes","Strings"],job:"Record seller",
  line:"Hear anything you like? Everything in here plays.",ans:[["What's playing now?","An old record. Lovely, isn't it?"],["Can I try the drum?","Go on, gently."],["Bye!","Keep humming."]],
  items:[{id:"drum",name:"Hand drum",kind:"use",line:"Tap tap ta-tap. Not bad!"},{id:"record",name:"Record",kind:"buy",price:5,line:"Twelve songs about the sea."},{id:"shaker",name:"Shaker",kind:"buy",price:2,line:"Shh-shh-shh."},{id:"guitar",name:"Guitar on the wall",kind:"look",line:"Six strings and a sunburst finish."},{id:"pick",name:"Guitar pick",kind:"take",line:"A spare pick from the jar."},{id:"stool",name:"Listening stool",kind:"sit",line:"You sit and listen for a while."}]},
 diner:{name:"Diner",shell:"rm_hall",sub:"Hot food, quick",noun:["Diner","Kitchen","Grill","Plate"],job:"Cook",
  line:"Soup of the day is tomato. Hungry?",ans:[["Yes please!","Coming up, sit anywhere."],["What's the special?","Pancakes. Always pancakes."],["Bye!","Mind the hot plates."]],
  items:[{id:"soup",name:"Bowl of soup",kind:"buy",price:3,line:"Tomato, with a roll."},{id:"pancake",name:"Pancakes",kind:"buy",price:4,line:"With syrup."},{id:"juice",name:"Orange juice",kind:"buy",price:2,line:"Freshly squeezed."},{id:"booth",name:"Booth",kind:"sit",line:"You slide into the booth."},{id:"menu",name:"Menu",kind:"take",line:"A paper menu to keep."},{id:"pie",name:"Pie case",kind:"look",line:"Apple, cherry and one nobody can name."}]},
 lobby:{name:"Office Lobby",shell:"rm_hall",sub:"Quiet floors and a big desk",noun:["Tower","House","Offices","Plaza"],job:"Receptionist",
  line:"Welcome. Do you have an appointment?",ans:[["Just visiting.","Feel free to look around the lobby."],["What do they do here?","Lots of typing, mostly."],["Bye!","Have a good day."]],
  items:[{id:"badge",name:"Visitor badge",kind:"take",line:"VISITOR, in big letters."},{id:"sofa",name:"Lobby sofa",kind:"sit",line:"Very deep. You sink in."},{id:"water",name:"Water cooler",kind:"use",line:"Glug glug. Refreshing."},{id:"plant",name:"Tall plant",kind:"look",line:"Real, you think. You touch a leaf. Not real."},{id:"board",name:"Floor board",kind:"look",line:"Floor 1: Accounts. Floor 2: More accounts."},{id:"pen",name:"Lobby pen",kind:"buy",price:1,line:"Writes in blue."}]},
 hotel:{name:"Hotel Lobby",shell:"rm_hall",sub:"Soft carpet and a bell",noun:["Hotel","Inn","Rooms","Lodge"],job:"Concierge",
  line:"Good day. Checking in?",ans:[["Just looking around.","Of course. Ring the bell if you need me."],["How much is a room?","More than a sandwich, less than a car."],["Bye!","Safe travels."]],
  items:[{id:"bell",name:"Desk bell",kind:"use",line:"Ding! Everyone looks up."},{id:"armchair",name:"Armchair",kind:"sit",line:"You could nap here."},{id:"postcard",name:"Postcard",kind:"take",line:"A picture of this very hotel."},{id:"mint",name:"Mint",kind:"buy",price:1,line:"From the bowl by the bell."},{id:"map",name:"City map",kind:"buy",price:2,line:"Folded eight ways."},{id:"chandelier",name:"Chandelier",kind:"look",line:"A hundred little lights."}]},
 library:{name:"Library",shell:"rm_hall",sub:"Shh. Books.",noun:["Library","Reading Room","Books","Pages"],job:"Librarian",
  line:"Shh. Welcome. What would you like to read?",ans:[["Something about space.","Second shelf, next to the dinosaurs."],["Something funny.","Try the joke books. Quietly."],["Bye!","Bring it back on time."]],
  items:[{id:"book_space",name:"Book about space",kind:"take",line:"Borrowed. Planets on every page."},{id:"book_jokes",name:"Joke book",kind:"take",line:"Borrowed. Why did the chicken..."},{id:"bookmark",name:"Bookmark",kind:"buy",price:1,line:"A paper bookmark with a cat."},{id:"reading",name:"Reading chair",kind:"sit",line:"You sit and turn a page."},{id:"globe",name:"Globe",kind:"use",line:"You spin it. It stops on the sea."},{id:"shelves",name:"Shelves",kind:"look",line:"More books than you could read in a year."}]},
 clinic:{name:"Clinic",shell:"rm_hall",sub:"Plasters and kind words",noun:["Clinic","Health Centre","Surgery","Care"],job:"Nurse",
  line:"Hello! Nothing hurts, I hope?",ans:[["All good!","Wonderful. Have a sticker."],["I scraped my knee.","Let's see. A plaster will do it."],["Bye!","Stay well."]],
  items:[{id:"plaster",name:"Plaster",kind:"take",line:"A plaster with stars on it."},{id:"sticker_c",name:"Brave sticker",kind:"take",line:"I WAS BRAVE."},{id:"scales",name:"Height chart",kind:"use",line:"You stand straight. Taller than last time."},{id:"wait",name:"Waiting chair",kind:"sit",line:"You wait. The clock ticks."},{id:"poster",name:"Poster",kind:"look",line:"Wash your hands, says a smiling soap."},{id:"tissues",name:"Tissues",kind:"buy",price:1,line:"A small pack."}]},
 flat:{name:"Flat",shell:"rm_flat",sub:"Someone's home, and you're invited",noun:["Court","Mansions","Rise","Gardens"],job:"Neighbour",
  line:"Come in, come in. Mind the cat.",ans:[["Nice place!","Thank you. We painted it ourselves."],["Where's the cat?","Under the sofa. Always."],["Bye!","Drop by any time."]],
  items:[{id:"sofa_f",name:"Sofa",kind:"sit",line:"Comfy. Something purrs underneath."},{id:"tv",name:"Television",kind:"use",line:"Cartoons. You watch for a minute."},{id:"photo",name:"Photos",kind:"look",line:"Holidays, birthdays and a very big fish."},{id:"biscuit",name:"Biscuit",kind:"take",line:"From the tin. Just one."},{id:"kettle",name:"Kettle",kind:"use",line:"Click. It starts to hum."},{id:"plant_f",name:"Window plant",kind:"look",line:"Leaning towards the light."}]},
 gym:{name:"Gym",shell:"rm_gym",sub:"Lift, stretch, run",noun:["Gym","Fitness","Strength","Fit Studio"],job:"Trainer",
  line:"Warm up first! Ten jumping jacks.",ans:[["Done!","Already? Great form."],["What's the heaviest weight?","The big one. Start with the small one."],["Bye!","Stretch before you go."]],
  items:[{id:"weights",name:"Small weights",kind:"use",line:"Up, down, up, down. Strong!"},{id:"bike",name:"Exercise bike",kind:"sit",line:"You pedal. The dial goes round."},{id:"mat",name:"Yoga mat",kind:"use",line:"You stretch. Something clicks, nicely."},{id:"water_g",name:"Bottle of water",kind:"buy",price:1,line:"Cold."},{id:"towel",name:"Gym towel",kind:"buy",price:3,line:"Fluffy and orange."},{id:"mirror_g",name:"Mirror wall",kind:"look",line:"You, from every side, flexing."}]}};
/* visitors who are not staff: the other people in a room */
const FOLK=[["Neighbour","Just popping in on my way home."],["Student","I'm meant to be studying. I'm not."],["Runner","Two more laps of the park after this."],["Painter","Everything in here would look better in blue."],["Gardener","My tomatoes are winning this year."],["Driver","Parked round the corner. Hope that's allowed."],["Baker","Up at four every morning. Worth it."],["Teacher","No homework today. Don't tell anyone."]];
const FOLK_ANS=[["Hello!","Hello yourself!"],["Nice day.","Isn't it? Not a cloud."],["Bye!","See you around."]];
const NAMES=["Ada","Bo","Cass","Dev","Elin","Finn","Gus","Hani","Ivo","Juno","Kit","Lou","Mira","Nico","Odi","Pip","Quin","Rae","Sol","Tam","Uma","Vic","Wren","Yara","Zed","Ami","Bram","Cleo","Dua","Eli","Fay","Gil","Hal","Ines","Jem","Kai","Lena","Moss","Nia","Oren","Pax","Remy","Sian","Teo","Ulla","Vera","Wes","Xan","Yuki","Zara"];
const ADJ=["Blue","Golden","Little","Corner","Happy","Maple","River","Sunny","Lucky","Old Town","Silver","Green","Hilltop","Lantern","Bright","Harbour"];
/* what each facade style keeps on its ground floor. The number is the style column of rw_map.js (glass, stone, brick, concrete, dark glass) */
const POOL={0:["lobby","hotel","clinic","gym","lobby","library"],4:["lobby","gym","hotel","lobby","clinic"],1:["library","clothes","clinic","hotel","flat","barber","music"],2:["grocery","diner","barber","music","sneakers","flat","grocery","diner","clothes"],3:["gym","grocery","sneakers","clothes","flat","lobby","diner"]};
M.ADULT=null;   // adult_only/rw_rooms_adult.js: {pick(st,r) -> type id or null} so the grown-up game can put a bar or a night shop on some corners
M.typeOf=function(st,h,r,kid){if(!kid&&M.ADULT){const t=M.ADULT.pick(st,r);if(t&&T[t])return t;}if(h>60)return r<0.7?"lobby":"hotel";const p=POOL[st]||POOL[2];return p[Math.floor(r*p.length)%p.length];};
M.AVOID=[];      // {x,z,r}: ground other features own (night spots, crime places): no new door there
/* every building on the map: one door per visible front, on the side that looks at a street, if a person can stand there.
   W: the built world (RWS.world), kid: which game. Returns the list; W.rooms keeps it for the frame code. */
M.doors=function(map,W,kid,IN){const R=G.RWS,out=[],old=IN?IN.doors(kid):[];
 const ok=(x,z)=>{const s=R.surfaceAt(W,x,z);return(s==="walk"||s==="grass"||s==="road")&&!R.blockedAt(W,x,z,0.35);};
 const far=(x,z)=>!old.some(d=>Math.hypot(d.x-x,d.z-z)<14)&&!M.AVOID.some(a=>Math.hypot(a.x-x,a.z-z)<a.r);
 for(const D of map.districts)D.blds.forEach((b,bi)=>{const[cx,cz,w,d,h,st]=b,segs=[];
  if(h<=48&&w>30){const r=hsh(cx,cz),n=Math.max(2,Math.round(w/(16+r*10))),e=[0];for(let i=1;i<n;i++)e.push((i+(hsh(cx+i,cz)-0.5)*0.45)/n);e.push(1);for(let i=0;i<n;i++)segs.push([cx-w/2+w*(e[i]+e[i+1])/2,(e[i+1]-e[i])*w]);}else segs.push([cx,w]);
  segs.forEach(([sx,sw],si)=>{let best=null;
   for(const N of[[0,1],[0,-1],[1,0],[-1,0]]){if(N[0]&&segs.length>1)continue;const fx=N[0]?cx+N[0]*w/2:sx,fz=N[1]?cz+N[1]*d/2:cz;
    for(const off of[0,0.25,-0.25,0.4,-0.4]){const ax=N[0]?fx:fx+off*sw,az=N[1]?fz:fz+off*d;
     if(!ok(ax+N[0]*0.9,az+N[1]*0.9)||!ok(ax+N[0]*1.75,az+N[1]*1.75)||!ok(ax+N[0]*2.6,az+N[1]*2.6)||!far(ax,az))continue;
     const q=R.nearestEdge(W,ax+N[0]*2.6,az+N[1]*2.6);if(!q.E)continue;const dist=q.d-q.E.hw;if(dist>26)continue;if(!best||dist<best.dist)best={N,x:ax,z:az,dist};}}
   if(!best)return;const r=hsh(best.x+1,best.z+1),v=Math.floor(hsh(best.z,best.x)*4096),type=M.typeOf(st,h,r,kid);
   out.push({id:D.id[0]+bi+(segs.length>1?"_"+si:""),x:+best.x.toFixed(2),z:+best.z.toFixed(2),n:best.N,bx:cx,bz:cz,w:sw,d,h,st,type,v,dist:D.id,name:M.signOf(type,v)});});});
 W.rooms=out;M.index(out);return out;};
M.signOf=(type,v)=>{const t=T[type];return ADJ[(v>>4)%ADJ.length]+" "+t.noun[(v>>8)%t.noun.length];};
M.spot=(d,out)=>[d.x+d.n[0]*(out==null?0.9:out),d.z+d.n[1]*(out==null?0.9:out)];
/* a coarse grid so 1500 doors cost nothing per frame */
const CELL=40;M.index=function(list){const g=new Map();for(const d of list){const k=Math.floor(d.x/CELL)+","+Math.floor(d.z/CELL);(g.get(k)||g.set(k,[]).get(k)).push(d);}list.grid=g;return list;};
M.around=function(list,x,z,r){const out=[],g=list.grid;if(!g)return list.filter(d=>Math.hypot(d.x-x,d.z-z)<r);const c=Math.ceil(r/CELL),i0=Math.floor(x/CELL),j0=Math.floor(z/CELL);
 for(let i=i0-c;i<=i0+c;i++)for(let j=j0-c;j<=j0+c;j++){const a=g.get(i+","+j);if(a)for(const d of a)if(Math.hypot(d.x-x,d.z-z)<r)out.push(d);}return out;};
M.near=function(list,x,z,r){let b=null,bd=r==null?2.2:r;for(const d of M.around(list,x,z,bd+3)){const s=M.spot(d),e=Math.hypot(s[0]-x,s[1]-z);if(e<bd){bd=e;b=d;}}return b;};
M.byId=(list,id)=>list.find(d=>d.id===id)||null;
/* the people in a room: staff first, then visitors. 1 to 4, from the building's number. look: a row of RWINR.LOOKS (rw_in_rooms.js) */
M.people=function(d){const t=T[d.type],n=1+((d.v>>2)&3),out=[];for(let i=0;i<n;i++){const r=hsh(d.x*3+i,d.z-i*7),name=NAMES[Math.floor(r*NAMES.length)%NAMES.length];
 if(i===0||(t.staff2&&i===1))out.push({i,name,job:t.job,line:t.line,ans:t.ans,look:Math.floor(r*97)%12,staff:1});
 else{const f=FOLK[Math.floor(r*131)%FOLK.length];out.push({i,name,job:f[0],line:f[1],ans:FOLK_ANS,look:Math.floor(r*97)%12,staff:0});}}
 return out;};
/* an errand: one person in about a third of the rooms wants something taken to a room nearby of another kind. pay in coins */
const PARCEL=["a parcel","a letter","a box of keys","a bag of buttons","a sheet of music","a lunch box","a library book","a set of photos"];
M.errandOf=function(list,d){if(((d.v>>6)&3)!==0||!list)return null;const ppl=M.people(d),who=ppl[ppl.length-1],cands=M.around(list,d.x,d.z,220).filter(o=>o!==d&&o.type!==d.type&&Math.hypot(o.x-d.x,o.z-d.z)>45);
 if(!cands.length)return null;cands.sort((a,b)=>Math.hypot(a.x-d.x,a.z-d.z)-Math.hypot(b.x-d.x,b.z-d.z)||(a.id<b.id?-1:1));const to=cands[Math.floor(hsh(d.z+9,d.x)*Math.min(4,cands.length))];
 const dist=Math.hypot(to.x-d.x,to.z-d.z);return{who:who.i,from:d.id,to:to.id,item:PARCEL[(d.v>>8)%PARCEL.length],pay:M.payOf(dist)};};
M.payOf=dist=>M.ADULT&&M.ADULT.pay?M.ADULT.pay(dist):Math.min(12,3+Math.round(dist/40));   // the grown-up game pays like its other jobs
/* ---------- the save: P.rw.rm ---------- */
const int=(v,lo,hi,dflt)=>{v=Number(v);return Number.isFinite(v)&&v>=lo&&v<=hi?Math.floor(v):dflt;},obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
M.ITEMS=(()=>{const s=new Set();for(const k in T)for(const it of T[k].items)s.add(it.id);return s;})();
M.BAG=24;   // different things you can carry
M.load=function(raw){raw=obj(raw);const s={v:1,bag:[],got:{},met:{},err:null,errs:0,vis:0};
 if(Array.isArray(raw.bag))for(const e of raw.bag){const o=obj(e),n=int(o.n,1,99,0);if(typeof o.id==="string"&&(M.ITEMS.has(o.id)||(M.ADULT&&M.ADULT.items&&M.ADULT.items.has(o.id)))&&n&&s.bag.length<M.BAG&&!s.bag.some(b=>b.id===o.id))s.bag.push({id:o.id,n});}
 for(const k in obj(raw.got)){const v=int(raw.got[k],1,0x3fff,0);if(v&&/^[a-z]\d+(_\d+)?$/.test(k)&&Object.keys(s.got).length<4000)s.got[k]=v;}
 for(const k in obj(raw.met)){const v=int(raw.met[k],1,15,0);if(v&&/^[a-z]\d+(_\d+)?$/.test(k)&&Object.keys(s.met).length<4000)s.met[k]=v;}
 const e=obj(raw.err);if(typeof e.from==="string"&&typeof e.to==="string"&&e.from!==e.to&&typeof e.item==="string"&&e.item.length<40)s.err={from:e.from,to:e.to,item:e.item,pay:int(e.pay,1,500,3)};
 s.errs=int(raw.errs,0,1e6,0);s.vis=int(raw.vis,0,1e6,0);return s;};
M.dump=s=>({v:1,bag:s.bag,got:s.got,met:s.met,err:s.err,errs:s.errs,vis:s.vis});
M.item=(type,id)=>{const t=T[type];return t&&t.items.find(i=>i.id===id)||null;};
M.itemAny=id=>{for(const k in T){const i=T[k].items.find(i=>i.id===id);if(i)return i;}return null;};
/* did you already pick the free thing up here? bit i of got[door] */
M.has=(s,d,i)=>!!((s.got[d.id]||0)>>i&1);
M.addBag=function(s,id){const b=s.bag.find(b=>b.id===id);if(b){if(b.n<99)b.n++;return true;}if(s.bag.length>=M.BAG)return false;s.bag.push({id,n:1});return true;};
M.take=function(s,d,i){if(M.has(s,d,i))return"have";const it=T[d.type].items[i];if(!it||it.kind!=="take")return"no";if(!M.addBag(s,it.id))return"full";s.got[d.id]=(s.got[d.id]||0)|(1<<i);return"ok";};
M.buy=function(s,w,d,i){const it=T[d.type].items[i];if(!it||it.kind!=="buy"||!w)return"no";if(w.c<it.price)return"short";if(s.bag.length>=M.BAG&&!s.bag.some(b=>b.id===it.id))return"full";w.c-=it.price;M.addBag(s,it.id);return"ok";};
M.meet=function(s,d,i){const was=!!((s.met[d.id]||0)>>i&1);s.met[d.id]=(s.met[d.id]||0)|(1<<i);return was;};
M.visit=function(s){s.vis++;};
/* errands: take one, finish one at the right door */
M.startErrand=function(s,e){if(s.err||!e)return false;s.err={from:e.from,to:e.to,item:e.item,pay:e.pay};return true;};
M.finishErrand=function(s,w,d){const e=s.err;if(!e||e.to!==d.id)return 0;if(w)w.c+=e.pay;s.err=null;s.errs++;return e.pay;};
G.RWRM=M;if(typeof module!=="undefined")module.exports=M;
})(typeof window!=="undefined"?window:globalThis);
