import * as THREE from 'three';
import skinUrl from './assets/skin.png';

// Dimensions describe an illustrative specimen, not a measured anatomical scan.
export const SPAN = 6.8;
const profile = [[0,-1.34,1.48,.30],[.42,-1.34,1.43,.285],[.7,-1.28,1.28,.21],[1.02,-.88,1.19,.102],[1.5,-.76,1.09,.065],[2,-.4,.94,.042],[2.5,-.04,.77,.026],[3,.29,.59,.013],[3.4,.50,.50,0]];
function section(x:number){
 const a=Math.abs(x); let i=0;while(i<profile.length-2&&a>profile[i+1][0])i++;
 const p=profile[i],q=profile[i+1]; const t=THREE.MathUtils.clamp((a-p[0])/(q[0]-p[0]),0,1);
 return [1,2,3].map(k=>{const prev=profile[Math.max(0,i-1)],next=profile[Math.min(profile.length-1,i+2)],dx=q[0]-p[0];const m0=(q[k]-prev[k])/(q[0]-prev[0])*dx,m1=(next[k]-p[k])/(next[0]-p[0])*dx;return (2*t*t*t-3*t*t+1)*p[k]+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*q[k]+(t*t*t-t*t)*m1;});
}
export function swimOffset(x:number,z:number,time:number){return .62*Math.pow(Math.abs(x)/3.4,1.7)*Math.sin(time*1.45-Math.abs(x)*.8+z*.65);}
function grainTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d')!;const im=ctx.createImageData(512,512);let seed=187;
 for(let i=0;i<im.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=120+(seed/4294967296)*100;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}
 ctx.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(14,14);return t;
}
function mesh(geometry:THREE.BufferGeometry,material:THREE.Material,group:THREE.Group){const m=new THREE.Mesh(geometry,material);group.add(m);return m;}
function tube(points:number[][],radius:number,mat:THREE.Material,group:THREE.Group,segments=40){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),segments,radius,8,false),mat,group);}
export function createManta(){
 const root=new THREE.Group(), exterior=new THREE.Group(), skeleton=new THREE.Group();root.add(exterior,skeleton);skeleton.visible=false;
 const components:Record<string,THREE.Group>={};
 const offsets:Record<string,THREE.Vector3>={left:new THREE.Vector3(-1.35,.15,0),right:new THREE.Vector3(1.35,.15,0),dorsal:new THREE.Vector3(0,1.35,.1),ventral:new THREE.Vector3(0,-1.1,.1),head:new THREE.Vector3(0,.15,-1.35),tail:new THREE.Vector3(0,.2,1.6)};
 for(const id of Object.keys(offsets)){components[id]=new THREE.Group();exterior.add(components[id]);components[id].userData.component=id;}
 let explosion=0;

 const grain=grainTexture();const dermis=new THREE.TextureLoader().load(skinUrl);dermis.wrapS=dermis.wrapT=THREE.RepeatWrapping;dermis.repeat.set(3,1.8);dermis.anisotropy=8;const dark=new THREE.MeshStandardMaterial({color:'#22292c',roughness:.64,bumpMap:dermis,bumpScale:.032});
 const light=new THREE.MeshStandardMaterial({color:'#dce0d9',roughness:.67,bumpMap:grain,bumpScale:.005});
 const black=new THREE.MeshStandardMaterial({color:'#080e10',roughness:.24});
 const skin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.56,map:dermis,bumpMap:dermis,bumpScale:.035,side:THREE.DoubleSide});
 const applySkin=(mat:THREE.MeshStandardMaterial)=>{mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n vec4 skinSample = texture2D(map, vMapUv); diffuseColor.rgb *= 0.36 + skinSample.rgb * 3.7;\n #endif');};};applySkin(skin);
 const deform:THREE.Mesh[]=[];
 const nx=180,nv=52;const positions:number[]=[], colors:number[]=[],uvs:number[]=[],indices:number[]=[];
 const baseDark=new THREE.Color('#242b2d'),baseWhite=new THREE.Color('#d7dcd5');
 for(let side=0;side<2;side++)for(let ix=0;ix<=nx;ix++)for(let j=0;j<=nv;j++){
  const x=(ix/nx*2-1)*3.4,v=j/nv,[front,back,thick]=section(x),z=front+(back-front)*v;
  const finCross=Math.pow(Math.max(0,Math.sin(v*Math.PI)),.65);const headThickness=.4*(1-THREE.MathUtils.smoothstep(Math.abs(x),.5,.79))*(1-THREE.MathUtils.smoothstep(v,0,.3));const cross=finCross+(1-finCross)*headThickness;
  const camber=.025+.04*Math.sin(v*Math.PI)*Math.min(Math.abs(x),1)+.075*Math.exp(-x*x*5)*Math.sin(v*Math.PI);
  const y=camber+(side===0?1:-.75)*thick*cross;
  positions.push(x,y,z);uvs.push(ix/nx,v);
  const grainN=Math.sin(x*73.1+z*89.3)*Math.sin(x*131-z*219)*.024;
  let whiteness=0;
  if(side===0){
   // Paired pale shoulder patches with a sharp anterior boundary in M. birostris.
   const a=Math.abs(x),n=Math.sin(x*80+Math.sin(z*21)*2)*Math.sin(z*53)*.018+Math.sin(x*21+z*28)*.025;
   const edge=.50+.44*Math.max(0,z+1.13),outer=1.03+.08*Math.sin(z*10);
   const patch=THREE.MathUtils.smoothstep(a+n,edge,edge+.075)*(1-THREE.MathUtils.smoothstep(a+n,outer-.08,outer+.025))*(1-THREE.MathUtils.smoothstep(z+n,-.83,-.37))*THREE.MathUtils.smoothstep(z+n,-1.24,-1.14);
   whiteness=patch*.74;
  }else{
   const edgeFade=THREE.MathUtils.smoothstep(v,.025,.17)*(1-THREE.MathUtils.smoothstep(v,.78,.98));
   whiteness=edgeFade*(1-THREE.MathUtils.smoothstep(Math.abs(x),2.4,3.3));
   if(Math.abs(x)<.6 && z>.2){const spots=Math.sin(x*38+Math.sin(z*13)*3)*Math.cos(z*32);whiteness*=1-THREE.MathUtils.smoothstep(spots,.78,.98)*.82;}
   if(z< -1.13)whiteness*=.2;
  }
  const color=baseDark.clone().lerp(baseWhite,whiteness);color.multiplyScalar(1+grainN);colors.push(color.r,color.g,color.b);
 }
 const count=(nx+1)*(nv+1);
 for(let side=0;side<2;side++)for(let i=0;i<nx;i++)for(let j=0;j<nv;j++){
  const a=side*count+i*(nv+1)+j,b=a+nv+1;
  if(side===0)indices.push(a,a+1,b,b,a+1,b+1);else indices.push(a,b,a+1,b,b+1,a+1);
 }
 for(let i=0;i<nx;i++)for(const j of [0,nv]){const a=i*(nv+1)+j,b=a+nv+1;indices.push(a,b,a+count,b,b+count,a+count);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
 // Partition a continuous surface without changing its vertex normals at the seams.
 const faceSets:Record<string,number[]>={left:[],right:[],dorsal:[],ventral:[],head:[]};
 for(let i=0;i<indices.length;i+=3){const a=indices[i],b=indices[i+1],c=indices[i+2];const x=(positions[a*3]+positions[b*3]+positions[c*3])/3,z=(positions[a*3+2]+positions[b*3+2]+positions[c*3+2])/3;
 const id=x<-.755?'left':x>.755?'right':z<-1.08?'head':a<count?'dorsal':'ventral';faceSets[id].push(a,b,c);}
 for(const [id,faces] of Object.entries(faceSets)){const g=new THREE.BufferGeometry();for(const [name,attribute] of Object.entries(geo.attributes))g.setAttribute(name,attribute);g.setIndex(faces);g.boundingBox=new THREE.Box3();for(const n of faces)g.boundingBox.expandByPoint(new THREE.Vector3(positions[n*3],positions[n*3+1],positions[n*3+2]));g.boundingBox.min.y-=.65;g.boundingBox.max.y+=.65;g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());const mat=skin.clone();applySkin(mat);const m=mesh(g,mat,components[id]);m.userData.part=id==='left'||id==='right'?'fins':id==='head'?'mouth':id==='ventral'?'gills':'skin';}
 deform.push(new THREE.Mesh(geo,skin));
 // A recessed terminal mouth with raised lips, rather than a painted line.
 const mouth=mesh(new THREE.SphereGeometry(1,48,24),black,exterior);mouth.scale.set(.46,.112,.095);mouth.position.set(0,-.015,-1.343);mouth.userData.part='mouth';
 for(const upper of [true,false]){const p:number[][]=[];for(let i=0;i<=32;i++){const angle=i/32*Math.PI;p.push([Math.cos(angle)*.47,(upper?1:-1)*Math.sin(angle)*.102-.005,-1.377]);}tube(p,.025,dark,exterior).userData.part='mouth';}
 for(const sign of [-1,1]){
  // Rolled cephalic fins: thin curved membranes surrounding an open channel.
  const p:number[]=[],u:number[]=[],idx:number[]=[];const rings=40,around=24;
  for(let i=0;i<=rings;i++)for(let j=0;j<=around;j++){
   const t=i/rings,angle=(-.22+j/around*1.82)*Math.PI;
   const radius=.112*(1-t*.66),cx=sign*(.49+.11*Math.sin(t*Math.PI)-.04*t),cy=-.015-.105*t+.035*t*t,cz=-1.21-.53*t;
   p.push(cx+sign*Math.cos(angle)*radius,cy+Math.sin(angle)*radius,cz);u.push(t,j/around);
   if(i<rings&&j<around){const a=i*(around+1)+j,b=a+around+1;idx.push(a,b,a+1,a+1,b,b+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(idx);g.computeVertexNormals();
  const fin=mesh(g,new THREE.MeshStandardMaterial({color:'#343c3b',roughness:.6,side:THREE.DoubleSide,bumpMap:grain,bumpScale:.006}),exterior);fin.userData.part='cephalic';
  const eyeRim=mesh(new THREE.SphereGeometry(.065,32,24),dark,exterior);eyeRim.position.set(sign*.687,.09,-1.16);eyeRim.scale.set(1,.8,1);
  const eye=mesh(new THREE.SphereGeometry(.037,32,24),black,exterior);eye.position.set(sign*.725,.123,-1.172);
  // Five pairs of ventral gill openings; each follows the underside contour.
  for(let i=0;i<5;i++){
   const z=-.78+i*.225,p:number[][]=[];
   for(let j=0;j<=20;j++){const t=j/20,x=sign*(.16+t*(.4-i*.026));const [f,b,h]=section(x),v=(z-f)/(b-f);p.push([x,.025-.75*h*Math.pow(Math.sin(v*Math.PI),.65)-.009,z+.045*Math.sin(t*Math.PI)]);}
   tube(p,.016,black,exterior,22).userData.part='gills';
   tube(p.map(v=>[v[0],v[1]-.006,v[2]+.023]),.012,light,exterior,22);
  }
  const pelvic=mesh(new THREE.SphereGeometry(1,32,16),dark,exterior);pelvic.position.set(sign*.25,-.01,1.37);pelvic.scale.set(.25,.05,.29);
 }
 // Tapered whip-like tail, with a slight natural lateral curve.
 const tailPos:number[]=[],tailIdx:number[]=[];for(let i=0;i<=100;i++)for(let j=0;j<=10;j++){
  const t=i/100,a=j/10*Math.PI*2,r=.047*Math.pow(1-t,1.2)+.001;
  tailPos.push(.11*Math.sin(t*4)*t+Math.cos(a)*r,.035+Math.sin(a)*r+.09*t*t,1.38+t*2.7);
  if(i<100&&j<10){const n=i*11+j;tailIdx.push(n,n+1,n+11,n+1,n+12,n+11);}
 }
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tailPos,3));tg.setIndex(tailIdx);tg.computeVertexNormals();const tail=mesh(tg,dark,exterior);tail.userData.part='tail';
 const finShape=new THREE.Shape();finShape.moveTo(1.06,.07);finShape.quadraticCurveTo(1.31,.17,1.43,.48);finShape.quadraticCurveTo(1.53,.50,1.52,.29);finShape.quadraticCurveTo(1.52,.16,1.79,.07);finShape.lineTo(1.06,.07);
 const fg=new THREE.ExtrudeGeometry(finShape,{depth:.035,bevelEnabled:true,bevelThickness:.014,bevelSize:.015,bevelSegments:3,steps:1,curveSegments:24});fg.rotateY(-Math.PI/2);fg.translate(.017,0,0);mesh(fg,dark,exterior).userData.part='tail';
 // Interpretive cartilaginous framework; no claim of specimen-level accuracy.
 const cartilage=new THREE.MeshStandardMaterial({color:'#668e80',roughness:.5});
 const centra=new THREE.MeshStandardMaterial({color:'#b8c7b4',roughness:.6});
 tube([[0,.015,-1.1],[0,.025,0],[0,.025,1.4],[0,.05,2.4],[.04,.07,3.8]],.028,cartilage,skeleton,80);
 for(let i=0;i<49;i++){const z=-.83+i*.077;const b=mesh(new THREE.SphereGeometry(.038,12,8),centra,skeleton);b.position.set(0,.035,z);b.scale.set(i<28?1.5:.8,1,.8);}
 const skull=mesh(new THREE.SphereGeometry(1,32,20),cartilage,skeleton);skull.position.set(0,.018,-.97);skull.scale.set(.31,.095,.28);
 for(const sign of [-1,1]){
  tube([[sign*.18,0,-.56],[sign*.45,0,-.4],[sign*.58,0,.02],[sign*.4,0,.51]],.044,centra,skeleton);
  for(let i=0;i<39;i++){
   const t=i/38,x=sign*(.75+2.55*Math.sin(t*Math.PI*.92)),[f,b]=section(x),z=f+(b-f)*(.1+.8*t);
   const startZ=-.6+t*1.67;
   const points=[[sign*.27,0,startZ],[sign*.65,.01,startZ*.8],[x*.72,.025,z*.94],[x,.025,z]];
   const ray=tube(points,.011,cartilage,skeleton,24);deform.push(ray);
  }
 }
 // Move secondary anatomy into its matching dissection component.
 for(const child of [...exterior.children]){if(child instanceof THREE.Mesh){const id=child.userData.part;const z=child.position.z;const component=id==='tail'?'tail':id==='gills'?'ventral':id==='cephalic'||id==='mouth'||z<-.8?'head':child.geometry.type==='TubeGeometry'?'ventral':'tail';components[component].add(child);}}
 skeleton.traverse(o=>{if(o instanceof THREE.Mesh){o.userData.part='skeleton';o.userData.component='skeleton';}});
 for(const m of deform){m.userData.rest=(m.geometry.attributes.position.array as Float32Array).slice();}
 for(const g of Object.values(components))g.traverse(o=>{if(o instanceof THREE.Mesh&&o.material!==skin){const mat=o.material as THREE.MeshStandardMaterial;const fresh=mat.clone();if(mat.map===dermis)applySkin(fresh);o.material=fresh;}});
 let frame=0,previousTime=NaN;
 function animate(time:number){
  if(time===previousTime)return;previousTime=time;
  for(const m of deform){if(m.parent===skeleton&&!skeleton.visible)continue;const p=m.geometry.attributes.position,rest=m.userData.rest as Float32Array;for(let i=0;i<p.count;i++){const x=rest[i*3],z=rest[i*3+2];p.setY(i,rest[i*3+1]+swimOffset(x,z,time));}p.needsUpdate=true;if(frame%2===0)m.geometry.computeVertexNormals();}
  root.position.y=.025*Math.sin(time*.72)*(1-explosion);frame++;
 }
 function setExplosion(value:number){explosion=value;for(const id of Object.keys(components))components[id].position.copy(offsets[id]).multiplyScalar(value);skeleton.visible=value>.025;skeleton.scale.setScalar(.995);}
 function highlight(component:string|null){for(const [id,group] of Object.entries(components))group.traverse(o=>{if(o instanceof THREE.Mesh){const mat=o.material as THREE.MeshStandardMaterial;if(mat.emissive){mat.emissive.set(id===component?'#286f61':'#000000');mat.emissiveIntensity=id===component?.12:0;}}});}
 function getComponent(object:THREE.Object3D){let o:THREE.Object3D|null=object;while(o&&o!==root){if(o.userData.component)return o.userData.component as string;o=o.parent;}return null;}
 function componentCenter(id:string){const group=id==='skeleton'?skeleton:components[id];return group?new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()):new THREE.Vector3();}
 function isolate(id:string|null){for(const [key,g] of Object.entries(components))g.visible=!id||key===id;skeleton.visible=explosion>.025&&(!id||id==='skeleton');}
 return {root,animate,setExplosion,highlight,getComponent,componentCenter,isolate,components,exterior,skeleton,dispose(){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});grain.dispose();dermis.dispose();}};
}
