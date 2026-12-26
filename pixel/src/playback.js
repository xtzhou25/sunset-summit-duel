'use strict';
// iPhone's Ring/Silent switch applies to ambient Web Audio, not media playback.
// Don't touch the OS volume, request a microphone, or take audio focus at page load.
const GamePlayback=(()=>{
 const nav=window.navigator||{};
 const ios=/iPad|iPhone|iPod/.test((nav.userAgent||'')+' '+(nav.platform||''))||
  (nav.platform==='MacIntel'&&nav.maxTouchPoints>1);
 let owned=null,previous='auto',carrier=null;
 function release(){
  if(carrier)carrier.pause();
  if(!owned)return;
  // Don't overwrite a session that another component has already changed.
  try{if(owned.type==='playback')owned.type=previous}catch{}
  owned=null
 }
 function request(gesture=true){
  if(!ios||document.hidden)return;
  try{
   const session=nav.audioSession;
   if(session){
    if(session.type==='play-and-record'||session.type==='playback')return;
    const before=session.type||'auto';
    session.type='playback';
    if(session.type==='playback'){
     owned=session;previous=before;
     if(carrier)carrier.pause();
     return
    }
   }
  }catch{}
  // Older iOS has no Audio Session API. A silent PCM media element routes
  // Web Audio through media playback too. Keep it local and foreground-only.
  if(!gesture||!window.Audio)return;
  try{
   if(!carrier){
    const el=new window.Audio();
    el.loop=true;el.playsInline=true;el.disableRemotePlayback=true;
    // Mono 8-bit PCM, 8 kHz, 1 s. Unsigned 8-bit silence is 128.
    const header='RIFF\x64\x1f\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x40\x1f\0\0';
    el.src='data:audio/wav;base64,'+btoa(header+'\x80'.repeat(8000));
    carrier=el
   }
   if(carrier.paused)carrier.play()?.catch(()=>{})
  }catch{}
 }
 // Godot owns the classic game's mixer. The web shell forwards gestures,
 // and Godot reports both the saved preference and changes to the mute button.
 function bindClassic(){
  if(!ios)return;
  let muted=true,used=false;
  const engage=e=>{
   if(e.repeat||e.metaKey||e.altKey||e.ctrlKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;
   used=true;if(!muted)request()
  };
  window.duelSetMuted=value=>{
   muted=value;
   if(muted)release();else if(used)request()
  };
  const canvas=document.getElementById('canvas');
  for(const type of ['pointerdown','pointerup'])canvas.addEventListener(type,engage,true);
  window.addEventListener('keydown',engage,true);
  const restore=()=>{if(!muted&&used)request(false)};
  for(const type of ['blur','pagehide'])window.addEventListener(type,release);
  for(const type of ['focus','pageshow'])window.addEventListener(type,restore);
  document.addEventListener('visibilitychange',()=>document.hidden?release():restore())
 }
 return {request,release,bindClassic}
})();
