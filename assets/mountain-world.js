/* ASCENSION III: original deterministic landscape assets, metre scale, Y-up.
   No external textures, no fake 3D renderer; shared flight height is unchanged.
   All terrain in the playable corridor samples Flight.height exactly. */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
function hash(x,z,seed=9137){let h=(Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^seed)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(x,z,seed=9137,period=0){const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b),wrap=i=>period?((i%period)+period)%period:i;const get=(i,j)=>hash(wrap(i),wrap(j),seed);return lerp(lerp(get(a,b),get(a+1,b),u),lerp(get(a,b+1),get(a+1,b+1),u),v);}
function fbm(x,z,seed=9137){return .56*noise(x,z,seed)+.28*noise(x*2.13,z*2.13,seed+19)+.11*noise(x*4.67,z*4.67,seed+77)+.05*noise(x*10.1,z*10.1,seed+121);}
function tint(h,slope,x,z){const m=fbm(x*.055,z*.055,411),g=fbm(x*.23,z*.23,591),seam=fbm(x*.024+h*.038,z*.023,857);const rock=clamp((slope-.31)*.91+(h-25)*.007+(seam-.5)*.75);const moss=clamp(m*1.45-.21-(h-47)*.007),dry=clamp((h-53)*.012+(seam-.45)*.55);
 const forest=[.105+.075*m,.185+.16*m,.115+.085*m],stone=[.29+.16*seam,.32+.105*seam,.29+.085*seam],top=[.47,.49,.43];return forest.map((v,i)=>clamp(lerp(lerp(v,stone[i],rock),top[i],dry*rock*.52)+(g-.5)*.075+(moss-.5)*.025));}
function terrain(F,x0,x1,z0,z1,n,m,outer=false){const positions=[],indices=[],colors=[],uvs=[],normals=[];
 const height=(x,z)=>{const h=F.height(x,z);if(!outer)return h;const beyond=clamp((Math.abs(x)-230)/410);return h+smooth(beyond)*(28+110*fbm(x*.008,z*.006,141)+42*fbm(x*.023,z*.021,223));};
 for(let j=0;j<=m;j++){let z=lerp(z0,z1,j/m);for(let i=0;i<=n;i++){let x=lerp(x0,x1,i/n),h=height(x,z),dx=(height(x+.2,z)-height(x-.2,z))/.4,dz=(height(x,z+.2)-height(x,z-.2))/.4,l=Math.hypot(dx,1,dz);positions.push(x,h,z);normals.push(-dx/l,1/l,-dz/l);colors.push(...tint(h,Math.hypot(dx,dz),x,z),1);uvs.push(x/42,z/42);if(i<n&&j<m){let a=j*(n+1)+i;indices.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}}}
 return {positions,indices,colors,uvs,normals};
}
function shore(F,z,side,level){const mid=13*Math.sin(z*.009);let lo=0,hi=32;for(let i=0;i<20;i++){let t=(lo+hi)*.5;if(F.height(mid+side*t,z)>level)hi=t;else lo=t;}return mid+side*(lo+.45);}
function river(F){const positions=[],indices=[],uvs=[],colors=[],level=-1.25,n=8,m=380;for(let j=0;j<=m;j++){const z=-120+j*1550/m,l=shore(F,z,-1,level),r=shore(F,z,1,level);for(let i=0;i<=n;i++){let t=i/n,x=lerp(l,r,t),edge=Math.abs(t-.5)*2;positions.push(x,level,z);uvs.push(x/23,z/35);colors.push(.72+.23*edge,.80+.15*edge,.85+.11*edge,1);if(i<n&&j<m){let a=j*(n+1)+i;indices.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}}}return{positions,indices,uvs,colors};}
// Curving pine trunks, branch forks and needle sprays, genuine indexed geometry.
function pine(seed){let rng=seed>>>0;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const bark={name:'twisted bark',material:'bark',positions:[],indices:[],uvs:[],colors:[]},leaf={name:'needle fans',material:'leaf',positions:[],indices:[],uvs:[],colors:[]};
 function push(p,v,u,w,col){p.positions.push(...v);p.uvs.push(u,w);p.colors.push(...col,1);return p.positions.length/3-1;}
 function tube(path,radii){const n=7,first=bark.positions.length/3;for(let j=0;j<path.length;j++){const v=path[j],q=path[Math.min(j+1,path.length-1)],p=path[Math.max(0,j-1)],axis=q.map((x,k)=>x-p[k]),len=Math.hypot(...axis)||1;for(let k=0;k<3;k++)axis[k]/=len;let side=Math.abs(axis[1])>.95?[1,0,0]:[-axis[2],0,axis[0]],sl=Math.hypot(...side)||1;side=side.map(x=>x/sl);const up=[axis[1]*side[2]-axis[2]*side[1],axis[2]*side[0]-axis[0]*side[2],axis[0]*side[1]-axis[1]*side[0]];
 for(let i=0;i<n;i++){let a=i/n*Math.PI*2,r=radii[j]*(.9+rand()*.19);push(bark,v.map((x,k)=>x+r*(side[k]*Math.cos(a)+up[k]*Math.sin(a))),i/n,j/(path.length-1),[.54+rand()*.18,.51+rand()*.15,.48+rand()*.11]);if(j<path.length-1){let k=first+j*n+i,l=first+j*n+(i+1)%n;bark.indices.push(k,l,k+n,l,l+n,k+n);}}}}
 function spray(center,angle,rise,size){const co=Math.cos(angle),si=Math.sin(angle),hue=.72+rand()*.28;for(let k=0;k<7;k++){const a=angle+(k-3)*.30+rand()*.18,dx=Math.cos(a),dz=Math.sin(a),len=size*(.55+rand()*.53),w=.045+size*.08,start=leaf.positions.length/3,yy=center[1]+rise*(k/6);
 const col=[hue*.72,hue,hue*.81];push(leaf,[center[0],yy,center[2]],.5,0,col);push(leaf,[center[0]+dx*len*.58-dz*w,yy+.045,center[2]+dz*len*.58+dx*w],0,.6,col);push(leaf,[center[0]+dx*len,yy+.16+rand()*.16,center[2]+dz*len],.5,1,col);push(leaf,[center[0]+dx*len*.58+dz*w,yy+.045,center[2]+dz*len*.58-dx*w],1,.6,col);leaf.indices.push(start,start+1,start+2,start,start+2,start+3);
 // Second plane gives needle clumps volume without using a billboard.
 const b=leaf.positions.length/3;push(leaf,[center[0],yy,center[2]],0,0,col);push(leaf,[center[0]+dx*len*.55,yy+.23,center[2]+dz*len*.55],.5,1,col);push(leaf,[center[0]+dx*len,yy+.09,center[2]+dz*len],1,0,col);leaf.indices.push(b,b+1,b+2);}}
 const bend=(rand()-.5)*.65,trunk=[[0,0,0],[bend*.17,1.1,.05],[bend*.45,2.3,-.07],[bend*.76,3.5,.09],[bend,4.8,0]];tube(trunk,[.20,.155,.11,.065,.012]);
 for(let k=0;k<12;k++){const y=1.15+k*.285,a=k*2.399+rand()*.35,len=(1.8*(1-(y-1)/4.6))*(.82+rand()*.33),dx=Math.cos(a),dz=Math.sin(a),base=[bend*y/4.8,y,0],mid=[base[0]+dx*len*.48,y+.15,dz*len*.48],tip=[base[0]+dx*len,y+.40,dz*len];tube([base,mid,tip],[.065,.041,.012]);for(let j=0;j<4;j++){let t=.36+j*.22,p=base.map((v,i)=>lerp(v,tip[i],t));for(const side of [-1,1]){let fa=a+side*(.65+rand()*.25),end=[p[0]+Math.cos(fa)*.38,p[1]+.16,p[2]+Math.sin(fa)*.38];tube([p,end],[.018,.007]);spray(end,fa,.09,.43*(1-k*.035));}spray(p,a,.10,.40*(1-k*.03));}}
 spray([bend,4.6,0],0,.09,.45);spray([bend,4.65,0],2.1,.09,.45);spray([bend,4.7,0],4.2,.09,.45);return [bark,leaf];}
// Deterministic groves rather than uniformly scattered specimens. Trees inside
// the flyable corridor stay below the existing six-metre terrain clearance.
function groves(F){const out=[],centers=[];for(let k=0;k<24;k++){const side=k%2?-1:1,z=30+k*54+(hash(k,7)-.5)*32,x=side*(32+hash(k,8)*120);centers.push([x,z]);}for(let k=0;k<centers.length;k++){const[cx,cz]=centers[k];for(let i=0;i<12;i++){const x=cx+(hash(k,i,91)-.5)*37,z=cz+(hash(k,i,101)-.5)*45,y=F.height(x,z);if(Math.abs(x)<16||Math.abs(x)>212||y>74||y<2)continue;const slope=Math.hypot(F.height(x+1,z)-y,F.height(x,z+1)-y);if(slope>1.65)continue;const scale=.68+hash(k,i,171)*.72,q=Math.abs(x)<=105?Math.min(.99,scale):scale;out.push({x,y,z,scale:q,angle:hash(k,i,291)*Math.PI*2,variant:(k+i)%3});}}return out;}
// Periodic noise texture has no sine stripes or UV edge discontinuity.
function texture(kind,size=256){const pixels=new Uint8ClampedArray(size*size*4);const f=(u,v,seed)=>.52*noise(u*4,v*4,seed,4)+.29*noise(u*11,v*11,seed+31,11)+.14*noise(u*29,v*29,seed+71,29)+.05*noise(u*67,v*67,seed+81,67);for(let j=0;j<size;j++)for(let i=0;i<size;i++){let u=i/size,v=j/size,k=(j*size+i)*4,a=f(u,v,191),b=f(u,v,341);if(kind==='stone'){let c=lerp(182,246,a),vein=clamp((b-.67)*3.5);pixels[k]=c+vein*4;pixels[k+1]=c*.985;pixels[k+2]=c*.94;pixels[k+3]=255;}else if(kind==='water'){const rip=f(u*2,v,721),r=lerp(126,232,rip);pixels[k]=r*.79;pixels[k+1]=r*.96;pixels[k+2]=r;pixels[k+3]=255;}else if(kind==='cloud'){const dx=(u-.5)*2,dy=(v-.5)*2,rad=Math.sqrt(dx*dx+dy*dy),edge=clamp(1-rad);pixels[k]=239;pixels[k+1]=247;pixels[k+2]=245;pixels[k+3]=255*clamp(edge*2.1)*clamp((a-.23)*1.6)*smooth(edge);}}return pixels;}

// SILK II: subdivide existing indexed grid, copying shared boundary attributes exactly.
// Each cell belongs to exactly one tile. No decimation, new height sampling or seams.
function partitionTerrain(data,n,m,columns=4,rows=2){
 if(!Number.isInteger(n)||!Number.isInteger(m)||n<1||m<1||data.positions.length!==(n+1)*(m+1)*3||data.indices.length!==n*m*6)throw Error('invalid terrain grid');
 columns=Math.max(1,Math.min(n,columns|0));rows=Math.max(1,Math.min(m,rows|0));
 const tiles=[];
 for(let rz=0;rz<rows;rz++)for(let rx=0;rx<columns;rx++){
  const x0=Math.floor(rx*n/columns),x1=Math.floor((rx+1)*n/columns),z0=Math.floor(rz*m/rows),z1=Math.floor((rz+1)*m/rows),stride=x1-x0+1,t={positions:[],normals:[],colors:[],uvs:[],indices:[],sourceVertices:[],sourceCells:[]};
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const i=z*(n+1)+x;t.sourceVertices.push(i);for(const [key,k] of [['positions',3],['normals',3],['colors',4],['uvs',2]])for(let j=0;j<k;j++)t[key].push(data[key][i*k+j]);}
  for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){const cell=z*n+x;t.sourceCells.push(cell);for(let k=0;k<6;k++){const i=data.indices[cell*6+k],iz=Math.floor(i/(n+1)),ix=i%(n+1);if(ix<x0||ix>x1||iz<z0||iz>z1)throw Error('cross tile cell');t.indices.push((iz-z0)*stride+ix-x0);}}
  tiles.push(t);
 }
 return tiles;
}
// Keep original full-grid representation only for explicit performance comparison.
// Production has exactly one representation; ordinary regression still sees original logical mesh names.
function terrainBatch(make,name,data,mat,n,m,columns,rows,comparison,registry){
 // SILK III: measured draw-call cost outweighs unproven partition benefit. Production uses original mesh.
 if(!comparison)return [make(name,data,mat)];
 const tiles=partitionTerrain(data,n,m,columns,rows),meshes=tiles.map((t,i)=>make(i===0?name:'silk terrain tile '+registry.length+'/'+i,t,mat));
 const original=make('silk terrain reference '+registry.length,data,mat);for(const m of meshes)m.setEnabled(false);
 registry.push({name,meshes,original,indices:data.indices.length,tileIndices:tiles.reduce((s,t)=>s+t.indices.length,0)});
 return meshes;
}
function terrainControl(registry,on){for(const g of registry){if(!g.original)throw Error('terrain reference not available');for(const m of g.meshes)m.setEnabled(on);g.original.setEnabled(!on);}}
function terrainStats(registry,scene){const a=scene.getActiveMeshes(),active=new Set();for(let i=0;i<a.length;i++)active.add(a.data[i]);const groups=registry.map(g=>{const members=[...g.meshes,...(g.original?[g.original]:[])],enabled=members.filter(m=>m.isEnabled()),visible=enabled.filter(m=>active.has(m));return {name:g.name,sourceIndices:g.indices,tileIndices:g.tileIndices,enabledIndices:enabled.reduce((s,m)=>s+m.getTotalIndices(),0),activeIndices:visible.reduce((s,m)=>s+m.getTotalIndices(),0),activeMeshes:visible.length};});const cats={};for(const m of active){const name=m.name,category=/^(grove |battle pine)/.test(name)?'vegetation':/^(ridge |west outer range|east outer range|battle ridge|battle far mountains|silk terrain)/.test(name)?'mountains':/river/.test(name)?'river':/cloud|sky dome/.test(name)?'skyCloud':'actorOther';const c=cats[category]||={meshes:0,selectedMeshIndices:0};c.meshes++;const lod=m.getLOD?.(scene.activeCamera)||m;c.selectedMeshIndices+=lod.getTotalIndices?.()||0;}return {groups,categories:cats};}

root.MountainWorld={terrain,river,groves,pine,texture,noise,fbm,shore,partitionTerrain,terrainBatch,terrainControl,terrainStats};if(typeof module!=='undefined')module.exports=root.MountainWorld;
})(typeof globalThis!=='undefined'?globalThis:this);
