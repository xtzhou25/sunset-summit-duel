'use strict';
// Native inputs allow IMEs and mobile keyboards to work above the canvas.
const LanUI=(()=>{
 const mount=()=>{const root=document.createElement('section');
  root.id='lan';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','像素版局域网对战');
  root.innerHTML=`<style>
#lan{position:fixed;left:calc(var(--vx) + var(--safe-l));top:calc(var(--vy) + var(--safe-t));width:var(--safe-w);height:var(--safe-h);z-index:8;display:flex;align-items:center;justify-content:center;padding:clamp(5px,1.5vw,24px);background:#100922de;color:#fff8ee;font:clamp(15px,1.45vw,21px)/1.45 Sugar,"Microsoft YaHei",sans-serif;touch-action:pan-y}
#lan *{touch-action:pan-y}
#lan[hidden],#lan [hidden]{display:none!important}
#lan .cab{background:linear-gradient(145deg,#34204e,#211537 70%);border:3px solid #ae83d4;box-shadow:0 0 0 5px #160e26,0 12px 0 4px #100a21;width:min(1050px,100%);max-height:100%;overflow:auto;padding:0 clamp(13px,2.7vw,35px) 24px;scrollbar-color:#805493 #15092c;overscroll-behavior:contain}
#lan .nethead,#lan .row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
#lan .nethead{border-bottom:3px solid #81589d;padding:18px 0 13px;display:flex;gap:12px;position:sticky;top:0;z-index:4;background:#301d48}
#lan .nethead b{font-size:1.55em;color:#ffe9ad;white-space:nowrap}
#lan h2,#lan h3,#lan p{margin:0}
#lan h2{font-size:1.34em;line-height:1.25}
#lan h3{font-size:1.05em;color:#ffe0a6}
#lan button,#lan input,#lan select{font:inherit;color:inherit;line-height:1.35;border:2px solid #9f78cb;background:#4e316b;padding:7px 15px;border-radius:4px;min-height:42px;max-width:100%;outline-offset:3px;touch-action:manipulation}
#lan button{cursor:pointer;box-shadow:0 4px #130d27;white-space:nowrap}
#lan button:hover:not(:disabled),#lan button:focus-visible{border-color:#fff8dc;background:#69438c}
#lan button:active:not(:disabled){transform:translateY(2px);box-shadow:0 2px #130d27}
#lan button.go{border-color:#fff0ad;background:#ffcf54;color:#1c1032;font-weight:700;box-shadow:0 4px #be5936}
#lan button.go:hover:not(:disabled){background:#ffe79c}
#lan button:disabled{opacity:.53;cursor:default}
#lan .mini{font-size:.89em;color:#dac7ee}
#lan .status{color:#c8b2e7;font-size:.9em;line-height:1.55;padding:10px 0}
#lan .status[data-type=good]{color:#8cf6df}
#lan .status[data-type=error],#lan .status[data-type=warn]{color:#ffaeab}
#lan [data-id=info]{flex:1}
#lan .netGrid{display:grid;gap:22px;grid-template-columns:minmax(0,1.3fr) minmax(240px,1fr)}
#lan .card{padding:clamp(14px,2.2vw,25px);border:2px solid #60427f;background:#1a112f}
#lan input{display:block;width:100%;background:#201137;border-color:#785499;user-select:text;-webkit-user-select:text;touch-action:auto;margin-top:4px;font:inherit;font-size:max(16px,1em);min-width:0;outline-offset:0;outline-color:#ffce52}
#lan select{min-width:130px;background:#301749}
#lan input:focus{outline-color:#ffce52}
#lan form label{display:block;color:#f6dcfc;margin:11px 0}
#lan .stack{display:flex;flex-direction:column;gap:16px}
#lan .crest{background:#4d2c6f;display:flex;align-items:end;justify-content:space-between;overflow:hidden;border-bottom:4px solid #fdafba}
#lan .crest canvas{width:20%;height:auto;display:block;image-rendering:pixelated}
#lan .crest canvas+canvas{border-left:2px solid #291737}
#lan .note{padding:10px 0;font-size:.88em;color:#d8c3ea}
#lan .gold{color:#ffdd79}
#lan .tag{color:#86ecff}
#lan .list{margin-top:12px;display:flex;flex-direction:column;gap:8px;max-height:255px;overflow-y:auto;padding:1px 5px 9px 0;scrollbar-color:#925bb5 #1c1030}
#lan .list .line{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#291a42;padding:9px 12px;min-height:42px}
#lan .list .line span{flex-shrink:0;font-size:.92em;color:#f5cf82}
#lan .line b,#lan .who,#lan .break{overflow-wrap:anywhere;min-width:0;font-weight:normal}
#lan .list .line small{font-size:.84em;color:#c7bfec}
#lan .roles{display:grid;grid-template-columns:1fr 1fr;gap:14px}
#lan .role{border:2px solid var(--tone);padding:11px;background:#1a112fcc}
#lan .role strong{color:var(--tone);font-size:1.03em}
#lan .roles .row{gap:3px}
#lan .pick,#lan .skinRow{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
#lan .pick button{position:relative;border:3px solid var(--tone);background:#160f29;color:var(--tone);padding:0;overflow:hidden;white-space:normal}
#lan .pick button canvas{width:100%;height:auto;display:block;image-rendering:pixelated;aspect-ratio:1;object-fit:contain}
#lan .skinRow button{padding:5px 1px;font-size:clamp(13px,1.45vw,19px);color:#ffdf8a}
#lan .skinRow button::after{content:' ›';color:#ffdf8a}
#lan .skinRow button:disabled::after{content:''}
@media(max-width:525px){#lan .skinRow button .prefix{display:none}}
#lan .pick button b{display:block;padding:8px 0}
#lan .pick button small{position:absolute;top:3px;left:3px;color:#1b1238;background:var(--tone);padding:3px 8px}
#lan .pick button[aria-pressed=true]{outline:3px solid #fff9da;outline-offset:2px}
#lan [data-id=info]{text-align:right;min-width:0;overflow-wrap:anywhere;color:#ffaace}
#lan .danger{color:#ffd1d4;border-color:#c35a92}
#lan .spacer{margin-top:15px}
#lan .block{width:100%}
#lan .smallrow{display:flex;align-items:end;gap:12px}
#lan .smallrow label{flex:auto;min-width:0;margin-bottom:0}
#lan .smallrow button{flex-shrink:0}
#lan .details{color:#ccbae4;font-size:.91em}
@media(max-height:535px){#lan .nethead{padding:8px 0}#lan .cab{padding-bottom:14px}#lan .pick button canvas{max-height:23vh}#lan .pick button b{padding:3px 0}#lan .stack{gap:10px}#lan .card{padding:12px}#lan .status{padding:6px 0}#lan .roles .role{padding:6px}#lan button,#lan input,#lan select{min-height:36px;padding:4px 10px}}
@media(max-width:690px){#lan .netGrid{grid-template-columns:1fr;gap:12px}#lan .nethead b{font-size:1.25em}#lan .nethead{gap:8px;padding:10px 0}#lan .nethead button{padding:7px 12px}#lan .pick,#lan .skinRow{gap:5px}#lan .pick button{border-width:2px}#lan .pick button small{font-size:.7em;padding:0 2px}#lan .role{padding:7px}#lan .row{gap:6px}#lan .pick button b{font-size:.95em}#lan .roles{gap:6px}#lan .stack{gap:11px}#lan .cab{padding:0 12px 14px}#lan .list{max-height:none}#lan [data-id=info]{font-size:.8em}#lan .crest{display:none}}
@media(max-height:535px) and (min-width:550px){
 #lan[data-room] .cab{padding-bottom:8px}
 #lan[data-room] .nethead{padding:3px 0;font-size:.9em}
 #lan[data-room] .status{font-size:.85em;line-height:1.25;padding:3px 0}
 #lan[data-room] .status[data-type=good]{display:none}
 #lan[data-room] .stack{gap:6px;padding-top:5px}
 #lan[data-room] h2{font-size:1.06em}
 #lan[data-room] .roles .role{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 7px}
 #lan[data-room] .roles .row{gap:8px;flex-wrap:nowrap;white-space:nowrap}
 #lan[data-room] .who{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #lan[data-room] .pick button canvas{max-height:clamp(54px,calc(100vh - 278px),125px)}
 #lan[data-room] .pick button b{padding:1px 0}
 #lan[data-room] [data-id=hint]{font-size:.86em}
}
</style>
<div class="cab">
 <header class="nethead"><b>♥　局域网对战</b><div data-id="info"></div><button data-id="back" type="button" aria-label="退出联机">返回选角</button></header>
 <div class="row"><div class="status" data-id="status" role="status" aria-live="polite">正在连接联机大厅…</div><button type="button" data-id="reconnect" hidden>重新连接</button></div>
 <section class="netGrid" data-id="account">
  <form class="card" data-id="form" autocomplete="off">
   <h2 class="gold" data-id="heading">登录游戏账号</h2>
   <label>昵称<input data-id="name" maxlength="16" autocomplete="off" placeholder="与经典版共用账号" autocapitalize="off" required></label>
   <label data-id="newQuestion" hidden>登录问题<input data-id="question" maxlength="40" placeholder="用来确认昵称归属"></label>
   <div class="tag break" data-id="asked" hidden></div>
   <label data-id="answerRow" hidden>答案<input data-id="answer" maxlength="40" type="password" autocomplete="off" placeholder="请使用游戏专用答案"></label>
   <p data-id="safety" class="note" hidden>答案仅用于此游戏，请勿填写常用密码或敏感信息。</p>
   <div class="row spacer"><button data-id="submit" class="go" disabled>获取登录问题</button><button data-id="switch" type="button">注册新昵称</button></div>
  </form>
  <article class="card stack">
   <div class="crest" data-id="cover"></div>
   <h3>同一个 Wi-Fi，两个不同账号</h3>
   <p class="details">一人创建房间，另一人从列表加入。双方选好不同角色后自动开赛。</p>
   <p class="details">大厅负责发现房间和记录战绩。战斗由两台设备直连，房主负责判定。</p>
   <p class="mini">使用热点时，请让两台参战设备都连接到第三台设备的热点。</p>
  </article>
 </section>
 <section class="netGrid" data-id="lobby" hidden>
  <article class="card">
   <div class="row"><h2 class="gold">像素版房间</h2><button type="button" data-id="refresh">刷新</button></div>
   <form class="smallrow" data-id="roomForm">
    <label>房间名称<input data-id="title" maxlength="26" placeholder="填写房名"></label>
    <button class="go" data-id="create">创建房间</button>
   </form>
   <div class="row spacer"><label class="mini" for="net-stage">对战舞台</label><select id="net-stage" data-id="stage"><option>日不落天台</option><option>奶油海岸</option><option>午夜返场</option></select></div>
   <div data-id="rooms" class="list" aria-live="polite"></div>
  </article>
  <article class="card">
   <div class="row"><h2>积分榜</h2><button data-id="logout" type="button">切换账号</button></div>
   <p class="note">沿用经典版战绩，三局两胜计一场。</p>
   <div data-id="board" class="list"></div>
  </article>
 </section>
 <section class="stack" data-id="room" hidden>
  <div class="row"><h2 class="gold break" data-id="roomName"></h2><span data-id="stageName" class="mini"></span></div>
  <div class="roles">
   <div class="role" style="--tone:#ff82b2"><div class="row"><strong data-id="p1"></strong><span data-id="state0"></span></div><div class="who" data-id="who0"></div></div>
   <div class="role" style="--tone:#86e8ff"><div class="row"><strong data-id="p2"></strong><span data-id="state1"></span></div><div class="who" data-id="who1"></div></div>
  </div>
  <div class="pick" data-id="pick"></div>
  <div class="skinRow" data-id="skinRow" role="group" aria-label="切换各角色皮肤"></div>
  <div class="row"><span class="mini" data-id="hint"></span><button type="button" class="danger" data-id="leave">离开房间</button></div>
 </section>
</div>`;
  document.body.appendChild(root);return root
 };
 function open(dispatch,initialStage=0,playGesture=()=>{},saved=[],remember=()=>{}){
  if(typeof WebSocket!=='function'||typeof RTCPeerConnection!=='function')throw Error('当前浏览器不支持局域网对战');
  const root=mount(),$=id=>root.querySelector('[data-id="'+id+'"]'),show=(id,on)=>{$(id).hidden=!on};
  const status=(msg,type='info')=>{ $('status').textContent=msg;$('status').dataset.type=type };
  const sess=new PixelLAN.Session({url:PixelLAN.address(window.location),event:handle});
  const load=(name,fallback)=>{try{return localStorage.getItem('pixel.net.'+name)||fallback}catch{return fallback}};
  const save=(name,v)=>{try{localStorage.setItem('pixel.net.'+name,v)}catch{}};
  const make=(tag,t='')=>{const e=document.createElement(tag);e.textContent=t;return e};
  let mode='login_begin',waiting=false,pinned='',timeout=0;
  const stages=Art.screens;$('stage').selectedIndex=initialStage;$('name').value=load('name','');
  const skins=Duel.cast.map((_,i)=>Wardrobe.valid(saved[i]));
  const buttons=Duel.cast.map((a,i)=>{
   const btn=make('button'),txt=make('b',a.name),flag=make('small');flag.hidden=true;
   btn.type='button';btn.style.setProperty('--tone',a.color);btn.setAttribute('aria-label','选择'+a.name);
   const avatar=make('canvas');avatar.width=avatar.height=176;Art.avatar(avatar,i);$('cover').appendChild(avatar);
   const canvas=make('canvas');canvas.width=canvas.height=176;
   const swap=make('button'),prefix=make('span','皮肤 '),num=make('span');
   swap.type='button';prefix.className='prefix';swap.append(prefix,num);
   swap.onclick=()=>{
    skins[i]=(skins[i]+1)%Wardrobe.names.length;
    if(sess.choices[sess.side]===i)sess.choose(i,skins[i]);
    refresh()
   };
   btn.append(canvas,txt,flag);btn.onclick=event=>{playGesture(event.pointerType);sess.choose(i,skins[i])};
   $('pick').appendChild(btn);$('skinRow').appendChild(swap);
   return {btn,flag,swap,num,canvas,last:-1}
  });
  function form(kind){
   mode=kind;waiting=false;clearTimeout(timeout);
   const add=mode==='register',reply=mode==='login_answer';
   $('heading').textContent=add?'注册游戏昵称':reply?'回答登录问题':'登录游戏账号';
   $('submit').textContent=add?'注册并进入':reply?'登录并进入':'获取登录问题';
   $('switch').textContent=add?'已有账号登录':reply?'换个昵称':'注册新昵称';
   $('name').readOnly=reply;
   $('answer').value='';$('answer').required=reply||add;$('question').required=add;
   show('answerRow',reply||add);show('newQuestion',add);show('asked',reply);show('safety',reply||add);
   $('submit').disabled=!sess.online
  }
  function refresh(){
   const inRoom=!!sess.room,login=!!sess.auth;
   if(root.hasAttribute('data-room')!==inRoom){root.toggleAttribute('data-room',inRoom);root.querySelector('.cab').scrollTop=0}
   for(const el of ['account','lobby','room'])show(el,el===(inRoom?'room':login?'lobby':'account'));
   $('info').textContent=sess.auth?.name||'像素安可';
   $('submit').disabled=!sess.online||waiting;
   $('create').disabled=$('refresh').disabled=!sess.online||sess.waiting;
   show('reconnect',!sess.online&&!sess.rejoining);
   if(inRoom){
    $('roomName').textContent=sess.room.slice(PixelLAN.PREFIX.length);
    $('stageName').textContent=(sess.side&&!sess.connected?'正在同步舞台':stages[sess.stage])+'  ·  三局两胜';
    for(let n=0;n<2;n++){
     $('p'+(n+1)).textContent=(n===0?'房主':'客机')+(n===sess.side?' · 你':'');
     $('state'+n).textContent=sess.choices[n]<0?(sess.connected?'选角中':'等待连接'):Duel.cast[sess.choices[n]].name+' · '+Wardrobe.names[sess.skins[n]];
     $('who'+n).textContent=sess.names[n]||'等待另一位玩家'
    }
    buttons.forEach((entry,i)=>{
     const {btn,flag,swap,num,canvas}=entry;
     const side=sess.choices.indexOf(i),other=side>=0&&side!==sess.side;
     const skin=other?sess.skins[side]:skins[i];
     if(entry.last!==skin){
      Art.posePreview(canvas,i,skin);entry.last=skin;
      num.textContent=Wardrobe.names[skin];
      swap.setAttribute('aria-label',Duel.cast[i].name+'，皮肤 '+num.textContent+'，切换至下一套')
     }
     btn.disabled=!sess.connected||other;swap.disabled=other;
     btn.setAttribute('aria-pressed',String(side===sess.side));flag.hidden=side<0;
     flag.textContent=side===sess.side?'我方':'对手'
    });
    $('hint').textContent=!sess.connected?'请让另一台设备在像素版房间列表中加入。':sess.choices[sess.side]!==-1?'等待对手选角，可更换角色。':'下排切换皮肤，上排选角色。双方选定后自动开赛。'
   }else if(login){
    const el=$('rooms');el.replaceChildren();
    if(!sess.rooms.length)el.appendChild(make('p',sess.online?'还没有房间，创建一个邀请朋友吧。':'等待连接…'));
    for(let room of sess.rooms){
     const line=make('div'),s=make('b'),btn=make('button',room.joinable?'加入':room.status==='reconnecting'?'重连中':'对战中');
     line.className='line';s.append(make('div',room.name),make('small','房主  '+room.host));btn.type='button';btn.disabled=!room.joinable||sess.waiting||!sess.online;
     if(room.joinable)btn.className='go';btn.setAttribute('aria-label',btn.textContent+' '+room.name);
     btn.onclick=()=>{if(sess.join(room.key)){status('正在加入房间…');refresh()}};
     line.append(s,btn);el.appendChild(line)
    }
   }
  }
  function scores(){
   const el=$('board');el.replaceChildren();
   if(!sess.scores.length)el.appendChild(make('p','还没有对战记录。'));
   sess.scores.forEach((a,i)=>{
    const row=make('div');row.className='line';
    row.append(make('b',String(i+1).padStart(2,'0')+'　'+a.name),make('span',a.wins+' 胜  '+a.losses+' 负'));el.appendChild(row)
   })
  }
  function handle(event,p){
   switch(event){
    case 'online':refresh();break;
    case 'offline':waiting=false;clearTimeout(timeout);refresh();break;
    case 'status':status(pinned||p.status,pinned?'warn':p.type);if(p.type==='good')pinned='';break;
    case 'room':case 'rooms':case 'paired':case 'choices':case 'rejoined':refresh();break;
    case 'scores':scores();break;
    case 'question':form('login_answer');$('asked').textContent='问题　'+p;$('answer').focus();status('请回答你注册时设置的问题');break;
    case 'authError':form(mode);status(p,'error');break;
    case 'profile':
     clearTimeout(timeout);waiting=false;save('name',p.name);$('title').value=load('room.'+p.name,p.name+' 的房间');
     $('answer').value='';$('question').value='';status('已登录　'+p.wins+' 胜  '+p.losses+' 负','good');refresh();break;
    case 'begin':{
     const id=p.ids[p.side];
     if(skins[id]===p.skins[p.side])remember(id,skins[id]);
     root.hidden=true;break
    }
    case 'end':
     clearTimeout(timeout);
     if(p.stay){root.hidden=false;pinned=p.reason;refresh();scores()}
     else {root.remove();window.removeEventListener('pagehide',unload)}
     break
   }
   dispatch(event,p)
  }
  function unload(){if(!sess.disposed)sess.leave(false)}
  window.addEventListener('pagehide',unload);
  $('form').onsubmit=e=>{
   e.preventDefault();if(waiting||!sess.online)return;
   const info={name:$('name').value,question:$('question').value,answer:$('answer').value};$('answer').value='';
   if(!sess.account(mode,info)){status('请完整填写昵称与需要的登录信息。','error');return}
   waiting=true;$('submit').disabled=true;status('正在确认账号…');
   timeout=setTimeout(()=>{waiting=false;refresh();status('等待超时，请重试。','warn')},8000)
  };
  $('switch').onclick=()=>{if(!waiting){form(mode==='login_begin'?'register':'login_begin');status('经典版与像素版共用账号')}};
  $('roomForm').onsubmit=e=>{
   e.preventDefault();const title=$('title').value.trim().slice(0,26);
   if(sess.host(title,$('stage').selectedIndex)){save('room.'+sess.auth.name,title);status('正在创建房间…');refresh()}
  };
  $('logout').onclick=()=>{if(!sess.waiting){sess.auth=null;form('login_begin');refresh();status('请登录另一个游戏账号')}};
  $('reconnect').onclick=()=>{show('reconnect',false);sess.connect()};
  $('back').onclick=()=>sess.leave(false);
  $('leave').onclick=()=>sess.leave(true,'已离开房间');
  $('refresh').onclick=()=>{sess.refresh();status('已刷新房间列表','good')};
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();e.stopPropagation();sess.leave(!!sess.room)}});
  form(mode);refresh();show('reconnect',false);sess.connect();return sess
 }
 return {open}
})();
