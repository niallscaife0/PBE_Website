import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {makeMannequin} from './mannequin.js?v=06walk';
export function makeScene(host,canvas,state,setGesture,toggle){
const scene=new T.Scene();scene.background=new T.Color(0x252928);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;host.appendChild(renderer.domElement);
const cam=new T.OrthographicCamera(-5,5,3,-3,.1,100);cam.position.set(7,5.5,8);cam.lookAt(0,1.3,-.4);
scene.add(new T.HemisphereLight(0xffffff,0x646d69,2.1));const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(3,8,5);scene.add(sun);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:20});sun.shadow.bias=-.0005;
const mat=(c)=>new T.MeshStandardMaterial({color:c,roughness:.8});
const gray=mat(0x969b98),dark=mat(0x404645),green=mat(0x369c80),white=mat(0xb7bbb4);
function mesh(geo,m,x,y,z){const o=new T.Mesh(geo,m);o.position.set(x,y,z);scene.add(o);o.castShadow=true;o.receiveShadow=true;return o;}
function box(w,h,d,m,x,y,z){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z);}
function ball(r,m,x,y,z){return mesh(new T.SphereGeometry(r,20,12),m,x,y,z);}
function link(a,b,r,m){const o=mesh(new T.CylinderGeometry(r,r,1,12),m,0,0,0);updateLink(o,a,b);return o;}
function updateLink(o,a,b){const v=new T.Vector3().subVectors(b,a);o.position.copy(a).add(b).multiplyScalar(.5);o.scale.y=v.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
const V=(x,y,z)=>new T.Vector3(x,y,z);
box(8,.08,6,mat(0x454b48),0,-.04,0);box(4.25,2.79,.12,white,0,1.395,-2.9);
const screenTex=new T.CanvasTexture(canvas);screenTex.colorSpace=T.SRGBColorSpace;screenTex.minFilter=T.LinearFilter;
const screen=mesh(new T.PlaneGeometry(2.64,1.98),new T.MeshBasicMaterial({map:screenTex}),0,1.45,-2.827);
const laminate=document.createElement('canvas');laminate.width=256;laminate.height=128;const lc=laminate.getContext('2d');lc.fillStyle='#c9b99a';lc.fillRect(0,0,256,128);for(let i=0;i<130;i++){lc.strokeStyle=i%2?'#bba98b55':'#e8dbc455';lc.beginPath();lc.moveTo(0,i);lc.lineTo(256,i+Math.sin(i)*2);lc.stroke();}const wood=new T.CanvasTexture(laminate);wood.colorSpace=T.SRGBColorSpace;const top=new T.MeshStandardMaterial({map:wood,roughness:.7});box(2.6,.065,1.2,top,-1.7,.95,.8);const steel=new T.MeshStandardMaterial({color:0x858b8e,metalness:.35,roughness:.48});for(const x of [-2.85,-.55])for(const z of [.3,1.3]){mesh(new T.CylinderGeometry(.035,.035,.92,16),steel,x,.46,z);box(.10,.035,.10,dark,x,.02,z);}box(2.3,.055,.055,steel,-1.7,.80,.3);box(2.3,.055,.055,steel,-1.7,.80,1.3);
const projector=box(.85,.25,.65,white,-2.35,1.11,.75);for(let i=0;i<9;i++)box(.025,.11,.008,dark,-2.69+i*.045,1.11,1.079);const lens=mesh(new T.CylinderGeometry(.13,.13,.06,24),mat(0x242729),-2.35,1.19,.40);lens.rotation.x=Math.PI/2;
const powerButton=ball(.052,mat(0x369c80),-2.12,1.25,.9);
const device=box(.65,.27,.54,mat(0x343938),-1.1,1.12,.8);box(.63,.018,.52,mat(0x505654),-1.1,1.265,.8);box(.32,.11,.025,dark,-1.1,1.16,1.08);
const plug=box(.14,.11,.18,gray,-1.5,1.04,1.27);
let cable=null;function cableUpdate(){if(cable){scene.remove(cable);cable.geometry.dispose();}const end=state.connected?V(-1.94,1.12,.96):V(-1.5,1.04,1.27);plug.position.copy(end);const curve=new T.CatmullRomCurve3([V(-1.42,1.12,.93),V(-1.55,1.04,1.22),V(-1.8,1.04,1.25),end]);cable=mesh(new T.TubeGeometry(curve,20,.025,8,false),dark,0,0,0);}
let oldConnected=null;
const beamGeo=new T.BufferGeometry();const o=V(-2.35,1.19,.4),corners=[V(-1.32,.46,-2.82),V(1.32,.46,-2.82),V(1.32,2.44,-2.82),V(-1.32,2.44,-2.82)];const verts=[];for(let i=0;i<4;i++)verts.push(...o.toArray(),...corners[i].toArray(),...corners[(i+1)%4].toArray());beamGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));const beam=mesh(beamGeo,new T.MeshBasicMaterial({color:0xb8edc9,transparent:true,opacity:.035,side:T.DoubleSide,depthWrite:false}),0,0,0);
const fieldGeo=new T.BufferGeometry();const fv=[];const origin=V(-1.1,1.16,1.08),fc=[V(-1.9,.45,2.7),V(.9,.45,2.7),V(.9,2.3,2.7),V(-1.9,2.3,2.7)];for(let i=0;i<4;i++)fv.push(...origin.toArray(),...fc[i].toArray(),...fc[(i+1)%4].toArray());fieldGeo.setAttribute('position',new T.Float32BufferAttribute(fv,3));const field=mesh(fieldGeo,new T.MeshBasicMaterial({color:0x42c8a4,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false}),0,0,0);const edges=new T.LineSegments(new T.EdgesGeometry(fieldGeo),new T.LineBasicMaterial({color:0x42c8a4,transparent:true,opacity:.6}));scene.add(edges);
const mannequin=makeMannequin(scene),{root,hand,chest,pieces}=mannequin;
const target=new T.Vector3(0,1.05,-.25);let az=Math.atan2(7,8.4),el=Math.atan2(4.2,Math.hypot(7,8.4)),zoom=1;
function cameraUpdate(){const r=11.8;cam.position.set(target.x+r*Math.sin(az)*Math.cos(el),target.y+r*Math.sin(el),target.z+r*Math.cos(az)*Math.cos(el));cam.lookAt(target);cam.zoom=zoom;cam.updateProjectionMatrix();cam.updateMatrixWorld();}
function resetCamera(){target.set(0,1.05,-.25);az=Math.atan2(7,8.4);el=Math.atan2(4.2,Math.hypot(7,8.4));zoom=1;cameraUpdate();}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ray=new T.Raycaster(),ndc=new T.Vector2(),hit=new T.Vector3(),ground=new T.Plane(new T.Vector3(0,1,0),0),dragPlane=new T.Plane();let drag=null,lastX=0,lastY=0,offset=new T.Vector3();
function cast(e){const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);}
function handUpdate(){mannequin.setVariant(state.variant);root.position.set(state.bodyX,0,state.bodyZ);root.rotation.y=state.yaw;root.updateMatrixWorld(true);return mannequin.update(V(mannequin.shoulder.x+(state.x-.5)*.95, .95+state.y*.75,-.28));}
function sample(){const p=handUpdate(),depth=p.z-1.08,t=depth/1.62;if(t<=0||t>1)return {x:0,y:0,active:false};const left=-1.1+(-1.9+1.1)*t,right=-1.1+(.9+1.1)*t,bottom=1.16+(.45-1.16)*t,top=1.16+(2.3-1.16)*t;const x=(p.x-left)/(right-left),y=(p.y-bottom)/(top-bottom);return {x,y,active:x>=0&&x<=1&&y>=0&&y<=1};}
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('pointerdown',e=>{if(drag||e.button>2)return;host.focus({preventScroll:true});cast(e);lastX=e.clientX;lastY=e.clientY;
const touch=e.pointerType==='touch';
if(e.button===2||e.button===1||state.touchMode==='camera')drag=e.shiftKey||e.button===1?'pan':'orbit';
else {const obj=ray.intersectObjects([plug,powerButton,projector,device])[0]?.object;
if(obj===powerButton||obj===projector){toggle('powered');return;}if(obj===plug||obj===device){toggle('connected');return;}drag='hand';}
renderer.domElement.setPointerCapture(e.pointerId);e.preventDefault();});
renderer.domElement.addEventListener('pointermove',e=>{const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
if(drag==='hand'){const factor=1.8/(Math.max(1,host.clientHeight)*zoom);const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion);const localRight=right.applyQuaternion(root.quaternion.clone().invert());const sign=localRight.x<0?-1:1;setGesture(state.x+dx*factor*sign,state.y-dy*factor);}
else if(drag==='orbit'){az=clamp(az-dx*.008,-1.45,1.45);el=clamp(el+dy*.008,.12,1.35);cameraUpdate();}
else if(drag==='pan'){const scale=5/(host.clientHeight*zoom);const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);target.addScaledVector(right,-dx*scale).addScaledVector(up,dy*scale);target.x=clamp(target.x,-3,3);target.y=clamp(target.y,0,3);target.z=clamp(target.z,-3,3);cameraUpdate();}
renderer.domElement.style.cursor=drag?'grabbing':'crosshair';});
for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,()=>drag=null);
function moveBody(horizontal,forward,dt){
 const right=new T.Vector3(Math.cos(az),0,-Math.sin(az)),front=new T.Vector3(-Math.sin(az),0,-Math.cos(az));
 const d=right.multiplyScalar(horizontal).addScaledVector(front,forward);if(d.lengthSq()>1)d.normalize();
 const nx=clamp(state.bodyX+d.x*dt*1.25,-.4,2.8),nz=clamp(state.bodyZ+d.z*dt*1.25,1.65,2.65);
 const dx=nx-state.bodyX,dz=nz-state.bodyZ;
 if(Math.hypot(dx,dz)>1e-5){
  const desired=Math.atan2(-dx,-dz);
  const error=Math.atan2(Math.sin(desired-state.yaw),Math.cos(desired-state.yaw));
  const turn=clamp(error,-dt*13,dt*13);
  state.yaw+=turn;
  // Turn toward the intended direction before taking a full stride.
  const advance=Math.max(0,Math.cos(error-turn));
  state.bodyX+=dx*advance;state.bodyZ+=dz*advance;
 }
}
let gaitPhase=0,gaitBlend=0,lastBodyX=state.bodyX,lastBodyZ=state.bodyZ;
function animateWalk(dt){
 const dx=state.bodyX-lastBodyX,dz=state.bodyZ-lastBodyZ;lastBodyX=state.bodyX;lastBodyZ=state.bodyZ;
 const distance=Math.hypot(dx,dz),speed=dt>0?distance/dt:0;
 if(distance>1e-5&&distance<.15)gaitPhase=(gaitPhase+distance/.77*2*Math.PI)%(2*Math.PI);
 const target=speed>.025&&distance<.15?Math.min(1,speed/.8):0;
 gaitBlend+=(target-gaitBlend)*(1-Math.exp(-dt*13));if(gaitBlend<.005)gaitBlend=0;
 mannequin.walk?.(gaitPhase,gaitBlend);
}
function resetWalk(){gaitPhase=gaitBlend=0;lastBodyX=state.bodyX;lastBodyZ=state.bodyZ;mannequin.walk?.(0,0);}
function adjustZoom(factor){zoom=clamp(zoom*factor,.55,2.5);cameraUpdate();}
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.55,2.5);cameraUpdate();},{passive:false});
resetCamera();
function resize(){const w=host.clientWidth,h=host.clientHeight;const half=Math.max(2.8,4.6*h/w);cam.left=-half*w/h;cam.right=half*w/h;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(host);resize();
return {sample,resetCamera,resetWalk,moveBody,adjustZoom,render(dt=1/60){if(oldConnected!==state.connected){cableUpdate();oldConnected=state.connected;}handUpdate();animateWalk(dt);field.visible=edges.visible=state.field;field.material.opacity=state.detected?.21:.09;screen.visible=state.powered&&state.connected;beam.visible=state.powered;powerButton.material.color.set(state.powered?0x8fff99:0x369c80);screenTex.needsUpdate=true;screen.castShadow=false;beam.castShadow=false;field.castShadow=false;renderer.render(scene,cam);}};
}
