'use strict';
// Each plane uses the same 1280 x 720 art coordinates at the neutral
// camera pose. The deck lives at depth 1, so its transform exactly matches
// feet, shadows, throws and projectiles. Distant planes move more slowly.
const StageArt=(()=>{
 const {W,H,cast}=Duel,M=W/2,PI=Math.PI;
 const {round:R,sin,cos,abs,max,min}=Math;
 const ink='#261437',white='#fffadb',cyan='#68f6ff',pink='#ff71c7',lemon='#ffdb67';
 const rim=[pink,'#ffb6af',cyan],dark=['#301736','#642c56','#190d37'];
 let current;
 function plane(view,depth){
  return {x:view.x*depth,y:view.y*depth,zoom:1+(view.zoom-1)*depth}
 }
 function enter(g,view,d){
  const t=plane(view,d);
  g.save();g.translate(t.x,t.y);g.scale(t.zoom,t.zoom)
 }
 function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 }
 function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(R(x),R(y),R(w),R(h))}
 function gradient(g,y,h,...colors){
  const t=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>t.addColorStop(i/(colors.length-1),c));return t
 }
 function bloom(g,x,y,r,c){
  const t=g.createRadialGradient(x,y,0,x,y,r);
  t.addColorStop(0,c);t.addColorStop(1,c.slice(0,7)+'00');rect(g,x-r,y-r,r*2,r*2,t)
 }
 function polygon(g,points,c){
  g.beginPath();for(const [x,y] of points)g.lineTo(R(x),R(y));g.closePath();
  if(c){g.fillStyle=c;g.fill()}else g.clip()
 }
 function disc(g,x,y,r,c,p=2){
  for(let i=-r;i<r;i+=p){
   const w=R(Math.sqrt(r*r-(i+p*.5)**2)/p)*p;
   if(w>0)rect(g,x-w,y+i,w*2,p+1,c)
  }
 }
 function star(g,x,y,r,c){
  const n=max(2,R(r/4));
  rect(g,x-n,y-r,2*n,2*r,c);rect(g,x-r,y-n,2*r,2*n,c);
  rect(g,x-n*2,y-n*2,4*n,4*n,c);rect(g,x-n,y-n,n*2,n*2,white)
 }
 function heart(g,x,y,p,c){
  for(let [i,w] of [3,4,5,5,4,3,2,1].entries()){
   if(i<2){
    for(let j of [-1,1])rect(g,x+(j<0?-w-1:1)*p,y+(i-4)*p,w*p,p,c)
   }else rect(g,x-w*p,y+(i-4)*p,2*w*p,p,c)
  }
  rect(g,x-3*p,y-3*p,p*2,p,white)
 }
 // Cache authored pixel scenery for the current stage only. Keep space
 // around the 16:9 window for air tracking and 2048-wide phone canvases.
 function bake(x,y,w,h,density,paint){
  const im=document.createElement('canvas');im.width=R(w*density);im.height=R(h*density);
  const g=im.getContext('2d');g.scale(im.width/w,im.height/h);g.translate(-x,-y);
  paint(g);return {im,x,y,w,h}
 }
 function draw(g,p){g.drawImage(p.im,p.x,p.y,p.w,p.h)}
 // UVs of the existing venue textures are authored in the same units.
 function part(g,im,x,y,w,h,u=x,v=y,a=w,b=h){
  g.drawImage(im,x*im.width/W,y*im.height/H,w*im.width/W,h*im.height/H,u,v,a,b)
 }
 function prop(g,im,points){
  g.save();polygon(g,points);g.drawImage(im,0,0,W,H);g.restore()
 }
 function mirror(g,paint,outset=0){
  g.save();g.translate(-outset,0);paint(0);
  g.translate(W+2*outset,0);g.scale(-1,1);paint(1);g.restore()
 }
 function sky(g,cafe){
  const c=cafe?['#3346a4','#3678d7','#4cacf1','#80d9ff','#fcf7ff']:
    ['#19114c','#422165','#863574','#da4980','#ff916a','#ffe790'];
  rect(g,-720,-260,2720,752,gradient(g,-240,700,...c));
  if(!cafe){
   bloom(g,M,264,476,'#ff6356b4');bloom(g,M,268,244,'#ffb044a9');
   disc(g,M,268,117,gradient(g,150,235,'#fff4a6','#ffdf71','#ff9860'));
   const r=random(888);
   for(let i=0;i<242;i++){
    let x=r()*2590-656,y=r()*333-182;
    if(i%14)rect(g,x,y,2,2,i%2?'#ffc3a4':'#ffd1cc97');else star(g,x,y,6+r()*4,'#ffeab9')
   }
  }
 }
 // Stepped silhouettes, sunlit edges and layered cores at different depths.
 function cloud(g,x,y,width,height,colors,seed){
  x=R(x/2)*2;y=R(y/2)*2;
  const r=random(seed),step=4,cols=R(width/step),banks=[];
  for(let j=0;j<10;j++)banks.push([(.11+.088*j)*cols,cols*(.09+.12*r()),(.48+.6*r())*Math.sin((j+1)*PI/11)**.68]);
  let jitter=0;
  for(let j=0;j<cols;j++){
   let h=0;
   for(let [center,size,peak] of banks)h=max(h,peak*Math.sqrt(max(0,1-((j-center)/size)**2)));
   h*=Math.sqrt(min(1,j/(cols*.14),(cols-j-1)/(cols*.14)));
   if(h<=0)continue;
   jitter=.74*jitter+(r()-.5)*.051;
   const v=R((h+jitter)*height/step)*step;
   if(v<=0)continue;
   const left=x+j*step,base=y-R(sin(j*.14)*.48+r()*.46)*step;
   rect(g,left,base-v,step+1,v,colors[0]);
   const inside=R((v*.86+sin(j*.25)*3)/step)*step;
   if(inside>0)rect(g,left,base-inside,step+1,inside,colors[1]);
   const shadow=R((inside*.68+cos(j*.18)*6)/step)*step;
   if(shadow>0)rect(g,left,base-shadow,step+1,shadow,colors[2])
  }
  for(let j=0;j<16;j++)rect(g,x+width*(r()-.1),y+R(r()*5-2)*step,width*(.04+r()*.24),step,colors[j%3])
 }
 function cloudbank(g,cafe){
  const hues=cafe?[['#fffeee','#eafaff','#c1eeff'],['#efffff','#c0e6fc','#a1d9f9']]:
   [['#ffb45e','#f4727d','#bc477d'],['#ff9970','#dd647e','#a44083']];
  const r=random(626);
  for(let j=0;j<13;j++)cloud(g,-762+j*223,-20+r()*170,126+r()*254,10+r()*68,hues[1],j*358);
  if(cafe){
   for(let [i,x] of [-700,-325,45,292,710,890,1350,1660].entries())
    cloud(g,x,290+i%3*14,350+r()*118,48+r()*106,hues[i%2],340+i);
   cloud(g,562,177,243,21,hues[0],111)
  }else{
   for(let [i,x] of [-759,-403,-90,782,945,1340,1580].entries())
    cloud(g,x,188+i%2*36,364+r()*224,78+r()*128,hues[i%2],825+i);
   cloud(g,225,277,345,66,hues[0],604);
   cloud(g,624,291,395,38,hues[0],752);
   cloud(g,352,332,292,14,hues[0],46)
  }
 }
 function water(g,y,cafe){
  const r=random(cafe?505:490),c=cafe?['#67cef6','#136dc7','#1eadd7','#47d7e4','#2270a3']:
   ['#ffac72','#df6375','#973773','#773171','#471c5f'];
  rect(g,-960,y,3200,420,gradient(g,y,310,...c));
  const light=cafe?'#b9fdff':'#ffc566';
  bloom(g,M,y+8,222,light+'a3');
  for(let j=0;j<1420;j++){
   const top=r()**1.8*320;
   const x=r()*3180-954;
   rect(g,x,y+top,4+r()*(36+top*.17),2+r()*3,j%3===1?(cafe?'#1648a842':'#65306656'):light+'70')
  }
  for(let j=0;j<320;j++){
   const top=r()**1.6*206,x=M+(r()+r()-1)*(122+top);
   rect(g,x,y+top,2+r()*48,2+r()*3,j%4?light+'b4':white)
  }
  rect(g,-960,y,3200,3,light)
 }
 function glints(g,t,horizon){
  for(let i=0;i<52;i++){
   const v=sin(.076*t+i*57);
   if(v<.05)continue;
   const x=M+sin(i*8.19)*((i%9)*49+129),y=horizon+7+((i*369)%124);
   if(i%5)rect(g,x,y,5+v*22,2,'#fffdeaba');else star(g,x,y,3+v*5,white)
  }
 }
 // The Bund. The skyline, moving ferry, ironwork and stage wings are at
 // separate depths. Only the landmark silhouettes sample the rooftop art.
 function city(g,im){
  const r=random(883);
  water(g,390,false);
  for(let j=0;j<3;j++){
   for(let x=-960;x<2240;){
    const w=20+4*R(r()*10),h=R((30+103*r())*(.46+min(1,abs(x-M)/421))*(.8+j*.063));
    const y=391-h;
    if(j===2&&x>132&&x<1090||j===1&&abs(x-M)<122){x+=w;continue}
    const wall=['#bb5480','#95457c','#602e69'][j];
    rect(g,x,y,w,h,wall);
    rect(g,x,y,w*.23,h,'#ff9a8738');
    rect(g,x+5,y-5,w-10,7,wall);
    if(r()>.53)rect(g,x+w*.68,y-14,3,14,wall);
    for(let row=y+7;row<385;row+=11)for(let col=x+5;col<x+w-4;col+=9)
     if(r()>.43)rect(g,col,row,5,4,r()<.68?'#ffb174':'#ff9280');
    x+=w+1
   }
  }
  prop(g,im,[[161,336],[184,344],[185,322],[216,322],[217,347],[234,349],[236,315],[262,316],[263,351],
   [271,350],[272,278],[309,277],[310,356],[327,356],[327,334],[358,341],[360,357],[366,351],
   [367,310],[389,305],[389,351],[390,329],[394,312],[404,301],[404,201],[395,193],[394,179],
   [401,170],[411,165],[412,120],[416,51],[419,117],[422,166],[433,173],[438,185],[430,201],
   [430,300],[441,316],[439,332],[446,350],[455,348],[456,313],[480,306],[490,316],[492,356],
   [514,355],[516,335],[534,336],[537,358],[554,351],[555,326],[573,327],[575,354],[607,357],
   [612,365],[642,365],[643,344],[656,345],[658,365],[726,358],[727,339],[745,339],[751,354],
   [763,353],[765,317],[774,315],[774,302],[798,302],[799,316],[807,317],[807,343],[811,341],
   [812,288],[830,288],[833,332],[846,329],[848,291],[882,291],[884,318],[895,315],[896,228],
   [907,211],[913,191],[917,211],[925,222],[925,164],[967,157],[969,306],[990,301],[992,260],
   [995,254],[995,101],[1005,96],[1027,98],[1038,260],[1042,268],[1044,333],[1061,330],[1063,289],
   [1086,291],[1089,319],[1104,303],[1119,304],[1119,401],[746,396],[741,390],[499,390],[496,401],[161,401]]);
  for(let i=0;i<150;i++){
   const x=r()*3170-946;
   if(x>168&&x<1114)continue;
   rect(g,x,389,77,11,'#673057');rect(g,x,389,21,4,'#ffa666');
   rect(g,x+9,392,5,5,white)
  }
  for(let x of [188,277,402,433,872,958,1016,1136]){
   for(let j=0;j<50;j++)rect(g,x+(r()-.5)*42,404+r()*107,6+r()*26,2+r()*3,j%2?'#66246160':'#ffc07177')
  }
  bloom(g,M,392,329,'#ffbd577c');
  rect(g,-960,300,3200,152,gradient(g,300,152,'#ff876900','#ff96682e','#ff966800'))
 }
 function ferry(g,t){
  g.save();g.translate(M+sin(t*.0017)*511,446+sin(t*.035)*2);
  if(cos(t*.0017)<0)g.scale(-1,1);
  for(let i=0;i<15;i++)rect(g,-86+sin(i)*46,1+(7*i)%11,14+i*1.4,2,'#ffecaa9a');
  for(let j=0;j<3;j++){
   const w=81-16*j,y=-13-j*9;
   rect(g,-w/2,y,w,10,'#6b3166');rect(g,-w/2-3,y-2,w+5,3,'#ff9b54');
   for(let k=5;k<w-4;k+=9)rect(g,k-w/2,y+3,6,4,white)
  }
  rect(g,-7,-43,3,12,ink);rect(g,-18,-43,12,6,pink);
  polygon(g,[[-52,-6],[57,-6],[43,3],[-43,3]],'#532257');
  rect(g,-52,-6,109,3,'#ffc269');g.restore()
 }
 function railing(g){
  const edge='#733467',post='#281333';
  for(let y of [441,503]){
   rect(g,-1168,y,3616,9,post);rect(g,-1168,y-2,3616,2,edge)
  }
  for(let i=-26;i<26;i++){
   const x=M+i*70;
   rect(g,x-3,447,6,60,post);
   for(let j of [-19,14])rect(g,x+j,465,5,20,post);
   for(let j of [461,484])rect(g,x-19,j,38,5,post)
  }
  for(let x=-1180;x<=2460;x+=280){
   rect(g,x-10,435,21,225,post);rect(g,x-10,435,4,225,edge);
   disc(g,x,429,12,post,2);rect(g,x-6,421,8,3,'#cb6682')
  }
  rect(g,-1168,511,3616,175,gradient(g,511,120,'#411842','#220e2e'));
  for(let x=-1160;x<2450;x+=30)rect(g,x,521,16,6,'#eb5184')
 }
 // Cream Coast. Open water is visible through the glass, including the
 // extra wings revealed by a long jump on a wide device.
 function coast(g){
  water(g,350,true);
  const r=random(501);
  for(let [x,w,h] of [[-898,1128,107],[694,538,67],[1531,720,110]]){
   for(let j=0;j<w;j+=8){
    let y=350-R((h*(sin(j/w*PI)**.78)*(.93+.12*cos(j/32))+r()*8)/4)*4;
    rect(g,x+j,y,9,350-y,'#71b8b2');
    rect(g,x+j,y+4,9,12,'#58a4a0');
    if(y<332){
     rect(g,x+j,y+13,9,336-y,r()>.57?'#f8d4ae':'#f2e7ca');
     rect(g,x+j,y+21,4,r()*12,'#c4aebe')
    }
    if(r()>.64)rect(g,x+j,350,22,3,white)
   }
  }
  for(let j=0;j<9;j++){
   let x=836+j*30,y=317-(j>3?11:0)-j;
   rect(g,x,y,25,16,white);rect(g,x-2,y-4,29,7,pink);rect(g,x+10,y+6,6,9,'#629ac8')
  }
  g.save();g.translate(785,323);
  polygon(g,[[-11,16],[-7,-35],[9,-35],[15,16]],white);
  polygon(g,[[6,-34],[10,-34],[15,16],[9,16]],'#cebcd9');
  rect(g,-8,-18,19,10,'#f26177');rect(g,-12,-37,26,5,'#8b5187');
  rect(g,-9,-49,20,13,'#f05e76');rect(g,-6,-48,12,10,'#ffe881');
  polygon(g,[[-13,-49],[1,-60],[14,-49]],'#c13e71');rect(g,0,-67,2,11,'#8e4f83');
  bloom(g,0,-44,35,'#fff0bcb0');g.restore()
 }
 function sail(g,t,x,y,z){
  g.save();g.translate(x,y+sin(t*.047+x)*2);g.scale(z,z);
  for(let j=0;j<5;j++)rect(g,-28-j*8,j*4+5,52+5*j,3,j%2?'#d5fbfaad':'#77defd');
  rect(g,-1,-53,3,54,'#7b67ac');
  polygon(g,[[3,-50],[22,-5],[3,-5]],'#fff7e4');
  polygon(g,[[-3,-47],[-26,-5],[-3,-5]],'#fffdf2');
  polygon(g,[[-3,-30],[-16,-24],[-21,-15],[-3,-19]],'#ff99b0');
  polygon(g,[[-31,-3],[26,-3],[18,6],[-22,6]],'#b34c83');
  rect(g,-29,-3,54,5,'#fff3ca');rect(g,2,-53,12,6,pink);g.restore()
 }
 function counter(g,im){
  for(let x=-1184;x<2480;x+=396){
   part(g,im,441,423,396,101,x,432);
   rect(g,x,417,397,13,'#ffecdb');rect(g,x,428,397,6,'#d17573');
   rect(g,x,529,397,181,'#854364');
   rect(g,x,533,399,4,'#ffae76');rect(g,x,542,397,8,'#713857');
   for(let j=0;j<11;j++)rect(g,x+36*j,557,32,38,'#9d5164')
  }
  rect(g,-1184,403,3648,4,'#ffe0bb');rect(g,-1184,407,3648,11,'#fff0de')
 }
 function palm(g,x,y,k){
  g.save();g.translate(x,y);g.scale(k,abs(k));
  for(let j=0;j<19;j++){
   const u=R(34*(1-(j/18)**1.6)),v=-11*j;
   rect(g,u-12,v,23,13,'#985e63');rect(g,u-8,v,10,10,'#e59a72');
   rect(g,u-8,v+3,15,5,'#fac18a')
  }
  g.translate(0,-193);
  for(let [dir,span,bend] of [[-1,104,19],[1,132,40],[-1,95,-42],[1,74,-65],[-1,52,68],[1,67,59]]){
   const tone=bend<0?'#3caa81':'#238779';
   const step=span/22;
   for(let j=0;j<23;j++){
    let u=j*step*dir,v=j/22;
    const h=4+R(31*sin(v*PI)**.6)*(j%3===1?.68:1);
    let b=bend*v-Math.sin(v*PI)*43;
    rect(g,u-4,b,8,h,tone);rect(g,u-4,b,8,6,bend<0?'#9dd972':'#65c88c')
   }
  }
  for(let i=0;i<3;i++){
   disc(g,-15+i*13,8+6*(i%2),9,'#a15d50');rect(g,-18+i*13,3+6*(i%2),7,4,'#e28a51')
  }
  g.restore()
 }
 function arch(g,im){
  mirror(g,()=>{palm(g,-377,407,1.12);palm(g,-496,407,-.74)});
  // Extending the open bay instead of scaling the glass with the players
  // leaves the sea and lighthouse legible between the two silhouettes.
  rect(g,-136,-192,1552,229,'#c8536f');
  for(let j=0;j<35;j++){
   let x=-130+44*j;
   rect(g,x,-182,46,214,j%2?'#74cfbd':'#a9efd5');
   rect(g,x,-182,4,214,'#76c4aa');
   rect(g,x,26,44,10,j%2?'#42949e':'#72bb9f');
   if(j%2===0)star(g,x+22,-80,9,'#fff2cf')
  }
  rect(g,-136,-190,1552,8,white);
  rect(g,-138,-161,1556,30,'#ce8077');
  rect(g,-138,-158,1556,6,white);rect(g,-138,-152,1556,15,'#ff9aa0');
  for(let j=0;j<24;j++){
   const x=-122+67*j;rect(g,x,-147,18,6,white);
   if(j%2)heart(g,x+9,-100,3,'#ff8e92')
  }
  for(let x of [-130,1410]){
   rect(g,x-19,16,38,537,'#c5697d');rect(g,x-14,16,26,532,'#ffe6bd')
  }
  for(let x=-121;x<1416;x+=55){
   disc(g,x,43,29,'#d3787c',2);disc(g,x,41,27,'#fff3dc',2);
   heart(g,x,53,2,'#ff7582')
  }
  mirror(g,()=>{
   g.save();g.translate(-99,37);
   prop(g,im,[[0,0],[152,0],[148,50],[211,54],[213,85],[194,123],[154,145],[120,145],[49,112],[0,120]]);
   part(g,im,238,60,35,305,238,13,35,400);
   rect(g,288,16,12,64,'#c67242');rect(g,292,18,5,63,lemon);
   part(g,im,327,60,38,235,327,18,38,399);
   prop(g,im,[[287,61],[302,62],[301,131],[318,153],[312,186],[275,187],[272,142],[288,132]]);
   prop(g,im,[[320,64],[336,64],[339,99],[356,115],[347,143],[319,143],[308,120],[323,105]]);
   g.restore()
  });
  // Slender curved mullions and highlights on the inside of the arch.
  for(let d of [0,4,9]){
   g.strokeStyle=['#b77975','#fff0df','#ffc9ac'][[0,4,9].indexOf(d)];g.lineWidth=d===0?12:6;
   g.beginPath();g.ellipse(M,222,388-d,192-d,0,PI,PI*2);g.stroke()
  }
  for(let x of [258,1012]){
   rect(g,x-5,220,21,182,'#af696b');rect(g,x-3,220,15,182,'#fbd1ad');rect(g,x,220,6,182,white)
  }
  rect(g,260,197,762,12,'#e0a88c');rect(g,260,198,762,7,'#ffeedd');
  for(let x of [284,957]){
   rect(g,x,54,3,76,'#ad7051');rect(g,x,54,1,75,lemon);star(g,x,142,17,'#eb9b45');star(g,x,142,13,lemon)
  }
  polygon(g,[[382,113],[410,102],[621,377],[598,377]],'#fff8f426');
  polygon(g,[[430,96],[441,92],[661,377],[649,377]],'#fff8f41f')
 }
 function sweets(g,im){
  mirror(g,()=>{
   // Self-contained shelving at either end of the pastry counter.
   rect(g,-94,130,49,403,'#9b4560');rect(g,-89,133,43,387,'#efaca3');
   rect(g,-80,140,27,377,'#88405b');rect(g,-92,147,7,371,'#ffedbd');
   for(let j=0;j<6;j++)rect(g,-83,159+54*j,31,13,'#ba6477')
  });
  g.save();g.translate(-76,4);
  prop(g,im,[[0,130],[40,134],[59,159],[64,227],[74,213],[100,207],[116,191],[166,197],[180,174],
   [214,177],[243,201],[266,203],[286,221],[301,240],[304,281],[282,335],[280,349],
   [293,359],[290,412],[389,412],[390,444],[350,477],[315,453],[300,478],[238,481],[237,527],[0,527]]);
  prop(g,im,[[275,406],[276,352],[302,333],[314,317],[332,317],[342,320],[359,318],[365,297],
   [379,298],[380,318],[402,323],[414,346],[424,350],[433,372],[417,381],[426,391],
   [459,391],[474,418],[470,423],[270,423]]);
  g.restore();g.save();g.translate(76,4);
  prop(g,im,[[860,421],[861,353],[879,339],[891,318],[903,322],[918,337],[931,344],[932,310],
   [948,309],[955,292],[972,297],[975,308],[988,317],[996,364],[1009,307],[1013,286],
   [1041,272],[1061,252],[1074,231],[1098,227],[1116,204],[1134,193],[1149,193],[1148,201],
   [1126,207],[1109,228],[1121,242],[1141,258],[1158,279],[1181,302],[1194,357],[1194,305],[1193,303],[1194,167],[1215,149],[1230,134],[1280,130],[1280,527],[1040,527],[1042,450],[995,426]]);
  g.restore()
 }
 // Midnight encore. The rear LED wall, working lights, rotating ball
 // highlights and speaker stacks use four different planes.
 function club(g){
  rect(g,-1040,-364,3360,1160,gradient(g,-360,1110,'#240b46','#100931','#160d42','#261262','#100626'));
  for(let x=-960;x<2300;x+=395){
   bloom(g,x,270,319,'#7438ce54');
   for(let k=0;k<3;k++){
    const w=7-k*2;
    rect(g,x+k*12,-325,w,851,k===0?'#d655d383':'#685ec995')
   }
  }
  rect(g,121,82,1038,471,'#341653');
  rect(g,129,90,1022,455,gradient(g,103,443,'#180931','#110c3d','#2b1157'));
  bloom(g,640,243,284,'#c22caa44');
  const led=bake(0,0,8,8,1,p=>rect(p,1,1,5,5,'#985aff18'));
  rect(g,-1036,-342,3352,914,g.createPattern(led.im,'repeat'));
  for(let x=-734;x<2200;x+=458){
   if(x>-90&&x<1370)continue;
   bloom(g,x,291,177,'#cd229655');
   for(let j=0;j<3;j++){
    g.strokeStyle=[cyan,'#7943c2',pink][j];g.lineWidth=6;
    const r=116-j*14;
    g.beginPath();g.moveTo(x,291-r);g.lineTo(x+r,291);g.lineTo(x,291+r);g.lineTo(x-r,291);g.closePath();g.stroke()
   }
   heart(g,x,292,10,pink)
  }
  rect(g,-1040,529,3360,253,'#251040');
  rect(g,-1040,531,3360,5,'#914aca');
  for(let i=0;i<35;i++){
   let x=-1040+100*i;
   rect(g,x,546,63,15,ink);rect(g,x+4,551,53,4,i%2?cyan:pink)
  }
 }
 function emblem(g){
  // The hanging neon emblem sits just behind the fixtures, clear of the
  // disco ball even when the rear wall and moving truss cross in projection.
  bloom(g,M,243,157,'#ff32be43');
  g.save();g.translate(M,235);
  mirrorSign(-1);mirrorSign(1);
  function mirrorSign(dir){
   g.save();g.scale(dir,1);
   for(let [i,x] of [8,9,10,10,10,10,10,9,8,7,6,5,4,3,2,1,0].entries()){
    const y=-35+i*5;
    const notch=max(0,4-i)*5;
    rect(g,notch,y,5*x+2-notch,5,i<7?'#d61b8d':'#e72299');
    neon(5*x,y)
   }
   for(let [x,y] of [[0,-15],[1,-20],[1,-25],[2,-30],[3,-35],[4,-40],[5,-40],[6,-40],[7,-40]])
    neon(5*x,y);
   // A scalloped pair of lit wings. Keep the feather tips on the LED grid.
   for(let [x1,y1,x2,y2] of [[55,-18,78,-33],[78,-33,121,-33],[121,-33,156,-42],
    [156,-42,146,-20],[146,-20,108,-9],[137,-17,124,-1],[124,-1,96,3],
    [114,3,97,14],[97,14,82,14],[86,14,69,23],[69,23,42,15]]){
    const n=R(max(abs(x1-x2),abs(y1-y2))/5);
    for(let j=0;j<=n;j++){
     const x=x1+(x2-x1)*j/n,y=y1+(y2-y1)*j/n;
     neon(R(x/5)*5,R(y/5)*5)
    }
   }
   if(dir<0){
    rect(g,20,-26,11,5,white);rect(g,15,-21,5,10,white)
   }
   g.restore()
  }
  function neon(x,y){
   rect(g,x-7,y-6,14,13,'#ff25c460');rect(g,x-4,y-4,9,9,'#ff5ac2');rect(g,x-2,y-2,5,5,'#fff5f1')
  }
  star(g,0,-68,14,pink);star(g,-160,12,12,pink);star(g,161,12,12,pink);
  g.restore()
 }
 function equalizer(g,bars,t){
  for(let i=-62;i<62;i++){
   const x=M+i*24;
   const pulse=1.8+1.6*sin(t*.057+abs(i)*.51)+1.4*cos(t*.109+i*.42);
   const n=R(3+1.1*cos(i*1.8)+abs(sin(i*.145))*4+min(abs(i)*.10,3.6)+pulse);
   const h=min(16,max(1,n))*10;
   g.drawImage(bars.im,0,160-h,20,h,x+2,523-h,20,h)
  }
 }
 function strip(g){
  const tone=gradient(g,0,160,'#fff2e6','#ff4fc6','#ff5ac1','#a261f3','#47ddff');
  for(let j=0;j<16;j++){
   rect(g,1,j*10,18,7,tone);rect(g,2,j*10,16,2,'#fffafe55')
  }
 }
 function beam(g,x,y,u,v,w,col){
  const light=gradient(g,y,v-y,col+'67',col+'23',col+'00');
  polygon(g,[[x-12,y],[x+12,y],[u+w,v],[u-w,v]],light)
 }
 function lamps(g,t){
  mirror(g,()=>{
   for(let i=0;i<4;i++){
    const x=181+i*102,u=x+(i%2?-58:169)+sin(t*.018+i*3.2)*206;
    beam(g,x,116,u,551,72+i*12,i%2?'#2dbfff':'#ff3ba9')
   }
  })
 }
 function rig(g,im){
  part(g,im,0,0,1280,92);
  mirror(g,()=>{
   for(let x of [181,282,383,486]){
    disc(g,x,111,25,'#170a37',2);
    part(g,im,x-17,89,34,39)
   }
  });
  prop(g,im,[[584,84],[695,84],[692,100],[679,116],[657,130],[624,130],[605,119],[589,103]]);
 }
 function speakers(g,im,wing){
  mirror(g,()=>{
   prop(g,im,[[0,91],[130,91],[130,189],[164,194],[164,262],[183,265],[183,383],[191,387],
    [191,539],[0,539]]);
   rect(g,-35,-1,35,547,'#210f43');
   rect(g,-31,7,6,520,'#ff4dbe');rect(g,-17,7,4,520,'#7c70fc')
  },wing)
 }
 function truss(g,im,roof,wing){
  const base=roof?'#381135':'#180c32',lit=roof?'#bc487f':'#82379c',hi=roof?'#ffa77f':'#e575d0';
  function beam(x,y,length){
   rect(g,x,y,length,9,base);rect(g,x,y+3,length,3,lit);
   rect(g,x,y+37,length,10,base);rect(g,x,y+40,length,3,hi);
   for(let i=0;i<length-26;i+=30){
    const rise=i%60!==0;
    for(let j=0;j<6;j++){
     let u=x+i+j*5,v=y+6+(rise?5-j:j)*5;
     rect(g,u,v,9,9,base);rect(g,u+1,v+2,5,5,lit)
    }
   }
  }
  const left=(roof?-65:-34)-wing;
  mirror(g,()=>{
   rect(g,left,-164,79,179,base);rect(g,left+5,-168,5,183,lit);
   rect(g,left+73,-171,4,186,lit);
   for(let j=0;j<3;j++){
    let y=-151+j*51;
    rect(g,left+11,y+41,59,9,lit);
    for(let i=0;i<10;i++)rect(g,left+14+(j%2?i:9-i)*5,y+4*i,10,9,lit);
    rect(g,left+6,y,5,5,hi);rect(g,left+71,y,5,5,hi)
   }
  });
  beam(left,-191,W-2*left);
  if(!roof){
   rect(g,-wing,-41,W+2*wing,133,'#100a28');beam(-wing,-41,W+2*wing);
   if(wing)mirror(g,()=>{
    part(g,im,0,0,130,92,-wing,0);
    if(wing>130)part(g,im,208,0,wing-130,92,130-wing,0)
   });
   rig(g,im)
  }
  mirror(g,()=>{
   for(let i=0;i<4;i++){
    const x=97+i*150;
    rect(g,x-4,-146,9,roof?37:110,base);rect(g,x,-146,3,roof?37:110,lit);
    rect(g,x-25,-131,50,33,base);rect(g,x-18,-127,36,5,lit);
    disc(g,x,-98,24,base);disc(g,x,-98,20,i%2?pink:cyan);
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)rect(g,x-3+j*9,-101+k*9,6,6,white);
    bloom(g,x,-98,42,i%2?'#ff9ec577':'#7beaff66')
   }
  });
  for(let i=0;i<51;i++){
   const x=28+i*24,y=-145+R(36*abs(sin(PI*i/25)));
   rect(g,x-12,y,25,3,base);
   if(i%2===0)disc(g,x,y+7,6,hi,2)
  }
 }
 function velvet(g,im,wing){
  mirror(g,()=>{
   g.save();g.translate(-38,0);
   prop(g,im,[[0,0],[134,0],[229,49],[228,80],[241,95],[232,122],[214,130],[201,120],
    [189,93],[173,95],[148,188],[145,332],[159,335],[159,508],[0,508]]);
   rect(g,-28,-95,28,607,'#491032');rect(g,-26,-95,5,600,'#ffbe63');
   rect(g,-29,507,189,124,'#31122f');
   for(let x=-23;x<=145;x+=24)rect(g,x,513,12,6,pink);
   g.restore()
  },wing)
 }
 function deck(g,im,n,extension){
  const y=[509,524,539][n],col=rim[n],panel=dark[n];
  const left=-95-extension,width=W-2*left,tiles=Math.ceil(extension/104);
  rect(g,left,550,width,323,panel);
  // Front fascia is revealed under the floor on a pullback.
  for(let i=-tiles;i<14+tiles;i++){
   let x=-84+i*104;
   rect(g,x,691,100,126,'#150f2c');
   for(let j=0;j<3;j++)rect(g,x+5,699+j*14,90,5,'#783365');
   for(let j=0;j<4;j++)rect(g,x+6+j*24,706,14,5,j%2?col:'#fff0cd');
   heart(g,x+50,765,4,col)
  }
  g.save();
  polygon(g,[[left+73,y],[W-left-73,y],[W-left-2,690],[left+2,690]]);
  part(g,im,0,y,W,H-y,left+2,y,width-4,690-y);
  rect(g,left,643,width,48,gradient(g,643,48,'#16062900','#271131aa'));
  g.restore();
  rect(g,left,686,width,6,col);rect(g,left,686,width,2,white);
  mirror(g,()=>{
   g.save();g.translate(-extension,0);
   polygon(g,[[-22,y],[-11,y],[-78,686],[-95,686]],panel);
   polygon(g,[[-17,y+5],[-14,y+5],[-82,685],[-89,685]],col);
   // Visible edge marks separate the play surface from the side risers.
   for(let j=0;j<3;j++){
    let x=25-j*8,top=550+j*42;
    polygon(g,[[x,top],[x+12,top],[x+20,top+9],[x+6,top+19],[x-7,top+19],[x+7,top+9]],'#fff5cfcb')
   }
   rect(g,-91,692,29,147,panel);
   rect(g,-81,697,4,133,col);g.restore()
  })
 }
 function sideDeck(g,n){
  for(let j=0;j<5;j++){
   let y=546+j*41;
   rect(g,-1610,y,4500,41,j%2?'#331941':'#211132');
   rect(g,-1610,y,4500,3,j%2?'#895384':rim[n]);
   for(let x=-1608;x<2876;x+=40){
    rect(g,x,y+11,29,20,'#130e2b');rect(g,x+4,y+15,21,6,(x+j)%3?rim[n]+'8e':'#ffeba3a1')
   }
  }
 }
 function crowd(g){
  const r=random(873);
  rect(g,0,751,1024,144,'#100825');
  for(let row=0;row<2;row++)for(let x=0;x<=1056;x+=32){
   let h=row?R(715+r()*16):R(679+r()*12);
   const c=row?'#100825':'#291437';
   disc(g,x,h,18,'#874069',2);disc(g,x,h+3,18,c,2);
   rect(g,x-15,h+7,30,26,c);rect(g,x-23,h+24,46,27,c)
  }
 }
 function fans(g,view,p,t,extra){
  const v=plane(view,1.13);
  if(v.y+641*v.zoom>=H)return;
  enter(g,view,1.13);
  const left=(-extra-v.x)/v.zoom,end=(W+extra-v.x)/v.zoom;
  for(let x=1024*Math.floor(left/1024);x<end;x+=1024)g.drawImage(p.im,x,p.y,1025,p.h);
  for(let j=Math.floor(left/45);j<end/45+1;j++){
   const x=j*45,y=681+R(8*cos(j*4.4)),a=sin(t*.067+j*.76);
   const color=cast[(j%5+5)%5].color;
   g.save();g.translate(x,y+19);g.rotate(.36*a);
   rect(g,-6,-40,12,46,'#1c0e31');rect(g,-4,-38,8,30,color);
   rect(g,-1,-36,3,24,white);g.restore()
  }
  g.restore()
 }
 function glitter(g,n,t){
  for(let i=0;i<130;i++){
   const x=(i*1747)%3240-984,y=((i*437+t*(i%4+1)*.088)%818)-247;
   const v=sin(i*41+t*.048);
   if(v>.65)star(g,x,y,3+(i%6)*v,n===1?'#fffad5':'#ffc291')
  }
 }
 function release(){
  if(!current)return;
  // Explicitly free the previous backing stores on memory-limited WebKit
  // before allocating the next venue during solo rematches and tours.
  for(const layer of Object.values(current))if(layer?.im){
   layer.im.width=1;layer.im.height=1
  }
  current=null
 }
 function prepare(n,im,extension){
  const cafe=n===1,p={n,im,extension};
  if(n===2){
   p.back=bake(-1040,-364,3360,1160,.5,club);
   p.sign=bake(429,139,422,187,1,emblem);
   p.strip=bake(0,0,20,160,1,strip)
  }else{
   p.sky=bake(-720,-240,2720,740,.5,g=>sky(g,cafe));
   p.cloud=bake(-736,-240,2752,624,.5,g=>cloudbank(g,cafe));
   p.back=cafe?bake(-960,216,3200,558,.5,coast):bake(-960,26,3200,746,.625,g=>city(g,im));
   p.mid=bake(-1168,383,3616,330,.625,g=>cafe?counter(g,im):railing(g))
  }
  const wing=p.wing=cafe?0:R(extension*.75);
  p.top=cafe?bake(-626,-221,2532,802,.625,g=>arch(g,im)):
   bake(-112-wing,-264,1504+2*wing,426,.75,g=>truss(g,im,n===0,wing));
  p.wings=bake(-104-wing,-97,1488+2*wing,753,.875,g=>[velvet,sweets,speakers][n](g,im,wing));
  p.riser=bake(-1610,544,4500,210,.5,g=>sideDeck(g,n));
  p.floor=bake(-96-extension,502,1472+2*extension,360,1,g=>deck(g,im,n,extension));
  p.fans=bake(0,650,1024,240,.75,crowd);
  return p
 }
 function paint(g,im,n,v,t,extra,light=false,fixed=false,extension=Duel.EXTRA){
  if(!current||current.n!==n||current.im!==im||current.extension!==extension){
   release();current=prepare(n,im,extension)
  }
  const p=current,width=W+2*extra;
  if(!light&&!fixed){compose(g,p,v,t,extra,false);return}
  // Slow compositors can blend the scenery on a two-unit pixel grid.
  // The lens, character sprites, FX, inputs and HUD retain full precision.
  // Reduced motion uses just one still at full resolution.
  const scale=fixed?1:.5;
  if(p.buffer?.w!==width||p.buffer.fixed!==fixed){
   const canvas=p.buffer?.im||document.createElement('canvas');
   canvas.width=width*scale;canvas.height=H*scale;
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.setTransform(scale,0,0,scale,extra*scale,0);ctx.imageSmoothingEnabled=false;
   p.buffer={im:canvas,w:width,ctx,fixed};
   if(fixed)compose(ctx,p,v,0,extra,false)
  }
  if(!fixed)compose(p.buffer.ctx,p,v,t,extra,true);
  g.drawImage(p.buffer.im,-extra,0,width,H)
 }
 function compose(g,p,v,t,extra,light){
  const n=p.n,width=W+2*extra;
  g.save();g.imageSmoothingEnabled=!light;
  if(n===2){
   enter(g,v,.4);
   draw(g,p.back);equalizer(g,p.strip,t);g.restore();
   enter(g,v,.76);draw(g,p.sign);
   for(let i=0;i<6;i++){
    const a=t*.03+i*PI/3;
    star(g,640+sin(a)*176,227+cos(a)*52,5+2*sin(a),i%2?cyan:pink)
   }
   g.restore()
  }else{
   enter(g,v,.07);draw(g,p.sky);g.restore();
   enter(g,v,.19);g.translate(23*sin(t*.0025),0);draw(g,p.cloud);g.restore();
   enter(g,v,.36);draw(g,p.back);glints(g,t,n?354:404);g.restore();
   enter(g,v,.465);
   if(n){
    sail(g,t,434+sin(t*.003)*209,369,.61);
    sail(g,t,680+sin(t*.0024+1.8)*281,393,1)
   }else ferry(g,t);
   g.restore()
  }
  // Bilinear reconstruction softens only the low-resolution distance
  // planes. Return to the native pixel grid from the rail forwards.
  g.restore();
  if(!light)rect(g,-extra,0,width,H,['#64104209','#8463ae10','#280c5511'][n]);
  enter(g,v,n===1?.62:.82);
  if(n!==2)draw(g,p.mid);
  draw(g,p.top);
  if(n===2){
   lamps(g,t);star(g,617+sin(t*.045)*27,58+cos(t*.045)*31,9,white);
   star(g,667+cos(t*.061)*17,91+sin(t*.061)*19,7,cyan)
  }
  g.restore();
  enter(g,v,.82);draw(g,p.riser);draw(g,p.wings);
  if(n===0)mirror(g,()=>{
   for(let i=0;i<2;i++){
    const x=120+i*61-p.wing,y=77+i*31;
    beam(g,x,y,x+250+p.wing+cos(t*.021+i*2)*232,539,110,'#ffba86');
    star(g,x,y,6+3*sin(t*.06+i*24),white)
   }
  });
  g.restore();
  enter(g,v,1);draw(g,p.floor);g.restore();
  enter(g,v,.68);glitter(g,n,t);g.restore();
  rect(g,-extra,0,width,H,gradient(g,0,H,'#160d36ae','#18083021','#240a3d08','#12072a03','#140a2a79'));
  fans(g,v,p.fans,t,extra)
 }
 return {paint,plane,release}
})();
