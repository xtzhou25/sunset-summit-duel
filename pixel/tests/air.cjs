'use strict';
const assert=require('node:assert/strict'),D=require('../src/fight.js'),Net=require('../src/netframes.js'),host=require('./host.cjs');
function corner(a,b,dir,i=0,seed=1){
 const g=D.make(i?b:a,i?a:b,{practice:true,seed}),f=g.p[i],other=g.p[1-i];
 f.x=dir>0?D.LEFT:D.RIGHT;other.x=f.x+dir*D.DIST;
 f.face=dir;other.face=-dir;return {g,f,other}
}
function action(g,who,cmd){D.step(g,who?[{},cmd]:[cmd,{}])}
let paths=0;
for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(a!==b){
 for(const dir of [-1,1])for(const i of [0,1])for(const second of [-1,1,15,28,40]){
  const {g,f,other}=corner(a,b,dir,i);
  let presses=0,lands=0,peak=0,flips=0;
  for(let t=0;t<110;t++){
   const x=f.x,bx=other.x,face=f.face;
   action(g,i,{jump:t===0||t===second||second>0&&t===42,m:dir});
   for(const e of g.events){
    if(e.type==='jump'){assert.equal(e.y>0,presses===1);presses++}
    if(e.type==='land')lands++
   }
   if(face!==f.face)flips++;
   peak=Math.max(peak,f.y);
   assert.ok(Math.abs(f.x-x)<15&&Math.abs(other.x-bx)<8,'teleported');
   assert.ok(f.y<=D.CEILING&&f.y>=0);assert.equal(f.airReady,!!f.y&&presses===1);
   assert.equal(f.face,Math.sign(other.x-f.x)||face);assert.equal(other.face,-f.face);
   if(!f.y)break
  }
  assert.equal(presses,second<0?1:2);assert.equal(lands,1);assert.equal(flips,1);
  assert.ok((f.x-other.x)*dir>=D.DIST-.001&&peak>=240);
  for(let k=0;k<5;k++)action(g,i,{m:dir});
  assert.ok(f.blocking&&f.face===-dir);
  action(g,i,{jump:true});assert.ok(f.airReady&&f.y>0);paths++
 }
}
console.log('OK',paths,'corner routes, both players and walls, turn, guard, two-jump limit and reset');
for(const dir of [-1,1]){
 const {g,f,other}=corner(0,2,dir);
 for(let k=0;k<80;k++){
  D.step(g,[{m:dir,dash:k%36===0},{m:-dir}]);
  assert.ok((other.x-f.x)*dir>=D.DIST-.001)
 }
 D.step(g,[{jump:true,m:dir},{jump:true,m:-dir}]);
 for(let k=0;k<60;k++){
  D.step(g,[{m:dir},{m:-dir}]);assert.ok((other.x-f.x)*dir>=D.DIST-.001)
 }
}
console.log('OK no pass-through on the ground, dash or equal-height jumps');
{
 const g=D.make(3,4),[f]=g.p;
 for(let t=0;t<9;t++)D.step(g,[{jump:!t,m:1},{}]);
 assert.ok(f.vx>9);
 for(let t=0;t<5;t++)D.step(g,[{m:-1},{}]);
 assert.ok(f.vx<0);D.step(g,[{m:-1,jump:true},{}]);assert.ok(f.vx< -8);
 for(let t=0;t<16;t++)D.step(g,[{},{}]);assert.equal(f.vx,0);
 while(f.y>50)D.step(g,[{},{}]);
 D.step(g,[{jump:true},{}]);for(let i=0;i<15;i++)D.step(g);
 assert.equal(f.y,0,'third tap must not queue another ground jump');
 f.stun=f.stunTime=9;g.stop=3;
 D.step(g,[{jump:true},{}]);for(let t=0;t<10;t++){D.step(g);assert.equal(f.y,0)}
 D.step(g);assert.ok(f.airReady);
 console.log('OK reversal in five ticks, braking, no ghost hop, buffered escape after stun and hit-stop')
}
{
 const {g,f}=corner(4,1,1);
 const state={game:g,phase:'fight',age:1,round:1,wins:[0,0],grey:[100,100],totals:[{},{}]};
 for(let t=0;t<100;t++){
  D.step(g,[{m:1,jump:t===0||t===19},{}]);
  const packet=Net.pack(state,t+1,g.events),remote=Net.unpack(packet,t);
  assert.equal(remote.p[0].airReady,f.airReady);
  assert.equal(remote.p[0].face,f.face);assert.ok(Math.abs(remote.p[0].y-f.y)<.01);
  if(t===19)assert.ok(remote.events.some(e=>e.type==='jump'&&e.y>0));
  assert.equal(Net.unpack(packet,t+1),undefined)
 }
 console.log('OK host samples mirror air state, height, facing and second jump on the existing wire format')
}
{
 let escaped=0,count=0;
 for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(a!==b)for(let dir of [-1,1])for(let k=0;k<16;k++){
  const {g,f,other}=corner(a,b,dir,0,k*9877963+1314+a*7+b*343);
  for(let t=0;t<100;t++){
   D.step(g,[{m:dir,jump:t===0},D.bot(g,1)]);
   if(t>0&&!f.y){if((f.x-other.x)*dir>0)escaped++;break}
  }
  count++
 }
 assert.ok(escaped/count>.65&&escaped<count,'standard opponent can contest, but cannot wall in every cast');
 console.log('OK facing standard CPU in a corner, landed across',escaped,'of',count,'one-jump attempts')
}
(async()=>{
 const html=process.argv[2]||null;
 const {F,S,point,tick,key,ev}=await host({mobile:true,html});
 F.mode(3);F.start();tick(92);
 const left=(event,dx,dy)=>point('pointer'+event,S.stickX+dx,555+dy,1);
 const right=(event,k='jump')=>{const [,x,y]=S.pads.find(b=>b[0]===k);point('pointer'+event,x,y,2)};
 const rows=S.pads.filter(b=>b[0]!=='dash').sort((a,b)=>a[1]-b[1]);
 assert.deepEqual(rows.filter(b=>b[2]<520).map(b=>b[0]),['punch','heavy','jump']);
 assert.deepEqual(rows.filter(b=>b[2]>520).map(b=>b[0]),['kick','spin','cast']);
 for(const a of rows)for(const b of rows)if(a!==b)assert.ok(Math.hypot(b[1]-a[1],b[2]-a[2])>=a[3]+b[3]+18);
 left('down',48,-50);tick(8);
 let f=S.game.p[0];assert.ok(f.airReady&&f.vx>0);
 for(const dy of [-39,-29,-31,-37,-41]){left('move',40,dy);tick()}
 assert.ok(f.airReady,'diagonal noise');
 right('down');tick(8);assert.ok(!f.airReady&&f.y>248);
 right('up');left('move',-49,0);tick(7);assert.ok(f.vx<0);left('up',0,0);tick(65);
 assert.equal(f.y,0);right('down');tick(20);assert.ok(f.airReady);
 left('down',0,-50);tick();assert.ok(!f.airReady&&f.vy>0);
 left('up',0,0);tick(90);assert.equal(f.y,0);right('up');
 left('down',0,-54);tick(9);left('move',0,0);left('move',0,-60);tick();
 assert.ok(!f.airReady&&f.y>0);left('cancel',0,0);tick(70);assert.equal(S.joy,null);
 for(let n=0;n<2;n++){right('down');right('up')}
 tick(2);assert.ok(!f.airReady&&f.y>0,'two taps between frames');
 tick(70);assert.equal(f.y,0);
 console.log('OK nonoverlapping arcade rows, simultaneous touches, holding, stick re-arm and mixed jump buttons');
 F.home();F.mode(2);F.start();tick(86);
 ev('keydown','KeyU');key('ArrowUp');tick(8);assert.ok(S.game.p.every(x=>x.airReady));
 key('Space');assert.equal(S.game.p[0].airReady,false);assert.equal(S.game.p[1].airReady,true);
 key('ArrowUp');assert.equal(S.game.p[1].airReady,false);tick(93);
 assert.ok(S.game.p.every(x=>x.y===0));ev('keyup','KeyU');key('KeyW');assert.ok(S.game.p[0].airReady);
 console.log('OK 1P and 2P independent jumps, U, Space, W and arrow keys')
})().catch(e=>{console.error(e);process.exitCode=1});
