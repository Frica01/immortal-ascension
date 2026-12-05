(function(root){'use strict';
const STEP=1/120,DURATION=60,SPEED=24,LANES=[-6,0,6],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const route=Array.from({length:24},(_,i)=>{const good=[0,1,2,1,0,2,0,1][i%8],d=[2,0,1,2,1,0][i%6];return{id:i,t:2.5+i*2.25,good,danger:i<7?null:d===good?(good+1)%3:d};});
const create=()=>({t:0,x:0,v:0,energy:0,hp:100,boss:100,casts:0,perfect:0,collected:0,missed:0,hits:0,combo:0,best:0,used:[],result:'playing',burst:0});
const windowAt=t=>t>=30&&(t-30)%7<2.2;
const next=s=>route.find(g=>g.t>s.t)||null;
function step(s,input,dt=STEP){if(s.result!=='playing')return[];const ev=[],prev=s.t;s.t=Math.min(60,s.t+dt);s.v+=(clamp(input.axis||0,-1,1)*10.5-s.v)*(1-Math.exp(-13*dt));s.x=clamp(s.x+s.v*dt,-8,8);if(Math.abs(s.x)>=8&&s.x*s.v>0)s.v=0;s.burst=Math.max(0,s.burst-dt);
for(const g of route)if(prev<g.t&&s.t>=g.t){s.used.push(g.id);const lane=LANES.reduce((a,b,i)=>Math.abs(b-s.x)<Math.abs(LANES[a]-s.x)?i:a,0);if(lane===g.good&&Math.abs(s.x-LANES[lane])<=2.5){s.energy=Math.min(100,s.energy+22);s.collected++;s.combo++;s.best=Math.max(s.best,s.combo);ev.push('collect');}else{s.missed++;s.combo=0;}if(lane===g.danger){s.hp=Math.max(0,s.hp-20);s.hits++;s.combo=0;ev.push('hurt');}}
if(input.cast&&s.t>=30&&s.energy>=60&&s.boss>0){s.energy-=60;s.casts++;const p=windowAt(s.t);s.perfect+=p?1:0;s.boss=Math.max(0,s.boss-(p?38:20));s.burst=1.15;ev.push(p?'perfect':'cast');}
if(s.hp<=0)s.result='defeat';else if(s.t>=60)s.result=s.boss===0?'victory':'defeat';return ev;}
root.RebornCore={STEP,DURATION,SPEED,LANES,route,create,step,next,windowAt};if(typeof module!=='undefined')module.exports=root.RebornCore;})(typeof globalThis!=='undefined'?globalThis:this);