import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';

const point=(mesh,i)=>[mesh.v[3*i]/10,mesh.v[3*i+1]/10,mesh.v[3*i+2]/10];
const signedArea=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
function ringArea(points) {
  return Math.abs(points.reduce((area,p,i)=>{
    const next=points[(i+1)%points.length];
    return area+p[0]*next[2]-next[0]*p[2];
  },0));
}
function roofAt(mesh,x,z) {
  for(let i=0;i<mesh.t.length;i+=3) {
    const a=point(mesh,mesh.t[i]),b=point(mesh,mesh.t[i+1]),c=point(mesh,mesh.t[i+2]);
    const q=[x,0,z],det=signedArea(a,b,c);
    const u=signedArea(a,q,c)/det,v=signedArea(a,b,q)/det;
    if(u>=0&&v>=0&&u+v<=1)return a[1]*(1-u-v)+b[1]*u+c[1]*v;
  }
  return null;
}

test('survey roof triangles stitch to closed outer and courtyard eaves without gaps',()=>{
  const measured=geo.buildings.filter(b=>b.roofSurvey);
  assert.ok(measured.length>=239);
  for(const b of measured){
    const r=b.roofSurvey,count=r.v.length/3;
    assert.ok(Number.isInteger(count)&&r.v.every(Number.isInteger)&&r.sourcePoints>=70);
    assert.ok(r.t.every(i=>Number.isInteger(i)&&i>=0&&i<count));
    assert.equal(r.edges.length,1+(b.holes?.length||0));
    const counts=new Map(),key=(a,b)=>a<b?a+','+b:b+','+a;
    let area=0;
    for(let i=0;i<r.t.length;i+=3) {
      const ids=r.t.slice(i,i+3);
      const twice=signedArea(...ids.map(j=>point(r,j)));
      assert.ok(twice<0,b.name+' must face upward');area-=twice;
      ids.forEach((j,k)=>{const edge=key(j,ids[(k+1)%3]);counts.set(edge,(counts.get(edge)||0)+1);});
    }
    const loops=r.edges.map(ring=>ring.map(j=>point(r,j)));
    const projected=ringArea(loops[0])-loops.slice(1).reduce((a,loop)=>a+ringArea(loop),0);
    assert.ok(Math.abs(area-projected)<1e-5,b.name+' projected coverage');
    for(const ring of r.edges)for(let i=0;i<ring.length;i++){
      const edge=key(ring[i],ring[(i+1)%ring.length]);
      assert.equal(counts.get(edge),1,'open eave '+b.name);counts.delete(edge);
    }
    for(const n of counts.values())assert.equal(n,2,'internal nonmanifold edge '+b.name);
  }
});

test('landmark roof heights agree with local USGS returns and preserve Tower Court’s open court',()=>{
  const probes=[
    ['Green Hall and Founders Hall',10.6,20.2,62.5],
    ['Tower Court / Claflin Hall / Severance Hall',-231.9,47.2,64.3],
    ['Boat House',-403.2,76.4,37.9],
    ['Clapp Library',-54.5,171.1,50.4],
    ['Science Center',235.5,-105,62.1],
    ['Global Flora Conservatory',308.2,-46.6,47.6]
  ];
  for(const [name,x,z,expected] of probes){
    const mesh=geo.buildings.find(b=>b.name===name).roofSurvey;
    const h=roofAt(mesh,x,z);assert.ok(h!==null&&Math.abs(h-expected)<.55,name+' survey elevation');
  }
  const tower=geo.buildings.find(b=>b.name.startsWith('Tower Court'));
  assert.equal(roofAt(tower.roofSurvey,-226.5,72),null);
});

test('dense eastern fits cover both size classes and match local return elevations',()=>{
  const eastern=geo.buildings.filter(b=>b.roofSurvey?.validationCells&&!b.roofSurvey.fullDensity);
  const small=eastern.filter(b=>ringArea(b.poly.map(([x,z])=>[x,0,z]))/2<70);
  assert.ok(eastern.length-small.length>=16 && small.length>=9);
  for(const {roofSurvey} of eastern) {
    assert.ok(Number.isInteger(roofSurvey.validationCells) && roofSurvey.validationCells>=3);
    assert.ok(roofSurvey.sourcePoints>=100);
  }
  const lodge=eastern.find(b=>b.name==='East Lodge');
  assert.ok(Math.abs(roofAt(lodge.roofSurvey,600.8,237.87)-52.78)<.55);
  const outbuilding=small.find(b=>roofAt(b.roofSurvey,767.83,301.77)!==null);
  assert.ok(Math.abs(roofAt(outbuilding.roofSurvey,767.83,301.77)-46.95)<.55);
});

test('full-density perimeter roofs include observed eastern, southern and western elevations',()=>{
  const roofs=geo.buildings.map(b=>b.roofSurvey).filter(r=>r?.fullDensity);
  assert.ok(roofs.length>=11);
  for(const r of roofs) {
    assert.ok(Number.isInteger(r.validationCells)&&r.validationCells>=3);
    assert.ok(r.sourcePoints>=100);
  }
  for(const [x,z,height] of [[806.4,-352.8,47.6],[754.53,-303.6,50.5],[-37,764,50.56],[-857.6,-507.1,42.14]]) {
    const elevations=roofs.map(r=>roofAt(r,x,z)).filter(y=>y!==null);
    assert.equal(elevations.length,1);
    assert.ok(Math.abs(elevations[0]-height)<.55);
  }
});
