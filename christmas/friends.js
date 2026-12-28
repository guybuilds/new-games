'use strict';
// Each character uses the same foot origin and camera anchor as the Grinch.
for(const x of [-2.68,0,2.68])ball(outside,0x4c659b,x-7,.022,7,.83,.017,.46);
const names=['הגרינץ׳','בובספוג','פטריק','סקווידוויד'];
const ink=0x251729, yellow=0xffdb11, pink=0xff847d, sea=0x8ccbb7;
const visitors=group(outside,-7,0,7);
const roster=[body];
let character=0;
function friend(id,skin){
  const model=group(visitors), animated=[],expressions=[];
  const sponge=id===1,pat=id===2;
  const faceY=sponge?2.64:pat?2.58:3.05;
  const eyeX=sponge?.332:pat?.219:.203;
  const depth=sponge?.405:pat?.409:.475;
  const details=group(model);
  if(sponge){
    box(details,yellow,0,2.41,0,1.83,1.67,.81);
    for(let i=-3;i<=3;i++)ball(details,yellow,i*.266,3.19,0,.153,.132,.405);
    box(details,0xfffaf2,0,1.48,0,1.82,.26,.83);
    box(details,0xa95224,0,1.155,0,1.8,.41,.81);
    for(let j=-2;j<=2;j++)box(details,ink,j*.37,1.29,.42,.24,.072,.026);
    box(details,0xd51122,0,1.412,.46,.15,.31,.058);
    box(details,0xd51122,0,1.29,.46,.17,.17,.067).rotation.z=PI/4;
    ball(details,0xffda23,0,2.38,.56,.123,.111,.326);
    for(const s of [-1,1]){
      for(const [x,y,r] of [[.77,3.07,.092],[.79,2.79,.06],[.76,1.82,.118],[.61,1.97,.052]]){
        ball(details,0xba9e19,s*x,y,.409,r,r*1.2,.024);
        ball(details,0xba9e19,s*x,y,-.409,r,r*1.2,.024);
      }
      for(let j=-1;j<=1;j++)box(details,ink,s*eyeX+j*.19,3.015-Math.abs(j)*.04,.468,.043,.26,.042).rotation.z=-j*.47;
      for(let j=0;j<3;j++)ball(details,0xef641d,s*(.57+j*.063),2.298+(j%2)*.08,.43,.026);
      box(details,0xfffdfa,s*.119,2.105,.49,.19,.19,.071);
    }
  }else if(pat){
    ball(details,pink,0,1.57,0,.89,.72,.65);
    const torso=new T.LatheGeometry([[.71,1.56],[.765,1.79],[.739,1.96],[.57,2.25],[.44,2.7],[.32,3.06],[.2,3.34],[.13,3.41],[0,3.45]].map(a=>new T.Vector2(...a)),32);
    mesh(details,torso,pink,0,0,0,1,1,.83);
    ball(details,0x96d53a,0,.99,0,.895,.536,.65);
    disc(details,0x96d53a,0,1.257,0,.888,.2).scale.z=.645;
    for(const s of [-1,1]){
      ball(details,0x96d53a,s*.43,.693,0,.427,.22,.49);
      for(let j=0;j<4;j++)ball(details,0x913ab2,s*.49+.12*Math.cos(j*PI/2),.98+.12*Math.sin(j*PI/2),.53,.11,.1,.047);
    }
    ball(details,0xbc5044,0,1.55,.65,.045,.035,.024);
  }else{
    ball(details,sea,0,3.42,-.04,.75,.51,.58);
    ball(details,sea,0,2.95,0,.455,.59,.45);
    ball(details,sea,0,2.59,.2,.663,.174,.267);
    ball(details,sea,0,2.7,.691,.139,.392,.168).rotation.x=-.39;
    ball(details,sea,0,2.44,.807,.174,.197,.17);
    for(let j=-1;j<=1;j++)line(details,0x386f64,[[-.23,3.49+j*.071,.48],[0,3.52+j*.071,.53],[.23,3.49+j*.071,.48]],.012);
    for(const s of [-1,1])for(let j=0;j<3;j++)ball(details,0x437b71,s*(.32+j*.08),3.65-j*.062,.38,.03);
    disc(details,sea,0,2.21,0,.154,.72);
    tip(details,0xb07a29,0,1.53,0,.48,1.64);
    disc(details,0xb07a29,0,1.73,0,.31,.5);
    ball(details,sea,0,.85,0,.355,.25,.29);
  }
  for(const s of [-1,1]){
    const eye=group(details,s*eyeX,faceY,depth);
    ball(eye,id===3?0xffeda4:0xfffefa,0,0,0,eyeX,.327,.14);
    if(sponge)ball(eye,0x2e9ee4,-s*.063,0,.13,.154,.17,.046);
    ball(eye,id===3?0x8b2514:ink,-s*.058,-.012,.164,sponge?.09:.058,.109,.031);
    ball(eye,'#ffffff',-s*.077,.04,.194,.024);
    if(id===3)ball(eye,sea,0,.18,.102,.196,.167,.086);
    const brow=box(model,ink,s*eyeX,faceY+.347,depth+.14,sponge?.42:.249,.045,.043);
    const tear=ball(model,'#5bdbff',s*eyeX,faceY-.348,depth+.17,.052,.093,.042);
    expressions.push({brow,s,tear});
    const leg=group(model,s*(sponge?.48:.34),sponge?1:.77,0);
    const arm=group(model,s*(sponge?.94:pat?.59:.27),sponge?1.91:pat?2.03:1.89,0);
    animated.push({s,arm,leg});
    if(sponge){
      disc(leg,yellow,0,-.21,0,.079,.5);
      disc(leg,0xffffff,0,-.58,0,.099,.43);
      disc(leg,0xd32722,0,-.46,0,.105,.05);
      disc(leg,0x227aa0,0,-.54,0,.105,.05);
      ball(leg,ink,s*.061,-.858,.087,.21,.143,.296);
      ball(arm,0xfff9ee,0,0,0,.194,.218,.23);
    }else if(pat){
      tip(leg,pink,0,-.35,0,.29,.8).rotation.z=PI;
      ball(leg,pink,0,-.65,0,.1,.118,.1);
      tip(arm,pink,s*.515,-.285,0,.298,1.32).rotation.z=-s*2.07;
      ball(arm,pink,s*.138,-.05,0,.317,.291,.25);
      continue;
    }else{
      ball(arm,0xb07a29,0,-.058,0,.19,.22,.21);
      for(const j of [-1,1]){
        line(leg,sea,[[-s*.19,0,0],[0,-.34,j*.11],[s*.1,-.63,j*.28]],.086);
        ball(leg,sea,s*.17,-.665,j*.29,.227,.11,.184);
        for(let k=0;k<3;k++)ball(leg,0x815cac,s*(.08+.092*k),-.71,j*.29+.159,.044);
      }
    }
    const dx=s*(sponge?.23:.4);
    line(arm,skin,[[0,0,0],[dx,-.48,0],[dx,-.81,.13]],sponge?.069:.088);
    ball(arm,skin,dx,-.88,.14,.131,.145,.13);
  }
  const mouths=[.178,-.105,-.045,.115].map(curve=>{
    const pts=[];
    for(let j=-5;j<=5;j++){
      const t=j/5;
      pts.push([t*(sponge?.53:pat?.425:.56),(sponge?2.19:pat?2.03:2.57)+curve*t*t,sponge?.447:pat?.602-.13*t*t:.469-.111*t*t]);
    }
    return line(model,ink,pts,.026);
  });
  const badge=group(model,0,sponge?1.48:pat?1.65:1.49,pat?.68:.51);
  for(const s of [-1,1])ball(badge,'#ff3252',s*.071,0,0,.093,.16,.056).rotation.z=-s*.57;
  batchStatic(details);
  model.userData={animated,expressions,mouths,badge};
  roster.push(model);
}
friend(1,yellow);friend(2,pink);friend(3,sea);
function choose(id){
  character=(id+4)%4;
  let slot=0;
  roster.forEach((m,i)=>{
    if(i===character){hero.add(m);m.position.set(0,0,0);m.rotation.y=0}
    else{visitors.add(m);m.position.set((slot++-1)*2.68,0,0)}
  });
  $('swap').textContent='↻ '+names[character];
  face=1.6;hero.rotation.y=yaw;
  sparkle(forms[mood][2]);chime([523,659,784]);
}
function animateFriends(){
  roster.forEach((m,i)=>{
    const current=i===character;
    if(!current){
      m.rotation.y=clamp(Math.atan2(pos.x+7-m.position.x,pos.z-7),-1.15,1.15);
      m.position.y=.012+.012*Math.sin(clock*3+i);
    }else if(i)m.position.y=body.position.y;
    if(!i)return;
    const {animated,expressions,mouths,badge}=m.userData;
    const feeling=current?mood:(i===3?2:0);
    expressions.forEach(({brow,s,tear})=>{
      brow.rotation.z=forms[feeling][3]*s;tear.visible=feeling===1;
    });
    mouths.forEach((mouth,j)=>mouth.visible=j===feeling);
    badge.visible=feeling===3;badge.scale.copy(heart.scale);
    animated.forEach(({s,arm,leg},j)=>{
      leg.rotation.x=current?limbs[j].leg.rotation.x:0;
      arm.rotation.x=current?limbs[j].arm.rotation.x:0;
      arm.rotation.z=current?limbs[j].arm.rotation.z*.6:s*(.27+.23*Math.sin(clock*3+i));
    });
  });
}
roster.slice(1).forEach((m,i)=>m.position.x=(i-1)*2.68);
$('swap').onclick=()=>choose(character+1);
