'use strict';
/* Engine-independent deterministic free-flight combat; all damage is simulation-side. */
(function(root){function makeCombat(){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),approach=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const bounds={x:105,z0:-55,z1:260,y:115},MAX_SHOTS=24,CHARGE_TIME=.7,CHARGE_COST=24,MAX_PITCH=Math.PI/3;
function enemy(id,x,y,z,boss=false){return{id,x,y,z,boss,hp:boss?200:48,max:boss?200:48,phase:'hunt',timer:boss?2.6:1.8+id*.6,mark:null,radius:boss?11:8,flash:0,yaw:0,dead:false,attacks:0,move:'burst',counter:false,guardFlash:0};}
function create(height){const p={x:0,y:Math.max(29,height(0,0)+7),z:0,yaw:0,pitch:0,vx:0,vy:0,vz:0,hp:100,qi:100,cooldown:0,flash:0,boosting:false,charge:0};return{p,enemies:[enemy(0,-14,34,46),enemy(1,18,38,61)],shots:[],time:0,kills:0,stage:'scouts',result:'playing',casts:0,hits:0,hurts:0,dodges:0,blocks:0,counters:0,damage:0,chargedCasts:0,chargedHits:0,perfects:0,patterns:{burst:0,blade:0},lastHit:null};}
function ground(o,height){o.x=clamp(o.x,-bounds.x,bounds.x);o.z=clamp(o.z,bounds.z0,bounds.z1);o.y=clamp(o.y,Math.min(bounds.y,height(o.x,o.z)+7),bounds.y);}
function bearing(p,e){return Math.atan2(Math.sin(Math.atan2(e.x-p.x,e.z-p.z)-p.yaw),Math.cos(Math.atan2(e.x-p.x,e.z-p.z)-p.yaw));}
function target(s){let best=null,score=Infinity;for(const e of s.enemies){if(e.dead)continue;const n=dist(e,s.p);if(n>=96)continue;const cost=n+Math.abs(bearing(s.p,e))*15;if(cost<score){score=cost;best=e}}return best;}
function threatened(p,e,margin=0){if(!e.mark)return false;const m=e.mark;if(e.move!=='blade')return dist(p,m)<=e.radius+margin;const dx=p.x-m.x,dz=p.z-m.z,co=Math.cos(m.yaw),si=Math.sin(m.yaw);return Math.abs(dx*si+dz*co)<=17+margin&&Math.abs(dx*co-dz*si)<=5+margin&&Math.abs(p.y-m.y)<=6+margin;}
function step(s,raw,dt,height){if(s.result!=='playing')return[];dt=clamp(Number(dt)||0,0,.05);const u=raw||{},p=s.p,events=[];s.time+=dt;p.flash=Math.max(0,p.flash-dt);p.cooldown=Math.max(0,p.cooldown-dt);
if(Number.isFinite(u.yaw))p.yaw=Math.atan2(Math.sin(u.yaw),Math.cos(u.yaw));if(Number.isFinite(u.pitch))p.pitch=clamp(u.pitch,-MAX_PITCH,MAX_PITCH);
const f=clamp(Number(u.forward)||0,-1,1),r=clamp(Number(u.strafe)||0,-1,1),length=Math.max(1,Math.hypot(f,r)),thrust=f/length,side=r/length;
p.boosting=!!u.boost&&p.qi>1&&Math.hypot(thrust,side)>.05;p.qi=clamp(p.qi+(p.boosting?-25:18)*dt,0,100);
const speed=p.boosting?62:36,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),mx=(sy*cp*thrust+cy*side)*speed,mz=(cy*cp*thrust-sy*side)*speed,my=clamp(sp*thrust*speed,-24,24);
p.vx=approach(p.vx,mx,6,dt);p.vz=approach(p.vz,mz,6,dt);p.vy=approach(p.vy,my,6,dt);
if(!f&&!r&&Math.hypot(p.vx,p.vy,p.vz)<.08)p.vx=p.vy=p.vz=0;
p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const oldY=p.y;ground(p,height);if(p.y!==oldY)p.vy=0;if((p.x<=-bounds.x&&p.vx<0)||(p.x>=bounds.x&&p.vx>0))p.vx=0;if((p.z<=bounds.z0&&p.vz<0)||(p.z>=bounds.z1&&p.vz>0))p.vz=0;
const t=target(s);if(u.charge){p.charge=Math.min(CHARGE_TIME,p.charge+dt);}
if(u.releaseCharge){if(p.charge>=CHARGE_TIME-1e-8&&p.qi>=CHARGE_COST&&p.cooldown<=0&&t&&s.shots.length<MAX_SHOTS){p.qi-=CHARGE_COST;p.cooldown=.85;s.casts++;s.chargedCasts++;s.shots.push({x:p.x,y:p.y+1,z:p.z,target:t.id,life:1.7,charged:true});events.push({type:'chargedCast',id:t.id});}else events.push({type:'chargeMiss',id:t?.id});p.charge=0;}else if(!u.charge)p.charge=0;
if(!u.charge&&!u.releaseCharge&&u.attack&&p.cooldown<=0&&t&&s.shots.length<MAX_SHOTS){p.cooldown=.46;s.casts++;s.shots.push({x:p.x,y:p.y+1,z:p.z,target:t.id,life:1.7,charged:false});events.push({type:'cast',id:t.id});}
for(let i=s.shots.length-1;i>=0;i--){const a=s.shots[i],e=s.enemies.find(e=>e.id===a.target&&!e.dead);a.life-=dt;if(!e||a.life<=0){s.shots.splice(i,1);continue}const dx=e.x-a.x,dy=e.y-a.y,dz=e.z-a.z,n=Math.hypot(dx,dy,dz),travel=(a.charged?145:125)*dt;if(n<=travel+(e.boss?4:2)){const open=!e.boss||e.phase==='recover',counter=e.boss&&open&&e.counter,perfect=counter&&a.charged&&e.recoverAge<=.85,damage=a.charged?(open?(perfect?66:counter?54:42):6):(open?(counter?36:24):4);e.hp=Math.max(0,e.hp-damage);e.flash=open?.23:0;e.guardFlash=open?0:.22;s.hits++;s.damage+=damage;if(a.charged)s.chargedHits++;if(perfect)s.perfects++;if(counter)s.counters++;if(!open)s.blocks++;s.lastHit={id:e.id,damage,kind:perfect?'perfect':counter?'counter':open?'hit':'guard',charged:!!a.charged,time:s.time};events.push({type:s.lastHit.kind,id:e.id,damage,charged:!!a.charged});s.shots.splice(i,1);if(!e.hp){e.dead=true;e.mark=null;s.kills++;events.push({type:'kill',id:e.id});}}else{a.x+=dx/n*travel;a.y+=dy/n*travel;a.z+=dz/n*travel;}}
if(s.stage==='scouts'&&s.enemies.every(e=>e.dead)){s.stage='boss';p.hp=Math.min(100,p.hp+30);const e=enemy(2,p.x+Math.sin(p.yaw)*48,p.y+8,p.z+Math.cos(p.yaw)*48,true);ground(e,height);s.enemies.push(e);events.push({type:'boss'});}
if(s.stage==='boss'&&s.enemies[2].dead){s.result='victory';events.push({type:'victory'});return events;}
for(const e of s.enemies){if(e.dead)continue;e.flash=Math.max(0,e.flash-dt);e.guardFlash=Math.max(0,e.guardFlash-dt);const dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z,n=Math.hypot(dx,dy,dz)||1;e.yaw=Math.atan2(dx,dz);
const phase2=e.boss&&e.hp<=e.max/2;e.radius=e.boss?(phase2?14:11):8;
if(e.phase==='windup'){e.timer-=dt;if(e.timer<=0){const hit=threatened(p,e);if(hit){p.hp=Math.max(0,p.hp-(e.boss?(phase2?24:20):13));p.flash=.28;s.hurts++;events.push({type:'hurt',id:e.id});}else{s.dodges++;events.push({type:'dodge',id:e.id});}events.push({type:'strike',id:e.id,x:e.mark.x,y:e.mark.y,z:e.mark.z,r:e.radius,move:e.move,yaw:e.mark.yaw||0});e.mark=null;e.phase='recover';e.recoverAge=0;e.counter=e.boss&&!hit;e.timer=e.boss?(e.counter?(phase2?1.8:2.1):.85):1.8;if(e.counter)events.push({type:'opening',id:e.id});}}
else if(e.phase==='recover'){e.recoverAge+=dt;e.timer-=dt;if(e.timer<=0){e.phase='hunt';e.counter=false;e.timer=.8;}}
else{const desired=e.boss?27:20,k=n>desired?1:n<desired-5?-.45:0,vel=e.boss?13:17;const orbit=(e.id%2?1:-1)*2.8;e.x+=(dx/n*k*vel+dz/n*orbit)*dt;e.z+=(dz/n*k*vel-dx/n*orbit)*dt;e.y+=dy/n*k*vel*dt;ground(e,height);e.timer-=dt;if(n<45&&e.timer<=0){e.phase='windup';e.move=e.boss&&e.attacks%2===1?'blade':'burst';e.attacks++;if(e.boss)s.patterns[e.move]++;e.timer=e.boss?(phase2?1.15:1.55):1.25;e.mark={x:p.x,y:p.y,z:p.z,yaw:Math.atan2(dx,dz)};events.push({type:'warning',id:e.id,move:e.move});}}
}
if(p.hp<=0){s.result='defeat';events.push({type:'defeat'});}return events;}
return {create,step,target,dist,bearing,threatened,bounds,MAX_SHOTS,CHARGE_TIME,CHARGE_COST,MAX_PITCH};
}
const api=makeCombat();root.SwordCombat=api;if(typeof module!=='undefined')module.exports=api;})(typeof globalThis!=='undefined'?globalThis:this);
