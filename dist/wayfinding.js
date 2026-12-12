import {routingWays,stairIntervals} from './campus-ways.js';
// Directions on foot: the shortest way along the campus's drawn walks, roads and steps.
// Coordinates are the outdoor world's metres, x east and z south.

// What a metre costs on each kind of way. Campus walks are preferred to roads, and the
// busy town roads are used only where they are much shorter.
const kindCost={footway:1,path:1,pedestrian:1,steps:1.3,track:1.1,service:1.15,residential:1.2,
  unclassified:1.25,tertiary:1.3,secondary:1.45,secondary_link:1.45,primary:1.6,link:1.1};
// A metre across a lawn or a forecourt, to reach the first walk or to leave the last one.
const offPath=1.6;
// A mapped way that stops this close to another way meets it on the ground.
const snapReach=3;
// The farthest a visitor is sent straight across open ground from start to destination.
const lawnReach=120;
// How far, and at what cost a metre, a visitor crosses open ground from one mapped walk to another,
// and the steepest bank such a crossing climbs (rise over run).
const crossReach=25,crossPath=2.5,maxGrade=.3;
const cell=25;
// Reference pace for callers requesting a real-world walk. The HUD uses the active game pace.
export const walkingPace=1.35;

const cellKey=(i,j)=>i+','+j;
function project(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz||1;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/len2));
  const px=a.x+t*dx,pz=a.z+t*dz;
  return {t,x:px,z:pz,d:Math.hypot(px-x,pz-z)};
}

// ways: [{points:[[x,z],…],kind,name}]. Ways meet where they share a point, and where one
// ends within snapReach of another.
export function createRouteNetwork(ways){
  ways=routingWays(ways);
  const nodes=[],index=new Map();
  function node(x,z){
    const key=Math.round(x*100)+','+Math.round(z*100);
    let id=index.get(key);
    if(id===undefined){id=nodes.length;index.set(key,id);nodes.push({x,z,edges:[]});}
    return id;
  }
  const segments=[];
  ways.forEach((way,w)=>{
    for(let i=1;i<way.points.length;i++){
      const a=node(...way.points[i-1]),b=node(...way.points[i]);
      if(a!==b)segments.push({a,b,way:w,splits:[]});
    }
  });
  const degree=new Array(nodes.length).fill(0);
  for(const s of segments){degree[s.a]++;degree[s.b]++;}
  const segmentGrid=gridOf(segments,s=>[nodes[s.a],nodes[s.b]],snapReach);
  const links=[];
  for(let n=0;n<degree.length;n++){
    if(degree[n]!==1)continue;
    const {x,z}=nodes[n];
    let best=null;
    for(const s of near(segmentGrid,x,z)){
      if(s.a===n||s.b===n)continue;
      const p=project(x,z,nodes[s.a],nodes[s.b]);
      if(p.d<snapReach&&(!best||p.d<best.p.d))best={s,p};
    }
    if(!best)continue;
    const {s,p}=best,target=p.t<1e-3?s.a:p.t>1-1e-3?s.b:node(p.x,p.z);
    if(target!==s.a&&target!==s.b)s.splits.push({t:p.t,id:target});
    if(target!==n)links.push([n,target,s.way]);
  }
  const edges=[];
  function edge(a,b,w,kind=ways[w].kind){
    if(a===b)return;
    const length=Math.hypot(nodes[b].x-nodes[a].x,nodes[b].z-nodes[a].z),way=ways[w];
    const e={id:edges.length,a,b,length,kind,way:w,name:way.name||'',steps:kind==='steps',cost:length*(kindCost[kind]??1.3)};
    edges.push(e);nodes[a].edges.push(e);nodes[b].edges.push(e);
  }
  for(const s of segments){
    const chain=[s.a,...s.splits.sort((p,q)=>p.t-q.t).map(p=>p.id),s.b];
    for(let i=1;i<chain.length;i++)edge(chain[i-1],chain[i],s.way);
  }
  for(const [a,b,w] of links)edge(a,b,w,ways[w].kind==='steps'?'link':ways[w].kind);
  const edgeGrid=gridOf(edges,e=>[nodes[e.a],nodes[e.b]],0);

  // The ways nearest a point, nearest first, each with the point on it closest to x, z.
  function nearest(x,z,reach,accept=()=>true){
    const found=[];
    const r=Math.ceil(reach/cell),i0=Math.floor(x/cell),j0=Math.floor(z/cell),seen=new Set();
    for(let i=i0-r;i<=i0+r;i++)for(let j=j0-r;j<=j0+r;j++)for(const e of edgeGrid.get(cellKey(i,j))??[]){
      if(seen.has(e))continue;seen.add(e);
      if(!accept(e))continue;
      const p=project(x,z,nodes[e.a],nodes[e.b]);
      if(p.d<=reach)found.push({edge:e,...p});
    }
    return found.sort((p,q)=>p.d-q.d);
  }
  return {nodes,edges,nearest,known:new WeakMap()};
}

function gridOf(items,ends,pad){
  const grid=new Map();
  for(const item of items){
    const [a,b]=ends(item);
    const i0=Math.floor((Math.min(a.x,b.x)-pad)/cell),i1=Math.floor((Math.max(a.x,b.x)+pad)/cell);
    const j0=Math.floor((Math.min(a.z,b.z)-pad)/cell),j1=Math.floor((Math.max(a.z,b.z)+pad)/cell);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const key=cellKey(i,j);
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(item);
    }
  }
  return grid;
}
function near(grid,x,z){
  const i=Math.floor(x/cell),j=Math.floor(z/cell);
  return grid.get(cellKey(i,j))??[];
}

// Whether the straight line from a to b stays on ground the explorer can stand on.
export function clearLine(a,b,walkable,spacing=.2){
  if(!walkable)return true;
  // A coarse look first finds most obstacles in a few samples; the fine one catches a corner.
  for(const step of [1.5,spacing]){
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
    for(let k=0;k<=n;k++)if(!walkable(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n))return false;
  }
  return true;
}
// Keep the actual lane we tested. A sequence of independently clear samples
// can otherwise alternate between opposite sides of an unbroken wall.
function openLane(a,b,walkable){
  if(clearLine(a,b,walkable))return [];
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len<1||!walkable(...a)||!walkable(...b))return null;
  const t=Math.min(.4,2/len);
  for(const side of [.6,-.6,1.2,-1.2]){
    const offset=f=>[a[0]+dx*f-dz*side/len,a[1]+dz*f+dx*side/len];
    const p=offset(t),q=offset(1-t);
    if(clearLine(a,p,walkable)&&clearLine(p,q,walkable)&&clearLine(q,b,walkable))return [p,q];
  }
  return null;
}

// Look at intermediate grades as well as the net climb. Ignore the few cm
// at a pavement edge. A modeled stair is assessed separately for bicycles.
function steepLink(a,b,height){
  if(!height)return false;
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(len<.5)return false;
  const n=Math.max(1,Math.ceil(len/2)),rise=len/n*maxGrade;
  let y=height(...a);
  for(let k=1;k<=n;k++){
    const h=height(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);
    if(Math.abs(h-y)>rise)return true;
    y=h;
  }
  return false;
}

// Split at the actual first and last tread, including stairs reached by a
// short connector. Instructions, the map and the 3D trail use the same line.
function traceRoute(route,lanes,height){
  const points=[route.points[0]],legs=[];
  let length=0,steep=false;
  function add(p,leg){
    const a=points.at(-1),d=Math.hypot(p[0]-a[0],p[1]-a[1]);
    if(d<1e-5)return;
    length+=d;points.push(p);legs.push(leg);
    if(leg.kind==='link'&&!leg.steps&&steepLink(a,p,height))steep=true;
  }
  route.legs.forEach((leg,i)=>{
    for(const b of [...lanes[i],route.points[i+1]]){
      const a=points.at(-1);
      const point=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      for(const [start,end] of leg.steps?[]:stairIntervals(a,b,height)){
        add(point(start),leg);
        add(point(end),{...leg,steps:true,kind:'steps'});
      }
      add(b,leg);
    }
  });
  return {points,legs,length,steep};
}

class Heap{
  constructor(){this.items=[];}
  push(item){
    const a=this.items;a.push(item);
    for(let i=a.length-1;i>0;){const p=(i-1)>>1;if(a[p].f<=a[i].f)break;[a[p],a[i]]=[a[i],a[p]];i=p;}
  }
  pop(){
    const a=this.items,top=a[0],last=a.pop();
    if(a.length){
      a[0]=last;
      for(let i=0;;){
        const l=2*i+1,r=l+1;let m=i;
        if(l<a.length&&a[l].f<a[m].f)m=l;
        if(r<a.length&&a[r].f<a[m].f)m=r;
        if(m===i)break;[a[m],a[i]]=[a[i],a[m]];i=m;
      }
    }
    return top;
  }
  get size(){return this.items.length;}
}

// The way from one point to another. walkable(x, z), if given, is the world's own test of where
// the explorer can stand: links to and from the walks must keep to it, and a walk found blocked
// somewhere along its length is set aside and the search run again.
// Returns {points, legs, length}, legs[i] describing points[i] to points[i+1], or null.
// height(x, z), if given, keeps a crossing of open ground off banks too steep to walk up.
export function findRoute(network,from,to,{bike=false,walkable=null,height=null,reach=60}={}){
  // Each renderer, height layer and travel mode needs its own crossing
  // cache. A walking result cannot authorize riding down the same flight.
  const key=walkable??network;
  if(!network.known.has(key))network.known.set(key,{layers:new Map(),lanes:new Map()});
  const {layers,lanes}=network.known.get(key);
  if(!layers.has(height))layers.set(height,[false,true].map(()=>({
    crossings:new Map(),connectors:new Map(),closed:new Set()
  })));
  const {crossings,connectors,closed}=layers.get(height)[bike?1:0];
  const banned=new Set(closed);
  const lane=(e,a,b)=>{
    const A=network.nodes[e.a],B=network.nodes[e.b],at=(p,q)=>Math.hypot(p[0]-q.x,p[1]-q.z)<1e-6;
    const forward=at(a,A)&&at(b,B);
    if(!forward&&!(at(a,B)&&at(b,A)))return openLane(a,b,walkable);
    if(!lanes.has(e))lanes.set(e,openLane([A.x,A.z],[B.x,B.z],walkable));
    const path=lanes.get(e);
    if(!path)closed.add(e);
    return forward||!path?.length?path:path.slice().reverse();
  };
  function attempt(crossings){
    for(let tries=0;tries<12;tries++){
      const route=search(network,from,to,{bike,walkable,height,reach,banned,crossings,connectors});
      if(!route)return null;
      const paths=[];
      let blocked=false;
      for(let i=0;i<route.legs.length;i++){
        const {edge}=route.legs[i],a=route.points[i],b=route.points[i+1];
        const path=edge?lane(edge,a,b):[];
        if(!path||(bike&&edge&&[a,...path].some((p,j)=>stairIntervals(p,path[j]??b,height).length))){
          banned.add(edge);blocked=true;break;
        }
        paths.push(path);
      }
      if(!blocked)return traceRoute(route,paths,height);
    }
    return null;
  }
  // The walks alone first. Only if they go a long way round is a crossing of open ground looked for.
  const walked=attempt(null),straight=Math.hypot(to[0]-from[0],to[1]-from[1]);
  if(!walkable||walked&&walked.length<straight*1.6+60)return walked;
  const crossed=attempt(crossings);
  return !walked||crossed&&crossed.length<walked.length?crossed:walked;
}

const link={edge:null,kind:'link',name:'',steps:false};

function search(network,from,to,{bike,walkable,height,reach,banned,crossings,connectors}){
  const {nodes}=network;
  const usable=e=>!banned.has(e)&&!(bike&&e.steps);
  const unit=e=>e.cost/(e.length||1);
  // Steps off a point onto the walks near it: across open ground to the nearest point of a walk,
  // then along that walk to either of its ends. A step that would arrive at G is a goal link.
  function onto(point,found,rate=offPath){
    return found.flatMap(c=>{
      const off=c.d*rate,along=c.edge.length;
      return [{to:c.edge.a,cost:off+c.t*along*unit(c.edge),via:c,edge:c.edge,from:point},
        {to:c.edge.b,cost:off+(1-c.t)*along*unit(c.edge),via:c,edge:c.edge,from:point}];
    });
  }
  const fitsMode=(a,b)=>!bike||!stairIntervals(a,b,height).length;
  function ends(point){
    // The same door can be considered repeatedly during rerouting. Remember
    // each tested link, but cap the cache as the player moves across campus.
    const key=point.join(',');
    if(!connectors.has(key)){
      if(connectors.size>=128)connectors.delete(connectors.keys().next().value);
      connectors.set(key,new Map());
    }
    const known=connectors.get(key),fallback=[];
    const seen=new Set();
    for(const r of [reach,reach*2.5]){
      const found=[];
      for(const c of network.nearest(point[0],point[1],r,usable)){
        if(found.length>=8)break;
        if(seen.has(c.edge))continue;
        seen.add(c.edge);
        if(!known.has(c.edge)){
          const b=[c.x,c.z];
          const steep=steepLink(point,b,height);
          if(steep&&(found.length||fallback.length>=8))continue;
          known.set(c.edge,fitsMode(point,b)&&clearLine(point,b,walkable)?{steep}:null);
        }
        const status=known.get(c.edge);
        if(status)(status.steep?fallback:found).push(c);
      }
      if(found.length)return found;
    }
    // A few isolated doors have only a steep approach. Retain directions,
    // but surface this in traceRoute so the visitor can be warned.
    return fallback;
  }
  // Where two mapped walks pass close by without meeting, the visitor crosses the grass between
  // them. A crossing costs more than a walk, so it is taken only where the walks go a long way round,
  // and the ground between is looked at only when a crossing would be the shorter way.
  function crossing(id){
    if(!crossings)return [];
    if(!crossings.has(id)){
      const {x,z}=nodes[id],own=new Set(nodes[id].edges.map(e=>e.way));
      const found=network.nearest(x,z,crossReach).filter(c=>c.d>snapReach&&!own.has(c.edge.way)).slice(0,6);
      crossings.set(id,onto([x,z],found,crossPath).map(step=>({...step,cross:true})));
    }
    return crossings.get(id).filter(step=>usable(step.edge));
  }
  function passable(step){
    const {from:a,via:c}=step;
    const b=[c.x,c.z];
    return fitsMode(a,b)&&!steepLink(a,b,height)&&clearLine(a,b,walkable);
  }
  const starts=ends(from),goals=ends(to);
  if(!starts.length||!goals.length)return null;
  const S=-1,G=-2;
  const position=id=>id===S?{x:from[0],z:from[1]}:id===G?{x:to[0],z:to[1]}:nodes[id];
  const startLinks=onto(from,starts);
  const goalLinks=new Map();
  for(const c of goals){
    const off=c.d*offPath,along=c.edge.length;
    for(const [node,cost] of [[c.edge.a,off+c.t*along*unit(c.edge)],[c.edge.b,off+(1-c.t)*along*unit(c.edge)]]){
      if(!goalLinks.has(node))goalLinks.set(node,[]);
      goalLinks.get(node).push({to:G,cost,via:c,edge:c.edge,arriving:true});
    }
  }
  // Near enough, and with nothing in the way, the visitor can simply cross the grass.
  const across=Math.hypot(to[0]-from[0],to[1]-from[1]);
  if(across<lawnReach&&fitsMode(from,to)&&!steepLink(from,to,height)&&(walkable?clearLine(from,to,walkable):across<snapReach))startLinks.push({to:G,cost:across*offPath,lawn:true});
  // The start and the goal on one walk join along it directly.
  for(const s of starts)for(const g of goals)if(s.edge===g.edge){
    startLinks.push({to:G,cost:s.d*offPath+g.d*offPath+Math.abs(s.t-g.t)*s.edge.length*unit(s.edge),via:s,goal:g,edge:s.edge});
  }
  const h=id=>{const p=position(id);return Math.hypot(p.x-to[0],p.z-to[1]);};
  const best=new Map([[S,0]]),back=new Map(),open=new Heap();
  open.push({id:S,g:0,f:h(S)});
  while(open.size){
    const {id,g}=open.pop();
    if(g>(best.get(id)??Infinity))continue;
    if(id===G)break;
    const steps=id===S?startLinks:[
      ...nodes[id].edges.filter(usable).map(e=>({to:e.a===id?e.b:e.a,cost:e.cost,edge:e})),
      ...crossing(id),
      ...(goalLinks.get(id)??[])
    ];
    for(const step of steps){
      const total=g+step.cost;
      if(total>=(best.get(step.to)??Infinity))continue;
      if(step.cross&&!(step.clear??=passable(step)))continue;
      best.set(step.to,total);back.set(step.to,{from:id,step});
      open.push({id:step.to,g:total,f:total+h(step.to)});
    }
  }
  if(!back.has(G))return null;
  const chain=[];
  for(let id=G;id!==S;){const b=back.get(id);chain.unshift(b);id=b.from;}
  const points=[[...from]],legs=[];
  const add=(p,leg)=>{
    const last=points.at(-1);
    if(Math.hypot(p[0]-last[0],p[1]-last[1])<.05)return;
    points.push(p);legs.push(leg);
  };
  const legOf=e=>({edge:e,kind:e.kind,name:e.name,steps:e.steps});
  for(const {step} of chain){
    const c=step.via;
    if(step.lawn)add([...to],link);
    else if(step.goal){add([c.x,c.z],link);add([step.goal.x,step.goal.z],legOf(c.edge));add([...to],link);}
    else if(step.arriving){add([c.x,c.z],legOf(c.edge));add([...to],link);}
    else if(c){add([c.x,c.z],link);add([nodes[step.to].x,nodes[step.to].z],legOf(c.edge));}
    else add([nodes[step.to].x,nodes[step.to].z],legOf(step.edge));
  }
  let length=0;
  for(let i=1;i<points.length;i++)length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
  return {points,legs,length};
}

// What each kind of way is called in directions, when it has no name of its own.
const wayNoun={footway:'the walk',path:'the path',pedestrian:'the walk',track:'the track',service:'the drive',
  residential:'the road',unclassified:'the road',tertiary:'the road',secondary:'the road',secondary_link:'the road',primary:'the road'};

// Directions for a route: each turn, change of way or flight of steps, with the point where it
// happens. height(x, z), if given, says whether steps go up or down; placeNear(x, z), if given,
// names a building beside a turn, so the visitor can see where to make it.
export function routeInstructions(route,{name='your destination',height=null,placeNear=null}={}){
  const {points,legs}=route;
  const along=[0];
  for(let i=1;i<points.length;i++)along.push(along[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const total=along.at(-1);
  function at(d){
    d=Math.max(0,Math.min(total,d));
    let i=1;while(i<along.length-1&&along[i]<d)i++;
    const t=(d-along[i-1])/((along[i]-along[i-1])||1);
    return [points[i-1][0]+(points[i][0]-points[i-1][0])*t,points[i-1][1]+(points[i][1]-points[i-1][1])*t];
  }
  const out=[];
  // A surveyed walk can give way to an explicit route across the lawn.
  // Keep its turns, even on a short switchback. The automatic few metres
  // between a door and the nearest walk need no separate instruction.
  const crossing=leg=>leg?.kind==='link'&&leg.edge?.length>=snapReach;
  let lastName=legs[0]?.name||'',lastNoun=wayNoun[legs[0]?.kind]??'',lastPlace='';
  for(let i=0;i<points.length-1;i++){
    const before=legs[i-1],after=legs[i],d=along[i],flight=after.steps&&!before?.steps;
    const lawn=crossing(after);
    if(!flight&&(d<4||total-d<8||after.steps||!lawn&&after.kind==='link'&&along[i+1]-d<12))continue;
    const p=at(d-10),q=points[i],r=at(d+10);
    const ax=q[0]-p[0],az=q[1]-p[1],bx=r[0]-q[0],bz=r[1]-q[1];
    const turn=Math.atan2(ax*bz-az*bx,ax*bx+az*bz),side=turn>0?'right':'left',deg=Math.abs(turn)*180/Math.PI;
    const named=after.name&&after.name!==lastName,noun=after.name||wayNoun[after.kind]||'';
    const changed=named||!after.name&&noun&&noun!==lastNoun&&(before?.kind!=='link'||crossing(before));
    let text=null,through;
    if(flight){
      let end=i;while(end<legs.length&&legs[end].steps)end++;
      through=points[end];
      const rise=height?height(...points[end])-height(...points[i]):0;
      text=rise>.4?'Take the steps up':rise< -.4?'Take the steps down':'Take the steps';
    }else if(lawn&&!crossing(before)){
      text=deg>25?(deg>45?'Turn ':'Bear ')+side+' across the grass':'Cross the grass';
    }else if(deg>45)text='Turn '+side+(changed?' onto '+noun:'');
    else if(deg>25&&changed)text='Bear '+side+' onto '+noun;
    else if(named&&before?.kind!=='link')text='Continue onto '+after.name;
    if(!text)continue;
    const previous=out.at(-1);
    // Hold the cue through adjacent flights in the same direction.
    // Keep a change from down to up, even across a very short landing.
    if(previous&&d-previous.along<(lawn?6:15)){
      if(!flight)continue;
      if(previous.flight&&previous.cue===text){previous.through=through;continue;}
      if(!previous.flight)out.pop();
    }
    const cue=text;
    const place=placeNear?.(q[0],q[1]);
    if(place&&place!==lastPlace&&place!==name)text+=' by '+place;
    if(after.name)lastName=after.name;
    if(noun)lastNoun=noun;
    lastPlace=place||lastPlace;
    out.push({to:q,along:d,text,cue,flight,through});
  }
  out.push({to:points.at(-1),along:total,text:'Arrive at '+name});
  return out.map(({to,text,through})=>through?{to,text,through}:{to,text});
}

export function walkingMinutes(metres){return Math.max(1,Math.round(metres/walkingPace/60));}
