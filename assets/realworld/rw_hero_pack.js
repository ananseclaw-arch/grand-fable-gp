/* rw_hero_pack.js - the four characters of Kids Real World: who they are, what they are good at, their six goals, and every word (job 1226-1724).
   Loaded right after rw_pack.js and adds to it. Data only; the rules are in rw_hero_sim.js, the drawing in rw_hero.js, the things to do by hand in rw_act_*.js and rw_hero_kids.js.
   Every name is made up. Pay goes up from goal to goal. Nothing here can be lost, and an activity can be tried again as often as he likes. */
(function(G){
"use strict";
const PK=typeof module!=="undefined"&&typeof require!=="undefined"?require("./rw_pack.js"):G.RW_PACK;
const PAY=[12,16,22,30,40,60],PLACE={hoop:[1073,-131],maker:[205,-150],music:[392,725],ranger:[5,-656]};
const HEROES=[
 {id:"hoop",name:"Pro Hoop Kid",line:"Star of the Junior Weavers",does:"Shoot baskets",looks:["kb1","kg1"],act:"hoops",col:"#d9632b",start:{car:"shogun",money:40,f:["gym"]},
  perk:{run:1.15},perkT:"Runs faster on foot",place:{site:{k:"court",x:1073,z:-140.5,t:0},name:"Weavers Arena",line:"The home court of the Junior Weavers."}},
 {id:"maker",name:"Junior Inventor",line:"Builds things that really work",does:"Build and test rovers",looks:["kb2","kg2"],act:"bench",col:"#2f7fd0",start:{car:"kente",money:90,f:["scope"]},
  perk:{fix:0.5},perkT:"Repairs and fuel take half the time",place:{site:{k:"shed",x:215,z:-150,t:3},name:"Inventor's Workshop",line:"Tools, wheels and good ideas."}},
 {id:"music",name:"Music Star",line:"Plays for the whole harbour",does:"Play the beat on stage",looks:["kg3","kb3"],act:"beat",col:"#8a4fc0",start:{car:"formula",money:20,f:["piano"]},
  perk:{pay:{types:["taxi"],k:1.2}},perkT:"More coins for driving people",place:{site:{k:"stage",x:392,z:737,t:2},name:"Harbour Stage",line:"Music by the big wheel."}},
 {id:"ranger",name:"Park Ranger",line:"Looks after Wise Lion Park",does:"Help animals and clean the trail",looks:["kg4","kb4"],act:"trail",col:"#2f7a45",start:{car:"falcon",money:90,f:["plants"]},
  perk:{pet:40},perkT:"Finds lost pets sooner",place:{site:{k:"hut",x:16,z:-656,t:3},name:"Ranger Hut",line:"The start of the park trail."}}];
const S=(at,to,got,fig)=>Object.assign({k:"stop",at,to,got},fig!=null?{fig}:{}),A=(act,need,level)=>({k:"act",act,need,level});
const G6=(hero,who,rows)=>rows.forEach((r,i)=>{const t={id:hero+(i+1),type:hero+(i+1),hero,n:i+1,lvl:1+(i>>1),who,from:PLACE[hero]};Object.assign(t,r);t.stages=r.stages.map(s=>s==="home"?S(PLACE[hero],HEROES.find(h=>h.id===hero).place.name,"Here you are!"):s.k==="act"?Object.assign(s,{at:PLACE[hero],to:HEROES.find(h=>h.id===hero).place.name}):s);PK.TASKS.push(t);PK.money.pay[t.type]=PAY[i];PK.text.types[t.type]=HEROES.find(h=>h.id===hero).name;PK.text.pickup[t.type]=r.go||"Off you go!";});
G6("hoop","kojo",[
 {name:"Meet Coach Kojo",line:"Come and meet your new team.",go:"Follow the arrow.",thanks:"Welcome to the Junior Weavers!",stages:["home"]},
 {name:"First shots",line:"Let me see you shoot.",go:"To the court!",thanks:"What a start!",stages:[A("hoops",[3,5,7],1)]},
 {name:"Bring the balls",line:"We need the new balls. Quickly!",go:"First to the sports shop.",thanks:"Now we can train.",clock:"soft",stages:[S([900,-131],"Sports shop","Balls on board!",3),"home"]},
 {name:"Team training",line:"Five in the ring today.",go:"To the court!",thanks:"The team is getting better.",stages:[A("hoops",[5,7,8],2)]},
 {name:"Pick up the team",line:"Two friends need a ride.",go:"First to Yaw.",thanks:"Everybody is here. Thank you.",stages:[S([700,-390],"Yaw's house","Hop in, Yaw!",1),S([930,130],"Sena's house","Hop in, Sena!",2),"home"]},
 {name:"The big game",line:"The whole city is watching.",go:"To the court!",thanks:"You won it for us!",stages:[A("hoops",[6,8,9],3)]}]);
G6("maker","efua",[
 {name:"Meet Efua",line:"Come and see my workshop.",go:"Follow the arrow.",thanks:"Your own bench. Welcome!",stages:["home"]},
 {name:"Your first rover",line:"Pick three parts. Then test it.",go:"To the workshop!",thanks:"It rolls!",stages:[A("bench",[50,70,95],1)]},
 {name:"Three parts",line:"I need three parts from town.",go:"First the wheels.",thanks:"All three. Perfect.",stages:[S([330,-131],"Wheel shop","Wheels on board!",1),S([-5,150],"Battery shop","Battery on board!",3),S([-110,-130],"Paint shop","Paint on board!",4)]},
 {name:"A bumpy test",line:"This track has bumps.",go:"To the workshop!",thanks:"Not one bump stopped it.",stages:[A("bench",[50,70,95],2)]},
 {name:"Show it to the class",line:"Take the rover to the school.",go:"Drive gently with the rover.",thanks:"They loved it!",stages:[S([-600,200],"The school","What a rover!",2),S([-300,133],"Clock tower","More photos!",5),"home"]},
 {name:"The science fair",line:"Bumps, a hill and a big crowd.",go:"To the workshop!",thanks:"First prize goes to you!",stages:[A("bench",[55,75,95],3)]}]);
G6("music","ama",[
 {name:"Meet Ama",line:"Come and see the stage.",go:"Follow the arrow.",thanks:"This stage is yours now.",stages:["home"]},
 {name:"First beat",line:"Tap when the notes land.",go:"To the stage!",thanks:"You have rhythm!",stages:[A("beat",[50,70,85],1)]},
 {name:"Carry the drums",line:"The drums are at the shop.",go:"First to the music shop.",thanks:"Just in time for practice.",clock:"soft",stages:[S([200,725],"Music shop","Drums on board!",3),"home"]},
 {name:"Band practice",line:"A little faster this time.",go:"To the stage!",thanks:"The band sounds great.",stages:[A("beat",[55,75,88],2)]},
 {name:"On the radio",line:"The radio wants to meet you.",go:"First to the radio.",thanks:"Everybody heard you!",stages:[S([-5,1050],"Radio station","You are on the radio!",4),S([620,725],"Harbour shops","Posters are up!",2),"home"]},
 {name:"The big show",line:"The harbour is full. Ready?",go:"To the stage!",thanks:"They want one more song!",stages:[A("beat",[60,80,92],3)]}]);
G6("ranger","abena",[
 {name:"Meet Ranger Abena",line:"Come to the hut in the park.",go:"Follow the arrow.",thanks:"Here is your ranger hat.",stages:["home"]},
 {name:"Clean the trail",line:"Walk the trail. Help who you meet.",go:"To the ranger hut!",thanks:"The park says thank you.",stages:[A("trail",[6,8,9],1)]},
 {name:"The lost kitten",line:"A kitten is lost near the park.",go:"Drive slowly and look around.",thanks:"Safe and warm again.",stages:[{k:"find",pet:"kitten",at:[5,-700],r:260,spots:[[5,-760],[-5,-800],[-250,-515]]}]},
 {name:"Thirsty animals",line:"It is hot. Bring them water.",go:"To the ranger hut!",thanks:"Nobody is thirsty now.",stages:[A("trail",[7,9,10],2)]},
 {name:"Seeds for the garden",line:"Fetch seeds. Then the watering can.",go:"First to the seed shop.",thanks:"This will be a green spring.",stages:[S([-250,-515],"Seed shop","Seeds on board!",2),S([-600,-440],"Garden shop","Watering can on board!",5),"home"]},
 {name:"The whole park",line:"The big one. You can do it.",go:"To the ranger hut!",thanks:"The best ranger we ever had.",stages:[A("trail",[9,11,12],3)]}]);
PK.HEROES=HEROES;
/* the park trail: places on the grass, in walking order from the hut */
PK.trail=[[25,-648],[34,-656],[43,-664],[52,-659],[60,-650],[58,-638],[48,-632],[38,-636],[30,-628],[22,-620],[16,-629],[14,-641]];
const R=(h,paint,name,val,plate)=>PK.REWARDS.push({id:paint,kind:"paint",name,val,need:{h:h+"6"}},{id:plate,kind:"plate",name:plate,need:{h:h+"6"}});
R("hoop","weaver","Weaver orange","#d9632b","HOOPS 12");R("maker","robot","Robot blue","#2f7fd0","ROBO 1");R("music","stage","Stage purple","#8a4fc0","MUSIC 1");R("ranger","forest","Forest green","#23603a","RANGER");
PK.text.need.h="Finish all six goals";
PK.hero={start:"What do you want to be?",sub:"You can change this any time.",look:"Pick your look",lookSub:"Tap somebody to see them.",others:"More people",go:"Go",next:"Next",skip:"Skip",back:"Back",notNow:"Not now",done:"Done",me:"Me",change:"Change",character:"Character",nobody:"Pick a character",looks:"Look",again:"First steps again",sw:"Switch player",goals:"My goals",goal:"Goal # of 6",all:"All six goals are done!",play:"Play again",good:"Good at",starts:"Starts with",
 swap:"Change to #?",swapS:"Your money, cars and house stay. Your goals wait for you.",stop:"This ends the job you are doing.",act:"Start: ",walk:"Walk or stop closer",ok:"Well done!",more:"So close! Try again?",tryAgain:"Try again",leave:"Stop for now",
 drive:"Arrows or wheel?",driveS:"You can change this any time.",arrows:"Arrows",wheel:"Wheel",
 steps:["Hold the green Drive button","Now steer around a corner","Let go. Then hold Reverse","Open the map. Then close it"],stepsDone:"You can drive!",first:"Your first goal",firstS:"The arrow shows you the way.",coins:"coins",
 acts:{hoops:"Shoot baskets",bench:"Build a rover",beat:"Play the show",trail:"Walk the trail"}};
PK.guard={t:"Security guards",btn:"Guards",call:"Call guards",away:"Send away",n:"How many?",door:"At doors",out:"Wait outside",inn:"Come in",free:"Guards are free",come:"Your guards are on the way",bye:"Thank you. See you soon.",s:"They walk with you and keep the way clear."};
if(typeof module!=="undefined")module.exports=PK;
})(typeof window!=="undefined"?window:globalThis);
