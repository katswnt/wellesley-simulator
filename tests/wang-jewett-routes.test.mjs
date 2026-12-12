import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision,campusFooting} from '../dist/world.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {onSportGround} from '../dist/sport-ground-site.js';
import {createGreenDrive} from '../dist/green-drive.js';
import {buildDriveArches} from '../dist/green-drive-arches.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {jewettStairPoint} from '../dist/jewett-stair-site.js';
import {davisWangWalk} from '../dist/arts-campus-walk.js';
import {wangEdge,wangRamp,wangSetback} from '../dist/campus-passages.js';
import {wangNorthEntry} from '../dist/wang-north-entry.js';
import {campusWays} from '../dist/campus-ways.js';
import {createRouteMarks} from '../dist/route-marks.js';
import {createRouteNetwork,findRoute,routeInstructions} from '../dist/wayfinding.js';
import {campusDestinations} from '../dist/destinations.js';
import {footSpeed} from '../dist/pace.js';

function browser(t){
  const paint=new Proxy({measureText:()=>({width:40})},{get:(o,k)=>o[k]??(()=>paint)});
  class Element extends EventTarget{
    style={};clientWidth=1000;clientHeight=660;
    append(){}replaceChildren(){}remove(){}setAttribute(){}getContext(){return paint;}
  }
  const doc=new Element(),win=new EventTarget();
  doc.body=new Element();doc.createElement=()=>new Element();win.matchMedia=()=>new EventTarget();
  for(const [key,value] of Object.entries({document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  return new Element();
}

// Follow the planned polyline with the actual controller. No resetting the
// walker at corners, jumps, or substitutions for blocked legs.
function follow(game,points,fps,pace){
  const [x,z]=points[0],dt=1/fps,speed=footSpeed(pace);
  game.start({x,z,yaw:0});
  game.setPace(pace);
  let frame=0;
  for(const [tx,tz] of points.slice(1)){
    const start=game.state;
    const budget=(Math.hypot(tx-start.x,tz-start.z)/speed+1)*fps;
    for(let i=0;;i++){
      const a=game.state,dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);
      if(d<Math.max(.12,speed*dt*1.2))break;
      assert.ok(i<budget,'stuck at '+[a.x,a.z]+' walking to '+[tx,tz]);
      game.setTouchMove(-dx/d,dz/d);
      game.update(dt,++frame*dt);
      const b=game.state;
      assert.equal(b.airborne,false,'lost footing at '+[a.x,a.z,a.y,b.y]);
      // At 30 Hz a sprint covers 47 cm in one frame. The steep, lower
      // Wang approach can descend farther than a step in that distance.
      // Verify the continuous support through each 10 cm of that descent.
      if(Math.abs(b.y-a.y)>=.45){
        let y=a.y;
        const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.1);
        for(let j=1;j<=n;j++){
          const next=game.groundAt(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n,y);
          assert.ok(Math.abs(next-y)<.35,'discontinuous support at '+[a.x,a.z,y,next]);
          y=next;
        }
        assert.ok(Math.abs(y-b.y)<.01,'off the walking surface');
      }
    }
  }
  return game.state;
}

test('Campus routes stay on the connected walking and riding surfaces',async t=>{
  const element=browser(t),scene=new T.Scene(),terrain=buildTerrain(scene,geo),ground=terrain.groundHeight;
  cleanSurveys(geo.buildings,ground);
  const r=campusCollision(ground);
  const grounds=makeGrounds(scene,geo,r.lowerAt,(x,z,m)=>r.rooted(x,z,m)||onSportGround(x,z),
    terrain.waterAt,terrain.bridgeHeight,r.paving,ground);
  const footing=campusFooting(terrain,grounds,r.lowerAt);
  const camera=new T.PerspectiveCamera();
  const game=createGame({scene,geo:r.walkingGeo,landHeight:r.hAt,passageAt:r.passageAt,canTraverse:r.canTraverse,
    ...footing,stairGuardTop:r.guardTop,
    camera,renderer:{domElement:element}});
  const map=createMapGame(element,geo);
  t.after(()=>{game.dispose();map.game.dispose();});
  await t.test('ride through Green Hall, off College Road at Beebe and along Pendleton in either direction',()=>{
    // Compare the lens with the same arch lining the scene draws, independently of canPass.
    const lining=[],green=geo.buildings.find(b=>b.name==='Green Hall and Founders Hall');
    const tri=(a,b,c)=>{
      if(a[0]>60)lining.push(new T.Triangle(...[a,b,c].map(p=>new T.Vector3(...p))));
    };
    buildDriveArches(green.poly,createGreenDrive(geo.paths,r.hAt,ground),{tri,quad(a,b,c,d){tri(a,b,c);tri(c,d,a);}});
    assert.ok(lining.length);
    const closest=new T.Vector3();
    const routes=[
      [[73.1,-10.8],[71.9,-3.8],[69.7,.7],[67.7,5],[52.1,37.1],[51.2,43],[52,48.2],[54,53.1],[57.5,62.7]],
      [[-249,-186.4],[-235.5,-171.3],[-220.4,-152.4]],
      [[-59.38,-72.4],[-12.8,-72.87]],
      [[-245,-181.9],[-237,-173],[-234,-172.4],[-228,-172.8]]
    ];
    for(const fps of [30,60])for(const route of routes)for(const line of [route,route.toReversed()]){
      const [[x,z],...targets]=line;
      game.start({x,z,yaw:Math.atan2(targets[0][0]-x,targets[0][1]-z)});
      game.setPace(1);
      game.toggleBike();
      assert.ok(game.state.riding);
      // Let the view finish pulling back when the bicycle appears.
      for(let i=0;i<fps;i++)game.update(1/fps,i/fps);
      let frames=0;
      for(const [tx,tz] of targets){
        while(Math.hypot(tx-game.state.x,tz-game.state.z)>1.35){
          const a=game.state;
          assert.ok(frames<900,'bike stopped at '+[a.x,a.z]);
          // Follow the bend with thumb steering, allowing for the stick dead zone.
          const turn=Math.atan2(tx-a.x,tz-a.z)-a.facing;
          const angle=Math.atan2(Math.sin(turn),Math.cos(turn));
          game.setTouchMove(-Math.sign(angle)*(.14+Math.abs(angle)*2.2),Math.abs(angle)<.65?1:0);
          const previousEye=camera.position.y;
          game.update(1/fps,++frames/fps);
          if(route===routes[0]){
            const eye=camera.position;
            assert.ok(Math.abs(eye.y-previousEye)<1/fps,'camera jumped near '+[eye.x,eye.z]);
            if(eye.x>62&&eye.z> -1&&eye.z<7){
              for(const face of lining)assert.ok(face.closestPointToPoint(eye,closest).distanceTo(eye)>.2,'lens clips the arch');
            }
          }
          const b=game.state;
          assert.ok(!b.airborne&&Math.abs(b.y-a.y)<.05,'pavement lip at '+[b.x,b.z]);
        }
      }
      game.toggleBike();
    }
  });
  const walkable=(x,z)=>{
    const y=footing.routeHeight(x,z);
    return r.canTraverse(x,z,y)&&!footing.waterSample(x,z,y);
  };
  const network=createRouteNetwork(campusWays(geo)),targets=campusDestinations(geo);
  const target=id=>targets.find(d=>d.id===id).target;
  const visit=id=>geo.landmarks.find(p=>p.id===id).arrival;
  const tower='galen-stone-tower',davis='davis-museum',wang='campus-center';
  await t.test('both walkers turn at Harris and reach Casa from the high side',async()=>{
    const {casaPorch}=await import('../dist/residence-projections-site.js');
    const turn=[[42.4,37.1],[45,38.4],[43.4,41.6]];
    const porch=[casaPorch.point(3.5,.7),casaPorch.point(.4,.7)];
    for(const walker of [game,map.game])for(const route of [turn,porch]){
      for(const points of [route,route.toReversed()]){
        const at=follow(walker,points,60,1),[x,z]=points.at(-1);
        assert.ok(Math.hypot(at.x-x,at.z-z)<.2);
      }
    }
  });
  await t.test('named entrance points match the portals and patios',async()=>{
    const {foundersPortal}=await import('../dist/green-side-steps.js');
    const {slaterTreadLines}=await import('../dist/slater-entry-site.js');
    const {stairIntervals}=await import('../dist/campus-ways.js');
    const place=id=>targets.find(d=>d.id===id);
    const founders=place('founders-hall');
    const slater=place('slater-international-center'),height=footing.routeHeight;
    assert.deepEqual(founders.door,foundersPortal.point(0,0));
    assert.ok(Math.hypot(founders.target[0]+15.19,founders.target[1]-54.17)<3.5);
    assert.equal(slaterTreadLines.length,4);
    assert.deepEqual(place('beebe-hall').door,[-212.485,-211.7]);
    assert.deepEqual(place('shafer-hall').door,[-147.5,-214.4]);
    assert.ok(stairIntervals(slater.bikeTarget,slater.target,height).length);
  });
  await t.test('the Nehoiden bridge supports the center and every tip of the 3D arrows',()=>{
    const height=footing.routeHeight;
    const route=findRoute(network,visit(tower),target('nehoiden-house'),{walkable,height});
    const markers=createRouteMarks(scene,height);
    markers.set(route.points);markers.update(0,{x:680.1,z:1048});
    const matrix=new T.Matrix4(),vertex=new T.Vector3();
    for(const name of ['route-marks','route-mark-rims']){
      const mesh=scene.getObjectByName(name),positions=mesh.geometry.getAttribute('position');
      let over=0;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        const {x,y,z}=vertex.setFromMatrixPosition(matrix);
        if(!(x>693&&x<699&&z>1046&&z<1058))continue;
        const deck=footing.bridgeHeight(x,z);
        assert.ok(deck>footing.groundHeight(x,z)+.7);
        assert.ok(y>deck&&y<deck+.15);
        for(let k=0;k<positions.count;k++){
          vertex.fromBufferAttribute(positions,k).applyMatrix4(matrix);
          assert.ok(vertex.y>height(vertex.x,vertex.z)+.02,'buried arrow at '+vertex.toArray());
        }
        over++;
      }
      assert.ok(over>=3,'check the bridge crossing, not the approach');
    }
    markers.dispose();
  });
  for(const [mode,walker,open] of [['3D',game,walkable],['Canvas',map.game,map.world.canWalk]]){
    const height=mode==='3D'?footing.routeHeight:map.world.routeHeight;
    await t.test(mode+' reaches Tupelo and all three arboretum viewpoints on dry paths',async()=>{
      const {landscapeStops,arboretumWalks,nearLandscape}=await import('../dist/landscape-sites.js');
      const directions=(from,to,bike)=>findRoute(network,from,to,{walkable:open,height,bike});
      for(const privateSpot of [[-93.5,748.5],[-59.9,839.8],[-64,755]])assert.equal(open(...privateSpot),false);
      for(const {id,arrival} of landscapeStops){
        assert.deepEqual(target(id),arrival);
        assert.ok(open(...arrival));
        const from=visit(tower);
        for(const bike of [false,true]){
          const r=directions(from,arrival,bike);
          assert.ok(r&&!r.steep,id);
          if(bike){assert.ok(!r.legs.some(l=>l.steps));continue;}
          const reached=follow(walker,r.points.slice(-15),30,2);
          assert.ok(nearLandscape(reached),id);
        }
      }
      const hub=target('hunnewell-arboretum');
      for(const {name,target:to} of arboretumWalks)for(const bike of [false,true]){
        const r=directions(hub,to,bike);
        assert.ok(r&&!r.legs.some(l=>l.steps),name);
        if(!bike)assert.ok(nearLandscape(follow(walker,r.points,30,2)),name);
      }
    });
    await t.test(mode+' reaches each class stone and skirts the Severance bank',async()=>{
      const {classTrees,nearbyClassTree}=await import('../dist/class-trees.js');
      const {createNavigation}=await import('../dist/navigation.js');
      const inert={addEventListener(){}},[x,z]=visit(tower),state={x,z,riding:false,pace:'walk'};
      let trail;
      const nav=createNavigation({geo,game:{state},world:{canWalk:open,routeHeight:height},
        minimap:{startWalk(next){trail=next;}},dialog:{...inert,querySelector:()=>inert}});
      for(const tree of classTrees(geo)){
        for(const p of [tree.arrival,tree.marker,tree.target])assert.ok(open(...p),tree.name);
        const end=follow(walker,[tree.arrival,tree.target],30,1);
        assert.equal(nearbyClassTree(geo,end.x,end.z),tree);
        if(!tree.approach)continue;
        for(const riding of [false,true]){
          state.riding=riding;
          assert.ok(nav.start(tree));
          assert.deepEqual(trail.points.at(-1),tree.target);
          assert.ok(trail.points.some(([x,z])=>x===tree.approach[1][0]&&z===tree.approach[1][1]));
          assert.doesNotMatch(trail.next(state).text,/Steep approach/);
          if(!riding)follow(walker,trail.points.slice(-3),30,4);
        }
      }
    });
    await t.test(mode+' reaches the west lobby from the Quad on foot and by bike',async()=>{
      const {westLobbyEntrance:{door,arrival}}=await import('../dist/pendleton-front-site.js');
      const goal=target('pendleton-west');
      assert.deepEqual(goal,arrival);
      for(const bike of [false,true]){
        const path=findRoute(network,visit(tower),goal,{walkable:open,height,bike});
        assert.ok(path&&!path.steep);
        assert.deepEqual(path.points.at(-1),goal);
        if(bike)assert.ok(!path.legs.some(leg=>leg.steps));
        else {
          const approach=[...path.points.slice(-4),[door[0],door[1]+.55]];
          for(const points of [approach,approach.toReversed()])follow(walker,points,30,2);
        }
      }
    });
    await t.test(mode+' approaches Founders, Slater and Stone-Davis on the right level',async()=>{
      const {foundersPortal:{point}}=await import('../dist/green-side-steps.js');
      const {stoneDavisThreshold}=await import('../dist/stone-davis-site.js');
      for(const id of ['founders-hall','slater-international-center','stone-davis-hall']){
        const place=targets.find(p=>p.id===id);
        for(const bike of [false,true]){
          const goal=bike&&place.bikeTarget||place.target;
          const path=findRoute(network,visit(tower),goal,{walkable:open,height,bike});
          assert.ok(path&&!path.steep,id);
          assert.equal(path.legs.some(l=>l.steps),!bike&&id!=='founders-hall',id);
          assert.deepEqual(path.points.at(-1),goal);
          if(id==='stone-davis-hall'){
            if(bike)assert.ok(height(...goal)<stoneDavisThreshold-1);
            else assert.equal(height(...goal),stoneDavisThreshold);
          }
          if(!bike){
            const end=path.points.slice(-5);
            for(const points of [end,end.toReversed()])follow(walker,points,30,4);
          }
        }
      }
      // Sample the whole width of the Quad approach. The original terrain
      // hid the bottom step behind a sharp drop in the last two metres.
      for(const u of [-1.45,0,1.45])for(let d=1.55;d<=7.8;d+=.1){
        const p=point(u,d);
        assert.ok(open(...p),'blocked at '+p);
        if(mode==='3D')assert.ok(height(...p)>ground(...p)+.015,'buried at '+p);
        if(d>=3.55)assert.ok(Math.abs(height(...p)-height(...point(u,d-2)))<.6,'steep at '+p);
      }
      const apron=[point(0,7.8),point(0,.63)];
      for(const points of [apron,apron.toReversed()])follow(walker,points,30,4);
    });
    await t.test(mode+' follows the gentler Acorns, garden and Alumnae crossings',()=>{
      for(const [start,id,limit] of [['lake-waban','acorns-house',135],['science-center','global-flora',245],
          ['houghton-chapel','global-flora',525],[wang,'beebe-hall',335]]){
        const place=targets.find(p=>p.id===id),from=visit(start);
        for(const bike of [false,true]){
          const goal=bike&&place.bikeTarget||place.target;
          const route=findRoute(network,from,goal,{walkable:open,height,bike});
          assert.ok(route&&route.length<limit,start+' to '+id+': '+route?.length);
          assert.equal(route.steep,false);
          assert.deepEqual(route.points.at(-1),goal);
          if(bike)assert.ok(!route.legs.some(l=>l.steps));
          const cues=routeInstructions(route,{height});
          assert.ok(cues.some(c=>c.text.includes('grass')),start+' to '+id);
          if(id==='acorns-house')assert.equal(cues.some(c=>c.text==='Take the steps up'),!bike);
          // Check every overlapping 2 m span of the off-path approaches.
          // A gentle average grade can hide a short, steep climb.
          for(const [i,leg] of route.legs.entries()){
            if(leg.kind!=='link'||!leg.edge)continue;
            const [x,z]=route.points[i],dx=route.points[i+1][0]-x,dz=route.points[i+1][1]-z;
            const len=Math.hypot(dx,dz),at=s=>height(x+dx*s/len,z+dz*s/len);
            for(let s=2;s<=len;s+=.2)
              assert.ok(Math.abs(at(s)-at(s-2))<=.6,'steep crossing near '+[x,z]+' at '+s);
          }
          if(!bike)for(const points of [route.points,route.points.toReversed()])follow(walker,points,30,4);
        }
      }
    });
    await t.test(mode+' clears the Davis wall and holds a single Tower Court lane in both directions',()=>{
      for(const [a,b] of [['tower-court','lake-waban'],[davis,'collins-cinema']]){
        const route=findRoute(network,visit(a),target(b),{walkable:open,height});
        const cues=routeInstructions(route,{height});
        if(a==='tower-court'){
          assert.ok(cues.some(c=>c.text==='Take the steps down'));
          const bike=findRoute(network,visit(a),target(b),{walkable:open,height,bike:true});
          assert.ok(bike&&!bike.legs.some(l=>l.steps));
        }else assert.ok(cues.some(c=>c.text.startsWith('Turn left')));
        for(const points of [route.points,route.points.toReversed()])follow(walker,points,30,4);
      }
    });
    await t.test(mode+' follows actual directions through the bollard gap and onto the north bridge',()=>{
      for(const [from,to,door] of [[tower,davis],[davis,tower],[davis,tower,true],[tower,wang],[wang,tower,true]]){
        const route=findRoute(network,door?target(from):visit(from),target(to),{walkable:open,height});
        assert.ok(route);
        if(to===davis||from===davis&&door){
          assert.ok(route.legs.some(l=>l.steps));
          const [lx,lz]=jewettStairPoint(-2,0);
          assert.ok(route.points.some(([x,z])=>Math.hypot(x-lx,z-lz)<.01));
        }
        if(to===wang||from===wang)assert.ok(route.points.some(([x,z])=>Math.hypot(x+301.58,z+184.25)<.01));
        const end=follow(walker,route.points,30,4);
        if(to===wang&&mode==='3D')assert.ok(Math.abs(end.y-wangNorthEntry.sill)<.01);
      }
    });
    await t.test(mode+' follows the Davis–Lulu walk onto and off the east ramp',()=>{
      for(const path of [davisWangWalk,davisWangWalk.toReversed()])follow(walker,path,30,4);
    });
    await t.test(mode+' stops at both ramp rails and both sides of the Jewett drop',()=>{
      for(const [x,z,yaw,limit] of [[-241.78,-140.91,2.536,1.65],[-241.78,-140.91,2.536-Math.PI,1.65],
        [-93.6,-13.9,2.976,1],[-92.7,-19.3,-.165,4.7]]){
        walker.start({x,z,yaw});walker.setPace(1);walker.setTouchMove(0,1);
        for(let i=0;i<120;i++){
          walker.update(1/60,i/60);
          assert.equal(walker.state.airborne,false);
        }
        assert.ok(Math.hypot(x-walker.state.x,z-walker.state.z)<limit,'crossed wall from '+[x,z]);
      }
    });
  }
  await t.test('a lower walk and the marked route coexist under the Wang spans',()=>{
    for(const p of [wangNorthEntry.at(0,8),[-241.78,-140.91]]){
      const lower=footing.groundHeight(...p),upper=footing.bridgeHeight(...p);
      assert.ok(upper>lower+2);
      assert.equal(game.groundAt(...p,lower),lower);
      assert.equal(game.groundAt(...p,upper),upper);
      assert.equal(footing.routeHeight(...p),upper);
    }
  });
  await t.test('the newly exposed west edge of the north bridge stays open at ground level',()=>{
    assert.ok(Math.abs(ground(-302,-180)-41)<.01);
    assert.equal(footing.bridgeHeight(-301,-180),43.24);
    for(const points of [[[-302.6,-180],[-298.5,-180]],[[-298.5,-180],[-302.6,-180]]]){
      const end=follow(game,points,60,1);
      assert.ok(end.y<42,'the walker stayed beneath the bridge');
    }
  });
  await t.test('the Wang bank leaves both paved walks clear across their tread, including below the deck',()=>{
    // Sample both shoulders as well as the centre. The crest used to
    // break through just one side of the upper walk at its bend.
    for(const [a,b,half] of [[[-321.3,-182.2],[-313.1,-180.5],.65],[[-313.1,-180.5],[-304.9,-181.8],.65],
      [[-304.9,-181.8],[-299.8,-175.4],.90]]){
      const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      for(const offset of [-half,-half/2,0,half/2,half]){
        let prev;
        for(let i=0;i<=120;i++){
          const x=a[0]+dx*i/120-dz*offset/length,z=a[1]+dz*i/120+dx*offset/length;
          const paved=grounds.surface.groundAt(x,z),lift=paved-ground(x,z);
          assert.ok(paved!==null&&lift>.01&&lift<.30,'pavement lift '+lift+' at '+[x,z]);
          if(offset===0&&i>0)assert.ok(Math.abs(paved-prev)<.80*length/120,'spike on the lower walk at '+[x,z]);
          prev=paved;
        }
      }
    }
  });
  for(const fps of [30,60])for(const pace of [1,4]){
    await t.test('3D Wang above and below, '+fps+' Hz at '+footSpeed(pace)+' m/s',()=>{
      const east=[[-212.5,-125.5],...wangRamp.map(([x,,z])=>[x,z])];
      const north=[wangNorthEntry.at(0,-4),wangNorthEntry.at(0,0),wangNorthEntry.arrival];
      for(const points of [east,north]){
        assert.ok(follow(game,points,fps,pace).y>42);
        follow(game,points.toReversed(),fps,pace);
      }
      // Cross beneath both spans, then descend the lower north walk.
      for(const [a,b] of [[[-296.02,-176.48],[-303.07,-174.45]],[[-303.07,-174.45],[-296.02,-176.48]],
        [[-239.67,-143.95],[-243.4,-138.55]],[[-304.9,-181.8],[-299.8,-175.4]]]){
        const end=follow(game,[a,b],fps,pace);
        assert.ok(end.y<40,'lifted onto the bridge');
      }
      // The old end point was 1.46 m inside the ground storey. Approach
      // the brick below the upper door and walk back out without a reset.
      assert.equal(r.canTraverse(-298.16,-173.09,footing.groundHeight(-298.16,-173.09)),false);
      const e=wangEdge(1),out=()=>e.station(game.state.x,game.state.z)[1];
      for(const sign of [-1,1]){
        game.setTouchMove(-sign*e.nx,sign*e.nz);
        for(let i=0;i<fps*.45;i++){
          game.update(1/fps,i/fps);
          assert.ok(out()>-wangSetback(1)+.30,'entered the brick wall');
          assert.ok(game.state.y<42&&!game.state.airborne,'lost the lower surface');
        }
        assert.ok(sign<0?out()<-.42:out()>.3,'reach the lower wall and leave it again');
      }
      follow(game,[-3,12,20].map(s=>jewettStairPoint(s,0)),fps,pace);
      // The upper walk on the south bank stays above the two flights.
      for(const stations of [[0,8,16],[16,8,0]]){
        const upper=follow(game,stations.map(s=>jewettStairPoint(s,-7)),fps,pace);
        assert.ok(upper.y>47.5,'fell into the Jewett stair cut');
      }
    });
  }
  await t.test('ordinary jumps still launch and land',()=>{
    game.start({x:-37.75,z:32.74,yaw:0});
    const y=game.state.y;
    game.jump();
    for(let i=0;i<10;i++)game.update(1/60,i/60);
    assert.ok(game.state.airborne&&game.state.y>y+.3);
    for(let i=10;i<120;i++)game.update(1/60,i/60);
    assert.ok(!game.state.airborne&&Math.abs(game.state.y-y)<.01);
  });
});

test('a step with clearance only at the old elevation is rejected before the walker gets trapped',t=>{
  const element=browser(t);
  // A 20 cm step would put the walker in the rail. At the initial foot
  // height the same x,z passes the clearance check.
  const game=createGame({
    scene:new T.Scene(),geo:{bounds:[-50,-50,50,50],buildings:[]},
    groundHeight:(_x,z)=>z<0?0:.2,canTraverse:(_x,z,feet)=>z<0||feet<.15,
    camera:new T.PerspectiveCamera(),renderer:{domElement:element}
  });
  t.after(()=>game.dispose());
  game.start({x:0,z:-1,yaw:0});game.setPace(1);game.setTouchMove(0,1);
  for(let i=0;i<45;i++)game.update(1/60,i/60);
  assert.ok(game.state.z>-.1&&game.state.z<0&&game.state.y===0);
  game.setTouchMove(0,-1);
  for(let i=45;i<90;i++)game.update(1/60,i/60);
  assert.ok(game.state.z< -1,'can back away from the step');
});
