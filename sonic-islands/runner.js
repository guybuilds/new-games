'use strict';
const runner=group(scene,0,6,37),rig=group(runner),head=group(rig,0,2.12,.044);
const coat=new T.MeshPhongMaterial({color:0x0750ea,specular:0x5165a2,shininess:35});
const cream=0xffbc73,white=0xfffcf3,ink=0x0d1025,red=0xeb1123;
const limbs=[],quills=[];
const iris=new T.MeshPhongMaterial({color:0x009a65});
ball(rig,coat,0,1.23,0,.418,.595,.394);
ball(rig,cream,0,1.21,.313,.313,.394,.124);
ball(head,coat,0,.035,-.053,.793,.74,.782);
const spike=new T.LatheGeometry([[0,-.29],[.22,-.21],[.355,-.04],[.346,.19],[.275,.46],[.166,.72],[.012,1]].map(a=>new T.Vector2(...a)),18);
for(const [x,y,len] of [[0,.307,1.16],[-.375,.143,1.27],[.375,.143,1.27],[-.31,-.178,.99],[.31,-.178,.99],[0,-.284,1.03]]){
  const q=mesh(head,spike,coat,x,y,-.416,1.07,len,1);
  q.rotation.order='YXZ';q.rotation.y=-x*1.42;
  quills.push({q,y});
}
for(const s of [-1,1]){
  const ear=mesh(head,new T.ConeGeometry(.284,.688,12),coat,s*.51,.598,0);
  ear.rotation.z=-s*.35;
  mesh(ear,new T.ConeGeometry(.163,.422,12),cream,0,.009,.115);
  ball(head,white,s*.23,.055,.526,.32,.419,.218).rotation.z=-s*.195;
  ball(head,iris,s*.188,.016,.732,.092,.194,.038);
  ball(head,ink,s*.187,.013,.761,.052,.14,.028);
  ball(head,'#ffffff',s*.177,.094,.787,.03,.043,.02);
  ball(head,coat,s*.236,.44,.505,.366,.11,.147).rotation.z=s*.42;
  const leg=group(rig,s*.209,.895,0),arm=group(rig,s*.343,1.51,0);
  limbs.push({s,leg,arm});
  cyl(leg,coat,0,-.32,0,.104,.704);
  cyl(leg,white,0,-.466,0,.202,.194);
  cyl(leg,white,0,-.57,0,.229,.093);
  ball(leg,red,0,-.689,.171,.282,.2,.504);
  ball(leg,white,0,-.828,.17,.293,.093,.515);
  ball(leg,white,0,-.668,.166,.294,.217,.126);
  box(leg,0xffb816,s*.285,-.682,.163,.048,.18,.204);
  box(leg,ink,s*.312,-.682,.163,.019,.091,.114);
  cyl(arm,cream,s*.113,-.308,0,.095,.68).rotation.z=s*.35;
  cyl(arm,white,s*.23,-.603,0,.208,.189).rotation.z=s*.35;
  ball(arm,white,s*.28,-.813,.037,.234,.252,.246);
  ball(arm,white,s*.139,-.765,.19,.116,.148,.123);
  for(let j=-1;j<2;j++)ball(arm,white,s*.31,-.956,.047+j*.104,.168,.115,.094);
}
ball(head,cream,0,-.214,.546,.613,.265,.317);
ball(head,ink,0,-.093,.865,.125,.103,.127);
const grin=new T.CatmullRomCurve3([new T.Vector3(.11,-.317,.828),new T.Vector3(.26,-.309,.807),new T.Vector3(.405,-.236,.79)]);
mesh(head,new T.TubeGeometry(grin,12,.017,6),ink,0,0,0);
mesh(head,new T.ConeGeometry(.134,.29,12),coat,0,.247,.662).rotation.x=PI;
const shadow=mesh(scene,new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x083659,transparent:true,opacity:.32}),0,0,0);
shadow.rotation.x=-PI/2;
const colors=[0x0852e5,0xffc400,0xfffbfc];
const names=['סוניק','סופר סוניק','היפר סוניק'];
let form=0,flash=0,stride=0,portrait=0;
const buttons=[...$('forms').children];
const satellites=gems.map(g=>mesh(runner,crystalGeo,new T.MeshBasicMaterial({color:g[4]}),0,0,0,.122,.189,.122));
const trailGeometry=new T.IcosahedronGeometry(1,0);
const wake=Array.from({length:24},(_,i)=>mesh(scene,trailGeometry,new T.MeshBasicMaterial({transparent:true,opacity:.68*(1-i/30),depthWrite:false}),0,0,0,.01));
const pulse=mesh(scene,new T.TorusGeometry(1,.034,6,60),'#ffef62',0,0,0);
pulse.rotation.x=PI/2;
function change(next,silent=false){
  form=(next+3)%3;
  buttons.forEach((el,i)=>el.setAttribute('aria-pressed',i===form));
  coat.color.setHex(colors[form]);coat.emissive.setHex([0x000000,0x824100,0x40405d][form]);
  iris.color.setHex(form?0xdb1834:0x008356);
  $('jump').querySelector('span').textContent=['קפיצה','דאייה','תעופה'][form];
  flash=silent?0:1;
  if(!silent){
    portrait=.93;
    chime([523,659,784,1047]);
    announce(names[form]+'  •  '+['קפיצה כפולה','החזיקו קפיצה לדאייה','החזיקו קפיצה לתעופה'][form]);
  }
}
function pose(dt,speed){
  const fast=Math.min(speed/12,1);
  flash=Math.max(0,flash-dt*1.18);
  portrait=Math.max(0,portrait-dt);
  stride+=dt*(7+Math.min(19,speed));
  const step=grounded?Math.sin(stride)*fast:.48;
  const lift=Math.sin(flash*PI);
  rig.rotation.x=fast*.38;
  rig.position.set(0,.024*Math.sin(time*4)+Math.abs(step)*.103+lift*.37,-fast*.365);
  head.rotation.x=-fast*.26;
  if(form===2){
    coat.color.setHSL((time*.25)%1,.88,.91);
    coat.emissive.setHSL((time*.25+.25)%1,.81,.235);
  }
  for(const {q,y} of quills)q.rotation.x=-2.04+y*.82+(form?1.056:0)+Math.sin(time*5+y)*.035;
  for(const {arm,leg,s} of limbs){
    leg.rotation.x=s*step*1.11;
    arm.rotation.x=fast*1.15+s*step*.26;
    arm.rotation.z=s*(.079+lift*.96+(grounded?.03:.78));
  }
  pulse.visible=flash>0;pulse.position.copy(runner.position);pulse.position.y+=.19;
  pulse.scale.setScalar((1-flash)*5);
  pulse.material.color.copy(coat.color);
  satellites.forEach((o,i)=>{
    o.visible=flash>0||form===2;
    const a=time*3.9+i*tau/7,r=1.48+lift*.75;
    o.position.set(Math.sin(a)*r,1.64+Math.sin(a*2+time)*.9,Math.cos(a)*r);
    o.rotation.y=a;
  });
  if(wake[0].position.distanceToSquared(runner.position)>30)
    for(const particle of wake)particle.position.copy(runner.position);
  for(let j=wake.length-1;j>=0;j--){
    const m=wake[j];
    if(j)m.position.copy(wake[j-1].position);
    else {m.position.copy(runner.position);m.position.y+=.83}
    m.visible=speed>10||!!ride;
    if(form===2||tour>=0)m.material.color.setHSL((time*.78+j/30)%1,1,.66);
    else m.material.color.setHex(form?0xffc000:0x22cdff);
    m.scale.setScalar(.28*(1-j/30));
  }
}
