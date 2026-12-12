import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix3,Vector2} from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {atlasMarkers} from '../dist/atlas-markers.js';
import {lanternSites} from '../dist/lantern-sites.js';
import {campusSculptures} from '../dist/sculpture-sites.js';
import {diningRotundas,stoneDavisDiningBlocks,stoneDavisEntryPoint} from '../dist/stone-davis-site.js';
import {shepardHedge} from '../dist/shepard-house-site.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {keohanePoint,keohaneStair,keohaneStairSections} from '../dist/keohane-walk.js';
import {keohaneDoor2} from '../dist/keohane-door-site.js';
import {createMapGame} from '../dist/walk-map.js';
import {longfellowBasinContains,longfellowBasinOutline,longfellowFountainCenter} from '../dist/longfellow-basin.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {edgeDistance} from '../dist/landscape-kit.js';
import {beebeRoadPathPlans,beebeRoadPathRail,beebeRoadPoint} from '../dist/beebe-road-site.js';
import {dowerPorch,dowerPorchPoint} from '../dist/dower-porch-site.js';
import {shakespearePoint,shakespeareWalkPlan} from '../dist/shakespeare-porch-site.js';
import {foundersTerraceStair} from '../dist/campus-stairs.js';
import {wangNorthEntry,wangNorthDoorDistance} from '../dist/wang-north-entry.js';
import {wangEdge,wangPiers,wangRamp} from '../dist/campus-passages.js';
import {garageEntryPoint} from '../dist/davis-garage-entry.js';
import {arcade,arcadeGate,arcadePoint,pavilions} from '../dist/quad-plan.js';
import {campusCollision} from '../dist/world.js';
import {sampleGrid} from '../dist/swimming.js';
import {openings} from './support/campus-openings.mjs';
import {stoneDavisOriel,stoneDavisOrielPoint,stoneDavisOrielBlock} from '../dist/stone-davis-oriel-site.js';
import {greenOriel,greenOrielPoint,greenOrielBlock} from '../dist/green-oriel-site.js';
import {cheeverPorch,cheeverPorchPoint,cheeverPorchColumns} from '../dist/cheever-porch-site.js';
import {presidentPortico,presidentPorticoPoint,presidentPorticoColumns} from '../dist/presidents-portico-site.js';
import {wabanPorchBlocks,wabanColumns} from '../dist/waban-site.js';
import {tzePoint,tzeShed,tzeShedBlock} from '../dist/tze-shed-site.js';
import {westLodgeBay,westLodgePoint,westLodgeBayBlock} from '../dist/west-lodge-site.js';
import {davisServiceLanding,davisServicePoint,davisServiceMap} from '../dist/davis-service-landing-site.js';

// Record canvas operations in screen coordinates, including the canvas transform
// stack. The first mapped polygon of a frame is filled in map metres, so its
// transform is the frame's map-to-screen matrix.
function mapBrowser(t) {
  const images=[],draws=[],labels=[],fills=[],marks=[],sculptures=[],basin=[],frame={map:null};
  const matrix=new Matrix3(),stack=[];
  const point=(x,y)=>new Vector2(x,y).applyMatrix3(matrix);
  const ctx=new Proxy({
    globalAlpha:1,
    setTransform(a,b,c,d,e,f){matrix.set(a,c,e,b,d,f,0,0,1);},
    translate(x,y){matrix.multiply(new Matrix3().makeTranslation(x,y));},
    rotate(a){matrix.multiply(new Matrix3().makeRotation(a));},
    scale(x,y){matrix.multiply(new Matrix3().makeScale(x,y));},
    save(){stack.push([matrix.clone(),this.globalAlpha,this.fillStyle]);},
    restore(){const [m,a,c]=stack.pop();matrix.copy(m);this.globalAlpha=a;this.fillStyle=c;},
    drawImage(image){if(image instanceof ImageStub)draws.push(image);},
    arc(x,y){marks.push(point(x,y));},
    moveTo(x,y){if(this.fillStyle==='#284a49'&&x===0&&y===-5.4)sculptures.push(point(0,0));},
    fillText(label,x,y){labels.push({label,point:point(x,y)});},
    fill(path){
      if(path instanceof Path2D){frame.map??=matrix.clone();fills.push({shape:true,color:this.fillStyle,start:path.start});}
      if(path?.fountain)basin.push('fill');
    },
    stroke(path){if(path?.fountain)basin.push('outline');},
    fillRect(x,y,w,h){fills.push({color:this.fillStyle,alpha:this.globalAlpha,x,y,w,h});},
    measureText(label){return {width:label.length*7};}
  },{get:(target,key)=>key in target?target[key]:(()=>{})});
  class Element extends EventTarget {
    style={};dataset={};clientWidth=1000;clientHeight=660;
    append(){} replaceChildren(){} remove(){} setAttribute(){} getContext(){return ctx;}
  }
  // Any image the walking map asked for would be recorded here.
  class ImageStub extends EventTarget {
    set src(url){this.url=url;images.push(this);}
    get src(){return this.url;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  doc.getElementById=()=>null;
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  class RecordedPath{
    moveTo(x,z){this.start??=[x,z];this.fountain??=x===longfellowBasinOutline[0][0]&&z===longfellowBasinOutline[0][1];}
    lineTo(){}
    closePath(){}
  }
  const globals={document:doc,window:win,Path2D:RecordedPath,Image:ImageStub};
  const originals=Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis,globals);
  t.after(()=>{for(const key of Object.keys(globals)){
    if(originals[key])Object.defineProperty(globalThis,key,originals[key]);else delete globalThis[key];
  }});
  const {world,game}=createMapGame(new Element(),geo);
  t.after(()=>game.dispose());
  const render=()=>{draws.length=labels.length=fills.length=marks.length=sculptures.length=basin.length=0;frame.map=null;world.render();};
  return {game,world,images,draws,labels,fills,marks,sculptures,basin,frame,render};
}

const tower=geo.landmarks.find(p=>p.id==='galen-stone-tower');

test('both walkers stop at Shepard’s clipped hedge and can enter its two-metre clear aisle',t=>{
  const {world,game,fills,render}=mapBrowser(t);
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),rules=campusCollision(ground);
  const {door,arrival,yaw}=roomBuildingById.get('shepard-house');
  game.start({x:arrival[0],z:arrival[1],yaw});render();
  for(const {x,z,height,poly} of shepardHedge){
    assert.ok(fills.some(f=>f.start?.every((v,i)=>v===poly[0][i])),'the blocked shrub is drawn');
    assert.equal(world.canWalk(x,z),false);
    assert.equal(rules.canTraverse(x,z,rules.hAt(x,z)),false);
    const top=rules.guardTop(x,z);
    assert.ok(top>=ground(x,z)+height&&rules.canTraverse(x,z,top),'land on the hedge without getting trapped');
  }
  const a=arrival[0]-door[0],b=arrival[1]-door[1],length=Math.hypot(a,b);
  for(const offset of [-1,0,1])for(let d=.5;d<=5.4;d+=.1){
    const x=door[0]+(a*d-b*offset)/length,z=door[1]+(b*d+a*offset)/length;
    assert.ok(world.canWalk(x,z)&&rules.canTraverse(x,z,rules.hAt(x,z)),`door approach at ${d}, ${offset}`);
  }
});

test('Keohane’s rail blocks both walkers across the flight while leaving each landing and door 2 open',t=>{
  const {world,game,fills,render}=mapBrowser(t);
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),rules=campusCollision(ground);
  const at=(s,v)=>{const [x,,z]=keohanePoint(s,0,v);return [x,z];};
  const check=([x,z],open)=>{
    assert.equal(world.canWalk(x,z),open,`map at ${x}, ${z}`);
    assert.equal(rules.canTraverse(x,z,rules.hAt(x,z)),open,`3D at ${x}, ${z}`);
  };
  const [x,z]=keohaneDoor2.arrival;
  game.start({x,z,yaw:0});render();
  for(const [[x,,z]] of keohaneStairSections(ground))assert.ok(fills.some(f=>f.start?.[0]===x&&f.start[1]===z),'each tread is visible');
  const v=keohaneStair.left+.11;
  for(let s=23.6;s<=30.5;s+=.10){
    const [x,z]=at(s,v);
    check([x,z],false);
    const top=rules.guardTop(x,z);
    assert.ok(top>rules.hAt(x,z)+.7&&rules.canTraverse(x,z,top),'a jump can land on the sloping rail');
  }
  for(const v of [-1.5,-.6,0])for(let s=22.8;s<30.8;s+=.1)check(at(s,v),true);
  for(const s of [23.1,30.85])check(at(s,v),true);
  check(keohaneDoor2.arrival,true);
  check(keohaneDoor2.door,false);
  // Grazing rays on the window at the exterior corner and the door return.
  check([-440.746,-230.511],false);
  check([-461.30,-245],false);
});

test('the drawn Beebe road path reaches the quad and the wood landing without crossing a rail',t=>{
  const {game,world,fills,render}=mapBrowser(t);
  const [x,z]=[-219.62,-180.24];
  for(const p of [[x,z],[-213.0,-176.98],[-199.6,-192.9],[-193.28,-211.05],beebeRoadPoint(0,.56)])assert.ok(world.canWalk(...p));
  for(const p of [beebeRoadPathRail[3],beebeRoadPoint(-.2,2),beebeRoadPoint(0,.13)])assert.equal(world.canWalk(...p),false);
  game.start({x,z,yaw:0});render();
  for(const ring of beebeRoadPathPlans)assert.ok(fills.some(f=>f.start?.every((value,i)=>value===ring[0][i])));
});

test('the drawn Shakespeare walk reaches the secondary porch without entering the house',t=>{
  const {world,game,fills,render}=mapBrowser(t),at=d=>shakespearePoint(17.3,d);
  for(const d of [13.2,12.23,12.05,11.7,11,10.27])assert.ok(world.canWalk(...at(d)));
  assert.ok(!world.canWalk(...at(9.8)));
  assert.ok(!world.canWalk(...shakespearePoint(18.86,10.4)),'corner post remains solid');
  const [x,z]=at(13.2);
  game.start({x,z,yaw:0});render();
  assert.ok(fills.some(f=>f.start?.every((v,i)=>v===shakespeareWalkPlan[0][i])));
});

test('the drawn Dower porch leaves the center steps open and blocks its side guard',t=>{
  const {world}=mapBrowser(t),center=dowerPorch.center;
  assert.ok(world.canWalk(...dowerPorchPoint(center,2.75)));
  assert.ok(world.canWalk(...dowerPorchPoint(center,1.1)));
  assert.ok(!world.canWalk(...dowerPorchPoint(dowerPorch.to,1.1)));
});

test('the drawn Founders Terrace stair connects the south path and blocks its rails',t=>{
  const {world}=mapBrowser(t),p=foundersTerraceStair;
  const at=(s,v=0)=>[p.x+s*p.dx-v*p.dz,p.z+s*p.dz+v*p.dx];
  for(const s of [-4.5,0,6,12,16.5])assert.ok(world.canWalk(...at(s)),'center flight stays open');
  assert.ok(world.canWalk(...at(-4.5)),'south path end remains open');
  for(const q of [[0,84],[2.2,80],[3.5,75.55],[-4,86],[-15,80]])
    assert.ok(world.canWalk(...q),'upper approach and terrace stay open at '+q);
  assert.ok(!world.canWalk(...at(9,p.width/2)),'side handrail stops crossing');
});

test('Tower Court drawn stairs turn across the landing and continue below it',t=>{
  const {world,game}=mapBrowser(t);
  const routes=[
    [[-265.7,120],[-265.7,139],[-265.7,140.8],[-252,140.8]],
    [[-265.7,120],[-265.7,139],[-269,140.8],[-269,149]]
  ];
  for(const route of routes)for(const points of [route,route.slice().reverse()]){
    game.start({x:points[0][0],z:points[0][1],yaw:0});
    for(const [tx,tz] of points.slice(1)){
      let frames=0;
      for(;frames<400;frames++){
        const {x,z}=game.state,dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
        if(d<.24)break;
        game.setTouchMove(-dx/d,dz/d);game.update(1/30);
        assert.ok(world.canWalk(game.state.x,game.state.z));
      }
      assert.ok(frames<400,'drawn route blocked before '+tx+','+tz);
    }
  }
  assert.equal(world.canWalk(-264,132),false,'center handrail');
  assert.equal(world.canWalk(-260,143),true,'open between columns');
  assert.equal(world.canWalk(-269,143),true,'lower opening');
});

test('the 2D walker reaches the second-floor door and west terrace from the lower path, then returns',t=>{
  const {game,world}=mapBrowser(t);
  const lower=[[-1.55,105.5],[-1.55,101],[-1.55,94],[-1.55,87],[-1.55,84]];
  const door=[[0,84],[2.2,80],[3.2,77.5],[3.5,75.55]];
  const west=[[-4,86],[-8,83.8],[-15,80],[-23,77]];
  function follow(points){
    game.start({x:points[0][0],z:points[0][1],yaw:0});
    for(const [tx,tz] of points.slice(1)){
      let i=0;
      for(;i<300;i++){
        const {x,z}=game.state,dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
        if(d<.23)break;
        game.setTouchMove(-dx/d,dz/d);game.update(1/30);
        assert.ok(world.canWalk(game.state.x,game.state.z));
      }
      assert.ok(i<300,'blocked on the way to '+tx+','+tz);
    }
  }
  for(const branch of [door,west]){
    const path=[...lower,...branch];follow(path);follow(path.reverse());
  }
});

test('the drawn Davis garage permits entry and retreat but keeps the rear and flanks closed',t=>{
  const {world}=mapBrowser(t),at=(u,d)=>garageEntryPoint(u,d);
  for(const d of [.3,-1,-4,-7.6])assert.ok(world.canWalk(...at(16,d)));
  for(const direction of [1,-1])for(let i=0;i<=65;i++){
    const d=direction===1?2-i*.15:-7.75+i*.15;
    assert.ok(world.canWalk(...at(16,d)));
  }
  for(const p of [at(16,-8.7),at(35,-4),at(16,-25),at(25,.54)])
    assert.ok(!world.canWalk(...p));
});

test('Longfellow’s pool stops the walker at the coping and is drawn with its rim',t=>{
  const {game,world,basin,labels,render}=mapBrowser(t);
  const {arrival:[x,z],target:[tx,tz]}=exteriorViews['longfellow-fountain'];
  const [cx,cz]=longfellowFountainCenter;
  const startToRim=edgeDistance(longfellowBasinOutline,x,z);
  assert.ok(world.canWalk(x,z));assert.ok(!world.canWalk(cx,cz));
  game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
  render();assert.deepEqual(basin,['fill','outline']);
  assert.ok(labels.some(item=>item.label==='Longfellow Fountain'));
  game.setTouchMove(0,1);
  for(let i=0;i<300;i++){game.update(1/60);assert.ok(!longfellowBasinContains(game.state.x,game.state.z));}
  const stopToRim=edgeDistance(longfellowBasinOutline,game.state.x,game.state.z);
  assert.ok(startToRim>.25&&stopToRim<.15,'walker reaches the visible rim from the mapped approach');
  assert.ok(Math.hypot(game.state.x-x,game.state.z-z)>=startToRim-.15);
  for(const [rx,rz] of longfellowBasinOutline.slice(3,-3)){
    const length=Math.hypot(rx-cx,rz-cz),dx=(rx-cx)/length,dz=(rz-cz)/length;
    assert.ok(!world.canWalk(rx-dx,rz-dz),'water side of the freestanding rim');
    assert.ok(world.canWalk(rx+dx,rz+dz),'lawn side of the freestanding rim');
  }
  game.teleport(-127.125,143.875,0);render();
  assert.ok(!labels.some(item=>item.label==='Longfellow Fountain'),'the public through-route has left the bank');
});

test('the drawn walk registers its tower pin with the atlas after turning',t=>{
  const {game,images,draws,labels,marks,frame,render}=mapBrowser(t);
  game.start(tower);
  const [left,top,right,bottom]=geo.atlasBounds;
  const [u,v]=atlasMarkers[tower.id];
  for(const yaw of [Math.PI,Math.PI+.64]){
    game.teleport(tower.x,tower.z,yaw);render();
    const pin=new Vector2(left+u*(right-left),top+v*(bottom-top)).applyMatrix3(frame.map);
    const label=labels.find(l=>l.label===tower.name);
    assert.ok(label,'Galen Stone Tower appears by its mapped roof');
    assert.ok(Math.abs(pin.x-label.point.x)<.25 && Math.abs(pin.y-label.point.y)<25);
    assert.ok(marks.some(mark=>mark.distanceTo(pin)<.25),'Tower pin matches the atlas and surveyed position');
    const eastward=new Vector2(1,0).applyMatrix3(frame.map).sub(new Vector2(0,0).applyMatrix3(frame.map));
    assert.ok(Math.abs(Math.atan2(eastward.y,eastward.x)-(yaw-Math.PI))<.0001);
  }
  game.pause();game.resume();render();
  assert.equal(images.length,0,'the walking map requests no image');
  assert.equal(draws.length,0,'the walking map draws no image');
});

test('day, dusk and night redraw the same mapped polygons in their own inks',t=>{
  const {game,world,fills,labels,render}=mapBrowser(t);
  game.start(tower);
  const grounds=[],shapes=[];
  for(const light of ['day','dusk','night']){
    world.setTime(light);render();
    const land=fills.find(f=>f.w>=900&&f.h>=600);
    assert.ok(land,'the sheet is filled before the map');grounds.push(land.color);
    shapes.push(fills.filter(f=>f.shape).length);
    assert.ok(fills.some(f=>f.shape),'mapped polygons are filled');
    assert.ok(labels.some(l=>l.label===tower.name));
  }
  assert.equal(new Set(grounds).size,3);
  assert.equal(new Set(shapes).size,1);
  const before=game.state;game.setTouchMove(1,0);game.update(.03);
  assert.ok(Math.hypot(game.state.x-before.x,game.state.z-before.z)>0);
});

test('the drawn map continues to the northern edge of the survey',t=>{
  const {game,fills,render}=mapBrowser(t);
  game.start(tower);render();
  assert.ok(fills.some(f=>f.shape));
  const [west,north,east]=geo.bounds;
  assert.ok(game.teleport((west+east)/2,north+1));render();
  assert.ok(fills.some(f=>f.shape));
});

test('dusk and night place their lamp marks at the shared mapped verges',t=>{
  const {game,world,marks,frame,render}=mapBrowser(t);
  const sites=lanternSites.filter(s=>s[3]===-2||s[4]?.position==='surveyed');
  assert.equal(sites.length,6);
  game.start(tower);
  for(const [wx,wz] of sites){
    game.teleport(wx-5,wz,Math.PI+.41);
    for(const time of ['night','dusk','day']){
      world.setTime(time);render();
      const point=new Vector2(wx,wz).applyMatrix3(frame.map);
      const lamps=marks.filter(m=>m.distanceTo(point)<.01);
      assert.equal(lamps.length,time==='day'?0:3);
    }
  }
});

test('the outdoor gallery marks every published sculpture with its mapped coordinate after a turn',t=>{
  const {game,sculptures,frame,render}=mapBrowser(t);
  game.start(tower);
  for(const work of campusSculptures){
    game.teleport(...work.arrival,Math.PI-.67);render();
    const point=new Vector2(work.x,work.z).applyMatrix3(frame.map);
    assert.ok(sculptures.some(p=>p.distanceTo(point)<.01),work.name);
  }
});



test('Stone–Davis’s drawn dining walls stop the map walker and leave both outer paths open',t=>{
  const {game,world,fills,render}=mapBrowser(t);
  const advance=(x,z,yaw,frames)=>{
    game.start({x,z,yaw});game.setTouchMove(0,1);
    for(let i=0;i<frames;i++)game.update(1/60);
    return game.state;
  };
  game.start({x:224,z:201,yaw:Math.PI});render();
  for(const {poly} of stoneDavisDiningBlocks)assert.ok(fills.some(f=>f.color==='#b18068'&&f.start?.every((v,i)=>v===poly[0][i])));
  assert.equal(world.canWalk(234.5,222.2),false,'the dining link closes its footprint');

  for(const [i,{x,z,radius}] of diningRotundas.entries()){
    assert.ok(world.canWalk(x,z-radius-2));assert.equal(world.canWalk(x,z),false);
    const stopped=advance(x,z-radius-2,0,150);
    assert.ok(edgeDistance(stoneDavisDiningBlocks[i].poly,stopped.x,stopped.z)<.08);
    // The west pavilion's outer path starts on the terrace's lawn, inside the fieldstone wall that
    // now holds the terrace along the drive (dist/yard-walls.js).
    const side=x+(i?1:-1)*(radius+.85);
    const passed=advance(side,z-radius-1,0,180);
    assert.ok(passed.z>z+1);
  }

  const [ax,az]=stoneDavisEntryPoint(0,6),[tx,tz]=stoneDavisEntryPoint(0,.45);
  const landing=advance(ax,az,Math.atan2(tx-ax,tz-az),90);
  assert.ok(Math.hypot(landing.x-tx,landing.z-tz)<.45);
  assert.equal(world.canWalk(...stoneDavisEntryPoint(3.46,2)),false);
});

test('Wang’s Canvas walker climbs and leaves the ramp and walks beneath the south prow',t=>{
  const {world,game}=mapBrowser(t),edge=wangEdge(16);
  const north=[-3.5,.3,6,10,wangNorthDoorDistance-.40].map(d=>wangNorthEntry.at(0,d));
  const routes=[wangRamp.map(([x,,z])=>[x,z]),north,[edge.at(12,2),edge.at(12,-4.3),edge.at(16,-4.3)]];
  for(const route of routes)for(const points of [route,route.slice().reverse()]){
    game.start({x:points[0][0],z:points[0][1],yaw:0});
    for(const [tx,tz] of points.slice(1)){
      let frames=0;
      for(;frames<400;frames++){
        const {x,z}=game.state,dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
        if(d<.23)break;
        game.setTouchMove(-dx/d,dz/d);game.update(1/30);
      }
      assert.ok(frames<400,'blocked before '+[tx,tz]);
    }
  }
  assert.equal(world.canWalk(...edge.at(12,-5.4)),false);
  assert.equal(world.canWalk(...wangNorthEntry.at(-1.22,6)),false);
  assert.equal(world.canWalk(...wangNorthEntry.at(1.22,6)),false);
  assert.equal(world.canWalk(...wangNorthEntry.at(0,wangNorthDoorDistance+.25)),false);
  for(const [x,z] of wangPiers)assert.equal(world.canWalk(x,z),false);
});

test('the Canvas Quad and Green passages match the 3D ground routes and solid walls',t=>{
  const {world,game}=mapBrowser(t);
  const rules=campusCollision((x,z)=>sampleGrid(geo.dem,x,z));
  const routes=[
    ...openings.filter(p=>p.building==='Green Hall and Founders Hall'),
    {name:'Hazard Quad covered gallery',line:[arcadePoint(-209,-2.4),arcadePoint(-161,-2.4)]},
  ];
  for(const front of [1,-1]){
    const {first:start,span,n}=arcade(front);
    for(let i=0;i<n;i++){
      const center=start+(i+.5)*span;
      routes.push({name:'Hazard Quad lawn arch '+center,line:[arcadePoint(center,2),arcadePoint(center,-2.4)]});
      const pier=arcadePoint(start+(i+.105)*span+.16,-.25);
      assert.equal(rules.canTraverse(...pier,rules.hAt(...pier)),false);
      assert.equal(world.canWalk(...pier),false,'the walker keeps its clearance beside a stone pier');
    }
  }
  for(const point of [[42.39,40.94],[40.44,51.78]]){
    assert.equal(rules.canTraverse(...point,rules.hAt(...point)),false);
    assert.equal(world.canWalk(...point),false,'the pointed passage keeps its masonry jambs solid');
  }
  for(const {centers} of Object.values(pavilions))for(const [x,z] of centers){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      for(const r of [1.8,2.15,3]){
        const point=[x+r*Math.cos(a),z+r*Math.sin(a)];
        assert.equal(world.canWalk(...point),rules.canTraverse(...point,rules.hAt(...point)),'turret side at '+point);
      }
    }
  }
  for(const {name,line} of routes)for(const points of [line,[...line].reverse()]){
    game.start({x:points[0][0],z:points[0][1],yaw:0});
    for(const [tx,tz] of points.slice(1)){
      let frames=0;
      for(;frames<1800;frames++){
        const {x,z}=game.state,dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
        assert.ok(rules.canTraverse(x,z,rules.hAt(x,z)),name+' stays open in 3D at '+[x,z]);
        if(d<.17)break;
        game.setTouchMove(-dx/d,dz/d);game.update(1/60);
      }
      assert.ok(frames<1800,name+' blocked before '+[tx,tz]);
    }
  }
});

test('the walking map separates seasonal ice, winter canopy and the current ground cover',t=>{
  const {game,world,fills,render}=mapBrowser(t);
  game.start({x:-264,z:148,yaw:0});
  const frame=(season,weather)=>{
    world.setTime('day',{season,weather});render();
    return new Set(fills.filter(f=>f.shape).map(f=>f.color));
  };
  const winter=frame('winter',null);
  assert.equal(world.lakeIced,true);
  const snow=frame('winter',{kind:null,ground:'after-snow'});
  assert.equal(world.lakeIced,true);
  const summer=frame('summer',null);
  assert.equal(world.lakeIced,false);
  assert.notDeepEqual(winter,snow);assert.notDeepEqual(summer,winter);
  frame('summer',{kind:'snow'});
  assert.equal(world.lakeIced,false,'a snow shower does not set the lake ice date');
  const lawn=frame('winter',null);assert.deepEqual(lawn,winter);
});

// The 2D map walker and the 3D walker read the same site modules for the Stone–Davis
// oriel, Green Hall's north-wing oriel, the Cheever porch columns, the West Lodge bay, the Davis service landing,
// the Waban porch columns and railing, the President's House drive portico and the TZE shed.
// Around each, every point clear of an outline's edge must be open or shut in both.
test('the map walker and the 3D walker agree around the oriel, porch columns, bay and service landing',t=>{
  const {world,game,fills,render}=mapBrowser(t);
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),walk=campusCollision(ground);
  const L=davisServiceLanding,rails=[[[L.foot+.15,L.depth-.06],[L.to-.06,L.depth-.06]],[[L.to-.06,L.depth-.06],[L.to-.06,.08]]].map(l=>l.map(p=>davisServicePoint(...p)));
  const near=(p,x,z)=>edgeDistance(p,x,z)<.7;
  const sites=[
    [stoneDavisOrielPoint((stoneDavisOriel.from+stoneDavisOriel.to)/2,stoneDavisOriel.depth/2),[stoneDavisOrielBlock.poly]],
    [greenOrielPoint(greenOriel.center,greenOriel.depth/2),[greenOrielBlock.poly]],
    [cheeverPorchPoint(cheeverPorch.center,cheeverPorch.front),cheeverPorchColumns.map(c=>c.poly)],
    [westLodgePoint(westLodgeBay.at,westLodgeBay.depth/2),[westLodgeBayBlock.poly]],
    [davisServicePoint(L.from,L.depth/2),[...davisServiceMap,...rails]],
    [[(wabanColumns[0][0]+wabanColumns[3][0])/2,(wabanColumns[0][1]+wabanColumns[3][1])/2],wabanPorchBlocks.map(c=>c.poly)],
    [presidentPorticoPoint(presidentPortico.center,presidentPortico.depth),presidentPorticoColumns.map(c=>c.poly)],
    [tzePoint(tzeShed.x1,tzeShed.z0),[tzeShedBlock.poly]]
  ];
  let compared=0,shut=0;
  for(const [[cx,cz],outlines] of sites)for(let dx=-4;dx<=4;dx+=.25)for(let dz=-4;dz<=4;dz+=.25){
    const x=cx+dx,z=cz+dz;
    // Within reach of any outline the two walkers' clearances may differ; compare beyond it.
    if(outlines.some(p=>near(p,x,z))||[66,16,295,46,15,282,59,49].some(i=>near(geo.buildings[i].poly,x,z)))continue;
    const three=walk.canTraverse(x,z,walk.hAt(x,z)),two=world.canWalk(x,z);
    assert.equal(two,three,`map and 3D walkers disagree at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    compared++;if(!two)shut++;
  }
  assert.ok(compared>1500&&shut>100,'the sweep compares open and shut ground at every site');
  // Each block is shut to both, and the landing is open to both.
  for(const [x,z] of [davisServicePoint(7.4,L.depth-.06),davisServicePoint(L.to-.06,.75),stoneDavisOrielPoint(7.6,.6),greenOrielPoint(greenOriel.center,.4),cheeverPorchPoint(cheeverPorch.center+cheeverPorch.columns[1],cheeverPorch.front),westLodgePoint(westLodgeBay.at,.5),wabanColumns[1],presidentPorticoPoint(presidentPortico.center+presidentPortico.wide,presidentPortico.depth),tzePoint((tzeShed.x0+tzeShed.x1)/2,(tzeShed.z0+tzeShed.z1)/2)])
    assert.equal(world.canWalk(x,z)||walk.canTraverse(x,z,walk.hAt(x,z)),false);
  const [lx,lz]=davisServicePoint((L.door[0]+L.door[1])/2,L.depth/2);
  assert.ok(world.canWalk(lx,lz)&&walk.canTraverse(lx,lz,walk.hAt(lx,lz)),'the service landing is open to both');
  game.start({x:lx,z:lz+3,yaw:0});render();
  assert.ok(fills.some(f=>f.start?.every((v,i)=>v===davisServiceMap[0][0][i])),'the landing is drawn on the map');
});
