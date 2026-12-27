// Run "node tools/build.mjs <output dir>" from a clean checkout, no network required.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.resolve(process.argv[2]||'dist');
const read=p=>fs.readFileSync(path.resolve(root,p),'utf8');
const assets=['fusion','fighter0','fighter1'];
const lic=['OFL.txt','sources/ark-pixel/OFL.txt','sources/cubic-11/OFL.txt','sources/galmuri/LICENSE.txt'];
const credits=lic.map(p=>p+'\n'+read('licenses/'+p)).join('\n\n');
const encoded=key=>{
 if(key==='meow'||key==='gong')return 'data:audio/wav;base64,'+fs.readFileSync(path.join(root,'assets',key+'.wav')).toString('base64');
 if(key==='menu'||/^track[0-2]$/.test(key))return 'data:audio/mpeg;base64,'+fs.readFileSync(path.join(root,'assets',key+'.mp3')).toString('base64');
 const font=key==='fusion',ext=font?'.woff2':fs.existsSync(path.join(root,'assets',key+'.png'))?'.png':'.webp',type=font?'font/woff2':'image/'+ext.slice(1);
 return 'data:'+type+';base64,'+fs.readFileSync(path.join(root,'assets',key+ext)).toString('base64')
};
function build(src,name,keys){
 const bundle=Object.fromEntries(keys.map(key=>[key,encoded(key)]));
 const packed=read(src).replace('<!--PACK-->',()=>'<details hidden><summary>Fusion Pixel Font · Licenses</summary><pre>'+credits.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre></details><script>window.BUNDLE='+JSON.stringify(bundle)+'</script>')
  .replace(/<script src="(src\/[a-z-]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+read(file).replace(/<\/script/ig,'<\\/script')+'\n</script>');
 if(packed.includes('script src='))throw Error('Unpacked script in '+src);
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,name),packed);
 console.log(name,Buffer.byteLength(packed),'bytes')
}
build('gallery.html','MIRUGUMI-Action.html',[...assets,'fighter2','fighter3','fighter4']);
if(!process.argv.includes('--preview'))build('index.html','SunsetSummitPixel.html',[...assets,'fighter2','fighter3','fighter4','portraits','stagecast','roof','cafe','club','meow','gong','menu','track0','track1','track2']);
