/* rw_ui.js - Real World HUD, touch controls, dial, minimap, map + fast travel, car picker, coach marks (job 1220-1212; no race mode since job 1220-1355).
   Every word the player reads is in RW_TEXT (one place for the unslop pass and the tests). No emoji; one accent colour (#ff8c00). */
(function(){
"use strict";
const RW_TEXT={
  map:"Map",cars:"Cars",out:"Get out",in:"Get in",run:"Run",drive:"Drive",drift:"Drift",back:"Reverse",left:"Left",ahead:"Straight on",right:"Right",here:"You are here: #",driveTo:"Drive there",driveOn:"Hold Drive. Follow the arrow.",driveOn2:"Hold Drive. The car knows the way.",driveEnd:"End this trip",waits:{red:"Traffic light",yield:"Letting a car pass"},
  leaveQ:"Leave Fable City?",paused:"Paused",resume:"Carry on",stay:"Stay",leave:"Leave",backRoad:"Back on the road",
  carsTitle:"Pick a car",carsSub:"Swap any time and keep driving from here",nowDriving:"Now driving ",loadFail:"That car didn't load, try again",loading:"Loading…",
  sig:{r:"Wait",y:"Slow",g:"Go"},
  mapTitle:"Fable City",goThere:"Jump there",close:"Close",bring:"Bring my car here",youAre:"You",yourCar:"Your car",
  coach:["Hold Drive. Press left or right to turn.","Tap Map to pick a place to go.","Let go of Drive to slow down. Then tap Get out to walk."],gotIt:"Got it",
  getOutSlow:"Slow down to get out",
  fix:"Fix car",revHint:"Hold Reverse",fwdHint:"Hold Drive",aid:"Brake help",
  ctl:{open:"Driving settings",title:"Driving",h:"Driving help",hSub:"0: you do it all. Slide right for more help. At 75 or more, the car keeps its lane and stops at lights.",hMark:"keeps lane, stops at lights",speed:"Speed",speeds:["Street","Sport","Track"],speedSub:["Up to 20 mph over the sign.","Up to 35 mph over the sign.","Full speed on the Ring Road and race track. Sport everywhere else."],spd:"Speed mode",how:"Steer with",wheel:"Wheel",arrows:"Arrows",feel:"Steering feel",feels:["Calm","Normal","Quick"],on:"On",off:"Off",keys:"Keyboard: up arrow drive, down arrow reverse, left and right to steer, space to drift.",done:"Done",swap:{w:"Steer with the wheel",a:"Steer with the arrows"}},limit:"Limit",services:{garage:"Garage",fuel:"Petrol station",garage2:"Garage",fuel2:"Petrol station"},svcLine:{garage:"Park in the yellow box and your car is fixed. It is free.",fuel:"Park beside the pumps and the tank fills up. It is free."},
  weather:{auto:"Weather changes by itself",sun:"Sunny day",rain:"Rain: brake earlier",dusk:"Evening: headlights on"},
  life:{fixed:"Good as new",full:"Tank full",low:"Fuel is low. Look for the red P on the map.",empty:"Tank empty. The car still rolls slowly, so head for a petrol station.",speed:"The limit here is #. Ease off a little.",red:"That light was red. Wait for green next time.",goodstop:"You waited for green. Nice.",park:"Neat parking",hole:"Pothole! Steer round the next one."},mph:"mph",rev:"R"};
const IC={wheel:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.4 10.5l6.3.8M20.6 10.5l-6.3.8M12 14.4V21" fill="none" stroke="currentColor" stroke-width="2"/></svg>',map:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  car:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3l2-5h12l2 5v3z M3 15h18v3H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7.5" cy="18" r="1.6" fill="currentColor"/><circle cx="16.5" cy="18" r="1.6" fill="currentColor"/></svg>',
  walk:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4" r="2" fill="currentColor"/><path d="M12 7l-3 5 3 2-1 7 M12 7l3 4 3 1 M10 12l-3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  door:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V5l9-2v18z M14 6h5v14h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="11" cy="12" r="1.2" fill="currentColor"/></svg>',
  x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  snd:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8c1.5 1.2 1.5 6.8 0 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  mute:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  wx:{auto:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="8.5" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 1.8v1.4M1.8 8.5h1.4M3.8 3.8l1 1M13.2 3.8l-1 1M9 19h9a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.3 1.4A3 3 0 0 0 9 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',sun:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',rain:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14h10a3.8 3.8 0 0 0 .4-7.6A5.4 5.4 0 0 0 7.2 7.6 3.2 3.2 0 0 0 7 14zM8.5 17l-1.2 3.4M12.5 17l-1.2 3.4M16.5 17l-1.2 3.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',dusk:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.4 6.4 0 0 0 9.7 9.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'},
  fuel:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V5h9v15M3 20h13M7 8h5v4H7z M14 11h2.5v5.5a1.6 1.6 0 0 0 3.2 0V9l-3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>'};
(function mix(a,b){for(const k in b)if(b[k]&&typeof b[k]==="object"&&!Array.isArray(b[k]))mix(a[k],b[k]);else a[k]=b[k];})(RW_TEXT,window.RW_PACK.ui||{});   // a version may use other words
const RWUI={TEXT:RW_TEXT,IC};window.RWUI=RWUI;window.RW_TEXT=RW_TEXT;
const $$=id=>document.getElementById(id),ES=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);

RWUI.css=function(){if($$("rwCss"))return;const s=document.createElement("style");s.id="rwCss";s.textContent=`
body:has(#rw) #topbar{display:none}
#rw{position:fixed;inset:0;z-index:60;background:#9fb6cf;overflow:hidden;overflow:clip;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#fff;--g:rgba(20,23,31,.72);--ln:rgba(255,255,255,.16);--ac:#ff8c00;--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px)}
#rwC{position:absolute;inset:0;width:100%;height:100%;display:block}
#rw button{font-family:inherit;color:#fff;-webkit-tap-highlight-color:transparent;cursor:pointer}
.rw-top{position:absolute;top:calc(12px + var(--st));left:calc(12px + var(--sl));right:calc(12px + var(--sr));display:flex;align-items:flex-start;gap:8px;pointer-events:none}
.rw-top>*{pointer-events:auto}.rw-top .sp{flex:1;pointer-events:none}
.rw-ib{width:44px;height:44px;border-radius:12px;border:1px solid var(--ln);background:var(--g);display:grid;place-items:center;padding:0;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.rw-ib svg,.rw-tb svg{width:20px;height:20px}
.rw-tb{height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--ln);background:var(--g);display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.rw-tb[aria-disabled=true]{opacity:.45}.rw-tb.hot{border-color:var(--ac);color:#ffd9ad}
.rw-tb:active,.rw-ib:active{transform:translateY(1px)}
.rw-col{position:absolute;top:calc(64px + var(--st));right:calc(12px + var(--sr));display:flex;flex-direction:column;gap:8px}
#rwMini{position:absolute;top:calc(64px + var(--st));left:calc(12px + var(--sl));width:104px;height:104px;border-radius:50%;border:1px solid var(--ln);background:#20262f}
.rw-chip{position:absolute;top:calc(66px + var(--st));left:50%;transform:translateX(-50%);padding:8px 16px;border-radius:12px;background:var(--g);border:1px solid var(--ln);font-size:15px;font-weight:600;opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}
.rw-chip.on{opacity:1}
#rwSpd{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.rw-sig{position:absolute;top:calc(114px + var(--st));left:50%;transform:translateX(-50%);display:none;align-items:center;gap:7px;padding:8px 12px 8px 9px;border-radius:30px;background:#111318;border:2px solid rgba(255,255,255,.28);box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;white-space:nowrap}
@media (max-width:430px){.rw-sig{left:calc(50% + 30px);gap:6px;padding:7px 9px 7px 7px}.rw-sig i{width:28px!important;height:28px!important}.rw-sig b{font-size:22px!important;min-width:52px!important}}\n@media (max-height:500px) and (min-width:700px){.rw-sig{top:calc(12px + var(--st))}}\n.rw-sig.on{display:flex}.rw-sig i{width:30px;height:30px;border-radius:50%;background:#33363d}
.rw-sig[data-s=r] i[data-c=r]{background:#ff3b30}.rw-sig[data-s=y] i[data-c=y]{background:#ffcc00}.rw-sig[data-s=g] i[data-c=g]{background:#34c759}
.rw-sig b{font-size:24px;font-weight:800;min-width:58px;text-align:center;margin-left:3px}
#rwDial{position:absolute;right:calc(12px + var(--sr));bottom:calc(150px + var(--sb));width:124px;height:124px;pointer-events:none}
.rw-pad{position:absolute;bottom:calc(16px + var(--sb));display:flex;gap:10px;align-items:flex-end}
.rw-pad.l{left:calc(12px + var(--sl));pointer-events:none}.rw-pad.r{right:calc(12px + var(--sr))}
.rw-k{width:76px;height:76px;border-radius:20px;border:1px solid var(--ln);background:var(--g);display:grid;place-items:center;font-size:28px;font-weight:600;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);touch-action:none}
.rw-k.on{background:rgba(255,140,0,.32);border-color:var(--ac)}
.rw-k small{font-size:15px;font-weight:600}
.rw-k.big{width:108px;height:76px;font-size:16px;gap:4px;grid-auto-flow:row;align-content:center}.rw-k.big svg{width:26px;height:26px}
#rwL{position:absolute;left:0;bottom:0;width:50%;height:46%;touch-action:none}
#rwDrag{position:absolute;right:0;top:20%;width:50%;height:50%;touch-action:none;display:none}
.rw-stick{position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(20,23,31,.35);display:none;pointer-events:none}
.rw-stick i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.85)}
.rw-walk .drive-only{display:none!important}.rw-drive .walk-only{display:none!important}
.rw-pill{position:absolute;left:50%;bottom:calc(152px + var(--sb));transform:translateX(-50%);height:48px;padding:0 20px;border-radius:24px;border:1px solid var(--ac);background:var(--g);font-size:16px;font-weight:600;display:none}
.rw-pill.on{display:block}
.rw-scrim{position:absolute;inset:0;background:rgba(8,10,14,.45);display:none;z-index:5}
.rw-scrim.on{display:block}
.rw-sheet{position:absolute;left:0;right:0;bottom:0;max-height:78%;background:#171a22;border-top:1px solid var(--ln);border-radius:22px 22px 0 0;padding:12px 16px calc(20px + var(--sb));transform:translateY(105%);transition:transform .28s cubic-bezier(.2,.8,.2,1);z-index:6;display:flex;flex-direction:column}
.rw-sheet.on{transform:none}
.rw-sheet .grab{width:40px;height:5px;border-radius:3px;background:rgba(255,255,255,.3);margin:0 auto 10px}
.rw-sheet h2{margin:0 0 4px;font-size:20px;font-weight:600}.rw-sheet p.sub{margin:0 0 12px;color:#b9bdc8;font-size:15px;line-height:1.4}
.rw-sheet-scroll{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.rw-row{display:flex;gap:10px;margin-top:12px}.rw-row button{flex:1}
.rw-btn{height:52px;border-radius:12px;border:1px solid var(--ln);background:#262b36;font-size:17px;font-weight:600}
.rw-btn.ac{background:var(--ac);border-color:var(--ac);color:#1a1206}
.rw-link{background:none;border:0;color:#ffd9ad;font-size:15px;font-weight:500;margin-top:12px;min-height:44px}
.rw-card{display:flex;align-items:center;gap:12px;width:100%;padding:8px 12px 8px 8px;margin:0 0 8px;border-radius:16px;border:1px solid var(--ln);background:#20242e;text-align:left;min-height:76px}
.rw-card img{width:104px;height:60px;border-radius:10px;object-fit:cover;background:#2c3240;flex:none}
.rw-card .t{flex:1;min-width:0}.rw-card b{display:block;font-size:17px;font-weight:600}.rw-card small{display:block;color:#b9bdc8;font-size:14px;margin-top:4px}
.rw-card .sp{font-variant-numeric:tabular-nums;font-size:15px;font-weight:600;color:#ffd9ad;white-space:nowrap}
.rw-card.on{border-color:var(--ac);background:#2a2419}.rw-card .spin{width:18px;height:18px;border-radius:50%;border:2px solid rgba(255,255,255,.25);border-top-color:var(--ac);animation:rwspin .8s linear infinite}
@keyframes rwspin{to{transform:rotate(360deg)}}
.rw-map{position:absolute;inset:0;background:#10131a;z-index:7;display:none}
.rw-map.on{display:block}
.rw-map canvas{position:absolute;inset:0;width:100%;height:100%}
.rw-map .hd{position:absolute;top:calc(10px + var(--st));left:calc(10px + var(--sl));right:calc(10px + var(--sr));display:flex;align-items:center;gap:10px;z-index:2}
.rw-map .hd h2{flex:1;margin:0;font-size:20px;font-weight:600}
.rw-pin{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;background:none;border:0;padding:0;z-index:1;width:44px;height:44px}
.rw-pin span{position:absolute;bottom:4px;left:40px}.rw-pin.l span{left:auto;right:40px}
.rw-places{position:absolute;left:0;right:0;bottom:calc(12px + var(--sb));display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 12px;z-index:2}
@media (max-width:600px){.rw-pin span{display:none}.rw-pin.sel span{display:block}}
.rw-places button{flex:none;height:44px;padding:0 16px;border-radius:12px;border:1px solid var(--ln);background:#20242e;font-size:15px;font-weight:600}
.rw-pin i{width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--ac);border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.rw-pin span{padding:2px 8px;border-radius:8px;background:rgba(10,12,16,.78);font-size:13px;font-weight:600;white-space:nowrap}
.rw-pin.sel i{transform:rotate(-45deg) scale(1.2)}
.rw-coach{position:absolute;left:50%;top:calc(176px + var(--st));transform:translateX(-50%);width:min(320px,82vw);padding:16px 20px;border-radius:20px;background:#171a22;border:1px solid var(--ln);text-align:center;display:none;z-index:4}
.rw-coach.on{display:block;animation:rwpop .22s ease-out}
.rw-coach p{margin:0 0 12px;font-size:18px;font-weight:500;line-height:1.4}.rw-coach small{display:block;color:#9ea3ae;margin-top:8px;font-size:13px}
@keyframes rwpop{from{transform:translate(-50%,6px);opacity:0}}
.rw-fade{position:absolute;inset:0;background:#0e1015;opacity:0;pointer-events:none;transition:opacity .25s;z-index:8}.rw-fade.on{opacity:1}
.rw-toast{position:absolute;left:50%;top:calc(118px + var(--st));transform:translateX(-50%);padding:12px 16px;border-radius:12px;background:var(--g);border:1px solid var(--ln);font-size:15px;font-weight:500;opacity:0;transition:opacity .3s;pointer-events:none;z-index:9;white-space:nowrap}
.rw-toast.on{opacity:1}
.rw-stat{position:absolute;top:calc(176px + var(--st));left:calc(12px + var(--sl));width:104px;pointer-events:none;z-index:3}
.rw-gauge{display:flex;align-items:center;gap:8px;height:52px;padding:0 9px;border-radius:12px;background:var(--g);border:1px solid var(--ln);box-sizing:border-box}
.rw-gauge>svg{width:22px;height:40px;flex:none}.rw-gauge .z{fill:#5b6270}.rw-gauge .z[data-l="1"]{fill:#e8c15a}.rw-gauge .z[data-l="2"]{fill:#ff8c00}.rw-gauge .z[data-l="3"]{fill:#e5383b}
.rw-fuel{flex:1;min-width:0}.rw-fuel svg{width:15px;height:15px;display:block;margin-bottom:5px;color:#c9cdd8}.rw-seg{display:flex;gap:2px}.rw-seg i{flex:1;height:8px;border-radius:2px;background:rgba(255,255,255,.18)}.rw-seg i.on{background:#f4f1ea}
.rw-stat.low .rw-seg i.on{background:#ff8c00}.rw-stat.low .rw-fuel svg{color:#ff8c00}
#rwFix{display:none;pointer-events:auto;width:100%;height:44px;margin-top:8px;border-radius:12px;border:1px solid var(--ac);background:var(--g);font-size:15px;font-weight:600;touch-action:manipulation}.rw-stat.hurt #rwFix{display:block}
.rw-lim{position:absolute;right:calc(12px + var(--sr));bottom:calc(284px + var(--sb));width:46px;height:58px;box-sizing:border-box;border-radius:6px;background:#f6f6f2;border:2px solid #15171a;box-shadow:0 0 0 2px #f6f6f2;color:#15171a;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;line-height:1}
.rw-lim.on{display:flex}.rw-lim small{font-size:12px;font-weight:700}.rw-lim b{font-size:25px;font-weight:800;margin-top:2px}.rw-lim.over{background:#ff8c00;box-shadow:0 0 0 2px #ff8c00}
.rw-hint{position:absolute;left:50%;bottom:calc(212px + var(--sb));transform:translateX(-50%);padding:10px 20px;border-radius:12px;background:#ff8c00;color:#1a1206;font-size:21px;font-weight:700;white-space:nowrap;display:none;pointer-events:none;z-index:3}.rw-hint.on{display:block}
.rw-note{position:absolute;left:50%;top:calc(170px + var(--st));transform:translate(-50%,-6px);max-width:min(340px,46vw);padding:10px 16px;border-radius:12px;background:#171a22;border:1px solid var(--ln);border-left:4px solid #ff8c00;font-size:16px;font-weight:600;line-height:1.35;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:3;box-sizing:border-box}
.rw-note.good{border-left-color:#35c46a}.rw-note.on{opacity:1;transform:translate(-50%,0)}
.rw-wipe{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none}.rw-wipe.on{display:block}
.rw-pin[data-svc] i{width:22px;height:22px;border-radius:6px;transform:none;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:800;color:#fff;background:#1f5f6b;margin-bottom:-4px}.rw-pin[data-svc=fuel] i,.rw-pin[data-svc=fuel2] i{background:#a5382a}.rw-pin[data-svc].sel i{transform:scale(1.2)}.rw-pin[data-svc^=garage]{margin-left:16px;margin-top:12px}.rw-pin[data-svc^=fuel]{margin-left:-16px;margin-top:12px}.rw-places .sv{border-color:#4c8f9b}.rw-places .sv.p{border-color:#c4604f}
@media (max-width:430px){.rw-hint,.rw-pill{left:calc(50% - 41px)}.rw-note{left:calc(50% + 32px);max-width:200px;font-size:15px}}
@media (max-height:500px){.rw-stat{top:calc(154px + var(--st));width:84px}.rw-gauge{padding:0 7px;gap:6px}.rw-gauge>svg{width:18px}.rw-note{top:calc(62px + var(--st))}.rw-lim{right:calc(259px + var(--sr));bottom:calc(124px + var(--sb))}.rw-pin[data-svc]{display:none}.rw-hint{bottom:calc(96px + var(--sb))}}
@media (min-width:900px){.rw-stat{top:calc(222px + var(--st));width:150px}.rw-lim{bottom:calc(320px + var(--sb));width:54px;height:66px}.rw-lim b{font-size:29px}.rw-sheet{left:auto;top:0;width:400px;max-height:none;border-radius:22px 0 0 22px;border-top:0;border-left:1px solid var(--ln);transform:translateX(105%);padding-top:calc(18px + var(--st))}.rw-sheet .grab{display:none}
  #rwMini{width:150px;height:150px}#rwDial{width:150px;height:150px;bottom:calc(160px + var(--sb))}.rw-k{width:92px;height:92px}}
@media (max-height:500px){#rwDial{bottom:calc(12px + var(--sb));right:calc(230px + var(--sr));width:104px;height:104px}#rwMini{width:84px;height:84px}.rw-k{width:68px;height:68px}.rw-chip{top:calc(10px + var(--st))}}
/* steering wheel + gear switch (job 1224-0840) */
#rw{--wh:min(168px,calc(100vw - 210px))}
#rwWh{position:absolute;left:calc(12px + var(--sl));bottom:calc(16px + var(--sb));width:var(--wh);height:var(--wh);pointer-events:none;border-radius:50%;box-shadow:0 3px 8px rgba(0,0,0,.35)}
#rwWh .mk{fill:#ff8c00}#rwWh .rim{stroke:#1b1e26}#rwWh.on .rim{stroke:#2c313d}#rwWh.on .edge{stroke:rgba(255,255,255,.75)}
.rw-arw #rwWh{display:none}#rw:not(.rw-arw) .rw-pad.l{display:none}
/* DRIVE and REVERSE (job 1224-1113): hold to go, let go to slow down. One touch area, so a thumb can slide from button to button */
#rw .rw-pad.l{gap:8px}#rw .rw-pad.l .rw-k{width:calc((var(--wh) - 8px)/2);height:var(--ah);background:#23262f;border:0;border-radius:18px;color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.3),0 4px 0 #0c0e13;-webkit-backdrop-filter:none;backdrop-filter:none}#rw .rw-pad.l .rw-k svg{width:46px;height:46px;display:block}#rw .rw-pad.l .rw-k.on{background:#ff8c00;color:#1a1206;transform:translateY(3px);box-shadow:inset 0 0 0 3px #fff,0 1px 0 #9c5400}
#rw{--ah:112px}#rw #rwSw{position:absolute;left:calc(12px + var(--sl));bottom:calc(var(--ah) + 32px + var(--sb));background:#171a22;-webkit-backdrop-filter:none;backdrop-filter:none}#rwSw svg{width:22px;height:22px}#rwSw .lr{display:flex}#rwSw .lr svg{width:18px;height:18px}#rw:not(.rw-arw) #rwSw{bottom:calc(var(--wh) + 26px + var(--sb))}
@media (max-width:699px) and (min-height:501px){body:has(#rw) .gp-np{bottom:calc(160px + env(safe-area-inset-bottom,0px))}}
#rwTurn{position:absolute;left:50%;top:calc(236px + var(--st));transform:translateX(-50%);display:none;gap:8px;z-index:2}#rwTurn.on{display:flex}.rw-walk #rwTurn{display:none}#rw #rwTurn button{width:66px;height:66px;padding:0;border:0;border-radius:16px;background:rgba(23,26,34,.94);color:#fff;display:grid;place-items:center;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.34),0 3px 8px rgba(0,0,0,.3)}#rwTurn svg{width:40px;height:40px;display:block}#rw #rwTurn button.on{background:#ff8c00;color:#1a1206;box-shadow:inset 0 0 0 3px #fff,0 3px 8px rgba(0,0,0,.3)}#rw #rwTurn button.no{display:none}
@media (max-width:430px){#rwTurn{left:calc(50% + 31px)}}
#rwCoachS{display:none}.rw-coach.pick #rwCoachS{display:flex;margin:0 0 12px}#rw #rwCoachS button{display:flex;align-items:center;justify-content:center;gap:7px}#rwCoachS svg{width:19px;height:19px;margin:0 -2px}
#rwPads{position:absolute;right:calc(12px + var(--sr));bottom:calc(16px + var(--sb));width:var(--pw);height:var(--ph);touch-action:none;--dw:108px;--dh:134px;--sw:66px;--rh:76px;--gp:10px;--pw:calc(var(--dw) + var(--sw) + var(--gp));--ph:calc(var(--dh) + 8px)}
#rw .rw-p{position:absolute;margin:0;padding:0;border:0;border-radius:18px;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-weight:700;font-size:16px;line-height:1;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.3),0 4px 0 var(--lo);background:var(--c);color:#fff}
.rw-p svg{width:26px;height:26px;display:block}
#rw #rwKG{--c:#1d7f43;--lo:#0f5229;right:0;bottom:4px;width:var(--dw);height:var(--dh);border-radius:24px;font-size:20px}#rwKG svg{width:36px;height:36px}
#rw #rwKV{--c:#2a62ad;--lo:#17396a;left:0;bottom:4px;width:var(--sw);height:var(--rh);border-radius:16px;font-size:14px;gap:5px}#rwKV svg{width:24px;height:24px}
/* DRIFT (job 1227-1931): on top of Reverse, level with the top of Drive, in the colour of the arrows */
#rw #rwKD{--c:#23262f;--lo:#0c0e13;left:0;bottom:calc(var(--rh) + 12px);width:var(--sw);height:calc(var(--dh) - var(--rh) - 8px);border-radius:16px;font-size:15px;transition:opacity .2s}#rw #rwKD.dim{opacity:.55}#rw #rwKD.no{display:none}#rw #rwKD.on{background:#ff8c00;--lo:#9c5400;color:#1a1206;filter:none;opacity:1}
#rw .rw-p.on{transform:translateY(3px);box-shadow:inset 0 0 0 3px #fff,0 1px 0 var(--lo);filter:brightness(1.18)}
#rw .rw-p.want{background:#ff8c00;--lo:#9c5400;color:#1a1206;box-shadow:inset 0 0 0 3px #fff,0 4px 0 var(--lo)}
.rw-aid{position:absolute;display:none;align-items:center;gap:7px;height:32px;padding:0 12px 0 9px;border-radius:10px;background:#f4f1ea;color:#15171a;font-size:14px;font-weight:700;white-space:nowrap;pointer-events:none;right:calc(12px + var(--sr));bottom:calc(182px + var(--sb));z-index:3}.rw-aid.on{display:flex}.rw-aid i{width:11px;height:11px;border-radius:50%;background:#c42d26}
.rw-seg3{display:flex;gap:4px;padding:4px;border-radius:14px;background:#20242e;border:1px solid var(--ln);margin:6px 0 14px}#rw .rw-seg3 button{flex:1;height:48px;border:0;border-radius:10px;background:transparent;color:#d5d8e0;font-size:16px;font-weight:600}#rw .rw-seg3 button.on{background:#f4f1ea;color:#15171a}
.rw-lab{font-size:15px;font-weight:600;color:#fff}.rw-lab+.sub{margin:2px 0 0!important}.rw-sheet .rw-kb{display:none}@media (hover:hover) and (pointer:fine){.rw-sheet .rw-kb{display:block}}
@media (max-width:699px) and (min-height:501px){#rwDial{bottom:calc(190px + var(--sb))}.rw-aid{bottom:calc(154px + var(--sb));right:calc(12px + var(--sr));height:28px;font-size:13px;padding:0 9px 0 7px;gap:5px}.rw-lim{right:calc(146px + var(--sr));bottom:calc(246px + var(--sb))}.rw-pill{left:calc(12px + var(--sl));transform:none;bottom:calc(200px + var(--sb));padding:0 16px}.rw-hint{bottom:calc(322px + var(--sb))}}
@media (min-width:700px) and (min-height:501px){#rw{--wh:236px}.rw-k{width:92px;height:92px}#rwPads{--dw:144px;--dh:170px;--sw:96px;--rh:108px;--gp:14px}#rw{--ah:142px}#rw .rw-pad.l .rw-k svg{width:64px;height:64px}#rwTurn{top:calc(292px + var(--st));gap:12px}#rw #rwTurn button{width:92px;height:92px;border-radius:20px}#rwTurn svg{width:56px;height:56px}#rw #rwSw{width:56px;height:56px}#rwSw svg{width:28px;height:28px}#rwSw .lr svg{width:23px;height:23px}#rw #rwKG{font-size:25px}#rwKG svg{width:46px;height:46px}#rw #rwKV{font-size:18px;gap:6px}#rwKV svg{width:32px;height:32px}#rwDial{width:132px;height:132px;bottom:calc(196px + var(--sb))}.rw-aid{bottom:calc(240px + var(--sb));right:calc(148px + var(--sr))}}
@media (min-width:700px) and (max-width:899px) and (min-height:501px){.rw-lim{bottom:calc(332px + var(--sb))}.rw-hint{bottom:calc(292px + var(--sb))}.rw-pill{left:calc(28px + var(--wh) + var(--sl));transform:none;padding:0 14px}}
@media (min-width:900px) and (min-height:501px){#rw{--wh:248px}.rw-lim{bottom:calc(360px + var(--sb))}.rw-aid{right:calc(172px + var(--sr))}}
@media (min-width:900px) and (min-height:501px) and (max-height:790px){.rw-lim{right:calc(276px + var(--sr));bottom:calc(20px + var(--sb))}}
@media (max-height:500px){#rw{--wh:min(176px,45vh)}#rwWh{bottom:calc(12px + var(--sb))}#rwL{height:62%}#rwPads{bottom:calc(12px + var(--sb));--dw:104px;--dh:126px;--sw:70px;--rh:80px}#rw{--ah:104px}#rwTurn{top:calc(118px + var(--st))}#rw #rwTurn button{width:58px;height:58px;border-radius:15px}#rwTurn svg{width:36px;height:36px}#rwDial{right:calc(208px + var(--sr))}.rw-lim{right:calc(237px + var(--sr))}.rw-aid{right:calc(12px + var(--sr));bottom:calc(142px + var(--sb));height:26px;font-size:13px;padding:0 9px 0 7px;gap:5px}
  .rw-col{display:grid;grid-template-columns:44px 44px;direction:rtl}.rw-stat{left:calc(104px + var(--sl));top:calc(118px + var(--st));width:auto;display:flex;gap:8px;align-items:center}.rw-gauge{width:84px}#rwFix{margin-top:0;width:auto;padding:0 12px;white-space:nowrap}
  .rw-note{left:calc(290px + var(--sl));max-width:230px;transform:translateY(-6px)}.rw-note.on{transform:none}
  .rw-hint,.rw-pill{left:calc(28px + var(--wh) + var(--sl));transform:none}.rw-hint{bottom:calc(124px + var(--sb));font-size:18px;padding:9px 14px}.rw-pill{bottom:calc(66px + var(--sb));padding:0 16px}.rw-hints .rw-lim{display:none}.rw-ctl{max-height:94%}.rw-ctl .rw-sheet-scroll{display:grid;grid-template-columns:1fr 1fr;gap:0 20px}}
@media (max-height:500px) and (max-width:699px){.rw-sig{top:calc(12px + var(--st));left:calc(204px + var(--sl))}}
@media (max-height:365px){#rwPads{--dh:108px;--rh:72px}.rw-aid{bottom:calc(124px + var(--sb))}}
@media (max-height:500px) and (max-width:760px){#rw:has(.rw-pill.on) #rwDial{display:none}}
.rw-ctl .rw-btn{flex:none}
@media (max-width:699px) and (min-height:501px){.rw-turning:not(.q-bar) .rw-note{top:calc(312px + var(--st))}}
@media (max-width:389px) and (max-height:700px),(max-height:380px) and (max-width:760px){.rw-turning:not(.q-bar) .rw-note{display:none}}
@media (max-width:389px) and (min-height:501px){#rwTurn{gap:7px}#rw #rwTurn button{width:58px;height:58px}#rwTurn svg{width:35px;height:35px}}
@media (max-width:430px){.rw-chip{left:calc(50% + 31px)}}
@media (max-width:699px) and (min-height:501px){#rw:not(.rw-arw) .rw-pill{bottom:calc(var(--wh) + 80px + var(--sb))}}
@media (max-height:500px){#rwTurn{left:calc(460px + var(--sl));top:calc(62px + var(--st))}.rw-turning .rw-note,.q-bar.rw-turning .rw-note{top:calc(128px + var(--st))}#rw:has(.rw-sig.on) .rw-chip{display:none}#rw #rwSw,#rw:not(.rw-arw) #rwSw{left:calc(22px + var(--wh) + var(--sl));bottom:calc(14px + var(--sb))}.rw-aid{right:auto;left:calc(76px + var(--wh) + var(--sl));bottom:calc(23px + var(--sb))}body:has(#rw) .gp-np{bottom:calc(60px + env(safe-area-inset-bottom,0px))}}
@media (max-height:500px) and (max-width:760px){.rw-chip{display:none}}
#rwModes{position:absolute;left:calc(12px + var(--sl));bottom:calc(var(--ah) + 86px + var(--sb));display:flex;flex-direction:column-reverse;gap:2px;padding:3px;border-radius:14px;background:rgba(23,26,34,.9);border:1px solid var(--ln);z-index:2;touch-action:none}
#rw #rwModes button{width:72px;height:44px;padding:0;border:0;border-radius:11px;background:transparent;color:#d5d8e0;font-size:15px;font-weight:700}#rw #rwModes button.on{background:#f4f1ea;color:#15171a}
#rw:not(.rw-arw) #rwModes{bottom:calc(var(--wh) + 80px + var(--sb))}.rw-walk #rwModes{display:none}
@media (max-height:500px){body:has(#rw) #gpNowPlaying{top:calc(66px + env(safe-area-inset-top,0px));bottom:auto}}
@media (min-width:700px) and (min-height:501px){#rw #rwModes button{width:92px;height:52px;font-size:17px}#rwModes{bottom:calc(var(--ah) + 98px + var(--sb))}#rw:not(.rw-arw) #rwModes{bottom:calc(var(--wh) + 92px + var(--sb))}}
@media (max-height:500px){#rwModes,#rw:not(.rw-arw) #rwModes{flex-direction:row;left:calc(22px + var(--wh) + var(--sl));bottom:calc(66px + var(--sb))}#rw #rwModes button{width:62px}}
.rw-help .rw-lab{display:flex;justify-content:space-between;align-items:baseline}.rw-help output{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}
#rwHelp{-webkit-appearance:none;appearance:none;width:100%;height:48px;background:transparent;margin:0;touch-action:none;position:relative;z-index:1}
.rw-sheet .sub.rw-hsub{font-size:16px;line-height:1.45;color:#eceef3;margin:2px 0 6px}
.rw-htrk{position:relative;margin:0 0 12px;padding-bottom:22px}.rw-htrk i{position:absolute;left:calc(18px + (100% - 36px)*.75);top:12px;width:3px;margin-left:-1.5px;height:24px;border-radius:2px;background:#f4f1ea;pointer-events:none}
.rw-htrk small{position:absolute;right:0;bottom:2px;font:600 13px/1.2 system-ui,-apple-system,Helvetica;color:#d7dae2;white-space:nowrap;pointer-events:none}.rw-htrk small b{color:#ffb35c;font-weight:800}
#rwHelp::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(90deg,#ff8c00 var(--v),#3a3f4b var(--v))}
#rwHelp::-webkit-slider-thumb{-webkit-appearance:none;width:36px;height:36px;margin-top:-13px;border-radius:50%;background:#f4f1ea;border:3px solid #15171a;box-shadow:0 1px 4px rgba(0,0,0,.5)}
@media (prefers-reduced-motion:reduce){.rw-note{transition:none}.rw-sheet,.rw-chip,.rw-fade,.rw-toast{transition:none}.rw-coach.on{animation:none}}
/* a calmer screen (Eb 12-27): the everyday buttons stay, the rest sits behind the three dots; small turn arrows at the top, clear of the road */
.rw-col #rwMore{order:0}.rw-col>*{order:2}.rw-col>#rwBook,.rw-col>#ntPh,.rw-col #rwGd{order:1}#rw.rw-open #rwMore{background:#f4f1ea;color:#15171a}
#rw:not(.rw-open) :is(#rwMute,#rwCam,#rwCtl,#rwWx,#rwMe,#rwModes,#rwSw){display:none}#rw:not(.rw-open) .rw-stat:not(.low):not(.hurt) .rw-gauge{display:none}
#rw{--tt:66px;--tb:46px}#rw.q-bar{--tt:122px}#rw.q-bar.mo-nv{--tt:140px}
#rw #rwTurn{top:calc(var(--tt) + var(--st));margin-top:0;gap:8px}#rw #rwTurn button{width:var(--tb);height:var(--tb);border-radius:13px}#rw #rwTurn svg{width:28px;height:28px}
#rw.rw-turning .rw-chip{display:none}#rw.rw-turning .rw-sig{top:calc(var(--tt) + var(--tb) + 10px + var(--st));margin-top:0}#rw.rw-turning .rw-note{top:calc(var(--tt) + var(--tb) + 66px + var(--st));margin-top:0}
@media (min-width:700px) and (min-height:501px){#rw{--tb:64px}#rw.q-bar{--tt:138px}#rw.q-bar.mo-nv{--tt:158px}#rw #rwTurn svg{width:38px;height:38px}#rw #rwMore{width:64px;height:64px;border-radius:16px}#rwMore svg{width:28px;height:28px}#rw.rw-open .rw-lim{display:none}}
@media (max-height:500px){#rw,#rw.q-bar,#rw.q-bar.mo-nv{--tt:62px}#rw.rw-turning .rw-sig{top:calc(12px + var(--st))}#rw.rw-turning .rw-note{top:calc(118px + var(--st))}}
@media (min-width:700px) and (min-height:501px){#rw #rwKD{font-size:19px}}
@media (max-height:500px) and (max-width:699px){#rw #rwTurn{left:auto;right:calc(66px + var(--sr));transform:none;top:calc(114px + var(--st))}#rw.rw-turning .rw-note{max-width:160px}}@media (max-height:350px) and (max-width:620px){#rw.rw-open #rwKD{visibility:hidden}}
@media (max-height:500px){#rw.rw-dr #rwPads{--rh:68px}}@media (max-height:365px){#rw.rw-dr #rwPads{--rh:54px}#rw.rw-dr #rwKV svg{width:20px;height:20px}}
`;document.head.appendChild(s);};

/* the wheel: a dark leather rim, three spokes and one orange stripe at the top, so a small turn is easy to see */
const WHEEL='<svg id="rwWh" class="drive-only" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="97" fill="rgba(20,23,31,.3)"/><g id="rwWhG">'
 +'<path d="M26 88Q62 82 80 84L84 120Q58 116 27 116zM174 88Q138 82 120 84L116 120Q142 116 173 116zM84 118H116L112 176H88z" fill="#3b404c"/><path d="M34 95Q62 90 80 92M166 95Q138 90 120 92M94 126V168" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2" stroke-linecap="round"/>'
 +'<circle class="rim" cx="100" cy="100" r="84" fill="none" stroke-width="25"/><circle class="edge" cx="100" cy="100" r="96.5" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="2"/><circle cx="100" cy="100" r="71.5" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/>'
 +'<path d="M21 74A84 84 0 0 0 21 126M179 74A84 84 0 0 1 179 126" fill="none" stroke="#454b59" stroke-width="17" stroke-linecap="round"/><path class="mk" d="M91.2 3.9A96.5 96.5 0 0 1 108.8 3.9L106.5 28.8A71.5 71.5 0 0 0 93.5 28.8z"/>'
 +'<circle cx="100" cy="100" r="27" fill="#1b1e26" stroke="rgba(255,255,255,.3)" stroke-width="2"/><path d="M88 106l12-15 12 15M88 114l12-15 12 15" fill="none" stroke="#d5d8e0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
const PIC={go:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l8 9h-4.6V20.5H8.600V12.500H4z" fill="currentColor"/></svg>',rev:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500l8-9h-4.600V3.500H8.600v8H4z" fill="currentColor"/></svg>',l:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12L13 3.500V8.700H21V15.300H13V20.500z" fill="currentColor"/></svg>',r:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12L11 3.500V8.700H3V15.300H11V20.500z" fill="currentColor"/></svg>',tl:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M21.500 28V17a4 4 0 0 0-4-4H10" fill="none" stroke="currentColor" stroke-width="5"/><path d="M12.500 5v16L2.500 13z" fill="currentColor"/></svg>',ts:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 28V12" fill="none" stroke="currentColor" stroke-width="5"/><path d="M7.500 14h17L16 3.500z" fill="currentColor"/></svg>',tr:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10.500 28V17a4 4 0 0 1 4-4H22" fill="none" stroke="currentColor" stroke-width="5"/><path d="M19.500 5v16L29.500 13z" fill="currentColor"/></svg>'};
RWUI.html=function(S){const T=RW_TEXT;return'<div id="rw" class="rw rw-drive'+(RW.on("drift")?" rw-dr":"")+'" data-gp>'
 +'<canvas id="rwC" aria-label="Fable City"></canvas><canvas id="rwSpd" class="drive-only" aria-hidden="true"></canvas><div id="rwL"></div><div id="rwDrag"></div><div class="rw-stick" id="rwStick"><i></i></div>'
 +'<div class="rw-top"><button class="rw-ib" id="rwQuit" aria-label="'+(RW_VER.leave?"Leave Fable City":T.paused)+'">'+(RW_VER.leave?IC.x:IC.pause)+'</button><span class="sp"></span>'
 +'<button class="rw-tb" id="rwMapB">'+IC.map+'<span>'+T.map+'</span></button><button class="rw-tb" id="rwCarsB">'+IC.car+'<span>'+T.cars+'</span></button>'
 +'<button class="rw-tb" id="rwOutB"><span class="drive-only" style="display:contents">'+IC.walk+'<span>'+T.out+'</span></span><span class="walk-only" style="display:contents">'+IC.door+'<span>'+T.in+'</span></span></button></div>'
 +'<canvas id="rwMini" width="208" height="208" aria-hidden="true"></canvas>'
 +'<div class="rw-col"><button class="rw-ib" id="rwMore" aria-label="More buttons" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></button><button class="rw-ib" id="rwMute" aria-label="Sound on or off">'+(window.GPA&&GPA.muted?IC.mute:IC.snd)+'</button><button class="rw-ib drive-only" id="rwCam" aria-label="Change camera view">'+IC.cam+'</button><button class="rw-ib drive-only" id="rwCtl" aria-label="'+T.ctl.open+'">'+IC.wheel+'</button><button class="rw-ib" id="rwWx" aria-label="Change the weather">'+IC.wx.auto+'</button></div>'
 +'<svg class="rw-wipe drive-only" id="rwWipe" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><g><path d="M28 62L4 30" stroke="#14161a" stroke-width="1.1"/></g><g><path d="M66 62L42 30" stroke="#14161a" stroke-width="1.1"/></g></svg>'
 +'<div class="rw-stat drive-only" id="rwStat"><div class="rw-gauge"><svg viewBox="0 0 22 40" aria-hidden="true"><path class="z" data-z="f" d="M4 9c0-5 2-7.5 7-7.5S18 4 18 9l-1 1.5H5z"/><path class="z" data-z="b" d="M5 31h12l1 1.5c0 4-2 6-7 6s-7-2-7-6z"/><path class="z" data-z="r" d="M18 12.5v15.5l-4-1V14z"/><path class="z" data-z="l" d="M4 12.5v15.5l4-1V14z"/></svg><div class="rw-fuel">'+IC.fuel+'<div class="rw-seg" id="rwSeg" role="img"><i></i><i></i><i></i><i></i><i></i></div></div></div><button id="rwFix">'+T.fix+'</button></div>'
 +'<div class="rw-lim drive-only" id="rwLim"><small>'+T.limit+'</small><b id="rwLimN"></b></div><div class="rw-hint drive-only" id="rwHint" role="status"></div><div class="rw-note" id="rwNote" role="status"></div>'
 +'<div class="rw-chip" id="rwChip"></div>'
 +'<div class="rw-sig drive-only" id="rwSig" role="status"><i data-c="r"></i><i data-c="y"></i><i data-c="g"></i><b id="rwSigT"></b></div>'
 +'<canvas id="rwDial" width="300" height="300" class="drive-only" aria-hidden="true"></canvas>'
 +'<div class="rw-pad l drive-only"><span class="rw-k" id="rwKL" aria-hidden="true">'+PIC.l+'</span><span class="rw-k" id="rwKR" aria-hidden="true">'+PIC.r+'</span></div>'
 +'<button class="rw-ib drive-only" id="rwSw"></button><div class="drive-only" id="rwTurn">'+["l","s","r"].map((k,i)=>'<button data-t="'+k+'" id="rwT'+k+'" aria-label="'+[T.left,T.ahead,T.right][i]+'">'+PIC["t"+k]+'</button>').join("")+'</div>'
 +WHEEL
 +'<div class="drive-only" id="rwModes" role="group" aria-label="'+T.ctl.spd+'">'+["street","sport","track"].map((k,i)=>'<button data-m="'+k+'">'+T.ctl.speeds[i]+'</button>').join("")+'</div>'
 +'<div class="drive-only" id="rwPads"><button class="rw-p" id="rwKV" data-p="rev">'+PIC.rev+'<span>'+T.back+'</span></button>'+(RW.on("drift")?'<button class="rw-p" id="rwKD" data-p="drift">'+T.drift+'</button>':'')+'<button class="rw-p" id="rwKG" data-p="gas">'+PIC.go+'<span>'+T.drive+'</span></button></div><div class="rw-aid drive-only" id="rwAid" aria-hidden="true"><i></i><span>'+T.aid+'</span></div>'
 +'<div class="rw-pad r walk-only"><button class="rw-k" id="rwRun" aria-label="'+T.run+'"><small>'+T.run+'</small></button><button class="rw-k big" id="rwInB" aria-label="'+T.in+'">'+IC.door+'<small>'+T.in+'</small></button></div>'
 +'<button class="rw-pill" id="rwStuck">'+T.backRoad+'</button>'
 +'<div class="rw-coach" id="rwCoach" role="dialog"><p id="rwCoachT"></p><div class="rw-seg3" id="rwCoachS" role="group">'+["a","w"].map(k=>'<button data-w="'+k+'">'+(k==="w"?IC.wheel:PIC.l+PIC.r)+'<span>'+(k==="w"?T.ctl.wheel:T.ctl.arrows)+'</span></button>').join("")+'</div><button class="rw-btn ac" id="rwCoachB" style="width:100%">'+T.gotIt+'</button><small id="rwCoachN"></small></div>'
 +'<div class="rw-scrim" id="rwScrim"></div><div class="rw-sheet" id="rwSheet" role="dialog" aria-modal="true"></div>'
 +'<div class="rw-map" id="rwMap" role="dialog" aria-label="'+T.mapTitle+'"><canvas id="rwMapC"></canvas><div id="rwPins"></div><div class="rw-places" id="rwPlaces"></div><div class="hd"><h2>'+T.mapTitle+'</h2><button class="rw-tb walk-only" id="rwBring">'+IC.car+'<span>'+T.bring+'</span></button><button class="rw-ib" id="rwMapX" aria-label="'+T.close+'">'+IC.x+'</button></div></div>'
 +'<div class="rw-fade" id="rwFade"></div><div class="rw-toast" id="rwToast"></div></div>';};

/* ---------- steering wheel, gears, steering settings (job 1224-0840) ---------- */
const WH_MAX=100*Math.PI/180,WH_DZ=5*Math.PI/180;   // full turn of the wheel each way, and the still zone in the middle
function wheelOut(S){const a=S.wh.a,q=Math.abs(a);return q<=WH_DZ?0:Math.sign(a)*(q-WH_DZ)/(WH_MAX-WH_DZ);}
/* springs back when nobody holds it; shows what the keys or a gamepad are doing */
function wheelFrame(S,dt){const w=S.wh;if(!w)return;if(S.sheet||S.mapOn||S.mode==="walk"){if(w.id!==null||w.a||S.padsHeld())S.release();}
  else if(w.id===null&&w.a){w.a*=Math.exp(-dt*9);if(Math.abs(w.a)<0.012)w.a=0;S.sync();}
  const gs=S.car.guide&&S.car.guide.on&&S.mode==="drive"?-(S.gs||0)*2.1:0,key=w.id===null&&!w.a?Math.max(-1,Math.min(1,S.keySteer||gs))*WH_MAX:0;w.k=(w.k||0)+(key-(w.k||0))*Math.min(1,dt*9);const d=Math.round((w.a+w.k)*572.958)/10;if(w.d!==d){w.d=d;const g=$$("rwWhG");if(g)g.setAttribute("transform","rotate("+d+" 100 100)");}}
/* after a bump the button that gets the car out lights up; a small sign shows while the brake help is working */
function padHud(S,pin){const G=S.car.guide,D=S.mode==="drive",wt=D&&G&&G.on&&G.wait&&S.lastInp&&S.lastInp.gas>0.05&&Math.abs(S.car.v)<9?G.wait:"";if(wt)S.wtT=S.t+0.5,S.wtV=wt;const w2=S.wtT>S.t&&D?S.wtV:"";
  {const win=D&&G&&G.on&&G.win&&!S.sheet&&!S.mapOn&&!$$("rwCoach").classList.contains("on")&&!($$("rwHey")&&$$("rwHey").classList.contains("on"))?G.win:null,tk=win?win.node+win.X.map(o=>o.turn).join("")+win.turn:"";if(S.turnK!==tk){S.turnK=tk;const e=$$("rwTurn");e.classList.toggle("on",!!win);$$("rw").classList.toggle("rw-turning",!!win);if(win)for(const b of e.children){const k=b.dataset.t;b.classList.toggle("no",!win.X.some(o=>o.turn===k));b.classList.toggle("on",win.turn===k);b.setAttribute("aria-pressed",String(win.turn===k));}}}
  const on=S.mode==="drive"&&S.car.aidNow&&S.car.aidA<0.5&&(Math.abs(S.car.v)>0.8||S.lastInp&&S.lastInp.gas>0.05);if(on)S.aidT=S.t+0.7;const a=S.aidT>S.t&&S.mode==="drive"?1:0,k=pin+","+a+w2;if(S.padK===k)return;S.padK=k;
  const h=$$("rwHint"),t=pin>0?RW_TEXT.revHint:pin<0?RW_TEXT.fwdHint:"";h.classList.toggle("on",!!t);$$("rw").classList.toggle("rw-hints",!!t);if(t)h.textContent=t;$$("rwKV").classList.toggle("want",pin>0);$$("rwKG").classList.toggle("want",pin<0);$$("rwAid").classList.toggle("on",!!a||!!w2);$$("rwAid").lastChild.textContent=w2?RW_TEXT.waits[w2]:RW_TEXT.aid;}
RWUI.ctlChanged=function(S){const w=$$("rw");if(w)w.classList.toggle("rw-arw",!S.ctl.wheel);const b=$$("rwSw"),T=RW_TEXT.ctl.swap;if(b){b.innerHTML=S.ctl.wheel?'<span class="lr">'+PIC.l+PIC.r+"</span>":IC.wheel;b.setAttribute("aria-label",S.ctl.wheel?T.a:T.w);}document.querySelectorAll("#rwCoachS button").forEach(q=>{const o=(q.dataset.w==="w")===S.ctl.wheel;q.classList.toggle("on",o);q.setAttribute("aria-pressed",String(o));});document.querySelectorAll("#rwModes button").forEach(q=>{const o=q.dataset.m===S.ctl.mode;q.classList.toggle("on",o);q.setAttribute("aria-pressed",String(o));});if(S.arw!==S.ctl.wheel){S.arw=S.ctl.wheel;if(S.release)S.release();}};
RWUI.controls=function(S){const T=RW_TEXT.ctl,c=S.ctl;S.paused=true;const M=["street","sport","track"],row=(k,lab,L,cur,sub)=>'<div><div class="rw-lab" id="rwC_'+k+'">'+lab+'</div>'+(sub?'<p class="sub">'+sub+'</p>':'')+'<div class="rw-seg3" role="group" aria-labelledby="rwC_'+k+'">'+L.map((t,i)=>'<button data-c="'+k+'" data-v="'+i+'" aria-pressed="'+(i===cur)+'"'+(i===cur?' class="on"':'')+'>'+t+'</button>').join("")+'</div></div>';
  const help=()=>'<div class="rw-help"><div class="rw-lab"><label for="rwHelp">'+T.h+'</label><output id="rwHelpN" for="rwHelp">'+c.h+'</output></div><p class="sub rw-hsub" id="rwHelpSub">'+T.hSub+'</p><div class="rw-htrk"><input type="range" id="rwHelp" min="0" max="100" step="5" value="'+c.h+'" aria-describedby="rwHelpSub" style="--v:'+c.h+'%"><i aria-hidden="true"></i><small aria-hidden="true"><b>75</b> '+T.hMark+'</small></div></div>';
  const body=()=>help()+row("speed",T.speed,T.speeds,M.indexOf(c.mode),T.speedSub[M.indexOf(c.mode)])+row("how",T.how,[T.arrows,T.wheel],c.wheel?1:0)+row("feel",T.feel,T.feels,c.feel)+'<p class="sub rw-kb">'+T.keys+'</p>';
  RWUI.openSheet(S,'<h2 style="margin-bottom:12px">'+T.title+'</h2><div class="rw-sheet-scroll">'+body()+'</div><button class="rw-btn ac" id="rwCtlX">'+T.done+'</button>',sh=>{const box=sh.querySelector(".rw-sheet-scroll");
    const wire=()=>{box.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{const v=+b.dataset.v,k=b.dataset.c;RW.setCtl(k==="speed"?{mode:M[v]}:k==="how"?{wheel:v===1}:{feel:v});box.innerHTML=body();wire();const n=box.querySelector('[data-c="'+k+'"][data-v="'+v+'"]');if(n)n.focus({preventScroll:true});});
      const r=box.querySelector("#rwHelp");r.oninput=()=>{RW.setCtl({h:+r.value});box.querySelector("#rwHelpN").textContent=c.h;r.style.setProperty("--v",c.h+"%");};};wire();
    sh.classList.add("rw-ctl");S.onSheetClose=()=>sh.classList.remove("rw-ctl");sh.querySelector("#rwCtlX").onclick=()=>RWUI.closeSheet(S);});};

/* ---------- binding ---------- */
RWUI.bind=function(S){const on=S.on,T=RW_TEXT;S.touch={steer:0,gas:false,brake:false,rev:false};const ptr={steer:new Map(),pads:new Map(),run:new Set()};
  const guard=el=>{on(el,"touchstart",ev=>{if(ev.cancelable)ev.preventDefault();},{passive:false});on(el,"contextmenu",ev=>ev.preventDefault());};
  const sync=()=>{let d=0;for(const v of ptr.steer.values())d=v;if(S.ctl.wheel)d=wheelOut(S);S.touch.steer=d;{const L=[...ptr.pads.values()].map(q=>q.p),last=L.filter(q=>q!=="brake"&&q!=="drift").pop();S.touch.brake=L.includes("brake");S.touch.drift=L.includes("drift");S.touch.gas=last==="gas";S.touch.rev=last==="rev";}   // DRIVE and REVERSE together: the newest finger counts
    S.runHeld=ptr.run.size>0;
    const tg=(id,v)=>{const e=$$(id);if(e)e.classList.toggle("on",!!v);};tg("rwKL",d<0);tg("rwKR",d>0);tg("rwKG",S.touch.gas);tg("rwKV",S.touch.rev);tg("rwKD",S.touch.drift);tg("rwRun",S.runHeld);};
  const hold=(el,set)=>{guard(el);on(el,"pointerdown",ev=>{ev.preventDefault();GPA.init();try{el.setPointerCapture(ev.pointerId);}catch(e){}set.add(ev.pointerId);set.touch=ev.pointerType==="touch";sync();});["pointerup","pointercancel","lostpointercapture"].forEach(t=>on(el,t,ev=>{if(!set.has(ev.pointerId))return;set.delete(ev.pointerId);sync();}));};
  const zl=$$("rwL");guard(zl);const stick=$$("rwStick");
  const steerDir=ev=>{const a=$$("rwKL").getBoundingClientRect(),b=$$("rwKR").getBoundingClientRect();const mid=(a.right+b.left)/2,dz=Math.max(5,(b.left-a.right)/2);const dx=ev.clientX-mid,q=Math.abs(dx);if(q<=dz)return 0;return Math.sign(dx)*Math.min(1,0.45+0.55*(q-dz)/Math.max(30,b.width*0.75));};   // near the middle = gentle, outer edge = full; slide to ease it
  /* the wheel. Rim: it turns by the angle the thumb travels round the middle, from wherever it landed (no jump). Hub: slide left or right.
     One finger owns it; a second finger on it does nothing. The finger is captured, so it may slide off the rim. */
  S.wh={id:null,a:0,touch:false};
  const mid=()=>{const r=$$("rwWh").getBoundingClientRect(),w=$$("rwWh").clientWidth||r.width;return{x:r.left+r.width/2,y:r.top+r.height/2,R:w/2};};
  const grab=ev=>{const m=mid(),d=Math.hypot(ev.clientX-m.x,ev.clientY-m.y);if(S.wh.id!==null||d>m.R*1.35||(ev.pointerType==="mouse"&&ev.button))return;S.wh.id=ev.pointerId;S.wh.touch=ev.pointerType==="touch";S.wh.hub=d<m.R*0.3;S.wh.x=ev.clientX;S.wh.y=ev.clientY;$$("rwWh").classList.add("on");sync();};
  const turn=ev=>{const w=S.wh,m=mid(),dx=ev.clientX-w.x,dy=ev.clientY-w.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6)),lo=m.R*0.45;let a=w.a;
    if(w.hub)a+=dx/(m.R*0.75)*WH_MAX;else for(let i=0;i<n;i++){const rx=w.x+dx*(i+0.5)/n-m.x,ry=w.y+dy*(i+0.5)/n-m.y;a+=(rx*dy-ry*dx)/n/Math.max(rx*rx+ry*ry,lo*lo);}
    w.a=Math.max(-WH_MAX,Math.min(WH_MAX,a));w.x=ev.clientX;w.y=ev.clientY;sync();};
  const letGo=()=>{S.wh.id=null;const e=$$("rwWh");if(e)e.classList.remove("on");};
  S.padsHeld=()=>ptr.pads.size>0;S.release=()=>{letGo();S.wh.a=0;for(const k in ptr)ptr[k].clear();sync();RW.dropSlide();};S.sync=sync;
  // belt and braces for iOS: when a finger's "up" got lost (call, app switch, system swipe) the next touch anywhere clears what no finger is holding
  const fix=ev=>{const T=[...ev.touches],has=id=>{const e=$$(id);return!!e&&T.some(t=>e.contains(t.target));};let ch=0;if(S.wh.id!==null&&S.wh.touch&&!has("rwL")){letGo();ch=1;}{const box=$$("rwPads"),n=box?T.filter(t=>box.contains(t.target)).length:0,mine=[...ptr.pads].filter(q=>q[1].touch);while(mine.length>n){ptr.pads.delete(mine.shift()[0]);ch=1;}}if(ch)sync();};
  ["touchstart","touchend","touchcancel"].forEach(t=>on(window,t,fix,{passive:true,capture:true}));
  let port=innerHeight>innerWidth;on(window,"resize",()=>{const q=innerHeight>innerWidth;if(q!==port){port=q;S.release();}});   // turning the device lets go of everything
  /* the two buttons: a finger holds the one it is on; slide on to another and it takes over; slide off the edge and the last one stays held */
  const pads=$$("rwPads"),btns=[...pads.querySelectorAll(".rw-p")];guard(pads);
  const under=(x,y,near)=>{let b=null,bd=near;for(const e of btns){const r=e.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));if(d<bd){bd=d;b=e.dataset.p;}}return b;};
  on(pads,"pointerdown",ev=>{ev.preventDefault();GPA.init();if(ev.pointerType==="mouse"&&ev.button)return;const p=under(ev.clientX,ev.clientY,14);if(!p)return;try{pads.setPointerCapture(ev.pointerId);}catch(e){}ptr.pads.delete(ev.pointerId);ptr.pads.set(ev.pointerId,{p,touch:ev.pointerType==="touch"});sync();});
  on(pads,"pointermove",ev=>{const q=ptr.pads.get(ev.pointerId);if(!q)return;const p=under(ev.clientX,ev.clientY,1);if(p&&p!==q.p){ptr.pads.delete(ev.pointerId);ptr.pads.set(ev.pointerId,{p,touch:q.touch});sync();}});
  ["pointerup","pointercancel","lostpointercapture"].forEach(t=>on(pads,t,ev=>{if(ptr.pads.delete(ev.pointerId))sync();}));
  on(zl,"pointerdown",ev=>{ev.preventDefault();GPA.init();try{zl.setPointerCapture(ev.pointerId);}catch(e){}
    if(S.mode==="walk"){S.stick={id:ev.pointerId,x0:ev.clientX,y0:ev.clientY,x:0,y:0};stick.style.left=ev.clientX+"px";stick.style.top=ev.clientY+"px";stick.style.display="block";stick.firstChild.style.transform="";return;}
    if(S.ctl.wheel){grab(ev);return;}ptr.steer.set(ev.pointerId,steerDir(ev));sync();});
  on(zl,"pointermove",ev=>{if(S.stick&&S.stick.id===ev.pointerId){let dx=ev.clientX-S.stick.x0,dy=ev.clientY-S.stick.y0;const l=Math.hypot(dx,dy),R=56;if(l>R){dx*=R/l;dy*=R/l;}S.stick.x=dx/R;S.stick.y=dy/R;stick.firstChild.style.transform="translate("+dx+"px,"+dy+"px)";return;}
    if(S.wh.id===ev.pointerId){turn(ev);return;}if(!ptr.steer.has(ev.pointerId))return;const d=steerDir(ev);if(ptr.steer.get(ev.pointerId)!==d){ptr.steer.set(ev.pointerId,d);sync();}});
  ["pointerup","pointercancel","lostpointercapture"].forEach(t=>on(zl,t,ev=>{if(S.stick&&S.stick.id===ev.pointerId){S.stick=null;stick.style.display="none";}if(S.wh.id===ev.pointerId){letGo();sync();}if(!ptr.steer.has(ev.pointerId))return;ptr.steer.delete(ev.pointerId);sync();}));
  hold($$("rwRun"),ptr.run);
  // camera orbit on foot: drag on the right side
  const dg=$$("rwDrag");guard(dg);on(dg,"pointerdown",ev=>{try{dg.setPointerCapture(ev.pointerId);}catch(e){}S.camDrag={id:ev.pointerId,x:ev.clientX};});on(dg,"pointermove",ev=>{if(!S.camDrag||S.camDrag.id!==ev.pointerId)return;S.cy-=(ev.clientX-S.camDrag.x)*0.008;S.camDrag.x=ev.clientX;});
  ["pointerup","pointercancel"].forEach(t=>on(dg,t,()=>{S.camDrag=null;}));
  // buttons react on pointerup (one thumb can hold gas while the other taps)
  const tap=(id,f)=>{const el=$$(id);if(!el)return;guard(el);
    // touch: guard() cancels touchstart, so a phone never sends "click" - act on pointerup inside the button (works while the other thumb holds Gas). Mouse and keyboard: click.
    let pid=null;on(el,"pointerdown",ev=>{if(ev.pointerType!=="mouse")pid=ev.pointerId;});on(el,"pointercancel",()=>{pid=null;});
    on(el,"pointerup",ev=>{if(pid===null||ev.pointerId!==pid)return;pid=null;const r=el.getBoundingClientRect();if(ev.clientX<r.left-12||ev.clientX>r.right+12||ev.clientY<r.top-12||ev.clientY>r.bottom+12)return;ev.preventDefault();el._tapT=performance.now();GPA.init();f(ev);});
    on(el,"click",ev=>{ev.preventDefault();if(performance.now()-(el._tapT||-1e4)<600)return;GPA.init();f(ev);});};
  tap("rwQuit",()=>RWUI.leaveSheet(S));tap("rwMapB",()=>RWUI.mapOpen(S));tap("rwCarsB",()=>RWUI.garage(S));tap("rwOutB",()=>RWUI.outIn(S));tap("rwInB",()=>RWUI.outIn(S));
  tap("rwMute",()=>{GPA.init();GPA.setMute(!GPA.muted);if(typeof P!=="undefined"&&P){P.gpMute=GPA.muted;try{save();}catch(e){}}$$("rwMute").innerHTML=GPA.muted?IC.mute:IC.snd;});
  tap("rwCam",()=>{const o=["chase","far","hood"];S.camMode=o[(o.indexOf(S.camMode)+1)%3];RWUI.toast(S,{chase:"Chase view",far:"Far view",hood:"Hood view"}[S.camMode]);});
  {const w=$$("rw"),more=o=>{clearTimeout(S.moreT);w.classList.toggle("rw-open",o);$$("rwMore").setAttribute("aria-expanded",String(o));if(o)S.moreT=setTimeout(()=>{if($$("rwMore"))more(false);},9000);};
   tap("rwMore",()=>more(!w.classList.contains("rw-open")));on(w,"pointerup",ev=>{if(w.classList.contains("rw-open")&&ev.target.closest(".rw-col,#rwModes,#rwSw")&&!ev.target.closest("#rwMore"))more(true);});}
  tap("rwCtl",()=>RWUI.controls(S));document.querySelectorAll("#rwModes button").forEach((b,i)=>{b.id="rwMd"+i;tap(b.id,()=>{const m=b.dataset.m;if(m===S.ctl.mode)return;RW.setCtl({mode:m});RWUI.toast(S,T.ctl.speedSub[i]);});});tap("rwSw",()=>{RW.setCtl({wheel:!S.ctl.wheel});});for(const k of["l","s","r"])tap("rwT"+k,()=>{S.pickV=k;S.pickT=S.t+0.25;});document.querySelectorAll("#rwCoachS button").forEach(b=>{b.onclick=()=>RW.setCtl({wheel:b.dataset.w==="w"});});tap("rwFix",()=>RW.fixCar());tap("rwWx",()=>{if(!S.life||window.RWMO&&RWMO.sheetSky(S))return;const o=["auto","sun","rain","dusk"],w=o[(o.indexOf(S.life.wx)+1)%4];RW.setWeather(w);$$("rwWx").innerHTML=IC.wx[w];RWUI.toast(S,T.weather[w]);});
  tap("rwStuck",()=>{RW.backOnRoad();RWUI.stuck(S,false);});tap("rwScrim",()=>RWUI.closeSheet(S));tap("rwMapX",()=>RWUI.mapClose(S));tap("rwBring",()=>{if(RW.bringCar()){RWUI.mapClose(S);RWUI.toast(S,RW_TEXT.yourCar+" is here");}});
  tap("rwCoachB",()=>RWUI.coachNext(S));if(S.Q)RWQV.uiBind(S,tap);if(window.RWMO)RWMO.bind(S,tap);
  RWUI.modeChanged(S);RWUI.mapPrep(S);S.chips=RWS.RW_CAR_ORDER.concat(RWS.BIKES).map(id=>{const im=new Image();im.src=pic(id);return im;});   // car pictures ready before the sheet opens
  const pr=(typeof P!=="undefined"&&P&&P.rw)||window._rwProf||{};RWUI.ctlChanged(S);
  if(!pr.seen){S.coach=0;RWUI.coachShow(S);}else if(pr.drv!==3){S.coach=0;S.coach1=1;RWUI.coachShow(S);}};
RWUI.unbind=function(S){};
RWUI.onKey=function(S,k,e){if(e.repeat&&["e","m","g","c"].includes(k))return true;
  if(k==="escape"){if(S.sheet||S.mapOn){S.mapOn?RWUI.mapClose(S):RWUI.closeSheet(S);}else RWUI.leaveSheet(S);return true;}
  if(S.sheet||S.mapOn)return false;
  if(k==="e"){RWUI.outIn(S);return true;}if(k==="m"){RWUI.mapOpen(S);return true;}if(k==="g"){RWUI.garage(S);return true;}if(k==="c"&&S.mode==="drive"){$$("rwCam").click();return true;}return false;};
RWUI.walkInput=function(S){if(S.walkHook)return S.walkHook;const k=S.keys;let fx=0,sx=0;if(k.has("arrowup")||k.has("w"))fx+=1;if(k.has("arrowdown")||k.has("s"))fx-=1;if(k.has("arrowleft")||k.has("a"))sx-=1;if(k.has("arrowright")||k.has("d"))sx+=1;
  if(S.stick){fx=-S.stick.y;sx=S.stick.x;}const cy=S.cy||0,f=[Math.sin(cy),Math.cos(cy)],r=[-Math.cos(cy),Math.sin(cy)];
  return{mx:f[0]*fx+r[0]*sx,mz:f[1]*fx+r[1]*sx,run:S.runHeld||k.has("shift")};};
RWUI.modeChanged=function(S){const w=$$("rw");if(!w)return;w.classList.toggle("rw-walk",S.mode==="walk");w.classList.toggle("rw-drive",S.mode!=="walk");$$("rwDrag").style.display=S.mode==="walk"?"block":"none";$$("rwStick").style.display="none";S.stick=null;S.touch={steer:0,gas:false,brake:false,rev:false};RW.dropSlide();};
RWUI.outIn=function(S){if(S.mode==="drive"){if(Math.abs(S.car.v)*2.237>3){RWUI.toast(S,RW_TEXT.getOutSlow);return;}RW.getOut();RWUI.coachDone(S,2);}else{if(!RW.getIn())RWUI.toast(S,"Walk back to your car");}};
RWUI.toast=function(S,msg){const t=$$("rwToast");if(!t)return;t.textContent=msg;t.classList.add("on");clearTimeout(S.toastT);S.toastT=setTimeout(()=>{const e=$$("rwToast");if(e)e.classList.remove("on");},2200);};
RWUI.districtChip=function(S,name){const c=$$("rwChip");if(!c)return;c.textContent=name;c.classList.add("on");clearTimeout(S.chipT);S.chipT=setTimeout(()=>{const e=$$("rwChip");if(e)e.classList.remove("on");},3000);};
RWUI.stuck=function(S,on){const b=$$("rwStuck");if(b)b.classList.toggle("on",!!on);};

/* a friendly note: one at a time, never blocks a button */
RWUI.note=function(S,msg,good){const t=$$("rwNote");if(!t)return;t.textContent=msg;t.classList.toggle("good",!!good);t.classList.add("on");S.notes=(S.notes||[]).concat(msg).slice(-20);clearTimeout(S.noteT);S.noteT=setTimeout(()=>{const e=$$("rwNote");if(e)e.classList.remove("on");},good?2600:4200);};
function lifeHud(S,mph){const L=S.life,c=S.car,D=c.dmg;if(!L)return;const drv=S.mode==="drive",ft=Math.max(0,Math.min(5,Math.ceil(c.fuel*5-1e-6))),lv=RWS.dmgLevel(D),k=[ft,D.ver,c.id,c.fuel<0.22].join();
  if(S.statK!==k){S.statK=k;const el=$$("rwStat");if(!el)return;el.classList.toggle("low",c.fuel<0.22);el.classList.toggle("hurt",lv>0);const sg=$$("rwSeg");for(let i=0;i<5;i++)sg.children[i].classList.toggle("on",i<ft);sg.setAttribute("aria-label","Fuel "+ft+" of 5");el.querySelectorAll(".z").forEach(z=>{const v=D[z.dataset.z];z.dataset.l=v<=0?0:v<0.3?1:v<0.75?2:3;});}
  const li=drv&&L.limit?L.limit:0,ov=li&&mph>li+RWS.limTol(c,L.cls)?1:0,lk=li*2+ov;if(S.limK!==lk){S.limK=lk;const e=$$("rwLim");e.classList.toggle("on",!!li);e.classList.toggle("over",!!ov);if(li)$$("rwLimN").textContent=li;}
  padHud(S,drv&&c.pin&&Math.abs(c.v)<1.5?c.pin.dir:0);
  const w=$$("rwWipe"),on=drv&&S.camMode==="hood"&&L.rain>0.15;if(S.wipeK!==on){S.wipeK=on;w.classList.toggle("on",on);}if(on){const a=(0.5-0.5*Math.cos(S.t*(S.rm?1.2:4.2)))*92;w.children[0].setAttribute("transform","rotate("+a.toFixed(1)+" 28 62)");w.children[1].setAttribute("transform","rotate("+a.toFixed(1)+" 66 62)");}}

/* ---------- per frame HUD ---------- */
RWUI.frame=function(S,dt){const mph=Math.abs(S.car.v)*2.237;
  if(S.mode==="drive"&&S.frame%2===0)dial(S,mph);
  if(S.frame%3===0)mini(S);wheelFrame(S,Math.max(dt,0.008));
  signalHud(S);lifeHud(S,mph);speedLines(S,mph,dt);
  {const b=$$("rwKD"),k=RWS.RW_CARS[S.car.id].bike?2:S.car.v<RWS.SL.v0&&!S.car.sl?1:0;if(b&&S.kdK!==k){S.kdK=k;b.classList.toggle("no",k===2);b.classList.toggle("dim",k===1);}}
  const ob=$$("rwOutB");if(ob){const dis=S.mode==="drive"&&mph>3;if(ob.getAttribute("aria-disabled")!==String(dis))ob.setAttribute("aria-disabled",String(dis));
    const near=S.mode==="walk"&&Math.hypot(S.walk.x-S.car.x,S.walk.z-S.car.z)<=4.5;ob.classList.toggle("hot",near);const ib=$$("rwInB");if(ib)ib.style.opacity=S.mode==="walk"?(near?1:0.45):1;}
  if(S.coach!=null&&S.coach===0&&S.lastInp&&S.lastInp.gas&&mph>8&&S.t-(S.coachAt||0)>6)RWUI.coachDone(S,0);};
function signalHud(S){const el=$$("rwSig");if(!el)return;const a=S.mode==="drive"&&!S.car.rev&&S.W.sigHeads?RWS.signalAhead(S.W,S.car.x,S.car.z,S.car.yaw,S.car.v):null;S.sigAhead=a;
  const k=a?a.state:"";if(el.dataset.s===k)return;el.dataset.s=k;el.classList.toggle("on",!!a);if(a)$$("rwSigT").textContent=RW_TEXT.sig[k];}
// streaks at the screen edges above 100 mph (off for reduced motion); half-resolution canvas, nothing drawn when slow
function speedLines(S,mph,dt){const cv=$$("rwSpd");if(!cv)return;const k=S.rm||S.mode!=="drive"||S.paused||S.car.rev?0:Math.max(0,Math.min(1,(mph-100)/150));
  if(!k){if(S.spdOn){cv.getContext("2d").clearRect(0,0,cv.width,cv.height);S.spdOn=false;}return;}
  const w=Math.ceil(cv.clientWidth/2),h=Math.ceil(cv.clientHeight/2);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  const x=cv.getContext("2d"),cx=w/2,cy=h*0.45,R=Math.hypot(cx,h-cy);x.clearRect(0,0,w,h);S.spdOn=true;
  if(!S.streaks)S.streaks=Array.from({length:56},()=>({a:Math.random()*6.283,r:Math.random(),w:0.6+Math.random()*1.1}));
  const n=Math.round(20+36*k);x.lineCap="round";
  for(let i=0;i<n;i++){const p=S.streaks[i];p.r+=dt*(0.6+1.8*k)*(0.4+p.r);if(p.r>1){p.r=Math.random()*0.15;p.a=Math.random()*6.283;}
    const r0=R*(0.36+0.66*p.r),r1=r0+R*(0.07+0.22*k)*(0.3+p.r),c=Math.cos(p.a),s=Math.sin(p.a);
    x.strokeStyle="rgba(255,255,255,"+(0.85*k*Math.min(1,p.r*3)).toFixed(3)+")";x.lineWidth=p.w*(1+p.r);x.beginPath();x.moveTo(cx+c*r0,cy+s*r0);x.lineTo(cx+c*r1,cy+s*r1);x.stroke();}}
function dial(S,mph){const cv=$$("rwDial");if(!cv)return;const x=cv.getContext("2d"),W=cv.width,c=W/2,r=W*0.42,a0=Math.PI*0.75,a1=Math.PI*2.25,mx=S.ctl.mode==="track"&&(S.car.ck==="hwy"||mph>140)?300:S.ctl.mode==="street"?100:150,tk=mx===100?20:mx===150?30:50,ang=v=>a0+(a1-a0)*Math.min(1,v/mx);
  x.clearRect(0,0,W,W);x.beginPath();x.arc(c,c,r+16,0,7);x.fillStyle="rgba(20,23,31,.72)";x.fill();
  x.lineCap="round";x.lineWidth=13;x.strokeStyle="rgba(255,255,255,.14)";x.beginPath();x.arc(c,c,r,a0,a1);x.stroke();
  x.strokeStyle="#ff8c00";x.beginPath();x.arc(c,c,r,a0,Math.max(a0+0.001,ang(mph)));x.stroke();
  x.lineWidth=3;x.strokeStyle="rgba(255,255,255,.7)";x.fillStyle="rgba(255,255,255,.75)";x.font="600 "+Math.round(W*0.062)+"px system-ui,-apple-system,Helvetica";x.textAlign="center";x.textBaseline="middle";
  for(let v=0;v<=mx;v+=tk){const a=ang(v),ci=Math.cos(a),si=Math.sin(a);x.beginPath();x.moveTo(c+ci*(r-12),c+si*(r-12));x.lineTo(c+ci*(r-22),c+si*(r-22));x.stroke();x.fillText(String(v),c+ci*(r-40),c+si*(r-40));}
  x.fillStyle="#fff";x.font="600 "+Math.round(W*0.24)+"px system-ui,-apple-system,Helvetica";x.fillText(String(Math.round(mph)),c,c+W*0.02);
  x.font="600 "+Math.round(W*0.075)+"px system-ui,-apple-system,Helvetica";x.fillStyle="#c9cdd8";x.fillText(RW_TEXT.mph,c,c+W*0.18);
  x.font="600 "+Math.round(W*0.085)+"px system-ui,-apple-system,Helvetica";if(S.car.rev){x.fillStyle="#ffd9ad";x.fillText(RW_TEXT.rev,c,c+W*0.34);}}
/* map picture: drawn once from RW_MAP into an offscreen canvas (0.4 px per metre) - used by the minimap and the big map */
RWUI.mapPrep=function(S){const M=S.M,B=M.bounds,K=0.4,w=Math.round((B[2]-B[0])*K),h=Math.round((B[3]-B[1])*K),cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");
  const X=v=>(v-B[0])*K,Z=v=>(v-B[1])*K;x.fillStyle="#3c4a37";x.fillRect(0,0,w,h);x.fillStyle="#5a5e63";x.fillRect(X(-1225),Z(-935),2450*K,(780-1-(-935))*K);x.fillRect(X(-1225),Z(961),2450*K,(1085-961)*K);
  x.fillStyle="#4f7a3c";x.fillRect(X(M.park[0]),Z(M.park[1]),(M.park[2]-M.park[0])*K,(M.park[3]-M.park[1])*K);
  x.fillStyle="#3d6f99";M.water.forEach(p=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(X(q[0]),Z(q[1])):x.moveTo(X(q[0]),Z(q[1])));x.closePath();x.fill();});
  x.fillStyle="#3e4248";M.districts.forEach(D=>D.blds.forEach(b=>x.fillRect(X(b[0]-b[2]/2),Z(b[1]-b[3]/2),b[2]*K,b[3]*K)));const St=M.stadium;x.fillStyle="#6b7078";x.beginPath();x.ellipse(X(St.x),Z(St.z),(St.rx+9)*K,(St.rz+9)*K,0,0,7);x.fill();x.fillStyle="#4f8f3a";x.beginPath();x.ellipse(X(St.x),Z(St.z),(St.rx-14)*K,(St.rz-14)*K,0,0,7);x.fill();
  x.lineCap="round";x.lineJoin="round";[["street","#d6d6d2",1],["art","#f4f1e8",1],["hwy","#ffb347",1]].forEach(([cls,col])=>{x.strokeStyle=col;M.edges.filter(e=>e.cls===cls).forEach(e=>{x.lineWidth=Math.max(1.5,M.cls[cls].hw*2*K);x.beginPath();e.pts.forEach((p,i)=>i?x.lineTo(X(p[0]),Z(p[1])):x.moveTo(X(p[0]),Z(p[1])));x.stroke();});});
  // Kora Bridge deck
  x.strokeStyle="#f4f1e8";x.lineWidth=Math.max(2,22*K);x.beginPath();x.moveTo(X(0),Z(745));x.lineTo(X(0),Z(995));x.stroke();
  S.mapImg=cv;S.mapK=K;};
function mini(S){const cv=$$("rwMini");if(!cv||!S.mapImg)return;const x=cv.getContext("2d"),W=cv.width,c=W/2,R=220,K=S.mapK,B=S.M.bounds,sc=(W/2)/(R*K);
  const px=S.mode==="walk"?S.walk.x:S.car.x,pz=S.mode==="walk"?S.walk.z:S.car.z,yaw=S.mode==="walk"?S.walk.yaw:S.car.yaw;
  x.save();x.clearRect(0,0,W,W);x.beginPath();x.arc(c,c,c-1,0,7);x.clip();x.fillStyle="#20262f";x.fillRect(0,0,W,W);
  x.translate(c,c);x.rotate(yaw+Math.PI);x.scale(sc,sc);x.drawImage(S.mapImg,-(px-B[0])*K,-(pz-B[1])*K);
  // traffic dots + car pin
  x.fillStyle="#e8edf5";for(const t of S.TR.cars){const dx=(t.x-px)*K,dz=(t.z-pz)*K;if(Math.abs(dx)>R*K||Math.abs(dz)>R*K)continue;x.fillRect(dx-1.2/sc*2,dz-1.2/sc*2,2.4/sc*2,2.4/sc*2);}
  if(S.mode==="walk"){x.fillStyle="#ff8c00";x.beginPath();x.arc((S.car.x-px)*K,(S.car.z-pz)*K,5/sc,0,7);x.fill();}
  // garage (G) and petrol (P): in range as a square; the nearest one waits at the edge when it is needed
  for(const kd of["garage","fuel"]){let b=null,bd=1e9;for(const Y of S.W.svc||[])if(Y.kind===kd){const d=Math.hypot(Y.x-px,Y.z-pz);if(d<bd){bd=d;b=Y;}}if(!b)continue;const need=kd==="fuel"?S.car.fuel<0.25:RWS.dmgLevel(S.car.dmg)>1;if(bd>R*0.86&&!need)continue;const k=bd>R*0.86?R*0.86/bd:1,a=yaw+Math.PI,ux=(b.x-px)*k*K*sc,uz=(b.z-pz)*k*K*sc,qx=ux*Math.cos(a)-uz*Math.sin(a),qy=ux*Math.sin(a)+uz*Math.cos(a);
    x.setTransform(1,0,0,1,c+qx,c+qy);x.fillStyle=kd==="fuel"?"#a5382a":"#1f5f6b";x.strokeStyle="#fff";x.lineWidth=2;x.fillRect(-12,-12,24,24);x.strokeRect(-12,-12,24,24);x.fillStyle="#fff";x.font="700 18px system-ui,-apple-system,Helvetica";x.textAlign="center";x.textBaseline="middle";x.fillText(kd==="fuel"?"P":"G",0,1);x.setTransform(1,0,0,1,0,0);}
  if(S.Q)RWQV.mini(S,x,{px,pz,yaw,K,sc,R,c});
  x.restore();x.fillStyle=S.mode==="walk"?"#ffffff":"#ff8c00";x.beginPath();x.moveTo(c,c-13);x.lineTo(c+9,c+10);x.lineTo(c,c+5);x.lineTo(c-9,c+10);x.closePath();x.fill();x.strokeStyle="#111";x.lineWidth=1.5;x.stroke();}

/* ---------- sheets ---------- */
RWUI.openSheet=function(S,html,onOpen){const sh=$$("rwSheet");sh.innerHTML='<div class="grab"></div>'+html;sh.classList.add("on");$$("rwScrim").classList.add("on");S.sheet=true;S.touch={steer:0,gas:false,brake:false,rev:false};RW.dropSlide();if(onOpen)onOpen(sh);};
RWUI.closeSheet=function(S){const sh=$$("rwSheet");if(!sh)return;sh.classList.remove("on");$$("rwScrim").classList.remove("on");S.sheet=false;S.paused=false;if(S.onSheetClose){const f=S.onSheetClose;S.onSheetClose=null;f();}};
RWUI.leaveSheet=function(S){const T=RW_TEXT,out=RW_VER.leave;S.paused=true;RWUI.openSheet(S,'<h2>'+(out?T.leaveQ:T.paused)+'</h2><div class="rw-row"><button class="rw-btn'+(out?'':' ac')+'" id="rwStay">'+(out?T.stay:T.resume)+'</button>'+(out?'<button class="rw-btn ac" id="rwLeave">'+T.leave+'</button>':'')+'</div>'+(S.mode==="drive"?'<button class="rw-link" id="rwBack">'+T.backRoad+'</button>':''),sh=>{
  sh.querySelector("#rwStay").onclick=()=>RWUI.closeSheet(S);if(out)sh.querySelector("#rwLeave").onclick=()=>{try{RW.stop();}catch(e){}renderCircuits();};const b=sh.querySelector("#rwBack");if(b)b.onclick=()=>{RW.backOnRoad();RWUI.closeSheet(S);};});};
const pic=id=>window.RWMO?RWMO.pic(id):id==="suv"?"assets/cars3d/show/suv.webp?v=1":"assets/cars3d/show/"+id+".webp";
RWUI.garage=function(S){if(window.RWMO&&RW.on("money"))return RWMO.shop(S,"ride");const T=RW_TEXT,cur=S.car.id,topOf=c=>S.ctl.mode!=="track"?"":c.top+" "+T.mph;const card=id=>{const c=RWS.RW_CARS[id];
    return'<button class="rw-card'+(id===cur?' on':'')+'" data-car="'+id+'" aria-pressed="'+(id===cur)+'"><img src="'+pic(id)+'" alt="" onerror="this.style.visibility=\'hidden\'"><span class="t"><b>'+ES(c.name)+'</b><small>'+ES(c.kind)+'</small></span><span class="sp" data-sp>'+topOf(c)+'</span></button>';};
  RWUI.openSheet(S,'<h2>'+T.carsTitle+'</h2><p class="sub">'+T.carsSub+'</p><div class="rw-sheet-scroll">'+RWS.RW_CAR_ORDER.concat(RWS.BIKES).map(card).join("")+'</div>',sh=>{
    sh.querySelectorAll("[data-car]").forEach(b=>b.onclick=()=>{const id=b.dataset.car;if(id===S.car.id){RWUI.closeSheet(S);return;}if(S.switching)return;const sp=b.querySelector("[data-sp]");sp.innerHTML='<i class="spin"></i>';S.paused=true;
      RW.switchCar(id).then(ok=>{S.paused=false;if(!ok){sp.textContent=topOf(RWS.RW_CARS[id]);RWUI.toast(S,T.loadFail);return;}RWUI.closeSheet(S);RWUI.toast(S,T.nowDriving+RWS.RW_CARS[id].name);});});});};

/* ---------- big map + fast travel ---------- */
RWUI.mapOpen=function(S){const m=$$("rwMap");m.classList.add("on");const tt=$$("rwToast");if(tt)tt.classList.remove("on");S.mapOn=true;S.paused=true;S.touch={steer:0,gas:false,brake:false,rev:false};RW.dropSlide();RWUI.coachDone(S,1);
  const far=S.mode==="walk"&&Math.hypot(S.walk.x-S.car.x,S.walk.z-S.car.z)>150;$$("rwBring").style.display=far?"flex":"none";
  const cv=$$("rwMapC"),r=cv.getBoundingClientRect(),dp=Math.min(2,devicePixelRatio||1);cv.width=Math.round(r.width*dp);cv.height=Math.round(r.height*dp);const x=cv.getContext("2d"),B=S.M.bounds,K=S.mapK;
  const top=S.Q?(r.width<600?108:92):70,pad=12,aw=r.width-pad*2,ah=r.height-top-pad-(r.width<600?222:r.width<1000?142:90),s=Math.min(aw/((B[2]-B[0])),ah/((B[3]-B[1]))),ox=pad+(aw-(B[2]-B[0])*s)/2,oy=top+(ah-(B[3]-B[1])*s)/2;
  S.mapTf={s,ox,oy};x.setTransform(dp,0,0,dp,0,0);x.fillStyle="#10131a";x.fillRect(0,0,r.width,r.height);x.drawImage(S.mapImg,ox,oy,(B[2]-B[0])*s,(B[3]-B[1])*s);
  const P2=(wx,wz)=>[ox+(wx-B[0])*s,oy+(wz-B[1])*s];
  x.fillStyle="rgba(255,255,255,.55)";x.font="600 12px system-ui,-apple-system,Helvetica";x.textAlign="center";S.M.districts.forEach(D=>{if(D.id==="ringroad"||D.id==="park"||D.id==="waterfront")return;const rr=D.rects[0],p=P2((rr[0]+rr[2])/2,(rr[1]+rr[3])/2+(D.id==="midtown"?-250:0));x.fillText(D.name,p[0],p[1]);});
  const me=S.mode==="walk"?S.walk:S.car,pm=P2(me.x,me.z);x.save();x.translate(pm[0],pm[1]);x.rotate(-(me.yaw)+Math.PI);x.fillStyle="#ff8c00";x.strokeStyle="#fff";x.lineWidth=2;x.beginPath();x.moveTo(0,-12);x.lineTo(9,10);x.lineTo(0,5);x.lineTo(-9,10);x.closePath();x.fill();x.stroke();x.restore();
  if(S.mode==="walk"){const pc=P2(S.car.x,S.car.z);x.fillStyle="#fff";x.beginPath();x.arc(pc[0],pc[1],6,0,7);x.fill();x.fillStyle="#fff";x.fillText(RW_TEXT.yourCar,pc[0],pc[1]-10);}
  const pins=$$("rwPins");pins.innerHTML=S.M.pois.filter(p=>p.kind!=="landmark").map(p=>{const q=P2(p.x,p.z);return'<button class="rw-pin'+(["bridge","stadium","ring"].includes(p.id)?" l":"")+'" data-poi="'+p.id+'" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px" aria-label="'+ES(p.name)+'"><i></i><span>'+ES(p.name)+'</span></button>';}).join("");
  if(S.W.svc)pins.insertAdjacentHTML("beforeend",S.W.svc.map(Y=>{const q=P2(Y.x,Y.z),n=RW_TEXT.services[Y.kind];return'<button class="rw-pin" data-svc="'+Y.kind+'" data-sid="'+Y.id+'" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px" aria-label="'+n+'"><i>'+(Y.kind==="fuel"?"P":Y.kind==="wash"?"W":"G")+'</i></button>';}).join(""));
  if(S.Q)RWQV.map(S,x,P2,pins,s);
  pins.querySelectorAll("[data-svc]").forEach(b=>b.onclick=()=>RWUI.pinCard(S,b.dataset.sid));
  pins.querySelectorAll("[data-poi]").forEach(b=>b.onclick=()=>RWUI.pinCard(S,b.dataset.poi));
  const pl=$$("rwPlaces");pl.innerHTML=S.M.pois.filter(p=>p.kind!=="landmark").map(p=>'<button data-place="'+p.id+'">'+ES(p.name)+'</button>').join("");pl.querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>RWUI.pinCard(S,b.dataset.place));
  for(const kd of["garage","fuel"]){let n=null,nd=1e9;for(const Y of S.W.svc||[]){const d=Math.hypot(Y.x-me.x,Y.z-me.z);if(Y.kind===kd&&d<nd){nd=d;n=Y;}}if(!n)continue;const b=document.createElement("button");b.className="sv"+(kd==="fuel"?" p":"");b.dataset.near=n.id;b.textContent=RW_TEXT.services[kd];b.onclick=()=>RWUI.pinCard(S,n.id);pl.appendChild(b);}if(window.RWMO)RWMO.mapOpen(S,P2);};
RWUI.mapClose=function(S){if(window.RWMO)RWMO.findClose(S);$$("rwMap").classList.remove("on");S.mapOn=false;RWUI.closeSheet(S);S.paused=false;};
RWUI.svcPlace=function(S,id){const Y=(S.W.svc||[]).find(q=>q.id===id);if(!Y)return null;const q=Y.lane,s=Y.side,a=-20*s,o=S.W.edges[Y.E].hw-2;return{id,name:RW_TEXT.services[Y.kind],line:RW_TEXT.svcLine[Y.kind],x:q.x+q.dx*a+q.nx*o,z:q.z+q.dz*a+q.nz*o,yaw:q.yaw+(s<0?Math.PI:0)};};
RWUI.pinCard=function(S,id){const p=S.M.pois.find(q=>q.id===id)||RWUI.svcPlace(S,id),T=RW_TEXT;if(!p)return;document.querySelectorAll(".rw-pin").forEach(b=>b.classList.toggle("sel",(b.dataset.poi||b.dataset.sid)===id));if(S.mo&&S.mo.gps)return RWMO.card(S,Object.assign({},p));
  const sh=$$("rwSheet");sh.style.zIndex=9;$$("rwScrim").classList.remove("on");
  RWUI.openSheet(S,'<h2>'+ES(p.name)+'</h2><p class="sub">'+ES(p.line)+'</p><div class="rw-row"><button class="rw-btn" id="rwPinX">'+T.close+'</button><button class="rw-btn'+(S.mode==="drive"?'':' ac')+'" id="rwGo">'+T.goThere+'</button></div>'+(S.mode==="drive"&&(S.Q||S.ctl.dh===2||S.nav)?'<button class="rw-btn ac" id="rwDr" style="width:100%;margin-top:10px">'+(S.nav&&S.nav.name===p.name?T.driveEnd:T.driveTo)+'</button>':''),el=>{const dr=el.querySelector("#rwDr");if(dr)dr.onclick=()=>{sh.style.zIndex="";const end=S.nav&&S.nav.name===p.name,go=()=>{RW.driveTo(end?null:p);RWUI.mapClose(S);if(!end)RWUI.note(S,S.Q?T.driveOn:T.driveOn2,true);};if(!end&&S.Q&&RWQV.ask(S,p,go))return;go();};$$("rwScrim").classList.remove("on");
    el.querySelector("#rwPinX").onclick=()=>{RWUI.closeSheet(S);sh.style.zIndex="";S.paused=true;};el.querySelector("#rwGo").onclick=()=>{sh.style.zIndex="";RWUI.goThere(S,p);};});};
RWUI.goThere=function(S,p){if(S.Q&&RWQV.ask(S,p))return;RW.driveTo(null);const f=$$("rwFade");f.classList.add("on");RWUI.closeSheet(S);$$("rwMap").classList.remove("on");S.mapOn=false;
  setTimeout(()=>{if(!window.RW||!RW.live)return;RW.teleport([p.x,p.z,p.yaw]);try{const c=S.car;const pr=(typeof P!=="undefined"&&P&&P.rw)||{};if(typeof P!=="undefined"&&P){P.rw=Object.assign({v:1},pr,{car:c.id,x:+c.x.toFixed(1),z:+c.z.toFixed(1),yaw:+c.yaw.toFixed(3)});save();}else window._rwProf=Object.assign({v:1},window._rwProf||{},{car:c.id,x:c.x,z:c.z,yaw:c.yaw});}catch(e){}
    S.paused=false;setTimeout(()=>{const e=$$("rwFade");if(e)e.classList.remove("on");},120);},260);};

/* ---------- coach marks (first visit only, P.rw.seen) ---------- */
RWUI.coachShow=function(S){const c=$$("rwCoach");if(S.coach==null||S.coach>2){c.classList.remove("on");return;}clearTimeout(S.coachT);const n=S.coach;S.coachT=setTimeout(()=>{if(window.RW&&RW.live&&S.coach===n)RWUI.coachNext(S);},n?7000:14000);S.coachAt=S.t;$$("rwCoachT").textContent=RW_TEXT.coach[S.coach];$$("rwCoachN").textContent=S.coach1?"":(S.coach+1)+" of 3";c.classList.toggle("pick",!n);c.classList.add("on");};
RWUI.coachNext=function(S){if(S.coach==null)return;S.coach++;if(S.coach1||S.coach>2){S.coach=null;$$("rwCoach").classList.remove("on");const pr=(typeof P!=="undefined"&&P&&P.rw)||window._rwProf||{};if(typeof P!=="undefined"&&P){P.rw=Object.assign({v:1},pr,{seen:1,drv:3});try{save();}catch(e){}}else window._rwProf=Object.assign({v:1},pr,{seen:1,drv:3});return;}RWUI.coachShow(S);};
RWUI.coachDone=function(S,i){if(S.coach===i)RWUI.coachNext(S);};

})();
