// Two mapped ways that meet end to end at one node are one walk on the ground.
// Drawn apart, each ribbon ended square to its own last segment and at its own
// width, so a bend or a change of width at the node tore both edges into a step.
// Joined, the two ends share one mitre and one width, and the wider way tapers to it.

// Two ways leaving a node within this angle of each other are a fork, not a bend:
// a shared mitre would pinch them to a point, so they keep their square ends.
const forkCosine=Math.cos(Math.PI/6);
// The wider way narrows by a metre at each edge over this many metres.
export const joinFlare=4;
function fork([x,z],p,q){
  const px=p[0]-x,pz=p[1]-z,qx=q[0]-x,qz=q[1]-z,reach=Math.hypot(px,pz)*Math.hypot(qx,qz);
  return !reach||(px*qx+pz*qz)/reach>forkCosine;
}

// ways: [{points,kind,half:[start,end]}]. Only ways of one kind join, and a way
// without a kind keeps its own ends. Returns [start,end] for each way; a joined end
// is {beyond,half}: the neighbour's next point, which sets the mitre, and the
// half-width both ribbons take at the node.
export function endJoins(ways){
  const nodes=new Map(),joins=ways.map(()=>[null,null]);
  ways.forEach(({points,kind,half},index)=>{
    if(kind==null||points.length<2)return;
    const last=points.length-1;
    for(const [end,at,inner] of [[0,0,1],[1,last,last-1]]){
      const key=kind+'|'+points[at][0]+','+points[at][1];
      if(!nodes.has(key))nodes.set(key,[]);
      nodes.get(key).push({index,end,at:points[at],beyond:points[inner],half:half[end]});
    }
  });
  for(const ends of nodes.values()){
    // Three ends or more are a junction: each square end lies under its neighbours.
    if(ends.length!==2)continue;
    const [a,b]=ends;
    if(fork(a.at,a.beyond,b.beyond))continue;
    const half=Math.min(a.half,b.half);
    joins[a.index][a.end]={beyond:b.beyond,half};
    joins[b.index][b.end]={beyond:a.beyond,half};
  }
  return joins;
}

// The half-width of a joined way at s metres from the joined end, on a way `run` metres long.
export function joinTaper(join,own,s,run){
  if(!join||join.half>=own)return own;
  const reach=Math.min(run,joinFlare*(own-join.half));
  return s>=reach?own:join.half+(own-join.half)*s/reach;
}

// On a short island the two flares can overlap. Divide the length in
// proportion to the widening at each end and sample the full width there.
export function joinPeak(from,to,own,run){
  if(!from||!to||from.half>=own||to.half>=own)return null;
  const start=own-from.half,end=own-to.half;
  return joinFlare*(start+end)>=run?run*start/(start+end):null;
}

// The check. ends: [{kind,at,inner,edge:[left,right]}], one for each drawn end of a
// ribbon: its node, the next point along it, and the two corners it was drawn to.
// Wherever exactly two ends of a kind meet, their end edges must be one edge.
// Returns the nodes where they are not, with the widest gap between matching corners.
export function tornJoins(ends,slack=.01){
  const nodes=new Map(),torn=[];
  for(const end of ends){
    if(end.kind==null)continue;
    const key=end.kind+'|'+end.at[0]+','+end.at[1];
    if(!nodes.has(key))nodes.set(key,[]);
    nodes.get(key).push(end);
  }
  const apart=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  for(const pair of nodes.values()){
    if(pair.length!==2||fork(pair[0].at,pair[0].inner,pair[1].inner))continue;
    const [[a,b],[c,d]]=[pair[0].edge,pair[1].edge];
    const gap=Math.min(Math.max(apart(a,c),apart(b,d)),Math.max(apart(a,d),apart(b,c)));
    if(gap>slack)torn.push({at:pair[0].at,kind:pair[0].kind,gap,ends:pair});
  }
  return torn;
}
