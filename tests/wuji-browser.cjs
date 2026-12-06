
async function platformBatchAttribution(page,snap,report){
  report.platformBatch={phases:[],restored:false,method:'same-material static mesh batching; no production change; original ground picking untouched'};
  const setup=await page.evaluate(()=>{
    const B=BABYLON,E=B.Engine.Instances[0],scene=E.scenes[0],camera=scene.activeCamera;
    const originalResources=__wuji.resources(),state=JSON.stringify(__wuji.state()),matrices=JSON.stringify(__wuji.formationMatrices());
    const view=JSON.stringify(camera.getViewMatrix().asArray()),projection=JSON.stringify(camera.getProjectionMatrix().asArray()),size=[E.getRenderWidth(),E.getRenderHeight()];
    const ground=scene.getMeshByName('celestial platform');
    const groups=[['crown edge','lower gold seam','raised outer jade rim'],['hanging tapered foundation','sword heart']].map(names=>names.map(n=>scene.getMeshByName(n)));
    if(!ground?.isPickable||groups.some(g=>g.some(m=>!m||!m.isVisible||m.isPickable||m.material!==g[0].material)))throw Error('unexpected platform baseline');
    const originals=groups.flat(),batches=[],clones=[];
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const invariant=()=>JSON.stringify(__wuji.state())===state&&JSON.stringify(__wuji.formationMatrices())===matrices&&JSON.stringify(camera.getViewMatrix().asArray())===view&&JSON.stringify(camera.getProjectionMatrix().asArray())===projection&&same([E.getRenderWidth(),E.getRenderHeight()],size)&&ground.isVisible&&ground.isPickable;
    const geometry=m=>[m.getTotalVertices(),m.getTotalIndices()];
    let ins;
    try{
      const groupsEvidence=groups.map((g,i)=>{
        const copies=g.map((m,j)=>{const c=m.clone('qa batch source '+i+' '+j,null,true);clones.push(c);c.computeWorldMatrix(true);return c;});
        const counts=g.reduce((a,m)=>{const q=geometry(m);return [a[0]+q[0],a[1]+q[1]];},[0,0]);
        const batch=B.Mesh.MergeMeshes(copies,true,true,undefined,false,false);
        if(!batch)throw Error('batch construction failed');
        batches.push(batch);batch.name='qa platform batch '+i;batch.material=g[0].material;batch.isPickable=false;batch.isVisible=false;
        if(!same(geometry(batch),counts))throw Error('batch geometry changed');
        return {names:g.map(m=>m.name),material:g[0].material.name,sourceCounts:counts,batchCounts:geometry(batch)};
      });
      ins=new B.SceneInstrumentation(scene);
      window.__wujiBatchQA={
        run:async variant=>{
          const batched=variant==='B';
          originals.forEach(m=>m.isVisible=!batched);batches.forEach(m=>m.isVisible=batched);
          let last=0;const raw=[];
          for(let i=0;i<37;i++){
            const stamp=await new Promise(resolve=>requestAnimationFrame(resolve));const ms=last?stamp-last:0;last=stamp;
            const start=performance.now();E.beginFrame();scene.render();E.endFrame();
            if(i>=5)raw.push({ms,submit:performance.now()-start,draws:ins.drawCallsCounter.current,indices:scene.getActiveIndices()});
          }
          if(!invariant()||raw.length!==32||raw.some(f=>!Number.isFinite(f.ms)||f.ms<=0||!Number.isFinite(f.submit)||f.submit<0||f.draws<=0||f.indices<=0))throw Error('batch invariant or sample failure');
          return {variant,raw,originalVisibility:originals.map(m=>m.isVisible),batchVisibility:batches.map(m=>m.isVisible)};
        },
        finish:()=>{
          originals.forEach(m=>m.isVisible=true);batches.forEach(m=>m.dispose(false,false));ins.dispose();delete window.__wujiBatchQA;
          return invariant()&&same(__wuji.resources(),originalResources)&&originals.every(m=>m.isVisible);
        }
      };
      return {size,groups:groupsEvidence,originalResources,groundPickable:ground.isPickable,formationCount:__wuji.formationCount()};
    }catch(e){batches.forEach(m=>m.dispose(false,false));clones.filter(m=>!m.isDisposed()).forEach(m=>m.dispose(false,false));originals.forEach(m=>m.isVisible=true);ins?.dispose();throw e;}
  });
  report.platformBatch.setup=setup;
  try{
    for(const [i,v] of ['A','B','A','B','A'].entries()){
      report.platformBatch.phases.push(await page.evaluate(v=>window.__wujiBatchQA.run(v),v));
      await snap('batch-'+i+'-'+v);
    }
  }finally{report.platformBatch.restored=await page.evaluate(()=>window.__wujiBatchQA.finish());}
  assert.ok(report.platformBatch.restored,'batch resource restoration');
  const p=report.platformBatch.phases;
  const indices=p[0].raw[0].indices,draws=p[0].raw[0].draws;
  assert.ok(p.every(x=>x.raw.every(f=>f.indices===indices)),'batch active indices unchanged');
  for(const x of p){
    assert.ok(x.originalVisibility.every(v=>v===(x.variant==='A')));
    assert.ok(x.batchVisibility.every(v=>v===(x.variant==='B')));
    assert.ok(x.raw.every(f=>f.draws===(x.variant==='A'?draws:draws-3)),'actual batch draw reduction');
  }
}

async function costAttribution(page,snap,report){
  // Diagnostic only: freeze the already-paused real scene; do not change production rendering.
  const setup=await page.evaluate(()=>{
    const E=BABYLON.Engine.Instances[0],scene=E.scenes[0],sword=scene.getMeshByName('120 shared solid beveled blades');
    const names=['celestial platform','crown edge','floating jade terrace','lower gold seam','hanging tapered foundation','raised outer jade rim','sword heart','engraved celestial compass','gold sigils'];
    const platform=names.map(n=>scene.getMeshByName(n));
    if(!sword||sword.thinInstanceCount!==120||platform.some(m=>!m)||!sword.isVisible)throw Error('invalid diagnostic baseline');
    const baseline=[sword,...platform].map(m=>[m,m.isVisible]),material=sword.material,lighting=material.disableLighting;
    if(lighting)throw Error('expected lit sword baseline');
    const camera=scene.activeCamera,view=camera.getViewMatrix().asArray().slice(),projection=camera.getProjectionMatrix().asArray().slice(),matrices=__wuji.formationMatrices();
    const size=[E.getRenderWidth(),E.getRenderHeight()],state=__wuji.state(),resources=__wuji.resources();
    E.stopRenderLoop();
    const ins=new BABYLON.SceneInstrumentation(scene);
    const restore=()=>{for(const [m,v] of baseline)m.isVisible=v;material.disableLighting=lighting;};
    const invariant=()=>JSON.stringify(__wuji.formationMatrices())===JSON.stringify(matrices)&&JSON.stringify(__wuji.state())===JSON.stringify(state)&&JSON.stringify(camera.getViewMatrix().asArray())===JSON.stringify(view)&&JSON.stringify(camera.getProjectionMatrix().asArray())===JSON.stringify(projection)&&E.getRenderWidth()===size[0]&&E.getRenderHeight()===size[1]&&JSON.stringify(__wuji.resources())===JSON.stringify(resources);
    window.__wujiCostQA={run:async variant=>{
      restore();
      if(variant==='swords-hidden')sword.isVisible=false;
      if(variant==='platform-hidden')for(const m of platform)m.isVisible=false;
      if(variant==='shared-lighting-off')material.disableLighting=true;
      if(!invariant())throw Error('fixed scene invariant failed');
      let last=0;const raw=[];
      for(let i=0;i<37;i++){
        const stamp=await new Promise(resolve=>requestAnimationFrame(resolve));
        const ms=last?stamp-last:0;last=stamp;
        const start=performance.now();E.beginFrame();scene.render();E.endFrame();
        const submit=performance.now()-start;
        if(i>=5)raw.push({ms,submit,draws:ins.drawCallsCounter.current,indices:scene.getActiveIndices()});
      }
      if(!invariant()||raw.length!==32||raw.some(f=>!Number.isFinite(f.ms)||f.ms<=0||!Number.isFinite(f.submit)||f.submit<0||f.draws<=0||f.indices<=0))throw Error('invalid diagnostic sample');
      return {variant,raw,visibility:baseline.map(([m])=>[m.name,m.isVisible]),lighting:material.disableLighting};
    },finish:()=>{restore();const ok=invariant()&&baseline.every(([m,v])=>m.isVisible===v)&&material.disableLighting===lighting;ins.dispose();delete window.__wujiCostQA;return ok;}};
    return {size,camera:view,projection,formationCount:sword.thinInstanceCount,sharedMaterial:material.name,sharedMaterialMeshes:scene.meshes.filter(m=>m.material===material).map(m=>m.name),state:{t:state.t,mode:state.mode},platform:names};
  });
  report.cost={setup,phases:[],restored:false,method:'paused same scene, RAF intervals and CPU render submission; no hardware GPU claim'};
  try{
    for(const [i,variant] of ['A','swords-hidden','A','platform-hidden','A','shared-lighting-off','A'].entries()){
      const phase=await page.evaluate(v=>window.__wujiCostQA.run(v),variant);
      report.cost.phases.push(phase);
      await snap('cost-'+i+'-'+variant);
    }
  }finally{report.cost.restored=await page.evaluate(()=>window.__wujiCostQA.finish());}
  assert.ok(report.cost.restored);
  const phases=report.cost.phases;
  for(const k of [0,2,4,6])assert.deepEqual(phases[k].visibility,phases[0].visibility);
  assert.equal(phases[1].visibility.find(([n])=>n==='120 shared solid beveled blades')[1],false);
  assert.ok(phases[3].visibility.filter(([n])=>setup.platform.includes(n)).every(([,v])=>!v));
  assert.equal(phases[5].lighting,true);assert.equal(phases[6].lighting,false);
}
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),http=require('http'),C=require('../wuji/core.js'),mobile=process.env.IMMORTAL_QA_VIEWPORT==='mobile',tag=mobile?'mobile':'desktop';fs.mkdirSync('evidence',{recursive:true});const files={'/wuji/':'wuji/index.html','/wuji/core.js':'wuji/core.js','/wuji/view.js':'wuji/view.js','/wuji/spatial.js':'wuji/spatial.js','/vendor/babylon.js':require.resolve('babylonjs')};const server=http.createServer((req,res)=>{const f=files[req.url.split('?')[0]];if(!f){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript');res.end(fs.readFileSync(f));});let browser,page;const report={tag,errors:[],screens:[],softwareWebGL:true};const snap=async n=>{await page.screenshot({path:'evidence/wuji-'+tag+'-'+n+'.png'});report.screens.push(n);};(async()=>{try{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},hasTouch:mobile,deviceScaleFactor:1});page.on('pageerror',e=>report.errors.push(String(e)));await page.addInitScript(()=>{window.IMMORTAL_LOCAL_ENGINE='/vendor/babylon.js';window.IMMORTAL_WUJI_TEST=true;});await page.goto('http://127.0.0.1:'+server.address().port+'/wuji/');await page.waitForFunction(()=>!!window.__wuji,undefined,{timeout:60000});await snap('opening');report.before=await page.evaluate(()=>__wuji.resources());report.renderer=await page.evaluate(()=>__wuji.renderer());assert.equal(await page.evaluate(()=>__wuji.formationCount()),120);report.spatial=await page.evaluate(()=>__wuji.spatial());assert.ok(report.spatial.perspective&&report.spatial.depth>2.5&&report.spatial.swordBounds.every(v=>Number.isFinite(v)&&v>0)&&report.spatial.swordBounds[1]>.05&&report.spatial.blade.closed);assert.ok(report.spatial.bladeBounds.every(v=>Number.isFinite(v)&&v>0)&&report.spatial.bladeBounds[1]>.05&&report.spatial.deckGap>=.05&&report.spatial.validAffineMatrices);await page.locator('#start').click();const get=()=>page.evaluate(()=>__wuji.state());const choose=async m=>{if(mobile)await page.locator('#'+m).tap();else await page.keyboard.press('Digit'+({focus:1,rain:2,shield:3,ultimate:4}[m]));};const captured=new Set();report.formations={};const deadline=Date.now()+360000;while(Date.now()<deadline){const s=await get();if(s.result!=='playing')break;const m=C.warning(s)!==null?'shield':s.enemies.filter(e=>e.type!=='boss').length>=3?'rain':'focus';if(s.mode!==m)await choose(m);if(s.energy===100&&s.enemies.some(e=>e.type==='boss'))await choose('ultimate');if(s.t>2&&!captured.has(s.mode)){captured.add(s.mode);await snap(s.mode);report.formations[s.mode]=await page.evaluate(()=>{const a=__wuji.formationMatrices(),y=[];for(let i=13;i<a.length;i+=16)y.push(a[i]);return {minY:Math.min(...y),maxY:Math.max(...y),count:y.length};});}if(s.burst>.5&&s.burst<1.0&&!captured.has('burst')){captured.add('burst');report.burstScreenshotRequest=await page.evaluate(()=>({t:__wuji.state().t,burst:__wuji.state().burst}));await snap('burst');}await page.waitForTimeout(45);}report.final=await get();report.frames=await page.evaluate(()=>__wuji.frames());assert.equal(report.final.result,'victory');assert.equal(report.final.t,40);assert.ok(report.final.parries>=3&&report.final.bursts>=1&&report.final.switches>=5);assert.ok(['focus','rain','shield','burst'].every(x=>captured.has(x)));const activeHeaven=report.frames.filter(f=>f.burst>0),middleHeaven=activeHeaven.filter(f=>f.burst>.5&&f.burst<1);assert.ok(activeHeaven.length>=3&&middleHeaven.length>0,'actual rendered heavenly sword frames');assert.ok(activeHeaven.every(f=>f.heaven&&Number.isFinite(f.heavenY)),'heaven enabled during actual rendered burst');assert.ok(report.frames.filter(f=>f.burst===0).every(f=>!f.heaven),'heaven hidden outside burst');report.burst=middleHeaven[Math.floor(middleHeaven.length/2)];report.heavenMotion={frames:activeHeaven.length,minY:Math.min(...activeHeaven.map(f=>f.heavenY)),maxY:Math.max(...activeHeaven.map(f=>f.heavenY))};assert.ok(report.burst.heaven&&report.heavenMotion.maxY-report.heavenMotion.minY>1,'actual heavenly sword descent');for(const m of ['focus','rain','shield'])assert.ok(report.formations[m].count===120&&report.formations[m].maxY-report.formations[m].minY>1);await snap('victory');const quant=(a,p)=>{a=a.slice().sort((a,b)=>a-b);return a[Math.floor((a.length-1)*p)];};report.performance={p50:quant(report.frames.map(f=>f.ms),.5),p95:quant(report.frames.map(f=>f.ms),.95),p99:quant(report.frames.map(f=>f.ms),.99),drawP50:quant(report.frames.map(f=>f.draws),.5),drawP95:quant(report.frames.map(f=>f.draws),.95)};report.performance.budget={p95:mobile?25:60,drawP95:20};assert.ok(report.frames.length>=60&&report.frames.every(x=>x.ms>0&&x.draws>0&&x.indices>0&&x.formationCount===120&&x.finite&&x.motionMax<=28*x.motionAlpha+1e-5));await page.locator('#start').click();const vp=page.viewportSize(),point={x:Math.round(vp.width*.45),y:Math.round(vp.height*.5)};if(mobile)await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);assert.equal((await get()).auto,false);report.manualAim=(await get()).aim;assert.ok(Number.isFinite(report.manualAim));if(mobile)await page.locator('#autoAim').tap();else await page.locator('#autoAim').click();assert.equal((await get()).auto,true);await page.locator('#pause').click();let t=(await get()).t;const pausedMatrix=await page.evaluate(()=>__wuji.formationMatrices());await page.waitForTimeout(200);assert.equal((await get()).t,t);assert.deepEqual(await page.evaluate(()=>__wuji.formationMatrices()),pausedMatrix);assert.deepEqual(await page.evaluate(()=>__wuji.resources()),report.before);try{await costAttribution(page,snap,report);}catch(e){report.costError=String(e.stack||e);}try{await platformBatchAttribution(page,snap,report);}catch(e){report.platformBatchError=String(e.stack||e);}report.lifecycle=await page.evaluate(()=>{const e=BABYLON.Engine.Instances[0];__wuji.dispose();return{scenes:e.scenes.length,registered:BABYLON.Engine.Instances.includes(e)};});assert.deepEqual(report.lifecycle,{scenes:0,registered:false});assert.ok(!report.costError,report.costError);assert.ok(!report.platformBatchError,report.platformBatchError);assert.ok(report.performance.p95<=report.performance.budget.p95,'spatial frame-time budget');assert.ok(report.performance.drawP95<=20,'spatial draw budget');assert.deepEqual(report.errors,[]);}catch(e){report.errors.push(String(e.stack||e));process.exitCode=1;}finally{if(page&&!report.frames){try{report.frames=await page.evaluate(()=>window.__wuji?.frames()||[]);}catch{}}fs.writeFileSync('evidence/wuji-'+tag+'.json',JSON.stringify(report,null,2));if(browser)await browser.close();server.close();}})();