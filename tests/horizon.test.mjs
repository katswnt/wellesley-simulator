import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {horizonScales,horizonHeights} from '../dist/horizon-data.js';

test('regional relief uses native 3DEP elevations in metres NAVD88 in all four directions',()=>{
  // Bilinear samples of USGS_1_n43w072.tif, tile SHA recorded in horizon-data.js.
  // Coordinates are in the simulator's east/south metre frame.
  const controls=[
    [-1098,-578.4,36.4],[1008,-578.4,41.4],[1008,1268.4,41.1],
    [-4042.5,-3160.5,48.1],[3952.5,-3160.5,40.8],[3952.5,3850.5,40.4],[-4042.5,3850.5,42.4],
    [-45,-3160.5,71.9],[-45,3850.5,70.5]
  ];
  const scene=new Scene(),terrain=buildTerrain(scene,geo);
  const horizon=scene.getObjectByName('Distant wooded hills').geometry;
  const pos=horizon.attributes.position,tri=horizon.index.array;
  const vertices=Array.from({length:pos.count},(_,i)=>[pos.getX(i),pos.getY(i),pos.getZ(i)]);
  for(const [x,z,y] of controls){
    const point=vertices.find(([vx,,vz])=>Math.hypot(vx-x,vz-z)<.01);
    assert.ok(point,`Missing vertex at ${x}, ${z}`);
    assert.ok(Math.abs(point[1]-y)<.051);
  }
  assert.equal(horizonScales.length,6);
  assert.ok(horizonHeights.every(row=>row.length===192 && row.every(Number.isInteger)));
  assert.ok(tri.length/3>=3400 && tri.length/3<3700);
  for(let t=0;t<tri.length;t+=3){
    const [ax,,az]=vertices[tri[t]],[bx,,bz]=vertices[tri[t+1]],[cx,,cz]=vertices[tri[t+2]];
    assert.ok((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0,'Triangle must face upward');
  }

  // The hills meet the campus ground along a ring of vertices 15 m apart, each at the
  // height a walker stands on there. Between two of them the 2 m ground can stand above
  // or below the straight hill edge: where it stands below, the hills' apron (just inside
  // the edge) closes the slot, and where it stands above, the skirt on the outer ground
  // tiles does. Both must reach further than the two edges ever part.
  const {x,z,step,cols,rows}=geo.dem,w=(cols-1)*step,h=(rows-1)*step;
  let worst=0;
  for(const [ox,oz,dx,dz,n] of [[x,z,w,0,cols],[x+w,z,0,h,rows],[x+w,z+h,-w,0,cols],[x,z+h,0,-h,rows]]){
    const edge=vertices.filter(([vx,,vz])=>dx===0?vx===ox&&vz>=z&&vz<=z+h:vz===oz&&vx>=x&&vx<=x+w)
      .map(([vx,vy,vz])=>({t:dx?(vx-ox)/dx:(vz-oz)/dz,y:vy})).sort((a,b)=>a.t-b.t);
    assert.ok(edge[0].t===0);
    assert.equal(edge.at(-1).t,1);
    for(const {t,y} of edge)assert.ok(Math.abs(y-terrain.groundHeight(ox+t*dx,oz+t*dz))<.002);
    for(let i=1;i<edge.length;i++)assert.ok((edge[i].t-edge[i-1].t)*Math.hypot(dx,dz)<15.01);
    for(let i=0,j=1;i<n-1;i++){
      const t=i/(n-1);
      while(edge[j].t<t)j++;
      const a=edge[j-1],b=edge[j],lerp=b.t===a.t?a.y:a.y+(b.y-a.y)*(t-a.t)/(b.t-a.t);
      worst=Math.max(worst,Math.abs(lerp-terrain.groundHeight(ox+t*dx,oz+t*dz)));
    }
  }
  const drop=terrain.seamDrop;
  assert.ok(worst>1&&worst<drop-.9&&drop<=6);
  const apron=vertices.filter(([vx,vy,vz])=>vx>x&&vx<x+w&&vz>z&&vz<z+h);
  // Each apron vertex lies that far under the ring vertex it was drawn in from.
  const pull=1-1/Math.max(w,h),out=(v,mid)=>mid+(v-mid)/pull;
  assert.ok(apron.length>=400&&apron.every(([vx,vy,vz])=>Math.abs(terrain.groundHeight(out(vx,x+w/2),out(vz,z+h/2))-vy-drop)<.01));
  const rim=terrain.tiles.filter(tile=>tile.col===0||tile.row===0||tile.right===cols-1||tile.bottom===rows-1);
  assert.ok(rim.length>=50&&rim.every(tile=>tile.drop>=drop+1));
});
