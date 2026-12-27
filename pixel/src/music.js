'use strict';
// Game music. Frames refer to the 48 kHz masters, not an MP3 frame count.
// Each web edit contains audio from both sides of the seam (the last
// 240 ms before the start and the first 240 ms after the end). Playback is always
// inside that region so neither encoder padding nor a JS timer enters the rhythm.
// The start gong, meow cue and music loops use the same decoder in the site and the offline game.
async function readGameSound(key,extension,signal){
  const path=window.BUNDLE?.[key]||'assets/'+key+'.'+extension;
  if(path.startsWith('data:')){
   const raw=atob(path.slice(path.indexOf(',')+1)),buf=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);
   return buf.buffer
  }
  const res=await window.fetch(path,{signal,credentials:'omit'});
  if(!res.ok)throw Error('Audio '+res.status);
  return res.arrayBuffer()
}
async function decodeGameSound(ctx,key,extension,signal,cache){
  const bytes=(cache&&await cache[key])||await readGameSound(key,extension,signal);
  if(signal?.aborted)return null;
  // decodeAudioData takes ownership of its input. Keep only a compressed menu copy
  // between visits, instead of retaining another 34 MiB mono PCM buffer in combat.
  if(cache)cache[key]=bytes;
  return new Promise((resolve,reject)=>ctx.decodeAudioData(cache?bytes.slice(0):bytes,resolve,reject))
}
const Music=(()=>{
 const tracks=[
  {name:'落日跳跳糖',bpm:160,frames:2880000,color:'#ffd15c'},
  {name:'蓝莓汽水拳',bpm:144,frames:2880000,color:'#63edff'},
  {name:'午夜星糖雨',bpm:176,frames:3141818,color:'#ff86cb'}
 ];
 // MIRUGUMI is separate from the three records that can be pinned to a stage.
 const menu=tracks.length,menuCache={};
 const loops=[...tracks,{name:'MIRUGUMI',bpm:135,frames:8874667}];
 // Fetch compressed bytes during loading without opening an audio session.
 function preloadMenu(){
  menuCache.menu??=readGameSound('menu','mp3').catch(()=>null)
 }
 const duration=id=>loops[id].frames/48000;
 const slots={menu:{id:menu,at:0},battle:{id:-1,at:0},preview:{id:-1,at:0}};
 const levels=[0,.095,.155,.235,.34,.50];
 let ctx,level,ducker,source=null,loaded=null,pending=null,failed=-1,playing=false,volume=3,mode='battle';
 const selected=()=>slots[mode].id;
 function position(){
  if(!source)return slots[mode].at;
  return Math.max(0,ctx.currentTime-source.time+source.from)%duration(source.id)
 }
 function stop(){
  if(!source)return;
  const now=ctx.currentTime,old=source;
  slots[old.mode].at=position();source=null;
  const g=old.fade.gain;
  g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+.045);
  old.node.stop(now+.05)
 }
 function attach(context){
  if(ctx){if(!source&&playing)queueMicrotask(reconcile);return}
  ctx=context;level=ctx.createGain();ducker=ctx.createGain();
  level.gain.value=0;ducker.connect(level);level.connect(ctx.destination);
  // Let the input handler choose the screen before starting a decoded loop.
  queueMicrotask(reconcile)
 }
 function seek(ratio){
  if(mode!=='preview'||selected()<0||!Number.isFinite(ratio))return;
  stop();
  slots.preview.at=Math.max(0,Math.min(.9999,ratio))*duration(selected());
  reconcile()
 }
 // Fetch only the active track. The standalone HTML also works from file:// with no fetch.
 async function decode(id,signal){
  const buffer=await decodeGameSound(ctx,id===menu?'menu':'track'+id,'mp3',signal,id===menu?menuCache:null);
  if(!buffer)return null;
  const len=duration(id),excess=buffer.duration-len-.48;
  if(!Number.isFinite(excess)||excess<-.008||excess>.09)throw Error('Audio duration');
  // Engines that expose the full Xing/LAME padding retain 1105 leading samples.
  const start=.24+(excess>.020?1105/48000:0);
  return {id,buffer,start}
 }
 function prepare(id){
  if(!ctx||id<0||pending?.id===id)return;
  if(pending){pending.abort?.abort();pending=null}
  if(loaded?.id===id)return;
  if(loaded?.id===menu)loaded=null;
  const req=pending={id,abort:typeof AbortController==='function'?new AbortController():null};
  failed=-1;
  decode(id,req.abort?.signal).then(result=>{
   if(pending!==req||!result)return;
   loaded=result;pending=null;reconcile()
  }).catch(()=>{
   if(pending===req){if(id===menu)delete menuCache.menu;failed=id;pending=null}
  })
 }
 function reconcile(){
  const id=selected();
  if(source&&(!playing||source.id!==id||source.mode!==mode))stop();
  if(!ctx)return;
  const now=ctx.currentTime;
  const target=levels[volume]*(mode==='preview'?1.5:1);
  level.gain.setTargetAtTime(target,now,.023);
  if(!playing||id<0||source)return;
  if(loaded?.id!==id){if(failed!==id)prepare(id);return}
  // A suspended context can decode the entire song while it waits for a gesture.
  if(mode==='menu'&&ctx.state!=='running')return;
  const node=ctx.createBufferSource(),fade=ctx.createGain(),from=slots[mode].at;
  node.buffer=loaded.buffer;node.loop=true;node.loopStart=loaded.start;node.loopEnd=loaded.start+duration(id);
  node.connect(fade);fade.connect(ducker);
  fade.gain.setValueAtTime(0,now);fade.gain.linearRampToValueAtTime(1,now+(mode==='menu'?.064:.045));
  node.onended=()=>{node.disconnect();fade.disconnect()};
  node.start(now,loaded.start+from);
  source={node,fade,from,id,mode,time:now}
 }
 function set(kind,id,audible,value){
  // Playheads stay on this device. A new match starts fresh, the menu resumes.
  if(kind!==mode||id!==selected())stop();
  mode=kind;
  const slot=slots[kind];
  if(slot.id!==id){slot.id=id;slot.at=0}
  if(kind!=='preview'){slots.preview.id=-1;slots.preview.at=0}
  if(kind==='menu'){slots.battle.id=-1;slots.battle.at=0}
  const wasPlaying=playing;volume=value;playing=!!(id>=0&&audible&&volume);
  if(!wasPlaying&&playing)failed=-1;
  if(pending&&pending.id!==id){pending.abort?.abort();pending=null}
  reconcile()
 }
 function duck(event,value){
  if(!source||mode!=='battle')return;
  const ko=event==='ko',strong=event==='hit'&&value>10,meow=event==='fire'&&value===0;
  if(!(ko||strong||meow||event==='parry'||event==='encore'||event==='charm'||event==='round'))return;
  const g=ducker.gain,t=ctx.currentTime;
  g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);
  g.linearRampToValueAtTime(ko?.35:strong?.63:.72,t+.017);
  g.setTargetAtTime(1,t+(ko?.29:meow||event==='round'?.23:.085),ko?.19:.085)
 }
 function info(){
  return {id:selected(),state:failed===selected()&&failed>=0?'error':!playing?'paused':!ctx?'unsupported':
    ctx.state!=='running'?'suspended':source?'playing':'loading',at:position()}
 }
 return {tracks,menu,duration,attach,preloadMenu,prepare,set,seek,duck,info}
})();
