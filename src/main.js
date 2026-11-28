import * as P from './physics.js';
const $=id=>document.getElementById(id);
const canvas=$('projection'),ctx=canvas.getContext('2d');
const state={connected:false,powered:false,x:.5,y:.5,field:true,bodyX:1.15,bodyZ:2.1,yaw:0};
let scene=null,lastStatus='',last=performance.now(),acc=0;
function gesture(){return scene?.sample()??{x:state.x,y:state.y,active:state.x>=0&&state.x<=1&&state.y>=0&&state.y<=1};}
function setGesture(x,y){state.x=Math.max(-.35,Math.min(1.35,x));state.y=Math.max(-.35,Math.min(1.35,y));$('x').value=state.x;$('y').value=state.y;}
function toggle(k){state[k]=!state[k];if(!state.connected||!state.powered)P.reset();updateButtons();}
function updateButtons(){$('connect').textContent=state.connected?'Débrancher le câble':'Brancher le câble';$('power').textContent=state.powered?'Éteindre le projecteur':'Allumer le projecteur';$('connect').setAttribute('aria-pressed',state.connected);$('power').setAttribute('aria-pressed',state.powered);}
$('connect').onclick=()=>toggle('connected');$('power').onclick=()=>toggle('powered');
$('reset').onclick=()=>{Object.assign(state,{connected:false,powered:false,field:true,bodyX:1.15,bodyZ:2.1,yaw:0});setGesture(.5,.5);$('yaw').value=0;scene?.resetCamera();$('field').checked=true;P.reset();updateButtons();};
$('field').onchange=e=>state.field=e.target.checked;$('x').oninput=e=>setGesture(+e.target.value,state.y);$('y').oninput=e=>setGesture(state.x,+e.target.value);
function frame(t){acc=Math.min(.1,acc+(t-last)/1000);last=t;const ready=state.connected&&state.powered;const g=gesture(),detected=ready&&g.active;P.input(g.x*639,(1-g.y)*479,detected);while(acc>=1/60){if(ready)P.step();acc-=1/60;}if(ready)P.draw(ctx);else{ctx.fillStyle='#000';ctx.fillRect(0,0,640,480);}const status=!state.powered?'Projecteur éteint.':!state.connected?'Projecteur allumé — aucun signal.':detected?'Geste détecté — perturbation locale.':P.settled()?'Au repos — entre dans le champ.':'Hors du champ — retour progressif au repos.';if(status!==lastStatus){$('status').textContent=status;lastStatus=status;}$('bodyX').value=state.bodyX;$('bodyZ').value=state.bodyZ;scene?.render();requestAnimationFrame(frame);}
$('yaw').oninput=e=>state.yaw=+e.target.value*Math.PI/180;$('viewReset').onclick=()=>scene?.resetCamera();$('bodyX').oninput=e=>state.bodyX=+e.target.value;$('bodyZ').oninput=e=>state.bodyZ=+e.target.value;updateButtons();requestAnimationFrame(frame);
import('./scene.js').then(m=>{scene=m.makeScene($('stage'),canvas,state,setGesture,toggle);$('fallback').hidden=true;}).catch(e=>{$('fallback').textContent='3D indisponible : utilise les curseurs et la projection en vue directe.';document.querySelector('details').open=true;console.error(e);});
