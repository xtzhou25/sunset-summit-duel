'use strict';
// Pixel-level smoke coverage. Render source or the exact single-file build.
const assert=require('node:assert/strict'),host=require('./host.cjs');
(async()=>{
 const h=await host({mobile:true,paint:true,html:process.argv[2]||null});
 const {S,F,app:{Duel:D},tick,ev,image}=h;
 const tap=k=>{ev('keydown',k);ev('keyup',k)};
 const kinds=new Set;let frames=0;
 function paint(){
  const before=JSON.stringify(S.game);
  image();frames++;
  assert.equal(JSON.stringify(S.game),before,'renderer changed simulation');
  for(const d of S.fx){
   kinds.add(d.air?'air':d.type);
   assert.ok([d.x,d.y,d.age,d.life].every(Number.isFinite));
   assert.ok(d.age>=0&&d.age<d.life)
  }
 }
 function scene(i,dist,boost=false){
  F.home();F.mode(2);F.side(0);F.pick(i);F.side(1);F.pick((i+1)%5);
  S.stage=i%3;F.start();tick(87);
  const [a,b]=S.game.p;a.x=640-dist/2;b.x=640+dist/2;
  if(boost)a.pop=100;
  return [a,b]
 }
 F.mode(2);F.start();
 for(let i=0;i<85;i++){
  assert.equal(S.phase,'count');assert.equal(S.rang,i>=55);paint();tick()
 }
 assert.equal(S.phase,'fight');assert.equal(S.game.clock,D.LIMIT);
 console.log('OK fox, gong and timer across all 85 opening frames');
 for(const mild of [false,true])for(const boost of [false,true])for(let i=0;i<5;i++){
  S.reduced=mild;
  const [a,b]=scene(i,i===2?340:520,boost);tap('KeyO');
  let observed=false;
  for(let t=0;t<166;t++){
   tick();
   if(t%5===0||S.game.events.length)paint();
   if(b.status||b.hold){
    observed=true;
    assert.equal(b.hold?'charm':b.status,D.cast[i].effect)
   }
   for(const q of S.game.shots)if(!q.delay){
    const [x,y]=D.wake(q,0);
    assert.ok(Math.abs(x)<.01&&Math.abs(y)<.01,'wake detached at '+q.id)
   }
  }
  assert.ok(observed&&!b.status&&!b.statusTime&&!b.hold);
  assert.equal(a.stats.skill,1);assert.equal(a.stats.hits,1);
  assert.equal(b.life,100-[12,13,18,14,17][i]-(boost?(i===2?8:9):0));
  assert.equal(S.fx.length,0);assert.equal(S.shake,0)
 }
 console.log('OK all five normal and powered casts in full and reduced motion, including clean-up');
 S.reduced=false;
 for(let i=0;i<5;i++)for(const type of ['block','parry','crush','ko']){
  const [,b]=scene(i,178);
  if(type==='crush')b.guard=2;
  if(type==='ko')b.life=4;
  tap('KeyL');
  for(let t=0;t<118;t++){
   if(type!=='ko'&&t===(type==='parry'?13:0))ev('keydown','ArrowRight');
   tick();
   if(t===15&&type!=='ko'){
    const d=S.fx.find(e=>e.type===(type==='crush'?'hit':type));
    assert.equal(d.defender,b.id);
    if(type==='crush')assert.ok(d.crushed);
    paint();S.reduced=true;paint();S.reduced=false
   }
   if(t%3===0&&!i||i&&t>=12&&t<40&&t%4===0)paint()
  }
  ev('keyup','ArrowRight');
  if(type==='ko')assert.equal(S.phase,'finish')
 }
 scene(0,510);tap('KeyO');tap('Digit5');
 for(let i=0;i<80;i++){tick();if(i%2===0)paint()}
 scene(3,270);ev('keydown','KeyD');tap('KeyU');
 for(let i=0;i<100;i++){
  if(i===19)tap('KeyW');tick();paint()
 }
 assert.ok(S.game.p[0].x>S.game.p[1].x);ev('keyup','KeyD');
 for(const type of ['hit','jump','air','land','fire','encore','clash','seal','caught','slam','rise','block','parry'])assert.ok(kinds.has(type),type);
 console.log('OK shields, parry, guard break, jump, KO, clash and no simulation mutation in',frames,'frames')
})().catch(e=>{console.error(e);process.exitCode=1});
