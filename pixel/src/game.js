'use strict';
(()=>{
 const $=id=>document.getElementById(id),canvas=$('arena');
 const {cast,W,H,FLOOR,clamp}=Duel,rand=n=>Math.floor(Math.random()*n),wrap=(a,n)=>(a%n+n)%n;
 const option=(name,def)=>{try{const v=localStorage.getItem('sunset-pixel.v1.'+name);return v==null?def:JSON.parse(v)}catch{return def}};
 const save=(name,val)=>{try{localStorage.setItem('sunset-pixel.v1.'+name,JSON.stringify(val))}catch{}};
 const choice=(key,def,min,max)=>{const n=option(key,def);return Number.isInteger(n)&&n>=min&&n<=max?n:def};
 const S={
  phase:'menu',overlay:null,net:null,lobby:false,pointer:{x:-20,y:-20},items:[],time:0,age:0,side:0,next:[1,0],mode:0,
  music:choice('music',3,0,5),fixed:choice('fixed',-1,-1,2),disc:0,preview:false,
  mute:option('mute',false),reduced:option('reduced',matchMedia('(prefers-reduced-motion: reduce)').matches),
  skins:cast.map((_,id)=>choice('skin'+id,0,0,Wardrobe.names.length-1)),skinDraft:0,skinSide:0,skinPose:0,
  page:0,sweets:false,option:0,stage:0,arena:0,level:1,dummy:0,touch:matchMedia('(pointer: coarse)').matches,boxes:false,
  held:[{},{}],pads:[['dash',302,611,46,'冲刺'],['punch',967,608,50,'拳'],['kick',1077,598,49,'踢'],['heavy',1011,494,48,'重拳'],['spin',1121,479,47,'回旋'],['cast',1190,574,52,'专属']],
  joy:null,game:null,round:1,wins:[0,0],grey:[100,100],wait:[0,0],fx:[],shake:0,light:0,encore:0,encoreSide:0,leg:0,tour:[],totals:[],notice:null
 };
 FX.mute(S.mute);
 const keys=new Map(),points=new Map(),pads=[new Set(),new Set()];
 let edges=[{},{}],actions=[[],[]],tap=[{},{}],lastActive=0,ready=false,touchJoy=null,prior=null,paint=true;
 const active=()=>S.phase==='fight'||S.phase==='count';
 function change(phase){S.phase=phase;S.age=0;S.overlay=null;prior=null;release();paint=true;refreshPad()}
 let blurred=false;
 const battleTrack=()=>S.fixed>=0?S.fixed:S.phase==='menu'?S.stage:S.arena;
 function score(){
  const preview=S.overlay==='music',battle=active()||S.phase==='finish';
  Music.set(preview?'preview':'battle',preview?S.disc:battle?battleTrack():-1,
    !S.mute&&!blurred&&!document.hidden&&(preview?S.preview:!S.overlay),S.music)
 }
 function refreshPad(){
  score();
  document.body.classList.toggle('play',!!(active()&&!S.overlay&&S.touch));
  canvas.setAttribute('aria-label',S.overlay?({help:'操作说明',pause:'暂停',book:'应援图鉴',skins:cast[S.next[S.skinSide]].name+'，皮肤 '+Wardrobe.names[S.skinDraft]+'，左右选择，上下换动作，回车确定',music:'对战唱片 · '+Music.tracks[S.disc].name+'，回车试听，上下换曲，左右音量'}[S.overlay])+'，Esc 返回':
     S.phase==='menu'?'决战日不落之巅 '+Duel.version+'。A D 选择，Tab 换边，C 选择皮肤，回车对战。按 N 进入局域网，H 查看操作，V 试听对战音乐。':
     S.phase==='result'?'比赛结束。回车继续，Esc 返回选角。':
     (S.net?'局域网 '+(S.net.side?'客机':'房主')+' · ':'')+cast[S.next[0]].name+' 对阵 '+cast[S.next[1]].name+'，Esc 暂停');
 }
 function release(){
  keys.clear();points.clear();pads.forEach(p=>p.clear());edges=[{},{}];actions=[[],[]];tap=[{},{}];S.held=[{},{}];touchJoy=null;S.joy=null;
  document.querySelectorAll('#pad button').forEach(b=>b.classList.remove('press'));
 }
 const blink=(k=0)=>{FX.play('pick',k);paint=true};
 function total(){return {hits:0,blocks:0,best:0,breaks:0,skill:0,perfect:0,maxChain:0}}
 function summate(stats,n){
  for(const k in stats)stats[k]=['best','maxChain'].includes(k)?Math.max(stats[k],n[k]):stats[k]+n[k];
 }
 function round(skip=false){
  // Only solo CPU rounds draw independently. Never overwrite the manual stage
  // used by practice, local versus, the tour and the room host.
  S.arena=S.mode===0?rand(3):(S.stage+S.leg)%3;
  S.game=Duel.make(S.next[0],S.next[1],{practice:S.mode===3,seed:rand(0x7fffffff),level:S.level});
  if(S.mode===3&&S.next[0]===2){S.game.p[0].x=465;S.game.p[1].x=815}
  S.grey=[100,100];S.wait=[0,0];S.fx=[];S.shake=S.light=S.encore=0;
  change(skip?'fight':'count');if(skip)S.age=180;
  if(S.net){client.round=S.round;client.resetInput()}
 }
 function commence(){
  S.round=1;S.wins=[0,0];S.totals=[total(),total()];
  if(S.mode===1)S.next[1]=S.tour[S.leg];
  round();FX.play('go')
 }
 // In LAN only the host advances Duel. The guest streams its local controls and
 // renders authoritative tick snapshots, including every one-shot hit event.
 let client=null,serial=0,received=0,oldMode=0,queuedFX=[],pingMs=null;
 function rememberSkin(id,skin){
  S.skins[id]=Wardrobe.valid(skin);save('skin'+id,S.skins[id])
 }
 function openLAN(){
  if(client||S.phase!=='menu')return;
  blink(2);release();pingMs=null;oldMode=S.mode;S.lobby=true;
  try{client=LanUI.open(networkEvent,S.stage,type=>{FX.arm();display.gesture(type)},S.skins,rememberSkin)}
  catch(e){S.lobby=false;client=null;S.notice={text:'浏览器暂不支持联机，请使用 Chrome 或 Edge',until:S.time+240}}
 }
 function sendState(force=false){
  if(!S.net||S.net.side||!client?.playing)return;
  if(!force&&!queuedFX.length&&S.time%2)return;
  const frame=NetFrames.pack(S,++serial,queuedFX);
  if(client.snapshot(frame,force||queuedFX.length>0))queuedFX=[]
 }
 function remotePause(paused){
  if(!active()||!S.net)return;
  if(paused&&!S.overlay)F.panel('pause');
  if(!paused&&S.overlay){S.overlay=prior=null;release();refreshPad();paint=true}
  client.resetInput()
 }
 function applyState(packet){
  if(!S.net?.side)return;
  const data=NetFrames.unpack(packet,received);if(!data)return;
  received=data.serial;
  if(S.round!==data.round){
   S.round=data.round;client.round=data.round;client.resetInput();S.fx=[];S.shake=S.light=S.encore=0;
   S.game=Duel.make(...S.next)
  }
  const g=S.game;
  if(S.phase!==data.phase){
   change(data.phase);
   if(data.phase==='finish')FX.play('ko');
   if(data.phase==='count')FX.play('go');
   if(data.phase==='result')client.finish(data.winner)
  }
  S.age=data.age;S.wins=data.wins;S.grey=data.grey;S.totals=data.totals;
  g.shots=data.shots;g.clock=data.clock;g.tick=data.tick;g.winner=data.winner;g.reason=data.reason;
  for(let i=0;i<2;i++)Object.assign(g.p[i],data.p[i]);
  if(!!S.overlay!==data.paused)remotePause(data.paused);
  g.events=data.events;cues();g.events=[];paint=true
 }
 function networkEvent(ev,p){
  switch(ev){
   case 'begin':
    S.lobby=false;S.net={side:p.side,names:p.names,skins:p.skins||[0,0],ms:pingMs,votes:[false,false]};
    S.next=p.ids;S.stage=p.stage;S.mode=4;S.leg=0;S.side=p.side;S.notice=null;
    serial=received=0;queuedFX=[];commence();sendState(true);break;
   case 'status':
    if(S.net&&p.type!=='info'){S.notice={text:p.status,until:S.time+216};paint=true}
    break;
   case 'frame':applyState(p);break;
   case 'ping':pingMs=Math.max(1,Math.round(pingMs===null?p:pingMs*.7+.3*p));if(S.net)S.net.ms=pingMs;break;
   case 'pause':remotePause(p);sendState(true);break;
   case 'vote':if(S.net){S.net.votes=p;paint=true}break;
   case 'end':
    S.lobby=p.stay;S.net=null;S.notice=null;S.mode=oldMode;S.game=null;S.side=0;S.leg=0;S.fx=[];
    S.shake=S.light=S.encore=0;
    if(!p.stay)client=null;
    change('menu');break
  }
 }
 function guestTick(){
  if(S.overlay)return;
  effects();aggregate();
  if(S.phase==='fight')client.sendInput(cmd(0))
 }
 const F={
  lan:openLAN,
  classic(){if(window.EDITION_PICKER)window.location.assign(window.EDITION_PICKER('classic'))},
  mode(n){S.mode=wrap(n,4);S.side=0;blink(n)},
  side(i){S.side=i;blink(i)},
  pick(n){
   if(n===S.next[1-S.side])S.next[1-S.side]=S.next[S.side];
   S.next[S.side]=n;blink(n)
  },
  skins(side){
   S.skinSide=side;S.skinDraft=S.skins[S.next[side]];S.skinPose=0;
   F.panel('skins')
  },
  trySkin(n){S.skinDraft=wrap(n,Wardrobe.names.length);refreshPad();blink(S.skinDraft)},
  pose(n){S.skinPose=wrap(n,3);blink(S.skinPose)},
  applySkin(){
   const id=S.next[S.skinSide];
   rememberSkin(id,S.skinDraft);
   S.overlay=null;release();refreshPad();blink(id)
  },
  random(){
   const pool=cast.map((_,i)=>i).filter(i=>!S.next.includes(i));S.next[1]=pool[rand(pool.length)];blink(S.next[1])
  },
  stage(d){if(S.mode===0)return;S.stage=wrap(S.stage+d,3);blink(S.stage)},
  setting(d){if(S.mode===2)return;const field=S.mode===3?'dummy':'level';S[field]=wrap(S[field]+d,3);blink(S[field])},
  train(){S.mode=3;S.side=0;S.dummy=0;S.boxes=false;F.pick(S.page);F.start()},
  look(){S.sweets=!S.sweets;blink(S.page)},
  browse(d){S.page=wrap(S.page+d,cast.length);blink(S.page)},
  mute(){S.mute=!S.mute;FX.mute(S.mute);save('mute',S.mute);score();if(!S.mute)blink();paint=true},
  volume(step){
   S.music=clamp(S.music+step,0,5);save('music',S.music);
   score();paint=true
  },
  listen(i){
   S.preview=S.disc!==i||!S.preview||Music.info().state==='error';
   S.disc=i;
   if(S.preview&&Music.info().state==='error')Music.prepare(i);
   refreshPad();paint=true
  },
  seek(ratio){Music.seek(ratio);paint=true},
  pin(){S.fixed=S.fixed===S.disc?-1:S.disc;save('fixed',S.fixed);score();blink(S.disc)},
  follow(){S.fixed=-1;save('fixed',-1);score();blink()},
  reduce(){S.reduced=!S.reduced;save('reduced',S.reduced);blink()},
  full(){display.toggleFull()},
  layout(){display.toggleLayout();paint=true},
  panel(name){
   if(name==='music'){S.disc=battleTrack();S.preview=true}
   if(name==='book')S.page=S.next[S.side];
   if(name==='pause')S.option=0;
   prior=S.overlay==='pause'?'pause':null;S.overlay=name;release();refreshPad();blink()
  },
  close(){if(S.net&&S.overlay==='pause'){client.pause(false);return}S.overlay=prior;prior=null;release();refreshPad();paint=true;FX.play('cancel')},
  pause(){if(active()&&!S.overlay){if(S.net)client.pause(true);else F.panel('pause')}},
  boxes(){S.boxes=!S.boxes;blink()},
  retry(){if(S.net){client.leave(true,'已退出对战');return}if(S.mode===3){round(true);blink()}else commence()},
  home(){
   if(S.net){client.leave(S.phase==='result','已离开房间');return}
   change('menu');S.side=0;S.game=null;S.fx=[];S.leg=0;FX.play('cancel')
  },
  start(){
   if(S.mode===1){
    const others=cast.map((_,i)=>i).filter(i=>!S.next.includes(i));
    for(let i=others.length-1;i>0;i--){let j=rand(i+1);[others[j],others[i]]=[others[i],others[j]]}
    S.tour=[S.next[1],...others]
   }
   S.leg=0;commence()
  },
  after(){
   if(S.net){client.again();return}
   if(S.mode===1&&S.wins[0]>S.wins[1]){
    if(S.leg===3){F.start();return}
    S.leg++
   }
   commence()
  }
 };
 function down(i,k){
  if(k==='left'||k==='right'){
   if(S.time-(tap[i][k]??-Infinity)<=13){edges[i].dash=true;tap[i][k]=-Infinity}
   else tap[i][k]=S.time;
  }
  // Preserve tap order even if all three combo inputs land between animation frames.
  if(['punch','kick','heavy','spin','cast'].includes(k)){
   if(actions[i].length<4)actions[i].push(k);
  }else edges[i][k]=true;
 }
 function aggregate(){
  const a=[{},{}];
  for(let [i,k] of keys.values())a[i][k]=true;
  for(let obj of points.values())if(obj.key)a[0][obj.key]=true;
  if(S.joy){
   let {dx,dy}=S.joy;a[0].left=dx< -18;a[0].right=dx>18;a[0].low=dy>20;
  }
  for(let i=0;i<2;i++)for(let k of pads[i])a[i][k]=true;
  S.held=a
 }
 function cmd(i){
  let t=edges[i],h=S.held[i];edges[i]={};
  if(actions[i].length)t[actions[i].shift()]=true;
  return {m:Number(!!(h.right||t.right))-Number(!!(h.left||t.left)),jump:!!t.jump,low:!!(h.low||t.low),
     punch:!!t.punch,kick:!!t.kick,heavy:!!t.heavy,spin:!!t.spin,cast:!!t.cast,dash:!!t.dash}
 }
 const p1={KeyA:'left',KeyD:'right',KeyS:'low',KeyW:'jump',Space:'jump',KeyJ:'punch',KeyK:'kick',KeyL:'heavy',KeyI:'spin',KeyO:'cast',ShiftLeft:'dash',ShiftRight:'dash'};
 const p2={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'low',ArrowUp:'jump'};
 for(let n=0;n<6;n++)p2['Digit'+n]=p2['Numpad'+n]=['dash','punch','kick','heavy','spin','cast'][n];
 function uiKey(key){
  const ok=key==='Enter'||key==='NumpadEnter'||key==='Space';
  const left=key==='ArrowLeft'||key==='KeyA',right=key==='ArrowRight'||key==='KeyD',up=key==='ArrowUp'||key==='KeyW',dn=key==='ArrowDown'||key==='KeyS';
  if(key==='KeyM'){F.mute();return}
  if(key==='KeyF'){F.full();return}
  if(key==='KeyV'&&(!S.overlay&&S.phase==='menu'||S.overlay==='pause')){F.panel('music');return}
  if(S.overlay){
   if(key==='Escape'||key==='Backspace'){F.close();return}
   if(S.overlay==='skins'){
    if(left||right)F.trySkin(S.skinDraft+(left?-1:1));
    else if(up||dn)F.pose(S.skinPose+(up?-1:1));
    else if(ok)F.applySkin();
    else if(key==='KeyC')F.close();
    else if(/^(Digit|Numpad)[0-3]$/.test(key))F.trySkin(+key.at(-1))
   }else if(S.overlay==='music'){
    if(up||dn)F.listen(wrap(S.disc+(up?-1:1),3));
    else if(left||right)F.volume(right?1:-1);
    else if(ok)F.listen(S.disc);
    else if(key==='KeyT')F.pin();
    else if(key==='KeyV')F.close();
   }else if(S.overlay==='pause'){
    if(up||dn){S.option=wrap(S.option+(up?-1:1),4);blink(S.option)}
    if(ok)[F.close,F.retry,()=>F.panel('help'),F.home][S.option]();
    if(key==='KeyH')F.panel('help');
   }else if(S.overlay==='book'&&(key==='Tab'||up||dn))F.look();
   else if(S.overlay==='book'&&(left||right))F.browse(left?-1:1);
   else if(S.overlay==='book'&&key==='KeyT')F.train();
   else if(ok||key==='KeyH'||key==='KeyG')F.close();
   return
  }
  if(S.phase==='menu'){
   if(key==='KeyN')F.lan();else if(key==='KeyC')F.skins(S.side);else if(ok)F.start();else if(left||right)F.pick(wrap(S.next[S.side]+(left?-1:1),5));
   else if(up||dn)F.mode(S.mode+(up?-1:1));
   else if(key==='Tab')F.side(1-S.side);else if(key==='KeyR')F.random();
   else if(key==='KeyQ'||key==='KeyE')F.stage(key==='KeyQ'?-1:1);else if(key==='KeyT')F.setting(1);
   else if(key==='KeyH')F.panel('help');else if(key==='KeyG')F.panel('book');
   else if(/^Digit[1-5]$/.test(key))F.pick(+key.at(-1)-1)
  }else if(S.phase==='result'){
   if(ok)F.after();else if(key==='Escape'||key==='Backspace')F.home()
  }else if(active()){
   if(key==='Escape'||key==='KeyP')F.pause();
   if(key==='KeyH'){F.pause();if(!S.net||S.overlay==='pause')F.panel('help')}
   if(S.mode===3){
    if(key==='KeyB')F.boxes();if(key==='KeyR')F.retry();if(key==='KeyT')F.setting(1)
   }
   if(!S.net&&key==='Enter'&&S.phase==='count')S.age=84
  }else if(!S.net&&S.phase==='finish'&&ok)S.age=124
 }
 window.addEventListener('keydown',e=>{
  if(!ready||S.lobby||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  let key=e.code;if(!p1[key]&&!p2[key]&&!/^(Tab|Space|Escape|Backspace|NumpadEnter|Enter|Key[MHFPGRQETBNVC])$/.test(key))return;
  e.preventDefault();if(e.repeat)return;FX.arm();
  if(active()&&!S.overlay&&(p1[key]||p2[key])){
   const i=p2[key]&&S.mode===2?1:0,k=p1[key]||p2[key];
   keys.set(key,[i,k]);if(S.phase==='fight'||S.age>75)down(i,k)
  }else uiKey(key);
  paint=true
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 function blur(){blurred=true;FX.focus(false);score();release();if(S.net){client?.sendInput({m:0});return}if(active()&&!S.overlay)F.pause()}
 window.addEventListener('blur',blur);
 function focus(){if(document.hidden)return;blurred=false;FX.focus(true);score()}
 window.addEventListener('focus',focus);
 window.addEventListener('pagehide',blur);
 window.addEventListener('pageshow',focus);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();else focus()});
 const homePads=S.pads;
 const display=PixelDisplay.mount(window,document,(next,reset)=>{
  if(reset){
   release();S.pointer={x:-100,y:-100};
   if(S.net?.side)client?.sendInput({m:0})
  }
  if(S.extra!==next.extra){
   S.extra=next.extra;
   const span=W+2*S.extra;
   if(canvas.width!==span)canvas.width=span;
   const shift=Math.round(S.extra*.84);
   S.pads=homePads.map(([k,x,y,r,name])=>[k,x+(x<640?-shift:shift),y,r,name]);
   S.stickX=140-shift
  }
  S.display=next;S.touch=next.mobile;
  refreshPad();paint=true
 },text=>{S.notice={text,until:S.time+155};paint=true});
 $('portrait').addEventListener('click',F.layout);
 function xy(e){
  return PixelDisplay.point(e,canvas.getBoundingClientRect(),S.display.rotated,W,H,S.extra)
 }
 const hit=p=>[...S.items].reverse().find(b=>p.x>=b.x&&p.y>=b.y&&p.x<b.x+b.w&&p.y<b.y+b.h);
 function moveJoy(p){
  const j=S.joy;if(!j)return;
  const dx=p.x-j.x,dy=p.y-j.y,r=Math.min(1,64/(Math.hypot(dx,dy)||1));
  j.dx=dx*r;j.dy=dy*r;
  if(j.dy<-24&&!j.up)down(0,'jump');j.up=j.dy<-24
 }
 function pointerStart(e){
  if(!ready||S.lobby||e.button>0)return;
  e.preventDefault();FX.arm();
  const id=e.pointerId,el=e.currentTarget,key=el.dataset.key;
  display.contact(e.pointerType)
  try{el.setPointerCapture(id)}catch{}
  if(key){
   if(active()&&!S.overlay){points.set(id,{key,el});el.classList.add('press');down(0,key)}return
  }
  S.pointer=xy(e);const p=S.pointer,region=hit(p);
  if(region)points.set(id,{item:region.name});
  else if(S.touch&&!S.display.portrait&&S.phase==='fight'&&!S.overlay){
   let b=S.pads.find(([,x,y,r])=>Math.hypot(x-p.x,y-p.y)<r+10);
   if(b){points.set(id,{key:b[0]});down(0,b[0])}
   else if(p.x<S.stickX+350&&p.y>255&&touchJoy===null){touchJoy=id;S.joy={x:S.stickX,y:555,dx:0,dy:0};moveJoy(p)}
  }
  paint=true
 }
 function pointerEnd(e){
  if(e.type==='pointerup'&&ready&&!S.lobby)FX.arm();
  const id=e.pointerId,pt=points.get(id);points.delete(id);
  if(touchJoy===id){touchJoy=null;S.joy=null}
  if(pt?.key&&pt.el)pt.el.classList.remove('press');
  if(pt?.item&&e.type==='pointerup'){
   S.pointer=xy(e);let target=hit(S.pointer);if(target?.name===pt.item){
    if(/^(?:card[0-4]|mode[0-3]|skins[01]|start|train|music|disc[0-2])$/.test(pt.item))display.gesture(e.pointerType);
    target.fn();paint=true
   }
  }
  if(e.pointerType==='touch')S.pointer={x:-100,y:-100}
 }
 for(let el of [canvas,...document.querySelectorAll('#pad button')]){
  el.addEventListener('pointerdown',pointerStart);el.addEventListener('pointerup',pointerEnd);
  el.addEventListener('pointercancel',pointerEnd);el.addEventListener('lostpointercapture',pointerEnd);
  el.addEventListener('contextmenu',e=>e.preventDefault());
 }
 canvas.addEventListener('pointermove',e=>{S.pointer=xy(e);if(touchJoy===e.pointerId)moveJoy(S.pointer);paint=true});
 canvas.addEventListener('pointerleave',e=>{S.pointer={x:-99,y:-99};paint=true});
 let padHistory=new Map();
 function poll(){
  if(!navigator.getGamepads||document.hidden)return;
  let list;try{list=Array.from(navigator.getGamepads()).filter(p=>p?.connected&&p.mapping==='standard').slice(0,2)}catch{return}
  pads[0].clear();pads[1].clear();
  for(const [j,pad] of list.entries()){
   let p=k=>pad.buttons[k]?.pressed,dirs={left:p(14)||pad.axes[0]<-.41,right:p(15)||pad.axes[0]>.41,up:p(12)||pad.axes[1]<-.52,low:p(13)||pad.axes[1]>.5},
     actions={...dirs,punch:p(2),kick:p(0),heavy:p(3),spin:p(1),cast:p(5)||p(7),dash:p(4)||p(6),pause:p(9)};
   const old=padHistory.get(pad.index)||{},pressed=k=>actions[k]&&!old[k];
   padHistory.set(pad.index,actions);
   if(!active()||S.overlay){
    for(let [k,code] of Object.entries({left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',low:'ArrowDown',kick:'Enter',spin:'Escape',dash:'Tab',cast:'KeyE',punch:'KeyH',heavy:'KeyC',pause:S.overlay?'Escape':'Enter'}))if(pressed(k)){FX.arm();uiKey(code);break}
   }else if(pressed('pause'))F.pause();
   else{
    const i=S.mode===2?j:0;
    for(let k of Object.keys(actions))if(actions[k]&&k!=='pause'){let act=k==='up'?'jump':k;pads[i].add(act);if(pressed(k))down(i,act)}
   }
  }
 }
 function burst(x,y,c,qty,amount=1){
  for(let i=0;i<(S.reduced?Math.min(4,qty):qty);i++){
   let a=2*Math.PI*i/qty+Math.random()*.55,v=amount*(2+Math.random()*8);
   S.fx.push({type:'spark',x,y,c:i%3?c:'#fff5d7',star:i%3===0,age:0,size:4+rand(9),life:10+rand(14),vx:Math.cos(a)*v,vy:Math.sin(a)*v-2})
  }
 }
 function tag(text,x,y,c,size=26){S.fx.push({type:'tag',text,x,y,c,size,age:0,life:36})}
 function effects(){
  S.fx=S.fx.filter(d=>++d.age<d.life);
  for(let d of S.fx)if(d.type==='spark'){d.x+=d.vx;d.y+=d.vy;d.vx*=.94;d.vy+=.39}
  S.shake=Math.max(0,S.shake-1);S.light=Math.max(0,S.light-1);S.encore=Math.max(0,S.encore-1);
  for(let f of S.game.p){
   const i=f.i;
   if(S.wait[i])S.wait[i]--;
   if(S.grey[i]<f.life)S.grey[i]=f.life;
   if(f.shield<48)S.grey[i]=Math.max(f.life,S.grey[i]-.88)
  }
 }
 function cues(){
  const g=S.game;
  for(const e of g.events){
   let f=g.p[e.i??0],a=cast[f.id],x=e.x??f.x,y=FLOOR-(e.y??0),heavy=e.dmg>=12;
   const flash=(size,c)=>S.fx.push({type:'flash',x,y,c,age:0,life:8,size});
   switch(e.type){
    case 'hit':
     FX.play('hit',e.dmg,x);flash(heavy?108:77,a.color);
     burst(x,y,a.hi,heavy?30:17,heavy?1.5:1);S.shake=heavy?10:5;S.light=heavy?3:1;
     tag((e.crushed?'破防  ':e.counter?'反击  ':'')+'−'+e.dmg,x+e.dir*68,y-66,e.crushed?'#ff6c8b':'#ffdf6a',heavy?38:31);break;
    case 'block':case 'parry':
     FX.play(e.type,0,x);burst(x,y,'#87f2ff',13,.92);flash(55,'#62e7ff');S.shake=3;
     if(e.type==='parry')tag('精准防御',x,y-83,'#79ffff');
     break;
    case 'clash':
     FX.play('clash',0,x);burst(x,y,'#ffb0d7',18,1.3);flash(92,'#ffd469');S.shake=4;break;
    case 'poof':burst(x,y,a.color,11);break;
    case 'jump':case 'land':case 'dash':
     FX.play(e.type,f.id,x);burst(x,FLOOR-5,a.hi,8,.67);break;
    case 'seal':FX.play('seal',f.id,x);burst(x,y,'#ff97e2',9,.75);break;
    case 'charm':if(e.success)FX.play('charm',f.id,x);else if(S.mode===3)tag('未命中',x,y-96,'#e9dbff',21);break;
    case 'caught':burst(x,y,'#ff81b5',18,1.05);tag('魅惑',x-e.i*24,y-118,'#ffabda',32);break;
    case 'slam':FX.play('hit',e.dmg,x);burst(x,y,'#ffb7e3',19,1.17);flash(76,'#f75d9e');S.shake=7;S.light=2;tag('−'+e.dmg,x-e.dir*65,y-178,'#ffdc68',39);break;
    case 'rise':burst(x,FLOOR,'#bcf5ff',5,.49);break;
    case 'fire':FX.play('fire',f.id,x);if(f.id!==4)burst(x,y,a.color,13);break;
    case 'encore':FX.play('encore',f.id,x);S.encore=47;S.encoreSide=e.i;S.light=3;burst(x,FLOOR-152,a.hi,30,2.2);break;
    case 'wait':if(!S.wait[e.i])FX.play('wait',0,x);S.wait[e.i]=32;break;
    case 'swish':FX.play('swish',e.name==='spin'||e.name==='heavy'?1:0,x);break;
    case 'end':
     if(g.winner>=0)S.wins[g.winner]++;
     for(const f of g.p)summate(S.totals[f.i],f.stats);
     S.encore=0;S.shake=0;change('finish');FX.play('ko');break;
   }
  }
 }
 function tick(){
  ++S.time;if(S.lobby)return;poll();
  if(S.net?.side){guestTick();return}
  if(S.overlay)return;
  ++S.age;
  switch(S.phase){
   case 'count':
    if(S.age===55)FX.play('round');
    if(S.age>=85){S.phase='fight';S.age=0}
    break;
   case 'fight':{
    effects();aggregate();let inputs=[cmd(0),cmd(1)],g=S.game;
    if(S.mode===0||S.mode===1)inputs[1]=Duel.bot(g,1,S.level);
    else if(S.net)inputs[1]=client.consume();
    else if(S.mode===3){
     let b=g.p[1],a=g.p[0];
     inputs[1]=S.dummy===0?{}:S.dummy===1?{m:a.x>b.x?-1:1,stand:true,low:a.act==='sweep'}:Duel.bot(g,1,1)
    }
    Duel.step(g,inputs);if(S.net)queuedFX.push(...g.events);cues();break
   }
   case 'finish':
    effects();
    if(S.age===75)FX.play('win');
    if(S.age>=125){
     if(Math.max(...S.wins)>=2){change('result');if(S.net)client.finish(S.wins[0]===2?0:1)}
     else{S.round++;round()}
    }
    break
  }
  if(S.net&&(S.phase!=='result'||S.age===0))sendState(S.age===0);
 }
 function fatal(e){
  Music.set('battle',-1,false,0);ready=false;$('boot').style.display='grid';$('note').textContent='载入遇到问题，请重新打开游戏。'+(e?.message||'');
  console.error(e)
 }
 let last=0,accum=0,drawn=-Infinity;
 function frame(now){
  try{
   if(!last)last=now;
   accum+=Math.min(150,Math.max(0,now-last));last=now;
   let dt=1000/60;while(accum>=dt){tick();accum-=dt}
   const gap=S.lobby?30:S.overlay?6:S.phase==='menu'||S.phase==='result'?2:1;
   if(paint||S.time-drawn>=gap){Art.frame(S,F);drawn=S.time;paint=false}
   requestAnimationFrame(frame)
  }catch(err){fatal(err)}
 }
 // Hidden tabs lose requestAnimationFrame. Keep a local two-window set in sync.
 if(typeof window.setInterval==='function')window.setInterval(()=>{
  if(!ready||!document.hidden||!S.net||!last)return;
  const now=performance.now(),count=Math.min(90,Math.floor((now-last)/(1000/60)));
  for(let i=0;i<count;i++)tick();
  if(count>0)last=now
 },80);
 Art.load().then(()=>{
  // A shared record link selects a song without playing before a user gesture.
  const link=new URLSearchParams(window.location?.search||'').get('music');
  if(/^[123]$/.test(link)){S.disc=Number(link)-1;S.overlay='music'}
  $('boot').style.display='none';ready=true;refreshPad();Art.frame(S,F);requestAnimationFrame(frame)
 }).catch(fatal)
})();
