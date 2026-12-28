'use strict';
const forms=[
  ['שמח','קפיצת־על',0xffd23d,.19],
  ['עצוב','רחיפה איטית בשלג',0x45baff,-.36],
  ['כועס','ריצה מהירה',0xff4424,.48],
  ['לב רחב','משיכת מתנות',0xff407d,-.12]
];

const messages=[
 'הגרינץ׳ לקח את המתנות… עכשיו הוא רוצה להחזיר אותן!',
 'מהכפר עולה שירה, גם בלי מתנות…',
 'הגרינץ׳ מקשיב. אולי חג המולד הוא יותר ממתנות?',
 'הלב שלו מתחיל לגדול! נשארה עוד מתנה אחת.',
 'כל המתנות נמצאו! חזרו אל עץ החג.',
 'חג שמח! הלב גדל פי שלושה והכפר מואר באהבה!'
];
const stops=[[5,7],[-20,15],[-19,-15],[20,-14]];
const gifts=stops.map(([x,z],i)=>{
  const item=gift(scene,x,z,colors[i]);
  star(item,0,2.45,0,.42);return item;
});
const volume=GameTools.audioSettings();
let audio;
function chime(notes){
  if(!window.AudioContext || !volume.level)return;
  audio ||= new AudioContext();
  if(audio.state==='suspended')audio.resume();
  notes.forEach((n,i)=>{
    const o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.13;
    o.frequency.value=n;gain.gain.setValueAtTime(.001,t);
    gain.gain.linearRampToValueAtTime(.22,t+.014);
    gain.gain.exponentialRampToValueAtTime(.001,t+.8);
    o.connect(gain);gain.connect(volume.output(audio));o.start(t);o.stop(t+.82);
  });
}
const pos=hero.position,keys=new Set(),formButtons=[...$('forms').children];
let finishedAt=0,mood=2,goal=0,clock=0,vy=0,grounded=true,paused=false;
let yaw=0,pitch=.19,zoom=1,face=0,burst=0,travel=0;
const origin=new T.Vector3();
function sparkle(color){
  burst=1;origin.copy(pos);origin.y+=1.6;
  ring.material.color.setHex(color);
  sparks[0].material.color.setHex(color);
}
function transform(i,silent=false){
  mood=i;
  const [name,power,color,angle]=forms[i];
  formButtons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  $('tip').textContent=name+'  •  '+power;
  brows.forEach(({brow,s})=>{brow.rotation.z=s*angle;brow.position.y=i===2?.222:.293});
  smiles.forEach((m,j)=>m.visible=i===j);
  tears.forEach(t=>t.visible=i===1);
  scarf.material.color.setHex(color);
  heart.visible=i===3;
  face=1.4;
  if(!silent){sparkle(color);chime([392,494,587,784].slice(0,i+1))}
}
function jump(){
  if(riding||nearRide()){ride(!riding);return}
  if(grounded){
    vy=indoors?11:(mood===0?25:15);
    grounded=false;chime([440,659]);
  }
}
function story(){
  $('task').textContent=messages[goal];
  gifts.forEach((g,i)=>g.visible=i===goal);
}
function pause(on){
  paused=on;$('pause').hidden=!on;
  $('hud').style.visibility=on?'hidden':'visible';
  keys.clear();stickX=stickY=0;$('knob').style.transform='';
}
function restart(){
  gifts.forEach((g,i)=>g.position.set(stops[i][0],0,stops[i][1]));

  pos.set(0,0,13);goal=vy=yaw=0;pitch=.19;zoom=1;
  grounded=true;hero.rotation.y=0;
  choose(0);transform(2);story();visit(true);pause(false);
}
function act(code){
  if(code==='Escape')return pause(!paused);
  if(paused)return;
  if(code==='Space')jump();
  if(code==='KeyH')switchPlace();
  if(code==='KeyC')choose(character+1);
  if(code==='KeyE')transform((mood+1)%4);
  if(code==='KeyQ')face=2;
  if(/^Digit[1-4]$/.test(code))transform(Number(code.slice(-1))-1);
}
addEventListener('keydown',e=>{
  if(e.code==='Space'&&!paused)e.preventDefault();
  if(!e.repeat)act(e.code);
  if(!paused){keys.add(e.code);if(e.code==='Space')e.preventDefault()}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>pause(true));
$('resume').onclick=()=>pause(false);
$('menu').onclick=()=>pause(true);
$('reset').onclick=restart;
$('home').onclick=()=>switchPlace();
$('jump').onpointerdown=jump;
formButtons.forEach((b,i)=>b.onclick=()=>transform(i));
let stickX=0,stickY=0;
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');
addEventListener('touchstart',()=>document.body.classList.add('touch'),{once:true});
const stick=$('stick');
function steer(e){
  const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
  const d=Math.max(32,Math.hypot(x,y));
  stickX=x/d;stickY=-y/d;
  $('knob').style.transform='translate('+stickX*25+'px,'+(-stickY*25)+'px)';
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};
stick.onlostpointercapture=()=>{stickX=stickY=0;$('knob').style.transform=''};
const canvas=renderer.domElement,pointers=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId);
  if(!old||paused)return;
  const other=[...pointers.values()].find(v=>v!==old);
  if(other){
    const distance=v=>Math.hypot(other.clientX-v.clientX,other.clientY-v.clientY);
    zoom=clamp(zoom*distance(old)/Math.max(distance(e),1),.7,1.8);
  }else{
    yaw-=(e.clientX-old.clientX)*.007;
    pitch=clamp(pitch+(e.clientY-old.clientY)*.006,-.5,1.18);
  }
  pointers.set(e.pointerId,e);
};
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.001,.7,1.8);
let prev=[],padActive;
function controls(dt){
  const pad=GameTools.getGamepad();
  if(!!pad!==padActive){
    padActive=!!pad;
    $('help').textContent=pad?'LB RB דמות  •  A קפיצה  •  X רגש  •  B בית / כפר  •  Y פנים  •  ☰ תפריט':'חיצים לתנועה  •  C דמות  •  רווח לקפיצה  •  E רגש  •  H בית / כפר  •  Q פנים  •  Esc תפריט';
  }
  const down=i=>!!pad?.buttons[i]?.pressed,press=i=>down(i)&&!prev[i];
  const axis=i=>Math.abs(pad?.axes[i])>.18?pad.axes[i]:0;
  if(!document.hasFocus())return [0,0];
  if(press(9))pause(!paused);
  else if(paused){
    if(press(0)||press(1))pause(false);
    if(press(2))restart();
    if(press(3))location.href='../';
    if(press(14)||press(15))volume.adjust(press(15)?5:-5);
  }else{
    if(press(0))jump();
    if(press(1))switchPlace();
    if(press(2))transform((mood+1)%4);
    if(press(3))face=2;
    if(press(4)||press(5))choose(character+(press(5)?1:-1));
    yaw-=axis(2)*dt*2.2;
    pitch=clamp(pitch+axis(3)*dt*1.4,-.5,1.18);
  }
  prev=pad?Array.from(pad.buttons,b=>b.pressed):[];
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  return [held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stickX+axis(0)+down(15)-down(14),
    held('KeyW','ArrowUp')-held('KeyS','ArrowDown')+stickY-axis(1)+down(12)-down(13)];
}
// Keep the familiar camera-relative Free Roam controls as the player explores.
function move(dt,x,y){

  const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  const mx=-fz*x+fx*y,mz=fx*x+fz*y,len=Math.hypot(mx,mz);
  const speed=indoors?6:(mood===2?14:8);
  const walking=len>.04;
  face=Math.max(0,face-dt);
  if(walking){
    const step=speed*dt/Math.max(1,len);
    walkTown(mx*step,mz*step);
    travel+=dt*10;
  }
  const angle=face>0?yaw:walking?Math.atan2(mx,mz):hero.rotation.y;
  hero.rotation.y+=Math.atan2(Math.sin(angle-hero.rotation.y),Math.cos(angle-hero.rotation.y))*(1-Math.exp(-dt*12));
  vy-=dt*30;
  if(mood===1)vy=Math.max(vy,-2.7);
  const before=pos.y;
  pos.y+=vy*dt;
  locateHouse();
  const floor=0;
  if(indoors&&pos.y>currentHouse.height-4){
    pos.y=currentHouse.height-4;
    vy=Math.min(vy,0);
  }
  grounded=pos.y<=floor;
  if(grounded){pos.y=floor;vy=0}

  const walk=walking&&grounded?Math.sin(travel):0;
  for(const {arm,leg,s} of limbs){
    leg.rotation.x=s*walk*.7;
    arm.rotation.x=grounded?-s*walk*.66:-1;
    arm.rotation.z=s*(grounded?(mood===0?.48:mood===1?-.1:.1):1.3);
  }
  body.position.y=Math.abs(walk)*.09+Math.sin(clock*3)*.014;
  head.rotation.z=.045*Math.sin(clock*2);
  heart.scale.setScalar((goal===5?3:1.2)+Math.sin(clock*7)*.11);
  shade.position.set(pos.x,floor+.052,pos.z);shade.scale.set(.84,.01,.55);
}
function quest(dt){

  if(goal<4 && mood===3){
    const item=gifts[goal].position;
    if(Math.hypot(item.x-pos.x,item.z-pos.z)<14){
      item.x+=(pos.x-item.x)*Math.min(1,dt*5);
      item.z+=(pos.z-item.z)*Math.min(1,dt*5);
    }
  }
  gifts.forEach((g,i)=>{g.rotation.y=clock;g.position.y=.33+.25*Math.sin(clock*3+i)});
  if(goal===5){$('guide').textContent='אפשר להמשיך לטייל או להתחיל מחדש בתפריט';$('arrow').hidden=true;return}
  const dest=gifts[goal]?.position || new T.Vector3();
  const dx=dest.x-pos.x,dz=dest.z-pos.z,d=Math.hypot(dx,dz);
  $('arrow').hidden=false;
  $('arrow').style.transform='rotate('+(Math.atan2(dx,-dz)+yaw)+'rad)';
  $('guide').textContent=(goal<4?'מתנות '+goal+' מתוך 4':'עץ החג')+'  •  '+Math.ceil(d)+' מ׳';
  if(d<(goal===4?6.6:2.45)){
    goal++;story();
    if(goal===5){finishedAt=clock;transform(3,true);chime([392,494,587,784,659,784,988,1175])}
    else chime([523,659,784]);
    sparkle(0xffdf42);
  }
}
const finale=group(scene);
for(let i=0;i<75;i++){
  const a=i*2.4,y=i*.19,r=5.8-y*.31;
  ball(finale,'#fff684',Math.sin(a)*r,1+y,Math.cos(a)*r,.16);
}
function effects(dt){
  finale.visible=goal===5;
  finale.rotation.y=clock*.48;
  if(goal===5&&burst<=0&&clock-finishedAt<4)sparkle(0xff527b);
  burst=Math.max(0,burst-dt);
  ring.visible=burst>0;
  ring.position.copy(pos);ring.position.y+=.1;
  ring.scale.setScalar((1-burst)*5);
  sparks.forEach((m,i)=>{
    m.visible=burst>0;
    if(!m.visible)return;
    const a=i*2.4,r=(1-burst)*(2+i%6);
    m.position.set(origin.x+r*Math.sin(a),origin.y+(1-burst)*(i%9-2),origin.z+r*Math.cos(a));
    m.scale.setScalar(.18*burst);m.rotation.y=yaw;m.rotation.z=clock*3;
  });
  for(let i=1;i<flakes.length;i+=3){
    flakes[i]-=dt*(2+i%5);
    if(flakes[i]<-31)flakes[i]+=62;
  }
  flakeGeo.attributes.position.needsUpdate=true;
  snowfall.position.copy(pos);
}
const look=new T.Vector3();
function view(){
  const d=zoom*(camera.aspect<.8?9.6:7.8)*(riding?1.36:1);
  const tilt=indoors?clamp(pitch,.14,.86):Math.max(0,pitch);
  look.copy(pos);look.y+=1.89;
  camera.position.set(pos.x+Math.sin(yaw)*Math.cos(tilt)*d,look.y+Math.sin(tilt)*d,pos.z+Math.cos(yaw)*Math.cos(tilt)*d);
  revealInterior();
  focusPoint.copy(look);
  if(!indoors&&pitch<0)look.y-=pitch*d;
  camera.lookAt(look);sky.position.copy(camera.position);
  scene.fog.density=indoors?0:.009;
}
let last=performance.now();
function frame(now){
  const dt=clamp((now-last)/1000,0,.06);last=now;
  const [x,y]=controls(dt);
  if(!paused){
    clock+=dt;
    shade.visible=!riding;
    if(riding)rideFrame(dt);
    else{
      move(dt,x,y);
      if(indoors)exploreRoom(dt);
      else {quest(dt);townLife(dt)}
    }
    animateFriends();effects(dt);view();renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);
}
