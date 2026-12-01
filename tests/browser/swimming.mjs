import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:8787/';
const output=process.env.BROWSER_SCREENSHOTS;
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  for(const mobile of [false,true]){
    const device=mobile?'phone':'desktop',errors=[];
    if(process.argv[3]&&process.argv[3]!==device)continue;
    const context=await browser.newContext({viewport:mobile?{width:390,height:690}:{width:720,height:450},
      deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    if(mobile)await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.startsWith('webgl')?null:original.call(this,kind,...args);
      };
    });
    await page.goto(new URL('?place=lake-waban',base).href,{waitUntil:'domcontentloaded'});
    await page.locator('#enter').click();
    const hud=page.locator('#currentPlace');
    await page.waitForFunction(()=>document.body.dataset.screen==='play');
    assert.equal(await page.locator('#play').getAttribute('aria-label'),mobile?'Campus walking map':'3D campus');
    // The mapped arrival looks out across the north bank. Use normal movement
    // inputs to pass through both depth bands, then back out along the same line.
    const transitions=page.evaluate(()=>{
      window.visitedWaterModes=[];
      const place=document.querySelector('#currentPlace');
      new MutationObserver(()=>{
        if(!window.visitedWaterModes.includes(place.textContent))window.visitedWaterModes.push(place.textContent);
      }).observe(place,{childList:true,characterData:true,subtree:true});
    });await transitions;
    const touchId=mobile?await context.newCDPSession(page):null;
    async function paddle(sign){
      const box=await page.getByLabel('Movement joystick',{exact:true}).boundingBox();
      assert.ok(box,'visible mobile joystick');
      const x=box.x+box.width/2,y=box.y+box.height/2;
      await touchId.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await touchId.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+sign*61}]});
    }
    if(mobile)await paddle(-1);
    else{await page.keyboard.down('Shift');await page.keyboard.down('w');}
    await page.waitForFunction(()=>document.querySelector('#currentPlace').textContent.includes('Swimming'),{},{timeout:150000});
    if(mobile)await touchId.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else{await page.keyboard.up('w');await page.keyboard.up('Shift');}
    assert.match(await hud.textContent(),/Lake Waban/);
    assert.ok(await page.locator('#bike').isDisabled());
    assert.match(await page.locator('#jump').innerText(),/Climb out/i);
    if(output)await page.screenshot({path:join(output,'swimming-'+device+'.png')});
    if(mobile)await paddle(1);
    else{await page.keyboard.down('s');await page.keyboard.down('Shift');}
    await page.waitForFunction(()=>!document.querySelector('#bike').disabled,{},{timeout:120000});
    if(mobile)await touchId.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else{await page.keyboard.up('s');await page.keyboard.up('Shift');}
    const modes=await page.evaluate(()=>window.visitedWaterModes);
    assert.ok(modes.some(m=>m.includes('Wading')));assert.deepEqual(errors,[]);
    console.log(device+' Lake Waban entry, wading, swimming and return to land passed');await context.close();
  }
}finally{await browser.close();}
