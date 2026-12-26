'use strict';
// Browser-independent tests for the audio graph, user input, state and download races.
// Optionally pass the single-file HTML to check the embedded MP3 payloads as well.
const assert=require('node:assert/strict'),host=require('./host.cjs'),fs=require('node:fs'),path=require('node:path');
const songs=[0,1,2].map(i=>fs.readFileSync(path.join(__dirname,'../assets/track'+i+'.mp3')));
const lengths=[60,60,3141818/48000];
const next=()=>new Promise(r=>setImmediate(r));
const approx=(n,target)=>assert.ok(Math.abs(n-target)<.00001,n+' vs '+target);
let count=0;
function pass(s){count++;console.log('OK '+s)}
function sound({hold=false,padding=false}={}){
 const m={plays:[],ramps:[],fetches:[],decoded:[],requests:[],padding,error:false};
 class Param{
  constructor(){this.value=1}
  cancelScheduledValues(){}
  setValueAtTime(v){this.value=v}
  setTargetAtTime(v){this.value=v}
  exponentialRampToValueAtTime(v){this.value=v}
  linearRampToValueAtTime(v){m.ramps.push(v);this.value=v}
 }
 class Node {
  constructor(){this.gain=new Param;this.frequency=new Param;this.Q={};this.pan={}}
  connect(){} disconnect(){}
  start(t,offset){if(this.loop){m.plays.push(this);this.at=t;this.offset=offset}}
  stop(t){this.stopped=t}
 }
 class Context{
  constructor(){this.currentTime=0;this.sampleRate=48000;this.destination={};this.state='suspended';m.ctx=this}
  resume(){this.state='running';return Promise.resolve()}
  createGain(){return new Node} createBufferSource(){return new Node}
  createOscillator(){return new Node} createStereoPanner(){return new Node}
  createBiquadFilter(){return new Node}
  createBuffer(c,n){return {getChannelData(){return new Float32Array(n)}}}
  decodeAudioData(bytes,ok,fail){
   const index=songs.findIndex(buf=>buf.equals(Buffer.from(bytes)));
   assert.ok(index>=0,'unexpected music data');
   m.decoded.push(index);
   const complete=()=>m.error?fail(Error('mock decoder error')):ok({index,duration:lengths[index]+.48+(m.padding?.047:0)});
   if(hold)m.requests.push(complete);else complete()
  }
 }
 m.audio={AudioContext:Context,async fetch(file,opts){
  assert.equal(opts.credentials,'omit');
  const i=Number(file.match(/track([012])\.mp3$/)[1]);
  m.fetches.push(i);
  const b=songs[i];return {ok:true,async arrayBuffer(){return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}
 }};
 return m
}
function storage(){const map=new Map();return {getItem(k){return map.get(k)},setItem(k,v){map.set(k,v)}}}
(async()=>{
 const html=process.argv[2]||null;
 const m=sound(),prefs=storage(),h=await host({html,audio:m.audio,storage:prefs});
 const {S,F,app,key}=h,info=()=>app.Music.info();
 assert.equal(m.ctx,undefined);assert.deepEqual(m.fetches,[]);
 key('KeyE');assert.equal(S.stage,1);assert.equal(m.plays.length,0);
 key('Enter');await next();
 assert.equal(info().id,1);assert.equal(info().state,'playing');
 assert.deepEqual(m.decoded,[1]);assert.deepEqual(m.fetches,html?[]:[1]);
 let p=m.plays.at(-1);approx(p.loopStart,.24);approx(p.loopEnd,60.24);approx(p.offset,.24);
 pass('first gesture unlocks audio, stage 2 only, exact loop interval');
 m.ctx.currentTime=63.55;approx(info().at,3.55);
 key('Escape');assert.equal(S.overlay,'pause');assert.equal(info().state,'paused');approx(p.stopped,63.60);
 m.ctx.currentTime=74;key('KeyV');await next();assert.equal(S.overlay,'music');approx(info().at,0);
 key('ArrowDown');await next();assert.equal(info().id,2);
 approx(m.plays.at(-1).loopEnd,.24+lengths[2]);F.seek(.99);approx(info().at,.99*lengths[2]);
 m.ctx.currentTime+=1;approx(info().at,1-.01*lengths[2]);
 key('Enter');assert.equal(info().state,'paused');key('Enter');assert.equal(info().state,'playing');
 key('Escape');assert.equal(S.overlay,'pause');assert.equal(info().state,'paused');
 key('Escape');await next();assert.equal(info().id,1);approx(m.plays.at(-1).offset,3.79);
 pass('jukebox seek, loop wrap, pause and return to previous battle position');
 app.FX.play('hit',18);assert.ok(m.ramps.includes(.63));
 app.FX.play('ko');assert.ok(m.ramps.includes(.35));
 key('KeyM');assert.equal(info().state,'paused');m.ctx.currentTime+=2;key('KeyM');
 approx(info().at,3.55);key('KeyV');assert.equal(S.overlay,null);
 pass('ducking on strong hit and KO, master mute and guarded hotkey');
 h.document.hidden=true;h.document.events.visibilitychange();assert.equal(S.overlay,'pause');assert.equal(info().state,'paused');
 h.document.hidden=false;h.document.events.visibilitychange();assert.equal(info().state,'paused');
 key('Escape');assert.equal(info().state,'playing');
 F.home();assert.equal(info().id,-1);assert.equal(info().state,'paused');
 pass('hidden tab silences, pause retained on foreground, no sound leak to menu');
 key('KeyV');key('ArrowUp');await next();key('KeyT');key('ArrowLeft');
 assert.equal(S.fixed,0);assert.equal(S.music,2);key('KeyV');key('Enter');await next();assert.equal(info().id,0);
 F.home();
 const other=sound({padding:true}),j=await host({html,audio:other.audio,storage:prefs});
 assert.equal(j.S.fixed,0);assert.equal(j.S.music,2);
 j.key('KeyE');j.key('KeyE');j.key('Enter');await next();assert.equal(j.app.Music.info().id,0);
 approx(other.plays[0].loopStart,.24+1105/48000);
 j.F.home();j.F.follow();j.F.start();await next();assert.equal(j.app.Music.info().id,2);
 pass('pin, volume, storage, untrimmed MP3 decoder and automatic stage mode');
 F.volume(-5);key('Enter');assert.equal(info().state,'paused');F.volume(3);await next();assert.equal(info().state,'playing');
 F.home();
 const frozen=sound({hold:true}),z=await host({audio:frozen.audio});
 z.key('KeyV');await next();z.key('ArrowDown');await next();z.key('ArrowDown');await next();
 assert.equal(frozen.requests.length,3);frozen.requests[2]();await next();frozen.requests[0]();frozen.requests[1]();await next();
 assert.deepEqual(frozen.plays.map(k=>k.buffer.index),[2]);
 z.key('ArrowUp');await next();z.key('Escape');frozen.requests[3]();await next();
 assert.equal(frozen.plays.length,1);
 pass('music off, fast track switching, late decodes ignored when closed');
 const bad=sound();bad.error=true;
 const y=await host({audio:bad.audio});y.key('KeyV');await next();
 assert.equal(y.app.Music.info().state,'error');bad.error=false;y.key('Enter');await next();
 assert.equal(y.app.Music.info().state,'playing');
 y.F.close();y.F.start();await next();y.tick(90);assert.equal(y.S.phase,'fight');
 const silent=await host();silent.key('Enter');silent.tick(90);assert.equal(silent.S.phase,'fight');
 pass('failed decode can be retried, game works with no Web Audio');
 const share=sound();share.audio.location={search:'?music=3'};
 const opened=await host({audio:share.audio,html});assert.equal(opened.S.overlay,'music');assert.equal(opened.S.disc,2);
 assert.equal(share.ctx,undefined);assert.equal(share.fetches.length,0);opened.key('Enter');await next();
 assert.equal(opened.app.Music.info().state,'playing');assert.deepEqual(share.decoded,[2]);assert.equal(opened.S.fixed,-1);
 opened.key('Escape');assert.equal(opened.S.overlay,null);assert.equal(opened.S.phase,'menu');
 pass('shared track opens silently, first gesture plays just that track without pinning it');
 if(html){
  const local=sound(),c=await host({html,paint:true,audio:local.audio,mobile:true});
  c.click('music');await next();assert.equal(c.S.overlay,'music');
  for(let i of [1,2,0]){
   c.click('disc'+i);await next();assert.equal(c.app.Music.info().id,i);assert.equal(c.app.Music.info().state,'playing')
  }
  c.click('scrub');approx(c.app.Music.info().at,(357.5-175)/362*60);
  c.click('pin');c.click('louder');c.click('quieter');c.click('vol4');assert.equal(c.S.music,5);
  c.click('master');assert.equal(c.app.Music.info().state,'paused');c.click('master');c.click('close');
  c.click('start');await next();c.click('pause');c.click('music');await next();c.click('close');assert.equal(c.S.overlay,'pause');
  c.click('pause0');assert.equal(c.S.overlay,null);assert.equal(c.app.Music.info().state,'playing');
  assert.deepEqual(local.fetches,[]);assert.deepEqual(local.decoded,[0,1,2,0]);
  pass('all embedded files byte-identical, complete touch path and pause menu')
 }
 console.log(count+' music tests passed')
})().catch(e=>{console.error(e);process.exitCode=1});
