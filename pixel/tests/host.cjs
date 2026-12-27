'use strict';
// A small deterministic host for the game's own modules. No browser or network access.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const src=file=>fs.readFileSync(path.resolve(root,file),'utf8');
module.exports=async function host({paint=false,html=null,mobile=false,audio=null,storage=null,welcome=false}={}){
 let state=null,handlers=null,loadDone,loadFail,render=null,next,time=5000,errors=[];
 const loaded=new Promise((ok,bad)=>{loadDone=ok;loadFail=bad});
 const canv=paint?require('@napi-rs/canvas'):null;
 const base=()=>({style:{},dataset:{},events:{},classList:{add(){},remove(){},toggle(){}},addEventListener(type,fn){const prev=this.events[type];this.events[type]=prev?(...a)=>{prev(...a);fn(...a)}:fn},setAttribute(k,v){this[k]=v},setPointerCapture(){},getBoundingClientRect:()=>({width:1280,height:720,left:0,top:0})});
 const nodes={arena:base(),portrait:base(),boot:base(),note:base(),shell:base(),loading:base(),body:base()};
 nodes.welcome={...base(),hidden:true};nodes.welcomeMusic=base();nodes.welcomeOk=base();
 for(const node of [nodes.arena,nodes.welcomeOk])node.focus=()=>{document.activeElement=node};
 const window=Object.assign(base(),{innerWidth:mobile?910:1280,innerHeight:mobile?512:720});
 if(audio)Object.assign(window,audio);
 const canvas=paint?canv.createCanvas(1280,720):null;
 if(paint)Object.defineProperty(nodes.arena,'width',{get(){return canvas.width},set(v){canvas.width=v}});
 nodes.arena.getContext=()=>paint?canvas.getContext('2d'):{};
 const document=Object.assign(base(),{fonts:{add(){}},documentElement:base(),body:nodes.body,
  createElement:tag=>tag==='canvas'&&paint?canv.createCanvas(1,1):base(),getElementById:id=>nodes[id],querySelector:()=>nodes.loading,querySelectorAll:()=>[]});
 window.matchMedia=q=>({matches:mobile&&q.includes('pointer')});
 const code=html?Array.from(fs.readFileSync(html,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]):['heart','heart-art','atlas','costumes','rig','wardrobe','fight','playback','music','audio','opener','effects','camera','stages','draw','lan','netframes','lobby','display','game'].map(n=>src('src/'+n+'.js'));
 const main=code.pop();
 class FontFace {
  constructor(name,url){this.name=name;this.url=url}
  async load(){if(paint){
    let buf=this.url.includes('base64,')?Buffer.from(this.url.split('base64,')[1].split('"')[0],'base64'):fs.readFileSync(path.join(root,'assets','fusion.woff2'));
    assert.ok(canv.GlobalFonts.register(buf,this.name))
   }return this}
 }
 const ctx={window,document,FontFace,Image:paint?canv.Image:null,innerWidth:window.innerWidth,innerHeight:window.innerHeight,navigator:{},localStorage:storage||{getItem(){return null},setItem(){}},
  console:{log:console.log,error(e){errors.push(e);loadFail(e)}},matchMedia(q){return {matches:mobile&&q.includes('pointer')}},requestAnimationFrame:fn=>{next=fn;loadDone()}};
 const build=Function(...Object.keys(ctx),code.join('\n')+'\nreturn {Art,DuelCamera,StageArt,ATLAS,SpriteRig,Wardrobe,Duel,HeartMove,NetFrames,LanUI,Music,FX,go(){'+main+'\n}};');
 const app=build(...Object.values(ctx));
 render=app.Art.frame;if(!paint)app.Art.load=async()=>{};
 app.Art.frame=(s,f)=>{state=s;handlers=f};
 app.go();await loaded;
 // Most gameplay tests begin on the character screen after the initial click.
 if(!welcome&&!nodes.welcome.hidden)nodes.welcomeOk.events.click();
 function tick(n=1,stepMs=1000/60+.00001){for(let i=0;i<n;i++){time+=stepMs;next(time);if(errors.length)throw errors[0]}}
 tick();
 const ev=(type,code)=>window.events[type]({code,preventDefault(){}});
 function key(code,n=1){ev('keydown',code);tick(n);ev('keyup',code)}
 function point(type,x,y,id=5){nodes.arena.events[type]({type,pointerType:mobile?'touch':'mouse',pointerId:id,currentTarget:nodes.arena,button:0,clientX:x,clientY:y,preventDefault(){}})}
 function image(){
  // The native test canvas records a SkPicture with copies of every layer.
  // Start a fresh recording per frame, as the browser compositor would.
  if(canvas)canvas.width=canvas.width;
  render(state,handlers);return canvas
 }
 function click(item){image();let b=state.items.find(o=>o.name===item);assert.ok(b,'missing '+item);for(let type of ['pointerdown','pointerup'])point(type,b.x+b.w/2,b.y+b.h/2);tick()}
 return {app,S:state,F:handlers,tick,key,ev,point,click,image,canvas,window,document}
};
