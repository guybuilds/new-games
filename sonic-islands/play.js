'use strict';
const pos=runner.position,velocity=new T.Vector3(),volume=GameTools.audioSettings();
let time=0,yaw=0,pitch=.167,zoom=1,vy=0,grounded=true,jumps=0,boost=0;
let ride=null,lock=0,cooldown=0,paused=false,messageEnd=0,score=0,found=0,heading=0;
const saveKey='guy.islands.jewels.1';
try{
  const saved=JSON.parse(localStorage.getItem(saveKey));
  for(const g of jewels)if(saved?.includes(g.id)){
    g.found=true;found++;g.el.classList.add('found');g.m.visible=false;
  }
}catch{}
let audio;
function chime(notes){
  if(!volume.level||!window.AudioContext)return;
  audio ||= new AudioContext();
  if(audio.state==='suspended')audio.resume();
  notes.forEach((hz,i)=>{
    const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime+.096*i;
    osc.frequency.value=hz;
    amp.gain.setValueAtTime(.14,t);amp.gain.exponentialRampToValueAtTime(.001,t+.41);
    osc.connect(amp);amp.connect(volume.output(audio));osc.start(t);osc.stop(t+.42);
  });
}
function announce(text,seconds=2.25){
  $('notice').textContent=text;messageEnd=time+seconds;
}
function jump(){
  if(ride||paused)return;
  if(tour>=0){tour=-1;jumps=0}
  if(!grounded&&jumps>=2)return;
  vy=form===2?20:17.8;grounded=false;jumps++;chime([495,740]);
}
function dash(){
  if(paused||ride||tour>=0)return;
  boost=1.16;chime([350,525,787]);
}
function beach(){
  tour=-1;pos.set(0,6,37);velocity.set(0,0,0);
  ride=null;vy=boost=lock=yaw=jumps=0;heading=-.55;
  pitch=.167;zoom=1;grounded=true;portrait=0;
  runner.rotation.set(0,heading,0);view(0,true);
}
const keys=new Set(),stick=$('stick'),knob=stick.firstElementChild;
let stickX=0,stickY=0,touchJump=false,previous=[],padMode,menuIndex=0;
const menuItems=[...document.querySelectorAll('section button,section a')];
function pause(on){
  paused=on;$('menu').hidden=!on;$('hud').hidden=on;
  keys.clear();stickX=stickY=0;touchJump=false;knob.style.transform='';
  menuIndex=0;
  if(on)menuItems[0].focus();else document.activeElement.blur();
}
$('pause').onclick=()=>pause(true);
$('resume').onclick=()=>pause(false);
$('return').onclick=()=>{beach();pause(false)};
$('face').onclick=()=>portrait=2;
$('dash').onpointerdown=dash;
$('jump').onpointerdown=e=>{
  $('jump').setPointerCapture(e.pointerId);touchJump=true;jump();
};
$('jump').onlostpointercapture=()=>touchJump=false;
buttons.forEach((b,i)=>b.onclick=()=>change(i));
addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!e.repeat)return pause(!paused);
  if(paused)return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Space')jump();
  if(e.code==='KeyE')change(form+1);
  if(e.code==='KeyQ')portrait=2;
  if(e.code==='KeyR')beginTour();
  if(e.code.startsWith('Shift'))dash();
  if(/^Digit[1-3]$/.test(e.code))change(+e.code[5]-1);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>pause(true));
if(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');
function drag(e){
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const d=Math.max(r.width*.34,Math.hypot(x,y));
  stickX=x/d;stickY=-y/d;
  knob.style.transform='translate('+stickX*32+'px,'+(-stickY*32)+'px)';
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);drag(e)};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))drag(e)};
stick.onlostpointercapture=()=>{stickX=stickY=0;knob.style.transform=''};
const canvas=renderer.domElement,pointers=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId);if(!old||paused)return;
  const other=[...pointers.values()].find(p=>p!==old);
  if(other){
    const dist=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);
    zoom=clamp(zoom*dist(old)/Math.max(1,dist(e)),.72,1.68);
  }else{
    yaw-=(e.clientX-old.clientX)*.007;
    pitch=clamp(pitch+(e.clientY-old.clientY)*.005,.035,1.16);
  }
  pointers.set(e.pointerId,e);
};
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.001,.72,1.68);
function controls(dt){
  const pad=GameTools.getGamepad(),down=i=>!!pad?.buttons[i]?.pressed;
  const pressed=i=>down(i)&&!previous[i];
  const axis=i=>Math.abs(pad?.axes[i])>.2?pad.axes[i]:0;
  if(padMode!==!!pad){
    padMode=!!pad;
    $('help').textContent=pad?'A קפיצה  •  X צורה  •  B טורבו  •  Y פנים  •  ☰ תפריט':'חיצים לתנועה  •  רווח לקפיצה  •  E צורה  •  Shift טורבו  •  Q פנים  •  Esc תפריט';
  }
  if(document.hasFocus()){
    if(pressed(9))pause(!paused);
    else if(paused){
      if(pressed(1))pause(false);
      if(pressed(12)||pressed(13)){
        menuIndex=(menuIndex+(pressed(13)?1:2))%3;
        menuItems[menuIndex].focus();
      }
      if(pressed(14)||pressed(15))volume.adjust(pressed(15)?5:-5);
      if(pressed(0))menuItems[menuIndex].click();
    }else{
      if(pressed(0))jump();
      if(pressed(1))dash();
      if(pressed(2)||pressed(5))change(form+1);
      if(pressed(4))change(form-1);
      if(pressed(3))portrait=2;
      if(pressed(8))beginTour();
      yaw-=axis(2)*dt*2.8;
      pitch=clamp(pitch+axis(3)*dt*1.75,.035,1.16);
    }
  }
  previous=pad?Array.from(pad.buttons,b=>b.pressed):[];
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  return {
    x:stickX+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+axis(0)+down(15)-down(14),
    y:stickY+held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-axis(1)+down(12)-down(13),
    hold:touchJump||down(0)||keys.has('Space')
  };
}
// A guided victory lap. Jump releases the player anywhere along the route.
const route=new T.CatmullRomCurve3([
  [0,6,37],[-17,14,33],[-44,22,24],[-46,26,-22],[-15,33,-48],
  [14,33,-48],[45,26,-25],[53,23,18],[23,14,37],[0,6,37]
].map(p=>new T.Vector3(...p)));
const gate=group(scene,0,8,37);
for(let i=0;i<7;i++){
  const arc=new T.TorusGeometry(2.53+i*.126,.079,6,42,PI);
  mesh(gate,arc,new T.MeshBasicMaterial({color:gems[i][4]}),0,-1.95,0);
}
const skyPass=$('skyPass');
let tour=-1;
function beginTour(){
  if(found<7||paused||ride||tour>=0)return;
  beach();tour=0;skyPass.hidden=true;
  announce('רכבת הקשת • קפצו כדי לרדת',3);
  chime([392,494,587,784,988]);
}
skyPass.onclick=beginTour;
function glideRoute(dt){
  tour+=dt/16;
  if(tour>=1){beach();chime([659,784,1047]);return}
  route.getPointAt(tour,pos);
  const headingVector=route.getTangentAt(tour);
  heading=Math.atan2(headingVector.x,headingVector.z);
  runner.rotation.y=heading;
  yaw=heading+PI;
  pitch=.23+Math.sin(tour*PI)*.23;
  grounded=false;
}

function enterLoop(track){
  ride={track,t:0,from:pos.clone()};velocity.set(0,0,0);vy=0;grounded=true;
  announce('לולאת הטורבו!',1);chime([440,554,660,880]);
}
function rideLoop(dt){
  const {track:l,from}=ride;
  ride.t+=dt;
  const a=clamp((ride.t-.19)/2.32,0,1)*tau;
  pos.copy(l.point(a,.14)).lerp(from,Math.max(0,1-ride.t/.19));
  runner.rotation.set(0,l.angle,0);
  runner.rotateZ(a);runner.rotateY(PI/2);
  if(a>=tau){
    heading=l.angle+PI/2;velocity.set(Math.sin(heading)*15,0,Math.cos(heading)*15);
    runner.rotation.set(0,heading,0);ride=null;lock=1.8;jumps=0;
    chime([740,988]);
  }
}
function step(dt,input){
  if(tour>=0)return glideRoute(dt);
  if(ride)return rideLoop(dt);
  lock-=dt;cooldown-=dt;boost=Math.max(0,boost-dt);
  let {x,y}=input;
  if(boost>0&&Math.hypot(x,y)<.1)y=1;
  const len=Math.hypot(x,y),mag=Math.max(1,len);
  const speed=([14,19,23][form]+(boost>0?17:0))/mag;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const blend=1-Math.exp(-dt*(len>.1?10:14));
  velocity.x+=((x*c-y*s)*speed-velocity.x)*blend;
  velocity.z+=((-y*c-x*s)*speed-velocity.z)*blend;
  if(len>.1)heading=Math.atan2(velocity.x,velocity.z);
  const target=portrait>0?yaw:heading;
  runner.rotation.y+=Math.atan2(Math.sin(target-runner.rotation.y),Math.cos(target-runner.rotation.y))*(1-Math.exp(-dt*16));
  // Launch from the foot of a ledge, then cross its lip in the air.
  const nextX=clamp(pos.x+velocity.x*dt,-72,72),nextZ=clamp(pos.z+velocity.z*dt,-68,64);
  const rise=floorAt(nextX,nextZ)-pos.y;
  if(rise>.24){
    if(vy<=0){vy=Math.sqrt(68*(rise+.86));grounded=false}
    if(floorAt(nextX,pos.z)<=pos.y+.24)pos.x=nextX;
    else if(floorAt(pos.x,nextZ)<=pos.y+.24)pos.z=nextZ;
  }else{pos.x=nextX;pos.z=nextZ}
  const floor=floorAt(pos.x,pos.z);
  if(form===2&&input.hold)vy=Math.min(vy+65*dt,14);
  else vy-=34*dt;
  if(form===1&&input.hold)vy=Math.max(vy,-2.5);
  pos.y+=vy*dt;
  if(pos.y>40){vy=0;pos.y=40}
  if(pos.y<=floor){
    pos.y=floor;vy=0;jumps=0;grounded=true;
  }else grounded=false;
  if(cooldown<=0&&pos.y<=floor+1.4&&vy<=0){
    for(const p of springs)if(Math.hypot(p.x-pos.x,p.z-pos.z)<1.96){
      vy=32;grounded=false;cooldown=1;jumps=1;chime([330,659,988]);break;
    }
  }
  if(lock<=0&&len>.1)for(const l of loops){
    if(Math.hypot(pos.x-l.x,pos.z-l.z)<3.3&&Math.abs(pos.y-l.y)<2.6){enterLoop(l);break}
  }
}
function collect(dt){
  let sound=false;
  const reach=form===2?4.4:form===1?3:1.7;
  for(const g of goodies){
    if(g.timer>0){g.timer-=dt;g.m.visible=false;continue}
    const d=Math.hypot(g.home.x-pos.x,g.home.y-pos.y-1.37,g.home.z-pos.z);
    g.m.visible=d<60;
    if(!g.m.visible)continue;
    g.m.rotation.y=time*2.74+g.home.x*.18;
    if(d<reach){
      g.m.visible=false;g.timer=20;score++;sound=true;
      $('score').textContent=String(score).padStart(3,'0');
    }
  }
  if(sound)chime([988,1319]);
  let nearest=Infinity,goal;
  for(const g of jewels){
    if(g.found)continue;
    g.m.rotation.y=time*1.63;
    g.m.position.y=g.home.y+.3*Math.sin(time*3);
    const dx=g.home.x-pos.x,dz=g.home.z-pos.z,dy=g.home.y-pos.y-1.37;
    const d=Math.hypot(dx,dy,dz);
    if(d<2.55){
      g.found=true;found++;g.el.classList.add('found');g.m.visible=false;
      try{localStorage.setItem(saveKey,JSON.stringify(jewels.filter(j=>j.found).map(j=>j.id)))}catch{}
      flash=1;chime([523,659,784,988,1047,1319]);
      announce(found===7?'כל שבע האבנים אצלכם! הקשת נדלקה!':'אבן חן!  '+found+' מתוך 7',3);
    }else if(d<nearest){nearest=d;goal=g}
  }
  gate.visible=found===7&&tour<0;
  skyPass.hidden=found!==7||tour>=0||!!ride;
  $('nav').hidden=found===7&&tour<0;
  $('arrow').hidden=!goal;
  if(goal){
    $('arrow').style.transform='rotate('+(Math.atan2(goal.home.x-pos.x,pos.z-goal.home.z)+yaw)+'rad)';
    $('destination').textContent=goal.name+'  •  '+Math.round(nearest)+' מ׳';
  }else $('destination').textContent='קפצו כדי לרדת';
}
const rainbow=group(scene,0,0,-57);
gems.forEach((g,i)=>mesh(rainbow,new T.TorusGeometry(33+i*1.2,.69,6,64,PI),new T.MeshBasicMaterial({color:g[4]}),0,0,0));
const eye=new T.Vector3(),focus=new T.Vector3(),desired=new T.Vector3();
function view(dt,snap=false){
  const portraitMode=camera.aspect<.85;
  const d=(tour>=0?11.5:(portraitMode?8:6.55))*zoom+Math.min(3,velocity.length()*.09);
  const lift=1.67;
  desired.set(pos.x+Math.sin(yaw)*Math.cos(pitch)*d,pos.y+lift+Math.sin(pitch)*d,pos.z+Math.cos(yaw)*Math.cos(pitch)*d);
  focus.copy(pos);focus.y+=lift;
  if(ride){
    const l=ride.track;
    const range=l.r*(portraitMode?4.8:2.58);
    desired.set(l.x+Math.sin(l.angle)*range,l.y+l.r+3,l.z+Math.cos(l.angle)*range);
    focus.lerp(new T.Vector3(l.x,l.y+l.r,l.z),.65);
  }else{
    desired.y=Math.max(desired.y,Math.min(pos.y+8,floorAt(desired.x,desired.z)+1.95));
  }
  eye.lerp(desired,snap?1:1-Math.exp(-dt*10));
  focusPoint.copy(pos);focusPoint.y+=1.68;
  camera.position.copy(eye);camera.lookAt(focus);sky.position.copy(eye);
  shadow.visible=!ride&&tour<0;shadow.position.set(pos.x,floorAt(pos.x,pos.z)+.127,pos.z);
  shadow.scale.set(.81,.52,1);
  shadow.material.opacity=.32/(1+.08*(pos.y-floorAt(pos.x,pos.z)));
}
let last=performance.now();
function frame(now){
  const dt=clamp((now-last)/1000,0,.075);last=now;
  const input=controls(dt);
  if(!paused){
    time+=dt;
    const steps=Math.ceil(dt/.011);
    for(let i=0;i<steps;i++)step(dt/steps,input);
    collect(dt);
    pose(dt,ride||tour>=0?24:velocity.length());flow(time);
    for(const m of sails)m.rotation.z=time*.75;
    rainbow.visible=found===7;
    $('notice').style.opacity=time<messageEnd?1:0;
    view(dt);renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);
}
beach();change(0,true);
requestAnimationFrame(frame);
