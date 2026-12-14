'use strict';

const $ = id => document.getElementById(id);
const PI = Math.PI;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const lerpAngle = (from, to, t) => {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * t;
};

const scene = new THREE.Scene();
const sky = '#aeeacb';
const greenSky = new THREE.Color(sky), blueSky = new THREE.Color('#97cdf1');
scene.background = new THREE.Color(sky);
scene.fog = new THREE.Fog(sky, 57, 165);
const crownGreen = new THREE.Color('#4ca9cb'), crownBlue = new THREE.Color('#466fb8');
const skydome = new THREE.Mesh(new THREE.SphereGeometry(170,20,12), new THREE.ShaderMaterial({
  side:THREE.BackSide, depthWrite:false, fog:false,
  uniforms:{horizon:{value:greenSky.clone()}, crown:{value:crownGreen.clone()}},
  vertexShader:`
    varying vec3 direction;
    void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
  `,
  fragmentShader:`
    uniform vec3 horizon,crown;
    varying vec3 direction;
    void main(){
      vec3 d=normalize(direction);
      vec3 sky=mix(horizon,crown,smoothstep(-0.04,0.68,d.y));
      float glow=pow(max(dot(d,normalize(vec3(-0.34,0.28,-0.89))),0.0),12.0);
      gl_FragColor=vec4(mix(sky,vec3(1.0,0.91,0.67),glow*0.28),1.0);
    }
  `,
}));
skydome.renderOrder=-1;
skydome.frustumCulled=false;
scene.add(skydome);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch {
  $('description').textContent = 'הדפדפן לא הצליח להפעיל תלת־ממד. אפשר לחזור לבחירת המשחקים.';
  $('play').hidden = true;
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.25 : 1.6));
$('world').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(57, 1, 0.1, 290);
const look = new THREE.Vector3(0, 2, 10);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
scene.add(new THREE.HemisphereLight(0xfff8dc, 0x67a39e, 0.84));
const sun = new THREE.DirectionalLight(0xffe7b7, 0.77);
sun.position.set(-45, 85, 30);
scene.add(sun);

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.SphereGeometry(0.5, 14, 10),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  rock: new THREE.DodecahedronGeometry(0.5, 0),
  crystal: new THREE.OctahedronGeometry(0.65),
  hoop: new THREE.TorusGeometry(1, 0.105, 7, 30),
  stud: new THREE.CylinderGeometry(0.168,0.185,0.115,12),
  spike: new THREE.ConeGeometry(0.5,1,5),
  brick: (() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.43,-0.43); shape.lineTo(0.43,-0.43); shape.lineTo(0.43,0.43); shape.lineTo(-0.43,0.43); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape,{depth:0.86,bevelEnabled:true,bevelSize:0.07,bevelThickness:0.07,bevelSegments:1,steps:1});
    geo.translate(0,0,-0.43);
    return geo;
  })(),
};
const materials = new Map();
function paint(color, glow) {
  const key = color + (glow || '');
  if (!materials.has(key)) materials.set(key, new THREE.MeshPhongMaterial({
    color, emissive: glow || 0x000000, shininess: 31, flatShading: false,
  }));
  return materials.get(key);
}
function part(parent, geo, color, x, y, z, sx = 1, sy = 1, sz = 1, glow) {
  const mesh = new THREE.Mesh(geo, paint(color, glow));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}
const floor = [], gems = [], pads = [], turbines = [], flags = [];
const crystalReach = 4.5, crystalHeight = 2.05;
const crystalHalo = new THREE.TorusGeometry(0.94, 0.064, 5, 24);
const gates = [
  { x: 0, z: -21, color: '#ffcb5e' },
  { x: 7, z: -79, color: '#ff8f76' },
  { x: -4, z: -151, color: '#8beaff' },
  { x: 0, z: -197, color: '#a3f1f3' },
];
const finish = { x: 0, z: -220, color: '#fff2a4' };
const greenFinish = { x: 7,z: -93,color: '#c9f49a' };
const courses = {
  full: {label:'שני הנופים',x:0,z:14,from:0,to:gates.length,finish},
  green: {label:'הגבעות הירוקות',x:0,z:14,from:0,to:2,finish:greenFinish},
  blue: {label:'חוף המפלים',x:-4,z:-114,from:2,to:gates.length,finish},
};
let course = courses.full, courseId = 'full';

// Studs are batched by palette so the brick terrain adds only two draw calls.
const studsByZone = [[], []], waterfalls = [];
function buildStuds() {
  const transform = new THREE.Matrix4();
  for (const [i, positions] of studsByZone.entries()) {
    const studs = new THREE.InstancedMesh(G.stud, paint(i ? '#86e9e2' : '#a6d873'), positions.length);
    positions.forEach(([x,y,z], index) => studs.setMatrixAt(index, transform.makeTranslation(x,y,z)));
    studs.instanceMatrix.needsUpdate = true;
    scene.add(studs);
  }
}
function brickHill(x, z, width, height, depth) {
  for (let i=0;i<3;i++) {
    const w = width - i * 2.1, d = depth - i * 1.4, lower = i * height * 0.28;
    part(scene, G.box, ['#aa684f','#bb7753','#d69a58'][i], x, lower + height*0.14, z, w,height*0.28,d);
    part(scene, G.box, ['#4eb273','#76be5b','#b5d476'][i], x, lower + height*0.28, z, w+0.24,0.29,d+0.24);
    for (let dx=-w/2+0.7;dx<w/2;dx+=1.25) studsByZone[0].push([x+dx,lower+height*0.28+0.19,z+d/2-0.6]);
  }
}
function bloom(x,z,color) {
  part(scene,G.tube,'#4f9c65',x,0.68,z,0.13,1.36,0.13);
  for (let i=0;i<5;i++) {
    const a=i*PI*2/5;
    part(scene,G.stud,color,x+Math.cos(a)*0.35,1.38+Math.sin(a)*0.35,z,1.9,0.93,1.9).rotation.x=PI/2;
  }
  part(scene,G.ball,'#ffde83',x,1.38,z+0.018,0.37,0.37,0.24);
}
function cascade(x,z,height,width,angle) {
  const group = new THREE.Group();
  group.position.set(x,0,z);
  group.rotation.y = angle;
  scene.add(group);
  for (let i=0;i<3;i++) {
    part(group,G.box,['#46678e','#5685a8','#72a5be'][i],0,height*(0.13+i*0.27),-1.26,width+2.4-i*0.6,height*0.27,2.5-i*0.3);
  }
  part(group,G.box,'#68dee3',0,height*0.52,0,width,height*1.04,0.48,'#124f68');
  part(group,G.box,'#c5f8fd',0,height+0.22,0.03,width+0.68,0.48,1.32);
  for (let i=0;i<7;i++) {
    const xpos = ((i+0.5)/7-0.5)*width;
    const streak = part(group,G.box,i%2 ? '#c0f9fd' : '#7fe5ff',xpos,height*0.5,0.255,0.10+i*0.015,height*0.43,0.046,'#3895a8');
    waterfalls.push({streak,height,offset:i*0.137});
  }
  for (let i=0;i<5;i++) part(group,G.ball,'#effaff',(i-2)*width*0.21,0.14,0.34,1.55,0.8,1.2);
}
function reefArch(x,z,width,height) {
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const xx = x+side*(width/2-0.4-i*0.27), yy = (i+0.5)*height/4;
      part(scene,G.box,i%2 ? '#7b9fc4' : '#b6e2e6',xx,yy,z,1.95,height/4-0.11,1.88);
    }
  }
  part(scene,G.box,'#c2ebea',x,height,z,width-0.3,0.55,1.9);
  for (let i=-2;i<=2;i++) {
    part(scene,G.stud,'#e4ffff',x+i*(width-2)/5,height+0.34,z,1.4,1,1.4);
  }
  part(scene,G.crystal,'#83edff',x,height+1.05,z,1.4,2.0,1.4,'#1c7d95');
}
function buildZoneScenery() {
  for (const [x,z,w,h,d] of [[-13,-3,6,3.8,8],[15,-7,6,5.5,10],[-13,-16,5,2.7,7],
    [-8,-48,6,5.8,9],[23,-61,7,6.5,10],[22,-91,6,3.8,9]]) brickHill(x,z,w,h,d);
  for (const [x,z,c] of [[-6,3,'#ffac62'],[6,-11,'#f8d66c'],[-7,-23,'#ec9ebe'],[14,-44,'#ffb984'],
    [-1,-57,'#f6e587'],[14,-72,'#ffad9f'],[-1,-91,'#ef9cb5']]) bloom(x,z,c);
  for (const [x,z,h,w,a] of [[-24,-119,10.5,5.1,0.30],[20,-134,9,4.0,-0.23],[-24,-159,7.5,5.2,0.29],
    [19,-178,10.9,5.0,-0.28],[-17,-202,8.7,4.6,0.27],[17,-230,11.6,5.5,-0.27]]) cascade(x,z,h,w,a);
  reefArch(-4,-119,12.1,6.7);
  reefArch(-4,-170,12.8,7.1);
  reefArch(0,-212,12.5,6.8);
  const palette = ['#92dbfc','#5cacda','#a5ebf4'];
  for (const [x,z] of [[-18,-116],[17,-123],[-20,-142],[16,-150],[-18,-176],[13,-194],[-11,-210],[14,-221]]) {
    for (let i=0;i<3;i++) {
      part(scene,G.crystal,palette[i],x+i*0.62,0.85+i*0.3,z+i*0.5,1.0+i*0.2,2.1+i*0.74,1.0+i*0.2).rotation.z=0.20-i*0.19;
    }
  }
  buildStuds();
}

function platform(x, z, w, d, top, color, depth = 5) {
  const blueZone = z < -109;
  floor.push({ x, z, w, d, y: top });
  part(scene, G.box, blueZone ? '#496f93' : '#b47a51', x, top - depth / 2 - 0.58, z, w - 0.4, depth, d - 0.4);
  part(scene, G.box, blueZone ? '#7eb8ce' : '#dba266', x, top - 0.66, z, w, 0.9, d);
  part(scene, G.box, color, x, top - 0.11, z, w, 0.22, d);
  for (const side of [-1, 1]) {
    part(scene, G.box, blueZone ? '#adf5ec' : '#b6db77', x + side * (w / 2 - 0.24), top + 0.005, z, 0.48, 0.016, d);
    for (let offset = -d / 2 + 0.72; offset < d / 2 - 0.35; offset += 1.32) {
      studsByZone[Number(blueZone)].push([x + side * (w / 2 - 0.53),top + 0.069,z + offset]);
    }
  }
}
function lane(x, z, width, depth, y = 0) {
  part(scene, G.box, z < -109 ? '#a6dbea' : '#e9cf95', x, y + 0.012, z, width, 0.026, depth);
  for (const side of [-1, 1]) part(scene, G.box, z < -109 ? '#e1fbff' : '#fff1c5', x + side * (width / 2 - 0.25), y + 0.032, z, 0.1, 0.018, depth);
}
function tree(x, z, scale, color) {
  part(scene, G.tube, '#a77355', x, scale * 1.35, z, scale * 0.31, scale * 2.7, scale * 0.31);
  for (const [dx, dy, dz, size] of [[0, 2.65, 0, 2.82], [-0.74, 2.35, 0.03, 2.25], [0.62, 2.42, 0.21, 2.15]]) {
    part(scene, G.rock, color, x + dx * scale, dy * scale, z + dz * scale, size * scale, size * scale, size * scale);
  }
}
function rotor(x, z, scale, accent) {
  part(scene, G.tube, '#f8e8b4', x, 3.65 * scale, z, 0.5 * scale, 7.3 * scale, 0.5 * scale);
  const spin = new THREE.Group();
  spin.position.set(x, 7.25 * scale, z + 0.24);
  spin.scale.setScalar(scale);
  scene.add(spin);
  part(spin, G.ball, accent, 0, 0, 0, 0.66, 0.66, 0.56);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = i * PI * 2 / 3;
    spin.add(blade);
    part(blade, G.box, '#fff1cc', 0, 1.56, 0, 0.37, 2.73, 0.19).rotation.z = 0.15;
    part(blade, G.box, accent, -0.16, 2.47, 0.01, 0.38, 0.62, 0.205).rotation.z = 0.15;
  }
  turbines.push(spin);
}
function makeGate(gate, isFinish = false) {
  const m = new THREE.Group();
  m.position.set(gate.x, 0, gate.z);
  scene.add(m);
  for (const side of [-1, 1]) {
    part(m, G.box, '#f6dbae', side * 5.25, 0.25, 0, 1.4, 0.5, 1.7);
    const column = part(m, G.box, '#365b58', side * 5.1, 2.45, 0, 0.55, 4.6, 0.8);
    column.rotation.z = side * 0.10;
    part(m, G.box, gate.color, side * 5, 3.2, 0.45, 0.30, 2.15, 0.1, gate.color);
    part(m, G.crystal, gate.color, side * 5, 4.8, 0, 0.72, 1.3, 0.72);
  }
  part(m, G.box, '#365b58', 0, 5.1, 0, 10.28, 0.53, 0.8);
  part(m, G.box, gate.color, 0, 5.1, 0.42, 8.4, 0.115, 0.1, gate.color);
  gate.light = part(m, G.hoop, gate.color, 0, 5.1, 0.55, isFinish ? 1.36 : 0.77, isFinish ? 1.36 : 0.77, 0.8, gate.color);
  part(m, G.box, gate.color, 0, 0.06, 0, 10.2, 0.042, 0.5);
}
function pad(x, z, spring = false) {
  pads.push({ x, z, spring, active: false });
  part(scene, G.box, '#285c5c', x, 0.055, z, 5.4, 0.11, 3.9);
  for (const offset of [-1.06, 0.18, 1.42]) {
    for (const side of [-1, 1]) {
      part(scene, G.box, spring ? '#ffe77e' : '#97f7e1', x + side * 0.74, 0.13, z + offset,
        1.85, 0.052, 0.34, spring ? '#cf8a17' : '#247e70').rotation.y = side * 0.52;
    }
  }
}
function gem(x, y, z) {
  const mesh = part(scene, G.crystal, '#83fff2', x, y + 0.16, z, 1.07, 1.39, 1.07, '#299a91');
  const halo = part(scene, crystalHalo, '#e5fff5', x, y - 0.51, z, 1, 1, 1, '#69baad');
  halo.rotation.x = -PI / 2;
  gems.push({ x, y, z, mesh, halo, attract: 0 });
}
function banner(x, z, color) {
  part(scene, G.tube, '#fff2c0', x, 1.8, z, 0.095, 3.6, 0.095);
  const flag = new THREE.Group();
  flag.position.set(x, 3.05, z);
  scene.add(flag);
  part(flag, G.box, color, 0.52, 0, 0, 1.04, 0.48, 0.045);
  flags.push(flag);
}

platform(0, -8, 34, 49, 0, '#60bf8c');
platform(7, -70, 45, 69, 0, '#71c2ad');
platform(-4, -147, 47, 72, 0, '#6baad1');
platform(0, -212, 36, 50, 0, '#75b5d0');
// Side crossings let players reach every island at a walking pace.
platform(11, -35, 4.6, 8, 0, '#aedd9d', 1.1);
platform(13, -108, 5.2, 10, 0, '#aedd9d', 1.1);
platform(-11, -185, 5.2, 8, 0, '#aedd9d', 1.1);
platform(-13, -49, 5.0, 12, 2.4, '#eea782', 2);
platform(-11, -63, 6.2, 12, 4.2, '#8cccbb', 2);
platform(22, -88, 5.6, 12, 2.2, '#eab28c', 2);
platform(-21, -132, 5.7, 17, 2.5, '#a8add9', 2);
platform(-18, -151, 6.2, 15, 4.1, '#bfacd9', 2);
platform(11, -211, 5.8, 12, 2.3, '#e1b6a3', 2);
lane(0, -9, 9, 45);
lane(7, -70, 10, 66);
lane(-4, -147, 10, 69);
lane(0, -211, 10, 46);
for (const [x, z, launch] of [[0, 5], [0, -29, true], [7, -58], [5, -101, true], [-4, -127], [-4, -179, true], [0, -204]]) {
  pad(x, z, launch);
}
gates.forEach(g => makeGate(g));
makeGate(finish, true);
makeGate(greenFinish, true);
buildZoneScenery();

for (const [x, z, scale, color] of [
  [-12, 6, 1.25, '#388e74'], [13, 10, 1.55, '#4f9b70'], [-13,-20,1.27,'#459566'],
  [24,-53,1.23,'#4b9e87'],[-9,-78,1.36,'#418d79'],[22,-98,1.25,'#64a76b'],
  [15,-126,1.47,'#6b9f6a'],[-21,-168,1.45,'#469673'],[15,-164,1.3,'#76ae79'],
  [-14,-205,1.48,'#649d69'],[15,-225,1.35,'#52a481'],
]) tree(x,z,scale,color);
for (const [x,z,size,accent] of [
  [-9,-10,0.76,'#dc7658'],[13,-18,1,'#e99354'],[-14,-40,0.91,'#e38a64'],
  [24,-68,1.1,'#d08076'],[-7,-86,1.05,'#c887a8'],[16,-117,1.14,'#d7746d'],
  [-19,-143,1,'#9f8dcc'],[12,-156,1.13,'#cf9b62'],[-13,-221,0.93,'#dd955f'],
]) rotor(x,z,size,accent);
for (const [x,z] of [[-5,10],[5,10],[-7,-30],[6,-30],[0,-39],[13,-39],[0,-102],[12,-102],
  [-10,-117],[3,-117],[-10,-181],[3,-181],[-6,-190],[6,-190],[-6,-229],[6,-229]]) banner(x,z,'#ef9464');

for (const [x,y,z] of [
  [0,1,9],[0,1,0],[0,1,-9],[0,1,-18],[0,1,-25],[0,2.1,-32],[3,2.4,-36],
  [7,1,-41],[7,1,-49],[7,1,-55],[7,1,-64],[7,1,-72],[7,1,-80],[7,1,-90],[5,1,-97],[2,2.4,-106],
  [-4,1,-115],[-4,1,-122],[-4,1,-133],[-4,1,-145],[-4,1,-154],[-4,1,-165],[-4,1,-176],[-3,2.2,-184],
  [0,1,-191],[0,1,-199],[0,1,-210],[0,1,-218],[1,1,-228],
  [-13,3.35,-48],[-11,5.2,-64],[22,3.2,-87],[-21,3.5,-134],[-18,5.1,-152],[11,3.3,-213],[12,1,-35],
]) gem(x,y,z);

// Low-poly cloud banks and distant islands create depth without extra collision meshes.
for (let i = 0; i < 30; i++) {
  const side = i % 2 ? -1 : 1;
  const x = side * (28 + (i * 17) % 38), y = -5 - (i * 5) % 10, z = 37 - i * 10.2;
  part(scene, G.ball, '#e3f5d9', x, y, z, 24, 5.5, 10.5);
  part(scene, G.ball, '#e9f8df', x + 4, y + 0.8, z - 2, 16, 5, 11);
  if (i % 4 === 0) {
    part(scene, G.rock, '#9cc0b0', x + side * 14, y + 9, z - 24, 17, 24, 18);
    part(scene, G.rock, '#c7d7b0', x + side * 14, y + 15, z - 24, 14, 8, 16);
  }
}

// Nitzotz is an original brick hedgehog with winged boots and a copper scarf.
const runner = new THREE.Group(), torso = new THREE.Group();
runner.add(torso); scene.add(runner);
const legs = [], arms = [], ears = [], plated = [], quills = [];
const face = '#ffe2af', eyeDark = '#213453', blue = '#2673ca', bright = '#4ea2ea', dark = '#214f9a';
const boot = '#385c68', sole = '#253b50', copper = '#e5a356';
function shellPart(parent,geo,color,x,y,z,w,h,d) {
  const mesh = part(parent,geo,color,x,y,z,w,h,d);
  const gold = color === dark ? '#bc7d25' : color === bright ? '#fff199' : '#ffcd4e';
  plated.push({mesh, normal:mesh.material, golden:paint(gold,'#60350c')});
  return mesh;
}
shellPart(torso,G.brick,blue,0,1.15,-0.07,0.93,0.96,0.77);
shellPart(torso,G.brick,dark,0,0.93,-0.1,0.94,0.27,0.75);
part(torso,G.brick,'#f1bd70',0,1.17,0.33,0.54,0.61,0.20);
part(torso,G.brick,'#826041',0,1.58,0,0.93,0.17,0.84);
part(torso,G.brick,copper,0,1.64,0.018,0.96,0.16,0.84);
shellPart(torso,G.brick,blue,0,2.04,-0.025,1.22,0.86,0.99);
shellPart(torso,G.brick,bright,0,2.39,0.024,0.96,0.21,0.78);
shellPart(torso,G.stud,bright,-0.23,2.535,-0.02,1.38,0.81,1.38);
shellPart(torso,G.stud,bright,0.23,2.535,-0.02,1.38,0.81,1.38);
part(torso,G.brick,face,0,1.874,0.452,0.94,0.37,0.31);
part(torso,G.brick,eyeDark,0,1.955,0.683,0.19,0.14,0.173);
part(torso,G.box,'#7d5843',0.256,1.848,0.614,0.12,0.034,0.025).rotation.z=0.23;
const scarf = new THREE.Group();
scarf.position.set(0.17,1.61,-0.42);
torso.add(scarf);
part(scarf,G.brick,copper,0,0,-0.36,0.28,0.10,0.75);
part(scarf,G.brick,'#ffe19c',0.01,0.009,-0.69,0.29,0.106,0.18);
const up = new THREE.Vector3(0,1,0);
for (const [x,y,z,dx,dy,dz,size] of [
  [0,2.23,-0.54,0,0.46,-1,1.13],[-0.47,2.10,-0.39,-0.60,0.07,-1,1.01],
  [0.47,2.10,-0.39,0.60,0.07,-1,1.01],[-0.36,1.80,-0.49,-0.33,-0.33,-1,0.90],
  [0.36,1.80,-0.49,0.33,-0.33,-1,0.90],[0,1.36,-0.47,0,-0.23,-1,0.71],
]) {
  const pivot = new THREE.Group();
  pivot.position.set(x,y,z);
  pivot.quaternion.setFromUnitVectors(up, new THREE.Vector3(dx,dy,dz).normalize());
  const quill = shellPart(pivot,G.spike,y>2.15?bright:blue,0,size*0.27,0,0.52,size,0.48);
  quills.push({quill,base:quill.scale.y});
  torso.add(pivot);
}
for (const side of [-1,1]) {
  const ear = new THREE.Group();
  ear.position.set(side*0.44,2.40,0.048);
  torso.add(ear);
  shellPart(ear,G.spike,blue,0,0.14,0,0.31,0.42,0.29);
  part(ear,G.spike,face,0,0.135,0.105,0.147,0.20,0.098);
  ears.push(ear);
  part(torso,G.brick,'#fff2d4',side*0.226,2.113,0.477,0.26,0.26,0.117);
  part(torso,G.ball,'#75ad75',side*0.217,2.104,0.537,0.151,0.183,0.057);
  part(torso,G.ball,eyeDark,side*0.213,2.102,0.566,0.081,0.132,0.04);
  part(torso,G.ball,'#ffffff',side*0.21-0.026,2.152,0.584,0.047,0.052,0.023);
  const leg = new THREE.Group(), arm = new THREE.Group();
  leg.position.set(side*0.239,0.82,0);
  arm.position.set(side*0.44,1.43,0);
  torso.add(leg,arm);
  shellPart(leg,G.brick,blue,0,-0.23,0,0.25,0.48,0.28);
  part(leg,G.brick,boot,0,-0.62,0.15,0.38,0.235,0.59);
  part(leg,G.brick,sole,0,-0.755,0.16,0.40,0.075,0.62);
  part(leg,G.brick,'#9af1d0',0,-0.56,0.237,0.38,0.076,0.21);
  part(leg,G.stud,'#d3fff0',0,-0.48,0.26,1.15,0.55,1.15);
  shellPart(arm,G.brick,blue,side*0.103,-0.20,0.012,0.22,0.52,0.29);
  part(arm,G.brick,'#c89151',side*0.15,-0.405,0.025,0.26,0.12,0.26);
  part(arm,G.brick,face,side*0.15,-0.52,0.042,0.26,0.21,0.30);
  legs.push(leg); arms.push(arm);
}
const aura = new THREE.Group();
aura.visible = false;
runner.add(aura);
for (let i=0;i<2;i++) {
  const ring = part(aura,G.hoop,'#ffe58a',0,0.23+i*0.55,-0.04,0.78+i*0.13,0.78+i*0.13,0.42,'#b87614');
  ring.rotation.x = PI/2+(i ? 0.22 : -0.14);
}
let goldenForm = false;
function setGoldenForm(active) {
  if (active === goldenForm) return;
  goldenForm = active;
  aura.visible = active;
  for (const {mesh,normal,golden} of plated) mesh.material = active ? golden : normal;
  for (const {quill,base} of quills) quill.scale.y = base * (active ? 1.23 : 1);
}

const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20),
  new THREE.MeshBasicMaterial({color:'#265b55',transparent:true,opacity:0.26,depthWrite:false}));
shadow.rotation.x = -PI / 2; scene.add(shadow);
const sparks = Array.from({length:14}, () => {
  const mesh = part(scene, G.crystal, '#ecffbf', 0, 0, 0, 0.24, 0.24, 0.24, '#59986a');
  mesh.visible = false;
  return {mesh, life:0};
});
let sparkIndex = 0, sparkClock = 0;

const saveKey = 'windRun.v1';
const bestByCourse = {full:null,green:null,blue:null};
let collected = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  for (const id of Object.keys(courses)) {
    const previous = saved?.bestByCourse?.[id] ?? (id === 'full' ? saved?.best : null);
    if (Number.isFinite(previous) && previous > 0) bestByCourse[id] = previous;
  }
  if (Array.isArray(saved?.collected)) collected = new Set(saved.collected.filter(n => Number.isInteger(n) && n >= 0 && n < gems.length));
} catch {}
gems.forEach((gem, i) => { gem.mesh.visible = gem.halo.visible = !collected.has(i); });
function save() {
  try { localStorage.setItem(saveKey, JSON.stringify({best:bestByCourse.full, bestByCourse, collected:[...collected]})); } catch {}
}

let audio;
const soundSettings = GameTools.audioSettings();
const padViewer = GameTools.gamepadView([
  ['סטיק שמאלי / חיצים','תנועה'],['סטיק ימני ← / →','סיבוב מצלמה'],['A','קפיצה'],
  ['X','דחיפה'],['Y','צורת הזהב'],['Menu','עצירה'],
]);
function enableAudio() {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (Context) {
      audio ||= new Context();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    }
  } catch {}
}
function note(hz, length = 0.14, offset = 0) {
  if (!audio || audio.state !== 'running' || soundSettings.level === 0) return;
  const at = audio.currentTime + offset;
  const osc = audio.createOscillator(), volume = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(hz, at);
  volume.gain.setValueAtTime(0.048, at);
  volume.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(volume).connect(soundSettings.output(audio));
  osc.start(at); osc.stop(at + length + 0.005);
}
function melody(notes) { notes.forEach((hz,i) => note(hz, 0.24, i * 0.084)); }
const player = {
  x:0, y:0, z:14, vx:0, vy:0, vz:0, heading:PI, grounded:true, energy:100, phase:0,
  boost:0, charge:0, superTime:0, zone:'green', coyote:0, next:0, elapsed:0, running:false, checkpoint:{x:0,z:14},
};
let state = 'menu', worldTime = 0, noticeTime = 0, yaw = 0, drag = null;
let jumpQueued = false, superQueued = false, previousPad = {}, menuChoice = 0;
const menuButtons = ['play','greenCourse','blueCourse'];
let touchX = 0, touchY = 0, touchBoost = false, touchJump = null, joyID = null;
const keys = new Set();
const movementCodes = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','KeyR'];

function announce(text, duration = 2.4) {
  $('notice').textContent = text;
  $('notice').hidden = false;
  noticeTime = duration;
}
function formatTime(seconds, detail = false) {
  const whole = Math.floor(seconds);
  const main = Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  return detail ? main + '.' + Math.floor(seconds * 10) % 10 : main;
}
function updateHud() {
  const set = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
  set('gems', collected.size + ' / ' + gems.length);
  set('gates', (player.next - course.from) + ' / ' + (course.to - course.from));
  set('zoneName', courses[player.zone].label);
  set('time', formatTime(player.elapsed));
  set('speed', String(Math.round(Math.hypot(player.vx, player.vz))));
  $('boostFill').style.transform = `scaleX(${player.energy / 100})`;
  const superActive = player.superTime > 0, ready = player.charge >= 100;
  set('superState', superActive ? Math.ceil(player.superTime) + ' שנ׳' : ready ? 'מוכן!' : Math.floor(player.charge) + '%');
  $('superFill').style.transform = `scaleX(${superActive ? player.superTime / 7 : player.charge / 100})`;
  $('superTouch').disabled = !ready || superActive;
  $('superHud').classList.toggle('ready', ready || superActive);
}
function menu(mode) {
  state = mode;
  const playing = mode === 'play';
  $('overlay').hidden = playing;
  $('touch').hidden = !playing;
  $('hud').hidden = !playing;
  if (playing) return;
  $('controls').hidden = mode === 'finish';
  $('windSound').open = mode === 'pause';
  $('greenCourse').hidden = $('blueCourse').hidden = mode !== 'menu';
  $('changeCourse').hidden = mode === 'menu';
  $('title').textContent = mode === 'finish' ? 'הגעתם לסיום!' : mode === 'pause' ? 'הפסקה קטנה' : 'מרוץ הרוח';
  $('description').textContent = mode === 'finish'
    ? `הזמן שלכם: ${formatTime(player.elapsed, true)}. השיא: ${formatTime(bestByCourse[courseId], true)}. אספתם ${collected.size} מתוך ${gems.length} גבישים.`
    : mode === 'pause' ? 'ניצוץ מחכה לכם על המסלול.' :
      'רוצו עם ניצוץ הקיפוד דרך הגבעות הירוקות וחוף המפלים. אספו גבישים והפעילו את צורת הזהב!';
  $('play').textContent = mode === 'finish' ? 'לרוץ שוב' : mode === 'pause' ? 'להמשיך לרוץ' : 'להתחיל לרוץ';
  menuChoice = 0;
  $('play').focus({preventScroll:true});
}
function returnToCheckpoint() {
  const {x,z} = player.checkpoint;
  Object.assign(player, {x,z,y:0,vx:0,vy:0,vz:0,heading:PI,grounded:true,boost:0,energy:100});
  look.set(x, 2, z);
}
function setupCourse(id) {
  courseId = id;
  course = courses[id];
  Object.assign(player, {checkpoint:{x:course.x,z:course.z},next:course.from,
    running:false,elapsed:0,charge:0,superTime:0,zone:id==='blue'?'blue':'green'});
  gates.forEach(gate => gate.light.scale.set(0.77,0.77,0.8));
  pads.forEach(pad => { pad.active = false; });
  yaw = 0;
  setGoldenForm(false);
  superQueued = jumpQueued = false;
  returnToCheckpoint();
}
function play(id = 'full') {
  if (state === 'play') return;
  enableAudio();
  if (state === 'menu' || state === 'finish') setupCourse(state === 'finish' ? courseId : id);
  menu('play');
  if (!player.running) announce('המסלול לפניכם. גבישים ומשטחי דחיפה ממלאים את מד הסופר!');
}
$('play').onclick = () => play();
$('greenCourse').onclick = () => play('green');
$('blueCourse').onclick = () => play('blue');
$('changeCourse').onclick = () => { setupCourse('full'); menu('menu'); };
$('pause').onclick = () => menu('pause');
$('superTouch').onclick = () => { superQueued = true; };

addEventListener('keydown', event => {
  if (event.target.closest?.('.gamepad-view') && ['Enter','Space','Tab'].includes(event.code)) return;
  if (event.code === 'KeyM' && !event.repeat) soundSettings.toggleMute();
  if (movementCodes.includes(event.code) && state === 'play') event.preventDefault();
  if (event.code === 'Escape' && state === 'play') menu('pause');
  else if (event.code === 'Escape' && state === 'pause') play();
  if (event.code === 'Space' && state === 'play' && !keys.has('Space')) jumpQueued = true;
  if (event.code === 'KeyR' && state === 'play' && !keys.has('KeyR')) superQueued = true;
  keys.add(event.code);
});
addEventListener('keyup', event => keys.delete(event.code));
addEventListener('blur', () => {
  keys.clear(); touchX = touchY = 0; touchBoost = false; joyID = touchJump = null;
  $('stick').style.transform = '';
  superQueued = jumpQueued = false;
});
function moveJoy(event) {
  if (joyID !== event.pointerId) return;
  const rect = $('joy').getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  const radius = 34, length = Math.max(radius, Math.hypot(x,y));
  touchX = x / length; touchY = y / length;
  $('stick').style.transform = `translate(${touchX * radius}px,${touchY * radius}px)`;
}
$('joy').onpointerdown = event => {
  if (joyID !== null) return;
  joyID = event.pointerId;
  $('joy').setPointerCapture(joyID);
  moveJoy(event);
};
$('joy').onpointermove = moveJoy;
$('joy').onpointerup = $('joy').onpointercancel = event => {
  if (event.pointerId !== joyID) return;
  joyID = null; touchX = touchY = 0;
  $('stick').style.transform = '';
};
$('jumpTouch').onpointerdown = event => {
  jumpQueued = true; touchJump = event.pointerId;
  $('jumpTouch').setPointerCapture(touchJump);
};
$('jumpTouch').onpointerup = $('jumpTouch').onpointercancel = event => {
  if (event.pointerId === touchJump) touchJump = null;
};
$('dashTouch').onpointerdown = event => {
  touchBoost = true;
  $('dashTouch').setPointerCapture(event.pointerId);
};
$('dashTouch').onpointerup = $('dashTouch').onpointercancel = () => { touchBoost = false; };

renderer.domElement.onpointerdown = event => {
  if (state !== 'play') return;
  drag = {id:event.pointerId,x:event.clientX};
  renderer.domElement.setPointerCapture(event.pointerId);
};
renderer.domElement.onpointermove = event => {
  if (!drag || drag.id !== event.pointerId) return;
  yaw -= (event.clientX - drag.x) * 0.006;
  drag.x = event.clientX;
};
renderer.domElement.onpointerup = renderer.domElement.onpointercancel = () => { drag = null; };

function readControls(dt) {
  const pad = GameTools.getGamepad();
  padViewer.update(pad, state === 'play' || state === 'pause');
  const b = i => !!pad?.buttons?.[i]?.pressed;
  const axis = i => Math.abs(pad?.axes?.[i] || 0) > 0.17 ? pad.axes[i] : 0;
  const a = b(0), start = b(9), up = b(12), down = b(13), left = b(14), right = b(15), superButton = b(3);
  const choices = state === 'menu' ? menuButtons : ['play','windVolume','changeCourse'];
  if ((state === 'menu' || state === 'pause') && ((up && !previousPad.up) || (down && !previousPad.down))) {
    menuChoice = (menuChoice + (up ? choices.length - 1 : 1)) % choices.length;
    if (choices[menuChoice] === 'windVolume') $('windSound').open = true;
    $(choices[menuChoice]).focus({preventScroll:true});
  }
  if (state === 'pause' && choices[menuChoice] === 'windVolume') {
    if (left && !previousPad.left) soundSettings.adjust(-5);
    if (right && !previousPad.right) soundSettings.adjust(5);
  }
  if (start && !previousPad.start) {
    if (state === 'play') menu('pause');
    else play();
  }
  if (a && !previousPad.a) {
    if (state === 'play') jumpQueued = true;
    else if (state === 'menu' || state === 'pause') {
      if (choices[menuChoice] !== 'windVolume') $(choices[menuChoice]).click();
    } else play();
  }
  if (state === 'play' && superButton && !previousPad.superButton) superQueued = true;
  previousPad = {a,start,up,down,left,right,superButton};
  const arrows = (a,b) => Number(keys.has(a) || keys.has(b));
  let x = arrows('KeyD','ArrowRight') - arrows('KeyA','ArrowLeft') + touchX + axis(0) + Number(b(15)) - Number(b(14));
  let z = arrows('KeyS','ArrowDown') - arrows('KeyW','ArrowUp') + touchY + axis(1) + Number(b(13)) - Number(b(12));
  const magnitude = Math.max(1,Math.hypot(x,z));
  x /= magnitude; z /= magnitude;
  if (state === 'play') yaw -= axis(2) * dt * 1.8;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return {x:x * cos + z * sin, z:z * cos - x * sin,
    dash:touchBoost || b(2) || keys.has('ShiftLeft') || keys.has('ShiftRight')};
}

function groundAt(x,z,ceiling) {
  let best = -Infinity;
  for (const box of floor) {
    if (box.y <= ceiling && Math.abs(x - box.x) <= box.w / 2 && Math.abs(z - box.z) <= box.d / 2) best = Math.max(best, box.y);
  }
  return best;
}
function passGate(gate, oldZ) {
  return Math.abs(player.x - gate.x) < 5 && player.y < 5.1 &&
    ((oldZ >= gate.z && player.z < gate.z) || Math.abs(player.z - gate.z) < 0.7);
}
function chargeSuper(amount) {
  if (player.superTime > 0) return;
  player.charge = Math.min(100,player.charge + amount);
}
function simulate(dt, control) {
  const p = player;
  if (superQueued) {
    superQueued = false;
    if (p.charge >= 100 && p.superTime <= 0) {
      p.charge = 0; p.superTime = 7;
      announce('צורת הזהב! רוצו במהירות־על! ⚡');
      melody([587,784,988,1319]);
    } else if (p.superTime <= 0) announce('אספו גבישים ועברו על משטחי דחיפה כדי למלא את מד הסופר.');
  }
  const superActive = p.superTime > 0;
  p.superTime = Math.max(0,p.superTime-dt);
  const wantsMove = Math.hypot(control.x,control.z) > 0.08;
  if (wantsMove) chargeSuper(dt*4.8);
  const turbo = !superActive && control.dash && p.energy > 0 && (wantsMove || Math.hypot(p.vx,p.vz) > 0.3);
  const padSpeed = p.boost > 0;
  p.boost = Math.max(0, p.boost - dt);
  p.energy = clamp(p.energy + dt * (turbo ? -26 : 18), 0, 100);
  if (wantsMove || jumpQueued) p.running = true;
  if (p.running) p.elapsed += dt;

  const cap = superActive ? 36 : turbo ? 25 : padSpeed ? 27 : 14;
  const current = Math.hypot(p.vx,p.vz);
  const courseSpeed = Math.max(cap, current - dt * (p.grounded ? 23 : 12));
  const response = p.grounded ? (wantsMove ? (superActive ? 6.5 : 5) : 7.8) : (wantsMove ? (superActive ? 3.05 : 2.45) : 0.38);
  p.vx = damp(p.vx, wantsMove ? control.x * courseSpeed : 0, response, dt);
  p.vz = damp(p.vz, wantsMove ? control.z * courseSpeed : 0, response, dt);
  if (Math.hypot(p.vx,p.vz) > 0.35) p.heading = lerpAngle(p.heading, Math.atan2(p.vx,p.vz), Math.min(1,dt*13));
  if (p.grounded) p.coyote = 0.105;
  else p.coyote = Math.max(0,p.coyote - dt);
  if (jumpQueued && p.coyote > 0) {
    p.vy = 11.7; p.grounded = false; p.coyote = 0; note(488,0.12);
  }
  jumpQueued = false;

  const prevY = p.y, prevZ = p.z;
  p.x += p.vx * dt; p.z += p.vz * dt;
  p.vy -= dt * 25;
  p.y += p.vy * dt;
  const platformY = groundAt(p.x,p.z,prevY + 0.08);
  p.grounded = p.y <= platformY && p.vy <= 0;
  if (p.grounded) { p.y = platformY; p.vy = 0; }
  if (p.y < -14) {
    returnToCheckpoint();
    announce('חזרתם לנקודת השמירה. הגבישים איתכם!'); note(370);
    return;
  }

  const region = p.z < -110 ? 'blue' : 'green';
  if (region !== p.zone) {
    p.zone = region;
    if (region === 'blue') {
      if (courseId !== 'green' && p.checkpoint.z > courses.blue.z) p.checkpoint = {x:courses.blue.x,z:courses.blue.z};
      announce('הגעתם לחוף המפלים! 💦');
    }
  }
  for (const pad of pads) {
    const near = Math.abs(p.x - pad.x) < 2.48 && Math.abs(p.z - pad.z) < 1.7 && Math.abs(p.y) < 0.3;
    if (near && !pad.active && p.grounded) {
      p.vz = Math.min(-25, p.vz); p.vx *= 0.45; p.boost = 0.78;
      p.energy = Math.min(100, p.energy + 38);
      chargeSuper(27);
      if (pad.spring) { p.vy = 15; p.grounded = false; }
      melody(pad.spring ? [550,740,1000] : [440,655]);
    }
    pad.active = near;
  }
  for (const [i, crystal] of gems.entries()) {
    if (collected.has(i) || Math.hypot(crystal.x-p.x, crystal.z-p.z) > (superActive ? 6.2 : crystalReach) ||
      Math.abs(crystal.y-p.y-0.85) > crystalHeight) continue;
    collected.add(i);
    chargeSuper(10);
    crystal.attract = 0.22; crystal.halo.visible = false;
    note(880 + (i % 4) * 105, 0.13); save();
  }
  const gate = p.next < course.to ? gates[p.next] : null;
  if (gate && passGate(gate,prevZ)) {
    gate.light.scale.set(0.91, 0.91, 0.8);
    p.next++;
    p.checkpoint = {x:gate.x,z:gate.z-2.4};
    chargeSuper(20);
    announce(p.next === course.to ? 'כל השערים נפתחו! קדימה לקו הסיום.' :
      `שער ${p.next-course.from} מתוך ${course.to-course.from}. נקודת השמירה עודכנה!`);
    melody([523,659,784]);
  } else if (passGate(course.finish,prevZ)) {
    if (p.next < course.to) {
      if (noticeTime <= 0) announce('בדרך פספסתם שער רוח. חזרו לשער הבא במסלול!');
    } else {
      if (bestByCourse[courseId] === null || p.elapsed < bestByCourse[courseId]) bestByCourse[courseId] = p.elapsed;
      save(); melody([523,659,784,1047]); menu('finish');
    }
  }

  sparkClock -= dt;
  if ((turbo || padSpeed || superActive) && sparkClock <= 0) {
    sparkClock = superActive ? 0.030 : 0.045;
    const spark = sparks[sparkIndex++ % sparks.length];
    spark.mesh.material = superActive ? paint('#ffdf84','#9c681b') : paint('#ecffbf','#59986a');
    spark.mesh.position.set(p.x + Math.sin(worldTime * 82) * 0.43, p.y + 0.36, p.z);
    spark.life = 0.48; spark.mesh.visible = true;
  }
}
function fillScene(dt) {
  const p = player, speed = Math.hypot(p.vx,p.vz);
  setGoldenForm(p.superTime > 0);
  aura.rotation.y = worldTime*5.8;
  aura.scale.setScalar(1+Math.sin(worldTime*9)*0.11);
  const coast = clamp((-p.z-96)/26,0,1);
  scene.background.copy(greenSky).lerp(blueSky,coast);
  scene.fog.color.copy(scene.background);
  skydome.material.uniforms.horizon.value.copy(scene.background);
  skydome.material.uniforms.crown.value.copy(crownGreen).lerp(crownBlue,coast);
  for (const {streak,height,offset} of waterfalls) {
    streak.position.y = height*(0.78-((worldTime*0.85+offset)%1)*0.56);
  }
  p.phase += dt * speed * 2.1;
  const kick = Math.sin(p.phase) * clamp(speed / 8,0,1);
  runner.position.set(p.x,p.y,p.z);
  runner.rotation.y = p.heading;
  torso.position.y = p.grounded ? Math.abs(kick) * 0.135 : 0.07;
  torso.rotation.x = clamp(speed / 73,0,0.33) + (p.grounded ? 0 : -0.07);
  torso.rotation.z = kick * 0.073;
  scarf.rotation.x = -0.14 - Math.sin(worldTime * 10) * 0.14 + clamp(speed/46,0,0.58);
  scarf.rotation.y = Math.sin(worldTime * 6 + p.phase) * 0.18;
  for (let i=0;i<2;i++) {
    const sign = i ? 1 : -1;
    legs[i].rotation.x = p.grounded ? kick * sign * 0.89 : sign * 0.37 - 0.12;
    arms[i].rotation.x = p.grounded ? -kick * sign * 0.7 : -0.66;
    ears[i].rotation.z = -sign * 0.23 + kick * 0.075;
    ears[i].rotation.x = -0.28 + clamp(speed/33,0,0.54) + Math.sin(worldTime * 6+i) * 0.09;
  }
  const ground = groundAt(p.x,p.z,p.y+0.05);
  shadow.visible = Number.isFinite(ground);
  shadow.position.set(p.x,ground+0.025,p.z);
  shadow.material.opacity = clamp(0.28 - (p.y-ground)*0.032,0.03,0.28);
  for (const c of gems) {
    if (!c.mesh.visible) continue;
    c.mesh.rotation.y = worldTime*2.15 + c.z*0.05;
    if (c.attract > 0) {
      c.attract = Math.max(0,c.attract - dt);
      const t = 1 - Math.pow(c.attract / 0.22, 2);
      c.mesh.position.set(
        c.x + (p.x-c.x)*t,
        c.y + (p.y + 1.05-c.y)*t + Math.sin(t*PI)*0.7,
        c.z + (p.z-c.z)*t,
      );
      c.mesh.scale.set(1.07*(1-t*0.6),1.39*(1-t*0.6),1.07*(1-t*0.6));
      c.mesh.visible = c.attract > 0;
    } else {
      c.mesh.position.y = c.y + 0.16 + Math.sin(worldTime*3+c.z)*0.17;
      c.halo.scale.setScalar(1 + Math.sin(worldTime*3+c.z)*0.09);
    }
  }
  turbines.forEach((t,i) => { t.rotation.z += dt * (0.7+i*0.061); });
  flags.forEach((flag,i) => { flag.rotation.y = Math.sin(worldTime*3+i)*0.45; });
  for (const spark of sparks) {
    if (spark.life <= 0) continue;
    spark.life -= dt; spark.mesh.visible = spark.life > 0;
    spark.mesh.scale.setScalar(0.65 * spark.life);
    spark.mesh.position.y += dt * 0.55;
  }
  if (state === 'menu') {
    runner.rotation.y = 0.52;
    camera.position.set(5.8,4.4,24.7);
    camera.lookAt(0,1.8,8.2);
    return;
  }
  const ahead = 2.9 + Math.min(speed/11,2);
  look.x = damp(look.x, p.x - Math.sin(yaw)*ahead, 6.5, dt);
  look.y = damp(look.y, Math.max(p.y,-3)+1.5, 6.5, dt);
  look.z = damp(look.z, p.z - Math.cos(yaw)*ahead, 7.3, dt);
  const distance = 11.4 + Math.min(speed/9.5,2.7);
  camera.position.set(look.x + Math.sin(yaw)*distance, look.y+5.2, look.z+Math.cos(yaw)*distance);
  camera.lookAt(look);
  camera.fov = damp(camera.fov, 56 + Math.min(speed/4,10),4,dt);
  camera.updateProjectionMatrix();
}

let last = performance.now(), accumulator = 0;
const interval = 1/90;
function frame(now) {
  const dt = Math.min(0.09,Math.max(0,(now-last)/1000)); last = now;
  const controls = readControls(dt);
  if (state === 'play') {
    accumulator += dt;
    while (accumulator >= interval && state === 'play') {
      simulate(interval,controls);
      accumulator -= interval;
    }
    if (noticeTime > 0) { noticeTime -= dt; if (noticeTime <= 0) $('notice').hidden = true; }
    updateHud();
  } else accumulator = 0;
  if (state === 'play' || state === 'menu') { worldTime += dt; fillScene(dt); }
  skydome.position.copy(camera.position);
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
