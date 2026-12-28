'use strict';
// All coordinates are world units. Local +Z is the front of every home.
const doorHalf=2.5,doorTop=5.4,playerRadius=.68;
const segments=[],solids=[];
let currentHouse=null;
function building(name,root,x,z,angle,height){
  root.position.set(x,0,z);
  root.rotation.y=angle;
  const c=Math.cos(angle),s=Math.sin(angle);
  const h={name,root,x,z,height,faces:[],roof:group(root),room:group(root),
    world:(u,v)=>[x+c*u+s*v,z-s*u+c*v],
    local:(px,pz)=>[c*(px-x)-s*(pz-z),s*(px-x)+c*(pz-z)],
    hint:'',spots:[]};
  houses.push(h);
  return h;
}
function solid(h,u,v,w,d){
  const [x,z]=h.world(u,v);
  const swap=Math.abs(h.root.rotation.y)===PI/2;
  solids.push({x,z,w:swap?d:w,d:swap?w:d});
}
// Define a wall by its outward normal, center distance and half length.
// Front panels split at the same jamb coordinates used for collision.
function panel(h,angle,r,half,color,existing){
  const sn=Math.sin(angle),cs=Math.cos(angle),front=angle===0;
  const p=existing||group(h.root,r*sn,0,r*cs);
  const point=u=>h.world(r*sn+u*cs,r*cs-u*sn);
  const spans=front?[[-half,-doorHalf],[doorHalf,half]]:[[-half,half]];
  for(const [a,b] of spans){
    const [x,z]=point(a),[ex,ez]=point(b);
    segments.push({x,z,dx:ex-x,dz:ez-z,l2:(b-a)**2});
  }
  if(front){
    // Above the open doorway the lintel is solid, even for a super jump.
    const [x,z]=point(-doorHalf),[ex,ez]=point(doorHalf);
    segments.push({x,z,dx:ex-x,dz:ez-z,l2:4*doorHalf*doorHalf,lintel:true});
  }
  if(!existing){
    p.rotation.y=angle;
    for(const [a,b] of spans){
      box(p,color,(a+b)/2,h.height/2,0,b-a,h.height,.32);
      box(p,wood,(a+b)/2,.25,0,b-a,.5,.42);
      box(p,trim,(a+b)/2,.56,-.17,b-a,.08,.08);
    }
    if(front)box(p,color,0,(doorTop+h.height)/2,0,doorHalf*2,h.height-doorTop,.32);
  }
  h.faces.push({p,r,sn,cs});
  if(front)h.depth=r;
  return p;
}
function entry(p,paint){
  for(const side of [-1,1]){
    box(p,paint,side*2.57,2.7,.08,.28,5.4,.6);
    box(p,'#ffe194',side*2.48,2.72,.41,.065,5.37,.06);
    for(let j=0;j<5;j++)ball(p,bulbs[j%4],side*2.82,.8+j,.39,.123);
  }
  box(p,paint,0,5.49,.08,5.5,.33,.58);
  box(p,'#ffcd58',0,5.48,.41,4.96,.072,.08);
}
function windowPane(p,x,y,size=1){
  const g=group(p,x,y,.19);g.scale.setScalar(size);
  box(g,wood,0,0,0,2,2.5,.15);
  for(const s of [-1,1])for(const t of [-1,1])box(g,'#ffcc69',s*.443,t*.56,.09,.78,.98,.06);
  box(g,snow,0,-1.28,0,2.3,.19,.48);
}
function roof(h,w,d){
  const y=h.height;
  box(h.roof,wood,0,y,0,w*2,.16,d*2);
  for(const s of [-1,1]){
    const panel=group(h.roof,s*w*.525,y+w*.185,0);
    panel.rotation.z=-s*.36;
    box(panel,0x4e2435,0,0,0,w*1.19,.43,d*2+1.9);
    box(panel,snow,0,.31,0,w*1.2,.31,d*2+2);
    for(let j=0;j<9;j++)ball(panel,bulbs[j%4],w*(j-4)*.126,-.17,d+1,.105);
    for(let j=0;j<12;j++)box(h.roof,wood,0,y+j*w*.03,s*d,w*2*(1-j/12),w*.032,.27);
  }
  box(h.roof,0x903f35,w*.57,y+w*.22,-1,1.25,w*.58,1.3);
  box(h.roof,snow,w*.57,y+w*.51,-1,1.52,.3,1.6);
}
function runner(h,c){
  const mat=group(h.root,0,.05,h.depth+1.2);
  box(mat,c,0,0,0,4.6,.06,2.5);
  for(const s of [-1,1])box(mat,'#ffdf8b',s*2,.04,0,.095,.025,2.42);
}
const grinchHome=building('הבית של הגרינץ׳',lodge,0,-32,0,8);
walls.forEach((w,i)=>panel(grinchHome,(i-2)*PI/2,i%2?12:9,i%2?9:12,wood,w));
for(const [x,z,w,d] of obstructions)solid(grinchHome,x,z,w-.48,d-.48);
solid(grinchHome,-4,-8.25,7.75,.81);
const porch=group(exitWall,0,0,-9);
porch.rotation.y=PI;
entry(porch,0x116757);
star(porch,0,6.67,.4,1.02);
for(const s of [-1,1]){
  windowPane(porch,s*5,3.58,1.55);
  windowPane(porch,s*9.36,3.58,1.38);
  for(let i=0;i<4;i++)box(porch,0x194d37,s*7,6.52+i*.2,.21,9,.125,.12);
  for(let j=0;j<14;j++)ball(porch,bulbs[j%4],s*(3+j*.63),6.58+Math.sin(j)*.22,.43,.158);
}
roof(grinchHome,12,9);
runner(grinchHome,0xb52135);
// Max's corner, a Christmas tree and stacks of gifts by the fire.
const corner=group(furniture,5.1,0,-4.5);
for(let i=0;i<3;i++)tip(corner,0x11654d,0,1.25+i*1.2,0,1.48-i*.26,2.35);
for(let j=0;j<26;j++){
  const r=1.4-j*.034;
  ball(corner,bulbs[j%4],Math.sin(j*2.4)*r,.58+j*.14,Math.cos(j*2.4)*r,.115);
}
star(corner,0,4.92,0,.55);
gift(corner,-1.42,.36,0xc8324c);gift(corner,.95,1,0x137595);
solid(grinchHome,5,-4.4,1.65,1.33);
disc(furniture,0xc82233,-6.75,.18,5,.87,.34);
disc(furniture,0x5c3023,-6.75,.37,5,.7,.08);
for(let i=0;i<12;i++)ball(furniture,0xbd7634,-6.75+Math.sin(i)*.47,.43,5+Math.cos(i)*.47,.124);
for(let i=0;i<3;i++){
  box(furniture,[0xa2342e,0x124958,0xb26621][i],3.5,.14+i*.23,4.6,1.2,.21,.83).rotation.y=i*.24;
}

// A miniature railway winds around the books and Max's food bowl.
const railway=group(lodge,-5.5,.06,5.94);
for(const r of [.89,1.21]){
  const rail=mesh(railway,new T.TorusGeometry(r,.035,6,48),wood,0,0,0,1.68,1,1);
  rail.rotation.x=PI/2;
}
const cars=[];
for(let j=0;j<3;j++){
  const car=group(railway);
  cars.push(car);
  box(car,colors[j],0,.3,0,.64,.32,.4);
  if(j===0){
    box(car,0x1d6045,-.18,.59,0,.35,.34,.38);
    disc(car,ink,.18,.61,0,.069,.29);
    ball(car,'#ffdc68',.35,.32,0,.09);
  }
  for(const s of [-1,1])for(const t of [-1,1])ball(car,ink,s*.19,.14,t*.205,.12,.12,.045);
}

// Octagonal lower walls support the shaped crowns of the three landmark houses.
function landmark(name,x,r,height,color){
  const h=building(name,group(scene),x,31,PI,height);
  h.width=r*Math.tan(PI/8);
  for(let j=0;j<8;j++)panel(h,j*PI/4,r,h.width,color);
  mesh(h.room,new T.CylinderGeometry(1,1,1,8,1,false,PI/8),0xc58b60,0,-.07,0,r*1.08,.18,r*1.08);
  for(let j=0;j<8;j++){
    const p=h.faces[j].p;
    box(p,0x734128,0,height-.22,0,2*h.width,.34,.46);
    box(p,0xffca74,0,height-.55,-.2,2*h.width,.13,.08);
  }
  return h;
}
function porthole(p,x,y,r){
  const frame=group(p,x,y,0);frame.scale.setScalar(r);
  mesh(frame,new T.TorusGeometry(1,.18,8,28),0x284b78,0,0,0,1,1,1);
  ball(frame,'#76eaff',0,0,0,1,1,.105);
  for(let i=0;i<8;i++)ball(frame,'#ffe093',Math.cos(i*PI/4),Math.sin(i*PI/4),.16,.063);
  box(frame,'#c9ffff',-.21,.24,.11,.11,.86,.05).rotation.z=-.61;
  return frame;
}
const pineapple=landmark('האננס של בובספוג',0,8.5,9,0xec8924);
entry(pineapple.faces[0].p,0x287695);
runner(pineapple,0x2799ac);
for(const {p} of pineapple.faces){
  // Raised diamond pattern in the skin, with a clear gap around the door.
  for(const s of [-1,1])for(let j=-1;j<=1;j++)for(let k=0;k<4;k++){
    if(p===pineapple.faces[0].p&&k<3)continue;
    box(p,0xb65819,j*2.34,1.4+k*2.05,.184,3.1,.149,.09).rotation.z=s*.725;
  }
  if(p!==pineapple.faces[0].p){
    porthole(p,0,4,1.4).position.z=.49;
    const inner=group(p,0,4,-.34);inner.rotation.y=PI;porthole(inner,0,0,1.28);
  }
}
const crown=pineapple.roof;
mesh(crown,new T.CylinderGeometry(.66,1,1,8,1,false,PI/8),0xe27b16,0,11.1,0,9.2,4.4,9.2);
disc(crown,snow,0,13.32,0,6.18,.42);
for(let j=0;j<18;j++){
  const leaf=group(crown,0,12.6,0);leaf.rotation.y=j*2.4;
  const l=group(leaf,0,0,1+j%3);l.rotation.x=.32+j%4*.24;
  tip(l,[0x63bf30,0x14834c,0x2d9952][j%3],0,5,0,2.15,11,.78);
}
porthole(pineapple.faces[0].p,0,7.23,1.25).position.z=.46;
line(crown,0x52798a,[[5,10,2],[9.6,11,2],[9.6,14.5,2]],.69);
disc(crown,0x396784,9.6,14.6,2,.94,.52);
const seaRoom=pineapple.room;
disc(seaRoom,0x207683,0,.05,0,5.23,.065);
disc(seaRoom,0x49bfb7,0,.09,0,4.85,.04);
for(let j=0;j<10;j++){
  const a=j*PI/5;
  ball(seaRoom,0xffce52,Math.cos(a)*4,.12,Math.sin(a)*4,.24,.032,.24);
}
// Ship's wheel, nautical television, striped couch and a bubble pipe.
const helm=group(seaRoom,0,4.48,-7.65);
mesh(helm,new T.TorusGeometry(1.39,.155,8,40),wood,0,0,0,1,1,1);
for(let i=0;i<4;i++)box(helm,trim,0,0,0,4,.16,.17).rotation.z=i*PI/4;
ball(helm,0xffcc42,0,0,.1,.43,.43,.24);
box(seaRoom,0x8c1e36,0,1.46,-5.98,5.86,2.9,1.03);
for(let j=-1;j<=1;j++){
  box(seaRoom,0xe44343,j*1.65,1.02,-5.03,1.59,.63,1.45);
  box(seaRoom,0xff7461,j*1.65,2.01,-5.48,1.6,1.41,.37);
  ball(seaRoom,0xffc441,j*1.65,2.03,-5.25,.115);
}
for(const s of [-1,1])ball(seaRoom,0xb4243e,s*2.7,1.15,-5.25,.52,.93,1.33);
solid(pineapple,0,-5.34,3.07,1.1);
const tv=group(seaRoom,-5.82,0,.3);tv.rotation.y=PI/2;
box(tv,wood,0,.67,0,3.61,1.28,1.51);
box(tv,0x27375d,0,2.48,0,3.63,2.36,1.68);
box(tv,'#52d9d9',-.22,2.48,.87,2.64,1.77,.15);
for(const s of [-1,1]){
  ball(tv,0xffbd44,1.42,2.48+s*.42,.9,.17);
  box(tv,ink,s*.44,4.19,0,.07,1.56,.072).rotation.z=-s*.68;
}
const fish=group(tv,0,2.47,1.01);
ball(fish,0xff8142,0,0,0,.43,.23,.08);
tip(fish,0xffc11b,-.47,0,0,.22,.38).rotation.z=-PI/2;
ball(fish,ink,.23,.05,.09,.056);
solid(pineapple,-5.82,.3,.87,1.8);
const pipe=group(seaRoom,5.94,0,-1.23);
disc(pipe,0x43567e,0,1.1,0,.7,2.2);
for(let j=0;j<4;j++)disc(pipe,0xf4bd54,0,.41+j*.57,0,.83,.135);
solid(pineapple,5.94,-1.23,.76,.76);
const bubbles=Array.from({length:17},()=>mesh(pipe,new T.TorusGeometry(1,.059,6,24),'#b5ffff',0,0,0,1,1,1));
const grill=group(seaRoom,4.9,0,4.41);grill.rotation.y=-2.37;
box(grill,0x376495,0,1,0,3.8,2,1.6);
box(grill,0xffebbd,0,2,0,4,.2,1.84);
for(const s of [-1,1]){
  for(let i=0;i<5;i++)disc(grill,[0xf9aa45,0x703622,0x7dbd38,0xdd4136,0xf9aa45][i],s*.87,2.23+i*.155,0,.65,.16);
  ball(grill,0xf6af42,s*.87,2.85,0,.65,.32,.65);
}
solid(pineapple,4.9,4.41,1.52,1.55);
// Coral beside the couch and a row of tiny framed sea stars.
for(const side of [-1,1]){
  const coral=group(seaRoom,side*4.16,0,-4.43);
  disc(coral,0x236387,0,.47,0,.65,.88);
  for(let j=-1;j<=1;j++){
    line(coral,0xff515d,[[0,.74,0],[j*.45,1.48,0],[j*.69,1.61,0],[j*.72,2.64-Math.abs(j)*.32,0]],.133);
    ball(coral,0xff8763,j*.72,2.64-Math.abs(j)*.32,0,.17);
  }
  for(let k=0;k<3;k++){
    const picture=group(seaRoom,side*(1.94+k*1.08),4.24+.4*Math.sin(k*2),-7.53+Math.max(0,k-1)*1.2);
    box(picture,0x663726,0,0,0,.98,1.34,.14);
    box(picture,0x2b8eab,0,0,.1,.84,1.18,.1);
    star(picture,0,0,.16,.36);
  }
}

pineapple.hint='גשו למכונת הבועות, לטלוויזיה או למטבח';
pineapple.spots=[[5.94,-1.23,3.6,'מסיבת בועות!'],[-5.82,.3,3.3,'ערוץ הדגים'],[4.9,4.41,3.6,'המבורגרים מוכנים!'],[0,-5.34,3.4,'ההגה מסתובב!']];

const rock=landmark('הסלע של פטריק',-20,7.2,6.4,0xa96653);
entry(rock.faces[0].p,0x733b36);
runner(rock,0xa1d543);
mesh(rock.roof,new T.SphereGeometry(1,20,10,0,2*PI,0,PI/2),0x9e6051,0,6.24,0,8.24,4.6,8.24);
for(let i=0;i<12;i++){
  const a=i*PI/6;
  ball(rock.roof,0xbb7962,6*Math.sin(a),7.22,6*Math.cos(a),1.98,1.56,1.98);
}
box(rock.roof,0xf8ce38,0,12,0,.22,3.5,.22);
box(rock.roof,0xf8ce38,0,13,0,4.36,.28,.43);
tip(rock.roof,0xffcf2c,2.16,13,0,.67,1.33,.24).rotation.z=-PI/2;
star(rock.faces[0].p,0,5.99,.42,.45);
disc(rock.room,0xe9b674,0,.047,0,6.95,.086);
for(let i=-1;i<=1;i++){
  const h=i?2.36:3.74;
  disc(rock.room,0xe2a255,i*1.64,h/2,-4.5,.87,h);
  tip(rock.room,0xbc574b,i*1.64,h+.64,-4.5,1.12,1.54);
  box(rock.room,wood,i*1.64,1,-3.63,.68,1.71,.08);
}
solid(rock,0,-4.5,2.46,.83);
ball(rock.room,0x97c846,4,1,0,1.82,1.16,2.14);
for(let j=0;j<6;j++)ball(rock.room,0x874fb3,4+Math.cos(j)*.6,2,.8*Math.sin(j),.39,.116,.42);
solid(rock,4,0,1.6,1.9);
const beachBall=group(rock.room,-4,1,0);
for(let i=0;i<8;i++)mesh(beachBall,new T.SphereGeometry(1,8,12,i*PI/4,PI/4),i%2?snow:colors[i/2],0,0,0,1,1,1);
rock.hint='גלו את ארמון החול וגשו לכדור החוף';
rock.spots=[[-4,0,3,'כדור החוף מקפץ!'],[0,-4.5,3.7,'ארמון החול של פטריק'],[4,0,3.3,'זמן לנוח על הפוף']];

const studio=landmark('הבית של סקווידוויד',20,7.2,8,0x466d83);
entry(studio.faces[0].p,0x203452);runner(studio,0x92436f);
box(studio.roof,0x45647b,0,11.36,0,11.68,7.2,11.6);
box(studio.roof,snow,0,15.19,0,12.45,.6,12.46);
for(const s of [-1,1]){
  box(studio.roof,0x304362,s*6.16,9.89,0,1.59,5.73,2.7);
  porthole(studio.roof,s*2.6,11.5,1.51).position.z=6.04;
}
box(studio.roof,0x293d57,0,13.52,6.25,10.6,1.07,1.63);
box(studio.roof,0x314963,0,10.04,6.41,1.78,6.8,2.01);
star(studio.faces[0].p,0,6.49,.4,.62);
const piano=group(studio.room,0,0,-5.55);
box(piano,0x321c31,0,1.59,0,6.8,3.18,1.62);
for(let j=0;j<14;j++){
  box(piano,snow,j*.44-2.85,1.86,1.14,.414,.22,1.22);
  if(![2,6].includes(j%7))box(piano,ink,j*.44-2.63,2.05,.96,.21,.21,.69);
}
solid(studio,0,-5,3.4,1.28);
const paintings=[];
for(const s of [-1,1]){
  const g=group(studio.room,s*5.24,0,0);g.rotation.y=-s*PI/2;
  for(const k of [-1,1])box(g,trim,k*.78,1.92,0,.19,4.16,.24).rotation.z=k*.24;
  box(g,0xffc15a,0,3.43,0,3.5,3.84,.19);
  box(g,0x227f94,0,3.43,.12,3.08,3.49,.1);
  paintings.push(star(g,0,3.43,.24,1.3));
  solid(studio,s*5.24,0,.18,1.72);
}
disc(studio.room,0x782f64,0,.029,0,3.97,.092);
studio.hint='לכו לאורך הפסנתר כדי לנגן וגשו לציורים';
studio.spots=[[0,-4.46,3.76,'הפסנתר של סקווידוויד'],[5.24,0,2.7,'תערוכת הכוכבים'],[-5.24,0,2.7,'תערוכת הכוכבים']];

function cottage(x,z,angle){
  const n=houses.length-4,c=colors[n%4],w=5,d=4.6;
  const h=building(['בית הקקאו','בית הצעצועים','בית המוזיקה','בית החג'][n%4],group(scene),x,z,angle,6.52);
  for(let j=0;j<4;j++){
    const p=panel(h,j*PI/2,j%2?w:d,j%2?d:w,c);
    if(j===0){
      entry(p,wood);
      for(const s of [-1,1])windowPane(p,s*3.84,3,.87);
    }else if(j!==2)windowPane(p,0,3);
  }
  roof(h,w,d);runner(h,c);
  box(h.room,0xb5744b,0,-.06,0,10,.18,9.18);
  disc(h.room,c,0,.064,0,2.74,.056);
  disc(h.room,0xf6c360,0,.097,0,2.37,.021);
  disc(h.room,c,0,.11,0,2.26,.015);
  const shelf=group(h.room,0,0,-3.21);
  box(shelf,wood,0,.76,0,5.1,1.52,1.65);
  box(shelf,trim,0,1.55,0,5.44,.22,1.88);
  for(const s of [-1,1]){
    box(h.room,wood,s*3.85,1.58,-3,.17,3.2,.17);
    tip(h.room,'#ffcc69',s*3.85,3.39,-3,.71,1.25);
  }
  solid(h,0,-3.21,2.63,.91);
  if(n%4===0){
    for(let i=-1;i<=1;i++){
      disc(shelf,0xcc2841,i*1.48,2.26,0,.49,1.22);
      disc(shelf,0x573327,i*1.48,2.89,0,.43,.045);
      mesh(shelf,new T.TorusGeometry(.32,.088,6,16),0xcc2841,i*1.48+.49,2.23,0,1,1,1);
      ball(shelf,snow,i*1.48,2.95,0,.235,.14,.2);
    }
  }else if(n%4===1){
    for(let i=-1;i<=1;i++)gift(shelf,i*1.58,1.01,colors[(i+2)%4]).position.y=1.65;
  }else if(n%4===2){
    for(let i=0;i<7;i++)box(shelf,colors[i%4],i*.61-1.83,2.6+i*.087,0,.54,1.9+i*.174,.66);
  }else{
    tip(shelf,0x197056,0,3,0,1.56,3.4);
    star(shelf,0,4.8,0,.43);
    for(let j=0;j<8;j++)ball(shelf,bulbs[j%4],Math.sin(j),2.08+j*.15,.86,.14);
  }
  h.hint='התקרבו לשולחן כדי לגלות הפתעה';
  h.spots=[[0,-3.21,3.48,['שוקו עם מרשמלו','מתנה בשבילכם!','מנגינת חג','כוכב של חג'][n%4]]];
}
for(const side of [-1,1]){
  for(const x of [20,33,46])cottage(side*x,-33,0);
  for(const z of [-16,0,16])cottage(side*45,z,-side*PI/2);
}
for(let i=-3;i<=3;i++)cottage(i*14,50,PI);

// Bake static parts by wall so each camera cutaway remains independent.
const paints=[new T.MeshStandardMaterial({vertexColors:true}),new T.MeshBasicMaterial({vertexColors:true})];
function combine(root,skip=[]){
  const groups=[[],[]];
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert();
  root.traverse(m=>{
    if(!m.isMesh||skip.some(s=>s===m||s.children.includes(m)))return;
    const geo=m.geometry===sphere?lowBall:m.geometry;
    const g=geo.index?geo.toNonIndexed():geo.clone();
    g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    groups[m.material.isMeshBasicMaterial?1:0].push([m,g]);
  });
  groups.forEach((parts,i)=>{
    if(!parts.length)return;
    const count=parts.reduce((n,[m,g])=>n+g.attributes.position.count*3,0);
    const all=new T.BufferGeometry();
    for(const attr of ['position','normal','color']){
      const data=new Float32Array(count);
      let offset=0;
      for(const [m,g] of parts){
        const length=g.attributes.position.count*3;
        if(attr==='color'){
          for(let j=0;j<length;j+=3)m.material.color.toArray(data,offset+j);
        }else data.set(g.attributes[attr].array,offset);
        offset+=length;
      }
      all.setAttribute(attr,new T.BufferAttribute(data,3));
    }
    for(const [m,g] of parts){m.parent.remove(m);g.dispose()}
    root.add(new T.Mesh(all,paints[i]));
  });
}
for(const h of houses){
  combine(h.roof);
  if(h!==grinchHome){
    for(const f of h.faces)combine(f.p);
    combine(h.room,[helm,fish,beachBall,...paintings,...bubbles]);
  }
}

// The player's footprint slides along finite wall segments, including jambs.
// Substeps keep a fast diagonal move from skipping the end of a wall.
function walkTown(dx,dz){
  const steps=Math.ceil(Math.hypot(dx,dz)/.22);
  for(let k=0;k<steps;k++){
    pos.x=clamp(pos.x+dx/steps,-59,59);
    pos.z=clamp(pos.z+dz/steps,-47,60);
    for(let pass=0;pass<2;pass++){
      for(const b of solids){
        const x=pos.x-b.x,z=pos.z-b.z;
        const wx=b.w+playerRadius-Math.abs(x),wz=b.d+playerRadius-Math.abs(z);
        if(wx>0&&wz>0){
          if(wx<wz)pos.x+=Math.sign(x||1)*wx;
          else pos.z+=Math.sign(z||1)*wz;
        }
      }
      for(const wall of segments){
        if(wall.lintel&&pos.y<=doorTop-4)continue;
        const {x,z,dx:ux,dz:uz,l2}=wall;
        const t=clamp(((pos.x-x)*ux+(pos.z-z)*uz)/l2,0,1);
        const ax=pos.x-x-ux*t,az=pos.z-z-uz*t;
        const sq=ax*ax+az*az;
        const clearance=playerRadius+.17;
        if(sq<clearance*clearance&&sq>0){
          const push=clearance/Math.sqrt(sq)-1;
          pos.x+=ax*push;pos.z+=az*push;
        }
      }
    }
  }
}
function locateHouse(){
  const old=currentHouse;
  currentHouse=null;
  for(const h of houses){
    if(Math.abs(pos.x-h.x)>13||Math.abs(pos.z-h.z)>13)continue;
    const [x,z]=h.local(pos.x,pos.z);
    if(Math.abs(x)<doorHalf&&Math.abs(z-h.depth)<.849&&pos.y>doorTop-4){
      pos.y=doorTop-4;vy=Math.min(vy,0);
    }
    if(h.faces.every(f=>x*f.sn+z*f.cs<f.r)){currentHouse=h;break}
  }
  indoors=!!currentHouse;
  if(currentHouse!==old){
    activity='';lastNote=-1;
    $('home').textContent=currentHouse===grinchHome?'❄ לכפר':'⌂ הביתה';
    shade.material=indoors?indoorShadow:outdoorShadow;
    if(!indoors)story();
  }
}
function revealInterior(){
  for(const h of houses){
    const [x,z]=h.local(camera.position.x,camera.position.z);
    const [px,pz]=h.local(pos.x,pos.z);
    const inside=h===currentHouse;

    const cameraInside=h.faces.every(f=>x*f.sn+z*f.cs<f.r+.2);
    h.roof.visible=!inside&&!cameraInside;
    h.room.visible=inside||Math.hypot(px,pz)<38;
    for(const f of h.faces){
      const eye=x*f.sn+z*f.cs,player=px*f.sn+pz*f.cs;
      // Keep the entrance frame visible until the player crosses the threshold.
      f.p.visible=inside?eye<f.r-.22:!cameraInside||player<f.r;
    }
  }
  snowfall.visible=!indoors;
  glow.visible=currentHouse===grinchHome;
}
let lastNote=-1;
function exploreRoom(dt=0){
  if(currentHouse===grinchHome){
    interior();
    cars.forEach((car,j)=>{
      const a=clock*1.3-j*.61;
      car.position.set(Math.sin(a)*1.78,0,Math.cos(a)*1.05);
      car.rotation.y=Math.atan2(Math.sin(a)*1.05,Math.cos(a)*1.78);
    });
    return;
  }
  const h=currentHouse,[x,z]=h.local(pos.x,pos.z);
  const next=h.spots.find(([u,v,r])=>Math.hypot(x-u,z-v)<r)?.[3]||'';
  if(next&&next!==activity){
    sparkle(0xffd953);
    chime(h.name==='בית המוזיקה'?[392,494,587,523,440,392]:[523,659,784]);
  }
  activity=next;
  $('task').textContent=h.name;
  $('guide').textContent=next||h.hint;
  $('arrow').hidden=true;
  if(h===pineapple){
    helm.rotation.z+=dt*(next===h.spots[3][3]?3.6:.18);
    fish.position.x=-.2+Math.sin(clock*2)*.76;
    fish.scale.x=Math.cos(clock*2)>0?1:-1;
    bubbles.forEach((b,i)=>{
      const t=(clock*.32+i*.17)%1;
      b.position.set(Math.sin(i+t*4)*t*2,2.24+t*5.7,t*(i%3-1));
      b.scale.setScalar((.12+t*.37)*(next===h.spots[0][3]?1.65:1));
      b.rotation.y=yaw-PI;
    });
  }else if(h===rock)beachBall.position.y=1+Math.abs(Math.sin(clock*3))*(next===h.spots[0][3]?2.6:.2);
  else if(h===studio){
    const note=z<-2.48&&Math.abs(x)<3.5?Math.floor((x+3.5)*8/7):-1;
    if(note!==lastNote&&note>=0)chime([notes[note]]);
    lastNote=note;
    for(const p of paintings)p.rotation.z=clock*(next===h.spots[1][3]?2:.2);
  }
}
transform(2,true);
story();
visit(true);
requestAnimationFrame(frame);
