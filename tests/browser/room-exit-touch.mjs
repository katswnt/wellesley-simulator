import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(import.meta.dirname,'../../dist');
const origin='https://campus.test';
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
});

try {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    const path=resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(!path.startsWith(root+sep))return route.abort();
    try{await route.fulfill({path});}catch{await route.fulfill({status:404});}
  });
  const page=await context.newPage();
  page.setDefaultTimeout(60000);
  await page.goto(origin+'/field-guide/residences/');
  const room=page.locator('#beebe-hall a[href*="room=beebe-hall-2018-314"]');
  await room.locator('xpath=ancestor::details/summary').tap();
  await room.tap();
  await page.waitForFunction(()=>document.querySelector('#wellesley-indoor-select')?.value==='beebe-hall-2018-314'&&document.querySelector('#roomLoad').textContent==='');

  const exit=page.locator('#leaveBuilding');
  const input=await context.newCDPSession(page);
  async function drag(x,y,dx,dy) {
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});
    await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const button=await exit.boundingBox();
  await drag(button.x+button.width/2,button.y+button.height/2,0,button.height*2);
  assert.equal(await page.locator('#roomLoad').textContent(),'','dragging off Go outside cancels the tap');

  const canvas=page.locator('#interiorViewport canvas');
  const bounds=await canvas.boundingBox();
  await drag(bounds.x+bounds.width*.55,bounds.y+bounds.height*.54,bounds.width*.16,15);
  await input.detach();
  await exit.tap();
  const door=page.locator('#nearbyDoor');
  await door.waitFor();
  assert.match(await door.textContent(),/Enter Beebe Hall/);
  assert.equal(await canvas.count(),0);
  console.log('Beebe room 314 returns outdoors on the first tap after panning.');
} finally {
  await browser.close();
}
