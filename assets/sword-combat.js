'use strict';
/* Engine-independent deterministic free-flight combat; all damage is simulation-side. */
(function(root){function makeCombat(){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),approach=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const bounds={x:105,z0:-55,z1:260,y:115},MAX_SHOTS=24;
function enemy(id,x,y,z,boss=false){return{id,x,y,z,boss,hp:boss?200:48,max:boss?200:48,phase:'hunt',timer:boss?2.6:1.8+id*.6,mark:null,radius:boss?11:8,flash:0,yaw:0,dead:false};}
function create(height){const p={x:0,y:Math.max(29,height(0,0)+7),z:0,yaw:0,vx:0,vy:0,vz:0,hp:100,qi:100,cooldown:0,flash:0,boosting:false};return{p,enemies:[enemy(0,-14,34,46),enemy(1,18,38,61)],shots:[],time:0,kills:0,stage:'scouts',result:'playing',casts:0,hits:0,hurts:0,dodges:0};}
function ground(o,height){o.x=clamp(o.x,-bounds.x,bounds.x);o.z=clamp(o.z,bounds.z0,bounds.z1);o.y=clamp(o.y,Math.min(bounds.y,height(o.x,o.z)+7),bounds.y);}
function target(s){let best=null,d=96;for(const e of s.enemies){if(!e.dead){let n=dist(e,s.p);if(n<d){d=n;best=e}}}return best;}
function step(s,raw,dt,height){if(s.result!=='playing')return[];dt=clamp(Number(dt)||0,0,.05);const u=raw||{},p=s.p,events=[];s.time+=dt;p.flash=Math.max(0,p.flash-dt);p.cooldown=Math.max(0,p.cooldown-dt);
p.yaw=(p.yaw+clamp(Number(u.turn)||0,-1,1)*2.0*dt)%(Math.PI*2);p.boosting=!!u.boost&&p.qi>1&&Math.abs(Number(u.forward)||0)>.05;p.qi=clamp(p.qi+(p.boosting?-25:18)*dt,0,100);
const thrust=clamp(Number(u.forward)||0,-1,1),lift=clamp(Number(u.lift)||0,-1,1),speed=thrust*(p.boosting?62:36);
p.vx=approach(p.vx,Math.sin(p.yaw)*speed,6,dt);p.vz=approach(p.vz,Math.cos(p.yaw)*speed,6,dt);p.vy=approach(p.vy,lift*24,6,dt);
p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const oldY=p.y;ground(p,height);if(p.y!==oldY)p.vy=0;
const t=target(s);if(u.attack&&p.cooldown<=0&&t&&s.shots.length<MAX_SHOTS){p.cooldown=.46;s.casts++;s.shots.push({x:p.x,y:p.y+1,z:p.z,target:t.id,life:1.7});events.push({type:'cast',id:t.id});}
for(let i=s.shots.length-1;i>=0;i--){const a=s.shots[i],e=s.enemies.find(e=>e.id===a.target&&!e.dead);a.life-=dt;if(!e||a.life<=0){s.shots.splice(i,1);continue}const dx=e.x-a.x,dy=e.y-a.y,dz=e.z-a.z,n=Math.hypot(dx,dy,dz),travel=125*dt;if(n<=travel+(e.boss?4:2)){e.hp=Math.max(0,e.hp-24);e.flash=.15;s.hits++;events.push({type:'hit',id:e.id});s.shots.splice(i,1);if(!e.hp){e.dead=true;e.mark=null;s.kills++;events.push({type:'kill',id:e.id});}}else{a.x+=dx/n*travel;a.y+=dy/n*travel;a.z+=dz/n*travel;}}
if(s.stage==='scouts'&&s.enemies.every(e=>e.dead)){s.stage='boss';p.hp=Math.min(100,p.hp+30);const e=enemy(2,p.x+Math.sin(p.yaw)*48,p.y+8,p.z+Math.cos(p.yaw)*48,true);ground(e,height);s.enemies.push(e);events.push({type:'boss'});}
if(s.stage==='boss'&&s.enemies[2].dead){s.result='victory';events.push({type:'victory'});return events;}
for(const e of s.enemies){if(e.dead)continue;e.flash=Math.max(0,e.flash-dt);const dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z,n=Math.hypot(dx,dy,dz)||1;e.yaw=Math.atan2(dx,dz);
const phase2=e.boss&&e.hp<=e.max/2;e.radius=e.boss?(phase2?14:11):8;
if(e.phase==='windup'){e.timer-=dt;if(e.timer<=0){const hit=dist(p,e.mark)<=e.radius;if(hit){p.hp=Math.max(0,p.hp-(e.boss?(phase2?24:20):13));p.flash=.28;s.hurts++;events.push({type:'hurt',id:e.id});}else{s.dodges++;events.push({type:'dodge',id:e.id});}events.push({type:'strike',id:e.id,x:e.mark.x,y:e.mark.y,z:e.mark.z,r:e.radius});e.mark=null;e.phase='recover';e.timer=e.boss?(phase2?1.1:1.7):1.8;}}
else if(e.phase==='recover'){e.timer-=dt;if(e.timer<=0){e.phase='hunt';e.timer=.8;}}
else{const desired=e.boss?27:20,k=n>desired?1:n<desired-5?-.45:0,vel=e.boss?13:17;const orbit=(e.id%2?1:-1)*2.8;e.x+=(dx/n*k*vel+dz/n*orbit)*dt;e.z+=(dz/n*k*vel-dx/n*orbit)*dt;e.y+=dy/n*k*vel*dt;ground(e,height);e.timer-=dt;if(n<45&&e.timer<=0){e.phase='windup';e.timer=e.boss?(phase2?1.05:1.45):1.25;e.mark={x:p.x,y:p.y,z:p.z};events.push({type:'warning',id:e.id});}}
}
if(p.hp<=0){s.result='defeat';events.push({type:'defeat'});}return events;}
return {create,step,target,dist,bounds,MAX_SHOTS};
}
const api=makeCombat();root.SwordCombat=api;if(typeof module!=='undefined')module.exports=api;})(typeof globalThis!=='undefined'?globalThis:this);
