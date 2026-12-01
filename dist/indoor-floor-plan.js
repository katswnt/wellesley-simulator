import {buildFloorPlanMesh} from './floor-plan-mesh.js';

const radius=.21, tolerance=.035,reach=1.8;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const at=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
const cross=(x,z,u,v)=>x*v-z*u;

function pointIn(p,outline){
  let within=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const a=outline[i],b=outline[j];
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])within=!within;
  }
  return within;
}
function projection(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];return ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz);
}
function edgeDistance(p,a,b){return distance(p,at(a,b,Math.max(0,Math.min(1,projection(p,a,b)))));}
function edgeKey(a,b){
  const key=p=>p.map(v=>Math.round(v*1000)).join(',');const l=key(a),r=key(b);return l<r?l+';'+r:r+';'+l;
}
function eachEdge(polygon,fn){for(let i=0;i<polygon.length;i++)fn(polygon[i],polygon[(i+1)%polygon.length]);}

// Clip shared, partially overlapping runs at every junction before cutting the
// actual portals. Rendering and collision use exactly the same resulting walls.
export function floorBoundaries(plan,portals){
  const edges=[],out=new Map();
  for(const outline of plan.halls)eachEdge(outline,(a,b)=>edges.push({a,b,hall:true}));
  for(const room of plan.rooms)eachEdge(room.outline,(a,b)=>edges.push({a,b,hall:false}));
  const cuts=[...edges,...portals.map(({door:[a,b]})=>({a,b}))];
  for(const {a,b,hall} of edges){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=distance(a,b);if(len<tolerance)continue;
    const ts=[0,1];
    for(const {a:c,b:d} of cuts){
      for(const p of [c,d]){
        const t=projection(p,a,b);if(t>0&&t<1&&distance(at(a,b,t),p)<tolerance)ts.push(t);
      }
      const sx=d[0]-c[0],sz=d[1]-c[1],det=cross(dx,dz,sx,sz);
      if(Math.abs(det)<.00001)continue;
      const ax=c[0]-a[0],az=c[1]-a[1],t=cross(ax,az,sx,sz)/det,u=cross(ax,az,dx,dz)/det;
      if(t>0&&t<1&&u>0&&u<1)ts.push(t);
    }
    ts.sort((u,v)=>u-v);
    for(let i=1;i<ts.length;i++){
      const l=at(a,b,ts[i-1]),r=at(a,b,ts[i]);if(distance(l,r)<.025)continue;
      const mid=at(l,r,.5);
      if(portals.some(({door:[a,b]})=>edgeDistance(mid,a,b)<tolerance&&edgeDistance(l,a,b)<tolerance&&edgeDistance(r,a,b)<tolerance))continue;
      if(hall){
        const nx=-dz/len*.045,nz=dx/len*.045;
        if([[mid[0]+nx,mid[1]+nz],[mid[0]-nx,mid[1]-nz]].every(point=>plan.halls.some(h=>pointIn(point,h))))continue;
      }
      out.set(edgeKey(l,r),{a:l,b:r});
    }
  }
  return Array.from(out.values());
}

// Each residential study has a single, invented threshold. Selecting a
// different catalog record replaces this scene with another independent view.
export function createPlanFloor(group,plan,catalog,doorStates=new Map()){
  const [room]=plan.rooms,[a,b]=room.door;
  const [mx,mz]=at(a,b,.5),len=distance(a,b),nx=(a[1]-b[1])/len,nz=(b[0]-a[0])/len;
  const swingSign=pointIn([mx+.16*nx,mz+.16*nz],room.outline)?1:-1;
  const portal={id:room.id,door:room.door,rooms:[room.id],swingSign,leaves:room.leaves||1};
  const portals=[portal],walls=floorBoundaries(plan,portals);
  const {doors,furniture=[]}=buildFloorPlanMesh(group,{plan,catalog,portals,walls});
  const leaf=doors.get(room.id);
  leaf.setOpen(doorStates.get(room.id)??true);
  const roomFor=p=>plan.rooms.find(r=>pointIn(p,r.outline));
  function blocked(point){
    for(const {a,b} of walls)if(edgeDistance(point,a,b)<radius+.035)return true;
    for(const door of doors.values())if(door.blocks(...point,radius))return true;
    return furniture.some(({polygon})=>{
      if(pointIn(point,polygon))return true;
      for(let i=0;i<polygon.length;i++)if(edgeDistance(point,polygon[i],polygon[(i+1)%polygon.length])<radius)return true;
      return false;
    });
  }
  function contains(x,z){
    const p=[x,z];
    if(!roomFor(p)&&!plan.halls.some(poly=>pointIn(p,poly))&&!portals.some(({door:[a,b]})=>edgeDistance(p,a,b)<.11))return false;
    return !blocked(p);
  }
  function nearestDoor(x,z){
    return leaf.near(x,z)<=reach?{door:leaf,key:room.id,x,z}:null;
  }
  function spawn(id,view){
    const room=plan.rooms.find(r=>r.id===id);if(!room)throw Error('Missing room on '+plan.label);
    const record=catalog.get(id),named=view&&Object.hasOwn(record?.views||{},view)&&record.views[view];
    if(named&&contains(named.x,named.z))return named;
    const pitch=record?.entryPitch??-.045;
    for(const portal of portals.filter(p=>p.rooms.includes(id))){
      const [a,b]=portal.door,[mx,mz]=at(a,b,.5),dx=b[0]-a[0],dz=b[1]-a[1],len=distance(a,b);
      const sign=pointIn([mx-.14*dz/len,mz+.14*dx/len],room.outline)?1:-1,nx=-sign*dz/len,nz=sign*dx/len;
      for(const forward of [.86,1.13,.62,1.49,.46,1.80])for(const sideways of [0,-.25,.25,-.48,.48]){
        const x=mx+nx*forward+dx/len*sideways,z=mz+nz*forward+dz/len*sideways;
        if(pointIn([x,z],room.outline)&&contains(x,z))return {x,z,yaw:room.entryYaw??Math.atan2(-nx,-nz),pitch};
      }
    }
    const xs=room.outline.map(p=>p[0]),zs=room.outline.map(p=>p[1]);
    for(let z=Math.min(...zs)+.35;z<Math.max(...zs);z+=.4)for(let x=Math.min(...xs)+.35;x<Math.max(...xs);x+=.4){
      if(pointIn([x,z],room.outline)&&contains(x,z))return {x,z,yaw:0,pitch};
    }
    throw Error('No walkable space in '+id);
  }
  return {plan,contains,spawn,nearestDoor,roomAt:(x,z)=>catalog.get(roomFor([x,z])?.id)};
}
