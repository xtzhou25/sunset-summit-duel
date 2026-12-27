'use strict';
const assert=require('node:assert/strict'),host=require('./host.cjs');
const {Session}=require('../src/lan.js');
const html=process.argv.slice(2).find(a=>!a.startsWith('--'))||null;
const store=new Map(),storage={getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)};
let passed=0;
function ok(note){console.log('OK',note);passed++}

function network(){
 const events=[];
 function session(side){
  const s=new Session({WS:class{},PC:class{},event:(e,p)=>events.push([e,p])});
  s.connected=true;s.side=side;s.send=()=>true;return s
 }
 let guest=session(1);
 guest.receive(['choices',2,-1,1,[3,0]]);
 assert.deepEqual(guest.skins,[3,0]);
 guest.receive(['begin',2,4,1,1]);
 assert.deepEqual(events.at(-1)[1].skins,[0,0]);
 guest=session(1);
 guest.receive(['begin',0,3,2,1,['1',99]]);
 assert.deepEqual(guest.skins,[0,0]);
 const owner=session(0);
 owner.choose(2,2);owner.receive(['choose',2,1]);
 assert.deepEqual(owner.skins,[2,0]);assert.equal(owner.playing,false);
 owner.receive(['choose',3,-1]);
 assert.deepEqual(events.at(-1)[1].skins,[2,0]);assert.equal(owner.playing,true);
 owner.receive(['choose',4,1]);assert.deepEqual(owner.choices,[2,3]);
 ok('legacy LAN, invalid skin fallback, duplicate role and late choice rejected')
}
async function controls(){
 const {S,F,key,tick,app}=await host({storage,html});
 assert.deepEqual(app.Wardrobe.names,['默认','01','02','03']);
 assert.deepEqual(S.skins,[0,0,0,0,0]);
 key('KeyC');key('KeyA');assert.equal(S.skinDraft,3);
 key('ArrowUp');assert.equal(S.skinPose,2);
 key('ArrowDown');assert.equal(S.skinPose,0);
 key('Escape');assert.equal(S.overlay,null);
 assert.equal(store.size,0);assert.equal(S.skins[1],0);
 ok('preview wraps; escape cancels without saving');
 for(let i=0;i<5;i++){
  key('Digit'+(i+1));
  for(let j=0;j<4;j++){
   key('KeyC');key('Digit'+j);assert.equal(S.skinDraft,j);
   key('Enter');assert.equal(S.phase,'menu');assert.equal(S.overlay,null);
   assert.equal(S.skins[i],j);assert.equal(S.next[0],i)
  }
  key('KeyC');key('Digit'+(1+i%3));key('Enter')
 }
 key('Tab');key('Digit2');key('KeyC');key('ArrowRight');key('Enter');
 const saved=[1,3,3,1,2];
 assert.deepEqual(S.skins,saved);
 const again=await host({storage,html});
 assert.deepEqual(again.S.skins,saved);
 key('Tab');key('Digit2');assert.equal(S.next[1],4);
 assert.deepEqual(S.skins,saved);
 ok('both sides, 20 choices, selection by fighter survives swaps and reloads');
 for(let mode=0;mode<4;mode++){
  F.mode(mode);F.pick(2);F.side(1);F.pick(4);F.start();tick(96);
  assert.equal(S.phase,'fight');assert.deepEqual(S.skins,saved);
  if(mode===3){
   key('KeyO');tick(54);assert.ok(S.game.p[1].hold);
   tick(85);assert.equal(S.game.p[1].life,82);assert.equal(S.game.p[1].hold,null)
  }
  F.retry();assert.deepEqual(S.skins,saved);F.home()
 }
 ok('solo, tour, local 2P and practice retain outfits; charm damage unchanged');
 const broken=await host({html,storage:{getItem:key=>['-1','4','true','1.5','"1"'][key.at(-1)],setItem(){throw Error('blocked')}}});
 assert.deepEqual(broken.S.skins,[0,0,0,0,0]);
 broken.key('KeyC');broken.key('KeyD');broken.key('Enter');assert.equal(broken.S.skins[1],1);
 ok('invalid storage falls back to default; blocked storage still permits a selection');
 assert.deepEqual(app.ATLAS,app.SpriteRig.atlas);
 return app
}

function poses(app){
 const {SpriteRig:rig,ATLAS:{w,h,clips}}=app;
 let count=0;
 for(let id=0;id<5;id++){
  const prior=[rig.frame(id,clips.idle[0])];
  for(let n=1;n<=3;n++){
   const first=rig.frame(id,clips.idle[0],n);
   for(const other of prior){
    // Require actual shape changes above the neck and below the shoulders.
    let top=0,bottom=0;
    for(let i=0;i<first.length;i++)if(!!first[i]!==!!other[i]){
     if(i<w*64)top++;
     if(i>w*70)bottom++
    }
    assert.ok(top>40&&bottom>18,'silhouette '+[id,n,top,bottom])
   }
   prior.push(first);
   for(let slot=0;slot<rig.actions.length;slot++){
    const frame=rig.frame(id,slot,n);
    assert.equal(frame.length,w*h);
    assert.ok(frame.some(Boolean));
    assert.equal(rig.clipped,0,'off-sheet '+[id,n,slot]);
    count++
   }
  }
 }
 ok(count+' frames in bounds; distinct hair and garment silhouettes per role')
}
async function touch(){
 const h=await host({paint:true,mobile:true,html,storage});
 const {S,click,app,key}=h;
 const used=new Set(),draw=app.Wardrobe.draw;
 app.Wardrobe.draw=(ctx,img,id,skin,...args)=>{
  used.add(id+'-'+skin);return draw(ctx,img,id,skin,...args)
 };
 click('skins1');assert.equal(S.overlay,'skins');used.clear();h.image();
 assert.deepEqual([...used].filter(k=>k.startsWith('0-')).sort(),['0-0','0-1','0-2','0-3']);
 click('skin3');click('skinCancel');assert.equal(S.skins[0],1);
 click('skins1');click('skinPose1');click('skin2');click('skinApply');
 assert.equal(S.skins[0],2);assert.equal(S.side,0);assert.equal(S.phase,'menu');
 click('start');key('Enter');used.clear();h.image();
 assert.deepEqual([...used].sort(),['0-2','1-3']);
 ok('touch preview, confirm and battle render the selected sprites on both sides');
 // A cached cell must not leak the previous pose after reuse.
 const c=h.document.createElement('canvas');c.width=160;c.height=136;
 const g=c.getContext('2d');
 function capture(i){
  g.clearRect(0,0,160,136);draw(g,null,2,3,i,0,0,160,136);
  return g.getImageData(0,0,160,136).data.slice()
 }
 const ref=capture(0);
 for(let i=1;i<app.SpriteRig.actions.length;i++)draw(g,null,2,3,i,0,0,160,136);
 assert.deepEqual(capture(0),ref);
 ok('identical pixels after cache eviction and repaint')
}
(async()=>{
 network();poses(await controls());
 if(process.argv.includes('--paint'))await touch();
 console.log(passed,'skin tests passed')
})().catch(err=>{console.error(err);process.exitCode=1});
