'use strict';
// Wire-compatible with server/lan_signal_server.js. Only discovery, account requests,
// room membership and SDP / ICE travel over WSS. The ordered data channel carries play.
const PixelLAN=(()=>{
 const PUB='wss://mirugumi.space/duel-signal',PREFIX='[像素1] ',PROTO='sunset-pixel-1';
 const actions=['jump','dash','punch','kick','heavy','spin','cast'];
 const validId=n=>Number.isInteger(n)&&n>=0&&n<5;
 // Optional fields are appended to the existing pick messages. Old peers
 // can ignore them and missing or invalid choices keep the default sheet.
 const skinId=n=>Number.isInteger(n)&&n>=0&&n<=3?n:0;
 const skinPair=v=>Array.isArray(v)?[skinId(v[0]),skinId(v[1])]:[0,0];
 const clean=(s,n=16)=>typeof s==='string'?s.replace(/[\u0000-\u001F\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):'';
 function address(loc){
  if(!loc||!['localhost','127.0.0.1','[::1]'].includes(loc.hostname))return PUB;
  const v=new URLSearchParams(loc.search).get('signal')||'';
  return /^ws:\/\/(?:127\.0\.0\.1|localhost):\d{1,5}\/?$/.test(v)?v:PUB
 }
 const neutral=()=>({m:0,low:false});
 const on=(obj,type,fn)=>obj.addEventListener(type,fn);
 class Session{
  constructor(opts={}){
   this.WS=opts.WS||WebSocket;this.PC=opts.PC||RTCPeerConnection;
   this.url=opts.url||PUB;this.event=opts.event||(()=>{});this.delay=opts.delay||2000;
   this.timeout=opts.timeout||15000;this.helloMs=opts.helloMs||20000;
   this.ws=null;this.pc=null;this.channel=null;this.auth=null;this.room='';this.side=-1;
   this.connected=false;this.playing=false;this.playId=0;this.names=['',''];this.choices=[-1,-1];this.skins=[0,0];
   this.stage=0;this.ready=[false,false];this.over=false;this.reported=false;
   this.online=false;this.peerAway=false;this.waiting=false;this.retries=0;this.rejoining=false;this.quiet=false;
   this.disposed=false;this.rooms=[];this.scores=[];this.pendingResult=null;this.views=0;
   this.resetInput();this.round=0
  }
  say(status,type='info'){this.event('status',{status,type})}
  sendLobby(type,data={}){
   if(this.ws?.readyState!==1)return false;
   try{this.ws.send(JSON.stringify({type,...data}));return true}catch{return false}
  }
  connect(){
   if(this.ws&&this.ws.readyState<2)return;
   this.disposed=false;clearTimeout(this.reconnectTimer);this.reconnectTimer=null;
   const reconnect=this.rejoining;let w;
   try{w=this.ws=new this.WS(this.url)}catch{this.lost();return}
   this.online=false;if(!reconnect)this.say('正在连接联机大厅…');
   const fresh=()=>this.ws===w&&!this.disposed;
   clearTimeout(this.openTimer);
   this.openTimer=setTimeout(()=>{if(fresh()&&w.readyState!==1)this.dropWs(w)},8000);
   on(w,'open',()=>{
    if(!fresh())return;
    clearTimeout(this.openTimer);this.online=true;
    this.sendLobby('hello',{name:this.auth?.name||'玩家'});
    if(reconnect&&this.room){
     this.sendLobby('rejoin',{room:this.room,role:this.side?'guest':'host',name:this.auth.name});
     this.openTimer=setTimeout(()=>{if(fresh()&&this.rejoining)this.dropWs(w)},4500)
    }else{this.retries=0;this.event('online');this.say('大厅已连接','good')}
    clearInterval(this.keep);
    this.keep=setInterval(()=>this.sendLobby('ping'),this.helloMs)
   });
   on(w,'message',e=>{
    if(!fresh()||typeof e.data!=='string'||e.data.length>262144)return;
    let m;try{m=JSON.parse(e.data)}catch{return}
    if(m&&typeof m.type==='string')this.handle(m)
   });
   on(w,'error',()=>{if(fresh())this.dropWs(w)});
   on(w,'close',()=>{if(fresh())this.dropWs(w)})
  }
  dropWs(w){
   if(this.ws!==w)return;
   this.ws=null;try{w.close()}catch{}
   this.lost()
  }
  lost(){
   clearInterval(this.keep);clearTimeout(this.openTimer);this.online=false;
   if(this.disposed)return;
   if(this.room){
    this.rejoining=true;
    if(this.retries++<3){
     clearTimeout(this.reconnectTimer);
     this.reconnectTimer=setTimeout(()=>this.connect(),this.delay);return
    }
    this.rejoining=false;this.quiet=true;
    if(this.connected){this.say('大厅已断开，本局继续，胜负不计入积分榜','warn');return}
    this.leave(true,'联机大厅已断开，请重新建房');return
   }
   this.waiting=false;this.say('未连接到大厅，请检查网络后重连','error');this.event('offline')
  }
  account(kind,info){
   if(!this.online||this.room)return false;
   const name=clean(info.name),answer=clean(info.answer,40),question=clean(info.question,40);
   if(!name||!['register','login_begin','login_answer'].includes(kind))return false;
   if(kind!=='login_begin'&&!answer||kind==='register'&&!question)return false;
   this.loginName=name;
   return this.sendLobby(kind,{name,...(kind==='register'?{question}:{}),...(kind==='login_begin'?{}:{answer})})
  }
  refresh(){return this.sendLobby('hello',{name:this.auth?.name||'玩家'})}
  host(title,stage=0){
   if(!this.auth||this.waiting||this.room||!this.online)return false;
   let key=PREFIX+(clean(title,32-PREFIX.length)||this.auth.name+' 的房间');
   this.stage=Number.isInteger(stage)&&stage>=0&&stage<3?stage:0;
   this.waiting=this.sendLobby('create',{room:key,name:this.auth.name});
   return this.waiting
  }
  join(key){
   if(!this.auth||this.waiting||this.room||!this.online||!this.rooms.some(r=>r.key===key&&r.joinable))return false;
   this.waiting=this.sendLobby('join',{room:key,name:this.auth.name});return this.waiting
  }
  handle(m){
   const title=clean(m.room,32),peer=clean(m.name);
   switch(m.type){
    case 'rooms':
     this.rooms=(Array.isArray(m.rooms)?m.rooms:[]).filter(r=>typeof r?.key==='string'&&r.key.startsWith(PREFIX)).map(r=>({
      key:r.key,name:clean(r.key.slice(PREFIX.length),26),host:clean(r.host),guest:clean(r.guest),joinable:r.joinable===true&&!r.mine,mine:!!r.mine,status:r.status
     })).sort((a,b)=>Number(b.joinable)-Number(a.joinable)||a.name.localeCompare(b.name));
     this.event('rooms',this.rooms);break;
    case 'leaderboard':
     this.scores=(Array.isArray(m.entries)?m.entries:[]).slice(0,20).filter(a=>clean(a?.name)).map(a=>({name:clean(a.name),wins:Math.max(0,a.wins|0),losses:Math.max(0,a.losses|0)}));
     this.event('scores',this.scores);break;
    case 'auth_error':this.event('authError',clean(m.message,80));break;
    case 'auth_question':if(peer===this.loginName)this.event('question',clean(m.question,40));break;
    case 'auth_ok':
     if(!peer||peer!==this.loginName)return;
     this.auth={name:peer,wins:m.wins|0,losses:m.losses|0};
     this.refresh();this.event('profile',this.auth);break;
    case 'created':case 'joined':
     if(!this.waiting||!title.startsWith(PREFIX))return;
     this.room=title;this.waiting=false;this.side=m.type==='joined'?1:0;
     this.names=this.side?[clean(m.host),this.auth.name]:[this.auth.name,''];
     this.event('room');
     if(this.side)this.makePeer(false);else this.say('房间已建好，等待另一位玩家加入…');
     break;
    case 'peer_joined':
     if(this.side!==0||this.pc)return;
     this.names[1]=peer;this.event('room');this.makePeer(true);break;
    case 'answer':case 'offer':case 'ice':this.negotiate(m);break;
    case 'rejoined':
     if(title!==this.room||!this.rejoining)return;
     clearTimeout(this.openTimer);this.retries=0;this.rejoining=false;
     this.publishPending();this.event('rejoined');this.say('大厅已恢复，直连对战继续','good');break;
    case 'peer_offline':this.peerAway=true;this.say('对手正在重连大厅…','warn');break;
    case 'peer_back':this.peerAway=false;this.publishPending();this.say('对手已回到大厅','good');break;
    case 'session_closed':
     if(this.connected&&this.peerAway&&this.channel?.readyState==='open'){
      this.quiet=true;this.say('大厅席位已过期，本局继续，不计积分','warn')
     }else if(this.room)this.leave(true,clean(m.reason,60)||'对手已离开房间');
     break;
    case 'error':
     if(this.rejoining){this.dropWs(this.ws);break}
     this.waiting=false;this.event('rooms',this.rooms);this.say(clean(m.message,80)||'大厅操作失败','error');break
   }
  }
  async makePeer(isHost){
   this.say('正在建立局域网直连…');this.ice=[];this.sdpReady=false;this.localIce=[];this.sentSDP=false;
   let pc;
   try{
    pc=this.pc=new this.PC({iceServers:[]});
    const valid=()=>this.pc===pc&&!this.disposed;
    this.handshake=setTimeout(()=>{if(valid()&&!this.connected)this.leave(true,'直连超时，请使用同一 Wi-Fi，检查设备隔离设置')},this.timeout);
    pc.onicecandidate=({candidate:c})=>{
     if(!c||!valid())return;
     const payload={candidate:[c.sdpMid,c.sdpMLineIndex,c.candidate]};
     if(this.sentSDP)this.sendLobby('ice',payload);else this.localIce.push(payload)
    };
    pc.onconnectionstatechange=()=>{
     if(!valid())return;
     if(['closed','failed'].includes(pc.connectionState))this.leave(true,'无法直连对手，请确认两台设备在同一网络');
     if(pc.connectionState==='disconnected')this.say('连接不稳定，等待对手…','warn');
     if(pc.connectionState==='connected'&&this.connected)this.say('直连已恢复','good')
    };
    if(isHost){
     this.channelSetup(pc.createDataChannel(PROTO,{ordered:true}));
     await this.describe(pc,await pc.createOffer())
    }else pc.ondatachannel=e=>{if(valid()&&!this.channel&&e.channel.label===PROTO)this.channelSetup(e.channel);else e.channel.close()}
   }catch(e){if(!pc||this.pc===pc)this.leave(true,'浏览器暂时无法建立直连，请换用新版 Chrome、Edge 或 Safari')}
  }
  async describe(pc,desc){
   if(pc!==this.pc)return;
   await pc.setLocalDescription(desc);
   if(pc!==this.pc)return;
   this.sendLobby(desc.type,{sdp:desc.sdp});this.sentSDP=true;
   for(const data of this.localIce)this.sendLobby('ice',data);
   this.localIce=[]
  }
  async negotiate(m){
   const pc=this.pc;if(!pc)return;
   try{
    if(m.type==='ice'){
     let c=m.candidate;if(!Array.isArray(c)||typeof c[2]!=='string'||c[2].length>4096)return;
     const ice={sdpMid:c[0],sdpMLineIndex:c[1],candidate:c[2]};
     if(this.sdpReady)await pc.addIceCandidate(ice);
     else if(this.ice.length<128)this.ice.push(ice);
     return
    }
    if(m.type!==(this.side?'offer':'answer')||typeof m.sdp!=='string'||this.sdpReady)return;
    await pc.setRemoteDescription({type:m.type,sdp:m.sdp});
    if(pc!==this.pc)return;this.sdpReady=true;
    for(const c of this.ice.splice(0)){try{await pc.addIceCandidate(c)}catch{}}
    if(m.type==='offer')await this.describe(pc,await pc.createAnswer())
   }catch(err){if(pc===this.pc&&m.type!=='ice')this.leave(true,'握手失败，请重新加入同一局域网房间')}
  }
  channelSetup(ch){
   this.channel=ch;
   const opened=()=>{
    if(this.channel!==ch||this.livePulse)return;
    this.lastPacket=Date.now();this.livePulse=setInterval(()=>{
     if(Date.now()-this.lastPacket>18000){this.leave(true,'对手已断线，请重新加入房间');return}
     this.send(['ping',Date.now()])
    },1300);
    this.send(['ready',PROTO,this.side,'wide'])
   };
   ch.onopen=opened;
   ch.onclose=()=>{if(this.channel===ch)this.leave(true,'对手已离开房间')};
   ch.onerror=()=>{if(this.channel===ch)this.leave(true,'直连中断，请重新加入房间')};
   ch.onmessage=evt=>{
    if(this.channel!==ch||typeof evt.data!=='string'||evt.data.length>32768)return;
    let msg;try{msg=JSON.parse(evt.data)}catch{return}
    if(!Array.isArray(msg)||typeof msg[0]!=='string')return;
    this.lastPacket=Date.now();this.receive(msg)
   };
   if(ch.readyState==='open')opened()
  }
  send(msg){
   const ch=this.channel;
   if(!ch||ch.readyState!=='open')return false;
   try{ch.send(JSON.stringify(msg));return true}catch{return false}
  }
  receive([kind,a,b,c,d,e]){
   const host=this.side===0;
   if(kind==='ready'){
    if(this.connected)return;
    if(a!==PROTO||b!==1-this.side||!this.names[1]||this.names[0]===this.names[1]){
     this.leave(true,this.names[0]===this.names[1]?'需要两个不同账号才能对战':'游戏版本不同，请两边都刷新后重试');return
    }
    // A cached guest would drop snapshots outside the old 0..1280 range.
    this.wide=c==='wide';
    this.connected=true;clearTimeout(this.handshake);
    if(host)this.syncChoices();
    this.event('paired');this.say('直连成功，请各选一名角色','good');return
   }
   if(!this.connected)return;
   if(kind==='ping'&&Number.isFinite(a)){this.send(['pong',a]);return}
   if(kind==='pong'&&Number.isFinite(a)){this.event('ping',Math.min(9999,Math.max(0,Date.now()-a)));return}
   if(kind==='bye'){this.leave(true,'对手已离开房间');return}
   if(!this.playing){
    if(host&&kind==='choose'){this.setChoice(1,a,b);return}
    if(!host&&kind==='choices'&&[a,b].every(n=>n===-1||validId(n))&&[0,1,2].includes(c)){
     this.choices=[a,b];this.skins=skinPair(d);this.stage=c;this.event('choices');return
    }
    if(!host&&kind==='taken')this.say('该角色已被选择，请换一位','warn')
   }
   if(!host&&kind==='begin'&&validId(a)&&validId(b)&&a!==b&&[0,1,2].includes(c)&&d===this.playId+1){
    this.choices=[a,b];this.skins=skinPair(e);this.stage=c;this.begin();return
   }
   if(!this.playing||a!==this.playId)return;
   if(host&&kind==='input'&&b===this.round&&!this.over){
    if(!Number.isInteger(c)||c<0||c>1023)return;
    this.pending={m:(c&1?1:0)-(c&2?1:0),low:!!(c&4)};
    this.lastInput=Date.now();
    if(c>=8&&this.queue.length<5)this.queue.push({...this.pending,...Object.fromEntries(actions.map((name,k)=>[name,!!(c&(8<<k))]))});
   }else if(host&&kind==='pause'&&!this.over&&typeof b==='boolean')this.event('pause',b);
   else if(!host&&kind==='frame'&&b&&Array.isArray(b))this.event('frame',b);
   else if(!host&&kind==='vote'&&this.over&&typeof b==='boolean'&&typeof c==='boolean'){
    this.ready=[b,c];this.event('vote',this.ready.slice())
   }else if(host&&kind==='again'&&this.over)this.vote(1)
  }
  syncChoices(){this.send(['choices',...this.choices,this.stage,this.skins]);this.event('choices')}
  choose(id,skin=0){
   if(!this.connected||this.playing||!validId(id))return;
   if(this.side)this.send(['choose',id,skinId(skin)]);else this.setChoice(0,id,skin)
  }
  setChoice(side,id,skin=0){
   if(!validId(id)||this.playing)return;
   if(this.choices[1-side]===id){
    if(side)this.send(['taken']);else this.say('该角色已被选择，请换一位','warn');return
   }
   this.choices[side]=id;this.skins[side]=skinId(skin);this.syncChoices();
   if(this.choices.every(validId))this.begin()
  }
  begin(){
   this.playId++;this.playing=true;this.over=false;this.ready=[false,false];this.reported=false;
   this.round=1;this.resetInput();
   if(!this.side)this.send(['begin',...this.choices,this.stage,this.playId,this.skins]);
   this.event('begin',{side:this.side,stage:this.stage,wide:this.wide,names:this.names.slice(),ids:this.choices.slice(),skins:this.skins.slice()})
  }
  resetInput(){
   this.pending=neutral();this.queue=[];this.lastMask=-1;this.repeat=0;this.lastInput=0
  }
  sendInput(cmd){
   if(!this.playing||!this.side||this.over)return;
   let mask=(cmd.m>0?1:cmd.m<0?2:0)|(cmd.low?4:0);
   for(let i=0;i<actions.length;i++)if(cmd[actions[i]])mask|=8<<i;
   if(mask<8&&this.lastMask===mask&&++this.repeat<6)return;
   this.repeat=0;this.lastMask=mask;this.send(['input',this.playId,this.round,mask])
  }
  consume(){
   if(Date.now()-this.lastInput>500){this.queue.length=0;return neutral()}
   return this.queue.shift()||{...this.pending}
  }
  pause(on){
   if(!this.playing||this.over)return;
   this.resetInput();
   if(this.side)this.send(['pause',this.playId,!!on]);else this.event('pause',!!on)
  }
  snapshot(frame,force){
   if(!this.playing||this.side)return false;
   if(!force&&this.channel?.bufferedAmount>24576)return false;
   return this.send(['frame',this.playId,frame])
  }
  finish(winner){
   if(this.reported||!this.playing||![0,1].includes(winner))return;
   this.over=true;this.reported=true;
   if(!this.side&&!this.quiet){
    this.pendingResult=winner?'guest':'host';this.publishPending()
   }
  }
  publishPending(){
   if(!this.pendingResult||!this.online||this.peerAway||this.quiet||this.rejoining||this.side!==0)return;
   if(this.sendLobby('result',{winner_role:this.pendingResult}))this.pendingResult=null
  }
  again(){
   if(!this.playing||!this.over)return;
   if(this.side)this.send(['again',this.playId]);else this.vote(0)
  }
  vote(side){
   this.ready[side]=true;this.send(['vote',this.playId,...this.ready]);
   this.event('vote',this.ready.slice());if(this.ready.every(Boolean))this.begin()
  }
  leave(stay=false,reason=''){
   if(this.disposed&&!stay)return;
   this.disposed=true;this.send(['bye']);
   this.sendLobby('leave');
   clearInterval(this.keep);clearInterval(this.livePulse);this.livePulse=null;
   for(let t of [this.handshake,this.openTimer,this.reconnectTimer])clearTimeout(t);
   const {channel,pc,ws}=this;this.channel=null;this.pc=null;this.ws=null;
   try{channel?.close()}catch{}try{pc?.close()}catch{}try{ws?.close()}catch{}
   this.online=this.connected=this.playing=this.quiet=this.waiting=this.over=this.reported=this.peerAway=this.rejoining=false;
   this.room='';this.names=['',''];this.side=-1;this.choices=[-1,-1];this.skins=[0,0];this.playId=0;this.retries=0;this.pendingResult=null;this.rooms=[];this.resetInput();
   this.event('end',{stay,reason});
   if(stay){this.connect();if(reason)this.say(reason,'warn')}
  }
 }
 return {Session,address,PREFIX,PROTO,clean};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PixelLAN;
