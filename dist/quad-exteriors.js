// Hazard Quadrangle. Turret centres and deck levels come from local class-6
// USGS returns. The four college housing photographs identify the court faces.
import {addBeebeQuadDoor,beebeThreshold} from './beebe-quad-door.js';
import {addBeebeCourtBay,beebeBayFootprint} from './beebe-court-bay.js';
import {addSurveyRoof,surveyEaves} from './survey-roof.js';
import {contains} from './landscape-kit.js';
import {beebeRoadRoof,beebeSash,beebeTurret,beebeWing} from './beebe-pavilion.js';

const sand='#d3c4a6',sill='#e0d4b9',slate='#818a8b',copper='#85a79b',shadow='#686b5d';
const pavilions={
  'Beebe Hall':{centers:[[-226.13,-206.93],[-214.22,-207.31],[-213.72,-196.72],[-225.79,-196.05]],deck:66.16,cap:69.23,front:1,north:false,gables:[-238.3,-230.3,-223.2,-216.0],door:-211.7,edge:1,zone:[-226.5,-210.77,-209.58,-193.98]},
  'Shafer Hall':{centers:[[-145.87,-210.18],[-133.88,-210.79],[-133.41,-199.98],[-145.45,-199.71]],deck:66.16,cap:69.32,front:-1,north:false,gables:[-240.8,-233.4,-226.1,-219.1],door:-214.4,edge:1,zone:[-152,-131.6,-211.5,-197.37]},
  'Cazenove Hall':{centers:[[-224.20,-302.77],[-212.17,-303.39],[-211.74,-292.68],[-223.8,-292.13]],deck:66.44,cap:69.66,front:1,north:true,gables:[-275,-267.9,-260.5],edge:1},
  'Pomeroy Hall':{centers:[[-156.04,-305.79],[-144.05,-306.21],[-143.52,-295.70],[-155.55,-295.16]],deck:66.36,cap:69.64,front:-1,north:true,gables:[-279.1,-272.1,-264.6],edge:7,zone:[-160,-143.3,-308.52,-294]}
};
// The mapped outlines stand up to 3.8 m off the surveyed pavilions and the
// court faces fitted to them. Walls, roof edge and collision share this plan:
// the court edge of each wing lies on its facade plane, and the outline gives
// way to the pavilion inside its zone (west, east, north, south limits).
const outer=x=>-279.6+(x+185.7)*-.019;
function plan(building){
  const {centers,front,north,edge,zone}=pavilions[building.name],ring=building.poly;
  const courtX=front>0?centers[1][0]:centers[0][0],facadeX=courtX+front*1.74;
  const [px,pz]=centers.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0]);
  const [w,e,n,s]=zone||[px-9.2,px+9.2,pz-7.8,pz+7.8];
  const a=ring[edge],b=ring[edge+1],z0=Math.min(a[1],b[1]),z1=north?Math.max(a[1],b[1]):centers[front>0?1:0][1];
  const onCourt=(x,z)=>z>z0-.05&&z<z1+.05&&Math.abs(x-a[0]-(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))<.3;
  return {courtX,facadeX,px,pz,z0,z1,onCourt,inZone:(x,z)=>x>w&&x<e&&z>n&&z<s};
}
function arcade(front){
  const start=front>0?-212.38:-185.70,end=front>0?-185.70:-157.37;
  return {start,end,n:4,span:(end-start)/4};
}
// Mapped corners p, turret centres c (north-west, north-east, south-east,
// south-west), facade plane f, and a point on a mapped edge at a given x.
const outlines={
  'Beebe Hall':(p,c,f,on)=>beebeBayFootprint([p[0],[f,p[1][1]],[f,c[1][1]],c[1],c[2],c[3],on(2,c[3][0]-2.12),p[3],p[4],p[5]]),
  'Shafer Hall':(p,c,f,on)=>[p[0],on(0,c[2][0]),c[3],c[0],[f,c[0][1]],[f,p[2][1]],p[3],p[4],p[5]],
  'Cazenove Hall':(p,c,f,on)=>[p[0],[f,p[1][1]],[f,p[2][1]],...p.slice(3,9),c[1],c[2],on(10,c[2][0]),p[11]],
  'Pomeroy Hall':(p,c,f,on)=>[c[0],c[1],on(0,c[1][0]+2.12),...p.slice(1,7),[f,p[7][1]],[f,p[8][1]],p[9],p[10],on(10,c[3][0])]
};
// Collision follows the drawn walls. Each arcade bay stays open to the lawn as
// far as its recessed rear wall, less the walker's own 0.35 m clearance.
export function quadOutline(building){
  const draw=outlines[building.name];
  if(!draw)return building;
  const {centers,front,north}=pavilions[building.name],p=building.poly,{facadeX}=plan(building);
  const on=(i,x)=>{const a=p[i],b=p[(i+1)%p.length];return [x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];};
  const {start,n,span}=arcade(front),r=span*.395-.35,at=(t,d)=>[t+.019*d,outer(t)+d];
  const bays=Array.from({length:n},(_,i)=>{const t=start+(i+.5)*span;return [at(t-r,.45),at(t+r,.45),at(t+r,-3.43),at(t-r,-3.43)];});
  return {...building,poly:draw(p,centers,facadeX,on),...(north?{holes:bays}:{})};
}
// The paved arcade floor stands a step above the lawn.
export function quadFloor(x,z){
  if(z>-278||z<-284||x<-212.4||x>-157.3)return null;
  const front=x<-185.7?1:-1,{start,span}=arcade(front),d=z-outer(x),t=((x-start)/span%1-.5)*span;
  return d<.12&&d>-3.85&&Math.abs(t)<span*.395?49.315:null;
}
// Turret shafts and chimney flues stand outside that outline.
export const quadBlocks=Object.entries(pavilions).flatMap(([hall,{centers,north}])=>{
  const stacks=north?[centers[0],centers[1]]:[centers[2],centers[3]];
  const x=(stacks[0][0]+stacks[1][0])/2,z=(stacks[0][1]+stacks[1][1])/2+(north?-1.10:1.03);
  const blocks=centers.map(([u,w])=>Array.from({length:8},(_,i)=>[u+Math.cos((i+.5)*Math.PI/4)*2.12,w+Math.sin((i+.5)*Math.PI/4)*2.12]));
  blocks.push([[x-.88,z-.46],[x+.88,z-.46],[x+.88,z+.46],[x-.88,z+.46]]);
  return blocks.map(poly=>({name:'',hall,poly}));
});

export function addHazardQuad(building,hAt,{bricks,trim,roofs,plainWindows,doors}){
  const model=pavilions[building.name],survey=building.roofSurvey;
  if(!model||!survey)return false;
  const {centers,deck,cap,front,north}=model;
  const beebe=building.name==='Beebe Hall',brick=beebe?'#995e52':'#996e5c';
  const masonry={bricks,trim,plainWindows};
  const {courtX,facadeX,px,pz,z0,z1,onCourt,inZone}=plan(building);
  const base=Math.min(...building.poly.map(p=>hAt(...p)))-.38;
  const grade=north?49.42:48.72;
  const heightAt=surveyEaves(survey);
  // Replace only the returns occupied by explicit cupolas, retaining the
  // underlying pitched surfaces and the independently surveyed wing elevations.
  const v=survey.v.slice();
  for(let i=0;i<v.length;i+=3){
    const x=v[i]/10,z=v[i+2]/10;
    if(Math.abs(x-px)<8.8&&Math.abs(z-pz)<7.9&&v[i+1]>deck*10)v[i+1]=deck*10;
    if(north&&Math.abs(x+183.65)<5.1&&Math.abs(z+288.85)<5.5&&v[i+1]>665)v[i+1]=665;
  }
  // The roof edge runs to the facade for the whole length of the wing.
  const court=new Set();
  for(let i=0;i<v.length;i+=3)if(onCourt(v[i]/10,v[i+2]/10)){court.add(i/3);v[i]=(facadeX-.20*front)*10;}
  const atFront=(x,z)=>Math.abs(x-courtX)<4.65&&z>Math.min(z0-.1,Math.min(...model.gables)-3.9)&&z<Math.max(z1+.1,Math.max(...model.gables)+8.4);
  for(let i=0;i<v.length;i+=3){
    const x=v[i]/10,z=v[i+2]/10;
    if(atFront(x,z)){
      if((x-facadeX)*front>-.20)v[i]=(facadeX-.20*front)*10;
      v[i+1]=Math.min(v[i+1],(59.25+Math.max(0,(facadeX-x)*front)*.78)*10);
    }
  }
  if(north)roofAroundGallery();
  else addSurveyRoof(roofs,beebe?beebeRoadRoof({...survey,v}):{...survey,v},slate);
  // At the change in height between the arcade roof and the residential wing,
  // the original survey triangles join two eaves up to six metres apart in
  // elevation. Split that region off and reconstruct its measured cross-section.
  function roofAroundGallery(){
    const outside=[],planes=[p=>p[0]+212.4,p=>-157.35-p[0],
      p=>p[2]-outer(p[0])+14.3,p=>outer(p[0])+.36-p[2]];
    const emit=poly=>{for(let j=2;j<poly.length;j++){
      const a=poly[0],b=poly[j-1],c=poly[j];
      roofs.tri(a,b,c,slate,[a,b,c].map(p=>[p[0]/3,p[2]/3]));
    }};
    for(let i=0;i<survey.t.length;i+=3){
      const ids=survey.t.slice(i,i+3);let polygon=ids.map(point);
      if(planes.some(f=>polygon.every(p=>f(p)<0))){outside.push(...ids);continue;}
      for(const f of planes){
        if(!polygon.length)break;
        const inside=[],other=[];
        for(let j=0;j<polygon.length;j++){
          const a=polygon[j],b=polygon[(j+1)%polygon.length],da=f(a),db=f(b);
          (da>=0?inside:other).push(a);
          if((da<0)!==(db<0)){
            const k=da/(da-db),cross=a.map((n,q)=>n+k*(b[q]-n));
            inside.push(cross);other.push(cross);
          }
        }
        emit(other);polygon=inside;
      }
    }
    addSurveyRoof(roofs,{...survey,v,t:outside},slate);
  }
  function face(x,z,ux,uz,nx,nz){
    const at=(t,y,d=0)=>[x+t*ux+d*nx,y,z+t*uz+d*nz];
    function rect(batch,l,r,lo,hi,color,depth=0){
      const uv=batch===bricks?[[l/3.3,lo/3.3],[r/3.3,lo/3.3],[r/3.3,hi/3.3],[l/3.3,hi/3.3]]:undefined;
      batch.quad(at(l,lo,depth),at(r,lo,depth),at(r,hi,depth),at(l,hi,depth),color,uv);
    }
    function sash(t,y,w=1.04,h=1.56,depth=.09){
      rect(trim,t-w/2-.075,t+w/2+.075,y-.08,y+h+.08,sill,depth);
      rect(plainWindows,t-w/2,t+w/2,y,y+h,'#edf1e4',depth+.015);
      if(w>=.86)rect(trim,t-w/2-.10,t+w/2+.10,y-.13,y-.03,sand,depth+.03);
    }
    return {at,rect,sash};
  }
  function along(a,b,flip=1){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    return [face(...a,dx/l,dz/l,flip*dz/l,-flip*dx/l),l];
  }
  // Properly recessed openings have a shadowed vertical back plane, an arched
  // soffit with physical depth, and narrow stone voussoirs along the brick face.
  function arch(f,t,lo,w,h,d,door=false){
    const r=w*.5,rise=h*.33,spring=lo+h-rise,depth=.12,segments=12;
    f.rect(trim,t-r,t+r,lo,spring,door?'#31423f':'#4c4942',depth-d);
    if(door)f.rect(doors,t-r*.88,t+r*.88,lo,spring,'#99a99b',depth-d+.015);
    for(const side of [-1,1]){
      const edge=t+side*r;
      trim.quad(f.at(edge,lo,depth),f.at(edge,lo,depth-d),f.at(edge,spring,depth-d),f.at(edge,spring,depth),'#8d7a69');
      f.rect(trim,edge+(side<0?-.18:0),edge+(side<0?0:.18),lo,spring,sand,depth+.015);
    }
    for(let k=0;k<segments;k++){
      const a=Math.PI*k/segments,b=Math.PI*(k+1)/segments;
      const at=(angle,rad,y,offset)=>f.at(t+Math.cos(angle)*rad,spring+Math.sin(angle)*y,offset);
      const a1=at(a,r,rise,depth),b1=at(b,r,rise,depth),a2=at(a,r,rise,depth-d),b2=at(b,r,rise,depth-d);
      trim.quad(a1,b1,b2,a2,'#817261');
      trim.tri(a2,b2,f.at(t,spring,depth-d),door?'#3e4740':'#4c4942');
      trim.quad(a1,b1,at(b,r+.19,rise+.20,depth+.015),at(a,r+.19,rise+.20,depth+.015),k%3===0?sill:sand);
    }
  }
  // Keep an opening in the measured low south wall of the Cazenove/Pomeroy link.
  function galleryEdge(x,z){return north&&x>-212.5&&x<-157.15&&z>-281.5&&z<-278;}
  const loops=survey.edges;
  function point(i){return [v[3*i]/10,v[3*i+1]/10,v[3*i+2]/10];}
  // End walls meet the facade plane itself. The court edge is the facade.
  function wall(i){const p=point(i);if(court.has(i))p[0]=facadeX;return p;}
  for(const loop of loops)for(let i=0;i<loop.length;i++){
    const m=loop[i],n=loop[(i+1)%loop.length],a=wall(m),b=wall(n);
    const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
    if(galleryEdge(x,z)||court.has(m)&&court.has(n)||inZone(x,z)||north&&Math.abs(x+185.8)<.24&&z>-294&&z<-279)continue;
    // Beebe's road wing runs on under its own eave as far as the south turret.
    if(beebe&&z>-195&&x<-226)a[1]=b[1]=Math.min(a[1],b[1]);
    const l=Math.hypot(a[0]-b[0],a[2]-b[2]);
    bricks.quad([a[0],base,a[2]],[b[0],base,b[2]],b,a,brick,[[0,0],[l/3.3,0],[l/3.3,(b[1]-base)/3.3],[0,(a[1]-base)/3.3]]);
  }
  // Each wing has its own elevation. Unobserved rear windows use the same
  // sash family, with an approximate horizontal rhythm confined below the eave.
  const ring=building.poly,sign=Math.sign(ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0));
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],[f,l]=along(a,b,sign),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
    if(l<2||galleryEdge(x,z)||north&&Math.abs(x+185.8)<.24&&z>-294&&z<-279)continue;
    if(beebe&&((z> -195&&x< -228)||(x< -243&&z> -208))){
      // The lower road wing meets the pavilion just west of its south turret.
      const [g,length]=z> -195?along([-228.65,-194.55],b,sign):[f,l];
      const head=t=>{const [u,,v]=g.at(t,0);return heightAt(u,v,55.6);};
      beebeWing(g,length,base,head,masonry);continue;
    }
    const n=Math.max(1,Math.floor(l/4.4));
    for(let j=0;j<n;j++){
      const t=(j+.5)*l/n,[u,,w]=f.at(t,0);
      if(Math.abs(u-px)<8.4&&Math.abs(w-pz)<6.9||inZone(u,w)||onCourt(u,w))continue;
      if(Math.abs(u-courtX)<4.4&&w<Math.max(...model.gables)+5&&w>Math.min(...model.gables)-5)continue;
      const head=heightAt(u,w,60);
      for(let y=grade+.68;y+1.72<head-.25;y+=3.42)f.sash(t,y,1.10,1.65);
    }
  }
  function dome(x,z,r,levels,colors,sides=12){
    const pt=(i,[y,scale])=>[x+Math.cos(i*Math.PI*2/sides+Math.PI/8)*scale*r,y,z+Math.sin(i*Math.PI*2/sides+Math.PI/8)*scale*r];
    for(let j=1;j<levels.length;j++)for(let i=0;i<sides;i++){
      const a=pt(i,levels[j-1]),b=pt(i+1,levels[j-1]),c=pt(i+1,levels[j]),d=pt(i,levels[j]);
      const color=Array.isArray(colors[j-1])?colors[j-1][i%colors[j-1].length]:colors[j-1];
      if(levels[j][1]===0)trim.tri(a,b,c,color);else trim.quad(a,b,c,d,color);
    }
  }
  function turret(x,z){
    if(beebe){beebeTurret(x,z,px,pz,base,cap,along,dome,masonry);return;}
    const r=2.12,sideCount=8,ring=Array.from({length:sideCount},(_,i)=>[x+Math.cos((i+.5)*Math.PI/4)*r,z+Math.sin((i+.5)*Math.PI/4)*r]);
    for(let i=0;i<sideCount;i++){
      const [f,l]=along(ring[i],ring[(i+1)%sideCount]),mid=l/2;
      const [cx,,cz]=f.at(mid,0);
      f.rect(bricks,0,l,base,cap-1.68,brick);
      if(Math.hypot(cx-px,cz-pz)<Math.hypot(x-px,z-pz)-.35)continue;
      if(i%2===1||Math.hypot(cx-px,cz-pz)>Math.hypot(x-px,z-pz)+1.65){
        for(let y=grade+.58;y<deck-1;y+=3.42)f.sash(mid,y,.68,1.58,.055);
      }
      for(let y=grade;y<cap-2.3;y+=1.38)f.rect(trim,0,.21,y,y+.48,sand,.055);
      f.rect(trim,0,l,cap-2.74,cap-2.59,sand,.04);
      trim.quad(f.at(mid-.25,cap-2.17,.065),f.at(mid,cap-1.88,.065),f.at(mid+.25,cap-2.17,.065),f.at(mid,cap-2.47,.065),sand);
    }
    dome(x,z,r,[[cap-1.72,1.02],[cap-1.5,1.03],[cap-.82,.88],[cap-.27,.53],[cap,.12],[cap+.5,.035],[cap+.77,0]],
      [sand,['#8eac9d','#80a297'],[copper,'#9bb7a6'],copper,shadow,shadow],8);
  }
  // The turrets rise against rectangular, crenellated brick pavilions. The
  // northern pair have tall grouped drawing-room lights beside the quad.
  for(let j=0;j<4;j++){
    const westWall=beebe&&j===3;
    // Only Beebe's road wing meets a wall west of the turret-centre line.
    // The roof break is at x = −227.1 m between the two octagonal shafts.
    const edge=westWall?centers.map(([x,z])=>[x-1.08,z]):centers;
    const [f,l]=along(edge[j],edge[(j+1)%4]);
    f.rect(bricks,0,l,base,deck+.74,brick);
    f.rect(trim,0,l,deck-.18,deck-.02,sand,.05);
    for(let t=.4;t<l;t+=1.72)f.rect(bricks,t,Math.min(t+.97,l),deck+.72,deck+1.22,brick,.02);
    if(north&&j===(front>0?1:3)){
      f.rect(trim,l*.19,l*.81,grade+.45,grade+8.6,sand,.075);
      for(let y=grade+.73;y<grade+7.8;y+=2.68)for(const k of [.28,.43,.57,.72])f.sash(l*k,y,1.15,2.34,.10);
      for(const t of [.30,.70])for(let y=grade+10.94;y<deck-1.2;y+=3.42)f.sash(t*l,y,1.09,1.6);
    }else{
      for(let y=grade+.65;y+1.7<deck-.43;y+=3.42)for(const k of [.34,.66]){
        if(beebe)beebeSash(f,k*l,y,.91,1.76,masonry);else f.sash(k*l,y,1.05,1.65);
      }
    }
  }
  // Fill the narrow strips of flat deck extending beyond the mapped wall at
  // the outer turret centres. All pitched roof surfaces remain survey geometry.
  function deckPoint(s,t){
    const [a,b,c,d]=centers;
    return [(1-t)*(a[0]+s*(b[0]-a[0]))+t*(d[0]+s*(c[0]-d[0])),deck-.035,
      (1-t)*(a[1]+s*(b[1]-a[1]))+t*(d[1]+s*(c[1]-d[1]))];
  }
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    const [x,,z]=deckPoint((i+.5)/10,(j+.5)/10);
    if(!contains(building.poly,x,z))roofs.quad(deckPoint(i/10,j/10),deckPoint((i+1)/10,j/10),
      deckPoint((i+1)/10,(j+1)/10),deckPoint(i/10,(j+1)/10),slate);
  }
  for(const [x,z] of centers)turret(x,z);
  // Tall paired chimney flues run up the outer (road-facing) end pavilions.
  // The historical elevations and the highest square returns agree on these.
  const stacks=north?[centers[0],centers[1]]:[centers[2],centers[3]];
  const stackX=(stacks[0][0]+stacks[1][0])/2,stackZ=(stacks[0][1]+stacks[1][1])/2+(north?-1.10:1.03);
  const stackTop=north?70.08:69.79;
  for(const off of [-.48,.48]){
    const corners=[[-.40,-.46],[.40,-.46],[.40,.46],[-.40,.46]].map(([x,z])=>[stackX+off+x,stackZ+z]);
    for(let i=0;i<4;i++){
      const [f,l]=along(corners[i],corners[(i+1)%4]);
      f.rect(bricks,0,l,grade+.18,stackTop,brick);
      f.rect(trim,-.04,l+.04,stackTop-.22,stackTop-.06,'#9a8170',.05);
    }
  }

  const main=face(facadeX,0,0,1,front,0),gEnd=Math.max(...model.gables)+3.55,gStart=Math.min(...model.gables)-3.55;
  const first=Math.min(z0,north?gStart:Math.min(gStart,model.door-2)),last=Math.max(z1,north?gEnd:Math.max(gEnd,model.door+2));
  if(north)main.rect(bricks,first,last,base,59.25,brick);
  else{
    const t=model.door;
    main.rect(bricks,first,t-1.11,base,59.25,brick);
    main.rect(bricks,t+1.11,last,base,59.25,brick);
    main.rect(bricks,t-1.11,t+1.11,beebe?beebeThreshold+3.29:hAt(facadeX,t)+3.30,59.25,brick);
  }
  if(beebe){
    for(const [l,r] of [[first,model.door-1.51],[model.door+1.51,last]])main.rect(trim,l,r,grade+3.11,grade+3.23,sand,.10);
  }else main.rect(trim,first,last,grade+3.11,grade+3.23,sand,.10);
  // Flemish-curved upper gables punctuate a slate slope; each repeats two
  // sash windows. Their centre lines coincide with separate LiDAR roof peaks.
  for(const t of model.gables){
    const peak=north?63.68:63.38;
    const profile=[[-2.34,60.30],[-2.22,60.65],[-1.52,60.83],[-1.22,61.63],[-.62,61.98],[-.38,62.62],[0,peak],
      [.38,62.62],[.62,61.98],[1.22,61.63],[1.52,60.83],[2.22,60.65],[2.34,60.30]];
    for(let k=1;k<profile.length;k++){
      const [l,y]=profile[k-1],[r,hi]=profile[k];
      bricks.quad(main.at(t+l,59.20,.06),main.at(t+r,59.20,.06),main.at(t+r,hi,.06),main.at(t+l,y,.06),brick,
        [[l/3,0],[r/3,0],[r/3,(hi-59.2)/3],[l/3,(y-59.2)/3]]);
      trim.quad(main.at(t+l,y,.08),main.at(t+r,hi,.08),main.at(t+r,hi,-.32),main.at(t+l,y,-.32),sand);
    }
    for(let y=grade+.65;y<60.5;y+=3.42)for(const k of [-.91,.91])main.sash(t+k,y,1.13,1.74,.12);
  }
  if(beebe)addBeebeQuadDoor(main,model.door,{bricks,trim,doors});
  else if(!north){
    const t=model.door,lo=hAt(facadeX,t);
    arch(main,t,lo+.08,2.12,3.22,.14,true);
    for(let j=0;j<6;j++)for(const dir of [-1,1])main.rect(trim,t+dir*1.25-.17,t+dir*1.25+.17,lo+.12+j*.42,lo+.34+j*.42,sand,.24);
    main.rect(trim,t-1.54,t+1.54,lo+3.38,lo+3.61,sand,.3);
  }
  if(beebe)addBeebeCourtBay(along,masonry,hAt);
  if(north)addLink();
  return true;

  function addLink(){
    // The 1916–19 link spans two named footprints. The seam is internal.
    const slope=-.019;
    const {start,end,n,span}=arcade(front);
    const f=face(0,outer(0),1,slope,-slope,1),lo=49.30,ceiling=53.48,back=-3.85;
    const roofBand=(l,r,near,z0,far,z1)=>{
      if(r<=l)return;
      roofs.quad(f.at(l,z0,near),f.at(r,z0,near),f.at(r,z1,far),f.at(l,z1,far),slate,
        [[l/3,near/3],[r/3,near/3],[r/3,far/3],[l/3,far/3]]);
    };
    roofBand(start,end,.05,ceiling+.03,back,ceiling+.08);
    const l=front>0?start:-179.3,r=front>0?-188.02:end;
    roofBand(l,r,back,59.40,-6.55,63.1);roofBand(l,r,-6.55,63.1,-10.2,63.1);
    roofBand(l,r,-10.2,63.1,-13.92,59.13);
    f.rect(bricks,start,end,base,59.17,brick,-13.93);
    for(let i=0;i<n;i++){
      const t=start+(i+.5)*span,r=span*.395,pier=span*.105,edge=start+i*span;
      f.rect(bricks,edge-pier,edge+pier,base,ceiling,brick);
      for(let j=0;j<5;j++)f.rect(trim,edge-pier-.03,edge+pier+.03,lo+.1+j*.78,lo+.25+j*.78,sand,.04);
      arch(f,t,lo,2*r,3.76,3.9);
      // Recessed doors and sash are visible from the lawn beneath the arcade.
      if(i%2===1)f.rect(doors,t-.62,t+.62,lo,lo+2.30,'#929981',back+.18);
      else f.sash(t,lo+.62,1.34,1.48,back+.18);
      const y0=lo+3.76-3.76*.33;
      for(let k=0;k<10;k++){
        const a=Math.PI*k/10,b=Math.PI*(k+1)/10;
        const l=t+Math.cos(a)*r,r1=t+Math.cos(b)*r;
        bricks.quad(f.at(l,y0+Math.sin(a)*1.24,0),f.at(r1,y0+Math.sin(b)*1.24,0),
          f.at(r1,ceiling,0),f.at(l,ceiling,0),brick);
      }
      trim.quad(f.at(t-r,lo+.015,0),f.at(t+r,lo+.015,0),f.at(t+r,lo+.015,back),f.at(t-r,lo+.015,back),'#a19781');
      const wl=front>0?edge:Math.max(edge,-179.3),wr=front>0?Math.min(edge+span,-188.02):edge+span;
      if(wr>wl)f.rect(bricks,wl,wr,ceiling-.05,59.42,brick,back);
      if(t>wl+1.2&&t<wr-1.2){
        for(const k of [-.80,.80])f.sash(t+k,55.20,1.11,1.60,back+.075);
        const wide=i%2===0,half=wide?1.95:1.45,high=wide?62.55:61.18;
        f.rect(bricks,t-half,t+half,59.35,high-.90,brick,back+.10);
        bricks.tri(f.at(t-half,high-.90,back+.10),f.at(t+half,high-.90,back+.10),f.at(t,high,back+.10),brick);
        for(const side of [-1,1]){
          roofs.tri(f.at(t+side*half,high-.90,back+.10),f.at(t,high,back+.10),f.at(t,high,-6.57),slate);
          f.sash(t+side*.63,59.56,.91,1.38,back+.16);
        }
      }
    }
    f.rect(trim,start,end,ceiling-.04,ceiling+.14,sand,.06);
    if(front<0)return; // The central square lantern tower is shared by both halls.
    const x=-183.65,z=-288.85,w=8.65,d=8.9,y=66.52;
    const corners=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
    for(let j=0;j<4;j++){
      const [g,l]=along(corners[j],corners[(j+1)%4]);g.rect(bricks,0,l,base,y+.38,brick);
      if(j===2||j===0){
        g.rect(trim,l*.19,l*.81,grade+.22,y-1.09,sand,.09);
        for(const level of [grade+1.5,grade+5.15,grade+8.8,grade+12.45]){
          g.rect(trim,l*.185,l*.815,level-.27,level-.09,'#a99a7e',.14);
          for(const k of [.275,.425,.575,.725])g.sash(l*k,level,1.03,2.22,.17);
        }
        for(const t of [.07,.93])for(let h=grade+3.0;h<y-.45;h+=1.28)
          g.rect(trim,l*t-.10,l*t+.10,h,h+.34,sand,.05);
        const m=l/2,rad=.38,cy=y+.53;
        bricks.tri(g.at(m-1.02,y+.32,.025),g.at(m+1.02,y+.32,.025),g.at(m,y+1.20,.025),brick);
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
          trim.tri(g.at(m,cy,.08),g.at(m+rad*Math.cos(a),cy+rad*Math.sin(a),.08),
            g.at(m+rad*Math.cos(b),cy+rad*Math.sin(b),.08),sand);
        }
      }
      g.rect(trim,0,l,y-.24,y-.08,sand,.06);
      for(const k of [0,.25,.5,.75,.89])g.rect(bricks,l*k,Math.min(l,l*k+.86),y+.36,y+.84,brick,.01);
    }
    dome(x,z,1.42,[[66.52,1],[67.05,1.12],[67.18,1.02],[69.99,.95],[70.18,1.09],[70.41,1.08],[71.36,.85],[72.08,.43],[72.58,.10],[73.03,0]],
      [copper,sand,['#597c70','#718e7e'],copper,'#9bb5a3',copper,'#92b1a2',copper,shadow],8);
    for(let i=0;i<8;i++){
      const theta=(i+.5)*Math.PI/4,nx=Math.cos(theta),nz=Math.sin(theta),g=face(x+nx*1.34,z+nz*1.34,-nz,nx,nx,nz);
      g.rect(trim,-.38,.38,67.36,69.8,'#405348',.015);
      for(let h=67.55;h<69.85;h+=.37)g.rect(trim,-.39,.39,h,h+.075,copper,.04);
    }
  }
}
