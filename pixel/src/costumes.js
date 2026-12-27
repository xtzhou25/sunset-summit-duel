'use strict';
// Costumes are drawn at the fighter's native resolution, directly on the shared
// pose. All measurements below are in sprite pixels, relative to joints.
const Costumes=(()=>{
 const round=Math.round;
 const palettes=[
  // edge, shadow, light, gleam
  '653784 995ac9 bf89f4 f2deff','a35b24 de8e20 ffd132 fff7b2','355f9d 4b93de 86ccff e4fbff','a33469 e96b9d ff9ec5 ffebf3','a33d22 ed6824 ff9940 fff0bb',
  '983852 d85c7d f787a3 ffe2e2','ac6736 e4a04b ffdf71 fff5ce','71203f a52646 dc435e ffe4ac','223d89 2956c5 4788fa cceeff','242041 383769 565587 d6ecff',
  '393153 665982 a598c6 edebff','38243d 95658c e8ba80 fff1c2','4258a2 6a8cdb 94dffa d9fcff','ac5274 e997b6 f7c7d8 fff2ee','343349 645e79 9998b3 ffe6ce'
 ].map(s=>s.split(' '));
 const hairs=[
  '1c162f 32233e 514064 846598','261828 412531 623e42 94605a','191427 302033 4e3649 815f73','251729 422736 623746 996377','191422 2c1c2b 473041 765467',
  '211427 352032 58364c 925970','211729 392534 56384a 8b5b67','1c1526 341d30 5e3345 975c61','21162b 382638 583c57 93617a','221624 39232d 62404b 94636b',
  '17152b 29233b 443c5a 7b718d','1a1221 321e27 613845 a76366','171729 332437 4f394d 875d71','211527 3f2536 61394b 94586c','1c1526 30212f 4e3641 845661'
 ].map(s=>s.split(' '));
 // First and last x and tip height of each group of bangs.
 const fringes=[
  [[-18,-12,-3],[-12,-6,-1],[-6,-1,0],[-1,5,0],[5,11,-1],[11,17,-3]],
  [[-18,-12,-3],[-11,-8,-1],[-7,-4,-2],[-3,-1,-1],[1,4,-2],[5,9,-1],[10,13,-2],[14,18,-3]],
  [[-19,-14,-2],[-13,-10,-3],[-10,-6,-2],[-6,-2,-1],[0,3,0],[4,7,-2],[8,13,-2],[13,17,-1]],
  [[-19,-14,0],[-15,-10,-3],[-10,-8,-5],[-6,0,-4],[0,8,-1],[6,13,0],[13,18,-3]],
  [[-18,-13,-2],[-13,-8,-1],[-8,-4,-1],[-4,2,0],[2,7,-1],[7,12,-1],[12,18,-2]],
  [[-19,-12,0],[-12,-6,0],[-6,0,0],[0,6,0],[6,12,0],[12,18,0]]
 ];
 const models=[[0,-2],[1,0],[2,2],[3,5],[4,-1],[5,1],[2,-2],[1,0],[3,-1],[0,1],[3,-1],[2,1],[2,3],[5,0],[1,-2]];
 const pearl='fff6f2',rose='ff87ac',red='d43759',berry='97233b',navy='302a4c',coal='211c31',smoke='695e7a';
 function make(id,num,r){
  const m=(num-1)*5+id,accent=palettes[m],hair=hairs[m],[deep,mid,light,pale]=accent,[h0,h1,h2,h3]=hair;
  const {pt,box,line,oval,poly,stamp,coat,star,heart,ink,skin,peach,por,white,shade,silk,cream,shine,lav,gold,sun,p,bx,by,hx,hy,drift,sway,action,lowPose}=r;
  const [cut,part]=models[m],fringe=fringes[cut],both=[-1,1],lag=round(drift*.72);
  function bead(x,y,c=white,b=deep){
   oval(x,y,2,2,c,b);box(x-1,y-1,2,1,shine);pt(x+1,y+1,b)
  }
  function ribbon(x,y,w,t=0,c=light,b=mid,edge=deep,glow=pale){
   const l=round(w*.54);
   for(const s of both){
    const a=w*s,h=t*s;
    stamp(x,y,c,[[0,-1],[a-s,h-l],[a+s,h-l+1],[a+s,h+l-1],[a-s,h+l],[0,1]],edge);
    line(x+s,y+1,x+a-s,y+l+h-1,b);line(x+s,y,x+a-s,y+h-l+1,glow);
    pt(x+a,y+h-l+2,white)
   }
   oval(x,y,2,2,c,edge);box(x-1,y-1,2,1,glow)
  }
  function tie(x,y,s,len,c=light,b=deep){
   const end=x+lag+s*3,v=y+len+round(sway/2);
   poly(c,[[x-s*2,y],[x+s*2,y],[end+s*3,v],[end,v-2],[end-s*2,v]],b);
   line(x,y+1,end,v-4,pale)
  }
  function flower(x,y,a=light,c=white){
   for(let [u,v] of [[0,-3],[-3,-1],[3,-1],[-2,2],[2,2]])oval(x+u,y+v,2,2,c,a);
   oval(x,y,2,2,a);pt(x-1,y-1,shine)
  }
  function clip(x,y,s,c=white){
   line(x-3,y-s*2,x+3,y+s*2,c);line(x-2,y+s*2,x+2,y-s*2,c);pt(x,y,shine)
  }
  function gemStar(x,y,c=gold){
   const pts=[[0,-4],[1,-1],[4,-1],[2,1],[3,4],[0,2],[-3,4],[-2,1],[-4,-1],[-1,-1]];
   stamp(x,y,h2,pts,c);box(x-1,y-1,2,2,h1);pt(x-1,y,shine);pt(x+1,y+1,mid)
  }
  function fluff(x,y,w,c=white,edge=lav){
   for(let t=-w;t<=w;t+=3){const b=y-round((t/w)**2*2);oval(x+t,b,3,3,silk,edge);oval(x+t,b-1,3,2,c);box(x+t-1,b-2,2,1,shine)}
  }

  // A lock is a tapered strand following the head with the same delayed
  // displacement as the skirt. Short glints follow the curvature at a bend.
  function lock(s,points,bulky=false){
   const path=points.map(([a,b,w],i)=>{
    const t=i/(points.length-1);
    return [hx+a*s+round(t*t*drift),hy+b+round(sway*t),w]
   });
   for(const [inset,col] of [[-1,ink],[0,h0],[2,h1]]){
    for(let i=1;i<path.length;i++){
     const [x,y,w]=path[i-1],[z,j,t]=path[i],n=Math.max(1,Math.abs(z-x),Math.abs(j-y));
     for(let a=0;a<=n;a++){
      const size=round(w+(t-w)*a/n)-inset;
      if(size>0)oval(round(x+(z-x)*a/n),round(y+(j-y)*a/n),size,size,col)
     }
    }
   }
   for(let i=1;i<path.length-1;i++){
    const [u,v,w]=path[i],a=Math.max(1,w-3),[x,y]=path[i-1];
    if(i%2===1){
     const dx=s*(bulky?-1:1);
     line(u-a,v+dx*2,u+a,v-dx*2,h2,1);
     line(u-a,v+dx*2+3,u+a,v-dx*2+3,h0);
     box(u-1,v-1,3,1,h3);pt(u+dx*a,v-2,h3)
    }else line(x+s*(path[i-1][2]-2),y+1,u+s*(w-2),v,h2)
   }
   const [u,v]=path.at(-1),[a,b]=path.at(-2);line(a,b,u,v,h2)
  }
  function bun(x,y,s,w){
   oval(x,y,w,w-1,h0,ink);oval(x-1,y-1,w-2,w-3,h1);
   for(let d=-1;d<=1;d++)line(x+d*4-2*s,y-3,x+d*4+2*s,y+2,h2,1);
   line(x-4,y-3,x+2,y-5,h3);pt(x+3,y-3,h3)
  }
  function braid(s){
   let end,z;
   for(let i=0;i<5;i++){
    const w=5-i*.5;
    const x=hx+s*(21+round(3*Math.sin(i*1.1)))+round(drift*i/4),y=hy+10+6*i+round(sway*i/5),d=i%2?1:-1;
    oval(x,y,round(w),5,h0,ink);oval(x-d,y-1,round(w-1),4,h1);
    line(x-d*3,y-2,x+d*2,y+1,h2,1);line(x-d*2,y-2,x,y-1,h3);
    line(x-d*3,y,x+d,y+3,h0);end=x;z=y
   }
   stamp(end,z,h1,[[-1,1],[-5,8],[-2,7],[2,9],[3,6],[1,2]],ink);
   ribbon(end,z+3,4,s,red,deep,berry,rose)
  }
  function back(){
   switch(m){
    case 0:
     oval(hx,hy+3,25,17,h0,ink);
     for(const s of both)lock(s,[[17,-9,7],[21,-1,7],[22,9,6],[19,16,4],[13,17,1]]);
     break;
    case 1:
     for(const s of both)lock(s,[[20,-9,6],[28,-3,7],[29,6,8],[26,13,7],[29,19,6],[25,24,5],[27,29,4],[24,34,1]]);
     break;
    case 2:
     for(const s of both)bun(hx+s*23+round(lag*.25),hy+8+round(sway*.3),s,9);
     break;
    case 3:
     for(const s of both)lock(s,[[14,-7,10],[18,5,10],[20,15,10],[25,22,8],[21,29,7],[26,37,5],[23,42,1]],true);
     break;
    case 4:
     for(const s of both)lock(s,[[21,-9,5],[29,0,6],[30,12,6],[30,26,6],[28,36,4],[22,41,1]]);
     break;
    case 5:
     oval(hx,hy+4,25,16,h0,ink);
     for(const s of both){bun(hx+s*16,hy-17,s,8);lock(s,[[17,-7,6],[22,1,6],[22,9,4],[16,14,1]])}
     break;
    case 6:
     for(const s of both)lock(s,[[20,-11,5],[28,-10,6],[31,-3,7],[32,6,6],[36,11,3],[33,15,1]]);
     break;
    case 7:
     for(const s of both)braid(s);
     break;
    case 8:
     for(const s of both)lock(s,[[14,-7,8],[19,9,8],[21,18,8],[24,25,6],[20,31,6],[25,36,4],[21,39,1]],true);
     break;
    case 9:
     oval(hx,hy+7,24,18,h0,ink);
     for(const s of both)lock(s,[[17,-9,6],[21,4,6],[22,15,6],[20,23,5],[14,25,1]]);
     break;
    case 10:
     oval(hx,hy+3,25,18,h0,ink);
     for(const s of both)lock(s,[[15,-11,6],[21,-6,6],[23,2,5],[21,11,6],[18,16,4],[14,17,1]]);
     break;
    case 11:
     for(const s of both){
      lock(s,[[17,-12,6],[22,1,7],[23,12,8],[27,20,7],[25,29,6],[22,34,5],[24,38,3],[28,39,1]],true);
      lock(s,[[15,-9,6],[16,6,7],[17,18,6],[15,25,4],[17,32,2],[21,32,1]]);
     }break;
    case 12:
     lock(-1,[[13,-15,7],[25,-16,9],[32,-9,10],[35,1,10],[34,14,9],[38,22,8],[35,31,6],[28,34,3],[25,32,1]],true);break;
    case 13:
     for(const s of both)lock(s,[[18,-8,6],[25,4,7],[29,16,8],[31,27,9],[30,37,6],[24,42,4],[19,40,1]]);
     break;
    case 14:
     oval(hx,hy+12,24,21,h0,ink);
     for(const s of both)lock(s,[[17,-6,6],[21,7,6],[23,20,6],[25,30,5],[21,35,1]]);
   }
  }

  function side(x,y,s){
   const bob=m===0||m===5||m===10||m===9||m===14;
   const long=m===8||m===3||m===13||m===11||m===9||m===14;
   const n=long?21:bob?14:m===6?10:16,t=(bob?4:long?3:1)*s;
   const end=x+round(lag*.6)+(m===8?s*3:0);
   stamp(x,y,h0,[[-s,-11],[s*4,-9],[t+s*2,1],[end-x+t+s*2,n-4],[end-x+t,n-1],[end-x-t,n+1],[end-x,n-3],[-s,4],[-2*s,-1]]);
   if(bob||long){
    stamp(x,y,h1,[[0,-8],[s*3,-7],[t+s,0],[end-x+t+s,n-5],[end-x+t,n-2],[end-x-s,n],[end-x+s,n-5],[0,5]]);
    line(x+s*2,y-3,end+t,y+n-5,h2);line(end+t,y+n-5,end,y+n-2,h2);
    box(x+(s===1?1:-4),y+5,3,1,h2)
   }else line(x+s,y-6,end,y+n-3,h2);
   if(m===11||m===3)line(end-s*3,y+n-7,end-s,y+n-3,h2);
  }
  function lace(x,y){
   // Scalloped cap and a folded satin band under the lace.
   for(const s of both){
    const u=x+18*s;
    if(m===0){
     stamp(u,y,white,[[-7*s,-18],[-2*s,-28],[4*s,-29],[7*s,-24],[7*s,-11]],lav);
     stamp(u,y,pale,[[-3*s,-19],[2*s,-26],[4*s,-24],[5*s,-15]]);
     line(u,y-21,u+3*s,y-25,light)
    }else if(m===1){
     oval(u+s,y-19,8,8,cream,mid);oval(u+s,y-18,5,5,pale);
     oval(u,y-18,4,4,'ffd9aa');line(u-4,y-24,u+1,y-25,shine);
     tie(x+s*28,y-9,s,23);ribbon(x+s*25,y-11,5,2*s)
    }else if(m===2){
     stamp(u,y,silk,[[s,-15],[s*9,-14],[s*14,-10],[s*21,-7],[s*19,-3],[s*8,-2],[s*2,-5]],lav);
     oval(u+s*11,y-8,7,4,white);box(u+s*16-2,y-7,5,2,shine);
     tie(u+6*s,y-5,s,12,white,mid);bead(u+s*6,y-6,light);
    }else if(m===3){
     tie(u+s*5,y-10,s,25);ribbon(u+s*5,y-12,5,2*s);
     if(s<0)for(let j=0;j<2;j++){
      oval(u+j*6,y-24-2*j,4,7,white,shade);oval(u+j*6,y-24-2*j,2,5,light)
     }
    }else{
     tie(u+s*7,y-10,s,26);ribbon(u+s*6,y-11,4,s);
     oval(u-s,y-22,8,6,white,lav);oval(u+4*s,y-18,6,7,silk,lav);
     oval(u+2*s,y-20,6,6,white);box(u+3*s-2,y-22,4,2,shine)
    }
   }
   for(let i=-6;i<=6;i++){
    const u=x+i*4,v=y-23+round(i*i*.42);
    oval(u,v-1,3,3,silk,lav);oval(u,v-2,3,2,white);
    oval(u,v+2,3,3,mid,deep);oval(u,v+2,2,2,light);pt(u-1,v+1,shine);
   }
   for(let i=-6;i<6;i++){
    const u=x+i*4,v=y-23+round(i*i*.42),w=y-23+round((i+1)**2*.42);
    line(u,v,u+4,w,light,1);line(u,v-1,u+4,w-1,white);
    box(u+1,v,2,1,pale);pt(u+2,v+2,shine)
   }
   if(m===0){for(const s of both)tie(x+s*25,y-10,s,21);flower(x-21,y-15)}
   if(m===2)gemStar(x-10,y-8,white);
   if(m===3){clip(x+13,y-11,1);heart(x+14,y-5,pale);box(x+13,y-6,3,2,h1);pt(x+14,y-4,h1);flower(x-16,y-19,rose)}
   if(m===4){gemStar(x+12,y-8);star(x+16,y-2,sun,2)}
  }
  function trim(){
   const x=hx,y=hy;
   if(m<5){lace(x,y);return}
   switch(m){
    case 5:
     for(let i=0;i<5;i++){
      const u=x+13+round(i*2.5),v=y-22+i*4;
      oval(u,v,5,4,silk,lav);oval(u,v-1,4,3,white);
      oval(u,v,2,2,i%2?rose:red);pt(u-1,v-1,shine)
     }
     ribbon(x+17,y-19,5,2);clip(x-15,y-15,-1);bead(x-19,y-11,pearl,lav);
     break;
    case 6:
     for(const s of both){
      fluff(x+22*s,y-14,4,cream,'c3957a');bead(x+23*s,y-11,white,mid);
      line(x+20*s,y-17,x+19*s,y-13,pale)
     }
     heart(x+33,y+2,white);heart(x+33,y+1,shade);box(x+32,y,3,2,h1);pt(x+33,y+2,h1);
     break;
    case 7:
     line(x-21,y,x-20,y+6,h3);line(x+21,y-4,x+20,y+3,h3);
     break;
    case 8:
     line(x+20,y+4,x+22,y+10,peach);bead(x+21,y+9,pearl,lav);
     break;
    case 9:
     for(const s of both){
      const u=x+24*s;
      oval(u,y-3,4,7,s<0?white:navy,h0);oval(u-1,y-5,2,3,s<0?silk:mid)
     }
     heart(x+14,y-6,white);box(x+13,y-7,3,2,mid);pt(x+14,y-5,h2);
     star(x+17,y-1,white,2);
     break;
    case 10:
     // A black, soft-edged winter cap. Leave the curled side pieces visible.
     stamp(x,y,h0,[[-24,-5],[-23,-17],[-18,-24],[-8,-28],[6,-28],[16,-25],[22,-19],[24,-9],[24,-3],[11,-9],[-10,-9]],ink);
     oval(x-1,y-17,21,9,'342c46');oval(x,y-15,20,8,'272038');
     for(let i=-6;i<=6;i++){
      const j=x+i*4,b=y-12+round(i*i*.18);
      oval(j,b,4,4,'1c1629',h0);oval(j,b-1,4,3,i%2?'332c46':'382f48');
      box(j-2,b-3,2,1,i%2?'4a405d':'57496c');pt(j,b-4,h2)
     }
     line(x-15,y-23,x-8,y-25,h2);line(x+10,y-2,x+16,y-8,h1);
     break;
    case 11:
     for(const s of both){
      tie(x+s*25,y-18,s,14,coal,'15101f');
      ribbon(x+s*20,y-17,9,-s*4,'25172e','41324a','0f0b19','936881');
      bead(x+s*20,y-17,cream,'775966');pt(x+s*26,y-22,white)
     }
     star(x-12,y-7,pale,2);pt(x-10,y-4,gold);pt(x-14,y-3,white);break;
    case 12:
     tie(x-24,y-13,-1,29,white,mid);tie(x-30,y-14,-1,24,light,deep);
     ribbon(x-25,y-15,10,-4,pale,light,mid,shine);
     for(const s of both){
      const u=x+13;
      stamp(u,y-6,h2,[[0,0],[s*3,-3],[s*5,-3],[s*5,0],[s*4,1],[s,0]],white);
      line(u,y-6,u+s*2,y-2,white)
     }
     pt(x+13,y-7,shine);
     break;
    case 13:
     for(const s of both){
      oval(x+23*s,y-8,5,6,h0,ink);oval(x+24*s,y-8,3,5,h1);
      line(x+s*23,y-10,x+s*26,y-6,h2);
      line(x+s*18,y-13,x+s*23,y-9,deep,1);line(x+s*18,y-14,x+s*23,y-10,pale)
     }
     bead(x+21,y+7,white,lav);break;
    case 14:
     for(const s of both){
      ribbon(x+23*s,y-9,6,-s*3,coal,mid,'181226',light);
      bead(x+24*s,y-8,white,lav);bead(x+22*s,y-4,shade,smoke)
     }
     heart(x+13,y-6,pearl);box(x+12,y-7,3,2,h1);pt(x+13,y-5,h1);star(x+15,y-2,pearl,2);break
   }
  }
  function reverse(){
   if(m<5)lace(hx,hy);else trim();
   if(m===12||m<5||m===5){
    for(const s of both)tie(hx+s*4,hy+5,s,12);
    ribbon(hx,hy+4,10)
   }else{
    line(hx,hy-17,hx+part,hy-4,h0);line(hx+part,hy-4,hx,hy+10,h2);
    for(const s of both)line(hx+s*8,hy+2,hx+s*12,hy+13,h2)
   }
  }

  // The skirt is attached at the waist. Every pleat widens towards the
  // hem so tartan lines, piping and lace follow the same arcs in motion.
  const x=bx,y=by,u=x+round((hx-x)*.5),v=y-14;
  function skirt(width,len,c,b,t,edge,style=''){
   const tilt=action==='spin'?-3:p.lift?-2:p.photo&&id===0?-2:action==='dash'?2:0;
   const w=width+(lowPose?1:0)+(action==='spin'?2:0);
   const center=x+round(drift*len/15),hem=Math.min(-4,y+len+round((sway-(p.lift?2:0))*len/22));
   const points=[];
   for(let i=-4;i<=4;i++)points.push([center+round(i*w/4),hem-round(i*i*.21)+round(tilt*i/4)]);
   poly(b,[[x-9,y-2],...points,[x+9,y-2]],edge);
   for(let i=0;i<8;i++){
    const [a,j]=points[i],[d,k]=points[i+1],top=x-9+round(i*2.25),h=Math.min(k,j);
    poly(c,[[top,y-1],[top+2,y-1],[d-1,k-1],[a+1,j-1]]);
    line(top,y,a,j-2,b);
    if(style==='check'){
     for(let q=y+2;q<h-1;q+=3){
      const ratio=(q-y)/(h-y);
      const left=round(top+(a-top)*ratio),right=round(top+2+(d-top-2)*ratio);
      line(left,q,right,q,t)
     }
     line(top+1,y+1,a+2,j-1,t)
    }else line(top+1,y+2,a+2,j-2,style==='stripe'?b:t);
    line(a,j-1,d-1,k-1,t);
    if(style==='stripe')line(a,j-3,d-1,k-3,t);
    if(style==='lace'){
     oval(round((a+d)/2),round((j+k)/2)-1,3,2,c,edge);
     box(a+1,j-2,3,2,t);pt(a+3,j,b)
    }
   }
  }
  function top(c,b,t,edge=ink){
   poly(b,[[u-10,v-3],[u+10,v-3],[x+10,y],[x-10,y]],edge);
   poly(c,[[u-7,v-2],[u+9,v-2],[x+8,y-1],[x-7,y-1]]);
   line(u+7,v+2,x+6,y-3,t);line(u-6,v+2,x-5,y-3,b)
  }
  function waist(a,b,t=white){
   box(x-10,y-2,21,4,b);box(x-9,y-2,19,3,a);line(x-9,y-2,x+8,y-2,t)
  }
  function buttons(z,c,b){
   for(let i=0;i<3;i++){const q=round(z+(x-u)*i/3);box(q,v+3+i*4,2,2,b);pt(q,v+3+i*4,c)}
  }
  function collar(c,b,t){
   for(const s of both){
    stamp(u,v,c,[[s*3,-4],[s*10,-3],[s*10,0],[s*5,4],[0,6],[s*2,1]],b);
    line(u+s*9,v-1,u+s*2,v+4,t)
   }
  }
  function bowtie(w,yo=0){
   if(p.turn)return;
   for(const s of both)stamp(u,v+yo,light,[[0,2],[s*4,2],[s*6,10],[s*3,8],[s*2,9]],deep);
   ribbon(u,v+yo+3,w,1)
  }
  function coatBody(c,b,t,edge,inner,zip=false){
   top(inner,mid,t);
   for(const s of both){
    poly(b,[[u+s*11,v-3],[u+s*3,v-2],[x+s,y+6],[x+s*13,y+5]],edge);
    poly(c,[[u+s*9,v-2],[u+s*5,v-1],[x+2*s,y+4],[x+11*s,y+3]]);
    line(u+4*s,v-2,x+s,y+5,zip?t:b);line(x+7*s,y+2,x+10*s,y-1,t);
    pt(x+8*s,y+2,b)
   }
  }
  function dress(){
   if(m<5){
    const trim=['cea4fc','ffabbd','ffabd1','9bdcfa','ffce87'][m];
    top(white,shade,silk);skirt(24,15,white,silk,shine,lav,'lace');
    skirt(22,12,trim,mid,white,shade,'lace');
    skirt(21,10,white,silk,shine,lav,'lace');
    skirt(18,7,light,mid,pale,deep,'check');
    if(m===2||m===4)for(const s of both)line(x+9*s,y,x+16*s+lag,y+6,mid);
    waist(light,deep,pale);for(let j=-2;j<=2;j++)box(x+j*4-1,y-1,2,2,white);
    for(const s of both)line(u+9*s,v-2,x+6*s,y-3,light,1);
    collar(white,shade,silk);bowtie(10,1);
    const side=p.turn?0:m===3?-8:9;
    ribbon(x+side,y+1,p.turn?9:6,side<0?1:-1);bead(x+side,y+1,white,mid);
    return
   }
   switch(m){
    case 5:
     top(light,mid,pale);skirt(21,16,white,silk,shine,lav,'lace');
     skirt(20,12,light,mid,pale,deep,'lace');skirt(17,8,'ffadbf',mid,pale,deep);
     waist(mid,deep,pale);box(u-3,v+1,7,11,pale);
     for(const s of both){
      line(u+s*6,v+1,x+s*5,y-2,white);line(u+s*7,v,x+s*9,y-8,mid,1);
      for(let i=0;i<3;i++)line(u+2*s,v+i*3+4,u-2*s,v+i*3+6,mid);
      for(let i=0;i<3;i++)oval(u+s*(8-i),v+2+i*3,2,2,light,deep)
     }
     ribbon(u,v+2,5);flower(x+7,y+1,rose,white);break;
    case 6:
     skirt(19,16,white,'ffdeb9',cream,mid,'lace');skirt(18,13,light,mid,pale,'bb7652','check');
     coatBody(cream,'f6d8be',white,'bd826f',pale,true);
     for(const s of both){
      line(u+s*10,v+1,u+s*3,v+6,'fde4bf',2);
      for(let j=0;j<=3;j++)oval(u+s*(10-j*2),v+j*2,3,3,white)
     }
     fluff(x,y+5,10,white,'e7be97');buttons(u,white,mid);
     line(u+4,v+4,x+5,y+3,'bf8c68');oval(x+5,y+3,2,2,white,'c59c78');break;
    case 7:
     top('f7c990','d08863',pale);skirt(21,17,cream,'dd9b7e',white,deep,'lace');
     skirt(21,15,mid,deep,'ffcbb8',berry,'check');
     stamp(x,y,cream,[[-4,-1],[-7,12],[0,14],[7,12],[4,-1]],'cb7d71');
     line(x-4,y+11,x+4,y+11,'efac8d');waist(mid,deep,pale);
     for(const s of both){
      poly(deep,[[u+s*12,v-4],[u+s*2,v-1],[x+s*6,y+2],[x+s*15,y+5]],ink);
      poly(mid,[[u+s*10,v-2],[u+s*3,v],[x+s*7,y],[x+s*13,y+3]]);
      line(u+s*4,v+2,x+s*7,y-1,light);
      line(u+s*4,v+6,u-s*3,v+10,deep)
     }
     collar(mid,deep,light);ribbon(u,v+4,5);bead(u,v+4,gold,berry);break;
    case 8:
     top(mid,deep,light);
     stamp(x,y,'997056',[[-10,-1],[10,-1],[15+lag,11],[10+lag,13],[-11+lag,13],[-15+lag,11]],ink);
     stamp(x,y,'cca16c',[[-8,0],[9,0],[13+lag,11],[1+lag,12],[-11+lag,11]]);
     line(x,y+2,x+lag,y+12,'997056');line(x+2,y+2,x+lag+2,y+11,'efc28a');
     for(const s of both){
      line(x+s*6,y+2,x+s*11,y+5,'97624d');
      line(x+s*6,y+3,x+s*11,y+6,'edc189');pt(x+s*6,y+2,cream)
     }
     collar(light,deep,mid);buttons(u,pale,deep);
     box(x-7,y-3,16,3,peach);box(x-6,y-3,14,2,skin);waist(coal,ink,smoke);
     box(x-2,y-2,5,4,'ffca6b');box(x-1,y-1,3,2,coal);pt(x-2,y-2,shine);
     stamp(x,y,mid,[[-10,-6],[-6,-6],[-2,-1],[-5,-2],[-8,2]],deep);break;
    case 9:
     top(white,shade,silk);skirt(18,13,mid,deep,white,ink,'stripe');waist(deep,ink,mid);
     collar(deep,ink,white);
     if(!p.turn){
      stamp(u,v,deep,[[0,4],[-2,5],[-3,11],[0,13],[3,11],[2,5]],ink);
      line(u-2,v+10,u,v+11,white);line(u,v+11,u+2,v+10,white);
      box(u-3,v+4,7,2,'dca6bb');line(u+5,v+7,u+9,v+6,navy,1);pt(u+7,v+7,white)
     }break;
    case 10:
     coatBody('2c233d','453653',mid,ink,'eedfd6',true);
     for(const s of both){
      line(u+s*10,v-1,u+3*s,v+2,smoke,1);line(u+s*3,v+1,x+s,y+5,pale);
      fluff(u+s*11,v,3,white,lav)
     }
     if(!p.turn){line(u+4,v+6,u+8,v+4,pale);pt(u+8,v+6,pale);pt(u+5,v+4,shade)}
     line(x-10,y+3,x+10,y+3,ink);break;
    case 11:
     top('41324b',ink,'725474');skirt(20,15,'352a41',ink,'79627d',ink,'lace');
     skirt(20,13,'584966',coal,'91839b',ink,'check');
     waist(coal,ink,mid);ribbon(x+7,y+1,5,-1,'48293b',coal,ink,mid);
     collar(coal,ink,mid);if(!p.turn){buttons(u,light,deep);bead(u,v+5,pale,mid)}break;
    case 12:
     top(silk,mid,white);skirt(21,15,light,mid,white,deep,'lace');
     skirt(19,12,white,shade,shine,lav);skirt(19,9,'a2befa',mid,silk,deep,'check');
     skirt(16,6,pale,light,shine,mid,'lace');
     waist(light,deep,pale);
     for(const s of both){
      line(u+s*10,v-2,x+s*4,y-3,mid,2);line(u+9*s,v-2,x+4*s,y-3,light);
      line(u+8*s,v-1,x+3*s,y-4,white);tie(x+s*11,y-1,s,13,white,mid)
     }
     line(u-6,v-2,u+6,v-2,mid,1);star(u,v+2,light,3);bead(u,v+7,white,mid);
     ribbon(x-9,y,6,2);break;
    case 13:
     top(white,silk,shine);skirt(17,14,silk,shade,white,lav,'lace');
     coatBody(light,mid,pale,deep,silk);
     fluff(x,y+5,11,pale,mid);buttons(u,white,mid);
     for(const s of both){
      line(u+10*s,v,u+4*s,v+5,silk,4);line(u+10*s,v-1,u+4*s,v+4,white,3);
      oval(u+7*s,v+9,4,4,white,shade);box(u+7*s-1,v+7,2,1,shine)
     }
     oval(u,v+6,6,5,white,lav);box(u-3,v+4,1,2,ink);box(u+2,v+4,1,2,ink);box(u-1,v+7,3,1,'ff9c54');pt(u,v+8,'f07c45');break;
    case 14:
     skirt(15,11,navy,ink,deep,ink);
     coatBody(coal,deep,mid,ink,mid);
     poly(mid,[[u-6,v-1],[u+6,v-1],[x+6,y+3],[x-6,y+3]],deep);
     for(let q=-4;q<5;q+=2)line(u+q,v,x+q,y+2,'817d91');
     line(u-5,v+2,u+5,v+2,mid,2);line(u-6,v+3,u+5,v+3,light);
     for(let i=0;i<3;i++)pt(x+7,v+4+i*5,'efcab5');
     break
   }
  }

  function tube(x,y,u,v,w,c,b,t,edge=ink){
   coat(x,y,u,v,w+1,edge);coat(x,y,u,v,w,b);
   coat(x,y-1,u,v-1,w-1,c);line(x,y-w+1,u,v-w+1,t);
  }
  function band(x,y,u,v,at,w,c,b){
   const len=Math.max(1,Math.hypot(x-u,y-v));
   const tx=round(x+at*(u-x)),ty=round(y+at*(v-y)),a=round(w*(v-y)/len),h=round(w*(x-u)/len);
   line(tx-a,ty+h,tx+a,ty-h,b,1);line(tx-a,ty+h,tx+a,ty-h,c)
  }
  function sleeve(front,sx,sy,ax,ay,ex,ey){
   const a=round((ax*2+sx)/3),b=round((ay*2+sy)/3);
   const z=round((ax*2+ex*3)/5),j=round((ay*2+ey*3)/5);
   const long=[5,6,8,10,11,13,14].includes(m);
   const [cloth,fold,sheen,edge]=({
    5:[white,silk,shine,lav],6:[cream,'ffe4c5',white,'ca9376'],7:[mid,deep,light,ink],
    8:[mid,deep,light,ink],10:['352e48',ink,'7d718e',ink],11:['42324c',ink,mid,ink],
    13:[light,mid,pale,deep],14:['2d2a42',ink,'6f6985',ink]
   })[m]||[white,silk,shine,lav];
   if(long){
    const w=m===6||m===13||m===14?6:5;
    tube(sx,sy,ax,ay,w,cloth,fold,sheen,edge);
    tube(ax,ay,z,j,w,cloth,fold,sheen,edge);
    oval(ax,ay,w,w,fold);oval(ax,ay-1,w-1,w-1,cloth);line(ax-w+2,ay-2,ax,ay-4,sheen);
    if(m===6||m===13){
     fluff(z,j,3,m===6?cream:pale,fold);
     band(ax,ay,ex,ey,.52,w-1,white,m===13?'db8aa6':'dbb57b')
    }
    else band(ax,ay,ex,ey,.6,w-1,sheen,fold);
    if(m===5){
     oval(sx,sy,6,5,light,deep);fluff(sx,sy+2,4,white,mid);
     oval(z,j,6,5,white,shade);band(ax,ay,ex,ey,.56,5,white,mid)
    }else if(m===8){
     oval(sx,sy,6,6,mid,deep);line(sx-4,sy-3,sx+2,sy-4,light);pt(z+2,j-2,white)
    }else if(m===11){
     oval(z,j,6,6,'513f5f',ink);line(z-3,j-3,z+1,j-5,mid);band(ax,ay,ex,ey,.67,4,mid,coal)
    }
   }else{
    tube(sx,sy,a,b,m===9?4:5,cloth,fold,sheen,edge);
    if(m===9){band(sx,sy,ax,ay,.62,4,white,shade);return}
    if(m===7){band(sx,sy,ax,ay,.61,5,cream,deep);return}
    oval(sx,sy,6,5,white,mid);oval(sx,sy-2,4,3,shine);
    band(sx,sy,ax,ay,.56,5,m===1?pale:light,mid);
    if(m===0||m===12)clip(sx,sy,1,light);
    else{box(sx-2,sy-3,2,2,light);box(sx+1,sy-1,2,2,light)}
    tube(round((ax+z)/2),round((ay+j)/2),z,j,4,white,silk,shine,lav);
    band(ax,ay,ex,ey,.55,4,white,mid);
    if(m===3||m===12)fluff(z,j,3,white,light)
   }
  }
  function leg(fore,sx,sy,ax,ay,ex,ey,lifted,ground=-1){
   const dark=m===8||m===11||m===14;
   const full=m===10||m===11||m===14;
   const pants=m===10;
   const shade0=fore?white:silk,base=full?pants?'30273f':'47344e':fore?skin:peach;
   const edge=full?coal:'de8a91',gloss=full?smoke:por;
   tube(sx,sy,ax,ay,pants?5:4,base,edge,gloss);
   const w=(m===6||m===12||m===13||pants)?5:4;
   const boot=m===14||pants||m===8;
   if(boot)tube(ax,ay,ex,ey,w,pants?coal:navy,ink,smoke);
   else{
    tube(ax,ay,ex,ey,w,shade0,shade,shine,lav);
    if(m===12||m===5||m===6){
     const l=round((ax+ex)/2),j=round((ay+ey)/2);
     for(const s of both){
      line(ax-3*s,ay,l+s*3,j,mid);line(l+s*3,j,ex-3*s,ey,light)
     }
     bead(ax,ay-1,white,mid)
    }else if(m===13){
     fluff(ax,ay+1,3,pale,mid);
     line(ax-3,ay+3,ex-2,ey,light);pt(ax,ay+3,white)
    }else {
     band(ax,ay,ex,ey,.09,w-1,dark?navy:pale,dark?smoke:mid);
     if(m<5){bead(ax+(fore?3:-3),ay,light,deep);line(ax-2,ay+3,ex,ey,silk)}
    }
   }
   if(m===14){
    const a=round(ax*.57+ex*.43),b=round(ay*.57+ey*.43);
    tube(a,b,ex,ey,5,white,shade,shine,lav);band(ax,ay,ex,ey,.45,4,white,silk)
   }
   if(pants){
    oval(ax,ay,4,4,coal);line(ax-3,ay-1,ax+2,ay-2,smoke);
    tube(round(ax*.3+ex*.7),round(ay*.3+ey*.7),ex,ey,6,'30283f',ink,smoke)
   }
   const soleC=dark?'675470':lav,shoe=dark?'2c213f':fore?white:silk;
   const a=ex+(lifted?-2:5),b=ey+(lifted?-6:ground>=0?-1-Math.min(3,ground)*2:0);
   tube(ex,ey,a,b,4,shoe,soleC,dark?'8a7999':shine);
   const offset=lifted?-4:ground>=2?3:0,height=lifted||ground>=2?1:4;
   line(ex+offset,ey+height,a+offset,b+height,soleC,1);
   line(ex+offset,ey+height,a+offset,b+height,dark?navy:white);
   if(!dark){
    line(ex-2,ey-2,ex+2,ey-1,m<=6||m===12?light:shade,1);
    box(a-1,b-2,3,1,shine)
   }else{
    line(ex-2,ey+1,ex+2,ey-2,smoke);
    box(a-1,b-2,3,1,'b198ad');pt(ex,ey-1,m===11?gold:shade)
   }
  }
  return {accent,hair,fringe,part,side,back,trim,reverse,dress,leg,sleeve}
 }
 return {make}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Costumes;
