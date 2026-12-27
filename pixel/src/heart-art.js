'use strict';
// Integer-pixel effects for KANA's grab. The two polylines use exactly the sprite generator's coordinates.
const HeartArt=(()=>{
 const Round=Math.round,heart=typeof module!=='undefined'&&module.exports?require('./heart.js'):HeartMove;
 const white='#fffde4',pink='#ff619d',berry='#9e206d',light='#ffd8f4',blue='#78efff',dark='#482363';
 function dot(g,x,y,r,c){g.fillStyle=c;g.fillRect(Round(x-r),Round(y-r),2*r+1,2*r+1)}
 function glint(g,x,y,s,c){
  for(let d=-s;d<=s;d+=2){let r=Math.max(0,Round((s-Math.abs(d))**2/(s*2)));dot(g,x,y+d,r,c);dot(g,x+d,y,r,c)}
  dot(g,x,y,2,white)
 }
 function small(g,x,y,scale,c){
  ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,i)=>{
   g.fillStyle=c;for(let j=0;j<row.length;j++)if(row[j]==='1')g.fillRect(Round(x+(j-3)*scale),Round(y+(i-3)*scale),scale,scale)
  })
 }
 function path(g,x,y,z,step,boost=false,fill=false,twinkle=true){
  function points(side){
   let pts=[];for(let i=0;i<=step;i++){let [a,b]=heart.hands(i,side);pts.push([x+Round((a-18)*z),y+Round((b+46)*z)])}return pts
  }
  let halves=[points(-1),points(1)];
  if(fill&&step===heart.steps){
   // Short horizontal spans keep the expanding heart pixel-sharp at every size.
   for(let i=0;i<step;i++){
    let [ax,ay]=halves[0][i],[bx,by]=halves[0][i+1];if(by<=ay)continue;
    for(let v=ay;v<by;v+=2){
     let m=(v-ay)/(by-ay),a=Round(ax+(bx-ax)*m),q=0;
     if(v<y-6*z)q=Round((y-6*z-v)*.74);
     g.fillStyle=boost?'#ffb851b0':'#fb377da9';
     g.fillRect(a,v,Math.max(0,x-q-a),2);g.fillRect(x+q,v,Math.max(0,x-q-a),2)
    }
   }
  }
  for(let [r,c] of [[8,dark],[6,boost?'#ffbf48':pink],[3,light],[1,white]]){
   for(let half of halves)for(let i=1;i<half.length;i++){
    const [a,b]=half[i-1],[xx,yy]=half[i],d=Math.ceil(Math.max(Math.abs(xx-a),Math.abs(yy-b))/3);
    for(let j=0;j<=d;j++)dot(g,a+Round((xx-a)*j/d/2)*2,b+Round((yy-b)*j/d/2)*2,r,c)
   }
  }
  for(let half of halves){
   let [u,v]=half.at(-1);if(twinkle){glint(g,u,v,13,boost?'#ffdb54':blue);glint(g,u,v,7,white)}
   if(step>5){let [a,b]=half[5];glint(g,a,b,6,white)}
  }
 }
 function drawing(g,x,y,face,age,boost=false,miss=false,mild=false){
  if(age<0||age>=heart.catchAt+18)return;
  const v=age-heart.catchAt;
  if(v>0&&!miss)return;
  let z=3,step=heart.traceFrame(age),u=x+54*face,w=y-138;
  g.save();
  if(age<heart.drawStart){
   for(let s of [-1,1])glint(g,u+s*(35-age*5),w-18,7,blue)
  }else{
   if(age>heart.closed)z+=Math.min(1,(age-heart.closed)/6)*.58;
   if(v>0){g.globalAlpha=Math.max(0,1-v/18);z+=v*.06;w-=v}
   path(g,u,w,z,step,boost,step===heart.steps);
   if(age>=heart.closed&&!mild)for(let i=0;i<7;i++){
    let q=i*Math.PI*2/7,r=78+(age-heart.closed)*2;
    glint(g,u+Math.sin(q)*r,w+Math.cos(q)*r,5,i%2?blue:white)
   }
  }
  g.restore()
 }
 function receive(g,toX,y,h,mild=false){
  let a=h.age;
  if(a<=14){
   let q=Math.min(1,a/8);q=q*q*(3-2*q);
   let x=h.origin+(toX-h.origin)*q,w=y-138-60*q-18*Math.sin(q*Math.PI);
   g.save();g.globalAlpha=a>8?(15-a)/7:1;
   if(!mild&&a>0){
    // Follow the actual easing curve between release and catch. Short paired
    // trails leave the unbroken, full-size heart easy to follow.
    for(let i=1;i<=9;i++){
     let t=(a-i*.64)/8;if(t<0||t>1)continue;
     const f=t*t*(3-2*t),cx=h.origin+(toX-h.origin)*f;
     const cy=y-138-60*f-18*Math.sin(f*Math.PI);
     const offset=8+16*Math.sin(f*Math.PI*3);
     for(let side of [-1,1]){
      const color=h.boost?'#ffd361':side===1?pink:blue;
      dot(g,cx,cy+side*offset,i<6?5:3,color);
      dot(g,cx,cy+side*offset,i<6?2:1,white)
     }
     if(i%3===0)small(g,cx,cy+offset*1.7,2,light)
    }
   }
   path(g,x,w,3.55+q*1.52+Math.max(0,a-8)*.36,heart.steps,h.boost,true,a<9);
   g.restore()
  }
  if(a>=8&&a<24&&!mild){
   const t=(a-8)/16,r=63+t*90;
   g.save();g.globalAlpha=1-t*t;
   for(let j=0;j<10;j++){
    const angle=j*.2*Math.PI+t*.7,X=toX+Math.cos(angle)*r,Y=y-207+Math.sin(angle)*r*.78;
    if(j%2===0)glint(g,X,Y,7,white);
    else{small(g,X,Y,4,h.boost?'#ffcf40':blue);small(g,X,Y,3,light)}
   }
   g.restore()
  }
  if(a>=8&&a<56){
   const fall=Math.max(0,Math.min(1,(a-24)/10)),cx=toX+fall*h.dir*47;
   for(let i=-1;i<2;i++){
    let v=(a*1.7+i*16)%22,wx=cx+i*56+(mild?0:Math.sin(a*.2+i)*9),wy=y-319+fall*171-v-15*(i===0);
    let s=a>45?2:3;small(g,wx,wy,s+1,berry);small(g,wx,wy,s,i?pink:light);
    if(!mild)glint(g,wx-15,wy-12,4,white)
   }
  }
 }
 return {drawing,receive};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=HeartArt;
