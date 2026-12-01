import * as T from './vendor/three.module.min.js';
import {geo as campus} from './map-data.js';
import {Grid,contains,extent,foot,edgeDistance} from './landscape-kit.js';

const bodyRadius=.39, hangHeight=1.56, stepHeight=.35;
const within=(area,x,z)=>contains(area.poly,x,z)&&!area.holes.some(h=>contains(h,x,z));

// Index projected roof triangles once on first roof contact. The same GPU mesh
// provides slopes, gables, upper volumes and domes for the player's footing.
function roofTriangles(scene) {
  const grid=new Grid(16), vertices=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  scene?.traverse(mesh=>{
    if(!mesh.userData.walkableRoof) return;
    mesh.updateWorldMatrix(true,false);
    const {geometry}=mesh,position=geometry.attributes.position;
    // A campus batch was emitted as a plain triangle list. Its render index
    // may contain only the last camera view when a climber first touches a roof.
    const index=geometry.userData.culledTriangleList?null:geometry.index;
    const count=index?.count??position.count;
    for(let i=0;i<count;i+=3) {
      for(let k=0;k<3;k++) vertices[k].fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(mesh.matrixWorld);
      const [a,b,c]=vertices, bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z;
      const det=bx*cz-bz*cx;
      if(Math.abs(det)<.00005) continue;
      grid.add({x:a.x,y:a.y,z:a.z,bx,bz,by:b.y-a.y,cx,cz,cy:c.y-a.y,inverse:1/det},
        [Math.min(a.x,b.x,c.x),Math.min(a.z,b.z,c.z),Math.max(a.x,b.x,c.x),Math.max(a.z,b.z,c.z)]);
    }
  });
  return (x,z)=>{
    let y=-Infinity;
    for(const t of grid.at(x,z)) {
      const dx=x-t.x,dz=z-t.z;
      const u=(dx*t.cz-dz*t.cx)*t.inverse,v=(dz*t.bx-dx*t.bz)*t.inverse;
      if(u>=-.0001 && v>=-.0001 && u+v<=1.0001) y=Math.max(y,t.y+u*t.by+v*t.cy);
    }
    return y;
  };
}

function geometry(world,data) {
  const areas=new Grid(24), walls=new Grid(14);
  let roofAt;
  function add(poly,holes,top,slope=0,survey=null) {
    if(poly.length<3) return;
    let low=top,high=top;
    if(survey)for(let i=1;i<survey.v.length;i+=3){const y=survey.v[i]/10;low=Math.min(low,y);high=Math.max(high,y);}
    const area={poly,holes,top,slope,surveyed:Boolean(survey),low,high},[x0,z0,x1,z1]=extent(poly);
    areas.add(area,[x0-1,z0-1,x1+1,z1+1]);
    for(const [r,ring] of [poly,...holes].entries()) {
      const signed=ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length];return sum+a[0]*b[1]-b[0]*a[1];},0);
      const outward=Math.sign(signed)*(r===0?1:-1);
      for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const a=ring[j],b=ring[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        if(len<.02) continue;
        const wall={a,b,area,nx:outward*dz/len,nz:-outward*dx/len};
        walls.add(wall,[Math.min(a[0],b[0])-2,Math.min(a[1],b[1])-2,Math.max(a[0],b[0])+2,Math.max(a[1],b[1])+2]);
      }
    }
  }
  for(const b of data.buildings) {
    const poly=b.poly.filter((p,i)=>!i||p[0]!==b.poly[0][0]||p[1]!==b.poly[0][1]);
    if(poly.length<3) continue;
    const floor=poly.reduce((sum,p)=>sum+world.groundHeight(...p),0)/poly.length;
    const [l,n,r,s]=extent(poly),h=Math.max(3.8,Number(b.height)||((r-l)*(s-n)<140?5:11));
    const modern=/science center|davis museum|jewett|campus center|sport|global flora|greenhouses|physical plant|services|parking facility|distribution/i.test(b.name||'');
    add(poly,b.holes??[],b.roofY??floor+h+.06,b.roofY!=null||modern?0:.79,b.roofSurvey);
    for(const v of b.volumes??[]) {
      const top=v.roofY??(floor+v.height);
      if(top>floor+h+.1) add(v.poly,[],top);
    }
  }
  const tower=world.scene?.getObjectByName('Galen Stone Tower');
  if(tower) {
    tower.updateWorldMatrix(true,false);
    const poly=[[-4.82,-4.82],[4.82,-4.82],[4.82,4.82],[-4.82,4.82]].map(([x,z])=>{
      const v=tower.localToWorld(new T.Vector3(x,49.65,z));return [v.x,v.z];
    });
    add(poly,[],tower.position.y+49.65);
  }
  function elevation(area,x,z) {
    roofAt??=roofTriangles(world.scene);
    const actual=roofAt(x,z);
    if(Number.isFinite(actual)&&(area.surveyed||actual>=area.top-.18)) return actual;
    if(!area.slope) return area.top;
    let distance=edgeDistance(area.poly,x,z);
    for(const hole of area.holes) distance=Math.min(distance,edgeDistance(hole,x,z));
    return area.top+Math.min(6.2,distance*area.slope);
  }
  function footprint(x,z,feetY) {
    if(world.passageAt?.(x,z,feetY))return null;
    let solid=false,top=-Infinity;
    for(const a of areas.at(x,z)) if(within(a,x,z)) {
      // Far below the eaves, the footprint alone resolves the facade.
      // Defer the roof-triangle index until the player actually reaches a roof.
      if(feetY+.60<a.low) return a.low;
      solid=true;top=Math.max(top,elevation(a,x,z));
    }
    return solid?top:null;
  }
  function support(x,z,feetY=Infinity) {
    const top=footprint(x,z,feetY);
    let floor=world.groundHeight(x,z);
    const bridge=world.bridgeHeight?.(x,z);
    if(bridge!=null&&bridge<=feetY+stepHeight)floor=Math.max(floor,bridge);
    return top!==null&&top<=feetY+stepHeight?Math.max(top,floor):floor;
  }
  function canOccupy(x,z,y) {
    const [w,n,e,s]=data.bounds;
    if(x<=w+4||x>=e-4||z<=n+4||z>=s-4) return false;
    const top=footprint(x,z,y);
    if(top!==null) return y>=top-stepHeight;
    if((world.canTraverse??world.canWalk)(x,z,y)) return true;
    // The walker's margin extends slightly beyond a wall. A player stepping
    // off a roof can occupy the air in this margin before crossing to land.
    for(const wall of walls.at(x,z)) {
      const [a,b]=foot(x,z,wall.a,wall.b);
      if(Math.hypot(x-a,z-b)<.55 && y>=(wall.area.surveyed?elevation(wall.area,a,b):wall.area.top)-stepHeight) return true;
    }
    return false;
  }
  function contact(x,z,y,withinRange=.95,preferred=null) {
    if(world.passageAt?.(x,z,y))return null;
    let best=null,dMin=withinRange;
    for(const w of walls.at(x,z)) {
      if(w.area.high<y+.24 || (preferred && w.area!==preferred)) continue;
      const [a,b]=foot(x,z,w.a,w.b), dx=x-a,dz=z-b;
      const distance=Math.hypot(dx,dz);
      if(distance>dMin || dx*w.nx+dz*w.nz<-.18) continue;
      const sx=a+w.nx*bodyRadius,sz=b+w.nz*bodyRadius;
      if(!canOccupy(sx,sz,y)) continue;
      const lip=elevation(w.area,a-w.nx*.02,b-w.nz*.02);
      if(lip<=y+.24) continue;
      best={wall:w,x:a,z:b,lip};dMin=distance;
    }
    return best;
  }
  return {support,canOccupy,contact,elevation};
}

export function createParkour(world) {
  const {support,canOccupy,contact,elevation}=geometry(world,world.geo??campus);
  let mode='air',hit=null,elapsed=0,cooldown=0,along=0,runSpeed=0,rise=0,progress=0;
  const normal=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3();
  function reset() {mode='air';hit=null;elapsed=0;progress=0;cooldown=0;}
  function detach(time=.32) {reset();cooldown=time;}
  function drop(velocity) {
    if(mode==='air')return false;
    velocity.x=normal.x*2;velocity.z=normal.z*2;velocity.y=Math.min(0,velocity.y);
    detach();return true;
  }
  function grab(pos,velocity) {
    mode='ledge';elapsed=0;progress=0;
    pos.set(hit.x+normal.x*bodyRadius,hit.lip-hangHeight,hit.z+normal.z*bodyRadius);
    velocity.set(0,0,0);
  }
  function jump(pos,velocity) {
    if(mode==='ledge') {
      from.copy(pos);
      const x=hit.x-normal.x*.76,z=hit.z-normal.z*.76;
      const level=elevation(hit.wall.area,x,z);
      if(!within(hit.wall.area,x,z) || level>hit.lip+1.7 || !canOccupy(x,z,level)) return false;
      to.set(x,level,z);mode='climb';elapsed=progress=0;
      velocity.set(0,0,0);return true;
    }
    if(mode!=='wall-run') return false;
    velocity.x=normal.x*6.7+normal.z*along*runSpeed*.55;
    velocity.z=normal.z*6.7-normal.x*along*runSpeed*.55;
    velocity.y=7.2;detach();return true;
  }
  function update(pos,previous,velocity,delta,input={}) {
    const dt=T.MathUtils.clamp(delta,0,.08);
    cooldown=Math.max(0,cooldown-dt);
    if(!input.airborne) {
      if(mode!=='air')detach();
      return false;
    }
    function dropAtWall() {pos.copy(previous);return drop(velocity);}
    if(input.enabled===false) return mode!=='air' && dropAtWall();
    if((mode==='wall-run'&&(input.wallrun===false||!input.run)) ||
       ((mode==='ledge'||mode==='climb')&&input.ledge===false)) return dropAtWall();
    if(mode==='climb') {
      elapsed+=dt;progress=Math.min(1,elapsed/.51);
      // Rise first, then move over the coping. A smoothstep keeps both ends still.
      const height=T.MathUtils.smoothstep(progress,0,.62),inside=T.MathUtils.smoothstep(progress,.52,1);
      pos.set(T.MathUtils.lerp(from.x,to.x,inside),T.MathUtils.lerp(from.y,to.y+.12,height)-.12*inside,T.MathUtils.lerp(from.z,to.z,inside));
      velocity.set(0,0,0);
      if(progress===1){pos.copy(to);detach();}
      return true;
    }
    if(mode==='ledge'){grab(pos,velocity);return true;}
    if(mode==='air') {
      if(cooldown>0 || (input.wallrun===false && input.ledge===false)) return false;
      const fx=input.approachX??input.forwardX??0,fz=input.approachZ??input.forwardZ??0;
      const c=contact(previous.x,previous.z,pos.y,1.05);
      if(!c)return false;
      const n=c.wall;
      const toward=Math.max(-(fx*n.nx+fz*n.nz),-(velocity.x*n.nx+velocity.z*n.nz)/6);
      if(toward<.12) return false;
      hit=c;normal.set(n.nx,0,n.nz);
      const diff=c.lip-pos.y;
      if(input.ledge!==false && diff>.32 && diff<1.95){grab(pos,velocity);return true;}
      if(!input.run||input.wallrun===false||pos.y<=world.groundHeight(pos.x,pos.z)+.12){hit=null;return false;}
      const tangent=fx*normal.z-fz*normal.x;
      along=Math.sign(Math.abs(tangent)>.1?tangent:velocity.x*normal.z-velocity.z*normal.x);
      runSpeed=Math.min(8,Math.max(Math.abs(tangent)*7,Math.abs(velocity.x*normal.z-velocity.z*normal.x)));
      rise=Math.max(4.8,Math.min(9,velocity.y+3+4*toward));
      mode='wall-run';elapsed=0;
    }
    elapsed+=dt;
    if(elapsed>2.1) return dropAtWall();
    const nx=hit.x+normal.x*bodyRadius+normal.z*along*runSpeed*dt;
    const nz=hit.z+normal.z*bodyRadius-normal.x*along*runSpeed*dt;
    const next=contact(nx,nz,previous.y,.85,hit.wall.area);
    if(!next) return dropAtWall();
    hit=next;normal.set(hit.wall.nx,0,hit.wall.nz);
    velocity.set(normal.z*along*runSpeed,rise-elapsed*4.4,-normal.x*along*runSpeed);
    pos.set(hit.x+normal.x*bodyRadius,previous.y+velocity.y*dt,hit.z+normal.z*bodyRadius);
    if(input.ledge!==false && pos.y>=hit.lip-1.91){grab(pos,velocity);return true;}
    if(pos.y>=hit.lip-.25 || pos.y<=world.groundHeight(pos.x,pos.z))detach();
    return true;
  }
  return {support,canOccupy,update,jump,drop,reset,get mode(){return mode;},
    get normal(){return mode==='air'?null:normal;},get progress(){return progress;}};
}
