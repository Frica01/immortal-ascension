/* FINAL QA: native browser input, real game clock, no direct flight mutation.
   Read-only scene observations; explicit pagehide injection is a separate lifecycle fixture. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const count=page=>page.evaluate(()=>{const s=BABYLON.Engine.Instances[0].scenes[0];return {meshes:s.meshes.length,materials:s.materials.length,textures:s.textures.length,skeletons:s.skeletons.length,animations:s.animationGroups.length,geometries:s.geometries.length};});
const ringState=page=>page.evaluate(()=>{const s=BABYLON.Engine.Instances[0].scenes[0],r=Array.from({length:8},(_,i)=>s.getTransformNodeByName('gate'+i));return {enabled:r.filter(m=>m.isEnabled()).length,passed:Number(document.querySelector('#rings').textContent.split('/')[0]),pos:s.getTransformNodeByName('cultivator').position.asArray()};});
async function journey(page){
 await page.locator('#reset').click();await page.waitForFunction(()=>document.querySelector('#center').classList.contains('hidden'));
 const baseline=await count(page);const start=Date.now();const trajectory=[];let lastGate=-1,held=false,finished=false;
 await page.mouse.move(500,300);await page.mouse.down();held=true;
 try{
  while(Date.now()-start<240000){
   const state=await page.evaluate(()=>{const s=BABYLON.Engine.Instances[0].scenes[0],r=s.getTransformNodeByName('cultivator').position;return {x:r.x,y:r.y,z:r.z,course:Flight.course,done:!document.querySelector('#center').classList.contains('hidden')&&document.querySelector('#heading').textContent==='云端归来',score:document.querySelector('#rings').textContent};});
   const gate=state.course.findIndex(g=>g[2]>state.z);if(gate!==lastGate){trajectory.push({wallMs:Date.now()-start,gate,x:state.x,y:state.y,z:state.z,score:state.score});lastGate=gate;}
   if(state.done){finished=true;break;}
   const g=state.course[gate<0?7:gate],clamp=v=>Math.max(-1,Math.min(1,v)),dx=clamp((g[0]-state.x)*.10),dy=clamp((g[1]-state.y)*.10);
   await page.mouse.move(500+48*dx,300-48*dy);await page.waitForTimeout(100);
  }
 }finally{if(held)await page.mouse.up();fs.writeFileSync('evidence/desktop-trajectory.json',JSON.stringify({finished,wallMs:Date.now()-start,trajectory},null,2));}
 assert.ok(finished,'natural full flight did not reach settlement within 240s wall clock');
 const state=await ringState(page),settlement=await page.locator('#message').innerText();
 assert.equal(state.enabled,0);assert.ok(state.pos[2]>=1240);assert.ok(state.passed>=1&&state.passed<=8,'guided actual input failed to hit any ring');assert.match(settlement,/灵环 [0-8]\/8 · 用时 [\d.]+ 秒/);
 await page.screenshot({path:'evidence/desktop-finish.png'});
 // Observe the same actual click dispatch after the game's onclick, before the next render.
 await page.evaluate(()=>{document.querySelector('#start').addEventListener('click',()=>{const s=BABYLON.Engine.Instances[0].scenes[0],r=s.getTransformNodeByName('cultivator');window.__qaReplay={pos:r.position.asArray(),world:r.getAbsolutePosition().asArray(),rotation:r.rotation.asArray(),passed:document.querySelector('#rings').textContent,enabled:Array.from({length:8},(_,i)=>s.getTransformNodeByName('gate'+i)).filter(m=>m.isEnabled()).length};},{once:true});});
 await page.locator('#start').click();const immediate=await page.evaluate(()=>window.__qaReplay);fs.writeFileSync('evidence/desktop-replay-immediate.json',JSON.stringify(immediate,null,2));assert.ok(immediate);assert.deepEqual(immediate.pos,[0,29,0]);assert.deepEqual(immediate.world,[0,29,0]);assert.ok(immediate.rotation.every(v=>v===0));assert.equal(immediate.passed,'0/8');assert.equal(immediate.enabled,8);await page.waitForFunction(()=>document.querySelector('#center').classList.contains('hidden')&&document.querySelector('#rings').textContent==='0/8');
 const replay=await ringState(page);assert.equal(replay.enabled,8);assert.equal(replay.passed,0);assert.ok(replay.pos[2]<120);
 for(let i=0;i<3;i++){await page.locator('#reset').click();await page.waitForFunction(()=>document.querySelector('#rings').textContent==='0/8');}
 const after=await count(page);assert.deepEqual(after,baseline,'mesh/material/texture/skeleton/animation/geometry counts changed after restarts');
 await page.screenshot({path:'evidence/desktop-replay.png'});
 return {kind:'real mouse input, real wall-clock',wallMs:Date.now()-start,settlement,state,replay,baseline,after,trajectory};
}
async function touch(page){
 await page.locator('#reset').click();const baseline=await count(page);const c=await page.context().newCDPSession(page),stick=await page.locator('#stick').boundingBox(),boost=await page.locator('#boost').boundingBox();assert.ok(stick&&boost);
 const a={x:stick.x+stick.width*.5,y:stick.y+stick.height*.5,id:31},b={x:boost.x+boost.width*.5,y:boost.y+boost.height*.5,id:32};
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a,b]});
 await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...a,x:a.x+25,y:a.y-20},b]});
 await page.waitForFunction(()=>{const s=BABYLON.Engine.Instances[0].scenes[0];return document.querySelector('#knob').style.transform.includes('translate')&&s.animationGroups.find(g=>g.name==='Surge').isPlaying;},{},{timeout:15000});
 await page.screenshot({path:'evidence/mobile-dual-touch.png'});
 await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
 await page.waitForFunction(()=>{const s=BABYLON.Engine.Instances[0].scenes[0];return document.querySelector('#knob').style.transform==='none'&&s.animationGroups.find(g=>g.name==='Glide').isPlaying;},{},{timeout:15000});
 await page.screenshot({path:'evidence/mobile-touch-cancel.png'});
 for(let i=0;i<3;i++){await page.locator('#reset').click();await page.waitForFunction(()=>document.querySelector('#rings').textContent==='0/8');}
 const after=await count(page),replay=await ringState(page);assert.deepEqual(after,baseline);assert.equal(replay.enabled,8);await c.detach();return {kind:'CDP two simultaneous touch pointers, cancel and reset',baseline,after,replay};
}
async function dispose(page){
 const result=await page.evaluate(()=>{const eng=BABYLON.Engine.Instances[0],before=eng.scenes.length;window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));return {fixture:'synthetic pagehide, not physical browser navigation',before,after:eng.scenes.length,registered:BABYLON.Engine.Instances.includes(eng)};});assert.ok(result.before>0);assert.equal(result.after,0);assert.equal(result.registered,false);return result;
}
module.exports={journey,touch,dispose};
