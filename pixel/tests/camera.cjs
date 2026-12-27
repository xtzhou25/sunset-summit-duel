'use strict';
// Fixed-tick camera and stage coverage. The physics checks need only Node.
// Add --paint and optionally the packed HTML to exercise real raster layers.
const assert=require('node:assert/strict'),D=require('../src/fight.js'),C=require('../src/camera.js');
const Net=require('../src/netframes.js'),host=require('./host.cjs');
function create(i=0,j=1){
 const S={game:D.make(i,j,{practice:true}),phase:'fight',age:0,round:1,
  wins:[0,0],grey:[100,100],totals:[{},{}]};
 C.update(S);return S
}
function settle(S,x,y=915,h=0,k=0){
 const [a,b]=S.game.p;
 a.x=x;b.x=y;a.y=h;b.y=k;
 S.age+=40;C.update(S);return C.view(S)
}
const px=(v,x)=>v.x+v.zoom*x,py=(v,h)=>v.y+v.zoom*(D.FLOOR-h);
function check(S,v){
 for(const f of S.game.p){
  const h=C.height(f,S.phase,S.age,S.game.reason);
  assert.ok(px(v,f.x-201)>=4&&px(v,f.x+201)<=D.W-4,'body clipped laterally');
  assert.ok(py(v,h+351)>177,'hair behind HUD');
  assert.ok(py(v,h-15)<644,'shoes behind key guide')
 }
}
{
 const S=create(),center=settle(S,365),left=settle(S,D.LEFT,D.LEFT+D.DIST),right=settle(S,D.RIGHT-D.DIST,D.RIGHT);
 const far=settle(S,D.LEFT,D.RIGHT),high=settle(S,D.LEFT,D.RIGHT,0,D.CEILING);
 const two=settle(S,D.LEFT,D.RIGHT,D.CEILING,D.CEILING);
 check(S,two);
 assert.ok(left.zoom>center.zoom&&center.zoom>far.zoom&&far.zoom>high.zoom);
 assert.ok(two.zoom>high.zoom&&py(two,0)>D.H&&py(high,0)<630);
 assert.equal(left.zoom,right.zoom);
 assert.ok(Math.abs(px(left,D.LEFT)+px(right,D.RIGHT)-D.W)<1);
 assert.deepEqual(settle(S,D.LEFT+D.DIST,D.LEFT),left);
 S.reduced=true;const fixed=settle(S,D.LEFT,D.LEFT+D.DIST);
 for(const h of [0,240,D.CEILING]){
  S.shake=7;S.recoil=1;
  const wide=settle(S,D.LEFT,D.RIGHT,h);check(S,wide);assert.deepEqual(wide,fixed)
 }
 console.log('OK symmetric pan, close/far lens, independent and joint takeoff, static reduced motion')
}
{
 let samples=0,routes=0;
 for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(a!==b)
 for(const side of [-1,1])for(const second of [-1,1,22,40])
 for(const offset of [-1,0,5,17,31])for(const stationary of [false,true]){
  const S=create(a,b),[f,other]=S.game.p;
  let last=side===1?settle(S,D.LEFT,D.LEFT+D.DIST):settle(S,D.RIGHT,D.RIGHT-D.DIST);
  f.face=side;other.face=-side;
  let peak=0;
  for(let t=0;t<165;t++){
   const m=stationary?0:side*(t<45?1:-1);
   D.step(S.game,[{jump:t===0||t===second,m},
    {jump:offset>=0&&(t===offset||t===offset+23),m:offset<0?0:-m}]);
   S.age++;C.update(S);
   const v=C.view(S);check(S,v);samples++;
   assert.ok(Math.abs(last.zoom-v.zoom)<.041,'zoom step');
   assert.ok(Math.abs(py(v,0)-py(last,0))<18,'landing pan');
   peak=Math.max(peak,f.y);last=v
  }
  assert.ok(!f.y&&!other.y);
  if(second<0)assert.ok(peak>240&&peak<280);
  if(second===22)assert.ok(peak>450&&peak<D.CEILING);
  if(second===1)assert.ok(peak>350&&peak<420);
  routes++
 }
 console.log('OK',routes,'jump routes,',samples,'head / foot / side margins and lens speed checks')
}
{
 const S=create(3,4),guest=create(3,4),[a,b]=S.game.p;
 let deviation=0;
 for(let t=0;t<138;t++){
  D.step(S.game,[{jump:!t||t===23,m:t<59?1:-1},{jump:t===12||t===28,m:-1}]);
  S.age++;C.update(S);const v=C.view(S);
  if(t%2&&!S.game.events.length)continue;
  const data=Net.unpack(Net.pack(S,t+1,S.game.events),t);
  guest.age=data.age;guest.game.p=data.p;C.update(guest);
  const w=C.view(guest);check(guest,w);
  for(const f of [a,b]){
   deviation=Math.max(deviation,Math.abs(px(v,f.x)-px(w,f.x)),Math.abs(py(v,f.y)-py(w,f.y)))
  }
  C.update(guest);assert.deepEqual(C.view(guest),w,'duplicate snapshot moved lens')
 }
 assert.ok(deviation<5,'guest drift '+deviation);
 console.log('OK half-rate guest projection, max delta',deviation.toFixed(2),'px, duplicate packet stability')
}
{
 const S=create(1,3);
 settle(S,371,731,496,514);
 S.game.reason='K.O.';S.phase='finish';
 const start=JSON.stringify(S.game);
 for(let age=0;age<125;age++){
  S.age=age;C.update(S);check(S,C.view(S))
 }
 assert.equal(JSON.stringify(S.game),start);
 assert.ok(py(C.view(S),0)<615&&C.view(S).zoom>.91);
 console.log('OK airborne KO returns both fighters to the deck without mutating final state')
}
{
 for(const boost of [false,true]){
  const g=D.make(4,0,{practice:true}),[f,b]=g.p;
  if(boost)f.pop=100;
  let launch=0,elapsed=0;
  for(let t=0;t<88;t++){
   D.step(g,[{cast:t===0},{}]);
   if(g.events.some(e=>e.type==='fire')){
    launch=g.tick;
    assert.ok(g.shots[0].y-g.shots[0].r>D.CEILING+273,'cake starts inside a high jumper')
   }
   if(g.events.some(e=>e.type==='hit')){elapsed=g.tick-launch;break}
  }
  // The spawn tick counts as the first tick of the warning.
  assert.equal(elapsed,(boost?8:17)-1+15);assert.equal(b.life,boost?74:83)
 }
 console.log('OK normal and boosted cake clearance and unchanged grounded hit frame')
}
async function cadence(){
 const fast=await host(),slow=await host();
 for(let h of [fast,slow]){h.F.mode(2);h.F.start()}
 fast.tick(92);slow.tick(46,1000/30+.00001);
 assert.ok(!fast.S.lightScenery&&slow.S.lightScenery);
 for(let t=0;t<72;t++){
  if(t===1||t===12)for(let h of [fast,slow]){
   h.ev('keydown','KeyU');h.ev('keyup','KeyU')
  }
  fast.tick(2);slow.tick(1,1000/30+.00001);
  assert.deepEqual(C.view(slow.S),C.view(fast.S));
  assert.equal(slow.S.game.p[0].y,fast.S.game.p[0].y)
 }
 fast.tick(1,105);fast.tick(75);assert.ok(!fast.S.lightScenery);
 console.log('OK 30 vs 60 Hz, same combat and camera, isolated stall keeps full scenery')
}
async function paint(){
 const {createCanvas}=require('@napi-rs/canvas');
 const html=process.argv.slice(2).find(x=>!x.startsWith('--'))||null;
 const h=await host({paint:true,mobile:true,html}),{app,S,F,tick,image}=h;
 const A=app.StageArt,camera=app.DuelCamera;
 const base=A.paint;
 let tex;
 A.paint=(g,im,...a)=>{tex=im;base(g,im,...a)};
 const w=2048,out=createCanvas(w,D.H),g=out.getContext('2d');
 let frames=0;
 for(let n=0;n<3;n++){
  F.mode(2);S.stage=n;F.start();tick(95);image();
  const [a,b]=S.game.p;
  for(const [x1,x2] of [[D.LEFT,D.LEFT+D.DIST],[128,306],[365,915],[128,1152],[D.LEFT,D.RIGHT],[974,1152],[D.RIGHT-D.DIST,D.RIGHT]])
  for(const [h1,h2] of [[0,0],[532,0],[0,532],[517,499],[532,532],[268,242]]){
   a.x=x1;b.x=x2;a.y=h1;b.y=h2;S.age+=24;camera.update(S);
   const view=camera.view(S),sky=A.plane(view,.07),deck=A.plane(view,1);
   assert.deepEqual(deck,view);
   assert.ok(Math.abs(1-sky.zoom)<Math.abs(1-deck.zoom));
   out.width=w;g.translate(384,0);g.imageSmoothingEnabled=false;
   base(g,tex,n,view,1234,384);
   const bytes=g.getImageData(0,0,w,D.H).data;
   for(let i=3;i<bytes.length;i+=4)if(bytes[i]!==255)assert.fail('unpainted at '+[n,x1,x2,h1,h2,i>>2]);
   frames++
  }
  // Both fallback paths must cover the viewport and use the same lens.
  const before=camera.view(S);
  for(const fixed of [false,true]){
   S.reduced=fixed;const v=camera.view(S);
   out.width=w;g.translate(384,0);g.imageSmoothingEnabled=false;
   base(g,tex,n,v,1800,384,true,fixed);
   const bytes=g.getImageData(0,0,w,D.H).data;
   for(let i=3;i<bytes.length;i+=4)if(bytes[i]!==255)assert.fail('missing scenery');
   assert.deepEqual(camera.view(S),v)
  }
  S.reduced=false;assert.deepEqual(camera.view(S),before);
  F.home();image()
 }
 F.mode(3);F.start();tick(86);h.key('KeyU');tick(18);h.key('KeyW');tick(9);
 h.key('Escape');const v=camera.view(S);tick(60);
 assert.deepEqual(camera.view(S),v);image();image();
 assert.deepEqual(camera.view(S),v,'painting advanced the lens');
 h.key('Escape');h.key('KeyR');assert.ok(S.game.p.every(f=>!f.y)&&camera.view(S).zoom>=1);
 console.log('OK',frames,'opaque panoramas at 2048x720, depth order, pause and practice reset')
}
cadence().then(()=>process.argv.includes('--paint')&&paint()).catch(err=>{console.error(err);process.exitCode=1});
