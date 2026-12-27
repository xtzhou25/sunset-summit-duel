// Loopback dev server. Only the game's two HTML pages, client code and render assets are visible.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const routes=new Set(['/index.html','/gallery.html',...['atlas','costumes','rig','wardrobe','heart','heart-art','fight','opener','effects','camera','stages','draw','playback','music','audio','lan','netframes','lobby','display','game','showcase','player'].map(k=>'/src/'+k+'.js'),...['fighter0','fighter1','fighter2','fighter3','fighter4','portraits','stagecast','cafe','roof','club'].map(k=>'/assets/'+k+(k.startsWith('fighter')?'.png':'.webp')),'/assets/fusion.woff2','/assets/meow.wav','/assets/gong.wav','/assets/menu.mp3',...['0','1','2'].map(i=>'/assets/track'+i+'.mp3')]);
const type={'.wav':'audio/wav','.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 let file=req.url.split('?')[0];if(file==='/')file='/index.html';
 if(!['GET','HEAD'].includes(req.method)||!routes.has(file)){res.writeHead(404).end();return}
 fs.readFile(path.join(root,file),(err,data)=>{
  if(err){res.writeHead(404).end();return}
  res.writeHead(200,{'content-type':type[path.extname(file)],'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; media-src 'self' data:; connect-src 'self' ws://127.0.0.1:8899 ws://localhost:8899 wss://mirugumi.space/duel-signal; object-src 'none'; frame-ancestors 'none'"});
  res.end(req.method==='HEAD'?null:data);
 })
});
server.listen(Number(process.argv[2]||8784),'127.0.0.1',()=>console.log('Preview on http://127.0.0.1:'+server.address().port+'/'));
