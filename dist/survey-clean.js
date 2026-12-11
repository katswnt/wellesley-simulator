import {acornsRoofSurvey,schneiderRoofSurvey,stoneDavisRoofSurvey} from './reference-roofs.js';

// The 2021 LiDAR roof surveys carry tree returns, pits and eaves read off a
// roof slope where the mapped outline is a metre or two out. Every exterior
// reads the same survey object, so it is cleaned once, in place, before any
// of them runs: pits are filled, each straight wall run is levelled, and a
// gable survives only where an end wall plainly shows one.
const band=2,step=2.5,pit=3,needle=2;
// Green and Founders: the eave each footprint edge's windows hang from. A
// wall-top sample on an edge is raised to it, so glass never clears the brick.
// Edges 0, 1, 13, 26, 27, 28 and 55 take the surveyed eave: their roofs lie
// metres below the heights first typed for them. Edge 50 takes the 47.3 m eave of
// Founders' lower south block; the green door's gable beside it is set below.
export const greenEaves=[49,49.1,54.2,54.8,53.4,55.4,57.2,57.5,60.4,58,55.7,55.4,58.7,52,57,51.8,51.3,50.8,51.2,54,55,55,56.8,59.2,59.4,58.4,53.7,53.6,52.9,56,59.5,60,55.7,57.5,57,55.8,55,55.7,54.6,51.8,55.7,54.7,53,53,54.5,54.3,52,53.3,53.6,58.7,47.3,51.8,51.2,51.6,52,54.1];
// Footprint index → {skip}, {outliers} (single stray samples only), {eaves}
// and {set:[[x,z,radius,height],…]} for the few cases no rule can settle.
const rules={
  // Founders' south face, edge 50: the green door’s block carries a gable (feet 56.7 and 54.4 m, apex 58.9 m)
  // and the lower block east of it a 47.3 m eave, as the 2021 class-6 returns along the face show; no levelled
  // run or edge eave fits both, so those ring samples are set. The corner takes edge 51's eave; (18.7, 77.6) is edge 51's.
  49:{eaves:greenEaves,set:[[3.4,74.8,.2,56.7],[6.1,75.5,.2,58.9],[7.6,75.8,.2,57.4],[10.3,76.6,.2,54.4],
    [10.6,76.6,.2,47.3],[12.5,77.1,.2,47.3],[15.3,77.9,.2,47.3],[18.1,78.6,.2,51.8],[18.7,77.6,.2,53.5]]},
  51:{outliers:true}, // Tower Court's crenellated towers and turrets are narrower than a wall run.
  // Ground-level returns from the Bates courtyard were fitted to the higher
  // connector edge. Its adjacent roof returns form a continuous 50.1 m strip.
  72:{steps:2.2,set:[[412.8,130.8,.2,50.1],[415.9,130.6,.2,50.1],[419,130.5,.2,50.1],
    [421.5,130.4,.2,50.1],[424,130.4,.2,50.1],[412.5,132,.2,50.1],[415.5,132,.2,50.1],
    [418.5,132,.2,50.1],[421.5,132,.2,50.1],[430.5,130.5,.2,50.1]]},
  // Fiske's north wall: one low sample (56.2 m, 8.7 m from the west corner) bridges the 2.9 m step from the low west
  // wing to the mansard range, and the run levelling then carried the wing's 54.3 m eave 5 m too far east. The raw
  // samples, the 2022 Google Earth 3D roof and its top view all end the wing about 4.7 m from the corner.
  78:{set:[[481,-256.2,.2,57.2],[483.9,-256.8,.2,57.2]]},
  73:{skip:true},     // Whitin's domes and Global Flora's glass shell are curved, not eaved.
  76:{skip:true}
};
const median=list=>{const s=[...list].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};

// Consecutive samples within one band form a level; a stray sample inside it does not break it.
function levels(h){
  const found=[];
  for(let i=0;i<h.length;){
    let lo=h[i],hi=h[i],last=i,stray=0,gap=0;const members=[h[i]];
    for(let k=i+1;k<h.length;k++){
      if(Math.max(hi,h[k])-Math.min(lo,h[k])<=band){lo=Math.min(lo,h[k]);hi=Math.max(hi,h[k]);members.push(h[k]);stray+=gap;gap=0;last=k;}
      else if(++gap>1)break;
    }
    if(members.length>=3&&members.length>=2*stray){found.push({from:i,to:last,y:median(members)});i=last+1;}
    else i++;
  }
  return found;
}
function gable(h,d,ends){
  const n=h.length,length=d[n-1];
  if(!ends||n<4||length<4.5||length>20)return -1;
  const peak=h.indexOf(Math.max(...h));
  if(peak<1||peak>n-2||d[peak]<length*.3||d[peak]>length*.7)return -1;
  if(h[peak]-Math.max(h[0],h[n-1])<1.2||Math.abs(h[0]-h[n-1])>step)return -1;
  for(let i=1;i<n;i++)if(i<=peak?h[i]<h[i-1]-.6:h[i]>h[i-1]+.6)return -1;
  return peak;
}
function cleanRing(ring,point,put,outer,outliers){
  const n=ring.length,p=ring.map(point),raw=p.map(q=>q[1]),next=raw.slice();
  if(n<4)return;
  const cross=i=>{const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];return (b[0]-a[0])*(c[2]-b[2])-(b[2]-a[2])*(c[0]-b[0]);};
  const turn=i=>{const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];let t=Math.abs(Math.atan2(c[2]-b[2],c[0]-b[0])-Math.atan2(b[2]-a[2],b[0]-a[0]));return t>Math.PI?2*Math.PI-t:t;};
  const stray=i=>{
    const a=next[(i+n-1)%n],b=next[(i+1)%n],y=next[i];
    if(y-Math.max(a,b)>step||Math.min(a,b)-y>step)next[i]=(a+b)/2;
  };
  const corners=[];for(let i=0;i<n;i++)if(turn(i)>.4)corners.push(i);
  if(outliers||corners.length<2){for(let i=0;i<n;i++)stray(i);}
  else{
    const winding=Math.sign(p.reduce((s,a,i)=>{const b=p[(i+1)%n];return s+a[0]*b[2]-b[0]*a[2];},0));
    const want=new Map(),rough=[];
    const offer=(i,y)=>{const list=want.get(i)??[];list.push(y);want.set(i,list);};
    for(let c=0;c<corners.length;c++){
      const run=[];for(let i=corners[c];;i=(i+1)%n){run.push(i);if(run.length>1&&i===corners[(c+1)%corners.length])break;}
      const h=run.map(i=>raw[i]),d=[0];
      for(let k=1;k<run.length;k++)d.push(d[k-1]+Math.hypot(p[run[k]][0]-p[run[k-1]][0],p[run[k]][2]-p[run[k-1]][2]));
      const last=run.length-1,end=run[last];
      const peak=gable(h,d,outer&&cross(run[0])*winding>0&&cross(end)*winding>0);
      if(peak>0){
        // An end wall keeps its measured apex; its slopes run straight from the neighbouring eaves.
        rough.push(()=>{for(let k=1;k<last;k++){
          const foot=k<peak?run[0]:end,t=k<peak?d[k]/d[peak]:(d[last]-d[k])/(d[last]-d[peak]);
          if(k!==peak)next[run[k]]=next[foot]+(h[peak]-next[foot])*t;
        }});
        continue;
      }
      const found=levels(h);
      if(!found.length){rough.push(()=>{for(let k=1;k<last;k++)stray(run[k]);});continue;}
      for(let k=0;k<=last;k++){
        let best=found[0],gap=Infinity;
        for(const f of found){const g=k<f.from?f.from-k:k>f.to?k-f.to:0;if(g<gap||g===gap&&f.y<best.y){gap=g;best=f;}}
        if(k===0||k===last)offer(run[k],best.y);else next[run[k]]=best.y;
      }
    }
    // A corner joins two runs: it takes whichever run's level its own sample is nearer.
    for(const [i,list] of want)next[i]=list.reduce((a,b)=>Math.abs(b-raw[i])<Math.abs(a-raw[i])?b:a);
    for(const finish of rough)finish();
  }
  ring.forEach((id,i)=>{if(next[i]!==raw[i])put(id,next[i]);});
}

// Flat roofs at different levels meet at a wall, which the survey draws as a
// slanted roof face. Every upper point of such a face gains a foot on the
// lower roof beneath it, the face lies flat on the feet, and its upper edge
// becomes a two-point wall ring, which the exteriors draw as wall.
function terrace(survey,drop){
  const v=survey.v,t=survey.t,y=i=>v[3*i+1]/10,feet=new Map(),walls=new Map(),walled=new Set();
  const far=(a,b)=>Math.hypot(v[3*a]-v[3*b],v[3*a+2]-v[3*b+2]);
  const foot=(id,h)=>{
    const key=id+'/'+Math.round(h*10);
    if(!feet.has(key)){feet.set(key,v.length/3);v.push(v[3*id],Math.round(h*10),v[3*id+2]);}
    return feet.get(key);
  };
  for(const ring of survey.edges)ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length];walled.add(Math.min(a,b)+'/'+Math.max(a,b));});
  for(let i=0,end=t.length;i<end;i+=3){
    const ids=[t[i],t[i+1],t[i+2]],floor=Math.min(...ids.map(y)),up=ids.filter(id=>y(id)-floor>drop);
    if(!up.length)continue;
    const down=ids.filter(id=>!up.includes(id));
    if(up.length===2){
      // Where two upper levels meet, the wall stands only as high as the lower of them.
      const [a,b]=y(up[0])<=y(up[1])?up:[up[1],up[0]],top=y(b)-y(a)>drop?foot(b,y(a)):b,key=Math.min(a,top)+'/'+Math.max(a,top);
      if(!walled.has(key)&&far(a,b)>.05)walls.set(key,[a,top]);
    }
    for(let k=0;k<3;k++)if(up.includes(ids[k]))t[i+k]=foot(ids[k],y(down.reduce((p,q)=>far(q,ids[k])<far(p,ids[k])?q:p)));
  }
  survey.edges.push(...walls.values());
}

export function cleanSurvey(building,index,ground){
  const survey=building?.roofSurvey,rule=rules[index]??{};
  if(!survey||survey.cleaned||rule.skip)return survey;
  if(index===64||index===66||index===58){
    const fit=index===64?schneiderRoofSurvey:index===58?acornsRoofSurvey:stoneDavisRoofSurvey;
    Object.assign(survey,fit(survey,building.poly));
    survey.cleaned=true;
    return survey;
  }
  const v=survey.v,count=v.length/3;
  const point=i=>[v[3*i]/10,v[3*i+1]/10,v[3*i+2]/10],put=(i,y)=>{v[3*i+1]=Math.round(y*10);};
  survey.edges.forEach((ring,i)=>cleanRing(ring,point,put,i===0,rule.outliers));
  // A small patch of roof below every wall top, or within a storey of the
  // ground, is a hole in the returns rather than a court: courts have rings.
  const eave=new Set(survey.edges.flat()),near=Array.from({length:count},()=>[]);
  for(let i=0;i<survey.t.length;i+=3)for(let k=0;k<3;k++)near[survey.t[i+k]].push(survey.t[i+(k+1)%3],survey.t[i+(k+2)%3]);
  const floor=Math.min(...[...eave].map(i=>v[3*i+1]/10))-.5;
  const low=i=>{const [x,y,z]=point(i);return !eave.has(i)&&(y<floor||ground&&y-ground(x,z)<4);};
  const seen=new Set();
  for(let i=0;i<count;i++){
    if(seen.has(i)||!low(i))continue;
    const patch=[i],rim=[];seen.add(i);
    for(let k=0;k<patch.length;k++)for(const j of near[patch[k]]){
      if(!low(j))rim.push(v[3*j+1]/10);
      else if(!seen.has(j)){seen.add(j);patch.push(j);}
    }
    if(patch.length>12||!rim.length)continue;
    const y=median(rim);
    if(y-Math.max(...patch.map(j=>v[3*j+1]/10))>pit)for(const j of patch)put(j,y);
  }
  // A point standing clear of every neighbour is a branch above the roof, not a ridge: a ridge has neighbours along it.
  if(!rule.outliers)for(let pass=0;pass<4;pass++){
    let cut=0;
    for(let i=0;i<count;i++){
      if(eave.has(i)||!near[i].length)continue;
      const top=Math.max(...near[i].map(j=>v[3*j+1]/10));
      if(v[3*i+1]/10-top>needle){put(i,top);cut++;}
    }
    if(!cut)break;
  }
  if(rule.eaves)for(const id of survey.edges[0]){
    const [x,y,z]=point(id),p=building.poly;let top=y;
    p.forEach((a,i)=>{
      const b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
      if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.15)top=Math.max(top,rule.eaves[i]);
    });
    if(top>y)put(id,top);
  }
  for(const [x,z,radius,y] of rule.set??[])for(let i=0;i<count;i++)if(Math.hypot(v[3*i]/10-x,v[3*i+2]/10-z)<radius)put(i,y);
  if(rule.steps)terrace(survey,rule.steps);
  survey.cleaned=true;
  return survey;
}

export function cleanSurveys(buildings,ground){
  buildings.forEach((b,i)=>cleanSurvey(b,i,ground));
}
