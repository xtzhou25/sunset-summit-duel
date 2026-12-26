'use strict';
// One path controls both fingertips, the stroke, the seal and the throw's frame data.
const HeartMove=(()=>{
 const protectedAt=25,drawStart=6,closed=40,catchAt=46,landAt=34,standAt=59,freeAt=80;
 const range=396,boostRange=486,damage=18,boostDamage=26,steps=17;
 const center=[18,-46],touch=[[0,-52],[2,-55],[5,-58],[8,-60],[12,-60],[15,-59],[18,-56],[20,-53],[20,-50],[19,-47],[17,-44],[14,-41],[12,-39],[9,-36],[6,-34],[4,-32],[2,-30],[0,-28]];
 const hands=(fr,side)=>[center[0]+side*touch[fr][0],touch[fr][1]];
 const reach=f=>f.boost?boostRange:range;
 const traceFrame=age=>Math.max(0,Math.min(steps,Math.floor((age-drawStart)/2)));
 function poseAt(age){
  return age<drawStart?['wind',Math.floor(age/2)]:age<=catchAt?['charm',traceFrame(age)]:age<catchAt+14?['release',Math.floor((age-catchAt-1)/4)]:['cast',5]
 }
 function taken(age){
  if(age<8)return ['idle',1];
  if(age<24)return ['swoon',Math.floor((age-8)/4)];
  if(age<landAt)return ['tumble',Math.floor((age-24)/2)];
  if(age<standAt)return ['down',1];
  return ['riseup',Math.min(6,Math.floor((age-standAt)/3))]
 }
 function target(a,b){
  const front=(b.x-a.x)*a.face;
  return front>0&&front<=reach(a)&&b.y<=0&&!b.immune&&!b.hold&&b.life>0;
 }
 return {protectedAt,drawStart,closed,catchAt,landAt,standAt,freeAt,steps,range,boostRange,damage,boostDamage,center,hands,reach,traceFrame,poseAt,taken,target};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=HeartMove;
