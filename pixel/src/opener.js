'use strict';
// Original round referee. All poses, the hanging gong and the impact frame
// are sampled from the round clock (including paused and network matches).
const RoundIntro=(()=>{
 const strike=55,frames=85,R=Math.round;
 const ink='#351638',choc='#602139',rust='#ae4326',red='#ee3853',scarlet='#b51940';
 const orange='#ff862c',light='#ffb948',cream='#fff1cc',fur='#fffdf2',peach='#ffb786';
 const gold='#ffe16b',brass='#e88927',pink='#ff8290',dark='#281743',violet='#543478';
 const sat=x=>Math.max(0,Math.min(1,x)),ease=t=>{t=sat(t);return t*t*(3-2*t)};
 let canvas,p;
 function box(x,y,w,h,c){p.fillStyle=c;p.fillRect(R(x),R(y),R(w),R(h))}
 function oval(x,y,rx,ry,c){
  for(let j=-ry;j<=ry;j++){
   const w=R(rx*Math.sqrt(1-(j/(ry+.23))**2));
   box(x-w,y+j,w*2+1,1,c)
  }
 }
 function poly(c,points){
  const ys=points.map(pt=>pt[1]),end=Math.max(...ys);
  for(let y=Math.min(...ys);y<end;y++){
   const xx=[];
   for(let k=0;k<points.length;k++){
    const [a,b]=points[k],[u,v]=points[(k+1)%points.length];
    if((b<=y&&v>y)||(v<=y&&b>y))xx.push(R(a+(u-a)*(y-b)/(v-b)))
   }
   xx.sort((a,b)=>a-b);for(let i=0;i+1<xx.length;i+=2)box(xx[i],y,xx[i+1]-xx[i]+1,1,c)
  }
 }
 function line(x,y,u,v,w,c){
  const k=Math.max(1,Math.abs(x-u),Math.abs(y-v)),h=Math.floor(w/2);
  for(let j=0;j<=k;j++)box(x+(u-x)*j/k-h,y+(v-y)*j/k-h,w,w,c)
 }
 function at(x,y,fn,dir=1){p.save();p.translate(R(x),R(y));p.scale(dir,1);fn();p.restore()}
 function star(x,y,r,c){
  box(x-r,y,2*r+1,1,c);box(x,y-r,1,2*r+1,c);
  if(r>2){box(x-1,y-1,3,3,c);box(x,y,1,1,fur)}
 }
 function ear(){
  poly(ink,[[10,-17],[21,-33],[26,-38],[30,-38],[32,-32],[32,-18],[28,-4]]);
  poly(choc,[[13,-17],[24,-34],[29,-36],[30,-26],[29,-14],[27,-6]]);
  poly(orange,[[13,-17],[24,-31],[29,-31],[28,-14],[27,-6]]);
  poly(light,[[14,-15],[25,-32],[28,-31],[19,-12]]);
  poly(rust,[[17,-15],[27,-29],[28,-19],[25,-7]]);
  poly(pink,[[18,-14],[26,-25],[26,-13],[24,-8]]);
  poly(cream,[[17,-11],[20,-18],[21,-15],[25,-19],[24,-14],[27,-14],[23,-6]])
 }
 function eye(happy,blink){
  if(happy||blink){
   if(happy){line(6,2,10,-2,3,ink);line(10,-2,15,2,3,ink)}
   else box(6,1,10,2,ink);
   return
  }
  box(6,-4,9,9,ink);box(8,-5,5,11,ink);box(15,-3,2,2,ink);
  box(7,-2,7,6,choc);box(7,1,7,3,'#af5132');box(9,3,4,2,light);
  box(8,-4,5,6,ink);box(7,-4,3,3,fur);box(11,0,2,2,fur);box(8,2,1,1,gold)
 }
 function head(happy,blink,flick){
  for(let dir of [-1,1])at(0,flick,ear,dir);
  // White cheek tufts, cinnamon underfur and a little swept forelock.
  oval(0,-2,27,21,ink);oval(0,-2,25,19,rust);oval(0,-3,24,18,orange);
  oval(0,-9,19,12,light);oval(0,-5,21,13,orange);
  for(let dir of [-1,1])at(0,0,()=>{
   poly(ink,[[21,-8],[30,-1],[27,1],[32,6],[26,7],[27,11],[14,16],[2,19],[0,12]]);
   poly(orange,[[19,-8],[27,-1],[23,0],[28,6],[19,11],[6,13]]);
   poly(peach,[[0,5],[12,4],[21,1],[27,4],[24,7],[25,10],[11,16],[0,18]]);
   poly(fur,[[0,5],[6,4],[13,3],[21,0],[27,4],[22,5],[24,9],[11,14],[0,16]]);
   oval(16,6,5,2,pink);box(14,5,2,1,'#ffd2a8');box(17,5,2,1,'#ffd2a8');
   box(9,-10,5,2,cream);box(10,-11,3,1,cream);
   eye(happy,blink)
  },dir);
  poly(ink,[[-7,-18],[-10,-26],[-2,-24],[5,-28],[4,-18]]);
  poly(light,[[-5,-18],[-7,-24],[-2,-22],[3,-25],[1,-18]]);
  poly(cream,[[-3,-15],[0,-18],[3,-15],[0,-8]]);
  oval(0,6,8,4,fur);box(-2,2,5,2,ink);box(-1,4,3,1,ink);box(-1,2,2,1,rust);
  if(happy){
   oval(0,9,4,4,ink);box(-3,8,7,3,scarlet);box(-2,10,5,2,pink);box(-1,12,3,1,pink)
  }else{
   line(0,5,3,8,1,ink);line(3,8,5,6,1,ink);line(0,5,-3,8,1,ink);line(-3,8,-5,6,1,ink);
   box(-1,8,3,3,ink);box(-1,8,3,2,pink)
  }
 }
 function tail(){
  poly(ink,[[0,6],[-17,9],[-30,3],[-37,-7],[-40,-23],[-39,-32],[-30,-25],[-29,-30],[-17,-20],[-13,-9],[0,-6]]);
  poly(rust,[[0,4],[-17,7],[-29,1],[-36,-10],[-37,-28],[-29,-22],[-27,-26],[-18,-17],[-15,-6],[0,-4]]);
  poly(orange,[[0,2],[-20,4],[-31,-4],[-36,-20],[-25,-23],[-18,-13],[-15,-6]]);
  poly(cream,[[-37,-28],[-29,-22],[-27,-26],[-19,-18],[-20,-11],[-25,-15],[-29,-7],[-31,-12],[-35,-9]]);
  poly(fur,[[-37,-27],[-29,-22],[-27,-25],[-22,-18],[-29,-14],[-35,-17]]);
  box(-28,-4,4,2,light);box(-24,-1,6,2,light)
 }
 function body(){
  oval(0,0,18,18,ink);oval(0,1,16,16,scarlet);
  box(-13,-4,26,17,red);poly(cream,[[-10,-6],[10,-6],[4,8],[0,6],[-5,9]]);
  for(let dir of [-1,1])at(0,0,()=>{
   poly(ink,[[0,0],[11,-4],[10,8],[0,4]]);
   poly(red,[[1,1],[9,-2],[8,6],[1,4]]);
   box(6,0,2,2,pink)
  },dir);
  oval(0,5,5,5,ink);oval(0,5,4,4,brass);oval(0,4,3,3,gold);
  box(-2,2,3,1,fur);box(-3,6,7,1,rust);box(-1,6,3,2,choc)
 }
 function paw(x,y){
  oval(x,y,7,6,ink);oval(x,y,5,5,peach);oval(x,y-1,5,4,cream);
  box(x-3,y-3,6,3,fur);box(x-2,y+2,1,2,peach);box(x+1,y+2,1,2,peach)
 }
 function gong(x,y,holdX,holdY,t){
  // The two cords always end on the same paw and brass rim.
  for(let dir of [-1,1]){
   const u=x+dir*11,v=y-15;
   line(holdX,holdY,u,v,3,ink);line(holdX,holdY,u,v,1,red)
  }
  at(x,y,()=>{
   oval(1,1,21,21,ink);oval(0,0,20,20,ink);oval(0,0,19,19,rust);
   oval(-1,-1,18,18,gold);oval(-1,-1,16,16,brass);
   oval(-1,-1,15,15,rust);oval(0,0,14,14,'#df7c22');
   poly('#ffb12d',[[-14,-2],[-10,-10],[-4,-13],[12,7],[6,12],[0,14]]);
   poly(gold,[[-12,-6],[-10,-10],[-6,-12],[9,10],[6,12]]);
   oval(0,0,9,9,rust);oval(0,-1,8,8,gold);oval(0,0,7,7,brass);
   oval(-1,-2,6,5,'#ffc443');oval(-3,-4,3,2,cream);
   box(-12,-15,3,2,fur);box(-9,-17,5,2,fur);box(10,12,3,2,cream);
   for(let u of [-11,11]){box(u-1,-16,3,3,ink);box(u,-17,2,3,red)}
   if(t>=0&&t<7)oval(0,0,8-t,8-t,cream);
   star(13,-11,3,fur)
  });
  paw(holdX,holdY)
 }
 function mallet(x,y,u,v){
  const dx=R((u-x)*.28),dy=R((v-y)*.28);
  line(x-dx,y-dy,u,v,6,ink);line(x-dx,y-dy,u,v,4,rust);line(x-dx,y-dy-1,u,v-1,2,light);
  oval(u,v,8,8,ink);oval(u,v,6,6,scarlet);oval(u-1,v-1,5,5,red);
  box(u-5,v-3,2,5,pink);box(u-4,v-4,4,2,fur);box(u+3,v-3,2,7,'#cd2346');
  line(u+2,v-5,u+2,v+4,2,gold);paw(x,y)
 }
 function mascot(age,reduce){
  const t=age-strike,hit=t>=0,wind=ease((age-23)/20),swing=ease((age-45)/10);
  const lift=reduce?0:R(1.6*Math.sin(age*.15)-wind*2+4*swing-2*ease(t/11));
  const recoil=reduce?0:hit?R(5*Math.sin(t*.53)*Math.exp(-t/12)):0;
  const tx=reduce?0:R(2.5*Math.sin(age*.2)),gx=26+recoil,gy=15+lift;
  at(-19,26+tx,tail);
  at(-10,20+lift,body);
  line(4,17+lift,30,-19+lift,13,ink);line(4,17+lift,30,-19+lift,10,orange);
  line(22,-7+lift,30,-18+lift,5,light);
  at(-11+(hit?1:0),-10+lift,()=>head(hit&&t<18,!reduce&&age>=15&&age<19,-Math.max(0,lift)));
  const bounce=ease(t/10),push=swing-bounce*.76;
  // The wrist takes a low arc to keep the beater away from the face.
  const bend=Math.sin(Math.PI*push);
  const armX=R(-34+27*push-20*bend),armY=R(17+lift-4*wind+11*push+7*bend);
  const theta=(-1.88-.4*wind)+2.01*push;
  // Ease to the centre of the actual swinging gong at the contact frame.
  const tipX=R(armX+34*Math.cos(theta)),tipY=R(armY+34*Math.sin(theta)+11*bend*bend);
  line(-22,17+lift,armX,armY,13,ink);line(-22,16+lift,armX,armY,10,orange);
  line(-22,14+lift,armX,armY-3,2,light);
  gong(gx,gy,30,-22+lift,t);
  if(!reduce&&age>=49&&t<3){
   for(let j=0;j<3;j++)line(tipX-10-j*3,tipY-6+j*4,tipX-6,tipY-3+j*4,1,j===1?cream:gold)
  }
  mallet(armX,armY,t===0?gx:tipX,t===0?gy:tipY);
  if(hit&&!reduce&&t<21){
   const k=1-(1-t/21)**2;
   for(let i=0;i<11;i++){
    const a=i*2.4-1.16,r=19+k*(12+(i*17)%16);
    const x=R(gx+Math.cos(a)*r),y=R(gy+Math.sin(a)*r);
    star(x,y,Math.max(1,R((1-k)*4)),i%2?gold:fur)
   }
   for(let s of [-1,1])at(gx,gy,()=>{
    for(let i=0;i<2;i++){
     const r=R(22+i*6+k*12);
     line(r-3,-9-i*3,r,-4,2,gold);box(r,-4,2,8,cream);line(r,4,r-3,9+i*3,2,gold)
    }
   },s)
  }
 }
 function sign(hit){
  // Folded ribbon tabs and a stepped enamel frame.
  for(let d of [-1,1])at(0,0,()=>{
   poly(ink,[[43,38],[73,38],[67,48],[73,59],[43,59]]);
   poly(scarlet,[[44,40],[69,40],[64,48],[70,57],[44,57]]);
   box(51,41,15,3,red);box(54,54,12,1,pink);
   poly(choc,[[50,51],[58,58],[50,63]])
  },d);
  function plate(w,y,h,r,c){
   box(-w+r,y,(w-r)*2,h,c);box(-w,y+r,w*2,h-2*r,c);box(-w+2,y+2,(w-2)*2,h-4,c)
  }
  plate(58,27,37,5,ink);plate(56,28,34,5,brass);plate(55,28,32,5,gold);
  plate(53,30,29,4,ink);plate(51,31,27,4,hit?scarlet:violet);
  plate(51,33,24,4,hit?'#9e1749':dark);
  box(-47,28,46,1,fur);box(14,28,28,1,fur);
  for(let d of [-1,1])at(0,0,()=>{
   star(45,44,4,hit?fur:gold);box(39,43,2,3,hit?gold:pink);
   box(46,36,2,1,pink);box(46,52,2,1,pink)
  },d)
 }
 function paint(g,S,label,stage,song){
  if(!canvas){canvas=document.createElement('canvas');canvas.width=180;canvas.height=140;p=canvas.getContext('2d')}
  const age=S.age,t=age-strike,hit=t>=0,reduce=S.reduced;
  const visible=reduce?1:Math.min(ease((age+2)/9),1-ease((age-77)/8));
  const bounce=hit&&t<10?Math.sin(Math.PI*t/10):0;
  const y=R((S.net||S.mode===1?350:329)+(reduce?0:Math.sin(age*.116)*4-31*(1-visible)-bounce*5));
  g.save();g.globalAlpha=visible;
  g.translate(640,y);
  const z=reduce?1:.87+.13*visible+.045*bounce;
  g.scale(z,z);g.imageSmoothingEnabled=false;
  p.clearRect(0,0,180,140);
  at(90,65,()=>{sign(hit);mascot(age,reduce)});
  g.drawImage(canvas,-270,-195,540,420);
  const title=hit?'开战！':S.mode===3?'自由练习':'第 '+S.round+' 局';
  const sz=hit?53:S.mode===3?40:46;
  label(title,hit?8:0,136,sz,'#ae2742','center',ink,7,true);
  label(title,hit?8:0,132,sz,hit?fur:gold,'center',ink,4,true);
  label(stage,0,214,24,cream,'center',ink,7,true);
  if(song&&!hit)label('♪  '+song.name,0,246,20,song.color,'center',ink,6,true);
  g.restore()
 }
 return {strike,frames,paint}
})();
