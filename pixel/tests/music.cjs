'use strict';
// Browser-independent tests for the audio graph, user input, state and download races.
// Optionally pass the single-file HTML to check the embedded MP3 payloads as well.
const assert=require('node:assert/strict'),host=require('./host.cjs'),fs=require('node:fs'),path=require('node:path');
const songs=[0,1,2].map(i=>fs.readFileSync(path.join(__dirname,'../assets/track'+i+'.mp3')));
const meow=fs.readFileSync(path.join(__dirname,'../assets/meow.wav'));
const gong=fs.readFileSync(path.join(__dirname,'../assets/gong.wav'));
songs.push(fs.readFileSync(path.join(__dirname,'../assets/menu.mp3')));
const lengths=[60,60,3141818/48000,Math.round(104*4*48000*60/135)/48000];
const next=()=>new Promise(r=>setImmediate(r));
const approx=(n,target)=>assert.ok(Math.abs(n-target)<.00001,n+' vs '+target);
let count=0;
function pass(s){count++;console.log('OK '+s)}
function sound({hold=false,padding=false,blocked=false}={}){
 const m={gongs:[],gongDecodes:0,voices:[],voiceDecodes:0,voiceFetch:0,resumes:0,plays:[],ramps:[],fetches:[],decoded:[],requests:[],padding,error:false};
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
  start(t,offset){if(this.buffer?.gong)m.gongs.push(this);if(this.buffer?.voice)m.voices.push(this);if(this.loop){m.plays.push(this);this.at=t;this.offset=offset}}
  stop(t){this.stopped=t}
 }
 class Context{
  constructor(){m.sessionAtOpen=m.audio.navigator?.audioSession?.type;this.currentTime=0;this.sampleRate=48000;this.destination={};this.state='suspended';m.ctx=this}
  resume(){
   m.resumes++;
   if(blocked&&m.resumes===1)return new Promise(()=>{});
   this.state='running';queueMicrotask(()=>this.onstatechange?.());return Promise.resolve()
  }
  createGain(){return new Node} createBufferSource(){return new Node}
  createOscillator(){return new Node} createStereoPanner(){return new Node}
  createBiquadFilter(){return new Node}
  createBuffer(c,n){return {getChannelData(){return new Float32Array(n)}}}
  decodeAudioData(bytes,ok,fail){
   if(gong.equals(Buffer.from(bytes))){
    m.gongDecodes++;ok({gong:true,duration:1.28});return
   }
   if(meow.equals(Buffer.from(bytes))){
    m.voiceDecodes++;
    if(m.noVoice)fail(Error('mock WAV error'));else ok({voice:true,duration:.479625});
    return
   }
   const index=songs.findIndex(buf=>buf.equals(Buffer.from(bytes)));
   assert.ok(index>=0,'unexpected music data');
   m.decoded.push(index);
   const duration=lengths[index]+.48+(m.padding?.047:0);
   const complete=()=>m.error?fail(Error('mock decoder error')):ok({index,duration:index===3&&m.badMenu?1:duration});
   if(hold)m.requests.push(complete);else complete()
  }
 }
 m.audio={AudioContext:Context,async fetch(file,opts){
  assert.equal(opts.credentials,'omit');
  if(file==='assets/gong.wav')return {ok:true,async arrayBuffer(){return Uint8Array.from(gong).buffer}};
  if(file==='assets/meow.wav'){
   m.voiceFetch++;return {ok:true,async arrayBuffer(){return Uint8Array.from(meow).buffer}}
  }
  if(file==='assets/menu.mp3'){
   m.fetches.push('menu');return {ok:true,async arrayBuffer(){return Uint8Array.from(songs[3]).buffer}}
  }
  const i=Number(file.match(/track([012])\.mp3$/)[1]);
  m.fetches.push(i);
  const b=songs[i];return {ok:true,async arrayBuffer(){return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}
 }};
 return m
}
function storage(){const map=new Map();return {getItem(k){return map.get(k)},setItem(k,v){map.set(k,v)}}}
(async()=>{
 const html=process.argv[2]||null;
 const m=sound({blocked:true}),prefs=storage(),h=await host({html,audio:m.audio,storage:prefs});
 const {S,F,app,key}=h,info=()=>app.Music.info();
 await next();assert.equal(m.ctx.state,'suspended');assert.deepEqual(m.fetches,html?[]:['menu']);
 F.mode(2);key('KeyE');assert.equal(S.stage,1);assert.equal(m.plays.length,0);
 key('Enter');await next();
 assert.equal(info().id,1);assert.equal(info().state,'playing');
 assert.deepEqual(m.decoded,[3,1]);assert.deepEqual(m.fetches,html?[]:['menu',1]);
 let p=m.plays.at(-1);approx(p.loopStart,.24);approx(p.loopEnd,60.24);approx(p.offset,.24);
 pass('retry after a blocked confirmation, stage 2 only, exact loop interval');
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
 F.home();await next();assert.equal(info().id,app.Music.menu);assert.equal(info().state,'playing');
 pass('hidden tab silences, pause retained on foreground, battle music stops at selection');
 key('KeyV');key('ArrowUp');await next();key('KeyT');key('ArrowLeft');
 assert.equal(S.fixed,0);assert.equal(S.music,2);key('KeyV');key('Enter');await next();assert.equal(info().id,0);
 F.home();
 const other=sound({padding:true}),j=await host({html,audio:other.audio,storage:prefs});
 assert.equal(j.S.fixed,0);assert.equal(j.S.music,2);
 j.F.mode(3);j.key('KeyE');j.key('KeyE');j.key('Enter');await next();assert.equal(j.app.Music.info().id,0);
 approx(other.plays[0].loopStart,.24+1105/48000);
 j.F.home();j.F.follow();j.F.start();await next();assert.equal(j.app.Music.info().id,2);
 pass('pin, volume, storage, untrimmed MP3 decoder and automatic stage mode');
 F.volume(-5);key('Enter');assert.equal(info().state,'paused');F.volume(3);await next();assert.equal(info().state,'playing');
 F.home();
 const title=sound(),t=await host({audio:title.audio,mobile:true,welcome:true,html}),now=()=>t.app.Music.info();
 const dialog=t.document.getElementById('welcome'),ok=t.document.getElementById('welcomeOk');
 await next();assert.equal(t.app.Music.tracks.length,3);assert.deepEqual(title.fetches,html?[]:['menu']);
 assert.equal(dialog.hidden,false);assert.equal(t.document.activeElement,ok);
 assert.equal(t.document.getElementById('shell').inert,true);
 t.key('KeyD');t.key('KeyV');t.key('Escape');t.window.events.pointerup({button:0});
 t.point('pointerdown',1,1);t.point('pointerup',1,1);t.window.events.blur();t.window.events.focus();await next();
 assert.equal(dialog.hidden,false);assert.equal(t.S.next[0],1);assert.equal(t.S.overlay,null);
 assert.equal(title.ctx,undefined);assert.equal(now().state,'paused');assert.equal(title.plays.length,0);
 ok.events.click();assert.equal(title.resumes,1);ok.events.click();await next();
 assert.equal(dialog.hidden,true);assert.equal(t.document.getElementById('shell').inert,false);
 assert.equal(t.document.activeElement,t.document.getElementById('arena'));assert.equal(t.S.phase,'menu');
 assert.equal(now().state,'playing');assert.equal(title.plays.length,1);
 title.ctx.currentTime=2;t.point('pointerdown',1,1);t.point('pointerup',1,1);await next();
 assert.equal(title.plays.length,1);approx(now().at,2);
 pass('welcome blocks unrelated input and audio until OK, starts exactly one menu loop');
 for(const k of ['Enter','NumpadEnter','Space']){
  const input=sound(),w=await host({audio:input.audio,welcome:true});
  w.key(k);await next();assert.equal(w.S.phase,'menu');assert.equal(w.S.overlay,null);
  assert.equal(w.document.getElementById('welcome').hidden,true);assert.deepEqual(input.plays.map(p=>p.buffer.index),[3])
 }
 pass('keyboard confirmation never starts a match');
 assert.equal(now().id,t.app.Music.menu);assert.equal(now().state,'playing');
 assert.deepEqual(title.decoded,[3]);approx(title.plays[0].loopEnd,.24+lengths[3]);title.ctx.currentTime=lengths[3]*2+6.7;
 for(const k of ['KeyD','KeyC','ArrowRight','Enter','KeyG','Escape','KeyH','Escape'])t.key(k);
 assert.equal(title.plays.length,1);approx(now().at,6.7);
 t.key('KeyV');t.key('ArrowDown');t.key('KeyT');await next();assert.equal(t.S.fixed,1);
 title.ctx.currentTime+=8;t.key('Escape');await next();approx(now().at,6.7);
 approx(title.plays.at(-1).offset,6.94);title.ctx.currentTime+=2;
 t.key('Enter');await next();assert.equal(now().id,1);approx(now().at,0);
 title.ctx.currentTime+=5;t.F.home();await next();approx(now().at,8.7);
 t.key('Enter');await next();approx(now().at,0);t.F.home();await next();
 assert.equal(dialog.hidden,true);assert.equal(title.fetches.filter(id=>id==='menu').length,html?0:1);
 pass('menu loops through selection, resumes after preview and fresh matches');
 const blocked=sound({blocked:true}),touch=await host({audio:blocked.audio,mobile:true});
 await next();assert.equal(touch.app.Music.info().state,'suspended');
 assert.deepEqual(blocked.decoded,[3]);assert.equal(blocked.plays.length,0);
 touch.point('pointerdown',1,1);touch.point('pointerup',1,1);await next();
 assert.equal(touch.app.Music.info().state,'playing');assert.equal(blocked.plays.length,1);approx(blocked.plays[0].offset,.24);
 const margin=sound({blocked:true}),letterbox=await host({audio:margin.audio});
 await next();letterbox.window.events.pointerup({button:0});await next();
 assert.equal(letterbox.app.Music.info().state,'playing');assert.equal(margin.plays.length,1);
 for(const [field,value] of [['mute',true],['music',0]]){
  const muted=sound(),saved=storage();saved.setItem('sunset-pixel.v1.'+field,JSON.stringify(value));
  const initial=await host({audio:muted.audio,storage:saved,welcome:true});await next();
  assert.equal(initial.document.getElementById('welcomeMusic').hidden,true);
  initial.document.getElementById('welcomeOk').events.click();await next();
  assert.equal(muted.ctx,undefined);assert.deepEqual(muted.fetches,[]);assert.equal(initial.app.Music.info().state,'paused')
 }
 pass('tap to retry after a blocked resume, saved mute or zero volume prevents preloading');
 t.F.volume(-5);assert.equal(now().state,'paused');title.ctx.currentTime+=10;t.F.volume(3);approx(now().at,8.7);
 t.key('KeyM');assert.equal(now().state,'paused');title.ctx.currentTime+=3;t.key('KeyM');approx(now().at,8.7);
 t.document.hidden=true;t.document.events.visibilitychange();assert.equal(now().state,'paused');
 title.ctx.currentTime+=2;t.document.hidden=false;t.document.events.visibilitychange();approx(now().at,8.7);
 assert.equal(now().state,'playing');
 for(const k of ['Enter','KeyV','KeyM']){
  const first=sound({blocked:true}),q=await host({audio:first.audio});await next();q.F.mode(2);q.key(k);await next();
  assert.deepEqual(first.plays.map(p=>p.buffer.index),k==='KeyM'?[]:[0]);
 }
 pass('menu respects zero volume, mute and background, direct starts skip menu audio');
 const slow=sound({hold:true}),race=await host({audio:slow.audio});
 race.F.mode(2);race.key('KeyD');await next();race.key('KeyE');race.key('Enter');await next();
 assert.deepEqual(slow.fetches,['menu',1]);slow.requests[1]();await next();slow.requests[0]();await next();
 assert.deepEqual(slow.plays.map(p=>p.buffer.index),[1]);
 race.F.home();await next();race.key('KeyM');slow.requests[2]();await next();
 assert.equal(slow.plays.length,1);race.key('KeyM');await next();
 assert.equal(race.app.Music.info().state,'playing');assert.equal(slow.plays.length,2);
 const invalid=sound();invalid.badMenu=true;
 const fail=await host({audio:invalid.audio});fail.F.mode(2);fail.key('KeyD');await next();
 assert.equal(fail.app.Music.info().state,'error');assert.equal(invalid.plays.length,0);
 fail.key('Enter');await next();assert.equal(fail.app.Music.info().state,'playing');
 invalid.badMenu=false;fail.F.home();await next();assert.equal(fail.app.Music.info().state,'playing');
 assert.deepEqual(invalid.fetches,['menu',0,'menu']);
 pass('late menu decodes never replace battle audio or bypass mute, bad menu duration cannot block a match');
 const frozen=sound({hold:true});frozen.audio.location={search:'?music=1'};
 const z=await host({audio:frozen.audio});
 z.key('Enter');await next();z.key('ArrowDown');await next();z.key('ArrowDown');await next();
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
 const opened=await host({audio:share.audio,html,welcome:true});assert.equal(opened.S.overlay,'music');assert.equal(opened.S.disc,2);
 assert.equal(opened.document.getElementById('welcome').hidden,true);
 assert.equal(share.ctx,undefined);assert.equal(share.fetches.length,0);opened.key('Enter');await next();
 assert.equal(opened.app.Music.info().state,'playing');assert.deepEqual(share.decoded,[2]);assert.equal(opened.S.fixed,-1);
 opened.key('Escape');assert.equal(opened.S.overlay,null);assert.equal(opened.S.phase,'menu');
 pass('shared track opens silently, first gesture plays just that track without pinning it');
 const phone=sound(),session={type:'auto'},store=storage();let created=0;
 phone.audio.navigator={userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',audioSession:session};
 phone.audio.Audio=class{constructor(){created++}};
 const ios=await host({audio:phone.audio,mobile:true,html,storage:store,welcome:true});
 assert.equal(session.type,'auto');assert.equal(phone.ctx,undefined);
 ios.document.getElementById('welcomeOk').events.click();await next();
 assert.equal(phone.sessionAtOpen,'playback');assert.equal(session.type,'playback');assert.equal(created,0);
 assert.equal(phone.voiceFetch,html?0:1);assert.equal(phone.voiceDecodes,1);
 ios.key('KeyM');assert.equal(session.type,'auto');
 const muted=sound();muted.audio.navigator=phone.audio.navigator;
 const reload=await host({audio:muted.audio,storage:store});
 reload.key('KeyV');assert.equal(session.type,'auto');assert.equal(muted.ctx,undefined);
 ios.key('KeyM');assert.equal(session.type,'playback');
 ios.key('KeyV');await next();assert.equal(ios.app.Music.info().state,'playing');
 ios.window.events.pagehide();assert.equal(session.type,'auto');assert.equal(ios.app.Music.info().state,'paused');
 phone.ctx.state='interrupted';ios.window.events.pageshow();
 assert.equal(session.type,'playback');assert.equal(phone.resumes,2);assert.equal(ios.app.Music.info().state,'playing');
 ios.document.hidden=true;ios.document.events.visibilitychange();ios.window.events.focus();assert.equal(session.type,'auto');
 ios.document.hidden=false;ios.document.events.visibilitychange();assert.equal(session.type,'playback');
 session.type='ambient';ios.key('Escape');assert.equal(session.type,'playback');
 ios.window.events.blur();assert.equal(session.type,'ambient');ios.window.events.focus();assert.equal(session.type,'playback');
 pass('iOS media category only on unlock, stored mute, interruptions, page cache and focus restore');
 const legacy=sound(),carriers=[];
 legacy.audio.navigator={userAgent:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',maxTouchPoints:5};
 legacy.audio.Audio=class{
  constructor(){carriers.push(this);this.paused=true;this.tries=0}
  play(){if(++this.tries===1)return Promise.reject(Error('requires touch-up'));this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
 };
 const old=await host({mobile:true,audio:legacy.audio,welcome:true});assert.equal(carriers.length,0);
 old.document.getElementById('welcomeOk').events.click();await next();old.point('pointerdown',0,0);await next();old.point('pointerup',0,0);await next();
 assert.equal(carriers.length,1);const el=carriers[0];
 assert.equal(el.paused,false);assert.equal(el.loop,true);assert.equal(el.tries,2);
 const pcm=Buffer.from(el.src.split(',')[1],'base64');
 assert.equal(pcm.toString('ascii',0,4),'RIFF');assert.equal(pcm.readUInt32LE(4),pcm.length-8);
 assert.equal(pcm.readUInt32LE(40),8000);assert.ok(pcm.subarray(44).every(v=>v===128));
 old.key('KeyM');assert.equal(el.paused,true);old.key('KeyM');assert.equal(el.paused,false);
 old.window.events.pagehide();assert.equal(el.paused,true);old.window.events.pageshow();assert.equal(el.paused,true);
 old.key('KeyV');assert.equal(el.paused,false);old.window.events.blur();assert.equal(el.paused,true);
 pass('legacy iPad fallback is local, silent, retries on touch-up and releases on mute or exit');
 const broken=sound();broken.audio.navigator={userAgent:'iPhone',audioSession:{get type(){return 'auto'},set type(v){throw Error('denied')}}};
 const denied=await host({audio:broken.audio});denied.key('KeyV');await next();
 assert.equal(denied.app.Music.info().state,'playing');
 const desk=sound();desk.audio.navigator={userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:0,audioSession:{type:'auto'}};
 const desktop=await host({audio:desk.audio});desktop.key('KeyV');await next();assert.equal(desk.audio.navigator.audioSession.type,'auto');
 pass('unsupported session does not break playback, desktop audio routing unchanged');
 ios.F.mode(3);ios.F.pick(0);ios.F.start();ios.tick(92);await next();
 assert.equal(ios.S.game.p[0].id,0);ios.key('KeyO');ios.tick(17);assert.equal(phone.voices.length,0);
 ios.tick();assert.equal(phone.voices.length,1);assert.equal(ios.S.game.shots[0].id,0);
 ios.tick(55);ios.key('KeyO');ios.tick(30);assert.equal(phone.voices.length,1);
 ios.S.game.p[0].pop=100;ios.key('KeyO');ios.tick(46);
 assert.equal(phone.voices.length,2);assert.equal(phone.voiceDecodes,1);
 for(let i=1;i<=4;i++)ios.app.FX.play('fire',i);
 ios.key('KeyM');ios.app.FX.play('fire',0);ios.key('KeyM');
 ios.window.events.blur();ios.app.FX.play('fire',0);ios.window.events.focus();
 assert.equal(phone.voices.length,2);assert.equal(created,0);
 pass('one meow per normal or boosted Yoru projectile, never on cooldown, mute, blur or other fighters');
 const cut=sound(),versus=await host({audio:cut.audio,html});versus.F.mode(2);versus.F.pick(0);versus.key('Enter');versus.tick(92);await next();
 versus.S.game.p[0].x=540;versus.S.game.p[1].x=690;
 versus.key('KeyO');versus.key('Digit1');versus.tick(40);
 assert.ok(versus.S.game.p[0].life<100);assert.equal(cut.voices.length,0);
 const badCue=sound();badCue.noVoice=true;
 const failedCue=await host({audio:badCue.audio,html});failedCue.key('Enter');await next();failedCue.app.FX.play('fire',0);
 assert.equal(failedCue.app.Music.info().state,'playing');assert.equal(badCue.voices.length,0);
 pass('interrupted cast makes no meow, decoder failure preserves music and synth fallback');
 // Exercise the classic entry with its saved Godot preference and the same iOS logic.
 const shellEvents={},classicSession={type:'auto'},register=(name,fn)=>{shellEvents[name]=fn};
 const shell={navigator:{platform:'iPhone',audioSession:classicSession},addEventListener:register};
 const doc={hidden:false,addEventListener:register,getElementById:id=>{assert.equal(id,'canvas');return {addEventListener:register}}};
 Function('window','document',fs.readFileSync(path.resolve(__dirname,'../src/playback.js'),'utf8')+'\nGamePlayback.bindClassic()')(shell,doc);
 shell.duelSetMuted(true);shellEvents.pointerup({});assert.equal(classicSession.type,'auto');
 shell.duelSetMuted(false);assert.equal(classicSession.type,'playback');
 shellEvents.pagehide();assert.equal(classicSession.type,'auto');
 shellEvents.pageshow();assert.equal(classicSession.type,'playback');
 shell.duelSetMuted(true);shellEvents.keydown({});assert.equal(classicSession.type,'auto');
 pass('classic canvas gestures, saved mute, returning from background and unmuting');
 // Drive the real snapshot consumer. A replayed packet must not replay its voice cue.
 const remote=sound(),guest=await host({audio:remote.audio,html});
 let dispatch;
 guest.app.LanUI.open=listen=>{dispatch=listen;return {resetInput(){},sendInput(){}}};
 guest.key('KeyN');await next();
 dispatch('begin',{side:1,ids:[0,4],stage:0,names:['A','B']});await next();
 const emitter=sound(),a=await host({audio:emitter.audio});
 a.F.mode(2);a.F.pick(0);a.F.side(1);a.F.pick(4);a.key('Enter');await next();
 const send=i=>dispatch('frame',a.app.NetFrames.pack(a.S,i,[]));
 a.tick(54-a.S.age);send(1);assert.equal(remote.gongs.length,0);assert.equal(emitter.gongs.length,0);
 a.key('Escape');a.tick(16);assert.equal(a.S.age,54);a.key('Escape');
 assert.equal(a.S.age,55);assert.equal(emitter.gongs.length,1);
 a.tick(3);send(2);send(2);send(3);assert.equal(remote.gongs.length,1);
 a.tick(34);send(4);assert.equal(a.S.phase,'fight');assert.equal(guest.S.phase,'fight');
 assert.equal(remote.gongs.length,1);assert.equal(emitter.gongs.length,1);
 assert.equal(emitter.gongDecodes,1);assert.equal(remote.gongDecodes,1);
 pass('one gong on frame 55 after pause, one on guest even across skipped and repeated packets');
 a.key('KeyO');a.tick(18);
 const snapshot=a.app.NetFrames.pack(a.S,10,a.S.game.events);
 dispatch('frame',snapshot);dispatch('frame',snapshot);
 assert.equal(emitter.voices.length,1);assert.equal(remote.voices.length,1);
 dispatch('frame',a.app.NetFrames.pack(a.S,11,[{type:'fire',i:1,x:840,y:121}]));
 assert.equal(remote.voices.length,1);
 guest.key('KeyM');dispatch('frame',a.app.NetFrames.pack(a.S,12,a.S.game.events));
 assert.equal(remote.voices.length,1);assert.equal(a.S.mute,false);
 pass('LAN host and guest hear one matching meow, repeated snapshots and local mute stay silent');
 const signal=sound(),intro=await host({audio:signal.audio,html});
 intro.F.mode(2);intro.key('Enter');await next();intro.key('KeyM');intro.tick(95);
 assert.equal(signal.gongs.length,0);intro.key('KeyM');intro.tick(10);
 assert.equal(signal.gongs.length,0);intro.S.game.clock=1;intro.tick(220);
 assert.equal(intro.S.round,2);assert.equal(signal.gongs.length,1);assert.equal(signal.gongDecodes,1);
 pass('muted start stays silent, no late gong on unmute, next round plays once');
 if(html){
  const local=sound(),c=await host({html,paint:true,audio:local.audio,mobile:true});
  c.image();assert.ok(!c.S.items.some(b=>b.name==='stage'||b.name==='stagePrev'));
  c.click('mode3');await next();
  assert.equal(c.app.Music.info().state,'playing');assert.deepEqual(local.decoded,[3]);
  approx(local.plays[0].loopEnd,.24+lengths[3]);
  c.click('stage');assert.equal(c.S.stage,1);c.click('stagePrev');assert.equal(c.S.stage,0);c.click('mode0');
  c.click('music');await next();assert.equal(c.S.overlay,'music');
  for(let i of [1,2,0]){
   c.click('disc'+i);await next();assert.equal(c.app.Music.info().id,i);assert.equal(c.app.Music.info().state,'playing')
  }
  c.click('scrub');approx(c.app.Music.info().at,(357.5-175)/362*60);
  c.click('pin');c.click('louder');c.click('quieter');c.click('vol4');assert.equal(c.S.music,5);
  c.click('master');assert.equal(c.app.Music.info().state,'paused');c.click('master');c.click('close');
  await next();
  assert.equal(c.app.Music.info().id,3);
  c.click('start');await next();c.click('pause');c.click('music');await next();c.click('close');assert.equal(c.S.overlay,'pause');
  c.click('pause0');assert.equal(c.S.overlay,null);assert.equal(c.app.Music.info().state,'playing');
  assert.deepEqual(local.fetches,[]);assert.deepEqual(local.decoded,[3,0,1,2,0,3,0]);
  pass('all embedded files byte-identical, complete touch path and pause menu')
 }
 console.log(count+' music tests passed')
})().catch(e=>{console.error(e);process.exitCode=1});
