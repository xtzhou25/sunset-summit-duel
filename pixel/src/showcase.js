'use strict';
// The same atlas is used by the action player, the combat screen and the video exporter.
const Showcase=(()=>{
 const Move=typeof module!=='undefined'&&module.exports?require('./heart.js'):HeartMove,Hearts=typeof module!=='undefined'&&module.exports?require('./heart-art.js'):HeartArt;
 const list=[
  ['intro','登场亮相',48],['ready','摆好架势',14],['idle','待机',38],['walk','前进',36],['dash','冲刺',14],['jump','起跳',23],['land','落地',12],
  ['low','下蹲',13],['guard','格挡',16],['slip','蹲防',13],['jab','刺拳',10],['cross','直拳',13],['heavy','蓄力重拳',23],['kick','飞踢',24],['spin','回旋踢',26],
  ['sweep','下段扫腿',20],['dive','俯冲踢',21],['cast','专属技',42],['flinch','破防',12],['hurt','受击',14],['down','倒地',22],['getup','起身',14],
  ['turn','转身',9],['charmed','魅惑倒地',60],['taunt','比心',30],['win','胜利',42]
 ];
 const T=list.reduce((n,r)=>n+r[2],0),round=Math.round;
 const kc=['#cb9af9','#ffdc64','#72ddff','#ffacc8','#ffb665'],br=['#f4ddff','#fff4b9','#d7faff','#ffe2f4','#fff3cd'],acc=['#9165de','#ed8844','#348cca','#ed547f','#de6240'],dk=['#453264','#673752','#294171','#842858','#8d3b33'];
 const names=['小因  YORU','小鱼  NAYU','小七  KANA','小桃  MOSAKI','小哈  HANAMI'],skills=['喵波','爱心波','心动投','桃子波','蛋糕召唤'];
 const palettes=[
  ['#a881e0','#cba3ff','#dcc1ff','#eddcff','#8962c5','#614489'],
  ['#f8b462','#ffd580','#ffe6a0','#fff4c6','#d8855e','#ab605b'],
  ['#73bce8','#90d4ff','#c0ecff','#ecfbff','#4ea4dc','#425796'],
  ['#f689b8','#ffabc8','#ffcee5','#fff0fb','#db648d','#a43b76'],
  ['#fc9160','#ffb081','#ffd2a2','#fff0d3','#cf633d','#a14534']
 ];
 function time(t){
  let n=0;t=(t%T+T)%T;
  while(t>=list[n][2]){t-=list[n][2];n++}
  return [n,t]
 }
 function start(n){return list.slice(0,n).reduce((a,r)=>a+r[2],0)}
 function select(atlas,n,t){
  let [name,,duration]=list[n],phase=t/duration,idx=atlas.flow[name];
  if(name==='charmed'){const [q,i]=Move.taken(Math.floor(t*Move.freeAt/duration));return atlas.clips[q][i]}
  if(name==='walk'||name==='idle'||name==='intro'||name==='win'||name==='taunt')phase=(phase*2)%1;
  if(name==='dash')phase=phase*2%1;
  if(name==='guard')phase=1-Math.abs(phase*2-1);
  if(name==='cast')phase=Math.min(.9999,t/34);
  if(name==='down')return t<3?atlas.clips.hurt[2]:t<6?atlas.clips.tumble[2]:t<9?atlas.clips.down[0]:t<12?atlas.clips.tumble[4]:atlas.clips.down[1];
  if(name==='getup')return atlas.clips.riseup[Math.floor(t/2)];
  return idx[Math.min(idx.length-1,Math.floor(idx.length*phase))]
 }
 function render(g,atlas,imgs,n,t,opt={}){
  const [name,caption,duration]=list[n],phase=t/duration,abs=start(n)+t,ff=opt.fx!==false,hero=opt.hero??-1;
  const ink='#251935',paper='#fff5eb',w=g.canvas.width,h=g.canvas.height;
  const lineup=opt.lineup|| (hero===-2?[2,3,4]:hero===-3?[0,1,2,3,4]:hero===-1?[1,0]:[hero]);
  const baseWidth=Math.max(832,416*lineup.length),sx=w/baseWidth,sy=h/500,solo=lineup.length===1;
  g.save();g.scale(sx,sy);g.imageSmoothingEnabled=false;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
  function oval(x,y,a,b,c){for(let i=-b;i<=b;i+=2){let u=round(a*Math.sqrt(1-i*i/(b*b)));rect(x-u,y+i,u*2,2,c)}}
  function polygon(c,pts){g.fillStyle=c;g.beginPath();for(let p of pts)g.lineTo(...p);g.closePath();g.fill()}
  function text(s,x,y,z,c,align='center'){
   g.font=z+'px "Fusion","Microsoft YaHei",sans-serif';g.textBaseline='middle';g.textAlign=align;g.fillStyle=c;g.fillText(s,round(x),round(y))
  }
  function plus(x,y,r,c){rect(x-1,y-r,3,2*r+1,c);rect(x-r,y-1,2*r+1,3,c);if(r>=6)rect(x-3,y-3,7,7,c)}
  function heart(x,y,r,c){
   const a=['01100110','11111111','11111111','01111110','00111100','00011000'];
   for(let i=0;i<6;i++)for(let j=0;j<8;j++)if(a[i][j]==='1')rect(x+(j-4)*r,y+(i-3)*r,r,r,c)
  }
  const span=solo?832:416;
  for(let [index,k] of lineup.entries()){
   const x0=span*index,x=x0+span/2,base=426,d=opt.mirror?-1:1,look=(index<lineup.length/2||solo||name==='intro'||name==='taunt'||name==='win'?1:-1)*d;
   const c=palettes[k];
   g.save();g.beginPath();g.rect(x0,0,span,500);g.clip();
   rect(x0,0,span,500,c[1]);
   for(let i=0;i<5;i++)rect(x0,130+i*42,span,42,c[i<2?1:2]);
   for(let s of [-1,1]){
    polygon(c[2],[[x+40*s,0],[x+105*s,0],[x+210*s,397],[x+89*s,397]]);
    polygon(c[0],[[x+s*(span/2),0],[x+s*(span/2-70),0],[x+s*(span/2),221]]);
    for(let j=0;j<6;j++)rect(x+s*(span/2-12-j*12),50+j*20,4,4,c[3])
   }
   for(let i=0;i<21;i++){
    let l=x0+12+(i*173+41*k)%(span-24),r=76+(i*127)%305,a=4+round((ff?Math.sin(abs*.13+i*4):0)*2);
    if(Math.abs(l-x)<77)continue;
    if(i%4===0)heart(l,r,2,c[3]);else plus(l,r,a,i%2?c[3]:c[0])
   }
   // Fixed platform and the dark contact shadow stay separate from the moving artwork.
   rect(x0,393,span,4,c[4]);rect(x0,397,span,50,c[0]);
   for(let i=0;i<span;i+=25)rect(x0+i,400,13,4,c[2]);
   oval(x,429,Math.min(span*.41,219),20,c[4]);oval(x,424,Math.min(span*.41,219),20,c[3]);
   oval(x,424,Math.min(span*.37,200),17,c[2]);
   const p=phase,tween=Math.sin(Math.PI*p);
   let dx=0,dy=0;
   if(name==='jump')dy=-Math.min(53,round(55*tween));
   if(name==='dive'){dy=-round(49*(1-p));dx=round(44*(p-.5))}
   if(name==='walk')dx=round((p-.5)*42);
   if(name==='dash')dx=round(76*p-38);
   if(name==='kick')dy=-round(tween*19);
   if(name==='win')dy=-round(Math.abs(Math.sin(Math.PI*p*2))*14);
   if(name==='hurt'||name==='flinch')dx=-round(16*tween);
   if(name==='cast'&&k===1)dy=-round(43*Math.sin(Math.PI*Math.min(1,p*1.4)));
   let a=x+look*dx,b=base+dy;
   const age=round(p*83),[move,moveFrame]=Move.poseAt(age);
   const slot=opt.frame??(name==='cast'&&k===2?atlas.clips[move][moveFrame]:select(atlas,n,t)),iw=atlas.w,ih=atlas.h,zoom=3;
   function sprite(shift,alpha){
    g.save();g.globalAlpha=alpha;g.translate(a+look*shift,b);g.scale(look,1);
    if(opt.skin)Wardrobe.draw(g,imgs[k],k,opt.skin,slot,-atlas.x*zoom,-atlas.y*zoom,iw*zoom,ih*zoom);
    else g.drawImage(imgs[k],slot%atlas.cols*iw,Math.floor(slot/atlas.cols)*ih,iw,ih,-atlas.x*zoom,-atlas.y*zoom,iw*zoom,ih*zoom);
    g.restore()
   }
   oval(a,base-1,80+round(dy*.49),8,c[4]);
   if(ff&&name==='dash'){sprite(-57,.22);sprite(-29,.45)}
   if(ff&&(name==='land'||name==='dash'||name==='jump'||name==='getup'))for(let j=-2;j<=2;j++){
    let u=a+round(38*j*(.7+p)),v=base-6-round((j%2===0?13:19)*tween);rect(u,v,round((1-p)*15),6,c[3])
   }
   sprite(0,1);
   if(ff){
    if(name==='intro'||name==='taunt'||name==='win'){
     for(let i=-1;i<=1;i+=2){
      let u=x+i*(122+round(5*Math.sin(t*.33))),v=135+round(15*Math.cos(t*.22+i));
      plus(u,v,k?8:10,paper);plus(u+i*19,v+26,4,acc[k]);
      if((name==='intro'&&p>.25&&p<.6)||name==='win')heart(u-i*8,v+58,3,acc[k])
     }
     if(name==='taunt')heart(a+look*6,b-181,3+round(tween),'#fa5483')
    }
    if(['jab','cross','heavy','kick','spin','sweep','dive'].includes(name)){
     let q=(p-(name==='spin'?.48:.37))/.38;
     if(q>=0&&q<1){
      let u=a+look*({jab:143,cross:148,heavy:162,kick:158,spin:167,sweep:144,dive:138}[name]);
      let v=b-({jab:147,cross:157,heavy:171,kick:105,spin:119-47*q,sweep:23,dive:27}[name]);
      for(let i=-3;i<=3;i++){
       let angle=i*.52,rad=(name==='heavy'?9:4)+41*q,xx=u+look*round(Math.cos(angle)*rad),yy=v+round(Math.sin(angle)*rad);
       plus(xx,yy,round(7*(1-q))+1,i%2?acc[k]:paper)
      }plus(u,v,round((1-q)*18)+2,paper)
     }
    }
    if(name==='guard'||name==='slip'){
     for(let j=-5;j<=5;j++){let u=a+look*(88-2*j*j),v=b-(name==='slip'?88:139)+j*12;rect(u,v,6,9,br[k]);rect(u+look*5,v,4,7,'#fff')}
    }
    if(name==='charmed')Hearts.receive(g,a,b,{age:Math.floor(p*Move.freeAt),dir:-look,origin:a+look*165,boost:false},false);
    if(name==='cast'&&k===2){
     Hearts.drawing(g,a,b,look,age,false,false);
     if(age>Move.catchAt&&age<=Move.catchAt+14)Hearts.receive(g,a+look*153,b,{age:age-Move.catchAt,dir:look,origin:a+look*54,boost:false});
    }else if(name==='cast'&&k===4){
     if(t>=9&&t<40){
      let u=a+look*144,v=b-330+Math.min(292,Math.max(0,t-16)**2*1.25);
      if(t<17)plus(u,v,17,'#fff');else{
       rect(u-37,v-22,74,48,dk[k]);rect(u-33,v-19,66,41,'#cf603b');rect(u-33,v-17,66,11,'#ffe786');rect(u-33,v+2,66,9,'#fff6da');
       for(let i=-2;i<=2;i++)oval(u+13*i,v-18,9,8,paper);
       heart(u,v-31,3,'#ed3b65');plus(u-21,v-29,7,paper);
       if(t>=31){for(let j=-2;j<=2;j++)plus(u+j*21,v+20-4*(t-31),7,paper)}
      }
     }
    }else if(name==='cast'&&k===3){
     if(t>=11&&t<38){
      let u=a+look*(43+(t-11)*7),v=b-48-Math.abs(round(46*Math.sin(t*.24)));
      oval(u,v,29,26,dk[k]);oval(u,v,26,23,acc[k]);oval(u,v-4,23,19,kc[k]);rect(u,v-21,3,13,acc[k]);
      rect(u-3,v-31,6,13,'#2a614d');oval(u+10,v-29,12,6,'#5fcc77');plus(u-13,v-8,6,paper);plus(u+27,v+14,5,paper)
     }
    }else if(name==='cast'){
     let q=(t-15)/23,dist=q<0?44:98+round(q*137),u=a+look*dist,v=b-(k?135:159)+round(q>0&&k?63*q:0);
     if(q<1){
      if(q>=0){for(let i=0;i<9;i++)rect(u-look*(16+9*i),v+round(Math.sin(i*2+t*.5)*15),7,4,i%2?br[k]:paper)}
      if(k===1){let s=q<0?Math.max(1,round((q+.73)*6)):7;heart(u,v,s+1,'#943658');heart(u,v,s,'#f34574');plus(u-2*s,v-1*s,5,'#fff')}
      else{
       let r=q<0?Math.max(5,round(t*1.6)):25;
       oval(u,v,r,r,dk[k]);oval(u,v,r-3,r-3,acc[k]);
       if(r>=18){for(let j=0;j<3;j++)oval(u+(j-1)*10,v-8+Math.abs(j-1)*4,4,5,paper);oval(u,v+7,10,6,paper)}
       else plus(u,v,5,paper)
      }
      plus(u-21,v-23,6,paper);plus(u+22,v+12,5,br[k])
     }
    }
   }
   rect(x0,0,span,49,ink);rect(x0,49,span,4,c[4]);rect(x0,53,span,2,c[3]);
   heart(x-99,25,2,kc[k]);heart(x+99,25,2,kc[k]);
   text(names[k],x,26,24,kc[k]);
   g.restore()
  }
  for(let i=1;i<lineup.length;i++){
   let v=i*416;rect(v-2,4,4,445,ink);rect(v-4,55,2,392,'#fff5e0');rect(v+2,55,2,392,'#fff5e0')
  }
  rect(0,448,baseWidth,52,ink);rect(0,448,baseWidth,3,'#1b122b');
  text('MIRUGUMI',25,476,20,'#ffcc72','left');
  text(name==='intro'?'招牌亮相':name==='cast'?lineup.map(k=>skills[k]).join('   ×   '):caption,baseWidth/2,476,24,paper);
  text(String(n+1).padStart(2,'0')+' / '+list.length,baseWidth-25,476,20,'#d9b5ff','right');
  rect(0,496,round((abs+1)/T*baseWidth),4,'#fb799f');
  g.restore()
 }
 return {list,T,time,start,select,render};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Showcase;
