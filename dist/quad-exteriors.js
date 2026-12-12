// Hazard Quadrangle. Turret centres and deck levels come from local class-6
// USGS returns. The four college housing photographs identify the court faces.
import {addBeebeQuadDoor,beebeThreshold} from './beebe-quad-door.js';
import {addBeebeRoadDoor} from './beebe-road-exterior.js';
import {addDoorwayLettering} from './doorway-lettering.js';
import {addBeebeCourtBay,addShaferCourtBay} from './quad-court-bays.js';
import {addShaferQuadDoor,shaferThreshold} from './shafer-quad-door.js';
import {quadCornerPorches,cornerPoint} from './quad-corner-porches.js';
import {addSurveyRoof,surveyEaves} from './survey-roof.js';
import {contains,lowestGround,sillClears} from './landscape-kit.js';
import {beebeRoadRoof,beebeSash,beebeTurret,beebeWing} from './beebe-pavilion.js';
import {arcade,arcadeBackingDepth,arcadeCeiling,arcadeColumnRadius,arcadeSupports,arcadeGate,arcadeLevel,arcadePierDepth,arcadePoint,arcadeRear,arcadeWallSpans,cant,flat,outer,pavilions,plan,pomeroyWingEntrance,quadOutline} from './quad-plan.js';

const sand='#d3c4a6',sill='#e0d4b9',slate='#818a8b',copper='#85a79b',shadow='#686b5d';
// Shafer's east wing face over the service court: the green door's sill and the basement lights' sills.
// yard-walls.js holds the loading platform's deck (shaferDock.top) one door step under the door sill.
export const shaferDoorSill=46.6,shaferBasementSill=47.3;
export function addHazardQuad(building,hAt,{bricks,trim,roofs,plainWindows,doors},scene=null){
  const model=pavilions[building.name],survey=building.roofSurvey;
  if(!model||!survey)return false;
  const {centers,deck,cap,front,north}=model;
  const beebe=building.name==='Beebe Hall',shafer=building.name==='Shafer Hall',pomeroy=building.name==='Pomeroy Hall',cazenove=building.name==='Cazenove Hall',brick=beebe?'#995e52':'#996e5c';
  const masonry={bricks,trim,plainWindows};
  const {courtX,facadeX,px,pz,z0,z1,end,jamb,onCourt,inZone}=plan(building);
  const base=lowestGround(building.poly,hAt)-.38;
  const grade=north?49.42:48.72;
  const floorStep=3.22,courtEave=grade+9.05,courtPitch=.98,roofSill=grade+.65+3*floorStep;
  const heightAt=surveyEaves(survey);
  // Replace only the returns occupied by explicit cupolas, retaining the
  // underlying pitched surfaces and the independently surveyed wing elevations.
  const v=survey.v.slice();
  // On its court side the flat roof stops just behind the pavilion wall, not at the mapped edge beyond it.
  const [wallA,wallB]=front>0?[centers[1],centers[2]]:[centers[0],centers[3]];
  for(let i=0;i<v.length;i+=3){
    const x=v[i]/10,z=v[i+2]/10,wallX=wallA[0]+(wallB[0]-wallA[0])*(z-wallA[1])/(wallB[1]-wallA[1])-.05*front;
    if(inZone(x,z)&&(x-wallX)*front>0){v[i]=wallX*10;v[i+1]=deck*10;}
  }
  for(let i=0;i<v.length;i+=3){
    const x=v[i]/10,z=v[i+2]/10;
    if(Math.abs(x-px)<8.8&&Math.abs(z-pz)<7.9&&v[i+1]>deck*10)v[i+1]=deck*10;
    if(north&&Math.abs(x+183.65)<5.1&&Math.abs(z+288.85)<5.5&&v[i+1]>665)v[i+1]=665;
    // Beebe's outer (west) wing face: the 2012 service-court panorama shows a
    // basement and three storeys under an eave level with the third-storey heads,
    // and slate rising behind shaped gables and dormers. The returns along this
    // edge mix pine crowns (to 68 m) with low hits (54 m); the roof here takes
    // the court side's eave and pitch up to the surveyed flat at 63 m.
    if(beebe&&x>-231.6&&x<-224.5&&z<-207.55&&z>-243.8&&!(x>-226.5&&z>-209.6))
      v[i+1]=Math.min(63,courtEave+courtPitch*(x+231))*10;
    // Pomeroy's east wing face, from the 2017 panorama on the service drive: the
    // same eave as the court with slate pitching up behind gables and dormers.
    // The flat returns at 62–63 m along this edge come down; the low hips
    // surveyed over the south end stay.
    if(pomeroy&&x>-149&&z>-293.4&&z<-257.3)
      v[i+1]=Math.min(v[i+1],Math.min(63,courtEave+courtPitch*(-143.3-x))*10);
    // Cazenove's outer wing face, from the 2017 panorama on the west drive: three
    // storeys under the court eave, gables and dormers on the slate. The returns
    // along this edge mix tree crowns (to 66 m) with low hits (55 m).
    if(cazenove&&x<-219.5&&z>-289&&z<-254)
      v[i+1]=Math.min(63,courtEave+courtPitch*Math.max(0,x+225.9+.8*(-254.3-z)/35.6))*10;
    // Shafer's east wing face, from the 2012 panorama in the service court: the
    // court eave and pitch, with slate between shaped gables. The flat returns
    // at 62–63 m along this edge come down; the pavilion deck stays.
    if(shafer&&x>-142&&z>-247.7&&z<-213.2)
      v[i+1]=Math.min(v[i+1],Math.min(63,courtEave+courtPitch*Math.max(0,-135.75-x))*10);
    // North of Shafer's pavilion the deck returns reach 2.5 m past the wall
    // through the turret centres; the panorama shows the crenellated brick wall
    // rising straight from the wing's slate there, so the slate runs up to it.
    if(shafer&&x>-146&&x<-133.4&&z>-213.6&&z<centers[0][1]+(centers[1][1]-centers[0][1])*(x-centers[0][0])/(centers[1][0]-centers[0][0])-.1)
      v[i+1]=Math.min(v[i+1],630);
    // East of it the deck returns overhang the low east range by about a metre,
    // drawing a slate cliff where the panorama shows the pavilion's brick wall.
    // The turret shafts hide whatever the returns do inside them.
    if(shafer&&z>-212&&z<-199&&x<-130&&x>centers[1][0]+(centers[2][0]-centers[1][0])*(z-centers[1][1])/(centers[2][1]-centers[1][1])
      &&v[i+1]>560)v[i+1]=551;
  }
  // The roof edge runs to the facade for the whole length of the wing.
  const court=new Set();
  for(let i=0;i<v.length;i+=3)if(onCourt(v[i]/10,v[i+2]/10)){court.add(i/3);v[i]=facadeX*10;}
  const atFront=(x,z)=>Math.abs(x-courtX)<4.65&&z>Math.min(z0-.1,Math.min(...model.gables)-3.9)&&z<Math.max(z1+.1,Math.max(...model.gables)+8.4);
  for(let i=0;i<v.length;i+=3){
    const x=v[i]/10,z=v[i+2]/10;
    if(atFront(x,z)){
      if((x-facadeX)*front>0)v[i]=facadeX*10;
      const depth=Math.max(0,(facadeX-x)*front);
      v[i+1]=(courtEave+depth*courtPitch)*10;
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
    function rect(batch,l,r,lo,hi,color,depth=0,customUV){
      const uv=customUV??(batch===bricks?[[l/3.3,lo/3.3],[r/3.3,lo/3.3],[r/3.3,hi/3.3],[l/3.3,hi/3.3]]:undefined);
      batch.quad(at(l,lo,depth),at(r,lo,depth),at(r,hi,depth),at(l,hi,depth),color,uv);
    }
    function sash(t,y,w=1.04,h=1.56,depth=.09){
      if(!sillClears(hAt,at(t-w/2,y),at(t+w/2,y)))return;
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
  // The stone lining returns around each open arch.
  // Stone linings return down the jambs on the given sides (both by default).
  function arch(f,t,lo,w,h,d,lined=[-1,1]){
    const r=w*.5,rise=h*.33,spring=lo+h-rise,depth=.12,segments=12;
    for(const side of lined){
      const edge=t+side*r;
      trim.quad(f.at(edge,lo,depth),f.at(edge,lo,depth-d),f.at(edge,spring,depth-d),f.at(edge,spring,depth),'#8d7a69');
      f.rect(trim,edge+(side<0?-.18:0),edge+(side<0?0:.18),lo,spring,sand,depth+.015);
    }
    for(let k=0;k<segments;k++){
      const a=Math.PI*k/segments,b=Math.PI*(k+1)/segments;
      const at=(angle,rad,y,offset)=>f.at(t+Math.cos(angle)*rad,spring+Math.sin(angle)*y,offset);
      const a1=at(a,r,rise,depth),b1=at(b,r,rise,depth),a2=at(a,r,rise,depth-d),b2=at(b,r,rise,depth-d);
      trim.quad(a1,b1,b2,a2,'#817261');
      trim.quad(a1,b1,at(b,r+.19,rise+.20,depth+.015),at(a,r+.19,rise+.20,depth+.015),k%3===0?sill:sand);
    }
  }
  // Both elevations of the gallery are drawn below, independently of the roof survey.
  function galleryEdge(x,z){
    const d=z-outer(x);
    return north&&x>-212.7&&x<-157.1&&(Math.abs(d)<.55||Math.abs(d-arcadeRear)<.55);
  }
  const loops=survey.edges;
  function point(i){return [v[3*i]/10,v[3*i+1]/10,v[3*i+2]/10];}
  // End walls meet the facade plane itself. The court edge is the facade.
  function wall(i){const p=point(i);if(court.has(i))p[0]=facadeX;return p;}
  for(const loop of loops)for(let i=0;i<loop.length;i++){
    const m=loop[i],n=loop[(i+1)%loop.length],a=wall(m),b=wall(n);
    const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
    if(galleryEdge(x,z)||court.has(m)&&court.has(n)||inZone(x,z)||north&&Math.abs(x+185.8)<.24&&z>-294&&z<-279)continue;
    // Beebe's road wing runs on under its own eave as far as the south turret.
    if(beebe&&z>-195&&x<-226)a[1]=b[1]=Math.min(a[1],b[1],point(loop[(i+2)%loop.length])[1]);
    // A wall that runs into a turret stops at the shaft's flat side and
    // returns to the corner beside it: the canted face next to it stays in view.
    for(const [p,q] of [[a,b],[b,a]])for(const c of centers){
      const off=u=>[u[0]-c[0],u[2]-c[1]],[o,far]=[off(p),off(q)];
      if(Math.max(...o.map(Math.abs))>=flat||Math.abs(o[0])+Math.abs(o[1])>=flat*Math.SQRT2||Math.max(...far.map(Math.abs))<flat)continue;
      const ks=far.map((f,d)=>Math.abs(f)>flat?(Math.sign(f)*flat-o[d])/(f-o[d]):2),d=ks[0]<ks[1]?0:1,k=ks[d];
      for(let n=0;n<3;n++)p[n]+=k*(q[n]-p[n]);
      const side=off(p)[1-d],corner=[...p];
      if(Math.abs(side)<=cant)continue;
      corner[d?0:2]=c[d?0:1]+Math.sign(side)*cant;
      bricks.quad([p[0],base,p[2]],[corner[0],base,corner[2]],corner,p,brick);
    }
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
      beebeWing(g,length,base,head,masonry,x< -243);continue;
    }
    if(beebe&&x< -229&&z< -208){beebeWest(f,l);continue;}
    if(pomeroy&&Math.abs(x+143.35)<.6&&z>-294&&z<-258){pomeroyEast(f,l);continue;}
    if(cazenove&&Math.abs(x+226.3)<.6&&z>-290&&z<-254){cazenoveWest(f,l);continue;}
    if(shafer&&Math.abs(x+135.75)<.6&&z<-213){shaferEast(f,l);continue;}
    if(shafer&&Math.abs(z+212.2)<.3&&x>-136){shaferRangeNorth(f,l);continue;}
    const n=Math.max(1,Math.floor(l/4.4));
    for(let j=0;j<n;j++){
      const t=(j+.5)*l/n,[u,,w]=f.at(t,0);
      if(galleryEdge(u,w)||Math.abs(u-px)<8.4&&Math.abs(w-pz)<6.9||inZone(u,w)||onCourt(u,w))continue;
      if(Math.abs(u-courtX)<4.4&&w<Math.max(...model.gables)+5&&w>Math.min(...model.gables)-5)continue;
      // No sash astride a corner: the end walls stop at the court facade and at
      // the turret shafts, so a pane there would hang past its wall.
      if((u-facadeX)*front>-.75||centers.some(([cx,cz])=>Math.hypot(u-cx,w-cz)<2.85))continue;
      const head=heightAt(u,w,60);
      // Shafer's low east range stands on the service court, three storeys
      // below the court grade (2012 panorama); its unseen faces repeat them.
      if(shafer&&u>-136&&w>-212.6){
        for(const y of [grade+.65-floorStep+.1,grade+.65,grade+.65+floorStep])f.sash(t,y,1.0,1.55);
        continue;
      }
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
        // The northern turrets, from Central Street: a banded first storey, a
        // second storey of very tall lights, and two ordinary storeys above.
        if(north)for(const [y,h] of [[50.3,1.8],[54.2,3.4],[60.6,1.6],[63.9,1.55]])f.sash(mid,y,.64,h,.055);
        else for(let y=grade+.58;y<deck-1;y+=3.42)f.sash(mid,y,.68,1.58,.055);
      }
      if(shafer){
        // The 2012 service-court panorama shows Shafer's shafts with stone
        // quoins on every angle: a pale band with long and short returns.
        // They begin above head height, clear of the walker's collision rays.
        const top=cap-2.74,step=.46,from=Math.max(base,hAt(x,z)+1.75);
        f.rect(trim,0,.13,from,top,sand,.055);f.rect(trim,l-.13,l,from,top,sand,.055);
        for(let j=0,y=from;y<top-.05;j++,y+=step){
          const left=(i+j)%2===0;
          f.rect(trim,left?0:l-.36,left?.36:l,y,Math.min(y+step-.04,top),sand,.058);
        }
      }else for(let y=grade;y<cap-2.3;y+=1.38)f.rect(trim,0,.21,y,y+.48,sand,.055);
      f.rect(trim,0,l,cap-2.74,cap-2.59,sand,.04);
      trim.quad(f.at(mid-.25,cap-2.17,.065),f.at(mid,cap-1.88,.065),f.at(mid+.25,cap-2.17,.065),f.at(mid,cap-2.47,.065),sand);
    }
    dome(x,z,r,[[cap-1.72,1.02],[cap-1.5,1.03],[cap-.82,.88],[cap-.27,.53],[cap,.12],[cap+.5,.035],[cap+.77,0]],
      [sand,['#8eac9d','#80a297'],[copper,'#9bb7a6'],copper,shadow,shadow],8);
    // A tall copper finial with a vane stands on each of Shafer's domes.
    if(shafer)dome(x,z,1,[[cap+.7,.05],[cap+1.05,.08],[cap+1.2,.03],[cap+1.95,.015],[cap+2.05,0]],[shadow,copper,shadow,shadow],4);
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
      // A two-storey bay of five lights a storey, the upper lights very tall,
      // under a green metal roof (Central Street panorama, March 2022).
      f.rect(trim,l*.19,l*.81,grade+.45,grade+8.6,sand,.075);
      for(const [y,h] of [[50.15,2.0],[53.0,4.4]])for(const k of [.25,.375,.5,.625,.75])f.sash(l*k,y,.92,h,.10);
      f.rect(trim,l*.19,l*.81,52.45,52.75,sand,.13);
      f.rect(trim,l*.18,l*.82,grade+8.6,grade+8.95,copper,.16);
      for(const t of [.30,.70])for(let y=grade+10.94;y<deck-1.2;y+=3.42)f.sash(t*l,y,1.09,1.6);
    }else{
      for(let y=grade+.65;y+1.7<deck-.43;y+=3.42)for(const k of [.34,.66]){
        if(shafer&&j===3&&y<52)continue; // The bay takes the ground-floor openings.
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
  if(shafer){
    // Google Earth's 3D mesh (June 2022) shows two more stacks on Shafer's
    // pavilion: one at the middle of the east wall and a taller one on the
    // north wall about 2.6 m west of the north-east turret.
    for(const [cx,cz,hx,hz,top] of [[-133.93,-205.4,.42,.55,68.9],[-136.5,-210.35,.55,.42,69.4]]){
      const corners=[[cx-hx,cz-hz],[cx+hx,cz-hz],[cx+hx,cz+hz],[cx-hx,cz+hz]];
      for(let i=0;i<4;i++){
        const [f,l]=along(corners[i],corners[(i+1)%4]);
        f.rect(bricks,0,l,deck-.5,top,brick);
        f.rect(trim,-.04,l+.04,top-.22,top-.06,'#9a8170',.05);
      }
      trim.quad([cx-hx,top,cz-hz],[cx-hx,top,cz+hz],[cx+hx,top,cz+hz],[cx+hx,top,cz-hz],'#3b3230');
    }
  }

  const main=face(facadeX,0,0,1,front,0),gEnd=Math.max(...model.gables)+3.55,gStart=Math.min(...model.gables)-3.55;
  const first=Math.min(z0,north?gStart:Math.min(gStart,model.door-2)),last=north?Math.max(z1,gEnd):end;
  if(north)main.rect(bricks,first,last,base,courtEave,brick);
  else{
    const t=model.door,stop=[facadeX,end],[g,l]=along(...(front>0?[stop,jamb]:[jamb,stop]));
    g.rect(bricks,0,l,base,courtEave,brick);
    main.rect(bricks,first,t-1.11,base,courtEave,brick);
    main.rect(bricks,t+1.11,last,base,courtEave,brick);
    main.rect(bricks,t-1.11,t+1.11,beebe?beebeThreshold+3.29:shaferThreshold+3.32,courtEave,brick);
  }
  if(!north){
    for(const [l,r] of [[first,model.door-1.51],[model.door+1.51,last]])main.rect(trim,l,r,grade+3.11,grade+3.23,sand,.10);
  }else main.rect(trim,first,last,grade+3.11,grade+3.23,sand,.10);
  // Paired fourth-storey sash rise through the eave. Beebe and Shafer
  // have shaped shoulders, as do the residential wings at the north.
  // The arcade facing the lawn has straight gables instead.
  function shapedGable(g,t,{half=2.35,pair=.91,width=1.13,height=1.74,floors=[0,1,2,3],depth=.12}={}){
    const shoulder=roofSill+1.84,peak=shoulder+(north?1.35:1.5),s=half/2.35;
    const profile=[
      [-2.35,shoulder-.32],[-1.78,shoulder],[-1.52,shoulder+.32],
      [-1.10,shoulder+.82],[-.74,shoulder+.82],[-.50,shoulder+1.07],
      [0,peak],[.50,shoulder+1.07],
      [.74,shoulder+.82],[1.10,shoulder+.82],[1.52,shoulder+.32],
      [1.78,shoulder],[2.35,shoulder-.32]].map(([u,y])=>[u*s,y]);
    for(let k=1;k<profile.length;k++){
      const [l,y]=profile[k-1],[r,hi]=profile[k];
      bricks.quad(g.at(t+l,courtEave,.06),g.at(t+r,courtEave,.06),g.at(t+r,hi,.06),g.at(t+l,y,.06),brick,
        [[l/3,courtEave/3],[r/3,courtEave/3],[r/3,hi/3],[l/3,y/3]]);
      trim.quad(g.at(t+l,y-.12,.12),g.at(t+r,hi-.12,.12),g.at(t+r,hi,-.20),g.at(t+l,y,-.20),sand);
    }
    // The gable has two cheeks and a slate saddle meeting the main pitch.
    const sideTop=profile[0][1]-.15,ridge=peak-.26;
    const sideDepth=(courtEave-sideTop)/courtPitch,ridgeDepth=(courtEave-ridge)/courtPitch;
    for(const side of [-1,1]){
      const edge=t+side*half;
      bricks.tri(g.at(edge,courtEave,0),g.at(edge,sideTop,0),g.at(edge,sideTop,sideDepth),brick);
      roofs.quad(g.at(edge,sideTop,-.10),g.at(t,ridge,-.10),
        g.at(t,ridge,ridgeDepth),g.at(edge,sideTop,sideDepth),slate);
      for(const floor of floors)g.sash(t+side*pair,grade+.65+floor*floorStep,width,height,depth);
    }
  }
  // A small hipped dormer stands on the slate with one sash under its hip.
  function hippedDormer(g,t,half=.78){
    const top=courtEave+1.95,rise=.75,run=.55,depth=d=>-(d-courtEave)/courtPitch;
    g.rect(bricks,t-half,t+half,courtEave-.05,top,brick,.02);
    g.rect(trim,t-half-.06,t+half+.06,top-.12,top+.02,sand,.05);
    const apex=g.at(t,top+rise,-run);
    roofs.tri(g.at(t-half-.08,top,.08),g.at(t+half+.08,top,.08),apex,slate);
    for(const side of [-1,1]){
      const edge=t+side*half;
      bricks.tri(g.at(edge,courtEave,.02),g.at(edge,top,.02),g.at(edge,top,depth(top)),brick);
      roofs.quad(g.at(edge+side*.08,top,.08),apex,g.at(t,top+rise,depth(top+rise)),g.at(edge+side*.08,top,depth(top)),slate);
    }
    g.sash(t,courtEave+.33,half*1.25,1.38,.06);
  }
  for(const t of model.gables)shapedGable(main,t);
  // Beebe's west wing face, counted in the September 2012 panorama from the
  // service court: from the turret north, a stair bay with a broad first-floor
  // light and a dormer, two narrow shaped gables with paired sash, then paired
  // sash under the slate. Basement openings sit wherever the ground falls away.
  // Stations run north from the road wing, in metres; those past 26 m are behind a pine.
  function beebeWest(f,l){
    const level=k=>grade+.65+k*floorStep,low=level(-1)+.25;
    f.rect(trim,0,l,grade+3.11,grade+3.23,sand,.10);
    const t=4.5;
    for(const u of [-.75,.75])f.sash(t+u,low,.78,1.05,.09);
    f.sash(t,level(0),2.2,1.95,.09);
    for(const u of [-.55,0,.55])f.rect(trim,t+u-.035,t+u+.035,level(0),level(0)+1.95,sill,.13);
    f.rect(trim,t-1.1,t+1.1,level(0)+1.28,level(0)+1.34,sill,.13);
    for(const k of [1,2])f.sash(t,level(k),.95,1.65,.09);
    hippedDormer(f,t);
    for(const g of [8.5,13.2]){
      shapedGable(f,g,{half:1.45,pair:.5,width:.78,height:1.65});
      for(const u of [-.5,.5])f.sash(g+u,low,.55,.9,.09);
    }
    for(let g=18;g<l-2;g+=3.8){
      for(const k of [0,1,2])for(const u of [-.5,.5])f.sash(g+u,level(k),.78,1.65,.09);
      f.sash(g,low,.6,.9,.09);
    }
    hippedDormer(f,20.0);
  }
  // Pomeroy's east wing face, counted in the July 2017 panorama from the
  // service drive. Stations run south from the north pavilion, in metres. An
  // entrance bay with an arched ground-floor opening and a dormer, then shaped
  // gables with paired sash on every floor about 7 m apart, with a dormer on the
  // slate between each pair of gables. A pine hides 16–26 m; the gable and
  // dormers there follow the rhythm on either side. The south end is plain
  // brick under a dormer.
  function pomeroyEast(f,l){
    const level=k=>grade+.65+k*floorStep;
    f.rect(trim,0,l,grade+3.11,grade+3.23,sand,.10);
    const door=1.8;
    f.sash(door,level(0),1.3,1.95,.09);
    for(const k of [1,2])f.sash(door,level(k),.95,1.65,.09);
    for(const t of [6.0,13.2,20.4,27.6])shapedGable(f,t,{half:2.0,pair:.8,width:.95,height:1.65,depth:.09});
    for(const t of [door,9.8,16.8,24.0,32.1])hippedDormer(f,t,t===door?1.0:.78);
  }
  // Cazenove's west wing face, counted in the July 2017 panorama from the west
  // drive. Stations run south from the north pavilion, in metres; the outline
  // runs the other way. Single sash in three storeys and a dormer behind trees,
  // two narrow shaped gables with pairs, a dormer over plain brick, and at the
  // south end a third gable with single sash beside another dormer.
  function cazenoveWest(f,l){
    const level=k=>grade+.65+k*floorStep,at=t=>l-t;
    f.rect(trim,0,l,grade+3.11,grade+3.23,sand,.10);
    for(const t of [5.0,8.2,11.6,15.0])for(const k of [0,1,2])f.sash(at(t),level(k),.95,1.65,.09);
    f.sash(at(10.1),level(0),.95,1.65,.09);
    shapedGable(f,at(19.2),{half:1.2,pair:.5,width:.78,height:1.65,depth:.09});
    shapedGable(f,at(23.2),{half:1.3,pair:.6,width:.85,height:1.65,depth:.09});
    shapedGable(f,at(30.8),{half:1.0,floors:[],depth:.09});
    for(const k of [0,1,2,3])f.sash(at(30.8),level(k),.85,1.65,.09);
    for(const k of [0,1,2])f.sash(at(34.4),level(k),.95,1.65,.09);
    for(const t of [13.3,25.8,33.0])hippedDormer(f,at(t));
  }
  // Shafer's east wing face, counted in the September 2012 panorama from the
  // service court. Next to the turret: a basement storey of arched lights where
  // the court falls away, a broad leaded window, single sash and a hipped
  // dormer. Then four shaped gables, back to back with those on the court face,
  // with pairs on every storey; arched basement lights, a narrow light, a
  // double door at the loading dock and wide two-light windows below them.
  // Stations are the campus z of each opening; the outline runs north to south.
  // The same panorama, turned to the loading platform and to the whole face, read against the storey
  // rows above: the green door's sill about 1.3 m over the court (45.3 m at the door, yard-walls.js
  // shaferLevel), level with the bollard's top plus the door step, and the basement sills about 0.7 m
  // over the door's. The ground-floor sills stand where the court face has them (level 0).
  function shaferEast(f,l){
    const level=k=>grade+.65+k*floorStep,at=z=>z+247.6,low=shaferBasementSill;
    f.rect(trim,0,l,grade+3.11,grade+3.23,sand,.10);
    const bay=at(-214.1);
    for(const k of [1,2])f.sash(bay,level(k),.95,1.65,.09);
    hippedDormer(f,bay);
    f.sash(bay,level(0),2.2,2.0,.09);
    for(const u of [-.55,0,.55])f.rect(trim,bay+u-.035,bay+u+.035,level(0),level(0)+2.0,sill,.13);
    f.rect(trim,bay-1.1,bay+1.1,level(0)+1.45,level(0)+1.51,sill,.13);
    f.rect(trim,bay-1.2,bay+1.2,level(0)+2.08,level(0)+2.2,sand,.10);
    for(const g of [-219.1,-226.1,-233.4,-240.8]){
      shapedGable(f,at(g),{half:1.75,pair:.85,width:.9,height:1.65,floors:[3],depth:.09});
      for(const k of [0,1,2])for(const u of [-1.1,1.1])f.sash(at(g)+u,level(k),.95,1.65,.09);
    }
    // The basement lights carry brick arches; the wide ones have a mullion.
    for(const [z,w] of [[-213.4,.8],[-215.0,.8],[-217.6,.85],[-223.7,1.4],[-227.2,.85],[-229.1,.8],[-232.8,1.4],[-235.9,1.4]]){
      const t=at(z),[u,,v]=f.at(t,0);
      if(!sillClears(hAt,f.at(t-w/2,low),f.at(t+w/2,low)))continue;
      f.sash(t,low,w,1.35,.09);
      if(w>1)f.rect(trim,t-.04,t+.04,low,low+1.35,sill,.13);
      f.rect(bricks,t-w/2-.12,t+w/2+.12,low+1.43,low+1.68,'#7f4f43',.05);
    }
    f.sash(at(-219.2),low+.35,.42,.95,.09);
    const door=at(-221.1),sillY=shaferDoorSill;
    f.rect(trim,door-.86,door+.86,sillY,sillY+2.5,sand,.07);
    f.rect(trim,door-.75,door+.75,sillY,sillY+2.3,'#2e6a47',.11);
    f.rect(trim,door-.02,door+.02,sillY,sillY+2.3,'#24563a',.12);
    f.rect(bricks,door-.95,door+.95,sillY+2.5,sillY+2.78,'#7f4f43',.05);
  }
  // The north face of Shafer's low east range, seen obliquely in the same
  // panorama: three storeys under a flat roof, six openings a storey with
  // arched heads on the two middle ones, and a green door near the east end.
  // The fire escape is not drawn. Stations run east from the turret, approximate.
  function shaferRangeNorth(f,l){
    const level=k=>grade+.65+k*floorStep;
    // The turret covers the first 3.8 m of this face.
    for(const t of [4.4,5.5,7.6,10.4,13.6,16.8])for(const k of [0,1]){
      if(t===13.6&&k===0){f.sash(t,level(k),1.4,1.55,.09);continue;}
      f.sash(t,level(k),t<6?.6:.95,1.55,.09);
      if(t===7.6||t===10.4)f.rect(bricks,t-.6,t+.6,level(k)+1.63,level(k)+1.85,'#7f4f43',.05);
    }
    for(const t of [7.6,15.4])f.sash(t,level(-1)+.1,.95,1.55,.09);
    const ground=hAt(...f.at(13.6,0,1.2).filter((_,i)=>i!==1));
    f.rect(trim,13.6-.8,13.6+.8,ground+.05,ground+2.45,sand,.07);
    f.rect(trim,13.6-.68,13.6+.68,ground+.05,ground+2.3,'#2e6a47',.11);
    // The black steel fire escape (service-court panorama, September 2012):
    // a balcony along the middle storey, one flight down toward the east end,
    // and two flights rising west past the top storey to a landing against
    // the turret just above the flat roof.
    const iron='#1f2221',P=(t,y,d)=>f.at(t,y,d);
    const slab=(t0,y0,t1,y1,d0,d1)=>{
      trim.quad(P(t0,y0,d0),P(t1,y1,d0),P(t1,y1,d1),P(t0,y0,d1),iron);
      trim.quad(P(t0,y0,d1),P(t1,y1,d1),P(t1,y1,d0),P(t0,y0,d0),iron);
    };
    const rail=(t0,y0,t1,y1,lo,hi,d)=>trim.quad(P(t0,y0+lo,d),P(t1,y1+lo,d),P(t1,y1+hi,d),P(t0,y0+hi,d),iron);
    const deckAt=(t0,t1,y)=>{
      slab(t0,y,t1,y,.12,1.0);
      for(const [lo,hi] of [[-.12,0],[.45,.5],[.93,1.0]])rail(t0,y,t1,y,lo,hi,1.0);
      for(let t=t0;t<=t1+.01;t+=Math.max(.5,(t1-t0)/Math.ceil((t1-t0)/1.1)))f.rect(trim,t-.025,t+.025,y,y+1.0,iron,1.0);
      for(const t of [t0,t1])for(const [lo,hi] of [[.45,.5],[.93,1.0]])trim.quad(P(t,y+lo,.12),P(t,y+lo,1.0),P(t,y+hi,1.0),P(t,y+hi,.12),iron);
    };
    const flight=(t0,y0,t1,y1)=>{slab(t0,y0,t1,y1,.2,.92);rail(t0,y0,t1,y1,-.2,0,.95);rail(t0,y0,t1,y1,.86,.92,.95);};
    const mid=level(0)-.45,top=level(1)-.5,roof=55.1;
    deckAt(9.6,14.6,mid);
    flight(14.6,mid,16.3,47.7);deckAt(16.3,17.3,47.7);
    flight(9.6,mid,7.2,top);deckAt(6.4,7.2,top);
    flight(6.4,top,4.4,roof);deckAt(3.9,4.4,roof);
  }
  if(!north){
    // The College's 2017 Quad photographs of Beebe and Shafer: a third-storey
    // sash over the door's framed window, a hipped dormer above it, and one
    // narrow ground-floor light between two of the gables.
    main.sash(model.door,grade+.65+2*floorStep,1.0,1.74,.12);
    hippedDormer(main,model.door);
    main.sash(beebe?-219.2:-222.4,grade+.9,.6,1.3,.12);
  }
  if(beebe){
    addBeebeQuadDoor(main,model.door,{bricks,trim,doors});
    addBeebeRoadDoor(trim,plainWindows,hAt);
  }
  else if(!north){
    addShaferQuadDoor(main,model.door,{bricks,trim,doors});
    if(scene){
      const a=(u,y)=>main.at(model.door+u,shaferThreshold+y,.233);
      addDoorwayLettering(scene,[a(-.33,3.105),a(.33,3.105),a(.33,3.215),a(-.33,3.215)],
        'SHAFER HALL',{font:'54px Georgia, serif',ink:'#766b5b',highlight:'#e4dcc9',tracking:1});
    }
  }
  if(beebe)addBeebeCourtBay(along,masonry,hAt);
  if(shafer){
    addShaferCourtBay(along,masonry,hAt);
    shaferNorthDoor(-246.1);
    // Two basement lights under the first gable's pair, just over the lawn.
    for(const u of [-.91,.91])main.sash(model.gables[0]+u,48.78,.72,.34,.09);
  }
  // The College photograph shows a side door at the north end of Shafer's court
  // face, a few steps up under a flared copper canopy on brackets. The steps
  // and landing are drawn only: they rise less than half a metre.
  function shaferNorthDoor(t){
    const sill=49.3,[gx,,gz]=main.at(t,0,1.2),ground=hAt(gx,gz),copperDark='#6f9284';
    main.rect(trim,t-.72,t+.72,sill,sill+2.42,sand,.03);
    main.rect(trim,t-.52,t+.52,sill,sill+2.18,'#2f4a3c',.05);
    main.rect(trim,t-.02,t+.02,sill+.05,sill+2.12,'#22362c',.055);
    // Landing and two steps out to the walk.
    const box=(l,r,d0,d1,y0,y1)=>{
      main.rect(trim,l,r,y0,y1,sand,d1);
      for(const e of [l,r])trim.quad(main.at(e,y0,d0),main.at(e,y0,d1),main.at(e,y1,d1),main.at(e,y1,d0),sand);
      trim.quad(main.at(l,y1,d0),main.at(r,y1,d0),main.at(r,y1,d1),main.at(l,y1,d1),'#c9bba0');
    };
    const lo=Math.min(ground,sill-.05);
    box(t-.85,t+.85,0,1.05,lo-.1,sill);
    for(const [k,d] of [[1,1.35],[2,1.65]])box(t-.85,t+.85,1.05,d,lo-.1,sill-k*(sill-lo)/3);
    // Copper canopy: a flared hip over a shallow fascia, on two brackets.
    const y=sill+2.62,top=y+.62,w=1.0,dep=1.15;
    main.rect(trim,t-w,t+w,y-.16,y,copperDark,dep);
    for(const e of [-1,1]){
      trim.quad(main.at(t+e*w,y-.16,0),main.at(t+e*w,y-.16,dep),main.at(t+e*w,y,dep),main.at(t+e*w,y,0),copperDark);
      bricks.tri(main.at(t+e*(w-.15),y-.16,.02),main.at(t+e*(w-.15),y-.95,.02),main.at(t+e*(w-.15),y-.16,.75),'#5a4c40');
    }
    roofs.quad(main.at(t-w-.12,y,dep+.12),main.at(t+w+.12,y,dep+.12),main.at(t+.35,top,.15),main.at(t-.35,top,.15),copper);
    for(const e of [-1,1])roofs.tri(main.at(t+e*(w+.12),y,dep+.12),main.at(t+e*(w+.12),y,0),main.at(t+e*.35,top,.15),copper);
    trim.quad(main.at(t-.35,top,.15),main.at(t+.35,top,.15),main.at(t+.35,top,0),main.at(t-.35,top,0),copper);
  }
  if(building.name==='Pomeroy Hall'){
    // The plan locates the single exit. The leaf and trim are illustrative.
    const [x,z]=pomeroyWingEntrance.door,lo=hAt(x,z);
    main.rect(trim,z-.60,z+.60,lo,lo+2.25,sand,.035);
    main.rect(doors,z-.52,z+.52,lo+.016,lo+2.16,'#739384',.061,Array(4).fill([.25,.033]));
    main.rect(trim,z-.51,z+.51,lo+.03,lo+.13,shadow,.075);
    main.rect(trim,z+.35,z+.43,lo+.91,lo+1.02,'#967b57',.082);
  }
  if(north)addLink();
  return true;

  function addLink(){
    const slope=-.019;
    const [rearX,rearZ]=arcadePoint(0,arcadeRear),rear=face(rearX,rearZ,1,slope,slope,-1);
    const wing=quadOutline(building).poly;
    const endWall=front>0?[wing.at(-1),wing[0]]:[wing.at(-2),wing.at(-1)];
    const [wingFace,length]=along(...endWall);
    wingFace.rect(bricks,0,length,base,arcadeCeiling,brick);
    // The 1916–19 link spans two named footprints. The seam is internal.
    const {start,end,n,span,first}=arcade(front);
    const f=face(0,outer(0),1,slope,-slope,1),lo=49.30,ceiling=53.48,back=arcadeBackingDepth;
    const galleryEave=58.0,ridgeDepth=-7.55,ridgeHeight=63.1;
    const depthAtHeight=y=>back+(ridgeDepth-back)*(y-galleryEave)/(ridgeHeight-galleryEave);
    const roofBand=(l,r,near,z0,far,z1)=>{
      if(r<=l)return;
      roofs.quad(f.at(l,z0,near),f.at(r,z0,near),f.at(r,z1,far),f.at(l,z1,far),slate,
        [[l/3,near/3],[r/3,near/3],[r/3,far/3],[l/3,far/3]]);
    };
    roofBand(start,end,.05,ceiling+.03,back,ceiling+.08);
    const l=front>0?start:-179.3,r=front>0?-188.02:end;
    roofBand(l,r,back,galleryEave,ridgeDepth,ridgeHeight);roofBand(l,r,ridgeDepth,ridgeHeight,-10.2,ridgeHeight);
    roofBand(l,r,-10.2,63.1,-13.92,59.13);
    const soffit=arcadeCeiling;
    trim.quad(f.at(start,soffit,.12),f.at(end,soffit,.12),f.at(end,soffit,arcadeRear-.12),f.at(start,soffit,arcadeRear-.12),'#aba18d');
    // Period photographs show brick and sash set well behind the lawn arches.
    // Keep the covered walkway continuous between the piers and this wall.
    const backY=Math.min(base,lo-.18);
    const {center:gate,half:gateHalf,passageCenter,passageHalf}=arcadeGate;
    const openingLeft=passageCenter-passageHalf,openingRight=passageCenter+passageHalf;
    const porch=quadCornerPorches[front>0?0:1],left=porch.station-.88,right=porch.station+.88;
    // The leaded window bank stands behind the next arch along from the porch.
    const bank=porch.station+(front>0?span:-span);
    for(const [l,r] of [[start,left],[right,end]]){
      f.rect(bricks,l,r,backY,ceiling,brick,back);
      f.rect(trim,l,r,lo+.67,lo+.80,'#ab9d87',back+.018);
    }
    f.rect(bricks,left,right,52.05,ceiling,brick,back);
    addCornerPorch();
    const gateHeight=4.8,gateTop=lo+gateHeight;
    rear.rect(bricks,start,end,gateTop,59.17,brick,.12);
    for(const [l,r] of arcadeWallSpans(start,end,gate,gateHalf)){
      rear.rect(bricks,l,r,backY,gateTop,brick,.12);
      for(const y of [lo+.69,52.75,53.55])rear.rect(trim,l,r,y,y+.115,'#a99b85',.145);
    }
    if(front<0){
      bricks.quad(f.at(end,backY,back),f.at(end,backY,arcadeRear-.12),
        f.at(end,ceiling,arcadeRear-.12),f.at(end,ceiling,back),brick);
      centralGate();
    }
    // Round stone columns carry the arches; quoined brick piers frame the
    // bays in front of the tower. Brick fills the spandrel over each column.
    const supports=arcadeSupports(front),inside=.12-arcadePierDepth,spring=lo+3.76-3.76*.33;
    for(const {k,brick:solid,center:u,l,r} of supports){
      if(solid){
        for(const d of [.12,inside])f.rect(bricks,l,r,base,ceiling,brick,d);
        for(let j=0;j<5;j++)f.rect(trim,l,r,lo+.1+j*.78,lo+.25+j*.78,sand,.135);
        for(const jamb of [k>0&&l,k<n&&r])if(jamb!==false)
          bricks.quad(f.at(jamb,base,.12),f.at(jamb,base,inside),f.at(jamb,lo,inside),f.at(jamb,lo,.12),brick);
        continue;
      }
      for(const d of [.12,inside])f.rect(bricks,l,r,spring,ceiling,brick,d);
      trim.quad(f.at(l,spring,.12),f.at(r,spring,.12),f.at(r,spring,inside),f.at(l,spring,inside),'#c7bba5');
      const foot=hAt(...cornerPoint(u,-.27))+.025,R=arcadeColumnRadius;
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,b=(j+1)*Math.PI/8,p=(v,y)=>f.at(u+R*Math.cos(v),y,-.27+R*Math.sin(v));
        trim.quad(p(a,foot),p(b,foot),p(b,lo+2.45),p(a,lo+2.45),'#c7bba5');
        trim.quad(p(a,foot+.06),p(b,foot+.06),p(b,foot+.15),p(a,foot+.15),'#a99e8e');
      }
      f.rect(trim,u-.40,u+.40,lo+2.42,lo+2.62,'#d5c9b2',.06);
      for(const v of [-.27,.27]){
        const cx=u+v,cy=lo+2.54;
        for(let j=0;j<16;j++){
          const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
          const q=(angle,rad)=>f.at(cx+Math.cos(angle)*rad,cy+Math.sin(angle)*rad,.095);
          trim.quad(q(a,.07),q(b,.07),q(b,.13),q(a,.13),'#e0d3ba');
        }
        f.rect(trim,cx-.028,cx+.028,cy-.028,cy+.028,'#938875',.103);
      }
    }
    for(let i=0;i<n;i++){
      const edge=first+i*span,t=edge+span/2,r=span*.395;
      const inside=.12-arcadePierDepth;
      arch(f,t,lo,2*r,3.76,arcadePierDepth,[-1,1].filter((_,j)=>supports[i+j].brick));
      const rise=3.76*.33,spring=lo+3.76-rise;
      for(let k=0;k<12;k++){
        const a=Math.PI*k/12,b=Math.PI*(k+1)/12;
        const l=t+Math.cos(a)*r,h=t+Math.cos(b)*r;
        for(const d of [.12,inside])bricks.quad(f.at(l,spring+Math.sin(a)*rise,d),f.at(h,spring+Math.sin(b)*rise,d),
          f.at(h,ceiling,d),f.at(l,ceiling,d),brick);
      }
      if((passageCenter<edge||passageCenter>=edge+span)&&Math.abs(t-porch.station)>1.55&&Math.abs(t-bank)>.5)f.sash(t,lo+1.12,1.48,1.68,back+.066);
      const floorPoint=(u,d)=>{
        const [x,z]=arcadePoint(u,d);
        return [x,hAt(x,z)+.025,z];
      };
      const depths=[.12,.12-1.5,arcadeRear-.12+1.5,arcadeRear-.12];
      const l0=front>0&&i===0?start:edge,r0=front<0&&i===n-1?end:edge+span;
      for(let j=1;j<depths.length;j++){
        const d0=depths[j-1],d1=depths[j];
        trim.part('sheltered').quad(floorPoint(l0,d0),floorPoint(r0,d0),floorPoint(r0,d1),floorPoint(l0,d1),'#a5786a');
      }
      // The end bays carry the floor and upper wall on into the wing's corner.
      const wl=front>0?l0:Math.max(edge,-179.3),wr=front>0?Math.min(edge+span,-188.02):r0;
      if(wr>wl)f.rect(bricks,wl,wr,ceiling-.05,galleryEave,brick,back);
    }
    // Stations are counted out from the tower's side walls on each elevation.
    const towerEdge=front>0?-187.975:-179.325,out=front>0?-1:1,at=d=>towerEdge+out*d;
    // Central Street, March 2022: three bays of paired sash each side of the
    // tower, a low first storey in banded brick, a taller second, a third, and
    // a gabled wall dormer with a pair over each bay, rising through the eave.
    for(const d of [5.0,11.2,17.4]){
      const t=at(d);
      for(const [y,h] of [[51.3,1.3],[53.95,1.9],[56.85,1.55]])for(const u of [-.52,.52])rear.sash(t+u,y,.9,h,.17);
      wallDormer(t);
    }
    // From the lawn (College photographs, October 2017): next to the tower a
    // hipped dormer over single sash, then a broad brick gable over pairs,
    // then plain slate. Two storeys of sash stand over the loggia roof.
    // Past the gable the photographs show trees; the paired rhythm is assumed.
    for(const [d,kind] of [[2.0,'hipped'],[6.0,'wide'],[10.5],[14.5],[18.5]]){
      const t=at(d),pair=kind==='hipped'?[0]:kind==='wide'?[-.73,.73]:[-.62,.62];
      for(const [y,h] of [[53.95,1.45],[56.3,1.5]])for(const u of pair)f.sash(t+u,y,kind==='hipped'?1.0:1.08,h,back+.075);
      if(!kind)continue;
      const wide=kind==='wide',half=wide?2.05:1.16;
      const depth=wide?back+.10:back-.75,baseY=wide?galleryEave:galleryEave+1.00;
      const shoulder=wide?60.85:60.70,high=wide?62.55:61.42;
      f.rect(bricks,t-half,t+half,baseY,shoulder,brick,depth);
      const run=wide?0:.62,apex=f.at(t,high,depth-run);
      if(wide)bricks.tri(f.at(t-half,shoulder,depth),f.at(t+half,shoulder,depth),apex,brick);
      else roofs.tri(f.at(t-half,shoulder,depth),f.at(t+half,shoulder,depth),apex,slate);
      for(const side of [-1,1]){
        const edge=t+side*half,foot=depthAtHeight(shoulder);
        bricks.tri(f.at(edge,baseY,depth),f.at(edge,shoulder,depth),f.at(edge,shoulder,foot),brick);
        roofs.quad(f.at(edge,shoulder,depth),apex,
          f.at(t,high,depthAtHeight(high)),f.at(edge,shoulder,foot),slate);
        if(wide){
          trim.quad(f.at(edge,shoulder,depth+.03),f.at(t,high,depth+.03),
            f.at(t,high+.13,depth+.03),f.at(edge,shoulder+.13,depth+.03),sand);
          f.sash(t+side*.73,58.88,1.08,1.63,depth+.07);
        }
      }
      if(!wide)f.sash(t,baseY+.12,1.16,1.36,depth+.07);
    }
    // A brick wall dormer on the street slope: a plain gable with stone coping
    // and a small finial, its face in the wall plane.
    function wallDormer(t){
      const half=1.35,eave=59.17,shoulder=61.35,peak=62.6,roofAt=y=>-(y-59.13)*3.72/3.97;
      rear.rect(bricks,t-half,t+half,eave-.06,shoulder,brick,.12);
      bricks.tri(rear.at(t-half,shoulder,.12),rear.at(t+half,shoulder,.12),rear.at(t,peak,.12),brick);
      for(const side of [-1,1]){
        const edge=t+side*half,lip=edge+side*.1;
        bricks.tri(rear.at(edge,eave-.06,.12),rear.at(edge,shoulder,.12),rear.at(edge,shoulder,roofAt(shoulder)),brick);
        roofs.quad(rear.at(lip,shoulder-.06,.2),rear.at(t,peak+.06,.2),rear.at(t,peak+.06,roofAt(peak)),rear.at(lip,shoulder-.06,roofAt(shoulder)),slate);
        trim.quad(rear.at(lip,shoulder-.06,.21),rear.at(t,peak+.06,.21),rear.at(t,peak+.2,.21),rear.at(lip,shoulder+.08,.21),sand);
        rear.sash(t+side*.45,59.75,.74,1.2,.17);
      }
      trim.tri(rear.at(t-.07,peak+.18,.21),rear.at(t+.07,peak+.18,.21),rear.at(t,peak+.62,.21),sand);
    }
    function addCornerPorch(){
      const t=porch.station,baseY=hAt(...cornerPoint(t,-2.65))+.025,threshold=baseY+.48;
      // Three shallow treads lead north into the recessed, south-facing leaf.
      for(let i=0;i<3;i++){
        const near=-2.65-i*.56,far=near-.56,y=baseY+(i+1)*.16;
        trim.part('pavement').quad(f.at(left,y,near),f.at(right,y,near),f.at(right,y,far),f.at(left,y,far),'#aa9f8c');
        trim.quad(f.at(left,y-.16,near),f.at(right,y-.16,near),f.at(right,y,near),f.at(left,y,near),'#817b6f');
        // The leading steps project out of the recess, exposing their sides.
        for(const u of [left,right]){
          const low=Math.min(hAt(...cornerPoint(u,near)),hAt(...cornerPoint(u,far)))-.08;
          trim.quad(f.at(u,low,near),f.at(u,low,far),f.at(u,y,far),f.at(u,y,near),'#817b6f');
        }
      }
      trim.quad(f.at(left,threshold,-4.33),f.at(right,threshold,-4.33),f.at(right,threshold,-5.24),f.at(left,threshold,-5.24),'#a79f8d');
      for(const u of [left,right])bricks.quad(f.at(u,backY,back),f.at(u,backY,-5.25),f.at(u,52.05,-5.25),f.at(u,52.05,back),brick);
      f.rect(bricks,left,right,backY,52.05,brick,-5.25);
      f.rect(trim,t-.63,t+.63,threshold,threshold+2.20,sand,-5.21);
      f.rect(doors,t-.55,t+.55,threshold+.02,threshold+2.10,'#35483c',-5.19,Array(4).fill([.25,.033]));
      f.rect(trim,t+.33,t+.39,threshold+.86,threshold+.99,'#a6946f',-5.17);
      // A carved name cartouche, confirmed by the owner; exact placement
      // above the recessed leaf is approximate in the supplied photographs.
      const oval=(x,y,rx,ry,depth,color)=>{
        for(let i=0;i<24;i++){
          const a=i*Math.PI/12,b=(i+1)*Math.PI/12,p=angle=>f.at(x+rx*Math.cos(angle),y+ry*Math.sin(angle),depth);
          trim.tri(f.at(x,y,depth),p(a),p(b),color);
        }
      };
      oval(t,threshold+2.37,.74,.16,-5.18,'#998b76');
      oval(t,threshold+2.37,.62,.12,-5.16,'#d9cdb7');
      for(const side of [-1,1]){
        oval(t+side*.69,threshold+2.37,.13,.14,-5.15,'#d9cdb7');
        oval(t+side*.69,threshold+2.37,.06,.07,-5.14,'#998b76');
      }
      if(scene){
        const a=(u,y)=>f.at(u,y,-5.135);
        addDoorwayLettering(scene,[a(t-.57,threshold+2.29),a(t+.57,threshold+2.29),a(t+.57,threshold+2.44),a(t-.57,threshold+2.44)],
          front>0?'CAZENOVE HALL':'POMEROY HALL',{font:'54px Georgia, serif',ink:'#766b5b',highlight:'#e4dcc9',tracking:2});
      }

      // Black handrail at one side follows the flight and leaves its center clear.
      const rail=right-.12;
      for(const [d,y] of [[-2.7,baseY+.16],[-4.25,threshold]])
        f.rect(trim,rail-.025,rail+.025,y,y+.83,'#343b39',d);
      trim.quad(f.at(rail-.025,baseY+.97,-2.7),f.at(rail+.025,baseY+.97,-2.7),
        f.at(rail+.025,threshold+.83,-4.25),f.at(rail-.025,threshold+.83,-4.25),'#343b39');
      // The ground-level window bank has narrow leaded panes and stone edging.
      const window=bank;
      f.sash(window,baseY+.75,1.70,1.83,back+.07);
      for(let k=-2;k<=2;k++)f.rect(trim,window+k*.28-.012,window+k*.28+.012,baseY+.83,baseY+2.50,'#87908a',back+.09);
      for(let y=baseY+1.10;y<baseY+2.47;y+=.27)f.rect(trim,window-.75,window+.75,y,y+.018,'#87908a',back+.091);
      // Narrow mortar joints suggest the square brick paving without painting
      // across the stair or the rest of the arcade.
      const {first:bayStart,n:bayCount,span:baySpan}=arcade(front),bay=front>0?bayStart:bayStart+(bayCount-1)*baySpan;
      const pavement=(u,d)=>{const [x,z]=cornerPoint(u,d);return f.at(u,hAt(x,z)+.033,d);};
      for(let u=bay+.1;u<bay+baySpan;u+=.48)for(let d=-3.7;d<0;d+=.48){
        if(Math.abs(u-t)<1.0&&d< -2.4)continue;
        const d1=Math.min(d+.46,0),u1=Math.min(u+.46,bay+baySpan);
        trim.quad(pavement(u,d),pavement(u+.014,d),pavement(u+.014,d1),pavement(u,d1),'#c18f7f');
        trim.quad(pavement(u,d),pavement(u1,d),pavement(u1,d+.014),pavement(u,d+.014),'#c18f7f');
      }
      // Boarded soffit, transverse beams, and pendant lanterns are confined to
      // the corner bay rather than duplicating the longer through gallery.
      const {first,n,span}=arcade(front),edge=front>0?first:first+(n-1)*span;
      for(let u=edge+.08;u<edge+span;u+=.24)
        trim.quad(f.at(u,ceiling-.025,.05),f.at(u+.025,ceiling-.025,.05),f.at(u+.025,ceiling-.025,back),f.at(u,ceiling-.025,back),'#8e8575');
      for(const u of [edge+1.3,edge+span-1.3]){
        f.rect(trim,u-.07,u+.07,ceiling-.23,ceiling-.025,'#8d8374',-1.9);
        f.rect(trim,u-.025,u+.025,ceiling-.65,ceiling-.20,'#343b39',-1.9);
        f.rect(trim,u-.14,u+.14,ceiling-1.10,ceiling-.65,'#7a8272',-1.9);
        for(const a of [-.14,.14])f.rect(trim,u+a-.018,u+a+.018,ceiling-1.12,ceiling-.65,'#343b39',-1.88);
      }
    }
    // The three-storey stone oriel over the street arch (MHC area form; the
    // March 2022 panorama): a canted bay of three lights in front and one
    // on each return, stone panels between, carried on a tapering corbel.
    function oriel(t){
      const bottom=55.0,top=63.45,inner=-.22,face=.95,half=1.2,flare=.85;
      const plan=[[t-half-flare,inner],[t-half,face],[t+half,face],[t+half+flare,inner]];
      const P=([u,d],y)=>rear.at(u,y,d),xz=p=>{const q=P(p,0);return [q[0],q[2]];};
      for(let k=0;k<3;k++){
        const [g,len]=along(xz(plan[k]),xz(plan[k+1])),lights=k===1?3:1;
        g.rect(trim,0,len,bottom,top,sand);
        for(const y of [bottom+.05,57.95,60.65,top-.25])g.rect(trim,-.01,len+.01,y,y+.2,'#cbbd9f',.03);
        for(const y of [55.75,58.45,61.15])for(let n=0;n<lights;n++)g.sash(len*(n+.5)/lights,y,k===1?.6:.5,1.5,.04);
      }
      for(let k=0;k<3;k++){
        trim.quad(P(plan[k],top),P(plan[k+1],top),P(plan[k+1],top+.18),P(plan[k],top+.18),'#cbbd9f');
        trim.tri(P(plan[k],bottom),P(plan[k+1],bottom),P([t,inner],bottom-1.1),'#b9aa8c');
      }
      trim.quad(P(plan[0],top+.18),P(plan[1],top+.18),P(plan[2],top+.18),P(plan[3],top+.18),'#b5a688');
    }
    function centralGate(){
      const leafBase=lo-.49,leafTop=arcadeGate.head,gateRise=gateHeight*.33,gateSpring=gateTop-gateRise;
      const green='#829982',rail='#354740',depth=.07;
      const gateLeft=gate-gateHalf,gateRight=gate+gateHalf;
      arch(rear,gate,lo,gateHalf*2,gateHeight,.28);
      rear.rect(trim,gateLeft+.13,gateRight-.13,gateTop,55.05,sand,.165);
      oriel(gate);
      for(let k=0;k<12;k++){
        const a=Math.PI*k/12,b=Math.PI*(k+1)/12;
        const l=gate+Math.cos(a)*gateHalf,r=gate+Math.cos(b)*gateHalf;
        const y=gateSpring+Math.sin(a)*gateRise,yy=gateSpring+Math.sin(b)*gateRise;
        bricks.quad(rear.at(l,y,.12),rear.at(r,yy,.12),rear.at(r,gateTop,.12),rear.at(l,gateTop,.12),brick);
        trim.tri(rear.at(l,y,depth),rear.at(r,yy,depth),rear.at(gate,gateSpring,depth),green);
      }
      rear.rect(trim,gateLeft,gateRight,leafTop,gateSpring,green,depth);
      for(const [l,r] of [[gateLeft,gateRight]]){
        rear.rect(trim,l,r,leafBase,leafTop,green,depth);
        for(let t=l+.24;t<r-.08;t+=.24)rear.rect(trim,t,t+.018,leafBase,gateSpring,'#627d66',depth+.017);
      }
      for(const y of [lo+.14,lo+.81,lo+1.63])rear.rect(trim,gateLeft+.12,openingLeft-.14,y,y+.09,rail,depth+.03);
      rear.rect(trim,openingLeft-.065,openingLeft,leafBase,leafTop+.06,rail,depth+.027);
      rear.rect(trim,openingRight,openingRight+.065,leafBase,leafTop+.06,rail,depth+.027);
      rear.rect(trim,openingLeft-.065,openingRight+.065,leafTop,leafTop+.065,rail,depth+.027);
      // A closed green pedestrian door is visible from the gallery. The
      // crossing action joins it to the matching street-side leaf.
      f.rect(trim,openingLeft-.06,openingRight+.06,lo-.43,leafTop+.08,sand,back+.025);
      f.rect(doors,openingLeft,openingRight,lo-.40,leafTop,green,back+.04);
      f.rect(trim,openingRight-.17,openingRight-.10,lo+.75,lo+.82,rail,back+.055);
      const apronPoint=(t,d)=>{
        const [x,z]=arcadePoint(t,d);return [x,hAt(x,z)+.042,z];
      };
      for(let d=arcadeRear-.12;d> -20.25;d-=1){
        const end=Math.max(d-1,-20.25),l=passageCenter-1.5,r=passageCenter+1.5;
        trim.part('pavement').quad(apronPoint(l,d),apronPoint(r,d),apronPoint(r,end),apronPoint(l,end),'#99958a');
      }
    }
    f.rect(trim,start,end,ceiling-.04,ceiling+.14,sand,.06);
    if(front<0)return; // The central square lantern tower is shared by both halls.
    const x=-183.65,z=-288.85,w=8.65,d=8.9,y=66.52;
    const corners=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
    for(let j=0;j<4;j++){
      const [g,l]=along(corners[j],corners[(j+1)%4]);g.rect(bricks,0,l,ceiling,y+.38,brick);
      if(j===2||j===0){
        // Over the Quad arch, a stone panel of four sash on three storeys. The
        // street face is brick round the oriel drawn with the gate.
        if(j===2){
          g.rect(trim,l*.19,l*.81,ceiling,y-1.09,sand,.09);
          for(const level of [grade+5.15,grade+8.8,grade+12.45]){
            g.rect(trim,l*.185,l*.815,level-.27,level-.09,'#a99a7e',.14);
            for(const k of [.275,.425,.575,.725])g.sash(l*k,level,1.03,2.22,.17);
          }
        }
        for(const t of [.07,.93])for(let h=grade+4.28;h<y-.45;h+=1.28)
          g.rect(trim,l*t-.10,l*t+.10,h,h+.34,sand,.05);
        const m=l/2,rad=.38,cy=y+.53;
        bricks.tri(g.at(m-1.02,y+.32,.025),g.at(m+1.02,y+.32,.025),g.at(m,y+1.20,.025),brick);
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
          trim.tri(g.at(m,cy,.08),g.at(m+rad*Math.cos(a),cy+rad*Math.sin(a),.08),
            g.at(m+rad*Math.cos(b),cy+rad*Math.sin(b),.08),sand);
        }
      }
      // Dark headers laid in a diamond lattice (College photographs, October
      // 2017; Central Street, March 2022), above the link roofs on the sides.
      const regions=j===2?[[.1,l*.19-.02,ceiling,y-.24],[l*.81+.02,l-.1,ceiling,y-.24],[l*.19,l*.81,y-1.09,y-.24]]:
        j===0?[[.1,l-.1,55.2,y-.24]]:[[.1,l-.1,63.25,y-.24]];
      for(const region of regions)diaper(g,...region);
      g.rect(trim,0,l,y-.24,y-.08,sand,.06);
      for(const k of [0,.25,.5,.75,.89])g.rect(bricks,l*k,Math.min(l,l*k+.86),y+.36,y+.84,brick,.01);
    }
    // Diagonal lines of slope ±1, 1.1 m apart, each a single thin quad clipped to the panel.
    function diaper(g,l0,l1,y0,y1){
      const pitch=1.1,hw=.045;
      for(const s of [1,-1])for(let c=l0-(y1-y0)-pitch;c<l1+(y1-y0)+pitch;c+=pitch){
        // u = c + s·(v - y0) along the line; keep the part inside the panel.
        const lo=Math.max(y0,y0+Math.min((l0-c)*s,(l1-c)*s)),hi=Math.min(y1,y0+Math.max((l0-c)*s,(l1-c)*s));
        if(hi-lo<.15)continue;
        const u=v=>c+s*(v-y0);
        trim.quad(g.at(u(lo)-hw,lo,.015),g.at(u(lo)+hw,lo,.015),g.at(u(hi)+hw,hi,.015),g.at(u(hi)-hw,hi,.015),'#6e4a3f');
      }
    }
    dome(x,z,1.42,[[66.52,1],[67.05,1.12],[67.18,1.02],[69.99,.95],[70.18,1.09],[70.41,1.08],[71.36,.85],[72.08,.43],[72.58,.10],[73.03,0]],
      [copper,sand,['#597c70','#718e7e'],copper,'#9bb5a3',copper,'#92b1a2',copper,shadow],8);
    // One louvre on each face of the drum: the dome's corners stand at odd
    // eighths, so the faces are centred on whole ones, 1.25–1.33 m out.
    for(let i=0;i<8;i++){
      const theta=i*Math.PI/4,nx=Math.cos(theta),nz=Math.sin(theta),g=face(x+nx*1.345,z+nz*1.345,-nz,nx,nx,nz);
      g.rect(trim,-.38,.38,67.36,69.8,'#405348',.015);
      for(let h=67.55;h<69.85;h+=.37)g.rect(trim,-.39,.39,h,h+.075,copper,.04);
    }
  }
}
