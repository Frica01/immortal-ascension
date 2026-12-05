/* Original glTF 2.0 / GLB exporter for JianghuAssets; no engine or network needed.
   World units metres, Y up, +Z flight forward. All original source geometry retained.
   Fixed soles; upper-body, sleeve, hair and silk chains use linear blend skinning. */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function build(A){
  const doc={asset:{version:'2.0',generator:'Immortal Ascension original rig v1'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],skins:[],animations:[],materials:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
  const chunks=[];let offset=0;const bounds=(arr,n)=>{let min=Array(n).fill(Infinity),max=Array(n).fill(-Infinity);for(let i=0;i<arr.length;i++){const j=i%n;min[j]=Math.min(min[j],arr[i]);max[j]=Math.max(max[j],arr[i])}return {min,max}};
  function accessor(arr,type,componentType,target,limits=false){const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type],raw=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);const pad=(4-offset%4)%4;if(pad){chunks.push(new Uint8Array(pad));offset+=pad}const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:raw.length,...(target?{target}:{})});chunks.push(raw);offset+=raw.length;const i=doc.accessors.length;doc.accessors.push({bufferView:view,componentType,count:arr.length/n,type,...(limits?bounds(arr,n):{})});return i;}
  const joints=[],byName={};
  function joint(name,p,parent){const id=doc.nodes.length;const pp=parent==null?[0,0,0]:joints[parent].pos;doc.nodes.push({name,translation:p.map((v,i)=>v-pp[i])});joints.push({name,pos:p,parent});byName[name]=id;if(parent!=null)(doc.nodes[parent].children??=[]).push(id);return id;}
  const r=joint('SwordAnchor',[0,0,0],null),hips=joint('Pelvis',[0,1.03,0],r),spine=joint('Spine',[0,1.22,0],hips),head=joint('Head',[0,1.61,0],spine),skirt=joint('RobeMid',[0,.72,-.04],hips),hem=joint('RobeHem',[0,.28,-.12],skirt);
  const sideBones={};for(const side of [-1,1]){const n=side<0?'L':'R';
    const shoulder=joint('Shoulder_'+n,[side*.32,1.42,0],spine),elbow=joint('Elbow_'+n,[side*.44,1.09,-.06],shoulder),wrist=joint('Wrist_'+n,[side*.47,.75,-.12],elbow);
    const sole=joint('Sole_'+n,[side*.14,.06,.13+side*.30],r);
    const silk0=joint('SilkRoot_'+n,[side*.18,1.39,-.17],spine),silk1=joint('SilkMid_'+n,[side*.22,1.20,-.77],silk0),silk2=joint('SilkTip_'+n,[side*.24,1.01,-1.37],silk1);
    const hair0=joint('HairRoot_'+n,[side*.07,1.88,-.15],head),hair1=joint('HairTip_'+n,[side*.16,1.42,-.48],hair0);
    sideBones[side]={shoulder,elbow,wrist,sole,silk0,silk1,silk2,hair0,hair1};
  }
  // Inverse bind matrices: rest joints are translations with identity rotation.
  const ibm=[];for(const j of joints){const[x,y,z]=j.pos;ibm.push(1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1)}
  doc.skins.push({name:'CultivatorSkin',skeleton:r,joints:joints.map((_,i)=>i),inverseBindMatrices:accessor(new Float32Array(ibm),'MAT4',5126)});
  const palette={ink:[.036,.078,.095,0,.68],jade:[.10,.21,.185,0,.70],gold:[.65,.39,.13,.48,.38],skin:[.61,.38,.25,0,.78],hair:[.019,.024,.03,0,.43],silk:[.24,.36,.31,0,.70]};
  const matIds={};for(const [name,v] of Object.entries(palette)){matIds[name]=doc.materials.length;doc.materials.push({name:'cultivator_'+name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...v.slice(0,3),1],metallicFactor:v[3],roughnessFactor:v[4]}})}
  function weights(name,y,t,b){
    const mix=(a,c,w)=>[[a,c,0,0],[1-clamp(w),clamp(w),0,0]];
    if(name.startsWith('boot'))return mix(b.sole,b.sole,0);
    if(name.startsWith('streaming'))return t<.5?mix(b.silk0,b.silk1,t*2):mix(b.silk1,b.silk2,(t-.5)*2);
    if(name.startsWith('long hair'))return mix(b.hair0,b.hair1,t);
    if(name.startsWith('layered sleeve'))return y>1.09?mix(b.elbow,b.shoulder,(y-1.09)/.33):mix(b.wrist,b.elbow,(y-.75)/.34);
    if(name.startsWith('cuff')||name.startsWith('hand'))return mix(b.wrist,b.elbow,clamp((y-.72)/.35));
    if(name==='neck')return mix(spine,head,(y-1.48)/.16);
    if(name.startsWith('face')||name.startsWith('hair'))return mix(head,head,0);
    if(name==='wrap belt')return mix(hips,hips,0);
    if(y<.72)return mix(hem,skirt,(y-.28)/.44);
    if(y<1.03)return mix(skirt,hips,(y-.72)/.31);
    return mix(hips,spine,(y-1.03)/.31);
  }
  const parts=A.cultivator(),primitives=[];
  for(const part of parts){
    const name=part.name,side=name.endsWith(' -1')?-1:1,b=sideBones[side],pos=part.positions.slice(),idx=part.indices.slice(),uv=part.uvs.slice(),js=[],ws=[];
    for(let i=0;i<pos.length/3;i++){const k=i*3,t=uv[i*2+1];let x=pos[k],y=pos[k+1],z=pos[k+2];
      // Put feet in a staggered stance along the blade, rather than standing side by side.
      if(name.startsWith('boot')){x-=side*.03;z+=side*.30;}
      if(name.startsWith('streaming')){const center=side*(.18+.17*t);x=center+(x-center)*(.61-.22*t);z-=.18*t;y-=.12*t;}
      if(name.startsWith('long hair')){x*=.91;z-=.10*t;}
      const [j,w]=weights(name,y,t,b);js.push(...j);ws.push(...w);
      // Babylon glTF automatic left-handed import mirrors X; pre-mirror to retain authored sides.
      pos[k]=-x;pos[k+1]=y;pos[k+2]=z;
    }
    for(let i=0;i<idx.length;i+=3){const a=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=a;}
    const normals=new Float32Array(pos.length);for(let i=0;i<idx.length;i+=3){let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const k of [a,b,c]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}}
    for(let i=0;i<normals.length;i+=3){const l=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(l>1e-12){normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l}else normals[i+1]=1;}
    primitives.push({attributes:{POSITION:accessor(new Float32Array(pos),'VEC3',5126,34962,true),NORMAL:accessor(normals,'VEC3',5126,34962),TEXCOORD_0:accessor(new Float32Array(uv),'VEC2',5126,34962),JOINTS_0:accessor(new Uint16Array(js),'VEC4',5123,34962),WEIGHTS_0:accessor(new Float32Array(ws),'VEC4',5126,34962)},indices:accessor(new Uint16Array(idx),'SCALAR',5123,34963,true),material:matIds[part.material],mode:4,extras:{part:name}});
  }
  // Apply the same handedness conversion to joint translations and inverse bind matrices.
  for(const n of doc.nodes)n.translation[0]*=-1;
  const ibmChunk=chunks.find(c=>c.length===ibm.length*4);if(!ibmChunk)throw Error('missing IBM');const dv=new DataView(ibmChunk.buffer,ibmChunk.byteOffset,ibmChunk.byteLength);for(let i=0;i<joints.length;i++){const p=(i*16+12)*4;dv.setFloat32(p,-dv.getFloat32(p,true),true);}
  const node=doc.nodes.length;doc.nodes.push({name:'CultivatorBody',mesh:0,skin:0});doc.meshes.push({name:'CultivatorSurface',primitives});doc.scenes[0].nodes=[r,node];
  // Quaternion animation, local joint rotations. Soles and root never move; visual tilt is owned by game rider.
  const quat=(x,y,z)=>{y=-y;z=-z;const a=Math.cos(x/2),b=Math.sin(x/2),c=Math.cos(y/2),d=Math.sin(y/2),e=Math.cos(z/2),f=Math.sin(z/2);return[b*c*e-a*d*f,a*d*e+b*c*f,a*c*f-b*d*e,a*c*e+b*d*f]};
  function clip(name,surge){const duration=surge?1.2:2.4,times=new Float32Array([0,.25,.5,.75,1].map(x=>x*duration));const input=accessor(times,'SCALAR',5126,null,true),channels=[],samplers=[];
    const add=(id,fn)=>{let out=[];for(let k=0;k<5;k++){const t=k===4?0:k*Math.PI/2;out.push(...quat(...fn(t)));}const output=accessor(new Float32Array(out),'VEC4',5126);const sampler=samplers.length;samplers.push({input,output,interpolation:'LINEAR'});channels.push({sampler,target:{node:id,path:'rotation'}});};
    add(hips,t=>[(surge?.045:.015)+.008*Math.sin(t),0,.012*Math.sin(t)]);add(spine,t=>[(surge?.17:.055)+.015*Math.sin(t),.025*Math.sin(t),.013*Math.cos(t)]);add(head,t=>[surge?-.065:-.02,.018*Math.sin(t),0]);add(skirt,t=>[(surge?-.12:-.05)+.035*Math.sin(t),0,.035*Math.sin(t)]);add(hem,t=>[(surge?-.18:-.06)+.055*Math.sin(t+.8),0,.04*Math.cos(t)]);
    for(const side of [-1,1]){const b=sideBones[side];add(b.shoulder,t=>[(surge?.13:.035)+side*.06,side*.035,side*(surge?.15:.08)+.026*Math.sin(t)]);add(b.elbow,t=>[-.11+.035*Math.cos(t),0,side*.04]);add(b.wrist,t=>[.025*Math.sin(t),0,side*.025]);add(b.silk0,t=>[-.06+(surge?.12:.07)*Math.sin(t+side*.4),side*.035,.045*Math.sin(t)]);add(b.silk1,t=>[(surge?.18:.11)*Math.sin(t-.7),0,.06*Math.cos(t+side)]);add(b.silk2,t=>[(surge?.22:.14)*Math.sin(t-1.4),side*.04,.07*Math.cos(t-1.1)]);add(b.hair0,t=>[.06*Math.sin(t),0,side*.035*Math.sin(t)]);add(b.hair1,t=>[(surge?.14:.09)*Math.sin(t-.8),0,.035*Math.cos(t)]);}
    doc.animations.push({name,samplers,channels});
  }
  clip('Glide',false);clip('Surge',true);
  const binPad=(4-offset%4)%4;if(binPad){chunks.push(new Uint8Array(binPad));offset+=binPad}doc.buffers[0].byteLength=offset;
  const json=new TextEncoder().encode(JSON.stringify(doc)),jlen=(json.length+3)&~3,total=12+8+jlen+8+offset;
  const bytes=new Uint8Array(total),view=new DataView(bytes.buffer);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,total,true);view.setUint32(12,jlen,true);view.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jlen);bytes.set(json,20);let p=20+jlen;view.setUint32(p,offset,true);view.setUint32(p+4,0x004e4942,true);p+=8;for(const chunk of chunks){bytes.set(chunk,p);p+=chunk.length}return bytes;
}
root.CultivatorGLB={build};
if(typeof module!=='undefined'){module.exports=root.CultivatorGLB;if(require.main===module){const fs=require('node:fs'),A=require('./jianghu-mesh.js');const out=process.argv[2]||'cultivator.glb';const b=build(A);fs.writeFileSync(out,b);console.log(out,b.length);}}
})(typeof globalThis!=='undefined'?globalThis:this);
