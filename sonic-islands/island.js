'use strict';
const T=THREE,PI=Math.PI,tau=2*PI,$=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const small=matchMedia('(pointer:coarse), (max-width:760px)').matches;
let seed=8703;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.15:1.5));
document.body.appendChild(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.075,470);
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();
scene.fog=new T.FogExp2(0x80d9ff,.0092);
scene.add(new T.HemisphereLight(0xfffaff,0x8291ce,.74));
const sun=new T.DirectionalLight(0xffefce,.74);
sun.position.set(-48,85,48);scene.add(sun);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
sun.castShadow=true;
sun.shadow.mapSize.setScalar(small?1024:2048);
Object.assign(sun.shadow.camera,{left:-83,right:83,top:83,bottom:-83,near:1,far:215});
sun.shadow.normalBias=.08;sun.shadow.bias=-.00025;
const group=(parent,x=0,y=0,z=0)=>{
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
};
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,20,14),stud=new T.CylinderGeometry(1,1,1,10);
const materials=new Map();
function material(c){
  if(c.isMaterial)return c;
  if(!materials.has(c))materials.set(c,typeof c==='string'?new T.MeshBasicMaterial({color:c}):new T.MeshPhongMaterial({color:c,shininess:31,specular:0x22263a}));
  return materials.get(c);
}
function mesh(p,geo,c,x,y,z,w=1,h=w,d=w){
  const m=new T.Mesh(geo,material(c));p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
}
const box=(p,c,...v)=>mesh(p,cube,c,...v);
const ball=(p,c,...v)=>mesh(p,orb,c,...v);
const cyl=(p,c,x,y,z,r,h)=>mesh(p,stud,c,x,y,z,r,h,r);
const sky=mesh(scene,new T.SphereGeometry(350,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;void main(){
    vec3 n=normalize(v);float h=smoothstep(-.12,.78,n.y);
    vec3 c=mix(vec3(.61,.94,1.),vec3(.018,.29,.99),pow(h,.64));
    float d=max(0.,dot(n,normalize(vec3(-.6,.54,-1.))));
    gl_FragColor=vec4(c+vec3(1.,.86,.55)*(.32*pow(d,15.)+.95*pow(d,1200.)),1.);
  }`
}),0,0,0);
const sea=mesh(scene,new T.PlaneGeometry(610,610),new T.ShaderMaterial({
  uniforms:{t:{value:0}},
  vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:`uniform float t;varying vec3 p;
  void main(){
    vec2 q=p.xz;
    float a=sin(q.x*.43+sin(q.y+t)+t)*.5+.5;
    float w=sin(q.y*3.1+sin(q.x*.67+t*.9)+t*2.)*.5+.5;
    vec3 c=mix(vec3(.01,.48,.92),vec3(.06,.91,.91),a*.3+w*.13+.45);
    c+=smoothstep(.89,.99,w*a)*.63;
    gl_FragColor=vec4(mix(c,vec3(.56,.87,1.),smoothstep(45.,185.,distance(cameraPosition,p))),1.);
  }`
}),0,0,0);
sea.rotation.x=-PI/2;
const scenery=group(scene);
const grass=0x43b51a,leaf=0x29ae35,deep=0x068252,sand=0xffcc67;
const florals=[0xff3459,0xffc319,0xed4ad9,0xfffdeb];
// Height samples are shared by the brick terrain, camera and movement.
const cells=new Map(),tile=4;
const key=(i,j)=>i*1000+j;
function floorAt(x,z){return cells.get(key(Math.round(x/tile),Math.round(z/tile)))?.y||0}
function land(x,z){
  let y=0;
  if((x/18)**2+((z-36)/19)**2<=1)y=6;
  if(Math.abs(x)<=4&&z>=6&&z<=36)y=6;
  if((x/23)**2+((z-5)/12)**2<=1)y=6;
  if(Math.abs(x)<=8&&z>=-36&&z<=0)y=6;
  for(const s of [-1,1]){
    const u=x*s;
    if(((u-43)/19)**2+((z-19)/25)**2<1)y=4;
    if(((u-42)/23)**2+((z+24)/21)**2<1)y=8;
    if(u>=14&&u<=44&&Math.abs(z-32)<=2)y=5;
    if(u>=16&&u<=44&&Math.abs(z-4)<=2)y=5;
    if(u>=12&&u<=27&&z>=-16&&z<=0)y=16;
    if(u>=16&&u<=22&&z>=-12&&z<=0)y=6;
    if(u>=48&&u<=55&&z>=12&&z<=23)y=10;
  }
  if((x/29)**2+((z+44)/16)**2<1)y=10;
  if((x/12)**2+((z+49)/10)**2<1)y=17;
  return y;
}
for(let i=-16;i<=16;i++)for(let j=-15;j<=14;j++){
  const x=i*tile,z=j*tile,y=land(x,z);
  if(y)cells.set(key(i,j),{x,z,y});
}
for(const {x,z,y} of cells.values()){
  const base=Math.min(...[[4,0],[-4,0],[0,4],[0,-4]].map(([a,b])=>floorAt(x+a,z+b)));
  const shore=base===0&&y===4;
  const path=Math.abs(x)<=4&&z>=-32&&z<50||z===4||z===32;
  const surface=shore?sand:path?0x76c922:rand()>.5?grass:0x21a826;
  box(scenery,surface,x,y-.28,z,4,.56,4);
  if(base<y){
    box(scenery,0x168639,x,y-.68,z,4,.32,4);
    for(let h=y-1.84,k=0;h>=base-1;h-=2,k++){
      for(const a of [-1,1])for(const b of [-1,1]){
        const dark=((x+z)/2+k+(a+b)/2)%2===0;
        box(scenery,dark?0xa04718:0xe07b2a,x+a,h,z+b,2,2,2);
      }
    }
  }
  if(path||rand()<.31)for(const a of [-1,1])for(const b of [-1,1])cyl(scenery,surface,x+a,y+.046,z+b,.36,.1);
}
function palm(x,z,h){
  const y=floorAt(x,z),p=group(scenery,x,y,z);
  p.rotation.y=rand()*tau;
  for(let i=0;i<8;i++){
    const block=cyl(p,i%2?0xb9581a:0xe88c36,i*i*.014,(i+.5)*h/8,0,.45-i*.017,h/8+.05);
    block.rotation.z=-i*.035;
  }
  const top=group(p,.87,h,0);
  for(let i=0;i<10;i++){
    const frond=group(top);frond.rotation.y=i*2.4;
    frond.rotation.x=i%2?-.25:.16;
    for(let j=0;j<4;j++){
      const col=[deep,leaf,0x72ce0c,0x30ae1c][i%4];
      const seg=box(frond,col,0,.37*j-.145*j*j,.53+j*.98,1.36-j*.19,.25,1.28);
      seg.rotation.x=j*.27-.34;
      if(j===1)cyl(frond,col,0,.4,1.55,.24,.16);
    }
  }
  for(let i=0;i<3;i++)ball(top,0xb3441a,Math.cos(i*2)*.55,-.45,Math.sin(i*2)*.55,.45);
}
function flower(x,z,h,color){
  const p=group(scenery,x,floorAt(x,z),z);
  p.scale.setScalar(h);
  p.rotation.y=rand()*2-1;
  cyl(p,deep,0,.49,0,.056,1);
  for(const s of [-1,1])box(p,leaf,s*.18,.36,0,.38,.11,.15).rotation.z=s*.5;
  for(let i=0;i<8;i++){
    const a=i*PI/4;box(p,color,.31*Math.sin(a),1+.31*Math.cos(a),0,.19,.37,.14).rotation.z=-a;
  }
  cyl(p,0x793810,0,1,.027,.24,.22).rotation.x=PI/2;
}
for(const [x,z,h] of [[-7,31,7],[9,28,8],[-12,42,9],[13,40,7],[-9,10,7],[12,10,6],[-21,-4,9],[20,-3,8],[-5,-24,7],[7,-30,9]])palm(x,z,h);
for(const {x,y,z} of cells.values()){
  if((Math.abs(x)<=22&&z<=0&&z>=-12)||Math.abs(x)<7||Math.abs(z-4)<3||Math.abs(z-32)<2||y===1)continue;
  if(rand()<.11&&Math.abs(x)>28)palm(x,z,5+rand()*6);
  if(rand()<.31){
    for(let j=0;j<3;j++)flower(x+rand()*2-1,z+rand()*2-1,.67+rand()*.8,florals[(j+Math.floor(rand()*4))%4]);
  }
}
for(const s of [-1,1])for(let i=0;i<5;i++)flower(s*(3.6+i*.8),35+Math.sin(i)*1.5,1.2+rand(),florals[i%4]);
// The two curtains conceal recessed jewel chambers at water level.
const falls=[];
const waterfall=material('#30d8ff'),foam=material('#81ecff');
for(const m of [waterfall,foam]){m.transparent=true;m.depthWrite=false}
const crystal=new T.OctahedronGeometry(1);

for(const s of [-1,1]){
  const x=18*s;
  for(let j=0;j<12;j++){
    const strip=box(scene,j%3?waterfall:foam,x-4.4+j*.8,8.14,2.28+rand()*.3,.83,16,.64);
    falls.push(strip);
  }
  for(let j=0;j<22;j++)ball(scenery,0xe8ffff,x+rand()*10-5,6.24,3+rand(),.65+rand()*.73,.56,.87);
  box(scenery,0x28ccff,x,16.05,-6,9.5,.18,16);
  box(scenery,0x2e438c,x,15.45,-6,8.1,1,16);
  box(scenery,0x217d97,x,6.08,-6,7.98,.16,15.5);
  for(let i=0;i<32;i++){
    const px=x+(i%2?1:-1)*(3.55-rand()*.75),z=1.4-rand()*14;
    const height=1+rand()*2;
    mesh(scenery,crystal,i%3?'#48faff':'#e880ff',px,i%4?6.5:14.6,z,.57,height,.52).rotation.z=rand()-.5;
  }
  for(let i=0;i<8;i++)addCaveLight(x-3.5+i,-13.7);

}
function addCaveLight(x,z){
  box(scenery,0x453483,x,10.45,z,1,9,.34);
  mesh(scenery,crystal,'#99ecff',x,10.4+Math.sin(x*2),z+.32,.26,.83,.23);
}
const droplets=Array.from({length:90},(_,i)=>[18*(i%2?1:-1)+rand()*9-4.5,rand()*10,2.85+rand()*.33]);
const spray=new T.InstancedMesh(cube,material('#e8ffff'),droplets.length);
scene.add(spray);
const scratch=new T.Object3D();
function flow(t){
  droplets.forEach(([x,y,z],i)=>{
    scratch.position.set(x,16-((t*11+y)%10),z);scratch.scale.set(.105,.25+i%6*.27,.12);
    scratch.updateMatrix();spray.setMatrixAt(i,scratch.matrix);
  });
  spray.instanceMatrix.needsUpdate=true;
  sea.material.uniforms.t.value=t;
  const near=Math.abs(Math.abs(pos.x)-18)<6&&pos.z<5&&pos.z>-16&&pos.y<15;
  waterfall.opacity=foam.opacity=near?.14:.95;

}
for(let i=0;i<32;i++){
  const a=i*2.4,d=89+rand()*46,h=9+rand()*40;
  const x=Math.sin(a)*d,z=Math.cos(a)*d;
  cyl(scenery,0x266fb9,x,h/2-1,z,6+rand()*6,h);
  cyl(scenery,0x45ad53,x,h-.75,z,7,1.6);
  const cloud=group(scenery,x,20+rand()*45,z);
  for(let j=0;j<6;j++)ball(cloud,'#ffffff',j*3,rand()*3,0,5,rand()*5+2,4);
}
const sails=[];
for(const [x,z] of [[-38,14],[42,-23],[0,-48]]){
  const y=floorAt(x,z);
  for(let i=0;i<6;i++)cyl(scenery,i%2?0xf4f8ff:0xeb2545,x,y+1.15+i*2.3,z,3-i*.19,2.3);
  const rotor=group(scene,x,y+12,z+2.55);sails.push(rotor);
  for(let i=0;i<4;i++){
    const arm=group(rotor);arm.rotation.z=i*PI/2;
    box(arm,0xffbd1a,0,3,0,.31,6,.26);
    box(arm,0xfffcf3,.72,4.6,0,1.39,4.4,.21);
    box(arm,0xe52937,.72,6.42,0,1.42,.6,.25);
  }
  ball(rotor,0xe43227,0,0,.18,.86);
}
// A full turn around the loop shifts the runner onto the exit lane.
const loops=[];
function track(x,y,z,r,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  function point(a,lift=0){
    const u=(r-lift)*Math.sin(a),v=3*(.5-a/tau);
    return new T.Vector3(x+u*c+v*s,y+r-(r-lift)*Math.cos(a),z-u*s+v*c);
  }
  loops.push({x,y,z,r,angle,point});
  for(let i=0;i<64;i++){
    const a=i*tau/64,p=point(a);
    const joint=group(scenery,p.x,p.y,p.z);joint.rotation.y=angle;
    const strip=group(joint);strip.rotation.z=a;
    const w=tau*r/64+.125;
    box(strip,i%2?0xb4531b:0xf48a22,0,-.76,0,w,1.12,4.8);
    box(strip,0x77d71a,0,-.13,0,w,.27,4.8);
    for(const side of [-1,1]){
      box(strip,i%2?0xcc2420:0xff4b19,0,-.62,side*2.52,w,1.52,.33);
      box(strip,0xffcb20,0,-.21,side*2.715,w,.19,.11);
      if(i%2===0)cyl(strip,0x71d51b,0,.05,side*1.5,.2,.13);
    }
  }
}
track(0,6,6,8.3,.22);
track(-40,8,-22,7,-.61);
const springs=[];
function spring(x,z){
  const y=floorAt(x,z);
  springs.push({x,y,z});
  for(let j=0;j<4;j++)cyl(scenery,j%2?0x12448e:0xeeeeff,x,y+.17+j*.18,z,j===0?1.85:1.3,.18);
  cyl(scenery,0xef2031,x,y+.91,z,1.93,.37);
  cyl(scenery,0xffce1e,x,y+1.125,z,1.56,.08);
  for(let j=0;j<5;j++)box(scenery,0xfff9e9,x,y+1.192,z,.34,.06,2.1).rotation.y=j*PI/5;
}
for(const p of [[-11,36],[12,36],[-10,0],[10,0],[40,7],[-44,31],[0,-32],[40,-9]])spring(...p);
const gems=[
  [0,24,6,'פסגת הלולאה',0x00f9ff],
  [-18,7.4,-7,'מערת המפל',0xff3d84],
  [18,7.4,-7,'המערה הנסתרת',0xff9531],
  [42,9.4,-18,'טחנת הרוח',0x92ff23],
  [-40,23.5,-22,'לולאת השקיעה',0xffdc19],
  [0,18.5,-44,'פסגת העננים',0xc058ff],
  [52,11.4,16,'מפרץ הדקלים',0xeafffe]
];
const goodies=[];
const hoop=new T.TorusGeometry(.53,.115,6,20);
const gold=new T.MeshPhongMaterial({color:0xffbc06,emissive:0x8a3900,specular:0xffffaa,shininess:15});
function addRing(x,y,z){
  if(goodies.some(g=>g.home.distanceToSquared(new T.Vector3(x,y,z))<2))return;
  const m=mesh(scene,hoop,gold,x,y,z);
  goodies.push({m,home:m.position.clone(),timer:0});
}
for(const l of loops)for(let j=1;j<18;j++){
  if(j===9)continue;
  const p=l.point(j*tau/18,1.34);
  addRing(p.x,p.y,p.z);
}
for(const [x,z,dx,dz,n] of [[0,32,0,-3,26],[-48,32,3,0,33],[-49,4,3,0,34],[42,29,0,-3,17],[-40,27,0,-3,17],[-39,-25,3,-1,27],[-18,10,0,-3,6],[18,10,0,-3,6]]){
  for(let j=0;j<n;j++)addRing(x+j*dx,floorAt(x+j*dx,z+j*dz)+1.37,z+j*dz);
}
const crystalGeo=new T.OctahedronGeometry(1);
const jewels=gems.map(([x,y,z,name,color],id)=>{
  const m=mesh(scene,crystalGeo,new T.MeshPhongMaterial({color,emissive:new T.Color(color).multiplyScalar(.38),flatShading:true}),x,y,z,.96,1.31,.96);
  const halo=mesh(m,hoop,'#ffffff',0,0,0,2.4,2.4,.42);halo.rotation.x=1.35;
  const el=document.createElement('i');el.style.setProperty('--jewel','#'+color.toString(16).padStart(6,'0'));$('stones').append(el);
  return {m,el,id,name,home:m.position.clone(),found:false};
});
// One instanced draw per shape keeps decorative studs and foliage cheap.
const focusPoint=new T.Vector3();
// Cut a camera sightline through nearby cliffs and loop pieces.
function sightline(shader){
  shader.uniforms.focusPoint={value:focusPoint};
  shader.vertexShader='varying vec3 world;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nworld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 world; uniform vec3 focusPoint;\n'+shader.fragmentShader.replace('void main() {',`void main() {
    vec3 ray=focusPoint-cameraPosition;
    vec3 p=world-cameraPosition;
    float f=dot(ray,p)/max(.1,dot(ray,ray));
    if(f<.98 && world.y>focusPoint.y-1.65 && length(p-ray*f)<min(3.3,length(ray)*.32))discard;
  `);
}
const batches=new Map();
scenery.updateMatrixWorld(true);
scenery.traverse(o=>{
  if(!o.isMesh)return;
  const k=o.geometry.uuid+o.material.type;
  if(!batches.has(k))batches.set(k,[]);
  batches.get(k).push(o);
});
for(const list of batches.values()){
  const geo=list[0].geometry;
  const mat=list[0].material.clone();mat.color.setHex(0xffffff);
  mat.onBeforeCompile=sightline;
  const batch=new T.InstancedMesh(geo===orb?new T.SphereGeometry(1,8,5):geo,mat,list.length);
  list.forEach((o,i)=>{batch.setMatrixAt(i,o.matrixWorld);batch.setColorAt(i,o.material.color)});
  batch.receiveShadow=true;batch.castShadow=!mat.isMeshBasicMaterial;
  scene.add(batch);
}
scene.remove(scenery);batches.clear();scenery.clear();
