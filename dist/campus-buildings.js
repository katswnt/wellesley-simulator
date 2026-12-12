import {gardenPavilion} from './landscape-grounds.js';
import {pendletonAtticSurvey,addPendletonNorthAttics} from './pendleton-north-attic.js';
import {addPendletonWestLobby,addPendletonQuadFront,addPendletonCasement,addPendletonEastGable,pendletonEastGable,addPendletonWestWing,pendletonWestWing,addPendletonWestGable,addPendletonWestEnd,clearPendletonWestEnd} from './pendleton-quad-front.js';
import {addClubWing} from './college-club-exterior.js';
import {createCampusPublicExteriors} from './campus-public-facades.js';
import {whitinHouseIndex} from './whitin-house-site.js';
import {addStoneDavisDining} from './stone-davis-exterior.js';
import {addWabanHouse} from './waban-exterior.js';
import {addEastLodge} from './east-lodge.js';
import {addServicesAndHousing} from './services-and-housing-exteriors.js';
import {createFacultyEastExteriors} from './faculty-east-exteriors.js';
import {createFacultyHouseExteriors} from './faculty-house-exteriors.js';
import {createCampusHouseExteriors} from './campus-house-exteriors.js';
import {createResidenceExteriors} from './residence-exteriors.js';
import {keohaneRoofSurvey} from './keohane-inner.js';
import {addKeohaneFront,beginKeohaneCourt,keohaneBlindWalls,keohaneCladding,keohaneCladdingColor} from './keohane-court.js';
import {addClappLibrary} from './library-and-sculpture.js';
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';
import {lakesideRoofSurvey} from './reference-roofs.js';
import {addLakesideWing,lakesideStructureIndex} from './lakeside-wing.js';
import {addGreenHall} from './green-hall.js';
import {addJewett} from './jewett-arts.js';
import {addDavisMuseum} from './davis-museum.js';
import {addCollinsTerrace} from './collins-terrace.js';
import {addWhitinObservatory} from './whitin-exterior.js';
import {addSocietyExterior} from './society-exteriors.js';
import {addPeacePlazaDoor,cutPeacePlazaWall,peacePlazaThreshold} from './houghton-peace-plaza.js';
import {houghtonApproaches} from './campus-stairs.js';
import {addHoughtonEntrance,addHoughtonSteeple} from './houghton-steeple.js';
import {addHoughtonPeaceFlank,addHoughtonNaveSide,addHoughtonTransept,splitHoughtonSlate} from './houghton-flank.js';
import {addHazardQuad} from './quad-exteriors.js';
import {addPendletonWest,pendletonTerraceWall} from './pendleton-west.js';
import {addPendletonQuadDoor,addPendletonChemistryArch} from './pendleton-quad-entries.js';
import {isPendletonQuadDoor,pendletonChemistryArch} from './pendleton-site.js';
import {addWangCampusCenter} from './wang-campus-center.js';
import {addOutbuilding} from './campus-outbuildings.js';
import * as T from './vendor/three.module.min.js';
import { Batch, Instances, edgeDistance, extent, seeded, texture, triangles, lowestGround, seatedSill } from './landscape-kit.js';
import { makeTower } from './tower.js';
import { buildScienceHill } from './science-exteriors.js';
import {addWestonTerrace} from './weston-terrace.js';
import { addTowerCourt } from './tower-court.js';
import {roomBuildings} from './room-buildings.js';
import {modeledEntrances} from './modeled-entrances.js';

// A footprint is the College's when a directory entry stands on it. Every other
// mapped footprint is town.
export function collegeFootprints(geo) {
  const owned=new Set(roomBuildings.map(b=>b.footprint));
  geo.buildings.forEach((b,i)=>{if(b.kind==='college')owned.add(i);});
  return owned;
}

// Town is background: one closed prism per footprint in a muted neutral, with a
// level top and no openings, trim or surveyed roof.
const townWalls=['#b0a99c','#a7a297','#b6afa2','#9f9a90'],townRoofs=['#85867f','#8c8b84'];
export function addTownMassing(batch,b,index,hAt) {
  const poly=b.poly.filter((p,i)=>!i||p[0]!==b.poly[0][0]||p[1]!==b.poly[0][1]);
  if(poly.length<3)return null;
  const ground=poly.map(p=>hAt(...p)),[x0,z0,x1,z1]=extent(poly);
  const h=Math.max(3.8,Number(b.height)||((x1-x0)*(z1-z0)<140?5:11));
  const base=Math.min(...ground)-.3;
  // The stated height is the roof's middle. Keep the top clear of rising ground,
  // and no lower than the survey's lowest return, where climbers' footing begins.
  let top=Math.max(ground.reduce((sum,y)=>sum+y,0)/ground.length+h,Math.max(...ground)+2.4),low=Infinity;
  for(let i=1;i<(b.roofSurvey?.v.length??0);i+=3)low=Math.min(low,b.roofSurvey.v[i]/10);
  if(low<Infinity)top=Math.max(top,low);
  const wall=townWalls[index%townWalls.length],roof=townRoofs[index%townRoofs.length];
  for(const ring of [poly,...b.holes??[]])for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const p=ring[j],q=ring[i];
    if(Math.hypot(q[0]-p[0],q[1]-p[1])>=.1)batch.quad([p[0],base,p[1]],[q[0],base,q[1]],[q[0],top,q[1]],[p[0],top,p[1]],wall);
  }
  for(const face of triangles(poly,b.holes||[]))batch.tri(...face.map(v=>[v[0],top,v[1]]),roof);
  return {base,top};
}

export function entranceSites(index) {
  const sites=[];
  for(const {id,footprint,door} of roomBuildings)if(footprint===index) {
    sites.push(door,...modeledEntrances.filter(e=>e.buildingId===id).map(e=>e.door));
  }
  return sites;
}
function nearestFace(rings,x,z) {
  let best={distance:Infinity};
  for(const ring of rings)for(let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<.1)continue;
    const t=Math.max(0,Math.min(len,((x-a[0])*dx+(z-a[1])*dz)/len));
    const distance=Math.hypot(x-a[0]-dx/len*t,z-a[1]-dz/len*t);
    if(distance<best.distance)best={ring,edge:i,t,distance};
  }
  return best;
}

// One storey grid per wall face. The floor datum clears the highest ground under the
// face, a storey is kept only where it fits under the wall top at every bay, and a
// bay stands on the first entrance. Faces on near-level ground share one datum.
export const sillHeight=.87;
export function planFace({len,count,width,rise,glazing,floors,ground,top,shared,doors=[]}) {
  const pitch=len/Math.max(1,count),edge=width/2+.45,bays=[];
  if(count) {
    let t=doors.length?doors[0]%pitch:pitch/2;
    while(t<edge)t+=pitch;
    for(;t<=len-edge;t+=pitch)bays.push(t);
  }
  const jambs=bays.flatMap(t=>[t-width/2,t,t+width/2]);
  const high=Math.max(...[0,len,...jambs].map(ground)),lintel=Math.min(...jambs.map(top));
  const datum=shared>=high&&shared-high<=.75?shared:high;
  let storeys=0;
  while(storeys<floors&&datum+rise*storeys+sillHeight+glazing<=lintel-.16)storeys++;
  return {datum,storeys,bays,band:datum+sillHeight<=Math.min(...[0,len/2,len,...jambs].map(top))-.3};
}

function pane(kind) {
  const canvas=document.createElement('canvas');
  canvas.width=96; canvas.height=160;
  const ctx=canvas.getContext('2d'), arch=kind==='arched', round=kind==='round', door=kind==='door';
  function opening(x,y,w,h) {
    ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y+h*.25);
    if(round) {
      ctx.bezierCurveTo(x,y+h*.12,x+w*.22,y,x+w/2,y);
      ctx.bezierCurveTo(x+w*.78,y,x+w,y+h*.12,x+w,y+h*.25);
    } else if(arch || door) {
      ctx.quadraticCurveTo(x,y+h*.12,x+w/2,y);ctx.quadraticCurveTo(x+w,y+h*.12,x+w,y+h*.25);
    } else {ctx.lineTo(x,y);ctx.lineTo(x+w,y);}
    ctx.lineTo(x+w,y+h);ctx.closePath();
  }
  opening(3,2,90,151);ctx.fillStyle=door?'#a9a196':'#c5c2ad';ctx.fill();
  opening(11,11,74,135);ctx.fillStyle=door?'#573a2b':'#34515c';ctx.fill();
  ctx.save();ctx.clip();
  const wash=ctx.createLinearGradient(0,0,70,155);
  wash.addColorStop(0,door?'#805a43':'#a6bdc2');wash.addColorStop(.57,door?'#5a3828':'#526e78');wash.addColorStop(1,door?'#402920':'#344846');
  ctx.fillStyle=wash;ctx.fillRect(11,12,74,134);
  ctx.fillStyle=door?'#38271f':'#aaa99a';
  for(const y of (door?[60,102]:[45,80,111]))ctx.fillRect(10,y,77,4);
  ctx.fillRect(46,4,5,146);
  if(door) { ctx.fillStyle='#c7aa6d';ctx.fillRect(40,89,3,9);ctx.fillRect(53,89,3,9); }
  else {ctx.fillStyle='rgba(242,253,241,.16)';ctx.beginPath();ctx.moveTo(14,39);ctx.lineTo(78,8);ctx.lineTo(78,26);ctx.lineTo(14,58);ctx.fill();}
  ctx.restore();ctx.fillStyle='#b6ad96';ctx.fillRect(0,150,96,9);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function roofMesh(poly,holes,height,amount,batch,color) {
  // Sample distance to the eaves over each triangle so L- and U-shaped wings
  // have their own ridges and inside valleys.
  const elevations=new Map(),maxPiece=7;
  const lift=p=>{
    const key=p[0].toFixed(2)+','+p[1].toFixed(2);
    if(!elevations.has(key)) {
      let d=edgeDistance(poly,...p);
      for(const hole of holes)d=Math.min(d,edgeDistance(hole,...p));
      elevations.set(key,height+Math.min(6.2,d*.79)*amount);
    }
    return elevations.get(key);
  };
  function fill(a,b,c,depth) {
    const lengths=[[a,b,c],[b,c,a],[c,a,b]].map(([p,q,r])=>[Math.hypot(q[0]-p[0],q[1]-p[1]),p,q,r]).sort((m,n)=>n[0]-m[0]);
    const [max,p,q,r]=lengths[0];
    if(amount && max>maxPiece && depth<12) {
      const mid=midpoint(p,q);fill(p,mid,r,depth+1);fill(mid,q,r,depth+1);return;
    }
    batch.tri(...[a,b,c].map(v=>[v[0],lift(v),v[1]]),color,[a,b,c].map(v=>[v[0]/3.5,v[1]/3.5]));
  }
  for(const [a,b,c] of triangles(poly,holes)) fill(a,b,c,0);
}

export function buildCampus(scene,geo,hAt) {
  const random=seeded(708),bricks=new Batch(),stone=new Batch(),modernWall=new Batch(),roofs=new Batch(),trim=new Batch();
  const gothicWindows=new Batch(),roundWindows=new Batch(),plainWindows=new Batch(),doors=new Batch(),glassRoof=new Batch();
  const town=new Batch(),college=collegeFootprints(geo);
  const mat=new T.MeshLambertMaterial({flatShading:true});
  const chimney=new Instances(new T.BoxGeometry(1,1,1),mat);
  let greenWallAngle=0;
  const scienceHill=buildScienceHill(scene,geo,hAt);
  const publicExterior=createCampusPublicExteriors(geo,hAt,{bricks,trim,roofs},scene);
  const facultyEastExterior=createFacultyEastExteriors(geo,hAt,{trim,roofs});
  const facultyHouseExterior=createFacultyHouseExteriors(geo,hAt,{bricks,trim,roofs,stone});
  const houseExterior=createCampusHouseExteriors(geo,hAt,{bricks,trim,roofs});
  const residenceExterior=createResidenceExteriors(geo,hAt,{bricks,trim,roofs,gothicWindows,roundWindows,plainWindows});
  for(const [index,b] of geo.buildings.entries()) {
    if(scienceHill.has(b))continue;
    const poly=b.poly.filter((p,i)=>!i||p[0]!==b.poly[0][0]||p[1]!==b.poly[0][1]);
    if(poly.length<3)continue;
    if(gardenPavilion(b,trim))continue;
    if(addServicesAndHousing(b,hAt,{trim,roofs}))continue;
    const [x0,z0,x1,z1]=extent(poly);
    const name=b.name||'', small=(x1-x0)*(z1-z0)<140;
    if(name==='Tower Court / Claflin Hall / Severance Hall'){
      addTowerCourt(scene,b,hAt,{bricks,stone,trim,roofs});continue;
    }
    if(name==='Green Hall and Founders Hall'){
      addGreenHall(scene,b,poly,hAt,{bricks,roofs,trim},roofMesh,geo.paths);continue;
    }
    if(name==='Jewett Arts Center'){
      addJewett(scene,b,hAt,{bricks,roofs,trim});continue;
    }
    if(name==='Whitin Observatory'&&addWhitinObservatory(scene,b,hAt))continue;
    if(name==='Davis Museum'&&addDavisMuseum(scene,b,hAt,{bricks,roofs,trim})){
      addCollinsTerrace(trim,hAt,scene);continue;
    }
    if(addSocietyExterior(scene,b,hAt,{bricks,trim}))continue;
    const modern=/science center|davis museum|jewett|campus center|sport|global flora|greenhouses|physical plant|services|parking facility|distribution/i.test(name);
    const gray=/chapel|munger|stone-davis|clapp library|billings|lake house/i.test(name);
    const ornate=/tower court|green hall|founders|pendleton|beebe|pomeroy|cazenove|shafer|chapel|stone-davis|alumnae|severance/i.test(name);
    const greenhouse=/global flora|greenhouses/i.test(name);
    const brickColors=['#a36751','#9b6050','#aa725a','#a06b58','#946451'];
    const stoneColors=['#989180','#999286','#968e82','#a69988'];
    const modernColors=['#a28d79','#bdad95','#aaa596','#aa8b74'];
    const wallColor=/tower court|claflin|severance/i.test(name)?'#985b47':/davis museum/i.test(name)?'#a36153':(gray?stoneColors:modern?modernColors:brickColors)[Math.floor(random()*(gray||modern?4:5))];
    const base=lowestGround(poly,hAt)-.3;
    const h=Math.max(3.8,Number(b.height)||(!small?11:5));
    const eaves=poly.reduce((sum,p)=>sum+hAt(...p),0)/poly.length+h;
    const chapel=name==='Houghton Chapel';
    if(chapel)addHoughtonSteeple(trim,roofs);
    const wall=gray?stone:modern?modernWall:bricks;
    const lakeside=index===lakesideStructureIndex;
    const survey=lakeside&&b.roofSurvey?lakesideRoofSurvey(b.roofSurvey):index===48&&b.roofSurvey?pendletonAtticSurvey(clearPendletonWestEnd(b.roofSurvey)):index===53&&b.roofSurvey?keohaneRoofSurvey(b.roofSurvey):b.roofSurvey,heightAtEave=surveyEaves(survey);
    const roofColor=modern?'#727a79':['#575e63','#63666e','#66685f','#555f65'][Math.floor(random()*4)];
    if(b===geo.buildings[15]){addWabanHouse(b,hAt,{trim,roofs,plainWindows});continue;}
    if(index===71&&addEastLodge(b,hAt,{stone,trim,roofs,plainWindows,doors}))continue;
    if(index===67)addClubWing(hAt,{bricks,roofs,trim});
    if(index===66)addStoneDavisDining(scene,hAt,{bricks,trim,roofs});
    if(residenceExterior(b)||houseExterior(b)||facultyEastExterior(b)||facultyHouseExterior(b)||publicExterior(b))continue;
    if(addWestonTerrace(b,geo.buildings,hAt,{trim,roofs}))continue;
    if(b===geo.buildings[whitinHouseIndex])continue; // The historical house and its successor garden switch together in world.js.
    if(addClappLibrary(scene,b,hAt,{trim,roofs}))continue;
    if(addHazardQuad(b,hAt,{bricks,trim,roofs,plainWindows,doors},scene))continue;
    if(addWangCampusCenter(scene,b,hAt,{trim,roofs,modernWall}))continue;
    // Three photographed timber outbuildings (footprints 288, 308 and 309) have their own module.
    if(addOutbuilding(index,b,hAt,{modernWall,trim,roofs,plainWindows,doors}))continue;
    if(!college.has(index)){addTownMassing(town,b,index,hAt);continue;}
    // Pendleton West is drawn with its footprint so the register owns its curtain wall.
    if(index===48){addPendletonQuadFront({bricks,trim,roofs,doors,plainWindows,wallColor,roofColor},hAt);addPendletonWestGable({bricks,trim,roofs,plainWindows,wallColor,roofColor},hAt);addPendletonWestEnd(scene,{bricks,trim,roofs,wallColor},hAt);addPendletonWest(scene,hAt,{trim,roofs,bricks});addPendletonNorthAttics({bricks,trim,roofs,plainWindows,wallColor,roofColor});}
    const finishKeohane=beginKeohaneCourt(b,hAt,{modernWall,trim,plainWindows,doors,bricks,roofs},survey);
    const peaceFloor=chapel?peacePlazaThreshold(hAt):null;
    if(survey)addSurveyWalls(wall,trim,survey,base,chapel?'#e7e2cd':wallColor,modern?'#a4a29a':'#aaa08f',
      chapel?(a,b)=>cutPeacePlazaWall(a,b,wall,trim,base,'#e7e2cd',peaceFloor):
      index===53?(p,q)=>keohaneCladding(p,q,{wall,trim},base,poly):null);
    let longest=0, longestSide=null;
    const floors=Math.max(1,Math.round((h-1.5)/(modern?4.2:3.65)));
    const rise=(h-1.1)/floors,glazing=Math.max(1.2,Math.min(3.2,rise-1.1)),width=modern?2.75:1.54;
    // A surveyed split in the straight east wing lands exactly on the footway
    // endpoint. Treat the two collinear wall segments as a single facade so
    // the doorway spans their seam and its window grid shares one floor datum.
    const facadePoly=index===48?poly.filter(p=>!isPendletonQuadDoor(...p)):poly;
    const rings=[facadePoly,...b.holes??[]],crest=Math.max(...poly.map(p=>hAt(...p)));
    const entrances=entranceSites(index).map(p=>nearestFace(rings,...p)).filter(site=>site.distance<=3);
    const formerChemistryDoor=index===48?nearestFace(rings,...pendletonChemistryArch):null;
    for(const ring of rings){
      const signed=ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0)*(ring===facadePoly?1:-1);
      for(let i=0;i<ring.length;i++) {
        const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
        const len=Math.hypot(dx,dz);if(len<.1)continue;
        const ux=dx/len,uz=dz/len,nx=uz*Math.sign(signed),nz=-ux*Math.sign(signed);
        const vert=(t,y,d=0)=>[a[0]+ux*t+nx*d,y,a[1]+uz*t+nz*d];
        const rect=(batch,l,r,y0,y1,color,d=0,uv=undefined)=>batch.quad(vert(l,y0,d),vert(r,y0,d),vert(r,y1,d),vert(l,y1,d),color,uv);
        if(!survey){
          rect(wall,0,len,base,eaves,wallColor,0,[[0,0],[len/3.5,0],[len/3.5,(eaves-base)/3.5],[0,(eaves-base)/3.5]]);
          rect(trim,0,len,eaves-.32,eaves+.05,modern?'#b0a898':'#a99f8c',.05);
        }
        if(ring===facadePoly&&len>longest) {longest=len;longestSide={vert,rect,ux,uz,nx,nz,len};}
        const groundAt=t=>hAt(a[0]+ux*t,a[1]+uz*t),topAt=t=>heightAtEave(a[0]+ux*t,a[1]+uz*t,eaves);
        if(chapel&&ring===facadePoly&&(i===3||i===4)){
          if(i===4)addPeacePlazaDoor(trim,doors,peaceFloor);
          addHoughtonPeaceFlank(trim,i,{vert,rect,len},peaceFloor);
          continue;
        }
        if(chapel&&ring===facadePoly&&(i===0||i===10)){
          addHoughtonNaveSide(i,{vert,rect,len},{trim,gothicWindows},hAt);
          continue;
        }
        if(chapel&&ring===facadePoly&&i===9){
          addHoughtonTransept({vert,rect,len},{trim,gothicWindows},hAt);
          continue;
        }
        if(chapel&&ring===facadePoly&&houghtonApproaches[i]){
          addHoughtonEntrance({vert,rect,len,threshold:houghtonApproaches[i].rows[0][1],top:topAt,trim});
          continue;
        }
        // The original straight and angled Quad facades have a photographed
        // window and entrance layout. The low east wing keeps its own doorway.
        if(index===48&&ring===facadePoly&&i===7){
          addPendletonWestLobby({trim,plainWindows,doors},vert,groundAt);
          continue;
        }
        const quadFront=index===48&&ring===facadePoly&&i>=8&&i<=10;
        if(quadFront&&i<10){
          if(formerChemistryDoor?.edge===i){
            const t=formerChemistryDoor.t;
            addPendletonChemistryArch(scene,trim,(u,y,d)=>vert(u,y,d+.19),t,groundAt(t));
          }
          continue;
        }
        const arrivals=entrances.filter(site=>site.ring===ring&&site.edge===i).map(site=>site.t);
        const face=planFace({len,count:Math.floor(len/(modern?3.9:4.65)),width,rise,glazing,floors,ground:groundAt,top:topAt,shared:crest,doors:arrivals});
        // A door stands at each mapped entrance, at grade, where the wall is tall enough.
        const openings=[];
        for(const t of arrivals) {
          const y=groundAt(t)-.03,head=Math.min(y+3.25,Math.min(topAt(t-1.05),topAt(t),topAt(t+1.05))-.2);
          if(t<1.25||t>len-1.25||head-y<2.3)continue;
          if(index===48&&isPendletonQuadDoor(a[0]+ux*t,a[1]+uz*t))addPendletonQuadDoor(scene,{trim,doors},vert,t,groundAt(t),hAt);
          else rect(doors,t-1.05,t+1.05,y,head,0xffffff,.075);
          openings.push(t);
        }
        if(formerChemistryDoor?.ring===ring&&formerChemistryDoor.edge===i){
          const t=formerChemistryDoor.t;
          addPendletonChemistryArch(scene,trim,vert,t,groundAt(t));openings.push(t);
        }
        openings.sort((m,n)=>m-n);
        if(ornate&&face.band) {
          // The pale course runs under the ground-floor sills and stops at each door.
          const y=face.datum+sillHeight;let from=0;
          for(const t of openings){if(t-1.2>from)rect(trim,from,t-1.2,y-.2,y,'#b5aa93',.04);from=t+1.2;}
          if(from<len)rect(trim,from,len,y-.2,y,'#b5aa93',.04);
        }
        const blind=index===53&&ring===facadePoly&&keohaneBlindWalls.has(i);
        if(index===53&&ring===facadePoly)addKeohaneFront(i,{vert,len,groundAt,ground:hAt},{trim,bricks,roofs,doors,plainWindows});
        // Pendleton's photographed east gable takes its own column of windows.
        const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.2;
        if(index===48&&ring===facadePoly&&near(a,pendletonEastGable.a)&&near(b,pendletonEastGable.b)){addPendletonEastGable({trim,plainWindows,bricks:wall,wallColor},vert,hAt);continue;}
        // Its north wing's west face takes the two columns the 3D mesh shows, on the generic rows.
        // The terrace face of its low west block is drawn in pendleton-west.js.
        if(index===48&&ring===facadePoly&&near(a,pendletonTerraceWall.a)&&near(b,pendletonTerraceWall.b))continue;
        if(index===48&&ring===facadePoly&&near(a,pendletonWestWing.a)&&near(b,pendletonWestWing.b)){
          addPendletonWestWing({trim,plainWindows},vert,hAt,Array.from({length:face.storeys},(_,f)=>face.datum+rise*f+sillHeight),glazing);continue;}
        if(!blind)for(let f=0;f<face.storeys;f++)for(const t of face.bays) {
          if(quadFront&&i===10&&t<7.6)continue;
          if(!f&&openings.some(o=>Math.abs(o-t)<1.35+width/2))continue;
          const y=face.datum+rise*f+sillHeight;
          const sill=seatedSill(hAt,y,y+glazing,vert(t-width/2,y),vert(t+width/2,y)),v=(sill-y)/glazing;
          if(sill===null)continue;
          if(index===48){addPendletonCasement({trim,plainWindows},vert,t,width,sill,y+glazing);continue;}
          rect(ornate?gothicWindows:plainWindows,t-width/2,t+width/2,sill,y+glazing,0xffffff,.075,[[0,v],[1,v],[1,1],[0,1]]);
        }
      }
    }
    if(lakeside)addLakesideWing(poly,hAt,{wall,trim,roofs},wallColor,roofColor);
    // Houghton's side chambers are slate; the rest of the chapel roof is red.
    if(survey&&chapel){
      const {chapel:red,slate}=splitHoughtonSlate(survey);
      addSurveyRoof(roofs,red,'#a46961',{wall,color:'#e7e2cd'});
      addSurveyRoof(roofs,slate,'#5f6670',{wall,color:'#e7e2cd'});
    }else if(survey)addSurveyRoof(greenhouse?glassRoof:roofs,survey,greenhouse?'#adc5bd':roofColor,greenhouse||lakeside?null:{wall,color:index===53?keohaneCladdingColor:wallColor});
    else if(greenhouse) roofMesh(poly,b.holes||[],eaves+.06,.7,glassRoof,'#adc5bd');
    else roofMesh(poly,b.holes||[],eaves+.06,modern?0:1,roofs,roofColor);
    // Measured upper roof footprints capture raised gallery volumes.
    for(const upper of (survey?[]:b.volumes||[])) {
      const top=upper.roofY??(eaves-h+upper.height);
      if(top<=eaves+.1||upper.poly.length<3)continue;
      for(let i=0;i<upper.poly.length;i++) {
        const a=upper.poly[i],q=upper.poly[(i+1)%upper.poly.length];
        const w=Math.hypot(q[0]-a[0],q[1]-a[1])/3.5,v=(top-eaves)/3.5;
        bricks.quad([a[0],eaves,a[1]],[q[0],eaves,q[1]],[q[0],top,q[1]],[a[0],top,a[1]],wallColor,[[0,0],[w,0],[w,v],[0,v]]);
      }
      roofMesh(upper.poly,[],top,0,roofs,roofColor);
    }
    if(!longestSide)continue;
    const {vert,rect,ux,uz,nx,nz,len}=longestSide;
    if(/green hall|founders/i.test(name))greenWallAngle=Math.atan2(-uz,ux);
    if(!survey && ornate && len>16) {
      const count=Math.max(1,Math.floor(len/19));
      for(let j=0;j<count;j++) {
        const mid=(j+.5)*len/count,w=4.2,top=eaves+4;
        const a=vert(mid-w,eaves+.04,.045),b=vert(mid+w,eaves+.04,.045),peak=vert(mid,top,.045);
        wall.tri(a,b,peak,wallColor,[[0,0],[2.4,0],[1.2,1.2]]);
        const inner=vert(mid,top,-4.8);
        roofs.tri(a,peak,inner,roofColor);roofs.tri(b,peak,inner,roofColor);
        rect(gothicWindows,mid-.65,mid+.65,eaves+.15,eaves+2.15,0xffffff,.07);
      }
    }
    if(!survey&&!modern&&!small&&len>15) {
      const [x,y,z]=vert(Math.min(9,len/3),eaves+3.8,-3.1);
      chimney.add(x,y,z,1.65,5.6,1.1,wallColor,Math.atan2(-uz,ux));chimney.add(x,y+2.7,z,1.82,.42,1.3,'#a99e8c',Math.atan2(-uz,ux));
    }

    finishKeohane?.();
  }
  bricks.mesh(scene,texture('brick'));stone.mesh(scene,texture('stone'));modernWall.mesh(scene);trim.mesh(scene);
  for(const [batch,kind] of [[gothicWindows,'arched'],[roundWindows,'round'],[plainWindows,'plain'],[doors,'door']]) {
    const mesh=batch.mesh(scene,pane(kind));if(mesh){mesh.material.alphaTest=.45;mesh.material.needsUpdate=true;}
  }
  const massing=town.mesh(scene);if(massing)massing.name='Town massing';
  for(const mesh of [roofs.mesh(scene,texture('roof')),glassRoof.mesh(scene,texture('glass')),massing]) {
    if(mesh)mesh.userData.walkableRoof=true;
  }
  chimney.mesh(scene);
  const site=geo.landmarks.find(l=>l.id==='galen-stone-tower')||{x:14,z:27};
  const tower=makeTower();tower.position.set(site.x,hAt(site.x,site.z)-.5,site.z);tower.rotation.y=site.rotationY??greenWallAngle;scene.add(tower);
  return tower;
}
