'use strict';
// Effects and music share one Web Audio context, with separate gain stages.
const FX=(()=>{
 let ctx,out,noise,meow,gong,enabled=true,foreground=true;
 function running(){
  if(!enabled||!foreground||document.hidden||ctx.state!=='running')return;
  GamePlayback.request(false);
  Music.attach(ctx)
 }
 function arm(gesture=true){
  if(!enabled||!foreground||document.hidden)return;
  try{
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   // A blocked autoplay attempt must not interrupt another app's media session.
   if(gesture)GamePlayback.request();
   if(!ctx){
    ctx=new C();ctx.onstatechange=running;
    out=ctx.createGain();out.gain.value=.38;out.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*.55,ctx.sampleRate);let arr=noise.getChannelData(0);
    for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
    // Decode once, off the combat path. Never play a late cue after a missed shot.
    decodeGameSound(ctx,'meow','wav').then(b=>{meow=b}).catch(()=>{});
    decodeGameSound(ctx,'gong','wav').then(b=>{gong=b}).catch(()=>{})
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
   if(!gesture&&ctx.state==='running')running();else Music.attach(ctx);
  }catch{if(!ctx)GamePlayback.release()}
 }
 function update(){
  if(out)out.gain.value=enabled&&foreground ? .38 : 0;
  if(!enabled||!foreground)GamePlayback.release()
 }
 function mute(muted){
  const wasMuted=!enabled;
  enabled=!muted;update();
  if(wasMuted&&enabled)arm()
 }
 function focus(active){
  foreground=active;update();
  if(active&&ctx)arm(false)
 }
 function sample(buffer,pan,volume){
  const node=ctx.createBufferSource(),level=ctx.createGain();
  node.buffer=buffer;level.gain.value=volume;
  let speaker;
  node.connect(level);
  if(ctx.createStereoPanner){
   speaker=ctx.createStereoPanner();speaker.pan.value=pan*.75;level.connect(speaker);speaker.connect(out)
  }else level.connect(out);
  node.onended=()=>{node.disconnect();level.disconnect();speaker?.disconnect()};
  node.start(ctx.currentTime)
 }
 function pulse(from,to,len,vol,delay=0,shape='square',pan=0){
  if(!enabled||!ctx||ctx.state!=='running')return;
  const t=ctx.currentTime+delay,gain=ctx.createGain();
  let o,target;
  if(shape==='noise'){
   o=ctx.createBufferSource();o.buffer=noise;target=ctx.createBiquadFilter();target.type='bandpass';target.Q.value=.77;o.connect(target);
  }else{o=ctx.createOscillator();o.type=shape;target=o}
  target.frequency.setValueAtTime(from,t);target.frequency.exponentialRampToValueAtTime(to,t+len);target.connect(gain);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(vol,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
  if(ctx.createStereoPanner&&pan){let s=ctx.createStereoPanner();s.pan.value=pan;gain.connect(s);s.connect(out)}else gain.connect(out);
  o.start(t);o.stop(t+len+.005)
 }
 function play(type,id=0,x=640){
  if(!enabled||!foreground||document.hidden||!ctx||ctx.state!=='running')return;
  Music.duck(type,id);
  const pan=(x/640-1)*.52;
  const noise=(a,b,l,v,d=0)=>pulse(a,b,l,v,d,'noise',pan),tone=(a,b,l,v=.16,d=0,s='square')=>pulse(a,b,l,v,d,s,pan);
  switch(type){
   case 'pick':tone(670,1070+55*id,.074,.13);tone(1150,1390,.044,.07,.035);break;
   case 'go':tone(235,1190,.2,.18);noise(900,5000,.2,.19);tone(1380,840,.11,.12,.12);break;
   case 'cancel':tone(474,190,.1,.10);break;
   case 'wait':tone(165,120,.1,.15);break;
   case 'round':
    if(gong)sample(gong,0,.74);
    else{tone(1160,1110,.38,.31,0,'sine');tone(2110,1990,.3,.1,0,'sine')}
    break;
   case 'jump':tone(164,570,.15,.11,0,'triangle');break;
   case 'airJump':tone(418,1210,.14,.12,0,'triangle');tone(1260,1900,.18,.065,.046,'sine');noise(5300,1150,.11,.1);break;
   case 'dash':noise(6000,180,.18,.43);break;
   case 'land':noise(670,88,.12,.35);break;
   case 'swish':noise(450,5600,id?.16:.09,id?.28:.19);break;
   case 'block':noise(1700,550,.18,.67);tone(670,260,.11,.18);break;
   case 'parry':case 'clash':noise(7900,1700,.16,.56);tone(1650,1830,.36,.36,0,'sine');tone(3200,2730,.24,.10,0,'sine');break;
   case 'hit':{
    const strong=id>10;noise(strong?3300:6300,370,strong?.32:.17,.95);
    tone(strong?260:370,43,strong?.29:.19,.8,0,'triangle');tone(164,45,.12,strong?.23:.13,.018);
    if(strong)noise(950,120,.31,.84,.036);break}
   case 'fire':
    if(id===0){
     if(meow){
      sample(meow,pan,.89);tone(820,1610,.095,.09,0,'triangle');tone(1670,2280,.09,.055,.055,'square')
     }else{tone(570,965,.12,.19,0,'triangle');tone(870,267,.28,.2,.088,'sawtooth')}
    }
    if(id===1){tone(404,1660,.28,.23,0,'triangle');tone(630,2300,.19,.12,.09)}
    if(id===3){tone(220,750,.17,.3,.02,'sine');tone(360,1240,.16,.26,.12,'sine')}
    if(id===4){tone(1310,165,.5,.26,0,'triangle');noise(2200,560,.5,.26)}
    break;
   case 'seal':tone(360,1240,.32,.17,0,'triangle');noise(620,5100,.28,.17);break;
   case 'charm':tone(1460,430,.43,.2,0,'sine');noise(7200,1500,.24,.19);break;
   case 'encore':noise(400,11000,.42,.56);tone(100,1060,.39,.25,0,'sawtooth');break;
   case 'ko':noise(2260,80,.54,.96);tone(168,32,.59,.94,0,'triangle');tone(300,45,.52,.19,.11,'sawtooth');break;
   case 'win':for(let i=0;i<6;i++)noise(680+i*290,6500,.48,.46,i*.119);tone(420,1460,.42,.14,0,'triangle');break;
  }
 }
 return {arm,play,mute,focus}
})();
