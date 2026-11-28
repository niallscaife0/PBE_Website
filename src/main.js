import * as P from './physics.js';
const $=id=>document.getElementById(id);
const canvas=$('projection'),ctx=canvas.getContext('2d');
const state={connected:false,powered:false,x:-.15,y:.5,field:true};
let scene=null,lastStatus='',last=performance.now(),acc=0;
function active(){return state.connected&&state.powered&&state.x>=0&&state.x<=1&&state.y>=0&&state.y<=1}
function setGesture(x,y){state.x=Math.max(-.35,Math.min(1.35,x));state.y=Math.max(-.35,Math.min(1.35,y));$('x').value=state.x;$('y').value=state.y;}
function toggle(k){state[k]=!state[k];if(!state.connected||!state.powered)P.reset();updateButtons();}
function updateButtons(){$('connect').textContent=state.connected?'Débrancher le câble':'Brancher le câble';$('power').textContent=state.powered?'Éteindre le projecteur':'Allumer le projecteur';$('connect').setAttribute('aria-pressed',state.connected);$('power').setAttribute('aria-pressed',state.powered);}
$('connect').onclick=()=>toggle('connected');$('power').onclick=()=>toggle('powered');
$('reset').onclick=()=>{Object.assign(state,{connected:false,powered:false,field:true});setGesture(-.15,.5);$('field').checked=true;P.reset();updateButtons();};
$('field').onchange=e=>state.field=e.target.checked;$('x').oninput=e=>setGesture(+e.target.value,state.y);$('y').oninput=e=>setGesture(state.x,+e.target.value);
function frame(t){acc=Math.min(.1,acc+(t-last)/1000);last=t;const ready=state.connected&&state.powered;P.input(state.x*639,(1-state.y)*479,active());while(acc>=1/60){if(ready)P.step();acc-=1/60;}if(ready)P.draw(ctx);else{ctx.fillStyle='#000';ctx.fillRect(0,0,640,480);}const status=!state.powered?'Projecteur éteint.':!state.connected?'Projecteur allumé — aucun signal.':active()?'Geste détecté — perturbation locale.':P.settled()?'Au repos — entre dans le champ.':'Hors du champ — retour progressif au repos.';if(status!==lastStatus){$('status').textContent=status;lastStatus=status;}scene?.render();requestAnimationFrame(frame);}
updateButtons();requestAnimationFrame(frame);
import('./scene.js').then(m=>{scene=m.makeScene($('stage'),canvas,state,setGesture,toggle);$('fallback').hidden=true;}).catch(e=>{$('fallback').textContent='3D indisponible : utilise les curseurs et la projection en vue directe.';document.querySelector('details').open=true;console.error(e);});
