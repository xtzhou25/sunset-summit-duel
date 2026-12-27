// SUNSET SUMMIT • Original articulated pixel sprites. Indexed colors, native PNG output.
// One pixel here is three display pixels at 1280 × 720. Positive x faces the rival.
import rig from '../src/rig.js';
import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {w:W,h:H,x:X,y:Y,cols,clips,flow}=rig.atlas;
const {actions,rows}=rig;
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
function put(out,w,buf,x,y,scale=1){
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const c=buf[i+j*W];if(!c)continue;
  for(let yy=0;yy<scale;yy++)for(let xx=0;xx<scale;xx++){
   const px=x+i*scale+xx,py=y+j*scale+yy;if(px>=0&&px<w&&py>=0&&py<out.length/w)out[px+py*w]=c
  }
 }
}

// Default invocation writes the five shipping PNGs. --skins <dir> exports
// the optional full sheets to a separate directory for offline inspection.
const extra=process.argv[2]==='--skins';
const dest=extra?process.argv[3]:path.join(project,'assets');
if(!dest)throw Error('Pass an output directory after --skins');
fs.mkdirSync(dest,{recursive:true});
for(const skin of extra?[1,2,3]:[0]){
 const gallery=extra||process.argv[2]?Array(1600*1300).fill('534574'):null;
 for(let k=0;k<5;k++){
  const m=Array(W*cols*H*rows);
  actions.forEach((action,i)=>{
   const n=rig.clipped,b=rig.frame(k,i,skin);
   if(rig.clipped!==n)console.warn('Clipped',k,skin,i,action,rig.clipped-n);
   put(m,W*cols,b,i%cols*W,Math.floor(i/cols)*H)
  });
  const stem='fighter'+k+(extra?'-'+skin:'');
  fs.writeFileSync(path.join(dest,stem+'.png'),png(W*cols,H*rows,m));
  if(gallery)[clips.intro[0],clips.idle[0],clips.heavy[3],clips.cast[3],clips.spin[3],clips.win[1]].forEach((i,n)=>put(gallery,1600,rig.frame(k,i,skin),n*268-19,k*260-4,2))
 }
 if(gallery)fs.writeFileSync(extra?path.join(dest,'all-'+skin+'.png'):process.argv[2],png(1600,1300,gallery));
}
if(!extra)fs.writeFileSync(path.join(project,'src','atlas.js'),'const ATLAS='+JSON.stringify(rig.atlas)+';\n');
console.log('Drew '+actions.length+' frames × '+(extra?15:5)+' sheets. Out-of-bounds pixels: '+rig.clipped);
if(rig.clipped)process.exitCode=1;
