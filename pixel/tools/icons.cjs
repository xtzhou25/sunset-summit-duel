'use strict';
// Optional: node tools/icons.cjs, with @napi-rs/canvas. The game ships prebuilt PNGs.
const {createCanvas}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
const art=createCanvas(48,48),c=art.getContext('2d');
const box=(x,y,w,h,col)=>{c.fillStyle='#'+col;c.fillRect(x,y,w,h)};
const ink='211239',shine='fffbdc';
for(const [y,col] of [[0,'26154a'],[6,'46215f'],[10,'693376'],[14,'a44177'],[18,'d35a7b'],[21,'f67b6f'],[24,'ffa665'],[27,'ffdb74']])box(0,y,48,48-y,col);
for(const [x,y,w] of [[1,15,8],[36,18,12],[0,23,4],[5,24,8],[37,22,6]])box(x,y,w,1,'ffae91');
for(let i=0;i<16;i++){
 const h=[20,16,13,18,16,10,14,12][i%8];
 box(3*i,48-h,3,h,'683365');
 if(i%3===0)box(3*i+1,47-h,1,1,'ffcc75')
}
for(let i=0;i<12;i++){
 const h=[14,9,11,7,12,6,5,8,11,15,12,16][i];
 box(i*4,48-h,5,h,ink);
 for(let k=0;k<3;k++)if(h>7+k*3)box(i*4+1,50-h+k*3,1+(i%2),1,k%2?'ec708e':'f5b261')
}
box(0,41,48,7,ink);box(0,41,48,1,'89416b');
const rows=['0011111001111100','0111111111111110','1111111111111111','1111111111111111','1111111111111111','1111111111111111','0111111111111110','0011111111111100','0001111111111000','0000111111110000','0000011111100000','0000001111000000','0000000110000000'];
const heart=(edge,down,col)=>{
 rows.forEach((r,y)=>[...r].forEach((v,x)=>{
  if(v==='1')box(8+x*2-edge,10+y*2-edge+down,2+2*edge,2+2*edge,typeof col==='function'?col(x,y):col)
 }))
};
heart(3,2,ink);heart(3,0,ink);heart(1,1,'e34175');heart(1,0,shine);
heart(0,0,(x,y)=>y>=10?'b0327c':y>=7?'d53072':x<2||y<2?'ff9aaa':'fa507f');
const spark=(x,y,m,col)=>{box(x-m,y,m*2+1,1,col);box(x,y-m,1,m*2+1,col);box(x,y,1,1,shine)};
spark(16,17,4,shine);box(15,16,3,3,shine);spark(21,14,1,shine);spark(33,9,3,'ffe579');
spark(37,34,2,'ffe579');spark(10,32,1,'ffbccd');spark(7,9,2,'e3a9fa');
['c393ff','ffda51','75dcff','ff92bb','ffa14e'].forEach((color,i)=>box(12+i*5,41,4,2,color));
for(const size of [180,192,512]){
 const out=createCanvas(size,size),g=out.getContext('2d');g.imageSmoothingEnabled=false;
 g.drawImage(art,0,0,size,size);
 fs.writeFileSync(path.join(__dirname,'../assets','icon'+size+'.png'),out.toBuffer('image/png'))
}
