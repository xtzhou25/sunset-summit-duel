'use strict';
// Render the same logical 16:9 stage inside the visible, safe part of a phone.
// Only the stage rotates. The sign-in form and the on-screen keyboard stay native.
const PixelDisplay=(()=>{
 // The simulation stays 1280 units wide. Wide devices get extra scenery on each side.
 function extend(width,height){
  return Math.min(384,Math.max(0,Math.round((width*720/Math.max(height,1)-1280)/2)))
 }
 function point(e,b,rotated,W,H,extra=0){
  if(!(b.width>0&&b.height>0))return {x:-1,y:-1};
  const u=(e.clientX-b.left)/b.width,v=(e.clientY-b.top)/b.height;
  return {x:(rotated?v:u)*(W+2*extra)-extra,y:(rotated?1-u:v)*H}
 }
 function mount(w,d,changed,message){
  const root=d.documentElement,body=d.body,vv=w.visualViewport;
  const mq=q=>!!w.matchMedia?.(q)?.matches;
  const installed=!!w.navigator?.standalone||mq('(display-mode: standalone)')||mq('(display-mode: fullscreen)');
  const full=()=>d.fullscreenElement||d.webkitFullscreenElement||null;
  const active=()=>full()===root;
  const supported=()=>typeof root.requestFullscreen==='function'?d.fullscreenEnabled!==false:
   typeof root.webkitRequestFullscreen==='function'&&d.webkitFullscreenEnabled!==false;
  const orientation=w.screen?.orientation;
  const choice=new URLSearchParams(w.location?.search||'').get('layout');
  const forced=choice==='landscape'||choice==='portrait';
  let auto=choice!=='portrait',touched=false,tried=false,shown=false,entering=null,leaving=false;
  let state=null,layoutKey='',queued=false,lockId=0,requestedLock=false;
  function layout(){
   const width=Math.max(1,vv?.width||w.innerWidth||1280),height=Math.max(1,vv?.height||w.innerHeight||720);
   const left=vv?.offsetLeft||0,top=vv?.offsetTop||0;
   const coarse=mq('(pointer: coarse)')||!!w.navigator?.userAgentData?.mobile;
   const smallTouch=w.navigator?.maxTouchPoints>0&&Math.min(width,height)<=700;
   // A narrow phone-shaped viewport may be reported with a fine pointer by a webview.
   const compact=width<=540&&height>=width*1.25||height<=500&&width<=980&&width>=height*1.35;
   const mobile=forced||coarse||smallTouch||touched||compact;
   const portrait=height>width,rotated=mobile&&auto&&portrait;
   const mode=rotated?'rotated':portrait&&mobile?'portrait':'wide';
   const key=[width,height,left,top,mode].join('/');
   const reset=!!layoutKey&&key!==layoutKey;
   if(layoutKey!==key){
    const style=root.style;
    for(const [name,value] of Object.entries({vw:width,vh:height,vx:left,vy:top}))
     style.setProperty?.('--'+name,value+'px');
    body.setAttribute('data-view',mode);
    layoutKey=key
   }
   const surface=d.getElementById?.('surface');
   const x=surface?.clientWidth||(rotated?height:width),y=surface?.clientHeight||(rotated?width:height);
   const extra=mobile&&mode!=='portrait'?extend(x,y):0;
   const resized=!!state&&state.extra!==extra;
   root.style.setProperty?.('--stage-ratio',String((1280+2*extra)/720));
   const margins=mobile&&mode!=='portrait'&&(Math.abs(x*(720/(1280+extra*2))-y)>1||x+y<width+height-1);
   state={auto,mobile,rotated,extra,margins,portrait:mode==='portrait',native:active(),installed,available:supported(),coarse};
   changed(state,reset||resized)
  }
  const schedule=()=>{
   if(queued)return;
   queued=true;
   const run=()=>{queued=false;layout()};
   if(w.requestAnimationFrame)w.requestAnimationFrame(run);else run()
  };
  function unlock(){
   ++lockId;
   if(!requestedLock)return;
   requestedLock=false;
   try{orientation?.unlock?.()}catch{}
  }
  function lock(){
   if(!auto||!state.mobile||!active()||requestedLock||typeof orientation?.lock!=='function')return;
   const id=++lockId;requestedLock=true;
   try{
    Promise.resolve(orientation.lock('landscape')).then(()=>{
     if(id!==lockId){
      if(!requestedLock){try{orientation.unlock?.()}catch{}}
      return
     }
     schedule()
    },()=>{if(id===lockId)requestedLock=false})
   }catch{requestedLock=false}
  }
  function clearRequest(){
   if(entering?.timer)w.clearTimeout(entering.timer);
   entering=null
  }
  function onChange(){
   if(active()){
    clearRequest();shown=tried=true;
    layout();lock()
   }else if(shown||leaving){
    clearRequest();shown=leaving=false;
    unlock();layout()
   }else schedule()
  }
  function feedback(){
   message(state.mobile?(installed?'已从主屏幕启动':auto?'已使用页面横屏，浏览器保留工具栏':'浏览器保留工具栏，可切换横屏'):'当前窗口不支持全屏')
  }
  function failed(token){
   if(!token||token!==entering)return;
   if(active()){onChange();return}
   clearRequest();layout();
   if(token.manual)feedback()
  }
  function enter(manual){
   if(active()||entering||leaving)return;
   tried=true;
   if(installed||!supported()||full()){if(manual)feedback();return}
   const request=root.requestFullscreen||root.webkitRequestFullscreen;
   const token=entering={manual};
   // Keep requestFullscreen inside pointerup/click, before any await or timer.
   try{
    const result=root.requestFullscreen?request.call(root,{navigationUI:'hide'}):request.call(root);
    if(result?.then)result.then(()=>{if(entering===token&&active())onChange()},()=>failed(token));
    if(entering===token)token.timer=w.setTimeout(()=>failed(token),4000)
   }catch{failed(token)}
  }
  function toggleFull(){
   tried=true;
   if(entering||leaving)return;
   if(!active()){
    if(state.mobile&&!auto){auto=true;layout()}
    enter(true);return
   }
   const exit=d.exitFullscreen||d.webkitExitFullscreen;
   const blocked=()=>{leaving=false;if(active())message('请使用浏览器的退出全屏按钮')};
   if(!exit){blocked();return}
   leaving=true;
   try{
    const result=exit.call(d);
    Promise.resolve(result).then(()=>{if(!active())onChange();else leaving=false},blocked)
   }catch{blocked()}
  }
  function toggleLayout(){
   auto=!auto;tried=true;
   if(!auto)unlock();
   layout();
   if(auto){if(active())lock();else enter(false)}
  }
  function contact(type){
   if(type==='touch'&&!touched){touched=true;layout()}
  }
  function gesture(type){
   contact(type);
   if(auto&&!tried&&state.mobile&&(type==='touch'||state.coarse))enter(false)
  }
  for(const event of ['resize','orientationchange'])w.addEventListener(event,schedule);
  for(const event of ['resize','scroll'])vv?.addEventListener(event,schedule);
  for(const event of ['fullscreenchange','webkitfullscreenchange'])d.addEventListener(event,onChange);
  for(const event of ['fullscreenerror','webkitfullscreenerror'])d.addEventListener(event,()=>failed(entering));
  w.addEventListener('pagehide',()=>{clearRequest();unlock()});
  w.addEventListener('pageshow',()=>{if(active()||shown)onChange();else schedule()});
  d.addEventListener('visibilitychange',()=>{if(!d.hidden)schedule()});
  layout();
  return {contact,gesture,toggleFull,toggleLayout,get state(){return state}}
 }
 return {point,mount,extend}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PixelDisplay;
