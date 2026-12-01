import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:8787/',out=process.env.BROWSER_SCREENSHOTS;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
if(out)await mkdir(out,{recursive:true});
try{
  for(const mobile of [false,true]){
    const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1080,height:700}});
    context.setDefaultTimeout(60000);
    if(mobile)await context.addInitScript(()=>{const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:native.call(this,type,...args);};});
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    const name=mobile?'phone':'desktop',id='beebe-hall-2018-110',url=new URL(base);url.searchParams.set('building','beebe-hall');url.searchParams.set('room',id);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});await page.waitForFunction(id=>document.querySelector('#roomPick')?.value===id,id);await page.locator('#visitRoom').click();
    const canvas=page.locator('#interiorViewport canvas'),select=page.locator('#wellesley-indoor-select'),button=page.locator('.room-door-action'),summary=page.locator('.room-facts summary');
    await button.waitFor();await page.waitForFunction(id=>document.querySelector('#wellesley-indoor-select')?.value===id,id);
    assert.equal(await button.textContent(),'Close door');assert.match(await page.locator('.room-note').textContent(),/illustrative room study/i);
    assert.equal(await canvas.evaluate(c=>!!c.getContext('webgl2')),!mobile);
    await summary.click();assert.ok(await page.locator('.room-facts a[href*="es300-2018-we-cycle"]').count());await summary.click();
    const operate=()=>mobile?button.tap():page.keyboard.press('f');
    // A regular click on the facts panel leaves keyboard focus there. Walking
    // keys and F belong to the room canvas just as they do during normal play.
    await canvas.focus();await operate();assert.equal(await button.textContent(),'Open door');
    if(out)await page.screenshot({path:join(out,name+'-beebe-110.png')});
    await operate();assert.equal(await button.textContent(),'Close door');
    const input=mobile?await context.newCDPSession(page):null;
    async function backward(down){
      if(!mobile)return down?page.keyboard.down('s'):page.keyboard.up('s');
      const stick=await page.locator('.room-stick').boundingBox(),x=stick.x+stick.width/2,y=stick.y+stick.height*.90;
      return input.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[{x,y}]:[]});
    }
    await backward(true);
    try{
      await page.waitForFunction(()=>document.querySelector('.room-facts summary')?.textContent==='About this hall');
      // Continue into the hall so the avatar clears the moving door leaf.
      await page.evaluate(()=>new Promise(resolve=>{let until=performance.now()+390;function check(t){if(t>=until)resolve();else requestAnimationFrame(check);}requestAnimationFrame(check);}));
    }finally{await backward(false);}
    await operate();assert.equal(await button.textContent(),'Open door');
    if(out)await page.screenshot({path:join(out,name+'-beebe-110-threshold.png')});
    await select.selectOption('beebe-hall-single');assert.equal(await button.textContent(),'Close door');
    await select.selectOption(id);assert.equal(await button.textContent(),'Open door');
    // A nonexistent upper-floor deep link resolves through the public directory.
    const tze=new URL(base),publicRoom='tau-zeta-epsilon-visitor-parlor';
    tze.searchParams.set('building','tau-zeta-epsilon');tze.searchParams.set('room','tau-zeta-epsilon-upstairs');
    await page.goto(tze.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(id=>document.querySelector('#roomPick')?.value===id,publicRoom);
    assert.equal(await page.locator('#roomPick option').count(),4);await page.locator('#visitRoom').click();
    await page.waitForFunction(id=>document.querySelector('#wellesley-indoor-select')?.value===id,publicRoom);
    assert.equal(await select.locator('option').count(),4);assert.equal(await canvas.evaluate(c=>!!c.getContext('webgl2')),!mobile);
    await summary.click();assert.match(await page.locator('.room-facts').textContent(),/Steinway/);await summary.click();
    if(out)await page.screenshot({path:join(out,name+'-tze-visitor-parlor.png')});
    await page.locator('#leaveBuilding').click();await page.locator('#nearbyDoor').waitFor();assert.match(await page.locator('#nearbyDoor').textContent(),/Tau Zeta Epsilon/);
    assert.deepEqual(errors,[]);if(input)await input.detach();await context.close();console.log(name,'Beebe 110 door, threshold, chooser and TZE public-only visit passed');
  }
}finally{await browser.close();}
