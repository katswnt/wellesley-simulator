import * as T from './vendor/three.module.min.js';

// Normalized facade points, ordered left-to-right from inside the room.
// The glass projects behind the existing solid end wall above its sill.
const bay=[[-1,0],[-.58,1],[.58,1],[1,0]];
const turret=[[-1,0],[-.84,.57],[-.39,1],[.39,1],[.84,.57],[1,0]];

export function windowBank(room){
  const features=room.features||[];
  if(features.includes('multi-sided-window-bay')){
    return {profile:features.includes('turret')?turret:bay,recess:features.includes('turret')?.98:.66};
  }
  switch(room.id){
    case 'tower-court-princess-suite': return {casements:4,wood:true,seat:true};
    case 'severance-hall-212': return {casements:4,wood:true,radiator:true};
    case 'severance-hall-232-a': return {casements:8,wood:true};
    case 'claflin-hall-bench-window-triple': return {casements:4,seat:true};
    default:return null;
  }
}

function ledge(group,points,zWall,y,color){
  const positions=[];
  for(let i=1;i<points.length;i++){
    const [x1,z1]=points[i-1],[x2,z2]=points[i];
    positions.push(x1,y,zWall,x1,y,z1,x2,y,z2, x1,y,zWall,x2,y,z2,x2,y,zWall);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  const m=new T.MeshLambertMaterial({color,side:T.DoubleSide});group.add(new T.Mesh(g,m));
}

// The shell retains the floor and the collision line at the base of the bay.
// The one bench that projects onto the walkable floor returns its own bounds.
export function buildWindowBank(group,b,p,bank,winMat,wall,base,trim){
  const {width:w,height:h,depth:d}=p, zWall=-d/2;
  const half=Math.min(w*.43,bank.casements===8?2.4:bank.wood||bank.seat?2.15:1.67);
  const sill=bank.seat?.69:.77, top=Math.min(h-.34,bank.wood?2.49:2.45), mid=(sill+top)/2;
  const edge=w/2-half, frame=bank.wood?'#8e7053':'#d8c9ad', accent=bank.wood?'#a78863':'#ecddc2';
  for(const side of [-1,1])b.box(side*(half+edge/2),h/2,zWall,edge,h,.10,wall);
  b.box(0,sill/2,zWall,2*half,sill,.10,wall);
  b.box(0,(top+h)/2,zWall,2*half,h-top,.10,wall);

  const points=bank.profile?bank.profile.map(([t,depth])=>[t*half,zWall-depth*bank.recess])
    :Array.from({length:bank.casements+1},(_,i)=>[half*(2*i/bank.casements-1),zWall-(bank.seat?.33:.09)]);
  const spans=points.slice(1).map(([x,z],i)=>Math.hypot(x-points[i][0],z-points[i][1]));
  const perimeter=spans.reduce((sum,l)=>sum+l,0), pos=[], uv=[];
  let cumulative=0;
  for(let i=0;i<spans.length;i++){
    const [x1,z1]=points[i],[x2,z2]=points[i+1],len=spans[i],x=(x1+x2)/2,z=(z1+z2)/2;
    const yaw=-Math.atan2(z2-z1,x2-x1),nx=Math.sin(yaw),nz=Math.cos(yaw);
    const u0=cumulative/perimeter,u1=(cumulative+len)/perimeter;cumulative+=len;
    pos.push(x1,sill,z1,x2,sill,z2,x2,top,z2, x1,sill,z1,x2,top,z2,x1,top,z1);
    uv.push(u0,0,u1,0,u1,1, u0,0,u1,1,u0,1);
    const rail=(y,width,height,depth,color,offset=.035)=>b.box(x+nx*offset,y,z+nz*offset,width,height,depth,color,yaw);
    rail(sill,len+.02,.1,.15,frame);rail(top,len+.02,.12,.15,frame);
    rail(sill+(top-sill)*.54,len,.039,.055,accent);
    if(bank.wood)rail(sill+(top-sill)*.79,len,.023,.04,frame);
    const paneSplit=Boolean(bank.profile||bank.seat||bank.casements===4);
    if(paneSplit)rail(mid,.033,top-sill,.055,accent);
    // Repeated mouldings follow the changes in direction of the bay sashes.
    if(bank.profile){
      rail(sill-.059,len+.03,.034,.20,trim);rail(top+.07,len+.04,.056,.18,accent);
    }
  }
  const glass=new T.BufferGeometry();glass.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  glass.setAttribute('uv',new T.Float32BufferAttribute(uv,2));glass.computeVertexNormals();
  const glazing=new T.Mesh(glass,winMat);glazing.name='Window bank glazing';group.add(glazing);
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],outer=i===0||i===points.length-1;
    b.box(x,mid,z+.033,outer?.112:.076,top-sill+.11,.102,frame);
  }
  ledge(group,points,zWall+.072,sill-.008,'#ad9474');
  ledge(group,points,zWall+.06,top+.012,'#ded0b7');
  for(const side of [-1,1]){
    const end=side<0?points[0]:points.at(-1);
    if(zWall-end[1]>.02)b.box(side*half,mid,(zWall+end[1])/2,.09,top-sill+.12,zWall-end[1]+.12,frame);
    b.box(side*(half+.045),mid,zWall+.073,.093,top-sill+.17,.074,accent);
  }
  b.box(0,top+.082,zWall+.076,2*half+.22,.086,.109,accent);
  b.box(0,sill-.064,zWall+.073,2*half+.21,.082,.115,trim);
  const obstacles=[];
  if(bank.seat){
    const width=2*half-.12,depth=.51,cz=zWall+depth/2;
    b.box(0,.22,cz,width,.44,depth,trim);
    b.box(0,.471,cz+.015,width+.055,.068,depth+.045,'#8e9e87');
    obstacles.push([-width/2,zWall,width/2,zWall+depth+.035]);
  }
  if(bank.radiator){
    const width=Math.min(half*1.25,2),depth=.19;
    b.box(0,.37,zWall+.10,width,.48,depth,base);
    for(let i=0;i<18;i++)b.box(width*(i/17-.5),.37,zWall+.18,.047,.44,.09,'#b8b6a6');
    obstacles.push([-width/2,zWall,width/2,zWall+.225]);
  }
  return obstacles;
}
