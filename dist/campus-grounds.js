import {clippedCrown} from './landscape-grounds.js';
import {acornsLawnApproach,acornsStairPoint,acornsTerrace} from './acorns-lakeside-site.js';
import {casaPorch,casaReturn} from './residence-projections-site.js';
import {addEntranceAprons} from './entrance-aprons.js';
import {batesApproachPoint} from './bates-courtyard-site.js';
import {chapelDellBlend,chapelDellPaving,chapelDellTree} from './chapel-dell-site.js';
import {alumnaeNorthPlanting} from './alumnae-north-site.js';
import {addChildrensWalk,isChildrensWalkEnd} from './childrens-center-porch-site.js';
import {hayTerraceTrees} from './hay-amphitheater.js';
import {hayHardscape} from './hay-amphitheater-site.js';
import {addPeacePlaza,peacePlazaPaving,peacePlazaPlans,peacePlazaShrubs} from './houghton-peace-plaza.js';
import {addChapelWestRail} from './houghton-west-stair.js';
import {ridgewayPaving} from './ridgeway-entry-site.js';
import {lakeHouseEntryBounds,lakeHouseEntryPlan,lakeHousePaving} from './lake-house-entry-site.js';
import {lakeHouseEastPlanting} from './lake-house-east-site.js';
import {insteadPlanting} from './instead-porch-site.js';
import {joinPaving,outsidePaving,stripeOnPaving} from './paving-junction.js';
import {addDriveJunctions,greenApproach,towerCourtLoop} from './drive-paving.js';
import {clappApronFaces,clappApproachHeight} from './library-and-sculpture.js';
import {jewettUpperPaving,jewettLandingHeight,onJewettLanding} from './jewett-stair-site.js';
import {addClubBanksidePlants,addClubCrossing,clubStoneTexture} from './college-club-exterior.js';
import {addClubTerrace,clubTerraceCore} from './club-terrace-site.js';
import {addDistributionFront} from './distribution-front-site.js';
import {longfellowUnderstory,longfellowUnderstoryFoliage,longfellowGroundcover} from './longfellow-fountain-planting.js';
import {keohaneDoorTree,keohanePlanterHeight} from './keohane-door-site.js';
import {onFloraPaving,createFloraCourt} from './global-flora-site.js';
import {atGreenSideSteps} from './green-side-steps.js';
import {fitBenches,addPathBench} from './path-benches.js';
import {greenQuadPlanting,onGreenQuadEntry} from './green-quad-entry.js';
import {clubApproachLamp,clubBridgeTree,clubBridgeWay} from './college-club-site.js';
import {addLakesidePlanting,addSpoonholder} from './lakeside-scenery.js';
import {spoonholderLayouts} from './lakeside-sites.js';
import {towerBankTrail,towerBankWeight} from './tower-court-bank.js';
import {onSlaterBench} from './slater-entry-site.js';
import {addValleyPlanting} from './valley-planting.js';
import {wangNorthHeight,wangNorthPaving,wangNorthPlanting} from './wang-north-entry.js';
import {wangApproachHeight,wangDeck} from './campus-passages.js';
import {addButlerDocks} from './butler-docks.js';
import {schneiderEntryWalks,schneiderEntryPlanting,schneiderEntryTrees} from './schneider-entry-site.js';
import {continuingEducationWalk} from './continuing-education-site.js';
import {addQuadForecourts,quadForecourtHeight,shaferBayPlanting} from './quad-forecourts.js';
import {shaferQuadWalk} from './quad-plan.js';
import {campusWays} from './campus-ways.js';
import {addDavisAccessWalk,davisAccessPaving} from './davis-access-walk.js';
import {davisBedRoot,davisIslandTrees,davisPlazaPaving} from './davis-plaza-site.js';
import {addDavisReturnClimber} from './davis-plaza-planting.js';
import * as T from './vendor/three.module.min.js';
import {addBotanicPlanting} from './botanic-planting.js';
import {addCampusPlanting} from './campus-planting.js';
import {addFoundersWestStair} from './founders-west-stair-mesh.js';
import {foundersWestRibbon,foundersWestRibbonMask} from './founders-west-stair.js';
import {greenDriveAprons} from './green-drive.js';
import {addHarrisStair} from './harris-stair-mesh.js';
import {createHarrisStair,harrisStairRibbon,harrisStairPaving,harrisLowerPlanting} from './harris-stair.js';
import {mungerRearWalk,mungerDoorWalk} from './munger-court.js';
import {addCampusStairs,stairWalkCuts,campusStairPaving,houghtonPaving,onHoughtonPaving} from './campus-stairs.js';
import {createPavementSurface,kerb,roadLift,walkLift} from './path-surface.js';
import {endJoins,joinPeak,joinTaper} from './path-joins.js';
import {fitRibbon} from './ribbon-fit.js';
import {boardwalkPlanks,clearHalfWidth,driveColor,pathFactsFor,pathLook,postInWalk,roadKinds as roads,softVerge,surfaceLooks} from './path-look.js';
import {parkingAt,parkingColor,parkingEdge,parkingFaces} from './parking.js';
import {addCampusLamps,beebeRoadLamp} from './campus-lamps.js';
import {lanternSites} from './lantern-sites.js';
import {roomBuildings} from './room-buildings.js';
import {exteriorViews} from './exterior-views.js';
import {modeledEntrances} from './modeled-entrances.js';
import {pendletonEastFootway} from './pendleton-site.js';
import {addCampusFixtures} from './campus-fixtures.js';
import { addSurveyTree, fitInferredStem, stemRadius, seasonalFoliage } from './survey-trees.js';
import {evergreenAt} from './evergreen-mask.js';
import {foliageAt,groundSeason} from './season.js';
import {createTreeFoliage,treeBlendWidth} from './tree-foliage.js';
import {addBeebeFoundationPlanting} from './beebe-pavilion.js';
import {beebeRoadPlanting,beebeRoadTrees} from './beebe-road-site.js';
import {addBeebeRoadGround} from './beebe-road-exterior.js';
import {addClassroomOak,classroomOak,classroomOakRow} from './classroom-oak.js';
import {harrisPlanting,harrisShrubs,harrisStoneSeat} from './harris-courtyard.js';
import {createKaoCourt,kaoVergeShrubs,kaoVergeTrees} from './kao-site.js';
import {simpsonPorchPaving,simpsonStairPlan} from './simpson-porch-site.js';
import {mungerNorthHedges} from './munger-north-entry.js';
import {limitTreeInstances} from './tree-instance-culling.js';
import { Batch, Grid, Instances, contains, foot, seeded, triangles } from './landscape-kit.js';

const onDriveApron=(x,z)=>x>22&&x<87&&z> -40&&z<73&&greenDriveAprons.some(poly=>contains(poly,x,z));
// Keep the existing mapped ribbon wherever it projects outside the stone
// aprons, including when its centerline runs inside an apron.
function outsideHoughton(points) {
  let pieces=[points];
  for(const ring of [...houghtonPaving,...peacePlazaPlans])pieces=pieces.flatMap(piece=>outsidePaving(piece,ring));
  return pieces;
}
function scatterShade() {
  const cv=document.createElement('canvas');cv.width=cv.height=64;
  const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(30,46,34,.30)');g.addColorStop(.52,'rgba(30,46,34,.19)');g.addColorStop(1,'rgba(30,45,32,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
  return new Instances(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat);
}

// Every doorway the planting keeps clear of, as [door, arrival]: each building's own door, the
// doors modelled on its walls (Pendleton's three Quad doors among them) and the doors its
// exterior views look at. Nothing is planted across any of them or on the walk up to it.
export const plantingDoorways=[...roomBuildings.map(({door,arrival})=>[door,arrival]),
  ...modeledEntrances.map(({door,arrival})=>[door,arrival]),
  [acornsStairPoint(acornsTerrace.front),acornsStairPoint(acornsTerrace.stairEnd)],
  acornsLawnApproach,
  [casaPorch.point(casaReturn.start,casaReturn.width/2),casaPorch.point(casaReturn.end,casaReturn.width/2)],
  ...Object.values(exteriorViews).filter(v=>v.buildingId).map(v=>[v.target,v.arrival])];
export function makeGrounds(scene,geo,hAt,isSolid,isWet,bridgeHeight,pavedAt,landHeight=hAt) {
  const rng=seeded(16237),pathGrid=new Grid();
  const clubMasonry=new Batch(),walks=new Batch(),trails=new Batch(),highways=new Batch().part('pavement'),paint=new Batch();
  const paths=[],props=[],ends=[],surface=createPavementSurface();
  const forecourt=clappApronFaces(landHeight).map(face=>({face,priority:3,way:'clapp'}));
  addBeebeRoadGround(walks,paint,surface,landHeight,forecourt);
  addDriveJunctions(forecourt,highways,landHeight);
  addEntranceAprons(geo,landHeight,forecourt,walks,highways);
  // The mapped walk continues across the court for directions. End its
  // paving at the edge of the actual gravel, with no extra lift on top.
  for(const face of createFloraCourt(landHeight).faces)
    forecourt.push({face,priority:3,way:'flora'});
  // The railed approach at Kao crosses the existing footway.
  for(const face of createKaoCourt(landHeight).faces)
    forecourt.push({face,priority:3,way:'kao'});
  // Cut the shore trail at the full outline of each platform, so the
  // raised dirt and the tapered verge cannot poke through the planks.
  // The last half metre of the path meets the first board at its level.
  for(const {a,point,half,polygon} of spoonholderLayouts(geo.paths)){
    const y=hAt(...a)+walkLift;
    const front=polygon.map(([x,z])=>[x,y,z]);
    const back=v=>{const [x,z]=point(-.5,v);return [x,hAt(x,z)+walkLift,z];};
    forecourt.push({face:front,way:a,priority:3},
      {face:[front[0],front[3],back(half),back(-half)],way:a,priority:3,batch:trails,
        apron:true,color:surfaceLooks.unpaved.color});
  }
  // Trim the concrete garden walk against the top of the actual stair.
  // addHarrisStair owns these slabs, including their vertical faces.
  for(const {face,i} of createHarrisStair(landHeight).slabs)if(i===-1)
    forecourt.push({face,way:'harris',priority:3});
  // The raised court owns the overlap with the loop. Its deck and curb
  // use the very same section as the visible approach and visitor footing.
  const bates=(u,v)=>batesApproachPoint(u/14,v/24,landHeight);
  for(let v=0;v<24;v++)for(let u=0;u<14;u++){
    const face=[bates(u,v),bates(u,v+1),bates(u+1,v+1),bates(u+1,v)];
    forecourt.push({face,way:'bates',priority:3,batch:highways,apron:true,color:'#a19f99'});
  }
  const hasPaving=(x,z)=>pavedAt?.(x,z)||campusStairPaving(x,z);
  const facts=pathFactsFor(geo.paths),narrowed=[];
  const inTheWay=(x,z)=>hasPaving(x,z)||onGreenQuadEntry(x,z)||isSolid(x,z,0);
  // Every way's width first: two ways that meet end to end share one edge at their node.
  // A service line into a drawn yard stops at the yard's edge (dist/service-courts.js).
  const ways=campusWays(geo).map(p=>{
    const look=pathLook(p,facts.get(p)),{points}=p,last=points.length-1,bankTrail=towerBankTrail(p);
    // A lamp post already standing where the wider pavement would reach keeps the walk as mapped.
    const lampInWalk=look.width>look.mapped&&postInWalk(points,look.width,lanternSites);
    // Jewett's widened walk would extend across the stair retaining face.
    // Keep its original width even when the adjacent lamp moves away.
    const stairEdge=p.kind==='footway'&&points.some(([x,z])=>x===-80.5&&z===-26.4);
    const width=lampInWalk||stairEdge?look.mapped:look.width,way={p,look,width,points,pinched:false};
    if(lampInWalk)narrowed.push({path:p,lamp:true});
    // The mapped half-width wherever the measured one would meet a stair, a doorstep or a wall.
    way.clear=(a,b,t,len)=>{
      // The lower Tower Court bank trail narrows as it climbs the bank.
      if(bankTrail==='lower')return width/2-.3*towerBankWeight(a[0]+(b[0]-a[0])*t);
      if(width<=look.mapped)return width/2;
      const half=clearHalfWidth(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/len,(b[1]-a[1])/len,look.mapped,width,kerb,inTheWay);
      if(half<width/2)way.pinched=true;
      return half;
    };
    const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    way.half=[way.clear(points[0],points[1],0,span(points[0],points[1])),way.clear(points[last-1],points[last],1,span(points[last-1],points[last]))];
    // A deck, a courtyard walk and the two modelled crossings were built with square ends.
    way.kind=look.boardwalk||look.spoonholder||look.gardenWalk||p.osmWay===clubBridgeWay?null:look.road?'road':'walk';
    return way;
  });
  const joins=endJoins(ways);
  // Short, unsurveyed road crossings can leave a sliver of default tan
  // on a concrete sidewalk or island. Match each end independently.
  const roadNodes=new Set(),concreteNodes=new Set();
  for(const {look,points} of ways){
    const nodes=look.road?roadNodes:look.surface==='concrete'?concreteNodes:null;
    if(nodes)for(const p of points)nodes.add(p.join());
  }
  const westonAbutments=new Map();
  for(const {p} of ways)if(p.bridge&&(p.osmWay===9335328||p.osmWay===851927578)&&p.deckElevation!=null){
    for(const end of [p.points[0],p.points.at(-1)])westonAbutments.set(end.join(),p.deckElevation);
  }
  // Where two ways' ribbons overlap, at a node or along a shared stretch. Drawn separately on the
  // terrain at almost one height, they cut through each other in jagged slivers.
  // Neighbouring ribbons must also be clipped when the only other surface
  // is a custom apron. Register every face by its bounds, including the curb.
  // Keep the upper walk on the bank even where the mapped ribbon
  // crosses the edge of a deep stair cut. The stair has its own footing.
  const walkCuts=[...stairWalkCuts,
    {ring:mungerRearWalk,joinHeight:(ground,x,z)=>ground(x,z)+.052},
    {ring:mungerDoorWalk,joinHeight:(ground,x,z)=>ground(x,z)+.04}];
  for(const {ring,joinHeight} of walkCuts)
    forecourt.push({face:ring.map(([x,z])=>[x,0,z]),priority:3,way:'stair',joinHeight});
  // Trim the College Road approach at the ramp threshold. Only use
  // the first metre as an apron, leaving the underpass farther on clear.
  const [startRamp,nextRamp]=wangDeck;
  const rampLip=startRamp.map((a,i)=>{
    const b=nextRamp[i],length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    return a.map((v,k)=>v+(b[k]-v)/length);
  });
  forecourt.push({face:[...startRamp,...rampLip.reverse()],way:'wang-entry',priority:3});
  const apronGrid=new Grid(8);
  for(const {face,batch,way} of forecourt)if(batch||way==='flora'||way==='kao'||way==='stair'||way==='wang-entry'){
    const xs=face.map(p=>p[0]),zs=face.map(p=>p[2]);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    apronGrid.add({x0,x1,z0,z1},[x0-12,z0-12,x1+12,z1+12]);
  }
  const ribbons=new Grid(8);
  for(const way of ways){const {points}=way.p,half=(way.look.profile?.reach??way.width/2)+kerb;
    for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];
      ribbons.add({a,b,half,way},[Math.min(a[0],b[0])-half-12,Math.min(a[1],b[1])-half-12,Math.max(a[0],b[0])+half+12,Math.max(a[1],b[1])+half+12]);}}
  const nearJunction=(way,x,z,reach)=>apronGrid.at(x,z).some(b=>
    x+reach>=b.x0&&x-reach<=b.x1&&z+reach>=b.z0&&z-reach<=b.z1)||ribbons.at(x,z).some(s=>{
    if(s.way===way)return false;const q=foot(x,z,s.a,s.b);return Math.hypot(q[0]-x,q[1]-z)<reach+s.half;});
  for(const [index,way] of ways.entries()) {
    const {p,look,width,clear,kind}=way,[from,to]=joins[index],last=p.points.length-1;
    const {road,carriage,collegeRoad,gardenWalk,boardwalk,spoonholder,color,soft}=look,harrisSteps=harrisStairRibbon(p);
    const {profile}=look,towerLoop=towerCourtLoop(p);
    const schneiderWalk=schneiderEntryWalks.includes(p),bankTrail=towerBankTrail(p);
    const valleyFootway=p.kind==='footway'&&(p.osmWay===43840586||p.points.some(([x,z])=>x===-370.2&&z===-20.1));
    const unpaved=soft||boardwalk||spoonholder||p.kind==='track'||p.name?.includes('Waban');
    const sheltered=p.greenDrive&&p.tunnel==='building_passage';
    const batch=sheltered?highways.part('sheltered'):road?highways:unpaved?trails:walks;
    // Join successive sides with a bisector to keep the pavement continuous at bends,
    // and across the node where this way meets the next one end to end. Square to the chord, a
    // right-angled bend was pinched to 0.71 of its width: from 30° on, the bisector is lengthened to
    // keep the full width round the corner, to at most twice the half-width at a hairpin. The slab
    // walks, whose joints are drawn straight across each piece, keep the chord and their own pieces.
    const jointed=gardenWalk||p.points.some((q,i)=>i>0&&chapelDellPaving(p,p.points[i-1],q)?.flagstone);
    const across=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);return len<.1?null:[dz/len,-dx/len];};
    const normals=p.points.map((point,i)=>{
      const a=p.points[i-1]??from?.beyond??point,b=p.points[i+1]??to?.beyond??point;
      const before=across(a,point),after=across(point,b),dx=b[0]-a[0],dz=b[1]-a[1],chord=Math.hypot(dx,dz)||1;
      // A gentle bend, under 30°, narrows by under 4%.
      if(jointed||!before||!after||before[0]*after[0]+before[1]*after[1]>Math.cos(Math.PI/6))return [dz/chord,-dx/chord];
      const nx=before[0]+after[0],nz=before[1]+after[1],len=Math.hypot(nx,nz);
      if(len<1e-6)return before;
      const stretch=1/Math.max(.5,(nx*before[0]+nz*before[1])/len);
      return [nx/len*stretch,nz/len*stretch];
    });
    // How many pieces across, and where each stretch is cut along, for the pavement to keep over a
    // crowned or cresting ground (dist/ribbon-fit.js). Leave extra clearance on walks.
    // Decks, the boardwalk, the slab walks and the hand-built crossings keep their own pieces.
    const fitted=p.bridge||boardwalk||spoonholder||harrisSteps||jointed||p.osmWay===clubBridgeWay?null:fitRibbon(p.points,normals,width/2,landHeight,{profile,road,tolerance:road?roadLift-.025:walkLift-.04});
    const begin=westonAbutments.get(p.points[0].join()),end=westonAbutments.get(p.points[last].join());
    const weston=begin!=null||end!=null;
    const columns=weston&&!p.bridge?Math.max(6,fitted.columns):fitted?.columns??1;
    let run=0;
    for(let i=1;i<=last;i++){const len=Math.hypot(p.points[i][0]-p.points[i-1][0],p.points[i][1]-p.points[i-1][1]);if(len>=.1)run+=len;}
    const peak=profile?null:joinPeak(from,to,width/2,run);
    const crossing=p.kind==='footway'&&!p.bridge&&!p.aerialWalk&&!look.surface&&last===2&&roadNodes.has(p.points[1].join());
    const halfAt=(a,b,t,len)=>{
      const s=distance+len*t,own=profile?profile.at(s).half:width/2;
      const half=Math.min(joinTaper(from,own,s,peak??run),joinTaper(to,own,run-s,run-(peak??0)));
      return profile?half:Math.min(clear(a,b,t,len),half);
    };
    // An unpaved edge wanders a little, as worn ground does.
    const verge=s=>bankTrail?softVerge*(.72+.13*Math.sin(s*.49)+.07*Math.sin(s*1.2)):
      softVerge*(.72+.28*Math.sin(s*.83)+.16*Math.sin(s*2.17+1.3));
    let distance=0,nextProp=20+rng()*70;
    for(let i=1;i<p.points.length;i++) {
      const a=p.points[i-1],b=p.points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.1)continue;
      const box=[Math.min(a[0],b[0])-width-3,Math.min(a[1],b[1])-width-3,Math.max(a[0],b[0])+width+3,Math.max(a[1],b[1])+width+3];
      const seg={a,b,width,road};
      if(profile){seg.profile=profile;seg.start=distance;}
      pathGrid.add(seg,box);paths.push(seg);
      if(isChildrensWalkEnd(a,b)){
        addChildrensWalk(walks,surface,landHeight);
        continue;
      }
      const upperSteps=gardenWalk&&((a[0]===42.3&&b[0]===45)||(a[0]===45&&b[0]===43.3));
      if(harrisSteps||upperSteps)continue;
      const westSteps=foundersWestRibbon(a,b);
      const dellPaving=chapelDellPaving(p,a,b),flagstone=dellPaving?.flagstone;
      if(p.osmWay===clubBridgeWay){
        if(i===1)addClubCrossing(walks,clubMasonry,surface,hAt);
        continue;
      }
      if(spoonholder){
        addSpoonholder(trails,surface,p,hAt);
        continue;
      }
      const angle=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
      const beebeJoin=collegeRoad&&Math.hypot(a[0]+235.5,a[1]+171.3)<34;
      const abutment=(t)=>i===1&&begin!=null?{y:begin,d:t*len}:
        i===last&&end!=null?{y:end,d:(1-t)*len}:null;
      // The west end of this walk opens directly onto grass. Ease the
      // 14.5 cm pavement lift down over the last two metres.
      const westEnd=p.kind==='footway'&&i===1&&a[0]===-341.6&&a[1]===-191.2;
      const cross=(t,offset,dy)=>{
        if(westEnd)dy*=.12+.88*Math.min(1,t*len/2);
        if(profile)offset+=profile.at(distance+len*t).offset;
        const nx=T.MathUtils.lerp(normals[i-1][0],normals[i][0],t),nz=T.MathUtils.lerp(normals[i-1][1],normals[i][1],t);
        const x=T.MathUtils.lerp(a[0],b[0],t)+nx*offset,z=T.MathUtils.lerp(a[1],b[1],t)+nz*offset;
        // A measured road or walk over the railway keeps its own level
        // through the abutments, even where the two deck footprints overlap.
        if(p.bridge&&(p.osmWay===9335328||p.osmWay===851927578)&&p.deckElevation!=null)
          return [x,p.deckElevation+dy,z];
        if(weston){
          const tie=abutment(t);
          if(tie&&tie.d<3){
            // Both corners of this mitre are also corners of the deck.
            // Over the next three metres ease back onto the graded bank.
            const w=tie.d/3,base=tie.y+(landHeight(x,z)-tie.y)*w*w*(3-2*w);
            return [x,base+dy,z];
          }
        }
        if(beebeJoin||road&&(lakeHousePaving(x,z)||simpsonPorchPaving(x,z)))return [x,landHeight(x,z)+dy,z];
        const deck=p.bridge?bridgeHeight?.(x,z,.5):null;
        const shaferApron=p===shaferQuadWalk?quadForecourtHeight(x,z):null;
        if(shaferApron!==null)return [x,shaferApron-.01,z];
        const onChapel=onHoughtonPaving(x,z)||peacePlazaPaving(x,z);
        const onJewett=onJewettLanding(x,z);
        // The lower Wang walk continues under the elevated north deck.
        // Only the apron at the top of the bank replaces ground pavement.
        if(!road&&wangNorthHeight(x,z)!==null)return [x,landHeight(x,z)+dy,z];
        // Ridgeway’s separate paved approach tapers into the existing road surface.
        const base=p===continuingEducationWalk||onChapel||harrisStairPaving(x,z)||westSteps||road&&(ridgewayPaving(x,z)||lakeHousePaving(x,z)||simpsonPorchPaving(x,z))?landHeight(x,z):onJewett?landHeight(x,z)-.20:hAt(x,z);
        return [x,(deck??base)+(!onChapel&&hasPaving(x,z)?-.30:dy),z];
      };
      const meetsStair=hasPaving(...a)||hasPaving(...b)||hasPaving((a[0]+b[0])/2,(a[1]+b[1])/2);
      const onBank=bankTrail&&Math.max(a[0],b[0])>-390&&Math.min(a[0],b[0])< -259;
      // The footway to Pendleton East's door crosses the edge of its graded landing, where 4 m
      // stations would cut the chord under the lawn's shoulder.
      // The footway ending east of Green climbs a narrow verge beside the drive.
      const greenVerge=p.kind==='footway'&&(b[0]===73.9&&b[1]===5.6||b[0]===42.3&&b[1]===-4.4);
      // Steep cross-slopes at the brick wall and on the diagonal by
      // Founders can expose a ridge between two projected joints.
      const jewettBank=b[0]===-80.5&&b[1]===-26.4;
      const foundersBank=p.osmWay===479430734&&b[1]===68.6;
      const fineWalk=westEnd||greenVerge||jewettBank||foundersBank||onBank||valleyFootway||onSlaterBench(p,a,b)||p.osmWay===pendletonEastFootway;
      const spacing=greenVerge||jewettBank ? .35 : towerLoop||beebeJoin||weston?1:flagstone&&Math.max(a[1],b[1])>=105.7?.72:boardwalk?.235:westSteps||meetsStair?.4:schneiderWalk?.75:fineWalk?1:gardenWalk?1.55:4;
      // A slab may need several supporting faces on a bank. Only paint
      // a joint at a slab boundary, regardless of the number of faces.
      const slabs=Math.ceil(len/1.55);
      const piecesPerSlab=gardenWalk?Math.ceil(len/slabs/spacing):1;
      const steps=gardenWalk?slabs*piecesPerSlab:Math.max(1,Math.ceil(len/spacing));
      const cuts=spacing===4&&fitted?fitted.cuts[i-1]:Array.from({length:steps+1},(_,j)=>j/steps);
      if(peak!==null&&peak>distance&&peak<distance+len){
        const t=(peak-distance)/len;
        if(!cuts.some(u=>Math.abs(t-u)<1e-6))cuts.splice(cuts.findIndex(u=>u>t),0,t);
      }
      const n=cuts.length-1;
      const concreteEnd=crossing&&len<6&&concreteNodes.has((i===1?a:b).join());
      for(let j=0;j<n;j++) {
        const t=cuts[j],u=cuts[j+1];
        // A centerline keeps its navigation connectivity through a stair,
        // while the surveyed treads replace the generic path pavement.
        const mid=(t+u)/2;
        const midX=a[0]+(b[0]-a[0])*mid,midZ=a[1]+(b[1]-a[1])*mid;
        const chapelReach=width/2+kerb+(u-t)*len/2;
        const chapelJunction=onHoughtonPaving(midX,midZ,chapelReach)||peacePlazaPaving(midX,midZ,chapelReach);
        if(!road&&!chapelJunction&&campusStairPaving(midX,midZ)&&!walkCuts.some(({ring})=>contains(ring,midX,midZ)))continue;
        // Fit the Clapp forecourt and the adjacent service-road junction to the mapped paths.
        const [lw,ln,le,ls]=lakeHouseEntryBounds,reach=width/2+kerb+(u-t)*len/2;
        const atLakeHouse=road&&midX+reach>lw&&midX-reach<le&&midZ+reach>ln&&midZ-reach<ls;
        const atSimpson=road&&midX+reach>322&&midX-reach<329&&midZ+reach>49&&midZ-reach<54;
        const atClapp=!p.bridge&&midX>-80&&midX<5&&midZ>137&&midZ<183;
        const atSchneider=(schneiderWalk||road&&midX> -20&&midX< -6)&&midZ>224&&midZ<253;
        const atJunction=!p.bridge&&(kind!=null||gardenWalk)&&!chapelJunction&&!atLakeHouse&&!atSimpson&&!westSteps&&nearJunction(way,midX,midZ,reach+(profile?profile.reach-width/2:0));
        // Use one surface where the library forecourt or Schneider walk meets the road.
        const dy=(road?roadLift:walkLift)+(atClapp?0:look.lift);
        // Keep the stripe within the footprint of its own road. An edge or a
        // higher priority junction can remove part of the original strip.
        const stripe=collegeRoad&&Math.hypot(a[0]+248,a[1]+190)<68;
        const dash=['primary','secondary'].includes(p.kind)&&Math.floor((distance+len*t)/6)%2===0;
        const w=stripe ? .052 : .08;
        const mark=stripe||dash?{color:stripe?'#aa9564':'#c9b885',ring:
          [cross(t,-w,0),cross(t,w,0),cross(u,w,0),cross(u,-w,0)].map(([x,,z])=>[x,z])}:null;
        // A tread is laid in `parts` side by side, each with its own corners on the ground.
        const ribbon=(obj,l0,r0,left0,right0,c,edge=false,l20=l0,r20=r0,parts=1)=>{for(let k=0;k<parts;k++){
          const part=(p,q,f)=>f===0?p:f===parts?q:p+(q-p)*f/parts;
          const l=part(l0,r0,k),r=part(l0,r0,k+1),l2=part(l20,r20,k),r2=part(l20,r20,k+1),left=part(left0,right0,k),right=part(left0,right0,k+1);
          const a=cross(t,l,left),b=cross(t,r,right),c1=cross(u,r2,right),d=cross(u,l2,left);
          // A service aisle continues into the parking surface. A kerb
          // here would draw a thin tan line across the open turn.
          if(edge&&p.kind==='service'&&parkingAt((a[0]+b[0]+c1[0]+d[0])/4,(a[2]+b[2]+c1[2]+d[2])/4))c=parkingColor;
          if((atClapp||atSchneider||atJunction)&&obj!==paint){
            const priority=edge?0:road?2:1+look.lift;
            const apron=weston&&!edge&&abutment(mid)?.d<3;
            forecourt.push({face:[a,b,c1,d],priority,way:p,batch:obj,color:c,mark:edge?null:mark,apron});
          }else if(chapelJunction||atLakeHouse||atSimpson||westSteps){
            let pieces=[[a,b,c1],[a,c1,d]];
            if(chapelJunction)pieces=pieces.flatMap(outsideHoughton);
            else for(const ring of westSteps?foundersWestRibbonMask:atSimpson?[simpsonStairPlan]:lakeHouseEntryPlan)pieces=pieces.flatMap(face=>outsidePaving(face,ring));
            for(const piece of pieces)
              for(let k=1;k<piece.length-1;k++){
                obj.tri(piece[0],piece[k],piece[k+1],c);
                if(mark&&!edge)stripeOnPaving(paint,mark,piece[0],piece[k],piece[k+1]);
                if(obj!==paint)surface.triangle(piece[0],piece[k],piece[k+1],p.bridge);
              }
          }else{
            obj.quad(a,b,c1,d,c);
            if(obj!==paint)surface.quad(a,b,c1,d,p.bridge);
            if(mark&&!edge){
              stripeOnPaving(paint,mark,a,b,c1);
              stripeOnPaving(paint,mark,a,c1,d);
            }
          }
        }};
        if(boardwalk){
          ribbon(batch,-width/2,width/2,dy,dy,boardwalkPlanks[j%boardwalkPlanks.length]);
          const joint=t+(u-t)*.045;
          paint.quad(cross(t,-width/2,dy+.004),cross(t,width/2,dy+.004),
            cross(joint,width/2,dy+.004),cross(joint,-width/2,dy+.004),'#736550');
          // The photographed boardwalk has low edging along the open deck.
          for(const side of [-1,1])ribbon(paint,side*(width/2-.09),side*width/2,dy+.054,dy+.054,'#786a54');
          continue;
        }
        const h0=halfAt(a,b,t,len),h1=halfAt(a,b,u,len);
        const dirt=onBank&&bankTrail==='lower'&&midX< -259.4;
        const dellShade=dellPaving?chapelDellBlend(midX,midZ):0;
        let treadColor=towerLoop?'#747573':greenApproach(p,a,b)?driveColor:dirt?surfaceLooks.unpaved.color:color,edgeColor=dirt?surfaceLooks.unpaved.edge:look.edge;
        if(concreteEnd){treadColor=surfaceLooks.concrete.color;edgeColor=surfaceLooks.concrete.edge;}
        // Let the worn shore path turn to gravel beyond the last platform.
        if(dirt&&midX> -268){
          const blend=(midX+268)/8.6;
          treadColor=new T.Color(treadColor).lerp(new T.Color(color),blend);
          edgeColor=new T.Color(edgeColor).lerp(new T.Color(look.edge),blend);
        }
        if(dellShade){
          treadColor=new T.Color(treadColor).lerp(new T.Color(dellPaving.top),dellShade);
          edgeColor=new T.Color(edgeColor).lerp(new T.Color(dellPaving.edge),dellShade);
        }
        const treadBatch=dirt?trails:batch;
        if(look.surface==='grass'){
          // The mown routes keep their grass shoulders. A narrow, lighter
          // strip of wear follows the turn and never sits above the tread.
          for(const side of [-1,1]){
            const band=(l,r,c)=>ribbon(batch,side*l*h0,side*r*h0,dy,dy,c,false,side*l*h1,side*r*h1);
            band(0,.38,'#c5ba86');
            band(.38,.61,'#b6b47e');
            band(.61,1,treadColor);
          }
        }else if(fineWalk){
          const halfColumns=greenVerge||jewettBank?3:Math.ceil(columns/2);
          ribbon(treadBatch,-h0,0,dy,dy,treadColor,false,-h1,0,halfColumns);
          ribbon(treadBatch,0,h0,dy,dy,treadColor,false,0,h1,halfColumns);
        }else ribbon(batch,-h0,h0,dy,dy,treadColor,false,-h1,h1,columns);
        // Where the ribbon really ends, for the check that joined ways share one edge.
        const drawnEnd=(end,at,half)=>ends.push({path:p,kind,at:p.points[end*last],inner:p.points[end?last-1:1],
          edge:[cross(at,-half,dy),cross(at,half,dy)].map(([x,,z])=>[x,z])});
        if(i===1&&j===0)drawnEnd(0,t,h0);
        if(i===last&&j===n-1)drawnEnd(1,u,h1);
        // Cap the two service spurs that end on grass. Extend the same
        // shallow bevel as the side kerbs around the blunt end.
        const startCap=i===1&&j===0&&a[0]===424.7&&a[1]===335.4;
        const endCap=i===last&&j===n-1&&b[0]===-465.9&&b[1]===-294.2;
        if(p.kind==='service'&&(startCap||endCap)){
          const at=startCap?0:1,h=startCap?h0:h1,dir=startCap?-1:1;
          const rim=side=>{
            const [x,,z]=cross(at,side*(h+kerb),0);
            const u=x+dir*kerb*(b[0]-a[0])/len,v=z+dir*kerb*(b[1]-a[1])/len;
            return [u,landHeight(u,v),v];
          };
          const face=[cross(at,-h,dy),cross(at,h,dy),rim(1),rim(-1)];
          if(startCap)face.reverse();
          highways.part('verge').quad(...face,look.edge);
          surface.quad(...face);
        }
        if(!onDriveApron(midX,midZ))for(const side of [-1,1]){
          if((dirt||soft)&&!p.bridge){
            const s0=distance+len*t+side*7,s1=distance+len*u+side*7;
            ribbon(treadBatch,side*h0,side*(h0+verge(s0)),dy,0,edgeColor,true,side*h1,side*(h1+verge(s1)));
          }else ribbon(sheltered||unpaved?batch:highways.part('verge'),side*h0,side*(h0+kerb),dy-.011,p.bridge?dy-.011:0,edgeColor,true,side*h1,side*(h1+kerb));
        }
        if(flagstone&&dellShade>.96&&Math.max(a[1],b[1])>=105.7){
          const gap=.011/len,split=j%2===0?.30:-.39;
          const end=Math.min(u,t+gap*2);
          if(j>0||i>1)paint.quad(cross(t,-h0,dy+.005),cross(t,h0,dy+.005),
            cross(end,h0,dy+.005),cross(end,-h0,dy+.005),'#777d79');
          paint.quad(cross(t,split-.009,dy+.004),cross(t,split+.009,dy+.004),
            cross(u,split+.009,dy+.004),cross(u,split-.009,dy+.004),'#777d79');
        }
        if(gardenWalk&&j>0&&j%piecesPerSlab===0&&!onDriveApron(midX,midZ)&&!atJunction){
          const jointHeight=dy+.005,half=.014/len;
          paint.quad(cross(t-half,-width/2,jointHeight),cross(t-half,width/2,jointHeight),
            cross(t+half,width/2,jointHeight),cross(t+half,-width/2,jointHeight),'#a7a093');
        }
      }
      while(nextProp<distance+len) {
        const side=rng()>.5?1:-1,t=(nextProp-distance)/len,reach=(profile?.at(nextProp).half??width/2)+1.2;
        const propCarriage=carriage&&!p.greenDrive,bench=!propCarriage&&rng()>.47;
        // A bench's backrest is drawn on its +normal side: one on the other side of the walk is turned
        // half round, so every bench faces its walk.
        if(bench&&!gardenWalk&&!p.greenDrive){
          const [x,,z]=cross(t,side*reach,0),[u,,v]=cross(t,-side*reach,0);
          if(!onDriveApron(x,z))props.push({x,z,angle:side>0?angle:angle+Math.PI,
            opposite:{x:u,z:v},before:(side>0?t:1-t)*len,after:(side>0?1-t:t)*len});
        }
        nextProp+=propCarriage?95+rng()*78:66+rng()*83;
      }
      distance+=len;
    }
    if(way.pinched)narrowed.push({path:p});
  }
  joinPaving(forecourt,landHeight,({batch,color,mark},a,b,c)=>{
    if(mark)stripeOnPaving(paint,mark,a,b,c);
    batch.tri(a,b,c,color);
    surface.triangle(a,b,c);
  });
  // Subdivide the survey traces to follow the same terrain as the road.
  function apronTriangle(a,b,c,level,color){
    const ab=Math.hypot(a[0]-b[0],a[1]-b[1]),bc=Math.hypot(b[0]-c[0],b[1]-c[1]);
    const ca=Math.hypot(c[0]-a[0],c[1]-a[1]);
    if(Math.max(ab,bc,ca)>4){
      const middle=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
      if(ab>=bc&&ab>=ca){const m=middle(a,b);apronTriangle(a,m,c,level,color);apronTriangle(m,b,c,level,color);}
      else if(bc>=ca){const m=middle(b,c);apronTriangle(b,m,a,level,color);apronTriangle(m,c,a,level,color);}
      else{const m=middle(c,a);apronTriangle(c,m,b,level,color);apronTriangle(m,a,b,level,color);}
      return;
    }
    const vertex=([x,z])=>[x,level(x,z),z];
    const corners=[vertex(a),vertex(b),vertex(c)];
    highways.tri(...corners,color);
    surface.triangle(...corners);
  }
  const landingLevel=(x,z)=>jewettLandingHeight(landHeight,x,z);
  for(const face of triangles(jewettUpperPaving))apronTriangle(...face,landingLevel,'#888780');
  // Car parks follow the ground and are footing, as the ribbons are.
  // Do not project the raised Cedar treads across adjacent forecourt faces.
  const lots=parkingFaces((x,z)=>x>630&&x<637&&z>282&&z<288?landHeight(x,z):hAt(x,z),hasPaving);
  // Check the road before registering the parking itself. In particular,
  // the north outline of the Stone-Davis court follows the middle of the
  // service road. A second bevel there would run down the lane.
  const onAisle=([x,,z])=>surface.groundAt(x,z)!=null&&pathGrid.at(x,z).some(s=>{
    if(!s.road)return false;
    const [u,v]=foot(x,z,s.a,s.b);
    return Math.hypot(u-x,v-z)<s.width/2;
  });
  const verges=lots.verges.filter(v=>v.color!==parkingEdge||!v.every(onAisle));
  for(const face of lots.faces){highways.tri(...face,face.color);surface.triangle(...face);}
  for(const verge of verges){const [a,b,c,d]=verge;highways.quad(a,b,c,d,verge.color);surface.quad(a,b,c,d);}
  addPeacePlaza(paint,surface,landHeight);
  addQuadForecourts(paint,surface,landHeight);
  addCampusFixtures(paint,highways,walks,hAt,surface,[trails]);
  addCampusStairs(walks,landHeight);
  addDavisAccessWalk(walks,surface,landHeight);
  addHarrisStair(walks,paint,surface,landHeight,highways.part('sheltered'));
  addFoundersWestStair(walks,paint,surface,landHeight);
  addChapelWestRail(paint);
  addClubTerrace(walks,landHeight);
  addDistributionFront(walks,surface,landHeight);
  const dockLevel=bridgeHeight?.(-422,95.2);
  if(dockLevel!=null)addButlerDocks(trails,dockLevel,landHeight);
  for(const pavement of [highways,walks,paint]){
    const mesh=pavement.mesh(scene);
    if(mesh)mesh.material.userData.weatherSurface??='pavement';
  }
  trails.mesh(scene);
  if(clubMasonry.pos.length)clubMasonry.mesh(scene,clubStoneTexture());
  const nearWalk=(x,z,margin)=>pathGrid.at(x,z).some(s=>{
    const q=foot(x,z,s.a,s.b);
    if(s.profile){
      const {offset,half}=s.profile.at(s.start+Math.hypot(q[0]-s.a[0],q[1]-s.a[1]));
      const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=offset/Math.hypot(dx,dz);
      return Math.hypot(q[0]+dz*t-x,q[1]-dx*t-z)<half+margin;
    }
    return Math.hypot(q[0]-x,q[1]-z)<s.width/2+margin;
  });
  // Tufts and planting keep off a car park. Surveyed trees do not: the islands in one are real.
  const nearPath=(x,z,margin)=>parkingAt(x,z)||nearWalk(x,z,margin);
  const clubBridge=clubMasonry.pos.length>0;
  if(clubBridge)addClubBanksidePlants(scene,landHeight,isWet,nearPath);
  const lakeside=addLakesidePlanting(scene,geo,landHeight,isSolid,isWet,nearPath);
  const updateValley=addValleyPlanting(scene,landHeight,nearPath,isWet);
  const updateGardens=addBotanicPlanting(scene,geo,hAt,isSolid,isWet,nearPath);
  const matte=new T.MeshLambertMaterial({flatShading:true});
  const lampRows=clubBridge?[...lanternSites,clubApproachLamp]:lanternSites;
  const lampSites=lampRows.map(([x,z,yaw])=>({x,z,yaw,y:hAt(x,z)}));
  // Shrub groups placed by hand from photographs, and the doors whose approaches stay open.
  const handShrubs=[...harrisPlanting,...mungerNorthHedges,...shaferBayPlanting,...peacePlazaShrubs,...harrisLowerPlanting,...wangNorthPlanting,...lakeHouseEastPlanting,...insteadPlanting,...greenQuadPlanting,...longfellowGroundcover,...schneiderEntryPlanting,...kaoVergeShrubs,...alumnaeNorthPlanting,...beebeRoadPlanting];
  const entries=plantingDoorways;
  // Beds, borders, bulb drifts and wall ivy at doors and in courtyards (campus-beds.js). They
  // keep clear of the planting placed by hand, the stone seat, the lamps and the benches.
  const updateBeds=addCampusPlanting(scene,{buildings:roomBuildings,outlines:geo.buildings,ground:hAt,land:landHeight,isSolid,isWet,nearPath,pavedAt:hasPaving,surfaceAt:surface.groundAt,doors:entries,
    obstacles:[...handShrubs.map(([x,z,rx,rz])=>[x,z,Math.max(rx,rz)]),[harrisStoneSeat.x,harrisStoneSeat.z,1.2],
      ...lampSites.map(({x,z})=>[x,z,.45]),...props.map(({x,z})=>[x,z,1.3])]});
  const foliage=createTreeFoliage();
  const clusters=new Instances(foliage.nearGeometry,foliage.nearMaterial);
  const stems=new Instances(new T.CylinderGeometry(.69,1,1,9,1,true),foliage.barkMaterial);
  const fineWood=new Instances(new T.CylinderGeometry(.52,1,1,5,1,true),foliage.twigMaterial);
  const shadows=scatterShade();
  const cube=new Instances(new T.BoxGeometry(1,1,1),matte);
  const treeTops=[],stemSites=[];
  const distantCrowns=new Instances(foliage.farGeometry,foliage.farMaterial),crownSites=[];
  const treeParts={clusters,timber:stems,shadows,distantCrowns,fineWood};
  // Which tree, and which part of its crown, each piece of foliage belongs to.
  const crownDress=[],farDress=[];
  const treeRows=[...geo.trees,...(clubBridge?[clubBridgeTree]:[]),...davisIslandTrees,...hayTerraceTrees,keohaneDoorTree,longfellowUnderstory,...schneiderEntryTrees,...kaoVergeTrees,...beebeRoadTrees,chapelDellTree];
  const nearbyStems=new Grid(8);
  function reserveStem(row){
    const [x,z]=row;
    nearbyStems.add(row,[x-2.5,z-2.5,x+2.5,z+2.5]);
  }
  for(const row of treeRows)reserveStem(row);
  const dressDavisClimber=addDavisReturnClimber(scene,hAt);
  for(let index=0;index<treeRows.length;index++){
    const observation=geo.treeInventory[index];
    const gardenOak=observation?.[0]==='garden'&&observation[1]===classroomOak.inventoryId;
    const tree=gardenOak?classroomOakRow(treeRows[index]):treeRows[index],[x,z]=tree;
    if(clippedCrown(x,z))continue;
    // A mapped public stem takes precedence over an approximate road width.
    // An inferred peak can overhang a path. In that case the measured crown
    // centroid is a second plausible stem anchor that preserves the canopy.
    const davisIsland=davisIslandTrees.includes(tree);
    const keohaneTree=tree===keohaneDoorTree;
    const fountainTree=tree===longfellowUnderstory,deciduousSiteTree=kaoVergeTrees.includes(tree)||beebeRoadTrees.includes(tree)||tree===chapelDellTree;
    const mappedStem=keohaneTree||fountainTree||observation?.[0]==='town'||gardenOak||tree===clubBridgeTree||tree===chapelDellTree||davisIsland;
    let row=tree;
    // A laser peak lands on the Collins rim. Its surveyed crown centre
    // lies inside the actual soil, where an inferred stem can stand.
    const onAggregate=davisPlazaPaving(x,z);
    if(onAggregate&&(mappedStem||!davisBedRoot(x+tree[8],z+tree[9],0))||davisAccessPaving(x,z)||!keohaneTree&&isSolid(x,z,mappedStem?.15:.55)||isWet(x,z))continue;
    // Keep the flared foot of inferred stems off the finished paving too.
    // A surveyed tree on an island in a mapped car park keeps its position.
    const spread=stemRadius(tree)*(tree[3]>4&&tree[2]>10?1.37:1);
    const blocked=(u,v)=>onAggregate&&!davisBedRoot(u,v,spread)||nearWalk(u,v,.3)||atGreenSideSteps(u,v,spread)||onFloraPaving(u,v,spread)||
      surface.overlapsFootprint(u,v,0,spread,spread);
    if(!mappedStem&&blocked(x,z)){
      row=fitInferredStem(tree,(u,v)=>!blocked(u,v)&&!isSolid(u,v,.55)&&!isWet(u,v)&&!hasPaving(u,v)&&
        !nearbyStems.at(u,v).some(other=>other!==tree&&Math.hypot(other[0]-u,other[1]-v)<spread+stemRadius(other))&&
        !lampSites.some(lamp=>Math.hypot(lamp.x-u,lamp.z-v)<spread+.42));
      if(!row)continue;
      reserveStem(row);
    }
    stemSites.push([row[0],row[1],spread]);
    const start=clusters.items.length,farStart=distantCrowns.items.length;
    const site=[row[0]+row[8],row[1]+row[9]];
    // The inventory names a few trees. The rest are evergreen where the land cover says the canopy is.
    const dressed=gardenOak?addClassroomOak(row,hAt,treeParts,treeTops)
      :addSurveyTree(row,observation?geo.treeTaxa[observation[2]]:'',
        keohaneTree?(u,v)=>hAt(u,v)+keohanePlanterHeight:hAt,treeParts,treeTops,!keohaneTree&&!fountainTree&&!deciduousSiteTree&&evergreenAt(...site));
    if(fountainTree)dressed.appearance.colors=longfellowUnderstoryFoliage;
    if(schneiderEntryTrees.includes(tree))dressed.appearance.late=-11;
    for(let i=start;i<clusters.items.length;i++){crownSites.push(site);crownDress[i]={tree:dressed,lobe:i-start};}
    for(let i=farStart;i<distantCrowns.items.length;i++)farDress[i]={tree:dressed,lobe:0};
  }
  addBeebeFoundationPlanting(clusters,distantCrowns,crownSites,hAt);
  const {x:seatX,z:seatZ,length:seatLength,depth:seatDepth,angle:seatAngle}=harrisStoneSeat;
  const seatY=hAt(seatX,seatZ);
  cube.add(seatX,seatY+.42,seatZ,seatLength,.125,seatDepth,'#c3bdad',seatAngle);
  for(const end of [-.63,.63]){
    const x=seatX+end*Math.cos(seatAngle),z=seatZ-end*Math.sin(seatAngle);
    const ground=hAt(x,z),height=seatY+.362-ground;
    cube.add(x,ground+height/2,z,.27,height,.39,'#a59e8f',seatAngle);
  }
  for(const [i,[x,z,rx,rz,height]] of handShrubs.entries()){
    const bush=i<harrisPlanting.length?harrisShrubs(handShrubs[i],landHeight):null;
    const sprays=bush??[[x,hAt(x,z)+height/2,z,rx,height/2,rz,i*.58,0]];
    for(const [j,[u,y,v,sx,sy,sz,yaw,tilt]] of sprays.entries()){
      const tint=['#5a6e40','#66814c','#496b41'][(i+j)%3];
      clusters.add(u,y,v,sx,sy,sz,tint,yaw,tilt);
      distantCrowns.add(u,y,v,sx,sy,sz,tint,yaw,tilt);
      crownSites.push([u,v]);
    }
  }
  const benches=fitBenches(props,{land:landHeight,surface,isSolid,isWet,
    pavedAt:(x,z)=>hasPaving(x,z)||parkingAt(x,z)||atGreenSideSteps(x,z)||onFloraPaving(x,z,.28),
    entries,obstacles:[...stemSites,...lampSites.map(({x,z})=>[x,z,.4]),
      ...handShrubs.map(([x,z,rx,rz])=>[x,z,Math.max(rx,rz)]),
      ...updateBeds.plants.map(({x,z,r})=>[x,z,1.6*r]),
      [seatX,seatZ,1.2],[-67.82,74.45,3.5],[beebeRoadLamp.x,beebeRoadLamp.z,9]]});
  for(const seat of benches)addPathBench(cube,seat,landHeight);
  const lamps=addCampusLamps(scene,lampSites);
  // Low planting at woodland edges brings leaves and seed heads within reach of pedestrians.
  const blades=new Batch(),leafTints=['#9eab68','#9eac70','#bbc183','#8a9d66','#b4a46a'];
  for(let i=0;i<9000;i++) {
    const x=-660+rng()*1300,z=-390+rng()*900;
    if(isSolid(x,z)||isWet(x,z)||nearPath(x,z,.6)||onHoughtonPaving(x,z,.45))continue;
    const y=hAt(x,z),rad=.018+rng()*.047,tint=leafTints[Math.floor(rng()*leafTints.length)];
    const onWangRamp=wangNorthPaving(x,z)||wangApproachHeight(x,z)!==null;
    for(let j=0;j<4;j++) {
      const dx=(rng()-.5)*.65,dz=(rng()-.5)*.65;
      const tip=y+.25+rng()*.34;
      if(!atGreenSideSteps(x+dx,z+dz,.22)&&!onFloraPaving(x+dx,z+dz,.22)&&!onWangRamp&&!contains(clubTerraceCore,x+dx,z+dz)&&!contains(clubTerraceCore,x+dx+.12,z+dz+.08)&&!davisPlazaPaving(x+dx,z+dz)&&!davisPlazaPaving(x+dx+.12,z+dz+.08)&&
        !davisAccessPaving(x+dx,z+dz)&&!davisAccessPaving(x+dx+.12,z+dz+.08)&&
        !hayHardscape(x+dx,z+dz)&&!hayHardscape(x+dx+.12,z+dz+.08)&&!wangNorthPaving(x+dx,z+dz)&&wangApproachHeight(x+dx,z+dz)===null&&clappApproachHeight(landHeight,x+dx,z+dz)===null)
        blades.tri([x+dx-rad,y-.03,z+dz],[x+dx+.12,tip,z+dz+.08],[x+dx+rad,y-.03,z+dz+.09],tint);
    }
  }
  // The tufts bend at the tip with the wind the trees feel, and take the meadow's colour for the season.
  const tufts=blades.mesh(scene);
  if(tufts){
    tufts.name='Grass tufts';
    tufts.material.onBeforeCompile=shader=>{
      shader.uniforms.windTime=foliage.wind.time;shader.uniforms.windStrength=foliage.wind.strength;
      shader.vertexShader='uniform float windTime,windStrength;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float tuftTip=uv.y*(1.-uv.x);
        if(windStrength>0.&&tuftTip>0.) {
          float gust=windTime*1.15+position.x*.045+position.z*.031;
          float stir=sin(windTime*3.7+position.x*3.1+position.z*2.3);
          transformed.xz+=windStrength*tuftTip*(vec2(.07,.04)*(sin(gust)+.45*sin(gust*2.3+1.7))+vec2(.025,-.02)*stir);
        }
      `);
    };
    tufts.material.customProgramCacheKey=()=>'grass-tufts';
  }
  cube.mesh(scene);
  // Each foliage tile keeps its own leaf state, on a geometry that shares the
  // vertex buffers of the one it copies, and remembers which part of which
  // crown each of its instances is.
  function partition(group,blockSize,sites=null,leafy=false) {
    const blocks=new Map();
    for(let i=0;i<group.items.length;i++) {
      const item=group.items[i],site=sites?.[i];
      const ix=Math.floor((site?site[0]:item[0])/blockSize),iz=Math.floor((site?site[1]:item[2])/blockSize),key=ix+','+iz;
      if(!blocks.has(key))blocks.set(key,{x:(ix+.5)*blockSize,z:(iz+.5)*blockSize,items:[],slots:[]});
      const block=blocks.get(key);block.items.push(item);block.slots.push(i);
    }
    const tiles=[];
    for(const {x,z,items,slots} of blocks.values()){
      let geometry=group.geometry,leaf;
      if(leafy){
        geometry=new T.BufferGeometry();
        for(const [name,attribute] of Object.entries(group.geometry.attributes))geometry.setAttribute(name,attribute);
        geometry.setIndex(group.geometry.index);
        leaf=new T.InstancedBufferAttribute(new Float32Array(items.length).fill(1),1);
        leaf.setUsage(T.DynamicDrawUsage);geometry.setAttribute('leaf',leaf);
      }
      const inst=new Instances(geometry,group.material);inst.items=items;
      const mesh=inst.mesh(scene);
      if(leafy)mesh.userData.perInstance=[{array:leaf.array,attribute:leaf},{array:Uint32Array.from(slots)}];
      if(group===clusters){
        const types=Uint8Array.from(slots,slot=>{
          const tree=crownDress[slot]?.tree.appearance;
          return Boolean(tree&&!tree.evergreen&&tree.form!=='spire'&&tree.form!=='pine');
        });
        const broadleaf=new T.InstancedBufferAttribute(types,1);
        broadleaf.setUsage(T.DynamicDrawUsage);geometry.setAttribute('broadleaf',broadleaf);
        mesh.userData.perInstance.push({array:types,attribute:broadleaf});
      }
      tiles.push({x,z,mesh});
    }
    return tiles;
  }
  const trunks=partition(stems,300),shadeTiles=partition(shadows,300);
  // Near and distant foliage share the same measured crown envelope.
  const crowns=partition(clusters,112,crownSites,true),distant=partition(distantCrowns,320,null,true),twigs=partition(fineWood,112);
  const nearbyBlocks=[...crowns,...twigs];
  for(const tile of nearbyBlocks){
    tile.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);tile.mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    tile.mesh.name='Detailed tree '+(tile.mesh.material===foliage.nearMaterial?'foliage':'branches');
  }
  for(const tile of distant)tile.mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  // Dress every crown for a day of the year: progress runs from 0 on 1 January to 1.
  let dressedFor=null;
  function setSeason(progress) {
    if(progress===dressedFor)return;
    dressedFor=progress;
    const tint=new T.Color();
    for(const [tiles,dress] of [[crowns,crownDress],[distant,farDress]])for(const {mesh} of tiles) {
      const [{array:leaf,attribute},{array:slots}]=mesh.userData.perInstance;
      for(let i=0;i<slots.length;i++) {
        const part=dress[slots[i]];
        if(!part)continue;
        const look=seasonalFoliage(part.tree.appearance,progress,part.tree.seed,part.lobe);
        mesh.setColorAt(i,tint.set(look.color));leaf[i]=look.leaf;
      }
      mesh.instanceColor.needsUpdate=true;attribute.needsUpdate=true;
    }
    updateGardens.setSeason?.(progress);
    lakeside.setSeason(progress);
    updateBeds.setSeason(progress);
    dressDavisClimber(progress);
    // Bare crowns throw a thin shade, and the tufts follow the meadow.
    for(const {mesh} of shadeTiles)mesh.material.opacity=.4+.6*foliageAt(progress).leaf;
    // Yellow-green already, they need only half the meadow's turn to go to straw.
    tufts?.material.color.setRGB(...groundSeason(progress).meadow.map(v=>(1+v)/2));
  }
  let lastX=Infinity,lastZ=Infinity,lastCullRadius=0,lastTreeUpdate;
  function updateTrees(x,z,nearLeaves=245) {
    const plantingDistance=nearLeaves<160?94:130;
    updateValley(x,z,plantingDistance);
    updateGardens(x,z,plantingDistance);
    updateBeds(x,z,plantingDistance);
    const goal=Math.min(115,nearLeaves*.49),now=performance.now();
    const elapsed=lastTreeUpdate===undefined?Infinity:(now-lastTreeUpdate)/1000;
    lastTreeUpdate=now;
    const difference=goal-foliage.radius.value;
    foliage.radius.value+=Math.sign(difference)*Math.min(Math.abs(difference),elapsed*70);
    const detail=foliage.radius.value;
    if((x-lastX)**2+(z-lastZ)**2<9&&Math.abs(lastCullRadius-detail)<3)return;
    lastX=x;lastZ=z;lastCullRadius=detail;
    lamps.update(x,z);
    const margin=112*.71+28;
    for(const block of nearbyBlocks) {
      const squared=(x-block.x)**2+(z-block.z)**2;
      if(squared>=(detail+margin)**2){block.mesh.visible=false;continue;}
      // Distance masks depend on instance centres, not the outer edge of the
      // tree tile. Allow camera motion and the quality transition between updates.
      limitTreeInstances(block.mesh,x,z,detail+treeBlendWidth+7);
    }
    for(const block of distant) {
      const squared=(x-block.x)**2+(z-block.z)**2;
      block.mesh.visible=squared<1700**2;
    }
    for(const b of trunks)b.mesh.visible=(x-b.x)**2+(z-b.z)**2<900**2;
    for(const b of shadeTiles)b.mesh.visible=(x-b.x)**2+(z-b.z)**2<410**2;
  }
  updateTrees(0,0);
  return {surface,paths,pathGrid,pathEnds:ends,benches,narrowedPaths:narrowed,treeCount:treeTops.length,treeTops,updateTrees,campusBeds:updateBeds,setLampTime:lamps.setTime,setSeason,setBankWeather:updateGardens.setBankWeather,wind:foliage.wind};
}
