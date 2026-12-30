/* rw_version.js - the settings of this version of the city: Kids Real World (job 1224-1927). The engine reads it, nothing else in the engine knows which version it is.
   def   = driving settings of a new player (dh: 2 Full, 1 Some, 0 Off). A saved choice always wins.
   tasks = parts of the adventure that are on.
   on    = features. 1 = on, 0 = not built yet; code asks RW.on("money"). A name that is not in the list counts as off.
   files = extra code only this version has, loaded last, from this folder.
   drift = drifting (fast + a quick turn, job 1229-0928), tyre marks, score, and the drift lot on 6 East Avenue. 0 = grip only and the lot is grass.
   track = the race track (job 1225-1516): the four rw_track files, always at the end of files. 0 = the corner by the stadium stays empty and the racing game is never opened from the city.
   hero  = characters (job 1226-1724): who you play, goals, the Me button. first = the first steps for a new player. guards = security guards. Each 0 = as before it.
   jet   = the jet pack in the menu on foot (job 1229-1518). 0 = no button and nothing loaded into the scene.
   leave = 1: the X leaves the city and goes back to the game's own menu. resume = 1: also remember the place when the app is put away. */
(function(G){
const V={id:"kids",name:"Kids Real World",def:{dh:2,wheel:false,real:true},tasks:{tasks:1,adv:1,explore:1,places:1,driver:1,rewards:1,wash:1,stickers:1},
 on:{gps:1,money:1,bikes:1,night:1,interiors:1,town:1,cockpit:0,track:1,hero:1,first:1,guards:1,home:1,walkin:1,rooms:1,drift:1,jet:1},files:["rw_story.js","rw_hero_sim.js","rw_act_hoops.js","rw_act_beat.js","rw_hero_kids.js","rw_hero_draw.js","rw_hero.js","rw_first.js","rw_guard_sim.js","rw_guard.js","rw_home_sim.js","rw_home.js","rw_home_rooms.js","rw_home_pool.js","rw_in_sim.js","rw_in.js","rw_in_rooms.js","rw_rooms_sim.js","rw_rooms.js","rw_kidhall.js","rw_track_words.js","rw_track_sim.js","rw_track_draw.js","rw_track.js","rw_drift_sim.js","rw_drift.js","rw_jet_map.js","rw_jet_sim.js","rw_jet.js"],leave:1,resume:0};
G.RW_VER=V;if(typeof module!=="undefined")module.exports=V;
})(typeof window!=="undefined"?window:globalThis);
