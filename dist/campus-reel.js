// The first screen is a reel of short walks: a camera carried along mapped
// campus paths at eye height, one walk fading into the next.
export const walkSeconds=20,walkPace=1.2,eyeHeight=1.6;
const lookAhead=13,reach=walkSeconds*walkPace+lookAhead,fadeSeconds=1.6;

// Each walk leaves the mapped footpath nearest `from` and heads for the one nearest `to`.
export const walkPlans=[
  {id:'academic-quad',name:'Academic Quad, toward Galen Stone Tower',from:[-60,-15],to:[-1,2],lift:1.6},
  {id:'lake-shore',name:'Lake Waban shore path',from:[-313,152],to:[-385,116]},
  // The road past the Zeta Alpha and Tau Zeta Epsilon houses, taken to be Tupelo Lane.
  {id:'tupelo-lane',name:'Tupelo Lane',from:[27,108],to:[-10,205]},
  {id:'hazard-quad',name:'Hazard Quad',from:[-165,-251],to:[-197,-222]},
  {id:'houghton-chapel',name:'Past Houghton Chapel',from:[117,233],to:[94,170],lift:.8},
  {id:'severance-green',name:'Across Severance Green',from:[-60,79],to:[-140,35]}
];

const onFoot=new Set(['footway','path','track','service']);
const key=p=>Math.round(p[0]*5)+','+Math.round(p[1]*5);
function footGraph(paths) {
  const nodes=new Map();
  const node=p=>{let n=nodes.get(key(p));if(!n)nodes.set(key(p),n={p,links:[]});return n;};
  for(const way of paths) {
    if(!onFoot.has(way.kind)||way.bridge||way.tunnel)continue;
    // A drive is walkable but a footpath is the better picture.
    const toll=way.kind==='service'?1.7:1;
    for(let i=1;i<way.points.length;i++) {
      // Stops every few metres let a walk begin partway along a long straight.
      const [ax,az]=way.points[i-1],[bx,bz]=way.points[i],parts=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/3));
      for(let k=0;k<parts;k++) {
        const a=k?node([ax+(bx-ax)*k/parts,az+(bz-az)*k/parts]):node(way.points[i-1]);
        const b=k+1<parts?node([ax+(bx-ax)*(k+1)/parts,az+(bz-az)*(k+1)/parts]):node(way.points[i]);
        const d=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);
        if(a===b)continue;
        a.links.push([b,d*toll]);b.links.push([a,d*toll]);
      }
    }
  }
  return [...nodes.values()];
}
function nearest(nodes,[x,z]) {
  let best=null,gap=Infinity;
  for(const n of nodes) {
    const d=Math.hypot(n.p[0]-x,n.p[1]-z);
    if(d<gap&&n.links.length){gap=d;best=n;}
  }
  return best;
}
function route(nodes,from,to) {
  const start=nearest(nodes,from),goal=nearest(nodes,to);
  if(!start||!goal)return [];
  const cost=new Map([[start,0]]),back=new Map(),open=[start],done=new Set();
  while(open.length) {
    let at=0;
    for(let i=1;i<open.length;i++)if(cost.get(open[i])<cost.get(open[at]))at=i;
    const n=open.splice(at,1)[0];
    if(n===goal)break;
    if(done.has(n))continue;
    done.add(n);
    for(const [m,d] of n.links) {
      const next=cost.get(n)+d;
      if(next<(cost.get(m)??Infinity)){cost.set(m,next);back.set(m,n);open.push(m);}
    }
  }
  if(goal!==start&&!back.has(goal))return [];
  const line=[];
  for(let n=goal;n;n=back.get(n))line.unshift(n.p);
  return line;
}
// Points a fixed spacing apart along a polyline.
function stride(line,spacing) {
  if(line.length<2)return line.slice();
  const out=[line[0]];let carry=0;
  for(let i=1;i<line.length;i++) {
    const [ax,az]=line[i-1],[bx,bz]=line[i],d=Math.hypot(bx-ax,bz-az);
    for(let s=spacing-carry;s<=d;s+=spacing)out.push([ax+(bx-ax)*s/d,az+(bz-az)*s/d]);
    carry=(carry+d)%spacing;
  }
  return out;
}
// A walker rounds a corner; a mapped path turns at a vertex.
function soften(points,span) {
  return points.map((p,i)=>{
    const a=Math.max(0,i-span),b=Math.min(points.length-1,i+span),n=Math.min(i-a,b-i);
    let x=0,z=0;
    for(let j=i-n;j<=i+n;j++){x+=points[j][0];z+=points[j][1];}
    return [x/(2*n+1),z/(2*n+1)];
  });
}
// Step round a trunk at the path's edge so that no tree fills the view.
function sidestep(points,trees,room=3.2) {
  if(!points.length)return points;
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const west=Math.min(...xs)-room,east=Math.max(...xs)+room,north=Math.min(...zs)-room,south=Math.max(...zs)+room;
  const close=trees.filter(t=>t[0]>west&&t[0]<east&&t[1]>north&&t[1]<south);
  return points.map(([x,z])=>{
    for(const t of close) {
      const dx=x-t[0],dz=z-t[1],d=Math.hypot(dx,dz);
      if(d<room&&d>.01){x+=dx/d*(room-d);z+=dz/d*(room-d);}
    }
    return [x,z];
  });
}
const lengthOf=line=>line.reduce((sum,p,i)=>i?sum+Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0,0);

// `clear(x,z)` is true where a walker may stand, well away from walls and water.
// A walk stops short of the first place that is not clear.
export function buildWalks(geo,clear=()=>true,plans=walkPlans) {
  const nodes=footGraph(geo.paths),walks=[];
  for(const plan of plans) {
    const drawn=soften(sidestep(stride(route(nodes,plan.from,plan.to),.5),geo.trees||[]),8);
    let end=0;
    while(end<drawn.length&&end*.5<=reach&&clear(...drawn[end]))end++;
    const points=drawn.slice(0,end);
    walks.push({...plan,points,length:lengthOf(points)});
  }
  return walks;
}

const wave=(t,rate,phase=0)=>Math.sin(t*rate*Math.PI*2+phase);
// Moves `camera` along the walks. `ground(x,z)` is the height to stand on.
export function createCampusReel(camera,walks,ground) {
  const shots=walks.filter(walk=>walk.length>=25).map(walk=>{
    const heights=walk.points.map(([x,z])=>ground(x,z));
    // The eye rides over kerbs and survey noise instead of following each one.
    const level=heights.map((_,i)=>{
      let sum=0,n=0;
      for(let j=Math.max(0,i-8);j<=Math.min(heights.length-1,i+8);j++){sum+=heights[j];n++;}
      return sum/n;
    });
    return {...walk,level};
  });
  const at=(shot,metres,out)=>{
    const last=shot.points.length-1,f=Math.max(0,Math.min(last-1e-6,metres/.5)),i=Math.floor(f),k=f-i;
    const [ax,az]=shot.points[i],[bx,bz]=shot.points[i+1];
    out[0]=ax+(bx-ax)*k;out[1]=shot.level[i]+(shot.level[i+1]-shot.level[i])*k;out[2]=az+(bz-az)*k;
    // Past the mapped end, keep looking the way the path was going.
    const over=metres-last*.5;
    if(over>0){const d=Math.hypot(bx-ax,bz-az)||1;out[0]+=(bx-ax)/d*over;out[2]+=(bz-az)/d*over;}
    return out;
  };
  const eye=[0,0,0],aim=[0,0,0],far=[0,0,0];
  return function carry(elapsed) {
    if(!shots.length)return null;
    const seconds=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    const sequence=Math.floor(seconds/walkSeconds),phase=seconds%walkSeconds,shot=shots[sequence%shots.length];
    const room=Math.max(0,shot.length-lookAhead),metres=Math.min(room,phase*walkPace*Math.min(1,room/(walkSeconds*walkPace)));
    at(shot,metres,eye);at(shot,metres+lookAhead*.55,aim);at(shot,metres+lookAhead,far);
    // Two footfalls a second: a lift on each, a sideways shift on every other.
    const step=seconds*1.85,bob=.022*Math.abs(Math.sin(step*Math.PI)),sway=.018*Math.sin(step*Math.PI);
    const dx=aim[0]-eye[0],dz=aim[2]-eye[2],d=Math.hypot(dx,dz)||1;
    const drift=.016*wave(seconds,.11)+.009*wave(seconds,.29,1.7),nod=.007*wave(seconds,.17,.6)+.004*wave(seconds,.41,2.1);
    camera.position.set(eye[0]-dz/d*sway,eye[1]+eyeHeight+bob,eye[2]+dx/d*sway);
    const tx=(aim[0]+far[0])/2,tz=(aim[2]+far[2])/2,ty=(aim[1]+far[1])/2+eyeHeight-.15+(shot.lift||0);
    const reachOut=Math.hypot(tx-eye[0],tz-eye[2])||1;
    camera.lookAt(tx-dz/d*drift*reachOut,ty+nod*reachOut,tz+dx/d*drift*reachOut);
    camera.rotateZ(.008*wave(seconds,.23,.9)+.004*Math.sin(step*Math.PI));
    return {name:shot.name,sequence,phase,seconds:walkSeconds,fade:fadeSeconds};
  };
}
