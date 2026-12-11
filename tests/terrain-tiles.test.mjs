// The ground is sampled from the full 2 m survey and drawn in tiles whose detail follows the camera.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain,tileLevel} from '../dist/terrain.js';
import {sampleGrid,waterBed} from '../dist/swimming.js';

const scene=new Scene(),terrain=buildTerrain(scene,geo);
const drawn=()=>scene.children.filter(o=>o.name==='Wellesley campus terrain'&&o.geometry.index.count>0);
const triangles=()=>drawn().reduce((n,o)=>n+o.geometry.index.count/3,0);

test('a walker stands on the survey itself, away from water',()=>{
  // Dry land far from any shore: the Academic Quad, Severance Green, the Science Center lawn.
  for(const [x,z] of [[-21.3,-44.7],[-121,44],[310.5,-121.5],[40,300],[-600,-400]]){
    assert.equal(terrain.waterAt(x,z),null);
    assert.ok(Math.abs(terrain.groundHeight(x,z)-sampleGrid(geo.dem,x,z))<1e-4,`ground at ${x}, ${z}`);
  }
});

test('Cheever House approach follows the adjacent lawn and driveway grade',()=>{
  const west=terrain.groundHeight(156,1044),east=terrain.groundHeight(166,1044);
  for(const x of [158,160,162,164]){
    const y=terrain.groundHeight(x,1044);
    assert.ok(y>=west&&y<=east);
  }
  assert.ok(sampleGrid(geo.dem,160,1044)-terrain.groundHeight(160,1044)>1);
  for(const [x,z] of [[156,1044],[166,1044],[160,1040],[160,1050],[176,1066]]){
    assert.ok(Math.abs(terrain.groundHeight(x,z)-sampleGrid(geo.dem,x,z))<1e-4);
  }
});

test('the lawn meets the east wall of Severance\'s north block, where the survey dips in one 2 m cell',()=>{
  // The survey drops to 46.35 m at the wall foot (x -212, z 90) in lawn at 47.7 to 47.9 m. On the 2 m grid that
  // drew a V-shaped notch under the ledge there; the four nodes are filled level with the lawn around them.
  assert.ok(sampleGrid(geo.dem,-212,90)<46.5);
  for(const [x,z] of [[-211.8,89],[-211.8,90],[-211.8,91],[-211.8,92],[-210,90.5],[-209,91.5]]){
    const y=terrain.groundHeight(x,z);
    assert.ok(y>47.65&&y<47.95,`lawn at ${x}, ${z} stands at ${y.toFixed(2)} m`);
  }
  // Beyond the filled nodes the survey is left as it was.
  for(const [x,z] of [[-208,90],[-212,88],[-212,94]])
    assert.ok(Math.abs(terrain.groundHeight(x,z)-sampleGrid(geo.dem,x,z))<1e-4,`survey at ${x}, ${z}`);
});

test('Tower Court keeps the surveyed bank and two walkable treads above the water',()=>{
  for(const [x,z] of [[-310,148],[-340,140],[-316,138]]){
    assert.ok(Math.abs(terrain.groundHeight(x,z)-sampleGrid(geo.dem,x,z))<.015,`dry bank at ${x}, ${z}`);
  }
  // The two trail centres stay at their own grades. At the lower station the
  // tread joins the measured grades bracketing a narrow survey spike.
  // Check the actual width of each tread across the hill.
  for(const [x,z,nx,nz,half] of [[-301.05,144.93,-.102,.995,.9],[-302.96,154.37,-.245,.970,.6]]){
    const expected=z<150?sampleGrid(geo.dem,x,z):sampleGrid(geo.dem,-306.4,153.5);
    assert.ok(Math.abs(terrain.groundHeight(x,z)-expected)<.18);
    const across=terrain.groundHeight(x+nx*half,z+nz*half)-terrain.groundHeight(x-nx*half,z-nz*half);
    assert.ok(Math.abs(across)/(2*half)<.06,`trail slopes across the hill at ${x}, ${z}`);
  }
  const water=terrain.waterSample,lake=water.lakes.find(l=>l.body.name==='Lake Waban');
  assert.ok(terrain.groundHeight(-322,162)<lake.surface,'the shore meets the water');
  const x=-322,z=166,distance=water.shoreAt(x,z,lake).distance;
  assert.equal(water.waterBody(x,z),lake);
  assert.ok(Math.abs(terrain.groundHeight(x,z)-water.bed(lake,x,z,distance))<.01);
});

test('the lake bed comes from the one function the swimmer uses',()=>{
  const lake=terrain.waterSample.lakes.find(l=>l.body.name==='Lake Waban');
  assert.ok(lake,'Lake Waban is one of the carved lakes');
  assert.equal(terrain.waterSample.bed,waterBed);
  let checked=0;
  const [west,north,east,south]=geo.bounds;
  for(let z=north+50;z<south;z+=100)for(let x=west+50;x<east;x+=100){
    if(terrain.waterAt(x,z)!==lake.body)continue;
    const shore=terrain.waterSample.shoreAt(x,z,lake);
    if(shore.distance<30)continue;
    assert.ok(Math.abs(terrain.groundHeight(x,z)-waterBed(lake,x,z,shore.distance))<.02,`bed at ${x}, ${z}`);
    checked++;
  }
  assert.ok(checked>=2,'open water was sampled');
});

test('nearer ground is finer, and a smooth tile may coarsen sooner',()=>{
  const rough=[0,5,5,5,5],flat=[0,0,0,0,0];
  assert.deepEqual([10,95,97,191,193,383,385,767,769,5000].map(d=>tileLevel(rough,d)),[0,0,1,1,2,2,3,3,4,4]);
  assert.equal(tileLevel(flat,10),4);
  // 30 cm of error is under 1.5 mm per metre from 200 m.
  assert.equal(tileLevel([0,.3,5,5,5],150),1);
  assert.equal(tileLevel([0,.3,.3,5,5],250),2);
});

test('the ground is whole before the first frame and refines around the camera',()=>{
  const {cols,rows,step}=geo.dem;
  assert.equal(terrain.tiles.length,Math.ceil((cols-1)/64)*Math.ceil((rows-1)/64));
  assert.equal(drawn().length,terrain.tiles.length);
  assert.ok(terrain.tiles.every(tile=>tile.level===4));
  const coarse=triangles();
  assert.ok(coarse<20000,coarse+' triangles at the coarsest level');

  const eye=new Vector3(-21.3,terrain.groundHeight(-21.3,-44.7)+1.7,-44.7);
  terrain.update(0,{position:eye});
  const under=terrain.tiles.find(tile=>tile.box.min.x<=eye.x&&tile.box.max.x>=eye.x&&tile.box.min.z<=eye.z&&tile.box.max.z>=eye.z);
  assert.equal(under.level,0);
  for(const tile of terrain.tiles){
    const distance=tile.box.distanceToPoint(eye);
    if(distance<96)assert.equal(tile.level,0);
    if(distance>800)assert.ok(tile.level>=3);
  }
  assert.equal(drawn().length,terrain.tiles.length,'a refined tile replaces its mesh; none is added');
  const near=triangles();
  assert.ok(near>coarse&&near<260000,near+' ground triangles around the Academic Quad');

  // The finest level is the walking grid: every vertex above its skirt is a survey node at the walked
  // height, which is the survey after grading (the Davis yard in this tile is cut down to its plane).
  const position=under.mesh.geometry.attributes.position;
  let nodes=0;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i),h=terrain.groundHeight(x,z);
    if(Math.abs(y-h)<.006){nodes++;assert.ok(Number.isInteger((x-geo.dem.x)/step)&&Number.isInteger((z-geo.dem.z)/step));}
    else assert.ok(y<h,'only a skirt vertex leaves the surface, and it hangs below');
  }
  assert.equal(nodes,65*65);

  // Walking away coarsens what was left behind and frees its buffers.
  let freed=0;
  for(const tile of terrain.tiles)tile.mesh.geometry.addEventListener('dispose',()=>freed++);
  terrain.update(0,{position:new Vector3(700,60,900)});
  assert.ok(under.level>=3);
  assert.ok(freed>10,'replaced geometries are disposed');
  assert.ok(triangles()<near);
});

test('skirts close the cracks between neighbouring levels',()=>{
  for(const tile of terrain.tiles){
    assert.equal(tile.errors[0],0);
    // Two neighbours at any two levels part along their shared edge by no more than both their errors.
    const beside=terrain.tiles.filter(other=>other!==tile&&(other.box.min.x===tile.box.max.x||other.box.max.x===tile.box.min.x?other.box.min.z===tile.box.min.z:
      (other.box.min.z===tile.box.max.z||other.box.max.z===tile.box.min.z)&&other.box.min.x===tile.box.min.x));
    const stray=Math.max(...tile.errors),worst=Math.max(...beside.flatMap(other=>other.errors));
    assert.ok(tile.drop>=.3&&tile.drop>=stray+worst,`skirt ${tile.drop} m for errors ${stray} and ${worst}`);
  }
});
