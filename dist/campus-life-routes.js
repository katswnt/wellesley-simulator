// Short fictional routines, tied to vertices of the actual campus ways. If
// paving changes, a missing or impassable walk drops out instead of cutting
// across the new layout. The same people and walks appear on the 2D map.
const routes=[
  ['quad','Mira','walk',[-21.7,16.2],[-34.7,28.8],.79,'I’m taking the long way round the Quad. The bells sound different on every side.'],
  ['main-drive','Cam','ride',[-179.1,-10.2],[1.6,51.6],.33,'One more lap before I return this bike!'],
  ['office','Inez','walk',[-60.2,-15.4],[-1.5,2],.27,'I give my seminar a choice of classrooms. On fine days they always pick the lawn.',true],
  ['green','Rae','walk',[25.7,27.4],[42.3,-4.4],.4,'If you find a little blue notebook, it’s mine. I had it here at lunch.'],
  ['observatory','Gus','walk',[242.9,-158.7],[183.2,-227.3],.14,'I’ve been carrying this star chart around since breakfast.',true],
  ['library','Sana','walk',[-65.4,148.2],[-69.1,73.9],.06,'I finally found a window seat in the library. I’m going back for my sketchbook.'],
  ['severance','Willa','walk',[-178.9,17.3],[-83.7,66.6],.56,'The geese have the right of way. I learned that the hard way.'],
  ['museum','Dee','walk',[-175.9,-44.7],[-287.1,-41.1],.13,'We each picked one painting at the Davis. Tomorrow we swap sketches.',true],
  ['valley','Ro','ride',[-187.7,-48.8],[-187.7,-48.8],.38,'I coast down into the valley and then remember I have to pedal back.'],
  ['wang','Ada','walk',[-313.7,-77.2],[-346.5,-115.5],.25,'My friend saves me a spot at the Campus Center. I bring the snacks.'],
  ['court','Lena','walk',[-260.1,119.7],[-267.2,119.5],.55,'I keep a list of all the best places to watch the sunset. Tower Court is winning.'],
  ['waban','Kai','walk',[-216.2,161.8],[-168.8,205],.47,'I’ve walked this stretch a hundred times and I still stop to look at the water.'],
  ['chapel','Amal','walk',[110.4,212.6],[-8.7,175.9],.32,'I’m working out a harmony for rehearsal. Would you take the high part?'],
  ['science','Mai','walk',[165.1,-100.5],[216.4,-135],.15,'The experiment worked on the third try. I’m framing that graph.'],
  ['garden','Ellis','walk',[152.8,-268],[266.7,-272.5],.46,'Every field sketch starts with a date and the name of the person who spotted it.',true],
  ['hazard','Paz','ride',[-197.5,-249.9],[-197.5,-249.9],.34,'This basket is just big enough for my groceries.'],
  ['east','Luz','ride',[-41.6,-121.6],[52.5,-47.4],.37,'I’m trying a different route to class every day.']
];

const same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
function section(paths,a,b){
  let match=null;
  for(const path of paths){
    if(path.bridge||path.kind==='steps'||path.points.length<2)continue;
    const l=path.points.findIndex(p=>same(p,a)),r=path.points.findLastIndex(p=>same(p,b));
    if(l<0||r<0||l===r)continue;
    // Some endpoints are shared with a second way across a short gap.
    if(!match||Math.abs(r-l)+1>match.length)match=l<r?path.points.slice(l,r+1):path.points.slice(r,l+1).reverse();
  }
  return match;
}

// A rider on a two-way drive turns in a small arc and returns on the
// other side. A mapped loop already brings a rider back to the start.
function roundTrip(points){
  const radius=.82,track=[];
  for(const line of [points,points.slice().reverse()]){
    let x,z,a;
    for(let i=0;i<line.length;i++){
      [x,z]=line[i];
      const [ax,az]=line[Math.max(i-1,0)],[bx,bz]=line[Math.min(i+1,line.length-1)];
      a=Math.atan2(bx-ax,bz-az);
      track.push([x-radius*Math.cos(a),z+radius*Math.sin(a)]);
    }
    for(let i=1;i<10;i++){
      const turn=a+Math.PI*i/10;
      track.push([x-radius*Math.cos(turn),z+radius*Math.sin(turn)]);
    }
  }
  return [...track,track[0]];
}

function makeTrack(points,free,ground,cycle){
  const samples=[];
  let length=0;
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i];
    const span=Math.hypot(bx-ax,bz-az),parts=Math.ceil(span/.44);
    for(let j=i===1?0:1;j<=parts;j++){
      const f=j/parts,x=ax+(bx-ax)*f,z=az+(bz-az)*f;
      if(!free(x,z))return null;
      const y=ground(x,z);
      if(!Number.isFinite(y)||(samples.length&&Math.abs(y-samples.at(-1).y)>(cycle?.145:.24)))return null;
      samples.push({x,y,z,s:length+span*f});
    }
    length+=span;
  }
  const loop=same(points[0],points.at(-1));
  function at(s){
    s=loop?(s%length+length)%length:Math.max(0,Math.min(length,s));
    let l=0,r=samples.length-1;
    while(r-l>1){
      const m=(l+r)>>1;
      if(samples[m].s>s)r=m;else l=m;
    }
    const a=samples[l],b=samples[r],t=(s-a.s)/(b.s-a.s);
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
  }
  return length>10?{length,loop,at}:null;
}

export function campusRoutines(geo,free,ground){
  const tasks=[];
  for(const [id,name,activity,a,b,offset,greeting,faculty] of routes){
    let points=section(geo?.paths??[],a,b);
    if(!points)continue;
    const cycle=activity==='ride';
    if(cycle&&!same(a,b))points=roundTrip(points);
    const path=makeTrack(points,free,ground,cycle);
    if(!path)continue;
    tasks.push({id,name,activity,path,greeting,faculty,distance:path.length*offset,direction:1,turning:0});
  }
  return tasks;
}

// Look a little way ahead at corners. Wheels slow into tight turns and
// meet the slope at both axles. A walker pauses to turn at a path end.
export function followWay(p,dt,waiting){
  const {path,direction}=p,cycling=p.activity==='ride';
  const before=path.at(p.distance-.51),after=path.at(p.distance+.51);
  const turn=cycling?Math.min(1,Math.hypot(after.x-before.x,after.z-before.z)/1.02):1;
  const rate=cycling?Math.max(1.35,4.35-34*(1-turn)):p.pace;
  const moving=!waiting&&p.turning<=0;
  p.speed+=((moving?rate:0)-p.speed)*(1-Math.exp(-6*dt));
  if(p.turning>0){
    p.turning=Math.max(0,p.turning-dt);
    if(!p.turning)p.direction*=-1;
  }else{
    p.distance+=p.speed*dt*direction;
    if(path.loop)p.distance%=path.length;
    else if(p.distance>=path.length||p.distance<=0){
      p.distance=Math.max(0,Math.min(path.length,p.distance));p.turning=2.4;p.speed=0;
    }
  }
  Object.assign(p,path.at(p.distance));
  p.facing=Math.atan2(direction*(after.x-before.x),direction*(after.z-before.z));
  if(p.turning)p.facing+=Math.PI*Math.max(0,1-p.turning/1.15);
  if(cycling){
    p.slope=Math.atan2(after.y-before.y,1.02);
    p.y=(before.y+after.y)/2;
  }
}
