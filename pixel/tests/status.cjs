'use strict';
const assert=require('node:assert/strict'),D=require('../src/fight.js'),N=require('../src/netframes.js');
const keys=['seal','root','charm','slow','daze'];
function fire(id,{boost=false,guard=false,legacy=false,parryAt=Infinity}={}){
 const g=D.make(id,(id+1)%5,{legacy}),[a,b]=g.p;
 if(boost)a.pop=100;
 for(let t=0;t<130;t++){
  const hold=guard||t>=parryAt;
  D.step(g,[{cast:!t},{m:hold?1:0,stand:true,low:id===3&&hold}]);
  const e=g.events.find(e=>['hit','parry','block'].includes(e.type));
  if(e)return {g,a,b,e,t}
 }
 assert.fail('no contact for '+id)
}
const step=(g,cmd={})=>D.step(g,[{},cmd]);
function free(g){
 const b=g.p[1];
 while(g.stop||b.stun)step(g);
 return b
}
const snap=g=>N.pack({game:g,phase:'fight',age:g.tick,round:1,wins:[0,0],grey:[100,100],totals:[{},{}]},1,g.events);
for(const id of [0,1,3,4])for(const boost of [false,true]){
 const {g,a,b,e,t}=fire(id,{boost}),key=keys[id],total=D.statuses[key].time;
 assert.equal(e.type,'hit');assert.equal(b.status,key);assert.equal(b.statusTime,total);
 assert.equal(b.life,100-[12,13,0,14,17][id]-(boost?9:0));
 if(id===4)assert.equal(b.stun,42);
 while(g.stop){step(g);assert.equal(b.statusTime,total)}
 // A fresh snapshot must also *remove* the previous effect on a guest.
 const guest={};
 for(let left=total;left>=0;left--){
  const data=N.unpack(snap(g),0);
  Object.assign(guest,data.p[1]);
  for(const f of [b,guest]){
   assert.equal(f.status,left?key:'');assert.equal(f.statusTime,left)
  }
  step(g)
 }
 assert.equal(a.stats.hits,1);
 for(const opt of [{guard:true},{parryAt:t-1}]){
  const test=fire(id,{boost,...opt});
  assert.equal(test.e.type,opt.guard?'block':'parry');
  assert.equal(test.b.status,'');assert.equal(test.b.statusTime,0);
  assert.equal(test.b.life,100);assert.equal(test.b.slide,0)
 }
 assert.equal(fire(id,{legacy:true}).b.status,'')
}
console.log('OK each projectile, enhanced casts, clean hits, guards, parries, pause on hit stop and snapshot expiry');
{
 const {g,b}=fire(0);free(g);
 b.pop=100;step(g,{cast:true});assert.equal(b.act,null);assert.equal(b.pop,100);
 assert.equal(b.stats.skill,0);step(g,{punch:true});assert.equal(b.act,'jab');
 while(b.status)step(g);
 step(g,{cast:true});assert.equal(b.pop,0);assert.ok(b.boost)
}
for(const action of ['jump','dash','kick','punch','guard']){
 const {g,b}=fire(1);free(g);
 const x=b.x;
 for(let i=0;i<14;i++){
  step(g,{[action]:!i,m:1});
  assert.equal(b.x,x);assert.equal(b.y,0);
  if(!i&&action==='guard')assert.equal(b.blocking,true);
  if(!i&&action==='punch')assert.equal(b.act,'jab');
  if(!i&&action==='kick')assert.equal(b.act,'kick')
 }
 while(b.status)step(g);
 if(action==='jump'||action==='dash'){
  assert.ok(!b.y&&!b.dash&&!b.buffer);step(g,{[action]:true,m:-1});
  assert.ok(b.x<x)
 }
}
for(const cmd of [{m:-1},{m:-1,dash:true},{m:-1,jump:true}]){
 const {g,b}=fire(3);free(g);
 const ref=fire(3);free(ref.g);ref.b.status='';ref.b.statusTime=0;
 step(g,cmd);step(ref.g,cmd);
 assert.ok(Math.abs(b.vx/ref.b.vx-.6)<.001);
 assert.equal(b.vy,ref.b.vy)
}
{
 const {g,b}=fire(4);while(g.stop)step(g);
 for(let k=0;k<41;k++){step(g,{m:-1,punch:true});assert.ok(b.stun&&!b.act)}
 step(g);assert.equal(b.stun,0);assert.equal(b.act,'jab')
}
for(const id of [1,4]){
 const {g,a,b}=fire(id);while(g.stop)step(g);
 for(let t=0;t<23;t++)step(g);
 a.x=b.x-D.DIST;assert.ok(b.status);
 for(let t=0;t<8;t++)D.step(g,[{punch:t===0},{}]);
 assert.equal(a.stats.hits,2);assert.equal(b.status,'');
 assert.equal(b.stunTime,D.moves.jab[5])
}
{
 const row=snap(fire(3).g);
 for(const data of [[0,'charm',4],[0,'root',999],[32,'slow',-1],[0,'seal',2.5],[500,'',0],null,[]]){
  row[11][1][5]=data;
  assert.equal(N.unpack(row,0),undefined)
 }
}
console.log('OK sealed encore preserves meter, roots allow guard and strikes, movement slowdown, daze recovery, hit release, wire validation');
