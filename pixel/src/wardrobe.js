'use strict';
// The original five PNGs stay on the fast path. Alternate poses are painted at
// 1:1 and reused across previews, motion trails, combat and the results screen.
const Wardrobe=(()=>{
 const names=['默认','01','02','03'];
 const valid=n=>Number.isInteger(n)&&n>=0&&n<names.length?n:0;
 const {w,h,cols}=ATLAS,side=4,perPage=side*side,limit=perPage*8;
 const slots=new Map(),pages=[],colors=new Map();
 const pixels=Array(w*h).fill(null);
 let rgba;
 function render(id,skin,index){
  const key=(id*names.length+skin)*SpriteRig.actions.length+index;
  let cell=slots.get(key);
  if(cell){
   slots.delete(key);slots.set(key,cell);return cell
  }
  if(slots.size>=limit){
   const oldest=slots.keys().next().value;
   cell=slots.get(oldest);slots.delete(oldest)
  }else{
   const i=slots.size%perPage;
   if(i===0){
    const canvas=document.createElement('canvas');
    canvas.width=w*side;canvas.height=h*side;
    const ctx=canvas.getContext('2d');
    pages.push(ctx);rgba=rgba||ctx.createImageData(w,h)
   }
   cell={ctx:pages[pages.length-1],x:i%side*w,y:Math.floor(i/side)*h}
  }
  SpriteRig.frame(id,index,skin,pixels);
  const bytes=rgba.data;
  bytes.fill(0);
  for(let i=0;i<pixels.length;i++){
   const hex=pixels[i];if(!hex)continue;
   let c=colors.get(hex);
   if(c===undefined){c=parseInt(hex,16);colors.set(hex,c)}
   const j=i*4;
   bytes[j]=c>>16;bytes[j+1]=(c>>8)&255;bytes[j+2]=c&255;bytes[j+3]=255
  }
  cell.ctx.putImageData(rgba,cell.x,cell.y);
  slots.set(key,cell);return cell
 }
 function draw(g,base,id,skin,index,x,y,width,height){
  if(!valid(skin)){
   g.drawImage(base,index%cols*w,Math.floor(index/cols)*h,w,h,x,y,width,height);return
  }
  const cell=render(id,skin,index);
  g.drawImage(cell.ctx.canvas,cell.x,cell.y,w,h,x,y,width,height)
 }
 return {names,valid,draw}
})();
