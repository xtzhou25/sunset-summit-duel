'use strict';
// Real loopback signaling process and real WebRTC/SCTP peers, no hosted services.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const assert=require('node:assert/strict'),{once}=require('node:events');
const WS=require('ws'),{RTCPeerConnection:PC}=require('@roamhq/wrtc');
const {Session,PROTO,PREFIX,address}=require('../src/lan.js');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(predicate,note,timeout=6000){
 for(let t=Date.now();Date.now()-t<timeout;){if(predicate())return;await wait(18)}
 throw Error('Timeout: '+note)
}
const root=path.resolve(__dirname,'..'),signal=process.argv[2]?path.resolve(process.argv[2]):path.resolve(root,'../server/lan_signal_server.js');
const data=fs.mkdtempSync(path.resolve(process.env.TMP||os.tmpdir(),'miru-ws-'));
const port=Number(process.env.TEST_SIGNAL_PORT)||18891,url='ws://127.0.0.1:'+port;
let hub,classic;const sessions=[];
function make(label){
 let log=[];
 const s=new Session({WS,PC,url,delay:140,timeout:9000,helloMs:1200,event:(e,p)=>{log.push([e,p]);if(process.env.TEST_VERBOSE&&e!=='ping')console.log(label,e,p)}});
 s.log=log;s.count=k=>log.filter(a=>a[0]===k).length;sessions.push(s);return s
}
async function setup(){
 assert.ok(fs.existsSync(signal),'Pass server/lan_signal_server.js as the first argument');
 hub=spawn(process.execPath,[signal],{env:{...process.env,SIGNAL_HOST:'127.0.0.1',SIGNAL_PORT:String(port),DUEL_DATA_DIR:data,SIGNAL_GRACE_MS:'3500'},stdio:['ignore','pipe','inherit'],windowsHide:true});
 // The server logs its address before the asynchronous bind completes.
 // Wait for an actual listener so fast Windows clients don't race startup.
 for(let n=0;n<80;n++){
  if(hub.exitCode!==null)throw Error('lobby closed before ready');
  const probe=new WS(url,{handshakeTimeout:500});
  const ready=await new Promise(resolve=>{
   probe.once('open',()=>resolve(true));probe.once('error',()=>resolve(false))
  });
  probe.close();
  if(ready)return;
  await wait(25)
 }
 throw Error('loopback lobby did not listen');
}
async function start(){
 await setup();const a=make('A'),b=make('B');a.connect();b.connect();
 await until(()=>a.online&&b.online,'lobby connect');
 assert.equal(address({hostname:'mirugumi.space',search:'?signal=ws://127.0.0.1:1'}),'wss://mirugumi.space/duel-signal');
 assert.equal(address({hostname:'localhost',search:'?signal='+url}),url);
 const first={name:'联调桃子',question:'选择的水果',answer:'桃子'+Date.now()},second={name:'联调蜜橘',question:'选择的水果',answer:'蜜橘'+Date.now()};
 assert.ok(!a.host('test'));
 assert.ok(a.account('register',first));assert.ok(b.account('register',second));await until(()=>a.auth&&b.auth,'auth');
 const c=make('C');c.connect();await until(()=>c.online,'third');
 c.account('register',first);await until(()=>c.count('authError')===1,'reject duplicate');
 c.account('login_begin',first);await until(()=>c.count('question')===1,'login question');
 c.account('login_answer',{...first,answer:'test-invalid'});await until(()=>c.count('authError')===2,'incorrect local test answer');
 c.account('login_answer',first);await until(()=>c.auth,'login answer');
 console.log('OK account register, login and account validation');
 classic=new WS(url);await once(classic,'open');classic.send(JSON.stringify({type:'create',room:'经典版测试',name:'Classic'}));
 a.host('日落房间',2);await until(()=>a.room&&b.rooms.length,'create');
 assert.equal(b.rooms.length,1);assert.equal(b.rooms[0].key,PREFIX+'日落房间');assert.equal(b.join('经典版测试'),false);
 c.host('日落房间');await until(()=>c.log.some(([ev,p])=>ev==='status'&&p?.type==='error'),'duplicate room');
 assert.ok(b.join(a.room));await until(()=>a.connected&&b.connected,'RTC pair',12500);
 assert.deepEqual(a.names,b.names);assert.equal(a.channel.label,PROTO);assert.ok(a.channel.ordered);assert.equal(a.pc.getConfiguration().iceServers.length,0);
 assert.equal(c.rooms[0].joinable,false);assert.ok(!c.join(a.room));
 console.log('OK separate classic/pixel rooms; LAN-only WebRTC direct, full room locked');
 a.choose(2);await until(()=>b.choices[0]===2,'host pick');b.choose(2);await until(()=>b.log.some(([ev,p])=>ev==='status'&&p?.type==='warn'),'duplicate choice rejected');
 assert.equal(a.playing,false);b.choose(4);await until(()=>a.playing&&b.playing,'begin');assert.equal(b.stage,2);assert.deepEqual(b.choices,[2,4]);
 assert.equal(a.count('begin'),1);assert.equal(b.count('begin'),1);console.log('OK synchronized stage, unique selections, automatic start');
 b.sendInput({m:-1,low:true,punch:true});b.sendInput({punch:true,m:0});b.sendInput({heavy:true,m:0});
 await until(()=>a.queue.length===3,'command order');let q=[a.consume(),a.consume(),a.consume()];
 assert.ok(q[0].punch&&q[0].low&&q[0].m===-1&&q[1].punch&&q[2].heavy);
 assert.equal(a.consume().m,0);
 b.send(['input',0,1,1023]);b.send(['input',1,0,1023]);b.send(['input',1,1,-3]);
 b.send(['frame',1,[999]]);b.pause(true);await until(()=>a.count('pause')===1,'pause request');assert.equal(a.count('frame'),0);assert.equal(a.queue.length,0);
 a.snapshot([21,[2,4],true]);await until(()=>b.count('frame')===1,'snapshot');
 console.log('OK ordered inputs, host-only state, pause request and snapshot');
 const original=a.channel;a.ws.terminate();
 await until(()=>a.count('rejoined')===1,'recover host');
 assert.ok(a.connected&&original===a.channel&&a.online&&b.online);
 b.ws.terminate();await until(()=>b.count('rejoined')===1,'recover guest');
 await until(()=>!a.peerAway&&!b.peerAway,'clear offline');assert.equal(b.count('end'),0);
 console.log('OK host and guest each rejoin their original seat without dropping the match');
 for(let i=0;i<5;i++){a.finish(1);b.finish(1)}
 await until(()=>b.scores.length===2,'scores');assert.deepEqual(a.scores.map(s=>[s.name,s.wins,s.losses]),[[second.name,1,0],[first.name,0,1]]);
 b.again();await until(()=>a.ready[1],'guest vote');assert.ok(a.over);a.again();await until(()=>b.playId===2,'rematch');assert.equal(a.count('begin'),2);assert.equal(b.reported,false);
 console.log('OK one result per set, two-sided rematch vote');
 b.url='ws://127.0.0.1:18989';b.ws.terminate();await until(()=>b.quiet,'exhaust reconnect',8500);
 assert.equal(b.retries,4);assert.equal(b.count('end'),0);assert.ok(b.connected);b.sendInput({m:1,cast:true});await until(()=>a.queue.length===1,'play without lobby');assert.ok(a.consume().cast);
 console.log('OK three retries, no lobby keeps peer gameplay alive');
 b.leave(false);await until(()=>!a.connected,'peer leave');
 assert.equal(a.count('end'),1);assert.ok(!a.room);
 console.log('OK voluntary leave returns other side safely');
}
async function close(){
 try{classic?.close()}catch{}
 sessions.forEach(s=>s.leave(false));
 if(hub&&hub.exitCode===null){const end=once(hub,'exit');hub.kill();await end}
 await wait(80)
}
if(require.main===module)start().then(async()=>{await close();process.exit(0)}).catch(async err=>{
 console.error(err);for(const s of sessions)console.error(s.log.filter(([n])=>n==='status').slice(-4));
 await close();process.exit(1)
});
module.exports={setup,close,make,until,wait,WS,PC,url};
