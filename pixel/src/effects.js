'use strict';
// The same event and its age always produce the same drawing. No gameplay RNG,
// timers or individual particle objects. Paint at sprite resolution, then stamp
// the used rectangle onto the arena with nearest-neighbour sampling.
const BattleFX=(()=>{
 const {FLOOR,cast,clamp}=Duel;
 const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin,sat=t=>clamp(t,0,1);
 const cream='#fffbd9',white='#ffffff',sun='#ffdc4d',flame='#ff6b37',rose='#ff558c';
 const aqua='#6ffaff',ice='#c4ffff',blue='#377cff',navy='#473382',ink='#311744';
 const tickLife={hit:23,slam:24,clash:21,block:15,parry:22,poof:14,fire:15,encore:30,
  jump:16,land:14,dash:15,seal:15,caught:28,rise:16};
 let tile,p;
 function stamp(g,x,y,dir,w,h,paint){
  if(!tile){
   tile=document.createElement('canvas');tile.width=tile.height=256;
   p=tile.getContext('2d')
  }
  const a=Math.ceil(w/3),b=Math.ceil(h/3);
  p.clearRect(0,0,a*2,b*2);p.save();p.translate(a,b);p.scale(1/3,1/3);
  paint();p.restore();
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(dir,1);
  g.imageSmoothingEnabled=false;
  g.drawImage(tile,0,0,a*2,b*2,-a*3,-b*3,a*6,b*6);
  g.restore()
 }
 function poly(points,c){
  p.beginPath();p.moveTo(...points[0]);
  for(let j=1;j<points.length;j++)p.lineTo(...points[j]);
  p.closePath();p.fillStyle=c;p.fill()
 }
 function glow(x,y,r,c,power){
  const haze=p.createRadialGradient(x,y,0,x,y,r);
  haze.addColorStop(0,white);haze.addColorStop(.28,c);haze.addColorStop(1,c+'00');
  p.save();p.globalAlpha*=power;p.fillStyle=haze;p.fillRect(x-r,y-r,r*2,r*2);p.restore()
 }
 function ring(x,y,rx,ry,c,w,start=0,end=tau,tilt=0){
  p.beginPath();p.ellipse(x,y,rx,ry,tilt,start,end);p.lineWidth=w;p.strokeStyle=c;p.stroke()
 }
 function glint(x,y,r,c=cream){
  if(r<1)return;
  const h=r*.25;
  poly([[x,y-r*1.24],[x+h,y-h],[x+r,y],[x+h,y+h],[x,y+r*1.24],[x-h,y+h],[x-r,y],[x-h,y-h]],c);
  if(r>8){p.fillStyle=white;p.fillRect(x-h,y-h,2*h,2*h)}
 }
 function gem(x,y,r,c,core=white){
  poly([[x,y-r],[x+r*.72,y],[x,y+r],[x-r*.72,y]],c);
  if(r>7)poly([[x,y-r*.59],[x+r*.36,y],[x,y+r*.59],[x-r*.36,y]],core)
 }
 function shard(x,y,angle,length,w,c,core){
  const dx=cos(angle),dy=sin(angle),u=dx*length,v=dy*length,a=dy*w,b=dx*w;
  const tip=[x+u*.42,y+v*.42],tail=[x-u*.58,y-v*.58];
  poly([tail,[x+a,y-b],tip,[x-a,y+b]],c);
  if(core)poly([tail,[x+a*.5,y-b*.5],tip,[x-a*.18,y+b*.18]],core)
 }
 function ribbon(x,y,rx,ry,start,end,width,c){
  const edge=[],inside=[];
  for(let j=0;j<=28;j++){
   const t=j/28,a=start+(end-start)*t,w=width*Math.pow(sin(pi*t),.72)*(.46+t*.89);
   edge.push([x+rx*cos(a),y+ry*sin(a)]);
   inside.push([x+(rx-w)*cos(a),y+(ry-w)*sin(a)])
  }
  poly(edge.concat(inside.reverse()),c)
 }
 function petal(x,y,r,c){
  p.save();p.translate(x,y);p.scale(r,r);
  poly([[-1,-.5],[-.68,-.86],[-.3,-.86],[0,-.57],[.3,-.86],[.68,-.86],[1,-.5],
   [1,-.1],[.7,.34],[0,1],[-.7,.34],[-1,-.1]],c);
  p.fillStyle=white;p.fillRect(-.62,-.55,.33,.26);p.restore()
 }
 // Carry a cast's silhouette through the impact, even when several effects overlap.
 function candyBurst(d,tone){
  const u=d.age/d.life,out=1-(1-u)**3;
  p.save();p.globalAlpha*=sat((1-u)*2.6);
  if(d.id===0){
   // Three short claw strokes; each glints before it disappears.
   const t=sat(d.age/13);
   if(t<1)for(let i=-1;i<=1;i++){
    const x=i*38+16*t,y=-i*11;
    shard(x,y,-1.03,195*(1-t*t),11*(1-t),tone.deep);
    shard(x,y,-1.03,183*(1-t*t),8*(1-t),tone.color,white);
    glint(x+39*(1-t),y-68*(1-t),12*(1-t),cream)
   }
   for(let i=0;i<3;i++){
    const a=.46+i*2.16;
    p.save();p.translate(cos(a)*(75+out*90),sin(a)*(70+out*71)-u*36);
    p.rotate(.36*sin(a));const z=.53*(1-u);p.scale(z,z);candy(0);p.restore()
   }
  }
  if(d.id===1){
   for(let i=0;i<9;i++){
    const a=i*tau/9,r=53+(i%2?82:131)*out;
    const x=r*cos(a),y=.78*r*sin(a)+34*u*u-55*u;
    p.save();p.translate(x,y);p.rotate(.4*cos(a));
    petal(0,0,(i%2?16:21)*(1-u),sun);petal(0,0,(i%2?13:17)*(1-u),rose);p.restore()
   }
  }
  if(d.id===3){
   for(let i=0;i<10;i++){
    const a=i*2.4,r=37+out*(66+i%4*25),x=r*cos(a),y=r*sin(a)*.63-92*u;
    const s=(12+i%3*8)*(1-u*.5),pop=.41+.058*i;
    if(u>pop){glint(x,y,Math.max(0,11-70*(u-pop)),white);continue}
    glow(x,y,s,tone.hi,.46);ring(x,y,s,s,tone.color,4);
    ring(x,y,s-2,s-2,white,3,3.45,4.68);ring(x,y,s-1,s-1,aqua,3,.48,1.84);
    glint(x-4,y-s*.68,5,white)
   }
  }
  if(d.id===4){
   for(let j=0;j<18;j++){
    const a=j*2.4,r=32+(.44+j%4*.22)*out*168;
    const x=cos(a)*r,y=sin(a)*r*.58+168*u*u-68*u;
    shard(x,y,a+u*6,(1-u)*29,6*(1-u),[cream,rose,aqua,sun][j%4],cream)
   }
   for(let i of [-1,1]){
    p.save();p.scale(i,1);
    ribbon(0,8,29+out*110,25+out*15,-1.76,1.56,12*(1-u),sun);
    shard(42+u*60,-51,-1.57,(1-u)*181,5*(1-u),tone.color,cream);
    p.restore()
   }
  }
  p.restore()
 }
 function groundWave(d,tone){
  const k=d.age/d.life;
  const r=30+(1-(1-k)**3)*146;
  p.save();p.globalAlpha*=sat(2.5*(1-k));
  for(let dir of [-1,1]){
   p.save();p.scale(dir,1);
   ribbon(0,0,r,30,-.33,1.72,7*(1-k),tone.hi);
   for(let j=0;j<5;j++){
    const u=j/5;
    const x=(.44+.7*u)*r,y=-Math.sin(k*pi)*(110-u*94);
    if(d.type==='slam'&&j%2)petal(x,y,19*(1-k),rose);
    else shard(x,y,-.7+u*.66,59*(1-k),7*(1-k),tone.color,cream)
   }
   p.restore()
  }
  p.restore()
 }
 // A few long splinters leave first. Smaller stars linger on falling arcs.
 function debris(d,n,range,palette,hearts=false){
  const t=d.age/d.life,out=1-(1-t)**3;
  p.save();p.globalAlpha*=sat(3*(1-t));
  for(let j=0;j<n;j++){
   const a=j*2.4+.46+d.id*.19,reach=range*(.48+(j*17%29)/48);
   const r=reach*(.16+out*.85),x=cos(a)*r,y=sin(a)*r*.78+86*t*t-48*t;
   const s=(6+j%5)*Math.min(1,1.6*(1-t)),c=palette[j%palette.length];
   if(hearts&&j%3===0)petal(x,y,s*1.3,c);
   else if(j%4===2)glint(x,y,s*(.5+sin(pi*sat(t*1.35)))*1.18,c);
   else if(j%4===1)gem(x,y,s,c);
   else shard(x,y,a+t*.44,(15+j%6*6)*(1-t),s*.49,c,cream)
  }
  p.restore()
 }
 function shock(d,tone,big){
  const cross=d.type==='clash',slam=d.type==='slam';
  const t=sat(d.age/(big?13:9)),out=1-(1-t)**3;
  const size=d.super||d.crushed?1.32:big?1.08:.79;
  const skill=d.name==='cast',cake=skill&&d.id===4;
  const hot=cross?rose:slam?'#ff7cae':skill?tone.deep:flame;
  const rim=cross?aqua:slam?'#ffbbd6':skill?tone.color:sun;
  if(slam||d.name==='sweep')groundWave(d,slam?cast[3]:tone);
  if(d.crushed)shield(d,true);
  if(t<1){
   p.save();p.scale(size,size);
   p.globalAlpha=sat((1-t)*2);
   glow(0,0,118+42*t,hot,.76);
   // A broken pressure ring expands perpendicular to the direction of the hit.
   const r=28+out*101;
   if(big||cross){
    p.save();p.rotate(.28);
    for(let i of [0,pi]){
     ribbon(0,0,r*.71,r,i+.03+t*.35,i+2.53+t*.35,10*(1-t)+3,tone.hi);
     ring(0,0,r*.79,r*1.08,rim,3,i+.65,i+2.36)
    }
    p.restore()
   }
   for(let i=0;i<(big?9:6);i++){
    const a=i*2.4-.16,dx=cos(a),dy=sin(a),len=(1-t)*(i%2?73:106)+13;
    const k=(.34+.1*(i%3)+out*.79);
    shard(dx*85*k,dy*89*k,a,len,6*(1-t)+3,i%3?rim:tone.color,white)
   }
   p.rotate(cross?.74:slam?-.35:cake?1.53:d.name==='dive'?.58:d.name==='spin'?.32:-.18);
   const strength=(.75+.36*sat(t*6))*(1-t*t);
   const unit=strength*(skill||slam?.84:1);
   p.scale(unit,unit*(d.name==='sweep'||slam?.67:1));
   const vertices=[[141,0],[39,12],[62,55],[15,32],[-8,94],[-19,31],[-83,68],[-43,13],
    [-111,0],[-29,-13],[-65,-61],[-12,-34],[13,-112],[20,-28],[78,-62],[38,-11]];
   for(const [k,c] of [[1.07,tone.deep],[1,hot],[.86,rim],[.64,cream],[.43,white]]){
    p.save();p.scale(k,k);poly(vertices,c);p.restore()
   }
   glint(0,0,56,white);p.restore()
  }
  if(skill)candyBurst(d,tone);
  debris(d,skill?7:big?18:11,177*size,[rim,white,tone.color,tone.hi,hot],slam)
 }
 // Each outline is centred on the defending hand. The guard colour
 // belongs to the defender, even when hit by a projectile from behind.
 const shieldShapes=[
  [[-67,-92],[-23,-65],[20,-65],[62,-92],[59,-34],[67,6],[57,41],[0,91],[-56,41],[-68,5],[-61,-35]],
  [[0,-45],[25,-69],[55,-65],[77,-37],[77,-2],[61,33],[0,90],[-61,33],[-77,-2],[-77,-37],[-55,-65],[-25,-69]],
  [[0,-106],[54,-62],[69,-11],[43,56],[0,108],[-43,56],[-69,-11],[-54,-62]],
  Array.from({length:24},(_,i)=>[78*cos(i*pi/12),83*sin(i*pi/12)]),
  [[0,-88],[52,-65],[69,-40],[69,34],[53,49],[53,65],[0,87],[-53,65],[-53,49],[-69,34],[-69,-40],[-52,-65]]
 ];
 function bubble(x,y,r,c){
  p.fillStyle=c+'49';p.beginPath();p.arc(x,y,r,0,tau);p.fill();
  ring(x,y,r,r,c,4);ring(x,y,r*.77,r*.77,white,4,3.53,4.72);
  glint(x+r*.6,y+r*.48,r*.27,ice)
 }
 function crest(id,perfect){
  const tone=cast[id],path=shieldShapes[id];
  const enamel=p.createLinearGradient(0,-80,0,90);
  enamel.addColorStop(0,tone.hi);enamel.addColorStop(.37,tone.color);
  enamel.addColorStop(.52,tone.deep);enamel.addColorStop(1,ink);
  for(const [scale,c] of [[1.04,ink],[1,perfect?sun:tone.deep],[.93,perfect?white:tone.hi],[.86,enamel]]){
   p.save();p.scale(scale,scale);poly(path,c);p.restore()
  }
  if(id===0){
   for(const side of [-1,1]){
    p.save();p.scale(side,1);
    poly([[31,-56],[56,-78],[52,-41]],'#ffb8e8');
    for(let j=0;j<3;j++)shard(48,j*13-11,(j-1)*.29,33,3,ice);
    p.restore()
   }
  }else if(id===1){
   for(const side of [-1,1])glint(48*side,-35,16,white);
   gem(0,59,12,sun)
  }else if(id===2){
   for(let side of [-1,1]){
    p.save();p.scale(side,1);
    poly([[0,-86],[41,-51],[52,-5],[0,85],[17,-7]],'#bdffff88');
    gem(0,side*68,14,ice);p.restore()
   }
  }else if(id===3){
   ring(0,0,58,64,white,7,3.39,4.58);
   for(let [x,y,r] of [[53,-51,20],[-57,48,16],[72,-17,11]])bubble(x,y,r,tone.hi)
  }else{
   p.fillStyle=cream;p.fillRect(-57,21,114,9);p.fillRect(-44,40,88,6);
   for(let i=-3;i<=3;i++){
    const x=i*16,y=-43+Math.abs(i)*3;
    p.fillStyle=cream;p.beginPath();p.arc(x,y,11,0,tau);p.fill();
    p.fillRect(x-6,y,12,i%2?12:21)
   }
   gem(0,-61,14,rose)
  }
  p.save();
  const k=id===4?.86:1;
  p.scale(k,k);candy(id);p.restore();
  glint(-41,-51,13,white);glint(36,43,8,cream)
 }
 function shield(d,broken=false){
  const perfect=d.type==='parry',t=d.age/d.life,id=d.defender,tone=cast[id];
  if(broken){
   p.save();p.globalAlpha=sat(1.4-t*2);
   for(let i=0;i<10;i++){
    const a=i*2.39,r=54+t*122;
    p.save();p.translate(cos(a)*r*.67,sin(a)*r+93*t*t);p.rotate(a+3*t);
    poly([[-6,-25],[15,-17],[19,21],[-12,3]],tone.deep);
    poly([[-4,-22],[13,-15],[16,15],[-9,3]],tone.color);
    shard(0,-10,-1.96,26,4,tone.hi,white);p.restore()
   }
   p.restore();return
  }
  const r=1-(1-t)**3;
  p.save();p.globalAlpha=sat(3*(1-t));
  glow(0,0,perfect?162:129,tone.color,.68);
  p.save();p.scale(.75+.17*r,.82+.15*r);
  crest(id,perfect);p.restore();
  if(perfect){
   for(let j of [-1,1]){
    p.save();p.scale(j,1);
    ribbon(0,0,71+r*70,81+r*70,-1.32+t,1.27+t,14*(1-t),aqua);
    for(let i=0;i<3;i++)gem((63+r*58)*cos(i*.62-.64),(72+r*65)*sin(i*.62-.64),12*(1-t),cream);
    p.restore()
   }
   glint(-58,0,61*(1-t),white);
   shard(-21,0,-.69,318*(1-t),6,cream,white)
  }
  for(let i=0;i<7;i++){
   const a=1.85+i*.43,radius=(31+r*89)*(.75+.32*(i%2));
   shard(-42+cos(a)*radius,sin(a)*radius,a,(1-t)*(i%2?49:24),6*(1-t),i%2?white:tone.color,tone.hi)
  }
  glint(-61,0,31*(1-t),white);p.restore()
 }
 // A translucent back layer signals guard before impact. A neutral
 // retreat far from danger should never cover the character in a dome.
 function guard(g,f,other,shots,t,mild){
  if(!f.blocked&&!f.blocking)return;
  const near=Math.abs(other.x-f.x)<356;
  if(!f.blocked&&!near&&f.walking&&!shots.some(q=>q.i!==f.i&&Math.abs(q.x-f.x)<344))return;
  const tone=cast[f.id],h=f.crouch?111:162,w=f.crouch?124:139;
  stamp(g,f.x,FLOOR-h+6,f.face,189,205,()=>{
   p.globalAlpha=f.blocked?.96:.63;
   p.fillStyle=tone.color+'3f';p.beginPath();p.ellipse(0,0,w,h,0,0,tau);p.fill();
   ring(0,0,w,h,tone.deep,12);ring(0,0,w,h,tone.hi,6);
   ring(0,0,w-9,h-11,tone.color,5,-1.38,1.22);
   ring(0,0,w+7,h+8,white,5,-1.16,-.41);
   if(mild)return;
   const time=t*.043;
   for(let i=0;i<6;i++){
    const a=time+i*pi/3,x=(w+7)*cos(a),y=(h+7)*sin(a);
    if(f.id===0)ring(0,0,w+17,h+15,tone.color,4,a,a+.56);
    if(f.id===1)petal(x,y,11,cream);
    else if(f.id===2)gem(x,y,11,ice);
    else if(f.id===3)bubble(x,y,9+3*sin(2*a),tone.hi);
    else if(f.id===4)shard(x,y,a+.48,19,6,i%2?rose:cream,white);
    else glint(x,y,11,white)
   }
  })
 }
 // Air jump opens like a pair of little wings with a horizontal take-off ring.
 function wings(d,tone){
  const t=d.age/d.life,k=1-(1-t)**4;
  p.globalAlpha=sat(1.9*(1-t));
  glow(0,-5,102,tone.color,.51);
  for(let side of [-1,1]){
   p.save();p.scale(side,1);
   p.translate(22+k*22,-2-14*k);p.rotate(.37-k*.58);
   p.scale(.55+k*.47,1-t*.53);
   for(let n=2;n>=0;n--){
    p.save();p.translate(1,n*9);p.rotate(n*.25);
    const length=(93-n*19)*(.83+.16*k);
    const shape=[[0,2],[14,-17],[length*.59,-20],[length,-39],[length-9,-15],
     [length*.61,-1],[24,6],[3,9]];
    poly(shape,tone.deep);
    p.translate(4,-1);p.scale(.89,.82);poly(shape,tone.color);
    p.translate(2,-3);p.scale(.89,.74);poly(shape,cream);
    p.restore()
   }
   p.restore()
  }
  const r=53+102*k;
  ring(0,5,r,r*.18,tone.deep,8*(1-t));
  ring(0,3,r,r*.18,tone.hi,5*(1-t)+1);
  for(let n of [0,pi])ribbon(0,4,r+13,r*.22,n+1.6*t,n+1.6*t+2.74,7*(1-t),white);
  gem(0,0,31*(1-t),tone.deep,tone.color);glint(0,-1,17*(1-t),white);
  for(let i=0;i<9;i++){
   const x=(i-4)*(20+21*k),y=(i*7%5-2)*16-44*t+17*t*t;
   if(i%2)gem(x,y,12*(1-t),tone.color);
   else glint(x,y,(6+i)*(1-t),cream)
  }
 }
 function dust(d,tone){
  const dash=d.type==='dash',land=d.type==='land',t=d.age/d.life,k=1-(1-t)**3;
  p.globalAlpha=.9*sat(2.8*(1-t));
  const r=40+k*(land?97:73);
  if(!dash)ring(0,-1,r,6+k*11,tone.hi,6*(1-t)+1,.09,pi-.09);
  for(let side of dash?[-1]:[-1,1]){
   p.save();p.scale(side,1);
   for(let i=0;i<4;i++){
    const x=21+i*11+k*(15+17*i),y=-5-(i%2?19:5)*k;
    const w=(1-t)*(29+(i*37%14)),h=w*(.61+.28*(i%2));
    const puff=[[x-w,y],[x-w*.74,y-h*.63],[x-w*.32,y-h*.66],[x-w*.13,y-h],
     [x+w*.54,y-h],[x+w*.79,y-h*.45],[x+w,y-h*.35],[x+w,y],[x+w*.6,y+h*.37],[x-w*.5,y+h*.37]];
    poly(puff,tone.color);p.save();p.translate(-2,-4);poly(puff,cream);p.restore();
    if(i)shard(x+17,y-(land?16:34)*k,land?-.16:-.62,w*1.46,4*(1-t),i%2?tone.hi:white)
   }
   if(dash){
    for(let j=0;j<5;j++)shard(41+61*k+(j%2)*24,-49-j*27,.04,156*(1-t),5,j%2?white:tone.color)
   }else if(!land)ribbon(4,-78,86+9*k,79,1.66,.28,11*(1-t),tone.hi);
   glint(r+22,-20-k*23,10*(1-t),tone.hi);
   p.restore()
  }
 }
 function special(d,tone){
  const t=d.age/d.life,k=1-(1-t)**3;
  const heart=d.type==='caught'||d.type==='seal',big=d.type==='encore',fire=d.type==='fire';
  const r=big?249:heart?113:fire?91:68;
  const palette=heart?[rose,'#ffd4fc',cream,'#ff8fb8']:[tone.color,cream,tone.hi,sun];
  if(big||heart||fire){
   p.save();p.globalAlpha=1-t;
   glow(0,0,r*.84,heart?rose:tone.color,.54);
   for(let i of [0,pi]){
    ribbon(0,0,r*(.43+k*.57),r*(.3+k*.67),i+t*2,i+t*2+2.86,14*(1-t),palette[0]);
    ribbon(0,0,r*(.4+k*.55),r*(.27+k*.66),i+.2+t*2,i+t*2+2.81,8*(1-t),cream)
   }
   if(big)for(let i=0;i<13;i++){
    const a=i*tau/13,dx=cos(a),dy=sin(a);
    shard(dx*r*k,dy*r*k,a,(1-t)*159,13,sun,white)
   }
   p.restore()
  }
  debris(d,big?29:heart?13:9,r,palette,heart||d.id===1)
 }
 function add(S,e){
  const life=tickLife[e.type];if(!life)return;
  const f=S.game.p[e.i??0],victim=S.game.p[1-f.i];
  if(e.type==='fire'&&f.id===4)return;
  const guard=e.type==='parry'||e.type==='block',air=e.type==='jump'&&e.y>0;
  const under=!air&&['jump','land','dash','rise','encore','fire'].includes(e.type);
  const x=guard?victim.x-e.dir*92:e.x,y=guard?FLOOR-(victim.crouch?83:132):FLOOR-(e.type==='encore'?154:e.y||0);
  const big=e.type==='clash'||e.type==='slam'||!!e.crushed||!!e.super||e.dmg>=12;
  S.fx.push({type:e.type,id:f.id,defender:victim.id,i:f.i,x,y,dir:e.dir||1,name:e.name,super:!!e.super,
   crushed:e.crushed,big,age:0,life:air?23:life,air,under})
 }
 function draw(g,d,reduced,f,other){
  const tone=cast[d.id],hit=d.type==='hit'||d.type==='slam'||d.type==='clash';
  const guard=d.type==='parry'||d.type==='block';
  if(reduced&&!(hit||guard||d.air||d.type==='caught'))return;
  const radius=reduced?85:d.type==='encore'?367:hit?(d.big?285:201):197;
  // Let the opening wings follow the first part of the impulse, then trail off.
  const lift=d.air?clamp(d.y-(FLOOR-f.y)-8,0,62):0;
  const shift=d.air?clamp(f.x-d.x,-46,46):0;
  stamp(g,d.x+shift,d.y-lift,d.dir,radius,radius,()=>{
   if(reduced){
    p.globalAlpha=1-d.age/d.life;
    if(d.air)ring(0,0,63,11,tone.hi,7);
    else if(guard){p.scale(.69,.69);crest(d.defender,d.type==='parry')}
    else if(hit)glint(0,0,d.big?45:30,d.crushed?rose:sun);
    else petal(0,0,25,rose);
   }else if(hit)shock(d,tone,d.big);
   else if(guard)shield(d);
   else if(d.air){
    wings(d,tone);
    // Keep the opponent's eyes visible through a jump directly overhead.
    const x=(other.x-d.x-shift)*d.dir,y=FLOOR-other.y-218-(d.y-lift);
    if(Math.abs(x)<228&&Math.abs(y)<110){
     p.globalCompositeOperation='destination-out';p.globalAlpha=1;
     p.translate(x,y);p.scale(1.36,.81);glow(0,0,85,white,.92)
    }
   }
   else if(d.type==='jump'||d.type==='dash'||d.type==='land')dust(d,tone);
   else special(d,tone)
  })
 }
 // Strike trails use move age, so hit-stop holds the sweep with the limb.
 function strike(g,f,reduced){
  const name=f.act;
  if(!name||name==='charm'||name==='cast'||reduced)return;
  const [prep,live]=Duel.moves[name],age=f.age-prep;
  if(age< -3||age>=live+4)return;
  const tone=cast[f.id],t=(age+3)/(live+7),swell=sat((age+4)/4);
  const punch=name==='jab'||name==='cross'||name==='heavy';
  const px=f.x+f.face*92,py=FLOOR-f.y-115;
  stamp(g,px,py,f.face,244,218,()=>{
   p.translate(-92,115);p.globalAlpha=.97*swell*sat((1-t)*2);
   if(punch){
    const heavy=name==='heavy',reach=Duel.moves[name][8],y=-Duel.moves[name][9];
    p.translate(reach*swell,y);p.rotate(-.11);
    glow(-26,0,72,tone.color,.6);
    for(let i=-2;i<=2;i++){
     const x=-43+i*7+t*44,y=i*(heavy?17:12),w=(heavy?159:101)*(1-.11*Math.abs(i));
     shard(x,y,0,w,heavy?8:5,tone.deep);
     shard(x,y-2,0,w*.97,heavy?7:4,tone.color,cream)
    }
    ribbon(-48,0,68,heavy?51:32,-1.32+.42*t,1.57+.32*t,heavy?18:11,tone.hi);
    if(heavy)glint(12,9-26*t,16,white)
   }else{
    const spin=name==='spin',low=name==='sweep',down=name==='dive';
    const len=spin?2.97:low?1.84:down?1.25:1.59;
    const a=(low?.12:down?-.38:spin?-.24:-.64)+(spin?1.35:.91)*t;
    const rx=spin?186:177,ry=low?58:spin?133:136;
    const y=low?-58:down?-63:spin?-116:-101;
    const w=spin?39:31,head=a+(down?.77:.46),tail=head-len*swell;
    ribbon(0,y,rx+6,ry+6,tail-.04,head+.06,w+9,tone.deep);
    ribbon(0,y,rx+4,ry+3,tail,head,w+1,tone.color);
    ribbon(0,y,rx,ry,tail+.24,head-.02,w*.59,cream);
    ribbon(0,y,rx+15,ry+17,tail-.21,head-.37,7,tone.hi);
    if(spin)ribbon(0,y,rx-42,ry-31,tail+.79,head+.3,9,tone.hi);
    for(let j=0;j<6;j++){
     const u=tail+(head-tail)*(j/7);
     glint((rx+16+j%3*8)*cos(u),y+(ry+16+j%3*8)*sin(u),4+j%3*3,j%2?tone.hi:white)
    }
   }
  })
 }
 // Small hand-pixelled candy sprites. Units inside this function are sprite pixels.
 function candy(id){
  const box=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h)};
  function disk(x,y,rx,ry,c){
   for(let j=-ry;j<=ry;j++){
    const k=Math.round(rx*Math.sqrt(1-(j/(ry+.2))**2));
    box(x-k,y+j,2*k+1,1,c)
   }
  }
  p.save();p.scale(3,3);
  if(id===0){
   const toe=[[-10,-4],[-4,-9],[4,-9],[10,-4]];
   for(const [pad,c] of [[2,ink],[1,'#8040c6'],[0,'#d285ff']]){
    for(const [x,y] of toe)disk(x,y,2+pad,3+pad,c);
    for(const d of [-1,1])disk(4*d,6,5+pad,4+pad,c);
    disk(0,3,6+pad,5+pad,c)
   }
   for(const [x,y] of toe){box(x-1,y-2,2,2,cream);box(x,y+1,2,2,'#fbb4ff')}
   disk(-1,3,5,4,'#ffbefa');
   for(const [i,k] of [4,5,5,4,3,2,1].entries())box(-k,2+i,k*2+1,1,white);
   box(0,2,1,1,'#dd84f4');box(-1,1,3,1,'#ffbefa')
  }else if(id===1){
   for(const [z,c] of [[13,ink],[11,sun],[9,'#cc3658'],[8,'#ff6597']]){
    const r=Math.floor(z*.56);
    for(const d of [-1,1])disk((z-r)*d,-Math.floor(z*.31),r,r,c);
    for(let i=0;i<=z;i++){const k=z-i;box(-k,i,2*k+1,1,c)}
   }
   disk(-4,-4,3,2,'#ffadc6');box(-5,-6,3,2,white);box(-7,-4,2,3,cream);
   box(2,-5,3,1,'#ffbdd0');box(0,1,1,4,cream);box(-1,2,3,1,cream)
  }else if(id===2){
   // Twin narrow sky-blue ribbons and a crystal centre.
   for(const side of [-1,1]){
    p.save();p.scale(side,1);
    poly([[1,0],[8,1],[12,13],[7,11],[5,15]],ink);
    poly([[2,1],[7,2],[10,11],[7,9],[5,12]],'#67daff');
    poly([[0,-3],[12,-10],[16,-8],[16,6],[12,9],[0,4]],ink);
    poly([[1,-2],[12,-8],[14,-7],[14,5],[12,7],[1,3]],'#71dcff');
    poly([[3,-2],[12,-6],[14,-5],[12,-3],[3,0]],white);
    poly([[3,1],[11,1],[12,5]],'#3887dd');p.restore()
   }
   gem(0,0,7,ink,ice);gem(0,0,5,white,rose)
  }else if(id===3){
   for(const [r,c] of [[9,ink],[8,'#bf3569'],[7,'#ff6995']]){
    for(const d of [-1,1])disk(d*4,0,r,r+1,c);disk(0,4,r-1,r-1,c)
   }
   disk(-4,-2,6,6,'#ffabb3');disk(4,-2,6,5,'#ff8aaa');
   box(-7,-6,4,2,cream);box(-9,-4,2,3,cream);
   box(0,-7,1,4,'#e14f7a');box(1,-3,1,3,'#ee5c80');box(5,5,3,1,'#ffc8be');
   box(-1,-12,3,5,ink);box(-3,-13,3,2,ink);
   disk(6,-10,6,3,ink);disk(6,-10,5,2,'#31aa76');box(9,-13,4,2,ink);
   box(4,-11,5,1,'#e1ff91');box(2,-10,4,1,'#97e776')
  }else if(id===4){
   box(-17,-9,35,22,ink);box(-15,-7,31,18,'#e77b2c');
   box(-15,-6,31,5,'#ffe083');box(-15,1,31,3,cream);box(-15,5,31,3,'#ffb543');
   box(-15,9,31,1,'#ffdc76');box(-15,4,31,1,'#ff9f42');box(13,-5,3,14,'#a238494c');
   for(let j=-2;j<=2;j++){
    const x=j*6,y=-8+Math.abs(j)%2;
    disk(x,y,5,5,ink)
   }
   for(let j=-2;j<=2;j++){
    const x=j*6,y=-8+Math.abs(j)%2;
    disk(x,y,4,4,cream);disk(x-1,y-1,3,2,white);
    box(x-1,y+1,2,3,j%2?rose:'#e88927');
    if(j%2)box(x+1,y+2,2,5,cream)
   }
   disk(1,-15,6,5,ink);disk(1,-15,4,4,'#ed345d');
   box(-2,-17,2,2,cream);box(2,-14,1,1,cream);
   box(-3,-21,9,3,ink);box(1,-22,4,3,'#247966');box(0,-21,3,1,'#a1f188')
  }
  p.restore()
 }
 function emblem(id,x,y,size){
  p.save();p.translate(x,y);p.scale(size,size);candy(id);p.restore()
 }
 // Keep impairments anchored to the body, not to the hit spark. The
 // static variants preserve the shape and colour without pulsing or orbiting.
 function status(g,f,t,mild){
  if(f.hold){
   const age=f.hold.age;
   if(age<10||age>=30||mild)return;
   const u=(age-10)/20;
   // The two ribbons meet at a blue bow before the charm's tumble.
   stamp(g,f.x,FLOOR-97,1,169,103,()=>{
    p.globalAlpha=sat(u*5)*sat((1-u)*4);
    const r=128-36*u,k=sat(u*2);
    for(const side of [-1,1]){
     p.save();p.scale(side,1);
     ribbon(0,0,r,31,pi,pi-k*pi/2,12,side<0?rose:aqua);
     ring(0,0,r-6,24,cream,4,pi-k*pi/2,pi);
     glint(r*cos(pi-k*pi/2),26*sin(pi-k*pi/2),11,white);p.restore()
    }
    if(k===1)emblem(2,0,26,.64)
   });
   return
  }
  const key=f.status;
  if(!key)return;
  const clock=mild?0:t,fade=mild?1:sat(f.statusTime/9);
  const y=FLOOR-f.y;
  if(key==='seal'){
   // A crossed paw seal emits pairs of sound waves beside the shoulder.
   stamp(g,f.x-f.face*118,y-(f.crouch?100:172),1,94,90,()=>{
    p.globalAlpha=fade;
    glow(0,0,72,cast[0].deep,.69);
    for(const side of [0,pi])for(let j=0;j<2;j++){
     const r=51+(clock*1.45+14*j)%28;
     ring(0,0,r,r,cast[0].hi,4,side-.58,side+.58)
    }
    ring(0,0,43,43,ink,12);ring(0,0,43,43,cast[0].color,6);
    emblem(0,0,0,.73);
    shard(0,0,-.81,119,10,ink);shard(0,0,-.81,116,6,rose,white)
   })
  }else if(key==='root'){
   // The golden ankle chain closes on a heart-shaped lock.
   stamp(g,f.x,y-37,1,157,86,()=>{
    p.globalAlpha=fade;
    ring(0,26,112,14,cast[1].deep,10);ring(0,26,112,14,sun,5);
    for(let side of [-1,1]){
     p.save();p.scale(side,1);
     for(let j=0;j<6;j++){
      const x=28+j*15,v=4-23*(j/5)**2;
      ring(x,v,12,j%2?5:8,ink,9,0,tau,-.1*j);
      ring(x,v,12,j%2?5:8,j%2?cream:sun,5,0,tau,-.1*j)
     }
     glint(110,-25,12+4*sin(clock*.36+side),cream);p.restore()
    }
    glow(0,0,58,sun,.68);
    ring(0,-14,18,23,ink,14,pi,tau);ring(0,-14,18,23,sun,8,pi,tau);
    emblem(1,0,6,.72);p.fillStyle=ink;p.fillRect(-6,-4,12,12);p.fillRect(-3,5,6,10)
   })
  }else if(key==='slow'){
   // Clinging peach soda bubbles rise from the feet.
   stamp(g,f.x,y-58,-f.face,161,124,()=>{
    p.globalAlpha=fade;
    for(let j=0;j<8;j++){
     const u=((clock+13*j)%54)/54,side=j%2?1:-1;
     const x=side*(48+47*u+13*cos(6*u+j)),v=49-113*u;
     p.globalAlpha=fade*(1-u*.74);
     bubble(x,v,10+(j%3)*7+4*sin(u*pi),j%3?cast[3].color:cast[3].hi)
    }
    p.globalAlpha=fade;
    bubble(87,16,38,cast[3].color);emblem(3,87,18,.59)
   })
  }else if(key==='daze'){
   // A little dollop and three five-pointed stars, below the HUD limit.
   stamp(g,f.x,y-305,1,149,66,()=>{
    p.globalAlpha=fade;
    ring(0,0,107,17,'#a44730',7);ring(0,0,107,17,sun,4);
    for(let j=0;j<3;j++){
     const a=clock*.145+j*tau/3;
     p.save();p.translate(106*cos(a),18*sin(a)-5);p.rotate(a*.42);
     for(const [r,c] of [[27,ink],[21,j===1?cream:sun],[12,white]]){
      poly(Array.from({length:10},(_,k)=>{
       const rad=k%2?r*.49:r,angle=k*pi/5-pi/2;
       return [cos(angle)*rad,sin(angle)*rad]
      }),c)
     }
     p.restore()
    }
    emblem(4,0,23,.62)
   })
  }
 }
 // Signed slide speed follows the impacted body even on a 30 Hz guest.
 // Keep streaks behind the silhouette, and skid sparks down at shoe level.
 function slide(g,f,t){
  const speed=Math.abs(f.slide),dir=Math.sign(f.slide);
  if(speed<4||f.stun&&f.stun===f.stunTime)return;
  const tone=cast[f.id],force=sat((speed-4)/22);
  if(f.stun){
   const slope=clamp(-f.vy/speed,-.32,.27);
   stamp(g,f.x-dir*112,FLOOR-f.y-133,dir,158,155,()=>{
    p.globalAlpha=.45+.43*force;
    for(let i=0;i<5;i++){
     const phase=((t+3*i)%9)/9,x=26-55*phase;
     const y=(i-2)*38+slope*(x-112);
     const len=(66+(i%2)*60+34*phase)*force;
     shard(x,y,slope,len,3+i%2*3,tone.color,white);
     if(i%2)glint(x-len*.62,y-slope*len*.62,force*(12-6*phase),tone.hi)
    }
   })
  }
  if(f.y>16)return;
  stamp(g,f.x-dir*55,FLOOR-18,dir,131,57,()=>{
   for(let j=0;j<4;j++){
    const u=((t+2*j)%9)/9;
    const x=29-u*(77+speed),y=10-29*u*(j%2?.65:1);
    p.globalAlpha=.8*(1-u)*sat(speed/12);
    shard(x,y,-.21,32+u*49,9-6*u,tone.hi,white);
    glint(x-16,y-12,9-6*u,cream)
   }
  })
 }
 function halo(g,f,reduced){
  if(f.act!=='charm'||f.age<HeartMove.protectedAt||f.age>HeartMove.catchAt)return;
  const t=reduced?0:(f.age-HeartMove.protectedAt)/(HeartMove.catchAt-HeartMove.protectedAt);
  stamp(g,f.x,FLOOR-f.y-158,f.face,191,202,()=>{
   p.globalAlpha=.84;
   const c=f.boost?sun:aqua;
   for(let j=0;j<4;j++){
    const start=j*pi*.5+t;
    ribbon(0,0,132,167,start,start+1.26,7,c);
    ribbon(0,0,138,173,start+.32,start+1.39,3,white);
    const x=130*cos(start),y=166*sin(start);
    gem(x,y,11,c);
    if(!reduced)glint(x,y,8,white);
    petal(131*cos(start+.86),165*sin(start+.86),7,rose)
   }
  })
 }
 function marker(g,q,reduced){
  const k=1-q.delay/(q.super?8:17),w=q.super?101:84;
  stamp(g,q.x,FLOOR-181,1,156,225,()=>{
   p.translate(0,181);glow(0,-8,w,rose,.64);
   ring(0,0,w,15,ink,10);ring(0,0,w,15,rose,6);
   ring(0,0,w,15,cream,5,-pi*.5,tau*k-pi*.5);
   ring(0,0,w*(1.43-.41*k),23-7*k,sun,3);
   for(let n of [-1,1]){
    p.save();p.scale(n,1);
    const x=w*(1.3-.3*k);
    poly([[x,-14],[x+16,-24],[x+16,-4]],cream);
    if(q.delay&&!reduced)for(let i=0;i<7;i++){
     const y=-30-i*46+Math.round(k*46);
     shard(w*.59,y,pi*.5,30,3,'#ffc5a669');
     if(i%3===0)glint(w*.54,y,6,cream)
    }
    p.restore()
   }
   if(!q.delay)return;
   p.translate(0,-363+Math.round(21*k));
   gem(0,0,51,ink,rose);gem(0,0,45,sun,'#c32850');gem(0,0,34,'#c32850','#c32850');
   p.fillStyle=white;p.fillRect(-4,-20,9,23);p.fillRect(-4,8,9,9)
  })
 }
 function shot(g,q,reduced){
  if(q.id===4)marker(g,q,reduced);
  if(q.delay)return;
  const tone=cast[q.id],cake=q.id===4,boost=q.super,scale=boost?1.27:1;
  // With the higher drop, six samples span the full old wake length.
  // Keep the last shard inside the 256 x 256 stamp even on a miss.
  const length=Math.min(cake?6:18,q.age-(cake?(boost?8:17):0));
  stamp(g,q.x,FLOOR-q.y,q.dir,cake?135:236,cake?362:193,()=>{
   // Taper the wake toward earlier positions, including each peach bounce.
   if(!reduced&&length>0){
    const trail=[];
    for(let i=0;i<=length;i++)trail.push(Duel.wake(q,i));
    for(const [w,c] of [[42,tone.deep+'73'],[31,tone.color+'e5'],[14,tone.hi],[6,cream]]){
     const a=[],b=[];
     for(let i=0;i<trail.length;i++){
      const [x,y]=trail[i],r=w*scale*(1-i/length);
      a.push([x+(cake?r:0),y+(cake?0:r)]);b.push([x-(cake?r:0),y-(cake?0:r)])
     }
     poly(a.concat(b.reverse()),c)
    }
    for(let j=0;j<8;j++){
     const s=(j*11+q.age)%(length+1),[x,y]=trail[s],u=s/length;
     const drift=(j%2?1:-1)*(27+9*(j%3))*(.68+u*.52);
     const px=cake?x+drift:x,py=cake?y:y+drift,r=11*(1-u*.68);
     if(cake)shard(px,py,pi*.5,40,r*.43,j%3?cream:rose);
     else if(q.id===1&&j%2)petal(px,py,r,j%3?rose:cream);
     else if(q.id===3){ring(px,py,r,r,'#ffe9fa',3);glint(px-3,py-4,4,white)}
     else if(j%2)gem(px,py,r,tone.color);
     else glint(px,py,r,cream)
    }
   }
   p.scale(scale,scale);glow(0,0,cake?93:73,tone.color,.72);
   if(boost){
    p.save();
    if(!reduced)p.rotate(q.age*.15);
    const r=cake?77:57;
    for(let j=0;j<6;j++){
     const a=j*pi/3;
     ring(0,0,r,r,sun,4,a+.1,a+.82);
     glint(cos(a)*r,sin(a)*r,8,cream)
    }
    p.restore()
   }
   candy(q.id);
   if(!reduced)glint(cake?36:24,cake?-32:-25,10+sin(q.age*.28)*5,white)
  })
 }
 function gather(g,f,reduced){
  if(f.act!=='cast'||f.age>=Duel.moves.cast[0])return;
  const tone=cast[f.id],k=f.age/Duel.moves.cast[0];
  stamp(g,f.x+f.face*69,FLOOR-f.y-126,f.face,134,134,()=>{
   const r=93-k*63;
   glow(0,0,30+k*45,tone.color,k*.9);
   if(!reduced){
    for(let j=0;j<6;j++){
     const a=j*pi/3+k*2.5;
     ribbon(0,0,r,r,a,a+.69,6,tone.hi);
     const x=cos(a)*(r+10),y=sin(a)*(r+10);
     if(f.id===1&&j%2)petal(x,y,10,rose);
     else glint(x,y,9,j%2?tone.hi:cream)
    }
   }
   glint(0,0,9+k*23,f.boost?sun:tone.color);glint(0,0,3+k*17,white)
  })
 }
 return {add,draw,strike,shot,gather,halo,slide,guard,status}
})();
