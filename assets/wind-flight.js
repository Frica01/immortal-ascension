/* ASCENSION IV: visual-only flight response and pine LOD, no gameplay state mutation. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const distances=[52,128];
// The original pine exporter creates contiguous bark tubes and seven-vertex
// needle groups. Retain whole branches/needles, never random triangles.
function simplify(parts,level){
 if(level===0)return parts;
 return parts.map(p=>{
 const positions=[],indices=[],colors=[],uvs=[],map=new Map();
 function add(index){if(map.has(index))return map.get(index);const id=positions.length/3;positions.push(...p.positions.slice(index*3,index*3+3));colors.push(...p.colors.slice(index*4,index*4+4));uvs.push(...p.uvs.slice(index*2,index*2+2));map.set(index,id);return id;}
 for(let i=0;i<p.indices.length;i+=3){const tri=p.indices.slice(i,i+3),v=Math.min(...tri);let keep;
 if(p.material==='leaf'){const needle=Math.floor(v/7)%7;keep=level===1?[0,2,4,6].includes(needle):[1,5].includes(needle);}
 else if(v<35)keep=true;
 else{const branch=Math.floor((v-35)/133),local=(v-35)%133;keep=local<21||(level===1&&Math.floor((local-21)/14)%2===0);}
 if(keep)indices.push(...tri.map(add));}
 return {...p,name:p.name+' L'+level,positions,indices,colors,uvs};
 });
}
function cameraTarget(s,reduced=false){const boost=clamp((s.speed-34)/33,0,1),dive=clamp(-s.vy/30,0,1),climb=clamp(s.vy/30,0,1);
 return {x:-s.vx*.055,y:3.1+dive*.65+climb*.25,z:-7.8-boost*1.9,fov:reduced?.93:.92+boost*.17+dive*.075,lookX:s.vx*.15,lookY:1.3+s.vy*.115,lookZ:18+boost*9,roll:reduced?0:clamp(-s.vx*.0027,-.105,.105),intensity:reduced?0:clamp(.10+boost*.65+dive*.24,0,1)};
}
function smoothCamera(prev,next,dt){let a=1-Math.exp(-clamp(dt,0,.1)*7),out={};for(const k of Object.keys(next))out[k]=mix(prev[k],next[k],a);return out;}
function history(count){return Array.from({length:count},()=>[0,0,0]);}
function resetHistory(hist,x,y,z){for(const p of hist){p[0]=x;p[1]=y;p[2]=z;}}
function advance(hist,x,y,z,dt){const a=1-Math.exp(-clamp(dt,0,.1)*20);for(let i=hist.length-1;i>0;i--)for(let k=0;k<3;k++)hist[i][k]=mix(hist[i][k],hist[i-1][k],a);hist[0][0]=x;hist[0][1]=y;hist[0][2]=z;}
function ribbon(hist,boost,side,out){let k=0;const n=hist.length;for(let i=0;i<n;i++){const p=hist[i],fade=1-i/(n-1),w=(.032+boost*.075)*fade+.003;for(const sign of [-1,1]){out[k++]=p[0]+side*.055+sign*w;out[k++]=p[1]+.018*side;out[k++]=p[2];}}return out;}
root.WindFlight={distances,simplify,cameraTarget,smoothCamera,history,resetHistory,advance,ribbon};
if(typeof module!=='undefined')module.exports=root.WindFlight;
})(typeof globalThis!=='undefined'?globalThis:this);
