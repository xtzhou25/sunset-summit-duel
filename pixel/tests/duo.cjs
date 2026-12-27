'use strict';
const {setup,close,make,until,wait}=require('./lan.cjs'),host=require('./host.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=process.argv[3]||null,dir=process.argv[4]||null;
async function run(){
 await setup();
 const clients=[];
 for(let i=0;i<2;i++){
  const c=await host({paint:!!dir,html,mobile:i===1});
  c.app.LanUI.open=dispatch=>{
   const session=c.net=make('client'+i),listener=session.event;
   session.event=(kind,data)=>{listener(kind,data);dispatch(kind,data)};
   session.connect();return session
  };
  c.key('KeyN');assert.ok(c.S.lobby);clients.push(c)
 }
 const [a,b]=clients,peers=clients.map(c=>c.net),[one,two]=peers;
 const snap=(c,name)=>{if(dir)fs.writeFileSync(path.join(dir,'net-'+name+'.png'),c.image().toBuffer('image/png'))};
 await until(()=>peers.every(p=>p.online),'online');
 for(const [k,p] of peers.entries())p.account('register',{name:k?'羽橙联调':'初夏联调',question:'角色',answer:'测试数据'+k});
 await until(()=>peers.every(p=>p.auth),'authorize');
 one.host('双端集成',2);await until(()=>two.rooms.length>0,'discover');two.join(one.room);
 await until(()=>one.connected&&two.connected,'channel',12000);
 one.choose(2,2);two.choose(4,3);await until(()=>peers.every(p=>p.playing),'begin');
 const track=c=>c.app.Music.info().id;
 assert.deepEqual(clients.map(track),[2,2]);
 const tick=async(n,step=3)=>{
  for(let i=0;i<n;i+=step){const k=Math.min(step,n-i);b.tick(k);await wait(2);a.tick(k);await wait(2)}
 };
 const tap=(c,key)=>{c.ev('keydown',key);c.ev('keyup',key)};
 const seq=c=>['KeyJ','KeyJ','KeyL'].forEach(k=>tap(c,k));
 const same=()=>{
  assert.equal(a.S.phase,b.S.phase);assert.equal(a.S.round,b.S.round);
  assert.deepEqual(a.S.wins,b.S.wins);assert.deepEqual(a.S.next,[2,4]);assert.deepEqual(a.S.next,b.S.next);
  assert.deepEqual(a.S.net.skins,[2,3]);assert.deepEqual(a.S.net.skins,b.S.net.skins);
  assert.equal(a.S.skins[4],0);assert.equal(b.S.skins[2],0);
  assert.equal(a.S.arena,2);assert.equal(a.S.arena,b.S.arena);
  for(let i of [0,1]){
   let x=a.S.game.p[i],y=b.S.game.p[i];
   assert.equal(y.life,x.life);assert.ok(Math.abs(x.x-y.x)<.02,'player x');assert.equal(y.act,x.act)
  }
 };
 await tick(60);same();assert.ok(a.S.rang&&b.S.rang);snap(b,'gong');
 await tick(30);same();assert.equal(b.S.net.side,1);assert.equal(a.S.net.side,0);
 // The guest has a rotated phone while the host keeps a normal desktop canvas.
 const turn=(width,height)=>{
  b.window.innerWidth=width;b.window.innerHeight=height;
  b.document.getElementById('arena').getBoundingClientRect=()=>({left:0,top:0,width,height});
  b.window.events.resize()
 };
 turn(390,844);assert.ok(b.S.display.rotated&&b.S.extra===139&&a.S.extra===0);
 // Jump via the right pad, then up on the stick. These are real guest inputs.
 const [,jumpX,jumpY]=b.S.pads.find(p=>p[0]==='jump');
 const point=(type,x,y,k)=>b.point('pointer'+type,390*(1-y/720),844*(x+b.S.extra)/(1280+b.S.extra*2),k);
 point('down',jumpX,jumpY,5);await tick(15);point('up',jumpX,jumpY,5);
 for(const c of clients)assert.ok(c.S.game.p[1].airReady&&c.S.game.p[1].y>0);
 point('down',b.S.stickX,493,6);await tick(9);point('up',b.S.stickX,493,6);
 for(const c of clients){
  const guest=c.S.game.p[1];assert.ok(guest.y>260&&!guest.airReady);
  assert.ok(c.S.fx.some(d=>d.air&&d.i===1))
 }
 snap(b,'air');await tick(47);
 for(const c of clients)assert.equal(c.S.game.p[1].y,0);
 same();console.log('OK network: shared opening gong, rotated guest jumps on both controls, wings and landing');
 b.point('pointerdown',390*(1-555/720),844*(b.S.stickX-55+b.S.extra)/(1280+b.S.extra*2),9);
 await tick(35);turn(844,390);await tick(4);
 assert.ok(!b.S.display.rotated&&b.S.joy===null&&!b.S.held[0].left);
 assert.ok(a.S.game.p[1].x<758);same();
 console.log('OK network: rotated guest stick and release on turn, desktop host agrees');
 tap(a,'KeyO');await tick(43);snap(a,'drawing');await tick(21);snap(b,'eyes');same();
 assert.ok(a.S.game.p[1].hold&&b.S.game.p[1].hold);
 assert.equal(a.S.game.p[1].life,100);
 tap(b,'Escape');await tick(2);await until(()=>a.S.overlay&&b.S.overlay,'pause from guest');
 let pauseTick=a.S.game.tick;await tick(10);assert.equal(a.S.game.tick,pauseTick);assert.equal(b.S.game.tick,pauseTick);
 // Music preferences are local. Resuming from the other device closes the
 // guest's jukebox without disturbing the simulation or copying preferences.
 tap(b,'KeyV');tap(b,'ArrowDown');tap(b,'KeyT');await tick(3);
 assert.equal(b.S.overlay,'music');assert.equal(a.S.overlay,'pause');
 assert.equal(a.S.fixed,-1);assert.equal(b.S.fixed,0);assert.deepEqual(clients.map(track),[2,0]);
 assert.equal(a.S.game.tick,pauseTick);assert.equal(b.S.game.tick,pauseTick);
 console.log('OK network: common arena, independent music selections, no ticks during preview');
 tap(a,'Escape');await until(()=>!a.S.overlay&&!b.S.overlay,'resume from host');await tick(30);
 assert.deepEqual(clients.map(track),[2,0]);
 assert.equal(b.S.game.p[1].life,82);assert.ok(b.S.game.p[1].hold);same();snap(b,'fall');
 await tick(48);same();assert.equal(b.S.game.p[1].hold,null);
 console.log('OK network: remote movement, closed heart, shared pause, slam, damage 18 and recovery');
 two.ws.terminate();await until(()=>two.count('rejoined')===1,'real client reconnect');
 b.ev('keydown','KeyA');await tick(46);b.ev('keyup','KeyA');await tick(4);seq(b);await tick(115);
 assert.equal(a.S.game.p[1].stats.best,3);assert.equal(b.S.game.p[1].stats.best,3);same();
 console.log('OK network: rejoin, guest three-hit combo mirrored by host');
 // Walk into both extensions using real inputs. A guest still filtering
 // snapshots at x=0/1280 would freeze here. Exercise a timed hit at range.
 for(const c of clients)assert.equal(c.S.net.wide,true);
 a.ev('keydown','KeyA');b.ev('keydown','KeyD');
 for(let step=0;step<80;step++){
  const g=a.S.game;
  if(g.p[0].x===g.left&&g.p[1].x===g.right)break;
  await tick(6,6)
 }
 a.ev('keyup','KeyA');b.ev('keyup','KeyD');await tick(6);same();
 for(const c of clients){
  const {game}=c.S;
  assert.deepEqual(game.p.map(f=>f.x),[game.left,game.right]);
  assert.equal(game.right-game.left,1536)
 }
 snap(b,'wide');
 tap(b,'KeyO');await tick(64);same();
 const status=c=>c.S.game.p[0];
 for(const c of clients){
  assert.equal(status(c).status,'daze');
  assert.ok(status(c).statusTime>0&&status(c).stun>0)
 }
 assert.ok(Math.abs(status(a).statusTime-status(b).statusTime)<=1);
 snap(b,'daze');await tick(56);same();
 for(const c of clients)assert.equal(status(c).status,'');
 console.log('OK network: both extensions, full-width guest cake, daze and release on both devices');
 async function play(who){
  let actor=clients[who],prev='';
  for(let i=0;i<2000&&a.S.phase!=='result';i++){
   let [p1,p2]=a.S.game.p,me=a.S.game.p[who],enemy=a.S.game.p[1-who],gap=Math.abs(p1.x-p2.x);
   if(a.S.phase==='fight'){
    const dir=gap>188?(me.x<enemy.x?'KeyD':'KeyA'):'';
    if(dir!==prev){if(prev)actor.ev('keyup',prev);if(dir)actor.ev('keydown',dir);prev=dir}
    if(gap<203&&!me.act&&!me.stun&&!me.dash)seq(actor)
   }else prev='';
   await tick(6,6)
  }
  await until(()=>a.S.phase==='result'&&b.S.phase==='result','result');same();
  assert.deepEqual(clients.map(track),[-1,-1]);
  assert.equal(a.S.wins[who],2);assert.equal(a.S.wins[1-who],0);
  assert.deepEqual(a.S.totals,b.S.totals);
  snap(a,'result'+who);snap(b,'guestResult'+who);
  console.log('OK network: full set',a.S.wins,'both clients',a.S.totals.map(t=>t.hits))
 }
 await play(0);await until(()=>two.scores.some(s=>s.name===one.auth.name&&s.wins===1),'one score');
 tap(a,'Enter');await until(()=>b.S.net.votes[0],'rematch first vote');
 tap(b,'Enter');await until(()=>a.S.phase==='count'&&b.S.phase==='count','start rematch');
 await play(1);await until(()=>one.scores.length===2&&one.scores.every(s=>s.wins===1&&s.losses===1),'balanced scores');
 assert.equal(one.count('begin'),2);assert.equal(one.count('end'),0);
 b.key('Escape');await until(()=>a.S.lobby&&b.S.lobby&&!a.S.net&&!b.S.net,'back to lobby');
 assert.equal(a.S.mode,0);assert.equal(b.S.mode,0);
 for(const c of clients)assert.equal(track(c),c.app.Music.menu);
 one.leave();two.leave();assert.equal(b.S.phase,'menu');assert.ok(!a.S.lobby&&!b.S.lobby);
 console.log('OK network: opposing rematch, one score per set, leave, authenticated lobby, menu')
}
run().then(async()=>{await close();process.exit(0)}).catch(async e=>{console.error(e);await close();process.exit(1)})
