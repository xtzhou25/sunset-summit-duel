'use strict';
const D=require('../src/fight.js'),assert=require('node:assert/strict'),fs=require('node:fs');
const A=JSON.parse(fs.readFileSync(require.resolve('../src/atlas.js'),'utf8').trim().slice(12,-1));
const out={games:0,timeouts:0,draws:0,maxSteps:0,rounds:0,frames:0,events:{},perId:D.cast.map(({name})=>({name,games:0,wins:0,hits:0,shots:0,castHit:0,landed:0,maxChain:0})),pairs:[],errors:[]};
const simulations=+(process.argv[2]||18);
for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(a!==b){
 let score=[0,0,0],length=0;
 for(let s=0;s<simulations;s++){
  let g=D.make(a,b,{seed:8+s*4106+a*11+b,level:s%3}),t=0;out.games++;for(let f of g.p)out.perId[f.id].games++;
  while(g.winner===null&&t<6000){
   D.step(g,[D.bot(g,0),D.bot(g,1)]);t++;
   for(let f of g.p){
    const [clip,idx]=D.pose(f,g.tick);const frame=A.clips[clip]?.[idx];
    if(!Number.isInteger(frame))throw Error(JSON.stringify({clip,idx,f}));
    assert.ok([f.x,f.y,f.vx,f.vy,f.guard,f.life,f.pop].every(Number.isFinite));
    assert.ok(f.x>=D.LEFT&&f.x<=D.RIGHT&&f.y>=0&&f.y<=D.CEILING);
    assert.ok(f.life>=0&&f.life<=100&&f.pop>=0&&f.pop<=100&&f.guard>=0&&f.guard<=100);
   }
   for(let e of g.events){
    out.events[e.type]=(out.events[e.type]||0)+1;
    if(e.type==='fire')out.perId[e.id].shots++;
    if(e.type==='seal')out.perId[2].shots++;
    if(e.type==='slam')out.perId[2].castHit++;
    if(e.type==='hit'&&e.name==='cast')out.perId[e.id].castHit++;
    if(e.type==='hit'&&e.crushed)out.events.breaks=(out.events.breaks||0)+1;
   }
  }
  assert.notEqual(g.winner,null);
  out.timeouts+=g.reason==='TIME UP';out.draws+=g.winner===-1;out.frames+=t;length+=t;
  out.maxSteps=Math.max(out.maxSteps,t);score[g.winner<0?2:g.winner]++;
  for(const f of g.p){let r=out.perId[f.id];r.wins+=g.winner===f.i;r.hits+=f.stats.hits;r.maxChain=Math.max(r.maxChain,f.stats.best)}
 }
 out.pairs.push([a,b,...score,+(length/simulations/60).toFixed(1)])
}
for(let r of out.perId){r.winpct=+(r.wins/r.games*100).toFixed(1);r.landed=+(r.castHit/r.shots*100).toFixed(1)}
console.table(out.perId);console.log({games:out.games,frames:out.frames,timeouts:out.timeouts,draws:out.draws,avgSeconds:out.frames/out.games/60,events:out.events})
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(out,null,2))
