'use strict';
// A cutaway lodge. The walls facing the camera open up as it orbits.
const lodge=group(scene), furniture=group(lodge), wood=0x693524, trim=0xb36832;
const cylinder=new T.CylinderGeometry(1,1,1,32);
const disc=(p,c,x,y,z,r,h)=>mesh(p,cylinder,c,x,y,z,r,h,r);
const walls=[];
for(let i=0;i<4;i++){
  const w=group(lodge);walls.push(w);
  w.rotation.y=i*PI/2;
  const length=i%2?18:24, z=i%2?-12:-9;
  if(i===2){
    for(const side of [-1,1])box(w,0x7b422e,side*7.25,4,z,9.5,8,.28);
    box(w,0x7b422e,0,6.7,z,5,2.6,.28);
  }else box(w,0x7b422e,0,4,z,length,8,.28);
  for(let j=-length/2;j<=length/2;j+=3)if(i!==2||j!==0)box(w,wood,j,4,z+.2,.25,8,.25);
  for(const y of [6.65,7.65])box(w,trim,0,y,z+.2,length,.32,.35);
  for(let j=-length/2;j<=length/2;j++){
    ball(w,bulbs[(j+12)%4],j,6.9+.32*Math.cos(j),z+.5,.104);
  }
  if(i===0)continue;
  for(const x of [-5,5]){
    box(w,wood,x,3.55,z+.3,3.7,4.3,.22);
    for(const u of [-1,1])for(const v of [-1,1]){
      box(w,'#5574af',x+u*.8,3.55+v*.93,z+.45,1.44,1.72,.05);
      for(let k=0;k<8;k++)ball(w,'#fffbe8',x+u*.8+rand()-.5,3.55+v*.93+rand()*1.5-.75,z+.5,.035);
    }
    box(w,trim,x,1.46,z+.55,4,.23,.62);
    for(const s of [-1,1])box(w,0x9e1936,x+s*1.84,3.7,z+.58,.56,4.4,.35);
  }
}
const exitWall=walls[2];
for(const side of [-1,1])box(exitWall,trim,side*2.58,2.7,-8.65,.24,5.4,.48);
box(exitWall,trim,0,5.45,-8.65,5.5,.25,.5);
star(exitWall,0,6.13,-8.46,.54);
for(let i=0;i<24;i++)box(furniture,i%2?0xa95f37:0x99542d,i-11.5,-.11,0,.985,.2,18);
for(let i=0;i<30;i++)box(furniture,[0x215482,0x356d99,0x6b9bb3,0x37648a,0x215482][i%5],i*.4-6.8,.013,-1.2,.4,.026,9.5);
for(const s of [-1,1])box(furniture,0xf4bd74,-1,.03,-1.2+s*4.54,12,.03,.1);
// Bookcases with gold spines, stacked against the back wall.
for(const x of [-9,-4.6,-.2]){
  const shelf=group(walls[0],x,0,-8.05);
  box(shelf,0x3f201e,0,3,-.43,4.36,6,.25);
  for(const s of [-1,1])box(shelf,wood,s*2.1,3,0,.18,6,.96);
  for(let j=0;j<5;j++){
    box(shelf,trim,0,j*1.33+.25,0,4.35,.16,1);
    for(let k=0;k<12;k++){
      const h=.62+rand()*.54,xx=k*.326-1.8,yy=j*1.33+.33;
      box(shelf,[0x304d55,0xa02b30,0x974f22,0x6e773c,0x55355a][Math.floor(rand()*5)],xx,yy+h/2,0,.30,h,.65);
      box(shelf,0xd8924c,xx,yy+h*.75,.33,.27,.048,.02);
    }
  }
}
// Hearth and stockings.
const fire=group(walls[0],6.6,0,-8);
box(fire,0x593336,0,4,0,5.8,8,1.3);
box(fire,0x2c1620,0,1.6,.72,4.4,3.2,.18);
for(const s of [-1,1])for(let j=0;j<6;j++)box(fire,0xb75a40,s*2.48,.3+j*.59,.84,.75,.54,.75);
box(fire,trim,0,3.62,1,6.7,.36,1.6);
for(const x of [-1.8,0,1.8]){
  box(fire,0xd01f33,x,3.07,1.9,.53,.95,.34);
  ball(fire,0xd01f33,x+.17,2.68,1.9,.43,.23,.2);
  box(fire,0xffead3,x,3.46,1.9,.64,.25,.38);
}
mesh(fire,new T.TorusGeometry(1,.25,8,36),0x186336,0,5.38,.79,1,1,1);
star(fire,0,5.4,.89,.58);
for(let j=0;j<3;j++)box(fire,0x612727,0,.14+j*.17,1.72,4-j*.54,.19,.39).rotation.z=(j-1)*.08;
const flames=Array.from({length:9},(_,i)=>tip(fire,i%2?'#ff8829':'#ffe159',i*.42-1.68,.86,1.32,.48,1.7));
const glow=new T.PointLight(0xff8624,1.5,12);glow.position.set(6.6,2,-5);lodge.add(glow);
// Round chess table and two velvet seats.
const table=group(furniture,-2,0,-2);
disc(table,wood,0,.2,0,.92,.32);
disc(table,trim,0,.88,0,.29,1.5);
disc(table,wood,0,1.58,0,1.66,.24);
disc(table,0xe2a254,0,1.73,0,1.69,.1);
for(const x of [-4.65,-2,.65])ball(furniture,0x1e385e,x,.04,-2,x===-2?1.55:1.05,.014,.87);
const pawns=[];
for(let x=0;x<8;x++)for(let z=0;z<8;z++){
  const px=(x-3.5)*.277,pz=(z-3.5)*.277;
  box(table,(x+z)%2?0x542727:0xffdc9a,px,1.81,pz,.277,.06,.277);
  if(x>1&&x<6)continue;
  const movable=(x===1||x===6)&&z===4;
  const piece=movable?group(lodge,px-2,1.84,pz-2):group(table,px,1.84,pz);
  if(movable)pawns.push(piece);
  const c=x<4?0xfffbe2:0x201528;
  disc(piece,c,0,.04,0,.106,.08);
  tip(piece,c,0,.15,0,.09,.28);
  ball(piece,c,0,.25,0,.076);
  if(x===0||x===7)box(piece,c,0,.33,0,.15,.09,.15);
}
for(const x of [-4.65,.65]){
  disc(furniture,wood,x,.46,-2,.4,.9);
  ball(furniture,0xca2233,x,.93,-2,.98,.39,1);
  if(x<0)ball(furniture,0xb0172b,x-1,1.71,-2,.46,1.53,1.2);
}
// Sleeping nook and kitchen.
box(furniture,wood,9,.48,3,4.4,.94,6.3);
box(furniture,0xffeee6,9,1.07,3,4.4,.43,6.25);
box(furniture,0x158075,9,1.36,3.92,4.46,.27,4.53);
for(const x of [8,10])ball(furniture,0xfff3da,x,1.48,.86,.96,.26,.62);
for(let i=0;i<4;i++)box(furniture,0xffbb5b,9,1.51,2.4+i,4.46,.05,.1);
box(furniture,0x17665e,-10,1,3,3.2,2,7);
box(furniture,trim,-10,2.1,3,3.4,.25,7.15);
for(let j=0;j<5;j++){
  box(furniture,0x289481,-8.36,1,j*1.32+.36,.14,1.7,1.21);
  ball(furniture,'#ffcf70',-8.22,1.46,j*1.32+.36,.09);
  disc(furniture,0xe5b779,-9.2,2.33,j*.54+2,.24,.17);
  for(let k=0;k<4;k++)ball(furniture,wood,-9.2+rand()*.25-.1,2.42,j*.54+2+rand()*.25-.1,.04);
}
disc(furniture,0xca2638,-9.4,2.64,1,.4,.86);
disc(furniture,0x562820,-9.4,3.08,1,.36,.03);
mesh(furniture,new T.TorusGeometry(.27,.075,8,18),0xca2638,-9.02,2.7,1,1,1,1);
// Max watches the player and wags his tail.
const dog=group(lodge,.65,1.18,-2),fur=0xcd7029;
const muzzle=group(dog,0,1.4,.09);
ball(dog,fur,0,.62,0,.45,.73,.48);
ball(muzzle,fur,0,0,0,.54,.52,.51);
ball(muzzle,0xffb05e,0,-.14,.45,.41,.26,.51);
ball(muzzle,0x301823,0,-.05,.9,.184,.125,.14);
disc(dog,0xcc1729,0,1,0,.46,.17);
ball(dog,'#ffdc63',0,.88,.45,.12);
for(const s of [-1,1]){
  ball(muzzle,0x853912,s*.51,-.18,0,.21,.59,.24).rotation.z=s*.22;
  ball(muzzle,0xfffcdf,s*.19,.13,.45,.14,.18,.09);
  ball(muzzle,0x301a20,s*.17,.13,.53,.078,.12,.05);
  ball(dog,fur,s*.23,.31,.31,.13,.38,.15);
  ball(dog,0xffbc72,s*.23,.08,.45,.16,.11,.23);
}
const wag=group(dog,0,.27,-.35);
ball(wag,fur,0,.17,-.4,.13,.14,.54).rotation.x=.4;
const dogStar=star(dog,0,2.53,0,.27);
const obstructions=[[-2,-2,1.98,1.96,1.8],[-4.9,-2,1.3,1.3,3],[.65,-2,1.12,1.12,2.9],[9,3,2.55,3.45,1.52],[-10,3,2,3.9,2.3],[6.6,-8,3.4,2.2,7]];
// Batch static shapes independently for each cutaway wall.
function batchStatic(root,except=[]){
  const sets=new Map();
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  root.traverse(m=>{
    if(!m.isMesh||except.includes(m))return;
    const key=m.geometry.uuid+m.material.uuid;
    if(!sets.has(key))sets.set(key,[]);
    sets.get(key).push(m);
  });
  for(const list of sets.values()){
    if(list.length<2)continue;
    const batch=new T.InstancedMesh(list[0].geometry===sphere?lowBall:list[0].geometry,list[0].material,list.length);
    list.forEach((m,i)=>{batch.setMatrixAt(i,inverse.clone().multiply(m.matrixWorld));m.parent.remove(m)});
    root.add(batch);
  }
}
batchStatic(furniture);
walls.forEach(w=>batchStatic(w,flames));

const festival=group(scene),plaza=group(festival);
const wheel=group(festival,19,10,-18),cabs=[];
for(const r of [7.25,7.8,1.3])mesh(wheel,new T.TorusGeometry(r,.135,8,64),r===7.8?'#ffdf76':0xd92847,0,0,0,1,1,1);
for(let i=0;i<12;i++){
  const a=i*PI/6;
  box(wheel,0x254b75,0,0,0,.14,14.6,.14).rotation.z=a;
  const cab=group(wheel,7.55*Math.sin(a),7.55*Math.cos(a),.6);
  cabs.push(cab);
  ball(cab,colors[i%4],0,-.65,0,1.14,.75,.82);
  box(cab,'#ffe590',0,.06,0,1.56,.8,.78);
  tip(cab,colors[i%4],0,.72,0,1.29,.61);
  for(let j=0;j<5;j++)ball(wheel,bulbs[i%4],7.5*Math.sin(a+j*PI/30),7.5*Math.cos(a+j*PI/30),.16,.125);
}
for(const s of [-1,1])box(plaza,0x9e2047,19+s*2,5,-18.6,.67,11,.68).rotation.z=s*.39;
star(wheel,0,0,.45,1.3);
for(let i=0;i<3;i++){
  const stall=group(plaza,-26,0,-10+i*10);
  stall.rotation.y=PI/2;
  box(stall,wood,0,.82,0,6,1.62,2.45);
  for(const s of [-1,1])box(stall,trim,s*2.82,2.5,0,.18,4,.18);
  for(let j=-4;j<=4;j++){
    const c=j%2?snow:colors[i];
    box(stall,c,j*.71,4.31,0,.72,.27,3.9).rotation.x=.17;
    ball(stall,c,j*.71,3.92,1.89,.37,.4,.15);
    ball(stall,bulbs[(j+4)%4],j*.71,3.44,1.84,.104);
    if(i===0)ball(stall,j%2?0xc73220:0x88bc25,j*.57,1.91,.75,.31);
    if(i===1)tip(stall,0x117041,j*.57,2.2,.63,.32,1.23);
    if(i===2)disc(stall,j%2?0xb22029:0xf8de99,j*.57,1.96,.65,.218,.68);
  }
}
for(const [x,z] of [[8,12],[-13,10],[14,-10],[-7,-18]]){
  const man=group(plaza,x,0,z);
  ball(man,snow,0,.84,0,.96);
  ball(man,snow,0,2,0,.69);
  disc(man,0xd12641,0,1.58,0,.68,.19);
  disc(man,0x232340,0,2.92,0,.48,.64);
  disc(man,0x232340,0,2.64,0,.73,.11);
  tip(man,0xff7421,0,2,.84,.116,.62).rotation.x=PI/2;
  for(const s of [-1,1]){
    ball(man,0x222234,s*.23,2.22,.61,.079);
    box(man,wood,s*.99,1.29,0,.087,1.33,.1).rotation.z=-s*.94;
  }
}
const notes=[262,294,330,349,392,440,494,523];
const keysPath=notes.map((_,i)=>box(festival,bulbs[i%4],-7+i*2,.075,17,1.85,.15,3.4));
batchStatic(plaza);
const outside=group(scene);
for(const list of batches.values())outside.add(list.batch);
outside.add(sky,snowfall,finale,festival,...gifts);
let indoors=false,activity='',lastKey=-1,turn=0;
// Only the explicit shortcut changes location. Doorways are ordinary floor.
function visit(home){
  riding=false;basket.visible=false;cabs[6].visible=true;
  $('jump').textContent='קפיצה';
  if(lastKey>=0)keysPath[lastKey].scale.y=.15;
  if(home)pos.set(-1.55,0,-27.65);
  else pos.set(0,0,10);
  vy=burst=0;grounded=true;face=1;activity='';lastKey=-1;
  yaw=home?0:PI;pitch=home?.32:-.09;zoom=1;hero.rotation.y=yaw;
  locateHouse();
  story();
}
// Step onto the striped platform and use Jump to ride one revolution.
const wheelSpeed=.34;
let riding=false,rideAngle=0;
const platform=group(festival,19,0,-14);
for(let j=-3;j<=3;j++)box(platform,j%2?0x22989c:0xffcc50,j*.8,.08,0,.8,.16,3.3);
for(const s of [-1,1]){
  box(platform,0xe73b43,s*2.67,1.2,0,.18,2.4,.18);
  star(platform,s*2.67,2.55,0,.48);
}
const nearRide=()=>!indoors&&Math.abs(pos.x-19)<3.1&&Math.abs(pos.z+14)<2.15&&pos.y<.65;
const basket=group(festival);
disc(basket,0xaa2542,0,-.18,0,1.35,.36);
for(let i=0;i<10;i++){
  const a=i*PI/5;
  box(basket,0xffc245,1.22*Math.sin(a),.48,1.22*Math.cos(a),.09,1,.09);
}
mesh(basket,new T.TorusGeometry(1.22,.074,8,32),0xe92d40,0,.96,0,1,1,1).rotation.x=PI/2;
function ride(on){
  basket.visible=on;cabs[6].visible=!on;
  riding=on;
  vy=0;grounded=true;yaw=0;pitch=.22;zoom=1;hero.rotation.y=0;
  if(on){
    rideAngle=0;
    chime([392,494,587,784]);
  }else{
    pos.set(19,0,-11.2);
    story();
    $('jump').textContent='קפיצה';
    chime([587,494,392]);
  }
}
function rideFrame(dt){
  rideAngle+=dt*wheelSpeed;
  if(rideAngle>=PI*2){ride(false);return}
  const sweep=Math.cos(rideAngle-dt*wheelSpeed)-Math.cos(rideAngle);
  yaw+=sweep*.72;pitch=clamp(pitch+sweep*.21,.04,1.18);hero.rotation.y=yaw;
  wheel.rotation.z=rideAngle;
  for(const cab of cabs)cab.rotation.z=-rideAngle;
  pos.set(19+7.55*Math.sin(rideAngle),10-7.55*Math.cos(rideAngle),-16.48);
  basket.position.copy(pos);
  shade.visible=false;
  $('task').textContent='מעל הגגות של הכפר';
  $('guide').textContent='סובבו את המצלמה • קפיצה כדי לרדת';
  $('arrow').hidden=true;
  $('jump').textContent='לרדת';
}
const outdoorShadow=shade.material,indoorShadow=new T.MeshBasicMaterial({color:0x26304a,transparent:true,opacity:.42});
function switchPlace(){
  visit(currentHouse!==grinchHome);chime(indoors?[392,523,659]:[659,523,392]);
}
function interior(){
  const localZ=pos.z-lodge.position.z;
  const near=(x,z,r)=>Math.hypot(pos.x-x,localZ-z)<r;
  muzzle.rotation.y=clamp(Math.atan2(pos.x-.65,localZ+2),-1.1,1.1);
  wag.rotation.y=Math.sin(clock*12)*.86;
  dogStar.position.y=2.52+Math.sin(clock*5)*.11;
  glow.intensity=1.6+.3*Math.sin(clock*14);
  flames.forEach((m,i)=>m.scale.y=1.9+.56*Math.sin(clock*9+i));
  const next=near(.65,-2,2.5)?'מקס שמח לראות אתכם!':near(-2,-2,3.5)?'שחמט עם מקס':near(6.6,-5.8,3.5)?'מתחממים ליד האח':near(-5.5,5.94,2)?'רכבת קטנה מסתובבת בבית!':near(-8,3,3)?'שוקו חם ועוגיות':near(9,3,3.9)?'חלומות מתוקים':near(-5,-7,3)?'סיפורים לפני השינה':'';
  if(next&&next!==activity){
    if(next==='שחמט עם מקס'){
      turn=(turn+1)%4;
      pawns[0].position.x=-2.6925+Math.ceil(turn/2)*.277;
      pawns[1].position.x=-1.3075-Math.floor(turn/2)*.277;
    }
    sparkle(0xffcc56);chime(next.includes('מקס')?[523,659,784]:[330,494]);
  }
  activity=next;
  dog.position.y=1.18+(next.startsWith('מקס')?Math.abs(Math.sin(clock*6))*.43:0);
  $('task').textContent='הבית של הגרינץ׳';
  $('guide').textContent=next||'גלו את הבית • הפתח מתחת לכוכב מוביל לכפר';
  $('arrow').hidden=true;
}
function townLife(frameSeconds){
  if(nearRide()){
    $('task').textContent='גלגל ענק';
    $('guide').textContent='קפצו כדי לעלות לסיבוב!';
    $('arrow').hidden=true;
    $('jump').textContent='לעלות';
  }else{
    $('task').textContent=messages[goal];
    for(const house of houses){
      const [x,z]=house.local(pos.x,pos.z);
      if(Math.abs(x)<3.45&&z>house.depth&&z<house.depth+4.6){
        $('task').textContent=house.name+' • הכניסה פתוחה';
        break;
      }
    }
    $('jump').textContent='קפיצה';
  }
  wheel.rotation.z+=wheelSpeed*frameSeconds;
  for(const cab of cabs)cab.rotation.z=-wheel.rotation.z;
  const key=keysPath.findIndex(m=>Math.abs(m.position.x-pos.x)<1&&Math.abs(pos.z-17)<1.7&&pos.y<.5);
  if(key!==lastKey){
    if(lastKey>=0)keysPath[lastKey].scale.y=.15;
    if(key>=0){keysPath[key].scale.y=.47;chime([notes[key]])}
    lastKey=key;
  }
}
