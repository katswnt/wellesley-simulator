import {addLandscapes} from './landscape-grounds.js';
import {privateShore} from './landscape-sites.js';
import {childrensCenterPorchPiers,childrensCenterTreeClearance} from './childrens-center-porch-site.js';
import {modularEntryBlocks,modularEntryHeight} from './modulars-entry-site.js';
import {studySouthPorchPosts} from './child-study-entry-exterior.js';
import {childrensEastDeckHeight} from './childrens-center-porch.js';
import {studyHeight,studyPaving} from './child-study-entry-site.js';
import {createHayAmphitheater} from './hay-amphitheater-site.js';
import {peacePlazaBarrier,peacePlazaHeight,peacePlazaPaving} from './houghton-peace-plaza.js';
import {cedarGabledPiers} from './cedar-gabled-site.js';
import {stoneDavisOrielBlock} from './stone-davis-oriel-site.js';
import {greenOrielBlock} from './green-oriel-site.js';
import {casaBarrier,cottageHeight,residenceProjectionBlocks} from './residence-projections-site.js';
import {cheeverPorchColumns,cheeverPorchHeight,cheeverPorchPaving} from './cheever-porch-site.js';
import {createPresidentGarden,presidentPorticoColumns,presidentPorticoHeight,presidentPorticoPaving} from './presidents-portico-site.js';
import {westLodgeBayBlock} from './west-lodge-site.js';
import {davisServiceHeight,davisServiceBarrier,davisServicePaving} from './davis-service-landing-site.js';
import {createFloraCourt,floraFurniture} from './global-flora-site.js';
import {collinsFurniture,davisPlazaHeight} from './davis-plaza-site.js';
import {yardWallHeight,yardWallBarrier,yardWallPaving} from './yard-walls.js';
import {quadForecourtHeight} from './quad-forecourts.js';
import {clubBridgeBarrier} from './college-club-site.js';
import {spoonholderLayouts} from './lakeside-sites.js';
import {pendletonBlocks,pendletonHeight,pendletonBridgePassage,pendletonGuard} from './pendleton-site.js';
import {golfPorchPassage} from './golf-porch-site.js';
import {tzeShedBlock} from './tze-shed-site.js';
import {cheeverRearBlocks} from './cheever-rear-site.js';
import {keohaneStairTowerBlock} from './keohane-inner-site.js';
import {wabanPorchBlocks,wabanPorchPassage,wabanPorchHeight} from './waban-site.js';
import {addWhitinHouseSite} from './whitin-house.js';
import {createSimpsonPorch,simpsonPorchPaving} from './simpson-porch-site.js';
import {createBeebeRoadSite} from './beebe-road-site.js';
import {createShakespearePorch,shakespearePaving} from './shakespeare-porch-site.js';
import {createWhitinWestEntry,whitinWestPaving} from './whitin-west-entry.js';
import {greenPortalHeight} from './green-side-steps.js';
import {currentBuildingFootprint,createKaoCourt,kaoFurniture} from './kao-site.js';
import {scienceCourtWalkingFootprint} from './science-court-bay.js';
import {keohaneDoorHull,keohanePlanter,keohanePlanterHeight} from './keohane-door-site.js';
import {createShepardHedgeTop,shepardWalkingFootprint} from './shepard-house-site.js';
import {arcadeBackings,arcadeDeck,arcadeGateHeader,arcadePiers,quadBlocks,quadFloor} from './quad-plan.js';
import {whitinHouseIndex,inWhitinHouseClearing} from './whitin-house-site.js';
import {stoneDavisDiningBlocks,stoneDavisEntryHeight,stoneDavisEntryBarrier,stoneDavisEntryPaving} from './stone-davis-site.js';
import {createStoneDavisApron} from './stone-davis-exterior.js';
import {harambeeEntryHeight,harambeeEntryBarrier,harambeeEntryPaving,harambeeEntryPlanting} from './harambee-entry-site.js';
import {dowerPorchHeight,dowerPorchBarrier,dowerPorchPaving} from './dower-porch-site.js';
import {createInsteadPorch,insteadPaving} from './instead-porch-site.js';
import {garageEntryHeight,garageEntryPocket,garageEntryBarrier,garageEntryPaving} from './davis-garage-entry.js';
import {garageStairBlocks} from './davis-garage-stair.js';
import {mungerCourtHeight,mungerCourtBarrier} from './munger-court.js';
import {keohanePassage,keohaneCourtPaving} from './keohane-walk.js';
import {createKeohaneFloor} from './keohane-court.js';
import {davisStairPassage} from './arts-campus-walk.js';
import {davisEntrancePassage} from './modeled-entrances.js';
import {createFoundersWestStair,foundersWestPaving} from './founders-west-stair.js';
import {createGreenDrive} from './green-drive.js';
import {createHarrisStair,harrisStairPaving} from './harris-stair.js';
import {makeTowerPassages} from './tower-court-passages.js';
import {addClassTreeStones} from './class-tree-stones.js';
import {addCampusSculptures,clappApproachHeight} from './library-and-sculpture.js';
import {addLongfellowFountain} from './longfellow-fountain.js';
import {addBatesCourtyard} from './bates-courtyard.js';
import {batesCourtyardBarrier,batesCourtyardHeight,batesCourtyardPaving} from './bates-courtyard-site.js';
import {addBatesPersephone} from './bates-persephone.js';
import {zetaStepHeight,zetaPorticoPassage} from './zeta-alpha-site.js';
import {continuingEducationColumns,continuingEducationHeight} from './continuing-education-site.js';
import {persephoneBlocks,persephoneCourtContains} from './bates-persephone-site.js';
import {eastLodgeBlocks} from './east-lodge-site.js';
import {mcafeeCourtPassage,mcafeeCourtPiers,mcafeePierBarrier} from './mcafee-court-site.js';
import {acornsTerraceHeight,acornsTerracePaving,acornsTerraceBarrier} from './acorns-lakeside-site.js';
import {createSlaterEntry,slaterPaving} from './slater-entry-site.js';
import {createRidgewayEntry,ridgewayEntryBarrier,ridgewayPaving} from './ridgeway-entry-site.js';
import {createLakeHouseEastApproach,lakeHouseEastGuard,lakeHouseEastPaving} from './lake-house-east-site.js';
import {createLakeHouseEntry,lakeHouseRailBarrier,lakeHousePaving} from './lake-house-entry-site.js';
import {createMungerNorthEntry,mungerNorthPaving} from './munger-north-entry.js';
import {longfellowBasinContains} from './longfellow-basin.js';
import {addGolfCourse} from './golf-course-3d.js';
import {addSportGrounds} from './sport-courts.js';
import {onSportGround} from './sport-ground-site.js';
import {sportBarrier} from './sport-barriers.js';
import * as T from './vendor/three.module.min.js';
import { geo } from './map-data.js';
import { Grid, contains, edgeDistance, extent, foot } from './landscape-kit.js';
import { buildTerrain } from './terrain.js';
import {cleanSurveys} from './survey-clean.js';
import { buildCampus } from './campus-buildings.js';
import { makeGrounds } from './campus-grounds.js';
import {createCampusBatchCulling} from './campus-batch-culling.js';
import {addEntranceInlay} from './entrance-inlay-3d.js';
import {buildWalks,createCampusReel} from './campus-reel.js';
import {createWeather} from './weather.js';
import {windSway} from './campus-time.js';
import {groundSeason,seasonLook} from './season.js';
import {moonSunDirection} from './night-sky.js';
import {skyBrightnessAt,starShare} from './night-sky.js';
import {campusBenches} from './bench-sites.js';
import {addWildlife} from './wildlife.js';
import {addCommuterTrain} from './commuter-train.js';
import {addLakeRowing,boatKinds} from './lake-rowing.js';
import {addWindowLights} from './window-lights.js';
import {roomBuildings} from './room-buildings.js';
import {plantYardBlocks} from './physical-plant-site.js';
import {classroomObstacles} from './garden-classroom-plan.js';
import {addGardenClassroom,addWoodlandLabyrinth} from './garden-classroom.js';
import {campusStairOrForecourtHeight,stairBarrier,stairGuardTop} from './campus-stairs.js';
import {walkingClearance} from './walk-geometry.js';
import {createRouteMarks} from './route-marks.js';
import {wangNorthHeight,wangNorthApronHeight,wangNorthGuardTop,wangNorthGuard,wangNorthPassage,wangNorthPaving} from './wang-north-entry.js';
import {jewettLowWallAt,jewettPassage,jewettPaving,wangApproachHeight,wangApproachGuardTop,wangApproachGuard,wangApproachPassage,wangWalkingFootprint,wangBlocks,wangUndercroft,jewettColonnade,porchPassage,porchHeight} from './campus-passages.js';

const white=new T.Color(1,1,1);
// cloud tints the clouds: the side away from the sun, then the side towards it.
const snowBounce=new T.Color('#cad9ed');
const palettes={
  day:{top:0x6fabdc,horizon:0xdfe6d8,fog:0xdbe1d2,sky:0xfff1d2,shade:0xcbb096,light:0xffe5b5,intensity:1.84,ambient:1.24,sun:[-.50,.70,.45],cloud:[0xffffff,0xffffff]},
  dusk:{top:0x7a70a6,horizon:0xffbd8c,fog:0xedb99c,sky:0xffdfbc,shade:0x9a7f93,light:0xffb676,intensity:1.57,ambient:1.1,sun:[-.80,.17,.35],cloud:[0xe6bcc4,0xffd6a3]},
  night:{top:0x151b3c,horizon:0x4c537e,fog:0x4a517b,sky:0xb5c4ff,shade:0x655f8c,light:0xe6e4ff,intensity:.5,ambient:.52,sun:[.4,.62,-.62],cloud:[0xffffff,0xffffff]}
};

// The sky: a gradient, drifting cloud, the sun, the moon with its lit part, and
// stars. solar is where the light comes from (the sun, or the moon at night),
// sunDisc where the sun is drawn and moonSun where the sun truly is, which may
// be under the horizon, to light the moon from. starCut is the share of the
// stars that shows, from night-sky.js.
function atmosphere(scene) {
  const uniforms={
    zenith:{value:new T.Color()},horizon:{value:new T.Color()},solar:{value:new T.Vector3()},
    sunDisc:{value:new T.Vector3(0,-1,0)},moonDir:{value:new T.Vector3(0,-1,0)},moonSun:{value:new T.Vector3(0,-1,0)},
    night:{value:0},moonLit:{value:0},starCut:{value:0},twinkle:{value:1},
    clock:{value:0},cloud:{value:new T.Color()},cloudSun:{value:new T.Color()}
  };
  const mat=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`precision highp float;
    varying vec3 ray;uniform vec3 zenith,horizon,solar,sunDisc,moonDir,moonSun,cloud,cloudSun;uniform float clock,night,moonLit,starCut,twinkle;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);}
    vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    void main(){
      vec3 v=normalize(ray);
      float h=max(v.y,0.),s=max(dot(v,solar),0.),sunward=max(dot(v,sunDisc),0.),moonward=dot(v,moonDir);
      vec3 col=mix(horizon,zenith,pow(h,.56));
      col+=vec3(.45,.28,.11)*pow(sunward,12.)*(1.-night);
      float moonUp=smoothstep(-.03,.02,moonDir.y);
      col+=vec3(.17,.19,.25)*moonLit*moonUp*night*pow(max(moonward,0.),64.);
      // The moon is a ball lit from wherever the sun is, so its phase and the tilt of its lit edge come out of the geometry.
      float inMoon=0.,lit=0.;vec3 face=vec3(0.);
      if(moonward>.9995){
        vec3 right=normalize(cross(vec3(0.,1.,0.),moonDir)),up=cross(moonDir,right);
        vec2 q=vec2(dot(v,right),dot(v,up))/.028;float r2=dot(q,q);
        if(r2<1.){
          vec3 n=q.x*right+q.y*up-sqrt(1.-r2)*moonDir;
          inMoon=moonUp*(1.-smoothstep(.86,1.,r2));
          lit=smoothstep(-.03,.11,dot(n,moonSun));
          float seas=noise(q*2.1+7.3)*.62+noise(q*4.7+2.)*.38;
          face=mix(vec3(1.,.97,.87),vec3(.70,.70,.69),.62*smoothstep(.42,.68,seas));
          // A low moon is seen through more air, and is amber.
          face*=mix(vec3(1.,.72,.46),vec3(1.),smoothstep(.02,.34,moonDir.y));
        }
      }
      float vapor=0.;
      if(h>.015){
        vec2 uv=v.xz/(h+.08)*vec2(1.7,3.)+vec2(clock*.006,0.);
        float f=noise(uv)*.6+noise(uv*2.03)*.27+noise(uv*4.19)*.13;
        vapor=smoothstep(.57,.76,f)*smoothstep(.015,.16,h);
        if(starCut>0.&&inMoon<.5){
          // One candidate star for each cell of a grid laid through the sky, so they are as dense overhead as low down.
          vec3 p=v*47.,cell=floor(p),r=hash3(cell);
          float u=max(hash(cell.xy+cell.z*19.19),.0001);
          if(u<starCut){
            float depth=min(3.5,log(starCut/u)*.85),d=length(p-(cell+.16+.68*r));
            float glint=1.-smoothstep(.022+.010*depth,.07+.022*depth,d);
            float flicker=1.+twinkle*.2*sin(clock*(1.6+2.6*r.x)+r.y*40.);
            col+=mix(vec3(1.,.87,.72),vec3(.80,.88,1.),r.z)*glint*flicker*smoothstep(0.,.5,depth)*(.40+.19*depth)*smoothstep(.02,.24,h);
          }
        }
        col=mix(col,mix(vec3(.99,.978,.92),vec3(.32,.35,.45),night)*mix(cloud,cloudSun,s*s),vapor*.83);
      }
      col=mix(col,vec3(1.,.98,.84),smoothstep(.99973,.99989,sunward)*smoothstep(-.03,0.,sunDisc.y));
      // By day the moon is a pale shape in the blue. At night it is bright, and its dark part shows a little earthshine.
      vec3 shown=mix(mix(col,vec3(.97,.97,.94),.62),face,night);
      col=mix(col,mix(col+vec3(.030,.034,.046)*night*(1.-moonLit),shown,lit),inMoon*(1.-vapor*.82));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  });
  const dome=new T.Mesh(new T.SphereGeometry(2450,40,24),mat);dome.renderOrder=-100;dome.frustumCulled=false;scene.add(dome);
  return {uniforms,dome};
}

// The walking rules, apart from the renderer: node tests walk the same
// collision the game does. ground is the terrain before stairs and ramps.
export function campusCollision(ground,houseStanding=()=>false) {
  const slater=createSlaterEntry(ground),ridgeway=createRidgewayEntry(ground),lakeHouse=createLakeHouseEntry(ground),lakeHouseEast=createLakeHouseEastApproach(ground),mungerNorth=createMungerNorthEntry(ground);
  const instead=createInsteadPorch(ground),stoneApron=createStoneDavisApron(ground),whitinWest=createWhitinWestEntry(ground),simpson=createSimpsonPorch(ground),shakespeare=createShakespearePorch(ground);
  const keohane=createKeohaneFloor(ground,geo.buildings.find(b=>b.name==='Keohane Sports Center')?.holes?.[0]);
  const shepardTop=createShepardHedgeTop(ground),keohaneTop=keohane.rail?.guardTop??(()=>-Infinity);
  const hay=createHayAmphitheater(ground),harris=createHarrisStair(ground),westStair=createFoundersWestStair(ground);
  const beebeRoad=createBeebeRoadSite(ground);
  const publicFacadeHeight=(x,z)=>modularEntryHeight(x,z,ground)??childrensEastDeckHeight(x,z,ground);
  const presidentGarden=createPresidentGarden(ground,geo.buildings[282].poly);
  const floraCourt=createFloraCourt(ground),kaoCourt=createKaoCourt(ground);
  const lowerAt=(x,z)=>cottageHeight(x,z,ground)??greenPortalHeight(x,z,ground)??floraCourt.height(x,z)??kaoCourt.height(x,z)??westStair.height(x,z)??harris.height(x,z)??hay.height(x,z)??batesCourtyardHeight(x,z,ground)??acornsTerraceHeight(x,z,ground)??publicFacadeHeight(x,z)??slater.height(x,z)??ridgeway.height(x,z)??mungerNorth.height(x,z)??lakeHouse.height(x,z)??lakeHouseEast.height(x,z)??continuingEducationHeight(ground,x,z)??zetaStepHeight(x,z)??quadFloor(x,z,ground)??pendletonHeight(x,z,ground)??stoneDavisEntryHeight(x,z)??stoneApron.height(x,z)??mungerCourtHeight(x,z,ground)??keohane.height(x,z)??clappApproachHeight(ground,x,z)??wangNorthApronHeight(x,z,ground)??studyHeight(x,z,ground)??harambeeEntryHeight(x,z,ground)??instead.height(x,z)??simpson.height(x,z)??beebeRoad.height(x,z)??shakespeare.height(x,z)??whitinWest.height(x,z)??dowerPorchHeight(x,z,ground)??garageEntryHeight(x,z,ground)??davisServiceHeight(x,z,ground)??yardWallHeight(x,z)??cheeverPorchHeight(x,z,ground)??presidentGarden.height(x,z)??presidentPorticoHeight(x,z,ground)??porchHeight(x,z,ground)??wabanPorchHeight(x,z,ground)??peacePlazaHeight(ground,x,z)??davisPlazaHeight(x,z,ground)??campusStairOrForecourtHeight(ground,x,z);
  // Surveys and route planning use the top surface. Ground ribbons must pass under both bridges.
  const hAt=(x,z)=>wangDeckHeight(x,z)??lowerAt(x,z);
  const greenDrive=createGreenDrive(geo.paths,hAt,ground);
  const towerPassages=makeTowerPassages(hAt);
  const passageAt=(x,z,feet)=>whitinWest.passage(x,z,feet)||zetaPorticoPassage(x,z)||(!houseStanding()&&inWhitinHouseClearing(x,z))||pendletonBridgePassage(x,z,feet)||towerPassages.canPass(x,z,feet)||golfPorchPassage(x,z,feet)||wabanPorchPassage(x,z,feet)||keohanePassage(x,z,feet)||davisEntrancePassage(x,z,feet)||davisStairPassage(x,z,feet)||jewettPassage(x,z,feet)||wangNorthPassage(x,z,feet)||wangApproachPassage(x,z,feet)||garageEntryPocket(x,z,feet)||greenDrive.canPass(x,z,feet)||jewettColonnade(x,z,feet)||porchPassage(x,z,feet)||mcafeeCourtPassage(x,z,feet);
  const buildings=new Grid(36),bounds=geo.bounds,spoonholders=spoonholderLayouts(geo.paths);
  const walkingGeo={...geo,buildings:geo.buildings.map(currentBuildingFootprint).map(wangWalkingFootprint).map(shepardWalkingFootprint).map(scienceCourtWalkingFootprint).concat(childrensCenterPorchPiers,...modularEntryBlocks(ground),...studySouthPorchPosts,...garageStairBlocks,pendletonBlocks,quadBlocks,arcadePiers,arcadeBackings,arcadeDeck,arcadeGateHeader,cedarGabledPiers,wangBlocks,stoneDavisDiningBlocks,stoneDavisOrielBlock,greenOrielBlock,residenceProjectionBlocks,cheeverPorchColumns,presidentPorticoColumns,tzeShedBlock,cheeverRearBlocks,westLodgeBayBlock,wabanPorchBlocks,continuingEducationColumns,keohaneDoorHull,keohaneStairTowerBlock,mcafeeCourtPiers,classroomObstacles(hAt),plantYardBlocks(hAt))};
  for(const b of walkingGeo.buildings) {
    const [l,t,r,bottom]=extent(b.poly);buildings.add(b,[l-5,t-5,r+5,bottom+5]);
  }
  function solid(x,z,margin=walkingClearance,feet) {
    if((feet??-Infinity)<Math.max(shepardTop(x,z,margin),keohaneTop(x,z)))return true;
    if((feet??-Infinity)<westStair.guardTop(x,z)||harris.guard(x,z,feet,margin)||hay.barrier(x,z,feet,margin)||peacePlazaBarrier(x,z,margin)||slater.barrier(x,z,feet)||ridgewayEntryBarrier(x,z,feet)||lakeHouseRailBarrier(x,z,feet)||lakeHouseEastGuard(x,z,feet))return true;
    if((feet??-Infinity)<presidentGarden.guardTop(x,z,margin)||casaBarrier(x,z,feet,ground)||jewettLowWallAt(x,z,margin)||collinsFurniture(x,z,margin)||floraFurniture(x,z,margin)||kaoFurniture(x,z,margin)||sportBarrier(x,z,feet,ground))return true;
    if(wangNorthGuard(x,z,feet)||wangApproachGuard(x,z,feet)||clubBridgeBarrier(x,z,margin,feet)||batesCourtyardBarrier(x,z,margin,feet)||acornsTerraceBarrier(x,z,feet,ground)||harambeeEntryBarrier(x,z,feet,ground)||instead.guard(x,z,feet)||simpson.guard(x,z,feet)||beebeRoad.guard(x,z,feet,margin)||whitinWest.guard(x,z,feet)||dowerPorchBarrier(x,z,feet,ground)||garageEntryBarrier(x,z,feet)||davisServiceBarrier(x,z,feet,ground)||yardWallBarrier(x,z,feet)||stoneDavisEntryBarrier(x,z,feet)||pendletonGuard(x,z,feet,ground)||mungerCourtBarrier(x,z,feet)||longfellowBasinContains(x,z)||persephoneBlocks(x,z,margin)||eastLodgeBlocks(x,z,margin)||mcafeePierBarrier(x,z,margin))return true;
    if(x> -321&&x< -271&&z>149&&z<166&&spoonholders.some(site=>
      site.railAt(x,z)&&(feet??-Infinity)<hAt(...site.a)+1.24))return true;
    if(passageAt(x,z,feet))return false;
    return buildings.at(x,z).some(b=>((b!==arcadeDeck&&b!==arcadeGateHeader)||(feet??-Infinity)+1.6>b.soffit)&&(contains(b.poly,x,z)||margin>0&&edgeDistance(b.poly,x,z)<margin)&&!(b.holes||[]).some(h=>contains(h,x,z)));
  }
  const lake=geo.water.find(w=>w.name==='Lake Waban');
  function canTraverse(x,z,feet) {
    if(privateShore(x,z)&&!contains(lake.poly,x,z))return false;
    // This low planter is a curb, so a jump can clear its rim.
    if(x> -466&&x< -460&&z> -248&&z< -243&&contains(keohanePlanter,x,z)&&(feet??-Infinity)<hAt(x,z)+keohanePlanterHeight)return false;
    return x>bounds[0]+4&&x<bounds[2]-4&&z>bounds[1]+4&&z<bounds[3]-4&&!solid(x,z,walkingClearance,feet)&&!stairBarrier(ground,x,z,feet);
  }
  // Trees, props and grass keep out of covered floors as they do out of walls.
  const rooted=(x,z,margin)=>kaoCourt.height(x,z)!==null||childrensCenterTreeClearance(x,z,margin)||solid(x,z,margin)||foundersWestPaving(x,z)||harrisStairPaving(x,z)||batesCourtyardPaving(x,z)||acornsTerracePaving(x,z)||slaterPaving(x,z)||ridgewayPaving(x,z)||lakeHousePaving(x,z)||lakeHouseEastPaving(x,z)||mungerNorthPaving(x,z)||peacePlazaPaving(x,z)||harambeeEntryPlanting(x,z)||studyPaving(x,z)||harambeeEntryPaving(x,z)||insteadPaving(x,z)||simpsonPorchPaving(x,z)||beebeRoad.paving(x,z)||shakespearePaving(x,z)||whitinWestPaving(x,z)||dowerPorchPaving(x,z)||garageEntryPaving(x,z)||davisServicePaving(x,z)||yardWallPaving(x,z)||cheeverPorchPaving(x,z)||presidentPorticoPaving(x,z)||stoneDavisEntryPaving(x,z)||persephoneCourtContains(x,z,margin)||quadFloor(x,z,ground)!==null||quadForecourtHeight(x,z)!==null||jewettColonnade(x,z)||porchPassage(x,z)||wabanPorchPassage(x,z)||mcafeeCourtPassage(x,z)||wangNorthPaving(x,z)||wangUndercroft(x,z);
  // The paved floors laid by hand that are not path ribbons: forecourts, terraces, porches.
  const paving=(x,z)=>kaoCourt.height(x,z)!==null||yardWallPaving(x,z)||lakeHouseEastPaving(x,z)||batesCourtyardPaving(x,z)||acornsTerracePaving(x,z)||slaterPaving(x,z)||studyPaving(x,z)||harambeeEntryPaving(x,z)||insteadPaving(x,z)||shakespearePaving(x,z)||beebeRoad.paving(x,z)||dowerPorchPaving(x,z)||garageEntryPaving(x,z)||davisServicePaving(x,z)||cheeverPorchPaving(x,z)||presidentPorticoPaving(x,z)||stoneDavisEntryPaving(x,z)||quadFloor(x,z,ground)!==null||quadForecourtHeight(x,z)!==null||peacePlazaPaving(x,z)||pendletonHeight(x,z,ground)!==null||keohaneCourtPaving(x,z)||jewettPaving(x,z)||wangNorthPaving(x,z)||wangApproachHeight(x,z)!==null||clappApproachHeight(ground,x,z)!==null;
  // As on the stair rails, a descending jumper can land on the coping.
  const guardTop=(x,z)=>Math.max(presidentGarden.guardTop(x,z,walkingClearance),shepardTop(x,z,walkingClearance),keohaneTop(x,z),westStair.guardTop(x,z),stairGuardTop(ground,x,z),wangNorthGuardTop(x,z),wangApproachGuardTop(x,z));
  return {hAt,lowerAt,guardTop,beebeRoadPaving:beebeRoad.paving,paving,passageAt,walkingGeo,solid,rooted,canTraverse,westRailTop:westStair.guardTop};
}

const qualityModes=['auto','low','high'];
const qualityStorageKey='wellesley.graphicsQuality';

function readQuality() {
  try {
    const mode=localStorage.getItem(qualityStorageKey);
    if(qualityModes.includes(mode))return mode;
  }catch{}
  return 'auto';
}

const wangDeckHeight=(x,z)=>wangNorthHeight(x,z)??wangApproachHeight(x,z);

// The approach apron is part of lowerAt. On a span, parkour.support selects the
// deck only when it is within stepping distance or the visitor lands from above.
export function campusFooting(terrain,grounds,lowerAt){
  const groundHeight=(x,z)=>Math.max(lowerAt(x,z),grounds.surface.groundAt(x,z)??-Infinity);
  const bridgeHeight=(x,z)=>{
    const wang=wangDeckHeight(x,z);
    if(wang!==null)return wang;
    const deck=grounds.surface.deckAt(x,z),dock=terrain.waterSample.dockAt(x,z);
    return deck===null?dock:dock===null?deck:Math.max(deck,dock);
  };
  const waterSample=(x,z,feetY)=>terrain.waterSample(x,z,feetY,bridgeHeight);
  // Signed walks cross on the upper deck. Keep the arrows on that same surface.
  const routeHeight=(x,z)=>Math.max(groundHeight(x,z),bridgeHeight(x,z)??-Infinity);
  return {groundHeight,bridgeHeight,waterSample,routeHeight};
}

export function createWorld(container, context) {
  const existingCanvas=container.tagName==='CANVAS';
  const canvas=existingCanvas?container:context?.canvas;
  const renderer=new T.WebGLRenderer({canvas,...(context?{context}:{}),antialias:true,alpha:false,powerPreference:'high-performance'});
  if(!existingCanvas)container.append(renderer.domElement);
  renderer.domElement.style.display='block';renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';
  // Select a conservative opening resolution on software GPUs, then use actual
  // animation timing for automatic quality as the player explores.
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const device=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  const software=/swiftshader|llvmpipe|software|lavapipe/i.test(device||'');
  let quality=readQuality(),automaticScale=1,frameCount=0,sampleTime=0;
  function applyResolution(w,h) {
    const dpr=window.devicePixelRatio||1;
    const pixels=quality==='high'?3200000:quality==='low'||software?520000:1800000;
    const cap=quality==='high'?2:quality==='low'||software?1:1.7;
    const ratio=Math.min(cap,dpr,Math.sqrt(pixels/(w*h||1)))*(quality==='auto'?automaticScale:1);
    if(Math.abs(renderer.getPixelRatio()-ratio)>.012)renderer.setPixelRatio(Math.max(.35,ratio));
  }

  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.18,3200);
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();
  scene.add(hemi,sun,sun.target);
  const sky=atmosphere(scene);
  const terrain=buildTerrain(scene,geo);
  cleanSurveys(geo.buildings,terrain.groundHeight);
  let historicalWhitinHouse=false;
  const {hAt,lowerAt,paving,passageAt,walkingGeo,rooted,canTraverse,guardTop}=campusCollision(terrain.groundHeight,()=>historicalWhitinHouse);
  const setEntrancePortal=addEntranceInlay(scene,hAt);
  const toggleHouse=addWhitinHouseSite(scene,geo.buildings[whitinHouseIndex],hAt);
  function setHistoricalWhitinHouse(value){historicalWhitinHouse=Boolean(value);toggleHouse(historicalWhitinHouse);}
  const buildingPresent=b=>historicalWhitinHouse || b!==geo.buildings[whitinHouseIndex];
  // Tall grass and benches keep off the fairways, the courts and the track.
  const planted=(x,z,margin)=>rooted(x,z,margin)||onSportGround(x,z);
  const tower=buildCampus(scene,geo,terrain.groundHeight),grounds=makeGrounds(scene,geo,lowerAt,planted,terrain.waterAt,terrain.bridgeHeight,paving,terrain.groundHeight);
  // Rooms in the residence halls light up after dusk. This reads the windows already drawn.
  const hallLots=new Set(roomBuildings.filter(b=>b.category==='residence').map(b=>b.footprint));
  const windowLights=addWindowLights(scene,geo.buildings.filter((_,i)=>hallLots.has(i)).map(b=>b.poly),geo.buildings.filter((_,i)=>!hallLots.has(i)).map(b=>b.poly));
  // What a visitor stands on: the pavement where there is one, the ground elsewhere.
  const {groundHeight,bridgeHeight,waterSample,routeHeight}=campusFooting(terrain,grounds,lowerAt);
  const routeMarks=createRouteMarks(scene,routeHeight);
  addGardenClassroom(scene,groundHeight);
  let labyrinthMesh;
  function setHistoricalLabyrinth(show){
    if(show&&!labyrinthMesh)labyrinthMesh=addWoodlandLabyrinth(scene,groundHeight);
    if(labyrinthMesh)labyrinthMesh.visible=Boolean(show);
  }
  addCampusSculptures(scene,terrain.groundHeight);
  addClassTreeStones(scene,geo,terrain.groundHeight);
  const landscapeSeason=addLandscapes(scene,terrain.groundHeight,geo.water.find(w=>w.name==='Lake Waban'));
  addBatesPersephone(scene,terrain.groundHeight);
  addBatesCourtyard(scene,terrain.groundHeight);
  addLongfellowFountain(scene,terrain.groundHeight);
  addGolfCourse(scene,hAt);
  addSportGrounds(scene,hAt);
  const wildlife=addWildlife(scene,{geo,ground:hAt,footing:groundHeight,water:terrain.waterSample,blocked:rooted,paths:grounds.paths});
  const benches=campusBenches({paths:geo.paths,ground:hAt,garden:wildlife.sites.placed.benches,trail:grounds.benches});
  const commuterTrain=addCommuterTrain(scene,{ground:hAt,deck:terrain.bridgeHeight,bounds:geo.bounds});
  // The team's eight and fours, crews aboard, by the owner's choice; 'barges' is what rows there now.
  const lakeRowing=addLakeRowing(scene,{surface:terrain.waterHeights.get(geo.water.find(body=>body.name==='Lake Waban')),fleet:'shells',rowers:true});
  function canWalk(x,z){return canTraverse(x,z)&&!waterSample(x,z);}
  function findSpawn(x,z) {
    const near=geo.landmarks.find(l=>Math.hypot(x-l.x,z-l.z)<3);
    if(near?.arrival&&canWalk(...near.arrival))return {x:near.arrival[0],z:near.arrival[1]};
    if(canWalk(x,z))return {x,z};
    let best=null,cost=Infinity;
    for(const seg of grounds.paths) {
      const p=foot(x,z,seg.a,seg.b),d=Math.hypot(p[0]-x,p[1]-z);
      if(d>=cost||d<2.5||!canWalk(...p))continue;
      cost=d;best={x:p[0],z:p[1]};
    }
    if(best)return best;
    for(let r=2;r<150;r+=2)for(let a=0;a<Math.PI*2;a+=.3) {
      const sx=x+Math.cos(a)*r,sz=z+Math.sin(a)*r;
      if(canWalk(sx,sz))return {x:sx,z:sz};
    }
    return {x:-26.9,z:21.2};
  }
  // The season stays as it was last given. Before anyone gives one it is today's.
  let season=seasonLook('today'),skyNow={time:'day'},windGoal=0;
  const lessMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const settleMotion=()=>{
    windGoal=windSway(skyNow.weather,lessMotion?.matches);
    sky.uniforms.twinkle.value=lessMotion?.matches?0:1;
    // Nothing eases to a stop for someone who asked for less motion.
    if(lessMotion?.matches)grounds.wind.strength.value=0;
  };
  lessMotion?.addEventListener?.('change',settleMotion);
  // How many stars show from where the camera stands tonight.
  function stars(x,z) {
    const {time,weather,moon,sun}=skyNow;
    if(time==='day'||(time==='dusk'&&!sun))return 0;
    return starShare(skyBrightnessAt(x,z),{moon,sunAltitude:sun?.altitude,clouds:weather?.clouds,overcast:Boolean(weather?.kind)});
  }
  // conditions may carry the sun's direction, the weather, the hour, the season
  // (season: spring, summer, autumn or winter, and yearProgress from 0 to 1) and
  // the moon and true sun from campus-time.js.
  function setTime(time='day',conditions={}) {
    const p=palettes[time]||palettes.day;
    if(conditions.season)season={season:conditions.season,progress:conditions.yearProgress??seasonLook(conditions.season).progress};
    scene.userData.season=season;
    grounds.setSeason(season.progress);
    landscapeSeason(season.season);
    wildlife.setSeason(season.season);
    terrain.setSeason(groundSeason(season.progress));
    grounds.setLampTime(time);
    scene.userData.setBoathouseTime?.(time);
    scene.fog=new T.FogExp2(p.fog,time==='night'?.0017:.00113);
    scene.background=new T.Color(p.horizon);
    hemi.color.setHex(p.sky);hemi.groundColor.setHex(p.shade);hemi.intensity=p.ambient;
    sun.color.setHex(p.light);sun.intensity=p.intensity;sun.position.set(...p.sun).multiplyScalar(450);
    sky.uniforms.zenith.value.setHex(p.top);sky.uniforms.horizon.value.setHex(p.horizon);sky.uniforms.solar.value.copy(sun.position).normalize();sky.uniforms.night.value=time==='night'?1:0;
    sky.uniforms.cloud.value.setHex(p.cloud[0]);sky.uniforms.cloudSun.value.setHex(p.cloud[1]);
    if(conditions.direction){
      sun.position.set(...conditions.direction);
      sun.position.y=Math.max(.025,sun.position.y);
      sun.position.normalize().multiplyScalar(450);
      sky.uniforms.solar.value.copy(sun.position).normalize();
    }
    // The moon is drawn where it stands. On a clear night it is also the light,
    // by as much of it as is lit and as high as it rides: a full moon about
    // matches the old night, and a moonless one leaves the lamps and windows.
    const moon=conditions.moon;
    if(time==='night')sky.uniforms.sunDisc.value.set(0,-1,0);
    else sky.uniforms.sunDisc.value.copy(sky.uniforms.solar.value);
    if(moon){
      sky.uniforms.moonDir.value.set(...moon.direction);sky.uniforms.moonLit.value=moon.fraction;
      // The moon is lit from where the sun truly is at that moment, so its phase follows
      // the date under every light. A fixed day, dusk or night only sets the sky around it.
      sky.uniforms.moonSun.value.set(...moonSunDirection(moon,conditions.sun));
      if(time==='night'){
        const rise=T.MathUtils.smoothstep(moon.altitude,1,24),shine=moon.fraction**1.5*rise;
        if(rise>0){
          sun.position.set(...moon.direction);sun.position.y=Math.max(.2,sun.position.y);
          sun.position.normalize().multiplyScalar(450);
          sky.uniforms.solar.value.copy(sun.position).normalize();
        }
        sun.intensity=p.intensity*(.3+.9*shine);hemi.intensity=p.ambient*(.9+.16*shine);
      }
    }else sky.uniforms.moonDir.value.set(0,-1,0);
    const weather=conditions.weather;
    const weatherGround=weather?.ground??weather?.kind??null;
    grounds.setBankWeather?.(weatherGround);
    precipitation.set(weather?.kind??null,weatherGround);
    // Snow bounces pale skylight back onto the paths and lower branches.
    if(time==='day'&&(weatherGround==='snow'||weatherGround==='after-snow')){
      sun.color.lerp(white,.86);hemi.color.lerp(white,.92);
      hemi.groundColor.lerp(snowBounce,.79);
    }
    if(weather?.kind){
      // Rain and snow fall from a grey sky, darker after dusk.
      const dim=time==='night'?.22:time==='dusk'?.6:1,grey=new T.Color(weather.kind==='snow'?0xc8ced5:0x8a949e).multiplyScalar(dim);
      sky.uniforms.zenith.value.lerp(grey,.85);sky.uniforms.horizon.value.lerp(grey,.75);
      scene.fog.color.lerp(grey,.75);scene.background.lerp(grey,.75);sun.intensity*=.75;
      // Rain cloud has no sunset in it.
      for(const tint of [sky.uniforms.cloud.value,sky.uniforms.cloudSun.value])tint.lerp(white,.75);
    }
    if(weather){
      const clouds=weather.clouds;
      sun.intensity*=1-.62*clouds;
      sky.uniforms.zenith.value.lerp(sky.uniforms.horizon.value,clouds*.7);
      if(weather.visibility!==null)scene.fog.density=Math.max(scene.fog.density,2/Math.max(200,weather.visibility));
    }
    windowLights.setTime(time,conditions.hour,scene.fog);
    skyNow={time,weather,moon,sun:conditions.sun};
    sky.uniforms.starCut.value=stars(camera.position.x,camera.position.z);
    settleMotion();
    wildlife.setTime(time,conditions);
    commuterTrain.setTime(time,conditions);
    lakeRowing.setTime(time,conditions);
  }
  function resize(){
    const w=container.clientWidth||innerWidth,h=container.clientHeight||innerHeight;
    applyResolution(w,h);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  function setQuality(mode) {
    if(!qualityModes.includes(mode))return false;
    quality=mode;automaticScale=1;frameCount=0;sampleTime=0;resize();
    try{localStorage.setItem(qualityStorageKey,mode);}catch{}
    return true;
  }
  function sampleFrame(dt) {
    if(quality!=='auto'||dt<=0||dt>.25)return;
    sampleTime+=dt;frameCount++;
    if(sampleTime<1.5||frameCount<16)return;
    const frame=sampleTime/frameCount;
    const next=frame>1/31?Math.max(.54,automaticScale-.14):frame<1/54?Math.min(1,automaticScale+.055):automaticScale;
    if(next!==automaticScale) {automaticScale=next;resize();}
    frameCount=0;sampleTime=0;
  }
  // The reel keeps a stride clear of walls and out of the water.
  const tour=createCampusReel(camera,buildWalks(geo,(x,z)=>canWalk(x,z)&&!rooted(x,z,1.5)),hAt);
  let shotSeconds=20,fadeSeconds=1.6;
  let tourFrame=false,renderedShot=-1,pendingShot=-1,secondsIntoShot=0;
  let still=null,stillContext=null;
  function titleView(elapsed=0) {
    // A phone held upright sees a narrow slice, so widen its lens.
    const fov=camera.aspect<1?70:56;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    const shot=tour(elapsed);
    if(!shot)return '';
    tourFrame=true;pendingShot=shot.sequence;secondsIntoShot=shot.phase;shotSeconds=shot.seconds;fadeSeconds=shot.fade;
    return shot.name;
  }
  function cacheOutgoingFrame() {
    const canvas=renderer.domElement,host=canvas.parentElement;
    if(!host)return;
    if(!still) {
      still=document.createElement('canvas');still.setAttribute('aria-hidden','true');
      still.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
      if(getComputedStyle(host).position==='static')host.style.position='relative';
      host.append(still);stillContext=still.getContext('2d',{alpha:false});
    }
    if(!stillContext)return;
    const scale=Math.min(1,1440/canvas.width);
    still.width=Math.max(1,Math.round(canvas.width*scale));still.height=Math.max(1,Math.round(canvas.height*scale));
    stillContext.drawImage(canvas,0,0,still.width,still.height);
  }
  function update(dt,t,walker) {
    sampleFrame(dt);
    // Pause cloud drift at the current position, even when the preference changes mid-walk.
    if(!lessMotion?.matches)sky.uniforms.clock.value+=dt;
    terrain.update?.(t||0,camera);
    precipitation.update(dt,t||0,camera);windowLights.update(t||0);
    const nearLeaves=quality==='low'||(quality==='auto'&&(software||automaticScale<.76))?125:245;
    grounds.updateTrees(camera.position.x,camera.position.z,nearLeaves);
    // The wind rises and drops over a few seconds, and the stars thin out towards the lit parts of campus.
    const wind=grounds.wind,ease=1-Math.exp(-Math.max(0,dt)*.6);
    wind.time.value=t||0;wind.strength.value+=(windGoal-wind.strength.value)*ease;
    sky.uniforms.starCut.value+=(stars(camera.position.x,camera.position.z)-sky.uniforms.starCut.value)*(1-Math.exp(-Math.max(0,dt)*1.5));
    wildlife.update(dt,t||0,camera,walker,nearLeaves<200?'low':quality);
    commuterTrain.update(dt,t||0);
    lakeRowing.update();
    routeMarks.update(t||0,walker);
  }
  const cullBatches=createCampusBatchCulling(scene);
  const precipitation=createWeather(scene);
  let cachedShot=-1;
  function render() {
    sky.dome.position.copy(camera.position);
    // Position the key light relative to this view, keeping the sky's solar direction.
    sun.target.position.copy(camera.position);
    sun.position.copy(sky.uniforms.solar.value).multiplyScalar(450).add(sun.target.position);
    cullBatches(camera);renderer.render(scene,camera);
    // Capture immediately after WebGL draws, before its back buffer is discarded.
    // Once per cut keeps the transfer off the normal animation path.
    if(tourFrame&&secondsIntoShot>shotSeconds-.35&&cachedShot!==pendingShot) {
      cacheOutgoingFrame();cachedShot=pendingShot;
    }
    if(still) {
      const fade=tourFrame&&cachedShot>=0&&cachedShot===pendingShot-1&&secondsIntoShot<fadeSeconds&&renderedShot>=0;
      still.style.display=fade?'block':'none';
      if(fade)still.style.opacity=String(1-secondsIntoShot/fadeSeconds);
    }
    renderedShot=tourFrame?pendingShot:-1;
    if(!tourFrame)cachedShot=-1;
    tourFrame=false;
  }
  const observer=new ResizeObserver(resize);observer.observe(container);
  function dispose(){
    observer.disconnect();still?.remove();windowLights.dispose();
    scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [].concat(o.material)){m.map?.dispose();m.dispose();}}});
    renderer.dispose();if(!existingCanvas)renderer.domElement.remove();
  }
  setTime('day');resize();titleView(0);
  // The boat out on the lake nearest a point, within reach of sight, for the note that greets a crew.
  function crewNear(x,z,within=140){
    let near=null,best=within;
    for(const b of lakeRowing.boats){
      if(!b.showing||!['out','laps','home','rest'].includes(b.state.stage))continue;
      const d=Math.hypot(b.state.x-x,b.state.z-z);
      if(d<best){best=d;near=b;}
    }
    return near&&{id:near.boat.id,crew:near.boat.crew,kind:boatKinds[near.boat.kind].name};
  }
  return {benches,scene,camera,renderer,geo:walkingGeo,crewNear,buildingPresent,setHistoricalLabyrinth,setHistoricalWhitinHouse,get historicalWhitinHouse(){return historicalWhitinHouse;},get season(){return season.season;},get yearProgress(){return season.progress;},get lakeIced(){return terrain.lakeIced;},lakeIceMap:terrain.lakeIceMap,setEntrancePortal,setWalkingTrail:routeMarks.set,treeTops:grounds.treeTops,groundHeight,landHeight:hAt,routeHeight,stairGuardTop:guardTop,passageAt,waterSample,bridgeHeight,canTraverse,canWalk,findSpawn,setTime,setQuality,wildlife,get quality(){return quality;},update,render,resize,titleView,dispose};
}
