'use strict';
// Compact host snapshots. Fighter IDs and stage belong to the negotiated match, never an input packet.
const NetFrames=(()=>{
 const {LEFT,RIGHT,statuses}=typeof module!=='undefined'&&module.exports?require('./fight.js'):Duel;
 const phases=['count','fight','finish','result'];
 const attrs='x y vx vy face life guard shield cd pop age stun stunTime dash dashDir stride blocked broken landing combo chainTime flash chain lastDmg'.split(' ');
 // Append flags without changing field positions or packet size.
 const toggles='boost crouch blocking walking whiff contact airReady'.split(' ');
 const statKeys='hits blocks best breaks skill perfect maxChain'.split(' ');
 const fx=['hit','block','parry','clash','poof','land','jump','dash','seal','charm','caught','slam','rise','fire','encore','wait','swish'];
 const stat=s=>statKeys.map(k=>s[k]||0),mapBack=(keys,values)=>Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
 const allowed=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e7;
 const numbers=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(allowed);
 const small=x=>Number.isInteger(x)&&x>=0&&x<5;
 const real=x=>Math.round((x||0)*100)/100;
 const actNames=[null,'jab','cross','heavy','kick','spin','sweep','dive','cast','charm'];
 function fighter(f){
  const h=f.hold;
  const row=[attrs.map(k=>real(f[k])),toggles.reduce((v,key,i)=>v+(f[key]?(1<<i):0),0),actNames.indexOf(f.act),
      h?[h.age,h.owner,h.damage,h.dir,real(h.origin),+h.boost]:null,stat(f.stats)];
  // Optional, so idle snapshots keep their old size. Only the host brakes
  // or expires a status. Guests paint the supplied speed and clock.
  if(f.slide||f.status)row.push([real(f.slide),f.status,f.statusTime]);
  return row
 }
 function apply(data){
  if(!Array.isArray(data))return;
  const [coords,flags,move,hold,stats,motion]=data;
  if(!numbers(coords,attrs.length)||!Number.isInteger(flags)||!Number.isInteger(move)||move<0||move>=actNames.length||!numbers(stats,statKeys.length))return;
  const f=mapBack(attrs,coords);
  if(![1,-1].includes(f.face)||f.x<LEFT||f.x>RIGHT||f.y<0||f.y>650||f.life<0||f.life>100||f.guard<0||f.guard>100||f.pop<0||f.pop>100||!Number.isInteger(f.age)||f.age>90||f.age<0||f.stride<0)return;
  f.slide=0;f.status='';f.statusTime=0;
  if(motion!==undefined){
   if(!Array.isArray(motion)||motion.length!==3)return;
   const [speed,key,time]=motion;
   if(!allowed(speed)||Math.abs(speed)>40||!Number.isInteger(time))return;
   if(key===''?time!==0:(!['seal','root','slow','daze'].includes(key)||time<1||time>statuses[key].time))return;
   f.slide=speed;f.status=key;f.statusTime=time
  }
  f.act=actNames[move];f.stats=mapBack(statKeys,stats);f.hold=null;
  toggles.forEach((k,i)=>f[k]=!!(flags&(1<<i)));
  if(hold!==null){
   if(!numbers(hold,6)||!Number.isInteger(hold[0])||hold[0]<0||hold[0]>=80||![0,1].includes(hold[1])||![-1,1].includes(hold[3]))return;
   f.hold={age:hold[0],owner:hold[1],damage:hold[2],dir:hold[3],origin:hold[4],boost:!!hold[5]}
  }
  return f
 }
 // The sixth effect payload slot is contextual: grab success for a heart,
 // powered cast for other events. Existing peers ignore it outside grabs.
 function pack(S,serial,events){
  const g=S.game;
  return [serial,phases.indexOf(S.phase),S.age,S.round,!!S.overlay,g.tick,g.clock,g.winner,g.reason==='TIME UP'?1:0,S.wins.slice(),S.grey.map(real),g.p.map(fighter),
    g.shots.map(q=>[q.id,q.i,real(q.x),real(q.y),q.dir,q.delay,q.age,+q.super]),S.totals.map(stat),
    events.filter(e=>fx.includes(e.type)).slice(-32).map(e=>[fx.indexOf(e.type),e.i??0,real(e.x),real(e.y),e.dmg||0,e.dir||1,!!(e.success||e.super),!!e.crushed,!!e.counter,actNames.indexOf(e.name)])]
 }
 function unpack(data,last){
  if(!Array.isArray(data)||data.length!==15)return;
  const [serial,phase,age,round,paused,tick,clock,winner,why,wins,grey,players,shots,totals,evs]=data;
  if(![serial,phase,age,round,tick,clock].every(n=>Number.isSafeInteger(n)&&n>=0)||serial<=last||!phases[phase]||![null,-1,0,1].includes(winner)||typeof paused!=='boolean')return;
  if(!numbers(wins,2)||!wins.every(x=>Number.isInteger(x)&&x>=0&&x<=2)||!numbers(grey,2)||!Array.isArray(players)||players.length!==2||!Array.isArray(shots)||shots.length>16||!Array.isArray(evs)||evs.length>32||!Array.isArray(totals)||totals.length!==2||!totals.every(s=>numbers(s,statKeys.length)))return;
  if(phase===3&&(![0,1].includes(winner)||wins[winner]!==2))return;
  let p=players.map(apply);if(!p.every(Boolean))return;
  const bullets=[],events=[];
  for(let row of shots){
   if(!numbers(row,8)||!small(row[0])||![0,1].includes(row[1])||![-1,1].includes(row[4]))return;
   const [id,i,x,y,dir,delay,age,superMove]=row;
   bullets.push({id,i,x,y,dir,delay,age,super:!!superMove})
  }
  for(let row of evs){
   if(!Array.isArray(row)||row.length!==10||!Number.isInteger(row[0])||!fx[row[0]]||![0,1].includes(row[1])||!row.slice(2,6).every(allowed)||!Number.isInteger(row[9]))return;
   const [num,i,x,y,dmg,dir,success,crushed,counter,move]=row;
   if(dir!==1&&dir!==-1)return;
   const heart=fx[num]==='charm';
   events.push({type:fx[num],i,x,y,dmg,dir,success:heart&&!!success,super:!heart&&!!success,crushed:!!crushed,counter:!!counter,name:actNames[move]})
  }
  return {serial,phase:phases[phase],age,round,paused,tick,clock,winner,reason:why?'TIME UP':'K.O.',wins,grey,p,shots:bullets,events,totals:totals.map(s=>mapBack(statKeys,s))}
 }
 return {pack,unpack}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=NetFrames;
