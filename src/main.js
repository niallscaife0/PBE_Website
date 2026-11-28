import * as P from './physics.js';
const $=id=>document.getElementById(id);
const canvas=$('projection'),ctx=canvas.getContext('2d');
const state={connected:false,powered:false,x:.5,y:.5,field:true,bodyX:1.15,bodyZ:2.1,yaw:0,variant:'male',touchMode:'gesture',detected:false};
let scene=null,lastStatus='',last=performance.now(),acc=0;
function gesture(){let sample;try{sample=scene?.sample();}catch(e){show3DError(e);scene=null;}return sample??{x:state.x,y:state.y,active:state.x>=0&&state.x<=1&&state.y>=0&&state.y<=1};}
function setGesture(x,y){state.x=Math.max(-.35,Math.min(1.35,x));state.y=Math.max(-.35,Math.min(1.35,y));$('x').value=state.x;$('y').value=state.y;}
function toggle(k){state[k]=!state[k];if(!state.connected||!state.powered)P.reset();updateButtons();}
function updateButtons(){$('connect').textContent=state.connected?'Débrancher':'Brancher';$('power').textContent=state.powered?'Éteindre':'Allumer';$('connect').setAttribute('aria-pressed',state.connected);$('power').setAttribute('aria-pressed',state.powered);}
$('connect').onclick=()=>{toggle('connected');$('stage').focus();};$('power').onclick=()=>{toggle('powered');$('stage').focus();};
$('reset').onclick=()=>{Object.assign(state,{connected:false,powered:false,field:true,bodyX:1.15,bodyZ:2.1,yaw:0,touchMode:'gesture'});updateMode();setGesture(.5,.5);keys.clear();touchKeys.clear();vx=vz=0;$('yaw').value=0;scene?.resetCamera();scene?.resetWalk?.();$('field').checked=true;P.reset();updateButtons();};
$('field').onchange=e=>state.field=e.target.checked;$('x').oninput=e=>setGesture(+e.target.value,state.y);$('y').oninput=e=>setGesture(state.x,+e.target.value);
function frame(t){const dt=Math.min(.05,(t-last)/1000);acc=Math.min(.1,acc+(t-last)/1000);last=t;drive(dt);const ready=state.connected&&state.powered;const g=gesture(),detected=ready&&g.active;state.detected=detected;P.input(g.x*639,(1-g.y)*479,detected);while(acc>=1/60){if(ready)P.step();acc-=1/60;}if(ready)P.draw(ctx);else{ctx.fillStyle='#000';ctx.fillRect(0,0,640,480);}const status=!state.connected?'Commence par brancher le boîtier.':!state.powered?'Allume le projecteur.':detected?'Bouge ton bras et observe la projection.':P.settled()?'Approche-toi du capteur.':'Hors du champ — retour au repos.';if(status!==lastStatus){$('status').textContent=status;lastStatus=status;}$('bodyX').value=state.bodyX;$('bodyZ').value=state.bodyZ;$('yaw').value=state.yaw*180/Math.PI;try{scene?.render(dt);}catch(e){console.error('Scene render:',e);show3DError(e);scene=null;}requestAnimationFrame(frame);}
$('yaw').oninput=e=>state.yaw=+e.target.value*Math.PI/180;$('viewReset').onclick=()=>scene?.resetCamera();$('bodyX').oninput=e=>state.bodyX=+e.target.value;$('bodyZ').oninput=e=>state.bodyZ=+e.target.value;const keys=new Set(),touchKeys=new Set();let vx=0,vz=0;
const allowed=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR']);
function editing(e){return e.target instanceof Element&&e.target.closest('input,select,textarea,button,[contenteditable=true]');}
window.addEventListener('keydown',e=>{if(editing(e)||e.ctrlKey||e.metaKey||e.altKey||!allowed.has(e.code))return;e.preventDefault();keys.add(e.code);if(e.code==='KeyR'){setGesture(.5,.5);state.yaw=0;}});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();touchKeys.clear();vx=vz=0;});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();touchKeys.clear();vx=vz=0;}});
const pressed=(...codes)=>codes.some(k=>keys.has(k)||touchKeys.has(k));
function drive(dt){const x=Number(pressed('KeyD','ArrowRight'))-Number(pressed('KeyA','ArrowLeft')),z=Number(pressed('KeyW','ArrowUp'))-Number(pressed('KeyS','ArrowDown'));const f=1-Math.exp(-dt*12);vx+=(x-vx)*f;vz+=(z-vz)*f;if(Math.abs(vx)+Math.abs(vz)>.002)scene?.moveBody(vx,vz,dt);const turn=(Math.abs(vx)+Math.abs(vz)<.025)?Number(pressed('KeyE'))-Number(pressed('KeyQ')):0;state.yaw=((state.yaw+turn*dt*1.9+Math.PI*3)%(Math.PI*2))-Math.PI;}
$('variant').onchange=e=>state.variant=e.target.value;
const coarse=matchMedia('(pointer: coarse)');
function updateMode(){const camera=state.touchMode==='camera';$('gestureMode').setAttribute('aria-pressed',String(!camera));$('cameraMode').setAttribute('aria-pressed',String(camera));$('modeHint').textContent=camera?(coarse.matches?'Glisse pour tourner autour de la scène.':'Glisser : tourner · Molette : zoomer'):(coarse.matches?'Flèches : corps · Glisser : bras':'ZQSD ou flèches : corps · Glisser : bras');$('touchControls').classList.toggle('observing',camera);}
$('gestureMode').onclick=()=>{state.touchMode='gesture';updateMode();$('stage').focus();};
$('cameraMode').onclick=()=>{state.touchMode='camera';updateMode();$('stage').focus();};
$('stage').tabIndex=0;
coarse.addEventListener('change',updateMode);updateMode();
for(const [button,panel] of [['helpToggle','helpPanel'],['settingsToggle','settingsPanel']]){$(button).onclick=()=>{const open=$(panel).hidden;for(const [b,p] of [['helpToggle','helpPanel'],['settingsToggle','settingsPanel']]){$(p).hidden=true;$(b).setAttribute('aria-expanded','false');}$(panel).hidden=!open;$(button).setAttribute('aria-expanded',String(open));};}
$('zoomIn').onclick=()=>scene?.adjustZoom(1.2);$('zoomOut').onclick=()=>scene?.adjustZoom(1/1.2);
document.querySelectorAll('[data-move]').forEach(button=>{const code=button.dataset.move;button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);touchKeys.add(code);});for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>touchKeys.delete(code));button.addEventListener('click',e=>{if(e.detail!==0)return;const x=code==='ArrowRight'?1:code==='ArrowLeft'?-1:0,z=code==='ArrowUp'?1:code==='ArrowDown'?-1:0;if(x||z)scene?.moveBody(x,z,.12);else state.yaw=((state.yaw+(code==='KeyE'?.16:-.16)+Math.PI*3)%(2*Math.PI))-Math.PI;});});
function show3DError(e){const f=$('fallback');f.hidden=false;f.textContent='Scène 3D indisponible : '+(e?.message||'erreur de rendu')+'. Les commandes et la projection 2D restent accessibles.';$('settingsPanel').hidden=false;$('settingsToggle').setAttribute('aria-expanded','true');document.querySelectorAll('#settingsPanel details').forEach(d=>d.open=true);}
updateButtons();requestAnimationFrame(frame);
import('./scene.js?v=06walk').then(m=>{const candidate=m.makeScene($('stage'),canvas,state,setGesture,toggle);candidate.render(1/60);scene=candidate;$('fallback').hidden=true;}).catch(e=>{console.error(e);show3DError(e);});
