'use strict';
const assert=require('node:assert/strict');
const {mount,point,extend}=require('../src/display.js');
const host=require('./host.cjs');
let pass=0;
function ok(name){console.log('OK',name);pass++}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function page({width=390,height=844,phone=true,installed=false,search='',legacy=false,blocked=false,reject=false,lockFails=false}={}){
 const events=()=>({listeners:{},addEventListener(name,fn){(this.listeners[name]??=[]).push(fn)},emit(name){for(const f of this.listeners[name]||[])f()}});
 const log=[],messages=[],changes=[],vars={};
 const vv=Object.assign(events(),{width,height,offsetLeft:0,offsetTop:0});
 const w=Object.assign(events(),{location:{search},visualViewport:vv,innerWidth:width,innerHeight:height,
  matchMedia:q=>({matches:q.includes('pointer')?phone:installed&&q.includes('standalone')}),
  navigator:{maxTouchPoints:phone?5:0},requestAnimationFrame:f=>f(),clearTimeout,setTimeout,
  screen:{orientation:{lock(direction){log.push(direction);return lockFails?Promise.reject(new Error('unavailable')):Promise.resolve()},unlock(){log.push('unlocked')}}}});
 const root={style:{setProperty(k,v){vars[k]=v}}};
 const d=Object.assign(events(),{documentElement:root,body:{setAttribute(k,v){this[k]=v}}});
 const incoming=legacy?'webkitRequestFullscreen':'requestFullscreen',outgoing=legacy?'webkitExitFullscreen':'exitFullscreen';
 const elem=legacy?'webkitFullscreenElement':'fullscreenElement',ev=legacy?'webkitfullscreenchange':'fullscreenchange';
 if(!blocked){
  root[incoming]=options=>{
   log.push('request');
   if(!legacy)assert.equal(options.navigationUI,'hide');
   if(reject)return Promise.reject(new Error('permission denied'));
   d[elem]=root;d.emit(ev);return legacy?undefined:Promise.resolve()
  };
  d[outgoing]=()=>{log.push('exit');d[elem]=null;d.emit(ev);return legacy?undefined:Promise.resolve()}
 }
 const rotate=(width,height)=>{Object.assign(vv,{width,height});vv.emit('resize')};
 const api=mount(w,d,(s,reset)=>changes.push({...s,reset}),s=>messages.push(s));
 return {api,w,d,vv,root,vars,log,messages,changes,rotate}
}
async function run(){
 let t=page();
 assert.equal(t.d.body['data-view'],'rotated');assert.equal(t.vars['--vh'],'844px');
 assert.deepEqual(t.log,[]);t.api.gesture('touch');await flush();
 assert.equal(t.api.state.native,true);assert.deepEqual(t.log,['request','landscape']);
 t.rotate(844,390);assert.equal(t.d.body['data-view'],'wide');assert.equal(t.api.state.rotated,false);
 t.d.emit('fullscreenchange');assert.equal(t.log.length,2);
 t.api.toggleFull();await flush();t.rotate(390,844);assert.ok(t.api.state.rotated);
 t.api.gesture('touch');assert.deepEqual(t.log,['request','landscape','exit','unlocked']);
 ok('default landscape, first gesture, no double rotation, user exit respected');
 t=page({legacy:true,lockFails:true});t.api.gesture('touch');await flush();
 assert.ok(t.api.state.rotated&&t.api.state.native);t.api.toggleFull();await flush();assert.ok(!t.api.state.native);
 ok('WebKit void-returning fullscreen with orientation lock rejected');
 t=page({reject:true});t.api.gesture('touch');await flush();t.api.gesture('touch');
 assert.deepEqual(t.log,['request']);assert.equal(t.messages.length,0);t.api.toggleFull();await flush();
 assert.ok(t.api.state.rotated&&!t.api.state.native&&t.messages.length===1);
 ok('denial stays in landscape without repeated prompts, manual retry available');
 for(const options of [{blocked:true},{installed:true}]){
  t=page(options);t.api.gesture('touch');assert.deepEqual(t.log,[]);
  t.api.toggleLayout();assert.equal(t.d.body['data-view'],'portrait');t.api.toggleLayout();assert.ok(t.api.state.rotated);
  t.vv.offsetTop=22;t.vv.offsetLeft=3;t.vv.emit('scroll');
  assert.equal(t.vars['--vy'],'22px');assert.equal(t.vars['--vx'],'3px');assert.ok(t.changes.at(-1).reset)
 }
 ok('no native API or standalone launch, visual viewport moves, optional portrait');
 t=page({search:'?layout=portrait'});assert.equal(t.api.state.portrait,true);
 t.api.gesture('touch');assert.deepEqual(t.log,[]);t.api.toggleLayout();assert.equal(t.api.state.rotated,true);
 t.api.toggleLayout();assert.equal(t.log.at(-1),'unlocked');t.api.toggleFull();
 ok('direct portrait link, restoring landscape and unlocking orientation');
 t=page({phone:false,width:1366,height:768});t.api.gesture('mouse');assert.deepEqual(t.log,[]);
 assert.equal(t.api.state.mobile,false);t.api.toggleFull();assert.deepEqual(t.log,['request']);t.api.toggleFull();
 t=page({phone:false,width:810,height:1080});assert.equal(t.api.state.rotated,false);
 ok('desktop stays windowed, manual fullscreen never locks desktop orientation');
 t=page({lockFails:true});t.api.gesture('touch');await flush();t.d.fullscreenElement=null;t.d.emit('fullscreenchange');
 assert.ok(!t.api.state.native&&t.api.state.rotated);t.api.gesture('touch');assert.equal(t.log.filter(x=>x==='request').length,1);
 ok('OS exits fullscreen with orientation lock unavailable');
 t=page();t.root.requestFullscreen=()=>{throw Error('embedded')};t.api.gesture('touch');assert.ok(t.api.state.rotated);
 t=page();t.d.fullscreenEnabled=false;t.api.gesture('touch');assert.deepEqual(t.log,[]);
 ok('embedded browser with thrown exception or fullscreen disabled');
 for(const [x,y] of [[844,390],[932,430],[667,375],[740,360],[1180,820],[915,412],[812,375],[896,414]]){
  const extra=extend(x,y);
  assert.ok(extra>=0&&extra<=384);
  if(x/y>=16/9)assert.ok(Math.abs((1280+extra*2)/720-x/y)<.002);
  for(const rot of [true,false]){
   const b={width:rot?y:x,height:rot?x:y,left:0,top:0};
   for(const p of [140-Math.round(extra*.84),1190+Math.round(extra*.84)]){
    let physical=(p+extra)/(1280+extra*2)*x;
    const q=point(rot?{clientX:y/2,clientY:physical}:{clientX:physical,clientY:y/2},b,rot,1280,720,extra);
    assert.ok(Math.abs(q.x-p)<.001)
   }
  }
 }
 ok('eight mobile aspect ratios, side controls and unchanged combat coordinates');
 let tested=0;
 for(const rotated of [true,false])for(const [w,h,l,top] of [[390,844,0,0],[844,390,47,20],[320,568,4,32],[1024,768,9,3]]){
  const b={width:w,height:h,left:l,top};
  for(const [x,y] of [[0,0],[1280,720],[140,555],[1190,574],[640,142],[1218,47],[1077,598],[302,611]]){
   const event={clientX:l+(rotated?1-y/720:x/1280)*w,clientY:top+(rotated?x/1280:y/720)*h};
   const q=point(event,b,rotated,1280,720);
   assert.ok(Math.abs(q.x-x)<.0001&&Math.abs(q.y-y)<.0001);tested++
  }
 }
 ok(tested+' coordinate round trips with cutout offsets in both directions');
 const phone=await host({mobile:true,html:process.argv[2]||null});
 const {window,document,S,F,tick}=phone;
 const resize=(w,h)=>{window.innerWidth=w;window.innerHeight=h;window.events.resize()};
 resize(390,844);assert.equal(S.display.rotated,true);assert.ok(S.touch);
 assert.equal(S.extra,139);
 const b={left:0,top:0,width:390,height:844};
 document.getElementById('arena').getBoundingClientRect=()=>b;
 function p(type,x,y,i){phone.point('pointer'+type,b.left+(1-y/720)*b.width,b.top+((x+S.extra)/(1280+2*S.extra))*b.height,i)}
 F.mode(3);F.pick(2);F.start();tick(88);
 const padX=name=>S.pads.find(p=>p[0]===name)[1];
 p('down',padX('cast'),574,3);tick();p('up',padX('cast'),574,3);assert.equal(S.game.p[0].act,'charm');
 tick(140);assert.equal(S.game.p[1].life,82);
 F.retry();p('down',S.stickX+55,555,1);tick(30);p('down',padX('punch'),S.pads.find(b=>b[0]==='punch')[2],4);tick();
 assert.ok(S.held[0].right&&S.held[0].punch);resize(844,390);tick(2);
 assert.ok(!S.joy&&!S.held[0].right&&!S.held[0].punch);assert.equal(S.display.rotated,false);
 resize(390,844);F.layout();assert.equal(S.display.portrait,true);assert.equal(S.joy,null);
 document.getElementById('portrait').events.click();assert.equal(S.display.rotated,true);
 ok('portrait-rotated skill hits for 18, turning during movement + punch releases both inputs');
 console.log(pass,'display tests passed')
}
run().catch(err=>{console.error(err);process.exitCode=1});
