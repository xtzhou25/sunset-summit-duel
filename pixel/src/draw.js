'use strict';
const Art=(function(){
 const {W,H,FLOOR,cast,clamp}=Duel;
 const ink='#180f32',plum='#2a1845',violet='#614598',gold='#ffda51',paper='#fff8e5',pink='#ff649b',cyan='#62e7ff',dim='#c5afd9',rose='#e84482';
 const screens=['日不落天台','奶油海岸','午夜返场'],scenes=['roof','cafe','club'];
 const diff=['轻松','标准','高手'],modes=['单人对战','巡演挑战','本地双人','练习室'];
 const c=document.getElementById('arena'),g=c.getContext('2d',{alpha:false}),imgs={};
 const R=Math.round,M=Math.PI;
 const font='"Sugar", "Microsoft YaHei", sans-serif';
 g.imageSmoothingEnabled=false;
 let ui,S,F,clock,items,pointer,extra=0,backdrop=null;
 const ambience=document.getElementById('ambience');
 function scenery(img){
  const width=W+extra*2,height=R(H*width/W);
  // Scale uniformly, keeping the stage floor and the 1280-unit fight space in place.
  g.drawImage(img,-extra,R((H-height)*.70),width,height)
 }
 const cache={},decor=[];
 let seed=480;function dice(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let i=0;i<110;i++)decor.push({x:dice()*W,y:dice()*H,s:dice(),p:dice()*9})
 function fill(x,y,w,h,color){g.fillStyle=color;g.fillRect(R(x),R(y),R(w),R(h))}
 function grad(y,b,...colors){let t=g.createLinearGradient(0,y,0,b);colors.forEach((col,i)=>t.addColorStop(i/(colors.length-1),col));return t}
 function poly(c,ps){g.fillStyle=c;g.beginPath();ps.forEach(([x,y],i)=>{if(i)g.lineTo(R(x),R(y));else g.moveTo(R(x),R(y))});g.closePath();g.fill()}
 function line(x,y,u,v,color,w=2){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(R(x),R(y));g.lineTo(R(u),R(v));g.stroke()}
 function plate(x,y,w,h,b,r=8){
  r=Math.min(r,R(w/3),R(h/3));const a=R(r/2);
  fill(x+r,y,w-2*r,h,b);fill(x+a,y+a,r-a,h-2*a,b);fill(x+w-r,y+a,r-a,h-2*a,b);fill(x,y+r,a,h-2*r,b);fill(x+w-a,y+r,a,h-2*r,b)
 }
 function panel(x,y,w,h,b=plum,rim=violet,th=3,shadow=5){
  if(shadow)plate(x,y+shadow,w,h,'#100a22',10);
  plate(x,y,w,h,rim,10);plate(x+th,y+th,w-th*2,h-th*2,b,8)
 }
 function label(str,x,y,s=24,color=paper,align='center',edge=null,sw=3,bold=false){
  g.textAlign=align;g.textBaseline='middle';g.font=s+'px '+font;g.lineJoin='round';
  y=R(y+s*.014);x=R(x);
  if(edge){g.lineWidth=sw;g.strokeStyle=edge;g.strokeText(str,x,y)}
  g.fillStyle=color;g.fillText(str,x,y);if(bold)g.fillText(str,x+Math.ceil(s/38),y)
 }
 function spaced(t,x,y,sz,col,tracking=3,dir='center'){
  g.font=sz+'px '+font;const widths=[...t].map(ch=>g.measureText(ch).width+tracking);
  let st=x-(dir==='left'?0:(widths.reduce((a,b)=>a+b,0)-tracking)/2);
  [...t].forEach((ch,n)=>{label(ch,st,y,sz,col,'left');st+=widths[n]})
 }
 function word(t,x,y,sz,col=gold,off=rose){
  label(t,x,y+7,sz,off,'center',ink,Math.max(7,sz/5),true);
  label(t,x,y+4,sz,off,'center',off,4,true);
  label(t,x,y,sz,col,'center',ink,5,true)
 }
 function pixStar(x,y,r,col,hot=true){
  const w=Math.max(2,R(r/4));fill(x-w*.5,y-r,w,2*r,col);fill(x-r,y-w*.5,r*2,w,col);fill(x-w*1.5,y-w*1.5,w*3,w*3,col);
  if(hot)fill(x-w*.5,y-w*.5,w,w,'#fff')
 }
 function glyph(rows,x,y,z,col){
  rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='1')fill(x+i*z,y+j*z,z,z,col)})
 }
 function heart(x,y,z,col,light=true){
  glyph(['01100110','11111111','11111111','11111111','01111110','00111100','00011000'],x-4*z,y-3*z,z,col);
  if(light)fill(x-2*z,y-2*z,z,z,'#fffbe7')
 }
 function chevron(x,y,dir,b=paper,s=4){
  for(let j=-2;j<3;j++)fill(x-Math.abs(j)*dir*s,y+j*s-s/2,s*1.5,s,b)
 }
 function arrow(x,y,dir,b=ink,s=4){for(let i=0;i<4;i++)fill(x+dir*(i-2)*s,y-(3.5-i)*s,s,(7-i*2)*s,b)}
 function ico(icon,x,y,col=paper){
  if(icon==='mute'||icon==='sound'){
   fill(x-13,y-5,7,10,col);for(let i=0;i<4;i++)fill(x-7+i*2,y-5-i*2,2,10+4*i,col);
   if(icon==='mute'){for(let i=-2;i<=2;i++){fill(x+9+i*2,y+i*2,3,3,col);fill(x+9+i*2,y-i*2,3,3,col)}}else for(let q=0;q<2;q++){let u=x+5+q*5;fill(u,y-4-q*3,3,8+q*6,col);for(let z of [-1,1])fill(u-2,y+(5+3*q)*z-2,3,4,col)}
  }else if(icon==='music'){
   fill(x-6,y-10,4,19,col);fill(x+8,y-12,4,18,col);
   fill(x-5,y-10,10,5,col);fill(x+3,y-12,8,5,col);
   plate(x-14,y+5,12,8,col,3);plate(x,y+2,12,8,col,3)
  }else if(icon==='shrink'){
   for(let i of [-1,1])for(let j of [-1,1]){fill(x+5*i-2,y+9*j-5,4,11,col);fill(x+9*i-5,y+5*j-2,11,4,col)}
  }else if(icon==='full'){
   for(let i of [-1,1])for(let j of [-1,1]){fill(x+11*i-1,y+7*j-5,4,11,col);fill(x+8*i-4,y+10*j-1,10,4,col)}
  }else if(icon==='pause'){fill(x-9,y-10,6,20,col);fill(x+3,y-10,6,20,col)}
  else if(icon==='book'){fill(x-13,y-9,11,19,col);fill(x+2,y-9,11,19,col);fill(x-10,y-5,6,3,ink);fill(x-10,y,6,3,ink);heart(x+8,y,1,pink,false)}
  else if(icon==='cross'){for(let i=-3;i<=3;i++){fill(x+3*i-2,y+3*i-2,5,5,col);fill(x+3*i-2,y-3*i-2,5,5,col)}}
  else if(icon==='random'){for(let j=-2;j<=2;j++){let w=3;fill(x-5+j*3,y+j*3,w,w,col);fill(x-5+j*3,y-j*3,w,w,col)}arrow(x+8,y-6,1,col,2);arrow(x+8,y+6,1,col,2)}
  else label(icon,x,y,30,col,'center',null,0,true)
 }
 function portrait(id,x,y,w,h,sy=.1,sh=.72,album=false){
  let img=album?imgs.portraits:imgs.stagecast;const x1=R(id*img.width/5),x2=R((id+1)*img.width/5);
  g.drawImage(img,x1+1,R(sy*img.height),x2-x1-2,R(sh*img.height),R(x),R(y),R(w),R(h))
 }
 function skinFor(id){
  return S.net?S.net.skins[S.next.indexOf(id)]:S.skins[id]
 }
 function sprite(id,x,y,scale,face,clip,frame,flash=false,skin=skinFor(id)){
  const a=ATLAS,idx=clip==='slot'?frame:a.clips[clip][frame],im=imgs['fighter'+id];
  g.save();g.translate(R(x),R(y));if(face<0&&clip!=='intro')g.scale(-1,1);
  if(flash)g.filter='brightness(1.85) saturate(0.45)';
  Wardrobe.draw(g,im,id,skin,idx,-R(a.x*scale),-R(a.y*scale),R(a.w*scale),R(a.h*scale));
  g.restore()
 }
 function shadow(x,y,w,b='#130b2b94'){
  for(let j=-2;j<=2;j++){const l=w*(1-j*j*.119);fill(x-l/2,y+4*j,l,4,b)}
 }
 function region(name,x,y,w,h,fn){
  if((S.overlay&&!ui)||(!S.overlay&&ui))return false;
  let hi=pointer.x>=x&&pointer.x<x+w&&pointer.y>=y&&pointer.y<y+h;
  items.push({name,x,y,w,h,fn});if(hi)S.hover=name;return hi
 }
 function tool(name,x,y,icon,fn,size=48){
  const area=S.touch&&name==='close'?76:size;
  let hi=region(name,x-area/2,y-area/2,area,area,fn);
  panel(x-size/2,y-size/2,size,size,hi?'#624397':'#281941',hi?gold:'#ad88cf',3,4);
  ico(icon,x,y,hi?gold:paper)
 }
 function big(name,x,y,w,h,str,fn,on=true,sz=32){
  let hi=region(name,x,y,w,h,fn);
  let by=hi?y-3:y;
  plate(x-4,by-4,w+8,h+13,ink,13);
  plate(x,by+6,w,h,on?'#ce5b24':'#463275',10);
  plate(x,by,w,h,on?(hi?'#ffeb75':'#ffcf43'):(hi?'#724d9d':'#43326c'),10);
  fill(x+10,by+2,w-20,4,on?'#fff290':'#896abc');
  fill(x+10,by+h-7,w-20,5,on?'#f49a25':'#3b275d');
  if(on){arrow(x+32,by+h/2,1,ink,4);pixStar(x+w-29,by+h/2,12,'#fff7bc')}
  label(str,x+w/2,by+h/2+1,sz,on?ink:paper,'center',null,0,true)
 }
 function small(name,x,y,w,h,str,fn,on=false,sz=22){
  const hot=region(name,x,y,w,h,fn);
  panel(x,y,w,h,on?'#ffcc55':hot?'#6b4895':'#392456',on?'#ffe89c':hot?gold:'#8061a7',2,3);
  label(str,x+w/2,y+h/2,sz,on?ink:paper,'center',null,0,on)
 }
 function tabline(x0,y,x1,c){
  fill(x0,y,x1-x0,3,c);for(let i=0;i<3;i++)poly(c,[[x0+i*11,y+6],[x0+i*11+7,y+6],[x0+12+i*11,y+1],[x0+5+i*11,y+1]])
 }
 function menuBg(){
  scenery(imgs.roof);
  fill(-extra,0,W+extra*2,H,grad(0,H,'#1c103e97','#3114419b','#120c2dde','#130c28'));
  for(let i=0;i<38;i++)for(let j=0;j<7;j++)if(i<6||i>31)fill(i*36+(j%2)*18,103+j*29,3,3,'#ffcdea4c');
  for(let d of decor){let a=Math.sin(clock*.033+d.p);if(a>.23)pixStar(d.x,d.y,2+R(4*d.s*a),d.s>.6?'#ffefa9':'#ffc6f5')}
 }
 function logo(){
  let x=642;
  g.save();g.translate(x,59);g.transform(1,-.018,-.123,1,0,0);
  let t='决战日不落之巅';
  label(t,0,8,60,'#cc4486','center',ink,16,true);
  label(t,0,5,60,'#e74c8f','center','#f35397',9,true);
  label(t,0,0,60,paper,'center',ink,8,true);
  label(t,0,-1,60,grad(-25,26,'#fffef5','#fffceb','#ffd047'),'center',null,0,true);
  g.restore();
  for(let dir of [-1,1]){
   let x=640+dir*244;pixStar(x,57-dir*6,15,gold);pixStar(x+dir*24,37-dir*7,8,pink);
   fill(x+dir*37,59-dir*6,5,5,paper)
  }
  spaced('SUNSET SUMMIT',543,109,18,paper,3);
  fill(645,108,22,2,pink);label('像素安可',720,109,19,gold,'center',null,0,true);
  plate(773,98,48,23,gold,5);label(Duel.version,797,109,19,ink,'center',null,0,true)
 }
 function menu(){
  menuBg();logo();
  const edge=R(extra*.75);
  heart(52-edge,41,5,pink);heart(52-edge,39,4,'#ff99b0');
  label('MIRUGUMI',84-edge,39,25,paper,'left',ink,4,true);
  spaced('FAN ARCADE',86-edge,63,13,'#f3caed',2,'left');
  const size=S.touch?59:48,step=S.touch?67:60,end=S.touch?1225+edge:1225;
  if(S.touch)small('layout',231-edge,18,155,59,S.display.auto?(S.display.rotated?'切换竖屏':'自动横屏'):'开启横屏',F.layout,S.display.auto,24);
  tool('book',end-step*4,47,'book',()=>F.panel('book'),size);
  tool('help',end-step*3,47,'?',()=>F.panel('help'),size);
  tool('music',end-step*2,47,'music',()=>F.panel('music'),size);
  tool('sound',end-step,47,S.mute?'mute':'sound',F.mute,size);
  tool('full',end,47,S.display.native?'shrink':'full',F.full,size);
  let top=135,bar=162;
  for(let i=0;i<4;i++){
   let x=640+(i-2)*bar,on=S.mode===i;
   const hot=region('mode'+i,x,top,bar-4,40,()=>F.mode(i));
   if(on||hot){poly(on?gold:'#81529f',[[x+14,top],[x+bar,top],[x+bar-12,top+37],[x,top+37]]);if(on)fill(x+10,top+37,bar-22,3,'#cc5630')}
   else poly('#201331ec',[[x+14,top],[x+bar,top],[x+bar-12,top+37],[x,top+37]]);
   label(modes[i],x+bar/2,top+18,23,on?ink:paper,'center',null,0,on)
  }
  const cur=S.next[S.side],color=S.side===1?cyan:pink;
  for(let z of [-1,1]){let a=z<0?52:984;tabline(a,155,a+244,'#f9bada99')}
  small('net',984,130,239,47,S.touch?'局域网对战':'N   局域网对战',F.lan,false,22);
  if(window.EDITION_PICKER)small('classic',55,130,226,47,'经典 3D 版',F.classic,false,21);
  const second=S.mode===2?'2P':S.mode===3?'靶':'CPU';
  for(let n=0;n<5;n++){
   const a=cast[n],x=58+n*236,y=200,w=220,h=265;
   const hot=region('card'+n,x-4,y-5,w+8,h+10,()=>F.pick(n));
   const b=S.next.indexOf(n),on=n===cur,chosen=b>=0,select=b===0?pink:cyan;
   plate(x-6,y-6,w+12,h+19,ink,10);
   plate(x-3,y-3,w+6,h+6,on||hot?paper:chosen?select:'#82649c',8);
   fill(x,y,w,h,on?select:hot?a.color:'#2b193e');
   portrait(n,x+5,y+5,w-10,211,.115,.573);
   if(!chosen&&!hot)fill(x+5,y+5,w-10,211,'#1f0a332e');
   fill(x+5,y+214,w-10,46,ink);fill(x+5,y+214,w-10,4,a.color);
   poly(a.color,[[x+5,y+214],[x+95,y+214],[x+83,y+259],[x+5,y+259]]);
   label(a.name,x+46,y+238,26,ink,'center',null,0,true);
   label(a.en,x+150,y+239,21,paper,'center',null,0,true);
   if(on||hot){for(let s of [0,1])for(let t of [0,1]){
    const u=x+(s?w+3:-8),v=y+(t?h+3:-8);
    fill(u-(s?14:0),v,20,5,paper);fill(u,v-(t?14:0),5,20,paper)
   }}
   if(chosen){
    const xx=x+5;
    poly(ink,[[xx-7,y-12],[xx+82,y-12],[xx+66,y+27],[xx-7,y+27]]);
    poly(select,[[xx-3,y-9],[xx+76,y-9],[xx+62,y+23],[xx-3,y+23]]);
    label(b===0?'1P':second,xx+31,y+7,23,ink,'center',null,0,true);
    if(on){let cy=y-14-R(Math.sin(clock/10)*3);poly(paper,[[x+100,cy-3],[x+120,cy-3],[x+110,cy+8]])}
   }
  }
  for(let i=0;i<2;i++){
   const id=S.next[i],a=cast[id],s=i?-1:1,tx=i?1064:216,orig=i?814:56;
   const hot=region('side'+i,orig,483,410,139,()=>F.side(i)),focus=S.side===i;
   const col=i?cyan:pink;
   let base=i?1145:135;
   shadow(base,607,98);sprite(id,base,607,1.14,focus?1:s,focus?'intro':'idle',focus?Math.floor(clock/8)%10:Math.floor((clock+14*i)/7)%8);
   let x=i?tx-139:tx;
   panel(x,492,139,34,focus?col:'#392452',hot?paper:col,2,2);
   label(!i?'1P  选角色':(S.mode===1?'首战对手':S.mode===2?'2P  选角色':'选对手'),x+69,509,20,focus?ink:paper,'center',null,0,true);
   label(a.name,tx,551,29,a.color,i?'right':'left',ink,4,true);
   label(a.skill,tx,587,24,paper,i?'right':'left',ink,3);
   if(focus||hot){arrow(tx+s*157,509,-s,col,3)}
   skinButton(i,id,col)
  }
  big('start',482,497,316,68,S.mode===1?'开启巡演':S.mode===3?'进入练习':'开始对战',F.start,true,36);
  label(S.touch?'点选头像  /  轻触开始':'AD 选择   TAB 换边   C 皮肤   回车开始',640,601,18,'#e8daff');
  fill(0,633,W,87,'#140d29');fill(0,631,W,3,'#684881');fill(0,636,W,2,'#38224d');
  // The status bar doubles as stage, rules and opponent selectors.
  let controls=[['stage',55,375,'舞台',S.mode===0?'每局随机':screens[S.stage],F.stage],['level',469,328,S.mode===2?'规则':S.mode===3?'陪练':'难度',S.mode===2?'三局两胜':S.mode===3?['站立','防御','反击'][S.dummy]:diff[S.level],F.setting]];
  for(const [key,x,w,title,val,action] of controls){
    const randomStage=S.mode===0&&key==='stage';
    const locked=randomStage||(S.mode===2&&key==='level'),hot=!locked&&region(key,x,650,w,57,()=>action(1));
    if(!locked)region(key+'Prev',x,650,62,56,()=>action(-1));
    if(!locked){chevron(x+24,678,-1,hot?gold:dim);chevron(x+w-23,678,1,hot?gold:dim)}
    if(randomStage){
     plate(x+140,665,26,26,gold,5);
     for(const [dx,dy] of [[0,0],[12,0],[6,6],[0,12],[12,12]])fill(x+145+dx,670+dy,4,4,ink)
    }
    label(title,x+53,677,21,dim,'left');label(val,x+w*.61,677,24,hot?gold:paper,'center',null,0,true)
  }
  fill(451,659,2,36,'#50386a');fill(823,659,2,36,'#50386a');
  small('shuffle',855,652,175,47,'随机对手',F.random,false,22);
  small('controls',1048,652,176,47,'操作说明',()=>F.panel('help'),false,22)
 }

 function stage(){
  const n=S.arena,m=imgs[scenes[n]];scenery(m);
  fill(-extra,0,W+extra*2,610,grad(0,615,'#17093666','#25123816','#1f12442b','#25123f0b'));
  if(!S.reduced){
   g.save();g.globalCompositeOperation='lighter';
   if(n!==1)for(let side of [-1,1]){
     const ax=640+side*(n===2?376:475),ay=n===2?92:108,tx=ax-side*(254+Math.sin(clock/60+side)*200);
     poly(grad(ay,510,'#ffe5d31d','#e97dda01'),[[ax-9,ay],[ax+9,ay],[tx+87,510],[tx-87,510]])
   }
   for(let d of decor.slice(0,54)){
     let y=(d.y+(n===1?.14:.25)*clock*d.s)%482;
     let v=Math.sin(clock*.06+d.p*4);if(v>.43)pixStar(d.x,y,3+d.s*5*v,n===1?'#fff8d4':'#ffac82')
   }
   g.restore()
  }
  const shadeTop=grad(0,198,'#140a2bb6','#140a2b75','#160e3200');fill(-extra,0,W+extra*2,198,shadeTop);
  fill(-extra,621,W+extra*2,99,grad(621,720,'#26124b00','#13082ae0'));
  for(let i=-Math.ceil(extra/41);i<31+Math.ceil(extra/41);i++){
   const x=41*i+4,y=702+R(Math.sin(i*3.7)*8),col='#1b0e30';
   plate(x-18,y-9,35,31,col,12);fill(x-24,y+8,47,24,col);
   let a=(S.reduced?0:Math.sin(clock*.08+i*.68))*11,y2=y-30+R(9*Math.cos(i*6.1)),c=cast[(i+53)%5].color;
   g.save();g.translate(x+14,y2);g.rotate(.04*a);
   fill(-4,-4,9,33,col);fill(-3,-2,6,21,c);fill(-1,-1,2,16,paper);g.restore()
  }
 }
 function meter(x,y,w,h,r,c1,c2,flip=false){let a=R(clamp(r,0,1)*w),sx=x+(flip?w-a:0);
  fill(x,y,w,h,'#100b22');fill(sx,y,a,h,c2);fill(sx,y,a,R(h*.65),c1);fill(sx,y,a,Math.max(2,R(h*.18)),'#ffeedd65')
 }
 function hud(){
  const game=S.game;
  for(let i=0;i<2;i++){
   const f=game.p[i],a=cast[f.id],left=!i,tone=i?cyan:pink;
   let x=i?717:118-extra,ax=i?1168+extra:24-extra,who=S.net?(S.net.side===i?'我方':'对手'):!i?'1P':S.mode===2?'2P':S.mode===3?'练习':'CPU';
   plate(ax-3,17,94,94,ink);
   fill(ax,20,88,88,a.color);
   portrait(f.id,ax+4,24,80,80,.168,.511);
   fill(ax-1,98,90,25,tone);label(who,ax+44,110,21,ink,'center',null,0,true);
   const w=445+extra;
   panel(x-5,50,w+10,46,'#241731',ink,3,2);
   meter(x,55,w,26,S.grey[i]/100,'#b84965','#823958',!left);
   let frac=f.life/100;
   let oldW=R(S.grey[i]/100*w),newW=R(w*frac);
   if(newW>0){let ax=x+(left?0:w-newW);fill(ax,55,newW,26,f.life<25?'#e83d5a':a.deep);fill(ax,55,newW,18,f.life<25?'#ff6874':a.color);fill(ax,55,newW,5,a.hi)}
   for(let j=1;j<10;j++)fill(x+R(j*w/10),55,2,26,'#210f3659');
   meter(x,84,w,7,f.guard/100,f.guard<28?'#ff455b':'#82e3fa','#4268c3',!left);
   label(a.name,left?x+4:x+w-4,29,28,paper,left?'left':'right',ink,6,true);
   label(f.life,left?x+w-77:x+77,30,24,whiteInk(f.life),left?'right':'left',ink,5);
   if(S.mode!==3)for(let q=0;q<2;q++){
    const hx=(left?x+w-16:x+16)+(left?-34:34)*q;
    heart(hx,30,4,ink,false);heart(hx,30,3,q<S.wins[i]?gold:'#61466e',q<S.wins[i])
   }
   const ready=f.pop>=100,stored=f.cd===0||ready;
   let sx=left?119-extra:933+extra;
   panel(sx,100,228,42,'#1d1437e8',ready?gold:'#3a2853',2,2);
   meter(sx+5,133,218,5,f.pop/100,gold,'#ff9131',!left);
   const cd=stored?'就绪':(f.cd/60).toFixed(1)+'s';
   label(ready?'安可！':a.skill,sx+11,117,20,ready?gold:a.color,'left',null,0,true);
   label(cd,sx+215,117,20,stored?'#fff6c4':'#d2bae4','right');
   if(S.net){
    const user=Array.from(S.net.names[i]),title=user.length>10?user.slice(0,9).join('')+'…':user.join('');
    label(title,left?x+94:x+w-94,30,20,tone,left?'left':'right',ink,4,true)
   }
   if(S.wait[i]>0)label('冷却中',sx+112,162,18,dim,'center',ink,4);
   if(f.combo>1&&f.chainTime>0){word(f.combo+' HIT',i?1114:166,202,42,gold);label(f.chain+' 伤害',i?1114:166,242,21,paper,'center',ink,5)}
  }
  const center=S.mode===3?'∞':String(Math.ceil(game.clock/60)).padStart(2,'0');
  plate(573,11,134,99,ink,16);plate(578,16,124,89,'#9966ae',14);plate(581,19,118,83,plum,13);
  label(S.mode===3?'练习':'ROUND '+S.round,640,33,17,'#edd5ff');
  if(S.mode===3){label('∞',640,72,48,gold)}else label(center,640,72,53,game.clock<=600?pink:paper,'center',null,0,true);
  for(let i of [-1,1])pixStar(640+i*47,70,6,gold);
  if(S.net)label('局域网   '+(S.net.ms?S.net.ms+' ms':'直连'),640,134,20,gold,'center',ink,4);
  if(S.mode===1)label('巡演 '+(S.leg+1)+'/4',640,134,23,paper,'center',ink,5,true);
  if(S.phase==='fight'||S.phase==='count'){
   tool('pause',640,S.mode===1||S.net?177:142,'pause',F.pause,S.touch?64:42);
   if(S.mode===3){
    if(game.p[0].id===2&&S.phase==='fight'){
     const f=game.p[0],r=game.p[1];
     const tip=r.hold?(r.hold.age<HeartMove.landAt?'魅惑命中':r.hold.age<HeartMove.standAt?'倒地  −'+r.hold.damage:'起身中'):f.act==='charm'?(f.whiff?'未命中':f.age<HeartMove.protectedAt?'画心中 · 可打断':f.age<HeartMove.closed?'画心中 · 保护':'爱心闭合'):(!f.cd||f.pop>=100)?'O  心动投  /  跳起可躲':'R  重置练习';
     label(tip,640,194,23,r.hold?pink:paper,'center',ink,5,true)
    }
    small('box',412,110,145,39,S.boxes?'隐藏判定':'显示判定',F.boxes,S.boxes,18);
    small('dummy',723,110,145,39,'陪练 '+['站立','防御','反击'][S.dummy],()=>F.setting(1),false,18)
   }
  }
 }
 function whiteInk(l){return l<25?'#ff8ca4':paper}
 function trails(f){
  let name=f.act;if(!['kick','spin','heavy','sweep','dive','cross'].includes(name))return;
  let age=f.age-Duel.moves[name][0];if(age< -3||age>11)return;
  let col=cast[f.id].color;
  g.save();g.translate(R(f.x),R(FLOOR-f.y));g.scale(f.face,1);
  g.globalAlpha=clamp(1-Math.max(0,age-4)/7,.05,.95);
  if(name==='heavy'||name==='cross'){
   for(let i=0;i<5;i++){
    let u=50+(i*9)%18,v=-98-i*15;
    fill(u,v,57+(i*13)%32,5,col);fill(u+25,v,51,3,paper)
   }
  }else{
   let low=name==='sweep',a0=low?-.6:name==='dive'?-1.1:-1.43;
   let len=low?.84:name==='spin'?2.1:1.35;
   for(let i=0;i<=30;i++){
    let ang=a0+len*(i/30+.013*age),r=low?156:name==='spin'?179:167;
    let x=R(Math.cos(ang)*r/4)*4,y=R((-78+Math.sin(ang)*111+(low?46:0))/4)*4;
    let z=R(3+Math.sin(i/30*M)*10);fill(x,y,z,z,col);if(i>3&&i<27)fill(x+4,y,z*.7,z*.54,paper)
   }
  }
  g.restore()
 }
 function fighter(f){
  const result=S.phase==='finish'||S.phase==='result',winner=S.game.winner;
  let [clip,frame]=Duel.pose(f,S.game.tick);
  let x=f.x,y=FLOOR-f.y;
  if(S.phase==='count'&&S.age<51){clip='intro';frame=Math.floor(S.age/6)%10}
  if(S.phase==='count'&&S.age>=51&&S.age<64){clip='ready';frame=Math.min(2,Math.floor((S.age-51)/4))}
  if(result){
   const end=S.phase==='result'?S.age+125:S.age;
   if(f.i===winner){clip='win';frame=Math.floor(end/12)%3;y=FLOOR-(!S.reduced?Math.max(0,Math.sin(end/6))*13:0)}
   else if(winner>=0){clip='down';frame=end<15?0:1;y=FLOOR}
   else {clip='idle';frame=R(end/9)%8;y=FLOOR}
  }
  if(!S.reduced&&clip!=='intro'&&!f.hold){
   const frames=ATLAS.flow[clip],old=ATLAS.clips[clip];
   let step=-1;
   if(clip==='walk')step=R(f.stride*2)%frames.length;
   if(clip==='win')step=Math.floor((clock/3.5)%frames.length);
   if(clip==='jump'&&!f.landing)step=clamp(R(3-f.vy/6),0,6);
   if(clip==='dash')step=R((9-f.dash)/2.4)%frames.length;
   if(f.act===clip&&frames.length>old.length){
    const start=frames.indexOf(old[frame]),finish=frames.indexOf(old[frame+1]);
    if(finish>start+1){
     const prev=Duel.pose({...f,age:Math.max(0,f.age-1)},0)[1],next=Duel.pose({...f,age:f.age+1},0)[1];
     const active=f.age>=Duel.moves[clip][0]&&f.age<Duel.moves[clip][0]+Duel.moves[clip][1];
     if(!active&&prev===frame&&next!==frame)step=finish-1
    }
   }
   if(step>=0&&frames[step]!==undefined){clip='slot';frame=frames[step]}
  }
  const col=cast[f.id].color;
  if(!result&&f.dash){for(let j=2;j>0;j--){g.save();g.globalAlpha=.13*(3-j);sprite(f.id,x-f.dashDir*30*j,y,3,f.face,clip,frame);g.restore()}}
  if(!result&&!f.hold&&f.pop>=100){
   for(let i=0;i<10;i++){const q=decor[i+f.i*20],v=(clock*.021+q.p)%1;pixStar(x+(q.s-.5)*206,y-v*246,4+Math.sin(v*M)*4,gold)}
  }
  if(!result&&f.act==='charm'&&f.age>=HeartMove.protectedAt&&f.age<=HeartMove.catchAt){
   g.save();g.globalAlpha=.76;
   for(let i=0;i<50;i++){
    const a=i*Math.PI/25+clock*.022,px=x+Math.sin(a)*134,py=y-158+Math.cos(a)*162;
    if(i%5===0)pixStar(px,py,9,cyan);else fill(px,py,5,5,i%2?cyan:paper)
   }
   g.restore()
  }
  if(!result)trails(f);
  sprite(f.id,x,y,3,f.face,clip,frame,!result&&f.flash>0&&(clock%6<3));
  if(!result&&f.act==='charm')HeartArt.drawing(g,x,y,f.face,f.age,f.boost,f.whiff,S.reduced);
  if(!result&&f.blocked>0){
   for(let i=-10;i<=10;i++){
    const a=i*.095,wx=x+Math.cos(a)*111*f.face,wy=y-117+Math.sin(a)*110;
    fill(wx-3,wy-6,8,13,i%2?paper:cyan)
   }
  }
  if(!result&&f.broken>0)for(let s=0;s<3;s++)pixStar(x+Math.sin(clock*.08+s*2.1)*56,y-232+Math.cos(clock*.08+s*2.1)*16,9,gold);
  if(!result&&f.act==='cast'&&f.age<18){
   const u=x+f.face*60,v=y-120;for(let j=0;j<6;j++){let r=(19-f.age)*5;pixStar(u+r*Math.cos(j*1.05+clock/7),v+r*Math.sin(j*1.05+clock/7),9,col)}
  }
  if(S.phase==='fight'&&S.age<116&&f.y<8&&!f.hold&&!f.act){
   let tag=S.net?(f.i===S.net.side?'我方':'对手'):f.i?(S.mode===2?'2P':S.mode===3?'陪练':'CPU'):'1P';
   let cy=y-358+Math.sin(clock/7)*4;label(tag,x,cy,23,f.i?cyan:pink,'center',ink,5,true);
   poly(f.i?cyan:pink,[[x-7,cy+16],[x+7,cy+16],[x,cy+25]])
  }
 }
 function projectile(q){
  let a=cast[q.id],x=q.x,y=FLOOR-q.y;
  if(q.id===4&&q.delay){
   let w=85+Math.sin(clock*.4)*12;fill(x-w,FLOOR-9,w*2,9,rose);fill(x-w+8,FLOOR-6,w*2-16,3,gold);
   for(let i=0;i<10;i++)fill(x-2,FLOOR-i*44-20,5,18,'#ffccb990');word('!',x,182,60,gold);return
  }
  g.save();g.translate(R(x),R(y));g.scale(q.dir,1);
  const u=q.super?1.35:1;g.scale(u,u);
  if(q.super)for(let i=0;i<9;i++){let d=i*2*M/9+clock/7;pixStar(57*Math.cos(d),57*Math.sin(d),8,gold)}
  if(q.id!==4){
   for(let i=0;i<9;i++){
    const dx=20+((i*37+clock*6)%83),dy=R(Math.sin(i*5+clock/6)*22);
    fill(-dx,dy,24-i*1.8,4+(i%2)*2,i%2?a.color:a.hi)
   }
  }
  const b=(x,y,w,h,col)=>fill(x*4,y*4,w*4,h*4,col);
  switch(q.id){
   case 0:
    for(const [x,y,r] of [[-4,-6,2],[-.5,-8,2],[3,-7,2],[6,-4,2],[0,1,5]]){
     plate(x*4-4*r-3,y*4-4*r-3,8*r+6,8*r+6,ink,6);plate(x*4-4*r,y*4-4*r,8*r,8*r,a.color,4);fill(x*4-4*r+3,y*4-4*r+3,5*r,3*r,a.hi)
    }
    heart(0,6,3,paper);pixStar(17,12,6,whiteInk(60));break;
   case 1:heart(0,0,10,ink,false);heart(0,0,9,gold,false);heart(0,0,7,'#ff6795');heart(1,0,4,'#ffc5bb');pixStar(24,-22,8,paper);break;
   case 3:
    plate(-37,-31,74,64,ink,20);plate(-34,-28,68,56,'#f75489',18);plate(-30,-26,61,45,a.color,14);
    b(-1,-7,1,4,'#e74d7a');b(-1,-9,3,2,'#23605a');b(2,-11,6,3,'#226044');b(2,-10,5,2,'#9ef49b');b(-6,-4,3,2,paper);b(-6,-2,1,1,paper);
    for(let i=0;i<4;i++)pixStar(-51-i*7,26-((clock*2+i*17)%62),4+i,a.hi);
    break;
   case 4:
    for(let i=0;i<6;i++)b(-11+i*4,-19+i%2*3,1,7,a.color);
    b(-13,-8,26,17,ink);b(-12,-7,24,15,'#dc7436');b(-12,-5,24,4,'#ffeea5');b(-12,1,24,3,'#fff3d7');b(-12,5,24,2,'#ffd34e');
    for(let i=-2;i<=2;i++){plate(i*19-13,-38,26,22,ink);plate(i*19-10,-35,21,16,paper)}
    b(-2,-12,5,4,'#f43860');b(-1,-13,3,1,'#f43860');b(-1,-12,1,1,paper);b(1,-15,1,3,'#479b40');break;
  }g.restore()
 }
 function effect(d){
  let a=d.age/d.life,r=1-a;
  if(d.type==='spark'){
   g.save();g.globalAlpha=clamp(2*r,0,1);
   if(d.star)pixStar(d.x,d.y,R(d.size*r)+2,d.c);else fill(d.x,d.y,d.size*r+2,d.size*r+2,d.c);
   g.restore()
  }else if(d.type==='flash'){
   g.save();g.translate(R(d.x),R(d.y));
   let radius=d.size*(.36+.77*Math.sqrt(a));
   for(let i=0;i<12;i++){
    let t=i*M/6+.23,m=radius*(i%2?.48:1),p=[Math.cos(t)*m,Math.sin(t)*m],v=radius*r*.23;
    poly(i%2?paper:d.c,[[p[0]*a,p[1]*a],[p[0]*.41-v*Math.sin(t),p[1]*.41+v*Math.cos(t)],p,[p[0]*.41+v*Math.sin(t),p[1]*.41-v*Math.cos(t)]])
   }
   if(a<.62)pixStar(0,0,R(radius*.48),paper);g.restore()
  }else if(d.type==='tag'){
   g.save();g.globalAlpha=clamp(4*r,0,1);label(d.text,clamp(d.x,90,1190),Math.max(170,d.y-a*48),d.size,d.c,'center',ink,6,true);g.restore()
  }
 }
 function arena(){
  const game=S.game;
  g.save();let shake=S.reduced?0:S.shake;
  if(shake){g.translate(R(Math.sin(clock*2.4)*shake),R(Math.cos(clock*1.84)*shake*.58))}
  stage();
  for(let f of game.p)shadow(f.x,FLOOR+7,194-f.y*.33);
  const who=(game.p[0].act==='charm'||game.p[0].act&&!game.p[1].act)?[1,0]:[0,1];
  if(S.phase==='fight')for(let f of game.p){
   if(!S.clean&&((f.act==='charm'&&f.age<=HeartMove.catchAt)||(S.mode===3&&S.boxes&&f.id===2&&!f.hold))){
    const range=f.act==='charm'?HeartMove.reach(f):(f.pop>=100?HeartMove.boostRange:HeartMove.range),x1=f.x,x2=clamp(f.x+f.face*range,0,W);
    const lo=Math.min(x1,x2),wd=Math.abs(x2-x1);
    fill(lo,FLOOR-4,wd,10,'#491444b9');fill(lo,FLOOR-1,wd,5,'#ff98b8');
    for(let n=7;n<wd;n+=30)fill(lo+n,FLOOR,10,3,paper);
    if(S.mode===3&&S.boxes){fill(lo,FLOOR-210,wd,210,'#ff82c31a');fill(x2-3,FLOOR-210,6,210,'#ffacc9c0')}
    heart(x2,FLOOR-13,3,ink,false);heart(x2,FLOOR-14,2,pink)
   }
  }
  for(let i of who)fighter(game.p[i]);
  if(S.phase==='fight')for(let f of game.p)if(f.hold)HeartArt.receive(g,f.x,FLOOR,f.hold,S.reduced);
  for(let q of game.shots)projectile(q);
  if(S.mode===3&&S.boxes)for(let f of game.p){
   if(f.hold)continue;
   for(const [b,col] of [[Duel.hurtbox(f),cyan],[Duel.hitbox(f),pink]])if(b){
    fill(b.x,FLOOR-b.y-b.h,b.w,b.h,col+'40');g.strokeStyle=col;g.lineWidth=3;g.strokeRect(b.x,FLOOR-b.y-b.h,b.w,b.h)
   }
  }
  for(let fx of S.fx)effect(fx);
  g.restore();
  if(S.light>0&&!S.reduced)fill(-extra,0,W+extra*2,H,'rgba(255,240,210,'+(S.light*.055)+')');
  if(S.clean)return;
  hud();
  if(S.phase==='count'){
   let seconds=S.age,stageTitle=S.mode===1?'巡演  '+(S.leg+1)+' / 4    '+screens[S.arena]:screens[S.arena];
   if(seconds<55){
    if((S.round===1||S.mode===0)&&S.music&&!S.mute){
     const t=Music.tracks[S.fixed>=0?S.fixed:S.arena],y=S.net||S.mode===1?350:321;
     plate(530,y-21,220,42,'#1a102fe6');ico('music',560,y,t.color);label(t.name,658,y,23,paper,'center',ink,3)
    }
    label(stageTitle,640,S.mode===1||S.net?220:190,25,paper,'center',ink,6,true);
    word(S.mode===3?'自由练习':'ROUND  '+S.round,640,S.mode===1||S.net?277:245,67,gold)
   }else word('FIGHT!',640,S.mode===1||S.net?262:242,86,paper)
  }else if(S.phase==='finish'){
   const won=game.winner;
   if(S.age<75)word(won===-1?'DRAW':game.reason,640,293,117,gold);
   else word(won===-1?'平局 · 加赛':cast[game.p[won].id].name+'  拿下一局',640,289,49,cast[game.p[won]?.id]?.hi||paper);
  }else if(S.encore>0){
   const a=cast[game.p[S.encoreSide].id];
   const col=a.color;plate(407,179,466,61,ink);line(426,179,854,179,col,4);line(426,240,854,240,col,4);
   label('安可！ '+a.taste,640,210,31,gold,'center',null,0,true)
  }
  if(S.phase==='fight'&&!S.overlay){
   if(S.touch&&!S.display.portrait)touchpad();
   else if(!S.touch){
    plate(90,646,1100,55,'#140b2edf',9);
    if(S.mode===2){
     label('1P    WASD  /  J K L I O',346,674,24,pink);
     label('2P    方向键  /  1 2 3 4 5',922,674,24,cyan)
    }else if(S.mode===3){
     const f=game.p[0];let msg=f.hold?'魅惑':f.act?Duel.attackNames[f.act]+'  第 '+(f.age+1)+' 帧':f.crouch?'下蹲':f.blocking?'防御':f.y>0?'空中':'待机';
     label(msg+'    伤害 '+game.p[1].lastDmg+'     最高连击 '+f.stats.best+'     B 判定    R 重置    ESC 暂停',640,673,23,paper)
    }else{
     let keys=[['A D','移动'],['W','跳'],['S','蹲'],['J','连拳'],['K','飞踢'],['L','重拳'],['I','回旋'],['O','专属'],['ESC','暂停']];
     let x=112;for(let [key,val] of keys){let w=key.length>1?58:34;panel(x,657,w,32,'#433561','#947eb6',2,2);label(key,x+w/2,673,20,cast[game.p[0].id].hi,'center',null,0,true);label(val,x+w+9,673,20,paper,'left');x+=w+78-(val.length===1?18:0)}
    }
   }
  }
 }
 function touchpad(){
  g.save();g.globalAlpha=.72;
  const joy=S.joy||{x:S.stickX??140,y:555,dx:0,dy:0};
  for(let [r,c] of [[99,ink],[94,'#baa4da'],[90,plum]]){g.fillStyle=c;g.beginPath();g.arc(joy.x,joy.y,r,0,2*M);g.fill()}
  for(let n of [-1,1]){chevron(joy.x+n*68,joy.y,n);g.save();g.translate(joy.x,joy.y);g.rotate(n*M*.5);chevron(68,0,1);g.restore()}
  plate(joy.x+joy.dx-32,joy.y+joy.dy-32,64,64,paper,18);
  for(let [id,x,y,r,name] of S.pads){
   const hot=S.held[0][id];
   g.fillStyle=ink;g.beginPath();g.arc(x,y,r+4,0,M*2);g.fill();
   g.fillStyle=hot?paper:(id==='cast'?gold:id==='dash'?cyan:'#ff90c6');g.beginPath();g.arc(x,y,r,0,M*2);g.fill();
   label(name,x,y,r>50?25:23,ink,'center',null,0,true)
  }g.restore()
 }

 function dialog(x,y,w,h,title){
  fill(-extra,0,W+extra*2,H,'#100821c9');
  panel(x,y,w,h,'#25173f','#c687e8',4,9);
  fill(x+9,y+8,w-18,61,'#392452');fill(x+9,y+69,w-18,3,'#845992');
  pixStar(x+34,y+39,12,gold);label(title,x+62,y+40,31,paper,'left',null,0,true);
  tool('close',x+w-40,y+39,'cross',F.close,39)
 }
 function skinButton(i,id,col){
  const x=i?827:341,y=534,w=112,h=76,skin=S.skins[id];
  const hot=region('skins'+i,x-5,y-3,w+10,h+6,()=>F.skins(i));
  panel(x,y,w,h,hot?'#654285':'#342151',hot?gold:col,3,4);
  glyph(['011000110','111101111','111111111','101111101','001111100','001111100','001111100'],x+15,y+12,3,hot?gold:col);
  label('皮肤',x+72,y+23,22,paper,'center',null,0,true);
  label(Wardrobe.names[skin],x+55,y+53,24,skin?gold:paper,'center',null,0,true);
  chevron(x+95,y+53,1,hot?gold:dim,3)
 }
 function skins(){
  const id=S.next[S.skinSide],a=cast[id],focus=S.skinDraft;
  const [clip,delay]=[['idle',7],['intro',8],['win',12]][S.skinPose];
  const n=Math.floor(clock/delay)%ATLAS.clips[clip].length;
  dialog(60,45,1160,630,'选择皮肤');
  label(a.name,290,85,31,a.color,'left',null,0,true);
  label(S.touch?'轻触切换动作':'↑ ↓  切换动作',649,85,19,dim,'right');
  ['待机','登场','胜利'].forEach((name,j)=>small('skinPose'+j,680+j*145,59,129,49,name,()=>F.pose(j),S.skinPose===j,23));
  for(let j=0;j<4;j++){
   const x=106+j*273,y=150,w=249,h=368,cx=x+124;
   const on=j===focus,used=S.skins[id]===j;
   const hot=region('skin'+j,x,y,w,h,()=>F.trySkin(j));
   const edge=on?gold:hot?paper:'#76599a',color=on?a.color:'#66528c';
   panel(x,y,w,h,ink,edge,on?5:3,7);
   fill(x+9,y+10,w-18,282,grad(y,y+286,on?'#614283':'#382858','#271a49','#20183c'));
   poly(on?'#ffecfc16':'#e6d8ff0c',[[cx-47,y+10],[cx+47,y+10],[cx+115,y+252],[cx-115,y+252]]);
   for(let k=-1;k<=1;k+=2){
    pixStar(cx+k*88,y+54+16*k,on?9:6,color);
    pixStar(cx+k*94,y+170-26*k,5,on?paper:'#957caf');
    fill(cx+k*106-3,y+139+27*k,6,6,color)
   }
   fill(x+9,y+255,w-18,37,on?'#42305e':'#302348');
   fill(x+9,y+255,w-18,2,color);
   shadow(cx,425,182,color);shadow(cx,422,177,'#18122f');shadow(cx,423,122,'#3c2b59');
   sprite(id,cx,422,2.25,1,clip,n,false,j);
   fill(x+9,y+296,w-18,62,on?gold:'#3a2758');
   label(Wardrobe.names[j],cx,y+327,31,on?ink:paper,'center',null,0,true);
   if(on)glyph(['00000011','00000111','00001110','11011100','11111000','01110000','00100000'],x+23,y+316,3,ink);
   if(used){
    plate(x+12,y+14,80,31,ink,5);
    label('使用中',x+52,y+29,18,a.color,'center',null,0,true)
   }
  }
  label(S.touch?'点选造型，确认后用于对战':'A D  选择    ENTER  确认    ESC  取消',111,579,23,paper,'left');
  label('每个角色单独保存',111,620,21,dim,'left');
  small('skinCancel',695,563,184,66,'取消',F.close,false,27);
  big('skinApply',903,561,269,65,'确定',F.applySkin,true,31)
 }
 function guide(){
  dialog(110,46,1060,626,'操作说明');
  const rows=[['移动 / 后退防御','A  D','←  →'],['跳跃','W  /  空格','↑'],['下蹲 / 蹲防','S','↓'],['刺拳 / 追击','J','1'],['飞踢 / 空中俯冲','K','2'],['重拳','L','3'],['回旋踢','I','4'],['专属技','O','5'],['冲刺','SHIFT','0']];
  label('动作',158,153,23,gold,'left');label('1P',464,153,22,pink);label('2P',599,153,22,cyan);
  rows.forEach((r,i)=>{
   let y=197+i*43;if(i%2===0)fill(145,y-19,513,39,'#34214c');
   label(r[0],157,y,22,paper,'left');label(r[1],464,y,21,'#ffc5de');label(r[2],599,y,21,'#aeefff')
  });
  fill(683,148,3,417,'#56396b');
  let tips=[
   ['连招','贴身按两次 J，再接 L 或 O。','蹲下按 K 扫腿，连按方向也能冲刺。'],
   ['防御','按住后退挡正面来招，蹲防挡扫腿。','快命中时再后退，可触发精准防御。'],
   ['安可','攻击和受击都能积攒金色应援条。','蓄满后按 O 强化专属技，无需等冷却。'],
   ['触屏与双人','横屏左侧滑动或上推跳跃，右侧出招。','本地双人可用同一键盘，或接入手柄。']
  ];
  tips.forEach(([a,b,d],i)=>{
   let y=152+i*108;label(a,713,y,23,gold,'left',null,0,true);
   label(b,713,y+32,20,paper,'left');label(d,713,y+61,20,paper,'left')
  });
  label('60 秒一局 · 三局两胜 · 平局重赛    ESC 暂停    M 静音    V 唱片    F 全屏',158,611,20,dim,'left');
  small('return',949,588,175,48,'返回',F.close,true,23)
 }
 function book(){
  const k=S.page,a=cast[k];
  dialog(140,48,1000,624,'应援图鉴');
  panel(184,151,249,469,ink,a.color,4);portrait(k,190,157,237,457,.012,.967,S.sweets);
  label(a.name,486,196,48,a.color,'left',null,0,true);label(a.en,618,198,31,paper,'left');pixStar(1039,191,16,a.color);
  label(S.sweets?'MIRU SWEETS':'STAGE COSTUME',488,250,19,dim,'left');
  label(S.sweets?a.taste:['星砂泡袖','柠檬披肩','冰蓝缎带','白桃绒领','蜜橘双结'][k],489,291,33,paper,'left');
  small('train',875,444,200,43,'T  进入练习',F.train,true,20);
  small('changeLook',196,559,225,47,S.sweets?'查看舞台装':'查看甜点装',F.look,false,20);
  shadow(918,378,153);sprite(k,918,390,1.83,1,'intro',Math.floor(clock/8)%10);
  label('战斗风格',488,352,19,dim,'left');label(a.art,488,391,27,a.color,'left');
  fill(485,428,594,3,'#674c89');label('O    '+a.skill,488,465,26,gold,'left',null,0,true);
  label(a.tip,488,512,23,paper,'left');
  small('prev',483,566,124,49,'上一个',()=>F.browse(-1));small('next',961,566,124,49,'下一个',()=>F.browse(1));
  for(let i=0;i<5;i++)heart(710+i*36,589,3,i===k?a.color:'#695386',i===k);
 }
 function jukebox(){
  const id=S.disc,song=Music.tracks[id],tone=song.color,info=Music.info(),len=Music.duration(id);
  const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
  const playing=info.state==='playing',live=playing&&!S.reduced;
  dialog(132,48,1016,621,'对战唱片');
  spaced('SUGAR  /  8-BIT',626,88,19,dim,4);
  small('master',893,63,168,47,S.mute?'解除静音':'全部静音',F.mute,S.mute,21);
  // Pixel-cut vinyl on the actual stage, with the matching candy-colour label.
  const x=357,y=301;
  panel(173,148,368,307,ink,tone,3,5);
  const bg=imgs[scenes[id]],crop=R(bg.height*1.205);
  g.drawImage(bg,R((bg.width-crop)/2),0,crop,bg.height,180,155,354,293);
  fill(180,155,354,293,'#1e0d3950');
  const disc=(r,col,dx=0,dy=0)=>{
   for(let h=-r;h<r;h+=4){
    const w=4*R(Math.sqrt(Math.max(0,r*r-(h+2)**2))/4);
    fill(x-w+dx,y+h+dy,2*w,4,col)
   }
  };
  disc(124,'#160b2b96',6,10);disc(124,'#100c26');disc(120,'#4a345f');disc(116,'#170f2e');
  for(let r=108;r>=60;r-=12){disc(r,'#342349');disc(r-4,'#1b1133')}
  for(const a of [0,Math.PI]){
   for(let r=55;r<=112;r+=6){
    const phi=a-1.03;
    for(let j=-3;j<=2;j++)fill(x+r*Math.cos(phi+.064*j)-2,y+r*Math.sin(phi+.064*j)-2,5,5,j===0?'#9472aa':'#634879')
   }
  }
  disc(52,ink);disc(48,tone);disc(40,'#3c2054');disc(36,tone);heart(x,y,5,ink,false);disc(7,paper);
  const theta=live?info.at*Math.PI*song.bpm/240:-.4;
  pixStar(x+82*Math.cos(theta),y+82*Math.sin(theta),10,tone);
  pixStar(208,190,11,paper);pixStar(503,403,10,paper);
  const status=S.mute?'已静音':!S.music?'音乐已关闭':({error:'载入失败 · 点选重试',suspended:'点选曲目开启声音',unsupported:'当前浏览器不支持音频',loading:'载入中…',paused:info.at>0?'试听暂停':'点选曲目试听',playing:'正在试听'})[info.state];
  label(status,175,488,21,tone,'left');label(fmt(info.at)+' / '+fmt(len),536,488,20,paper,'right');
  const seek=info.at/len,hover=region('scrub',160,498,395,52,()=>F.seek((S.pointer.x-175)/362));
  fill(175,514,362,7,'#56416d');fill(175,514,362*seek,7,tone);
  fill(173+seek*356,510,10,15,paper);
  if(hover)fill(clamp(S.pointer.x,175,537)-2,510,4,15,tone);
  Music.tracks.forEach((t,i)=>{
   const on=id===i,xx=574,yy=148+107*i;
   const hot=region('disc'+i,xx,yy,533,93,()=>F.listen(i));
   panel(xx,yy,533,93,on?'#42285c':hot?'#38274c':'#2f2049',on?t.color:hot?gold:'#62497e',on?3:2,4);
   plate(xx+16,yy+15,62,62,on?t.color:'#211439');
   if(on&&playing)ico('pause',xx+47,yy+46,ink);
   else arrow(xx+50,yy+46,1,on?ink:t.color,4);
   label(t.name,xx+99,yy+32,27,on?t.color:paper,'left',null,0,true);
   label(screens[i]+'  /  '+t.bpm+' BPM',xx+99,yy+65,19,dim,'left');
   if(i===S.fixed)label('已固定',xx+501,yy+46,20,t.color,'right');
   else if(on&&playing){
    for(let j=0;j<6;j++){
     const h=(live?2+R(3*(1+Math.sin(info.at*Math.PI*t.bpm/30+j*1.71))):[3,7,4,8,5,2][j]);
     for(let b=0;b<h;b++)fill(xx+433+j*12,yy+65-b*6,8,4,b>5?paper:t.color)
    }
   }else label('0'+(i+1),xx+495,yy+47,28,dim,'right')
  });
  small('follow',574,475,257,63,'跟随舞台',F.follow,S.fixed<0,23);
  small('pin',850,475,257,63,S.fixed===id?'取消固定':'固定这首',F.pin,S.fixed===id,23);
  fill(174,559,932,2,'#5b3a72');
  label('音乐音量',175,607,23,paper,'left');
  small('quieter',292,578,62,57,'−',()=>F.volume(-1),false,32);
  for(let j=0;j<5;j++){
   const bx=369+41*j;
   fill(bx,589,34,36,j<S.music?tone:'#513a69');
   fill(bx+3,593,28,4,j<S.music?'#fff7d6':'#674d81');
   region('vol'+j,bx-2,579,40,56,()=>F.volume(j+1-S.music))
  }
  small('louder',582,578,62,57,'+',()=>F.volume(1),false,31);
  const pick=S.fixed<0?'随舞台切换':Music.tracks[S.fixed].name;
  label('对战播放   '+(S.mute?'已静音':S.music===0?'音乐已关闭':pick),1106,608,23,S.music&&!S.mute?paper:dim,'right')
 }
 function pause(){
  dialog(339,102,602,510,S.net?'局域网暂停':S.mode===3?'练习暂停':'暂停');
  let y=215;const texts=S.net?['继续对战','回到联机大厅','操作说明','退出联机']:['继续对战','重新开始','操作说明','回到选角'],buttons=[F.close,F.retry,()=>F.panel('help'),F.home];
  texts.forEach((t,i)=>small('pause'+i,410,y+68*i,460,53,t,buttons[i],i===S.option,24));
  small('reduced',410,501,145,48,S.reduced?'特效柔和':'特效标准',F.reduce,false,21);
  small('music',567,501,146,48,'对战唱片',()=>F.panel('music'),false,21);
  small('sound',725,501,145,48,S.mute?'解除静音':'全部静音',F.mute,false,21);
  if(S.touch){
   small('layout',410,559,222,42,S.display.auto?(S.display.rotated?'切换竖屏':'自动横屏'):'开启横屏',F.layout,S.display.auto,21);
   small('full',648,559,222,42,S.display.native?'退出全屏':'全屏显示',F.full,false,21)
  }else label('ESC 继续    ↑ ↓ 选择    ENTER 确认',640,580,18,dim)
 }
 function result(){
  const winner=S.wins[0]>S.wins[1]?0:1,f=S.game.p[winner],a=cast[f.id],won=winner===0,tour=S.mode===1,next=tour&&won&&S.leg<3;
  fill(-extra,0,W+extra*2,H,'#170c31ca');
  panel(194,93,892,533,'#25163f',a.color,4,10);
  for(let i=0;i<8;i++)fill(220+i*108,105,89,4,a.color);
  const t=S.net?(winner===S.net.side?'对战胜利':'惜败'):S.mode===2?(winner?'2P 获胜':'1P 获胜'):won?(tour&&!next?'巡演通关':'演出获胜'):'惜败';
  word(t,636,173,62,(S.net?winner===S.net.side:won||S.mode===2)?gold:paper);
  shadow(406,460,181);sprite(f.id,402,456,2.02,1,'win',Math.floor(clock/12)%3);
  label(a.name,411,495,28,a.color,'center',ink,4,true);
  label(S.wins.join('  -  '),750,257,48,paper,'center',null,0,true);
  let stats=S.totals[S.net?S.net.side:S.mode===2?winner:0];
  label((S.net?'我方':S.mode===2?'胜方':'本场')+'命中 '+stats.hits+'      防御 '+stats.blocks,756,329,24,paper);
  label('最高连击 '+stats.best+'     破防 '+stats.breaks,756,378,24,paper);
  label(tour?(next?'下一站  '+screens[(S.stage+S.leg+1)%3]+' · '+cast[S.tour[S.leg+1]].name:'巡演进度  '+(S.leg+(won?1:0))+' / 4'):'专属技 '+stats.skill+' 次    精准防御 '+stats.perfect+' 次',756,439,23,a.color);
  big('resultMain',296,529,355,62,S.net?(S.net.votes[S.net.side]?'等待对手…':S.net.votes[1-S.net.side]?'接受再战':'再战一场'):next?'下一站':tour?(won?'再开巡演':'重试本站'):'再战一场',F.after,true,29);
  big('resultBack',709,529,266,62,S.net?'返回大厅':'回到选角',F.home,false,28);
  for(let i=0;i<42;i++){let a=decor[i];if(a.x>208&&a.x<1075)continue;pixStar(a.x,((S.reduced?0:clock*.95)+a.y)%H,8,cast[i%5].color)}
 }
 function frame(s,actions){
  S=s;F=actions;clock=S.reduced?Math.floor(S.time/12)*12:S.time;ui=false;items=[];pointer=S.pointer;S.hover='';
  extra=S.extra||0;
  // Continue the stage behind camera cutouts without placing controls in them.
  const behind=S.display?.margins?imgs[S.phase==='menu'?'roof':scenes[S.arena]]:null;
  if(ambience&&behind!==backdrop){
   backdrop=behind;ambience.hidden=!behind;
   if(behind)ambience.src=behind.src
  }
  g.setTransform(1,0,0,1,extra,0);g.imageSmoothingEnabled=false;fill(-extra,0,W+extra*2,H,ink);
  if(S.phase==='menu')menu();else {arena();if(S.phase==='result')result()}
  if(S.overlay){
   ui=true;if(S.overlay==='pause')pause();else if(S.overlay==='book')book();else if(S.overlay==='skins')skins();else if(S.overlay==='music')jukebox();else guide()
  }
  if(S.notice&&S.time<S.notice.until){panel(298,163,684,66);label(S.notice.text,640,195,21,paper)}
  c.style.cursor=S.hover?'pointer':'default';S.items=items
 }
 async function load(){
  const keys=['portraits','stagecast','roof','club','cafe','fighter0','fighter1','fighter2','fighter3','fighter4'];
  const file=key=>window.BUNDLE?.[key]||'assets/'+key+(key==='fusion'?'.woff2':key.startsWith('fighter')?'.png':'.webp');
  async function fontReady(){
   try{
    const face=new FontFace('Sugar','url("'+file('fusion')+'")');
    document.fonts.add(await face.load())
   }catch{ /* System fonts keep the game playable when custom fonts are disabled. */ }
   done()
  }
  let n=0;const done=()=>document.querySelector('#bar div').style.width=(++n*100/(keys.length+1))+'%';
  await Promise.all([fontReady(),...keys.map(async key=>{
   let im=imgs[key]=new Image();im.src=file(key);await im.decode();done()
  })])
 }
 function avatar(canvas,i){
  const target=canvas.getContext('2d'),im=imgs.stagecast;
  const x=R(i*im.width/5),w=R((i+1)*im.width/5)-x;
  target.drawImage(im,x+1,R(im.height*.115),w-2,R(im.height*.573),0,0,canvas.width,canvas.height)
 }
 function posePreview(canvas,id,skin){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
  const scale=h/124;
  Wardrobe.draw(ctx,imgs['fighter'+id],id,skin,ATLAS.clips.idle[0],
   R(w/2-ATLAS.x*scale),R(h-5-ATLAS.y*scale),R(ATLAS.w*scale),R(ATLAS.h*scale))
 }
 return {load,frame,screens,diff,avatar,posePreview};
})();
