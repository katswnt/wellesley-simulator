import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {geo} from '../dist/map-data.js';
import {pathFacts} from '../dist/path-facts.js';
import {clearHalfWidth,pathFactsFor,pathLook,postInWalk,roadKinds,surfaceLooks} from '../dist/path-look.js';
import {parkingSites} from '../dist/parking-sites.js';
import {parkingAt,parkingFaces,parkingLift} from '../dist/parking.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {lanternSites} from '../dist/lantern-sites.js';
import {harrisCourtyardWalk} from '../dist/harris-courtyard.js';
import {isPaintshopBoardwalk,isSpoonholder,spoonholderWidth} from '../dist/lakeside-sites.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {contains,foot,triangles} from '../dist/landscape-kit.js';

const source=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const plainWalk={name:'',kind:'footway',width:2.2,points:[[0,0],[30,0]]};
const facts=pathFactsFor(geo.paths);

test('each measured width is a credible walk and belongs to the path at its index',()=>{
  const seen=new Set();
  for(const row of pathFacts){
    const [index,x,z,width,surface,sources]=row;
    assert.equal(row.length,6);
    assert.ok(Number.isInteger(index)&&!seen.has(index));seen.add(index);
    const path=geo.paths[index];
    assert.ok(path,'no path '+index);
    assert.deepEqual(path.points[0],[x,z],'path '+index+' has moved');
    assert.ok(width===0||width>=.9&&width<=6,'width of path '+index);
    assert.ok(width||surface,'empty fact '+index);
    assert.ok(surface===''||Object.hasOwn(surfaceLooks,surface),surface);
    assert.match(sources,/^[TOG]{0,2}$/);
    if(width){
      assert.ok(['footway','path','track'].includes(path.kind),'width on a '+path.kind);
      assert.ok(!path.aerialWalk&&!path.bridge&&!path.greenDrive,'path '+index+' has its own width');
    }
  }
  assert.equal(facts.size,pathFacts.length);
  assert.ok(pathFacts.filter(row=>row[3]).length>=120);
});

test('a path that has changed places sheds its fact instead of borrowing a neighbour’s',()=>{
  const shifted=[{kind:'footway',width:2.2,points:[[-9999,-9999],[-9998,-9999]]},...geo.paths];
  const kept=pathFactsFor(shifted);
  for(const [path] of kept){
    const row=pathFacts.find(([index])=>shifted[index]===path);
    assert.deepEqual(path.points[0],[row[1],row[2]]);
  }
  assert.ok(kept.size<pathFacts.length/4);
  assert.equal(pathFactsFor([]).size,0);
});

test('the surface of a plain walk decides its tone and its edge',()=>{
  const tone=surface=>pathLook(plainWalk,{width:0,surface});
  assert.equal(pathLook(plainWalk).color,'#d7cbb1');
  assert.equal(tone('paved').color,'#d7cbb1');
  assert.equal(tone('asphalt').color,surfaceLooks.asphalt.color);
  assert.equal(new Set(['paved','asphalt','concrete','unpaved','mulch','grass'].map(s=>tone(s).color)).size,6);
  for(const hard of ['paved','asphalt','concrete','pavers'])assert.equal(tone(hard).soft,false,hard);
  for(const loose of ['unpaved','gravel','mulch','grass'])assert.equal(tone(loose).soft,true,loose);
  // Harder surfaces lie on top where walks of two kinds cross.
  assert.ok(tone('concrete').lift>tone('asphalt').lift&&tone('asphalt').lift>tone('unpaved').lift&&tone('unpaved').lift>tone('grass').lift);
  assert.equal(tone('cobbles').color,'#d7cbb1');
});

test('a measured width replaces the class default on a walk and never on a road',()=>{
  assert.equal(pathLook(plainWalk,{width:1.5,surface:'paved'}).width,1.5);
  assert.equal(pathLook(plainWalk,{width:0,surface:'paved'}).width,2.2);
  assert.equal(pathLook(plainWalk).mapped,2.2);
  for(const kind of roadKinds){
    const look=pathLook({...plainWalk,kind,width:4.5},{width:2,surface:'concrete'});
    assert.equal(look.width,4.5);assert.equal(look.color,'#868b98');
  }
  let drawn=0;
  for(const [path,fact] of facts)if(fact.width&&pathLook(path,fact).width===fact.width)drawn++;
  assert.ok(drawn>=120);
});

test('the walks modelled on their own evidence keep their look whatever the survey says',()=>{
  const loud={width:5.5,surface:'grass'};
  const quad=geo.paths.find(p=>p.osmWay===543827734);
  assert.equal(pathLook(quad,loud).color,'#898782');
  const collegeRoad=geo.paths.find(p=>p.name==='College Road');
  assert.equal(collegeRoad.width,4.5,'the original map keeps its service-road width');
  assert.deepEqual([pathLook(collegeRoad,loud).color,pathLook(collegeRoad,loud).width],['#686969',6.6]);
  const garden=geo.paths.find(harrisCourtyardWalk);
  assert.deepEqual([pathLook(garden,loud).color,pathLook(garden,loud).width],['#c3bdb0',garden.width]);
  const boardwalk=geo.paths.find(isPaintshopBoardwalk);
  assert.ok(pathLook(boardwalk,loud).boardwalk);
  assert.equal(pathLook(boardwalk,loud).width,boardwalk.width);
  const spoonholder=geo.paths.find(isSpoonholder);
  assert.equal(pathLook(spoonholder,loud).width,spoonholderWidth);
  assert.notEqual(pathLook(spoonholder,loud).color,surfaceLooks.grass.color);
  const traced=geo.paths.find(p=>p.aerialWalk);
  assert.deepEqual([pathLook(traced,loud).color,pathLook(traced,loud).width],['#b5b1a5',traced.width]);
  const drive=geo.paths.find(p=>p.greenDrive&&roadKinds.has(p.kind));
  assert.equal(pathLook(drive,loud).color,'#88847d');
});

test('a widened walk narrows to its mapped width where a step or a wall stands in the added band',()=>{
  const open=()=>false;
  assert.equal(clearHalfWidth(0,0,1,0,2.2,3.8,.26,open),1.9);
  // A doorstep beside the walk, 1.5 m off its centreline and a metre ahead.
  const step=(x,z)=>Math.abs(x-1)<.6&&z>1.3&&z<2.4;
  assert.equal(clearHalfWidth(0,0,1,0,2.2,3.8,.26,step),1.1);
  assert.equal(clearHalfWidth(8,0,1,0,2.2,3.8,.26,step),1.9);
  // A narrower measured width has nothing new to run into.
  assert.equal(clearHalfWidth(0,0,1,0,2.2,1.6,.26,()=>true),.8);
});

test('no lantern is left standing in the pavement of a widened walk',()=>{
  assert.ok(postInWalk([[0,0],[10,0]],3,[[5,1.55]]));
  assert.ok(!postInWalk([[0,0],[10,0]],3,[[5,1.7]]));
  let held=0;
  for(const [path,fact] of facts){
    const look=pathLook(path,fact);
    if(look.width<=look.mapped)continue;
    const kept=postInWalk(path.points,look.width,lanternSites);
    if(kept)held++;
    const width=kept?look.mapped:look.width;
    for(const [x,z] of lanternSites)for(let i=1;i<path.points.length;i++){
      const [px,pz]=foot(x,z,path.points[i-1],path.points[i]);
      assert.ok(Math.hypot(px-x,pz-z)>=width/2+.1,'lamp in path '+geo.paths.indexOf(path));
    }
  }
  assert.ok(held<=4,held+' walks held by lamps');
});

test('car parks lie in the open, clear of mapped walls and water',()=>{
  const water=buildWaterQuery(geo);
  const [west,north,east,south]=geo.bounds;
  assert.ok(parkingSites.length>=20);
  for(const site of parkingSites){
    assert.ok(Number.isInteger(site.osmWay));
    assert.ok(site.poly.length>=3);
    const points=[...site.poly];
    for(const face of triangles(site.poly,site.holes||[])){
      points.push([(face[0][0]+face[1][0]+face[2][0])/3,(face[0][1]+face[1][1]+face[2][1])/3]);
      for(let i=0;i<3;i++)points.push([(face[i][0]+face[(i+1)%3][0])/2,(face[i][1]+face[(i+1)%3][1])/2]);
    }
    for(const [x,z] of points){
      assert.ok(x>west+3.9&&x<east-3.9&&z>north+3.9&&z<south-3.9,'way '+site.osmWay+' leaves the play area');
      assert.equal(water.waterBody(x,z),null,'way '+site.osmWay+' in water');
      assert.ok(!geo.buildings.some(b=>contains(b.poly,x,z)&&!b.holes?.some(h=>contains(h,x,z))),'way '+site.osmWay+' under a roof at '+x+','+z);
    }
  }
});

test('a car park is one seamless sheet that follows the ground and takes a walker’s feet',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z);
  const {faces,verges}=parkingFaces(ground);
  const surface=createPavementSurface(),edges=new Map();
  const key=p=>p[0].toFixed(3)+','+p[2].toFixed(3);
  for(const face of faces){
    surface.triangle(...face);
    for(let i=0;i<3;i++){
      const [a,b]=[face[i],face[(i+1)%3]];
      assert.ok(Math.abs(a[1]-ground(a[0],a[2])-parkingLift)<1e-9);
      const edge=[key(a),key(b)].sort().join('|');
      edges.set(edge,(edges.get(edge)||0)+1);
    }
    // The ground never comes within 4 cm of breaking through a face.
    const [a,b,c]=face;
    for(const [u,v] of [[1/3,1/3],[.6,.2],[.2,.6],[.2,.2],[.5,.5],[.5,0],[0,.5]]){
      const w=1-u-v,x=a[0]*w+b[0]*u+c[0]*v,z=a[2]*w+b[2]*u+c[2]*v,y=a[1]*w+b[1]*u+c[1]*v;
      assert.ok(ground(x,z)<y-.04,'ground through the asphalt at '+x.toFixed(1)+','+z.toFixed(1));
    }
  }
  // Every edge joins two faces or lies on the rim, where a verge meets it: no seams.
  const rim=[...edges.values()].filter(count=>count===1).length;
  assert.ok([...edges.values()].every(count=>count<=2));
  assert.equal(rim,verges.length);
  for(const site of parkingSites){
    const [a,b,c]=triangles(site.poly,site.holes||[])[0];
    const x=(a[0]+b[0]+c[0])/3,z=(a[1]+b[1]+c[1])/3;
    assert.ok(parkingAt(x,z));
    const feet=surface.groundAt(x,z);
    assert.ok(feet!==null&&Math.abs(feet-ground(x,z)-parkingLift)<.07,'no footing on way '+site.osmWay);
  }
  assert.ok(!parkingAt(geo.bounds[0]-50,geo.bounds[1]-50));
  // Ground already paved by a court or a stair is left to it.
  assert.equal(parkingFaces(ground,()=>true).faces.length,0);
});

test('only facts are taken from the Town’s survey: no coordinate of its geometry is shipped',()=>{
  // Every number in the facts module is a path index, the map’s own first point, or a width.
  const rows=source('path-facts.js').split('\n').filter(line=>line.startsWith('['));
  assert.equal(rows.length,pathFacts.length);
  for(const line of rows){
    const numbers=line.match(/-?\d+(\.\d+)?/g).map(Number);
    assert.equal(numbers.length,4,line);
    const [index,x,z,width]=numbers;
    assert.deepEqual(geo.paths[index].points[0],[x,z]);
    assert.ok(width<=6);
  }
  const other=source('path-facts.js').split('\n').filter(line=>!line.startsWith('[')&&!line.startsWith('//')&&line.trim());
  assert.deepEqual(other,['export const pathFacts=[','];']);
  // The car parks are OpenStreetMap’s areas, each named by its way, at the map’s decimetre.
  const lots=source('parking-sites.js');
  assert.match(lots,/OpenStreetMap contributors, Open Database License/);
  assert.doesNotMatch(lots,/Town of|wellesleyma|arcgis/i);
  assert.doesNotMatch(lots,/\d\.\d{2,}/);
  for(const name of ['path-look.js','parking.js'])assert.doesNotMatch(source(name),/arcgis|-71\.\d|42\.2\d/);
});
