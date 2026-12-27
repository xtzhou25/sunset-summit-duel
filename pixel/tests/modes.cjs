'use strict';
const host=require('./host.cjs'),assert=require('node:assert/strict');
let passed=0,seed=981;
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const yes=(tag)=>{passed++;console.log('OK',tag)};
async function main(){
 const {S,F,ev,key,tick,window,document,app}=await host({html:process.argv[2]||null});
 const tap=k=>{ev('keydown',k);ev('keyup',k)};
 const seq=()=>['KeyJ','KeyJ','KeyL'].forEach(tap);
 assert.equal(app.Duel.version,'2.0');
 assert.ok(document.getElementById('arena')['aria-label'].includes(app.Duel.version));
 assert.deepEqual(app.Duel.cast.map(c=>[c.name,c.en,c.skill]),[
  ['小因','YORU','喵波'],['小鱼','NAYU','爱心波'],['小七','KANA','心动投'],
  ['小桃','MOSAKI','桃子波'],['小哈','HANAMI','蛋糕召唤']]);
 assert.equal(S.phase,'menu');key('Digit3');key('Tab');key('Digit5');key('Tab');
 assert.deepEqual(S.next,[2,4]);key('KeyG');assert.equal(S.page,2);key('Tab');assert.ok(S.sweets);
 key('KeyT');assert.equal(S.mode,3);assert.match(document.getElementById('arena')['aria-label'],/小七 对阵 小哈/);assert.equal(S.overlay,null);key('Enter');assert.equal(S.phase,'fight');
 key('KeyO');tick(54);assert.ok(S.game.p[1].hold);
 key('Escape');let t=S.game.tick;tick(120);assert.equal(S.game.tick,t);key('KeyH');assert.equal(S.overlay,'help');
 key('Escape');assert.equal(S.overlay,'pause');key('Escape');tick(82);assert.equal(S.game.p[1].life,82);assert.equal(S.game.p[1].hold,null);
 yes('roster to practice, charm paused and resumed');
 key('KeyR');tick(2);key('KeyD',30);tick(2);seq();tick(78);
 assert.equal(S.game.p[0].stats.best,3);yes('J J L in one render interval');
 for(const delay of [1,4,7,9,11,13,15]){
  key('KeyR');key('KeyD',31);tick(3);key('KeyJ',delay);key('KeyJ',delay);key('KeyL');tick(78);
  assert.equal(S.game.p[0].stats.best,3,'combo gap '+delay)
 }
 yes('J J L at 7 tap speeds');
 key('KeyR');key('KeyT');let x=S.game.p[1].x;tick(130);assert.equal(S.game.p[1].x,x);assert.equal(S.game.p[1].blocking,true);
 key('KeyD',28);key('KeyJ');tick(22);assert.equal(S.game.p[1].life,100);assert.ok(S.game.p[1].stats.blocks);
 key('KeyB');assert.equal(S.boxes,true);key('KeyR');key('KeyO');tick(100);assert.equal(S.game.p[1].life,82);
 key('KeyR');key('KeyT');tick(600);assert.ok(S.game.p[1].stats.hits>0);yes('all three practice dummies');
 key('KeyR');seq();window.events.blur();tick(40);assert.equal(S.overlay,'pause');key('Escape');tick(3);assert.equal(S.game.p[0].act,null);
 document.hidden=true;document.events.visibilitychange();assert.equal(S.overlay,'pause');document.hidden=false;key('ArrowUp');key('Enter');assert.equal(S.phase,'menu');
 yes('blur clears pending commands and pauses');
 F.mode(2);F.pick(2);F.side(1);F.pick(4);F.start();key('Enter');
 ev('keydown','KeyD');ev('keydown','ArrowLeft');tick(34);ev('keyup','KeyD');ev('keyup','ArrowLeft');
 tap('Digit1');tap('KeyJ');tick(10);assert.ok(S.game.p.every(f=>f.life<100));
 tick(35);key('Digit5');assert.equal(S.game.p[1].act,'cast');yes('local 2P independent movement, simultaneous jabs, 2P skill');
 F.home();F.mode(2);F.start();tick(85+3600);assert.equal(S.phase,'finish');assert.equal(S.game.winner,-1);tick(126);assert.equal(S.round,2);assert.deepEqual(S.wins,[0,0]);
 yes('time-out tie gives a replay');
 // Control the instant of each draw, then let the real clock, judgement and rematch run.
 const randomRound=(roll,stage,begin)=>{
  const rng=Math.random;
  try{Math.random=()=>roll;begin()}finally{Math.random=rng}
  assert.equal(S.phase,'count');assert.equal(S.arena,stage);
  assert.equal(app.Music.info().id,S.fixed<0?stage:S.fixed)
 };
 const endRound=loser=>{
  key('Enter');assert.equal(S.phase,'fight');S.game.clock=1;
  if(loser!==null)S.game.p[loser].life=93;
  tick();assert.equal(S.phase,'finish');assert.equal(S.game.winner,loser===null?-1:1-loser);
  tick(124)
 };
 F.home();F.mode(2);F.stage(1);assert.equal(S.stage,1);
 F.mode(0);key('KeyE');key('KeyQ');assert.equal(S.stage,1);
 randomRound(.05,0,()=>F.start());key('Escape');tick(5);assert.equal(S.arena,0);key('Escape');
 endRound(1);randomRound(.51,1,()=>tick());assert.deepEqual(S.wins,[1,0]);
 endRound(0);randomRound(.92,2,()=>tick());assert.deepEqual(S.wins,[1,1]);
 endRound(null);randomRound(.85,2,()=>tick());assert.deepEqual(S.wins,[1,1]);
 endRound(1);tick();assert.equal(S.phase,'result');
 randomRound(.15,0,()=>key('Enter'));assert.deepEqual(S.wins,[0,0]);
 S.disc=1;F.pin();randomRound(.77,2,()=>F.retry());assert.equal(app.Music.info().id,1);
 F.follow();assert.equal(app.Music.info().id,2);
 F.home();F.mode(3);F.start();assert.equal(S.arena,1);F.retry();assert.equal(S.arena,1);
 F.home();F.mode(2);F.start();endRound(0);tick();assert.equal(S.arena,1);
 F.home();F.stage(-1);assert.equal(S.stage,0);
 yes('solo draws in rounds 1 to 3, draws on a tie or rematch, repeats, pin and manual-stage isolation');
 F.mode(0);F.start();tick(10000);assert.equal(S.phase,'result');assert.equal(S.wins[1],2);
 key('Enter');assert.equal(S.phase,'count');assert.deepEqual(S.wins,[0,0]);yes('solo CPU win, result and rematch');
 F.home();F.mode(1);F.pick(0);F.setting(-1);F.start();
 let tour=S.tour.slice();assert.equal(new Set([...tour,S.next[0]]).size,5);
 // Run a keyboard-only player through four stations. The CPU still has all normal actions.
 let retries=0,arenas=[];
 for(let leg=0;leg<4;leg++){
  assert.equal(S.leg,leg);assert.equal(S.next[1],tour[leg]);let arena=S.arena;
  assert.equal(arena,(S.stage+leg)%3);
  let dir='';
  for(let j=0;j<18000&&S.phase!=='result';j++){
   let [a,b]=S.game.p,d=Math.abs(a.x-b.x);
   if(S.phase==='fight'){
    const move=d>194?(a.x<b.x?'KeyD':'KeyA'):'';
    if(dir!==move){if(dir)ev('keyup',dir);if(move)ev('keydown',move);dir=move}
    if(!a.act&&!a.stun&&!a.dash&&!a.hold){
     if(d<204)seq();
     else if(!a.cd||a.pop===100)tap('KeyO');
     else if(d>355&&a.dashCD===0)tap('ShiftLeft')
    }
   }else dir='';
   tick(1)
  }
  assert.equal(S.phase,'result');
  console.log('  tour',leg+1,'vs',S.next[1],S.wins,'best',S.totals[0].best);
  if(S.wins[0]===2)arenas.push(arena);else{assert.ok(++retries<10,'too many losses');leg--}
  key('Enter');
 }
 assert.equal(arenas.length,4);assert.equal(S.leg,0);assert.equal(S.round,1);yes('four-stage tour, final score and new tour');
 const phone=await host({mobile:true});phone.F.mode(3);phone.F.pick(2);phone.F.start();phone.tick(87);
 phone.point('pointerdown',1193,574,8);phone.tick();phone.point('pointerup',1193,574,8);
 assert.equal(phone.S.game.p[0].act,'charm');phone.tick(140);assert.equal(phone.S.game.p[1].life,82);
 const [,punchX,punchY]=phone.S.pads.find(p=>p[0]==='punch');
 phone.F.retry();phone.point('pointerdown',193,555,4);phone.tick(31);phone.point('pointerdown',punchX,punchY,5);phone.tick();phone.point('pointerup',punchX,punchY,5);phone.point('pointerup',193,555,4);phone.tick(20);
 assert.ok(phone.S.game.p[1].life<100);yes('simulated landscape multitouch joystick and skill');
 console.log(passed,'mode tests passed')
}
main().catch(err=>{console.error(err);process.exitCode=1});
