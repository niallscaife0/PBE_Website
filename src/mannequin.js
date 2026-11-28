import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
// Three stylized silhouettes, not anatomical definitions of gender.
const profiles={male:{shoulder:.235,waist:.143,hip:.174,chest:.19,depth:.118,limb:1.04},female:{shoulder:.205,waist:.122,hip:.199,chest:.169,depth:.128,limb:.93},nonbinary:{shoulder:.218,waist:.151,hip:.188,chest:.181,depth:.121,limb:1}};
export function makeMannequin(scene){
 const root=new T.Group();scene.add(root);
 const shell=new T.MeshStandardMaterial({color:0xe9e5db,roughness:.43,metalness:.015});
 const joint=new T.MeshStandardMaterial({color:0xd3cfc5,roughness:.55});
 const pieces=[],v=(x,y,z)=>new T.Vector3(x,y,z);
 function mesh(g,m=shell){const o=new T.Mesh(g,m);root.add(o);o.castShadow=o.receiveShadow=true;pieces.push(o);return o;}
 function oval(x,y,z,sx,sy,sz,m=shell){const o=mesh(new T.SphereGeometry(1,32,24),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o;}
 // Smooth surface of elliptical cross-sections, interpolated without angular seams.
 function surface(rows){const curve=new T.CatmullRomCurve3(rows.map(r=>v(r[0],r[1],r[2])));const center=new T.CatmullRomCurve3(rows.map(r=>v(r[0],r[3]||0,0)));const p=[],ix=[],n=48,k=36;for(let i=0;i<=n;i++){const r=curve.getPoint(i/n),c=center.getPoint(i/n);for(let j=0;j<=k;j++){const a=j/k*2*Math.PI;p.push(Math.max(.0001,r.y)*Math.cos(a),r.x,c.y+Math.max(.0001,r.z)*Math.sin(a));}}for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,b=a+k+1;ix.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;}
 function segment(a,b,profile){const o=mesh(surface(profile));pose(o,a,b);return o;}
 function pose(o,a,b){const d=b.clone().sub(a);o.position.copy(a);o.scale.y=d.length();o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());}
 const upperProfile=[[0,.065,.060],[.15,.079,.069],[.44,.073,.064],[.79,.051,.047],[1,.048,.045]];
 const lowerProfile=[[0,.048,.045],[.20,.059,.051],[.55,.046,.039],[.90,.029,.026],[1,.029,.026]];
 const thighProfile=[[0,.087,.085],[.19,.104,.096],[.48,.091,.081],[.84,.063,.058],[1,.055,.052]];
 const calfProfile=[[0,.055,.052],[.22,.071,.064],[.45,.066,.059],[.85,.034,.033],[1,.032,.031]];
 const head=oval(0,1.71,-.005,.112,.147,.105); // smooth, anonymous face
 const neck=oval(0,1.55,0,.063,.093,.063);
 const chest=mesh(new T.BufferGeometry());
 const shoulder=v(-.235,1.46,0),rightShoulder=v(.235,1.46,0);
 const leftJoint=oval(0,0,0,.072,.076,.071),rightJoint=oval(0,0,0,.072,.076,.071);
 const elbow=oval(0,0,0,.049,.049,.047,joint),rightElbow=oval(0,0,0,.049,.049,.047,joint);
 const hand=oval(0,0,0,.042,.083,.026),rightHand=oval(0,0,0,.042,.083,.026);
 const upper=segment(shoulder,v(-.3,1.15,0),upperProfile),lower=segment(v(-.3,1.15,0),v(-.3,.88,0),lowerProfile);
 const ru=segment(rightShoulder,v(.28,1.15,0),upperProfile),rl=segment(v(.28,1.15,0),v(.28,.88,0),lowerProfile);
 const legs=[-1,1].map(s=>({s,thigh:segment(v(s*.1,.92,0),v(s*.12,.51,0),thighProfile),calf:segment(v(s*.12,.51,0),v(s*.13,.09,0),calfProfile),knee:oval(0,0,0,.055,.056,.053,joint),foot:oval(0,0,0,.06,.058,.13)}));
 const marker=new T.Mesh(new T.SphereGeometry(.055,16,12),new T.MeshBasicMaterial({color:0xa78ee2,transparent:true,opacity:.8,depthTest:false}));root.add(marker);marker.renderOrder=5;
 let current='';
 function setVariant(name){if(name===current)return;current=name;const p=profiles[name]||profiles.nonbinary;
 chest.geometry.dispose();chest.geometry=surface([[.84,.025,.025],[.89,p.hip*.86,.10],[1.00,p.hip,.126],[1.10,p.hip*.83,.113],[1.19,p.waist,.095],[1.30,p.chest,p.depth,-.018],[1.39,p.chest*1.04,p.depth,-.022],[1.46,p.shoulder*.91,.091],[1.51,.115,.071],[1.55,.055,.052]]);
 shoulder.x=-p.shoulder;rightShoulder.x=p.shoulder;leftJoint.position.copy(shoulder);rightJoint.position.copy(rightShoulder);
 for(const o of [upper,lower,ru,rl]){o.scale.x=o.scale.z=p.limb;}
 const re=v(p.shoulder+.04,1.16,.025),rw=v(p.shoulder+.045,.89,.01);rightElbow.position.copy(re);rightHand.position.copy(rw).add(v(0,-.045,0));pose(ru,rightShoulder,re);pose(rl,re,rw);
 for(const l of legs){const h=v(l.s*p.hip*.59,.93,0),k=v(l.s*.12,.51,.015),a=v(l.s*.13,.09,0);pose(l.thigh,h,k);pose(l.calf,k,a);l.thigh.scale.x=l.thigh.scale.z=p.limb;l.calf.scale.x=l.calf.scale.z=p.limb;l.knee.position.copy(k);l.foot.position.copy(a).add(v(0,-.032,-.055));}
 }

// Procedural gait: phase advances by actual distance, not by key presses.
// Two-link leg IK preserves thigh/shin lengths; swing foot lifts, stance foot stays low.
function walk(phase,amount){
 const p=profiles[current]||profiles.nonbinary;
 for(const l of legs){
  const q=((phase/(2*Math.PI)+(l.s===1?.5:0))%1+1)%1;
  // 60% stance, 40% swing. Forward is local -Z, independent of camera.
  const stance=q<.6,u=stance?q/.6:(q-.6)/.4;
  const stride=.23*amount;
  const z=stance?-stride+2*stride*u:stride*Math.cos(Math.PI*u);
  const lift=stance?0:.10*amount*Math.sin(Math.PI*u)**1.4;
  const h=v(l.s*p.hip*.59,.93,0);
  const ankle=v(l.s*.13,.09+lift,z);
  const d=ankle.clone().sub(h),dist=Math.min(.859,Math.max(.05,d.length()));
  const axis=d.normalize(),a=.425,b=.435;
  ankle.copy(h).addScaledVector(axis,dist);
  const along=(a*a-b*b+dist*dist)/(2*dist);
  const bend=v(0,0,-1);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  const knee=h.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  pose(l.thigh,h,knee);pose(l.calf,knee,ankle);l.knee.position.copy(knee);
  const pitch=amount*(stance?(u<.18?.16*(1-u/.18):u>.76?-.27*(u-.76)/.24:0):-.27*Math.cos(Math.PI*u));
  l.foot.rotation.x=pitch;
  const footOffset=v(0,-.032,-.055).applyAxisAngle(v(1,0,0),pitch);
  l.foot.position.copy(ankle).add(footOffset);
  l.foot.position.y=Math.max(l.foot.position.y,Math.sqrt((.058*Math.cos(pitch))**2+(.13*Math.sin(pitch))**2));
 }
}
 function update(local){const delta=local.clone().sub(shoulder),len=Math.min(.59,Math.max(.09,delta.length()));const dir=delta.lengthSq()>1e-8?delta.normalize():v(0,-1,0);hand.position.copy(shoulder).addScaledVector(dir,len);const mid=shoulder.clone().add(hand.position).multiplyScalar(.5);const bend=v(0,-1,.3);bend.addScaledVector(dir,-bend.dot(dir));if(bend.lengthSq()<1e-8)bend.set(1,0,0);bend.normalize();mid.addScaledVector(bend,Math.sqrt(Math.max(0,.30*.30-len*len/4)));elbow.position.copy(mid);pose(upper,shoulder,mid);pose(lower,mid,hand.position);hand.quaternion.setFromUnitVectors(v(0,1,0),hand.position.clone().sub(mid).normalize());marker.position.copy(hand.position);root.updateMatrixWorld(true);return hand.getWorldPosition(new T.Vector3());}
 setVariant('male');return {root,hand,chest,pieces,update,shoulder,setVariant,marker,walk};
}