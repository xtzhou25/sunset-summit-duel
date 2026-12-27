'use strict';
(async()=>{
 const $=k=>document.getElementById(k),sh=Showcase,src=k=>window.BUNDLE?.[k]||'assets/'+k+(k==='fusion'?'.woff2':'.png');
 const font=await new FontFace('Fusion','url("'+src('fusion')+'")').load();document.fonts.add(font);
 const imgs=await Promise.all([0,1,2,3,4].map(async k=>{let im=new Image();im.src=src('fighter'+k);await im.decode();return im}));
 const g=$('show').getContext('2d',{alpha:false}),opts={hero:-1,skin:0,mirror:false,fx:true};
 let pos=0,loop=false,playing=true,before=performance.now(),last=-1,prev=-1;
 const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
 const items=sh.list.map((r,n)=>{
  const el=document.createElement('button');el.innerHTML='<span>'+String(n+1).padStart(2,'0')+'</span>'+r[1];
  el.onclick=()=>{pos=sh.start(n);loop=true;toggle(true);sync()};$('clips').appendChild(el);return el
 });
 function toggle(p=!playing){playing=p;before=performance.now();$('play').textContent=p?'暂停':'播放'}
 function sync(){
  last=Math.floor(pos);
  let [n,t]=sh.time(last),entry=sh.list[n];
  if(prev!==n){items.forEach((e,i)=>press(e,n===i));prev=n}
  press($('loop'),loop);press($('mirror'),opts.mirror);press($('fx'),opts.fx);
  $('which').textContent=entry[1];$('counter').textContent=(t+1)+' / '+entry[2]+' 帧';
  $('pos').min=loop?sh.start(n):0;$('pos').max=loop?sh.start(n)+entry[2]-1:sh.T-1;$('pos').value=last;
  sh.render(g,ATLAS,imgs,n,t,opts);
 }
 function move(v){
  const [n]=sh.time(Math.floor(pos)),a=loop?sh.start(n):0,len=loop?sh.list[n][2]:sh.T;
  pos=a+((pos-a+v)%len+len)%len
 }
 function step(k){toggle(false);pos=Math.floor(pos);move(k);sync()}
 function tick(now){
  if(playing){move(Math.min(120,Math.max(0,now-before))*.024*Number($('rate').value));if(Math.floor(pos)!==last)sync()}
  before=now;requestAnimationFrame(tick)
 }
 const looks=[...document.querySelectorAll('[data-skin]')];
 for(let el of looks)el.onclick=()=>{opts.skin=Number(el.dataset.skin);looks.forEach(e=>press(e,e===el));sync()};
 const tabs=[...document.querySelectorAll('nav button')];
 for(let el of tabs)el.onclick=()=>{opts.hero=Number(el.dataset.k);$('show').width=opts.hero===-2?1248:832;tabs.forEach(e=>press(e,e===el));sync()};
 for(let k of ['mirror','fx'])$(k).onclick=()=>{opts[k]=!opts[k];sync()};
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 $('play').onclick=$('show').onclick=()=>toggle();
 $('loop').onclick=()=>{loop=!loop;sync()};
 $('pos').oninput=e=>{toggle(false);pos=Number(e.currentTarget.value);sync()};
 document.addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();step(e.code==='ArrowLeft'?-1:1)}
 });
 sync();requestAnimationFrame(tick)
})().catch(e=>{document.getElementById('which').textContent='加载失败';console.error(e)});
