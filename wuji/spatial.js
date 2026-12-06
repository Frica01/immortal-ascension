/* WUJI spatial art: original beveled solid swords and bounded 3D formations.
 * World Y up, local sword +Z toward tip. Gameplay core is unchanged. */
(function(root){'use strict';
const N=120,TAU=2*Math.PI;
function formation(i,mode,t,aim,burst=0){
 let x,y,z,yaw=0,pitch=0,scale=1;const u=(i+.5)/N;
 if(burst>0){
   const f=Math.max(0,Math.min(1,1-burst/1.4)),ring=Math.floor(i/20),a=i%20*TAU/20+ring*.37+t*.6;
   // Six helices spiral around the heavenly blade, then descend and expand.
   const r=1.2+ring*.56+Math.max(0,f-.44)*9;
   x=Math.cos(a+f*1.4)*r;z=Math.sin(a+f*1.4)*r;y=1.2+(1-f)*8.4+ring*.47;
   yaw=Math.PI/2-a;pitch=.85+f*.65;scale=.78;
 }else if(mode==='focus'){
   let k=0,j=i,n=15;while(j>=n){j-=n;k++;n--;}
   const r=1.5+k*.73,side=(j-(n-1)/2)*.39;
   x=Math.cos(aim)*r+Math.sin(aim)*side;z=Math.sin(aim)*r-Math.cos(aim)*side;
   y=.75+2.7*Math.sin(k/14*Math.PI)+.32*Math.cos(side*.8)+.08*Math.sin(t*3+i);
   yaw=Math.PI/2-aim;pitch=-.14*Math.cos(k/14*Math.PI);scale=.72;
 }else if(mode==='rain'){
   const a=i*2.399963+t*.09,r=2.4+Math.sqrt(u)*8.3;
   // Continuous bounded vertical wave: no modulo teleports.
   x=Math.cos(a)*r;z=Math.sin(a)*r;y=4.5+3.25*Math.sin(t*6+i*.62);
   yaw=Math.PI/2-a;pitch=1.38;scale=.83;
 }else{
   const a=i*2.399963+t*.9,h=1-2*u,r=Math.sqrt(1-h*h)*4.4;
   x=Math.cos(a)*r;z=Math.sin(a)*r;y=4.9+4.4*h;
   yaw=-a;pitch=.2*Math.sin(a*2);scale=.9;
 }
 return{x,y,z,yaw,pitch,scale};
}
function sword(){
 const positions=[],indices=[],colors=[];
 // Convex closed bevel prisms, with color-defined blade, collar and grip.
 function prism(poly,half,bevel,rgba){
  const start=positions.length/3,n=poly.length,cx=poly.reduce((a,p)=>a+p[0],0)/n,cz=poly.reduce((a,p)=>a+p[1],0)/n;
  for(const [h,s] of [[-half,1-bevel],[-half*.48,1],[half*.48,1],[half,1-bevel]])for(const [x,z] of poly){positions.push(cx+(x-cx)*s,h,cz+(z-cz)*s);colors.push(...rgba);}
  const begin=indices.length;
  for(let k=0;k<3;k++)for(let i=0;i<n;i++){const a=start+k*n+i,b=start+k*n+(i+1)%n,c=a+n,d=b+n;indices.push(a,b,c,b,d,c);}
  for(let i=1;i<n-1;i++){indices.push(start,start+i+1,start+i);indices.push(start+3*n,start+3*n+i,start+3*n+i+1);}
  // Ensure geometric outward winding (positive signed volume).
  let v=0;for(let k=begin;k<indices.length;k+=3){const [a,b,c]=indices.slice(k,k+3).map(j=>positions.slice(j*3,j*3+3));v+=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);}
  if(v<0)for(let k=begin;k<indices.length;k+=3){const q=indices[k+1];indices[k+1]=indices[k+2];indices[k+2]=q;}
 }
 prism([[0,1.55],[-.19,.86],[-.23,-.70],[.23,-.70],[.19,.86]],.105,.28,[.95,.94,.83,1]);
 prism([[-.40,-.68],[-.31,-.61],[.31,-.61],[.40,-.68],[.31,-.89],[-.31,-.89]],.15,.18,[.92,.64,.23,1]);
 prism([[-.092,-.87],[-.092,-1.28],[.092,-1.28],[.092,-.87]],.088,.18,[.16,.33,.32,1]);
 prism([[0,-1.48],[-.16,-1.31],[0,-1.17],[.16,-1.31]],.13,.18,[.92,.64,.23,1]);
 return{positions,indices,colors};
}
function ring(diameter,thickness,segments,sides=8){
 const positions=[],indices=[],normals=[],colors=[],R=diameter/2,r=thickness/2;
 for(let i=0;i<segments;i++){const a=i*TAU/segments,ca=Math.cos(a),sa=Math.sin(a);for(let j=0;j<sides;j++){const b=j*TAU/sides,cb=Math.cos(b),sb=Math.sin(b);positions.push((R+r*cb)*ca,r*sb,(R+r*cb)*sa);normals.push(cb*ca,sb,cb*sa);colors.push(1,1,1,1);}}
 for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=((i+1)%segments)*sides+j,d=((i+1)%segments)*sides+(j+1)%sides;indices.push(a,b,c,b,d,c);}
 return{positions,indices,normals,colors};
}
function audit(m){const p=m.positions,ix=m.indices,n=p.length/3,edges=new Map();let vol=0,min=Infinity;for(let k=0;k<ix.length;k+=3){const ids=ix.slice(k,k+3);if(ids.some(i=>!Number.isInteger(i)||i<0||i>=n))throw Error('index');const[a,b,c]=ids.map(i=>p.slice(i*3,i*3+3)),u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];min=Math.min(min,Math.hypot(...cross)/2);vol+=a.reduce((s,x,i)=>s+x*cross[i],0)/6;for(let j=0;j<3;j++){const a=ids[j],b=ids[(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b),q=edges.get(key)||[0,0];q[0]++;q[1]+=a<b?1:-1;edges.set(key,q);}}
 if(!p.every(Number.isFinite)||!m.colors.every(Number.isFinite)||m.colors.length!==n*4||!(min>1e-8)||!(vol>0)||[...edges.values()].some(q=>q[0]!==2||q[1]!==0))throw Error('invalid closed mesh');return{vertices:n,triangles:ix.length/3,minArea:min,volume:vol,closed:true};
}
root.WujiSpatial={N,formation,sword,ring,audit};if(typeof module!=='undefined')module.exports=root.WujiSpatial;
})(typeof globalThis!=='undefined'?globalThis:this);
