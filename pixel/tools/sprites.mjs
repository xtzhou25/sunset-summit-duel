// SUNSET SUMMIT • Original articulated pixel sprites. Indexed colors, native PNG output.
// One pixel here is three display pixels at 1280 × 720. Positive x faces the rival.
import HeartMove from "../src/heart.js";
import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const W=160,H=136,X=72,Y=122,round=Math.round;
const ink='271734', dark='48264d', blush='fa8297', cream='fff7dc',white='fff9ff',shine='ffffff',sugar='f2e2fc',shade='c6acdc',lav='9279ac',gold='ffbc32',sun='fff086',choc='993d4d',soft='ffd1ae';
const colors=[
 // trim, ribbon, light, pastel, hair shadow / base / sheen / glint, eyes
 ['774597','a473da','ceadff','f2dcff','1c172b','30243e','4b3b61','786594','5b367e'],
 ['b66426','f2ad31','ffdd51','fff6ac','21172c','382438','533848','815867','824430'],
 ['346699','5cb0e5','95e2ff','e1faff','161325','272038','423451','6b597f','274477'],
 ['aa4174','f379a8','ffb6d4','ffedf5','22172d','392739','54374b','876078','81345e'],
 ['ae4a2e','ed753f','ffa164','ffdbb2','211726','3b2732','5b3a3f','89615a','7c3e2e']
];
const skin='ffdfcd', peach='ffbea9', shadow='d47782', por='ffefdc', silk='e4dcfc', cian='b1faf3',pink='ff9ac6',candy='a572c8';
function png(w,h,pixels){
 const table=new Uint32Array(256);
 for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[n]=c;}
 function chunk(name,d){
  let bytes=Buffer.alloc(12+d.length);bytes.writeUInt32BE(d.length);bytes.write(name,4);d.copy(bytes,8);
  let c=0xffffffff;for(let i=4;i<8+d.length;i++)c=table[(c^bytes[i])&255]^(c>>>8);
  bytes.writeUInt32BE((c^0xffffffff)>>>0,bytes.length-4);return bytes;
 }
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;
 const lines=Buffer.alloc((1+w*4)*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=pixels[y*w+x];lines.writeUInt32BE(v?((parseInt(v,16)*256+255)>>>0):0,y*(w*4+1)+1+x*4);}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(lines,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
const empty=()=>Array(W*H).fill(null);
let pix,clipped=0;
function pt(x,y,c){x=round(x)+X;y=round(y)+Y;if(x>=W-2||x<2||y>=H-2||y<2){clipped++;return}pix[y*W+x]=c;}
function box(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)pt(x+i,y+j,c)}
function line(x,y,z,t,c,r=0){const n=Math.max(1,Math.abs(x-z),Math.abs(y-t));for(let i=0;i<=n;i++)box(round(x+(z-x)*i/n)-r,round(y+(t-y)*i/n)-r,2*r+1,2*r+1,c)}
function oval(x,y,a,b,c,border=null,k=1){
 if(border)oval(x,y,a+k,b+k,border);
 for(let j=-b;j<=b;j++){const u=Math.floor((a+.38)*Math.sqrt(1-(j/(b+.36))**2));box(x-u,y+j,2*u+1,1,c)}
}
function poly(c,points,stroke=null){
 let ys=points.map(p=>p[1]),l=Math.min(...ys),b=Math.max(...ys);
 for(let y=l;y<=b;y++){
  let xs=[];for(let i=0;i<points.length;i++){
   const [x0,y0]=points[i],[x1,y1]=points[(i+1)%points.length];
   if((y0<=y&&y1>y)||(y0>y&&y1<=y))xs.push(round(x0+(x1-x0)*(y-y0)/(y1-y0)));
  }xs.sort((a,b)=>a-b);for(let j=0;j<xs.length;j+=2)if(j+1<xs.length)box(xs[j],y,xs[j+1]-xs[j]+1,1,c)
 }
 if(stroke)for(let i=0;i<points.length;i++)line(...points[i],...points[(i+1)%points.length],stroke);
}
function stamp(x,y,c,offsets,o=null){poly(c,offsets.map(([a,b])=>[x+a,y+b]),o)}
function star(x,y,c,k=3){for(let j=-k;j<=k;j++){let a=Math.max(0,round((k-Math.abs(j))**2/k*.66));box(x-a,y+j,a*2+1,1,c)}}
function heart(x,y,c){box(x-2,y-2,2,1,c);box(x+1,y-2,2,1,c);box(x-3,y-1,7,2,c);box(x-2,y+1,5,1,c);box(x-1,y+2,3,1,c);pt(x,y+3,c)}
function coat(x,y,z,t,r,c){let n=Math.max(Math.abs(z-x),Math.abs(t-y));for(let i=0;i<=n;i++)oval(round(x+(z-x)*i/(n||1)),round(y+(t-y)*i/(n||1)),r,r,c)}
// A frame stores hip, head, two hands and two shoes, all relative to the ground anchor.
// Arms and legs are drawn separately in depth order. Every action has distinct silhouettes.
const list=[], clips={};
function pose(name,frames){clips[name]=frames.map(f=>{list.push(f);return list.length-1})}
const base={hip:[0,-26],head:[2,-61],back:[22,-37],front:[-4,-33],left:[-12,-5],right:[12,-5],expression:'ready'};
function key(hip,head,back,front,left,right,extra={}){
 return {...base,...(hip&&{hip}),...(head&&{head}),...(back&&{back}),...(front&&{front}),...(left&&{left}),...(right&&{right}),...extra}
}
let low=key([-3,-17],[-2,-49],[20,-27],[1,-22],[-13,-5],[14,-5]);
let coil=key([-6,-22],[-8,-56],[16,-34],[-20,-27],[-14,-5],[11,-5],{expression:'fierce',pull:true});
let shift=key([4,-25],[7,-59],[18,-37],[4,-30],[-15,-5],[14,-5]);
let extend=key([7,-25],[11,-58],[42,-38],[1,-33],[-16,-5],[16,-5],{expression:'fierce',extend:1});
let upper=key([8,-24],[11,-58],[17,-30],[46,-42],[-17,-5],[17,-5],{expression:'fierce',extend:2});
let rise=key([0,-28],[-2,-64],[17,-46],[-15,-44],[-4,-9],[17,-20],{sway:-3});
let arrive=key([1,-23],[6,-54],[22,-33],[-11,-29],[-14,-5],[13,-5]);
let recover=key([4,-26],[4,-61],[24,-38],[-2,-31],[-10,-5],[11,-5]);
pose('idle',[0,-1,-2,-2,-1,0,1,1].map((y,i)=>key([0,-26+y],[2,-61+y],[22,-37+y+(i<3?0:1)],[-4,-33+y],null,null,{sway:i<4?1:-1,blink:i===7})));
pose('walk',Array.from({length:8},(_,i)=>{let a=i*Math.PI/4,d=round(13*Math.cos(a)),h=round(8*Math.sin(a)),y=Math.abs(h)>4?-2:0;return key([2,-25+y],[6,-60+y],[21-round(d*.38),-35+y],[round(d*.72)-5,-31-y],[-d,-5+Math.min(0,h)],[d,-5-Math.max(0,h)],{sway:y})}));
pose('jump',[rise,key([0,-26],[3,-62],[18,-35],[-17,-24],[-15,-19],[11,-13],{sway:-2}),key([-1,-26],[2,-60],[23,-29],[-20,-42],[-18,-14],[13,-6],{sway:3}),arrive]);
pose('low',[low,key([-4,-15],[-2,-47],[20,-26],[1,-21],[-14,-5],[15,-5])]);
pose('guard',[key([-4,-24],[-6,-56],[21,-46],[15,-34],[-15,-5],[13,-5],{block:true}),key([-7,-22],[-9,-54],[18,-43],[11,-32],[-16,-5],[14,-5],{block:true,expression:'ouch'})]);
pose('slip',[key([0,-13],[-2,-41],[21,-30],[14,-20],[-13,-5],[16,-5],{block:true})]);
pose('jab',[recover,extend,{...extend,back:[40,-36]},shift]);
pose('cross',[coil,shift,upper,{...upper,front:[44,-39]},shift]);
pose('heavy',[coil,key([-7,-20],[-10,-55],[12,-33],[-26,-24],[-16,-5],[13,-5],{pull:true,expression:'fierce'}),key([0,-23],[2,-56],[19,-36],[12,-30],[-17,-5],[14,-5]),key([12,-26],[16,-61],[17,-31],[51,-44],[-17,-5],[18,-5],{extend:2,big:2,expression:'fierce'}),key([14,-27],[17,-61],[18,-34],[48,-48],[-16,-5],[19,-5],{extend:2,big:2,expression:'fierce'}),key([8,-25],[10,-58],[22,-31],[25,-33],[-12,-5],[15,-5]),arrive]);
pose('kick',[low,rise,key([6,-29],[0,-63],[24,-39],[-11,-28],[-9,-8],[29,-29],{lift:true}),key([8,-28],[-1,-61],[17,-43],[-22,-29],[-7,-10],[49,-36],{lift:true,expression:'fierce'}),key([9,-28],[1,-62],[20,-38],[-23,-25],[-9,-8],[47,-31],{lift:true,expression:'fierce'}),rise,low]);
pose('spin',[coil,low,key([-4,-22],[-9,-54],[21,-31],[-22,-30],[-8,-5],[14,-21]),key([4,-28],[-9,-61],[16,-35],[-26,-35],[0,-5],[52,-40],{lift:true,expression:'fierce'}),key([6,-27],[-11,-58],[13,-34],[-28,-33],[-1,-5],[53,-26],{lift:true,expression:'fierce'}),key([5,-25],[-5,-58],[17,-30],[-22,-31],[-4,-5],[34,-13],{lift:true}),arrive]);
pose('sweep',[low,key([-4,-14],[-10,-44],[15,-27],[-21,-12],[-13,-5],[24,-8]),key([-3,-14],[-12,-41],[12,-23],[-26,-8],[-12,-5],[48,-7],{lift:true,expression:'fierce'}),{...low,right:[26,-5]},low]);
pose('dive',[rise,key([-2,-25],[-9,-57],[16,-41],[-24,-27],[-9,-17],[44,-9],{lift:true,expression:'fierce'}),key([-1,-25],[-8,-57],[16,-42],[-24,-27],[-9,-17],[43,-5],{lift:true}),rise]);
pose('cast',[coil,key([-4,-22],[-7,-55],[7,-33],[-4,-30],[-14,-5],[13,-5],{expression:'closed',spell:1}),key([1,-26],[2,-62],[20,-38],[10,-34],[-15,-5],[14,-5],{spell:2}),key([7,-25],[8,-61],[35,-43],[31,-32],[-15,-5],[15,-5],{expression:'fierce',spell:3}),key([6,-25],[7,-59],[33,-40],[29,-30],[-15,-5],[15,-5],{spell:4}),shift]);
pose('hurt',[key([-5,-25],[-13,-60],[17,-30],[-26,-36],[-12,-5],[14,-6],{expression:'ouch',sway:-3}),key([-7,-23],[-15,-54],[10,-24],[-27,-21],[-11,-5],[14,-5],{expression:'ouch'}),{...low,expression:'ouch'}]);
pose('down',[key([-6,-11],[-17,-35],[15,-17],[-19,-10],[-11,-5],[18,-5],{expression:'ouch'}),key([-6,-11],[-20,-26],[18,-8],[-11,-7],[6,-5],[24,-5],{expression:'closed',down:true})]);
pose('win',[key([0,-26],[1,-63],[26,-48],[-23,-49],[-10,-5],[10,-5],{expression:'happy'}),key([0,-28],[1,-64],[27,-62],[-26,-60],[-9,-5],[10,-5],{expression:'happy',sway:-2}),key([0,-26],[1,-63],[27,-57],[-27,-55],[-10,-5],[10,-5],{expression:'happy'})]);
pose('dash',[key([6,-22],[16,-51],[21,-30],[-26,-30],[-24,-5],[14,-7],{expression:'fierce'}),key([4,-21],[14,-49],[25,-32],[-24,-25],[-16,-8],[21,-5],{expression:'fierce'})]);



pose('intro',Array.from({length:10},(_,i)=>{
 const b=[0,-1,-2,-2,-2,-1,0,1,1,0][i];
 return key([0,-26+b],[1,-61+b],[21,-25+b],[-25,-28+b],[-9,-5],[12,-5],{photo:i+1,sway:[1,2,2,1,0,0,-1,-2,-1,0][i],expression:i===6||i===7?'wink':'soft'});
}));
pose('ready',[key([0,-23],[3,-57],[19,-23],[-18,-23],[-13,-5],[14,-5],{blink:true}),shift,recover]);
pose('land',[key([2,-15],[5,-45],[26,-25],[-20,-21],[-15,-5],[15,-5],{sway:-3}),arrive,recover]);
pose('taunt',Array.from({length:6},(_,i)=>key([0,-26+Math.min(2,i)],[2,-61+Math.min(2,i)],[13,-52+i%2],[-7,-52],[-8,-5],[9,-5],{heartpose:true,expression:i<3?'soft':'happy',sway:2-i})));
pose('getup',[{...low,expression:'closed'},arrive,recover]);
pose('turn',[key([0,-22],[-2,-54],[17,-39],[-18,-22],[-17,-5],[9,-9],{turn:true,sway:-2})]);
pose('flinch',[{...coil,expression:'ouch',sway:-2},{...low,expression:'ouch',sway:1},shift]);
pose('wind',[shift,key([0,-26],[1,-62],[20,-39],[2,-35],null,null,{expression:'closed'}),key([0,-26],[2,-62],[20,-40],[11,-38])]);
pose('charm',Array.from({length:HeartMove.steps+1},(_,i)=>{
 const [r,y]=HeartMove.hands(i,1),[l]=HeartMove.hands(i,-1);
 let b=round(-Math.sin(Math.PI*i/HeartMove.steps)*2);
 return key([1,-26+b],[1,-62+b],[r,y+17],[l,y+17],[-12,-5],[13,-5],{tracing:true,sway:b,expression:i>13?'wink':i>2&&i<7?'closed':'soft'})
}));
pose('release',[0,1,2,3].map((i)=>key([2,-25],[4,-59],[29+i,-37],[19+i,-31],[-12,-5],[14,-5],{spell:3,expression:i<2?'happy':'soft'})));
pose('swoon',[0,1,2,3].map((i)=>key([-i,-26],[1-i*2,-61+i%2],[20-i,-33-i],[-12-i,-32-i],[-12,-5],[12,-5],{expression:'charmed',sway:2-i})));
pose('tumble',[
 key([-2,-24],[-9,-60],[18,-33],[-23,-39],[-12,-5],[14,-5],{expression:'charmed',sway:-3}),
 key([-4,-21],[-14,-54],[19,-29],[-24,-37],[-11,-5],[15,-7],{expression:'charmed',sway:-3}),
 key([-6,-16],[-17,-49],[18,-25],[-22,-27],[-11,-5],[17,-8],{expression:'closed',sway:-3}),
 key([-6,-12],[-19,-39],[17,-21],[-19,-16],[-9,-5],[22,-8],{expression:'closed',sway:-2}),
 key([-6,-10],[-20,-29],[15,-12],[-15,-9],[4,-5],[24,-5],{expression:'closed',down:true})
]);
pose('riseup',[
 key([-6,-11],[-20,-26],[15,-12],[-12,-9],[4,-5],[24,-5],{expression:'closed',down:true}),
 key([-6,-12],[-18,-31],[16,-14],[-12,-10],[3,-5],[23,-5],{expression:'closed',down:true}),
 key([-5,-13],[-13,-34],[17,-17],[-15,-11],[-6,-5],[16,-5],{expression:'closed'}),
 key([-3,-15],[-7,-41],[20,-25],[-14,-15],[-12,-5],[15,-5],{blink:true}),
 low,arrive,recover
]);
// Cleanly separate the joint animation from costume-specific poses.
function prepare(k,pose,action,fr){
 let p={...pose}; const yu=k===1,yin=k===0;
 if(p.photo){
  let i=p.photo-1;
  if(yu){p.head=[0,p.head[1]];p.front=[-17,-67-[0,1,2,1,0,0,1,1,0,0][i]];p.back=[22,-18+(i%4<2?0:1)];p.left=[-10,-5];p.right=[16,-5]}
  else if(yin){p.hip=[5,p.hip[1]];p.head=[-7,p.head[1]+1];p.back=[15,-52+(i%4<2?0:1)];p.front=[-12,-13];p.left=[-6,-5];p.right=[7,-5]}
  else if(k===2){p.head=[-1,p.head[1]];p.front=[-3,-16];p.back=[25,-46];p.left=[-15,-15];p.right=[5,-5];p.curtsey=true}
  else if(k===3){p.head=[3,p.head[1]];p.front=[-31,-20];p.back=[22,-64];p.left=[-18,-9];p.right=[8,-5]}
  else{p.head=[-2,p.head[1]];p.front=[-30,-55];p.back=[29,-45];p.left=[-15,-5];p.right=[15,-5];p.expression=i===6||i===7?'wink':'greet'}
 }
 if(action==='cast'&&k===3&&fr===1){p.front=[-15,-20];p.back=[7,-30];p.head=[-3,-53]}
 if(action==='cast'&&k===3&&fr===3){p.hip=[6,-20];p.head=[12,-52];p.front=[34,-16];p.back=[21,-35]}
 if(action==='cast'&&k===4&&fr>0&&fr<5){
  const h=[-29,-35,-49,-64,-61][fr];p.front=[-21-fr,h];p.back=[22+fr,h];p.expression=fr<3?'closed':'happy'
 }
 if(action==='cast'&&k===2&&fr>0&&fr<5){p.front=[12,-36];p.back=[22,-38];p.heartpose=true;p.expression='soft'}
 if(action==='cast'&&yu&&fr===1)p={...p,front:[0,-34],back:[10,-34],heartpose:true};
 if(action==='cast'&&yin&&fr===1)p={...p,front:[-23,-42],back:[19,-43],expression:'closed'};
 if(action==='cast'&&yin&&fr===3)p={...p,front:[31,-38],back:[36,-48]};
 if(action==='cast'&&yu&&fr===3)p={...p,front:[32,-36],back:[38,-41],expression:'happy'};
 if(action==='spin'&&fr===2)p.turn=true;
 if(action==='win'){
  if(k===2){p.head=[0,-62];p.left=[-16,-13-fr];p.right=[5,-5];p.front=[-20,-63+fr*2];p.back=[22,-47];p.curtsey=true;p.expression=fr===1?'wink':'happy'}
  if(k===3){p.front=[-20,-28-fr];p.back=[23,-54-fr];p.expression=fr===0?'soft':'wink';p.vsign=true;p.left=[-15,-9]}
  if(k===4){p.front=[-30-fr,-55-fr];p.back=[30+fr,-55-fr];p.expression=fr===2?'greet':'happy'}
  if(yin){p.back=[21,-51-fr*2];p.front=[-21,-28+fr];p.head=[-2,-62-fr%2];p.expression=fr===1?'happy':'wink';p.vsign=true}
  if(yu){p.front=[-28,-52-fr*3];p.back=[28,-52-fr*3];p.right=[12,-8-fr*2];p.expression=fr===0?'wink':'happy'}
 }
 return p;
}
function interpolate(a,b,t){
 const p={...(t<.5?a:b)};
 for(let key of ['hip','head','front','back','left','right'])p[key]=a[key].map((v,i)=>round(v+(b[key][i]-v)*t));
 p.sway=round((a.sway||0)*(1-t)+(b.sway||0)*t);
 return p;
}
function draw(k,pose,action,fr){
 const yu=k===1,yin=k===0;
 let p=prepare(k,pose,action,fr);
 if(pose.between){
  const [first,second,t]=pose.between;
  p=interpolate(prepare(k,list[first],...actions[first]),prepare(k,list[second],...actions[second]),t)
 }
 // A separate contact rig plants the cheek, hips, hand and shoes as a fall reaches the floor.
 const phase=action==='tumble'?[-1,0,1,2,3][fr]:action==='down'?[2,4][fr]:action==='riseup'?[4,3,2,1,-1,-1,-1][fr]:-1;
 if(phase>=0)p={...p,hip:[0,-27],head:[-2,-63],down:false,expression:phase===0&&action==='tumble'?'charmed':'closed'};
 pix=empty();let [deep,mid,light,pale,f0,f1,f2,f3,eye]=colors[k];
 const [bx,by0]=p.hip,[hx0,hy0]=p.head,sway=p.sway||0;
 const tall=p.down?0:by0<-18?12:7,by=by0-tall,hx=hx0+(p.photo||p.down?0:2),hy=hy0-tall-(p.down?0:5);
 const isHit=p.expression==='ouch',happy=p.expression==='happy',fierce=p.expression==='fierce',softSmile=p.expression==='soft'||p.expression==='wink',lowPose=by0>-19;
 const drift=({dash:-7,dive:-5,jump:fr===0?2:-2,walk:[-1,-2,-3,-1,0,0,1,0][fr],jab:fr===1?-3:0,cross:fr===2?-4:0,heavy:fr===3?-6:0,cast:fr===3?-5:0,spin:fr===2?5:-3,hurt:4,land:2})[action]||0;
 const angle=p.photo?(yin?-2:k===2?1:k===3?-1:k===4?2:1):(isHit?-3:p.extend?2:p.lift?-2:action==='dash'?3:0);
 function jewel(x,y,r=2,c=light){oval(x,y,r,r,c,deep);box(x-1,y-1,2,1,white);pt(x+1,y+1,mid)}
 function bow(x,y,r,tilt=0){
  for(let s of [-1,1]){
   const z=s*tilt;
   stamp(x,y,mid,[[0,0],[s*(r-3),-round(r*.65)+z],[s*r,-round(r*.6)+z],[s*(r+1),z],[s*r,round(r*.6)+z],[s*(r-2),round(r*.65)+z],[0,1]],deep);
   stamp(x,y,light,[[s*1,0],[s*(r-3),-round(r*.57)+z],[s*(r-1),-round(r*.47)+z],[s*r,z+round(r*.38)],[s*5,z+1]]);
   line(x+2*s,y,x+s*(r-2),y+z-2,pale);line(x+3*s,y+1,x+s*(r-2),y+z+2,mid);pt(x+s*(r-2),y+z-2,shine)
  }
  jewel(x,y,2,pale)
 }
 function curledLock(x,y,s){
  let bx=x+s*24,by=p.down?y-12:y-3,twist=drift+(s<0?-2:0),ex=bx+twist,ey=by+24+sway;
  let path=[[bx,by],[bx+4*s,by+5],[bx+5*s,by+10],[bx+3*s+round(twist*.4),by+15],[ex,ey-5],[ex+s*3,ey-2],[ex+6*s,ey+1],[ex+5*s,ey+6],[ex,ey+9],[ex+s,ey+12]];
  function streak(size,col,dx=0,dy=0,start=0,stop=path.length-1){for(let n=start;n<=stop;n++){let [a,b]=path[n],r=Math.max(1,size-(n<4?0:n<7?1:n===7?3:n===8?4:6));if(n>start){let [u,v]=path[n-1];coat(u+dx,v+dy,a+dx,b+dy,r,col)}oval(a+dx,b+dy,r,r,col)}}
  streak(7,ink);streak(6,f0);streak(4,f1,-s,-1,0,6);
  for(let n of [1,4,6]){
   let [u,v]=path[n];line(u-4,v+2,u+3,v-1,f2,1);line(u-3,v+4,u+3,v+1,f0);
   box(u-2,v,3,1,f3);pt(u+2,v-2,f3)
  }
  line(ex+4*s,ey+5,ex+s,ey+8,f2);line(ex+s,ey+9,ex+s*4,ey+12,f1);
  line(ex+s,ey+3,ex+5*s,ey+1,f3);line(ex-3*s,ey-4,ex+3*s,ey-7,f2);pt(ex-s,ey-6,f3);
  if(s>0){heart(bx+4,by+11,'916879');heart(bx+4,by+10,white);heart(bx+4,by+11,f1);pt(bx+1,by+10,white);pt(bx+7,by+10,white);pt(bx+4,by+13,white);line(bx+1,by+10,bx+4,by+13,white);line(bx+4,by+13,bx+7,by+10,white)}
 }
 function backHair(){
  const x=hx,y=hy;
  if(yu){for(let s of [-1,1])curledLock(x,y,s)}
  if(yin){
   // Inward curled short bob and flared outer locks.
   for(let s of [-1,1]){
    let u=x+s*17,v=y+7+sway;
    let points=[[s*3,-16],[s*8,-9],[s*9,0],[s*13+drift,5],[s*9+drift,6],[s*9+drift,9],[s*4+drift,13],[drift,14],[-s*6,11],[-s*13,7],[-s*9,-6]];
    stamp(u,v,f0,points,ink);
    stamp(u,v,f1,[[s*3,-13],[s*7,-6],[s*8,0],[s*11+drift,4],[s*7+drift,3],[s*7+drift,6],[s*4+drift,9],[drift,10],[-s*5,8],[s,5]]);
    line(u+s*2,v+10,u+s*5+drift,v+7,f2,1);line(u+s*4,v-1,u+s*8+drift,v+2,f2,1)
   }
  }
  if(k>=2){
   for(let side of [-1,1]){
    let u=x+side*(k===3?16:21),v=y-(k===2?9:k===3?2:8);
    const tip=(k===2?42:k===3?40:38)+sway;
    const last=p.down?22:tip;
    let path=k===2?[[0,0],[6,1],[10,8],[9,18],[11,24],[9,29],[12,last-6],[9,last-2],[4,last]]:
      k===3?[[0,-2],[2,8],[4,16],[8,22],[7,27],[10,last-5],[7,last-2],[1,last]]:
      [[0,0],[5,5],[6,11],[6,16],[10,21],[11,last-10],[9,last-6],[5,last-3],[6,last],[10,last+1]];
    if(p.down)path=path.map(([a,b])=>[a,Math.min(b,19)]);
    path=path.map(([a,b],i)=>[u+side*a+round(drift*i/path.length),v+b]);
    for(let [r,c] of [[10,ink],[9,f0],[7,f1]]){
     for(let i=1;i<path.length;i++){
      let [q,z]=path[i-1],[j,l]=path[i];let radius=Math.max(1,r+(k===3?2:k===4?-3:0)-(i>=path.length-1?4:i===path.length-2?2:0));
      coat(q,z,j,l,radius,c)
     }
    }
    for(let n of [1,3,5]){
     let [a,b]=path[n];
     if(k!==4){
      line(a-4,b+2,a+4,b-2,f2,1);line(a-4,b+5,a+4,b+1,f0);line(a+1,b-1,a+3,b-2,f3);pt(a-3,b+2,f3)
     }else{
      line(a-3,b,a+2,b-2,f2,1);line(a-2,b+2,a+2,b+1,f0);box(a+1,b-2,2,1,f3)
     }
    }
    let [a,b]=path.at(-1);line(a-side*3,b-3,a+side*2,b-1,f2);
    if(k===3){
     let rx=x+side*21,ry=y-12;
     stamp(rx,ry,white,[[0,-3],[side*4,-1],[side*9,8+sway],[side*14+drift,16+sway],[side*8+drift,16+sway],[side*2,11],[0,6]],lav);
     line(rx+side*3,ry+2,rx+side*9,ry+13+sway,silk,1);line(rx+side*2,ry+1,rx+side*5,ry+5,light)
     const [m,z]=path[4];bow(m,z,4,side);pt(m,z,white)
    }
   }
  }
 }


 function face(){
  let x=hx,y=hy,fx=x+(p.photo||happy||p.heartpose?0:4),fy=y+5;
  const contour=[[-24,1],[-23,-9],[-19,-15],[-12,-20],[-6,-22],[5,-22],[13,-20],[19,-15],[23,-9],[24,-3],[24,5],[19,12],[11,16],[5,19],[-6,19],[-16,15],[-22,11],[-24,5]];
  stamp(x,y,f0,contour,ink);
  oval(x-1,y-4,22,17,f1);
  if(p.turn){
   oval(x,y+2,24,18,f0);oval(x,y,22,17,f1);oval(x-1,y-5,20,13,f2);oval(x-1,y-8,19,10,f1);
   for(let j=-3;j<4;j++)line(x+j*5,y-6+Math.abs(j),x+j*6,y+5-Math.abs(j),f1);
   bow(x,y+3,9);return
  }
  for(let s of [-1,1]){
   let u=fx+s*19,v=y+7;oval(u,v,4,5,peach,ink);oval(u,v,3,3,skin);line(u,v-1,u+s,v+1,shadow);pt(u,v+3,white);jewel(u,v+4,1,light)
  }
  let q=[[-20,-4],[-18,7],[-16,12],[-12,16],[-6,19],[-2,20],[3,20],[9,18],[14,15],[17,11],[19,7],[19,-6],[14,-14],[-15,-13]];
  stamp(fx,y,peach,q,ink);
  stamp(fx,y,skin,[[-18,0],[-16,9],[-13,14],[-6,18],[-1,19],[5,19],[13,15],[16,11],[17,6],[16,-4],[10,-8],[-12,-8]]);
  stamp(fx,y,por,[[-13,3],[-13,11],[-9,15],[-4,17],[5,17],[13,13],[15,7],[13,1],[4,-5],[-7,-3]]);
  let iris=yu?'a35d43':yin?'8660b2':k===2?'5376b9':k===3?'b35478':'b6633b';
  for(let s of [-1,1]){
   let a=fx+s*9,b=fy;
   let cx=fx+s*13,cy=fy+6;
   oval(cx,cy,4,2,'ffb7af');box(cx-2,cy-1,6,2,'ff9ca1');
   for(let i=-1;i<=1;i++)line(cx+i*2,cy-1,cx+i*2-1,cy,'ffe0c5');
   if(p.expression==='charmed'){
    heart(a,b,'782447');box(a-4,b-2,9,3,'a83a68');heart(a,b,'ff5b94');pt(a-2,b-1,white);pt(a,b+2,'ffa0d8');continue
   }
   if(isHit){
    line(a+s*3,b-2,a-s*3,b+1,ink,1);line(a-s*3,b+1,a+s*3,b+3,ink,1);pt(a+s*5,b+5,cian);continue
   }
   if(happy||p.blink||p.expression==='closed'||(p.expression==='wink'&&s<0)){
    let dy=happy||p.expression==='wink'?-2:2;
    line(a-4,b+1,a,b+dy,ink,1);line(a,b+dy,a+4,b+1,ink,1);line(a+s*4,b+1,a+s*6,b,ink);pt(a+s*6,b-1,ink);continue
   }
   // Hand-clustered lashes, three-tone irises and asymmetric reflected stage lights.
   let dy=yin||k===2?1:0;
   oval(a,b+1,5,4,shine);line(a-3,b+5,a+3,b+5,'e19d9f');
   let ix=a+(softSmile||p.photo?0:1);
   oval(ix,b+dy,4,5-dy,ink);
   oval(ix,b+1,3,4,eye);oval(ix,b+2,3,2,iris);box(ix-2,b+4,5,1,yu?'ffc475':yin?'d8a6ff':light);
   oval(ix,b,2,2,ink);box(ix-2,b-2,2,2,shine);box(ix-3,b-2,1,1,shine);box(ix-2,b-3,1,1,shine);box(ix+1,b+2,2,2,shine);
   if(yin){line(ix-2,b+3,ix,b+3,'ac79ee');pt(ix+3,b+1,'c099f3')}
   if(yu){line(ix-2,b+3,ix,b+3,'f7ab6a');pt(ix+3,b+1,'f8cf98')}
   pt(ix-2,b+2,pale);pt(ix+3,b,white);
   let out=a+4*s,inn=a-4*s;
   if(fierce){
    line(inn,b-1,out,b-5,ink,1);line(out,b-5,out+2*s,b-6,ink);line(inn,b-3,out,b-6,peach);
    stamp(a,b,skin,[[s*3,-6],[-s*5,-6],[-s*5,-2]]);
   }else{
    line(inn,b-3+dy,a-1*s,b-5+dy,ink,1);line(a-1*s,b-5+dy,out,b-5+dy,ink,1);
    line(out,b-5+dy,out+s,b+dy-3,ink,1);line(out,b-5+dy,out+3*s,b-6+dy,ink);
    line(out,b-3+dy,out+2*s,b-3+dy,ink);pt(out+2*s,b-4+dy,ink);
    pt(out,b+4,shadow);box(ix-2,b-2,2,2,shine);pt(ix-2,b-3,shine);pt(ix-1,b,shine);pt(ix-3,b-2,shine)
   }
  }
  pt(fx+1,fy+5,peach);
  if(happy||fierce||isHit||p.expression==='greet'||(p.expression==='wink'&&yu)){
   let d=happy?3:2;
   oval(fx,fy+9,3,d,'a23353',dark);box(fx-2,fy+9,5,d,'ff8694');if(happy)box(fx-2,fy+7,5,1,white)
  }else if(k===3&&!p.blink){
   box(fx-2,fy+8,5,1,'b34566');box(fx-1,fy+9,3,1,'ff969b');pt(fx-1,fy+8,white)
  }else if(yin&&!softSmile){box(fx-1,fy+8,4,1,'903958');box(fx,fy+9,2,1,'ff9a9b');pt(fx+3,fy+7,'903958')}
  else{line(fx-3,fy+7,fx-2,fy+8,'963657');box(fx-2,fy+8,5,1,'963657');pt(fx+3,fy+7,'963657');box(fx-1,fy+9,3,1,'ff999c')}
  // Bangs have a slightly warm cast in the light. Side pieces slide over the ears.
  stamp(x,y,f1,[[-23,3],[-23,-8],[-18,-16],[-11,-19],[11,-19],[19,-14],[23,-7],[23,3],[18,-3],[5,-7],[-11,-4],[-19,2]]);
  let bangs=yin?[[-18,-13,-2],[-12,-7,-1],[-6,-2,0],[-1,5,-1],[6,11,-1],[12,17,-3]]:yu?[[-18,-14,-1],[-13,-9,-1],[-8,-5,0],[-4,1,0],[2,6,-1],[7,10,-1],[11,15,-2],[15,18,0]]:[[-19,-13,0],[-12,-8,-2],[-7,-1,0],[0,6,0],[7,12,-1],[13,18,-2]];
  if(k===2)bangs=[[-18,-13,-1],[-12,-6,-2],[-7,-3,0],[-2,3,0],[4,9,-1],[10,15,-1],[16,18,0]];
  if(k===3)bangs=[[-18,-11,-1],[-12,-7,-3],[-6,-2,-2],[-1,5,0],[6,10,-1],[11,15,-1],[16,19,-2]];
  for(let [l,r,b] of bangs){
   let dir=yin?-3:k===3?-2:k===2?1:0;
   stamp(fx,y,f0,[[l-dir,-13],[r-dir+1,-11],[r+1,b-2],[r,b-1],[l,b-1],[l-1,b-5]]);
   stamp(fx,y,f1,[[l-dir,-13],[r-dir,-12],[r,b-2],[r-2,b-1],[l,b-2]]);
   if(r-l>3)line(fx+l-dir+1,y-12,fx+l+1,y+b-3,f2);
  }
  for(let s of [-1,1]){
   let u=fx+s*17;
   if(yin){
    stamp(u,y,f0,[[0,-12],[s*5,-5],[s*4,5],[s*7+drift,9],[s*5+drift,14],[drift,16],[-s*5+drift,17],[drift,13],[s,8],[-s,0]]);
    stamp(u,y,f1,[[0,-10],[s*4,-5],[s*3,6],[s*5+drift,10],[s*3+drift,14],[-s*2+drift,15],[s*2+drift,12],[s*2,7],[0,1]]);
    line(u+s*2,y+7,u+drift+s*3,y+11,f2);line(u+drift+s*2,y+12,u+drift-s,y+14,f2);
   }else{
    stamp(u,y,f0,[[-s*2,-10],[s*3,-9],[s*3,1],[s*1,7],[s*2+drift,15],[s*1+drift,16],[drift,11],[0,4],[-s,-2]]);
    line(u+s,y-6,u+2*s,y,f2);line(u,y+8,u+s+drift,y+15,f1)
   }
  }
  for(let i=-4;i<=4;i++){
   const u=x+round(i*4.6),v=y-8-round(i*i*.21);
   if(i!==2){box(u-1,v,3,2,f2);box(u-1,v-1,2,1,f2);if(i===-2||i===-1||i===3)box(u-1,v,2,1,f3)}
   if(i%2)pt(u+2,v+2,f3);if(i===-2||i===-3||i===4){box(u-1,v,3,2,f3);pt(u-1,v-1,yu?'b3878f':'aa95c1')}
  }
  // Headwear, kept at a fixed distance from the fringe while the cloth ends bounce.
  if(yu||yin){
   for(let i=-5;i<=5;i++){
    let u=x+i*4,v=y-22+round(i*i*.41),r=yin?3:2;
    oval(u,v,r,r,yin?silk:pale,yin?lav:deep);oval(u-1,v-1,r-1,r-1,white);pt(u+1,v,shine)
   }
   for(let i=-19;i<=19;i++){let h=round(i*i*.025);box(x+i,y-21+h,1,yin?5:2,yin?mid:light);pt(x+i,y-21+h,yin?light:sun);pt(x+i,y-(yin?16:19)+h,yin?deep:mid)}
   if(yin){
    for(let i=-4;i<=4;i++){
     let u=x+i*4,v=y-17+round(i*i*.42);oval(u,v,2,1,white,shade);box(u-1,v-1,2,2,shine);pt(u+1,v+1,lav);
     if(i%2===0)line(u-1,v-4,u+1,v-3,pale)
    }
    for(let s of [-1,1]){
     let u=x+15*s,v=y-14;
     stamp(u,v,light,[[-s*3,-2],[s*4,-6],[s*6,-6],[s*6,-2],[s*4,3],[-s*2,2]],deep);
     line(u-s,v,u+s*4,v-4,pale,1);pt(u+s*4,v-4,white);jewel(u-s*3,v,1,white);
    }
   }else{
    let u=x+17,v=y-14;
    stamp(u,v,light,[[1,1],[7,5],[9,10],[4,8],[3,11],[-1,6]],deep);
    bow(u,v,9,3);oval(u,v,2,2,white,mid);pt(u-1,v-1,shine);star(u+6,v+1,white,2);
    line(x-19,y-12,x-22,y-7,mid,1);line(x-19,y-13,x-22,y-8,light)
   }
  }else if(k===2){
   for(let side of [-1,1]){
    let u=x+19*side,v=y-13;
    stamp(u,v,silk,[[side*-2,-8],[side,-9],[side*4,-2],[side*7,5],[side*4,9],[0,4],[-side*2,-4]],deep);
    line(u+side,v-6,u+side*4,v+5,light,1);line(u+side,v-6,u+side*3,v+1,white);star(u+side*4,v+5,shine,2);pt(u+side*3,v+6,cian)
   }
  }else if(k===3){
   let u=x-20,v=y-10;
   bow(u,v,6,-1);
   for(let i=0;i<5;i++){let a=i*2*Math.PI/5;oval(u+round(3*Math.cos(a)),v+round(3*Math.sin(a)),2,2,white,silk)}
   oval(u,v,2,2,mid);pt(u,v-1,pale);
   for(let [a,b] of [[-9,-16],[17,-6]]){
    line(x+a-3,y+b-2,x+a+3,y+b+2,light);line(x+a-2,y+b+2,x+a+2,y+b-2,shine);pt(x+a+3,y+b+1,white)
   }
  }else{
   for(let side of [-1,1]){
    let u=x+24*side,v=y-10+round(sway/2);
    bow(u,v,7,2*side);oval(u-2*side,v,3,4,white,shade);star(u-3*side,v-1,shine,2);
    line(u+side*2,v+3,u+side*4,v+8,light,1)
   }
   for(let side of [-1,1]){
    let u=fx+9*side,v=fy+2;
    for(let i=0;i<108;i++){let a=i*Math.PI/54;pt(u+8.4*Math.cos(a),v+6.3*Math.sin(a),'48303f')}
    line(u-7,v-2,u-4,v-5,white);line(u+side*8,v-1,u+side*11,v-4,'624055');pt(u+2,v+6,gold)
   }
   box(fx-1,fy+1,3,1,'513444');pt(fx,fy,white)
  }
 }


 function foot(side){
  let [ex,ey]=side?p.right:p.left, sx=bx+(side?6:-6),sy=by+1;
  let lifted=side&&p.lift;
  let ax=round(sx+(ex-sx)*.46)+(lifted?0:lowPose?6:2),ay=round(sy+(ey-sy)*.57)-(lifted?5:lowPose?4:1);
  if(p.photo&&yin&&!side)ax+=5;
  if(p.curtsey&&!side){ax=0;ay=-17}
  if(p.photo&&k===3&&!side){ax=-7;ay=-18}
  let n=side?white:silk,h=side?peach:shadow;
  for(let [r,c] of [[5,ink],[4,h],[3,side?skin:peach]]){
   coat(sx,sy,ax,ay,r,c);coat(ax,ay,ex,ey,r,c)
  }
  if(lifted){
   let endX=ex-4,endY=ey;
   for(let [r,c] of [[6,ink],[5,yin?mid:shade],[4,silk],[3,white]])coat(ax,ay,endX,endY,r,c);
   if(yin){
    for(let t=1;t<4;t++){let u=round(ax+(endX-ax)*t/4),v=round(ay+(endY-ay)*t/4);line(u-3,v-3,u+2,v+3,'bf99df');line(u+3,v-3,u-1,v+3,'bf99df')}
    for(let i=0;i<2;i++)oval(ax+i*5,ay-2+i*2,1,1,i?sun:pink)
   }
   oval(ex-1,ey,6,8,shade,ink);oval(ex+2,ey,6,9,white,ink);oval(ex+6,ey,3,8,lav,ink);
   box(ex+6,ey-5,2,9,silk);box(ex-3,ey-5,4,3,shine);star(ex,ey+2,light);
   return
  }
  if(p.curtsey&&!side){
   for(let [r,c] of [[6,ink],[5,mid],[4,light],[3,'d3e2ff']])coat(ax-1,ay+1,ex,ey,r,c);
   oval(ex-2,ey,3,6,silk,lav);oval(ex-4,ey,3,6,white);box(ex-6,ey-2,2,6,shade);
   pt(ax-4,ay+1,shine);box(ax-5,ay+3,2,2,gold);return
  }
  ay=Math.min(ey-4,ay+3);
  let r=yin||k===2?5:4;
  for(let [t,c] of [[r+1,ink],[r,yin?lav:shade],[r-1,yin?light:n],[r-2,n]])coat(ax,ay+2,ex,ey-2,t,c);
  if(yin||k===2){
   const strap=yin?'b489d2':'86bfe5';
   line(ax-3,ay+2,ex-4,ey-1,light);line(ax-2,ay+2,ex-3,ey,pale);line(ax-4,ay+2,ax+4,ay+2,lav);line(ax-3,ay+3,ax+3,ay+3,silk);
   line(ex-4,ey-1,ex+4,ey-6,strap);line(ex+3,ey-1,ex-3,ey-6,strap);
   for(let i=0;i<2;i++){oval(ax+(i?1:0),ay+1+i*3,1,1,i?gold:pink);pt(ax-1+i,ay+i*3,shine)}
  }else{
   line(ax-3,ay+1,ax+3,ay+1,shade);line(ax-3,ay,ax+3,ay,white);
   line(ax+1,ay+3,ex+1,ey-2,white);if(k>=3){line(ax-3,ay+3,ax+3,ay+3,shade);line(ax-4,ay+4,ax+3,ay+4,white);if(k===3)oval(ax-3,ay+4,1,1,white,shade)}
  }
  const sign=side||p.photo||action==='walk'?1:-1;
  oval(ex+sign,ey,7,4,lav,ink);oval(ex+sign*2,ey-1,6,4,side?white:silk);
  box(ex-6,ey+1,15,3,shade);box(ex-5,ey+2,13,1,n);box(ex+sign*3-1,ey-3,3,2,shine);
  line(ex-2,ey-3,ex+1,ey-4,shade);line(ex-2,ey-1,ex+2,ey-2,lav);
  pt(ex-2,ey-4,shine);if(k>1)box(ex-3,ey-4,3,2,light)
 }
 function bodice(){
  let x=bx,y=by,u=x+round((hx-x)*.5),v=y-14,style=yu?'ffdf5a':light;
  stamp(x,y,shade,[[u-x-10,-16],[u-x+10,-16],[9,-3],[10,1],[-10,1],[-9,-4]],ink);
  stamp(x,y,white,[[u-x-8,-16],[u-x+10,-16],[8,-4],[4,-1],[-7,-2]]);
  for(let j=0;j<3;j++){line(u-6+j*5,v+3,x-5+j*5,y-2,yin?light:silk);pt(x-4+j*5,y-2,shine)}
  if(yu||k>=2){box(x-7,y-3,15,3,peach);box(x-5,y-3,13,2,skin)}
  // Three scalloped layers follow the hips with an extra lag at the hem.
  const wave=sway+(p.lift?-2:0),tilt=action==='spin'?-3:p.lift?-2:p.photo&&yin?-2:action==='dash'?2:0;
  for(let layer=2;layer>=0;layer--){
   const width=15+layer*3+(lowPose?1:0)+(action==='spin'?2:0);
   const center=x+round(drift*layer/3),hem=Math.min(-4,y+4+layer*4+round(wave*layer/4));
   const primary=layer===0?style:layer===1&&yin?pale:layer===2&&yin?'eee0ff':white;
   const border=layer===0?deep:layer===2?lav:shade;
   let points=[[x-9,y-3],[x+10,y-2]];
   for(let i=4;i>=-4;i--)points.push([center+round(i*width/4),hem-round(i*i*.25)+round(tilt*i/4)]);
   poly(layer===0?mid:shade,points,border);
   for(let i=-4;i<=4;i++){
    let a=center+round(i*width/4),b=hem-round(i*i*.25)+round(tilt*i/4);
    const bx=x+round(i*2.2),gap=layer?3:2;
    stamp(a,b,primary,[[bx-a-1,y-b-1],[bx-a+2,y-b-2],[gap,-1],[gap-1,2],[-gap,1],[-gap,-1]]);
    line(a-gap,b+1,a+1,b+2,layer===0?pale:yin?light:silk);
    if(layer===2){
     line(a-2,b-1,a+1,b,yin?mid:shade);box(a-2,b+1,4,1,white);pt(a+1,b+2,sugar)
    }else if(layer===1){
     if(i%2)line(a-1,b-1,a+2,b-2,white);pt(a-1,b+2,white)
    }else{
     if(yu||k>=3){line(a-2,b,a+1,b+1,white);line(bx,y-1,a-1,b-1,pale);if(k>=3)pt(a,b-2,shine)}
     else if(yin||k===2){line(a-2,b-1,a+1,b-1,pale);pt(a,b,white);if(i%2===0)oval(a,b+1,1,1,[cian,pink,sun,cian,pink][i/2+2],lav)}
     else{line(bx,y-1,a,b,mid);pt(a+1,b,pale)}
    }
   }
  }
  line(x-9,y-1,x+10,y-1,yin?lav:shade,1);box(x-9,y-2,19,2,white);
  if(yu||k>=2){oval(x+1,y-1,3,2,cream,lav);box(x,y-2,3,2,white);pt(x+2,y-1,gold)}
  // The yellow cape has a snow-white piping edge and pompom. Lavender gets an oversized bow.
  if(yu||k>=3){
   for(let s of [-1,1]){
    let e=u+s*16+round(drift*.45);
    poly(white,[[u,v-5],[u+s*11,v-3],[e+s*3,v+6],[e+s*2,v+9],[u+s*7,v+8],[u+2*s,v+3]],lav);
    poly(light,[[u,v-5],[u+s*11,v-3],[e+s*2,v+6],[u+s*10,v+6],[u+s*4,v+4]],mid);
    line(u+s*9,v-1,e,v+5,pale,1);line(u+s*9,v+1,u+s*10,v+4,pale);star(u+s*11,v+1,white,2)
   }
  }else{
   for(let s of [-1,1]){
    oval(u+s*7,v-1,7,5,shade,ink);oval(u+s*7,v-2,7,5,white);
    line(u+s*3,v+2,u+s*10,v+1,mid);line(u+s*8,v,u+s*11,v-1,sugar)
   }
  }
  if(!p.turn){
   for(let s of [-1,1])stamp(u+2,v+1,light,[[0,0],[s*4,1],[s*6,7],[s*4,6],[s*2,8],[s*1,1]],mid);
   bow(u+2,v+2,yin?9:k===2?10:k===4?7:6,p.photo&&yin?-1:0);
   if(yu||k===3){oval(u+2,v+1,3,3,white,shade);star(u+1,v,shine)}
   else if(k===4){
    heart(u+2,v+1,white);
    for(let s of [-1,1]){let a=x+s*7;line(a-2,y-9,a+1,y-5,deep);line(a+2,y-9,a-1,y-5,mid);pt(a,y-6,pale)}
   }
   else if(yin){jewel(u+2,v+2,2,light);pt(u,v,white)}
   else star(u+2,v+2,white,3)
  }
 }


 function arm(front){
  const [ex0,ey0]=front?p.front:p.back;
  let ex=ex0,ey=ey0-tall;
  const sx=bx+(front?-10:9)+round((hx-bx)*.38),sy=by-12;
  const attack=(front&&p.extend===2)||(!front&&p.extend===1);
  const protect=p.block||p.heartpose||p.tracing;
  if(front&&!protect&&!p.photo&&!attack&&!p.pull&&!p.spell&&!happy&&ex>-9&&ex<2)ex-=6;
  let elbow=[round(sx+(ex-sx)*.5)+(attack?0:protect?(front?-7:6):(ex>=sx?-4:-2)),round(sy+(ey-sy)*.5)+(attack?0:protect?3:5)];
  if(p.tracing){
   ex+=front?-1:1;
   elbow=[round(sx+(ex-sx)*.49)+(front?-2:3),round(sy+(ey-sy)*.5)+6]
  }else if(p.photo&&yu&&front){elbow=[-30,hy+16];ex=-22;ey=hy+1+Math.round(sway*.5)}
  else if(p.photo&&yin&&!front){elbow=[27,-51];ex=hx+19;ey=hy+14+Math.round(sway*.5)}
  else if(p.photo&&yin&&front){elbow=[-19,-36];ey=-19}
  else if(p.photo&&yu&&!front){elbow=[19,-38];ey=-20}
  else if(p.photo&&k===2){
   if(front){elbow=[-14,-39];ex=-9;ey=-33+round(sway/2)}else{elbow=[19,-40];ex=28;ey=hy+20+round(sway/2)}
  }
  else if(p.photo&&k===3){
   if(front){elbow=[-21,-38];ex=-31;ey=-28+round(sway/2)}else{elbow=[30,hy+17];ex=21;ey=hy-2+round(sway/2)}
  }
  else if(p.photo&&k===4){
   if(front){elbow=[-25,-50];ex=-29;ey=hy+7+sway}else{elbow=[23,-43];ex=29;ey=hy+16-sway}
  }
  else if(k===4&&p.spell>=2){elbow=[front?-28:28,Math.min(-47,ey+13)]}
  else if(p.vsign&&!front){elbow=[27,-51];ex=hx+19;ey=hy+13}
  else if(p.heartpose){elbow=[front?-17:19,by-6];ex=hx+(front?-4:5);ey=hy+24}
  else if(p.down){elbow=[front?-10:8,-7];ex=front?-3:15;ey=-6};
  let [ax,ay]=elbow;
  const c=front||p.photo||attack||p.block?skin:peach;
  for(let [r,col] of [[4,ink],[3,peach],[2,c]]){coat(sx,sy,ax,ay,r,col);coat(ax,ay,ex,ey,r,col)}
  if(yin){
   let tx=round(ax*.32+ex*.68),ty=round(ay*.32+ey*.68);
   let side=front?-1:1;
   for(let [r,col] of [[7,ink],[6,mid],[5,'e1bbff'],[3,'fcd9ee']])coat(ax,ay,tx,ty,r,col);
   line(ax-3,ay,tx-2,ty,'bbeef0',1);line(ax+1,ay-3,tx+1,ty-3,'b1f4ff',1);
   line(ax-2,ay-4,tx-4,ty-3,silk);box(ax,ay+2,3,2,'d39eee');
   oval(ax+side*4,ay+1,1,1,side===1?pink:sun);star(ax+1,ay-1,white,2);pt(tx-4,ty+1,shine);
   if(Math.abs(ex-ax)>Math.abs(ey-ay)){
    oval(tx,ty,3,6,white,lav);line(tx-1,ty-5,tx-1,ty+4,light)
   }else{oval(tx,ty,6,3,white,lav);line(tx-5,ty+1,tx+4,ty+1,light)}
  }else if(k===2){
   oval(sx,sy,6,6,shade,ink);oval(sx,sy-1,5,5,white);line(sx-4,sy+1,sx+4,sy+2,mid);
   let u=round(ax*.53+ex*.47),v=round(ay*.53+ey*.47);oval(u,v,5,5,light,deep);star(u,v-1,white,3);oval(sx-4,sy,1,1,pink);oval(sx,sy+3,1,1,gold);oval(sx-3,sy+4,1,1,cian)
  }else{
   if(front&&p.photo&&yu){
    stamp(sx,sy,light,[[-2,-4],[-7,-10],[-13,-6],[-15,-2],[-12,5],[-3,9],[3,2]],deep);
    line(sx-7,sy-9,sx-13,sy-5,white,1);line(sx-14,sy-4,sx-12,sy+2,white,1);line(sx-12,sy+4,sx-3,sy+8,white,1);line(sx-10,sy-3,sx-4,sy+4,pale,1)
   }
   if(p.photo&&k>=3){
    const d=front?-1:1;
    let rx=round((sx+ax)*.5),ry=round((sy+ay)*.5);
    stamp(rx,ry,light,[[-d*5,-4],[d*3,-6],[d*6,2],[d*2,6],[-d*5,4]],deep);
    line(rx-d*4,ry+4,rx+d*3,ry+5,white,1);line(rx+d*3,ry+4,rx+d*6,ry+1,white,1);star(rx,ry-1,white,2)
   }
   if(!p.photo){let u=round(ax*.35+ex*.65),v=round(ay*.35+ey*.65);oval(u,v,4,4,white,lav);oval(u,v,4,2,light);pt(u-1,v-2,shine)}
  }
  if(p.tracing){
   oval(ex,ey,4,3,skin,ink);box(ex-2,ey+1,4,1,peach);
   line(ex,ey-2,ex+(front?1:-1),ey-5,ink,2);
   line(ex,ey-1,ex+(front?1:-1),ey-5,skin,1);
   pt(ex,ey-5,por);line(ex-2,ey-1,ex+1,ey,shadow)
  }else if(p.photo&&k===2&&!front){
   oval(ex,ey,4,3,c,ink);line(ex-1,ey-2,ex+4,ey-6,ink,1);line(ex,ey-2,ex+4,ey-6,skin);line(ex+1,ey+1,ex+3,ey-3,shadow);pt(ex+4,ey-2,peach)
  }else if(p.photo&&k===3){
   if(!front){
    stamp(ex,ey,skin,[[4,2],[0,-3],[-5,-4],[-11,-5],[-11,-3],[-6,-2],[-12,-2],[-12,0],[-8,1],[-10,1],[-10,3],[-4,3],[-5,6],[-4,7],[1,5],[4,4]],ink);
    line(ex-10,ey-2,ex-5,ey-1,shadow);line(ex-9,ey+1,ex-4,ey+1,peach);line(ex+1,ey-1,ex+4,ey+2,white)
   }else{
    stamp(ex,ey,c,[[3,-3],[-1,-2],[-5,-1],[-9,-2],[-9,0],[-5,2],[-1,3],[0,5],[2,5],[2,2],[4,0]],ink);
    line(ex-7,ey,ex-3,ey+1,peach)
   }
  }else if(p.photo&&((k===2&&front)||k===4)){
   const s=k===2?1:-1;
   for(let [r,col] of [[1,ink],[0,c]]){
    for(let i of [-2,-1,0,1]){let u=i*2+1;line(ex+u,ey+s*2,ex+round(u*1.65),ey+s*(8-Math.abs(u)),col,r)}
    line(ex-3,ey,ex-6,ey-2*s,col,r);oval(ex,ey,4+r,3+r,col)
   }
   oval(ex,ey,3,3,c);box(ex-2,ey-2,4,1,por);pt(ex+2,ey+1,peach)
  }else if((p.photo&&yu&&front)){
   stamp(ex,ey,skin,[[-7,3],[-4,-2],[0,-3],[6,-2],[7,0],[2,0],[1,2],[3,3],[1,4],[-2,3],[-5,5]],ink);
   line(ex-2,ey-2,ex+4,ey-2,por);line(ex,ey+1,ex+3,ey,shadow);
  }else if(((p.photo&&yin)||p.vsign)&&!front){
   for(let [r,col] of [[2,ink],[1,skin]]){
    coat(ex-1,ey-1,ex-4,ey-6,r,col);coat(ex+1,ey-1,ex+3,ey-7,r,col);
    oval(ex,ey,2+r,2+r,col)
   }
   line(ex-2,ey+1,ex,ey,shadow);pt(ex+1,ey+1,shadow);
  }else if(p.photo){
    oval(ex,ey,3,4,c,ink);box(ex-1,ey+2,2,2,peach);line(ex-2,ey-3,ex+2,ey-3,white)
  }else if(p.heartpose){
    let s=front?-1:1;
    stamp(ex,ey,c,[[s*4,1],[s*3,-2],[0,-4],[-s*3,-4],[-s*5,-2],[-s*3,-1],[0,-1],[s,1],[-s*2,3],[-s*5,4],[-s*4,6],[0,5],[s*4,3]],ink);
  }else if(happy||p.spell>=3||p.vsign){
   oval(ex,ey,4,4,c,ink);line(ex-3,ey+1,ex-5,ey-2,shadow);line(ex-2,ey+1,ex-4,ey-2,c);
   for(let j=-1;j<=1;j++)for(let [r,col] of [[1,ink],[0,skin]])line(ex+2*j,ey-3,ex+3*j,ey-6+Math.abs(j),col,r);
   box(ex-2,ey-3,5,3,skin)
  }else{
   let r=attack?(p.big?7:6):4;
   if(attack){oval(ex-3,ey,6,r+1,mid,deep);box(ex-7,ey-r+1,2,r+1,pale)}
   oval(ex,ey,r,r-1,peach,ink);oval(ex+1,ey-1,r-1,r-2,skin);
   if(attack){box(ex-1,ey-r+1,r,1,skin);box(ex+1,ey-r+2,3,1,por);line(ex+4,ey-1,ex+r,ey-1,shadow);line(ex+4,ey+1,ex+r-1,ey+1,shadow);}
   line(ex-1,ey-2,ex+2,ey-2,por);line(ex-2,ey+1,ex+1,ey,shadow);line(ex+1,ey,ex+1,ey+2,shadow);pt(ex+3,ey-1,peach);
   if(attack){star(ex+1,ey-2,white,2);box(ex-2,ey+2,2,1,por)}
  }
 }
 function floorRig(n){
  const up=action==='riseup';
  const [tilt,cx,cy,ox,oy,angleB]=[
    [13,-13,-68,-1,-29,14],[26,-19,-55,0,-22,33],[43,-24,-42,3,-19,51],[62,-27,-31,7,-18,69],[76,-28,-26,10,-17,81]
  ][n];
  // Rasterize the hair, head and costume layers around separate neck/hip pivots.
  function part(drawLayer,u,v,a,b,degrees,ground){
   const prev=pix;pix=empty();drawLayer();const part=pix;pix=prev;
   const angle=degrees*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
   for(let j=-51;j<=49;j++)for(let i=-52;i<=52;i++){
    const tmpX=round(u+i*cs-j*sn),tmpY=round(v+i*sn+j*cs);
    if(tmpX+X<0||tmpX+X>=W||tmpY+Y<0||tmpY+Y>=H)continue;
    let col=part[(tmpY+Y)*W+tmpX+X];if(!col)continue;
    let y=b+j,x=a+i;
    if(y>ground){
     if(drawLayer===backHair)x-=round((y-ground)*.46);
     y=ground+round((y-ground)*.13)
    }
    if(y<=0)pt(x,Math.min(-1,y),col)
   }
  }
  function pair(x,y,u,v,r,tone,edge=ink){
   coat(x,y,u,v,r+1,edge);coat(x,y,u,v,r,tone)
  }
  function shoe(fore){
   const knots=fore?[[10,-17,15,-6],[14,-16,22,-6],[17,-17,31,-6],[23,-14,38,-6],[26,-11,42,-6]]
                 :[[-6,-18,-10,-6],[5,-20,1,-6],[11,-25,18,-8],[19,-28,29,-13],[24,-26,37,-14]];
   let [a,b,x,y]=knots[n];
   if(up&&n<3){x-=5;a-=3}
   if(n===3&&!up&&!fore)y-=5;
   pair(ox,oy,a,b,4,fore?skin:peach);pair(a,b,x,y,(k===2||yin)?5:4,fore?white:silk);
   line(a,b+3,x,y+3,shade,1);line(a,b-2,x,y-2,shine);
   if(k===2||yin){
    line(a+1,b-3,x-2,y+2,mid);line(a-1,b+3,x,y-2,mid);oval(a,b-3,1,1,fore?pink:sun)
   }else line(a+2,b-3,a-1,b+3,shade);
   const footTilt=Math.min(n,3);
   let toeY=y-1-footTilt*2;
   pair(x,y,x+5,toeY,4,silk);
   pair(x+2,y,x+6,toeY,3,fore?white:silk,lav);
   line(x+1,y+4,x+9,toeY+1,lav,1);line(x+1,y+4,x+9,toeY+1,white);
   line(x-1,y-2,x+3,toeY,shade);box(x+3,toeY-2,3,1,white)
  }
  function brace(fore){
   const s=fore?1:-1,t=angleB*Math.PI/180;
   const x=round(ox-13*Math.sin(t)+s*8*Math.cos(t)),y=round(oy-13*Math.cos(t)-s*8*Math.sin(t));
   const air=[[19,-43],[20,-40],[23,-30],[22,-22],[18,-14]][n],floor=[[-18,-27],[-22,-15],[-21,-6],[-14,-6],[-10,-6]][n];
   let [ax,ay]=fore?air:floor;
   if(up&&fore){ax=[12,11,8,11,18][n];ay=[-14,-7,-6,-7,-14][n]}
   const ex=round(.46*x+.54*ax)-2,ey=Math.min(-6,round(.5*y+.5*ay)+3);
   pair(x,y,ex,ey,3,fore?skin:peach);
   pair(ex,ey,ax,ay,3,fore?skin:peach);
   oval(x,y,6,5,light,deep);line(x-5,y+2,x+5,y+2,white,1);star(x+1,y-2,shine,2);
   const mx=round((ax*3+ex)/4),my=round((ay*3+ey)/4);
   oval(mx,my,4,4,silk,lav);box(mx-2,my-1,4,2,light);
   oval(ax,ay,4,3,skin,ink);line(ax-2,ay-1,ax+1,ay-1,por);pt(ax+2,ay+1,shadow)
  }
  part(backHair,hx,hy,cx,cy,tilt,-5);brace(false);
  shoe(false);shoe(true);part(bodice,bx,by,ox,oy,angleB,-3);
  brace(true);part(face,hx,hy,cx,cy,tilt,-3)
 }
 if(phase>=0)floorRig(phase);else{
 backHair();
 foot(false);if(!p.lift)foot(true);
 const rightOver=p.tracing||p.block||p.extend===1||p.spell||happy||p.vsign||p.heartpose||(p.photo&&!yu);
 if(!rightOver)arm(false);if(p.down)arm(true);
 bodice();
 if(p.lift)foot(true);
 if(angle!==0){
   const previous=pix;pix=empty();face();
   let temp=pix;pix=previous;
   for(let v=-30;v<=26;v++)for(let u=-35;u<=35;u++){
    let color=temp[(hy+v+Y)*W+hx+u+X];if(color)pt(hx+u,hy+v+round(u*angle/23),color);
   }
 }else face();
 if(rightOver)arm(false);
 if(!p.down)arm(true);
 if(p.heartpose)heart(hx,hy+24,yu?gold:mid);
 }
 // A one-pixel ink contour with a colored separation edge.
 function rim(src,c){
  const out=src.slice();for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const off=j*W+i;if(!src[off]&&(src[off-1]||src[off+1]||src[off-W]||src[off+W]))out[off]=c}return out;
 }
 return rim(rim(pix,ink),pale)
}

// Pose-to-pose inbetweens are re-drawn from joints, never rescaled bitmaps.
const actions=Object.entries(clips).flatMap(([name,arr])=>arr.map((_,i)=>[name,i]));
const flow={},cycles=['walk','idle','win','taunt','intro','low','dash'];
for(const [name,ids] of Object.entries(clips)){
 let out=flow[name]=[];
 for(let i=0;i<ids.length;i++){
  const a=ids[i],b=ids[(i+1)%ids.length];out.push(a);
  if(i===ids.length-1&&!cycles.includes(name))continue;
  if(['idle','intro','turn','low','taunt','flinch','down','wind','charm','release','swoon','tumble','riseup'].includes(name)||list[a].turn||list[b].turn||list[a].down||list[b].down)continue;
  const count=['jump','land','win','getup','kick','cast'].includes(name)?2:1;
  for(let j=1;j<=count;j++){
   let t=j/(count+1);out.push(list.length);list.push({between:[a,b,t]});actions.push(t<.5?actions[a]:actions[b]);
  }
 }
}
const cols=12,rows=Math.ceil(list.length/cols);
function put(out,w,buf,x,y,scale=1){
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const c=buf[i+j*W];if(!c)continue;
  for(let yy=0;yy<scale;yy++)for(let xx=0;xx<scale;xx++){
   const px=x+i*scale+xx,py=y+j*scale+yy;if(px>=0&&px<w&&py>=0&&py<out.length/w)out[px+py*w]=c
  }
 }
}
const gallery=Array(1600*1300).fill('534574');
for(let k=0;k<5;k++){
 let m=Array(W*cols*H*rows);
 list.forEach((p,i)=>{let n=clipped,b=draw(k,p,...actions[i]);if(clipped!==n)console.warn('Clipped',k,i,actions[i],clipped-n);put(m,W*cols,b,i%cols*W,Math.floor(i/cols)*H)});
 fs.writeFileSync(path.join(project,'assets','fighter'+k+'.png'),png(W*cols,H*rows,m));
 [clips.intro[0],clips.idle[0],clips.heavy[3],clips.cast[3],clips.spin[3],clips.win[1]].forEach((i,n)=>put(gallery,1600,draw(k,list[i],...actions[i]),n*268-19,k*260-4,2))
}
fs.writeFileSync(path.join(project,'src','atlas.js'),'const ATLAS='+JSON.stringify({w:W,h:H,x:X,y:Y,cols,clips,flow})+';\n');
if(process.argv[2])fs.writeFileSync(process.argv[2],png(1600,1300,gallery));
console.log('Drew '+list.length+' frames × 5 fighters. Out-of-bounds pixels: '+clipped);
if(clipped)process.exitCode=1;
