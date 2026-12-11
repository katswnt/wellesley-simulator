import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {butlerRoof} from '../dist/butler-roof.js';
import {Batch,foot} from '../dist/landscape-kit.js';
import * as THREE from '../dist/vendor/three.module.min.js';
import {schneiderDoor,schneiderArrival,schneiderEntryWalks,schneiderEntryPlanting} from '../dist/schneider-entry-site.js';
import {nearestPortal} from '../dist/room-directory.js';
import {sampleGrid} from '../dist/swimming.js';
import {cleanSurvey} from '../dist/survey-clean.js';
import {createCampusPublicExteriors,distributionRoad} from '../dist/campus-public-facades.js';
import {alumnaeNorth,nearbyAlumnaeNorthDrive} from '../dist/alumnae-north-site.js';
import {isWallFace,surveyEaves} from '../dist/survey-roof.js';
import {acornsRoof,acornsRoofSurvey,fiskeRoofSurvey,lakesideRoofSurvey,schneiderRoofSurvey} from '../dist/reference-roofs.js';
import {childrensCenterRoof} from '../dist/childrens-center-porch.js';
import {golfHouseIndex,golfEntrance,golfPoint,golfPorchPassage,golfRoof,golfPosts,golfPostDepth} from '../dist/golf-porch-site.js';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {facultyExteriorReview} from '../tools/faculty-exterior-review.mjs';
import {createFacultyHouseExteriors,cheeverSurvey,cheeverWingEave,hallowellSurvey,hallowellGable,hallowellGableHeight} from '../dist/faculty-house-exteriors.js';
import {createFacultyEastExteriors} from '../dist/faculty-east-exteriors.js';
import {contains} from '../dist/landscape-kit.js';
import {campusExteriorReviewA} from '../tools/campus-exterior-review-a.mjs';
import {buildings} from '../dist/room-directory.js';
import {physicalPlantFootprint,plantYardParts,plantEast,plantBlockWindows} from '../dist/physical-plant-site.js';
import {parkingAt} from '../dist/parking.js';
import {campusCollision} from '../dist/world.js';
import {garageEntryPoint,garageEntryPocket,garageEntryBarrier} from '../dist/davis-garage-entry.js';
import {garageStair,garageStairPoint,garageStairDoor} from '../dist/davis-garage-stair.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);
test('Davis garage admits an approach into its two entry bays without opening a cross-building route',()=>{
  const walk=campusCollision(ground),at=(t,d)=>garageEntryPoint(t,d);
  for(const d of [.3,-1,-4,-7.6]){
    const p=at(16,d),feet=walk.hAt(...p);
    assert.equal(garageEntryPocket(...p,feet),true);
    assert.equal(walk.canTraverse(...p,feet),true,'right bay remains walkable both ways');
  }
  for(const direction of [1,-1])for(let i=0;i<=65;i++){
    const d=direction===1?2-i*.15:-7.75+i*.15,p=at(16,d);
    assert.ok(walk.canTraverse(...p,walk.hAt(...p)),'entry and retreat remain continuous');
  }
  const blocked=[at(16,-8.7),at(35,-4),at(16,-25),at(25,.54)];
  for(const p of blocked)assert.equal(walk.canTraverse(...p,walk.hAt(...p)),false,'rear, flank and barrier stay solid');
  assert.ok(garageEntryBarrier(...at(25,.54),ground(...at(25,.54))));
});
test('Alumnae Hall has five glazed north arches over a deep recess and a closed facade',()=>{
  const b=geo.buildings[44],bricks=new Batch(),trim=new Batch(),roofs=new Batch();
  const scene=new THREE.Scene();
  createCampusPublicExteriors(geo,ground,{bricks,trim,roofs},scene)(b);
  const glass=scene.getObjectByName('Alumnae Hall north portico glazing');
  const details=scene.getObjectByName('Alumnae Hall north portico balusters and glazing details');
  assert.equal(glass.geometry.attributes.position.count/3,50);
  assert.equal(glass.material.transparent,true);
  const {data,width,height}=details.material.map.image;
  const alpha=(x,y)=>data[4*(y*width+x)+3];
  assert.equal(alpha(Math.floor(width*.875),Math.floor(height*.33)),0,'the front wall has an opening through its center');
  assert.equal(alpha(Math.floor(width*.995),Math.floor(height*.33)),255,'brick persists at the jamb');
  const [a,edge]=b.poly;
  const len=Math.hypot(edge[0]-a[0],edge[1]-a[1]),ux=(edge[0]-a[0])/len,uz=(edge[1]-a[1])/len;
  const at=(s,d)=>[a[0]+s*ux+d*uz,a[1]+s*uz-d*ux];
  const {start,end}=alumnaeNorth,mid=(start+end)/2,walk=campusCollision(ground);
  const solid=[bricks.mesh(scene),trim.mesh(scene),roofs.mesh(scene)];
  scene.updateMatrixWorld(true);
  for(let i=0;i<5;i++){
    const station=start+(i+.5)*(end-start)/5+.42;
    const [x,z]=at(station,1.5),y=ground(...at(mid,0))+1.8;
    const ray=new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(-uz,0,ux));
    const [pane]=ray.intersectObject(glass),[inner]=ray.intersectObjects(solid);
    assert.ok(Math.abs(pane?.distance-1.776)<.002,'glazing is within the stone arch reveal');
    assert.ok(inner?.distance>3.7,'the original shell does not obscure the inner leaf');
    assert.ok(walk.canTraverse(x,z,walk.hAt(x,z)),'the exterior remains walkable');
    const [backX,backZ]=at(station,-.5);
    assert.equal(walk.canTraverse(backX,backZ,walk.hAt(backX,backZ)),false,'the exterior study leaves the building solid');
  }
});
test('the north arcade and its drive identify Alumnae Hall up to the far curb',()=>{
  for(const [x,z] of [[-382.9,-201.8],[-381.6,-193.1],[-378.3,-187.4],[-369.2,-183.7],[-359.1,-183.3]]){
    assert.equal(nearbyAlumnaeNorthDrive(x,z)?.name,'Alumnae Hall');
  }
  for(const [x,z] of [[-277,-144],[-363,-190],[-394.75,-214.6]]){
    assert.equal(nearbyAlumnaeNorthDrive(x,z),null);
  }
});
test('public architectural studies render each roof’s measured or photograph-guided surface',()=>{
  let totalTriangles=0;
  for(const index of [38,44,45,55,56,58,60,62,64,67,78,79,80,222,263,291]){
    const b=geo.buildings[index],bricks=new Batch(),trim=new Batch(),roofs=new Batch();
    const add=createCampusPublicExteriors(geo,ground,{bricks,trim,roofs});
    assert.equal(add(b),true,b.name);
    const survey=index===45?physicalPlantFootprint(b).roofSurvey:index===golfHouseIndex?golfRoof:index===56?butlerRoof:index===64?schneiderRoofSurvey(b.roofSurvey,b.poly):index===78?fiskeRoofSurvey(b.roofSurvey):index===80?childrensCenterRoof(b.roofSurvey):b.roofSurvey;
    // Slopes are drawn in survey order, with upright faces and trims handled separately.
    let drawn=0;
    for(let j=0;j<survey.t.length;j+=3){
      const face=[0,1,2].map(k=>{const id=3*survey.t[j+k];return survey.v.slice(id,id+3).map(v=>v/10);});
      if(isWallFace(...face))continue;
      assert.deepEqual(roofs.pos.slice(drawn,drawn+9),face.flat());drawn+=9;
    }
    assert.equal(roofs.pos.length>=drawn,true);
    for(const batch of [bricks,trim,roofs]){
      assert.ok(batch.pos.every(Number.isFinite));
      assert.equal(batch.pos.length,batch.col.length);assert.equal(batch.uv.length,batch.pos.length*2/3);
      totalTriangles+=batch.pos.length/9;
    }
    if(index===222){
      const crown=roofs.pos.filter((_,i)=>i%3===1);
      assert.equal(Math.max(...crown),53.7,'carriage-house keeps the measured central high return');
      assert.equal(roofs.pos.length,survey.t.length*3,'no unsurveyed roof or vent geometry');
      assert.equal(bricks.pos.length,0,'shared Town record lists stucco');
      assert.ok(trim.pos.length>survey.edges.reduce((n,e)=>n+e.length*18,0),'roof-perimeter shell also carries the photographed sash and doors');
    }
    if(index===golfHouseIndex)assert.equal(roofs.pos.length,survey.t.length*3,'the entire four-plane hip is represented once');
    if(index===64)assert.ok(roofs.pos.length>survey.t.length*3,'the two Music Hall conical turret roofs supplement the measured surface');
  }
  // The photo-backed Child Study stair and door add geometry to the prior
  // 18,795-triangle 2 m baseline for these merged studies, as do Schneider's
  // two-storey south block, its chimney gable and the extra gable on its west wall, and Fiske's
  // mansard face over its north projection. The Golf House's fieldstone (one quad a
  // stone, about 880 triangles) and the posts on its north-east end add about 1,100. From the 2022 Earth mesh come the
  // Distribution Center's west door and dock and Child Study's south porch; from the 2014 mesh and the 2021 survey the
  // Davis garage's glazed stair tower and the College Club annex's skylights; from the 2022 mesh Fiske's middle-range
  // mansard and dormers behind its entry projection, and Schneider's three east cross-gables with their arched windows,
  // its broad south gable and white porch.
  assert.ok(totalTriangles<21200,'all 16 studies fit within the merged scenery batches');
});

test('reference roof revisions retain plan coordinates and resolve the flagged returns',()=>{
  const fiske=geo.buildings[78],music=geo.buildings[64],lake=geo.buildings[35];
  const fits=[[fiske,fiskeRoofSurvey],[lake,lakesideRoofSurvey]];
  for(const [building,fit] of fits){
    const original=building.roofSurvey,revised=fit(original,building.poly);
    assert.equal(revised.t,original.t);
    assert.equal(revised.edges,original.edges);
    assert.deepEqual(revised.v.filter((_,i)=>i%3!==1),original.v.filter((_,i)=>i%3!==1));
    assert.notEqual(revised.v,original.v);
  }
  const f=fiskeRoofSurvey(fiske.roofSurvey).v;
  assert.equal(f[15*3+1],595,'east mansard has a level break at the formerly dropped corner');
  assert.equal(f[25*3+1],595,'south mansard returns at the same break');
  assert.ok(f[112*3+1]>615,'the shallow cap rises to a ridge');
  const m=schneiderRoofSurvey(music.roofSurvey,music.poly);
  const boundary=m.edges.flat().map(id=>m.v.slice(3*id,3*id+3));
  for(const [x,z] of music.poly){
    assert.ok(boundary.some(p=>p[0]===Math.round(x*10)&&p[2]===Math.round(z*10)),'shared outline keeps each mapped corner');
  }
  assert.equal(m.edges.length,3,'the two higher ranges meet a separate low link');
  for(let i=0;i<m.t.length;i+=3){
    const heights=m.t.slice(i,i+3).map(id=>m.v[3*id+1]);
    // The link stands at its surveyed 41.2 m.
    if(heights.includes(412))assert.ok(heights.every(y=>y===412),'no slate slope descends onto the flat connector');
  }
  const l=lakesideRoofSurvey(lake.roofSurvey).v;
  assert.equal(l.filter((v,i)=>v!==lake.roofSurvey.v[i]).length,4);
  assert.equal(l[41*3+1],456,'the low return no longer cuts into the roof link');
});
test('the first campus audit covers each assigned identity with an identified evidence level',()=>{
  const ids=buildings.filter(b=>b.category==='campus'&&b.id!=='whitin-house').map(b=>b.id).sort((a,b)=>a.localeCompare(b)).slice(0,24);
  const reviews=[...campusExteriorReviewA,...facultyExteriorReview.filter(r=>ids.includes(r.id))];
  assert.deepEqual(reviews.map(r=>r.id).sort((a,b)=>a.localeCompare(b)),ids);
  for(const row of reviews){
    assert.ok(['checked','partial','unverified'].includes(row.status));
    assert.ok(['http:','https:'].includes(new URL(row.source).protocol)&&row.observed&&row.flora&&row.comparison);
  }
});

test('verified address points stay inside the correct faculty destination and surveyed model',()=>{
  const points=new Map([['cheever-house',[182.0,1031.0]],['horton-house',[672,246]],['hallowell-house',[721,306]],
    ['shepard-house',[709,262]],['ridgeway-apartments',[749,-14]],['west-lodge',[-619,-277]]]);
  for(const review of facultyExteriorReview){
    const entry=buildings.find(b=>b.id===review.id),shell=geo.buildings[review.footprint];
    assert.equal(entry.footprint,review.footprint);
    assert.ok(contains(shell.poly,...points.get(review.id)),review.id);
    assert.ok(review.positionProof&&review.addressSource&&review.parcel);
    const batches={bricks:new Batch(),roofs:new Batch(),trim:new Batch()};
    const handlers=[createFacultyHouseExteriors(geo,ground,batches),createFacultyEastExteriors(geo,ground,batches)];
    assert.deepEqual(handlers.map(h=>h(shell)).sort(),[false,true]);
    if(shell.roofSurvey&&review.id==='cheever-house'){
      assert.ok(batches.roofs.pos.length<shell.roofSurvey.t.length*3 && batches.roofs.pos.length>shell.roofSurvey.t.length*2,'only steep south veranda curtains are omitted');
      let verandaRoof=0;
      for(let j=0;j<batches.roofs.pos.length;j+=9){
        const p=[0,1,2].map(k=>batches.roofs.pos.slice(j+3*k,j+3*k+3));
        const y=p.map(q=>q[1]),z=p.map(q=>q[2]);
        if(z.reduce((a,b)=>a+b,0)/3>1061.4){
          if(Math.max(...y)<51)verandaRoof++;
          const [a,b,c]=p,u=b.map((n,k)=>n-a[k]),v=c.map((n,k)=>n-a[k]);
          const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
          if(Math.max(...y)-Math.min(...y)>2)assert.ok(Math.abs(cross[1])/Math.hypot(...cross)>=.45,'no steep survey curtain over the veranda');
        }
      }
      assert.ok(verandaRoof>0,'the low veranda roof remains');
    }
    else if(shell.roofSurvey)assert.equal(batches.roofs.pos.length,shell.roofSurvey.t.length*3);
    else {assert.equal(review.id,'west-lodge');assert.ok(batches.roofs.pos.length>=36);}
    assert.ok(batches.trim.pos.length>120&&batches.trim.pos.every(Number.isFinite));
  }
});

test('Cheever’s north wing has a wall under its north end, at the wing’s own eave',()=>{
  const survey=geo.buildings[16].roofSurvey,clamped=cheeverSurvey(survey),eaves=surveyEaves(clamped);
  // The north end (edge 23) and east end (edge 24) of the wing stand at the eave of its long side.
  for(const [x,z] of [[185,1025.5],[189.5,1027],[194,1028.4],[195,1031],[194,1034]])
    assert.equal(+eaves(x,z,0).toFixed(1),cheeverWingEave,`${x},${z}`);
  // Only heights change, and only upward away from the two end walls.
  assert.equal(clamped.v.length,survey.v.length);assert.equal(clamped.t,survey.t);
  for(let i=0;i<survey.v.length;i++)if(i%3!==1)assert.equal(clamped.v[i],survey.v[i]);
  assert.notEqual(survey.v,clamped.v,'the shared survey is not changed');
});

test('Hallowell’s north-east end is one gable to the main ridge',()=>{
  const survey=geo.buildings[181].roofSurvey,clamped=hallowellSurvey(survey),eaves=surveyEaves(clamped);
  const {from,to,ridgeAt,ridge}=hallowellGable,len=Math.hypot(to[0]-from[0],to[1]-from[1]);
  const at=t=>[from[0]+(to[0]-from[0])*t/len,from[1]+(to[1]-from[1])*t/len];
  // The wall top along the end rises to one peak and falls once: no second peak.
  const tops=[...Array(11)].map((_,k)=>eaves(...at(len*k/10),0));
  const peak=tops.indexOf(Math.max(...tops));
  for(let k=1;k<tops.length;k++)assert.ok(k<=peak?tops[k]>=tops[k-1]-.05:tops[k]<=tops[k-1]+.05,`${k}: ${tops.join(' ')}`);
  assert.ok(Math.abs(Math.max(...tops)-ridge)<.35&&Math.abs(len*peak/10-ridgeAt)<1.1);
  assert.equal(+hallowellGableHeight(ridgeAt).toFixed(2),ridge);
  for(let i=0;i<survey.v.length;i++)if(i%3!==1)assert.equal(clamped.v[i],survey.v[i]);
});

test('Alumnae Hall’s front pediment matches the College lawn photograph in arcade-bay units',()=>{
  const hall=geo.buildings[44],[a,b]=hall.poly.slice(3,5);
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
  const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,base=ground(mx,mz);
  const bricks=new Batch();
  createCampusPublicExteriors(geo,ground,{bricks,trim:new Batch(),roofs:new Batch()})(hall);
  const vertex=i=>{
    const dx=bricks.pos[i]-mx,dz=bricks.pos[i+2]-mz;
    return {along:dx*ux+dz*uz,height:bricks.pos[i+1]-base,depth:dx*uz-dz*ux};
  };
  let pediment;
  for(let i=0;i<bricks.pos.length;i+=9){
    const v=[vertex(i),vertex(i+3),vertex(i+6)].sort((a,b)=>a.along-b.along);
    if(v.every(p=>Math.abs(p.depth-.05)<.002)&&Math.abs(v[1].along)<.01&&v[1].height>16)pediment=v;
  }
  assert.ok(pediment,'brick triangle faces the lawn');
  const [left,peak,right]=pediment;
  const span=right.along-left.along,rise=peak.height-left.height,arcadeSpacing=3.43;
  assert.ok(Math.abs(left.height-right.height)<.01,'horizontal cornice');
  assert.ok(Math.abs(span/arcadeSpacing-335/69)<.15,'width relative to adjacent arcade axes');
  assert.ok(Math.abs(rise/span-79/335)<.012,'pediment rake from the square-on photograph');
});

test('Alumnae Hall’s dated foliage stays on the two brick panels clear of the arcade and glazing',async()=>{
  const {addAlumnaeClimbers,datedFacadeClimbers}=await import('../dist/facade-climbers.js');
  const row=datedFacadeClimbers.find(r=>r.id==='alumnae-hall');
  assert.match(row.source,/clubs2010forweb\.pdf#page=1$/);assert.match(row.detail,/fisherdachs.com/);
  const trim=new Batch();
  addAlumnaeClimbers({len:30,p:(x,y,d)=>[x-15,y,d]},trim,0);
  assert.ok(trim.pos.length/9>100&&trim.pos.length/9<520);
  let side=false,upper=false;
  for(let i=0;i<trim.pos.length;i+=3){
    const [x,y,d]=trim.pos.slice(i,i+3);
    assert.ok(d>.18&&d<.32);
    if(y<4){assert.ok(x> -6.85&&x< -5.40&&y>.45);side=true;}
    else{assert.ok(x> -4.8&&x< -2.65&&y>7.20&&y<7.85);upper=true;}
  }
  assert.ok(side&&upper);
});

test('the Golf House enters from the sixth fairway and keeps the porch bay clear in both directions',()=>{
  const place=buildings.find(b=>b.id==='nehoiden-golf-house');
  const original=geo.buildings[golfHouseIndex],present=currentBuildingFootprint(original,golfHouseIndex);
  assert.equal(place.footprint,golfHouseIndex);
  assert.equal(present.roofSurvey,golfRoof);
  assert.notDeepEqual(present.poly,original.poly,'survey extends beyond the inventory polygon');
  assert.deepEqual(place.door,golfEntrance.door);
  assert.deepEqual(place.arrival,golfEntrance.arrival);
  const width=Math.hypot(present.poly[1][0]-present.poly[0][0],present.poly[1][1]-present.poly[0][1]);
  assert.ok(Math.abs(width-13.98)<.001);
  const approach=d=>{const [x,z]=golfPoint(11.75,d);return {x,z,move:'ground'};};
  assert.equal(crossesThreshold(place,approach(-.38),approach(-.17)),true);
  assert.equal(crossesThreshold(place,approach(-.17),approach(-.38)),false);
  for(const [u,d] of [[11.75,-.20],[11.75,.40],[11.75,1.9],[13.0,2.5],[6.1,.94],[1.85,-.2]]){
    const point=golfPoint(u,d);assert.equal(golfPorchPassage(...point,44.35),true);
    assert.equal(golfPorchPassage(...point,48),false,'roof still supports traversal from above');
  }
  for(const u of golfPosts)assert.equal(golfPorchPassage(...golfPoint(u,golfPostDepth)),false,'post');
  assert.equal(golfPorchPassage(...golfPoint(7,2.09)),false,'enclosed building');
  assert.equal(golfPorchPassage(...golfPoint(1.85,.94)),false,'flush west stone wall');
  assert.equal(golfPorchPassage(...golfPoint(7,0),47.5),false,'ceiling');
  assert.equal(golfPorchPassage(77,0),false);
});

test('the Distribution Center road wall keeps the photographed windows, blank brick and two canopied doors',()=>{
  // The game levels each wall run of the survey before any exterior reads it; read the same roof.
  const b=geo.buildings[55];cleanSurvey(b,55,ground);
  const [a,c]=b.poly,len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
  const {seen,sill,head,windows,doors}=distributionRoad;
  assert.ok(a[0]<c[0]&&a[1]>c[1]&&Math.abs(len-48.12)<.01,'edge 0 runs east from the north-west corner beside the service road');
  // September 2024 photograph, west to east: window, door, three windows, blank brick, two windows either side of the main door.
  // September 2012 panorama at the east end: six more from 33.6 m to the corner, the first two paired.
  assert.deepEqual(windows.map(w=>w.slice(0,2)),[[2,1.8],[7.2,1.8],[10.4,1.6],[13.4,2.75],[19,2.2],[25.5,2.2],
    [34.6,1.9],[36.6,1.9],[38.85,1.5],[41.65,1.7],[44,1.8],[46.55,1.9]]);
  assert.deepEqual(doors.map(d=>d.slice(0,2)),[[4.6,1.8],[22.3,2.3]]);
  const spans=[...windows,...doors].map(([x,w])=>[x-w/2,x+w/2]).sort((p,q)=>p[0]-q[0]);
  const piers=spans.slice(1).map(([l],k)=>+(l-spans[k][1]).toFixed(2));
  assert.ok(spans[0][0]>1&&spans.at(-1)[1]<Math.min(seen,len-.5)&&piers.every((w,k)=>k<7?w>=.7:k===8?w>0:w>=.5));
  assert.ok(piers[4]>3&&piers[7]>6&&piers.filter(w=>w>1.6).length===2,'blank brick between the fourth and fifth windows, and the stretch neither view sees');

  const bricks=new Batch(),trim=new Batch(),roofs=new Batch();
  createCampusPublicExteriors(geo,ground,{bricks,trim,roofs})(b);
  const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2],base=ground(...mid),eaves=surveyEaves(b.roofSurvey),drawn=[];
  for(let i=0;i<trim.pos.length;i+=3){
    const x=trim.pos[i]-a[0],z=trim.pos[i+2]-a[1],along=x*ux+z*uz,out=x*uz-z*ux;
    if(along>.3&&along<len-.3&&out>-.05&&out<1.5)drawn.push([along,trim.pos[i+1]-base,out]);
  }
  const inDoor=s=>doors.some(([x,w])=>Math.abs(s-x)<w/2+.08);
  const low=drawn.filter(([s,y,d])=>s<seen&&d<.5&&y<sill-.08);
  assert.ok(low.length>0&&low.every(([s])=>inDoor(s)),'only the two doors reach below the photographed sill');
  assert.ok(drawn.filter(([s])=>s<seen).every(([,y])=>y<=head+.071));
  // The raw survey dips to about 4.1 m near the east corner; the levelled run keeps the parapet the 2012 panorama
  // shows, at least half a metre of brick over every head.
  for(let s=0;s<Math.min(seen,len);s+=.5)assert.ok(eaves(a[0]+ux*s,a[1]+uz*s,0)-base>head+.5,'brick above each head');
  // Each flat canopy is centred on its door and can be walked beneath.
  const canopy=drawn.filter(([,,d])=>d>1.2);
  assert.ok(canopy.length>0&&canopy.every(([s,y])=>y>2.4&&y<2.7&&doors.some(([x,w])=>Math.abs(s-x)<=w/2+.751)));
  for(const [x,w] of doors){
    const reach=canopy.filter(([s])=>Math.abs(s-x)<w).map(([s])=>s);
    assert.ok(Math.abs(Math.min(...reach)-(x-w/2-.75))<.001&&Math.abs(Math.max(...reach)-(x+w/2+.75))<.001);
  }
  // Both photographs together cover the wall, so no generic window is left on it.
  assert.ok(seen>len);
  assert.equal(drawn.filter(([s,y])=>Math.abs(y-.58)<.001).length,0);
  assert.match(campusExteriorReviewA.find(r=>r.id==='distribution-center').comparison,/six more of the same windows at the east end/);
});

test('the service courts connect to their entries and the north plant yard has open sky',()=>{
  const walk=campusCollision(ground),plant=geo.buildings[45],roof=physicalPlantFootprint(plant).roofSurvey;
  const courtyard=[-228.3,-110.3];
  assert.ok(contains(plant.poly,...courtyard));
  assert.equal(contains(physicalPlantFootprint(plant).poly,...courtyard),false);
  for(let i=0;i<roof.t.length;i+=3){
    const face=roof.t.slice(i,i+3).map(k=>[roof.v[k*3]/10,roof.v[k*3+2]/10]);
    assert.equal(contains(face,...courtyard),false,'north yard has no inherited roof');
  }
  assert.ok(parkingAt(...courtyard)&&walk.canTraverse(...courtyard,ground(...courtyard)));
  for(const part of plantYardParts){
    const x=part.poly.reduce((s,p)=>s+p[0],0)/4,z=part.poly.reduce((s,p)=>s+p[1],0)/4;
    assert.equal(walk.canTraverse(x,z,ground(x,z)),false,part.kind);
  }
  const carriage=buildings.find(b=>b.id==='french-carriage-house');
  assert.deepEqual(carriage.door,[666.8,545.2]);
  for(let i=0;i<=40;i++){
    const u=i/40,x=686+(carriage.arrival[0]-686)*u,z=544+(carriage.arrival[1]-544)*u;
    assert.ok(parkingAt(x,z)&&walk.canTraverse(x,z,ground(x,z)),'continuous forecourt from shared drive');
  }
});

test('the Physical Plant ends east at its surveyed wall, over a low roof below the tall block and its four windows',()=>{
  const plant=geo.buildings[45],model=physicalPlantFootprint(plant),walk=campusCollision(ground);
  const r=Math.PI/180,U=[Math.sin(118*r),-Math.cos(118*r)],V=[Math.sin(28*r),-Math.cos(28*r)];
  const at=(u,v)=>[-200+u*U[0]+v*V[0],-80+u*U[1]+v*V[1]],eu=(x,z)=>(x+200)*U[0]+(z+80)*U[1],ev=(x,z)=>(x+200)*V[0]+(z+80)*V[1];
  // The outline's jog past the east wall is lawn in both surveys; the low roof's footprint stays solid.
  for(const p of [at(6,5),at(8,12)]){
    assert.ok(contains(plant.poly,...p)&&!contains(model.poly,...p));
    assert.ok(walk.canTraverse(...p,walk.hAt(...p)),'the lawn past the east wall is open');
  }
  for(const p of [at(-1,0),at(1,-10),at(1,12)])assert.equal(walk.canTraverse(...p,walk.hAt(...p)),false);
  const {v,t,edges}=model.roofSurvey,E=eu(...plant.poly[6]),used=[...new Set(t)].map(k=>[v[k*3]/10,v[k*3+1]/10,v[k*3+2]/10]);
  for(const [x,y,z] of used){
    assert.ok(eu(x,z)<=E+.01,'no roof past the east wall');
    if(eu(x,z)>plantEast.blockEnd+.05&&ev(x,z)<plantEast.northRange-.05)assert.equal(y,plantEast.roof,'the low roof is flat');
    if(eu(x,z)>plantEast.blockEnd+.05&&ev(x,z)>plantEast.northRange+.05)assert.ok(y>43.5,'the north range keeps its roof');
  }
  const rim=edges[0].map(k=>[v[k*3]/10,v[k*3+1]/10,v[k*3+2]/10]).filter(([x,,z])=>Math.abs(eu(x,z)-E)<.01);
  assert.ok(rim.some(([,y])=>y===plantEast.roof)&&rim.some(([,y])=>y>43.5),'the east wall tops out at both roofs');
  // The block rises over the low roof by more than a parapet, so its end is drawn as a wall with one row of windows.
  assert.ok(model.blockTop-plantEast.roof>4);
  const bricks=new Batch(),trim=new Batch(),roofs=new Batch();
  createCampusPublicExteriors(geo,ground,{bricks,trim,roofs},new THREE.Scene())(plant);
  const glass=trim.tint('#74898c'),panes=[];
  for(let i=0;i<trim.pos.length;i+=9){
    if(trim.col[i]!==glass.r||trim.col[i+1]!==glass.g||trim.col[i+2]!==glass.b)continue;
    const x=(trim.pos[i]+trim.pos[i+3]+trim.pos[i+6])/3,y=(trim.pos[i+1]+trim.pos[i+4]+trim.pos[i+7])/3,z=(trim.pos[i+2]+trim.pos[i+5]+trim.pos[i+8])/3;
    if(Math.abs(eu(x,z)-plantEast.blockEnd)<.3&&y>plantEast.roof)panes.push([ev(x,z),y]);
  }
  assert.equal(panes.length,2*plantBlockWindows.count);
  for(const [s,y] of panes)assert.ok(s>plantEast.block[0]&&s<plantEast.block[1]&&y<model.blockTop-plantBlockWindows.head);
});
test('the Davis garage stair tower stands in its surveyed two parts, with its door in the bay the path reaches',()=>{
  const {from,to,depth,roof,bay}=garageStair,walk=campusCollision(ground),free=(t,d)=>{const p=garageStairPoint(t,d);return walk.canTraverse(...p,walk.hAt(...p));};
  // The box stands out 4.8 m; the bay south of it only 0.4 m, so the lawn in front of the bay is open up to its door.
  assert.equal(free((from+to)/2,depth/2),false);
  assert.equal(free((bay.from+from)/2,bay.depth+3),true);
  assert.equal(free((bay.from+from)/2,depth-1),true,'the lawn beside the box, in front of the bay, is open');
  assert.ok(to-from>3.5&&to-from<4.5&&from-bay.from>1.5,'a 4 m box and a 2 m bay');
  const garage=geo.buildings[38],trim=new Batch(),bricks=new Batch(),roofs=new Batch();
  createCampusPublicExteriors(geo,ground,{bricks,trim,roofs},new THREE.Scene())(garage);
  const frame=trim.tint('#77736b'),[dx,dz]=garageStairDoor,[wx,wz]=garageStairPoint((from+to)/2,depth);let door=0,top=-Infinity;
  for(let i=0;i<trim.pos.length;i+=3){
    if(trim.pos[i+1]>top&&Math.hypot(trim.pos[i]-wx,trim.pos[i+2]-wz)<2.2)top=trim.pos[i+1];
    if(i%9===0&&trim.col[i]===frame.r&&trim.col[i+1]===frame.g&&trim.col[i+2]===frame.b&&Math.hypot(trim.pos[i]-dx,trim.pos[i+2]-dz)<1)door++;
  }
  assert.ok(door>=2,'the door frame is drawn on the bay');
  assert.equal(+top.toFixed(2),roof,'the tower tops out at its surveyed roof');
});
test('the lakeside Schneider walks lead to the rendered glass door through clear planting',()=>{
  const building=geo.buildings[64],ground=(x,z)=>sampleGrid(geo.dem,x,z);
  const batches=Object.fromEntries(['trim','bricks','roofs'].map(k=>[k,new Batch()]));
  assert.ok(createCampusPublicExteriors(geo,ground,batches)(building));
  const scene=new THREE.Scene(),meshes=Object.values(batches).map(b=>b.mesh(scene));
  const [dx,dz]=schneiderDoor,[ax,az]=schneiderArrival,y=ground(dx,dz)+1.15;
  const ray=new THREE.Raycaster(new THREE.Vector3(ax,y,az),new THREE.Vector3(dx-ax,0,dz-az).normalize());
  const hit=ray.intersectObjects(meshes)[0];
  assert.ok(hit&&Math.hypot(hit.point.x-dx,hit.point.z-dz)<.14);
  const portal=nearestPortal(ax,az);
  assert.equal(portal.building.id,'schneider-center');
  assert.deepEqual(portal.door,schneiderDoor);
  assert.deepEqual(schneiderEntryWalks[0].points.at(-1),schneiderDoor);
  assert.deepEqual(schneiderEntryWalks[0].points[3],schneiderEntryWalks[1].points.at(-1));
  for(const [x,z,rx,rz] of schneiderEntryPlanting){
    for(const {points,width} of schneiderEntryWalks)for(let i=1;i<points.length;i++){
      const [u,v]=foot(x,z,points[i-1],points[i]);
      assert.ok(Math.hypot(x-u,z-v)>width/2+Math.min(rx,rz)*.7,[x,z].join(','));
    }
  }
});

test('Acorns has gables at the photographed pitch, apexes on its two gable ends, and ridges at the 2021 survey heights',()=>{
  const b=geo.buildings[58],r=acornsRoofSurvey({v:[],t:[],edges:[]},b.poly),P=i=>r.v.slice(3*i,3*i+3).map(x=>x/10);
  assert.ok(acornsRoof.pitch>=23&&acornsRoof.pitch<=26&&r.t.length/3<260);
  // The highest eave point on each gable end is its apex, set back from both corners toward the middle.
  for(const [edge,ridge] of [[8,acornsRoof.main.east],[3,acornsRoof.cross.ridge]]){
    const p=b.poly[edge],q=b.poly[(edge+1)%14],dx=q[0]-p[0],dz=q[1]-p[1],l2=dx*dx+dz*dz;
    const on=r.edges[0].map(P).map(([x,y,z])=>[((x-p[0])*dx+(z-p[1])*dz)/l2,y,Math.abs((x-p[0])*dz-(z-p[1])*dx)/Math.sqrt(l2)]).filter(([s,,d])=>s>=0&&s<=1&&d<.12);
    const apex=on.reduce((m,n)=>n[1]>m[1]?n:m);
    assert.ok(apex[0]>.3&&apex[0]<.7&&Math.abs(apex[1]-ridge)<.11,'edge '+edge+' apex');
    // Both rakes fall at the pitch from the apex to the corners.
    for(const end of on.filter(n=>n[0]<.01||n[0]>.99)){
      const run=Math.abs(end[0]-apex[0])*Math.sqrt(l2),deg=Math.atan2(apex[1]-end[1],run)*180/Math.PI;
      assert.ok(Math.abs(deg-acornsRoof.pitch)<1.2,'edge '+edge+' rake '+deg.toFixed(1));
    }
  }
  // Every triangle faces up and the eave ring closes the plan.
  let area=0;for(let k=0;k<r.t.length;k+=3){const [a,c,d]=r.t.slice(k,k+3).map(P);const s=(c[0]-a[0])*(d[2]-a[2])-(c[2]-a[2])*(d[0]-a[0]);assert.ok(s<0);area-=s/2;}
  const ring=r.edges[0].map(P);let plan=0;ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length];plan+=p[0]*q[2]-q[0]*p[2];});
  assert.ok(Math.abs(area-Math.abs(plan/2))<1e-6);
});

test('the Children’s Center east deck is a floor a walker stands on, just over the highest ground along the wall',async()=>{
  const {childrensEastDeckHeight}=await import('../dist/childrens-center-porch.js');
  const on=childrensEastDeckHeight(560.6,-185,ground),off=childrensEastDeckHeight(563,-185,ground);
  assert.ok(on!==undefined&&off===undefined);
  for(const z of [-180.6,-185,-189.6])assert.ok(on>=ground(559.4,z)+.1&&on-ground(561.8,z)<1,'deck at '+z);
  assert.equal(childrensEastDeckHeight(560.6,-170,ground),undefined);
});
