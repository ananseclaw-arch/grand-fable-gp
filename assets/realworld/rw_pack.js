/* rw_pack.js - what there is to do in this version of the city, and every word of it (split out of rw_quest_sim.js and rw_quest_ui.js, job 1224-1927).
   Data only: the rules are in rw_quest_sim.js, the cards in rw_quest_ui.js. Works in the browser (RW_PACK) and in Node (tests). */
(function(G){
"use strict";
/* ---------- the 20 tasks. at/from = hints, snapped to the kerb lane when the city is built ---------- */
const TASKS=[
 {id:"taxi1",type:"taxi",lvl:1,who:"adwoa",name:"Clock tower ride",line:"To the Clock tower, please.",thanks:"What a lovely ride.",from:[70,-131],stages:[{k:"stop",at:[-300,133],to:"Clock tower"}]},
 {id:"taxi2",type:"taxi",lvl:2,who:"yaw",name:"Stadium ride",line:"The team waits at the stadium.",thanks:"Right on time. Thank you.",from:[-110,-130],stages:[{k:"stop",at:[1201,-200],to:"Stadium"}]},
 {id:"taxi3",type:"taxi",lvl:3,who:"sena",name:"Over the bridge",line:"Take me over the Kora Bridge.",thanks:"I can see the lighthouse!",from:[620,725],stages:[{k:"stop",at:[-5,1050],to:"Over the bridge"}]},
 {id:"taxi4",type:"taxi",lvl:4,who:"ama",name:"Three friends",line:"Pick up my two friends too.",thanks:"All together. Thank you.",from:[700,392],stages:[{k:"stop",at:[930,130],to:"First friend",fig:1,got:"Hop in!"},{k:"stop",at:[600,-200],to:"Second friend",fig:2,got:"Hop in!"},{k:"stop",at:[5,-600],to:"Wise Lion Park"}]},
 {id:"del1",type:"delivery",lvl:1,who:"tunde",name:"Hot pizza",line:"One hot pizza for the tower.",thanks:"Still warm. Well done.",from:[200,62],stages:[{k:"stop",at:[100,-131],to:"Fable Tower",fig:3,got:"Thank you!"}]},
 {id:"del2",type:"delivery",lvl:2,who:"abena",name:"Two parcels",line:"Two parcels to drop today.",thanks:"Both parcels are home.",from:[-200,200],stages:[{k:"stop",at:[-600,200],to:"First door",fig:4,got:"Thank you!"},{k:"stop",at:[-700,389],to:"Second door",fig:5,got:"Thank you!"}]},
 {id:"del3",type:"delivery",lvl:3,who:"tunde",name:"Three pizzas",line:"Three pizzas. Keep them warm.",thanks:"Everyone is happy and full.",clock:"soft",from:[200,62],stages:[{k:"stop",at:[330,-131],to:"First door",fig:1,got:"Thank you!"},{k:"stop",at:[600,60],to:"Second door",fig:2,got:"Thank you!"},{k:"stop",at:[480,390],to:"Third door",fig:4,got:"Thank you!"}]},
 {id:"del4",type:"delivery",lvl:4,who:"abena",name:"The long round",line:"A long round today. Ready?",thanks:"The longest round, all done.",clock:"hard",from:[-200,200],stages:[{k:"stop",at:[-480,-131],to:"First door",fig:3,got:"Thank you!"},{k:"stop",at:[-600,520],to:"Second door",fig:5,got:"Thank you!"},{k:"stop",at:[5,1050],to:"Over the bridge",fig:1,got:"Thank you!"}]},
 {id:"res1",type:"rescue",lvl:2,who:"efua",name:"Doctor on the way",line:"To the clinic, quick but safe.",thanks:"We made it. Thank you.",from:[5,-600,Math.PI],stages:[{k:"stop",at:[310,-389],to:"Fable City Clinic",clinic:1}]},
 {id:"res2",type:"rescue",lvl:2,who:"kojo",name:"The poorly cat",line:"This cat needs the Animal Clinic.",thanks:"The cat feels better already.",from:[-1000,330],stages:[{k:"stop",at:[-690,131],to:"Animal Clinic",clinic:2}]},
 {id:"res3",type:"rescue",lvl:4,who:"efua",name:"Rainy rescue",line:"It is wet. Drive gently, please.",thanks:"Safe and dry. Thank you.",weather:"rain",from:[900,725],stages:[{k:"stop",at:[310,-389],to:"Fable City Clinic",clinic:1}]},
 {id:"pup1",type:"puppy",lvl:1,who:"kofi",name:"Biscuit in the park",line:"Biscuit ran into the park!",thanks:"Biscuit! You are home.",from:[-150,-519],stages:[{k:"find",pet:"puppy",at:[5,-640],r:260,spots:[[5,-700],[-5,-790],[200,-519],[5,-590]]},{k:"stop",at:[-150,-519],to:"Take him home",kofi:1}]},
 {id:"pup2",type:"puppy",lvl:3,who:"kofi",name:"Biscuit at the shops",line:"Biscuit hides near the shops.",thanks:"Cheeky Biscuit. Thank you.",from:[-600,-440],stages:[{k:"find",pet:"puppy",at:[-780,-330],r:340,spots:[[-900,-389],[-1000,-200],[-680,-131],[-800,-600]]},{k:"stop",at:[-600,-440],to:"Take him home",kofi:1}]},
 {id:"pup3",type:"puppy",lvl:4,who:"sena",name:"Two lost kittens",line:"Two kittens hide at the harbour.",thanks:"Both kittens are safe now.",from:[260,725],stages:[{k:"find",pet:"kitten",at:[600,700],r:340,spots:[[500,725],[700,651],[560,651],[800,690]]},{k:"find",pet:"kitten",at:[900,700],r:340,spots:[[1000,690],[1080,725],[930,651],[1100,651]]},{k:"stop",at:[260,725],to:"Take them home",kofi:1}]},
 {id:"park1",type:"parking",lvl:1,who:"yaw",name:"The big blue box",line:"Park in the big blue box.",thanks:"Neat and tidy parking.",from:[1201,-480,0],stages:[{k:"park",bay:"b1",to:"Blue box"}]},
 {id:"park2",type:"parking",lvl:3,who:"adwoa",name:"Between the cones",line:"Park between the orange cones.",thanks:"Not one cone was touched?",from:[150,-389],stages:[{k:"park",bay:"b2",to:"Cones"}]},
 {id:"park3",type:"parking",lvl:4,who:"sena",name:"Back it in",line:"Back in between the two vans.",thanks:"Parked like a captain.",from:[930,725],stages:[{k:"park",bay:"b3",to:"Vans"}]},
 {id:"tt1",type:"trial",lvl:2,who:"ananse",name:"Park dash",line:"Drive through my web gates.",thanks:"My webs are still shaking!",clock:"hard",from:[-60,-519,Math.PI/2],stages:[{k:"gate",at:[110,-519,Math.PI/2]},{k:"gate",at:[300,-519,Math.PI/2]},{k:"gate",at:[401,-600,Math.PI]},{k:"gate",at:[401,-840,Math.PI]}]},
 {id:"tt2",type:"trial",lvl:3,who:"ananse",name:"Harbour dash",line:"Along the sea, through every gate.",thanks:"Faster than the sea wind!",clock:"hard",from:[110,725,Math.PI/2],stages:[{k:"gate",at:[290,725,Math.PI/2]},{k:"gate",at:[470,725,Math.PI/2]},{k:"gate",at:[650,725,Math.PI/2]},{k:"gate",at:[830,725,Math.PI/2]},{k:"gate",at:[970,725,Math.PI/2]},{k:"gate",at:[1130,725,Math.PI/2]}]},
 {id:"tt3",type:"trial",lvl:4,who:"ananse",name:"One big lap",line:"Once round the whole Ring Road.",thanks:"Round the city in one go!",clock:"hard",from:[5,-1080,Math.PI],stages:[0.05,0.17,0.3,0.42,0.55,0.67,0.8,0.93].map(u=>({k:"gate",ring:u}))}
];

/* ---------- the story: The Fable City Fair ---------- */
const CHAPTERS=[
 {n:1,title:"A web of invitations",say:"I am planning a surprise. Help me, driver?",tasks:["taxi1","del1"],riddle:{q:"I have a face and two hands, but no arms.",o:["wheel","clock","lion"],a:"clock"},goal:[-300,133],end:"The invitations are out!"},
 {n:2,title:"Pizza for the fair",say:"A fair needs pizza, and good parking.",tasks:["del2","park1"],riddle:{q:"I go round and round by the sea.",o:["wheel","lighthouse","stadium"],a:"wheel"},goal:[420,725],end:"The big wheel is ready!"},
 {n:3,title:"Where is Biscuit?",say:"Oh no. Biscuit has run off!",tasks:["pup1","res2"],riddle:{q:"I am the wisest cat in the park.",o:["clock","stadium","lion"],a:"lion"},goal:[-5,-570],end:"The Wise Lion will come too!"},
 {n:4,title:"Doctor on the way",say:"My friends need a careful driver.",tasks:["res1","taxi2","park2"],riddle:{q:"My light shows ships the way.",o:["lighthouse","wheel","clock"],a:"lighthouse"},goal:[-5,1050],end:"The lighthouse will light our way!"},
 {n:5,title:"Over the Kora Bridge",say:"One more bridge. Can you do it?",tasks:["taxi3","del3","pup2"],riddle:{q:"Thousands cheer inside my ring.",o:["lion","stadium","wheel"],a:"stadium"},goal:[1201,-200],end:"The whole team is coming!"},
 {n:6,title:"The fair opens",say:"Nearly there. Two last jobs.",tasks:["tt1","park3"],riddle:null,goal:[5,-570],end:"The fair is open. Thank you, driver."}
];
const LAND={clock:"Clock tower",wheel:"Big wheel",lion:"Wise Lion",lighthouse:"Lighthouse",stadium:"Stadium"};
const OPENS=[["taxi1","del1","park1","pup1"],["del2"],["tt1","res2"],["res1","taxi2","park2"],["taxi3","del3","pup2"],["tt2","park3"],["taxi4","del4","res3","pup3","tt3"]];   // [n] = opens after chapter n

/* [x, z, how far off the road: 0 lane, 1 pavement, 2 plaza]; two more hang in the air after a ramp */
const STARS=[[55,-131,1],[-205,-60,1],[-395,-200,1],[330,-255,1],[205,-330,2],[-300,265,1],[395,250,1],[-60,385,2],
 [5,-720,1],[-5,-860,1],[5,-960,1],[-250,-515,1],[395,-700,1],[-395,-640,1],
 [-700,-385,1],[-1000,-330,1],[-1195,60,1],[-880,-130,2],[700,-385,1],[995,200,1],[700,515,1],[-600,-75,1],
 [-900,725,1],[330,715,1],[1100,715,1],[5,870,0],
 [-900,-1197,0],[1497,500,0]];
const STAR_AIR=["r1","r3"];
const REWARDS=[
 {id:"harbour",kind:"paint",name:"Harbour blue",val:"#1f5f9e",need:{ch:1}},{id:"leaf",kind:"paint",name:"Leaf green",val:"#2f7a45",need:{ch:3}},{id:"plum",kind:"paint",name:"Plum",val:"#6b2d5c",need:{ch:5}},{id:"kente",kind:"paint",name:"Kente gold",val:"#d99a1c",need:{ch:6}},
 {id:"sunset",kind:"paint",name:"Sunset coral",val:"#e0603f",need:{st:10}},{id:"cloud",kind:"paint",name:"Cloud white",val:"#eef0f2",need:{st:20}},{id:"night",kind:"paint",name:"Night teal",val:"#0f4a52",need:{gd:10}},{id:"lemon",kind:"paint",name:"Lemon",val:"#e8d234",need:{gd:25}},
 {id:"PIZZA",kind:"plate",name:"PIZZA",need:{ch:2}},{id:"BISCUIT",kind:"plate",name:"BISCUIT",need:{ch:3}},{id:"HERO",kind:"plate",name:"HERO",need:{ch:4}},{id:"ANANSE",kind:"plate",name:"ANANSE",need:{ch:6}},{id:"STAR 30",kind:"plate",name:"STAR 30",need:{st:30}},{id:"FABLE 1",kind:"plate",name:"FABLE 1",need:{gd:50}}];
const MILES=[{id:"m1",name:"15 stars",need:{st:15}},{id:"m2",name:"All 30 stars",need:{st:30}},{id:"m3",name:"Kind driver",need:{gd:25}},{id:"m4",name:"City explorer",need:{pl:12}}];

const text={
 book:"Adventure book",tabs:{adv:"Story",tasks:"Tasks",stars:"Stars",stick:"Stickers",car:"My car"},
 types:{taxi:"Taxi",delivery:"Delivery",rescue:"Rescue",puppy:"Lost pet",parking:"Parking",trial:"Time dash"},
 start:"Start",notNow:"Not now",again:"Play again",carryOn:"Carry on",tryAgain:"Try again",stopQ:"End this task?",stopSub:"You can start it again any time.",keep:"Keep going",stop:"End it",stopGo:"End this task and go there?",
 hey:"I am Ananse. Help me plan a surprise?",heyYes:"Show me",heyNo:"Later",slow:"Slow down to say hello",follow:"Show me the way",goNow:"Jump there now",followOn:"Follow the arrow",
 pickup:{taxi:"All aboard!",delivery:"Food on board. Off we go!",rescue:"Hold tight. Cars will let you by.",puppy:"Drive slowly and look around.",parking:"Park inside the painted box.",trial:"Get ready!"},
 parcel:"Parcels on board. Off we go!",warmer:"Warmer",colder:"Colder",shy:"Too fast! Go back slowly.",hint:"Listen! Follow the arrow now.",found:{puppy:"You found Biscuit!",kitten:"You found a kitten!"},find:{puppy:"Find Biscuit",kitten:"Find the kittens"},
 cone:"Bump! Try once more or carry on.",good:"Neat! Hold still.",go:"Go!",gate:"Gate # of ~",done:"Well done!",home:"Take it home",
 star:"Golden star # of 30",place:"New place: ",gd:{red:"Driver star! You waited for green.",park:"Driver star! Lovely parking.",road:"Driver star! Smooth driving.",smooth:"Driver star! A gentle ride."},
 jump:"What a jump! # metres",wash:"Splash! Your car sparkles.",washFast:"Slow down for the wash",timeup:"Time is up",timeupSub:"So close. Have another go?",sticker:"New sticker",newThing:"New for your car",
 riddleT:"A riddle for you",wrong:"Not that one. Try again!",right:"Yes! Drive there now.",goTo:"Drive to the ",next:"Next chapter",chapter:"Chapter ",doneCh:"Done",after:"Opens after chapter ",theEnd:"You finished the story!",theEndSub:"The fair stays open. Come and visit any time.",toGo:"Next: drive to the arrow",
 stars:"Golden stars",starsSub:"They hide all over the city. Two float above jumps.",driver:"Driver stars",driverSub:"Wait at red, park well, drive smoothly.",places:"Places found",placesSub:"Drive past a place to find it.",best:"Longest jump",
 stickers:"Stickers",paint:"Paint",plate:"Number plate",own:"First colour",ownPlate:"First plate",need:{ch:"Finish chapter #",st:"Find # golden stars",gd:"Earn # driver stars"},washTip:"The car wash is free. Look for the W on the map.",
 noPaint:"Pick a paint you have won.",metres:"m",of:" of ",close:"Close"};
const wash=["Car wash","Drive in and let go. The bubbles do the rest. It is free."];
/* coins (job 1224-2139): earned by helping, never bought, never random, never lost. Prices stay the same for ever and nothing asks the player to come back. */
const money={unit:"coins",one:"coin",sign:"",start:20,star:5,pay:{taxi:15,delivery:15,rescue:20,puppy:20,parking:10,trial:15,other:10},
 free:["falcon","kente","cruiser"],ride:{sport:60,shogun:60,formula:90,tide:110,ember:130},home:{plants:10,art:15,scope:20,gym:25,arcade:35,tank:40,tub:50,piano:60},
 paints:[{id:"sky",name:"Sky blue",val:"#5aa9d6",cost:15},{id:"mango",name:"Mango",val:"#f09a1a",cost:15},{id:"mint",name:"Mint",val:"#8fcfae",cost:15},{id:"berry",name:"Berry",val:"#a3264f",cost:20},{id:"cocoa",name:"Cocoa",val:"#5b3a26",cost:20},{id:"silver",name:"Silver",val:"#b9bec4",cost:25}]};
const more={words:{homeLine:"Your house. Drive through the gate on 6 East Avenue."},bedS:"Your house and your things are saved.",items:{gym:"Running machine",tub:"Bubble pool"},fell:"Steady. The bike stopped you.",slept:"Good morning. All saved."};
const rider={helmet:{cruiser:"#f2c21b",sport:"#e8501c"},suit:{cruiser:"#27506e",sport:"#23262e"},pants:{cruiser:"#3a4a63",sport:"#23262e"}};
/* my city (job 1225-0917): the land west of 6 West Avenue. Prices never change, removing gives everything back, nothing breaks and nothing is lost while the game is closed. */
const town={cost:{cottage:10,row:15,flats:20,villa:25,tower:45,corner:15,bakery:15,cafe:15,market:25,cinema:30,wood:2,garden:5,play:8,court:8,lake:15,fountain:15,arch:20,clock:25,dome:35,wheel:50},pay:{corner:1,bakery:1,cafe:1,market:2,cinema:2},back:1,
 words:{name:"My city",line:"Your own land on 6 West Avenue. Build it, then drive through it.",build:"Build",
  tabs:{road:"Roads",home:"Homes",shop:"Shops",park:"Parks",mark:"Sights"},
  item:{road:"Road",lamp:"Street lights",tree:"Street trees",cottage:"Cottage",row:"Town houses",flats:"Flats",villa:"Pool house",tower:"Tower",corner:"Corner shop",bakery:"Bakery",cafe:"Cafe",market:"Market hall",cinema:"Cinema",wood:"Trees",garden:"Garden",play:"Playground",court:"Ball court",lake:"Lake",fountain:"Fountain",clock:"Clock tower",arch:"Arch",dome:"Star dome",wheel:"Big wheel"},
  backQ:"Everything goes and all your coins come back."}};
const PK={v:1,town,TASKS,CHAPTERS,LAND,OPENS,STARS,STAR_AIR,REWARDS,MILES,text,wash,money,more,rider,faces:1};
G.RW_PACK=PK;if(typeof module!=="undefined")module.exports=PK;
})(typeof window!=="undefined"?window:globalThis);
