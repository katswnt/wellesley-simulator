// Run with node tests/browser/arts-campus-walk.mjs against the checked-out source.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=new URL('../../dist/',import.meta.url);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  for(const mode of ['webgl','canvas']){
    const page=await browser.newPage({viewport:{width:800,height:520}});
    // The renderer uses the same local JS, imagery, controller and physics as
    // the campus app. A separate origin keeps its input and storage isolated.
    await page.route('https://walk.test/**',async route=>{
      const path=new URL(route.request().url()).pathname.slice(1);
      if(!path)return route.fulfill({contentType:'text/html',body:'<style>*{margin:0}main{height:100vh}</style><main></main>'});
      const type=path.endsWith('.js')?'text/javascript':path.endsWith('.webp')?'image/webp':'application/octet-stream';
      await route.fulfill({contentType:type,body:await readFile(new URL(path,source))});
    });
    await page.goto('https://walk.test/');
    const report=await page.evaluate(async mode=>{
      const {geo}=await import('/map-data.js');
      const {davisWangWalk,davisPassagePoint,davisStair,davisSoffit}=await import('/arts-campus-walk.js');
      const {nearestPortal}=await import('/room-directory.js');
      const {crossesThreshold}=await import('/walk-in.js');
      const main=document.querySelector('main');
      let game,world;
      if(mode==='canvas'){
        ({world,game}=(await import('/walk-map.js')).createMapGame(main,geo));
      }else{
        const canvas=document.createElement('canvas');main.append(canvas);
        world=(await import('/world.js')).createWorld(canvas,canvas.getContext('webgl2'));world.resize();
        game=(await import('/game.js')).createGame(world);
      }
      const check=(value,message)=>{if(!value)throw new Error(`${mode} ${message}`);};
      check(!world.canWalk(...davisPassagePoint(14,davisStair.width/2+.6)),'entered masonry beside the stair');
      if(mode==='webgl')check(!world.canTraverse(...davisPassagePoint(14,0),davisSoffit),'passed through the roof');
      const trips=[];
      for(const route of [davisWangWalk,[...davisWangWalk].reverse()]){
        const [[x,z],...destinations]=route;
        game.start({x,z,yaw:0});let frames=0,distance=0;
        for(const [i,[tx,tz]] of destinations.entries()){
          game.setRun(i%2===1);
          let remaining=Infinity;
          for(let step=0;step<450;step++){
            const before=game.state,dx=tx-before.x,dz=tz-before.z;
            remaining=Math.hypot(dx,dz);if(remaining<.19)break;
            // Convert the world bearing to camera-relative joystick input.
            const sx=dx/remaining,sz=dz/remaining,cs=Math.cos(before.yaw),sn=Math.sin(before.yaw);
            game.setTouchMove(-sx*cs+sz*sn,sx*sn+sz*cs);
            game.update(1/30,++frames/30);
            const now=game.state;
            check(now.move==='ground',`left the ground near ${now.x},${now.z}`);
            check(!crossesThreshold(nearestPortal(now.x,now.z),before,now),'opened an indoor room');
            distance+=Math.hypot(now.x-before.x,now.z-before.z);
          }
          check(remaining<.19,`failed to reach ${tx},${tz} from ${game.state.x},${game.state.z}`);
        }
        trips.push({frames,metres:Math.round(distance),end:[game.state.x,game.state.y,game.state.z]});
      }
      game.setTouchMove(0,0);world.render();game.dispose();
      return trips;
    },mode);
    assert.equal(report.length,2);console.log(mode,report);await page.close();
  }
}finally{await browser.close();}
