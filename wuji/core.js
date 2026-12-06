/* 无极: deterministic formation arena. World Y up, X/Z plane. */
(function(root){'use strict';
const N=120,STEP=1/120,DURATION=40,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const modes=['focus','rain','shield'],waves=[8,16,24,32,38],spawns=[];
for(let k=0;k<10;k++){let n=k%3===0?1:4;for(let j=0;j<n;j++)spawns.push({t:1+k*3.6+j*.13,a:k*2.399963+j*.78,type:n===1?'elite':'wisp'});}
spawns.push({t:23,a:Math.PI*.25,type:'boss'});spawns.sort((a,b)=>a.t-b.t);
function create(){return{t:0,mode:'focus',aim:0,auto:true,hp:100,energy:0,score:0,kills:0,parries:0,bursts:0,spent:0,hits:0,bossKilled:false,spawn:0,wave:0,cd:0,burst:0,flash:0,result:'playing',enemies:[],events:[],impacts:[],switches:0};}
function setMode(s,m){if(s.result!=='playing'||!modes.includes(m)||s.mode===m)return false;s.mode=m;s.switches++;return true;}
function event(s,e){s.events.push({t:s.t,e});if(s.events.length>80)s.events.shift();}
function impact(s,e){s.impacts.push({t:s.t,a:e.a,r:e.r});if(s.impacts.length>16)s.impacts.shift();}
function kill(s,e){if(e.hp>0||e.dead)return;e.dead=true;s.kills++;s.score+=e.type==='boss'?1000:e.type==='elite'?180:80;s.energy=Math.min(100,s.energy+(e.type==='elite'?22:9));if(e.type==='boss')s.bossKilled=true;event(s,'kill');}
function burst(s){if(s.result!=='playing'||s.energy<100||s.burst>0)return false;s.energy=0;s.spent+=100;s.bursts++;s.burst=1.4;for(const e of s.enemies){e.hp-=e.type==='boss'?84:70;impact(s,e);kill(s,e);}event(s,'burst');return true;}
function warning(s){let w=waves[s.wave];return w!==undefined&&w-s.t<=1.25?Math.max(0,w-s.t):null;}
function tick(s,dt=STEP){if(s.result!=='playing')return;const old=s.t;s.t=Math.min(DURATION,s.t+dt);s.burst=Math.max(0,s.burst-dt);s.flash=Math.max(0,s.flash-dt);while(s.spawn<spawns.length&&spawns[s.spawn].t<=s.t){const e=spawns[s.spawn++],hp=e.type==='boss'?200:e.type==='elite'?64:22;s.enemies.push({...e,id:s.spawn,r:e.type==='boss'?9:12,hp,max:hp,dead:false});}
for(const e of s.enemies){if(e.dead)continue;e.r=Math.max(e.type==='boss'?6:0,e.r-dt*(e.type==='boss'?.55:e.type==='elite'?1.8:2.1));if(e.r<1.25){e.dead=true;s.hits++;s.hp=Math.max(0,s.hp-(s.mode==='shield'?3:12));s.flash=.3;event(s,'contact');}}
if(s.auto){const e=s.enemies.filter(e=>!e.dead).sort((a,b)=>a.r-b.r)[0];if(e)s.aim=e.a;}
s.cd-=dt;if(s.cd<=0){s.cd+=.38;const live=s.enemies.filter(e=>!e.dead);if(s.mode==='focus'){const e=live.filter(e=>e.r<=13&&Math.abs(Math.atan2(Math.sin(e.a-s.aim),Math.cos(e.a-s.aim)))<.68).sort((a,b)=>a.r-b.r)[0];if(e){e.hp-=23;impact(s,e);kill(s,e);}}else if(s.mode==='rain'){for(const e of live)if(e.r<=11.8){e.hp-=8;impact(s,e);kill(s,e);}}else for(const e of live)if(e.r<4.5){e.hp-=5;impact(s,e);kill(s,e);}}
while(s.wave<waves.length&&waves[s.wave]<=s.t){s.wave++;if(s.mode==='shield'){s.parries++;s.energy=Math.min(100,s.energy+37);s.score+=150;event(s,'parry');}else{s.hp=Math.max(0,s.hp-26);s.hits++;s.flash=.5;event(s,'shock');}}
s.enemies=s.enemies.filter(e=>!e.dead);if(s.hp<=0)s.result='defeat';else if(s.t>=DURATION)s.result=s.bossKilled?'victory':'defeat';}
function formation(i,mode,t,aim,burstTime=0){const u=i/N,a=i*2.399963,tau=TAU;let x,y,z,yaw=0,scale=1;if(burstTime>0){const f=1-burstTime/1.4,ring=Math.floor(i/20),r=1.9+ring*1.38+f*(3.7+ring*.15),a=(i%20)*tau/20+ring*.23+f*.35;x=Math.cos(a)*r;z=Math.sin(a)*r;y=.45+Math.sin(Math.PI*f)*1.1+ring*.10;yaw=Math.PI/2-a;scale=.87;}else if(mode==='focus'){let k=0,j=i,n=15;while(j>=n){j-=n;k++;n--;}const r=1.3+k*.78,side=(j-(n-1)/2)*.36;x=Math.sin(aim)*side+Math.cos(aim)*r;z=-Math.cos(aim)*side+Math.sin(aim)*r;y=.42+.13*Math.cos(side)+.04*Math.sin(t*3+i);yaw=Math.PI/2-aim;scale=.55;}else if(mode==='rain'){const r=2.4+Math.sqrt(u)*7.3,a=i*2.399963+t*.18;x=Math.cos(a)*r;z=Math.sin(a)*r;y=.55+1.2*(.5+.5*Math.sin(t*5+i*.6));yaw=Math.PI/2-a;scale=.82;}else{const ring=Math.floor(i/40),a=(i%40)*tau/40+t*(ring%2?-1:1)*(.72+ring*.13),r=2.6+ring*.85;x=Math.cos(a)*r;z=Math.sin(a)*r;y=.5+ring*.45+.13*Math.sin(t*2+a*3);yaw=-a;scale=.95;}return{x,y,z,yaw,scale};}
root.Wuji={N,STEP,DURATION,create,setMode,tick,burst,warning,formation};if(typeof module!=='undefined')module.exports=root.Wuji;
})(typeof globalThis!=='undefined'?globalThis:this);