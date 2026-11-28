import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
export function makeScene(host,canvas,state,setGesture,toggle){
const scene=new T.Scene();scene.background=new T.Color(0x252928);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;host.appendChild(renderer.domElement);
const cam=new T.OrthographicCamera(-5,5,3,-3,.1,100);cam.position.set(7,5.5,8);cam.lookAt(0,1.3,-.4);
scene.add(new T.HemisphereLight(0xffffff,0x646d69,2.1));const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(3,8,5);scene.add(sun);
const mat=(c)=>new T.MeshStandardMaterial({color:c,roughness:.8});
const gray=mat(0x969b98),dark=mat(0x404645),green=mat(0x369c80),white=mat(0xb7bbb4);
function mesh(geo,m,x,y,z){const o=new T.Mesh(geo,m);o.position.set(x,y,z);scene.add(o);return o;}
function box(w,h,d,m,x,y,z){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z);}
function ball(r,m,x,y,z){return mesh(new T.SphereGeometry(r,20,12),m,x,y,z);}
function link(a,b,r,m){const o=mesh(new T.CylinderGeometry(r,r,1,12),m,0,0,0);updateLink(o,a,b);return o;}
function updateLink(o,a,b){const v=new T.Vector3().subVectors(b,a);o.position.copy(a).add(b).multiplyScalar(.5);o.scale.y=v.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
const V=(x,y,z)=>new T.Vector3(x,y,z);
box(8,.08,6,mat(0x454b48),0,-.04,0);box(5.8,3.8,.12,white,0,1.9,-2.9);
const screenTex=new T.CanvasTexture(canvas);screenTex.colorSpace=T.SRGBColorSpace;screenTex.minFilter=T.LinearFilter;
const screen=mesh(new T.PlaneGeometry(3.6,2.7),new T.MeshBasicMaterial({map:screenTex}),0,2,-2.827);
box(2.6,.12,1.2,dark,-1.7,.95,.8);for(const x of [-2.85,-.55])for(const z of [.3,1.3])box(.09,.95,.09,gray,x,.475,z);
const projector=box(.85,.34,.65,white,-2.35,1.18,.75);const lens=mesh(new T.CylinderGeometry(.13,.13,.06,24),mat(0x242729),-2.35,1.19,.40);lens.rotation.x=Math.PI/2;
const powerButton=ball(.075,green,-2.12,1.38,.9);
const device=box(.65,.27,.54,green,-1.1,1.15,.8);box(.32,.11,.025,dark,-1.1,1.16,1.08);
const plug=box(.14,.11,.18,gray,-1.5,1.04,1.27);
let cable=null;function cableUpdate(){if(cable){scene.remove(cable);cable.geometry.dispose();}const end=state.connected?V(-1.94,1.12,.96):V(-1.5,1.04,1.27);plug.position.copy(end);const curve=new T.CatmullRomCurve3([V(-1.42,1.12,.93),V(-1.55,1.04,1.22),V(-1.8,1.04,1.25),end]);cable=mesh(new T.TubeGeometry(curve,20,.025,8,false),dark,0,0,0);}
let oldConnected=null;
const beamGeo=new T.BufferGeometry();const o=V(-2.35,1.19,.4),corners=[V(-1.8,.65,-2.82),V(1.8,.65,-2.82),V(1.8,3.35,-2.82),V(-1.8,3.35,-2.82)];const verts=[];for(let i=0;i<4;i++)verts.push(...o.toArray(),...corners[i].toArray(),...corners[(i+1)%4].toArray());beamGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));const beam=mesh(beamGeo,new T.MeshBasicMaterial({color:0xb8edc9,transparent:true,opacity:.035,side:T.DoubleSide,depthWrite:false}),0,0,0);
const fieldGeo=new T.BufferGeometry();const fv=[];const origin=V(-1.1,1.16,1.08),fc=[V(-.7,.85,1.85),V(.5,.85,1.85),V(.5,1.95,1.85),V(-.7,1.95,1.85)];for(let i=0;i<4;i++)fv.push(...origin.toArray(),...fc[i].toArray(),...fc[(i+1)%4].toArray());fieldGeo.setAttribute('position',new T.Float32BufferAttribute(fv,3));const field=mesh(fieldGeo,new T.MeshBasicMaterial({color:0x42c8a4,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false}),0,0,0);const edges=new T.LineSegments(new T.EdgesGeometry(fieldGeo),new T.LineBasicMaterial({color:0x42c8a4,transparent:true,opacity:.6}));scene.add(edges);
const torso=V(1.15,1.23,1.95),shoulder=V(.85,1.55,1.95);ball(.18,gray,1.15,1.9,1.95);link(V(1.15,.93,1.95),V(1.15,1.61,1.95),.15,gray);link(V(1.08,.94,1.95),V(.93,.1,1.93),.085,gray);link(V(1.23,.94,1.95),V(1.43,.1,2.0),.085,gray);link(V(1.4,1.55,1.95),V(1.55,1.0,2.03),.07,gray);
const hand=ball(.095,mat(0x9e8ce0),0,1.4,1.85);const upper=link(shoulder,V(.6,1.3,1.95),.075,gray),lower=link(V(.6,1.3,1.95),hand.position,.065,gray);
function handUpdate(){hand.position.set(-.7+1.2*state.x,.85+1.1*state.y,1.85);const elbow=shoulder.clone().lerp(hand.position,.5);elbow.y-=.13;elbow.z+=.14;updateLink(upper,shoulder,elbow);updateLink(lower,elbow,hand.position);}
const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,0,1),-1.85),hit=new T.Vector3();let dragging=false;
function cast(e){const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);}
function move(e){cast(e);if(ray.ray.intersectPlane(plane,hit))setGesture((hit.x+.7)/1.2,(hit.y-.85)/1.1);}
renderer.domElement.addEventListener('pointerdown',e=>{cast(e);const hits=ray.intersectObjects([hand,plug,powerButton,projector,device]);if(!hits.length)return;const obj=hits[0].object;if(obj===hand){dragging=true;renderer.domElement.setPointerCapture(e.pointerId);move(e);}else if(obj===powerButton||obj===projector)toggle('powered');else if(obj===plug||obj===device)toggle('connected');});
renderer.domElement.addEventListener('pointermove',e=>{if(dragging)move(e);else{cast(e);renderer.domElement.style.cursor=ray.intersectObjects([hand,plug,powerButton,projector,device]).length?'pointer':'default';}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,()=>dragging=false);
function resize(){const w=host.clientWidth,h=host.clientHeight;const half=Math.max(2.8,4.6*h/w);cam.left=-half*w/h;cam.right=half*w/h;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(host);resize();
return {render(){if(oldConnected!==state.connected){cableUpdate();oldConnected=state.connected;}handUpdate();field.visible=edges.visible=state.field;screen.visible=state.powered&&state.connected;beam.visible=state.powered;powerButton.material.color.set(state.powered?0x8fff99:0x369c80);screenTex.needsUpdate=true;renderer.render(scene,cam);}};
}
