// Homestead and Instead (footprint 68): a local roof in place of the laser mesh, which the
// house's own exterior draws. The shared survey is untouched.
//
// The 2021 mesh is coarse here (rim points 2.8 m apart) and torn by trees: it reads the
// courtyard and south walls up to 45-46 m with a near-flat cap over them, and no gable at the
// north-east. The College photograph (18 October 2017) shows the south block's west gable as a
// plain steep gable whose eaves return just over the upper windows, and Google Earth's 3D view
// (June 2022) shows a cross gable at the north side's east end and dormers standing in slopes
// that start low. So the roof is set block by block, in a frame along the north wall
// (u west from its east corner, v south from it):
// - north block: the surveyed eave on the north wall (41.8 m) and the surveyed ridge, 46.7 m
//   about 7 m back; the courtyard side falls to a 43.2 m eave over the upper windows.
// - east cross wing: a gable on the north wall, 6.6 m wide, its ridge (45.3 m) running south
//   until it dies into the north slope.
// - link: a north-south ridge at its surveyed 45.5 m over 43.2 m eaves, running into the two
//   blocks' slopes; on its west face the gable over the oriel bay (photograph), its ridge
//   running east into the link roof.
// - south block: the surveyed ridge, 46.2 m, over 43.2 m eaves, gabled at both ends.
// Heights in metres. The plan is squared to this frame (within 0.1 m); the rim's corners stand on
// the footprint's own corners, so walls meet the outline the walker collides with.
export const homesteadRoof={
  northEave:41.8,eave:43.2,
  north:{ridge:46.7,ridgeAt:7.0},
  wing:{from:0,to:6.6,ridge:45.3,back:7.0},
  link:{from:11.75,to:19.0,ridge:45.5,back:7.0,forward:20.85},
  oriel:{center:12.8,half:1.8,ridge:45.3,to:15.35},
  south:{from:6.9,to:20.6,v0:16.6,v1:25.05,ridge:46.2}
};
const plan=[[0,0],[19.8,0],[19.8,1.3],[23.3,1.3],[23.3,10.25],[19.0,10.25],[19.0,17.15],[20.6,17.15],
  [20.6,25.05],[6.9,25.05],[6.9,16.6],[11.75,16.6],[11.75,10.1],[0,10.1]];

export function homesteadFrame(poly){
  const [a,b]=poly,len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  return {
    world:(u,v)=>[a[0]+ux*u+uz*v,a[1]+uz*u-ux*v],
    local:(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*uz-(z-a[1])*ux]
  };
}

// Height of the designed roof at plan point (u, v): the highest block roof over it.
export function homesteadRoofHeight(u,v){
  const {northEave,eave,north,wing,link,oriel,south}=homesteadRoof,e=1e-6;
  const inside=(u0,u1,v0,v1)=>u>=u0-e&&u<=u1+e&&v>=v0-e&&v<=v1+e;
  const gable=(base,top,half,offset)=>base+(top-base)*(half-Math.abs(offset))/half;
  let h=-Infinity;
  if(inside(0,23.3,0,10.25))h=v<=north.ridgeAt?northEave+(north.ridge-northEave)*v/north.ridgeAt
    :north.ridge-(north.ridge-eave)*(v-north.ridgeAt)/(10.1-north.ridgeAt);
  const wingHalf=(wing.to-wing.from)/2;
  if(inside(wing.from,wing.to,0,wing.back))h=Math.max(h,gable(northEave,wing.ridge,wingHalf,u-wing.from-wingHalf));
  const linkHalf=(link.to-link.from)/2;
  if(inside(link.from,link.to,link.back,link.forward))h=Math.max(h,gable(eave,link.ridge,linkHalf,u-link.from-linkHalf));
  if(inside(oriel.to,link.to,oriel.center-oriel.half,oriel.center+oriel.half))h=Math.max(h,gable(eave,oriel.ridge,oriel.half,v-oriel.center));
  const southHalf=(south.v1-south.v0)/2;
  if(inside(south.from,south.to,south.v0,south.v1))h=Math.max(h,gable(eave,south.ridge,southHalf,v-south.v0-southHalf));
  return h;
}

function lines(fixed,from,to,step){
  const out=[...new Set(fixed.map(n=>+n.toFixed(3)))].filter(n=>n>=from&&n<=to).sort((p,q)=>p-q),all=[];
  for(let i=0;i<out.length;i++){
    all.push(out[i]);
    if(i+1<out.length){const n=Math.ceil((out[i+1]-out[i])/step);for(let k=1;k<n;k++)all.push(out[i]+(out[i+1]-out[i])*k/n);}
  }
  return all;
}
function insidePlan(u,v){
  let inside=false;
  for(let i=0,j=plan.length-1;i<plan.length;j=i++){
    const [ui,vi]=plan[i],[uj,vj]=plan[j];
    if((vi>v)!==(vj>v)&&u<(uj-ui)*(v-vi)/(vj-vi)+ui)inside=!inside;
  }
  return inside;
}

// A survey-shaped roof ({v,t,edges}, decimetres, x/elevation/z) on a grid laid along the
// frame, with every eave, ridge and plan line on a grid line and no cell over 0.9 m.
export function homesteadRoofSurvey(survey,poly){
  const {world}=homesteadFrame(poly),{wing,link,oriel,south,north}=homesteadRoof;
  const us=lines([...plan.map(p=>p[0]),wing.to/2,wing.to,(link.from+link.to)/2,oriel.to],0,23.3,.9);
  const vs=lines([...plan.map(p=>p[1]),north.ridgeAt,wing.back,oriel.center,oriel.center-oriel.half,oriel.center+oriel.half,(south.v0+south.v1)/2,link.forward],0,25.05,.9);
  const v=[],t=[],ids=new Map();
  const id=(i,j)=>{
    const key=i+'/'+j;
    if(!ids.has(key)){
      const k=plan.findIndex(([pu,pv])=>pu===us[i]&&pv===vs[j]),[x,z]=k<0?world(us[i],vs[j]):poly[k];
      ids.set(key,v.length/3);
      v.push(Math.round(x*10),Math.round(homesteadRoofHeight(us[i],vs[j])*10),Math.round(z*10));
    }
    return ids.get(key);
  };
  for(let i=0;i+1<us.length;i++)for(let j=0;j+1<vs.length;j++){
    const um=(us[i]+us[i+1])/2,vm=(vs[j]+vs[j+1])/2;
    if(!insidePlan(um,vm))continue;
    const h=(a,b)=>homesteadRoofHeight(us[a],vs[b]),centre=homesteadRoofHeight(um,vm);
    // Split each cell along the diagonal that best carries its centre (ridges and valleys).
    const main=Math.abs((h(i,j)+h(i+1,j+1))/2-centre),cross=Math.abs((h(i+1,j)+h(i,j+1))/2-centre);
    const [a,b,c,d]=[id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1)];
    if(main<=cross)t.push(a,b,c,a,c,d);else t.push(a,b,d,b,c,d);
  }
  // The rim walks the plan, taking every grid point along each side.
  const ring=[],index=(list,n)=>list.findIndex(x=>Math.abs(x-n)<1e-6);
  for(let k=0;k<plan.length;k++){
    const [u0,v0]=plan[k],[u1,v1]=plan[(k+1)%plan.length];
    if(u0===u1){
      const i=index(us,u0),a=index(vs,v0),b=index(vs,v1),s=Math.sign(b-a);
      for(let j=a;j!==b;j+=s)ring.push(id(i,j));
    }else{
      const j=index(vs,v0),a=index(us,u0),b=index(us,u1),s=Math.sign(b-a);
      for(let i=a;i!==b;i+=s)ring.push(id(i,j));
    }
  }
  return {...survey,v,t,edges:[ring],cleaned:true};
}
