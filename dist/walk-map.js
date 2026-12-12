import {publicShoreWays,privateShore,tupeloTrail,landscapeStops} from './landscape-sites.js';
import {roadOutline} from './road-widths.js';
import {gradeCampusDrives} from './drive-grades.js';
import {childrensCenterPierBarrier,childrensWalkPlan} from './childrens-center-porch-site.js';
import {modularEntryHeight} from './modulars-entry-site.js';
import {childrensEastDeckHeight} from './childrens-center-porch.js';
import {seasonLook} from './season.js';
import {iceMargin} from './lake-ice.js';
import {mapCanopy,walkingSeason} from './walk-map-season.js';
import {studyHeight,studyPavingPlan,studyTreadPlan} from './child-study-entry-site.js';
import {createHayAmphitheater,hayEastWalk,haySeatTrace,hayStairTrace,hayTerraceTrace,hayTreeBeds} from './hay-amphitheater-site.js';
import {peacePlazaBarrier,peacePlazaEdge,peacePlazaHeight,peacePlazaPlans} from './houghton-peace-plaza.js';
import {cedarGabledPierBarrier} from './cedar-gabled-site.js';
import {stoneDavisOrielBlock} from './stone-davis-oriel-site.js';
import {greenOrielBlock} from './green-oriel-site.js';
import {casaBarrier,cottageHeight,residenceProjectionBlocks} from './residence-projections-site.js';
import {cheeverPorchColumns,cheeverPorchHeight} from './cheever-porch-site.js';
import {createPresidentGarden,presidentPorticoColumns,presidentPorticoHeight} from './presidents-portico-site.js';
import {tzeShedBlock} from './tze-shed-site.js';
import {wabanPorchBlocks} from './waban-site.js';
import {westLodgeBayBlock} from './west-lodge-site.js';
import {davisServiceHeight,davisServiceBarrier,davisServiceMap,davisServiceTreads,davisServiceRails} from './davis-service-landing-site.js';
import {chapelWestTreads,chapelWestRail} from './houghton-west-stair.js';
import {smoothAlumnaeValley} from './alumnae-valley.js';
import {gradeTowerBankTrails} from './tower-court-bank.js';
import {gradeQuadForecourts,quadForecourtPlans} from './quad-forecourts.js';
import {cornerStairPlans,cornerTreads} from './quad-corner-porches.js';
import {gradeJewettWalk,jewettUpperPaving,jewettUpperFlight,jewettTreads,jewettCheeks,jewettPosts} from './jewett-stair-site.js';
import {clubBridgeWay,clubBridgeBarrier,drawClubBridgePlan} from './college-club-site.js';
import {clubTerraceCore} from './club-terrace-site.js';
import {distributionFrontPaving} from './distribution-front-site.js';
import {daffodilHill,daffodilsInBloom,isPaintshopBoardwalk,isSpoonholder,spoonholderLayouts} from './lakeside-sites.js';
import {valleyMarsh,valleyMeadows} from './alumnae-valley.js';
import {butlerDocks,butlerApproaches} from './butler-waterfront.js';
import {gradePendletonEastLanding,pendletonBlocks,pendletonTerrace,pendletonFacadeClearance,pendletonBridgePassage,pendletonGuard,pendletonHeight} from './pendleton-site.js';
import {eastRange,frontSteps,pendletonQuadWays} from './pendleton-front-site.js';
import {golfPorchPassage} from './golf-porch-site.js';
import {whitinHouseIndex} from './whitin-house-site.js';
import {createSimpsonPorch,simpsonRails,simpsonStairPlan,simpsonTreads,simpsonWalkPlan} from './simpson-porch-site.js';
import {beebeRoadPathPlans,beebeRoadPathRail,beebeRoadStairRails,beebeRoadSteps,beebeRoadTreads,createBeebeRoadSite} from './beebe-road-site.js';
import {shakespeareWalkPlan,shakespeareStairPlan,shakespeareStepPlan,shakespeareTreads} from './shakespeare-porch-site.js';
import {createWhitinWestEntry,whitinWestApron,whitinWestPlan,whitinWestRails,whitinWestRecess,whitinWestTreads} from './whitin-west-entry.js';
import {childrensCenterPlan,childrensCenterTreads,cedarPorchPlan,cedarPorchTreads,houghtonPaving,foundersTerraceStairPlan,foundersTerraceUpperPlans,foundersTerraceTreads,foundersTerraceRails,towerLakePlans,towerLakeTreads,towerLakeRails,towerLakePosts,towerLakeLandingBarrier,campusStairOrForecourtHeight,foundersTerrainHeight,stairGuardTop,jewettSideBarrier,beebeStairPlan,beebeTreadLines,shaferStairPlan,shaferTreadLines} from './campus-stairs.js';
import {arcadeBackings,arcadeGateApproach,arcadePaving,arcadePiers,pavilions,quadBlocks,quadResidenceWalks} from './quad-plan.js';
import {edgeDistance,triangleFanHeight,walkingClearance} from './walk-geometry.js';
import {gradeFloraLink,createFloraCourt,floraFurniture,floraFurniturePlan,floraOutline} from './global-flora-site.js';
import {gradeFoundersApproach,greenPortalHeight} from './green-side-steps.js';
import {currentBuildingFootprint,createKaoCourt,kaoPavers,kaoFurniture,kaoFurniturePlan,kaoVergeTrees} from './kao-site.js';
import {scienceCourtWalkingFootprint} from './science-court-bay.js';
import {keohaneDoorHull,keohanePlanter} from './keohane-door-site.js';
import {createShepardHedgeTop,shepardGroundFloor,shepardHedge,shepardWalkingFootprint} from './shepard-house-site.js';
import {traceContours} from './drawn-map.js';
import {coarseGrid} from './height-grid.js';
import {createStoneDavisApron,stoneDavisEntryHeight,stoneDavisDiningBlocks,stoneDavisEntryBarrier,stoneDavisEntryPavingPolys,stoneDavisTreadLines,stoneDavisRailLines} from './stone-davis-site.js';
import {harambeeEntryBarrier,harambeePavingPlan,harambeeTreadPlan,harambeeRailPlan} from './harambee-entry-site.js';
import {dowerPorchBarrier,dowerPorchMap,dowerPorchTreads} from './dower-porch-site.js';
import {createInsteadPorch,insteadWalkPlan,insteadStairPlan,insteadTreads,insteadRails} from './instead-porch-site.js';
import {greenQuadPlan,greenQuadRail,greenQuadTreads} from './green-quad-entry.js';
import {gradeAcornsApproach,acornsTerraceHeight,acornsTerraceBarrier,acornsTerraceMap,acornsTerraceTreads,acornsTerraceRails,acornsScreenLine} from './acorns-lakeside-site.js';
import {plantYardParts} from './physical-plant-site.js';
import {serviceCourts} from './service-courts.js';
import {gradeSlaterForecourt,createSlaterEntry,onSlaterRail,onSlaterColumn,slaterPavingPlan,slaterTreadLines,slaterRailLines,slaterColumnPlan} from './slater-entry-site.js';
import {createRidgewayEntry,ridgewayEntryBarrier,ridgewayPavingPlan,ridgewayTreads,ridgewayRails} from './ridgeway-entry-site.js';
import {createLakeHouseEastApproach,lakeHouseEastGuard,lakeHouseEastPlan,lakeHouseEastRails} from './lake-house-east-site.js';
import {createLakeHouseEntry,lakeHouseRailBarrier,lakeHouseEntryPlan,lakeHouseRailLines,lakeHouseTreadLines} from './lake-house-entry-site.js';
import {createMungerNorthEntry,mungerNorthPlan} from './munger-north-entry.js';
import {garageEntryPocket,garageEntryBarrier,garageEntryMap,garageEntryApron} from './davis-garage-entry.js';
import {mungerCourtBarrier} from './munger-court.js';
import {yardWallHeight,yardWallBarrier} from './yard-walls.js';
import {mcafeeCourtPassage,mcafeePierBarrier} from './mcafee-court-site.js';
import {longfellowBasinContains,longfellowBasinOutline,nearbyLongfellowFountain} from './longfellow-basin.js';
import {createKeohaneRail,keohaneCoveredTraces,keohanePassage,keohaneStairSections} from './keohane-walk.js';
import {artsApproaches,davisPassagePoint,davisStairPassage} from './arts-campus-walk.js';
import {davisPlazaHeight,davisPavingOutline,davisPlantingIsland,collinsFurniture,collinsFurniturePlan} from './davis-plaza-site.js';
import {davisAccessPlan} from './davis-access-walk.js';
import {davisEntrancePassage} from './modeled-entrances.js';
// A canvas campus walk for browsers without a working WebGL context.
// Coordinates, elevations and collision geometry come from the same map as the 3D scene.
import {drawLabyrinthMap,classroomStones} from './garden-classroom-plan.js';
import {createBotanicMap,nearbyBotanicCollection} from './botanic-map.js';
import {drawWalkingTrail} from './walking-trail.js';
import {createFoundersWestStair,foundersWestStairPlan,foundersWestTreads,foundersWestRail} from './founders-west-stair.js';
import {createGreenDrive,greenDriveAprons} from './green-drive.js';
import {createHarrisStair,harrisStairPlan,harrisTreadLines,harrisUpperTreadLines,upperWalls,harrisCheeks} from './harris-stair.js';
import {makeTowerPassages,towerPassageLines,towerBasin} from './tower-court-passages.js';
import {loadMovementSettings,movementKeyLabel} from './movement-settings.js';
import {campusBenches,gardenBenches} from './bench-sites.js';
import {nearbySeat,drawBenchSymbols,drawSitter} from './bench-action.js';
import {createTouchInput} from './touch-input.js';
import {bikeControls} from './bike-input.js';
import {bikeTop,fastStroke,footSpeed,loadPace,nextPace,paceForKey,paces,savePace} from './pace.js';
import {lanternSites} from './lantern-sites.js';
import {entranceInlay} from './entrance-inlay.js';
import {classTrees,nearbyClassTree} from './class-trees.js';
import {currentClass} from './class-colours.js';
import {campusSculptures} from './sculpture-sites.js';
import {batesCourtyard,batesCourtyardApproach,batesCourtyardBarrier,batesCourtyardGuards,batesCourtyardPlanter,batesKitchenProjection,batesTableFootprints} from './bates-courtyard-site.js';
import {persephoneBlocks} from './bates-persephone-site.js';
import {eastLodgeBlocks,eastLodgeGatewayPiers,eastLodgeBayOutline,eastLodgePorchOutline} from './east-lodge-site.js';
import {zetaPoint,zetaPath,zetaPorticoPassage,zetaTreadLines} from './zeta-alpha-site.js';
import {schneiderEntryWalks} from './schneider-entry-site.js';
import {continuingEducationColumns,continuingEducationWalk,continuingEducationHeight} from './continuing-education-site.js';
import {buildWaterQuery,sampleGrid,waterShoreline,waterSpeed} from './swimming.js';
import {jumpSpeed,jumpGravity} from './jump-physics.js';
import {gradeWangNorthBank,wangNorthDeck,wangNorthHeight,wangNorthApronHeight,wangNorthApronPlan,wangNorthPassage,wangNorthGuard} from './wang-north-entry.js';
import {jewettLowWallAt,jewettPassage,porchPassage,wangApproachGuard,wangApproachHeight,wangApproachPassage,wangUndercroft,wangBlocks,wangGroundStorey,wangPierAt,wangDeck} from './campus-passages.js';

const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
// The most the walker or rider moves between two collision checks, so a long frame at a sprint
// or on the bicycle cannot pass through a thin wall or post.
const longestStep = .35;
const TAU = 2 * Math.PI;
const palettes = {
  day: {land:'#d8d8b5',campus:'#dce3c1',green:'#c3d4a5',woods:'#a2bd94',contour:'#879671',water:'#85afb0',wave:'#d4e4d4',road:'#e9e4cc',edge:'#b3ae95',path:'#f7f1d9',roof:'#b18068',rim:'#805d51',shadow:'#796b5170',text:'#354d40',paper:'#fcf7e9',ink:'#254e43'},
  dusk: {land:'#c6b99c',campus:'#d0c7a8',green:'#b1b993',woods:'#95a088',contour:'#8e8768',water:'#829aab',wave:'#d8d1c4',road:'#ddd0b4',edge:'#a59a85',path:'#eae0c9',roof:'#b77d69',rim:'#795c58',shadow:'#77596577',text:'#544a4a',paper:'#faebd8',ink:'#554b60'},
  night: {land:'#354942',campus:'#40564c',green:'#445e4f',woods:'#304b43',contour:'#79907a',water:'#294c5b',wave:'#6b9c9e',road:'#60665c',edge:'#414f4c',path:'#858677',roof:'#80766d',rim:'#a09684',shadow:'#17262d99',text:'#eee6cb',paper:'#263e3e',ink:'#bdcfbe'}
};

function makePath(points, closed = true, holes = []) {
  const path = new Path2D();
  for(const ring of [points,...holes]){
    ring.forEach(([x,z],i) => i ? path.lineTo(x,z) : path.moveTo(x,z));
    if (closed) path.closePath();
  }
  return path;
}
function feature(item) {
  const points = item.poly ?? item.points;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const [x,z] of points) {
    left = Math.min(left,x); right = Math.max(right,x);
    top = Math.min(top,z); bottom = Math.max(bottom,z);
  }
  const masonry=item.hall in pavilions||item.name in pavilions||item.name==='Green Hall and Founders Hall';
  const clearance=masonry||item.poly===shepardGroundFloor||item.name==='Keohane Sports Center'||item.poly===keohaneDoorHull.poly ? walkingClearance : 0;
  return {...item, left,right,top,bottom,clearance,path:makePath(points,Boolean(item.poly),item.holes)};
}
function inside(x,z,shape,clearance=0) {
  if (x<shape.left-clearance || x>shape.right+clearance || z<shape.top-clearance || z>shape.bottom+clearance) return false;
  return (inRing(x,z,shape.poly)||clearance>0&&edgeDistance(shape.poly,x,z)<clearance)&&
    !shape.holes?.some(hole=>inRing(x,z,hole));
}
function inRing(x,z,poly){
  let hit = false;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [ax,az]=poly[i], [bx,bz]=poly[j];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) hit=!hit;
  }
  return hit;
}
// Five-metre contours, traced once into a reusable path.
function contourPath(dem) {
  const path = new Path2D();
  if (dem) traceContours(path,dem);
  return path;
}

export function createMapGame(container, geo, {onState,onBikeChange,onPause,canSit,keysHost} = {}) {
  const canvas=document.createElement('canvas');
  const {bindings}=loadMovementSettings();
  const paceKeys=paces.flatMap(({name},i)=>paceForKey('Digit'+(i+1),bindings)===null?[]:[(i+1)+' for '+name.toLowerCase()]);
  const mapLabel=surface=>canvas.setAttribute('aria-label',`Interactive ${surface} map of Wellesley College. Use arrow keys to walk or swim, ${movementKeyLabel(bindings.run)} to speed up, ${paceKeys.length?paceKeys.join(', ')+', ':''}${movementKeyLabel(bindings.bike)} to bicycle on land, ${movementKeyLabel(bindings.sit)} to sit or stand near a bench and ${movementKeyLabel(bindings.jump)} to jump.`);
  mapLabel('topographic');
  canvas.tabIndex=0;
  canvas.style.cssText='display:block;width:100%;height:100%;outline-offset:-4px;touch-action:none';
  container.replaceChildren(canvas);
  const ctx=canvas.getContext('2d');
  const abort=new AbortController(), signal=abort.signal;
  const buildings=geo.buildings.map(currentBuildingFootprint).map(shepardWalkingFootprint).map(scienceCourtWalkingFootprint).concat(pendletonBlocks,quadBlocks,arcadePiers,arcadeBackings,[...stoneDavisDiningBlocks].reverse(),stoneDavisOrielBlock,greenOrielBlock,residenceProjectionBlocks,cheeverPorchColumns,presidentPorticoColumns,tzeShedBlock,westLodgeBayBlock,wabanPorchBlocks,continuingEducationColumns,keohaneDoorHull,{name:'',poly:keohanePlanter},plantYardParts,classroomStones.map(poly=>({name:'',poly}))).map(feature), water=geo.water.map(b=>feature({...b,poly:waterShoreline(b)})), paths=[...pendletonQuadWays(geo.paths).flatMap(publicShoreWays),tupeloTrail,...artsApproaches,...quadResidenceWalks,continuingEducationWalk,...schneiderEntryWalks].map(way=>{
    const poly=roadOutline(way);
    return feature(poly?{...way,poly,profiled:true}:way);
  });
  const historicFootprint=buildings[whitinHouseIndex];
  let historicalWhitinHouse=false,historicalLabyrinth=false;
  const present=b=>b!==historicFootprint||historicalWhitinHouse;
  const drive=createGreenDrive(geo.paths),aprons=[...greenDriveAprons,pendletonTerrace,arcadePaving,arcadeGateApproach,clubTerraceCore,distributionFrontPaving,...houghtonPaving,...serviceCourts.map(site=>site.poly)].map(poly=>feature({poly}));
  const harrisPlan=harrisStairPlan.map(poly=>feature({poly}));
  const harrisTreads=[...harrisTreadLines,...harrisUpperTreadLines].map(line=>makePath(line,false));
  const harrisWalls=[...harrisCheeks,...upperWalls].map(poly=>makePath(poly));
  const pendletonStairPlan=(start,end,inner,outer)=>[
    eastRange.point(start,inner),eastRange.point(end,inner),
    eastRange.point(end,outer),eastRange.point(start,outer)
  ];
  const {start,tread,count,end,inner,outer}=frontSteps,landingStart=start+tread*count;
  const pendletonStair=feature({poly:pendletonStairPlan(start,end,inner,outer)});
  const pendletonLanding=makePath(pendletonStairPlan(landingStart,end,inner,outer));
  const pendletonStairWall=feature({poly:pendletonStairPlan(start,end,-walkingClearance,inner+walkingClearance)});
  const pendletonSteps=Array.from({length:count},(_,i)=>{
    const t=start+i*tread;
    return makePath([eastRange.point(t,inner),eastRange.point(t,outer)],false);
  });
  const stoneDavisEntry=stoneDavisEntryPavingPolys.map(poly=>feature({poly}));
  const stoneDavisTreads=stoneDavisTreadLines.map(points=>makePath(points,false));
  const stoneDavisRails=stoneDavisRailLines.map(points=>makePath(points,false));
  const studyEntry=feature({poly:studyPavingPlan}),studyTreads=studyTreadPlan.map(points=>makePath(points,false));
  const harambeeEntry=harambeePavingPlan.map(poly=>feature({poly}));
  const harambeeTreads=harambeeTreadPlan.map(points=>makePath(points,false));
  const harambeeRails=harambeeRailPlan.map(points=>makePath(points,false));
  const insteadWalk=feature({poly:insteadWalkPlan}),insteadStair=feature({poly:insteadStairPlan});
  const beebeRoadPaths=beebeRoadPathPlans.map(poly=>feature({poly}));
  const beebeRoadStairs=feature({poly:beebeRoadSteps});
  const beebeRoadRails=[beebeRoadPathRail,...beebeRoadStairRails].map(line=>makePath(line,false));
  const beebeRoadRisers=beebeRoadTreads.map(line=>makePath(line,false));
  const shakespeareWalk=feature({poly:shakespeareWalkPlan});
  const shakespeareStair=feature({poly:shakespeareStairPlan}),shakespeareSteps=makePath(shakespeareStepPlan);
  const shakespeareTreadLines=shakespeareTreads.map(points=>makePath(points,false));
  const simpsonWalk=feature({poly:simpsonWalkPlan}),simpsonStair=feature({poly:simpsonStairPlan});
  const simpsonTreadLines=simpsonTreads.map(points=>makePath(points,false));
  const simpsonRailLines=simpsonRails.map(points=>makePath(points,false));
  const whitinWestWalk=feature({poly:whitinWestApron}),whitinWestStair=feature({poly:whitinWestPlan});
  const whitinWestTreadLines=whitinWestTreads.map(points=>makePath(points,false));
  const whitinWestRailLines=whitinWestRails.map(points=>makePath(points,false));
  const greenQuadApron=feature({poly:greenQuadPlan}),greenQuadHandrail=makePath(greenQuadRail,false);
  const greenQuadRisers=greenQuadTreads.map(points=>makePath(points,false));
  const insteadTreadLines=insteadTreads.map(points=>makePath(points,false));
  const insteadRailLines=insteadRails.map(points=>makePath(points,false));
  const dowerEntry=dowerPorchMap.map(poly=>feature({poly}));
  const dowerTreads=dowerPorchTreads.map(points=>makePath(points,false));
  const davisService=davisServiceMap.map(poly=>feature({poly}));
  const davisServiceLines=davisServiceTreads.map(points=>makePath(points,false)),davisServiceRailLines=davisServiceRails.map(points=>makePath(points,false));
  const batesDeck=feature({poly:batesCourtyard});
  const batesPaving=feature({poly:batesCourtyardApproach});
  const batesServiceRoof=feature({poly:batesKitchenProjection});
  const batesGuardLines=batesCourtyardGuards.map(points=>makePath(points,false));
  const batesFixtures=[batesCourtyardPlanter,...batesTableFootprints].map(poly=>feature({poly}));
  const acornsEntry=acornsTerraceMap.map(poly=>feature({poly}));
  const acornsTreads=acornsTerraceTreads.map(points=>makePath(points,false));
  const acornsRails=acornsTerraceRails.map(points=>makePath(points,false));
  const acornsScreen=makePath(acornsScreenLine,false);
  const plaza=feature({poly:davisPavingOutline}),island=feature({poly:davisPlantingIsland});
  const gravel=feature({poly:floraOutline}),kaoPlan=kaoPavers.map(poly=>feature({poly}));
  const slaterEntry=slaterPavingPlan.map(poly=>feature({poly}));
  const slaterTreads=slaterTreadLines.map(points=>makePath(points,false));
  const slaterRails=slaterRailLines.map(points=>makePath(points,false));
  const ridgewayPlan=ridgewayPavingPlan.map(poly=>feature({poly}));
  const lakeHousePlan=[...lakeHouseEntryPlan,lakeHouseEastPlan].map(poly=>feature({poly}));
  const lakeHouseTreads=lakeHouseTreadLines.map(points=>makePath(points,false));
  const lakeHouseRails=[...lakeHouseRailLines,...lakeHouseEastRails].map(points=>makePath(points,false));
  const mungerNorthWalk=feature({poly:mungerNorthPlan});
  const ridgewayStepLines=ridgewayTreads.map(points=>makePath(points,false));
  const ridgewayRailLines=ridgewayRails.map(points=>makePath(points,false));
  const cornerStairs=cornerStairPlans.map(poly=>feature({poly}));
  const cornerStairLines=cornerTreads.map(line=>makePath(line,false));
  const childrenWalk=feature({poly:childrensWalkPlan});
  const childrenPorch=feature({poly:childrensCenterPlan}),childrenTreads=childrensCenterTreads.map(points=>makePath(points,false));
  const cedarPorch=feature({poly:cedarPorchPlan});
  const cedarTreads=cedarPorchTreads.map(points=>makePath(points,false));
  const hayTerrace=feature({poly:hayTerraceTrace});
  const haySidePath=feature({poly:hayEastWalk});
  const hayBeds=hayTreeBeds.map(poly=>feature({poly}));
  const hayTreads=[...haySeatTrace,...hayStairTrace].map(points=>makePath(points,false));
  const quadForecourts=quadForecourtPlans.map(poly=>feature({poly}));
  const peacePlaza=peacePlazaPlans.map(poly=>feature({poly}));
  const peaceEdging=peacePlazaEdge.map(poly=>feature({poly}));
  const quadStairs=[beebeStairPlan,shaferStairPlan].map(poly=>feature({poly}));
  const quadTreads=[...beebeTreadLines,...shaferTreadLines].map(points=>makePath(points,false));
  const foundersStair=feature({poly:foundersTerraceStairPlan});
  const foundersUpper=foundersTerraceUpperPlans.map(poly=>feature({poly}));
  const westStairPlan=foundersWestStairPlan.map(poly=>feature({poly})),westStairTreads=foundersWestTreads.map(line=>makePath(line,false));
  const westStairRail=makePath(foundersWestRail,false);
  const foundersTreads=foundersTerraceTreads.map(points=>makePath(points,false));
  const foundersRails=foundersTerraceRails.map(points=>makePath(points,false));
  const jewettPaving=[jewettUpperPaving,jewettUpperFlight].map(poly=>feature({poly}));
  const jewettSteps=jewettTreads.map(line=>makePath(line,false)),jewettWalls=jewettCheeks.map(line=>makePath(line,false));
  const towerLakePaving=towerLakePlans.map(poly=>feature({poly}));
  const chapelWestBounds=feature({poly:houghtonPaving[0]});
  const chapelStepLines=chapelWestTreads.map(points=>makePath(points,false));
  const chapelRailLine=makePath(chapelWestRail,false);
  const towerLakeStepLines=towerLakeTreads.map(points=>makePath(points,false));
  const towerLakeRailLines=towerLakeRails.map(points=>makePath(points,false));
  const zetaSteps=zetaTreadLines.map(points=>makePath(points,false));
  const zetaLanding=makePath([zetaPoint(-.18,-1.55),zetaPoint(8.74,-1.55),zetaPoint(8.74,-.01),zetaPoint(-.18,-.01)]);
  const zetaWalk=makePath(zetaPath);
  const wangOutline=buildings.find(b=>b.name==='Lulu Chow Wang Campus Center');
  const wangLower=makePath(wangGroundStorey),wangPierPlans=wangBlocks.map(b=>makePath(b.poly));
  const wangRampPlan=makePath([...wangDeck.map(pair=>pair[0]),...wangDeck.map(pair=>pair[1]).reverse()].map(([x,,z])=>[x,z]));
  const wangNorthPlan=makePath([...wangNorthDeck.map(pair=>pair[0]),...wangNorthDeck.map(pair=>pair[1]).reverse()].map(([x,,z])=>[x,z]));
  const wangNorthApron=makePath(wangNorthApronPlan);
  const garageBays=garageEntryMap.map(poly=>feature({poly}));
  const garageApron=feature({poly:garageEntryApron});
  const keohaneWalks=keohaneCoveredTraces.map(points=>makePath(points,false));
  const shepardShrubs=shepardHedge.map(({poly})=>feature({poly}));
  const davisAccessWalk=feature({poly:davisAccessPlan});
  const davisUnderpass=makePath([davisPassagePoint(1.55,0),davisPassagePoint(22.1,0)],false);
  const towerPassages=makeTowerPassages(),towerWays=towerPassageLines.map(points=>feature({points}));
  const boatDocks=[...butlerDocks,...butlerApproaches].map(feature);
  const spoonholders=spoonholderLayouts(geo.paths),spoonholderDecks=spoonholders.map(site=>feature({poly:site.polygon}));
  const springPlanting=feature({poly:daffodilHill});
  const valleyBeds=[...valleyMeadows,valleyMarsh].map(feature);
  const longfellowBasin=feature({poly:longfellowBasinOutline});
  const greens=geo.greens.map(feature), woods=geo.woods.map(feature), campus=makePath(geo.campus);
  const canopy=mapCanopy(geo,kaoVergeTrees);
  const mapGround=geo.dem?.heights?{...geo.dem,heights:Float32Array.from(geo.dem.heights)}:geo.dem;
  if(mapGround?.heights){
    const ground=(x,z)=>sampleGrid(mapGround,x,z);
    smoothAlumnaeValley(mapGround,geo.paths);
    gradeTowerBankTrails(mapGround,geo.paths);
    gradeAcornsApproach(mapGround,ground);
    gradeFoundersApproach(mapGround,ground);
    gradeQuadForecourts(mapGround);
    gradePendletonEastLanding(mapGround);
    gradeJewettWalk(mapGround);
    gradeWangNorthBank(mapGround);
    gradeFloraLink(mapGround);
    gradeSlaterForecourt(mapGround,ground);
  }
  const waterAt=buildWaterQuery(geo);
  const bank=mapGround?.heights?gradeCampusDrives(mapGround,geo.paths,waterAt.waterBody):null;
  const contour=contourPath(coarseGrid(mapGround,10));
  const rawGround=(x,z)=>bank?.(x,z)??sampleGrid(mapGround,x,z);
  const terrain=(x,z)=>foundersTerrainHeight(rawGround,x,z);
  const keohaneSteps=keohaneStairSections(terrain),keohaneRail=createKeohaneRail(keohaneSteps);
  const shepardTop=createShepardHedgeTop(terrain);
  const keohaneTreads=keohaneSteps.map(face=>feature({poly:face.map(([x,,z])=>[x,z])}));
  const keohaneGuard=makePath(keohaneRail.trace,false);
  function keohaneTreadHeight(x,z){
    if(x< -455||x> -446||z< -243||z> -237)return null;
    for(const face of keohaneSteps){
      const y=triangleFanHeight(x,z,face);
      if(y!==null)return y;
    }
    return null;
  }
  const slater=createSlaterEntry(terrain),stoneApron=createStoneDavisApron(terrain);
  const ridgeway=createRidgewayEntry(terrain),lakeHouse=createLakeHouseEntry(terrain),lakeHouseEast=createLakeHouseEastApproach(terrain),mungerNorth=createMungerNorthEntry(terrain);
  const instead=createInsteadPorch(terrain),whitinWest=createWhitinWestEntry(terrain),simpson=createSimpsonPorch(terrain);
  const hay=createHayAmphitheater(terrain),harris=createHarrisStair(terrain),westStair=createFoundersWestStair(terrain);
  const beebeRoad=createBeebeRoadSite(terrain);
  const presidentGarden=geo.buildings[282] ? createPresidentGarden(terrain,geo.buildings[282].poly)
    : {shrubs:[],height:()=>null,guardTop:()=>-Infinity};
  const floraCourt=createFloraCourt(terrain),kaoCourt=createKaoCourt(terrain);
  const stairFloor=(x,z)=>keohaneTreadHeight(x,z)??cottageHeight(x,z,terrain)??greenPortalHeight(x,z,terrain)??floraCourt.height(x,z)??kaoCourt.height(x,z)??acornsTerraceHeight(x,z,terrain)??modularEntryHeight(x,z,terrain)??childrensEastDeckHeight(x,z,terrain)??westStair.height(x,z)??harris.height(x,z)??hay.height(x,z)??slater.height(x,z)??ridgeway.height(x,z)??mungerNorth.height(x,z)??lakeHouse.height(x,z)??lakeHouseEast.height(x,z)??instead.height(x,z)??simpson.height(x,z)??beebeRoad.height(x,z)??whitinWest.height(x,z)??continuingEducationHeight(terrain,x,z)??pendletonHeight(x,z,terrain)??stoneDavisEntryHeight(x,z)??stoneApron.height(x,z)??studyHeight(x,z,terrain)??davisServiceHeight(x,z,terrain)??yardWallHeight(x,z)??cheeverPorchHeight(x,z,terrain)??presidentGarden.height(x,z)??presidentPorticoHeight(x,z,terrain)??peacePlazaHeight(terrain,x,z)??davisPlazaHeight(x,z,terrain)??campusStairOrForecourtHeight(terrain,x,z);
  const gardenMap=createBotanicMap(geo);
  const ripples=[];
  const held=new Set();
  const [xmin,zmin,xmax,zmax]=geo.bounds;
  let celebrating=false;
  let x=0,z=0,yaw=Math.PI,facing=yaw,riding=false,screen='title',phase=0;
  let elevation=0,vY=0,walkingJump=false,airborne=false,time='day',elapsed=0,lastReport=-1,zoomFactor=1;
  let width=1,height=1,dpr=1,dirty=true,frameScale=1,touchRun=false;
  let dragId=null,lastX=0,camX=x,camZ=z;
  let rightPad=0, forwardPad=0, bikeSpeed=0;
  let waterHere=null, speed=0, strokeX=0, strokeZ=0, lastStroke=0, lastWaveDraw=0;
  let progress=seasonLook('summer').progress,palette=walkingSeason(palettes.day,progress,null);
  let hoopOverlay=null,lifeOverlay=null,pace=loadPace();
  let entrance=null,entryShapes=[],walkingTrail=null;
  let seat=null;
  const segments=geo.paths.flatMap(p=>p.points.slice(1).map((b,i)=>({a:p.points[i],b,width:p.width||2.3})));
  const garden=gardenBenches(terrain,segments,dryAt);
  const benches=campusBenches({paths:geo.paths,ground:terrain,garden});
  function seatOption(){
    if(screen!=='play'||celebrating||seat||waterHere||riding||airborne||walkingJump||canSit?.()===false)return null;
    return nearbySeat(benches,{x,z},dryAt,historicalWhitinHouse);
  }
  function stand(){
    if(!seat)return;
    [x,z]=seat.exit;seat=null;dirty=true;
  }
  function toggleSeat(){
    if(screen!=='play'||celebrating)return false;
    if(seat)stand();
    else{
      seat=seatOption();
      if(!seat)return false;
      x=seat.x;z=seat.z;facing=yaw=seat.bench.angle;
      speed=0;
    }
    resetInput();dirty=true;notify();return true;
  }
  function rotate(dx) {yaw-=dx*.006;dirty=true;}
  const touch=createTouchInput({
    canvas,signal,keysHost,active:()=>screen==='play',
    move(right,forward){rightPad=right;forwardPad=forward;},
    sprint(on){touchRun=on;},look:rotate,
    pace:{label:()=>paces[pace].name,next(){setPace(nextPace(pace));}},
    zoom(factor){zoomFactor=clamp(zoomFactor/factor,.55,2.4);dirty=true;},
    // The same two keys as the 3D walk, so the page's own Bicycle button gives way to them here too.
    actions:[
      {id:'jump',label:()=>waterHere?.deep&&shoreAhead()?'Climb out':'Jump',disabled:()=>Boolean(waterHere)&&!shoreAhead(),down(){jump();}},
      {id:'bike',label:()=>riding?'Dismount':'Bicycle',disabled:()=>Boolean(waterHere),up(){toggleBike();}}
    ]
  });
  function setPace(next){
    if(!paces[next]||next===pace)return Boolean(paces[next]);
    pace=next;savePace(pace);touch.sync();notify();return true;
  }
  function resetInput(){held.clear();touch.reset();rightPad=forwardPad=0;touchRun=false;dragId=null;}
  function state(){
    const swimming=Boolean(waterHere?.deep),wading=Boolean(waterHere)&&!swimming;
    const move=seat?'sit':swimming?'swim':wading?'wade':riding?'ride':airborne?'air':'ground';
    return {x,y:elevation,airborne,z,yaw,seated:!!seat,bench:seat?.bench,celebrating,sitKey:bindings.sit,facing,riding,swimming,wading,climbOut:swimming&&Boolean(shoreAhead()),waterName:waterHere?.body.name||'',move,speed,active:screen==='play',pace:paces[pace].id,travelSpeed:riding?bikeTop(pace,touchRun||pressed('run'))+2.5:footSpeed(pace,touchRun||pressed('run'))};
  }
  function notify(){onState?.(state());lastReport=elapsed;}
  let classTint;
  function setScreen(next){if(next==='play')classTint=currentClass()?.hex;if(next==='title')stand();screen=next;resetInput();touch.sync();dirty=true;notify();}
  function openAt(px,pz,feet=-Infinity,approach=feet){
    if(privateShore(px,pz)&&!waterAt(px,pz))return false;
    if(feet<shepardTop(px,pz,walkingClearance)||feet<keohaneRail.guardTop(px,pz))return false;
    if(feet<presidentGarden.guardTop(px,pz,walkingClearance)||casaBarrier(px,pz,approach,terrain)||jewettLowWallAt(px,pz,walkingClearance)||collinsFurniture(px,pz,walkingClearance)||floraFurniture(px,pz,walkingClearance)||kaoFurniture(px,pz,walkingClearance))return false;
    if(childrensCenterPierBarrier(px,pz,.3)||feet<westStair.guardTop(px,pz)||harris.guard(px,pz,feet,walkingClearance)||hay.barrier(px,pz,feet)||cedarGabledPierBarrier(px,pz,.3)||onSlaterRail(px,pz)||onSlaterColumn(px,pz)||ridgewayEntryBarrier(px,pz,feet)||lakeHouseRailBarrier(px,pz,feet)||lakeHouseEastGuard(px,pz,feet)||instead.guard(px,pz,feet)||simpson.guard(px,pz,feet)||beebeRoad.guard(px,pz,feet)||whitinWest.guard(px,pz,feet))return false;
    if(wangNorthGuard(px,pz)||wangApproachGuard(px,pz)||jewettSideBarrier(terrain,px,pz,feet)||wangPierAt(px,pz)||inside(px,pz,pendletonStairWall)||feet<stairGuardTop(terrain,px,pz)||towerLakeLandingBarrier(px,pz))return false;
    return px>xmin&&px<xmax&&pz>zmin&&pz<zmax&&!clubBridgeBarrier(px,pz)&&!spoonholders.some(site=>site.railAt(px,pz))&&!garageEntryBarrier(px,pz)&&!batesCourtyardBarrier(px,pz,.3)&&!longfellowBasinContains(px,pz)&&!persephoneBlocks(px,pz,.3)&&!eastLodgeBlocks(px,pz,.3)&&!mcafeePierBarrier(px,pz,.3)&&!pendletonFacadeClearance(px,pz)&&!pendletonGuard(px,pz,feet,terrain)&&!mungerCourtBarrier(px,pz)&&!peacePlazaBarrier(px,pz,walkingClearance)&&!harambeeEntryBarrier(px,pz)&&!dowerPorchBarrier(px,pz)&&!acornsTerraceBarrier(px,pz)&&!stoneDavisEntryBarrier(px,pz)&&!davisServiceBarrier(px,pz,feet,terrain)&&!yardWallBarrier(px,pz,feet)&&!buildings.some(shape=>
      present(shape)&&inside(px,pz,shape,shape.clearance)&&!(shape.name==='Bates/Freeman/McAfee (New Dorms)'&&mcafeeCourtPassage(px,pz))&&!(shape.soffit&&pendletonBridgePassage(px,pz))&&!(shape.name==='Davis Parking Facility'&&garageEntryPocket(px,pz))&&!(shape.name==='Davis Museum'&&(davisEntrancePassage(px,pz)||davisStairPassage(px,pz)))&&
      !((shape.name==='Harambee House'||shape.name==='Shakespeare')&&porchPassage(px,pz))&&
      !(shape.name==='Zeta Alpha House'&&zetaPorticoPassage(px,pz))&&
      !(shape.name==='Nehoiden Golf House'&&golfPorchPassage(px,pz))&&
      !(shape.name==='Keohane Sports Center'&&keohanePassage(px,pz))&&
      !(shape.name==='Whitin Observatory'&&whitinWestRecess(px,pz))&&
      !(shape.name==='Jewett Arts Center'&&jewettPassage(px,pz))&&
      !(shape.name==='Green Hall and Founders Hall'&&drive.canPass(px,pz))&&
      !(shape.name==='Tower Court / Claflin Hall / Severance Hall'&&towerPassages.canPass(px,pz))&&
      !(shape.name==='Lulu Chow Wang Campus Center'&&(wangNorthPassage(px,pz)||wangApproachPassage(px,pz)||wangUndercroft(px,pz))));
  }
  function dryAt(px,pz){return openAt(px,pz)&&!waterAt(px,pz);}
  function findSpawn(px,pz){
    const spot=geo.landmarks.find(p=>Math.hypot(p.x-px,p.z-pz)<1);
    if(spot?.arrival && dryAt(...spot.arrival)) return {x:spot.arrival[0],z:spot.arrival[1]};
    if(dryAt(px,pz)) return {x:px,z:pz};
    for(let r=3;r<200;r+=3) for(let j=0;j<16;j++){
      const a=j*TAU/16,sx=px+Math.cos(a)*r,sz=pz+Math.sin(a)*r;
      if(dryAt(sx,sz))return {x:sx,z:sz};
    }
    const arrival=geo.landmarks.find(p=>p.arrival&&dryAt(...p.arrival))?.arrival;
    return arrival?{x:arrival[0],z:arrival[1]}:null;
  }
  function teleport(px,pz,bearing,avatarFacing) {
    if(!Number.isFinite(px)||!Number.isFinite(pz))return false;
    const p=findSpawn(px,pz);
    if(!p)return false;
    seat=null;x=camX=p.x;z=camZ=p.z;yaw=bearing??Math.PI;facing=avatarFacing??yaw;
    elevation=vY=bikeSpeed=speed=0;walkingJump=airborne=false;waterHere=null;ripples.length=0;resetInput();
    if(riding){riding=false;onBikeChange?.(false);}
    dirty=true;notify();return true;
  }
  function toggleBike(){
    if(screen!=='play'||waterHere)return;
    stand();riding=!riding;bikeSpeed=0;
    if(riding)facing=yaw;
    onBikeChange?.(riding);dirty=true;notify();
  }
  // Dry ground within reach ahead of someone in the water, or null. The jump key hops out onto it.
  function shoreAhead(){
    if(!waterHere)return null;
    const dx=Math.sin(facing),dz=Math.cos(facing);
    for(let d=.2;d<=1.61;d+=.2){
      const sx=x+dx*d,sz=z+dz*d;
      if(!openAt(sx,sz))break;
      if(waterAt(sx,sz))continue;
      const deck=waterAt.deckAt(sx,sz);
      if(deck!==null&&deck>waterHere.surface+1.0)break;
      return [sx,sz];
    }
    return null;
  }
  function jump(){
    if(screen!=='play'||airborne||vY)return;
    stand();
    if(waterHere){
      const out=shoreAhead();
      if(!out)return;
      ripples.push({x,z,start:elapsed,splash:true});
      [x,z]=out;waterHere=null;speed=0;elevation=.12;vY=2.3;airborne=true;dirty=true;notify();return;
    }
    walkingJump=!riding;
    vY=riding?3.8:jumpSpeed;airborne=true;dirty=true;
  }
  const arrows={forward:'ArrowUp',back:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
  const actions=['forward','back','left','right','run','bike','jump','lookLeft','lookRight','sit'];
  const accepted=new Set(['Escape',...Object.values(arrows),...actions.map(action=>bindings[action])]);
  const pressed=action=>held.has(bindings[action])||(bindings[action]==='ShiftLeft'&&held.has('ShiftRight'))||held.has(arrows[action]);
  window.addEventListener('keydown',e=>{
    const code=e.code==='ShiftRight'?'ShiftLeft':e.code;
    if(celebrating||screen!=='play'||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
    if(e.defaultPrevented||e.target?.closest?.('dialog')||document.querySelector?.('dialog[open], #hudOptions[open]'))return;
    const chosen=paceForKey(code,bindings);
    if(chosen!==null){e.preventDefault();if(!e.repeat)setPace(chosen);return;}
    if(!accepted.has(code))return;
    if(e.code==='Space'&&e.target?.closest?.('button,a,summary')&&e.target.matches(':focus-visible'))return;
    e.preventDefault();
    if(seat&&e.repeat&&!held.has(e.code))return;
    held.add(e.code);if(e.repeat)return;
    if(e.code==='Escape'){setScreen('pause');onPause?.();}
    if(code===bindings.sit)toggleSeat();
    if(code===bindings.bike)toggleBike();if(code===bindings.jump)jump();
  },{signal});
  window.addEventListener('keyup',e=>held.delete(e.code),{signal});
  window.addEventListener('blur',resetInput,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput();},{signal});
  canvas.addEventListener('pointerdown',e=>{if(['touch','pen'].includes(e.pointerType)||screen!=='play'||dragId!==null)return;dragId=e.pointerId;lastX=e.clientX;canvas.setPointerCapture(dragId);},{signal});
  canvas.addEventListener('pointermove',e=>{if(dragId!==e.pointerId)return;rotate(e.clientX-lastX);lastX=e.clientX;},{signal});
  for(const type of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(type,e=>{if(e.pointerId===dragId)dragId=null;},{signal});
  canvas.addEventListener('wheel',e=>{if(screen!=='play')return;e.preventDefault();zoomFactor=clamp(zoomFactor*Math.exp(-e.deltaY*(e.deltaMode===1?.07:.001)),.55,2.4);dirty=true;},{passive:false,signal});
  function update(delta) {
    if(celebrating||screen!=='play')return;
    const dt=clamp(delta,0,.07);
    elapsed+=dt;
    const forward=forwardPad+Number(pressed('forward'))-Number(pressed('back'));
    const right=rightPad+Number(pressed('right'))-Number(pressed('left'));
    if(seat&&(forward||right)){stand();notify();}
    const oldX=x,oldZ=z;
    const feet=walkingJump?stairFloor(x,z)+elevation:-Infinity;
    const turn=Number(pressed('lookLeft'))-Number(pressed('lookRight'));
    if(turn){yaw+=turn*dt*1.65;dirty=true;}
    const sprint=touchRun||pressed('run');
    if(riding){
      const input=bikeControls(right,forward,sprint);
      // The map's bicycle has always gone a little faster than the 3D one: 9.5 m/s at a walk, as before.
      const fast=fastStroke(pace,sprint),top=bikeTop(pace,sprint)+2.5;
      if(input.forward) bikeSpeed=Math.min(top,bikeSpeed+(fast?3.8:2.8)*dt);
      else if(input.back) bikeSpeed=Math.max(-1.3,bikeSpeed-(bikeSpeed>0?6.5:1.6)*dt);
      else bikeSpeed-=Math.sign(bikeSpeed)*Math.min(Math.abs(bikeSpeed),(.12+.004*bikeSpeed*bikeSpeed)*dt);
      const speed=Math.abs(bikeSpeed);
      facing+=input.steer*2.4/(1+.28*speed)*Math.min(1,speed/1.2)*Math.sign(bikeSpeed)*dt;
      const stride=bikeSpeed*dt;
      const nx=x+Math.sin(facing)*stride, nz=z+Math.cos(facing)*stride;
      // Sample a long frame every short step so the bike cannot skip over a post.
      const parts=Math.ceil(Math.abs(stride)/longestStep);
      let clear=true;
      for(let i=1;i<=parts&&clear;i++)clear=dryAt(x+(nx-x)*i/parts,z+(nz-z)*i/parts);
      if(clear){x=nx;z=nz;}else bikeSpeed=0;
      if(speed>.01)dirty=true;
    }else if(forward||right){
      const rate=waterHere?waterSpeed({water:waterHere,swimming:waterHere.deep},fastStroke(pace,sprint)):footSpeed(pace,sprint);
      const stride=rate*dt/Math.max(1,Math.hypot(forward,right));
      const dx=(forward*Math.sin(yaw)-right*Math.cos(yaw))*stride;
      const dz=(forward*Math.cos(yaw)+right*Math.sin(yaw))*stride;
      for(let i=0,parts=Math.max(1,Math.ceil(stride/longestStep));i<parts;i++){
        // Walk onto the porch from its high side. A location query or
        // spawn has no previous step, so it tests just the standing space.
        const approach=walkingJump?feet:stairFloor(x,z);
        if(openAt(x+dx/parts,z,feet,approach))x+=dx/parts;
        if(openAt(x,z+dz/parts,feet,approach))z+=dz/parts;
      }
      facing=Math.atan2(dx,dz);phase+=Math.hypot(x-oldX,z-oldZ);dirty=true;
    }
    speed=dt?Math.hypot(x-oldX,z-oldZ)/dt:0;
    const before=waterHere;
    if(x!==oldX||z!==oldZ)waterHere=riding?null:waterAt(x,z);
    const crossed=before?.body!==waterHere?.body;
    const transition=crossed||Boolean(before?.deep)!==Boolean(waterHere?.deep);
    if(waterHere?.deep){elevation=vY=0;walkingJump=airborne=false;}
    if(crossed||waterHere&&(Math.hypot(x-strokeX,z-strokeZ)>.8||elapsed-lastStroke>1.65)){
      ripples.push({x,z,start:elapsed,splash:crossed});
      strokeX=x;strokeZ=z;lastStroke=elapsed;
    }
    while(ripples.length&&elapsed-ripples[0].start>1.85){ripples.shift();dirty=true;}
    if((waterHere||ripples.length)&&elapsed-lastWaveDraw>.055){lastWaveDraw=elapsed;dirty=true;}
    if(walkingJump){
      const ground=stairFloor(x,z),guard=Math.max(presidentGarden.guardTop(x,z,walkingClearance),shepardTop(x,z,walkingClearance),keohaneRail.guardTop(x,z),westStair.guardTop(x,z),stairGuardTop(terrain,x,z));
      const floor=guard<=feet?Math.max(ground,guard):ground;
      const nextFeet=feet+(vY-.5*jumpGravity*dt)*dt;
      vY-=jumpGravity*dt;
      airborne=nextFeet>floor;
      elevation=Math.max(floor,nextFeet)-ground;
      if(!airborne){vY=0;walkingJump=elevation>0;}
      dirty=true;
    }else if(airborne){
      vY-=13*dt;elevation=Math.max(0,elevation+vY*dt);
      if(!elevation){vY=0;airborne=false;}
      dirty=true;
    }
    if(Math.hypot(x-camX,z-camZ)>.015){
      const ease=1-Math.exp(-7*dt);camX+=(x-camX)*ease;camZ+=(z-camZ)*ease;dirty=true;
    }
    if(transition||elapsed-lastReport>.12)notify();
  }
  function resize() {
    const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight),r=Math.min(window.devicePixelRatio||1,2);
    if(w===width&&h===height&&r===dpr)return;
    width=w;height=h;dpr=r;canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);dirty=true;
  }
  function drawTopography(p,visible,roads,houses){
    ctx.fillStyle=p.campus;ctx.fill(campus);
    for(const [features,color] of [[greens,p.green],[woods,p.woods]]){
      ctx.fillStyle=color;for(const f of features)if(visible(f))ctx.fill(f.path);
    }
    for(const trees of canopy)if(visible(trees)){
      if(p.leaf>.03){ctx.fillStyle=p.deciduous;ctx.globalAlpha=.36*p.leaf;ctx.fill(trees.deciduous);}
      ctx.fillStyle=p.evergreen;ctx.globalAlpha=.41;ctx.fill(trees.evergreen);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle=p.contour;ctx.lineWidth=.32;ctx.globalAlpha=.54;ctx.stroke(contour);ctx.globalAlpha=1;
    for(const bed of valleyBeds)if(visible(bed)){
      ctx.fillStyle=bed.poly===valleyMarsh.poly?(time==='night'?'#485b49':'#9eae80'):(time==='night'?'#5c604e':'#c3bf88');
      ctx.fill(bed.path);
    }
    for(const w of water)if(visible(w)){
      ctx.fillStyle=p.ice??p.water;ctx.fill(w.path,'evenodd');ctx.save();ctx.clip(w.path,'evenodd');
      if(p.ice){
        ctx.strokeStyle=p.water;
        for(const [margin,alpha] of [[iceMargin.solid,.35],[iceMargin.open,1]]){
          ctx.lineWidth=2*margin;ctx.globalAlpha=alpha;ctx.stroke(w.path);
        }
      }
      ctx.strokeStyle=p.wave;
      for(const n of [11,5,1]){ctx.globalAlpha=.23;ctx.lineWidth=n;ctx.stroke(w.path);}ctx.restore();
    }
    if(daffodilsInBloom(progress)&&visible(springPlanting)){
      ctx.fillStyle=time==='night'?'#8c7952':'#d5c269';
      ctx.globalAlpha=.64;ctx.fill(springPlanting.path);ctx.globalAlpha=1;
    }
    ctx.fillStyle=p.road;for(const a of aprons)if(visible(a))ctx.fill(a.path);
    for(const outline of [true,false]){
      for(const r of roads){
        if(isSpoonholder(r))continue;
        if(r.osmWay===clubBridgeWay){
          ctx.strokeStyle=outline?p.edge:'#747672';ctx.lineWidth=outline?2.5:2.2;ctx.stroke(r.path);
          if(!outline)drawClubBridgePlan(ctx);
          continue;
        }
        const trail=['path','footway','steps','track'].includes(r.kind);
        ctx.strokeStyle=outline?p.edge:isPaintshopBoardwalk(r)?'#9a8166':trail?p.path:p.road;
        if(r.profiled){
          if(outline){ctx.lineWidth=.85;ctx.stroke(r.path);}
          else{ctx.fillStyle=p.road;ctx.fill(r.path);}
          continue;
        }
        ctx.lineWidth=Math.max(1,r.width)+(outline?.85:0);ctx.stroke(r.path);
      }
    }
    if(visible(davisAccessWalk)){ctx.fillStyle=p.path;ctx.fill(davisAccessWalk.path);}
    if(visible(batesDeck)){
      ctx.fillStyle=p.roof;ctx.fill(batesServiceRoof.path);
      ctx.fillStyle=p.road;ctx.fill(batesPaving.path);
      ctx.fillStyle=p.path;ctx.fill(batesDeck.path);
      ctx.fillStyle=p.edge;for(const shape of batesFixtures)ctx.fill(shape.path);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.33;
      for(const rail of batesGuardLines)ctx.stroke(rail);
    }
    if(stoneDavisEntry.some(visible)){
      ctx.fillStyle=p.road;
      for(const a of stoneDavisEntry)ctx.fill(a.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.19;
      for(const line of stoneDavisTreads)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.28;
      for(const line of stoneDavisRails)ctx.stroke(line);
    }
    if(visible(childrenWalk)){ctx.fillStyle=p.road;ctx.fill(childrenWalk.path);}
    if(visible(childrenPorch)){
      ctx.fillStyle=p.road;ctx.fill(childrenPorch.path);ctx.strokeStyle=p.edge;ctx.lineWidth=.15;for(const line of childrenTreads)ctx.stroke(line);
    }
    if(visible(cedarPorch)){
      ctx.fillStyle=p.road;ctx.fill(cedarPorch.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;for(const line of cedarTreads)ctx.stroke(line);
    }
    if(visible(hayTerrace)){
      ctx.fillStyle='#b0ab9d';ctx.fill(hayTerrace.path);
      ctx.strokeStyle='#878174';ctx.lineWidth=.19;
      for(const path of hayTreads)ctx.stroke(path);
      ctx.fillStyle='#796f5b';for(const bed of hayBeds)ctx.fill(bed.path);
    }
    if(visible(haySidePath)){ctx.fillStyle='#606260';ctx.fill(haySidePath.path);}
    if(quadForecourts.some(visible)||quadStairs.some(visible)){
      ctx.fillStyle=p.road;
      for(const item of [...quadForecourts,...quadStairs])if(visible(item))ctx.fill(item.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;
      for(const line of quadTreads)ctx.stroke(line);
    }
    if(westStairPlan.some(visible)){
      ctx.fillStyle=p.road;for(const shape of westStairPlan)ctx.fill(shape.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.16;for(const line of westStairTreads)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.19;ctx.stroke(westStairRail);
    }
    if(visible(foundersStair)||foundersUpper.some(visible)){
      ctx.fillStyle=p.road;for(const path of [foundersStair,...foundersUpper])if(visible(path))ctx.fill(path.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.16;
      for(const line of foundersTreads)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.14;
      for(const line of foundersRails)ctx.stroke(line);
    }
    if(peacePlaza.some(visible)){
      ctx.fillStyle=p.road;for(const f of peacePlaza)ctx.fill(f.path);
      ctx.fillStyle=p.rim;for(const f of peaceEdging)ctx.fill(f.path);
    }
    if(visible(chapelWestBounds)){
      ctx.strokeStyle=p.edge;ctx.lineWidth=.13;for(const line of chapelStepLines)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.14;ctx.stroke(chapelRailLine);
    }
    if(jewettPaving.some(visible)){
      ctx.fillStyle=p.road;for(const f of jewettPaving)ctx.fill(f.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.16;for(const line of jewettSteps)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.29;for(const line of jewettWalls)ctx.stroke(line);
      ctx.fillStyle=p.rim;for(const [x,z] of jewettPosts)ctx.fillRect(x-.15,z-.15,.30,.30);
    }
    if(towerLakePaving.some(visible)){
      ctx.fillStyle=p.road;for(const shape of towerLakePaving)if(visible(shape))ctx.fill(shape.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.17;
      for(const line of towerLakeStepLines)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.15;
      for(const line of towerLakeRailLines)ctx.stroke(line);
      ctx.fillStyle=p.rim;
      for(const [px,pz] of towerLakePosts)ctx.fillRect(px-.22,pz-.22,.44,.44);
    }
    ctx.save();ctx.translate(1.8,2.3);ctx.fillStyle=p.shadow;
    for(const b of houses)ctx.fill(b.path,'evenodd');ctx.restore();
    for(const b of houses){
      ctx.fillStyle=p.roof;ctx.strokeStyle=p.rim;ctx.lineWidth=.55;ctx.fill(b.path,'evenodd');ctx.stroke(b.path);
      ctx.save();ctx.clip(b.path,'evenodd');ctx.translate(.7,.7);ctx.strokeStyle=p.path;ctx.globalAlpha=.5;ctx.lineWidth=.65;ctx.stroke(b.path);ctx.restore();
    }
    if(cornerStairs.some(visible)){
      ctx.fillStyle=p.road;for(const stair of cornerStairs)ctx.fill(stair.path);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.14;for(const line of cornerStairLines)ctx.stroke(line);
    }
    ctx.fillStyle=p.road;ctx.fill(zetaWalk);
    ctx.fillStyle=p.path;ctx.fill(zetaLanding);
    ctx.strokeStyle=p.rim;ctx.lineWidth=.15;
    for(const line of zetaSteps)ctx.stroke(line);
    if(garageBays.some(visible)){
      ctx.fillStyle=p.road;for(const bay of garageBays)ctx.fill(bay.path);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.21;for(const bay of garageBays)ctx.stroke(bay.path);
    }
    if(visible(garageApron)){ctx.fillStyle=p.road;ctx.fill(garageApron.path);}
    if(visible(studyEntry)){ctx.fillStyle=p.road;ctx.fill(studyEntry.path);ctx.strokeStyle=p.edge;ctx.lineWidth=.19;for(const line of studyTreads)ctx.stroke(line);}
    if(harambeeEntry.some(visible)){
      ctx.fillStyle=p.road;
      for(const a of harambeeEntry)ctx.fill(a.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.19;
      for(const line of harambeeTreads)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.24;
      for(const line of harambeeRails)ctx.stroke(line);
    }
    if(visible(insteadWalk)){
      ctx.fillStyle=p.road;ctx.fill(insteadWalk.path);
      ctx.fillStyle=p.path;ctx.fill(insteadStair.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;
      for(const line of insteadTreadLines)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.12;
      for(const line of insteadRailLines)ctx.stroke(line);
    }
    if(visible(beebeRoadPaths[0])){
      ctx.fillStyle=p.road;
      for(const path of beebeRoadPaths)ctx.fill(path.path);
      ctx.fillStyle=p.path;ctx.fill(beebeRoadStairs.path);
      ctx.strokeStyle=p.ink;ctx.lineWidth=.11;
      for(const line of [...beebeRoadRails,...beebeRoadRisers])ctx.stroke(line);
    }
    if(visible(shakespeareWalk)){
      ctx.fillStyle=p.path;ctx.fill(shakespeareWalk.path);ctx.fill(shakespeareStair.path);ctx.fill(shakespeareSteps);
      ctx.strokeStyle=p.ink;ctx.lineWidth=.12;for(const line of shakespeareTreadLines)ctx.stroke(line);
    }
    if(visible(simpsonWalk)){
      ctx.fillStyle=p.road;ctx.fill(simpsonWalk.path);
      ctx.fillStyle=p.path;ctx.fill(simpsonStair.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;
      for(const line of simpsonTreadLines)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.12;
      for(const line of simpsonRailLines)ctx.stroke(line);
    }
    if(visible(whitinWestWalk)){
      ctx.fillStyle=p.road;ctx.fill(whitinWestWalk.path);
      ctx.fillStyle=p.path;ctx.fill(whitinWestStair.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;
      for(const line of whitinWestTreadLines)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.12;
      for(const line of whitinWestRailLines)ctx.stroke(line);
    }
    if(visible(greenQuadApron)){
      ctx.fillStyle=p.path;ctx.fill(greenQuadApron.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.14;
      for(const line of greenQuadRisers)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.stroke(greenQuadHandrail);
    }
    if(dowerEntry.some(visible)){
      ctx.fillStyle=p.road;
      for(const a of dowerEntry)ctx.fill(a.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.16;
      for(const line of dowerTreads)ctx.stroke(line);
    }
    if(davisService.some(visible)){
      ctx.fillStyle=p.road;
      for(const a of davisService)ctx.fill(a.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.14;
      for(const line of davisServiceLines)ctx.stroke(line);
      ctx.strokeStyle=p.rim;for(const line of davisServiceRailLines)ctx.stroke(line);
    }
    if(visible(pendletonStair)){
      ctx.fillStyle=p.road;ctx.fill(pendletonStair.path);
      ctx.fillStyle=p.path;ctx.fill(pendletonLanding);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.17;
      for(const line of pendletonSteps)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.23;ctx.stroke(pendletonStair.path);
    }
    if(lakeHousePlan.some(visible)){
      ctx.fillStyle=p.road;for(const shape of lakeHousePlan)ctx.fill(shape.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;for(const tread of lakeHouseTreads)ctx.stroke(tread);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.16;for(const rail of lakeHouseRails)ctx.stroke(rail);
    }
    if(visible(mungerNorthWalk)){ctx.fillStyle=p.path;ctx.fill(mungerNorthWalk.path);}
    if(ridgewayPlan.some(visible)){
      ctx.fillStyle=p.road;for(const shape of ridgewayPlan)ctx.fill(shape.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;for(const tread of ridgewayStepLines)ctx.stroke(tread);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.16;for(const rail of ridgewayRailLines)ctx.stroke(rail);
    }
    for(const site of [gravel,plaza,...kaoPlan])if(visible(site)){ctx.fillStyle=p.path;ctx.fill(site.path);}
    if(visible(island)){ctx.fillStyle=p.green;ctx.fill(island.path);}
    ctx.fillStyle=p.evergreen;ctx.beginPath();
    for(const {x,z,r} of presidentGarden.shrubs){ctx.moveTo(x+r,z);ctx.arc(x,z,r,0,TAU);}
    ctx.fill();
    ctx.fillStyle=p.rim;ctx.beginPath();
    for(const group of [floraFurniturePlan,kaoFurniturePlan,collinsFurniturePlan])for(const [x,z,r] of group){
      ctx.moveTo(x+r,z);ctx.arc(x,z,r,0,TAU);
    }
    ctx.fill();
    if(slaterEntry.some(visible)){
      ctx.fillStyle=p.road;for(const shape of slaterEntry)ctx.fill(shape.path);
      ctx.strokeStyle=p.edge;ctx.lineWidth=.15;for(const tread of slaterTreads)ctx.stroke(tread);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.16;for(const rail of slaterRails)ctx.stroke(rail);
      ctx.fillStyle=p.rim;ctx.beginPath();
      for(const [cx,cz,radius] of slaterColumnPlan){ctx.moveTo(cx+radius,cz);ctx.arc(cx,cz,radius,0,TAU);}
      ctx.fill();
    }
    if(acornsEntry.some(visible)){
      ctx.fillStyle=time==='night'?'#777a72':'#b4b1a5';
      for(const a of acornsEntry){ctx.fill(a.path);ctx.strokeStyle=p.edge;ctx.lineWidth=.18;ctx.stroke(a.path);}
      ctx.strokeStyle=p.edge;ctx.lineWidth=.16;
      for(const line of acornsTreads)ctx.stroke(line);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.24;
      for(const line of acornsRails)ctx.stroke(line);
      ctx.strokeStyle=p.ink;ctx.lineWidth=.35;ctx.stroke(acornsScreen);
    }
    if(harrisPlan.some(visible)){
      ctx.fillStyle=p.road;for(const shape of harrisPlan.slice(3))ctx.fill(shape.path);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.19;
      for(const line of harrisTreads.slice(-5))ctx.stroke(line);
      for(const wall of harrisWalls)ctx.stroke(wall);
    }
    // Show covered ways above the roof overlay so walkers can follow them.
    ctx.save();ctx.strokeStyle=p.paper;ctx.lineWidth=.65;ctx.setLineDash([1,.9]);
    for(const r of roads)if(r.greenDrive&&r.tunnel)ctx.stroke(r.path);
    ctx.restore();
  }
  function render(){
    resize();if(!dirty||width<2||height<2)return;dirty=false;
    const p=palette, scale=clamp(Math.min(width,height)/250,1.25,3.3)*zoomFactor;
    frameScale=scale;
    const midX=width/2,midY=height/2+6,angle=yaw-Math.PI,co=Math.cos(angle),si=Math.sin(angle);
    const clipRadius=Math.hypot(width,height)/(2*scale)+35;
    const visible=f=>!(f.right<camX-clipRadius||f.left>camX+clipRadius||f.bottom<camZ-clipRadius||f.top>camZ+clipRadius);
    const project=(px,pz)=>[midX+((px-camX)*co-(pz-camZ)*si)*scale,midY+((px-camX)*si+(pz-camZ)*co)*scale];
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=p.land;ctx.fillRect(0,0,width,height);
    ctx.save();ctx.translate(midX,midY);ctx.rotate(angle);ctx.scale(scale,scale);ctx.translate(-camX,-camZ);
    ctx.lineJoin='round';ctx.lineCap='round';
    const roads=paths.filter(visible),houses=buildings.filter(b=>present(b)&&visible(b));
    drawTopography(p,visible,roads,houses);
    if(wangOutline&&visible(wangOutline)){
      ctx.fillStyle=p.road;ctx.fill(wangOutline.path);
      ctx.fillStyle=p.roof;ctx.fill(wangLower);
      ctx.strokeStyle=p.rim;ctx.lineWidth=.25;ctx.stroke(wangLower);
      ctx.fillStyle=p.road;ctx.fill(wangRampPlan);ctx.stroke(wangRampPlan);
      ctx.fill(wangNorthApron);ctx.fill(wangNorthPlan);ctx.stroke(wangNorthPlan);
      ctx.fillStyle=p.ink;
      for(const pier of wangPierPlans)ctx.fill(pier);
    }
    // Show the same roof projection and gateway posts used by the 3D walk.
    if(Math.abs(camX-600)<clipRadius&&Math.abs(camZ-241)<clipRadius){
      for(const outline of [eastLodgePorchOutline,eastLodgeBayOutline]){
        ctx.beginPath();ctx.moveTo(...outline[0]);
        for(const corner of outline.slice(1))ctx.lineTo(...corner);
        ctx.closePath();ctx.fillStyle=p.roof;ctx.strokeStyle=p.rim;ctx.lineWidth=.35;ctx.fill();ctx.stroke();
      }
      ctx.fillStyle='#969082';ctx.strokeStyle='#5d5b50';ctx.lineWidth=.3;
      for(const {x:gx,z:gz,radius} of eastLodgeGatewayPiers){
        ctx.fillRect(gx-radius,gz-radius,radius*2,radius*2);
        ctx.strokeRect(gx-radius,gz-radius,radius*2,radius*2);
      }
    }
    for(const deck of spoonholderDecks)if(visible(deck)){
      ctx.fillStyle='#a28a6d';ctx.strokeStyle='#685745';ctx.lineWidth=.35;
      ctx.fill(deck.path);ctx.stroke(deck.path);
    }
    for(const dock of boatDocks)if(visible(dock)){
      ctx.fillStyle=time==='night'?'#928b78':'#c1b69b';ctx.fill(dock.path);
      ctx.strokeStyle=time==='night'?'#cbc4a8':'#837b67';ctx.lineWidth=.35;ctx.stroke(dock.path);
    }
    if(historicalWhitinHouse&&historicFootprint&&visible(historicFootprint)){
      ctx.fillStyle='#b3aba0';ctx.fill(historicFootprint.path);
      ctx.strokeStyle='#625e54';ctx.lineWidth=.34;ctx.stroke(historicFootprint.path);
    }
    if(towerWays.some(visible)){
      ctx.save();ctx.strokeStyle=p.paper;ctx.lineWidth=1.1;ctx.setLineDash([.9,.68]);
      for(const route of towerWays)ctx.stroke(route.path);
      ctx.setLineDash([]);ctx.fillStyle='#aaa296';ctx.strokeStyle='#716a5d';ctx.lineWidth=.36;
      ctx.beginPath();ctx.ellipse(towerBasin[0],towerBasin[1],1.64,.71,.028,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#595d55';ctx.beginPath();ctx.arc(towerBasin[0],towerBasin[1],.42,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    ctx.save();ctx.strokeStyle=p.paper;ctx.lineWidth=.85;ctx.setLineDash([1.15,.85]);
    ctx.stroke(davisUnderpass);
    for(const path of keohaneWalks)ctx.stroke(path);
    ctx.restore();
    if(keohaneTreads.some(visible)){
      ctx.fillStyle=p.path;ctx.strokeStyle=p.edge;ctx.lineWidth=.12;
      for(const tread of keohaneTreads){ctx.fill(tread.path);ctx.stroke(tread.path);}
      ctx.strokeStyle=p.rim;ctx.lineWidth=.27;ctx.stroke(keohaneGuard);
    }
    ctx.fillStyle=p.evergreen;
    for(const shrub of shepardShrubs)if(visible(shrub))ctx.fill(shrub.path);
    if(time!=='day'){
      // Draw the same lanterns as the walking scene. Keep the point legible at
      // map scale, with a small warm pool below it after sunset.
      const inView=lanternSites.filter(([lx,lz])=>Math.abs(lx-camX)<clipRadius&&Math.abs(lz-camZ)<clipRadius);
      for(const [radius,color] of [[3.6,time==='night'?'#ffe1a226':'#ffe1a216'],[1.6,'#ffdf9955'],[.65,'#fff1c9']]){
        ctx.fillStyle=color;ctx.beginPath();
        for(const [lx,lz] of inView){ctx.moveTo(lx+radius,lz);ctx.arc(lx,lz,radius,0,TAU);}
        ctx.fill();
      }
    }
    if(camX+clipRadius>26&&camX-clipRadius<415&&camZ+clipRadius>-301&&camZ-clipRadius< -61)
      gardenMap.draw(ctx,.97);
    if(historicalLabyrinth)drawLabyrinthMap(ctx);
    if(visible(longfellowBasin)){
      ctx.fillStyle=p.water;ctx.fill(longfellowBasin.path);
      ctx.strokeStyle=p.ink;ctx.lineWidth=Math.max(.55,1/scale);ctx.stroke(longfellowBasin.path);
    }
    if(walkingTrail)drawWalkingTrail(ctx,walkingTrail,(x,z)=>[x,z],3/scale);
    if(entryShapes.length){
      ctx.lineJoin='round';ctx.lineWidth=1.4/scale;ctx.strokeStyle='#4d4535';ctx.fillStyle='#f4dc97';
      for(const path of entryShapes){ctx.stroke(path);ctx.fill(path);}
    }
    ctx.strokeStyle=p.wave;ctx.lineWidth=1/scale;
    for(const r of ripples){
      const t=(elapsed-r.start)/1.85, radius=(10+t*(r.splash?21:16))/scale;
      ctx.globalAlpha=.84*(1-t);ctx.beginPath();ctx.ellipse(r.x,r.z,radius,radius*.80,0,0,TAU);ctx.stroke();
    }
    ctx.globalAlpha=1;
    ctx.restore();
    // Small square stones distinguish class trees from museum diamonds.
    for(const tree of classTrees(geo)){
      const [px,pz]=project(...tree.marker);
      if(px<0||px>width||pz<0||pz>height)continue;
      ctx.fillStyle='#2a3a36';ctx.fillRect(px-5,pz-5,10,10);
      ctx.fillStyle='#fff8d9';ctx.fillRect(px-4,pz-4,8,8);
      ctx.fillStyle=tree.colour.hex;ctx.fillRect(px-3,pz-3,6,6);
    }
    // The nine lettered museum stops use a small geometric sculpture glyph.
    // Draw it at screen size so that zooming keeps the artwork easy to spot.
    for(const work of campusSculptures){
      const [px,pz]=project(work.x,work.z);
      if(px<0||px>width||pz<0||pz>height)continue;
      ctx.save();ctx.translate(px,pz);ctx.fillStyle='#284a49';ctx.strokeStyle='#f5dfac';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(0,-5.4);ctx.lineTo(4.7,0);ctx.lineTo(0,5.4);ctx.lineTo(-4.7,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-2,1.4);ctx.lineTo(-.9,-1.6);ctx.lineTo(1.7,1.4);ctx.stroke();ctx.restore();
    }
    lifeOverlay?.(ctx,project,angle);
    drawBenchSymbols(ctx,benches,project,historicalWhitinHouse,width,height);
    const [sx,sz]=project(x,z);
    // Reserve the walker and each label before placing the nearby garden
    // or class tree callout. These can share almost the same position.
    const boxes=[[sx-19,sz-23-elevation*9,sx+19,sz+20-elevation*9]];
    const crowded=box=>boxes.some(b=>b[0]<box[2]+4&&b[2]>box[0]-4&&b[1]<box[3]+3&&b[3]>box[1]-3);
    ctx.font='600 14px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const sorted=[...geo.landmarks,...landscapeStops.slice(0,2)].sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
    for(const lm of sorted){
      const [lx,lz]=project(lm.x,lm.z);const span=ctx.measureText(lm.name).width+12;
      const y=lz-(Math.hypot(lx-sx,lz-sz)<30?39:16),box=[lx-span/2,y-10,lx+span/2,y+10];
      if(box[0]<4||box[2]>width-4||box[1]<54||box[3]>height-10)continue;
      if(crowded(box))continue;
      boxes.push(box);ctx.fillStyle=p.paper;ctx.globalAlpha=.9;ctx.fillRect(box[0],box[1],span,20);ctx.globalAlpha=1;
      ctx.fillStyle=p.text;ctx.fillText(lm.name,lx,y);ctx.beginPath();ctx.arc(lx,lz,2.7,0,TAU);ctx.fill();
    }
    ctx.save();ctx.translate(sx,sz);
    ctx.fillStyle='#23372f48';ctx.beginPath();ctx.ellipse(0,3,9,4.5,0,0,TAU);ctx.fill();
    ctx.translate(0,-elevation*9);
    const marker=15+(riding?1:0);
    ctx.fillStyle=p.paper;ctx.beginPath();ctx.arc(0,0,marker,0,TAU);ctx.fill();
    if(classTint){
      ctx.strokeStyle=classTint;ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,marker+2,0,TAU);ctx.stroke();
    }
    ctx.fillStyle=waterHere?'#256570':'#244f77';ctx.beginPath();ctx.arc(0,0,marker-2.4,0,TAU);ctx.fill();
    if(seat)drawSitter(ctx);
    else if(riding){
      ctx.save();ctx.rotate(yaw-facing);ctx.fillStyle=p.ink;
      ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(4,-15);ctx.lineTo(-4,-15);ctx.closePath();ctx.fill();ctx.restore();
      ctx.strokeStyle='#fffbef';ctx.lineWidth=1.25;ctx.lineJoin='round';
      for(const vx of [-6,6]){ctx.beginPath();ctx.arc(vx,2.5,3.35,0,TAU);ctx.stroke();}
      ctx.beginPath();ctx.moveTo(-6,2.5);ctx.lineTo(-2,-3);ctx.lineTo(1,2.5);ctx.closePath();ctx.moveTo(1,2.5);ctx.lineTo(4,-4);ctx.lineTo(6,2.5);ctx.moveTo(4,-4);ctx.lineTo(7,-4);ctx.stroke();
    }else if(waterHere?.deep){
      // Low swimmer's head, alternating recovery arm and two wake lines.
      ctx.strokeStyle=ctx.fillStyle='#fff8e5';ctx.lineWidth=1.7;ctx.lineCap='round';
      ctx.beginPath();ctx.arc(4.9,-3.5,2.2,0,TAU);ctx.fill();
      const arm=Math.sin(speed>.15?phase*3.3:elapsed*2)*1.4;
      ctx.beginPath();ctx.moveTo(-7,-1);ctx.lineTo(-2,-6+arm);ctx.lineTo(2,-1);ctx.stroke();
      for(const row of [2.5,6.5]){
        ctx.beginPath();ctx.moveTo(-8,row);ctx.quadraticCurveTo(-5,row-2.6,-2,row);
        ctx.quadraticCurveTo(1,row+2,4,row);ctx.quadraticCurveTo(6,row-1.5,8,row);ctx.stroke();
      }
    }else{
      ctx.rotate(yaw-facing);ctx.fillStyle='#fff8e5';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(6.4,6.2);ctx.lineTo(0,3.2);ctx.lineTo(-6.4,6.2);ctx.closePath();ctx.fill();
    }
    ctx.restore();
    hoopOverlay?.(ctx,project,angle);
    if(entrance&&entryShapes.length){
      // The player marker is wider than a doorway on a phone. Offset a small
      // door pictogram toward the building, with its stem at the actual facade.
      const [px,pz]=project(...entrance.door),[ax,az]=project(...entrance.arrival);
      const distance=Math.hypot(px-ax,pz-az),dx=(px-ax)/distance,dz=(pz-az)/distance;
      const ix=px+dx*22,iz=pz+dz*22;
      ctx.save();ctx.lineWidth=1.5;ctx.strokeStyle='#ead39a';ctx.fillStyle='#263c36';
      ctx.beginPath();ctx.moveTo(px,pz);ctx.lineTo(ix,iz);ctx.stroke();
      ctx.beginPath();ctx.arc(ix,iz,8.5,0,TAU);ctx.fill();ctx.stroke();
      ctx.translate(ix,iz);ctx.beginPath();ctx.moveTo(-3.5,4);ctx.lineTo(-3.5,-4.5);ctx.lineTo(3.5,-4.5);ctx.lineTo(3.5,4);ctx.stroke();
      ctx.fillStyle='#ead39a';ctx.fillRect(.7,0,1.4,1.4);ctx.restore();
    }
    // A north arrow and map scale stay aligned with the screen as the user rotates and zooms.
    ctx.save();ctx.translate(width-37,97);
    ctx.fillStyle=p.paper;ctx.globalAlpha=.92;ctx.beginPath();ctx.arc(0,0,19,0,TAU);ctx.fill();ctx.globalAlpha=1;
    ctx.rotate(angle);ctx.fillStyle=p.ink;ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(5.2,8);ctx.lineTo(0,4);ctx.lineTo(-5.2,8);ctx.closePath();ctx.fill();ctx.restore();
    const bar=20*frameScale;ctx.fillStyle=p.paper;ctx.fillRect(15,69,bar+16,27);ctx.fillStyle=p.ink;
    ctx.fillRect(23,89,bar,1);ctx.fillRect(23,84,1,6);ctx.fillRect(22+bar,84,1,6);
    ctx.font='12px system-ui,sans-serif';ctx.fillText('20 m',23+bar/2,79);
    const tree=nearbyClassTree(geo,x,z);
    const feature=tree?{x:tree.marker[0],z:tree.marker[1],name:tree.name}:nearbyLongfellowFountain(x,z)||nearbyBotanicCollection(x,z);
    if(feature){
      const [px,pz]=project(feature.x,feature.z),label=feature.name;
      ctx.save();ctx.font='600 12px system-ui';ctx.textBaseline='middle';ctx.textAlign='center';
      const labelWidth=ctx.measureText(label).width,xx=clamp(px,labelWidth/2+5,width-labelWidth/2-5);
      const yy=[-38,-64,-90,34,60].map(offset=>clamp(pz+offset,60,height-28))
        .find(y=>!crowded([xx-labelWidth/2-5,y-9,xx+labelWidth/2+5,y+9]));
      if(yy===undefined){ctx.restore();return;}
      ctx.fillStyle='rgba(30,56,41,.86)';ctx.fillRect(xx-labelWidth/2-5,yy-9,labelWidth+10,18);
      ctx.fillStyle='#fff9dc';ctx.fillText(label,xx,yy);ctx.restore();
    }
  }
  function dispose(){abort.abort();touch.dispose();canvas.remove();}
  touch.sync();resize();
  const game={update,resetInput,setCelebrating(on){celebrating=on;resetInput();},teleport,toggleBike,jump,stand,toggleSeat,nearbyBench:()=>seatOption()?.bench,
    start(spawn){
      if(Number.isFinite(spawn?.mapZoom))zoomFactor=clamp(spawn.mapZoom,.55,2.4);
      teleport(spawn?.x??0,spawn?.z??0,spawn?.yaw,spawn?.facing);setScreen('play');
    },
    pause(){setScreen('pause');},resume(){setScreen('play');},title(){setScreen('title');},
    setTouchMove(right,forward){rightPad=clamp(right,-1,1);forwardPad=clamp(forward,-1,1);},
    setRun(run){touchRun=Boolean(run);},get pace(){return pace;},setPace,get state(){return state();},dispose
  };
  const world={benches,resize,render,update(){},dispose,
    get historicalWhitinHouse(){return historicalWhitinHouse;},
    setHistoricalLabyrinth(value){historicalLabyrinth=Boolean(value);dirty=true;},
    setHistoricalWhitinHouse(value){historicalWhitinHouse=Boolean(value);dirty=true;},
    setLifeOverlay(draw){lifeOverlay=draw;dirty=true;},
    refreshLife(){dirty=true;},
    setHoopOverlay(draw){hoopOverlay=draw;dirty=true;},
    setWalkingTrail(points){walkingTrail=points;dirty=true;},
    setEntrancePortal(portal){
      if(entrance===portal)return;
      entrance=portal;entryShapes=(entranceInlay(portal)??[]).map(points=>makePath(points));dirty=true;
    },findSpawn,canWalk:dryAt,waterAt,groundHeight(){return 0;},
    routeHeight:(x,z)=>wangNorthHeight(x,z)??wangNorthApronHeight(x,z,terrain)??wangApproachHeight(x,z)??stairFloor(x,z),
    setTime(value,conditions={}){
      if(!palettes[value])return;
      time=value;
      progress=conditions.yearProgress??(conditions.season?seasonLook(conditions.season).progress:progress);
      palette=walkingSeason(palettes[time],progress,conditions.weather);dirty=true;
    },get lakeIced(){return Boolean(palette.ice);},titleView(){}};
  return {game,world};
}
