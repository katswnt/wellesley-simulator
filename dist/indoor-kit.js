import * as T from './vendor/three.module.min.js';

export function roomSeed(text){
  let hash=2166136261;
  for(const ch of String(text))hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
  return hash;
}

const boxGeometry=new T.BoxGeometry(1,1,1).toNonIndexed();
const roundGeometry=new T.CylinderGeometry(.5,.5,1,12).toNonIndexed();
const palette=new Map();
function tint(value){if(!palette.has(value))palette.set(value,new T.Color(value));return palette.get(value);}

// Merge the fixed furniture and joinery of each room while keeping its
// individual props in local, metre-based coordinates.
export function roomBuilder(group){
  const positions=[],normals=[],colors=[],matrix=new T.Matrix4(),normal=new T.Matrix3(),point=new T.Vector3(),axis=new T.Vector3();
  const p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),angles=new T.Euler();
  function shape(base,x,y,z,width,height,depth,color,ry=0,rx=0,rz=0){
    p.set(x,y,z);s.set(width,height,depth);q.setFromEuler(angles.set(rx,ry,rz,'YXZ'));
    matrix.compose(p,q,s);normal.getNormalMatrix(matrix);
    const verts=base.attributes.position,ns=base.attributes.normal,col=tint(color);
    for(let i=0;i<verts.count;i++){
      point.fromBufferAttribute(verts,i).applyMatrix4(matrix);axis.fromBufferAttribute(ns,i).applyNormalMatrix(normal);
      positions.push(point.x,point.y,point.z);normals.push(axis.x,axis.y,axis.z);colors.push(col.r,col.g,col.b);
    }
  }
  return {
    shape,
    box:(...args)=>shape(boxGeometry,...args),
    round:(...args)=>shape(roundGeometry,...args),
    finish(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingSphere();
      const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));group.add(mesh);return mesh;
    }
  };
}

export function plaque(group,text,x,y,z,width,rotation=0,subtext=''){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=subtext?150:105;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#1c3c3a';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle='#c9bca0';ctx.lineWidth=2;ctx.strokeRect(8,8,canvas.width-16,canvas.height-16);
  const label=String(text).trim();
  ctx.font='600 45px Georgia,serif';
  let size=45;while(size>15&&ctx.measureText(label).width>465)ctx.font='600 '+(--size)+'px Georgia,serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#faf6e8';ctx.fillText(label,256,subtext?55:55,465);
  if(subtext){ctx.font='23px Arial,sans-serif';ctx.fillStyle='#dbd4bc';ctx.fillText(subtext,256,108,463);}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*canvas.height/canvas.width),new T.MeshBasicMaterial({map}));
  mesh.position.set(x,y,z);mesh.rotation.y=rotation;group.add(mesh);return mesh;
}

export function profileFor(room){
  const raw=[room.kind,room.roomType,room.type,room.name,...(room.features||[])].join(' ').toLowerCase();
  let kind;
  if(room.kind==='residence'||/bedroom|residence|common-room/.test(raw))kind=/kitchen/.test(room.roomType||room.name||'')||/communal kitchen|french house kitchen/.test(raw)?'kitchen':/common.room|lounge/.test(raw)?'lounge':'bedroom';
  else if(/dance|movement studio/.test(raw))kind='dance';
  else if(/rehearsal|music|practice room/.test(raw))kind='music';
  else if(/computer lab|computing|computer classroom|computer stations|computer workstation|computer studio|digital art computer/.test(raw))kind='computer';
  else if(/studio|drawing|painting|pottery|sculpture/.test(raw))kind='studio';
  else if(/laboratory|\blab\b|wet bench|lab bench/.test(raw))kind='lab';
  else if(/lecture|auditorium|tiered|theat(er|re)|amphitheat/.test(raw))kind='lecture';
  else if(/seminar|conference|meeting room|conference table/.test(raw))kind='seminar';
  else kind='classroom';
  const seats=Number(room.capacity||room.seats),capacity=Number.isFinite(seats)&&seats>0?Math.round(seats):null;
  const type=String(room.roomType||room.name||'').toLowerCase();
  const beds=Number(room.occupancy)||(/quad|four|4.person/.test(type)?4:/triple|three|3.person/.test(type)?3:/double|two|2.person/.test(type)?2:1);
  const standard={bedroom:[beds>2?7.8:beds===2?6.2:4.3,beds>2?6.8:5.4,3.1],lounge:[8.6,8.2,3.5],kitchen:[6.8,6.8,3.2],classroom:[9,10,3.5],seminar:[7.5,8.7,3.45],lecture:[14.8,15.5,4.7],lab:[11.5,11.7,3.8],computer:[10,10.5,3.5],studio:[10.5,11.3,4],music:[8.8,10,3.8],dance:[12,13,4.1]};
  let [w,d,height]=standard[kind];const spec=room.dimensions||{};
  if(kind==='lounge'&&/great hall|high.ceiling|timber.ceiling|formal living room/.test(raw)){w=10.4;d=11.8;height=4.9;}
  if(kind==='bedroom'&&/compact/.test(raw)){w*=.86;d*=.91;}
  if(kind==='bedroom'&&/apartment|suite/.test(type)){w=Math.max(w,8.8);d=Math.max(d,7.3);}
  if(kind==='music'&&/rehearsal hall/.test(raw)){w=12;d=14;height=5.6;}
  if(Number(spec.height)>2.1&&Number(spec.height)<20)height=Number(spec.height);
  const academic=!['bedroom','lounge','kitchen'].includes(kind);
  const measuredW=Number(spec.width??room.widthMeters),measuredD=Number(spec.depth??room.depthMeters);
  const scale=academic&&capacity?Math.min(1.8,Math.max(.85,Math.sqrt(capacity/(kind==='lecture'?75:kind==='seminar'?14:26)))):1;
  return {kind,capacity,beds:Math.max(1,Math.min(6,beds)),width:measuredW>2&&measuredW<=70?measuredW:w*scale,depth:measuredD>3&&measuredD<=70?measuredD:d*scale,height,raw,seed:roomSeed(room.id||room.name)};
}
