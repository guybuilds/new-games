'use strict';
// Free Roam's local Three.js renderer and camera conventions.
const T=THREE, PI=Math.PI, $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let seed=4242;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
document.body.append(renderer.domElement);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.06,650);
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();
scene.fog=new T.FogExp2(0x6375b2,.009);
scene.add(new T.HemisphereLight(0xfffaff,0x9ca6fa,.76));
const sun=new T.DirectionalLight(0xffeed7,.68);
sun.position.set(5,10,6);scene.add(sun);
const lowBall=new T.SphereGeometry(1,8,6);
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,18),cone=new T.ConeGeometry(1,1,16);
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
const mats=new Map();
function mesh(p,geo,c,x,y,z,w,h,d){
  if(!mats.has(c))mats.set(c,typeof c==='string'?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}));
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m;
}
const ball=(p,c,x,y,z,w,h=w,d=w)=>mesh(p,sphere,c,x,y,z,w,h,d);
const box=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
const tip=(p,c,x,y,z,w,h,d=w)=>mesh(p,cone,c,x,y,z,w,h,d);
function line(p,c,pts,r){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),16,r,8),c,0,0,0,1,1,1);
}
function star(p,x,y,z,r){
  const s=new T.Shape();
  for(let i=0;i<10;i++){
    let a=i*PI/5,l=i%2?.46:1;
    s[i?'lineTo':'moveTo'](Math.sin(a)*l,Math.cos(a)*l);
  }
  return mesh(p,new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false}),'#ffea70',x,y,z,r,r,r);
}
const sky=new T.Mesh(new T.SphereGeometry(480,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;void main(){
    vec3 n=normalize(v);float h=max(0.,n.y);
    vec3 c=mix(vec3(.55,.53,.82),vec3(.025,.047,.24),smoothstep(0.,.57,h));
    float a=h-.36-.07*sin(n.x*9.+n.z*4.);
    c+=vec3(.02,.47,.28)*exp(-abs(a)*12.)*(.7+.3*sin(n.x*56.));
    gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);
const moon=ball(sky,'#fff9cf',-115,116,-300,22);
moon.material.fog=false;
const stars=[];
for(let i=0;i<2100;i++)stars.push(rand()*600-300,rand()*260,rand()*600-300);
sky.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:1.6,sizeAttenuation:false,fog:false})));
const town=group(scene), snow=0x9ab5e4, bulbs=['#ff435e','#ffde52','#53ffe7','#ff91ea'];
box(town,0x627bb7,0,-.31,0,480,.5,480);
function pine(x,z,h,festive=false){
  const t=group(town,x,0,z);t.scale.setScalar(h);
  box(t,0x67394e,0,.12,0,.09,.24,.09);
  for(let i=0;i<4;i++){
    const r=.34-i*.057,y=.31+i*.163;
    tip(t,i%2?0x086654:0x0b544e,0,y,0,r,.42);
    tip(t,snow,0,y+.048,0,r*.92,.39);
    if(festive)for(let j=0;j<22;j++){
      const a=j*PI/11;
      ball(t,bulbs[(j+i)%4],Math.sin(a)*r*1.025,y-.17+.017*Math.cos(a*5),Math.cos(a)*r*1.025,.014);
    }
  }
  if(festive)star(t,0,1.04,0,.095);
}
pine(0,0,15,true);
const houses=[];
const colors=[0xbc324d,0x168e91,0x8451a4,0xdd6942];
for(const s of [-1,1]){
  for(const x of [10,29,39])pine(s*x,23,8);
  for(const z of [-22,-6,7,21])pine(34*s,z,7+rand()*4);
}
for(let i=0;i<110;i++){
  const a=rand()*2*PI,r=75+rand()*35;
  pine(r*Math.sin(a),r*Math.cos(a),5+rand()*17);
  if(i<42){
    const x=141*Math.sin(a),z=141*Math.cos(a),h=27+rand()*57;
    tip(town,0x777fc0,x,h*.4,z,38,h);
    tip(town,snow,x,h*.73,z,13,h*.35);
  }
}
for(const s of [-1,1])for(const z of [-16,0,16]){
  const g=group(town,10*s,0,z);
  box(g,0x39325e,0,2,0,.19,4,.19);
  box(g,'#ffdd81',0,4,0,.73,1,.73);
  tip(g,0x31304c,0,4.72,0,.77,.56);
  for(let i=0;i<6;i++)box(g,0xe53953,0,.6+i*.51,0,.21,.24,.21);
}
for(const s of [-1,1])for(let j=-24;j<=24;j++){
  const x=j*.54;
  ball(town,bulbs[(j+24)%4],x,6.7+.016*x*x,10*s,.114);
}
function gift(p,x,z,c){
  const g=group(p,x,0,z);
  box(g,c,0,.6,0,1.35,1.2,1.35);
  box(g,c,0,1.16,0,1.46,.27,1.46);
  for(const s of [-1,1]){
    box(g,'#ffde65',0,.66,0,s>0?.2:1.48,1.34,s>0?1.48:.2);
    mesh(g,new T.TorusGeometry(.235,.066,6,16),'#ffdb56',s*.2,1.54,0,1,.7,1).rotation.z=s*.55;
  }
  return g;
}
for(let i=0;i<14;i++)gift(town,4.9*Math.sin(i*2.1),4.9*Math.cos(i*2.1),colors[i%4]);
// Batch static scenery so the town costs a handful of draw calls.
for(let i=0;i<160;i++){
  const a=rand()*2*PI,r=6+rand()*14;
  ball(town,0x94a9ce,Math.sin(a)*r,.025,Math.cos(a)*r,rand()*.36+.04,.015,.14);
}
ball(town,0x5977a7,0,.01,0,6,.02,6);
town.updateMatrixWorld(true);
const batches=new Map();
town.traverse(m=>{
  if(!m.isMesh)return;
  const key=m.geometry.uuid+m.material.uuid;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(m);
});
for(const list of batches.values()){
  const batch=new T.InstancedMesh(list[0].geometry===sphere?lowBall:list[0].geometry,list[0].material.clone(),list.length);
  list.forEach((m,i)=>batch.setMatrixAt(i,m.matrixWorld));
  scene.add(batch);list.batch=batch;
}
scene.remove(town);

// Sculpted pear-shaped body, tapered cheeks and swept hair from the supplied references.
const lime=0x91cf19,leaf=0x64a515,dark=0x23520e;
const hero=group(scene,0,0,13),body=group(hero),head=group(body,0,2.62,0);
ball(body,leaf,0,1.12,0,.57,.65,.48);
ball(body,lime,0,1.53,0,.43,.67,.38);
ball(body,leaf,0,2.02,0,.24,.4,.24);
const limbs=[];
for(const s of [-1,1]){
  const arm=group(body,s*.35,1.87,0),leg=group(body,s*.22,.78,0);
  limbs.push({arm,leg,s});
  line(arm,lime,[[0,0,0],[s*.32,-.27,0],[s*.36,-.74,.12]],.087);
  ball(arm,lime,s*.36,-.8,.13,.12,.16,.13);
  for(let j=-1;j<=1;j++)tip(arm,lime,s*.37+j*.073,-.965,.16,.045,.25).rotation.z=PI+j*.23;
  ball(leg,leaf,0,-.3,0,.106,.45,.11);
  ball(leg,lime,s*.04,-.67,.09,.16,.12,.29);
  tip(leg,lime,s*.07,-.65,.32,.112,.31).rotation.x=1.24;
}
ball(head,lime,0,.06,0,.655,.7,.59);
ball(head,lime,0,-.12,.03,.804,.49,.597);
ball(head,lime,0,-.35,.11,.5,.32,.45);
for(let j=-3;j<=3;j++){
  const a=j*.24;
  line(head,leaf,[[0,.62,0],[a*.11,.83,-.06],[a*.27,1.04-Math.abs(a)*.12,.06]],.036);
  tip(head,lime,a*.32,1.07-Math.abs(a)*.12,.06,.04,.24).rotation.z=-a;
}
const brows=[],tears=[];
for(const s of [-1,1]){
  for(let i=0;i<7;i++)tip(head,lime,s*(.61+.07*Math.sin(i*.57)),.13-i*.073,.09,.105,.38).rotation.z=-s*(1.22+i*.13);
  ball(head,0xfffbe3,s*.235,.092,.548,.203,.158,.081);
  ball(head,0x659638,s*.19,.083,.616,.093,.106,.036);
  ball(head,0x111820,s*.186,.083,.647,.06,.078,.023);
  ball(head,'#ffffff',s*.16,.116,.669,.021);
  const brow=group(head,s*.245,.274,.588);
  brows.push({brow,s});
  ball(brow,dark,0,0,0,.252,.061,.051);
  tip(brow,dark,s*.209,.03,0,.049,.22).rotation.z=-s*1.12;
  tears.push(ball(head,'#60dfff',s*.31,-.1,.6,.044,.082,.045));
}
ball(head,0x38730a,0,-.048,.665,.108,.072,.076);
ball(head,0xb9ed49,-.026,-.02,.73,.024,.012,.009);
const smiles=[.15,-.12,-.055,.095].map(curve=>{
  const points=[];
  for(let i=-5;i<=5;i++)points.push([i*.08,-.26+curve*(i/5)**2,.632-.005*i*i]);
  return line(head,0x344608,points,.022);
});
const scarf=mesh(body,new T.TorusGeometry(.35,.105,10,32),0xe62947,0,1.98,0,1,1,1);
scarf.rotation.x=PI/2;
const tail=box(body,0xe62947,.28,1.66,.36,.21,.6,.12);
tail.rotation.z=.23;
for(let j=0;j<2;j++)box(tail,0xffffff,0,-.24+j*.12,0,1.04,.09,1.03);
const heart=group(body,0,1.54,.425);
for(const s of [-1,1])ball(heart,'#ff3159',s*.07,0,0,.092,.156,.055).rotation.z=-s*.6;
const shade=ball(scene,0x435283,0,.012,0,.76,.018,.48);
const flakes=new Float32Array(2300*3);
for(let i=0;i<flakes.length;i++)flakes[i]=rand()*62-31;
const flakeGeo=new T.BufferGeometry();
flakeGeo.setAttribute('position',new T.BufferAttribute(flakes,3));
const snowfall=new T.Points(flakeGeo,new T.PointsMaterial({size:.12,color:0xffffff}));
scene.add(snowfall);
const sparks=Array.from({length:44},()=>star(scene,0,0,0,.1));
const ring=mesh(scene,new T.TorusGeometry(1,.022,6,64),'#ffde62',0,0,0,1,1,1);
const sparkleMat=sparks[0].material.clone();
for(const m of sparks)m.material=sparkleMat;
ring.rotation.x=PI/2;

// Fade only the scenery between the camera and the player.
const focusPoint=new T.Vector3();
for(const list of batches.values()){
  const mat=list.batch.material;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.focusPoint={value:focusPoint};
    shader.vertexShader='varying vec3 world;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nworld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 world; uniform vec3 focusPoint;\n'+shader.fragmentShader.replace('void main() {',`void main() {
      vec3 ray=focusPoint-cameraPosition;
      vec3 p=world-cameraPosition;
      float f=dot(ray,p)/dot(ray,ray);
      if(world.y>.08 && f<1.02 && length(p-ray*f)<length(ray)*.30)discard;
    `);
  };
}
