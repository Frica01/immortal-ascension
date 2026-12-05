const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(js.length,2);js.forEach(s=>new vm.Script(s));
const ctx={};vm.createContext(ctx);vm.runInContext(js[0],ctx);const F=ctx.Flight;
const clamp=(v)=>Math.max(-1,Math.min(1,v));
function run(guide,boost){const s=F.create();let steps=0;while(!s.finished&&steps++<18000){let input={};if(guide){const g=F.course[Math.min(s.gate,F.course.length-1)];input={x:clamp((g[0]-s.x)*.1),y:clamp((g[1]-s.y)*.1),boost:boost&&s.energy>5};}F.step(s,input,1/120);assert.ok(Number.isFinite(s.x+s.y+s.z+s.speed));assert.ok(s.y>=F.height(s.x,s.z)+6-1e-8);assert.ok(s.energy>=0&&s.energy<=100);}assert.ok(s.finished);assert.equal(s.passed+s.missed,8);return JSON.parse(JSON.stringify(s));}
const guided=run(true,true),idle=run(false,false);assert.equal(guided.passed,8);assert.deepEqual(run(true,true),guided);
console.log(JSON.stringify({guided,idle},null,2));

const A=require('../assets/jianghu-mesh.js');let totals={};
for(const [name,parts] of [['cultivator',A.cultivator()],['pine',A.pine(29121)],['pine2',A.pine(29138)],['pine3',A.pine(29155)]]){let vertices=0,triangles=0;for(const p of parts){assert.equal(p.positions.length%3,0);assert.ok(p.positions.every(Number.isFinite));assert.equal(p.indices.length%3,0);assert.equal(p.uvs.length,p.positions.length/3*2);assert.ok(p.uvs.every(Number.isFinite));assert.ok(p.indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.positions.length/3));vertices+=p.positions.length/3;triangles+=p.indices.length/3;}totals[name]={parts:parts.length,vertices,triangles};}
assert.equal(totals.cultivator.vertices,4669);assert.equal(totals.cultivator.triangles,7456);console.log(JSON.stringify({assets:totals},null,2));
