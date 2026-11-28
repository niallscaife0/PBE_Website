import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
export function makeMannequin(scene){
const root=new T.Group();scene.add(root);
const shell=new T.MeshStandardMaterial({color:0xe1dfd7,roughness:.48,metalness:.02}),joint=new T.MeshStandardMaterial({color:0xa9aaa6,roughness:.65}),accent=new T.MeshStandardMaterial({color:0xa78ee2,roughness:.55});
const pieces=[];
function ellipsoid(x,y,z,sx,sy,sz,m=shell){const o=new T.Mesh(new T.SphereGeometry(1,24,16),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;root.add(o);pieces.push(o);return o;}
function limb(a,b,r1,r2,m=shell){const o=new T.Mesh(new T.CylinderGeometry(r2,r1,1,20),m);root.add(o);o.castShadow=true;pieces.push(o);pose(o,a,b);return o;}
function pose(o,a,b){const d=b.clone().sub(a);o.position.copy(a).add(b).multiplyScalar(.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
const v=(x,y,z)=>new T.Vector3(x,y,z);
ellipsoid(0,1.72,0,.115,.155,.105);ellipsoid(0,1.54,0,.065,.09,.06);
const chest=ellipsoid(0,1.35,0,.225,.245,.125);ellipsoid(0,1.12,0,.15,.17,.105);ellipsoid(0,.96,0,.18,.15,.125);
for(const s of [-1,1]){ellipsoid(s*.105,.91,0,.09,.09,.09,joint);limb(v(s*.105,.91,0),v(s*.12,.51,.015),.095,.06);ellipsoid(s*.12,.51,.015,.065,.065,.065,joint);limb(v(s*.12,.51,.015),v(s*.13,.09,0),.065,.038);ellipsoid(s*.13,.065,-.055,.065,.065,.14);}
ellipsoid(.23,1.46,0,.08,.08,.08,joint);limb(v(.23,1.46,0),v(.27,1.16,.025),.067,.047);ellipsoid(.27,1.16,.025,.048,.048,.048,joint);limb(v(.27,1.16,.025),v(.27,.91,.01),.05,.033);ellipsoid(.27,.86,.01,.04,.075,.025);
const shoulder=v(-.23,1.46,0), elbow=ellipsoid(-.35,1.25,0,.052,.052,.052,joint);ellipsoid(-.23,1.46,0,.08,.08,.08,joint);
const hand=ellipsoid(-.45,1.25,-.28,.055,.085,.035,accent),upper=limb(shoulder,elbow.position,.067,.05),lower=limb(elbow.position,hand.position,.05,.033);
function update(local){const delta=local.clone().sub(shoulder);const len=Math.min(.59,Math.max(.09,delta.length()));const dir=delta.normalize();hand.position.copy(shoulder).addScaledVector(dir,len);const mid=shoulder.clone().add(hand.position).multiplyScalar(.5);const bend=new T.Vector3(0,-1,.3);bend.addScaledVector(dir,-bend.dot(dir)).normalize();mid.addScaledVector(bend,Math.sqrt(Math.max(0,.30*.30-len*len/4)));elbow.position.copy(mid);pose(upper,shoulder,mid);pose(lower,mid,hand.position);root.updateMatrixWorld(true);return hand.getWorldPosition(new T.Vector3());}
return {root,hand,chest,pieces,update,shoulder};
}