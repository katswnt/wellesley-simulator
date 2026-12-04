import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {contains} from '../dist/landscape-kit.js';
import {addCommuterTrain,layLine,place,trainFacts,trainLength,trainRun} from '../dist/commuter-train.js';
import {railStation,railTracks} from '../dist/rail-line.js';
import {trainStation,trainTimes} from '../dist/train-times.js';

// The campus as the game builds it, without a browser: texture paint calls go nowhere.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const terrain=buildTerrain(new T.Scene(),geo);
const {hAt}=campusCollision(terrain.groundHeight);
const [west,north,east,south]=geo.bounds;

// A railway with a clock that can be set. December is on standard time in Wellesley.
function railway(options={}){
  const scene=new T.Scene(),clock={now:0};
  const rail=addCommuterTrain(scene,{ground:hAt,deck:terrain.bridgeHeight,bounds:geo.bounds,clock:()=>clock.now,reducedMotion:false,...options});
  const at=(day,minutes,seconds=0)=>{clock.now=Date.parse(day+'T00:00:00-05:00')+minutes*60000+seconds*1000;rail.update(1/60,0);return rail;};
  return {scene,rail,clock,at};
}
const days={weekday:'2026-12-09',saturday:'2026-12-05',sunday:'2026-12-06'};
const [inboundTrain,outboundTrain]=[0,1];
const triangles=mesh=>mesh.geometry.attributes.position.count/3;
// Metres from a point to the nearest point a line is walked by.
const off=(line,x,z)=>{
  let best=Infinity;
  for(let i=0;i<line.count;i++)best=Math.min(best,Math.hypot(line.x[i]-x,line.z[i]-z));
  return best;
};

test('the line is two OpenStreetMap tracks, west to east, with their way numbers and credit',()=>{
  assert.deepEqual(railTracks.map(track=>track.side),['north','south']);
  for(const track of railTracks){
    assert.ok(track.osmWays.length>=3&&track.osmWays.every(Number.isInteger),'way numbers kept');
    assert.ok(track.points[0][0]<west&&track.points.at(-1)[0]>east,'runs past both edges of the map');
    for(let i=1;i<track.points.length;i++)assert.ok(track.points[i][0]>track.points[i-1][0],'west to east');
    // Nothing is kept far beyond the map.
    for(const [x,z] of track.points)assert.ok(x>=west-251&&x<=east+251&&z>=north-251,'within 250 m of the map');
  }
  const source=readFileSync(new URL('../dist/rail-line.js',import.meta.url),'utf8');
  assert.match(source,/© OpenStreetMap contributors, Open Database\s+\/\/ License 1\.0/);
  assert.match(source,/Overpass extract of \d{4}-\d\d-\d\dT[\d:]+Z/);
});

test('the track passes the recorded station and keeps north of the campus',()=>{
  const {rail}=railway();
  assert.equal(rail.lines.length,2);
  for(const line of rail.lines){
    // The MBTA's point for the station and OpenStreetMap's are both beside the rails.
    assert.ok(off(line,trainStation.x,trainStation.z)<30,'passes the timetable’s station');
    assert.ok(off(line,railStation.x,railStation.z)<30,'passes the mapped station');
    const stand=place(line,line.stand,{});
    assert.ok(Math.hypot(stand.x-trainStation.x,stand.z-trainStation.z)<150,'trains stand at the station');
    let metres=0;
    for(let i=line.first;i<=line.last;i++){
      assert.equal(contains(geo.campus,line.x[i],line.z[i]),false,'outside the campus outline');
      if(i>line.first)metres+=Math.hypot(line.x[i]-line.x[i-1],line.z[i]-line.z[i-1]);
    }
    assert.ok(metres>1900&&metres<2100,`about two kilometres on the map, not ${metres}`);
    // The whole of a standing train is on the map.
    for(const end of [-1,1]){
      const p=place(line,line.stand+end*trainLength/2,{});
      assert.ok(p.x>west&&p.x<east&&p.z>north&&p.z<south);
    }
  }
  const [northLine,southLine]=rail.lines;
  for(let i=southLine.first;i<=southLine.last;i+=10){
    const gap=off(northLine,southLine.x[i],southLine.z[i]);
    assert.ok(gap>3&&gap<8,`tracks ${gap} m apart`);
    assert.ok(southLine.z[i]>place(northLine,i*5,{}).z-1,'the south track is the southern one');
  }
});

test('the rails follow the height they are given, whatever its spacing',()=>{
  const flat=layLine(railTracks[0],geo.bounds,()=>30);
  for(let i=0;i<flat.count;i++)assert.ok(Math.abs(flat.y[i]-30.47)<1e-9);
  // A steady slope comes out as the same slope, at any step of the land.
  const tilted=layLine(railTracks[1],geo.bounds,(x,z)=>40+.004*x-.002*z);
  for(let i=tilted.first+12;i<=tilted.last-12;i++)assert.ok(Math.abs(tilted.y[i]-(40.47+.004*tilted.x[i]-.002*tilted.z[i]))<.05);
  // Fine bumps, as a two-metre survey would have, are smoothed out of the grade.
  const bumpy=layLine(railTracks[1],geo.bounds,(x,z)=>40+.25*Math.sin(x*1.7)*Math.cos(z*2.3));
  for(let i=1;i<bumpy.count;i++)assert.ok(Math.abs(bumpy.y[i]-bumpy.y[i-1])/5<.01,'no step in the rails');
});

test('on the campus the rails lie near the ground, climb gently and pass under the road bridges',()=>{
  const {rail}=railway();
  let bridges=0;
  for(const line of rail.lines)for(let i=line.first;i<=line.last;i++){
    const ground=hAt(line.x[i],line.z[i]),deck=terrain.bridgeHeight(line.x[i],line.z[i]);
    if(deck!=null&&deck>ground+2){
      bridges++;
      assert.ok(line.y[i]+trainFacts.high<deck,`a train clears the bridge at ${line.x[i].toFixed(0)}`);
    }else assert.ok(Math.abs(line.y[i]-ground)<1.5,`rail ${(line.y[i]-ground).toFixed(2)} m from the ground at ${line.x[i].toFixed(0)}`);
    if(i>line.first)assert.ok(Math.abs(line.y[i]-line.y[i-1])/5<.03,'a grade under three in a hundred');
  }
  assert.ok(bridges>=4,'Weston Road and Crest Road both cross the line');
});

test('the track is one mesh, drawn only on the map',()=>{
  const {scene,rail}=railway();
  assert.deepEqual(scene.children,[rail.track]);
  const p=rail.track.geometry.attributes.position.array;
  assert.ok(p.every(Number.isFinite));
  for(let i=0;i<p.length;i+=3){
    assert.ok(p[i]>west-25&&p[i]<east+25&&p[i+2]>north-25,'stops at the edge of the map');
    assert.ok(Math.min(...rail.lines.map(line=>off(line,p[i],p[i+2])))<3.6,'keeps to the line');
  }
  for(const name of ['normal','color','uv'])assert.equal(rail.track.geometry.attributes[name].count,rail.track.geometry.attributes.position.count);
});

test('a train stands at the platform at every timetable minute, on every kind of day',()=>{
  const {rail,at}=railway();
  let trains=0;
  for(const [service,day] of Object.entries(days))for(const way of ['inbound','outbound'])for(const minute of trainTimes[service][way]){
    at(day,minute,-10);
    const train=rail.trains[way==='inbound'?inboundTrain:outboundTrain];
    assert.ok(train.showing,`${service} ${way} train at ${minute}`);
    assert.equal(train.metres,train.run.line.stand);
    assert.equal(train.speed,0);
    assert.ok(rail.train.visible);
    trains++;
  }
  assert.equal(trains,83);
});

test('twenty minutes from any train there is no train, and none has been built',()=>{
  const {scene,rail,at}=railway();
  let quiet=0;
  for(const [service,day] of Object.entries(days)){
    const all=[...trainTimes[service].inbound,...trainTimes[service].outbound];
    for(let minute=150;minute<1440;minute+=7){
      if(all.some(train=>Math.abs(train-minute)<20))continue;
      at(day,minute);quiet++;
      assert.ok(rail.trains.every(train=>!train.showing),`${service} at ${minute}`);
      assert.equal(rail.train,null);
    }
  }
  assert.ok(quiet>100,`${quiet} quiet moments tried`);
  assert.deepEqual(scene.children,[rail.track]);
});

test('between trains a frame reads the clock and nothing else',()=>{
  let reads=0;
  const counted=new Proxy(trainTimes,{get:(target,key)=>{reads++;return target[key];}});
  const {rail,clock}=railway({times:counted});
  clock.now=Date.parse('2026-12-09T02:00:00-05:00');
  for(let frame=0;frame<600;frame++){clock.now+=1000/60;rail.update(1/60,frame/60);}
  // Ten seconds of frames: the timetable was read once, for today and for yesterday's late trains.
  assert.equal(reads,2);
  assert.equal(rail.train,null);
});

test('an inbound train runs east on the south track and an outbound one west on the north',()=>{
  const {rail,at}=railway();
  const minute={inbound:trainTimes.weekday.inbound[9],outbound:trainTimes.weekday.outbound[9]};
  for(const [way,slot,line,heading] of [['inbound',inboundTrain,'south',1],['outbound',outboundTrain,'north',-1]]){
    const train=rail.trains[slot],{lead,tail}=train.run;
    assert.equal(train.run.line.side,line);
    assert.equal(train.inbound,way==='inbound');
    let last=null,moved=0;
    for(let seconds=-lead+.5;seconds<tail;seconds+=1){
      at(days.weekday,minute[way],seconds);
      assert.ok(train.showing,`${way} train ${seconds} s from its minute`);
      if(last!==null){
        const step=(train.metres-last)*heading;
        assert.ok(step>=0&&step<=trainFacts.cruise+1e-6,`${way} train moved ${step} m in a second`);
        moved+=step;
      }
      last=train.metres;
      assert.ok(off(train.run.line,train.x,train.z)<3,'on its track');
    }
    assert.ok(moved>1900,'runs the length of the map');
    // It comes onto the map nose first and is gone once its tail has left.
    at(days.weekday,minute[way],-lead-1);assert.equal(train.showing,false);
    at(days.weekday,minute[way],-lead+.1);
    const edge=heading>0?train.run.line.enter:train.run.line.leave;
    assert.ok(Math.abs(train.metres+heading*trainLength/2-edge)<3,'its nose is at the edge of the map');
    at(days.weekday,minute[way],tail+1);assert.equal(train.showing,false);
  }
});

test('a train slows to the platform, stands forty seconds and leaves on the minute',()=>{
  const {rail,at}=railway();
  const minute=trainTimes.weekday.inbound[9],train=rail.trains[inboundTrain],stand=train.run.line.stand;
  at(days.weekday,minute,-trainFacts.dwell-30);
  assert.ok(train.speed>0&&train.speed<trainFacts.cruise&&train.metres<stand,'braking, short of the platform');
  at(days.weekday,minute,-trainFacts.dwell-.5);
  assert.ok(stand-train.metres<.1&&train.speed<.3,'it stops without a jolt');
  for(const seconds of [-trainFacts.dwell,-30,-15,0]){
    at(days.weekday,minute,seconds);
    assert.equal(train.metres,stand);assert.equal(train.speed,0);
  }
  at(days.weekday,minute,6);
  assert.ok(train.metres>stand&&train.speed>0&&train.speed<4,'pulling away');
  // The run is the same every time it is asked for.
  const again=trainRun(train.run.line,true);
  assert.equal(again.at(-90),train.run.at(-90));
  assert.ok(train.run.lead<240&&train.run.tail<240,'on the map a few minutes at most');
});

test('the train is drawn on the rails: locomotive to the west, lit lamps at the end that leads',()=>{
  const {rail,at}=railway();
  at(days.weekday,trainTimes.weekday.outbound[9],30);
  const train=rail.trains[outboundTrain],line=train.run.line,mesh=rail.train;
  const p=mesh.geometry.attributes.position.array,n=mesh.geometry.attributes.normal.array,glow=mesh.geometry.attributes.glow.array;
  assert.equal(train.cars.length,1+trainFacts.coaches);
  assert.equal(train.cars[0].kind,'locomotive');
  const {start,count}=mesh.geometry.drawRange;
  assert.equal(start,train.cars[0].start);assert.equal(start+count,train.cars.at(-1).end);
  const middle=car=>{
    let x=0,total=0;
    for(let i=car.start;i<car.end;i++){x+=p[i*3];total++;}
    return x/total;
  };
  for(let c=1;c<train.cars.length;c++)assert.ok(middle(train.cars[c])>middle(train.cars[c-1])+20,'each vehicle east of the one before');
  const around=mesh.geometry.boundingSphere;
  for(let i=start;i<start+count;i++){
    const x=p[i*3],y=p[i*3+1],z=p[i*3+2];
    assert.ok(Number.isFinite(x+y+z));
    assert.ok(Math.hypot(x-around.center.x,y-around.center.y,z-around.center.z)<around.radius,'inside the sphere it is culled by');
    assert.ok(off(line,x,z)<3.4,'within the loading gauge');
    assert.ok(Math.abs(Math.hypot(n[i*3],n[i*3+1],n[i*3+2])-1)<1e-3);
  }
  // Heights over the rail head, vehicle by vehicle.
  for(const car of train.cars){
    const rail0=place(line,train.metres+car.offset,{}).y;
    let low=Infinity,high=-Infinity;
    for(let i=car.start;i<car.end;i++){low=Math.min(low,p[i*3+1]);high=Math.max(high,p[i*3+1]);}
    assert.ok(low>rail0-.2&&low<rail0+.3,'wheels on the rails');
    assert.ok(high<rail0+trainFacts.high+.35&&high>rail0+4,'as tall as a bi-level coach');
  }
  // Leading west: white lamps on the locomotive, red on the last coach, and the reverse inbound.
  const lamps=(car,slot)=>{
    let whites=0,reds=0;
    for(let i=slot.cars[car].start;i<slot.cars[car].end;i++){
      const [r,g]=[glow[i*4],glow[i*4+1]];
      if(r>1&&g>1)whites++;else if(r>1)reds++;
    }
    return {whites,reds};
  };
  assert.ok(lamps(0,train).whites>0&&lamps(0,train).reds===0);
  assert.ok(lamps(5,train).reds>0&&lamps(5,train).whites===0);
  const other=rail.trains[inboundTrain];
  assert.ok(lamps(5,other).whites>0&&lamps(0,other).reds>0&&lamps(0,other).whites===0);
  for(let c=1;c<5;c++)assert.deepEqual(lamps(c,train),{whites:0,reds:0});
});

test('two trains can meet at the station and still fit the budget',()=>{
  const {scene,rail,at}=railway();
  // Weekdays: an outbound train at 6:50 and an inbound one at 6:51.
  assert.ok(trainTimes.weekday.outbound.includes(410)&&trainTimes.weekday.inbound.includes(411));
  at(days.weekday,410,40);
  assert.ok(rail.trains.every(train=>train.showing));
  assert.equal(rail.trains[inboundTrain].speed,0);
  assert.ok(rail.trains[outboundTrain].speed>0);
  const meshes=scene.children.filter(child=>child.isMesh);
  assert.equal(scene.children.length,2);assert.equal(meshes.length,2);
  assert.deepEqual(rail.train.geometry.drawRange,{start:0,count:rail.train.geometry.attributes.position.count});
  const reach=rail.train.geometry.boundingSphere,drawnAt=rail.train.geometry.attributes.position.array;
  for(let i=0;i<drawnAt.length;i+=3)assert.ok(Math.hypot(drawnAt[i]-reach.center.x,drawnAt[i+1]-reach.center.y,drawnAt[i+2]-reach.center.z)<reach.radius,'both trains inside the sphere they are culled by');
  const drawn=triangles(rail.track)+triangles(rail.train);
  assert.ok(drawn<=15000,`${drawn} triangles`);
  // One train alone draws only its own half of the mesh.
  at(days.weekday,trainTimes.weekday.inbound[9],-10);
  assert.equal(rail.train.geometry.drawRange.count,rail.train.geometry.attributes.position.count/2);
  // Afterwards the trains are hidden, not removed.
  at(days.weekday,180);
  assert.equal(rail.train.visible,false);
  assert.equal(scene.children.length,2);
});

test('the same train is shown whenever the clock is looked at, forwards or back',()=>{
  const {rail,at}=railway();
  const minute=trainTimes.saturday.inbound[4],train=rail.trains[inboundTrain];
  const seen=seconds=>{at(days.saturday,minute,seconds);return train.showing?train.metres:null;};
  const first=[-100,-50,-10,5].map(seen);
  at(days.saturday,minute+300);at(days.saturday,minute-300);
  assert.deepEqual([5,-10,-50,-100].map(seen).reverse(),first);
  assert.ok(first.every(metres=>metres!==null));
});

test('trains after midnight belong to the evening before',()=>{
  const {rail,at}=railway();
  // The last weekday outbound train calls at 24:22, which is 0:22 on Thursday morning.
  assert.equal(trainTimes.weekday.outbound.at(-1),1462);
  at('2026-12-10',22,-10);
  assert.ok(rail.trains[outboundTrain].showing);
  // The Saturday timetable has no train then, so Sunday at 0:22 is quiet.
  at('2026-12-06',22,-10);
  assert.ok(rail.trains.every(train=>!train.showing));
});

test('with less motion asked for, a train only ever stands at the platform',()=>{
  let still=true;
  const {rail,at}=railway({reducedMotion:()=>still});
  const minute=trainTimes.weekday.inbound[9],train=rail.trains[inboundTrain];
  for(const seconds of [-120,-60,-trainFacts.dwell-1,1,10,25]){
    at(days.weekday,minute,seconds);
    assert.equal(train.showing,false,`nothing moving ${seconds} s from the minute`);
    assert.ok(!rail.train?.visible);
  }
  for(const seconds of [-trainFacts.dwell,-20,0]){
    at(days.weekday,minute,seconds);
    assert.ok(train.showing&&rail.train.visible);
    assert.equal(train.metres,train.run.line.stand);assert.equal(train.speed,0);
  }
  // The setting is read as it stands, so it can change during a visit.
  still=false;at(days.weekday,minute,10);
  assert.ok(train.showing&&train.speed>0);
});

test('windows and lamps come up at dusk and stay up at night',()=>{
  const {rail}=railway();
  const lit=()=>rail.paneLight.r+rail.paneLight.g+rail.paneLight.b;
  assert.equal(lit(),0);
  rail.setTime('dusk',{hour:18});const dusk=lit(),lamp=rail.lampLevel;
  rail.setTime('night',{hour:22});
  assert.ok(dusk>0&&lit()>dusk);
  assert.equal(rail.lampLevel,lamp);
  rail.setTime('day');
  assert.equal(lit(),0);assert.ok(rail.lampLevel<lamp&&rail.lampLevel>0);
});

test('taking the railway away leaves nothing behind',()=>{
  const {scene,rail,at}=railway();
  at(days.weekday,trainTimes.weekday.inbound[9],-10);
  rail.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(rail.train,null);
});
