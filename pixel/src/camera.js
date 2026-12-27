'use strict';
// A single orthographic view for the two fighters. Positions stay in Duel
// units. The HUD, touch pads and hit detection never enter camera space.
const DuelCamera=(()=>{
 const {W,FLOOR,CEILING,LEFT,RIGHT,clamp}=typeof module!=='undefined'&&module.exports?require('./fight.js'):Duel;
 // All skins and attack poses fit 201 left/right, 351 above the foot.
 // Leave room for the centre pause button and the bottom keyboard strip.
 const MID=W/2,TOP=178,GROUND=626,HEAD=352,SIDE=208;
 const home=()=>({center:MID,floor:FLOOR,zoom:1});
 const still={center:MID,floor:GROUND,zoom:(GROUND-TOP)/(HEAD+CEILING)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const curve=t=>t*t*(3-2*t);
 function height(f,phase,age,reason){
  if(phase==='result')return 0;
  if(phase!=='finish')return f.y;
  // After the hit stop, bring airborne fighters back to the deck before
  // settling on the winner. This animation never changes the final snapshot.
  const t=clamp((age-(reason==='K.O.'?10:0))/23,0,1);
  return f.y*(1-t*t)
 }
 function focus(S,age){
  const [a,b]=S.game.p,phase=S.phase,reason=S.game.reason;
  const y1=height(a,phase,age,reason),y2=height(b,phase,age,reason);
  const fight=phase==='fight';
  return {x1:a.x,x2:b.x,y1,y2,v1:fight?a.vy:0,v2:fight?b.vy:0}
 }
 function aim(p,ending){
  const span=Math.abs(p.x2-p.x1);
  // Tight framing for footsies, with flat ends so pushing against a wall
  // or trading jabs doesn't continually pulse the lens.
  const wide=curve(clamp((span-185)/(RIGHT-LEFT-185),0,1));
  const horizontal=Math.min(ending?.968:1.122,1.122-.51*wide);
  const center=MID+((p.x1+p.x2)*.5-MID)*(.87+.13*wide);
  // See the ascent a few ticks early. Ignore low kick hops. When *both*
  // launch, pan partway up with the lower fighter instead of wasting the
  // bottom half of the screen on empty ground.
  const lead=v=>clamp((v-8)*6.3,0,102);
  const high=Math.max(p.y1+lead(p.v1),p.y2+lead(p.v2));
  const low=Math.max(0,Math.min(p.y1+Math.min(0,p.v1)*4.65,p.y2+Math.min(0,p.v2)*4.65));
  const lift=.54*low;
  const base=610+14*curve(clamp(high/146,0,1));
  const zoom=Math.min(horizontal,(base-TOP-5)/(HEAD+high-lift));
  return {center,floor:base+lift*zoom,zoom}
 }
 function fit(lens,p){
  const high=Math.max(p.y1,p.y2)+HEAD,low=Math.min(p.y1,p.y2);
  const left=Math.min(p.x1,p.x2)-SIDE,right=Math.max(p.x1,p.x2)+SIDE;
  // Safety limits are evaluated on real poses, not on predicted motion.
  // This also handles a guest that skips over an entire takeoff.
  const zoom=Math.min(lens.zoom,(GROUND-TOP)/(high-low),(W-12)/(right-left));
  const reach=(MID-6)/zoom;
  const center=clamp(lens.center,right-reach,left+reach);
  const floor=clamp(lens.floor,TOP+high*zoom,GROUND+low*zoom);
  return {center,floor,zoom}
 }
 function track(lens,p,ending){
  const goal=aim(p,ending);
  const z=goal.zoom-lens.zoom;
  const zoom=lens.zoom+clamp(z*(z<0?.204:.094),-.0395,.018);
  return fit({
   center:mix(lens.center,goal.center,.132),
   floor:mix(lens.floor,goal.floor,.258),zoom
  },p)
 }
 // Called by the fixed tick and by authoritative snapshots, never by paint.
 // Fill brief holes at the guest's 30 Hz rate without changing wire format.
 function update(S){
  const {game,age,phase}=S,prev=S.camera;
  if(!game||phase==='menu'){S.camera=null;return}
  const same=prev&&prev.game===game;
  let lens=same?prev.lens:home();
  const p=focus(S,age);
  if(phase==='count')lens=home();
  else if(phase!=='result'){
   const delta=same&&prev.phase===phase?age-prev.age:1;
   if(delta>12||delta<0)lens=fit(aim(p,phase==='finish'),p);
   else if(delta>0){
    for(let i=1;i<=delta;i++){
     let sample=p;
     if(i<delta){
      sample={};
      for(let k in p)sample[k]=mix(prev.p[k],p[k],i/delta)
     }
     lens=track(lens,sample,phase==='finish')
    }
   }
  }
  S.camera={game,age,phase,lens,p}
 }
 function view(S){
  const p=focus(S,S.age),state=S.camera;
  const lens=state?.game===S.game?state.lens:aim(p,S.phase==='finish');
  const {floor,center,zoom}=S.reduced?still:fit(lens,p);
  const shake=S.reduced?0:S.shake;
  const dx=shake?Math.sin(1.61*shake)*S.recoil*shake*.82:0;
  const dy=shake?shake*.38*Math.sin(shake*1.4):0;
  return {x:Math.round(MID-center*zoom+dx),y:Math.round(floor-FLOOR*zoom+dy),zoom}
 }
 return {update,view,height}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=DuelCamera;
