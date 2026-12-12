import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {endJoins,joinFlare,joinPeak,joinTaper,tornJoins} from '../dist/path-joins.js';
import {drawnPathEnds} from '../tools/check-path-joins.mjs';

const way=(kind,width,...points)=>({kind,points,half:[width/2,width/2]});
// A ribbon end as it was drawn before ways were joined: square to its own last segment.
function squareEnd({kind,points,half},end){
  const last=points.length-1,at=points[end*last],inner=points[end?last-1:1];
  const dx=inner[0]-at[0],dz=inner[1]-at[1],len=Math.hypot(dx,dz),nx=dz/len*half[end],nz=-dx/len*half[end];
  return {kind,at,inner,edge:[[at[0]-nx,at[1]-nz],[at[0]+nx,at[1]+nz]]};
}

test('two ways that meet end to end share one mitre and the narrower width',()=>{
  const narrow=way('walk',1.9,[-9,22],[0,0]),wide=way('walk',3.8,[0,0],[6,-8],[19,-21]);
  const [[start,end],[from,to]]=endJoins([narrow,wide]);
  assert.equal(start,null);assert.equal(to,null);
  assert.deepEqual(end,{beyond:[6,-8],half:.95});
  assert.deepEqual(from,{beyond:[-9,22],half:.95});
  // Whichever way round either was mapped.
  const turned=endJoins([narrow,{...wide,points:[...wide.points].reverse()}]);
  assert.deepEqual(turned[1],[null,{beyond:[-9,22],half:.95}]);
  // A way that closes on itself is joined to itself.
  const ring=way('walk',2,[0,0],[10,0],[10,10],[0,0]);
  assert.deepEqual(endJoins([ring]),[[{beyond:[10,10],half:1},{beyond:[10,0],half:1}]]);
});

test('a junction, a fork, a road beside a walk and a deck keep their square ends',()=>{
  const a=way('walk',2,[-10,0],[0,0]),b=way('walk',3,[0,0],[10,0]),open=[[null,null],[null,null]];
  assert.deepEqual(endJoins([a,b,way('walk',2,[0,0],[0,10])]),[...open,[null,null]]);
  assert.deepEqual(endJoins([a,{...b,kind:'road'}]),open);
  assert.deepEqual(endJoins([a,{...b,kind:null}]),open);
  // Two walks leaving one node 20 degrees apart would be pinched to a point by a mitre.
  assert.deepEqual(endJoins([a,way('walk',2,[0,0],[-10,3.6])]),open);
  assert.notDeepEqual(endJoins([a,way('walk',2,[0,0],[-10,10])]),open);
});

test('the wider way tapers to the shared width and is itself again within its own length',()=>{
  const join={beyond:[0,0],half:.95};
  assert.equal(joinTaper(join,1.9,0,50),.95);
  assert.equal(joinTaper(join,1.9,joinFlare*.95,50),1.9);
  assert.ok(Math.abs(joinTaper(join,1.9,joinFlare*.95/2,50)-1.425)<1e-9);
  assert.equal(joinTaper(join,1.9,60,50),1.9);
  // A way shorter than its taper still reaches its own width, so its far end is not narrowed.
  assert.equal(joinTaper(join,1.9,2,2),1.9);
  assert.equal(joinTaper(join,.95,0,50),.95);
  assert.equal(joinTaper(null,1.9,0,50),1.9);
});

test('two short flares share the space without losing the full width of an island',()=>{
  const a={half:1},b={half:1.5};
  assert.equal(joinPeak(a,b,2,9),null,'no overlap');
  assert.equal(joinPeak(a,null,2,3),null,'open end');
  assert.equal(joinPeak(a,b,1.5,3),null,'only one taper');
  const at=joinPeak(a,b,2,3);
  assert.equal(at,2);
  assert.equal(joinPeak(b,a,2,3),3-at);
  assert.equal(joinTaper(a,2,at,at),2);
  assert.equal(joinTaper(b,2,3-at,3-at),2);
});

test('the check finds a bend and a change of width between square ends, and passes one shared edge',()=>{
  const narrow=way('walk',1.9,[-9,22],[0,0]),wide=way('walk',3.8,[0,0],[6,-8]);
  const torn=tornJoins([squareEnd(narrow,1),squareEnd(wide,0)]);
  assert.equal(torn.length,1);
  assert.deepEqual(torn[0].at,[0,0]);
  assert.ok(torn[0].gap>.9&&torn[0].gap<1.3);
  // The same width with a bend, and a straight line with a step in width.
  assert.equal(tornJoins([squareEnd(way('walk',2,[-10,0],[0,0]),1),squareEnd(way('walk',2,[0,0],[8,6]),0)]).length,1);
  assert.equal(tornJoins([squareEnd(way('walk',2,[-10,0],[0,0]),1),squareEnd(way('walk',2.2,[0,0],[10,0]),0)]).length,1);
  const straight=[squareEnd(way('walk',2,[-10,0],[0,0]),1),squareEnd(way('walk',2,[0,0],[10,0]),0)];
  assert.equal(tornJoins(straight).length,0);
  // A dead end, a junction of three and a road ending at a walk are not joins.
  assert.equal(tornJoins([squareEnd(narrow,1)]).length,0);
  assert.equal(tornJoins([squareEnd(narrow,1),squareEnd(wide,0),squareEnd(way('walk',2,[0,0],[10,0]),0)]).length,0);
  assert.equal(tornJoins([squareEnd(narrow,1),squareEnd({...wide,kind:'road'},0)]).length,0);
});

test('no walk or road on the map is torn where it changes way',()=>{
  const ends=drawnPathEnds(),met=new Map();
  for(const end of ends)if(end.kind!=null){
    const key=end.kind+end.at;
    met.set(key,[...(met.get(key)||[]),end]);
  }
  const pairs=[...met.values()].filter(pair=>pair.length===2);
  assert.ok(pairs.length>=140,pairs.length+' joins');
  assert.deepEqual(tornJoins(ends).map(({at,gap})=>at+' '+gap.toFixed(2)),[]);
  // The walk from the Tower crosses the service road as one ribbon: 1.9 m wide from the
  // north, it opens to 3.8 m beyond the node instead of stepping there.
  const crossing=met.get('walk-41.2,37.2');
  assert.equal(crossing.length,2);
  const [north,south]=crossing.map(end=>end.edge);
  assert.ok(Math.abs(Math.hypot(north[0][0]-north[1][0],north[0][1]-north[1][1])-1.9)<1e-6);
  assert.deepEqual([...north].sort(),[...south].sort());
  assert.ok(geo.paths.includes(crossing[0].path)&&geo.paths.includes(crossing[1].path));
});
