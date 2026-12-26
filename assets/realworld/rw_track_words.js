/* rw_track_words.js - the race track: every word and every price of this version of the city (job 1225-1516). */
(function(G){
G.RW_TRACK={
 ui:{name:"Race track",line:"By the stadium, on 6 East Avenue.",key:"race track racing grand fable gp cars stadium",sign:"RACE TRACK",sign2:"Grand Fable GP",enter:"Go racing",
  title:"Race track",sub:"Pick a track and a car. You come back to this same spot.",track:"Track",laps:"Laps",lap:["1 lap","2 laps","3 laps"],pace:"Rivals",paces:["Easy","Normal","Hard"],car:"Your car",yours:"You drove this",lent:"To borrow",bikeNote:"Bikes stay in the car park. Pick a race car.",
  start:"Start the race",prizes:"Prizes",pl:["1st","2nd","3rd","Finish"],full:"# more full prizes today",fullOne:"1 more full prize today",halfNow:"Big prizes are done for today. Smaller ones now, and full ones again tomorrow.",best:"Best place: #",newT:"Not raced yet",
  load:["Leaving the city","Getting the race cars ready","Building the track","Back to the city"],dl:"First time only. After this it works without Wi-Fi.",
  pause:"Race paused",keep:"Keep racing",quit:"Back to the city",quitSub:"No prize if you stop now.",paused2:"Your race waited for you.",
  won:"+# for you",noPrize:"No prize this time",again:"Race again",back:"Back to the city",
  note:"# on ~. You won ^.",note0:"# on ~.",quitNote:"You left the race. Your car is right here.",broke:"The race stopped by itself. Your car is right here.",fail:"The race could not open. Check the Wi-Fi and try again.",
  feeBack:"",wait:"Finish loading first",ord:["1st","2nd","3rd","4th","5th","6th"],
  block:{job:"Finish your job first. Then come and race."}},
 /* prizes for 1st, 2nd, 3rd and any other place, for 2 laps on Normal. laps and pace multiply. full / half = races a day at the full and half prize, rest = after that. lend = every race car may be used */
 rules:{fee:0,prize:[12,8,6,3],least:1,step:1,laps:[0.7,1,1.4],pace:{gentle:0.8,normal:1,hard:1.4},full:5,half:5,rest:0.1,lend:1}};
if(typeof module!=="undefined")module.exports=G.RW_TRACK;
})(typeof window!=="undefined"?window:globalThis);
