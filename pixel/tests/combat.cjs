'use strict';
const assert=require('node:assert/strict'),D=require('../src/fight.js'),H=require('../src/heart.js');
const A=JSON.parse(require('fs').readFileSync(require.resolve('../src/atlas.js'),'utf8').trim().slice(12,-1));
let pass=0;
function check(name,fn){try{fn();console.log('OK',name);pass++}catch(err){console.error('FAIL',name,err);process.exitCode=1}}
function run(g,duration,control=()=>[{},{}]){
 let events=[];
 for(let t=0;t<duration&&g.winner===null;t++){
  D.step(g,control(t,g));events.push(...g.events.map(e=>({...e,t,frame:g.tick})));
  for(let f of g.p){
   let [name,i]=D.pose(f,g.tick);assert.ok(Number.isInteger(A.clips[name][i]),name+' frame '+i);
   assert.ok(f.life>=0&&f.life<=100);assert.ok(f.guard>=0&&f.guard<=100)
  }
 }
 return events
}
const count=(ev,k)=>ev.filter(e=>e.type===k).length;
function pair(a,b,dist=350,flip=false,options={}){
 let g=D.make(a,b,{seed:12345,...options});g.p[0].x=flip?640+dist/2:640-dist/2;g.p[1].x=1280-g.p[0].x;return g
}
const once=t=>[{cast:t===0},{}];
for(let defender of [0,1,3,4])for(let flip of [false,true])check('heart '+defender+' side '+Number(flip),()=>{
 const g=pair(2,defender,H.range,flip),v=g.p[1],events=run(g,164,(t,g)=>{
  if(t<=H.catchAt)assert.equal(v.hold,null);
  if(t<=H.catchAt+H.landAt)assert.equal(v.life,100,'no premature damage');
  if(v.hold){assert.equal(v.y,0);assert.equal(v.act,null)}
  assert.equal(g.shots.length,0);
  return [{cast:t===0},v.hold?{jump:true,punch:true,m:1}:{}]
 });
 assert.deepEqual(events.filter(e=>['seal','charm','caught','slam','rise'].includes(e.type)).map(e=>e.type),['seal','charm','caught','slam','rise']);
 assert.equal(events.find(e=>e.type==='slam').frame,1+H.catchAt+H.landAt);
 assert.equal(count(events,'fire'),0);assert.equal(count(events,'slam'),1);
 assert.equal(v.life,100-H.damage);assert.equal(v.hold,null);assert.equal(v.immune,0);assert.equal(g.p[0].stats.hits,1)
});
check('out of reach',()=>{let g=pair(2,0,H.range+1);const events=run(g,150,once);assert.equal(g.p[1].life,100);assert.equal(count(events,'slam'),0);assert.equal(count(events,'seal'),1)});
check('step back before close',()=>{let g=pair(2,1,H.range-30);run(g,150,t=>[{cast:!t},{m:t>8?1:0}]);assert.equal(g.p[1].life,100)});
check('step into finished heart',()=>{let g=pair(2,1,H.range+62);run(g,150,t=>[{cast:!t},{m:t>=25&&t<42?-1:0}]);assert.equal(g.p[1].life,100-H.damage)});
check('jump beats heart',()=>{let g=pair(2,1);run(g,150,t=>[{cast:!t},{jump:t===21}]);assert.equal(g.p[1].life,100)});
check('no rear grab',()=>{let g=pair(2,3,D.DIST);run(g,150,t=>[{cast:!t},{jump:t===1,m:t<39?-1:0}]);assert.ok(g.p[1].x<g.p[0].x);assert.equal(g.p[1].life,100)});
check('guard cannot cancel grab',()=>{let g=pair(2,4,180);run(g,144,t=>[{cast:!t},{m:1}]);assert.equal(g.p[1].life,100-H.damage);assert.equal(g.p[1].stats.blocks,0)});
check('jab interrupts incomplete heart',()=>{let g=pair(2,0,180);let es=run(g,148,t=>[{cast:!t},{punch:t===18}]);assert.equal(g.p[1].life,100);assert.equal(count(es,'slam'),0);assert.equal(count(es,'seal'),0);assert.ok(g.p[0].life<100)});
check('encore heart',()=>{let g=pair(2,4,H.boostRange-1);g.p[0].pop=100;g.p[0].cd=180;const ev=run(g,160,once);assert.equal(count(ev,'encore'),1);assert.equal(g.p[1].life,100-H.boostDamage);assert.equal(count(ev,'slam'),1)});
check('KO on the floor',()=>{let g=pair(2,3);g.p[1].life=H.damage;let ev=run(g,160,once);assert.equal(count(ev,'slam'),1);assert.equal(g.winner,0);assert.equal(count(ev,'rise'),0)});
check('finish before timeout still counts',()=>{let g=pair(2,4);g.clock=H.catchAt+4;run(g,160,once);assert.equal(g.winner,0);assert.equal(g.clock,0)});
for(let id=0;id<5;id++)for(let gap of [2,6,11])check('J J L '+id+' / '+gap,()=>{
 let g=pair(id,(id+1)%5,D.DIST),es=run(g,100,t=>[{punch:t===0||t===gap,heavy:t===2*gap},{}]);
 assert.deepEqual(es.filter(e=>e.type==='hit').map(e=>e.name),['jab','cross','heavy']);assert.equal(g.p[0].stats.best,3)
});
check('parry jab',()=>{const g=pair(0,1,185);let events=run(g,30,t=>[{punch:!t},{m:t>2?1:0}]);assert.equal(count(events,'parry'),1);assert.equal(g.p[1].life,100)});
check('standing loses to sweep',()=>{let g=pair(0,1,182);run(g,28,t=>[{kick:t===0,low:true},{m:1}]);assert.ok(g.p[1].life<100)});
check('low guard stops sweep',()=>{let g=pair(0,1,182);let ev=run(g,28,t=>[{kick:t===0,low:true},{low:true,m:1}]);assert.equal(g.p[1].life,100);assert.equal(count(ev,'block'),1)});
check('trade',()=>{let g=pair(0,1,184);g.p[0].life=g.p[1].life=4;run(g,26,t=>[{punch:!t},{punch:!t}]);assert.equal(g.winner,-1)});
check('practice recovers',()=>{let g=pair(2,1,350,false,{practice:true});run(g,3800,once);assert.equal(g.p[1].life,100);assert.equal(g.winner,null);assert.equal(g.clock,D.LIMIT)});
console.log(pass,'combat tests passed');
