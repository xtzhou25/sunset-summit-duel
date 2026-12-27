'use strict';
// Real commands, including the game's normal hit stop, recovery and friction.
const assert=require('node:assert/strict'),D=require('../src/fight.js');
const Net=require('../src/netframes.js'),LAN=require('../src/lan.js'),C=require('../src/camera.js');
const span=D.RIGHT-D.LEFT;
assert.equal(span,1536);
assert.deepEqual(D.make(0,1).p.map(f=>f.x),[365,915]);

function attack(id,i,dir,room,name,guard=''){
 const g=D.make(...(i?[(id+1)%5,id]:[id,(id+1)%5])),a=g.p[i],b=g.p[1-i];
 const S={game:g,phase:'fight',age:0,round:1,wins:[0,0],grey:[100,100],totals:[{},{}]};
 b.x=dir>0?D.RIGHT-room:D.LEFT+room;a.x=b.x-dir*D.DIST;
 const hits=[],start=a.x;
 if(name==='encore')a.pop=100;
 const chain=['double','finish','special'].includes(name);
 let active=false,step=0;
 for(let t=0;t<120;t++){
  const cmd={
   punch:(name==='jab'||chain)&&t===0||chain&&t===8,
   heavy:name==='heavy'&&!t||name==='finish'&&t===16,
   kick:name==='kick'&&!t,spin:name==='spin'&&!t,
   cast:(name==='cast'||name==='encore')&&!t||name==='special'&&t===16
  };
  const other={stand:true,m:guard==='block'||guard==='parry'&&t>=13?dir:0};
  const x=a.x,y=b.x,freeze=g.stop;
  D.step(g,i?[other,cmd]:[cmd,other]);
  if(freeze)assert.deepEqual([a.x,b.x],[x,y]);
  step=Math.max(step,Math.abs(a.x-x),Math.abs(b.x-y));
  for(const e of g.events)if(['hit','block','parry'].includes(e.type))hits.push(e);
  S.age++;C.update(S);
  const v=C.view(S);
  for(const f of g.p){
   assert.ok(f.x>=g.left&&f.x<=g.right);
   const px=v.x+f.x*v.zoom;
   assert.ok(px-201*v.zoom>3&&px+201*v.zoom<D.W-3);
   if(f.slide)active=true
  }
  if((a.slide||b.slide)&&t%2===0){
   const r=Net.unpack(Net.pack(S,t+1,g.events),t);
   for(let j=0;j<2;j++){
    assert.ok(Math.abs(r.p[j].x-g.p[j].x)<=.006);
    assert.ok(Math.abs(r.p[j].slide-g.p[j].slide)<=.006)
   }
  }
 }
 assert.ok(step<34,'no teleport on a wall or reversal');
 assert.equal(b.y,0);assert.equal(b.slide,0);assert.equal(a.slide,0);
 return {gap:(b.x-a.x)*dir,recoil:(start-a.x)*dir,hits,active}
}
for(const i of [0,1])for(const dir of [-1,1])for(let id=0;id<5;id++){
 for(const [key,mid,wall] of [['kick',330,280],['heavy',440,360],['spin',490,395],['finish',560,450]]){
  let last=0;
  for(const room of [0,100,656]){
   const {gap,hits,active,recoil}=attack(id,i,dir,room,key);
   assert.equal(hits.length,key==='finish'?3:1);
   assert.ok(active&&gap>last&&gap>=wall);
   if(!room)assert.ok(recoil>=100);
   if(room===656)assert.ok(gap>=mid);
   if(key==='finish')assert.deepEqual(hits.map(h=>h.name),['jab','cross','heavy']);
   last=gap
  }
 }
}
console.log('OK five fighters, either controller and side, full and partial corner recoil, slide sync and camera');
for(const [key,n] of [['jab',1],['double',2],['cast',1],['special',3],['encore',1]]){
 const {gap,hits,active}=attack(0,0,1,650,key);
 assert.equal(hits.length,n);
 if(key==='encore'||key==='special')assert.ok(active&&gap>500);
 else assert.ok(!active&&gap<=(key==='cast'?275:215))
}
for(const guard of ['block','parry']){
 const r=attack(0,0,1,650,'heavy',guard);
 assert.ok(!r.active&&r.gap<205);assert.equal(r.hits[0].type,guard)
}
{
 const g=D.make(0,3),[a,b]=g.p;a.x=551;b.x=729;
 for(let t=0;t<60;t++)D.step(g,[{heavy:!t},{heavy:!t}]);
 assert.equal(a.stats.hits,1);assert.equal(b.stats.hits,1);
 assert.ok(Math.abs((a.x+b.x)-D.W)<.01&&b.x-a.x>750)
}
console.log('OK chain starters, simultaneous heavy hits, normal cast, special finisher, guard and parry');
for(const id of [0,1,3,4])for(const dir of [-1,1])for(const boost of [false,true]){
 const g=D.make(id,2),[a,b]=g.p;
 a.x=dir>0?g.left:g.right;b.x=dir>0?g.right:g.left;
 if(boost)a.pop=100;
 for(let t=0;t<254;t++){
  D.step(g,[{cast:!t},{}]);
  assert.ok(!a.push&&!a.slide,'no distant recoil')
 }
 assert.equal(a.stats.hits,1,'full stage projectile '+id);
 assert.equal(g.shots.length,0)
}
{
 const g=D.make(0,1),S={game:g,phase:'fight',age:5,round:1,wins:[0,0],grey:[100,100],totals:[{},{}]};
 for(let t=0;t<164;t++)D.step(g,[{m:-1},{m:1}]);
 const row=Net.pack(S,3,[]);
 assert.deepEqual(Net.unpack(row,1).p.map(f=>f.x),[D.LEFT,D.RIGHT]);
 for(const x of [D.LEFT-1,D.RIGHT+1,Infinity]){
  row[11][0][0][0]=x;assert.equal(Net.unpack(row,1),undefined)
 }
}
for(const wide of [true,false]){
 let match;
 const s=new LAN.Session({WS:{},PC:{},event(k,v){if(k==='begin')match=v}});
 s.side=0;s.names=['host','guest'];s.receive(['ready',LAN.PROTO,1,...(wide?['wide']:[])]);
 s.choose(0);s.receive(['choose',1]);assert.equal(match.wide,wide);
 const g=D.make(...match.ids,{legacy:!match.wide});
 for(let t=0;t<160;t++)D.step(g,[{m:-1},{m:1}]);
 assert.deepEqual(g.p.map(f=>f.x),wide?[D.LEFT,D.RIGHT]:[128,1152])
}
console.log('OK end-to-end projectile range, signed positions, invalid snapshots and cached peer fallback');
