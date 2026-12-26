import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createIcons,Pause,Play,RotateCcw,ArrowUpRight,X,Info,Scissors,Combine,Focus,ArrowLeft,FlipVertical2} from 'lucide';
import {createManta,swimOffset} from './model';
import {anatomy,sources} from './data';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/libre-caslon-display/400.css';
import './style.css';
const icon=(name:string)=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<main class="experience">
 <div id="canvas-container" tabindex="0" role="img" aria-label="3D manta ray. Drag to rotate, scroll to zoom, click a part to inspect. Arrow keys rotate; plus and minus zoom."></div>
 <header><a class="brand" href="./" aria-label="Mantaray home"><svg viewBox="0 0 60 30" aria-hidden="true"><path d="M1 8 C10 -1 15 12 29 13 C43 12 49 -1 59 8 C45 4 40 22 30 28 C20 22 15 4 1 8Z"/></svg><span>MANTARAY</span></a><div class="species"><h1>Giant manta ray</h1><p>Mobula birostris</p></div></header>
 <button id="about-open" class="round about-button" aria-label="About this model">${icon('info')}</button>
 <button id="tour-start" aria-controls="tour">Guided tour</button>
 <section id="tour" class="inspector" aria-label="Follow the water" hidden>
  <div class="inspector-top">FOLLOW THE WATER <button id="tour-exit">Exit tour</button></div>
  <div id="tour-step"></div>
  <h2 id="tour-title"></h2>
  <p id="tour-copy"></p>
  <div class="tour-actions">
   <button id="tour-back">Back</button>
   <button id="tour-next" class="primary">Next</button>
  </div>
 </section>
 <div id="hotspots" aria-label="Explore anatomy">${[{id:'fins',label:'Pectoral fins',component:'right'},{id:'mouth',label:'Head and mouth',component:'head'},{id:'tail',label:'Tail and dorsal fin',component:'tail'},{id:'skeleton',label:'Cartilage framework',component:'skeleton'}].map(p=>`<button class="hotspot" data-part="${p.id}" data-component="${p.component}" aria-label="Inspect ${p.label}"><span></span><b>${p.label}</b></button>`).join('')}</div>
 <section id="inspector" class="inspector" aria-label="Selected structure" hidden><div class="inspector-top"><span id="detail-category">EXTERNAL ANATOMY</span><button id="close-detail" class="small-round" aria-label="Close anatomy detail">${icon('x')}</button></div><h2 id="detail-title"></h2><p id="detail-copy"></p><div class="inspect-actions"><button id="focus-part">${icon('focus')}<span>Isolate part</span></button><button id="flip">${icon('flip-vertical-2')}<span>Other side</span></button></div></section>
 <div class="bottom"><p id="dissection-caption" hidden>Exploded anatomy <span>·</span> Select a structure to investigate</p><div class="toolbar"><button id="dissect" class="primary" aria-pressed="false">${icon('scissors')}<span>Dissect</span></button><button id="play-pause" class="round" aria-label="Pause swimming" title="Pause swimming">${icon('pause')}</button><button id="reset" class="round" aria-label="Reset view" title="Reset view">${icon('rotate-ccw')}</button></div><p class="gesture" id="gesture">Drag to rotate <span>·</span> Click a part to explore</p></div>
 <div id="live-status" class="sr-only" aria-live="polite"></div>
 <div class="loading" id="loading"><div class="loading-mark"></div><p>Preparing your specimen</p></div>
 </main>
 <dialog id="about"><div class="about-top"><span>ABOUT THE SPECIMEN</span><button id="about-close" class="round" aria-label="Close about this model">${icon('x')}</button></div><h2>An anatomy of flight.</h2><p>Explore the form of the giant manta ray. Rotate the animal, select a structure, or use Dissect to separate its external anatomy and reveal the supporting cartilage.</p><h3>A reference-informed reconstruction</h3><p>The animal is an artist-built educational model, not a specimen scan. Dissection is an exploded view of anatomical regions, not a simulation of surgical cuts. The cartilage framework is schematic. Internal organs and microscopic filter plates are not reconstructed.</p><h3>Sources & further reading</h3>${sources.map(s=>`<a class="source" href="${s.url}" target="_blank" rel="noopener noreferrer"><span><strong>${s.name}</strong><small>${s.title}</small></span>${icon('arrow-up-right')}</a>`).join('')}<h3>Keyboard & touch</h3><p>Tab to a hotspot and press Enter to inspect it. With the model focused, use arrow keys to rotate and + / − to zoom. In Guided tour, use Back and Next or the left and right arrows with a tour button focused. Finish or press Escape to return to your view. Press Escape to close a detail or leave isolation. On a touch screen, drag to rotate and pinch to zoom.</p><p class="credit">MANTARAY · An interactive natural history study.</p></dialog>`;
const icons={Pause,Play,RotateCcw,ArrowUpRight,X,Info,Scissors,Combine,Focus,ArrowLeft,FlipVertical2};const refreshIcons=()=>createIcons({icons,attrs:{'stroke-width':1.5}});refreshIcons();
const $=<T extends HTMLElement>(s:string)=>document.querySelector<T>(s)!;
const about=$<HTMLDialogElement>('#about');$('#about-open').addEventListener('click',()=>about.showModal());$('#about-close').addEventListener('click',()=>about.close());about.addEventListener('click',e=>{if(e.target===about){const r=about.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)about.close();}});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');const container=$('#canvas-container');
let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch{ $('#loading').innerHTML='<h2>The 3D view is unavailable.</h2><p>Enable hardware acceleration or try a browser with WebGL support.</p>';$('#tour-start').setAttribute('disabled','');$('#dissect').setAttribute('disabled','');$('#play-pause').setAttribute('disabled','');$('#reset').setAttribute('disabled','');throw new Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;container.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(33,1,.1,80);const pmrem=new THREE.PMREMGenerator(renderer),environment=new RoomEnvironment(),env=pmrem.fromScene(environment,.04);scene.environment=env.texture;scene.environmentIntensity=.32;environment.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xffffff,0xadb6b0,1.3));const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(-3,7,-4);scene.add(key);const rim=new THREE.DirectionalLight(0xdde5e5,1.6);rim.position.set(5,3,4);scene.add(rim);
const manta=createManta();scene.add(manta.root);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.enablePan=false;controls.minDistance=1.6;controls.maxDistance=23;controls.rotateSpeed=.55;controls.zoomSpeed=.7;
const defaultTarget=new THREE.Vector3(0,0,.5),defaultDirection=new THREE.Vector3(-3.4,6.3,-7.8).normalize();let exploded=false,explosion=0,playing=!reduced.matches,time=1.8,selected:string|null=null,selectedComponent:string|null=null,isolated=false,visible=true,contextLost=false;
let cameraTween:{from:THREE.Vector3;to:THREE.Vector3;targetFrom:THREE.Vector3;targetTo:THREE.Vector3;t:number}|null=null;
const status=(s:string)=>{$('#live-status').textContent=s;};
function fitDistance(){return container.clientWidth/container.clientHeight<.85?17:container.clientWidth/container.clientHeight<1.15?13:10.6;}
function moveCamera(target:THREE.Vector3,position:THREE.Vector3,instant=false){if(instant||reduced.matches){controls.target.copy(target);camera.position.copy(position);cameraTween=null;controls.update();return;}cameraTween={from:camera.position.clone(),to:position,targetFrom:controls.target.clone(),targetTo:target,t:0};}
function overview(instant=false){const d=fitDistance()*(exploded?1.32:1);moveCamera(defaultTarget.clone(),defaultDirection.clone().multiplyScalar(d).add(defaultTarget),instant);}
overview(true);
function updatePause(){const b=$<HTMLButtonElement>('#play-pause');b.innerHTML=icon(playing?'pause':'play');b.setAttribute('aria-label',playing?'Pause swimming':'Play swimming');b.title=playing?'Pause swimming':'Play swimming';b.disabled=exploded;refreshIcons();}
$('#play-pause').addEventListener('click',()=>{playing=!playing;updatePause();});updatePause();
reduced.addEventListener('change',e=>{if(e.matches){playing=false;updatePause();
 if(cameraTween)moveCamera(cameraTween.targetTo,cameraTween.to,true);}});
function clearSelection(){if(isolated){isolated=false;manta.isolate(null);overview();}selected=selectedComponent=null;manta.highlight(null);$('#inspector').hidden=true;$('#focus-part').innerHTML=icon('focus')+'<span>Isolate part</span>';refreshIcons();}
function choose(id:string,component:string){const p=anatomy.find(a=>a.id===id);if(!p&&id!=='skeleton')return;if(isolated){isolated=false;manta.isolate(null);overview();}selected=id;selectedComponent=component;$('#inspector').hidden=false;$('#detail-title').textContent=p?.title??'Cartilage framework';$('#detail-copy').textContent=p?.description??'Mantas are cartilaginous fish. A vertebral column and supporting fin cartilages form a light, flexible framework. This simplified reconstruction illustrates the central axis and radiating fin supports; it is not a specimen-specific skeletal scan.';$('#detail-category').textContent=id==='skeleton'?'SCHEMATIC INTERNAL ANATOMY':'EXTERNAL ANATOMY';$('#focus-part').innerHTML=icon('focus')+'<span>Isolate part</span>';manta.highlight(component);refreshIcons();status(`Selected ${p?.title??'cartilage framework'}`);}
$('#close-detail').addEventListener('click',clearSelection);
$('#focus-part').addEventListener('click',()=>{if(!selectedComponent)return;isolated=!isolated;manta.isolate(isolated?selectedComponent:null);if(isolated){const target=manta.componentCenter(selectedComponent);const object=selectedComponent==='skeleton'?manta.skeleton:manta.components[selectedComponent];const size=new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());const d=Math.max(size.length()*.95,3.0)*(container.clientWidth<650?1.3:1);moveCamera(target,camera.position.clone().sub(controls.target).normalize().multiplyScalar(d).add(target));}else overview();$('#focus-part').innerHTML=icon(isolated?'arrow-left':'focus')+`<span>${isolated?'Show all parts':'Isolate part'}</span>`;refreshIcons();status(isolated?'Selected structure isolated':'All structures visible');});
$('#flip').addEventListener('click',()=>{const v=camera.position.clone();v.y=controls.target.y-(v.y-controls.target.y);if(Math.abs(v.y-controls.target.y)<1)v.y=controls.target.y-3;moveCamera(controls.target.clone(),v);});
function toggleDissection(){exploded=!exploded;clearSelection();manta.isolate(null);const b=$('#dissect');b.innerHTML=icon(exploded?'combine':'scissors')+`<span>${exploded?'Reassemble':'Dissect'}</span>`;b.setAttribute('aria-pressed',String(exploded));$('#dissection-caption').hidden=!exploded;$('#gesture').innerHTML=exploded?'Drag to rotate <span>·</span> Click a structure to explore':'Drag to rotate <span>·</span> Click a part to explore';overview();updatePause();status(exploded?'Dissection opened. Select a separated structure.':'Manta reassembled.');}
$('#dissect').addEventListener('click',toggleDissection);
$('#reset').addEventListener('click',()=>{if(exploded)toggleDissection();clearSelection();overview();});
controls.addEventListener('start',()=>{cameraTween=null;});
// Keep the explorer selection and playback intact while the tour owns the scene.
const stops = [
 {id:'cephalic',component:'head',direction:[-1.35,.65,-2.5]},
 {id:'mouth',component:'head',direction:[0,-.18,-2.85]},
 {id:'gills',component:'ventral',direction:[.55,-3.5,-1.3]}
] as const;
const tour = $('#tour');
const next = $('#tour-next');
const back = $<HTMLButtonElement>('#tour-back');
let returnView: {position:THREE.Vector3; target:THREE.Vector3} | null = null;
let step = 0;

function showStop(index:number){
 const stop = stops[index];
 if(!stop)return;
 step = index;
 const part = anatomy.find(p=>p.id===stop.id)!;
 const progress = `Stop ${step+1} of ${stops.length}`;
 $('#tour-step').textContent = progress;
 $('#tour-title').textContent = part.title;
 $('#tour-copy').textContent = part.description;
 back.disabled = step===0;
 next.textContent = step===stops.length-1 ? 'Finish' : 'Next';
 tour.scrollTop = 0;
 if(back.disabled && document.activeElement===back)next.focus();
 manta.highlight(stop.component);
 const target = new THREE.Vector3(...part.anchor);
 const offset = new THREE.Vector3(...stop.direction);
 offset.multiplyScalar(Math.max(1,container.clientHeight/container.clientWidth));
 moveCamera(target,offset.add(target));
 status(`${progress}. ${part.title}. ${part.description}`);
}

$('#tour-start').addEventListener('click',()=>{
 returnView = {position:camera.position.clone(),target:controls.target.clone()};
 $('.experience').classList.add('touring');
 tour.hidden = false;
 manta.isolate(null);
 showStop(0);
 next.focus();
});

function exitTour(){
 if(!returnView)return;
 const {position,target} = returnView;
 returnView = null;
 tour.hidden = true;
 $('.experience').classList.remove('touring');
 manta.highlight(selectedComponent);
 manta.isolate(isolated ? selectedComponent : null);
 // Flush residual orbit inertia before restoring the exact saved pose.
 controls.enableDamping = false;
 controls.update();
 controls.enableDamping = true;
 moveCamera(target,position,true);
 $('#tour-start').focus();
 status('Tour closed. Previous view restored.');
}

$('#tour-exit').addEventListener('click',exitTour);
back.addEventListener('click',()=>showStop(step-1));
next.addEventListener('click',()=>step===stops.length-1 ? exitTour() : showStop(step+1));
tour.addEventListener('keydown',e=>{
 if(e.altKey || e.ctrlKey || e.metaKey)return;
 if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
  e.preventDefault();
  showStop(step+(e.key==='ArrowRight'?1:-1));
 }
});

const hotspotPoints:Record<string,[number,number,number]>={fins:[2.1,.12,.38],mouth:[0,.19,-1.2],tail:[.04,.08,2.7],skeleton:[.34,.1,.1]};
const hotspots=[...document.querySelectorAll<HTMLButtonElement>('.hotspot')];hotspots.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.part!,b.dataset.component!)));
const raycaster=new THREE.Raycaster();let down={x:0,y:0};const pointer=new THREE.Vector2();
function intersect(e:PointerEvent){const r=container.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);const objects:THREE.Object3D[]=[];manta.root.traverseVisible(o=>{if(o instanceof THREE.Mesh)objects.push(o);});return raycaster.intersectObjects(objects,false)[0];}
renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointerup',e=>{if(returnView||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)return;const hit=intersect(e);if(hit){const component=manta.getComponent(hit.object);let id=hit.object.userData.part;if(!id)id=component==='head'?'cephalic':component==='ventral'?'gills':'skin';if(component)choose(id,component);}else clearSelection();});
let hoverFrame=0;renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons||hoverFrame)return;hoverFrame=requestAnimationFrame(()=>{container.style.cursor=intersect(e)?'pointer':'grab';hoverFrame=0;});});
container.addEventListener('keydown',e=>{const spherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));if(e.key==='ArrowLeft')spherical.theta-=.1;else if(e.key==='ArrowRight')spherical.theta+=.1;else if(e.key==='ArrowUp')spherical.phi=Math.max(.1,spherical.phi-.1);else if(e.key==='ArrowDown')spherical.phi=Math.min(Math.PI-.1,spherical.phi+.1);else if(e.key==='+'||e.key==='=')spherical.radius=Math.max(controls.minDistance,spherical.radius*.9);else if(e.key==='-')spherical.radius=Math.min(controls.maxDistance,spherical.radius*1.1);else return;e.preventDefault();cameraTween=null;camera.position.copy(new THREE.Vector3().setFromSpherical(spherical).add(controls.target));});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!about.open){if(returnView)exitTour();else clearSelection();}});
// Resize immediately before drawing. Changing the WebGL buffer after a
// frame would leave a blank specimen when the mobile card changes height.
let previousWidth=window.innerWidth;
function fitCanvas(){
 const w=container.clientWidth,h=container.clientHeight;
 if(!w||!h)return;
 if(renderer.domElement.clientWidth===w && renderer.domElement.clientHeight===h && camera.aspect===w/h)return;
 renderer.setSize(w,h);
 camera.aspect=w/h;
 camera.updateProjectionMatrix();
 if(Math.abs(window.innerWidth-previousWidth)>150&&!isolated&&!returnView)overview(true);
 previousWidth=window.innerWidth;
}
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;});renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;status('3D rendering interrupted. Waiting for graphics context.');});renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;status('3D rendering restored.');});
const anchor=new THREE.Vector3();let last=performance.now(),frameId=0;
function render(now:number){frameId=requestAnimationFrame(render);const dt=Math.min((now-last)/1000,.05);last=now;if(!visible||contextLost)return;fitCanvas();const target=exploded&&!returnView?1:0;explosion=reduced.matches?target:THREE.MathUtils.damp(explosion,target,3.5,dt);if(Math.abs(explosion-target)<.001)explosion=target;manta.setExplosion(explosion);if(isolated&&!returnView)manta.isolate(selectedComponent);if(!returnView&&playing&&!exploded&&explosion<.01)time+=dt;manta.animate(returnView?1.8:time*(1-explosion)+1.8*explosion);
 if(cameraTween){cameraTween.t=Math.min(1,cameraTween.t+dt/1.1);const t=cameraTween.t,e=t*t*t*(t*(t*6-15)+10);camera.position.lerpVectors(cameraTween.from,cameraTween.to,e);controls.target.lerpVectors(cameraTween.targetFrom,cameraTween.targetTo,e);if(t===1)cameraTween=null;}controls.update();manta.root.updateMatrixWorld(true);
 for(const b of hotspots){const id=b.dataset.part!,component=b.dataset.component!;if((id==='skeleton'&&explosion<.6)||isolated){b.hidden=true;continue;}anchor.set(...hotspotPoints[id]);anchor.y+=swimOffset(anchor.x,anchor.z,time*(1-explosion)+1.8*explosion);const group=component==='skeleton'?manta.skeleton:manta.components[component];group.localToWorld(anchor);anchor.project(camera);const x=(anchor.x*.5+.5)*container.clientWidth,y=(-anchor.y*.5+.5)*container.clientHeight;b.hidden=anchor.z>1||x<30||x>container.clientWidth-30||y<160||y>container.clientHeight-125;b.style.transform=`translate(${x}px,${y}px)`;b.classList.toggle('chosen',id===selected);}
 renderer.render(scene,camera);
}
frameId=requestAnimationFrame(render);$('#loading').remove();
window.addEventListener('pagehide',()=>{cancelAnimationFrame(frameId);cancelAnimationFrame(hoverFrame);controls.dispose();manta.dispose();env.dispose();renderer.dispose();},{once:true});
