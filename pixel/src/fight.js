'use strict';
// Fixed simulation. Units are logical pixels and 1/60 seconds.
// No renderer, DOM or audio dependency; contact is resolved as a simultaneous batch.
const Duel=(()=>{
 const Heart=typeof module!=='undefined'&&module.exports?require('./heart.js'):HeartMove;
 const W=1280,H=720,FLOOR=602,EXTRA=256,LEFT=128-EXTRA,RIGHT=W-LEFT,LIMIT=3600,CD=240,DIST=178;
 const GRAVITY=.96,CEILING=532;
 // Status clocks count simulation ticks from the unblocked hit, including
 // ordinary hitstun. Hit stop, pause and render cadence cannot consume them.
 const statuses={
  seal:{name:'封技',time:90},root:{name:'定身',time:48},
  charm:{name:'魅惑',time:Heart.freeAt},slow:{name:'减速',time:90},daze:{name:'眩晕',time:42}
 };
 function locked(f,key){
  return (f.status==='seal'&&key==='cast')||(f.status==='root'&&(key==='dash'||key==='jump'))
 }
 const pace=f=>f.status==='slow'?.6:1;
 const cast=[
  {name:'小因',en:'YORU',taste:'葡萄布蕾',skill:'喵波',effect:'seal',art:'疾走压制',tip:'喵波封住专属技与安可，趁机冲刺近身。',color:'#cb91ff',hi:'#f1cdff',deep:'#7746be',speed:6.6,cd:222,power:1,jump:21.4},
  {name:'小鱼',en:'NAYU',taste:'芒果布丁',skill:'爱心波',effect:'root',art:'跃起空袭',tip:'斜射爱心定身。对手仍能出招和防御。',color:'#ffde49',hi:'#fff69f',deep:'#bb6517',speed:5.9,cd:234,power:1,jump:22.1},
  {name:'小七',en:'KANA',taste:'蓝莓绵绵冰',skill:'心动投',effect:'charm',art:'魅惑投技',tip:'双手合心，魅惑前方地面上的对手。跳起可躲。',color:'#75dcff',hi:'#d5f7ff',deep:'#2775cc',speed:6.35,cd:260,power:1.1,jump:21.65},
  {name:'小桃',en:'MOSAKI',taste:'白桃苏打',skill:'桃子波',effect:'slow',art:'弹跳牵制',tip:'桃泡减慢移动和冲刺，低段要蹲防。',color:'#ff92bb',hi:'#ffd5ea',deep:'#ce4179',speed:6.25,cd:240,power:.99,jump:22.5},
  {name:'小哈',en:'HANAMI',taste:'芝士焦糖蛋糕',skill:'蛋糕召唤',effect:'daze',art:'定点落击',tip:'蛋糕砸中会眩晕，看见落点就冲刺躲开。',color:'#ffa14e',hi:'#ffe2a1',deep:'#c44d2c',speed:5.5,cd:270,power:1.04,jump:21.1}
 ];
 const moves={
  // startup, contact, recovery, damage, guard cost, stun, light push (0 uses launches), hitstop, reach, height, attack radius
  jab:  [5,4,9,5,10,14,4,3,132,124,26],
  cross:[6,5,14,7,14,18,6,4,148,137,26],
  heavy:[15,6,19,14,35,26,0,7,163,144,35],
  kick: [11,7,16,10,23,19,0,5,161,110,31],
  spin: [17,8,20,16,38,27,0,8,166,121,37],
  sweep:[9,7,17,9,19,18,12,5,151,24,25],
  dive: [5,12,12,9,21,16,8,5,143,25,27],
  cast: [18,5,21,0,0,0,0,0,0,0,0],
  charm:[Heart.catchAt,8,30,0,0,0,0,0,0,0,0]
 };
 const attackNames={jab:'刺拳',cross:'直拳',heavy:'重拳',kick:'飞踢',spin:'回旋踢',sweep:'扫腿',dive:'俯冲踢',cast:'专属技',charm:'心动投'};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const neutral=()=>({m:0,low:false});
 function fighter(i,id){
  return {i,id,x:i?915:365,y:0,vx:0,vy:0,push:0,slide:0,brake:0,face:i?-1:1,life:100,guard:100,shield:0,cd:0,pop:0,
   act:null,age:0,contact:false,boost:false,stun:0,stunTime:0,immune:0,dash:0,dashCD:0,
   blocking:false,backAge:0,crouch:false,blocked:0,broken:0,landing:0,airReady:false,buffer:null,hold:null,whiff:false,
   status:'',statusTime:0,walking:false,stride:0,combo:0,chainTime:0,flash:0,glow:0,hitMove:'',lastDmg:0,
   stats:{hits:0,blocks:0,best:0,skill:0,breaks:0,perfect:0,maxChain:0},chain:0};
 }
 function make(a,b,options={}){
  if(a===b||!cast[a]||!cast[b])throw Error('Choose two different characters');
  // Only mixed-version rooms keep the narrower legacy playfield.
  const inset=options.legacy?EXTRA:0;
  return {p:[fighter(0,a),fighter(1,b)],left:LEFT+inset,right:RIGHT-inset,legacy:!!options.legacy,shots:[],tick:0,clock:LIMIT,stop:0,winner:null,reason:'',events:[],
   seed:(options.seed??12026)>>>0,practice:!!options.practice,skill:options.level??1,history:[],brain:[{},{}]};
 }
 function random(g){g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0;return g.seed/4294967296}
 function emit(g,type,d={}){g.events.push({type,...d})}
 function age(o,keys){for(let key of keys)if(o[key]>0)o[key]--}
 function gain(f,n){f.pop=clamp(f.pop+n,0,100)}
 function clear(f){f.act=null;f.age=0;f.contact=false;f.boost=false}
 function take(f,cmd){
  let key=cmd.cast?'cast':cmd.spin?'spin':cmd.heavy?'heavy':cmd.kick?'kick':cmd.punch?'jab':cmd.jump?'jump':cmd.dash?'dash':'';
  if(!key||f.hold||locked(f,key))return;
  // Commands are presses. A spent jump cannot turn into an automatic hop on landing.
  if(f.y&&(key==='dash'||(key==='jump'&&!f.airReady)))return;
  const buffered={key,low:!!cmd.low,dir:cmd.m||0,ttl:key==='jump'||f.act==='cross'?13:10};
  if(f.act==='jab'&&f.buffer?.key==='jab'&&['heavy','cast'].includes(key)){
   f.buffer.follow={...buffered,ttl:13};return
  }
  f.buffer=buffered;
 }
 function start(g,f,name){
  if(name==='cast'&&f.id===2)name='charm';
  const follow=name==='cross'?f.buffer?.follow:null;
  f.act=name;f.age=0;f.contact=false;f.buffer=follow||null;f.whiff=false;f.blocking=false;f.crouch=false;f.dash=0;
  const special=name==='cast'||name==='charm';f.boost=special&&f.pop>=100;
  if(special){
   f.stats.skill++;f.cd=cast[f.id].cd;
   if(f.boost){f.pop=0;f.immune=23;g.stop=Math.max(9,g.stop);emit(g,'encore',{i:f.i,x:f.x})}
   if(f.id===1){f.vy=13;f.vx=f.face*2.4}
  }
  if(name==='kick'&&f.status!=='root'){f.vy=8;f.vx=f.face*6.2}
  emit(g,'start',{i:f.i,name,x:f.x,y:f.y});
 }
 function launch(g,f,dir){
  const air=f.y>0;
  if(air){
   // The second impulse keeps some of the initial ascent on a quick tap.
   // Timing it near the apex earns the full height of both arcs. Half a
   // gravity step accounts for moving before applying gravity in advance().
   const lift=.46*cast[f.id].jump**2/GRAVITY;
   const carry=.62*Math.max(0,f.vy)**2/(2*GRAVITY);
   const rise=Math.min(CEILING-f.y,Math.max(lift+carry,314-f.y));
   f.vy=Math.max(1,Math.sqrt(2*GRAVITY*rise)-GRAVITY/2);
   f.vx=dir?dir*8.45*pace(f):f.vx*.6
  }else{
   f.vy=cast[f.id].jump;f.vx=dir*7.4*pace(f);
   f.push*=.35
  }
  f.slide=0;f.airReady=!air;f.buffer=null;f.dash=f.landing=0;
  emit(g,'jump',{i:f.i,x:f.x,y:f.y,dir:dir||f.face})
 }
 function steer(f,m){
  const rate=pace(f),top=(9.8+(cast[f.id].speed-6)*.45)*rate;
  if(m)f.vx=clamp(f.vx+m*(f.vx*m<0?2.25:1.4)*rate,-top,top);
  else f.vx=Math.abs(f.vx)<=.72*rate?0:f.vx-Math.sign(f.vx)*.72*rate
 }
 function advance(g,f,b,cmd){
  if(f.hold){resolveThrow(g,f);return}
  age(f,['cd','immune','blocked','broken','landing','dashCD','shield','flash','chainTime','glow']);
  if(f.statusTime&&!--f.statusTime)f.status='';
  if(!f.chainTime){f.combo=0;f.chain=0}
  if(!f.shield)f.guard=Math.min(100,f.guard+0.52);
  if(f.stun>0)f.stun--;
  if(f.act){f.age++;let d=moves[f.act];if(f.age>=d[0]+d[1]+d[2]-(f.whiff&&f.act==='charm'?17:0))clear(f)}
  f.walking=false;f.blocking=false;f.crouch=false;
  const floor=f.y<=0;
  if(!f.act&&!f.stun&&!f.dash&&b.x!==f.x)f.face=Math.sign(b.x-f.x);
  let away=cmd.m===-f.face;
  f.backAge=away?f.backAge+1:0;
  let buf=f.buffer;
  if(buf&&(--buf.ttl<0||locked(f,buf.key)))buf=f.buffer=null;
  if(!f.stun&&buf){
   const k=buf.key;
   if(f.act==='jab'&&k==='jab'&&f.age>=8&&f.age<=16&&floor)start(g,f,'cross');
   else if(f.act==='cross'&&f.contact&&f.age>=10&&f.age<=21&&['heavy','cast'].includes(k)&&floor&&(k!=='cast'||f.cd===0||f.pop>=100))start(g,f,k);
   else if(!f.act&&f.dash<=3){
    if(k==='jump'&&(floor||f.airReady))launch(g,f,cmd.m||buf.dir);
    else if(k==='dash'&&floor&&f.dashCD===0){f.dash=9;f.dashDir=buf.dir||f.face;f.dashCD=33;f.buffer=null;emit(g,'dash',{i:f.i,x:f.x,dir:f.dashDir})}
    else if(k==='cast'&&floor){if(f.cd===0||f.pop>=100)start(g,f,'cast');else {f.buffer=null;emit(g,'wait',{i:f.i})}}
    else if(k==='kick'){start(g,f,floor?((cmd.low||buf.low)?'sweep':'kick'):'dive')}
    else if(k==='jab'||(floor&&['heavy','spin'].includes(k)))start(g,f,k);
   }
  }
  if(f.stun){f.vx*=.82;f.dash=0;f.crouch=!!f.blocked&&!!cmd.low}
  else if(f.dash){f.vx=f.dashDir*13.3*pace(f);f.dash--}
  else if(f.act){
   const [pre,hit]=moves[f.act];
   if(floor&&f.vy<=0){
    f.vx=0;
    let drift={jab:1.5,cross:3,heavy:5,kick:3.9,spin:4,sweep:2.7}[f.act]||0;
    if(f.age>=pre-4&&f.age<pre+hit-1)f.vx=f.face*drift;
   }else if(f.act==='dive'){f.vx=f.face*6.9;f.vy=Math.min(f.vy,0)}
   else if(f.act==='jab')steer(f,cmd.m);
   if(f.act==='cast'&&f.age===pre)fire(g,f,b);
   if(f.act==='charm'&&f.age>=Heart.protectedAt&&f.age<=Heart.catchAt)f.immune=1;
   if(f.act==='charm'&&f.age===Heart.closed)emit(g,'seal',{i:f.i,x:f.x+f.face*54,y:141});
   if(f.act!=='cast'&&f.act!=='charm'&&f.age===pre-2)emit(g,'swish',{i:f.i,name:f.act});
  }else if(floor&&f.vy<=0){
   f.crouch=!!cmd.low;f.blocking=away;f.vx=cmd.low||cmd.stand||f.status==='root'?0:(cmd.m||0)*cast[f.id].speed*(away?.65:1)*pace(f);
   f.walking=f.vx!==0;f.stride+=Math.abs(f.vx)*.047
  }else steer(f,cmd.m);
  // Root blocks voluntary travel only. Gravity, knockback, pushboxes,
  // attacks and holding back to guard continue to work.
  if(f.status==='root'){f.vx=0;if(!f.stun)f.push=0}
  f.x=clamp(f.x+f.vx+f.push+f.slide,g.left,g.right);f.push*=.85;
  if(f.slide){
   const speed=Math.abs(f.slide)-f.brake;
   f.slide=f.x===g.left||f.x===g.right||speed<.001?0:Math.sign(f.slide)*speed
  }
  if(f.vy||f.y){
   f.y+=f.vy;f.vy-=GRAVITY;
   if(f.y>=CEILING){f.y=CEILING;f.vy=Math.min(0,f.vy)}
   if(f.y<=0){
    f.y=f.vy=f.vx=0;f.landing=4;f.airReady=false;
    if(f.buffer?.key==='jump')f.buffer=null;
    emit(g,'land',{i:f.i,x:f.x,dir:f.face});if(f.act==='dive')clear(f)
   }
  }
 }
 function pushOut(g,a,b,order){
  // Only the body separates fighters. Taper the gap as one clears the other,
  // so crossing the centre line never snaps them 178 units apart.
  const lower=a.y<b.y?a:b,clearance=lower.crouch||lower.act==='sweep'?122:164;
  const t=clamp((Math.abs(a.y-b.y)-38)/(clearance-38),0,1);
  const gap=DIST*(1-t*t*(3-2*t));
  if(Math.abs(b.x-a.x)>=gap)return;
  const [l,r]=(Math.sign(b.x-a.x)||order)>0?[a,b]:[b,a];
  const m=clamp((l.x+r.x)/2,g.left+gap/2,g.right-gap/2);
  l.x=Math.max(g.left,m-gap/2);r.x=Math.min(g.right,m+gap/2)
 }
 function turn(f,face,cmd){
  if(f.face===face||f.act||f.hold||f.stun||f.dash)return;
  f.face=face;f.backAge=cmd?.m===-face?1:0;f.blocking=!f.y&&!!f.backAge
 }
 // A throw only becomes active after the entire heart has been traced. It cannot be blocked.
 function seal(g,a,b){
  if(a.act!=='charm'||a.age!==Heart.catchAt)return;
  const success=Heart.target(a,b);
  a.contact=success;a.whiff=!success;
  emit(g,'charm',{i:a.i,x:a.x+a.face*54,y:140,success});
  if(!success)return;
  b.status='';b.statusTime=0;
  b.hold={age:0,owner:a.i,damage:a.boost?Heart.boostDamage:Heart.damage,dir:a.face,
    origin:a.x+a.face*54,boost:a.boost};
  clear(b);b.vx=b.vy=b.push=b.slide=b.dash=b.y=b.landing=b.stun=b.blocked=b.broken=0;b.face=-a.face;
  b.shield=120;b.airReady=false;b.buffer=null;b.immune=Heart.freeAt;b.blocking=b.walking=b.crouch=false;
  b.combo=b.chain=b.chainTime=0;
 }
 function resolveThrow(g,b){
  const h=b.hold,a=g.p[h.owner];
  age(b,['cd','dashCD','shield','flash','glow','immune']);h.age++;
  if(h.age===8)emit(g,'caught',{i:a.i,x:b.x,y:246});
  if(h.age>=24&&h.age<Heart.landAt)b.x=clamp(b.x+h.dir*3.5,g.left,g.right);
  if(h.age===Heart.landAt){
   b.life=Math.max(0,b.life-h.damage);b.lastDmg=h.damage;b.hitMove='charm';b.flash=4;b.shield=110;
   gain(b,h.damage*1.36);gain(a,h.damage*1.4+3);
   a.stats.hits++;a.combo=1;a.chain=h.damage;a.chainTime=15;
   a.stats.best=Math.max(a.stats.best,1);a.stats.maxChain=Math.max(a.stats.maxChain,h.damage);
   g.stop=Math.max(g.stop,5);emit(g,'slam',{i:a.i,name:'charm',x:b.x,y:28,dir:h.dir,dmg:h.damage})
  }
  if(h.age>=Heart.freeAt){b.hold=null;b.immune=7;b.backAge=0;emit(g,'rise',{i:b.i,x:b.x,y:0})}
 }
 const shotSpeed=[10,9,0,8,0],shotMargin=218;
 // The slowest bouncing shot must be able to reach the opposite corner.
 const shotLifetime=Math.ceil((RIGHT-LEFT+shotMargin)/Math.min(...shotSpeed.filter(Boolean)));
 // Spawn above even a boosted cake's radius at maximum jump height. Keep
 // the telegraph and the original contact time on standing targets (15f).
 const cakeTop=900,cakeSpeed=12+(cakeTop-615)/15;
 const cakeY=n=>cakeTop-cakeSpeed*n-1.1*n*(n-1)/2;
 function waveHeight(id,age){
  return id===0?132+10*Math.sin(age*.21):41+Math.abs(Math.sin((age+9)*.125))*77
 }
 // Reconstruct the wake from the same curve as the projectile. No per-frame
 // history is required on a guest which only sees every other simulation tick.
 function wake(q,back){
  const age=q.age-back;
  if(q.id===4){
   const n=Math.max(0,age-(q.super?8:17));
   return [0,q.y-cakeY(n)]
  }
  const y=q.id===1?(q.y>60?q.y+2.85*back:60):waveHeight(q.id,age);
  return [-back*shotSpeed[q.id],q.y-y]
 }
 function fire(g,f,b){
  const id=f.id,dir=f.face;
  const shot={i:f.i,id,dir,age:0,super:f.boost,x:f.x+dir*112,y:f.y+121,origin:f.x,vx:dir*shotSpeed[id],
   r:[36,35,0,35,53][id]+(f.boost?12:0),dmg:[12,13,0,14,17][id]+(f.boost?9:0),high:false,low:false,delay:0};
  if(id===1){shot.y=f.y+113;shot.vy=-2.85}
  if(id===4){shot.x=b.x;shot.y=cakeTop;shot.delay=f.boost?8:17}
  g.shots.push(shot);
  emit(g,'fire',{i:f.i,id,x:shot.x,y:shot.y,dir,super:f.boost})
 }
 function hurtbox(f){
  const low=f.crouch||f.act==='sweep';
  return {x:f.x-56,w:112,y:f.y+5,h:low?192:268}
 }
 function hitbox(f){
  if(!f.act||f.act==='cast'||f.act==='charm')return null;
  const d=moves[f.act];
  if(f.age<d[0]||f.age>=d[0]+d[1])return null;
  const h=f.y+d[9]+(f.act==='spin'&&f.age>=d[0]+4?-40:0),r=d[10],end=d[8]+r*.68;
  return {x:f.face>0?f.x+34:f.x-end,w:end-34,y:h-r,h:r*2}
 }
 function meet(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
 function melee(g,f,b,batch){
  const box=hitbox(f);if(!box||f.contact||b.immune>0||!meet(box,hurtbox(b)))return;
  let m=f.act,d=moves[m];f.contact=true;
  batch.push({i:f.i,name:m,x:f.x+f.face*Math.min(d[8],Math.abs(b.x-f.x)-30),y:box.y+box.h/2,dir:f.face,dmg:Math.round(d[3]*cast[f.id].power),cost:d[4],stun:d[5],push:d[6],stop:d[7],low:m==='sweep',high:m==='dive'})
 }
 function projectiles(g,batch){
  for(let s of g.shots){
   s.age++;
   if(s.delay>0){s.delay--;continue}
   s.x+=s.vx;
   if(s.id===0)s.y=waveHeight(s.id,s.age);
   if(s.id===1)s.y=Math.max(60,s.y+s.vy);
   if(s.id===3){s.y=waveHeight(s.id,s.age);s.low=s.y<86}
   if(s.id===4)s.y=cakeY(s.age-(s.super?8:17));
   if(s.x<g.left-shotMargin||s.x>g.right+shotMargin||s.age>shotLifetime||(s.id===4&&s.y<24)){s.gone=true;emit(g,'poof',{x:s.x,y:s.y,i:s.i})}
  }
  for(let a of g.shots)for(let b of g.shots){
   if(a===b||a.i===b.i||a.gone||b.gone||a.delay||b.delay)continue;
   if(Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r){
    if(!a.super||b.super)a.gone=true;if(!b.super||a.super)b.gone=true;
    emit(g,'clash',{x:(a.x+b.x)/2,y:(a.y+b.y)/2,i:0});g.stop=Math.max(g.stop,4)
   }
  }
  for(let s of g.shots){
   const b=g.p[1-s.i];if(s.gone||s.delay||b.immune)continue;
   if(meet({x:s.x-s.r,y:s.y-s.r,w:s.r*2,h:s.r*2},hurtbox(b))){
    const d=s.id===4?(b.x>g.p[s.i].x?1:-1):s.dir;
    batch.push({i:s.i,name:'cast',id:s.id,x:s.x,y:s.y,dir:d,dmg:s.dmg,cost:s.super?54:28,stun:s.super?31:23,push:s.super?0:14,stop:s.super?10:6,low:s.low,high:false,super:s.super});
    s.gone=true
   }
  }
  g.shots=g.shots.filter(s=>!s.gone)
 }
 // Travel, duration in ticks, vertical launch speed. The slide ends before
 // hitstun expires, so the first movement input after recovery always wins.
 const launches={
  kick:[199,16,5.5],heavy:[290,20,8.6],spin:[346,23,10.5],
  finisher:[405,25,10.8],special:[300,21,9],encore:[360,23,11]
 };
 function slide(f,distance,ticks){
  // A linear brake sums the triangular series to exactly the requested travel.
  f.push=0;f.brake=2*Math.abs(distance)/(ticks*(ticks+1));
  f.slide=Math.sign(distance)*f.brake*ticks
 }
 function recoilShare(a,b,h){
  const gap=(b.x-a.x)*h.dir;
  if(gap<=0||a.stun||a.hold)return 0;
  return h.name==='cast'?clamp((425-gap)/205,0,1):1
 }
 function knockback(g,a,b,h){
  const combo=a.combo>=2;
  const launch=h.super?launches.encore:
   combo&&h.name==='heavy'?launches.finisher:
   combo&&h.name==='cast'?launches.special:launches[h.name];
  const room=h.dir>0?g.right-b.x:b.x-g.left,share=recoilShare(a,b,h);
  if(!launch){
   b.push=h.dir*h.push;
   if(b.y>0)b.vy=6.4;
   if(room<5&&share)a.push=-h.dir*5*share;
   return
  }
  const [distance,ticks,lift]=launch;
  b.vy=lift;
  slide(b,h.dir*distance,ticks);
  // At a wall, transfer part of the lost travel to the striker. Taper
  // for ranged hits so a projectile cannot pull a distant caster backward.
  if(room<distance&&share)slide(a,-h.dir*(distance-room)*.72*share,ticks)
 }
 function afflict(g,b,h){
  // A subsequent hit replaces hard control with its own reaction. A
  // blocked shot never enters this path. Charms use the grab timeline.
  if(b.status==='root'||b.status==='daze'){b.status='';b.statusTime=0}
  if(h.name!=='cast'||g.legacy||!b.life)return;
  b.status=cast[h.id].effect;b.statusTime=statuses[b.status].time;
  if(b.status==='daze')b.stun=b.stunTime=Math.max(b.stun,b.statusTime)
 }
 function impact(g,h){
  let a=g.p[h.i],b=g.p[1-h.i];
  let guard=(b.blocking||b.blocked>0)&&b.y===0&&b.face===-h.dir&&!b.broken&&(!h.low||b.crouch)&&(!h.high||!b.crouch);
  const perfect=guard&&b.backAge>0&&b.backAge<=5&&!b.blocked;
  b.slide=0;b.shield=63;let crushed=false;
  if(guard&&!perfect){
   b.guard=Math.max(0,b.guard-h.cost);
   if(!b.guard){guard=false;crushed=true;a.stats.breaks++}
  }
  if(guard){
   b.push=(perfect?1:4)*h.dir;
   if(perfect){b.guard=Math.min(100,b.guard+13);b.stats.perfect++;a.push=-h.dir*5*recoilShare(a,b,h)}
   b.stun=b.stunTime=perfect?2:10;b.blocked=b.stun+1;b.stats.blocks++;
   gain(b,perfect?23:9);gain(a,3);
   emit(g,perfect?'parry':'block',{...h});g.stop=Math.max(g.stop,perfect?6:3);return
  }
  const counter=!!(b.act&&b.age<moves[b.act][0]);
  const n=crushed?Math.ceil(h.dmg*.75):Math.max(3,Math.round((h.dmg+(counter?2:0))*(a.combo>=3?.72:1)));
  b.life=Math.max(0,b.life-n);b.flash=h.stop+3;b.lastDmg=n;
  b.stun=b.stunTime=crushed?50:h.stun+(counter?3:0);
  b.vx=0;b.dash=0;b.immune=0;b.buffer=null;b.hitMove=h.name;
  if(crushed){b.broken=50;b.shield=50}
  knockback(g,a,b,h);
  afflict(g,b,h);
  clear(b);b.combo=0;b.chainTime=0;b.chain=0;b.blocking=false;b.blocked=0;b.crouch=false;
  gain(b,n*1.36);gain(a,n*1.4+3);a.stats.hits++;
  a.combo++;a.chain+=n;a.chainTime=h.stun+9;a.stats.best=Math.max(a.stats.best,a.combo);
  a.stats.maxChain=Math.max(a.stats.maxChain,a.chain);
  g.stop=Math.max(g.stop,h.stop+(crushed?3:0));
  emit(g,'hit',{...h,dmg:n,combo:a.combo,counter,crushed,chain:a.chain});
 }
 function step(g,cmds=[neutral(),neutral()]){
  g.events=[];
  if(g.winner!==null)return;
  for(let f of g.p)take(f,cmds[f.i]||neutral());
  if(g.stop>0){g.stop--;return}
  g.tick++;if(!g.practice&&g.clock>0)g.clock--;
  const [a,b]=g.p,order=Math.sign(b.x-a.x)||a.face;
  for(const f of g.p)advance(g,f,g.p[1-f.i],cmds[f.i]||neutral());
  pushOut(g,a,b,order);
  const facing=Math.sign(b.x-a.x)||order;
  turn(a,facing,cmds[0]);turn(b,-facing,cmds[1]);
  let batch=[];melee(g,a,b,batch);melee(g,b,a,batch);projectiles(g,batch);
  for(let hit of batch)impact(g,hit);
  seal(g,a,b);seal(g,b,a);
  for(let f of g.p){
   if(f.flash>0)f.flash--;
   if(g.practice){if(!f.hold&&!f.stun&&f.shield<9){f.life=100;f.guard=100}f.life=Math.max(f.life,1)}
  }
  if(!g.practice&&(a.life<=0||b.life<=0||(g.clock<=0&&!g.p.some(f=>f.hold&&f.hold.age<Heart.landAt)))){
   g.reason=g.clock<=0?'TIME UP':'K.O.';g.winner=a.life===b.life?-1:(a.life>b.life?0:1);
   g.shots.length=0;emit(g,'end',{winner:g.winner})
  }
 }
 function wantCast(f,b,dist,hazard,test){
  if(locked(f,'cast')||f.pop<100&&f.cd)return false;
  // After a launch, use the first safe opening inside throw range.
  // A cake is easier to sidestep while both players are still far apart.
  if(f.id===2)return dist<(f.pop>=100?475:388)&&!b.y&&!hazard&&
    (b.stun>=8||b.blocking||dist>206&&test(.65)||test(.16));
  if(f.id===4)return dist>280&&dist<510&&test(.7)||test(.12);
  return dist>320&&test(.42)||test(.08)
 }
 function bot(g,i,level=g.skill){
  let f=g.p[i],b=g.p[1-i],ai=g.brain[i],dist=Math.abs(b.x-f.x),dir=Math.sign(b.x-f.x)||f.face;
  let roll=()=>random(g),test=x=>roll()<x;
  if(f.hold)return {};
  if(b.hold&&b.hold.age<Heart.freeAt-4)return {m:dist>210?dir:0};
  if(g.stop>0)return {...ai.order};
  if(f.stun>0){ai.next=g.tick+1;ai.pressure=0;return {m:f.blocked?-dir:0,low:f.crouch}}
  const corner=x=>x<g.left+42||x>g.right-42;
  if(f.act&&f.contact&&corner(b.x)&&dist<252)ai.pressure=g.tick+26;
  if(f.act==='jab'&&f.age===8&&test([.32,.57,.83][level]))return {punch:true};
  if(f.act==='cross'&&f.age===11&&f.contact&&test([.15,.4,.7][level]))return {heavy:true};
  if(f.y>0&&!f.act&&f.vy<2&&f.y<218&&dist<193&&test(.25))return {kick:true};
  if(g.tick<ai.next)return {...ai.order};
  let reaction=[18,11,6][level],o={m:0},cmd={};
  ai.next=g.tick+reaction+Math.floor(roll()*reaction*.66);
  let hazard=g.shots.find(s=>s.i!==i&&(s.id===4?Math.abs(s.x-f.x)<123:(f.x-s.x)*s.dir>0&&Math.abs(f.x-s.x)<300));
  if(f.act||f.dash){ai.next=g.tick+4;ai.order=o;return o}
  // Finish real combos, then vary the corner pressure. No input reading,
  // invulnerability or damage modifiers are needed to let a jump get out.
  if(g.tick<ai.pressure&&corner(b.x)&&!f.y&&!hazard){
   ai.pressure=0;
   if(test([.93,.72,.32][level])){
    ai.next=g.tick+[18,13,8][level];
    ai.order={m:dist<218?-dir:0};return {...ai.order}
   }
  }
  if(hazard&&test([.33,.65,.9][level])){
   if(hazard.id===4){o.m=dir;cmd.dash=true}
   else if(test(.48)){cmd.jump=true;o.m=dir;}
   else{o.m=-dir;o.low=hazard.id===3}
  }else if(f.status==='root'&&dist>230){
   o.m=-dir
  }else if(!f.y&&corner(f.x)&&dist<260&&test([.18,.28,.38][level])){
   o.m=dir;cmd.jump=true;ai.next=g.tick+26
  }else if(f.y){
   o.m=dist>148?dir:0;
   if(f.airReady&&f.vy<0&&b.act&&test([.05,.18,.29][level]))cmd.jump=true
  }else if(b.y>173&&dist<284){
   // Hold position or walk under. Retarget on the next reaction, not every frame.
   o.m=dist>120&&test(.42)?dir:0
  }else if(b.act==='charm'&&b.age>=15&&b.age<Heart.catchAt&&dist<Heart.reach(b)&&test([.025,.06,.10][level])){
   if(dist<209&&b.age<35)cmd.punch=true;else cmd.jump=true;
  }else if(b.act&&dist<265&&test([.2,.51,.74][level])){o.m=-dir;o.low=b.act==='sweep'}
  else if(test([.26,.12,.036][level])){o.m=test(.4)?-dir:0}
  else if(wantCast(f,b,dist,hazard,test))cmd.cast=true;
  else if(dist>244){
   o.m=dir;if(dist>390&&test(.2))cmd.dash=true;
   else if(dist<410&&test(.18))cmd.jump=true;
   else if(dist<309&&test(.43))cmd.kick=true;
  }else if(test(.13)){o.m=-dir}
  else if(dist>192){if(test(.42))cmd.kick=true;else o.m=dir}
  else{
   let u=roll();if(b.blocking&&test(.65)){if(test(.6)){cmd.kick=true;o.low=true}else cmd.heavy=true}
   else if(u<.37)cmd.punch=true;
   else if(u<.57)cmd.heavy=true;
   else if(u<.77)cmd.kick=true;
   else if(u<.91)cmd.spin=true;
   else{cmd.kick=true;o.low=true}
  }
  ai.order=o;return {...o,...cmd}
 }
 function pose(f,t){
  if(f.hold)return Heart.taken(f.hold.age);
  if(f.act==='charm')return Heart.poseAt(f.age);
  if(f.stun){if(f.blocked)return [f.crouch?'slip':'guard',f.crouch?0:1];return ['hurt',f.broken?2:Math.min(2,Math.floor(3*(1-f.stun/f.stunTime)))]}
  if(f.dash)return ['dash',f.dash>4?0:1];
  if(f.act){
   const name=f.act,a=f.age,[pre,active,recover]=moves[name],b=a-pre,fin=b-active;
   const [start,mid,end]=({jab:[1,2,1],cross:[2,2,1],heavy:[3,2,2],kick:[3,2,2],spin:[3,2,2],sweep:[2,1,2],dive:[1,2,1],cast:[3,2,1]})[name];
   return [name,a<pre?Math.floor(a*start/pre):b<active?start+Math.floor(b*mid/active):start+mid+Math.floor(fin*end/recover)]
  }
  if(f.y>0)return ['jump',f.vy>5?0:f.vy>-5?1:2];
  if(f.landing)return ['jump',3];if(f.crouch)return [f.blocking?'slip':'low',f.blocking?0:Math.floor(t/13)%2];
  if(f.blocking&&!f.walking)return ['guard',0];
  if(f.walking)return ['walk',Math.floor(f.stride)%8];
  return ['idle',Math.floor((t+f.i*14)/7)%8]
 }
 return {version:'2.0',W,H,FLOOR,EXTRA,LEFT,RIGHT,LIMIT,CD,DIST,CEILING,cast,statuses,locked,attackNames,moves,make,step,bot,hitbox,hurtbox,pose,clamp,neutral,wake};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Duel;
