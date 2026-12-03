// Run against the source with node tests/browser/stair-handrail-jump.mjs.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=new URL('../../dist/',import.meta.url);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});

try{
  for(const mode of ['webgl','canvas']){
    const page=await browser.newPage({viewport:{width:800,height:520},hasTouch:true});
    await page.route('https://walk.test/**',async route=>{
      const path=new URL(route.request().url()).pathname.slice(1);
      if(!path)return route.fulfill({contentType:'text/html',body:'<style>main{height:90vh}</style><main></main>'});
      const type=path.endsWith('.js')?'text/javascript':path.endsWith('.webp')?'image/webp':'application/octet-stream';
      await route.fulfill({contentType:type,body:await readFile(new URL(path,source))});
    });
    await page.goto('https://walk.test/');
    const results=await page.evaluate(async mode=>{
      const {geo}=await import('/map-data.js');
      const {campusStairs,foundersTerraceStair,towerLakeStair}=await import('/campus-stairs.js');
      const main=document.querySelector('main');
      let game,world;
      if(mode==='canvas')({world,game}=(await import('/walk-map.js')).createMapGame(main,geo));
      else{
        const canvas=document.createElement('canvas');main.append(canvas);
        world=(await import('/world.js')).createWorld(canvas,canvas.getContext('webgl2'));world.resize();
        game=(await import('/game.js')).createGame(world);
      }
      const point=(p,s,v)=>[p.x+s*p.dx-v*p.dz,p.z+s*p.dz+v*p.dx];
      const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
      const [jewett]=campusStairs;
      const paths=[
        [foundersTerraceStair,3,.45,3.5,2.55],
        [towerLakeStair,8,-1.5,2.1,.4],
        [towerLakeStair,11,-2,-5.8,-3.65],
        [jewett,.1,4.15,7.5,5.7],
        [jewett,6.1,4.15,7.5,5.7]
      ];
      const crossing=([p,s,from,to,clear],move)=>{
        const [x,z]=point(p,s,from),[tx,tz]=point(p,s,to),direction=Math.sign(to-from);
        game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
        key('keydown','ArrowUp');
        if(move==='runJump')key('keydown','ShiftLeft');
        if(move!=='walk')key('keydown','Space');
        const startY=game.state.y;
        let airborne=false,landed=false,landY=null,passed=false;
        for(let i=0;i<96;i++){
          if(passed)key('keyup','ArrowUp');
          game.update(1/30,i/30);
          const now=game.state,v=-(now.x-p.x)*p.dz+(now.z-p.z)*p.dx;
          airborne||=now.airborne;
          if(airborne&&!now.airborne){landed=true;landY??=now.y;}
          if(direction*(v-clear)>0)passed=true;
          if(passed&&landed)break;
        }
        for(const code of ['ArrowUp','ShiftLeft','Space'])key('keyup',code);
        return {passed,airborne,landed,startY,landY};
      };
      const stairs=paths.map(path=>['walk','jump','runJump'].map(move=>crossing(path,move)));
      const {roomBuildingById}=await import('/room-buildings.js');
      const clapp=roomBuildingById.get('clapp-library');
      game.start({x:clapp.arrival[0],z:clapp.arrival[1],yaw:clapp.yaw});
      game.setTouchMove(0,1);
      key('keydown','Space');key('keyup','Space');
      for(let i=0;i<80;i++)game.update(1/30,i/30);
      const insideLibrary=(game.state.x-clapp.door[0])*Math.sin(clapp.yaw)+
        (game.state.z-clapp.door[1])*Math.cos(clapp.yaw)>.04;
      const bridge={x:-78,z:-85,yaw:0};
      game.start(bridge);
      const underBridge=world.canWalk(bridge.x,bridge.z),ground=game.state.y;
      key('keydown','Space');key('keyup','Space');
      let bridgePeak=ground;
      for(let i=0;i<80;i++){game.update(1/30,i/30);bridgePeak=Math.max(bridgePeak,game.state.y);}
      const bridgeLanded=!game.state.airborne&&Math.abs(game.state.y-ground)<.01;
      const [x,z]=point(foundersTerraceStair,3,.45),[tx,tz]=point(foundersTerraceStair,3,3.5);
      game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
      game.setTouchMove(0,1);
      window.finishTouchJump=()=>{
        let jumped=false;
        for(let i=0;i<45;i++){game.update(1/30,i/30);jumped||=game.state.airborne;}
        const passed=game.state.x>x+1.4,landed=!game.state.airborne;
        game.dispose();
        return {jumped,passed,landed};
      };
      return {stairs,insideLibrary,underBridge,bridgePeak,ground,bridgeLanded};
    },mode);
    for(const [index,[walk,jump,runJump]] of results.stairs.entries()){
      assert.equal(walk.passed,false,mode+' grounded guard '+index);
      for(const airborne of [jump,runJump]){
        assert.equal(airborne.passed,index<4,mode+' jump across guard '+index);
        assert.ok(airborne.airborne&&airborne.landed,mode+' jump returns to support '+index);
      }
    }
    if(mode==='webgl')assert.ok(results.stairs[0][1].landY<results.stairs[0][1].startY,'Founders landing is below the takeoff tread');
    assert.equal(results.insideLibrary,false,mode+' solid library facade');
    assert.ok(results.underBridge&&results.bridgeLanded,mode+' elevated bridge keeps its lower walk');
    assert.ok(results.bridgePeak-results.ground>1.1&&results.bridgePeak-results.ground<1.3,mode+' ordinary jump under bridge');
    await page.locator('.touch-key[data-key="jump"]').tap();
    assert.deepEqual(await page.evaluate(()=>window.finishTouchJump()),{jumped:true,passed:true,landed:true});
    console.log(mode+' passed stair walking, jumping, landing and touch checks');
    await page.close();
  }
}finally{await browser.close();}
