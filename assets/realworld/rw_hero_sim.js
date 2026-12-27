/* rw_hero_sim.js - characters: the rules (job 1226-1724). Who is played, how far each path is, what a character is better at, the first gift.
   Pure: no THREE, no DOM, no clock, no chance. The people, goals and words are in rw_hero_pack.js, one per version.
   Saved as P.rw.hs = {v:1,cur,gift,by:{id:{g,best,on,look}}}. Everything a path needs is in here, so a visit to an older version of the city loses nothing. */
(function(G){
"use strict";
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x),H={v:1,N:6,acts:{}};
const list=PK=>PK&&PK.HEROES||[];
H.get=(PK,id)=>list(PK).find(h=>h.id===id)||null;
/* the six goals of a character, in order */
H.goals=(PK,id)=>(PK.TASKS||[]).filter(t=>t.hero===id).sort((a,b)=>a.n-b.n);
const lookOk=l=>typeof l==="string"&&/^[a-z0-9]{2,8}$/.test(l);
H.load=function(raw,PK){const o=obj(raw)?raw:{},b=obj(o.by)?o.by:{},S={v:1,cur:H.get(PK,o.cur)?o.cur:null,gift:o.gift?1:0,by:{}};
 for(const h of list(PK)){const q=obj(b[h.id])?b[h.id]:null;if(!q)continue;const r=S.by[h.id]={g:typeof q.g==="number"&&q.g>0?Math.min(H.N,Math.floor(q.g)):0,best:{},on:q.on?1:0};if(lookOk(q.look))r.look=q.look;
  if(obj(q.best))for(const t of H.goals(PK,h.id)){const v=q.best[t.id];if(t.n<=r.g&&v>=1)r.best[t.id]=Math.min(3,Math.floor(v));}for(const t of H.goals(PK,h.id))if(t.n<=r.g&&!r.best[t.id])r.best[t.id]=1;}
 if(S.cur&&!S.by[S.cur])S.by[S.cur]={g:0,best:{},on:1};return S;}
H.dump=S=>JSON.parse(JSON.stringify(S));
/* play as somebody. The others keep how far they are. */
H.pick=function(S,PK,id){if(id===null){S.cur=null;return true;}if(!H.get(PK,id))return false;S.cur=id;(S.by[id]||(S.by[id]={g:0,best:{},on:1})).on=1;return true;};
H.prog=S=>S.cur&&S.by[S.cur]||null;
/* what the quest rules need to know: whose goals are open and up to where */
H.open=S=>S.cur?{id:S.cur,g:S.by[S.cur].g}:null;
H.goalNow=function(S,PK){const r=H.prog(S);return r&&r.g<H.N?H.goals(PK,S.cur).find(t=>t.n===r.g+1)||null:null;};
/* a goal is finished. "next" = the path moved on, "end" = that was the last one, "again" = played again, false = not his goal now */
H.done=function(S,PK,id,stars){const t=(PK.TASKS||[]).find(q=>q.id===id);if(!t||!t.hero||t.hero!==S.cur)return false;const r=S.by[S.cur];if(t.n>r.g+1)return false;r.best[id]=Math.max(r.best[id]||0,Math.max(1,Math.min(3,stars|0)));if(t.n<=r.g)return"again";r.g=t.n;return r.g>=H.N?"end":"next";};
H.perk=(S,PK,k)=>{const h=S.cur&&H.get(PK,S.cur);return h&&h.perk&&h.perk[k]!=null?h.perk[k]:null;};
/* pay with the character's own bonus. perk.pay = {types:[...],k:1.2} */
H.pay=function(S,PK,type,n){const p=H.perk(S,PK,"pay");return p&&p.types.includes(type)?Math.round(n*p.k):n;};
/* the first gift: only for a purse that has never been used. Nothing is ever taken away from anybody. */
H.canGift=(S,w,M)=>!!w&&!!M&&!S.gift&&!w.old&&!w.t&&w.c===M.start&&!w.f.length&&!(w.p||[]).length&&w.own.every(id=>M.free.includes(id));
H.gift=function(S,PK,w){const h=S.cur&&H.get(PK,S.cur);if(!h||!H.canGift(S,w,PK.money))return null;const s=h.start;w.c=Math.max(w.c,s.money|0);if(s.car&&!w.own.includes(s.car))w.own.push(s.car);for(const f of s.f||[])if(!w.f.includes(f))w.f.push(f);S.gift=1;return s;};
G.RWH=H;if(typeof module!=="undefined")module.exports=H;
})(typeof window!=="undefined"?window:globalThis);
